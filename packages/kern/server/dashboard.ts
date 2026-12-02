// Startseite der Lehrkraft: Überblick über alle Klassen, deren Lehrkraft man ist.
// Nur Kinder dieser Klassen; jede Abfrage beginnt bei den eigenen Klassen (CTE tc).

import {
  GOOD_SCORE, type ClassHighlights, type DashboardActivity, type DashboardAssignment, type DashboardAttention, type DashboardDay, type DashboardGroup, type DashboardStudent, type DashboardWeek, type TeacherDashboard,
} from "@app/src/shared/api-types.ts";
import { seriesBlockIds, withdrawnShare, type BlockCatalog } from "@app/server/blocks.ts";
import { all, type AssignmentRow, type Db, type UserRow } from "@app/server/db.ts";
import { assignmentTitle, DELETED_WORKSHEET_TITLE, partWithdrawn, toAssignment } from "@schule/kern/server/domain.ts";
import { ACCESSIBLE_CLASSES_SQL, classInfoFor } from "@app/server/access.ts";
import { classGroupSummaries } from "@schule/kern/server/groups.ts";
import { pausedByAssignment } from "@app/server/paused.ts";
import { isSchoolDay } from "@schule/kern/src/shared/schoolcalendar.ts";
import { loadRecipients, recipientCountSql, recipientList, recipientsOf, visibleSql } from "@schule/kern/server/audience.ts";
import { profil } from "@schule/kern/src/shared/profil.ts";
import { activityActiveSql, activityDashboardExtra, activityDays, activityRecent } from "@schule/kern/server/activities.ts";

/** Roh-Runden für „Zuletzt geübt“ (die Oberfläche fasst sie zu Zeilen zusammen) */
const RECENT_LIMIT = 80;
const DAY = 24 * 60 * 60 * 1000;

/** Datum YYYY-MM-DD in der Zeitzone des Servers (Fälligkeiten sind Kalendertage). */
export function localDate(now: Date, offsetDays = 0): string {
  // im Kalender zählen, nicht in 24-Stunden-Schritten: Am Tag der Zeitumstellung (25 bzw. 23 Stunden) lag „gestern“ sonst
  // noch auf heute (25.10.2026, 23 Uhr: zweimal Sonntag, kein Montag)
  if (!offsetDays) return now.toLocaleDateString("sv-SE");
  const noon = new Date(now.toLocaleDateString("sv-SE") + "T12:00:00Z");
  noon.setUTCDate(noon.getUTCDate() + offsetDays);
  return noon.toISOString().slice(0, 10);
}

/**
 * Eigene Klassen fürs Dashboard: nur mit Datenzugriff (owner/shared-*) UND mindestens einer Zuweisung.
 * Ohne Klassen, die die Lehrkraft ausgeblendet hat. Parameter: teacherId, teacherId, teacherId. st = Kinder dieser Klassen.
 */
const TC = `WITH acc AS (${ACCESSIBLE_CLASSES_SQL}),
  -- betreute Klassen immer, sonst nur Klassen mit mindestens einer Zuweisung (IServ-Gruppen ohne ${profil.fach} bleiben draußen)
  tc AS (SELECT DISTINCT acc.class_id FROM acc WHERE (acc.access = 'owner' OR EXISTS (SELECT 1 FROM assignments a WHERE a.class_id = acc.class_id))
    AND acc.class_id NOT IN (SELECT class_id FROM class_hidden WHERE teacher_id = ?)),
  st AS (SELECT m.class_id, m.user_id FROM memberships m JOIN tc ON tc.class_id = m.class_id WHERE m.role = 'student')`;

/** Eine einzelne Klasse (Zugriff vorher geprüft, z. B. Klassenseite). Parameter: classId. */
const ONE_CLASS = `WITH tc AS (SELECT ? AS class_id),
  st AS (SELECT m.class_id, m.user_id FROM memberships m JOIN tc ON tc.class_id = m.class_id WHERE m.role = 'student')`;

/** Alle Klassen der Schule (Schulüberblick, nur Admins; Zugriff vorher geprüft). Keine Parameter. */
const ALL_CLASSES = `WITH tc AS (SELECT id AS class_id FROM classes),
  st AS (SELECT m.class_id, m.user_id FROM memberships m JOIN tc ON tc.class_id = m.class_id WHERE m.role = 'student')`;

/** Klassen, auf die sich eine Abfrage bezieht: CTE-Kopf (tc, st) und seine Parameter */
export interface Scope { sql: string; params: string[] }
export const teacherScope = (teacherId: string): Scope => ({ sql: TC, params: [teacherId, teacherId, teacherId] });
export const classScope = (classId: string): Scope => ({ sql: ONE_CLASS, params: [classId] });
export const schoolScope: Scope = { sql: ALL_CLASSES, params: [] };

