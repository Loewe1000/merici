// Rückmeldungen „Ergibt keinen Sinn?“ aus dem Aufgaben-Player, Vorschläge „Aufgabentyp vorschlagen“ (Lehrkräfte) und
// allgemeines Feedback „Feedback zur App“ (angemeldete Lehrkräfte und Schüler:innen).
//
// Melden darf jede:r – auch ohne Anmeldung (öffentliche Übungsseiten/-blätter), gedrosselt je Person bzw. IP.
// Lesen, bearbeiten und löschen dürfen Admins (ADMIN_ACCOUNTS, im Demo-Modus die Demo-Lehrkraft) – alles. Für alle
// anderen gibt es die Gesamtliste nicht (404).
// Ausnahme: Aufgaben-Meldungen (kind „report“) von Schüler:innen sehen auch die Lehrkräfte ihrer Klassen (Zugriff
// owner/shared-*; die Klassen des Kindes laut AKTUELLEN Mitgliedschaften, nicht nach class_id beim Melden) unter
// /api/reports/class: mit Aufgabe, Eingaben und Kommentar, eigenem Status (teacher_status: neu/gesehen/erledigt, getrennt
// vom Status des Admins) und kurzer Notiz (teacher_note). Die interne Admin-Notiz (admin_note) bekommt keine Lehrkraft.
// Allgemeines Feedback (kind „feedback“) und Aufgabentyp-Vorschläge (kind „suggestion“) bleiben bei den Admins.

import { Hono, type Context } from "hono";
import { getConnInfo } from "@hono/node-server/conninfo";
import {
  FEEDBACK_CATEGORIES, REPORT_CATEGORIES, REPORT_SOURCES, REPORT_STATES, REPORT_STATUSES, SUGGESTION_INPUTS, TEACHER_REPORT_STATUSES,
  type TeacherReportList, type TeacherReportStatus, type FeedbackCategory, type FeedbackContext, type Report, type ReportCategory, type ReportContext, type ReportKind, type ReportList, type ReportSource, type ReportState, type ReportStatus,
  type SuggestionContext, type SuggestionInput,
} from "../src/shared/api-types.ts";
import type { Level } from "../src/content/types.ts";
import type { AppEnv } from "./api.ts";
import type { BlockCatalog } from "./blocks.ts";
import type { Config } from "./config.ts";
import { all, get, newId, nowIso, run, type Db, type ReportRow, type UserRow } from "./db.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { isAdmin } from "./sessions.ts";
import { bookGradeOf } from "@schule/kern/src/shared/grades.ts";
import { ACCESSIBLE_CLASSES_SQL } from "./access.ts";
import { listMine, markSeen, messagesFor, myUnreadCount, reporterConfirm, reporterReply, staffReply, syncReporterFromInternal } from "@schule/kern/server/tickets.ts";
import { readTask } from "@schule/luecken/server/log-compat.ts";

export const COMMENT_MIN = 3;
export const COMMENT_MAX = 500;
export const NOTE_MAX = 1000;
export const FEEDBACK_MAX = 1000;
export const COMPETENCE_MIN = 10;
export const COMPETENCE_MAX = 600;
const EXAMPLE_MAX = 1000;
const TOPIC_MAX = 120;
/** Aufgabe (JSON) höchstens so groß – größere werden ohne Aufgabe gespeichert (nur angemeldete Meldende; Anonyme speichern keine Aufgabe) */
export const MAX_TASK_BYTES = 20_000;
/** Erledigte Meldungen ohne Anmeldung werden nach so vielen Tagen gelöscht */
export const ANONYMOUS_KEEP_DAYS = 90;
/** Versuche und Eingaben zusammen höchstens so groß – sonst weggelassen */
const MAX_TRACE_BYTES = 40_000;
/** Meldungen je Person bzw. IP und Stunde */
export const REPORTS_PER_HOUR = 20;
/** alle Meldungen ohne Anmeldung zusammen je Stunde (falls die IP wechselt) */
const ANONYMOUS_PER_HOUR = 200;
const HOUR = 60 * 60 * 1000;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const bytes = (value: unknown) => Buffer.byteLength(JSON.stringify(value) ?? "");

/** Freitext säubern: Steuerzeichen raus, Leerraum zusammenfassen (Zeilenumbrüche bleiben) */
export function cleanText(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F​-‏‪-‮⁦-⁩]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const length = (text: string) => [...text].length;

/** Form eines taskKey: echte Schlüssel sind Base36-Hashes mit genau 14 Zeichen (geprüft an allen Übungen × Stufen × Seeds) – alles andere ist Freitext vom Gerät und wird weder gespeichert noch in MCP ausgegeben */
export const TASK_KEY_PATTERN = /^[a-z0-9]{14}$/;

function optionalString(value: unknown, max: number, pattern?: RegExp): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || value.length > max || (pattern && !pattern.test(value))) throw new HttpError(400, "Die Meldung enthält ungültige Angaben.");
  return value;
}

const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const numOrNull = (value: unknown) => value === null || finite(value);
const numList = (value: unknown, nullable = false): value is number[] => Array.isArray(value) && value.length <= 400 && value.every(nullable ? numOrNull : finite);
const isPt = (value: unknown) => Array.isArray(value) && value.length === 2 && value.every(finite);
const shortText = (value: unknown): value is string => typeof value === "string" && value.length <= 2000;

