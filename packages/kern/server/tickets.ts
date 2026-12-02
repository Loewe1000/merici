// Rückmeldungen als Ticket: Die meldende Person (Kind oder Lehrkraft) sieht Stand, Antworten und ihren Verlauf unter
// „Meine Rückmeldungen“. Lehrkräfte (Meldungen ihrer Klassen) und Admins (alle) antworten; die interne Notiz und der interne
// Status bleiben getrennt (sie sehen Kinder nie). Wird eine Aufgaben-Meldung „erledigt“, bittet die App das Kind, die Übung
// noch einmal zu probieren und mit „Passt es jetzt?“ (Ja/Nein, freiwilliger Text) zu antworten – die Antwort steht im Verlauf.
// Berechtigungen (wer darf antworten) prüft reports.ts; hier steht nur die Datenhaltung und die Regeln für den Stand.

import { MESSAGE_MAX, REPORTER_STATUSES, type MyReport, type MyReportList, type ReportContext, type ReportMessage, type ReporterStatus } from "@app/src/shared/api-types.ts";
import type { Level } from "@app/src/content/types.ts";
import { all, get, newId, nowIso, run, type Db, type ReportRow, type UserRow } from "@app/server/db.ts";
import { HttpError } from "./errors.ts";

/** Nachrichten je Meldung höchstens so viele (Schutz vor Endlosverläufen) */
export const MAX_MESSAGES = 100;

interface MessageRow {
  id: string;
  report_id: string;
  created_at: string;
  side: "staff" | "reporter";
  kind: "reply" | "confirm";
  ok: number | null;
  author_name: string | null;
  text: string;
}

const toMessage = (row: MessageRow): ReportMessage => ({
  id: row.id, createdAt: row.created_at, side: row.side, kind: row.kind, ok: row.ok === null ? null : row.ok === 1, authorName: row.author_name, text: row.text,
});

/** Verläufe mehrerer Meldungen auf einmal (älteste Nachricht zuerst) */
export function messagesFor(db: Db, ids: readonly string[]): Map<string, ReportMessage[]> {
  const map = new Map<string, ReportMessage[]>();
  for (let i = 0; i < ids.length; i += 400) {
    const part = ids.slice(i, i + 400);
    if (!part.length) continue;
    const rows = all<MessageRow>(db, `SELECT * FROM report_messages WHERE report_id IN (${part.map(() => "?").join(",")}) ORDER BY created_at, rowid`, ...part);
    for (const row of rows) {
      const list = map.get(row.report_id) ?? [];
      list.push(toMessage(row));
      map.set(row.report_id, list);
    }
  }
  return map;
}

/** Nachrichtentext prüfen: Steuerzeichen raus, Länge begrenzen; leer = "" */
export function cleanMessage(value: unknown, clean: (text: string) => string): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new HttpError(400, "Der Text ist ungültig.");
  const text = clean(value);
  if ([...text].length > MESSAGE_MAX) throw new HttpError(400, `Der Text darf höchstens ${MESSAGE_MAX} Zeichen haben.`);
  return text;
}

export const isReporterStatus = (value: unknown): value is ReporterStatus => REPORTER_STATUSES.includes(value as ReporterStatus);

const CLOSED_INTERNAL = ["erledigt", "umgesetzt", "abgelehnt"];