/** Klasse eines Kindes für die Anzeige: bevorzugt die der Zuweisung, sonst die alphabetisch erste eigene. */
const STUDENT_CLASS = `(SELECT c2.id FROM st s2 JOIN classes c2 ON c2.id = s2.class_id WHERE s2.user_id = %USER% ORDER BY c2.name COLLATE NOCASE LIMIT 1)`;

/**
 * Kurzlebiger Zwischenspeicher für aufwendige Zusammenfassungen (Startseite „Übersicht“): je Datenbank und Schlüssel
 * (Lehrkraft + Tag + Zeitraum) höchstens `ttlMs` alt. Schreibzugriffe leeren ihn nicht – die kurze Frist genügt.
 */
export const OVERVIEW_TTL_MS = 60_000;
const summaryCache = new WeakMap<object, Map<string, { at: number; value: unknown }>>();
export function cachedSummary<T>(db: object, key: string, compute: () => T, nowMs = Date.now(), ttlMs = OVERVIEW_TTL_MS): T {
  let perDb = summaryCache.get(db);
  if (!perDb) summaryCache.set(db, (perDb = new Map()));
  const hit = perDb.get(key);
  if (hit && nowMs - hit.at >= 0 && nowMs - hit.at < ttlMs) return hit.value as T;
  const value = compute();
  perDb.set(key, { at: nowMs, value });
  // alte Einträge nicht ewig behalten
  if (perDb.size > 200) for (const [k, v] of perDb) if (nowMs - v.at >= ttlMs) perDb.delete(k);
  return value;
}

/**
 * Zeitraum für „Am meisten geübt“: heute, diese Woche (ab Montag), diesen Monat, insgesamt; dazu die Stufen des
 * gemeinsamen Zeitraums der Oberfläche (RangeSelect): letzte 4 Wochen („4w“, heute und 27 Tage davor) und seit
 * Schuljahresbeginn („jahr“, 1. August)
 */
export type ActivePeriod = "today" | "week" | "month" | "all" | "4w" | "jahr";
export const ACTIVE_PERIODS: readonly ActivePeriod[] = ["today", "week", "month", "all", "4w", "jahr"];

/** Beginn des Zeitraums als ISO-Zeitpunkt (Mitternacht Ortszeit), null = ohne Grenze */
export function periodStart(now: Date, period: ActivePeriod): string | null {
  if (period === "all") return null;
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (period === "week") start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  if (period === "month") start.setDate(1);
  if (period === "4w") start.setDate(start.getDate() - 27);
  if (period === "jahr") { start.setFullYear(start.getMonth() >= 7 ? start.getFullYear() : start.getFullYear() - 1, 7, 1); }
  return start.toISOString();
}

/**
 * Offene Hausaufgaben (Termin nicht vorbei), die die Kinder nicht sehen, weil alle Übungen dahinter zurückgezogen sind:
 * Anzahl je Klasse und IDs der Einzel-Zuweisungen. Zählweise wie classStatus (Zuweisung ohne Gruppe bzw. Gruppe = eine).
 */
export function withdrawnOpenByClass(db: Db, catalog: BlockCatalog, classIds: readonly string[], today: string): { counts: Map<string, number>; assignments: Set<string>; list: { classId: string; title: string }[] } {
  const list: { classId: string; title: string }[] = [];
  const counts = new Map<string, number>();
  const assignments = new Set<string>();
  if (classIds.length === 0) return { counts, assignments, list };
  const marks = classIds.map(() => "?").join(", ");
  const bump = (classId: string) => counts.set(classId, (counts.get(classId) ?? 0) + 1);
  for (const row of all<{ id: string; class_id: string; kind: string; block_id: string | null; data_json: string | null; ws_title: string | null }>(
    db,
    `SELECT a.id, a.class_id, a.kind, a.block_id, w.data_json, w.title AS ws_title FROM assignments a LEFT JOIN worksheets w ON w.id = a.worksheet_id
     WHERE a.group_id IS NULL AND (a.due_date IS NULL OR a.due_date >= ?) AND a.class_id IN (${marks})`,
    today, ...classIds,
  )) {
    const gone = row.kind === "block"
      ? !!row.block_id && catalog.get(row.block_id)?.withdrawn === true
      : (() => { const share = withdrawnShare(seriesBlockIds(row.data_json), catalog); return share.total > 0 && share.withdrawn === share.total; })();
    if (gone) { assignments.add(row.id); bump(row.class_id); list.push({ classId: row.class_id, title: (row.kind === "block" ? catalog.get(row.block_id ?? "")?.title : row.ws_title) ?? "Hausaufgabe" }); }
  }
  const parts = new Map<string, boolean[]>();
  const isGone = (id: string) => catalog.get(id)?.withdrawn === true;
  for (const part of all<{ group_id: string; block_id: string | null; options_json: string | null; worksheet_id: string | null; ws_data: string | null; ws_exists: number | null }>(
    db,
    `SELECT a.group_id, a.block_id, a.options_json, a.worksheet_id, w.data_json AS ws_data, w.id IS NOT NULL AS ws_exists FROM assignments a
     LEFT JOIN worksheets w ON w.id = a.worksheet_id WHERE a.group_id IS NOT NULL AND a.class_id IN (${marks})`,
    ...classIds,
  )) {
    // Serien-Teil weg: Serie gelöscht oder alle Aufgaben aus zurückgezogenen Übungen (wie partGone in groups.ts, assign.ts)
    const ids = part.worksheet_id ? seriesBlockIds(part.ws_data) : [];
    const gone = part.worksheet_id ? !part.ws_exists || (ids.length > 0 && ids.every(isGone)) : partWithdrawn(isGone, part.block_id, part.options_json);
    parts.set(part.group_id, [...(parts.get(part.group_id) ?? []), gone]);
  }
  for (const g of all<{ id: string; class_id: string; title: string }>(db, `SELECT id, class_id, title FROM assignment_groups WHERE (due_date IS NULL OR due_date >= ?) AND class_id IN (${marks})`, today, ...classIds)) {
    const gone = parts.get(g.id) ?? [];
    if (gone.length > 0 && gone.every(Boolean)) { bump(g.class_id); list.push({ classId: g.class_id, title: g.title || "Hausaufgabe" }); }
  }
  return { counts, assignments, list };
}