/** Passt die Eingabe zur Form von GapInput (kind + passende Felder)? Alles andere wird nicht gespeichert (sonst scheiterte später das Lesen). */
export function validGapInput(raw: unknown): boolean {
  if (!isObject(raw)) return false;
  switch (raw.kind) {
    case "number": case "term": case "equation": case "interval": return shortText(raw.text);
    case "select": return numOrNull(raw.index);
    case "bar": case "point": case "angle": case "slider": case "unitpoint": return numOrNull(raw.value);
    case "choice": return numList(raw.indices);
    case "sort": return numList(raw.order);
    case "match": return numList(raw.pairs, true);
    case "shade": return Array.isArray(raw.cells) && raw.cells.length <= 2000 && raw.cells.every(isPt);
    case "gridpoint": return raw.value === null || isPt(raw.value);
    case "pie": case "strip": case "boxplot": return raw.values === null || numList(raw.values);
    case "hist": case "konten": return numList(raw.values, true);
    case "kaestchen": return numList(raw.cells);
    case "freitext": return shortText(raw.text) && (raw.ruling === undefined || (isObject(raw.ruling) && (raw.ruling.v === "richtig" || raw.ruling.v === "falsch" || raw.ruling.v === "offen") && (raw.ruling.text === undefined || shortText(raw.ruling.text))));
    case "kisatz": return shortText(raw.text) && (raw.wahl === undefined || (Array.isArray(raw.wahl) && raw.wahl.length <= 12 && raw.wahl.every((w) => w === null || (typeof w === "string" && w.length <= 20)))) && (raw.unklar === undefined || typeof raw.unklar === "boolean")
      && (raw.ruling === undefined || (isObject(raw.ruling) && (raw.ruling.v === "richtig" || raw.ruling.v === "falsch" || raw.ruling.v === "unklar") && (raw.ruling.text === undefined || shortText(raw.ruling.text))));
    case "umstellen": return typeof raw.text === "string" && raw.text.length <= 60;
    case "kraftpfeile": return Array.isArray(raw.pfeile) && raw.pfeile.length <= 12 && raw.pfeile.every((p) => p === null || (Array.isArray(p) && p.length === 4 && p.every(finite))) && numList(raw.wahl);
    case "zeiger": return Array.isArray(raw.pfeile) && raw.pfeile.length <= 12 && raw.pfeile.every((p) => p === null || (Array.isArray(p) && p.length === 4 && p.every(finite)));
    case "feldlinien": return numOrNull(raw.index) && Array.isArray(raw.richtung) && raw.richtung.length <= 12 && raw.richtung.every((r) => r === 0 || r === 1 || r === -1) && Array.isArray(raw.winkel) && raw.winkel.length <= 12 && raw.winkel.every(numOrNull);
    case "schaltplan": return Array.isArray(raw.teile) && raw.teile.length <= 24 && raw.teile.every((t) => t === null || (isObject(t) && finite(t.x) && finite(t.y) && (t.dreh === 0 || t.dreh === 90 || t.dreh === 180 || t.dreh === 270))) && Array.isArray(raw.drahte) && raw.drahte.length <= 80 && raw.drahte.every((d) => Array.isArray(d) && d.length === 4 && d.every(finite)) && numList(raw.wahl) && numList(raw.umgelegt);
    case "strahlengang": return Array.isArray(raw.wege) && raw.wege.length <= 12 && raw.wege.every((w) => Array.isArray(w) && w.length <= 6 && w.every(isPt)) && Array.isArray(raw.punkte) && raw.punkte.length <= 6 && raw.punkte.every((p) => p === null || isPt(p));
    case "dreifinger": return Array.isArray(raw.wahl) && raw.wahl.length <= 3 && raw.wahl.every((w) => w === null || (Number.isInteger(w) && (w as number) >= 0 && (w as number) <= 5));
    case "groesse": return typeof raw.value === "string" && raw.value.length <= 40 && typeof raw.unit === "string" && raw.unit.length <= 40;
    case "kettenbau": return Array.isArray(raw.slots) && raw.slots.length <= 12 && raw.slots.every((id) => id === null || (typeof id === "string" && id.length <= 40)) && Array.isArray(raw.arrows) && raw.arrows.length <= 13 && raw.arrows.every((form) => form === null || (typeof form === "string" && form.length <= 20));
    case "circle": return raw.value === null || (isObject(raw.value) && isPt(raw.value.center) && finite(raw.value.r));
    case "curve": return Array.isArray(raw.points) && raw.points.length <= 10 && raw.points.every(isPt) && numOrNull(raw.level);
    case "eqchain": return Array.isArray(raw.steps) && raw.steps.length <= 100 && raw.steps.every(isObject) && shortText(raw.op) && shortText(raw.line) && (raw.field === "op" || raw.field === "line");
    default: return false;
  }
}

/** Kontext grob prüfen und auf erlaubte Felder/Größen kürzen (fehlerhafte Teile fallen weg, die Meldung bleibt).
 *  Ohne Anmeldung (anonymous) werden Aufgabe, Versuche und Eingaben gar nicht gespeichert (öffentlich, nicht prüfbar, gedrosselt nur je IP). */
