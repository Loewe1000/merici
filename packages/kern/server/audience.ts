// Hausaufgabe an einzelne Kinder (Teilverteilung, Schema 22). Eine Hausaufgabe (assignments bzw. assignment_groups)
// gilt für die ganze Klasse (audience = 'class') oder nur für die Kinder in homework_recipients (audience = 'students').
// Teile einer Gruppe übernehmen audience von der Gruppe; ihre Empfänger stehen nur an der Gruppe.
// Sichtbar/zählend ist eine Hausaufgabe für ein Kind nur, wenn es Mitglied der Klasse ist UND (Klasse oder Empfänger).
// Alle Lesestellen benutzen visibleSql/recipientCountSql bzw. loadRecipients – keine eigene Logik daneben.

import type { AssignUndo, DistributeTarget } from "@app/src/shared/api-types.ts";
import { HttpError } from "./errors.ts";
import { classAccess, mayChangeOwn } from "@app/server/access.ts";
import { all, get, nowIso, run, transaction, type AssignmentRow, type Db, type UserRow } from "@app/server/db.ts";
import { parseOptions, partDone } from "./domain.ts";

/** höchstens so viele Kinder je Teil-Hausaufgabe (eine Klasse) */
export const MAX_RECIPIENTS = 60;

/**
 * SQL-Bedingung: die Zuweisung (Alias `a`) gilt für das Kind `userExpr` (Spalte wie „m.user_id“ oder „?“). Die
 * Mitgliedschaft in der Klasse prüft der Aufrufer (JOIN memberships).
 */
export function visibleSql(a = "a", userExpr = "?"): string {
  return `(${a}.audience = 'class' OR EXISTS (SELECT 1 FROM homework_recipients hr WHERE hr.user_id = ${userExpr} AND (hr.assignment_id = ${a}.id OR hr.group_id = ${a}.group_id)))`;
}

/** wie visibleSql, für eine Gruppe (Alias `g`) */
export function groupVisibleSql(g = "g", userExpr = "?"): string {
  return `(${g}.audience = 'class' OR EXISTS (SELECT 1 FROM homework_recipients hr WHERE hr.user_id = ${userExpr} AND hr.group_id = ${g}.id))`;
}

/** SQL-Ausdruck: Anzahl Kinder, für die die Zuweisung `a` gilt (nur noch Mitglieder der Klasse) */
export function recipientCountSql(a = "a"): string {
  return `(CASE WHEN ${a}.audience = 'class'
    THEN (SELECT COUNT(*) FROM memberships s WHERE s.class_id = ${a}.class_id AND s.role = 'student')
    ELSE (SELECT COUNT(*) FROM homework_recipients hr JOIN memberships s ON s.user_id = hr.user_id AND s.class_id = ${a}.class_id AND s.role = 'student'
          WHERE hr.assignment_id = ${a}.id OR (${a}.group_id IS NOT NULL AND hr.group_id = ${a}.group_id)) END)`;
}

export interface RecipientMaps {
  /** Einzel-Hausaufgabe (group_id IS NULL) mit audience 'students' → Empfänger (auch leer) */
  assignments: Map<string, Set<string>>;
  /** Gruppe mit audience 'students' → Empfänger (auch leer) */
  groups: Map<string, Set<string>>;
}

const marks = (list: readonly unknown[]) => list.map(() => "?").join(", ");

/**
 * Empfänger laden: nur für Teil-Hausaufgaben (audience = 'students'); Klassen-Hausaufgaben fehlen in den Maps.
 * Ohne Mitgliedschaftsprüfung – die Aufrufer schneiden mit ihrer Kinderliste.
 */