/** Automatischer Titel „2 Übungen“ → die Namen der Übungen („Prozent P, Prozent Q“, gekürzt) */
function autoGroupTitle(g: { kind: string; title: string; partBlockIds?: string[] }, catalog: BlockCatalog): string {
  if (g.kind === "plan" || !/^\d+ Übungen?$/.test(g.title) || !g.partBlockIds?.length) return g.title;
  const names = g.partBlockIds.filter((id) => !catalog.get(id)?.withdrawn).map((id) => catalog.get(id)?.title).filter((name): name is string => !!name);
  if (names.length === 0) return g.title;
  const out: string[] = [];
  let length = 0;
  for (const name of names) {
    if (out.length > 0 && length + name.length + 2 > 44) return `${out.join(", ")} u. a.`;
    out.push(name);
    length += name.length + 2;
  }
  return out.join(", ");
}

/** Letzte Aktivitäten (Runden; die Oberfläche fasst Folgerunden derselben Übung zu einer Zeile zusammen, daher reichlich) –
 *  für alle eigenen Klassen (Startseite) oder eine Klasse (Klassen-Übersicht, `classScope`). Neueste zuerst. */
export function recentActivity(db: Db, scope: Scope, blockTitle: (id: string) => string | undefined): DashboardActivity[] {
  const recentRows = all<{
    created_at: string; user_id: string; name: string; kind: "block" | "worksheet"; block_id: string | null; worksheet_id: string | null;
    title: string | null; ws_title: string | null; score: number; total: number; assignment_id: string | null; class_id: string; class_name: string;
  }>(
    db,
    `${scope.sql}
     SELECT x.*, c.name AS class_name FROM (
       SELECT r.created_at, r.user_id, u.name, r.kind, r.block_id, r.worksheet_id, r.title, w.title AS ws_title, r.score, r.total, r.id,
         CASE WHEN a.class_id IN (SELECT class_id FROM tc) THEN r.assignment_id END AS assignment_id,
         COALESCE(CASE WHEN a.class_id IN (SELECT class_id FROM st WHERE st.user_id = r.user_id) THEN a.class_id END,
                  ${STUDENT_CLASS.replace("%USER%", "r.user_id")}) AS class_id
       FROM results r
       JOIN users u ON u.id = r.user_id
       LEFT JOIN assignments a ON a.id = r.assignment_id
       LEFT JOIN worksheets w ON w.id = r.worksheet_id
       WHERE r.user_id IN (SELECT user_id FROM st)
       ORDER BY r.created_at DESC, r.id DESC
       LIMIT ${RECENT_LIMIT}
     ) x JOIN classes c ON c.id = x.class_id
     ORDER BY x.created_at DESC, x.id DESC`,
    ...scope.params,
  );
  const rows: DashboardActivity[] = recentRows.map((row): DashboardActivity => ({
    at: row.created_at,
    studentId: row.user_id,
    studentName: row.name,
    classId: row.class_id,
    className: row.class_name,
    kind: row.kind,
    title: row.kind === "worksheet" ? (row.ws_title ?? row.title ?? DELETED_WORKSHEET_TITLE) : (row.block_id && blockTitle(row.block_id)) || row.block_id || "Übung",
    blockId: row.block_id,
    worksheetId: row.worksheet_id,
    score: Number(row.score),
    tasks: Number(row.total),
    assignmentId: row.assignment_id,
  }));
  // weitere Aktivitäten (Kurs-Level, Abgaben der letzten 14 Tage) gehören mit in die Liste
  const more = activityRecent(db, scope, new Date(Date.now() - 14 * DAY).toISOString(), 60) as unknown as DashboardActivity[];
  return more.length ? [...rows, ...more].sort((a, b) => b.at.localeCompare(a.at)).slice(0, RECENT_LIMIT) : rows;
}