export function sanitizeContext(raw: unknown, anonymous = false): ReportContext {
  const input = isObject(raw) ? raw : {};
  const source: ReportSource = REPORT_SOURCES.includes(input.source as ReportSource) ? (input.source as ReportSource) : "other";
  const state: ReportState = REPORT_STATES.includes(input.state as ReportState) ? (input.state as ReportState) : "edit";
  const context: ReportContext = { state, source };
  // beide Formen (Altform und Kern-Modell, log-compat.ts); gespeichert wird die Altform
  const task = readTask(input.task);
  if (!anonymous && task && task.steps.length > 0 && task.steps.every(isObject) && bytes(task) <= MAX_TASK_BYTES) {
    context.task = task;
  }
  const traceOk = (value: unknown) => bytes(value) <= MAX_TRACE_BYTES;
  if (!anonymous && Array.isArray(input.inputs) && input.inputs.length <= 400 && input.inputs.every(validGapInput) && traceOk(input.inputs)) {
    context.inputs = input.inputs as ReportContext["inputs"];
  }
  if (!anonymous && Array.isArray(input.steps) && input.steps.length <= 50 && traceOk(input.steps) && input.steps.every((step) =>
    step === null || (isObject(step) && Array.isArray(step.checks) && step.checks.every((check) => isObject(check) && Array.isArray(check.inputs) && check.inputs.every(validGapInput) && Array.isArray(check.status) && check.status.every((status) => typeof status === "string"))))) {
    context.steps = input.steps as ReportContext["steps"];
  }
  for (const flag of ["hintShown", "whyShown", "wayShown"] as const) if (input[flag] === true) context[flag] = true;
  if (typeof input.seed === "number" && Number.isInteger(input.seed) && input.seed >= 0 && input.seed <= 0xffffffff) context.seed = input.seed;
  if (typeof input.workshopVersion === "number" && Number.isInteger(input.workshopVersion) && input.workshopVersion >= 1 && input.workshopVersion <= 100000) context.workshopVersion = input.workshopVersion;
  if (typeof input.route === "string" && appRoute(input.route.slice(0, 200))) context.route = input.route.slice(0, 200);
  if (typeof input.title === "string") context.title = input.title.slice(0, 160);
  for (const field of ["taskNumber", "taskCount"] as const) {
    const value = input[field];
    if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 1000) context[field] = value;
  }
  return context;
}

/** Vorschlag prüfen; Pflicht: Thema (Katalog oder neues Thema). Wirft HttpError bei ungültigen Angaben. */
export function sanitizeSuggestion(raw: unknown): SuggestionContext {
  const input = isObject(raw) ? raw : {};
  const topic = isObject(input.topic) ? input.topic : null;
  let result: SuggestionContext["topic"];
  if (topic && typeof topic.newTopic === "string") {
    const text = cleanText(topic.newTopic);
    if (length(text) < 3 || length(text) > TOPIC_MAX) throw new HttpError(400, `Bitte das neue Thema mit 3–${TOPIC_MAX} Zeichen angeben.`);
    result = { newTopic: text };
  } else if (topic && typeof topic.label === "string") {
    const id = (value: unknown) => (typeof value === "string" && /^[a-z0-9][a-z0-9._-]{0,79}$/i.test(value) ? value : null);
    const grade = typeof topic.grade === "number" && Number.isInteger(topic.grade) && topic.grade >= 1 && topic.grade <= 13 ? bookGradeOf(topic.grade) : null;
    const label = cleanText(topic.label).slice(0, 200);
    if (!label || grade === null) throw new HttpError(400, "Bitte ein Thema wählen (Jahrgang und Kapitel) oder ein neues Thema eintragen.");
    result = { grade, chapterId: id(topic.chapterId), sectionId: id(topic.sectionId), label };
  } else {
    throw new HttpError(400, "Bitte ein Thema wählen (Jahrgang und Kapitel) oder ein neues Thema eintragen.");
  }
  const context: SuggestionContext = { topic: result };
  if (typeof input.example === "string") {
    const example = cleanText(input.example);
    if (length(example) > EXAMPLE_MAX) throw new HttpError(400, `Die Beispielaufgabe darf höchstens ${EXAMPLE_MAX} Zeichen haben.`);
    if (example) context.example = example;
  }
  if (Array.isArray(input.inputs)) {
    const inputs = [...new Set(input.inputs.filter((item): item is SuggestionInput => SUGGESTION_INPUTS.includes(item as SuggestionInput)))];
    if (inputs.length) context.inputs = inputs;
  }
  if (typeof input.fromBlockId === "string" && /^[a-z0-9][a-z0-9._-]{0,79}$/i.test(input.fromBlockId)) context.fromBlockId = input.fromBlockId;
  if (typeof input.route === "string" && appRoute(input.route.slice(0, 200))) context.route = input.route.slice(0, 200);
  return context;
}

/** Adresse innerhalb der App (#/…): nur Zeichen, die in App-Adressen vorkommen – sonst leer (kein Freitext über die Route) */
const appRoute = (value: string) => (value === "mcp" || /^#?\/[\w/#%.,:;=&?~+-]*$/.test(value) ? value : "");

/** Kontext des Feedbacks prüfen und kürzen (fehlerhafte Teile fallen weg); ohne Adresse bleibt die Route leer */
export function sanitizeFeedbackContext(raw: unknown): FeedbackContext {
  const input = isObject(raw) ? raw : {};
  const text = (value: unknown, max: number) => (typeof value === "string" ? cleanText(value).replace(/\n/g, " ").slice(0, max) : "");
  const context: FeedbackContext = { route: appRoute(text(input.route, 200)) };
  const pageTitle = text(input.pageTitle, 160);
  if (pageTitle) context.pageTitle = pageTitle;
  const viewport = input.viewport;
  if (isObject(viewport)) {
    const size = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 20_000 ? Math.round(value) : null);
    const w = size(viewport.w);
    const h = size(viewport.h);
    if (w !== null && h !== null) context.viewport = { w, h };
  }
  const userAgent = text(input.userAgent, 300);
  if (userAgent) context.userAgent = userAgent;
  return context;
}

export interface ParsedFeedback { category: FeedbackCategory; comment: string; context: FeedbackContext }

/** Feedback prüfen (App und MCP). Wirft HttpError bei ungültigen Angaben. */
export function parseFeedback(input: { category: unknown; comment: unknown; context: unknown }): ParsedFeedback {
  if (!FEEDBACK_CATEGORIES.includes(input.category as FeedbackCategory)) throw new HttpError(400, "Bitte wähle aus, worum es geht.");
  const comment = typeof input.comment === "string" ? cleanText(input.comment) : "";
  if (length(comment) < COMMENT_MIN) throw new HttpError(400, `Bitte schreib kurz (mindestens ${COMMENT_MIN} Zeichen), worum es geht.`);
  if (length(comment) > FEEDBACK_MAX) throw new HttpError(400, `Die Rückmeldung darf höchstens ${FEEDBACK_MAX} Zeichen haben.`);
  return { category: input.category as FeedbackCategory, comment, context: sanitizeFeedbackContext(input.context) };
}

