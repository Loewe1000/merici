// (Kern, für alle Apps; Weiche für Fachabhängiges: apps/*/server/reports.app.ts)
// Rückmeldungen „Ergibt keinen Sinn?“ aus dem Aufgaben-Player, Vorschläge „Aufgabentyp vorschlagen“ (Lehrkräfte) und
// allgemeines Feedback „Feedback zur App“ (angemeldete Lehrkräfte und Schüler:innen).
//
// Melden darf jede:r – auch ohne Anmeldung (öffentliche Übungsseiten/-blätter), gedrosselt je Person bzw. IP.
// Lesen, bearbeiten und löschen dürfen Admins (ADMIN_ACCOUNTS, im Demo-Modus die Demo-Lehrkraft) – alles. Für alle
// anderen gibt es die Gesamtliste nicht (404).
// Ausnahme: Aufgaben-Meldungen (kind „report“) von Schüler:innen sehen auch die Lehrkräfte ihrer Klassen (Zugriff
// owner/shared-*; die Klassen des Kindes laut AKTUELLEN Mitgliedschaften, nicht nach class_id beim Melden) unter
// /api/reports/class: mit Aufgabe, Eingaben und Kommentar, eigenem Status (teacher_status: neu/gesehen/erledigt;
// erledigt der Admin die Meldung, ist sie auch dort erledigt, umgekehrt nicht) und kurzer Notiz (teacher_note). Die interne Admin-Notiz (admin_note) bekommt keine Lehrkraft.
// Allgemeines Feedback (kind „feedback“) und Aufgabentyp-Vorschläge (kind „suggestion“) bleiben bei den Admins.

import { Hono, type Context } from "hono";
import { getConnInfo } from "@hono/node-server/conninfo";
import {
  FEEDBACK_CATEGORIES, REPORT_CATEGORIES, REPORT_SOURCES, REPORT_STATES, REPORT_STATUSES, TEACHER_REPORT_STATUSES, verdictsFor,
} from "../src/shared/reports.ts";
import type {
  TeacherReportList, TeacherReportStatus, FeedbackCategory, FeedbackContext, Report, ReportCategory, ReportContext, ReportVerdict, ReportKind, ReportList, ReportSource, ReportSourceBase, ReportState, ReportStatus,
  SuggestionContext,
} from "@app/src/shared/api-types.ts";
import type { Level } from "@app/src/content/types.ts";
import type { AppEnv } from "@app/server/api.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import type { Config } from "@app/server/config.ts";
import { all, get, newId, nowIso, run, transaction, type Db, type ReportRow, type UserRow } from "@app/server/db.ts";
import { HttpError } from "./errors.ts";
import { attachmentResponse, attachmentsFor, deleteOpenAttachment, linkAttachments, parseAttachmentIds, storeOpenAttachment } from "./suggestion-attachments.ts";
import { isAdmin } from "@app/server/sessions.ts";
import { ACCESSIBLE_CLASSES_SQL } from "@app/server/access.ts";
import { closeAdminDoneForTeachersOnce, listMine, markSeen, messagesFor, myUnreadCount, reporterConfirm, reporterReply, staffReply, syncReporterFromInternal } from "./tickets.ts";
import { catalogTopic, checkReportBlock, sanitizeContextApp, sanitizeSuggestionExtra, TOPIC_REQUIRED } from "@app/server/reports.app.ts";
import {
  ANONYMOUS_KEEP_DAYS, ANONYMOUS_PER_HOUR, appRoute, cleanText, COMMENT_MAX, COMMENT_MIN, COMPETENCE_MAX, COMPETENCE_MIN, EXAMPLE_MAX, FEEDBACK_MAX, GRADES_MAX, HOUR, isObject, length, NOTE_MAX, REPORTS_PER_HOUR, SUBJECT_MAX, SUBJECT_MIN, TOPIC_MAX,
} from "./reports-basis.ts";

// Kleinteile und Konstanten (Grenzen, cleanText …) liegen in reports-basis.ts; hier weitergereicht, damit alle Importe von reports.ts weiter gehen
export { ANONYMOUS_KEEP_DAYS, COMMENT_MAX, COMMENT_MIN, COMPETENCE_MAX, COMPETENCE_MIN, FEEDBACK_MAX, MAX_TASK_BYTES, NOTE_MAX, REPORTS_PER_HOUR, cleanText, length } from "./reports-basis.ts";