function addMessage(db: Db, row: ReportRow, side: "staff" | "reporter", kind: "reply" | "confirm", ok: boolean | null, author: UserRow, text: string, now: string) {
  const count = Number(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM report_messages WHERE report_id = ?", row.id)?.n ?? 0);
  if (count >= MAX_MESSAGES) throw new HttpError(400, "In diesem Verlauf sind schon sehr viele Nachrichten. Bitte schreib stattdessen eine neue Rückmeldung.");
  run(
    db,
    "INSERT INTO report_messages (id, report_id, created_at, side, kind, ok, author_id, author_name, text) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    newId(), row.id, now, side, kind, ok === null ? null : ok ? 1 : 0, author.id, author.name, text,
  );
}

/** Stand für die Person setzen; „erledigt“ an einer Aufgaben-Meldung mit Übung bittet um erneutes Testen */
function setReporterStatus(db: Db, row: ReportRow, status: ReporterStatus, now: string) {
  if (status === row.reporter_status) return;
  const retest = status === "erledigt" && row.kind === "report" && !!row.block_id ? 1 : 0;
  run(db, "UPDATE reports SET reporter_status = ?, reporter_updated_at = ?, retest_pending = ? WHERE id = ?", status, now, retest, row.id);
}

/**
 * Einmalig beim Start: Meldungen, die der Admin schon erledigt hat, bevor das auch für die Lehrkräfte galt, sind dort noch als
 * offene Frage gezählt. Über einen Merker in meta statt einer neuen Schema-Version (reine Datenkorrektur, keine Strukturänderung).
 */
export function closeAdminDoneForTeachersOnce(db: Db): void {
  if (get(db, "SELECT 1 AS x FROM meta WHERE key = 'reports_admin_done_for_teachers'")) return;
  run(db, "UPDATE reports SET teacher_status = 'erledigt' WHERE kind = 'report' AND status IN ('erledigt', 'umgesetzt') AND teacher_status <> 'erledigt'");
  run(db, "INSERT INTO meta (key, value) VALUES ('reports_admin_done_for_teachers', '1')");
}

/**
 * Wenn die internen Stände sich ändern (Lehrkraft: gesehen/erledigt, Admin: erledigt/geplant/…), zieht der Stand der Person
 * nach – ohne dass jemand doppelt klicken muss. `row` ist der Stand VOR der Änderung; interne Werte sind die NEUEN.
 */
export function syncReporterFromInternal(db: Db, row: ReportRow, internal: { teacher?: string; admin?: string }) {
  if (!row.user_id) return;
  const value = internal.teacher ?? internal.admin;
  if (value === undefined) return;
  // Admin erledigt: für die Lehrkräfte der Klasse nicht mehr offen (sie können die Meldung weiter selbst wieder öffnen)
  if (row.kind === "report" && (internal.admin === "erledigt" || internal.admin === "umgesetzt")) run(db, "UPDATE reports SET teacher_status = 'erledigt' WHERE id = ? AND teacher_status <> 'erledigt'", row.id);
  const current = row.reporter_status;
  let next: ReporterStatus = current;
  if (value === "erledigt" || value === "umgesetzt") next = "erledigt";
  else if (value === "abgelehnt") next = "nicht_geaendert";
  else if (value === "gesehen" || value === "geplant") next = "in_bearbeitung";
  else if (value === "neu") next = current === "erledigt" || current === "nicht_geaendert" ? "in_bearbeitung" : current;
  setReporterStatus(db, row, next, nowIso());
}

/** Interne Stände passend zu einer Antwort der Lehrkraft (teacher) bzw. des Admins */
function internalFor(row: ReportRow, status: ReporterStatus, by: "teacher" | "admin"): { teacher_status?: string; status?: string } {
  const closed = status === "erledigt" || status === "nicht_geaendert";
  if (by === "teacher") {
    if (row.kind !== "report") return {};
    return { teacher_status: closed ? "erledigt" : status === "in_bearbeitung" ? "gesehen" : "neu" };
  }
  if (row.kind === "suggestion") return { status: status === "erledigt" ? "umgesetzt" : status === "nicht_geaendert" ? "abgelehnt" : status === "in_bearbeitung" ? "geplant" : "neu" };
  // Hat der Admin die Meldung erledigt, ist sie auch für die Lehrkräfte der Klasse nicht mehr offen
  if (closed) return { status: "erledigt", ...(row.kind === "report" ? { teacher_status: "erledigt" } : {}) };
  return CLOSED_INTERNAL.includes(row.status) ? { status: "neu" } : {};
}

/** Antwort von Lehrkraft/Admin (Berechtigung vorher prüfen): Text und/oder Stand für die Person */
export function staffReply(db: Db, row: ReportRow, user: UserRow, by: "teacher" | "admin", reply: { text?: unknown; status?: unknown }, clean: (text: string) => string): void {
  if (!row.user_id) throw new HttpError(400, "Diese Rückmeldung wurde ohne Anmeldung (oder von einem inzwischen gelöschten Konto) geschickt. Eine Antwort ist nicht möglich.");
  const text = cleanMessage(reply.text, clean);
  if (reply.status !== undefined && !isReporterStatus(reply.status)) throw new HttpError(400, 'Der Stand muss "neu", "in_bearbeitung", "erledigt" oder "nicht_geaendert" sein.');
  if (!text && reply.status === undefined) throw new HttpError(400, "Bitte schreib eine Antwort oder wähle einen Stand.");
  const now = nowIso();
  if (text) {
    addMessage(db, row, "staff", "reply", null, user, text, now);
    run(db, "UPDATE reports SET reporter_updated_at = ? WHERE id = ?", now, row.id);
  }
  // ohne ausdrücklichen Stand: eine Antwort auf eine neue Meldung heißt „in Bearbeitung“
  const status: ReporterStatus = (reply.status as ReporterStatus | undefined) ?? (row.reporter_status === "neu" ? "in_bearbeitung" : row.reporter_status);
  if (reply.status !== undefined || status !== row.reporter_status) {
    setReporterStatus(db, { ...row, reporter_status: row.reporter_status }, status, now);
    const internal = internalFor(row, status, by);
    for (const [column, value] of Object.entries(internal)) {
      if (column === "teacher_status" && row.teacher_status !== value) run(db, "UPDATE reports SET teacher_status = ? WHERE id = ?", value!, row.id);
      if (column === "status" && row.status !== value) run(db, "UPDATE reports SET status = ?, updated_at = ? WHERE id = ?", value!, now, row.id);
    }
  } else if (text) {
    run(db, "UPDATE reports SET reporter_updated_at = ? WHERE id = ?", now, row.id);
  }
}

// ---------------------------------------------------------------------------
// Meldende Person

const ownRow = (db: Db, user: UserRow, id: string): ReportRow => {
  const row = get<ReportRow>(db, "SELECT * FROM reports WHERE id = ? AND user_id = ?", id, user.id);
  if (!row) throw new HttpError(404, "Diese Rückmeldung gibt es nicht (mehr).");
  return row;
};

const unreadSql = "reporter_updated_at IS NOT NULL AND (reporter_seen_at IS NULL OR reporter_updated_at > reporter_seen_at)";

export function myUnreadCount(db: Db, user: UserRow): number {
  return Number(get<{ n: number }>(db, `SELECT COUNT(*) AS n FROM reports WHERE user_id = ? AND ${unreadSql}`, user.id)?.n ?? 0);
}

/** Gespeicherte Momentaufnahme der eigenen Meldung (kaputtes JSON = keine) */
function ownContext(json: string | null): ReportContext | null {
  try { const parsed: unknown = json ? JSON.parse(json) : null; return parsed && typeof parsed === "object" ? (parsed as ReportContext) : null; } catch { return null; }
}

/** Die eigenen Rückmeldungen (nur eigene; ohne interne Notizen und ohne internen Stand) mit Verlauf */
export function listMine(db: Db, user: UserRow, blockTitle: (id: string) => string | undefined): MyReportList {
  const rows = all<ReportRow>(db, "SELECT * FROM reports WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 200", user.id);
  const messages = messagesFor(db, rows.map((row) => row.id));
  const reports: MyReport[] = rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    category: row.category,
    comment: row.comment,
    verdict: row.verdict ?? null,
    createdAt: row.created_at,
    blockId: row.block_id,
    blockTitle: row.block_id ? blockTitle(row.block_id) ?? null : null,
    level: row.level === 1 || row.level === 2 || row.level === 3 ? (row.level as Level) : null,
    status: row.reporter_status,
    updatedAt: row.reporter_updated_at,
    unread: !!row.reporter_updated_at && (!row.reporter_seen_at || row.reporter_updated_at > row.reporter_seen_at),
    retestPending: row.retest_pending === 1 && row.reporter_status === "erledigt",
    taskKey: row.kind === "report" ? row.task_key : null,
    stepIndex: row.kind === "report" ? row.step_index : null,
    context: row.kind === "report" ? ownContext(row.context_json) : null,
    messages: messages.get(row.id) ?? [],
  }));
  return { reports, unread: reports.filter((item) => item.unread).length };
}