export function loadRecipients(db: Db, ids: { assignmentIds?: readonly string[]; groupIds?: readonly string[] }): RecipientMaps {
  const out: RecipientMaps = { assignments: new Map(), groups: new Map() };
  const aIds = [...new Set(ids.assignmentIds ?? [])];
  const gIds = [...new Set(ids.groupIds ?? [])];
  for (let i = 0; i < aIds.length; i += 500) {
    const chunk = aIds.slice(i, i + 500);
    for (const row of all<{ id: string }>(db, `SELECT id FROM assignments WHERE audience = 'students' AND group_id IS NULL AND id IN (${marks(chunk)})`, ...chunk)) out.assignments.set(row.id, new Set());
  }
  for (let i = 0; i < gIds.length; i += 500) {
    const chunk = gIds.slice(i, i + 500);
    for (const row of all<{ id: string }>(db, `SELECT id FROM assignment_groups WHERE audience = 'students' AND id IN (${marks(chunk)})`, ...chunk)) out.groups.set(row.id, new Set());
  }
  const fill = (column: "assignment_id" | "group_id", map: Map<string, Set<string>>) => {
    const keys = [...map.keys()];
    for (let i = 0; i < keys.length; i += 500) {
      const chunk = keys.slice(i, i + 500);
      for (const row of all<{ id: string; user_id: string }>(db, `SELECT ${column} AS id, user_id FROM homework_recipients WHERE ${column} IN (${marks(chunk)})`, ...chunk)) map.get(row.id)!.add(row.user_id);
    }
  };
  fill("assignment_id", out.assignments);
  fill("group_id", out.groups);
  return out;
}

/** alle Teil-Hausaufgaben einer oder mehrerer Klassen (eine Abfrage je Tabelle) */
export function loadClassRecipients(db: Db, classIds: readonly string[]): RecipientMaps {
  const out: RecipientMaps = { assignments: new Map(), groups: new Map() };
  if (!classIds.length) return out;
  const list = [...new Set(classIds)];
  for (const row of all<{ id: string }>(db, `SELECT id FROM assignments WHERE audience = 'students' AND group_id IS NULL AND class_id IN (${marks(list)})`, ...list)) out.assignments.set(row.id, new Set());
  for (const row of all<{ id: string }>(db, `SELECT id FROM assignment_groups WHERE audience = 'students' AND class_id IN (${marks(list)})`, ...list)) out.groups.set(row.id, new Set());
  for (const row of all<{ assignment_id: string | null; group_id: string | null; user_id: string }>(
    db,
    `SELECT hr.assignment_id, hr.group_id, hr.user_id FROM homework_recipients hr
     LEFT JOIN assignments a ON a.id = hr.assignment_id LEFT JOIN assignment_groups g ON g.id = hr.group_id
     WHERE COALESCE(a.class_id, g.class_id) IN (${marks(list)})`,
    ...list,
  )) {
    if (row.assignment_id) out.assignments.get(row.assignment_id)?.add(row.user_id);
    else if (row.group_id) out.groups.get(row.group_id)?.add(row.user_id);
  }
  return out;
}

/** Empfänger einer Zuweisung (Teil einer Gruppe → die der Gruppe); null = ganze Klasse */
export function recipientsOf(maps: RecipientMaps, row: { id: string; group_id?: string | null }): Set<string> | null {
  if (row.group_id) return maps.groups.get(row.group_id) ?? null;
  return maps.assignments.get(row.id) ?? null;
}

/** Gilt die Zuweisung für das Kind? (Mitgliedschaft prüft der Aufrufer) */
export const appliesTo = (recipients: ReadonlySet<string> | null, studentId: string) => recipients === null || recipients.has(studentId);

/** Liste der Empfänger, die (noch) in `students` sind – für DTOs der Lehrkraft */
export function recipientList(recipients: ReadonlySet<string> | null, students: ReadonlySet<string>): string[] | undefined {
  return recipients ? [...recipients].filter((id) => students.has(id)) : undefined;
}