/** Form eines taskKey: echte Schlüssel sind Base36-Hashes mit genau 14 Zeichen (geprüft an allen Übungen × Stufen × Seeds) – alles andere ist Freitext vom Gerät und wird weder gespeichert noch in MCP ausgegeben */
export const TASK_KEY_PATTERN = /^[a-z0-9]{14}$/;

function optionalString(value: unknown, max: number, pattern?: RegExp): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || value.length > max || (pattern && !pattern.test(value))) throw new HttpError(400, "Die Meldung enthält ungültige Angaben.");
  return value;
}

/** Urteil des Baukastens prüfen: muss zum Bereich passen; bei „other“ gibt es keins. Ohne Angabe null. Wirft HttpError bei ungültigen Angaben. */
export function parseVerdict(category: ReportCategory, raw: unknown): ReportVerdict | null {
  if (raw === undefined || raw === null || raw === "") return null;
  if (category === "other") throw new HttpError(400, "Bei „Etwas anderes“ gibt es kein Urteil. Bitte schreib kurz auf, worum es geht.");
  const found = typeof raw === "string" ? verdictsFor(category).find((item) => item.id === raw) : undefined;
  if (!found) throw new HttpError(400, "Dieses Urteil passt nicht zu dem, was du melden willst. Bitte wähle noch einmal.");
  return found.id;
}

/** Kontext grob prüfen und auf erlaubte Felder/Größen kürzen (fehlerhafte Teile fallen weg, die Meldung bleibt).
 *  Der Teil, der von der Fachoberfläche abhängt (Aufgabe, Versuche, Eingaben, Protokoll), kommt aus der Weiche reports.app.ts. */
export function sanitizeContext(raw: unknown, anonymous = false): ReportContext {
  const input = isObject(raw) ? raw : {};
  const source: ReportSource = REPORT_SOURCES.includes(input.source as ReportSourceBase) ? (input.source as ReportSource) : "other";
  const state: ReportState = REPORT_STATES.includes(input.state as ReportState) ? (input.state as ReportState) : "edit";
  const context: ReportContext = { state, source };
  sanitizeContextApp(input, anonymous, context);
  if (typeof input.seed === "number" && Number.isInteger(input.seed) && input.seed >= 0 && input.seed <= 0xffffffff) context.seed = input.seed;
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
    const label = cleanText(topic.label).slice(0, 200);
    const found = catalogTopic(topic, label, id);
    if (!found) throw new HttpError(400, TOPIC_REQUIRED);
    result = found;
  } else {
    throw new HttpError(400, TOPIC_REQUIRED);
  }
  const context: SuggestionContext = { topic: result };
  if (typeof input.example === "string") {
    const example = cleanText(input.example);
    if (length(example) > EXAMPLE_MAX) throw new HttpError(400, `Die Beispielaufgabe darf höchstens ${EXAMPLE_MAX} Zeichen haben.`);
    if (example) context.example = example;
  }
  sanitizeSuggestionExtra(input, context);
  // Idee für ein Fach, das es noch nicht gibt (Startseite „Fach wählen“): Fach Pflicht, Jahrgang frei; das Thema steht in topic.newTopic
  if (input.newSubject !== undefined) {
    if (!("newTopic" in result)) throw new HttpError(400, TOPIC_REQUIRED);
    const line = (value: unknown) => (typeof value === "string" ? cleanText(value).replace(/\s+/g, " ").trim() : "");
    const subject = line(input.newSubject);
    if (length(subject) < SUBJECT_MIN || length(subject) > SUBJECT_MAX) throw new HttpError(400, `Bitte das Fach mit ${SUBJECT_MIN} bis ${SUBJECT_MAX} Zeichen angeben.`);
    context.newSubject = subject;
    const grades = line(input.grades);
    if (length(grades) > GRADES_MAX) throw new HttpError(400, `Der Jahrgang darf höchstens ${GRADES_MAX} Zeichen haben.`);
    if (grades) context.grades = grades;
  }
  if (typeof input.fromBlockId === "string" && /^[a-z0-9][a-z0-9._-]{0,79}$/i.test(input.fromBlockId)) context.fromBlockId = input.fromBlockId;
  if (typeof input.route === "string" && appRoute(input.route.slice(0, 200))) context.route = input.route.slice(0, 200);
  return context;
}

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
    verdict: row.verdict ?? null,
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