/** Geprüftes Feedback speichern; Schüler:innen mit ihrer (ersten) Klasse wie bei Meldungen */
export function saveFeedback(db: Db, user: UserRow, feedback: ParsedFeedback): string {
  const classId = user.role === "student"
    ? get<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ? AND role = 'student' ORDER BY created_at LIMIT 1", user.id)?.class_id ?? null
    : null;
  const id = newId();
  run(
    db,
    `INSERT INTO reports (id, created_at, user_id, role, kind, class_id, category, comment, context_json, status)
     VALUES (?, ?, ?, ?, 'feedback', ?, ?, ?, ?, 'neu')`,
    id, nowIso(), user.id, user.role, classId, feedback.category, feedback.comment, JSON.stringify(feedback.context),
  );
  return id;
}

/** Einfache Drossel im Arbeitsspeicher (gleitendes Fenster). */
function createLimiter() {
  const hits = new Map<string, number[]>();
  return {
    /** true = erlaubt (und gezählt) */
    take(key: string, limit: number, now = Date.now()): boolean {
      const list = (hits.get(key) ?? []).filter((time) => now - time < HOUR);
      if (list.length >= limit) { hits.set(key, list); return false; }
      list.push(now);
      hits.set(key, list);
      if (hits.size > 5000) for (const [k, times] of hits) if (!times.some((time) => now - time < HOUR)) hits.delete(k);
      return true;
    },
  };
}

/**
 * Adresse zum Drosseln (nie gespeichert). Frei fälschbar ist der ERSTE Wert von X-Forwarded-For (das Gerät kann ihn
 * mitschicken); vertrauenswürdig ist nur, was der eigene Reverse-Proxy (Synology/nginx, Plesk) anhängt, also die Einträge
 * von hinten: TRUST_PROXY_HOPS (Standard 1) = Zahl der Proxys vor der App, der n-te Eintrag von hinten ist die Adresse
 * des Geräts. Fehlt der Header, zählt x-real-ip (setzt der Proxy selbst) bzw. die Verbindungsadresse.
 */
export function clientIp(c: Context, hops = 1): string {
  const chain = c.req.header("x-forwarded-for")?.split(",").map((part) => part.trim()).filter(Boolean) ?? [];
  const forwarded = chain.length ? chain[Math.max(0, chain.length - Math.max(1, hops))] : c.req.header("x-real-ip")?.trim();
  if (forwarded) return forwarded.slice(0, 64);
  try { return getConnInfo(c).remote.address ?? "unbekannt"; } catch { return "unbekannt"; }
}

type ReportListRow = ReportRow & { user_name: string | null; class_name: string | null; teacher_by_name?: string | null };

/** Lehrkräfte bekommen nie die interne Notiz des Admins (adminNote) */
function toReport(row: ReportListRow, blockTitle: (id: string) => string | undefined, forTeacher = false): Report {
  let parsed: unknown = null;
  try { parsed = row.context_json ? JSON.parse(row.context_json) : null; } catch { parsed = null; }
  const kind: ReportKind = row.kind === "suggestion" ? "suggestion" : row.kind === "feedback" ? "feedback" : "report";
  return {
    id: row.id,
    kind,
    suggestion: kind === "suggestion" ? (parsed as SuggestionContext | null) : null,
    feedback: kind === "feedback" ? (parsed as FeedbackContext | null) : null,
    createdAt: row.created_at,
    status: row.status,
    adminNote: forTeacher ? null : row.admin_note,
    ...(kind === "report" ? { teacherStatus: row.teacher_status, teacherNote: row.teacher_note, teacherNoteBy: row.teacher_by_name ?? null } : {}),
    reporterStatus: row.reporter_status,
    retestPending: row.retest_pending === 1 && row.reporter_status === "erledigt",
    canReply: !!row.user_id,
    category: row.category,
    comment: row.comment,
    blockId: row.block_id,
    blockTitle: row.block_id ? blockTitle(row.block_id) ?? null : null,
    level: row.level === 1 || row.level === 2 || row.level === 3 ? (row.level as Level) : null,
    taskKey: row.task_key,
    stepIndex: row.step_index,
    role: row.role === "anonymous" ? null : row.role,
    className: row.class_name,
    userName: row.user_name,
    context: kind === "report" ? (parsed as ReportContext | null) : null,
  };
}

/** Verläufe (Antworten/Rückantworten) an die Meldungen hängen */
function withMessages<T extends Report>(db: Db, reports: T[]): T[] {
  const map = messagesFor(db, reports.filter((item) => item.canReply).map((item) => item.id));
  return reports.map((item) => (item.canReply ? { ...item, messages: map.get(item.id) ?? [] } : item));
}

// ---------------------------------------------------------------------------
// Lehrkräfte: Fragen der Kinder aus ihren Klassen (auch für MCP: server/mcp/tools.ts)

type TitleOf = (id: string) => string | undefined;

/** Klassen mit Datenzugriff (Admin: alle) → Zugriffsart */
function accessibleClasses(db: Db, user: UserRow): Map<string, "owner" | "shared-edit" | "shared-view" | "admin"> {
  const own = all<{ class_id: string; access: string }>(db, ACCESSIBLE_CLASSES_SQL, user.id, user.id);
  const map = new Map(own.map((row) => [row.class_id, row.access as "owner" | "shared-edit" | "shared-view" | "admin"]));
  // Admin: zusätzlich alle übrigen Klassen (Zugriff „admin“)
  if (user.admin) for (const row of all<{ id: string }>(db, "SELECT id FROM classes")) if (!map.has(row.id)) map.set(row.id, "admin");
  return map;
}