/** Kinder prüfen: nur Schüler:innen der Klasse, mindestens 1, doppelte fallen weg */
export function validateRecipients(db: Db, classId: string, raw: unknown): string[] {
  if (!Array.isArray(raw) || !raw.every((id) => typeof id === "string" && id.length > 0 && id.length <= 200)) {
    throw new HttpError(400, "studentIds muss eine Liste von Kindern sein.");
  }
  const ids = [...new Set(raw as string[])];
  if (ids.length === 0) throw new HttpError(400, "Bitte mindestens ein Kind wählen.");
  if (ids.length > MAX_RECIPIENTS) throw new HttpError(400, `Höchstens ${MAX_RECIPIENTS} Kinder.`);
  const members = new Set(all<{ user_id: string }>(
    db,
    `SELECT user_id FROM memberships WHERE class_id = ? AND role = 'student' AND user_id IN (${marks(ids)})`,
    classId, ...ids,
  ).map((row) => row.user_id));
  const foreign = ids.filter((id) => !members.has(id));
  if (foreign.length) throw new HttpError(400, foreign.length === 1 ? "Ein gewähltes Kind ist nicht in der Klasse." : `${foreign.length} gewählte Kinder sind nicht in der Klasse.`);
  return ids;
}

/** Empfänger eintragen (schon eingetragene bleiben); liefert die NEU eingetragenen */
export function insertRecipients(db: Db, target: { assignmentId: string } | { groupId: string }, userIds: readonly string[], addedBy: string | null, at: string): string[] {
  const added: string[] = [];
  const isGroup = "groupId" in target;
  const id = isGroup ? target.groupId : target.assignmentId;
  for (const userId of userIds) {
    const result = run(
      db,
      `INSERT INTO homework_recipients (assignment_id, group_id, user_id, added_by, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`,
      isGroup ? null : id, isGroup ? id : null, userId, addedBy, at,
    );
    if (Number(result.changes) > 0) added.push(userId);
  }
  return added;
}

/** Empfänger austragen; liefert die entfernten */
export function removeRecipients(db: Db, target: { assignmentId: string } | { groupId: string }, userIds: readonly string[]): string[] {
  const removed: string[] = [];
  const column = "groupId" in target ? "group_id" : "assignment_id";
  const id = "groupId" in target ? target.groupId : target.assignmentId;
  for (const userId of userIds) {
    const result = run(db, `DELETE FROM homework_recipients WHERE ${column} = ? AND user_id = ?`, id, userId);
    if (Number(result.changes) > 0) removed.push(userId);
  }
  return removed;
}

// ---------------------------------------------------------------------------
// „Kinder ändern …“ und Rückgängig

/**
 * Teil-Hausaufgabe (Einzel-HA ohne Gruppe oder Gruppe) mit Rechteprüfung wie beim Löschen: Owner oder wer sie mit
 * shared-edit gestellt hat. Schon gelöscht → null.
 */
export function partialTargetChecked(db: Db, user: UserRow, change: { assignmentId?: string; groupId?: string }) {
  const row = change.groupId
    ? get<{ class_id: string; created_by: string | null; audience: string; group_id: null }>(db, "SELECT class_id, created_by, audience, NULL AS group_id FROM assignment_groups WHERE id = ?", change.groupId)
    : get<{ class_id: string; created_by: string | null; audience: string; group_id: string | null }>(db, "SELECT class_id, created_by, audience, group_id FROM assignments WHERE id = ?", change.assignmentId ?? "");
  if (!row) return null;
  const info = classAccess(db, row.class_id, user);
  if (info.access === "none") throw new HttpError(404, "Diese Hausaufgabe gibt es nicht (mehr).");
  const may = mayChangeOwn(info.access, row.created_by, user.id);
  if (!may) throw new HttpError(403, "Die Kinder darf nur die betreuende Lehrkraft (oder wer die Hausaufgabe gestellt hat) ändern.");
  if (row.group_id) throw new HttpError(400, "Das ist ein Teil einer Hausaufgabe. Bitte ändere die Kinder der ganzen Hausaufgabe.");
  if (row.audience !== "students") throw new HttpError(400, "Diese Hausaufgabe gilt für die ganze Klasse.");
  const key: { assignmentId: string } | { groupId: string } = change.groupId ? { groupId: change.groupId } : { assignmentId: change.assignmentId! };
  return { classId: row.class_id, key };
}