export function buildDashboard(db: Db, teacher: UserRow, catalog: BlockCatalog, now = new Date(), activePeriod: ActivePeriod = "week"): TeacherDashboard {
  const teacherId = teacher.id;
  const today = localDate(now);
  const weekAgoDate = localDate(now, -7);
  const weekAgo = new Date(now.getTime() - 7 * DAY).toISOString();
  // Titel zurückgezogener Übungen tragen „(zurückgezogen)“ schon – nie doppelt anzeigen
  const blockTitle = (id: string) => catalog.get(id)?.title?.replace(/(\s*\(zurückgezogen\))+$/, " (zurückgezogen)");
  const scope = teacherScope(teacherId);

  // --- Klassen
  const activeSources = ["SELECT user_id FROM results WHERE created_at >= ?", ...activityActiveSql()];
  const classRows = all<{ id: string; active: number; open: number }>(
    db,
    `${TC}
     SELECT c.id,
       (SELECT COUNT(DISTINCT x.user_id) FROM (${activeSources.join(" UNION ")}) x
          JOIN memberships s ON s.user_id = x.user_id AND s.class_id = c.id AND s.role = 'student') AS active, -- seit Montag (wie „diese Woche“ überall in der Übersicht); Abgaben weiterer Aktivitäten (Kurse) zählen mit
       (SELECT COUNT(*) FROM assignments a WHERE a.class_id = c.id AND a.group_id IS NULL AND (a.due_date IS NULL OR a.due_date >= ?))
         + (SELECT COUNT(*) FROM assignment_groups g WHERE g.class_id = c.id AND (g.due_date IS NULL OR g.due_date >= ?)) AS open
     FROM classes c JOIN tc ON tc.class_id = c.id
     ORDER BY COALESCE(c.grade_override, c.grade) IS NULL, COALESCE(c.grade_override, c.grade), c.name COLLATE NOCASE`,
    ...scope.params, ...activeSources.map(() => periodStart(now, "week") ?? weekAgo), today, today,
  );
  // Hausaufgaben nur aus zurückgezogenen Werkstatt-Übungen sehen die Kinder nicht: nicht als „offen“ zählen (wie MCP klassenstand)
  const goneByClass = withdrawnOpenByClass(db, catalog, classRows.map((row) => row.id), today);
  const classes = classRows.map((row) => ({ ...classInfoFor(db, row.id, teacher), activeThisWeek: Number(row.active), openAssignments: Math.max(0, Number(row.open) - (goneByClass.counts.get(row.id) ?? 0)) }));

  // --- Zuweisungen (offen oder in den letzten 7 Tagen fällig)
  const assignmentRows = all<AssignmentRow & { ws_title: string | null; class_name: string; student_count: number; done_count: number | null; avg_score: number | null }>(
    db,
    `${TC},
     best AS (
       SELECT r.assignment_id, r.user_id, MAX(r.score) AS best, SUM(r.total) AS tasks
       FROM results r
       JOIN assignments a2 ON a2.id = r.assignment_id
       JOIN st ON st.class_id = a2.class_id AND st.user_id = r.user_id
       WHERE ${visibleSql("a2", "r.user_id")}
       GROUP BY r.assignment_id, r.user_id
     )
     SELECT a.*, w.title AS ws_title, c.name AS class_name,
       ${recipientCountSql("a")} AS student_count,
       -- erledigt wie bei den Kindern (partDone): bei „mindestens“ erst mit genug Aufgaben, sonst mit einer Runde
       (SELECT COUNT(*) FROM best b WHERE b.assignment_id = a.id
          AND (COALESCE(json_extract(a.options_json, '$.countBy'), '') != 'min' OR b.tasks >= a.count)) AS done_count,
       (SELECT AVG(b.best) FROM best b WHERE b.assignment_id = a.id) AS avg_score
     FROM assignments a
     JOIN tc ON tc.class_id = a.class_id
     JOIN classes c ON c.id = a.class_id
     LEFT JOIN worksheets w ON w.id = a.worksheet_id
     -- Teile einer Hausaufgabe aus mehreren Übungen nicht einzeln (die stehen auf der Klassenseite gesammelt)
     WHERE a.group_id IS NULL AND (a.due_date IS NULL OR a.due_date >= ?)
     ORDER BY a.due_date IS NULL, a.due_date, a.created_at DESC
     LIMIT 50`,
    ...scope.params, weekAgoDate,
  );
  // Teil-Hausaufgaben: Empfänger (nur noch Mitglieder) – für „4 Kinder“ und den Stand-Dialog
  const recipients = loadRecipients(db, { assignmentIds: assignmentRows.filter((row) => !goneByClass.assignments.has(row.id)).map((row) => row.id) });
  const members = new Map<string, Set<string>>();
  if (recipients.assignments.size) {
    const classIds = [...new Set(assignmentRows.map((row) => row.class_id))];
    for (const row of all<{ class_id: string; user_id: string }>(db, `SELECT class_id, user_id FROM memberships WHERE role = 'student' AND class_id IN (${classIds.map(() => "?").join(", ")})`, ...classIds)) {
      members.set(row.class_id, (members.get(row.class_id) ?? new Set()).add(row.user_id));
    }
  }
  const assignments: DashboardAssignment[] = assignmentRows.filter((row) => !goneByClass.assignments.has(row.id)).map((row) => {
    const list = recipientList(recipientsOf(recipients, row), members.get(row.class_id) ?? new Set());
    return {
      ...toAssignment(row, blockTitle),
      className: row.class_name,
      doneCount: Number(row.done_count ?? 0),
      studentCount: Number(row.student_count),
      averageScore: row.avg_score === null ? null : Math.round(Number(row.avg_score)),
      ...(list ? { recipients: list } : {}),
    };
  });

  // Hausaufgaben aus mehreren Übungen und Trainingspläne (Gruppen): wie auf der Klassenseite, ohne ganz zurückgezogene
  const groups: DashboardGroup[] = [];
  for (const klass of classes) {
    const studentIds = new Set(all<{ user_id: string }>(db, "SELECT user_id FROM memberships WHERE class_id = ? AND role = 'student'", klass.id).map((row) => row.user_id));
    for (const g of classGroupSummaries(db, klass.id, studentIds, catalog)) {
      if (g.dueDate !== null && g.dueDate < weekAgoDate) continue;
      if (g.partCount === 0 && g.withdrawnParts) continue;
      groups.push({
        id: g.id, classId: klass.id, className: klass.name, kind: g.kind, title: autoGroupTitle(g, catalog), dueDate: g.dueDate, doneCount: g.doneBy.length,
        studentCount: g.recipients ? g.recipients.length : studentIds.size, partCount: g.partCount, ...(g.kind === "plan" && g.sheetId ? { sheetId: g.sheetId } : {}), ...(g.withdrawnBlocks ? { withdrawnBlocks: g.withdrawnBlocks } : {}), ...(g.recipients ? { recipients: g.recipients } : {}),
      });
    }
  }
  groups.sort((a, b) => (a.dueDate === null ? 1 : 0) - (b.dueDate === null ? 1 : 0) || (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));

  const mostActive = mostActiveStudents(db, scope, periodStart(now, activePeriod));

  const recent = recentActivity(db, scope, blockTitle);

  const { items: attention, total: attentionTotal } = attentionItems(db, scope, now, blockTitle, catalog);

  const withdrawnAssignments = [...goneByClass.counts.values()].reduce((sum, n) => sum + n, 0);
  const classNames = new Map(classes.map((row) => [row.id, row.name]));
  const withdrawnList = goneByClass.list.slice(0, 5).map((item) => ({ ...item, className: classNames.get(item.classId) ?? "" }));
  const week = weekActivity(db, scope, now);
  return { classes, assignments, groups, mostActive, recent, week, attention, attentionTotal, ...activityDashboardExtra(db, scope, now, "teacher"), ...(withdrawnAssignments > 0 ? { withdrawnAssignments, withdrawnList } : {}) };
}

