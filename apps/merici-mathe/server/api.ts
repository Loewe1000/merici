// JSON-API laut src/shared/api-types.ts. Alle Rechte werden hier serverseitig geprüft.

import { meldeAb } from "@schule/kern/server/konto/abmelden.ts";
import { kontoRouten, konfigZusaetze, werfeKeineZuordnung } from "@schule/kern/server/konto/routen.ts";
import { erstbefuellung, kontoPrefs, merkeKontoTour, schreibeKontoPrefs, vereinigt } from "@schule/kern/server/konto/person-einstellung.ts";
import { kontoAdminRouten } from "@schule/kern/server/konto/admin-routes.ts";
import { klassenlehrkraftRouten } from "@schule/kern/server/konto/klassenlehrkraft-routes.ts";
import { verwaltungInternRouten } from "@schule/kern/server/konto/verwaltung-recht.ts";
import { rollenInternRouten } from "@schule/kern/server/konto/rollen-intern.ts";
import { userMitAdminFeldern } from "@schule/kern/server/sessions.ts";
import { verwaltungsRouten } from "@schule/kern/server/konto/verwaltung-routen.ts";
import { einstellungenQuelle } from "@schule/kern/server/schul-einstellung-quelle.ts";
import { getCookie } from "hono/cookie";
import { Hono, type Context, type MiddlewareHandler } from "hono";
import type {
  AppConfig, Assignment, AssignmentRoundState, ClassProgress, ClassSharing, NewAssignment, SessionResult, SessionResultNotSaved, StudentAssignment,
  StudentInfo, TeacherAssignment, BlockProgress, RoundStandSide, RunDetail, ItemResult, PracticeSheet, BlockHistory, HistoryRun, ProgressSummary, RoundMistake,
} from "../src/shared/api-types.ts";
import { FORMULA_NOTATIONS, MATH_FONTS, PAD_LAYOUTS, SHEET_MIX_BLOCKS, TEXT_FONTS, type FormulaNotation, type MathFont, type PadLayout, type PrefsResponse, type TextFont } from "../src/shared/api-types.ts";
import { CALC_OPS, cleanMethodPrefs, isCalcMethod, type CalcOp } from "@schule/luecken/src/content/methods.ts";
import type { Config } from "./config.ts";
import { HttpError, readJson } from "@schule/kern/server/errors.ts";
import { weigereBeiCookieDuplikat } from "@schule/kern/server/konto/cookie-waechter.ts";
import { herkunftsPruefer } from "@schule/kern/server/sicherheit.ts";
import { ownTestRoutes } from "@schule/kern/server/own-tests.ts";
import { OWN_TEST_ROUND_TITLE } from "@schule/kern/src/shared/own-tests.ts";
import { mySheetRoutes, sheetRoutes, sheetSharedWithStudent, studentPlanView } from "@schule/kern/server/sheets.ts";
import { classPlanUses, classSeriesUses, classDistributedBlocks, entryKeyFits, planCellRuns, planOverview, seriesOverview, toRunDetail } from "./overview.ts";
import { localDate } from "@schule/kern/server/dashboard.ts";
import { classSeriesFor, classPreviewWorksheet, mySeriesRoutes, studentCanOpenWorksheet, worksheetRoutes, type WorksheetRow } from "./worksheets.ts";
import { classGroupSummaries, groupRoutes, setDueDateChecked } from "@schule/kern/server/groups.ts";
import { ACTIVE_PERIODS, buildClassHighlights, recentActivity, buildDashboard, classScope, teacherScope, weekActivity, dayActivity, type ActivePeriod } from "@schule/kern/server/dashboard.ts";
import { liveActivity } from "@schule/kern/server/live.ts";
import { ACCESSIBLE_CLASSES_SQL, classAccess, classInfoFor, listClassesFor, listAllClassesForAdmin, mayChangeOwn, personNiveau, blockAssignedToStudent, requireAssignAccess, requireClassAccess } from "./access.ts";
import { all, get, run, newId, nowIso, transaction, type AssignmentRow, type Db, type ResultRow, type UserRow } from "./db.ts";
import { DEMO_STUDENT_ID, DEMO_TEACHER_ID } from "./demo.ts";
import { isLevel, parseOptions, partDone, partWithdrawn, toAssignment, type AssignmentRowWithTitle } from "@schule/kern/server/domain.ts";
import { homeworkWithdrawn, toStudentAssignment, type HomeworkRow } from "@schule/kern/server/homework.ts";
import { classPreviewRoutes } from "@schule/kern/server/class-preview.ts";
import { classProgressPreview } from "./lernstand.ts";
import type { PreviewAssignment } from "@schule/kern/src/shared/class-preview.ts";
import { applyRun, clampLevel, initialBlockState, runScore } from "../src/content/progress.ts";
import type { Level } from "../src/content/types.ts";
import { ItemValidationError, seriesBlockIds, withdrawnShare, loadBlockStates, loadLevelTallies, readyBlock, saveBlockState, viewableBlock, visibleIn, validateItems, validateLog, validateMistakes, validateWorksheetItems, withdrawnBlock, type BlockCatalog, type StoredBlockState } from "./blocks.ts";
import { parseLessonDays } from "@schule/kern/src/shared/schedule.ts";
import { hasNiveau } from "@schule/kern/src/shared/grades.ts";
import { MAX_ROSTER_ROWS, importRoster, parseRoster } from "@schule/kern/server/roster.ts";
import { deleteStudent, listRemoved, removeFromClass, restoreToClass } from "@schule/kern/server/class-members.ts";
import { SESSION_COOKIE, createSession, destroySession, isAdmin, loadSession, parseCalcMethods, toApiUser, type SessionOptions } from "./sessions.ts";
import { nameGuardForClasses } from "@schule/kern/server/name-guard.ts";
import { canonicalMistakes, legacyCode } from "@schule/luecken/server/legacy-codes.ts";
import { clientIp, reportRoutes } from "./reports.ts";
import { errorRoutes, indexNewResult } from "@schule/luecken/server/fehler.ts";
import { calendarRoutes, ferienAdminRoutes } from "@schule/kern/server/ferien.ts";
import { rosterAdminRoutes } from "@schule/kern/server/roster-admin.ts";
import { registriereRollen, rightsAdminRoutes, rolesAdminRoutes } from "./rights.ts";
import { invalidatePublished, workshopRoutes } from "@schule/luecken/server/workshop.ts";
import { textFixRoutes } from "@schule/luecken/server/textfix.ts";
import { canSeeDrafts, contentAdminRoutes, contentPublishedRoutes } from "@schule/luecken/server/entwurf.ts";
import { createFingerprinter, reviewAdminRoutes, reviewBadgeRoutes, type Fingerprinter } from "@schule/luecken/server/reviews.ts";
import { assignRoutes, isNiveau, setClassGrade, setClassLevel, setLessonDays } from "./assign.ts";
import type { TaskFactory } from "./blocks.ts";
import { mcpAccessRoutes, mcpAdminRoutes } from "@schule/kern/server/mcp/http.ts";
import { folderRoutes } from "@schule/kern/server/folders.ts";
import { lernstandRoutes } from "./lernstand-routes.ts";
import { myRoundsRoutes } from "@schule/kern/server/my-rounds.ts";
import { cachedJson, cachedKidJson, classTag, userTag } from "@schule/kern/server/cache.ts";
import { homeCardRoutes } from "@schule/kern/server/home-cards.ts";
import { releasedBlockIds } from "./releases.ts";
import { adminSchoolRoutes } from "@schule/kern/server/admin-school.ts";
import { versionRoutes } from "@schule/kern/server/version-routes.ts";
import { authConfig, authState } from "@schule/kern/server/sso-providers.ts";
import { schoolNameOf, setupLinkOf } from "@schule/kern/server/local-admin.ts";
import { ssoAdminRoutes } from "@schule/kern/server/sso-admin-routes.ts";
import { praiseRoutes } from "@schule/kern/server/praise.ts";
import { activeExamOf, classExamCards, examLockAllows, examRoutes, studentExamCards, studentExamsSoon } from "./exams.ts";
import { challengeRoutes } from "@schule/kern/server/challenge/challenges.ts";
import { FREI_GESPERRT, freiDarf, freiUebenRoutes } from "@schule/kern/server/class-free-practice.ts";
import { duelRoutes } from "@schule/kern/server/challenge/duels.ts";
import { afterRoundSaved } from "@schule/kern/server/challenge/guards.ts";
import { setGoal, weekGoal } from "@schule/kern/server/weekgoal.ts";
import { aiAdminRoutes, workshopAiRoutes, workshopImageRoutes } from "@schule/luecken/server/workshop-ai.ts";
import { buildPlanStand, classChapters, classCtx, focusChoices, kidStand, sureState } from "./lernstand.ts";
import { pausedByAssignment, pausedRoutes, planDoneRoutes, resultSource, settlePaused } from "./paused.ts";
import { appliesTo, loadRecipients, recipientCountSql, recipientList, recipientsOf, setRecipients, visibleSql } from "@schule/kern/server/audience.ts";
import { profil } from "@schule/kern/src/shared/profil.ts";
import { setFocusChapter } from "@schule/kern/server/class-focus.ts";

/** Netz einer Adresse: IPv4 /24, IPv6 /64 (IPv4-gemappte IPv6 wie IPv4); Unbekanntes bleibt unverändert */
export function clientNet(ip: string): string {
  const v4 = ip.match(/^(?:::ffff:)?(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.\d{1,3}$/i);
  if (v4) return `${v4[1]}.${v4[2]}.${v4[3]}.0/24`;
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.split("::");
  const front = head ? head.split(":") : [];
  const back = tail !== undefined && tail ? tail.split(":") : [];
  const groups = tail === undefined ? front : [...front, ...Array(Math.max(0, 8 - front.length - back.length)).fill("0"), ...back];
  return groups.slice(0, 4).map((g) => g.toLowerCase().replace(/^0+(?=.)/, "")).join(":") + "::/64";
}

/** Kindgerechter Text, wenn dieselbe Runde schon auf einem anderen Gerät beendet wurde */
const DUPLICATE_ROUND_TEXT = "Diese Runde wurde schon auf einem anderen Gerät beendet.";

export type AppEnv = { Variables: { user: UserRow | null } };

export { HttpError };

export interface ApiDeps {
  db: Db;
  config: Config;
  session: SessionOptions;
  secret: string;
  /** Blöcke aus src/content (Katalog + Generatoren) */
  catalog: BlockCatalog;
  /** eingebaute Übungsseiten (src/content/sheets.ts) */
  builtinSheets?: readonly PracticeSheet[];
  /** Aufgaben erzeugen (Übungsblatt aus Übungen, gemischte Hausaufgabe); fehlt → diese Arten antworten mit 500 */
  makeTask?: TaskFactory;
  /** Fingerabdrücke für die Prüfung der Aufgaben (server/reviews.ts) */
  prints?: Fingerprinter;
}

// ---------------------------------------------------------------------------
// Hilfsfunktionen

function requireUser(c: Context<AppEnv>): UserRow {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  return user;
}

function requireTeacher(c: Context<AppEnv>): UserRow {
  const user = requireUser(c);
  if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
  return user;
}

function isInt(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

const NOT_READY = "Diesen Block gibt es noch nicht.";
const NOT_IN_COURSE = "Diese Übung gehört nicht zu deinem Kurs.";

/** Zuweisungen mit Titel des Übungsblatts (für Anzeigetitel). */
const ASSIGNMENT_SELECT = "SELECT a.*, w.title AS ws_title FROM assignments a LEFT JOIN worksheets w ON w.id = a.worksheet_id";

/** Datum des Browsers (?today=JJJJ-MM-TT) für „offen“, sonst das des Servers */
function today(c: Context): string {
  const value = c.req.query("today");
  return value && isIsoDate(value) ? value : localDate(new Date());
}

function parseJson<T>(text: string | null): T | null {
  if (!text) return null;
  try { return JSON.parse(text) as T; } catch { return null; }
}

/** Runde als Verlaufseintrag (null bei gemischten Runden – jede Aufgabe trägt ihren Block – und bei Stufenwechsel) */
function historyRun(row: Pick<ResultRow, "created_at" | "level" | "correct" | "total" | "items_json">): HistoryRun | null {
  const items = parseJson<ItemResult[]>(row.items_json ?? null);
  if (items?.some((item) => item.blockId)) return null;
  // Runden mit Stufenwechsel gehören in keinen Verlauf einer Stufe
  if (items && new Set(items.map((item) => item.level)).size > 1) return null;
  const last = items?.at(-1)?.level;
  const count = (outcome: ItemResult["outcome"]) => items?.filter((item) => item.outcome === outcome).length ?? 0;
  return {
    at: row.created_at,
    level: isLevel(last) ? last : isLevel(row.level) ? row.level : 1,
    correct: Number(row.correct),
    total: Number(row.total),
    first: items ? count("first") : Number(row.correct),
    second: count("second"),
    failed: items ? count("failed") : Number(row.total) - Number(row.correct),
  };
}

/** Montag 0 Uhr (Serverzeit) der Woche von `day` (JJJJ-MM-TT) als ISO-Zeitpunkt */
function weekStart(day: string): string {
  const date = new Date(day + "T00:00:00");
  const back = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - back);
  return date.toISOString();
}

// ---------------------------------------------------------------------------
// Middleware

/** Session laden (gleitende Verlängerung inklusive). */
export function sessionMiddleware(deps: ApiDeps): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const user = loadSession(deps.db, c, deps.session);
    if (user && isAdmin(user, deps.config)) {
      // Admin: darf in jeder Klasse lesen und bearbeiten (server/access.ts)
      user.admin = true;
      user.requestLabel = `${c.req.method} ${c.req.path.replace(/\/[A-Za-z0-9_-]{12,}(?=\/|$)/g, "/:id")}`.slice(0, 120);
      user.via = "app";
    }
    // Ändernde Anfragen nennen die Person, für die der Tab sie stellt (X-MM-User). Passt das nicht zur Sitzung – am
    // gemeinsamen PC hat sich in einem anderen Tab ein anderes Kind angemeldet –, wird nichts gespeichert: sonst landeten
    // Pause oder Ergebnis eines Kindes im Konto des nächsten.
    const expected = c.req.header("x-mm-user");
    // auch lesend (außer /api/me und /api/config, über die der Tab die neue Person erfährt): ein alter Tab zeigt sonst Daten des nächsten Kindes
    // öffentliche Seiten (Pläne/Serien per Link) zeigen keine Personendaten – dort nie sperren
    const probe = c.req.path === "/api/me" || c.req.path === "/api/config" || (c.req.method === "GET" && /^\/api\/(?:sheets|worksheets)\/public\/[^/]+$/.test(c.req.path));
    if (expected && !probe && expected !== (user?.id ?? "")) {
      return c.json(user
        ? { error: "Auf diesem Gerät ist inzwischen ein anderes Konto angemeldet. Bitte lade die Seite neu.", code: "other-account" }
        : { error: "Du bist nicht mehr angemeldet. Bitte melde dich wieder an.", code: "signed-out" }, 401);
    }
    c.set("user", user);
    // Testmodus: Solange ein Kind einen offenen Versuch hat, zeigt Merici nur den Test (docs/TEST-MODUS.md)
    if (user && user.role === "student" && c.req.path.startsWith("/api/")) {
      const examId = activeExamOf(deps.db, user.id);
      if (examId && !examLockAllows(c.req.path, examId)) {
        return c.json({ error: "Du bearbeitest gerade einen Test. Gib ihn ab, dann geht es hier weiter.", code: "exam-active", examId }, 423);
      }
    }
    await next();
  };
}