/**
 * „Kinder ändern …“ an einer Teil-Hausaufgabe: neue Empfängerliste (mindestens 1 Kind der Klasse). Liefert, wer dazu
 * kam bzw. wegfiel, und das Rückgängig.
 */
export function setRecipients(db: Db, user: UserRow, change: { assignmentId?: string; groupId?: string }, raw: unknown): { recipients: string[]; added: string[]; removed: string[]; undo: AssignUndo } {
  return transaction(db, () => {
    const target = partialTargetChecked(db, user, change);
    if (!target) throw new HttpError(404, "Diese Hausaufgabe gibt es nicht (mehr).");
    const next = validateRecipients(db, target.classId, raw);
    const column = "groupId" in target.key ? "group_id" : "assignment_id";
    const id = "groupId" in target.key ? target.key.groupId : target.key.assignmentId;
    const before = all<{ user_id: string }>(db, `SELECT user_id FROM homework_recipients WHERE ${column} = ?`, id).map((row) => row.user_id);
    const removed = removeRecipients(db, target.key, before.filter((kid) => !next.includes(kid)));
    const added = insertRecipients(db, target.key, next.filter((kid) => !before.includes(kid)), user.id, nowIso());
    const undo: AssignUndo = {};
    if (added.length) undo.addedRecipients = [{ ...target.key, userIds: added }];
    if (removed.length) undo.removedRecipients = [{ ...target.key, userIds: removed }];
    return { recipients: next, added, removed, undo };
  });
}

// ---------------------------------------------------------------------------
// Überschneidung: hat ein Kind dasselbe schon als offene, nicht erledigte Hausaufgabe?

export interface OverlapHit {
  studentId: string;
  /** Termin der laufenden Hausaufgabe (frühester, wenn mehrere) */
  dueDate: string | null;
  assignmentId?: string;
  groupId?: string;
}

interface OpenPart {
  row: AssignmentRow & { g_kind: string | null; g_sheet: string | null; g_audience: string | null; ws_json: string | null };
  blocks: Set<string>;
}

/** offene Hausaufgaben der Klasse als Einheiten (Einzel-HA bzw. Gruppe) mit ihren Teilen */
function openUnits(db: Db, classId: string, today: string) {
  const rows = all<OpenPart["row"]>(
    db,
    `SELECT a.*, g.kind AS g_kind, g.sheet_id AS g_sheet, g.audience AS g_audience,
       CASE WHEN a.kind = 'worksheet' AND a.group_id IS NULL THEN w.data_json END AS ws_json
     FROM assignments a LEFT JOIN assignment_groups g ON g.id = a.group_id LEFT JOIN worksheets w ON w.id = a.worksheet_id
     WHERE a.class_id = ? AND (a.due_date IS NULL OR a.due_date >= ?) ORDER BY a.due_date IS NULL, a.due_date, a.created_at`,
    classId, today,
  );
  const units = new Map<string, { key: { assignmentId?: string; groupId?: string }; groupKind: string | null; sheetId: string | null; due: string | null; parts: OpenPart[] }>();
  for (const row of rows) {
    const blocks = new Set<string>();
    if (row.kind === "block" && row.block_id) blocks.add(row.block_id);
    for (const id of parseOptions(row.options_json).mix ?? []) blocks.add(id);
    // gemischte Hausaufgabe (älteres Format): die Übungen auf dem Blatt
    if (row.ws_json) {
      try {
        const data = JSON.parse(row.ws_json) as { origin?: string; items?: { blockId?: unknown }[] };
        if (data.origin === "homework-mix") for (const item of data.items ?? []) if (typeof item.blockId === "string") blocks.add(item.blockId);
      } catch { /* kaputtes Blatt */ }
    }
    const unitKey = row.group_id ? "g:" + row.group_id : "a:" + row.id;
    let unit = units.get(unitKey);
    if (!unit) {
      unit = { key: row.group_id ? { groupId: row.group_id } : { assignmentId: row.id }, groupKind: row.g_kind, sheetId: row.g_sheet, due: row.due_date, parts: [] };
      units.set(unitKey, unit);
    }
    unit.parts.push({ row, blocks });
  }
  return [...units.values()];
}