/** An so vielen der 7 Tage geübt = „regelmäßig“ */
export const REGULAR_DAYS = 3;

/**
 * „Diese Woche“: die letzten 7 Kalendertage (heute zuletzt, Zeitzone des Servers) – je Tag Kinder und Aufgaben, dazu wie
 * viele Kinder überhaupt bzw. an mindestens 3 Tagen geübt haben. `regularKids` je Tag: davon an 3+ Tagen geübt.
 */
/** 7 Tage bis heute; weeksBack = so viele Wochen früher (Pfeile ‹ › an „Diese Woche“) */
export function weekActivity(db: Db, scope: Scope, now: Date, weeksBack = 0): DashboardWeek {
  const dates = Array.from({ length: 7 }, (_, i) => localDate(now, i - 6 - 7 * weeksBack));
  const rows = all<{ user_id: string; created_at: string; total: number }>(
    db,
    `${scope.sql} SELECT r.user_id, r.created_at, r.total FROM results r WHERE r.user_id IN (SELECT user_id FROM st) AND r.created_at >= ?`,
    ...scope.params, new Date(now.getTime() - (8 + 7 * weeksBack) * DAY).toISOString(),
  );
  const total = Number(all<{ n: number }>(db, `${scope.sql} SELECT COUNT(DISTINCT user_id) AS n FROM st`, ...scope.params)[0]?.n ?? 0);
  const kids = new Map<string, Set<string>>(dates.map((d) => [d, new Set<string>()]));
  const tasks = new Map<string, number>(dates.map((d) => [d, 0]));
  const levels = new Map<string, number>(dates.map((d) => [d, 0]));
  for (const row of rows) {
    const day = localDate(new Date(row.created_at));
    const set = kids.get(day);
    if (!set) continue;
    set.add(row.user_id);
    tasks.set(day, (tasks.get(day) ?? 0) + Number(row.total));
  }
  // weitere Aktivitäten (Kurse): Kinder mit einer Abgabe zählen als aktiv, gelöste Einheiten (Level) je Tag extra
  const more = activityDays(db, scope, new Date(now.getTime() - (8 + 7 * weeksBack) * DAY).toISOString());
  for (const row of more.touches) kids.get(localDate(new Date(row.at)))?.add(row.userId);
  for (const row of more.solved) {
    const day = localDate(new Date(row.at));
    if (levels.has(day)) levels.set(day, levels.get(day)! + 1);
  }
  const daysOf = new Map<string, number>();
  for (const set of kids.values()) for (const id of set) daysOf.set(id, (daysOf.get(id) ?? 0) + 1);
  const isRegular = (id: string) => (daysOf.get(id) ?? 0) >= REGULAR_DAYS;
  return {
    days: dates.map((date) => ({ date, kids: kids.get(date)!.size, regularKids: [...kids.get(date)!].filter(isRegular).length, tasks: tasks.get(date)!, ...(levels.get(date)! > 0 ? { levels: levels.get(date)! } : {}), schoolDay: isSchoolDay(date) })),
    practiced: daysOf.size,
    total,
    regular: [...daysOf.keys()].filter(isRegular).length,
  };
}

