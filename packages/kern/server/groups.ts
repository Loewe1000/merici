// Hausaufgaben aus mehreren Teilen (Schema 11, Tabelle assignment_groups): mehrere Übungen (Kapitel, Abschnitt,
// Auswahl) oder ein Trainingsplan als EINE Hausaufgabe. Jeder Teil ist eine gewöhnliche Zuweisung (assignments.group_id)
// – eine Übung mit `count` Aufgaben oder eine Aufgabenserie. Ein Teil ist erledigt, sobald das Kind eine Runde dazu
// abgeschlossen hat; die Hausaufgabe ist erledigt, wenn jeder Teil erledigt ist (beim Trainingsplan: jeder Eintrag,
// denn ein Eintrag mit mehreren Übungen hat je Übung einen Teil).
// Rechte wie bei einzelnen Zuweisungen: anlegen über /api/assign/distribute (requireAssignAccess), löschen Owner oder
// wer sie mit shared-edit gestellt hat.

import { Hono, type Context } from "hono";
import type {
  ClassGroupSummary, GroupKind, GroupPart, HomeworkGroup, StudentGroup, StudentGroupPart,
} from "@app/src/shared/api-types.ts";
import type { PreviewGroup } from "../src/shared/class-preview.ts";
import type { Level } from "@app/src/content/types.ts";
import type { AppEnv } from "@app/server/api.ts";
import { HttpError } from "./errors.ts";
import { seriesBlockIds, type BlockCatalog } from "@app/server/blocks.ts";
import { classAccess, mayChangeOwn } from "@app/server/access.ts";
import { all, get, newId, run, transaction, type AssignmentRow, type Db, type UserRow } from "@app/server/db.ts";
import { parseLessonDays } from "../src/shared/schedule.ts";
import { optionsJson, parseOptions, partDone, type PartOptions } from "./domain.ts";
import { groupVisibleSql, loadRecipients, recipientList, setRecipients } from "./audience.ts";

export { partDone, parseOptions, type PartOptions };

const NOT_FOUND = "Diese Hausaufgabe gibt es nicht (mehr).";

export interface GroupRow {
  id: string;
  class_id: string;
  kind: GroupKind;
  sheet_id: string | null;
  title: string;
  data_json: string;
  due_date: string | null;
  note: string | null;
  created_by: string | null;
  created_at: string;
  /** Schema 22: 'students' = nur die Kinder in homework_recipients */
  audience?: "class" | "students";
}

export type GroupContent = HomeworkGroup["content"];

export interface NewGroupPart extends PartOptions {
  kind: "block" | "worksheet";
  blockId?: string;
  worksheetId?: string;
  level: Level;
  count: number;
}

export interface NewGroup {
  kind: GroupKind;
  sheetId: string | null;
  title: string;
  content: GroupContent;
  dueDate: string | null;
  note: string | null;
  parts: NewGroupPart[];
  /** Teil-Hausaufgabe: Empfänger trägt der Aufrufer ein (audience gilt auch für alle Teile, unveränderlich) */
  audience?: "class" | "students";
}