/** Sichtbare Meldungen (Art „report“, angemeldetes Kind) samt den Klassen des Kindes, die die Lehrkraft sehen darf */
function visibleReports(db: Db, user: UserRow, classFilter: string | null) {
  const accessible = accessibleClasses(db, user);
  const classesOf = new Map<string, { id: string; name: string }[]>();
  const rows: ReportListRow[] = [];
  if (accessible.size === 0) return { rows, classesOf, accessible };
  const marks = [...accessible.keys()].map(() => "?").join(",");
  const memberRows = all<{ user_id: string; class_id: string; class_name: string }>(
    db,
    `SELECT m.user_id, m.class_id, c.name AS class_name FROM memberships m JOIN classes c ON c.id = m.class_id
     WHERE m.role = 'student' AND m.class_id IN (${marks}) ORDER BY c.name COLLATE NOCASE`,
    ...accessible.keys(),
  );
  for (const row of memberRows) {
    const list = classesOf.get(row.user_id) ?? [];
    list.push({ id: row.class_id, name: row.class_name });
    classesOf.set(row.user_id, list);
  }
  const kids = [...classesOf.keys()].filter((id) => !classFilter || classesOf.get(id)!.some((k) => k.id === classFilter));
  // in Stücken, damit die Parameterzahl begrenzt bleibt
  for (let i = 0; i < kids.length; i += 400) {
    const part = kids.slice(i, i + 400);
    rows.push(...all<ReportListRow>(
      db,
      `SELECT r.*, u.name AS user_name, k.name AS class_name, t.name AS teacher_by_name
       FROM reports r JOIN users u ON u.id = r.user_id LEFT JOIN classes k ON k.id = r.class_id LEFT JOIN users t ON t.id = r.teacher_note_by
       WHERE r.kind = 'report' AND r.role = 'student' AND r.user_id IN (${part.map(() => "?").join(",")})`,
      ...part,
    ));
  }
  rows.sort((a, b) => (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : a.id < b.id ? 1 : -1));
  return { rows, classesOf, accessible };
}

/** Lehrkraft (oder Admin): Meldungen der Kinder aus den eigenen Klassen; status „none“ = nur die Zähler */
export function listTeacherReports(db: Db, blockTitle: TitleOf, user: UserRow, classFilter: string | null, status: string | null): TeacherReportList {
  const { rows, classesOf } = visibleReports(db, user, classFilter);
  const perClass = new Map<string, { classId: string; className: string; newCount: number; total: number }>();
  let newCount = 0;
  for (const row of rows) {
    const isNew = row.teacher_status === "neu";
    if (isNew) newCount += 1;
    for (const k of classesOf.get(row.user_id!) ?? []) {
      const entry = perClass.get(k.id) ?? { classId: k.id, className: k.name, newCount: 0, total: 0 };
      entry.total += 1;
      if (isNew) entry.newCount += 1;
      perClass.set(k.id, entry);
    }
  }
  // Admin: der Klassenfilter bietet alle Klassen an, auch ohne Meldungen
  if (user.admin) for (const row of all<{ id: string; name: string }>(db, "SELECT id, name FROM classes")) if (!perClass.has(row.id)) perClass.set(row.id, { classId: row.id, className: row.name, newCount: 0, total: 0 });
  const shownRows = rows.filter((row) => !status || row.teacher_status === status).slice(0, 300);
  const shown = withMessages(db, shownRows
    .map((row) => ({ ...toReport(row, blockTitle, true), userId: row.user_id, classes: classesOf.get(row.user_id!) ?? [] })));
  return { reports: shown, newCount, byClass: [...perClass.values()].sort((a, b) => a.className.localeCompare(b.className, "de", { numeric: true })) };
}

/** Status/Notiz einer Meldung aus den eigenen Klassen ändern (Bearbeitungsrecht in einer Klasse des Kindes nötig) */
function editableReport(db: Db, user: UserRow, reportId: string) {
  const { rows, accessible, classesOf } = visibleReports(db, user, null);
  const row = rows.find((item) => item.id === reportId);
  if (!row) throw new HttpError(404, "Diese Meldung gibt es nicht (mehr), oder sie gehört nicht zu deinen Klassen.");
  const mayEdit = (classesOf.get(row.user_id!) ?? []).some((k) => { const access = accessible.get(k.id); return access === "owner" || access === "shared-edit" || access === "admin"; });
  if (!mayEdit) throw new HttpError(403, "Du hast in dieser Klasse nur Einsicht und kannst die Meldung nicht ändern.");
  return { row, classesOf };
}

/** Antwort der Lehrkraft an das Kind (Text und/oder Stand für das Kind); Bearbeitungsrecht in einer Klasse des Kindes nötig */
export function replyTeacherReport(db: Db, blockTitle: TitleOf, user: UserRow, reportId: string, reply: { text?: unknown; status?: unknown }): Report {
  const { row } = editableReport(db, user, reportId);
  staffReply(db, row, user, "teacher", reply, cleanText);
  return listTeacherReports(db, blockTitle, user, null, null).reports.find((item) => item.id === row.id)!;
}