/** höchstens so viele Titel je Kind in „An diesem Tag geübt“ */
const DAY_TITLES = 4;

/**
 * Antippbare Säule in „Diese Woche“: wer am Kalendertag `date` (YYYY-MM-DD, Zeitzone des Servers) geübt hat, mit Aufgaben,
 * Runden und den geübten Übungen; Kurs-Abgaben zählen mit. Meiste Aufgaben zuerst, dann nach Name.
 */
export function dayActivity(db: Db, scope: Scope, date: string, blockTitle: (id: string) => string | undefined): DashboardDay {
  // großzügig laden (Zeitzone), dann genau nach Kalendertag filtern
  const from = new Date(new Date(date + "T00:00:00Z").getTime() - DAY).toISOString();
  const to = new Date(new Date(date + "T00:00:00Z").getTime() + 2 * DAY).toISOString();
  const rows = all<{ user_id: string; name: string; created_at: string; kind: string; block_id: string | null; title: string | null; ws_title: string | null; total: number; class_id: string; class_name: string }>(
    db,
    `${scope.sql}
     SELECT x.*, c.name AS class_name FROM (
       SELECT r.user_id, u.name, r.created_at, r.kind, r.block_id, r.title, w.title AS ws_title, r.total,
         ${STUDENT_CLASS.replace("%USER%", "r.user_id")} AS class_id
       FROM results r JOIN users u ON u.id = r.user_id LEFT JOIN worksheets w ON w.id = r.worksheet_id
       WHERE r.user_id IN (SELECT user_id FROM st) AND r.created_at >= ? AND r.created_at < ?
     ) x JOIN classes c ON c.id = x.class_id
     ORDER BY x.created_at`,
    ...scope.params, from, to,
  );
  interface Acc { studentId: string; name: string; classId: string; className: string; tasks: number; rounds: number; levels: number; titles: string[]; first: string; last: string }
  const byKid = new Map<string, Acc>();
  const touch = (id: string, name: string, classId: string, className: string, at: string): Acc => {
    const acc = byKid.get(id) ?? { studentId: id, name, classId, className, tasks: 0, rounds: 0, levels: 0, titles: [], first: at, last: at };
    if (at < acc.first) acc.first = at;
    if (at > acc.last) acc.last = at;
    byKid.set(id, acc);
    return acc;
  };
  const addTitle = (acc: Acc, title: string) => { if (!acc.titles.includes(title)) acc.titles.push(title); };
  for (const row of rows) {
    if (localDate(new Date(row.created_at)) !== date) continue;
    const acc = touch(row.user_id, row.name, row.class_id, row.class_name, row.created_at);
    acc.tasks += Number(row.total);
    acc.rounds += 1;
    addTitle(acc, row.kind === "worksheet" ? (row.ws_title ?? row.title ?? DELETED_WORKSHEET_TITLE) : (row.block_id && blockTitle(row.block_id)) || row.title || "Übung");
  }
  // weitere Aktivitäten (Kurs-Abgaben) mit Titel
  for (const row of activityRecent(db, scope, from, 2000) as unknown as DashboardActivity[]) {
    if (row.at >= to || localDate(new Date(row.at)) !== date) continue;
    const acc = touch(row.studentId, row.studentName, row.classId, row.className, row.at);
    acc.levels += 1;
    addTitle(acc, row.title);
  }
  const students = [...byKid.values()]
    .sort((a, b) => b.tasks + b.levels - (a.tasks + a.levels) || a.name.localeCompare(b.name, "de"))
    .map(({ levels, titles, ...rest }) => ({ ...rest, ...(levels > 0 ? { levels } : {}), titles: titles.slice(0, DAY_TITLES), moreTitles: Math.max(0, titles.length - DAY_TITLES) }));
  return { date, schoolDay: isSchoolDay(date), students };
}