export function markSeen(db: Db, user: UserRow, id: string) {
  const row = ownRow(db, user, id);
  run(db, "UPDATE reports SET reporter_seen_at = ? WHERE id = ?", nowIso(), row.id);
}

/** nach einer Rückantwort/„Passt nicht“: Meldung geht für die Lehrkräfte/Admins zurück auf „neu“ */
function reopenForStaff(db: Db, row: ReportRow, now: string) {
  if (row.reporter_status === "erledigt" || row.reporter_status === "nicht_geaendert") {
    run(db, "UPDATE reports SET reporter_status = 'in_bearbeitung', retest_pending = 0 WHERE id = ?", row.id);
  }
  if (row.teacher_status !== "neu") run(db, "UPDATE reports SET teacher_status = 'neu' WHERE id = ?", row.id);
  if (CLOSED_INTERNAL.includes(row.status)) run(db, "UPDATE reports SET status = 'neu', updated_at = ? WHERE id = ?", now, row.id);
}

/** Rückantwort der meldenden Person */
export function reporterReply(db: Db, user: UserRow, id: string, textRaw: unknown, clean: (text: string) => string): void {
  const row = ownRow(db, user, id);
  const text = cleanMessage(textRaw, clean);
  if ([...text].length < 1) throw new HttpError(400, "Bitte schreib kurz etwas.");
  const now = nowIso();
  addMessage(db, row, "reporter", "reply", null, user, text, now);
  reopenForStaff(db, row, now);
  run(db, "UPDATE reports SET reporter_seen_at = ? WHERE id = ?", now, row.id);
}

/** „Passt es jetzt?“ nach erneutem Testen: Ja/Nein und freiwilliger Text; Nein öffnet die Meldung wieder */
export function reporterConfirm(db: Db, user: UserRow, id: string, okRaw: unknown, textRaw: unknown, clean: (text: string) => string): void {
  const row = ownRow(db, user, id);
  if (typeof okRaw !== "boolean") throw new HttpError(400, "Bitte antworte mit Ja oder Nein.");
  if (row.retest_pending !== 1 || row.reporter_status !== "erledigt") throw new HttpError(400, "Zu dieser Rückmeldung gibt es gerade nichts zu bestätigen.");
  const text = cleanMessage(textRaw, clean);
  const now = nowIso();
  addMessage(db, row, "reporter", "confirm", okRaw, user, text, now);
  run(db, "UPDATE reports SET retest_pending = 0, reporter_seen_at = ? WHERE id = ?", now, row.id);
  if (!okRaw) reopenForStaff(db, { ...row, retest_pending: 0 }, now);
}