export function updateTeacherReport(db: Db, blockTitle: TitleOf, user: UserRow, reportId: string, changes: { status?: unknown; note?: unknown }): Report {
  const { row, classesOf } = editableReport(db, user, reportId);
  let status = row.teacher_status;
  let note = row.teacher_note;
  let noteBy = row.teacher_note_by;
  let noteAt = row.teacher_note_at;
  if (changes.status !== undefined) {
    if (!TEACHER_REPORT_STATUSES.includes(changes.status as TeacherReportStatus)) throw new HttpError(400, 'status muss "neu", "gesehen" oder "erledigt" sein.');
    status = changes.status as TeacherReportStatus;
  }
  if (changes.note !== undefined) {
    if (changes.note !== null && typeof changes.note !== "string") throw new HttpError(400, "Die Notiz ist ungültig.");
    const text = changes.note === null ? "" : cleanText(changes.note);
    if (length(text) > NOTE_MAX) throw new HttpError(400, `Die Notiz darf höchstens ${NOTE_MAX} Zeichen haben.`);
    if ((text || null) !== row.teacher_note) { note = text || null; noteBy = text ? user.id : null; noteAt = text ? nowIso() : null; }
  }
  run(db, "UPDATE reports SET teacher_status = ?, teacher_note = ?, teacher_note_by = ?, teacher_note_at = ? WHERE id = ?", status, note, noteBy, noteAt, row.id);
  if (status !== row.teacher_status) syncReporterFromInternal(db, row, { teacher: status });
  const fresh = listTeacherReports(db, blockTitle, user, null, null).reports.find((item) => item.id === row.id);
  return fresh ?? { ...toReport({ ...row, teacher_status: status, teacher_note: note }, blockTitle, true), classes: classesOf.get(row.user_id!) ?? [] };
}

/** Erledigte Meldungen ohne Anmeldung nach ANONYMOUS_KEEP_DAYS Tagen löschen (Datensparsamkeit); Anzahl der gelöschten */
export function purgeOldAnonymousReports(db: Db, days = ANONYMOUS_KEEP_DAYS, now = Date.now()): number {
  const cutoff = new Date(now - days * 24 * HOUR).toISOString();
  const result = db.prepare("DELETE FROM reports WHERE user_id IS NULL AND role = 'anonymous' AND status = 'erledigt' AND created_at < ?").run(cutoff);
  return Number(result.changes);
}