/** Aktivste Kinder: meiste Aufgaben seit `since` (null = insgesamt), höchstens 5 */
function mostActiveStudents(db: Db, scope: Scope, since: string | null): DashboardStudent[] {
  const activeRows = all<{ user_id: string; name: string; tasks: number; rounds: number; last_active: string; class_id: string; class_name: string }>(
    db,
    `${scope.sql}
     SELECT x.*, c.name AS class_name FROM (
       SELECT r.user_id, u.name, SUM(r.total) AS tasks, COUNT(*) AS rounds, MAX(r.created_at) AS last_active,
         ${STUDENT_CLASS.replace("%USER%", "r.user_id")} AS class_id
       FROM results r JOIN users u ON u.id = r.user_id
       WHERE r.created_at >= ? AND r.user_id IN (SELECT user_id FROM st)
       GROUP BY r.user_id
       ORDER BY tasks DESC, last_active DESC
       LIMIT 5
     ) x JOIN classes c ON c.id = x.class_id
     ORDER BY x.tasks DESC, x.last_active DESC`,
    ...scope.params, since ?? "",
  );
  return activeRows.map((row): DashboardStudent => ({
    studentId: row.user_id,
    name: row.name,
    classId: row.class_id,
    className: row.class_name,
    tasks: Number(row.tasks),
    rounds: Number(row.rounds),
    lastActive: row.last_active,
  }));
}

/**
 * Beste Runde eines Kindes (s) zu einer Zuweisung (a): Runden der Hausaufgabe und alle Runden derselben Übung bzw.
 * Aufgabenserie seit dem Stellen der Hausaufgabe – auch im Trainingsplan oder frei geübt (gemischte Runden nicht,
 * deren Punkte gehören zu mehreren Übungen). Höchste Punktzahl, bei Gleichstand die neueste.
 */
const BEST_RUN = `FROM results r WHERE r.user_id = s.user_id AND (r.assignment_id = a.id OR (r.created_at >= a.created_at AND (
    (a.kind = 'block' AND r.kind = 'block' AND r.block_id = a.block_id AND r.title IS NULL)
    OR (a.kind = 'worksheet' AND r.kind = 'worksheet' AND r.worksheet_id = a.worksheet_id))))
  ORDER BY r.score DESC, r.created_at DESC LIMIT 1`;