/**
 * CSRF-Schutz für zustandsändernde Anfragen: Origin muss zur eigenen Adresse passen,
 * Anfragen mit Inhalt müssen JSON sein (zusätzlich zu SameSite=Lax beim Cookie).
 */
export function csrfGuard(publicUrl: string): MiddlewareHandler {
  const herkunftOk = herkunftsPruefer(publicUrl);
  return async (c, next) => {
    if (["GET", "HEAD", "OPTIONS"].includes(c.req.method)) return next();
    if (!herkunftOk((name) => c.req.header(name))) {
      return c.json({ error: "Anfrage von einer fremden Seite abgelehnt." }, 403);
    }
    const hasBody = Number(c.req.header("content-length") ?? 0) > 0 || c.req.header("transfer-encoding") !== undefined;
    const contentType = c.req.header("content-type") ?? "";
    if (hasBody && !/^application\/json\b/i.test(contentType)) {
      return c.json({ error: "Bitte als JSON senden (Content-Type: application/json)." }, 415);
    }
    return next();
  };
}

// ---------------------------------------------------------------------------
// Routen

export function apiRoutes(deps: ApiDeps) {
  const { db, config, session, secret, catalog } = deps;
  const app = new Hono<AppEnv>();
  const blockTitle = (id: string) => catalog.get(id)?.title;
  /** Übung dem Kind zugewiesen/freigegeben (auch aus eingebauten Übungsseiten und gemischten Hausaufgaben) */
  const assignedTo = (d: Db, userId: string, blockId: string) => blockAssignedToStudent(d, userId, blockId, deps.builtinSheets ?? []);

  app.get("/config", (c) => {
    // Anmeldung zur Laufzeit: .env-Anbieter und Anbieter aus der Verwaltung (kern/server/sso-providers.ts)
    const auth = authConfig(db, config);
    const body: AppConfig = {
      sso: auth.sso,
      demo: auth.demo,
      schoolName: schoolNameOf(db, config.schoolName),
      manualClasses: auth.manualClasses,
      mcp: config.mcpEnabled,
      ...(config.invitations ? { invitations: true } : {}),
      ...(config.testsystemHinweis ? { testsystemHinweis: config.testsystemHinweis } : {}),
      publicUrl: config.publicUrl,
      ...konfigZusaetze(db, session.secure),
      // ohne Anbieter: Link zur Einrichtung bzw. (schon eingerichtet) zum lokalen Admin-Zugang (kern/server/local-admin.ts)
      ...(auth.setupUrl ? { setupUrl: setupLinkOf(db, config) } : {}),
    };
    return c.json(body);
  });

  app.get("/me", async (c) => {
    // Konto-Sitzung ohne Zuordnung in diesem Fach: 401 mit Code no-assignment (kern/server/konto/routen.ts), sonst wie immer
    if (!c.get("user")) werfeKeineZuordnung(db, c, session.secure);
    // Einstellungen für alle Fächer (Paket 17.5): beim ersten Lesen aus den Fächern der Person befüllen (ohne Konto-Schalter nichts)
    await erstbefuellung(db, requireUser(c).id);
    return c.json(toApiUser(db, requireUser(c), config));
  });
  app.route("/konto", kontoRouten({ db, secure: session.secure, userId: (c) => c.get("user")?.id ?? null, beendeSitzung: (c) => destroySession(db, c, session), fachCookie: SESSION_COOKIE, publicUrl: config.publicUrl }));
  // Verwaltung des Kontos: Fach-Admin (nur dieses Fach), Lehrkraft-Antrag, Plattform-Admin (Betreiberliste, frische Anmeldung, Zweitbestätigung)
  app.route("/konto/admin", kontoAdminRouten({
    db, secure: session.secure,
    fachUser: (c) => { const u = c.get("user"); return u ? { id: u.id, role: u.role } : null; },
    istFachAdmin: (c) => { const u = c.get("user"); return !!u && isAdmin(u, config); },
    fachCookie: (c) => getCookie(c, SESSION_COOKIE),
  }));
  // Klassenleitung (Plan 8.1): „Ich bin Klassenlehrkraft von …“, Bestätigung, Rechte für die fachübergreifenden Ansichten. Schalter KONTO_UEBERSICHT (Standard aus: 404).
  app.route("/konto/klassenlehrkraft", klassenlehrkraftRouten({
    db, secure: session.secure,
    fachUser: (c) => { const u = c.get("user"); return u ? { id: u.id, role: u.role } : null; },
    fachAdmins: () => all<UserRow>(db, "SELECT * FROM users WHERE role = 'teacher'").filter((u) => isAdmin(u, config)).map((u) => u.id),
  }));
  // Fachunabhängige Verwaltung (Paket 17, Schalter KONTO_VERWALTUNG): interne Rollenabfrage für die Wurzel (nur mit x-konto-intern) und /api/verwaltung/*
  const verwaltungIntern = verwaltungInternRouten({ db, istAdmin: (id) => isAdmin(userMitAdminFeldern(db, id), config) });
  app.route("/konto/intern/verwaltung", verwaltungIntern);
  // Rollen je Fach für die Verwaltung (Paket 17.2): Einhängepunkt (rollen-register.ts) und interne Route (nur mit x-konto-intern und Beleg)
  registriereRollen(db, config);
  const rollenIntern = rollenInternRouten({ db, istAdmin: (id) => isAdmin(userMitAdminFeldern(db, id), config) });
  app.route("/konto/intern/rollen", rollenIntern);
  app.route("/verwaltung", verwaltungsRouten({ db, secure: session.secure, intern: verwaltungIntern, rollenIntern, version: (pruefer) => versionRoutes({ config, pruefer }), einstellungen: einstellungenQuelle(db), publicUrl: config.publicUrl }));

  // Einstieg (Tour) für Schüler:innen und Lehrkräfte: Stand merken – 'later' (später wieder anbieten), 'never' (nicht mehr fragen), 'done'.
  // Gilt auch für Lehrkräfte (Basis-Tour beim ersten Anmelden); dieselbe Tabelle, je Person eine Zeile.
  app.put("/me/tour", async (c) => {
    const user = requireUser(c);
    const body = await readJson(c);
    const state = body.state;
    if (state !== "later" && state !== "never" && state !== "done") throw new HttpError(400, "Ungültiger Wert.");
    run(db, "INSERT INTO onboarding_tour (user_id, state, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at", user.id, state, nowIso());
    return c.json({ ok: true as const });
  });

  // Gesehene Touren (Lehrkräfte): Kennung einer Tour als „gesehen“ merken, geräteübergreifend (user_prefs.tours_seen), mit Konto-Zuordnung auch für alle Fächer.
  app.put("/me/tours-seen", async (c) => {
    const user = requireUser(c);
    const body = await readJson(c);
    const id = body.id;
    if (typeof id !== "string" || !/^[a-z0-9-]{1,40}$/.test(id)) throw new HttpError(400, "Ungültiger Wert.");
    const row = get<{ tours_seen: string | null }>(db, "SELECT tours_seen FROM user_prefs WHERE user_id = ?", user.id);
    let seen: string[] = [];
    try { const v = row?.tours_seen ? JSON.parse(row.tours_seen) : []; if (Array.isArray(v)) seen = v.filter((x): x is string => typeof x === "string"); } catch { /* leer */ }
    if (!seen.includes(id)) seen.push(id);
    run(db, "INSERT INTO user_prefs (user_id, pad_layout, tours_seen, updated_at) VALUES (?, NULL, ?, ?) ON CONFLICT(user_id) DO UPDATE SET tours_seen = excluded.tours_seen, updated_at = excluded.updated_at", user.id, JSON.stringify(seen), nowIso());
    // Einstellungen für alle Fächer (Paket 17.5): gesehene Touren ohne Fach-Kennung gelten in allen Fächern der Lehrkraft
    const konto = merkeKontoTour(db, user.id, id);
    return c.json({ toursSeen: vereinigt(seen, konto ?? undefined) });
  });

  // Persönliche Einstellungen (Schüler:innen und Lehrkräfte): Anordnung des Tastenfelds (Standard „block“) und Formelschrift
  // (Standard „fira“). Nur Schüler:innen: selbst gewählte schriftliche Rechenverfahren (calcMethods, src/content/methods.ts;
  // fehlende Rechenart = noch nicht gefragt). PUT ändert nur die mitgeschickten Felder bzw. Rechenarten (null = zurücksetzen).
  type PrefsRow = { pad_layout: PadLayout | null; math_font: MathFont | null; text_font: TextFont | null; formula_notation: FormulaNotation | null; calc_methods: string | null };
  // Mit Konto-Zuordnung (Paket 17.5, kern/server/konto/person-einstellung.ts) gelten Tastenfeld, Schriften und Formelschreibweise für alle Fächer:
  // gelesen wird zuerst die Konto-Ebene, geschrieben dorthin und weiter in user_prefs (Rückfall). calcMethods bleiben je Fach.
  const prefsOf = (user: UserRow): PrefsResponse => {
    const row = get<PrefsRow>(db, "SELECT pad_layout, math_font, text_font, formula_notation, calc_methods FROM user_prefs WHERE user_id = ?", user.id);
    const konto = kontoPrefs(db, user.id);
    return {
      padLayout: (konto?.werte.padLayout as PadLayout | undefined) ?? row?.pad_layout ?? "block",
      mathFont: (konto?.werte.mathFont as MathFont | undefined) ?? row?.math_font ?? "fira",
      textFont: (konto?.werte.textFont as TextFont | undefined) ?? row?.text_font ?? "standard",
      formulaNotation: (konto?.werte.formulaNotation as FormulaNotation | undefined) ?? row?.formula_notation ?? "typst",
      ...(user.role === "student" ? { calcMethods: parseCalcMethods(row?.calc_methods) } : {}),
      ...(konto?.prefsGlobal.length ? { prefsGlobal: konto.prefsGlobal } : {}),
    };
  };
  app.get("/me/prefs", async (c) => {
    const user = requireUser(c);
    await erstbefuellung(db, user.id);
    return c.json(prefsOf(user));
  });
  app.put("/me/prefs", async (c) => {
    const user = requireUser(c);
    const body = await readJson(c);
    const { padLayout, mathFont, textFont, formulaNotation, calcMethods } = body;
    if (padLayout === undefined && mathFont === undefined && textFont === undefined && formulaNotation === undefined && calcMethods === undefined) throw new HttpError(400, "Ungültiger Wert.");
    if (padLayout !== undefined && (typeof padLayout !== "string" || !(PAD_LAYOUTS as readonly string[]).includes(padLayout))) throw new HttpError(400, "Ungültiger Wert.");
    if (mathFont !== undefined && (typeof mathFont !== "string" || !(MATH_FONTS as readonly string[]).includes(mathFont))) throw new HttpError(400, "Ungültiger Wert.");
    if (textFont !== undefined && (typeof textFont !== "string" || !(TEXT_FONTS as readonly string[]).includes(textFont))) throw new HttpError(400, "Ungültiger Wert.");
    if (formulaNotation !== undefined && (typeof formulaNotation !== "string" || !(FORMULA_NOTATIONS as readonly string[]).includes(formulaNotation))) throw new HttpError(400, "Ungültiger Wert.");
    // Rechenverfahren: nur Schüler:innen (Lehrkräfte wählen eine Ansicht nur in der Vorschau, ohne Speichern)
    let methodChanges: [CalcOp, string | null][] | null = null;
    if (calcMethods !== undefined) {
      if (user.role !== "student") throw new HttpError(403, "Rechenwege wählen nur Schüler:innen.");
      if (!calcMethods || typeof calcMethods !== "object" || Array.isArray(calcMethods)) throw new HttpError(400, "Ungültiger Wert.");
      methodChanges = [];
      for (const [op, method] of Object.entries(calcMethods as Record<string, unknown>)) {
        if (!(CALC_OPS as readonly string[]).includes(op)) throw new HttpError(400, "Ungültiger Wert.");
        if (method !== null && !isCalcMethod(op as CalcOp, method)) throw new HttpError(400, "Ungültiger Wert.");
        methodChanges.push([op as CalcOp, method as string | null]);
      }
    }
    transaction(db, () => {
      run(db, "INSERT INTO user_prefs (user_id, updated_at) VALUES (?, ?) ON CONFLICT(user_id) DO NOTHING", user.id, nowIso());
      if (padLayout !== undefined) run(db, "UPDATE user_prefs SET pad_layout = ?, updated_at = ? WHERE user_id = ?", padLayout, nowIso(), user.id);
      if (mathFont !== undefined) run(db, "UPDATE user_prefs SET math_font = ?, updated_at = ? WHERE user_id = ?", mathFont, nowIso(), user.id);
      if (textFont !== undefined) run(db, "UPDATE user_prefs SET text_font = ?, updated_at = ? WHERE user_id = ?", textFont, nowIso(), user.id);
      if (formulaNotation !== undefined) run(db, "UPDATE user_prefs SET formula_notation = ?, updated_at = ? WHERE user_id = ?", formulaNotation, nowIso(), user.id);
      if (methodChanges?.length) {
        const current: Record<string, string> = { ...parseCalcMethods(get<{ calc_methods: string | null }>(db, "SELECT calc_methods FROM user_prefs WHERE user_id = ?", user.id)?.calc_methods) };
        for (const [op, method] of methodChanges) { if (method === null) delete current[op]; else current[op] = method; }
        const next = cleanMethodPrefs(current);
        run(db, "UPDATE user_prefs SET calc_methods = ?, updated_at = ? WHERE user_id = ?", Object.keys(next).length ? JSON.stringify(next) : null, nowIso(), user.id);
      }
    });
    // Konto-Ebene nach der Fach-Transaktion, nicht in ihr: Scheitert sie (503), steht der Wert schon in user_prefs, der Client
    // bekommt trotzdem einen Fehler und sendet über seine Marke „noch nicht gesendet“ erneut. Gleicher Wert, also unschädlich.
    schreibeKontoPrefs(db, user.id, { pad_layout: padLayout, math_font: mathFont, text_font: textFont, formula_notation: formulaNotation });
    return c.json(prefsOf(user));
  });

  // Darstellungsfehler aus dem Browser (ErrorBoundary) → Server-Log. Auch ohne Anmeldung (öffentliche Übungsseiten);
  // gekürzt, ohne personenbezogene Daten außer einer Nutzerkennung (gekürzt), grob gedrosselt.
  const clientErrorTimes: number[] = [];
  const clientErrorByIp = new Map<string, number[]>();
  const clientErrorByNet = new Map<string, number[]>();
  app.post("/client-error", async (c) => {
    const now = Date.now();
    while (clientErrorTimes.length && now - clientErrorTimes[0] > 10 * 60 * 1000) clientErrorTimes.shift();
    if (clientErrorTimes.length >= 60) return c.json({ ok: true as const });
    // zusätzlich je IP: höchstens 10 pro Minute (ein einzelnes Gerät soll den gemeinsamen Deckel nicht allein aufbrauchen)
    const ip = clientIp(c, config.trustProxyHops);
    const recent = (clientErrorByIp.get(ip) ?? []).filter((at) => now - at < 60 * 1000);
    if (recent.length >= 10) return c.json({ ok: true as const });
    // und je Netz (IPv4 /24, IPv6 /64): gröber als je IP, höchstens 30 pro Minute (wechselnde Adressen im selben Netz umgehen die IP-Grenze nicht)
    const net = clientNet(ip);
    const netRecent = (clientErrorByNet.get(net) ?? []).filter((at) => now - at < 60 * 1000);
    if (netRecent.length >= 30) return c.json({ ok: true as const });
    netRecent.push(now);
    clientErrorByNet.delete(net);
    clientErrorByNet.set(net, netRecent);
    if (clientErrorByNet.size > 500) for (const [key, times] of clientErrorByNet) { if (now - times[times.length - 1] >= 60 * 1000) clientErrorByNet.delete(key); if (clientErrorByNet.size <= 500) break; }
    recent.push(now);
    clientErrorByIp.delete(ip);
    clientErrorByIp.set(ip, recent);
    if (clientErrorByIp.size > 500) for (const [key, times] of clientErrorByIp) { if (now - times[times.length - 1] >= 60 * 1000) clientErrorByIp.delete(key); if (clientErrorByIp.size <= 500) break; }
    clientErrorTimes.push(now);
    const body = await readJson(c);
    // Werte vom Gerät sind unvertrauenswürdig: Steuerzeichen (ESC, U+2028/2029 …) weg, Zeilenumbrüche zu Leerzeichen, und
    // in Anführungszeichen geloggt – so lässt sich kein Präfix wie „user=…“ oder eine ganze Logzeile vortäuschen.
    const str = (value: unknown, max: number) => JSON.stringify((typeof value === "string" ? value : value === undefined ? "" : JSON.stringify(value) ?? "").replace(/[\r\n]+/g, " ").replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, "").slice(0, max));
    const ctx = (body.context && typeof body.context === "object" ? body.context : {}) as Record<string, unknown>;
    const user = c.get("user");
    console.error(
      `[client] ${str(body.where, 20)} ${str(body.route, 120)} block=${str(ctx.blockId, 60)} L=${str(ctx.level, 2)} key=${str(ctx.key, 20)}` +
        ` user=${user ? user.role + ":" + user.id.slice(0, 8) : "-"} :: ${str(body.message, 300)}`,
    );
    console.error(`[client]   stack: ${str(body.stack, 1200)}`);
    if (ctx.task) console.error(`[client]   task: ${str(ctx.task, 6000)}`);
    console.error(`[client]   ua: ${str(body.userAgent, 200)}`);
    return c.json({ ok: true as const });
  });

  app.post("/logout", (c) => {
    // mit gemeinsamem Konto zuerst die Konto-Sitzung dieses Browsers (ohne Abmelde-Marke), dann Fach-Zeile und Cookies (kern/server/konto/abmelden.ts); sonst wie bisher
    meldeAb(db, c, { userId: c.get("user")?.id ?? null, secure: session.secure, beende: (ctx) => destroySession(db, ctx, session), fachCookie: SESSION_COOKIE, publicUrl: config.publicUrl });
    return c.json({ ok: true as const });
  });

  app.post("/demo-login", async (c) => {
    weigereBeiCookieDuplikat(c);
    if (!authState(db, config).demo) throw new HttpError(404, "Die Demo-Anmeldung ist auf diesem Server ausgeschaltet.");
    const body = await readJson(c);
    if (body.role !== "teacher" && body.role !== "student") throw new HttpError(400, "role muss \"teacher\" oder \"student\" sein.");
    const userId = body.role === "teacher" ? DEMO_TEACHER_ID : DEMO_STUDENT_ID;
    const user = get<UserRow>(db, "SELECT * FROM users WHERE id = ?", userId);
    if (!user) throw new HttpError(500, "Die Demo-Daten fehlen. Bitte den Server neu starten.");
    destroySession(db, c, session);
    run(db, "UPDATE users SET has_logged_in = 1, last_login_at = ? WHERE id = ?", nowIso(), userId);
    createSession(db, c, userId, session);
    return c.json(toApiUser(db, user, config));
  });

  // --- Klassen -------------------------------------------------------------

  app.get("/classes", (c) => {
    const user = requireUser(c);
    return c.json(listClassesFor(db, user));
  });

  app.post("/classes", async (c) => {
    const user = requireTeacher(c);
    if (!authState(db, config).manualClasses) throw new HttpError(403, "Klassen kommen aus IServ. Von Hand anlegen geht nur ohne IServ-Anmeldung.");
    const body = await readJson(c);
    const name = typeof body.name === "string" ? body.name.replace(/\s+/g, " ").trim() : "";
    if (!name || name.length > 60) throw new HttpError(400, "Bitte einen Klassennamen mit 1–60 Zeichen angeben.");
    const grade = body.grade ?? null;
    if (grade !== null && !isInt(grade, 1, 13)) throw new HttpError(400, "Der Jahrgang muss eine Zahl von 1 bis 13 sein (oder leer).");
    const level = body.level ?? null;
    if (level !== null && !isNiveau(level)) throw new HttpError(400, "Das Kursniveau muss \"gA\" oder \"eA\" sein (oder leer).");
    if (level !== null && !hasNiveau(grade)) throw new HttpError(400, "Das Kursniveau gibt es nur im Jahrgang 12/13.");
    const id = newId();
    const now = nowIso();
    // Manuell angelegte Klasse: Ersteller:in betreut sie (Owner).
    transaction(db, () => {
      run(db, "INSERT INTO classes (id, name, grade, level, source, created_at, owner_id, name_by) VALUES (?, ?, ?, ?, 'manual', ?, ?, ?)", id, name, grade, level, now, user.id, user.id);
      run(db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'teacher', 'manual', ?)", id, user.id, now);
    });
    return c.json(classInfoFor(db, id, user), 201);
  });

  // Admin: alle Klassen der Schule (Name, Jahrgang, Lehrkraft) – für die Klassenliste „Alle Klassen (Admin)“
  app.get("/admin/classes", (c) => c.json(listAllClassesForAdmin(db, requireTeacher(c))));


  // Aus der eigenen Liste ausblenden / wieder einblenden (nur Anzeige; Rechte und Daten bleiben)
  app.put("/classes/:id/hidden", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    const info = classAccess(db, classId, user);
    if (!info.exists || (!info.member && info.access === "none")) throw new HttpError(404, "Diese Klasse gibt es nicht.");
    const body = await readJson(c);
    if (typeof body.hidden !== "boolean") throw new HttpError(400, "hidden muss true oder false sein.");
    if (body.hidden) run(db, "INSERT OR IGNORE INTO class_hidden (teacher_id, class_id, created_at) VALUES (?, ?, ?)", user.id, classId, nowIso());
    else run(db, "DELETE FROM class_hidden WHERE teacher_id = ? AND class_id = ?", user.id, classId);
    return c.json(classInfoFor(db, classId, user));
  });

  // Unterrichtstage der Klasse: Grundlage der Termin-Vorschläge beim Verteilen; gilt für alle Lehrkräfte der Klasse
  app.put("/classes/:id/lesson-days", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    const body = await readJson(c);
    setLessonDays(db, user, classId, body.days);
    return c.json(classInfoFor(db, classId, user));
  });

  // „Kapitel im Blick“ fest wählen (null = automatisch); gilt für Start, Überblick und Lernstand; Rechte wie bei den Unterrichtstagen
  app.put("/classes/:id/focus-chapter", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    const body = await readJson(c);
    // nur Kapitel aus der Wahl des Dialogs (focusChoices), sonst 400; erst nach der Rechteprüfung berechnet
    const allowed = () => { const ctx = classCtx(db, catalog, deps.builtinSheets ?? [], classId); return focusChoices(ctx, classChapters(ctx, null)).map((ch) => ch.key); };
    return c.json({ focusChapter: setFocusChapter(db, user, classId, body.chapter, allowed) });
  });

  // Jahrgang von Hand (null = automatisch aus dem Klassennamen); Rechte wie bei den Unterrichtstagen
  app.put("/classes/:id/grade", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    const body = await readJson(c);
    setClassGrade(db, user, classId, body.grade);
    return c.json(classInfoFor(db, classId, user));
  });

  // Kursniveau (Jahrgang 12/13; null = automatisch aus dem Gruppennamen); Rechte wie beim Jahrgang
  app.put("/classes/:id/level", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    const body = await readJson(c);
    setClassLevel(db, user, classId, body.level);
    return c.json(classInfoFor(db, classId, user));
  });

  // Von Hand angelegte Klasse löschen (nur Owner). IServ-Klassen kämen beim nächsten Login zurück → nur ausblenden.
  // Zuweisungen, Mitgliedschaften und Freigaben verschwinden mit; Ergebnisse und Lernstand der Kinder bleiben.
  app.delete("/classes/:id", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "owner");
    const row = get<{ source: string }>(db, "SELECT source FROM classes WHERE id = ?", classId)!;
    if (row.source !== "manual") throw new HttpError(400, "Klassen aus IServ lassen sich nicht löschen. Du kannst sie aus deiner Liste ausblenden.");
    run(db, "DELETE FROM classes WHERE id = ?", classId);
    return c.json({ ok: true as const });
  });

  // --- Klassen-Zugriff: übernehmen, abgeben, freigeben, übertragen -------------

  app.post("/classes/:id/claim", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    const info = classAccess(db, classId, user);
    if (!info.exists || (!info.member && (info.access === "none" || info.access === "admin"))) throw new HttpError(404, "Diese Klasse gibt es nicht.");
    if (info.ownerId) throw new HttpError(409, info.ownerId === user.id ? "Du betreust diese Klasse schon." : "Diese Klasse wird von einer anderen Lehrkraft betreut.");
    const claimed = run(db, "UPDATE classes SET owner_id = ? WHERE id = ? AND owner_id IS NULL", user.id, classId);
    if (Number(claimed.changes) === 0) throw new HttpError(409, "Diese Klasse wird von einer anderen Lehrkraft betreut.");
    // eine vorherige Freigabe für sich selbst ist jetzt überflüssig
    run(db, "DELETE FROM class_shares WHERE class_id = ? AND teacher_id = ?", classId, user.id);
    return c.json(classInfoFor(db, classId, user));
  });

  app.post("/classes/:id/release", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "owner");
    // Daten (Zuweisungen, Ergebnisse) bleiben; Freigaben enden mit der Betreuung.
    transaction(db, () => {
      run(db, "UPDATE classes SET owner_id = NULL WHERE id = ? AND owner_id = ?", classId, user.id);
      run(db, "DELETE FROM class_shares WHERE class_id = ?", classId);
    });
    return c.json(classInfoFor(db, classId, user));
  });

  const sharingFor = (classId: string, ownerId: string): ClassSharing => {
    const owner = get<{ id: string; name: string }>(db, "SELECT id, name FROM users WHERE id = ?", ownerId)!;
    const shares = all<{ teacher_id: string; name: string; access: "view" | "edit" }>(
      db,
      "SELECT s.teacher_id, u.name, s.access FROM class_shares s JOIN users u ON u.id = s.teacher_id WHERE s.class_id = ? ORDER BY u.name COLLATE NOCASE",
      classId,
    );
    const candidates = all<{ id: string; name: string; in_group: number }>(
      db,
      `SELECT u.id, u.name,
         EXISTS (SELECT 1 FROM memberships m WHERE m.class_id = ? AND m.user_id = u.id AND m.role = 'teacher') AS in_group
       FROM users u WHERE u.role = 'teacher' AND u.id <> ?
       ORDER BY in_group DESC, u.name COLLATE NOCASE`,
      classId, ownerId,
    );
    return {
      owner: { teacherId: owner.id, name: owner.name },
      shares: shares.map((s) => ({ teacherId: s.teacher_id, name: s.name, access: s.access })),
      candidates: candidates.map((u) => ({ teacherId: u.id, name: u.name, inClassGroup: u.in_group === 1 })),
    };
  };

  const requireOtherTeacher = (teacherId: unknown, self: UserRow): UserRow => {
    const target = typeof teacherId === "string" ? get<UserRow>(db, "SELECT * FROM users WHERE id = ?", teacherId) : undefined;
    if (!target || target.role !== "teacher") throw new HttpError(400, "Das geht nur für Lehrkräfte.");
    if (target.id === self.id) throw new HttpError(400, "Das geht nicht für dich selbst.");
    return target;
  };

  app.get("/classes/:id/sharing", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "owner");
    return c.json(sharingFor(classId, user.id));
  });

  app.put("/classes/:id/sharing", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "owner");
    const body = await readJson(c);
    const target = requireOtherTeacher(body.teacherId, user);
    if (body.access === null) {
      run(db, "DELETE FROM class_shares WHERE class_id = ? AND teacher_id = ?", classId, target.id);
    } else if (body.access === "view" || body.access === "edit") {
      run(
        db,
        `INSERT INTO class_shares (class_id, teacher_id, access, granted_by, created_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(class_id, teacher_id) DO UPDATE SET access = excluded.access, granted_by = excluded.granted_by`,
        classId, target.id, body.access, user.id, nowIso(),
      );
    } else {
      throw new HttpError(400, "access muss \"view\", \"edit\" oder null sein.");
    }
    return c.json(sharingFor(classId, user.id));
  });

  app.post("/classes/:id/transfer", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "owner");
    const target = requireOtherTeacher((await readJson(c)).teacherId, user);
    transaction(db, () => {
      run(db, "UPDATE classes SET owner_id = ? WHERE id = ? AND owner_id = ?", target.id, classId, user.id);
      run(db, "DELETE FROM class_shares WHERE class_id = ? AND teacher_id = ?", classId, target.id);
    });
    return c.json(classInfoFor(db, classId, user));
  });

  // Kinder einer Klasse (Namen, alphabetisch) – für die Auswahl „Einzelne Kinder“ im Verteilen-Dialog
  app.get("/classes/:id/students", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "view");
    const rows = all<{ id: string; name: string; has_logged_in: number }>(
      db,
      `SELECT u.id, u.name, u.has_logged_in FROM memberships m JOIN users u ON u.id = m.user_id
       WHERE m.class_id = ? AND m.role = 'student' ORDER BY u.name COLLATE NOCASE`,
      classId,
    );
    return c.json(rows.map((s): StudentInfo => ({ id: s.id, name: s.name, hasLoggedIn: s.has_logged_in === 1 })));
  });

  app.get("/classes/:id/progress", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "view");
    // Zwischenspeicher je Klasse und Lehrkraft (classInfo hängt vom Zugriff ab); ungültig bei neuer Runde der Klasse und jeder anderen Änderung
    return cachedJson(c, db, [classTag(classId)], () => classProgress(user, classId, today(c)), user.id);
  });

  const classProgress = (user: UserRow, classId: string, todayDay: string): ClassProgress => {
    const students = all<{ id: string; name: string; has_logged_in: number }>(
      db,
      `SELECT u.id, u.name, u.has_logged_in FROM memberships m JOIN users u ON u.id = m.user_id
       WHERE m.class_id = ? AND m.role = 'student' ORDER BY u.name COLLATE NOCASE`,
      classId,
    );
    const studentIds = new Set(students.map((s) => s.id));
    // Teile von Hausaufgaben aus mehreren Übungen stehen gesammelt in groups
    const assignments = all<AssignmentRowWithTitle>(db, `${ASSIGNMENT_SELECT} WHERE a.class_id = ? AND a.group_id IS NULL ORDER BY a.created_at DESC`, classId);
    // je Zuweisung und Kind: Runden und bearbeitete Aufgaben – erledigt nach denselben Regeln wie bei den Kindern (partDone)
    const done = all<{ assignment_id: string; user_id: string; rounds: number; tasks: number }>(
      db,
      `SELECT r.assignment_id, r.user_id, COUNT(*) AS rounds, SUM(r.total) AS tasks FROM results r JOIN assignments a ON a.id = r.assignment_id
       WHERE a.class_id = ? GROUP BY r.assignment_id, r.user_id`,
      classId,
    );
    const states = loadBlockStates(db, [...studentIds], catalog);
    const progress: Record<string, BlockProgress[]> = {};
    // je Stufe: Aufgaben und ohne Lösungsweg gelöst (Punkte der Übersicht)
    const tallies = loadLevelTallies(db, [...studentIds], catalog);
    const sure = sureState(db, catalog, [...studentIds]);
    for (const [studentId, list] of states) {
      if (!list.length) continue;
      const own = tallies.get(studentId);
      const ownSure = sure.get(studentId);
      progress[studentId] = list.map((item) => {
        const tallied = own?.get(item.blockId);
        const sureLv = ownSure?.levels.get(item.blockId);
        // Stufen-Punkte: „sicher“ je Stufe nach derselben Regel wie die Trios im Lernstand
        const byLevel = tallied && sureLv ? Object.fromEntries(Object.entries(tallied).map(([lv, t]) => [lv, sureLv.has(Number(lv) as Level) ? { ...t, sure: true } : t])) as typeof tallied : tallied;
        const withSure = ownSure?.blocks.has(item.blockId) ? { ...item, sure: true } : item;
        return byLevel ? { ...withSure, byLevel } : withSure;
      });
    }

    // angefangene (pausierte) Runden je Hausaufgabe und Kind – zählen nicht, nur „angefangen, 4 von 6“
    const groupSummaries = classGroupSummaries(db, classId, studentIds, catalog);
    // Teil-Hausaufgaben: doneBy/tasksBy/pausedBy nur für die Empfänger
    const recipients = loadRecipients(db, { assignmentIds: assignments.map((a) => a.id) });
    const groupParts = all<{ id: string; group_id: string }>(db, "SELECT id, group_id FROM assignments WHERE class_id = ? AND group_id IS NOT NULL", classId);
    const paused = pausedByAssignment(db, [...assignments.map((a) => a.id), ...groupParts.map((a) => a.id)], catalog);
    const pausedOf = (id: string) => Object.fromEntries(Object.entries(paused.get(id) ?? {}).filter(([studentId]) => studentIds.has(studentId)));
    // Aufgabenserien als Hausaufgabe: Aufgaben zurückgezogener Werkstatt-Übungen sehen die Kinder nicht
    const seriesData = new Map(all<{ id: string; data_json: string }>(db, "SELECT id, data_json FROM worksheets WHERE id IN (SELECT worksheet_id FROM assignments WHERE class_id = ? AND worksheet_id IS NOT NULL)", classId).map((w) => [w.id, w.data_json]));
    /** Serie: alle Aufgaben zurückgezogen → withdrawn; teils → withdrawnItems (Anzahl Aufgaben) */
    const withdrawnSeries = (a: { kind: string; worksheet_id: string | null }) => {
      if (a.kind !== "worksheet" || !a.worksheet_id) return {};
      const share = withdrawnShare(seriesBlockIds(seriesData.get(a.worksheet_id)), catalog);
      if (share.withdrawn === 0) return {};
      return share.withdrawn === share.total ? { withdrawn: true as const } : { withdrawnItems: share.withdrawn };
    };
    const body: ClassProgress = {
      classInfo: classInfoFor(db, classId, user),
      students: students.map((s): StudentInfo => ({ id: s.id, name: s.name, hasLoggedIn: s.has_logged_in === 1 })),
      assignments: assignments.map((a) => {
        const own = recipientsOf(recipients, a);
        const rows = done.filter((d) => d.assignment_id === a.id && studentIds.has(d.user_id) && appliesTo(own, d.user_id));
        const rule = { ...parseOptions(a.options_json), count: a.count };
        const list = recipientList(own, studentIds);
        return {
          ...toAssignment(a, blockTitle),
          doneBy: rows.filter((d) => partDone(rule, Number(d.rounds), Number(d.tasks ?? 0))).map((d) => d.user_id),
          tasksBy: Object.fromEntries(rows.map((d) => [d.user_id, Number(d.tasks ?? 0)])),
          ...(a.kind === "block" && partWithdrawn((id) => catalog.get(id)?.withdrawn === true, a.block_id, a.options_json) ? { withdrawn: true as const } : {}),
          ...withdrawnSeries(a),
          ...(paused.has(a.id) ? { pausedBy: Object.fromEntries(Object.entries(pausedOf(a.id)).filter(([id]) => appliesTo(own, id))) } : {}),
          ...(list ? { recipients: list } : {}),
        };
      }),
      progress,
      groups: groupSummaries.map((group) => {
        const byStudent: Record<string, { done: number; count: number; since: string }> = {};
        const own = group.recipients ? new Set(group.recipients) : null;
        for (const part of groupParts) {
          if (part.group_id !== group.id) continue;
          for (const [id, entry] of Object.entries(pausedOf(part.id))) if (appliesTo(own, id)) byStudent[id] = entry;
        }
        return Object.keys(byStudent).length ? { ...group, pausedBy: byStudent } : group;
      }),
      plans: classPlanUses(db, deps.builtinSheets ?? [], classId, todayDay, catalog),
      series: classSeriesUses(db, classId, todayDay),
      distributed: classDistributedBlocks(db, catalog, deps.builtinSheets ?? [], classId, todayDay),
      // einzeln freigegebene Übungen (ohne zurückgezogene): Reiter „Verteilt“, eine Zeile je Kapitel
      released: releasedBlockIds(db, catalog, classId).filter((id) => !catalog.get(id)?.withdrawn),
    };
    return body;
  };

  // Übersicht je Trainingsplan bzw. Aufgabenserie: Kinder × Zeilen/Aufgaben (Recht: Einsicht in die Klasse)
  app.get("/classes/:id/plans/:sheetId/overview", (c) =>
    {
      const overview = planOverview(db, catalog, deps.builtinSheets ?? [], requireTeacher(c), c.req.param("id"), c.req.param("sheetId"), today(c));
      // Lernstand je Kind und Zeile in einem Zug (statt eine Anfrage je Übung)
      return c.json({ ...overview, stand: buildPlanStand(classCtx(db, catalog, deps.builtinSheets ?? [], c.req.param("id")), overview.columns) });
    });
  app.get("/classes/:id/series/:worksheetId/overview", (c) =>
    c.json(seriesOverview(db, catalog, requireTeacher(c), c.req.param("id"), c.req.param("worksheetId"), today(c))));

  // Übungsrunden eines Kindes mit Lösungsprotokoll (für die Lehrkraft)
  app.get("/classes/:id/students/:studentId/runs", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    const studentId = c.req.param("studentId");
    requireClassAccess(db, classId, user, "view");
    const member = get(db, "SELECT 1 FROM memberships WHERE class_id = ? AND user_id = ? AND role = 'student'", classId, studentId);
    if (!member) throw new HttpError(404, "Dieses Kind ist nicht in der Klasse.");
    // Zeile eines Trainingsplans (Übersicht je Plan): Runden über die Freigabe und die Hausaufgabe daraus
    const planId = c.req.query("planId");
    const entry = c.req.query("entry");
    if (planId && entry) return c.json(planCellRuns(db, catalog, deps.builtinSheets ?? [], user, classId, planId, studentId, entry, today(c)));
    const blockId = c.req.query("blockId");
    const worksheetId = c.req.query("worksheetId");
    const filter = blockId ? " AND r.block_id = ?" : worksheetId ? " AND r.worksheet_id = ?" : "";
    const rows = all<ResultRow & { ws_title: string | null }>(
      db,
      `SELECT r.*, w.title AS ws_title FROM results r LEFT JOIN worksheets w ON w.id = r.worksheet_id
       WHERE r.user_id = ?${filter} ORDER BY r.created_at DESC, r.id DESC LIMIT 30`,
      ...(blockId ? [studentId, blockId] : worksheetId ? [studentId, worksheetId] : [studentId]),
    );
    const body: RunDetail[] = rows.map((r) => toRunDetail(r, blockTitle));
    return c.json(body);
  });

  // Kind aus der Klasse nehmen (Daten bleiben), Liste der Herausgenommenen, wieder aufnehmen – Bearbeiten-Recht wie beim CSV-Import
  app.delete("/classes/:id/students/:studentId", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "edit");
    removeFromClass(db, classId, c.req.param("studentId"), user.id);
    return c.json({ ok: true as const });
  });
  app.get("/classes/:id/removed", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "edit");
    return c.json(listRemoved(db, classId));
  });
  app.post("/classes/:id/removed/:studentId/restore", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "edit");
    restoreToClass(db, classId, c.req.param("studentId"));
    return c.json({ ok: true as const });
  });
  // Kind mit allen Daten löschen – nur Admins (Entscheidung Lehrkraft 25.10.2026)
  app.delete("/admin/students/:studentId", (c) => {
    const user = requireTeacher(c);
    if (!isAdmin(user, config)) throw new HttpError(403, "Kinder mit allen Daten löschen können nur Admins.");
    return c.json({ ok: true as const, ...deleteStudent(db, c.req.param("studentId"), user.id) });
  });

  app.post("/classes/:id/roster", async (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "edit"); // Liste ändern: owner oder shared-edit
    const body = await readJson(c);
    if (typeof body.csv !== "string" || !body.csv.trim()) throw new HttpError(400, "Bitte eine CSV-Datei (Feld csv) mitsenden.");
    if (body.csv.length > 500_000) throw new HttpError(413, "Die CSV-Datei ist zu groß (höchstens 500 KB).");
    const entries = parseRoster(body.csv);
    if (entries.length === 0) {
      throw new HttpError(400, "In der CSV wurden keine Namen gefunden. Erwartet wird eine Kopfzeile wie „Vorname;Nachname;Account“.");
    }
    if (entries.length > MAX_ROSTER_ROWS) throw new HttpError(413, `Höchstens ${MAX_ROSTER_ROWS} Einträge pro Import.`);
    const added = importRoster(db, classId, entries, secret);
    return c.json({ added });
  });

  // --- Zuweisungen ---------------------------------------------------------

  app.get("/assignments", (c) => {
    const user = requireUser(c);
    if (user.role === "teacher") {
      const rows = all<AssignmentRowWithTitle & { done_count: number; student_count: number }>(
        db,
        `SELECT a.*, w.title AS ws_title,
           (SELECT COUNT(DISTINCT r.user_id) FROM results r
              JOIN memberships s ON s.user_id = r.user_id AND s.class_id = a.class_id AND s.role = 'student'
              WHERE r.assignment_id = a.id AND ${visibleSql("a", "r.user_id")}) AS done_count,
           ${recipientCountSql("a")} AS student_count
         FROM assignments a
         JOIN (${ACCESSIBLE_CLASSES_SQL}) acc ON acc.class_id = a.class_id
         LEFT JOIN worksheets w ON w.id = a.worksheet_id
         ORDER BY a.created_at DESC`,
        user.id, user.id,
      );
      // Teil-Hausaufgaben: Empfänger (nur noch Mitglieder der Klasse)
      const recipients = loadRecipients(db, { assignmentIds: rows.filter((r) => !r.group_id).map((r) => r.id), groupIds: rows.map((r) => r.group_id).filter((id): id is string => !!id) });
      const partial = rows.some((r) => r.audience === "students");
      const members = new Map<string, Set<string>>();
      if (partial) {
        for (const row of all<{ class_id: string; user_id: string }>(db, `SELECT m.class_id, m.user_id FROM memberships m JOIN (${ACCESSIBLE_CLASSES_SQL}) acc ON acc.class_id = m.class_id WHERE m.role = 'student'`, user.id, user.id)) {
          const set = members.get(row.class_id) ?? new Set<string>();
          set.add(row.user_id);
          members.set(row.class_id, set);
        }
      }
      const body: TeacherAssignment[] = rows.map((r) => {
        const list = recipientList(recipientsOf(recipients, r), members.get(r.class_id) ?? new Set());
        return { ...toAssignment(r, blockTitle), doneCount: Number(r.done_count), studentCount: Number(r.student_count), ...(list ? { recipients: list } : {}) };
      });
      return c.json(body);
    }
    return c.json(studentAssignments(user.id, false));
  });

  /**
   * Hausaufgaben eines Kindes. Mit zurückgezogenen Werkstatt-Übungen sieht das Kind sie nicht (es ließe sich nie erledigen);
   * keepWithdrawn = true behält sie (Kennzeichen withdrawn) – nur für den Ergebnisbildschirm der gerade gespielten Zuweisung.
   */
  function studentAssignments(userId: string, keepWithdrawn: boolean, onlyId?: string): StudentAssignment[] {
    const rows = all<AssignmentRowWithTitle & { rounds: number; best_score: number | null; tasks: number | null; lesson_days: string | null; ws_data: string | null; teacher_name: string | null }>(
      db,
      `SELECT a.*, w.title AS ws_title, w.data_json AS ws_data, x.rounds, x.best_score, x.tasks, cl.lesson_days, tu.name AS teacher_name
       FROM assignments a
       JOIN memberships m ON m.class_id = a.class_id AND m.user_id = ?
       JOIN classes cl ON cl.id = a.class_id AND ${visibleSql("a", "m.user_id")}
       LEFT JOIN worksheets w ON w.id = a.worksheet_id
       LEFT JOIN users tu ON tu.id = a.created_by
       LEFT JOIN (SELECT assignment_id, COUNT(*) AS rounds, MAX(score) AS best_score, SUM(total) AS tasks FROM results WHERE user_id = ? AND assignment_id IS NOT NULL GROUP BY assignment_id) x
         ON x.assignment_id = a.id
       ${onlyId ? "WHERE a.id = ?" : ""}
       ORDER BY a.created_at DESC`,
      userId, userId, ...(onlyId ? [onlyId] : []),
    );
    // gemischter Teil (options.mix): erst zurückgezogen, wenn ALLE seine Übungen zurückgezogen sind (partWithdrawn)
    // Serie: erst zurückgezogen, wenn ALLE ihre Aufgaben aus zurückgezogenen Übungen stammen (sonst spielt das Kind den Rest)
    // Die Umrechnung teilt die Vorschau (kern/server/homework.ts): Kind und Kindersicht laufen nicht auseinander.
    return rows.filter((r) => keepWithdrawn || !homeworkWithdrawn(catalog, r)).map((r) => ({
      ...toStudentAssignment(r, blockTitle, catalog),
      ...(r.teacher_name ? { teacherName: r.teacher_name } : {}),
      ...(parseLessonDays(r.lesson_days).length ? { atLesson: true as const } : {}),
      ...(keepWithdrawn && homeworkWithdrawn(catalog, r) ? { withdrawn: true as const } : {}),
    }));
  }

  /**
   * Hausaufgaben einer ganzen Klasse für die Kindersicht der Lehrkraft (class-preview.ts): alles offen, ohne Stand eines
   * Kindes. Teil-Hausaufgaben (audience = "students") tragen das Kennzeichen `partial` („Nur für einige Kinder“).
   */
  function classAssignments(classId: string): PreviewAssignment[] {
    const rows = all<HomeworkRow>(
      db,
      `SELECT a.*, w.title AS ws_title, w.data_json AS ws_data, cl.lesson_days, tu.name AS teacher_name
       FROM assignments a
       JOIN classes cl ON cl.id = a.class_id
       LEFT JOIN worksheets w ON w.id = a.worksheet_id
       LEFT JOIN users tu ON tu.id = a.created_by
       WHERE a.class_id = ?
       ORDER BY a.created_at DESC`,
      classId,
    );
    return rows.filter((r) => !homeworkWithdrawn(catalog, r)).map((r) => ({
      ...toStudentAssignment(r, blockTitle, catalog),
      ...(r.teacher_name ? { teacherName: r.teacher_name } : {}),
      ...(parseLessonDays(r.lesson_days).length ? { atLesson: true as const } : {}),
      ...(r.audience === "students" ? { partial: true as const } : {}),
    }));
  }

  /**
   * Stand EINER Zuweisung für den Ergebnisbildschirm nach der Runde: auch wenn die Übung inzwischen zurückgezogen
   * (state "withdrawn", Daten mit withdrawn: true) oder die Hausaufgabe gelöscht wurde (state "deleted", ohne Daten).
   */
  app.get("/assignments/:id/state", (c) => {
    const user = requireUser(c);
    if (user.role !== "student") throw new HttpError(403, "Nur für Schüler:innen.");
    const [assignment] = studentAssignments(user.id, true, c.req.param("id"));
    const body: AssignmentRoundState = assignment ? { state: assignment.withdrawn ? "withdrawn" : "active", assignment } : { state: "deleted" };
    return c.json(body);
  });

  app.post("/assignments", async (c) => {
    const user = requireTeacher(c);
    const body = await readJson(c);
    const input = body as Partial<Record<keyof NewAssignment, unknown>>;
    if (typeof input.classId !== "string") throw new HttpError(400, "classId fehlt.");
    const classId = input.classId;
    // Sichtbarkeit vorab (404 für fremde Klassen); das eigentliche Recht prüft requireAssignAccess unten.
    const pre = classAccess(db, classId, user);
    if (!pre.exists || (pre.access === "none" && !pre.member)) throw new HttpError(404, "Diese Klasse gibt es nicht.");
    const kind = input.kind ?? "block";
    if (kind !== "block" && kind !== "worksheet") throw new HttpError(400, "Unbekannte Art der Zuweisung (kind).");
    if (!isLevel(input.level)) throw new HttpError(400, "Die Stufe muss 1, 2 oder 3 sein.");
    let blockId: string | null = null;
    let worksheet: WorksheetRow | undefined;
    let level = input.level;
    let count: number;
    if (kind === "block") {
      const block = readyBlock(catalog, input.blockId);
      if (!block) throw new HttpError(400, NOT_READY);
      if (!isInt(input.count, 3, 20)) throw new HttpError(400, "Die Anzahl der Aufgaben muss zwischen 3 und 20 liegen.");
      blockId = block.id;
      level = clampLevel(input.level, block.levels);
      count = input.count;
    } else {
      // nur eigene Übungsblätter; Anzahl = Aufgaben des Blatts
      worksheet = typeof input.worksheetId === "string"
        ? get<WorksheetRow>(db, "SELECT * FROM worksheets WHERE id = ? AND owner_id = ?", input.worksheetId, user.id)
        : undefined;
      if (!worksheet) throw new HttpError(400, "Diese Aufgabenserie gibt es nicht (oder sie gehört dir nicht).");
      count = (parseJson<{ items: unknown[] }>(worksheet.data_json)?.items ?? []).length;
    }
    const dueDate = input.dueDate ?? null;
    if (dueDate !== null && !isIsoDate(dueDate)) throw new HttpError(400, "Das Fälligkeitsdatum muss im Format JJJJ-MM-TT sein.");
    let note: string | null = null;
    if (input.note !== undefined && input.note !== null) {
      if (typeof input.note !== "string" || input.note.length > 500) throw new HttpError(400, "Der Hinweis darf höchstens 500 Zeichen haben.");
      note = input.note.trim() || null;
    }
    const row: AssignmentRowWithTitle = {
      id: newId(),
      class_id: classId,
      kind,
      block_id: blockId,
      worksheet_id: worksheet?.id ?? null,
      level,
      count,
      due_date: dueDate,
      note,
      created_by: user.id,
      created_at: nowIso(),
      ws_title: worksheet?.title ?? null,
    };
    transaction(db, () => {
      // owner/shared-edit – oder Klasse ohne Owner: dann wird die zuweisende Lehrkraft Owner (gleiche Transaktion)
      requireAssignAccess(db, classId, user);
      run(
        db,
        "INSERT INTO assignments (id, class_id, kind, block_id, worksheet_id, level, count, due_date, note, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        row.id, row.class_id, row.kind, row.block_id, row.worksheet_id, row.level, row.count, row.due_date, row.note, row.created_by, row.created_at,
      );
    });
    const body201: Assignment = toAssignment(row, blockTitle);
    return c.json(body201, 201);
  });

  app.put("/assignments/:id/due", async (c) => {
    const user = requireTeacher(c);
    setDueDateChecked(db, user, { assignmentId: c.req.param("id") }, (await readJson(c)).dueDate);
    return c.json({ ok: true as const });
  });

  // „Kinder ändern …“ an einer Hausaufgabe für einzelne Kinder (neue vollständige Liste)
  app.put("/assignments/:id/recipients", async (c) => {
    const user = requireTeacher(c);
    return c.json(setRecipients(db, user, { assignmentId: c.req.param("id") }, (await readJson(c)).studentIds));
  });

  app.delete("/assignments/:id", (c) => {
    const user = requireTeacher(c);
    const assignment = get<AssignmentRow>(db, "SELECT * FROM assignments WHERE id = ?", c.req.param("id"));
    if (!assignment) throw new HttpError(404, "Diese Zuweisung gibt es nicht.");
    const info = classAccess(db, assignment.class_id, user);
    if (info.access === "none") throw new HttpError(404, "Diese Zuweisung gibt es nicht.");
    // Löschen: Owner – oder wer sie mit shared-edit selbst gestellt hat
    const mayDelete = mayChangeOwn(info.access, assignment.created_by, user.id);
    if (!mayDelete) throw new HttpError(403, "Diese Zuweisung darf nur die betreuende Lehrkraft (oder wer sie gestellt hat) löschen.");
    run(db, "DELETE FROM assignments WHERE id = ?", assignment.id);
    return c.json({ ok: true as const });
  });

  // Zurückgezogene Werkstatt-Übungen (Titel „… (zurückgezogen)“): damit Serien-/Plan-Editor statt der ID den Titel zeigen
  app.get("/withdrawn-blocks", (c) => {
    requireTeacher(c);
    return c.json([...catalog.values()].filter((b) => b.withdrawn).map((b) => ({ id: b.id, title: b.title })));
  });

  // --- Fortschritt ---------------------------------------------------------

  app.get("/progress", (c) => {
    const user = requireUser(c);
    // Lehrkräfte können üben, ihre Ergebnisse werden aber nicht gespeichert.
    if (user.role === "teacher") return c.json([] as BlockProgress[]);
    // je Kind im Zwischenspeicher (60 s); ungültig bei seiner nächsten Runde und jeder anderen Änderung (kern/server/cache.ts)
    return cachedKidJson(c, db, user.id, () => {
      // „sicher“ je Übung nach derselben Regel wie im Lernstand (server/lernstand.ts sureBlocks)
      // dazu die höchste sichere Stufe (levelStatusIn) – Stufenpunkte und „sicher bis …“ der Startseite wie in „Mein Fortschritt“
      // dazu die letzten Aufgaben je Stufe (recent) aus denselben Runden: Leiste „Ziel sicher“ und Runde „bis ich sicher bin“
      const { state, recent } = kidStand(db, catalog, user.id);
      const body: BlockProgress[] = (loadBlockStates(db, [user.id], catalog).get(user.id) ?? []).map((item) => {
        const top = Math.max(0, ...(state?.levels.get(item.blockId) ?? []));
        const last = recent(item.blockId);
        return { ...item, ...(state?.blocks.has(item.blockId) ? { sure: true } : {}), ...(state?.gaps.has(item.blockId) ? { gap: true } : {}), sureLevel: top as BlockProgress["sureLevel"], ...(last ? { recent: last } : {}) };
      });
      return body;
    });
  });

  // Wochenzeile und letzte Runde je Übung (nur eigene Daten; Lehrkräfte üben ohne Speichern → leer)
  app.get("/progress/summary", (c) => {
    const user = requireUser(c);
    const empty: ProgressSummary = { week: { rounds: 0, mastered: 0 }, last: [] };
    if (user.role === "teacher") return c.json(empty);
    return cachedKidJson(c, db, user.id, () => progressSummary(user, today(c)));
  });

  const progressSummary = (user: UserRow, day: string): ProgressSummary => {
    const since = weekStart(day);
    const rounds = get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results WHERE user_id = ? AND created_at >= ?", user.id, since)!.n;
    const mastered = get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM block_states WHERE user_id = ? AND mastered_at >= ?", user.id, since)!.n;
    const rows = all<Pick<ResultRow, "block_id" | "created_at" | "level" | "correct" | "total" | "items_json">>(
      db,
      `SELECT block_id, created_at, level, correct, total, items_json FROM results
       WHERE user_id = ? AND kind = 'block' AND block_id IS NOT NULL ORDER BY created_at DESC, id DESC LIMIT 3000`,
      user.id,
    );
    const last: ProgressSummary["last"] = [];
    const seen = new Set<string>();
    for (const row of rows) {
      const blockId = row.block_id!;
      if (seen.has(blockId) || !catalog.get(blockId)) continue;
      const entry = historyRun(row);
      if (!entry) continue;
      seen.add(blockId);
      last.push({ ...entry, blockId });
    }
    const body: ProgressSummary = { week: { rounds: Number(rounds), mastered: Number(mastered) }, weekGoal: weekGoal(db, user.id), last };
    return body;
  };

  // Wochenziel ändern (Kind): 2, 3, 4 Tage oder 0 = aus; null = Vorgabe nach Jahrgang
  app.put("/me/week-goal", async (c) => {
    const user = requireUser(c);
    if (user.role !== "student") throw new HttpError(403, "Das Wochenziel gibt es nur für Schüler:innen.");
    const body = await readJson(c);
    setGoal(db, user.id, body.goal ?? null);
    return c.json(weekGoal(db, user.id));
  });

  // Verlauf einer Übung: letzte Runden (neueste zuerst) und Fehlerarten der letzten 3 Runden – nur eigene Daten
  app.get("/progress/:blockId/history", (c) => {
    const user = requireUser(c);
    const blockId = c.req.param("blockId");
    const limitRaw = Number(c.req.query("limit") ?? 5);
    const limit = Number.isInteger(limitRaw) && limitRaw >= 1 && limitRaw <= 20 ? limitRaw : 5;
    const body: BlockHistory = { runs: [], mistakes: [] };
    if (user.role === "teacher" || !catalog.get(blockId)) return c.json(body);
    const rows = all<Pick<ResultRow, "created_at" | "level" | "correct" | "total" | "items_json" | "mistakes_json">>(
      db,
      `SELECT created_at, level, correct, total, items_json, mistakes_json FROM results
       WHERE user_id = ? AND kind = 'block' AND block_id = ? ORDER BY created_at DESC, id DESC LIMIT 60`,
      user.id, blockId,
    );
    const own = rows.filter((row) => historyRun(row) !== null);
    body.runs = own.slice(0, limit).map((row) => historyRun(row)!);
    const byCode = new Map<string, RoundMistake & { rounds: number }>();
    for (const row of own.slice(0, 3)) {
      for (const item of canonicalMistakes([blockId], parseJson<RoundMistake[]>(row.mistakes_json ?? null) ?? [])) {
        const seen = byCode.get(item.code);
        if (seen) { seen.n += item.n; seen.fixed += item.fixed ?? 0; seen.rounds += 1; }
        else byCode.set(item.code, { code: item.code, tag: item.tag, ...(item.rule ? { rule: item.rule } : {}), n: item.n, fixed: item.fixed ?? 0, rounds: 1 });
      }
    }
    body.mistakes = [...byCode.values()].sort((a, b) => b.rounds - a.rounds || b.n - a.n);
    return c.json(body);
  });

  app.post("/results", async (c) => {
    const user = requireUser(c);
    const body = await readJson(c);
    const input = body as Partial<Record<keyof SessionResult, unknown>>;
    const kind = input.kind ?? "block";
    if (kind !== "block" && kind !== "worksheet") throw new HttpError(400, "Unbekannte Art der Runde (kind).");
    if (!isLevel(input.level)) throw new HttpError(400, "Die Stufe muss 1, 2 oder 3 sein.");
    const startLevel = input.level;
    // Probearbeit (Kind): zählt wie eine normale Runde, trägt aber den festen Titel, kein Protokoll, keinen Plan, keine Hausaufgabe
    if (input.probe !== undefined && typeof input.probe !== "boolean") throw new HttpError(400, "probe ist ungültig.");
    const probe = input.probe === true && user.role === "student";
    if (input.probe === true && kind !== "block") throw new HttpError(400, "Eine Probearbeit ist eine Runde aus Übungen (kind block).");
    const now = nowIso();
    // Idempotenzschlüssel der Runde (Client: Pending-Schlüssel): dieselbe Runde wird je Person höchstens einmal gespeichert,
    // eine Wiederholung (Doppel-Flush, zwei Tabs, „Nochmal speichern“) bekommt dieselbe Antwort
    const roundKey = typeof input.roundId === "string" && /^[A-Za-z0-9_-]{6,80}$/.test(input.roundId) ? input.roundId : null;
    if (roundKey && user.role === "student") {
      const again = get<{ response_json: string | null }>(db, "SELECT response_json FROM results WHERE user_id = ? AND round_key = ?", user.id, roundKey);
      if (again?.response_json) return c.json(JSON.parse(again.response_json));
    }

    // Aufgabenserie bzw. gemischte Runde: Aufgaben zurückgezogener Werkstatt-Übungen weglassen (samt Protokoll-Eintrag), damit
    // der Rest gespeichert wird statt an einem fehlenden Teil zu scheitern
    let rawItems: unknown = input.items;
    let rawLogIn: unknown = input.log;
    /**
     * Position jeder Aufgabe unter den zählenden Aufgaben der Runde des Kindes (ohne „Ähnliche Aufgaben“ – so zählt auch die
     * pausierte Runde ihre Ergebnisse); bleibt beim Weglassen zurückgezogener Übungen erhalten
     */
    let regular = 0;
    let positions: number[] | null = Array.isArray(input.items) ? input.items.map((entry) => ((entry as { twin?: unknown } | null)?.twin === true ? -1 : regular++)) : null;
    const regularTotal = regular;
    if (Array.isArray(input.items) && (kind === "worksheet" || (input.mix !== undefined && input.mix !== null))) {
      const keep = input.items.map((entry) => { const id = (entry as { blockId?: unknown } | null)?.blockId; return !(typeof id === "string" && catalog.get(id)?.withdrawn); });
      // Runde nur aus zurückgezogenen Übungen: nichts zu werten – kein Fehler (sonst scheitert „Nochmal speichern“ endlos)
      if (input.items.length > 0 && !keep.some(Boolean)) return c.json({ saved: false, reason: "withdrawn" } satisfies SessionResultNotSaved);
      if (keep.some((k) => !k) && keep.some(Boolean)) {
        rawItems = input.items.filter((_, index) => keep[index]);
        positions = positions!.filter((_, index) => keep[index]);
        if (Array.isArray(input.log) && input.log.length === keep.length) rawLogIn = input.log.filter((_, index) => keep[index]);
      }
    }
    // Aufgaben prüfen und nach Block gruppieren (Block-Runde: ein Block; Übungsblatt: je Aufgabe ihr Block)
    let items: ItemResult[];
    let blockId: string | null = null;
    let worksheet: WorksheetRow | undefined;
    /** gemischte Runde (Eintrag eines Trainingsplans): Übungen, Titel */
    let mix: string[] | null = null;
    let mixTitle: string | null = null;
    try {
      if (kind === "block") {
        // Entwürfe darf nur testen, wer Entwürfe sehen darf (Lehrkraft mit Recht „Aufgaben prüfen“ oder Admin); gespeichert wird nichts
        const block = readyBlock(catalog, input.blockId) ?? withdrawnBlock(catalog, input.blockId) ?? (user.role === "teacher" ? viewableBlock(catalog, input.blockId, canSeeDrafts(db, config, user)) : undefined);
        if (!block) throw new HttpError(400, NOT_READY);
        if (user.role === "student" && !visibleIn(block, personNiveau(db, user.id)) && !assignedTo(db, user.id, block.id)) throw new HttpError(403, NOT_IN_COURSE);
        // „Frei üben“ je Klasse: nicht freigegebene Übungen nimmt der Server nicht an; Zugewiesenes (Hausaufgabe, Plan, Serie, Zum Üben) deckt `assigned` ab
        if (user.role === "student" && !freiDarf(db, user, block, catalog, assignedTo)) throw new HttpError(403, FREI_GESPERRT);
        blockId = block.id;
        if (input.mix !== undefined && input.mix !== null) {
          if (!Array.isArray(input.mix) || input.mix.length < 2 || input.mix.length > SHEET_MIX_BLOCKS || !input.mix.every((id) => typeof id === "string")) {
            throw new HttpError(400, `mix: Liste mit 2–${SHEET_MIX_BLOCKS} Übungen.`);
          }
          if (input.mix[0] !== block.id) throw new HttpError(400, "mix: die erste Übung muss blockId sein.");
          // gemischte Runde: auch die weiteren Übungen müssen frei oder zugewiesen sein, unabhängig von assignmentId/sheetId
          // (die kann das Kind frei angeben); Hausaufgaben- und Plan-Mischungen erkennt `assignedTo` als zugewiesen
          if (user.role === "student") {
            for (const id of input.mix as string[]) {
              const other = catalog.get(id);
              if (other && !freiDarf(db, user, other, catalog, assignedTo)) throw new HttpError(403, FREI_GESPERRT);
            }
          }
          mix = [...new Set(input.mix as string[])];
          items = validateWorksheetItems(rawItems, catalog);
          if (items.some((item) => !mix!.includes(item.blockId!))) throw new HttpError(400, "Die Aufgaben passen nicht zu den Übungen der Runde (mix).");
          if (typeof input.title === "string" && input.title.trim()) mixTitle = input.title.replace(/\s+/g, " ").trim().slice(0, 120);
        } else {
          items = validateItems(input.items, block);
        }
      } else {
        worksheet = typeof input.worksheetId === "string" ? get<WorksheetRow>(db, "SELECT * FROM worksheets WHERE id = ?", input.worksheetId) : undefined;
        const allowed = worksheet && (user.role === "teacher" ? worksheet.owner_id === user.id : studentCanOpenWorksheet(db, worksheet.id, user.id));
        if (!worksheet || !allowed) throw new HttpError(404, "Diese Aufgabenserie gibt es nicht (mehr).");
        items = validateWorksheetItems(rawItems, catalog);
      }
    } catch (error) {
      if (error instanceof ItemValidationError) throw new HttpError(400, error.message);
      throw error;
    }
    // „Ähnliche Aufgaben“ (twin) sind Lernhilfe, kein Nachweis: zählen weder für Stand noch für „erledigt“ – samt
    // ihrem Protokoll-Eintrag weglassen (das Protokoll steht in derselben Reihenfolge wie items).
    let rawLog: unknown = rawLogIn;
    if (items.some((item) => item.twin)) {
      const twinAt = items.map((item) => !!item.twin);
      if (Array.isArray(rawLog) && rawLog.length === twinAt.length) rawLog = rawLog.filter((_, index) => !twinAt[index]);
      if (positions && positions.length === twinAt.length) positions = positions.filter((_, index) => !twinAt[index]);
      items = items.filter((item) => !item.twin);
      if (!items.length) throw new HttpError(400, "Eine Runde braucht mindestens eine Aufgabe, die zählt.");
    }
    // Pausierte Runde derselben Quelle: deren gesicherte Ergebnisse gelten (nicht die des Clients); liegt der Client
    // zurück (anderes Fenster ist weiter), 409 – die pausierte Runde bleibt dann stehen.
    const settled = user.role === "student" && !probe ? settlePaused(db, user.id, resultSource(input), items, input.log, positions && positions.length === items.length && positions.every((at) => at >= 0) ? { positions, total: regularTotal } : undefined) : { items, finish: null };
    if (settled.duplicate) return c.json({ saved: false, reason: "duplicate", message: DUPLICATE_ROUND_TEXT } satisfies SessionResultNotSaved);
    items = settled.items;
    const groups = new Map<string, ItemResult[]>();
    for (const item of items) {
      const id = mix ? item.blockId! : blockId ?? item.blockId!;
      groups.set(id, [...(groups.get(id) ?? []), item]);
    }
    // Geräte mit alter App schicken Fehlerarten ohne Kennung (nur Stichwort): gleich zur Kennung der Übung zusammenführen
    const mistakes = canonicalMistakes([...groups.keys()], validateMistakes(input.mistakes));
    /** Stand je betroffenem Block fortschreiben: applyRun, sessions +1 je Block. */
    const advance = (stored: Map<string, StoredBlockState>): StoredBlockState[] =>
      [...groups].map(([id, blockItems]) => {
        const block = catalog.get(id)!;
        const base = stored.get(id) ?? { ...initialBlockState(block, kind === "block" ? startLevel : blockItems[0].level), sessions: 0 };
        return { ...applyRun(base, blockItems, block, now), sessions: base.sessions + 1 };
      });

    if (user.role === "teacher") {
      // Lehrkräfte können üben: Stand ab Startstufe berechnen, aber nichts speichern.
      const fake: BlockProgress = advance(new Map())[0];
      return c.json(fake);
    }

    // Übungsseite der Klasse: zählt als freies Üben (keine Zuweisung); sheet_id nur, wenn der Klasse freigegeben –
    // dazu die Zeile des Plans (entry_key), wenn sie zum Plan und zur Runde passt (daraus folgt „geschafft“).
    let sheetId: string | null = null;
    let entryKey: string | null = null;
    const viaSheet = !probe && typeof input.sheetId === "string" && input.sheetId !== "";
    if (viaSheet && sheetSharedWithStudent(db, input.sheetId as string, user.id)) {
      const view = input.entryKey !== undefined && input.entryKey !== null ? studentPlanView(db, catalog, deps.builtinSheets ?? [], user.id, input.sheetId as string) : undefined;
      const run = { kind: kind as "block" | "worksheet", blockId, worksheetId: worksheet?.id ?? null, mix: mix !== null };
      if (view && entryKeyFits(view, catalog, input.entryKey, run)) entryKey = input.entryKey;
      // Aufgabenserie: nur als Zeile des Plans (sonst bleibt es eine freigegebene Serie)
      if (kind === "block" || entryKey) sheetId = input.sheetId as string;
    }

    let assignmentId: string | null = null;
    if (!probe && !viaSheet && input.assignmentId !== undefined && input.assignmentId !== null) {
      if (typeof input.assignmentId !== "string") throw new HttpError(400, "assignmentId ist ungültig.");
      const part = get<{ block_id: string | null; worksheet_id: string | null; options_json: string | null }>(
        db,
        `SELECT a.block_id, a.worksheet_id, a.options_json FROM assignments a JOIN memberships m ON m.class_id = a.class_id AND m.user_id = ?
         WHERE a.id = ? AND a.kind = ? AND ${visibleSql("a", "m.user_id")}`,
        user.id, input.assignmentId, kind,
      );
      let fits = false;
      if (part && kind === "worksheet") {
        // Serie: dieselbe Serie, und die Aufgaben stammen aus ihren Übungen
        const own = new Set(seriesBlockIds(worksheet!.data_json));
        fits = part.worksheet_id === worksheet!.id && items.every((item) => !item.blockId || own.has(item.blockId));
      } else if (part) {
        const partMix = parseOptions(part.options_json).mix ?? [];
        const played = mix ?? (blockId ? [blockId] : []);
        if (partMix.length > 1) {
          // gemischter Teil: die Runde übt genau die verfügbaren Übungen des Teils (zurückgezogene fallen weg) – eine
          // Einzelübung „erledigt“ ihn nicht, fremde Übungen in mix auch nicht
          const gone = (id: string) => catalog.get(id)?.withdrawn === true;
          fits = played.length > 0 && played.every((id) => partMix.includes(id)) && partMix.filter((id) => !gone(id)).every((id) => played.includes(id));
        } else {
          fits = mix === null && part.block_id === blockId;
        }
      }
      // Unbekannte/fremde/unpassende Zuweisung (z. B. inzwischen gelöscht): Ergebnis trotzdem speichern, nur ohne Bezug.
      if (fits) assignmentId = input.assignmentId;
    }

    // Titel einer Mischrunde (Kinder-Client): nur, wenn er ein echter Eintragstext ist (Plan-Zeile bzw. Teil der Hausaufgabe) –
    // sonst landete ungeprüfter Freitext in der Lehrkraft-Ansicht
    if (probe) mixTitle = OWN_TEST_ROUND_TITLE;
    else if (mixTitle) {
      const texts = new Set<string>();
      const norm = (text: string) => text.replace(/\s+/g, " ").trim().slice(0, 120);
      if (assignmentId) {
        const title = parseOptions(get<{ options_json: string | null }>(db, "SELECT options_json FROM assignments WHERE id = ?", assignmentId)?.options_json).title;
        if (title) texts.add(norm(title));
      }
      if (sheetId) {
        const view = studentPlanView(db, catalog, deps.builtinSheets ?? [], user.id, sheetId);
        view?.sections.forEach((section) => section.items.forEach((item) => { if (item.mix && item.text) texts.add(norm(item.text)); }));
      }
      if (!texts.has(mixTitle)) mixTitle = null;
    }

    // Lösungsprotokoll (optional): nur gespeichert, wenn es formal passt und Protokolle aktiviert sind.
    let logJson: string | null = null;
    if (config.attemptLogDays > 0 && !probe) {
      const checked = validateLog(rawLog, items.length);
      if (checked.log) logJson = JSON.stringify(checked.log);
      else if (checked.reason) console.warn(`[results] Protokoll verworfen (${blockId ?? worksheet?.id}): ${checked.reason}`);
    }

    const correct = items.filter((item) => item.outcome !== "failed").length;
    let resultId = 0;
    const saved = transaction(db, (): BlockProgress => {
      // Stand der Übungen dieser Runde VOR dem Speichern (Lernstand-Regel) – daraus erkennt der Player „Stufe neu sicher“
      const standBefore = sureState(db, catalog, [user.id]).get(user.id);
      resultId = Number(run(
        db,
        `INSERT INTO results (user_id, kind, block_id, worksheet_id, title, level, assignment_id, correct, total, score, created_at, items_json, log_json, sheet_id, entry_key, mistakes_json, round_key)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        user.id, kind, blockId, worksheet?.id ?? null, worksheet?.title ?? (probe ? OWN_TEST_ROUND_TITLE : mixTitle), startLevel, assignmentId,
        correct, items.length, runScore(items), now, JSON.stringify(items), logJson, sheetId, entryKey,
        mistakes.length ? JSON.stringify(mistakes) : null, roundKey,
      ).lastInsertRowid);
      const stored = new Map((loadBlockStates(db, [user.id], catalog).get(user.id) ?? []).filter((s) => groups.has(s.blockId)).map((s) => [s.blockId, s]));
      const next = advance(stored);
      for (const state of next) {
        saveBlockState(db, user.id, state);
        // neu gemeistert (höhere Stufe als vorher): Zeitpunkt für die Wochenzeile
        if (state.mastered > (stored.get(state.blockId)?.mastered ?? 0)) run(db, "UPDATE block_states SET mastered_at = ? WHERE user_id = ? AND block_id = ?", now, user.id, state.blockId);
      }
      settled.finish?.();
      // Block-Runde: Stand dieses Blocks. Übungsblatt: Stand des Blocks der ersten Aufgabe (alle Stände über GET /api/progress).
      const { state, recent } = kidStand(db, catalog, user.id);
      const standOf = (st: typeof state, id: string): RoundStandSide => ({ sure: !!st?.blocks.has(id), sureLevel: Math.max(0, ...(st?.levels.get(id) ?? [])) as RoundStandSide["sureLevel"] });
      const answer: BlockProgress = {
        ...next[0], ...(state?.blocks.has(next[0].blockId) ? { sure: true } : {}), sureLevel: standOf(state, next[0].blockId).sureLevel,
        // die letzten Aufgaben je Stufe nach dieser Runde: so startet die nächste Runde „bis ich sicher bin“ ohne neues Laden
        ...(recent(next[0].blockId) ? { recent: recent(next[0].blockId) } : {}),
        // alle Übungen der Runde (gemischte Runde, Serie): Stand vorher und nachher nach der Lernstand-Regel
        stand: next.map((entry) => ({ blockId: entry.blockId, before: standOf(standBefore, entry.blockId), after: standOf(state, entry.blockId) })),
      };
      // Antwort für Wiederholungen mit demselben Schlüssel – in derselben Transaktion, damit es keine Zeile ohne Antwort gibt
      if (roundKey) run(db, "UPDATE results SET response_json = ? WHERE id = ?", JSON.stringify(answer), resultId);
      return answer;
    });
    // Fehler-Auswertung der Admins (server/fehler.ts): falsche Eingaben gleich mitzählen
    if (logJson && resultId) indexNewResult(db, resultId, JSON.parse(logJson), now);
    afterRoundSaved(db, catalog, user.id, now);
    return c.json(saved);
  });

  /** Zeitraum für „Am meisten geübt“ aus ?aktiv=…, sonst diese Woche */
  const activePeriod = (value: string | undefined): ActivePeriod => (ACTIVE_PERIODS.includes(value as ActivePeriod) ? (value as ActivePeriod) : "week");

  app.get("/dashboard", (c) => {
    const user = requireTeacher(c);
    // Zwischenspeicher je Lehrkraft; hängt an ihren Klassen (neue Runde dort) und ihrem eigenen Tag
    return cachedJson(c, db, [userTag(user.id), ...listClassesFor(db, user).map((info) => classTag(info.id))], () => buildDashboard(db, user, catalog, new Date(), activePeriod(c.req.query("aktiv"))), user.id);
  });

  // „Diese Woche“ einer Klasse (Lernstand → Übersicht): gleiche Grafik wie auf der Startseite, nur Kinder dieser Klasse
  app.get("/classes/:id/week", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "view");
    const back = Math.min(52, Math.max(0, Math.floor(Number(c.req.query("zurueck") ?? 0)) || 0));
    return c.json(weekActivity(db, classScope(classId), new Date(), back));
  });

  // „Diese Woche“ früherer Wochen (?zurueck=1 = die 7 Tage davor …, höchstens 52)
  app.get("/dashboard/week", (c) => {
    const user = requireTeacher(c);
    const back = Math.min(52, Math.max(0, Math.floor(Number(c.req.query("zurueck") ?? 0)) || 0));
    return c.json(weekActivity(db, teacherScope(user.id), new Date(), back));
  });

  // Säule in „Diese Woche“ angetippt: wer an diesem Tag geübt hat (?datum=YYYY-MM-DD, höchstens ein Jahr zurück)
  // unmögliche Tage wie 2026-02-30 (Date.parse machte daraus den 2. März) gelten nicht
  const validDay = (value: string) => { const d = new Date(value + "T12:00:00Z"); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value; };
  const dayParam = (value: string | undefined): string => {
    const today = localDate(new Date());
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !validDay(value) || value > today || value < localDate(new Date(), -371)) throw new HttpError(400, "Dieser Tag geht nicht.");
    return value;
  };
  const dayTitle = (id: string) => catalog.get(id)?.title?.replace(/(\s*\(zurückgezogen\))+$/, " (zurückgezogen)");
  app.get("/classes/:id/day", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "view");
    return c.json(dayActivity(db, classScope(classId), dayParam(c.req.query("datum")), dayTitle));
  });
  app.get("/dashboard/day", (c) => {
    const user = requireTeacher(c);
    return c.json(dayActivity(db, teacherScope(user.id), dayParam(c.req.query("datum")), dayTitle));
  });

  // „Gerade aktiv“ (übt gerade / eben online) – aus Zeitstempeln abgeleitet (server/live.ts), keine Dauerverbindung.
  // Übersicht: eigene Klassen wie /dashboard; eine Klasse: Recht Einsicht wie die Lernstand-Endpunkte.
  app.get("/live", (c) => {
    const user = requireTeacher(c);
    return c.json(liveActivity(db, teacherScope(user.id), catalog, new Date(), { demo: config.demoMode }));
  });
  app.get("/classes/:id/live", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "view");
    return c.json(liveActivity(db, classScope(classId), catalog, new Date(), { demo: config.demoMode }));
  });

  // Klassen-Übersicht: letzte Runden nur dieser Klasse („Zuletzt geübt“, wie auf der Startseite)
  app.get("/classes/:id/recent", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "view");
    return c.json(recentActivity(db, classScope(classId), (id) => catalog.get(id)?.title?.replace(/(\s*\(zurückgezogen\))+$/, " (zurückgezogen)")));
  });

  // Namenssperre für Aufgaben-Vorschauen der Lehrkraft in dieser Klasse: nur gesperrte fiktive Namen (server/name-guard.ts)
  app.get("/classes/:id/name-guard", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    const info = classAccess(db, classId, user);
    if (!info.exists || (info.access === "none" && !info.member)) throw new HttpError(404, "Diese Klasse gibt es nicht.");
    return c.json({ names: nameGuardForClasses(db, [classId]) });
  });

  // Klassenseite, Reiter „Lernstand“: Aufmerksamkeit und meist geübt nur für diese Klasse (Recht: Einsicht)
  app.get("/classes/:id/highlights", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id");
    requireClassAccess(db, classId, user, "view");
    return cachedJson(c, db, [classTag(classId)], () => buildClassHighlights(db, classId, catalog, new Date(), activePeriod(c.req.query("aktiv"))));
  });

  app.route("/worksheets", worksheetRoutes({ db, catalog }));

  app.route("/folders", folderRoutes({ db }));
  app.route("/sheets", sheetRoutes({ db, catalog, builtinSheets: deps.builtinSheets ?? [] }));
  app.route("/my-tests", ownTestRoutes({ db, catalog, mayPractice: (user, block) => freiDarf(db, user, block, catalog, assignedTo) }));
  app.route("/my-sheets", mySheetRoutes({ db, catalog, builtinSheets: deps.builtinSheets ?? [] }));
  app.route("/reports", reportRoutes({ db, config, catalog }));
  app.route("/admin/errors", errorRoutes({ db, config, catalog }));
  app.route("/admin/ferien", ferienAdminRoutes({ db, config }));
  app.route("/admin/sso", ssoAdminRoutes({ db, config, secret })); // Anmeldeanbieter (Verwaltung → „Anmeldung“, nur Admins)
  app.route("/admin/roster", rosterAdminRoutes({ db, config, secret })); // Schul-Import (CSV mit Klassenspalte, nur Admins)
  app.route("/admin/schule", adminSchoolRoutes({ db, config, catalog, builtinSheets: deps.builtinSheets ?? [] }));
  app.route("/admin/version", versionRoutes({ config }));
  app.route("/calendar", calendarRoutes({ db }));
  app.route("/admin/rights", rightsAdminRoutes({ db, config }));
  // Textkorrekturen eingebauter Übungen (vor /workshop: eigener Pfad)
  app.route("/workshop/textfixes", textFixRoutes({ db, config, catalog, onChange: () => invalidatePublished(db) }));
  app.route("/workshop", workshopRoutes({ db, config, catalog }));
  // KI der Werkstatt (server/workshop-ai.ts): Einstellungen/Verbrauch (Admin), Chat, Bilder
  app.route("/admin/ai", aiAdminRoutes({ db, config, secret }));
  app.route("/workshop/ai", workshopAiRoutes({ db, config, secret }));
  app.route("/workshop/images", workshopImageRoutes({ db, config, secret }));
  app.route("/admin/roles", rolesAdminRoutes({ db, config }));
  {
    const prints = deps.prints ?? createFingerprinter(deps.makeTask);
    app.route("/admin/reviews", reviewAdminRoutes({ db, config, catalog, prints }));
    app.route("/reviews", reviewBadgeRoutes({ db, catalog, prints }));
    // Entwürfe: Liste der Veröffentlichten (öffentlich) und Veröffentlichen/Zurückziehen (Admins), Prüfstand aus der Prüfung
    app.route("/content", contentPublishedRoutes({ db }));
    app.route("/admin/content", contentAdminRoutes({ db, config, catalog, prints }));
  }
  app.route("/assign", assignRoutes({ db, catalog, makeTask: deps.makeTask, builtinSheets: deps.builtinSheets ?? [] }));
  app.route("/groups", groupRoutes({ db, catalog }));
  app.route("/my-series", mySeriesRoutes({ db, catalog }));
  app.route("/paused", pausedRoutes({ db, catalog, builtinSheets: deps.builtinSheets ?? [] }));
  app.route("/plan-done", planDoneRoutes({ db }));
  app.route("/mcp", mcpAccessRoutes({ db, config }));
  app.route("/admin", mcpAdminRoutes({ db, config }));

  // Lernstand kapitelweise, Seite eines Kindes, „Mein Fortschritt“, Export (server/lernstand-routes.ts)
  app.route("/", lernstandRoutes({ db, catalog, builtinSheets: deps.builtinSheets ?? [], makeTask: deps.makeTask, secret }));
  app.route("/", myRoundsRoutes({ db, catalog, builtinSheets: deps.builtinSheets ?? [], mayPractice: (userId, block) => freiDarf(db, { id: userId, role: "student" }, block, catalog, assignedTo), canonical: (blockId, code) => legacyCode([blockId], code) })); // Kinder: „Fehler und Runden“
  app.route("/", examRoutes({ db }));
  app.route("/", challengeRoutes({ db, catalog, demo: config.demoMode }));
  app.route("/", freiUebenRoutes({ db, catalog, assigned: assignedTo }));
  app.route("/", duelRoutes({ db, catalog, demo: config.demoMode }));
  // Startseite der Kinder: Challenges, Duelle und Tests in einem Abruf (kern/server/home-cards.ts)
  app.route("/", homeCardRoutes({ db, catalog, exams: (user) => studentExamCards(db, user), examsSoon: (user) => studentExamsSoon(db, user), demo: config.demoMode }));
  // Kindersicht einer Klasse (Lehrkraft): reines GET, keine Daten echter Kinder, nichts wird geschrieben
  app.route("/", classPreviewRoutes({
    db, catalog, builtinSheets: deps.builtinSheets ?? [],
    assignments: classAssignments,
    series: (classId) => classSeriesFor(db, catalog, classId),
    worksheet: (classId, worksheetId) => classPreviewWorksheet(db, catalog, classId, worksheetId),
    exams: (classId) => classExamCards(db, classId),
    progress: (classId, zeitraum, niveau) => classProgressPreview(db, catalog, deps.builtinSheets ?? [], classId, zeitraum, niveau, config.demoMode ? DEMO_STUDENT_ID : undefined),
    demo: config.demoMode,
  }));
  app.route("/", praiseRoutes({ db, catalog, builtinSheets: deps.builtinSheets ?? [] }));

  app.all("*", () => {
    throw new HttpError(404, `Diese Adresse gibt es in der ${profil.name}-API nicht.`);
  });

  return app;
}