/** Legt die Gruppe und je Teil eine Zuweisung an (innerhalb der Transaktion des Aufrufers). */
export function insertGroup(db: Db, user: UserRow, classId: string, group: NewGroup, at: string): { groupId: string; assignmentIds: string[] } {
  const groupId = newId();
  const audience = group.audience ?? "class";
  run(
    db,
    "INSERT INTO assignment_groups (id, class_id, kind, sheet_id, title, data_json, due_date, note, created_by, created_at, audience) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    groupId, classId, group.kind, group.sheetId, group.title, JSON.stringify(group.content), group.dueDate, group.note, user.id, at, audience,
  );
  const assignmentIds: string[] = [];
  for (const part of group.parts) {
    const id = newId();
    run(
      db,
      `INSERT INTO assignments (id, class_id, kind, block_id, worksheet_id, level, count, due_date, note, created_by, created_at, group_id, options_json, audience)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id, classId, part.kind, part.kind === "block" ? part.blockId! : null, part.kind === "worksheet" ? part.worksheetId! : null,
      part.level, part.count, group.dueDate, null, user.id, at, groupId, optionsJson(part), audience,
    );
    assignmentIds.push(id);
  }
  return { groupId, assignmentIds };
}

function parseContent(json: string): GroupContent {
  try {
    const data = JSON.parse(json) as GroupContent;
    return Array.isArray(data.sections) ? data : { sections: [] };
  } catch {
    return { sections: [] };
  }
}

export function toPart(row: AssignmentRow): GroupPart {
  const part: GroupPart = {
    assignmentId: row.id,
    kind: row.kind,
    blockId: row.kind === "block" ? row.block_id : null,
    worksheetId: row.kind === "worksheet" ? row.worksheet_id : null,
    level: row.level as Level,
    count: row.count,
  };
  const options = parseOptions(row.options_json);
  if (options.countBy) part.countBy = options.countBy;
  if (options.levelBy) part.levelBy = options.levelBy;
  if (options.mix) part.mix = options.mix;
  if (options.examples === false) part.examples = false;
  if (options.entry) part.entry = options.entry;
  return part;
}

function toGroup(row: GroupRow, parts: AssignmentRow[]): HomeworkGroup {
  const group: HomeworkGroup = {
    id: row.id,
    classId: row.class_id,
    kind: row.kind,
    sheetId: row.sheet_id,
    title: row.title,
    dueDate: row.due_date,
    createdAt: row.created_at,
    content: parseContent(row.data_json),
    parts: parts.map(toPart),
  };
  if (row.note) group.note = row.note;
  return group;
}

const partRows = (db: Db, groupId: string) =>
  all<AssignmentRow>(db, "SELECT * FROM assignments WHERE group_id = ? ORDER BY rowid", groupId);

interface PartStat { rounds: number; best: number | null; tasks: number | null }

/**
 * Hausaufgaben-Zeile als Kinderansicht (geteilte Umrechnung für Kind und Kindersicht). `statOf` liefert den Stand eines Kindes;
 * ohne Stand (Vorschau) sind alle Teile offen, `bestScore` null und `solved` fehlt.
 */
function studentGroupOf(
  db: Db,
  row: GroupRow & { lesson_days: string | null; teacher_name: string | null },
  statOf: (assignmentId: string) => PartStat | undefined,
  seriesOf: (worksheetId: string | null | undefined) => string[] | null | undefined,
  catalog?: BlockCatalog,
): StudentGroup {
  const group = toGroup(row, partRows(db, row.id));
  // Teile mit einer zurückgezogenen Übung bekommt das Kind nicht zu sehen (sie ließen sich nie erledigen)
  // (eine gemischte Runde bleibt, solange noch eine ihrer Übungen da ist)
  const available = group.parts.filter((part) => !partGone(catalog, part.blockId, part.mix, seriesOf(part.worksheetId)));
  const parts: StudentGroupPart[] = available.map((part) => {
    const stat = statOf(part.assignmentId);
    const rounds = Number(stat?.rounds ?? 0);
    const tasks = Number(stat?.tasks ?? 0);
    const out: StudentGroupPart = { ...part, done: partDone(part, rounds, tasks), bestScore: stat?.best === null || stat?.best === undefined ? null : Number(stat.best) };
    // Serie mit zurückgezogenen Übungen: so viele Aufgaben, wie das Kind wirklich bekommt
    const series = seriesOf(part.worksheetId);
    if (series && catalog) { const playable = series.filter((id) => !catalog.get(id)?.withdrawn).length; if (playable < series.length) out.count = playable; }
    if (rounds > 0) out.solved = tasks;
    return out;
  });
  // weggefallene Teile: ihre Zeile im Plan-Inhalt nur noch als Platzhalter (kein Text, kein Serientitel – wie in der Plan-Ansicht)
  const goneEntries = group.parts.filter((part) => !available.includes(part) && part.entry).map((part) => part.entry!);
  if (goneEntries.length) {
    group.content = { ...group.content, sections: group.content.sections.map((section, si) => ({
      ...section,
      items: section.items.map((item, ii) => (goneEntries.some(([gs, gi]) => gs === si && gi === ii) ? { text: "", blockIds: [], unavailable: true } : item)),
    })) };
  }
  // Serien im Plan-Inhalt: Aufgabenzahl wie das Kind sie bekommt (der Schnappschuss stammt vom Verteilen)
  if (catalog) {
    group.content = { ...group.content, sections: group.content.sections.map((section) => ({
      ...section,
      items: section.items.map((item) => {
        const series = item.worksheetId ? seriesOf(item.worksheetId) : undefined;
        if (!series) return item;
        const playable = series.filter((id) => !catalog.get(id)?.withdrawn);
        return { ...item, worksheetCount: playable.length, worksheetBlocks: playable };
      }),
    })) };
  }
  const numbers = group.parts.flatMap((part, index) => (available.includes(part) ? [index + 1] : []));
  return { ...group, parts, ...(row.teacher_name ? { teacherName: row.teacher_name } : {}), ...(available.length < group.parts.length ? { partNumbers: numbers } : {}), done: parts.length > 0 && parts.every((part) => part.done), ...(parseLessonDays(row.lesson_days).length ? { atLesson: true } : {}) };
}

/** Hausaufgaben eines Kindes (alle Klassen) mit Stand je Teil */
export function studentGroups(db: Db, studentId: string, groupId?: string, catalog?: BlockCatalog): StudentGroup[] {
  const rows = all<GroupRow & { lesson_days: string | null; teacher_name: string | null }>(
    db,
    `SELECT g.*, cl.lesson_days, tu.name AS teacher_name FROM assignment_groups g
     JOIN classes cl ON cl.id = g.class_id
     LEFT JOIN users tu ON tu.id = g.created_by
     JOIN memberships m ON m.class_id = g.class_id AND m.user_id = ? AND m.role = 'student'
     WHERE ${groupVisibleSql("g", "m.user_id")}${groupId ? " AND g.id = ?" : ""}
     ORDER BY g.created_at DESC`,
    ...(groupId ? [studentId, groupId] : [studentId]),
  );
  const seriesOf = seriesLookup(db);
  return rows.map((row) => {
    const stats = new Map<string, PartStat>(all<PartStat & { assignment_id: string }>(
      db,
      `SELECT r.assignment_id, COUNT(*) AS rounds, MAX(r.score) AS best, SUM(r.total) AS tasks FROM results r
       JOIN assignments a ON a.id = r.assignment_id WHERE a.group_id = ? AND r.user_id = ? GROUP BY r.assignment_id`,
      row.id, studentId,
    ).map((s) => [s.assignment_id, s]));
    return studentGroupOf(db, row, (id) => stats.get(id), seriesOf, catalog);
  }).filter((group) => group.parts.length > 0 || !catalog);
}

/**
 * Hausaufgaben aus mehreren Teilen EINER Klasse ohne Stand eines Kindes (Kindersicht der Lehrkraft, class-preview.ts):
 * alles offen (done false), Teil-Hausaufgaben mit Kennzeichen `partial`.
 */
export function classGroups(db: Db, classId: string, catalog?: BlockCatalog): PreviewGroup[] {
  const rows = all<GroupRow & { lesson_days: string | null; teacher_name: string | null }>(
    db,
    `SELECT g.*, cl.lesson_days, tu.name AS teacher_name FROM assignment_groups g
     JOIN classes cl ON cl.id = g.class_id
     LEFT JOIN users tu ON tu.id = g.created_by
     WHERE g.class_id = ?
     ORDER BY g.created_at DESC`,
    classId,
  );
  const seriesOf = seriesLookup(db);
  return rows.map((row) => ({
    ...studentGroupOf(db, row, () => undefined, seriesOf, catalog),
    ...(row.audience === "students" ? { partial: true as const } : {}),
  })).filter((group) => group.parts.length > 0 || !catalog);
}

/** Übungen der Aufgabenserie eines Teils (je Aufruf zwischengespeichert); null = Serie gelöscht, undefined = kein Serien-Teil */
function seriesLookup(db: Db): (worksheetId: string | null | undefined) => string[] | null | undefined {
  const cache = new Map<string, string[] | null>();
  return (worksheetId) => {
    if (!worksheetId) return undefined;
    if (!cache.has(worksheetId)) {
      const row = get<{ data_json: string }>(db, "SELECT data_json FROM worksheets WHERE id = ?", worksheetId);
      cache.set(worksheetId, row ? seriesBlockIds(row.data_json) : null);
    }
    return cache.get(worksheetId)!;
  };
}

/**
 * Gibt es den Teil für die Kinder nicht mehr, weil die Werkstatt-Übung dahinter zurückgezogen wurde? Bei einer gemischten Runde
 * erst, wenn alle ihre Übungen zurückgezogen sind (sonst üben die Kinder mit dem Rest).
 */
function partGone(catalog: BlockCatalog | undefined, blockId: string | null | undefined, mix?: readonly string[], series?: readonly string[] | null): boolean {
  if (!catalog) return false;
  // Serien-Teil: gelöscht (null) oder alle Aufgaben aus zurückgezogenen Übungen – sonst bliebe „Los“ in eine leere Serie stehen
  if (series !== undefined) return series === null || (series.length > 0 && series.every((id) => catalog.get(id)?.withdrawn === true));
  if (mix && mix.length > 1) return mix.every((id) => catalog.get(id)?.withdrawn === true);
  return Boolean(blockId && catalog.get(blockId)?.withdrawn);
}

/** Lehrkraft (Klassenseite): je Gruppe Anzahl Teile, wer alles erledigt hat, erledigte Teile je Kind */
export function classGroupSummaries(db: Db, classId: string, studentIds: ReadonlySet<string>, catalog?: BlockCatalog): ClassGroupSummary[] {
  const groups = all<GroupRow & { parts: number }>(
    db,
    "SELECT g.*, (SELECT COUNT(*) FROM assignments a WHERE a.group_id = g.id) AS parts FROM assignment_groups g WHERE g.class_id = ? ORDER BY g.created_at DESC",
    classId,
  );
  if (!groups.length) return [];
  // je Teil und Kind: Runden und Aufgaben – erledigt nach den Regeln des Teils (partDone)
  const perPart = all<AssignmentRow & { user_id: string; rounds: number; tasks: number }>(
    db,
    `SELECT a.*, r.user_id, COUNT(*) AS rounds, SUM(r.total) AS tasks FROM results r
     JOIN assignments a ON a.id = r.assignment_id
     WHERE a.class_id = ? AND a.group_id IS NOT NULL GROUP BY a.id, r.user_id`,
    classId,
  );
  // Übungen der Teile (für „Runden · Zahlenstrahl“ im Untertitel)
  const seriesOf = seriesLookup(db);
  const partBlocks = all<{ group_id: string; block_id: string | null; worksheet_id: string | null; options_json: string | null }>(
    db,
    "SELECT group_id, block_id, worksheet_id, options_json FROM assignments WHERE class_id = ? AND group_id IS NOT NULL ORDER BY rowid",
    classId,
  ).map((part) => ({ group_id: part.group_id, block_id: part.block_id, mix: parseOptions(part.options_json).mix, series: seriesOf(part.worksheet_id) }));
  const recipients = loadRecipients(db, { groupIds: groups.map((row) => row.id) });
  return groups.map((row) => {
    const own = recipients.groups.get(row.id) ?? null;
    const partsDone: Record<string, number> = {};
    for (const entry of perPart) {
      if (entry.group_id !== row.id || !studentIds.has(entry.user_id) || (own && !own.has(entry.user_id)) || partGone(catalog, entry.block_id, parseOptions(entry.options_json).mix, seriesOf(entry.worksheet_id))) continue;
      if (!partDone({ ...parseOptions(entry.options_json), count: entry.count }, Number(entry.rounds), Number(entry.tasks))) continue;
      partsDone[entry.user_id] = (partsDone[entry.user_id] ?? 0) + 1;
    }
    // zurückgezogene Werkstatt-Übungen zählen nicht mit (die Kinder sehen den Teil nicht mehr)
    const ownParts = partBlocks.filter((part) => part.group_id === row.id);
    const partCount = Number(row.parts) - ownParts.filter((part) => partGone(catalog, part.block_id, part.mix, part.series)).length;
    // gemischte Teile, in denen einzelne Übungen zurückgezogen sind (die Kinder üben mit dem Rest)
    const mixHoles = ownParts.filter((part) => !partGone(catalog, part.block_id, part.mix, part.series) && (part.mix ?? []).some((id) => catalog?.get(id)?.withdrawn)).length;
    // zurückgezogene Übungen insgesamt (Menge der Block-IDs, auch aus gemischten Teilen) – nicht die Zahl der betroffenen Einträge
    const goneIds = new Set<string>();
    for (const part of ownParts) for (const id of part.mix && part.mix.length > 1 ? part.mix : part.block_id ? [part.block_id] : []) if (catalog?.get(id)?.withdrawn) goneIds.add(id);
    const summary: ClassGroupSummary = {
      id: row.id,
      kind: row.kind,
      title: row.title,
      dueDate: row.due_date,
      createdAt: row.created_at,
      partCount,
      ...(Number(row.parts) > partCount ? { withdrawnParts: Number(row.parts) - partCount } : {}),
      ...(mixHoles > 0 ? { withdrawnInMix: mixHoles } : {}),
      ...(goneIds.size > 0 ? { withdrawnBlocks: goneIds.size } : {}),
      ...(row.kind === "plan" ? { sheetId: row.sheet_id } : {}),
      doneBy: Object.entries(partsDone).filter(([, n]) => partCount > 0 && n >= partCount).map(([id]) => id),
      partsDone,
    };
    if (row.note) summary.note = row.note;
    const list = recipientList(own, studentIds);
    if (list) summary.recipients = list;
    if (row.kind !== "plan") summary.partBlockIds = partBlocks.filter((part) => part.group_id === row.id && part.block_id).map((part) => part.block_id!);
    return summary;
  });
}

/** Löschen mit Rechteprüfung (auch für „Rückgängig“); schon Gelöschtes → false */
export function deleteGroupChecked(db: Db, user: UserRow, groupId: string): boolean {
  const group = get<GroupRow>(db, "SELECT * FROM assignment_groups WHERE id = ?", groupId);
  if (!group) return false;
  const info = classAccess(db, group.class_id, user);
  if (info.access === "none" && !info.member) throw new HttpError(404, NOT_FOUND);
  const mayDelete = mayChangeOwn(info.access, group.created_by, user.id);
  if (!mayDelete) throw new HttpError(403, "Diese Hausaufgabe darf nur die betreuende Lehrkraft (oder wer sie gestellt hat) löschen.");
  run(db, "DELETE FROM assignment_groups WHERE id = ?", groupId); // Teile per Fremdschlüssel mit
  return true;
}

/**
 * Termin einer Hausaufgabe ändern – einzelne Zuweisung oder Hausaufgabe aus mehreren Teilen (samt Teilen). Rechte wie beim
 * Löschen: Owner der Klasse oder wer sie mit „Einsicht + Aufgaben“ selbst gestellt hat. Liefert den alten Termin.
 */
export function setDueDateChecked(db: Db, user: UserRow, target: { assignmentId: string } | { groupId: string }, dueDate: unknown): { classId: string; before: string | null } {
  if (typeof dueDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || Number.isNaN(Date.parse(dueDate))) throw new HttpError(400, "Bitte ein Datum als JJJJ-MM-TT angeben.");
  const isGroup = "groupId" in target;
  const row = isGroup
    ? get<{ class_id: string; created_by: string | null; due_date: string | null; group_id?: null }>(db, "SELECT class_id, created_by, due_date FROM assignment_groups WHERE id = ?", target.groupId)
    : get<{ class_id: string; created_by: string | null; due_date: string | null; group_id: string | null }>(db, "SELECT class_id, created_by, due_date, group_id FROM assignments WHERE id = ?", target.assignmentId);
  if (!row) throw new HttpError(404, isGroup ? NOT_FOUND : "Diese Zuweisung gibt es nicht.");
  if (!isGroup && row.group_id) throw new HttpError(400, "Das ist ein Teil einer Hausaufgabe. Bitte ändere den Termin der ganzen Hausaufgabe.");
  const info = classAccess(db, row.class_id, user);
  if (info.access === "none") throw new HttpError(404, isGroup ? NOT_FOUND : "Diese Zuweisung gibt es nicht.");
  const may = mayChangeOwn(info.access, row.created_by, user.id);
  if (!may) throw new HttpError(403, "Den Termin darf nur die betreuende Lehrkraft (oder wer die Hausaufgabe gestellt hat) ändern.");
  if (isGroup) {
    transaction(db, () => {
      run(db, "UPDATE assignment_groups SET due_date = ? WHERE id = ?", dueDate, target.groupId);
      run(db, "UPDATE assignments SET due_date = ? WHERE group_id = ?", dueDate, target.groupId);
    });
  } else {
    run(db, "UPDATE assignments SET due_date = ? WHERE id = ?", dueDate, target.assignmentId);
  }
  return { classId: row.class_id, before: row.due_date };
}

export function groupRoutes({ db, catalog }: { db: Db; catalog?: BlockCatalog }) {
  const app = new Hono<AppEnv>();
  const requireUser = (c: Context<AppEnv>) => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    return user;
  };

  app.get("/", (c) => {
    const user = requireUser(c);
    return c.json(user.role === "student" ? studentGroups(db, user.id, undefined, catalog) : ([] as StudentGroup[]));
  });

  app.get("/:id", (c) => {
    const user = requireUser(c);
    const [group] = user.role === "student" ? studentGroups(db, user.id, c.req.param("id"), catalog) : [];
    if (!group) {
      // gibt es die Hausaufgabe, nur sind alle Übungen dahinter zurückgezogen? Dann „gerade nicht verfügbar“ statt „gibt es nicht mehr“
      if (user.role === "student" && catalog && studentGroups(db, user.id, c.req.param("id")).length > 0) {
        throw new HttpError(404, "Diese Hausaufgabe ist gerade nicht verfügbar.", { unavailable: true });
      }
      throw new HttpError(404, NOT_FOUND);
    }
    return c.json(group);
  });

  app.put("/:id/due", async (c) => {
    const user = requireUser(c);
    if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
    const body = (await c.req.json().catch(() => ({}))) as { dueDate?: unknown };
    setDueDateChecked(db, user, { groupId: c.req.param("id") }, body.dueDate);
    return c.json({ ok: true as const });
  });

  app.put("/:id/recipients", async (c) => {
    const user = requireUser(c);
    if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
    const body = (await c.req.json().catch(() => ({}))) as { studentIds?: unknown };
    return c.json(setRecipients(db, user, { groupId: c.req.param("id") }, body.studentIds));
  });

  app.delete("/:id", (c) => {
    const user = requireUser(c);
    if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
    if (!deleteGroupChecked(db, user, c.req.param("id"))) throw new HttpError(404, NOT_FOUND);
    return c.json({ ok: true as const });
  });

  return app;
}