/** Verläufe (Antworten/Rückantworten) und bei Vorschlägen die Anhänge an die Meldungen hängen */
function withMessages<T extends Report>(db: Db, reports: T[]): T[] {
  const map = messagesFor(db, reports.filter((item) => item.canReply).map((item) => item.id));
  const files = attachmentsFor(db, reports.filter((item) => item.kind === "suggestion").map((item) => item.id));
  return reports.map((item) => {
    const withFiles = item.kind === "suggestion" ? { ...item, attachments: files.get(item.id) ?? [] } : item;
    return item.canReply ? { ...withFiles, messages: map.get(item.id) ?? [] } : withFiles;
  });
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
  // Zahl je Stand für die Filter-Chips (Alle · Neu · Gesehen · Erledigt), im gewählten Klassenfilter
  const statusCounts = { alle: rows.length, neu: 0, gesehen: 0, erledigt: 0 };
  for (const row of rows) if (row.teacher_status === "neu" || row.teacher_status === "gesehen" || row.teacher_status === "erledigt") statusCounts[row.teacher_status] += 1;
  const shownRows = rows.filter((row) => !status || row.teacher_status === status).slice(0, 300);
  const shown = withMessages(db, shownRows
    .map((row) => ({ ...toReport(row, blockTitle, true), userId: row.user_id, classes: classesOf.get(row.user_id!) ?? [] })));
  return { reports: shown, newCount, statusCounts, byClass: [...perClass.values()].sort((a, b) => a.className.localeCompare(b.className, "de", { numeric: true })) };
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
  closeAdminDoneForTeachersOnce(db);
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
    const verdict = parseVerdict(category, body.verdict);
    const comment = typeof body.comment === "string" ? cleanText(body.comment) : "";
    // Mit Urteil ist der Text freiwillig; ohne Urteil (und bei „other“) Pflicht
    if (!verdict && length(comment) < COMMENT_MIN) {
      throw new HttpError(400, category === "other" ? `Bitte schreib kurz (mindestens ${COMMENT_MIN} Zeichen), was nicht stimmt.` : "Bitte wähle aus, was nicht stimmt, oder schreib es kurz auf.");
    }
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
    // Prüfung vor dem Speichern, die von der App abhängt (Werkstatt-Übungen: erfundene IDs, Version der Aufgabe)
    checkReportBlock(db, blockId, context);

    const user = c.get("user");
    if (!takeSlot(c, user)) throw new HttpError(429, TOO_MANY);

    const classId = user?.role === "student"
      ? get<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ? AND role = 'student' ORDER BY created_at LIMIT 1", user.id)?.class_id ?? null
      : null;
    const id = newId();
    run(
      db,
      `INSERT INTO reports (id, created_at, user_id, role, kind, class_id, block_id, level, task_key, step_index, category, verdict, comment, context_json, status)
       VALUES (?, ?, ?, ?, 'report', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'neu')`,
      id, nowIso(), user?.id ?? null, user?.role ?? "anonymous", classId, blockId, level as number | null, taskKey, stepIndex as number | null,
      category, verdict, comment, JSON.stringify(context),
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
    const attachmentIds = parseAttachmentIds(db, user.id, body.attachmentIds);
    if (!takeSlot(c, user)) throw new HttpError(429, TOO_MANY);
    const id = newId();
    transaction(db, () => {
      run(
        db,
        `INSERT INTO reports (id, created_at, user_id, role, kind, block_id, category, comment, context_json, status)
         VALUES (?, ?, ?, 'teacher', 'suggestion', ?, 'other', ?, ?, 'neu')`,
        id, nowIso(), user.id, context.fromBlockId ?? null, competence, JSON.stringify(context),
      );
      linkAttachments(db, user.id, id, attachmentIds);
    });
    return c.json({ ok: true as const, id }, 201);
  });

  // Anhänge zum Vorschlag (PDF, Bilder): einzeln hochladen, beim Absenden per attachmentIds anhängen (kern/server/suggestion-attachments.ts)
  const requireTeacher = (c: Context<AppEnv>): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (user.role !== "teacher") throw new HttpError(403, "Dateien anhängen können nur Lehrkräfte.");
    return user;
  };
  app.post("/suggestions/attachments", async (c) => {
    const user = requireTeacher(c);
    const body = await jsonBody(c);
    return c.json(storeOpenAttachment(db, user.id, { name: body.name, data: body.data }), 201);
  });
  app.delete("/suggestions/attachments/:id", (c) => {
    const user = requireTeacher(c);
    deleteOpenAttachment(db, user.id, c.req.param("id"));
    return c.json({ ok: true as const });
  });
  /** Ansehen bzw. Herunterladen (?download=1): Admins alle, sonst nur die eigenen */
  app.get("/attachments/:id", (c) => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    return attachmentResponse(db, c.req.param("id"), { id: user.id, admin: isAdmin(user, config) }, c.req.query("download") === "1");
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