export function reportRoutes({ db, config, catalog }: { db: Db; config: Config; catalog: BlockCatalog }) {
  const app = new Hono<AppEnv>();
  const limiter = createLimiter();
  const blockTitle = (id: string) => catalog.get(id)?.title;

  /** Nur Admins; alle anderen bekommen 404 (die Liste „gibt es nicht“). */
  const requireAdmin = (c: Context<AppEnv>): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (!isAdmin(user, config)) throw new HttpError(404, "Nicht gefunden.");
    return user;
  };

  const jsonBody = async (c: Context<AppEnv>): Promise<Record<string, unknown>> => {
    let body: unknown;
    try { body = await c.req.json(); } catch { throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON."); }
    if (!isObject(body)) throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON-Objekt.");
    return body;
  };
  const TOO_MANY = "Du hast gerade schon sehr viele Rückmeldungen geschickt. Versuch es später nochmal.";
  /** Drossel nur für Schüler:innen und Anonyme – Lehrkräfte und Admins melden und antworten ohne Grenze */
  const takeUserSlot = (user: UserRow) => user.role === "teacher" || limiter.take("u:" + user.id, REPORTS_PER_HOUR);
  /** Drossel: je Person, ohne Anmeldung je IP und insgesamt */
  const takeSlot = (c: Context, user: UserRow | null) => user
    ? takeUserSlot(user)
    : limiter.take("ip:" + clientIp(c, config.trustProxyHops), REPORTS_PER_HOUR) && limiter.take("anonymous", ANONYMOUS_PER_HOUR);

  // --- Melden (alle, auch ohne Anmeldung) ---------------------------------------
  app.post("/", async (c) => {
    let body: unknown;
    try { body = await c.req.json(); } catch { throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON."); }
    if (!isObject(body)) throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON-Objekt.");

    const category = body.category as ReportCategory;
    if (!REPORT_CATEGORIES.includes(category)) throw new HttpError(400, "Bitte wähle aus, was keinen Sinn ergibt.");
    const comment = typeof body.comment === "string" ? cleanText(body.comment) : "";
    if (length(comment) < COMMENT_MIN) throw new HttpError(400, `Bitte schreib kurz (mindestens ${COMMENT_MIN} Zeichen), was nicht stimmt.`);
    if (length(comment) > COMMENT_MAX) throw new HttpError(400, `Der Kommentar darf höchstens ${COMMENT_MAX} Zeichen haben.`);
    const blockId = optionalString(body.blockId, 80, /^[a-z0-9][a-z0-9._-]*$/i);
    const level = body.level === undefined || body.level === null ? null : body.level;
    if (level !== null && level !== 1 && level !== 2 && level !== 3) throw new HttpError(400, "Die Stufe muss 1, 2 oder 3 sein.");
    const taskKey = optionalString(body.taskKey, 120, TASK_KEY_PATTERN);
    const stepIndex = body.stepIndex === undefined || body.stepIndex === null ? null : body.stepIndex;
    if (stepIndex !== null && !(typeof stepIndex === "number" && Number.isInteger(stepIndex) && stepIndex >= 0 && stepIndex <= 50)) {
      throw new HttpError(400, "Die Meldung enthält ungültige Angaben.");
    }
    const context = sanitizeContext(body.context, !c.get("user"));
    // Werkstatt-Übungen (w-…) gibt es nur in der Datenbank: Meldungen zu erfundenen IDs gar nicht erst annehmen
    if (blockId && /^w-/i.test(blockId) && !get(db, "SELECT 1 FROM workshop_blocks WHERE id = ?", blockId)) throw new HttpError(400, "Diese Übung gibt es nicht.");
    // Werkstatt-Übung: die Version, aus der die Aufgabe stammt (vom Gerät des Kindes, ein alter offener Tab zeigt eine ältere Fassung).
    // Gilt nur, wenn es diese Version gibt und sie nicht neuer ist als die aktuell bzw. zuletzt freigegebene; sonst bleibt nur
    // Stufe/Schritt (ohne Aufgabentext). Ohne Angabe (ältere Clients) gilt die jetzt freigegebene Version.
    if (blockId) {
      const row = get<{ published_version: number | null; published_at: string | null }>(db, "SELECT published_version, published_at FROM workshop_blocks WHERE id = ?", blockId);
      if (row) {
        const claimed = context.workshopVersion;
        delete context.workshopVersion;
        if (claimed === undefined) {
          if (row.published_version) context.workshopVersion = row.published_version;
        } else {
          const newest = row.published_version ?? (row.published_at ? get<{ v: number | null }>(db, "SELECT MAX(version) AS v FROM workshop_versions WHERE block_id = ?", blockId)?.v ?? 0 : 0);
          if (claimed <= newest && get(db, "SELECT 1 FROM workshop_versions WHERE block_id = ? AND version = ?", blockId, claimed)) context.workshopVersion = claimed;
        }
      }
    }

    const user = c.get("user");
    if (!takeSlot(c, user)) throw new HttpError(429, TOO_MANY);

    const classId = user?.role === "student"
      ? get<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ? AND role = 'student' ORDER BY created_at LIMIT 1", user.id)?.class_id ?? null
      : null;
    const id = newId();
    run(
      db,
      `INSERT INTO reports (id, created_at, user_id, role, kind, class_id, block_id, level, task_key, step_index, category, comment, context_json, status)
       VALUES (?, ?, ?, ?, 'report', ?, ?, ?, ?, ?, ?, ?, ?, 'neu')`,
      id, nowIso(), user?.id ?? null, user?.role ?? "anonymous", classId, blockId, level as number | null, taskKey, stepIndex as number | null,
      category, comment, JSON.stringify(context),
    );
    return c.json({ ok: true as const, id }, 201);
  });

  // --- Aufgabentyp vorschlagen (nur Lehrkräfte) ------------------------------------
  app.post("/suggestions", async (c) => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (user.role !== "teacher") throw new HttpError(403, "Aufgabentypen vorschlagen können nur Lehrkräfte.");
    let body: unknown;
    try { body = await c.req.json(); } catch { throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON."); }
    if (!isObject(body)) throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON-Objekt.");
    const competence = typeof body.competence === "string" ? cleanText(body.competence) : "";
    if (length(competence) < COMPETENCE_MIN) throw new HttpError(400, "Bitte beschreib in ein, zwei Sätzen, was geübt werden soll.");
    if (length(competence) > COMPETENCE_MAX) throw new HttpError(400, `Die Beschreibung darf höchstens ${COMPETENCE_MAX} Zeichen haben.`);
    const context = sanitizeSuggestion(body.context);
    if (!takeSlot(c, user)) throw new HttpError(429, TOO_MANY);
    const id = newId();
    run(
      db,
      `INSERT INTO reports (id, created_at, user_id, role, kind, block_id, category, comment, context_json, status)
       VALUES (?, ?, ?, 'teacher', 'suggestion', ?, 'other', ?, ?, 'neu')`,
      id, nowIso(), user.id, context.fromBlockId ?? null, competence, JSON.stringify(context),
    );
    return c.json({ ok: true as const, id }, 201);
  });

  // --- Feedback zur App (angemeldete Lehrkräfte und Schüler:innen) ---------------------
  app.post("/feedback", async (c) => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    let body: unknown;
    try { body = await c.req.json(); } catch { throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON."); }
    if (!isObject(body)) throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON-Objekt.");
    const feedback = parseFeedback({ category: body.category, comment: body.comment, context: body.context });
    if (!takeSlot(c, user)) throw new HttpError(429, TOO_MANY);
    const id = saveFeedback(db, user, feedback);
    return c.json({ ok: true as const, id }, 201);
  });

  // --- Lehrkräfte: Fragen der Kinder aus ihren Klassen ---------------------------------------------
  const requireTeacherUser = (c: Context<AppEnv>): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (user.role !== "teacher") throw new HttpError(404, "Nicht gefunden.");
    return user;
  };

  app.get("/class", (c) => {
    const user = requireTeacherUser(c);
    const status = c.req.query("status");
    return c.json(listTeacherReports(db, blockTitle, user, c.req.query("class") || null, TEACHER_REPORT_STATUSES.includes(status as TeacherReportStatus) ? status! : null));
  });

  app.get("/class/count", (c) => {
    const { newCount, byClass } = listTeacherReports(db, blockTitle, requireTeacherUser(c), null, "none");
    return c.json({ newCount, byClass });
  });

  // Admin, der zugleich Lehrkraft der Klasse ist, erledigt eine Frage unter „Fragen der Schüler:innen“: dann ist sie auch in
  // „Verwaltung → Rückmeldungen“ erledigt (sonst stand sie dort weiter als „neu“). Hakt eine andere Lehrkraft ab, bleibt der
  // Admin-Stand – die Aufgabe selbst hat dann noch niemand geprüft.
  const closeForAdmin = (user: UserRow, reportId: string) => {
    if (!isAdmin(user, config)) return;
    run(db, "UPDATE reports SET status = 'erledigt', updated_at = ? WHERE id = ? AND status = 'neu' AND teacher_status = 'erledigt'", nowIso(), reportId);
  };

  app.patch("/class/:id", async (c) => {
    const user = requireTeacherUser(c);
    let body: unknown;
    try { body = await c.req.json(); } catch { throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON."); }
    if (!isObject(body)) throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON-Objekt.");
    const result = updateTeacherReport(db, blockTitle, user, c.req.param("id"), { status: body.status, note: body.note });
    closeForAdmin(user, c.req.param("id"));
    return c.json(result);
  });

  app.post("/class/:id/reply", async (c) => {
    const user = requireTeacherUser(c);
    const body = await jsonBody(c);
    const result = replyTeacherReport(db, blockTitle, user, c.req.param("id"), { text: body.text, status: body.status });
    closeForAdmin(user, c.req.param("id"));
    return c.json(result);
  });

  // --- Meine Rückmeldungen (Kinder und Lehrkräfte: nur die eigenen, mit Stand und Verlauf) ----------------
  const requireUser = (c: Context<AppEnv>): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    return user;
  };
  app.get("/mine", (c) => c.json(listMine(db, requireUser(c), blockTitle)));
  app.get("/mine/count", (c) => c.json({ unread: myUnreadCount(db, requireUser(c)) }));
  app.post("/mine/:id/seen", (c) => { markSeen(db, requireUser(c), c.req.param("id")); return c.json({ ok: true as const }); });
  app.post("/mine/:id/messages", async (c) => {
    const user = requireUser(c);
    const body = await jsonBody(c);
    if (!takeUserSlot(user)) throw new HttpError(429, TOO_MANY);
    reporterReply(db, user, c.req.param("id"), body.text, cleanText);
    return c.json(listMine(db, user, blockTitle));
  });
  app.post("/mine/:id/confirm", async (c) => {
    const user = requireUser(c);
    const body = await jsonBody(c);
    if (!takeUserSlot(user)) throw new HttpError(429, TOO_MANY);
    reporterConfirm(db, user, c.req.param("id"), body.ok, body.text, cleanText);
    return c.json(listMine(db, user, blockTitle));
  });

  // --- Admin ----------------------------------------------------------------------
  const counts = () => {
    const rows = all<{ kind: ReportKind; n: number }>(db, "SELECT kind, COUNT(*) AS n FROM reports WHERE status = 'neu' GROUP BY kind");
    const of = (kind: ReportKind) => Number(rows.find((row) => row.kind === kind)?.n ?? 0);
    return { newCount: of("report"), newSuggestions: of("suggestion"), newFeedback: of("feedback") };
  };

  app.get("/count", (c) => {
    requireAdmin(c);
    return c.json(counts());
  });

  app.get("/", (c) => {
    requireAdmin(c);
    const kindQuery = c.req.query("kind");
    const kind: ReportKind = kindQuery === "suggestion" || kindQuery === "feedback" ? kindQuery : "report";
    const status = c.req.query("status");
    const category = c.req.query("category");
    const where: string[] = ["r.kind = ?"];
    const params: string[] = [kind];
    if (REPORT_STATUSES[kind].includes(status as ReportStatus)) { where.push("r.status = ?"); params.push(status!); }
    if (category && (kind === "feedback" ? FEEDBACK_CATEGORIES : REPORT_CATEGORIES).includes(category as never)) { where.push("r.category = ?"); params.push(category); }
    const rows = all<ReportListRow>(
      db,
      `SELECT r.*, u.name AS user_name, k.name AS class_name, t.name AS teacher_by_name
       FROM reports r LEFT JOIN users u ON u.id = r.user_id LEFT JOIN classes k ON k.id = r.class_id LEFT JOIN users t ON t.id = r.teacher_note_by
       WHERE ${where.join(" AND ")}
       ORDER BY r.created_at DESC, r.id DESC LIMIT 500`,
      ...params,
    );
    const body: ReportList = { reports: withMessages(db, rows.map((row) => toReport(row, blockTitle))), ...counts() };
    return c.json(body);
  });

  const load = (id: string) => {
    const row = get<ReportListRow>(
      db,
      `SELECT r.*, u.name AS user_name, k.name AS class_name, t.name AS teacher_by_name
       FROM reports r LEFT JOIN users u ON u.id = r.user_id LEFT JOIN classes k ON k.id = r.class_id LEFT JOIN users t ON t.id = r.teacher_note_by WHERE r.id = ?`,
      id,
    );
    if (!row) throw new HttpError(404, "Diese Rückmeldung gibt es nicht (mehr).");
    return row;
  };

  app.patch("/:id", async (c) => {
    const adminUser = requireAdmin(c);
    const row = load(c.req.param("id"));
    let body: unknown;
    try { body = await c.req.json(); } catch { throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON."); }
    if (!isObject(body)) throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON-Objekt.");
    let status = row.status;
    let note = row.admin_note;
    if (body.status !== undefined) {
      const allowedStatus = REPORT_STATUSES[row.kind];
      if (!allowedStatus.includes(body.status as ReportStatus)) throw new HttpError(400, `status muss ${allowedStatus.map((item) => `"${item}"`).join(", ")} sein.`);
      status = body.status as ReportStatus;
    }
    if (body.adminNote !== undefined) {
      if (body.adminNote !== null && typeof body.adminNote !== "string") throw new HttpError(400, "Die Notiz ist ungültig.");
      const text = body.adminNote === null ? "" : cleanText(body.adminNote);
      if (length(text) > NOTE_MAX) throw new HttpError(400, `Die Notiz darf höchstens ${NOTE_MAX} Zeichen haben.`);
      note = text || null;
    }
    const noteBy = note !== row.admin_note ? (note ? adminUser.id : null) : row.admin_note_by ?? null;
    run(db, "UPDATE reports SET status = ?, admin_note = ?, admin_note_by = ?, updated_at = ? WHERE id = ?", status, note, noteBy, nowIso(), row.id);
    if (status !== row.status) syncReporterFromInternal(db, row, { admin: status });
    return c.json(withMessages(db, [toReport(load(row.id), blockTitle)])[0]);
  });

  /** Antwort des Admins (jede Rückmeldung mit angemeldeter Person): Text und/oder Stand für die Person */
  app.post("/:id/reply", async (c) => {
    const user = requireAdmin(c);
    const row = load(c.req.param("id"));
    const body = await jsonBody(c);
    staffReply(db, row, user, "admin", { text: body.text, status: body.status }, cleanText);
    return c.json(withMessages(db, [toReport(load(row.id), blockTitle)])[0]);
  });

  app.delete("/:id", (c) => {
    requireAdmin(c);
    const row = load(c.req.param("id"));
    run(db, "DELETE FROM reports WHERE id = ?", row.id);
    return c.json({ ok: true as const });
  });

  return app;
}