/** Braucht Aufmerksamkeit: am Fälligkeitstag (oder danach) noch nicht geübt – frisch verteilte Hausaufgaben noch nicht –, oder beste Runde unter 50 Punkten (GOOD_SCORE: weniger als alles im 2. Versuch; höchstens 10) */
function attentionItems(db: Db, scope: Scope, now: Date, blockTitle: (id: string) => string | undefined, catalog: BlockCatalog): { items: DashboardAttention[]; total: number } {
  const today = localDate(now);
  const attentionRows = all<{
    assignment_id: string; kind: "block" | "worksheet"; block_id: string | null; worksheet_id: string | null; ws_title: string | null; due_date: string | null;
    class_id: string; class_name: string; user_id: string; name: string; best: number | null; best_where: DashboardAttention["bestWhere"]; data_json: string | null;
  }>(
    db,
    `${scope.sql}
     SELECT a.id AS assignment_id, a.kind, a.block_id, a.worksheet_id, w.title AS ws_title, a.due_date, a.class_id, c.name AS class_name,
       s.user_id, u.name, w.data_json,
       (SELECT r.score ${BEST_RUN}) AS best,
       (SELECT CASE WHEN r.assignment_id = a.id THEN 'homework' WHEN r.sheet_id IS NOT NULL THEN 'plan' ELSE 'free' END ${BEST_RUN}) AS best_where
     FROM assignments a
     JOIN tc ON tc.class_id = a.class_id
     JOIN classes c ON c.id = a.class_id
     JOIN memberships s ON s.class_id = a.class_id AND s.role = 'student'
     JOIN users u ON u.id = s.user_id
     LEFT JOIN worksheets w ON w.id = a.worksheet_id
     -- Teil-Hausaufgabe: nur die Empfänger
     WHERE a.group_id IS NULL AND (a.due_date IS NULL OR a.due_date >= ?) AND ${visibleSql("a", "s.user_id")}`,
    ...scope.params, localDate(now, -7),
  ).filter((r) => {
    // zurückgezogene Übungen: die Kinder sehen die Hausaufgabe nicht – nicht als „braucht Aufmerksamkeit“ führen
    if (r.kind === "block") return !(r.block_id && catalog.get(r.block_id)?.withdrawn === true);
    const share = withdrawnShare(seriesBlockIds(r.data_json), catalog);
    return !(share.total > 0 && share.withdrawn === share.total);
  });
  const notStarted = attentionRows
    .filter((r) => r.best === null && r.due_date !== null && r.due_date <= today)
    .sort((a, b) => a.due_date!.localeCompare(b.due_date!) || a.name.localeCompare(b.name, "de"));
  const lowScore = attentionRows
    .filter((r) => r.best !== null && Number(r.best) < GOOD_SCORE)
    .sort((a, b) => Number(a.best) - Number(b.best) || a.name.localeCompare(b.name, "de"));
  // jedes Kind nur einmal (zuerst „noch nicht begonnen“, dann niedrige Punkte) – VOR dem Kappen, damit die Zähler stimmen
  const seen = new Set<string>();
  const unique: { reason: DashboardAttention["reason"]; r: (typeof attentionRows)[number] }[] = [];
  for (const [reason, list] of [["not-started", notStarted], ["low-score", lowScore]] as const) {
    for (const r of list) {
      if (seen.has(r.user_id)) continue;
      seen.add(r.user_id);
      unique.push({ reason, r });
    }
  }
  // angefangene (pausierte) Hausaufgaben-Runden: „angefangen, 3 von 6 fertig“ statt „noch nicht begonnen“
  const paused = pausedByAssignment(db, [...new Set(unique.filter((p) => p.reason === "not-started").map((p) => p.r.assignment_id))], catalog);
  const startedOf = (p: (typeof unique)[number]) => p.reason === "not-started" ? paused.get(p.r.assignment_id)?.[p.r.user_id] : undefined;
  // Zeilen wie in der Oberfläche: nicht begonnene Kinder derselben Hausaufgabe bilden eine Gruppe, alles andere ist eine Einzelzeile
  const rows: { kind: DashboardAttention["reason"]; members: typeof unique }[] = [];
  const groups = new Map<string, (typeof rows)[number]>();
  for (const p of unique) {
    const key = p.reason === "not-started" && !startedOf(p) ? p.r.assignment_id : null;
    const group = key ? groups.get(key) : undefined;
    if (group) { group.members.push(p); continue; }
    const row = { kind: p.reason, members: [p] };
    rows.push(row);
    if (key) groups.set(key, row);
  }
  // beide Arten ausgewogen zeigen: je bis zu 5 Zeilen, danach mit dem Rest auf 10 auffüllen
  const ofKind = (kind: DashboardAttention["reason"]) => rows.filter((row) => row.kind === kind);
  const shown = new Set<(typeof rows)[number]>();
  for (const kind of ["not-started", "low-score"] as const) for (const row of ofKind(kind).slice(0, 5)) shown.add(row);
  for (const kind of ["not-started", "low-score"] as const) for (const row of ofKind(kind).slice(5)) if (shown.size < 10) shown.add(row);
  const attention: DashboardAttention[] = [];
  for (const row of rows.filter((x) => shown.has(x))) {
    // je Gruppe höchstens 5 Namen; die echte Kinderzahl steht in groupTotal
    for (const p of row.members.slice(0, 5)) {
      const { reason, r } = p;
      const started = startedOf(p);
      attention.push({
        studentId: r.user_id,
        name: r.name,
        classId: r.class_id,
        className: r.class_name,
        assignmentId: r.assignment_id,
        blockId: r.block_id,
        worksheetId: r.worksheet_id,
        title: assignmentTitle(r, blockTitle),
        reason,
        ...(started ? { started: { done: started.done, count: started.count } } : {}),
        ...(row.members.length > 1 ? { groupTotal: row.members.length } : {}),
        dueDate: r.due_date,
        bestScore: r.best === null ? null : Number(r.best),
        bestWhere: r.best === null ? null : r.best_where,
      });
    }
  }
  return { items: attention, total: unique.length };
}

/** Klassenseite: „Braucht Aufmerksamkeit“ und „Am meisten geübt“ nur für diese Klasse (Zugriff vorher prüfen). */
export function buildClassHighlights(db: Db, classId: string, catalog: BlockCatalog, now = new Date(), activePeriod: ActivePeriod = "week"): ClassHighlights {
  const scope = classScope(classId);
  const { items, total } = attentionItems(db, scope, now, (id) => catalog.get(id)?.title, catalog);
  return {
    mostActive: mostActiveStudents(db, scope, periodStart(now, activePeriod)),
    attention: items,
    attentionTotal: total,
    ...activityDashboardExtra(db, scope, now, "class"),
  };
}