/**
 * Je Kind die offenen (Termin heute oder später bzw. ohne), noch nicht erledigten Hausaufgaben mit demselben Inhalt:
 * eine Übung → jede Hausaufgabe, die sie enthält (auch als Teil, gemischt oder auf einem gemischten Blatt); mehrere
 * Übungen → eine Hausaufgabe, die alle enthält; Serie → dieselbe Serie; Plan → derselbe Plan als Hausaufgabe.
 * „Erledigt“ nach partDone für die betroffenen Teile. Liefert je betroffenem Kind einen Treffer (frühester Termin).
 */
export function homeworkOverlap(db: Db, classId: string, target: DistributeTarget, studentIds: readonly string[], today: string): OverlapHit[] {
  if (!studentIds.length) return [];
  const units = openUnits(db, classId, today);
  if (!units.length) return [];
  const wanted = target.type === "blocks" ? new Set(target.blockIds) : null;
  const relevant = units.map((unit) => {
    let parts: OpenPart[] = [];
    if (target.type === "plan") parts = unit.groupKind === "plan" && unit.sheetId === target.sheetId ? unit.parts : [];
    else if (target.type === "series") parts = unit.parts.filter((part) => part.row.kind === "worksheet" && part.row.worksheet_id === target.worksheetId);
    else {
      parts = unit.parts.filter((part) => [...part.blocks].some((id) => wanted!.has(id)));
      const covered = new Set(parts.flatMap((part) => [...part.blocks].filter((id) => wanted!.has(id))));
      if (covered.size < wanted!.size) parts = [];
    }
    return { unit, parts };
  }).filter((entry) => entry.parts.length > 0);
  if (!relevant.length) return [];

  const partIds = relevant.flatMap((entry) => entry.parts.map((part) => part.row.id));
  const kids = [...new Set(studentIds)];
  const stats = new Map<string, { rounds: number; tasks: number }>();
  for (const row of all<{ assignment_id: string; user_id: string; rounds: number; tasks: number }>(
    db,
    `SELECT assignment_id, user_id, COUNT(*) AS rounds, SUM(total) AS tasks FROM results
     WHERE assignment_id IN (${marks(partIds)}) AND user_id IN (${marks(kids)}) GROUP BY assignment_id, user_id`,
    ...partIds, ...kids,
  )) stats.set(row.assignment_id + "|" + row.user_id, { rounds: Number(row.rounds), tasks: Number(row.tasks ?? 0) });

  const maps = loadRecipients(db, {
    assignmentIds: relevant.filter((entry) => entry.unit.key.assignmentId).map((entry) => entry.unit.key.assignmentId!),
    groupIds: relevant.filter((entry) => entry.unit.key.groupId).map((entry) => entry.unit.key.groupId!),
  });
  const hits: OverlapHit[] = [];
  for (const kid of kids) {
    for (const { unit, parts } of relevant) {
      const recipients = unit.key.groupId ? maps.groups.get(unit.key.groupId) ?? null : maps.assignments.get(unit.key.assignmentId!) ?? null;
      if (!appliesTo(recipients, kid)) continue;
      const open = parts.some((part) => {
        const stat = stats.get(part.row.id + "|" + kid);
        return !partDone({ ...parseOptions(part.row.options_json), count: part.row.count }, stat?.rounds ?? 0, stat?.tasks ?? 0);
      });
      if (!open) continue;
      hits.push({ studentId: kid, dueDate: unit.due, ...unit.key });
      break; // Einheiten sind nach Termin sortiert: der erste Treffer ist der früheste
    }
  }
  return hits;
}
