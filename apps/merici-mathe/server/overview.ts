// Stand aus den gespeicherten Runden – je Zeile eines Trainingsplans bzw. je Aufgabe einer Aufgabenserie:
// - Kinder: „geschafft“ in einem freigegebenen Plan (GET /api/my-sheets…), bisher nur auf dem Gerät gemerkt
// - Lehrkraft: Übersicht je Plan bzw. Serie und Klasse (Kinder × Zeilen/Aufgaben) samt Runden je Zelle
// Runden über einen freigegebenen Plan tragen sheet_id und (ab Schema 14) entry_key; ältere werden aus Übung/Serie
// abgeleitet. Runden aus einem Plan als Hausaufgabe hängen über die Zuweisung (Teil) an ihrer Zeile.

import { unpackLog } from "@schule/luecken/server/log-pack.ts";
import {
  entryDone, entryRules, planRows,
  type ClassItemUse, type EntryTally, type ItemOverview, type ItemResult, type OverviewCell, type OverviewColumn, type PlanRowRef,
  type PracticeSheet, type RunDetail, type SheetSection, type StudentInfo,
} from "../src/shared/api-types.ts";
import type { Level } from "../src/content/types.ts";
import { runScore } from "../src/content/progress.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { requireClassAccess, classInfoFor } from "./access.ts";
import { classCatalogStatus } from "./assign.ts";
import { OWN_TEST_ROUND_TITLE } from "@schule/kern/src/shared/own-tests.ts";
import { readyBlock, type BlockCatalog } from "./blocks.ts";
import { all, get, type AssignmentRow, type Db, type ResultRow, type UserRow } from "./db.ts";
import { DELETED_WORKSHEET_TITLE, isLevel, parseOptions } from "@schule/kern/server/domain.ts";
import { entryCounts, findSheet, publicView, withSeries } from "@schule/kern/server/sheets.ts";
import { kursStaende } from "@schule/kern/server/plan-kurse.ts";
import { worksheetFromRow, type WorksheetRow } from "./worksheets.ts";
import { loadRecipients } from "@schule/kern/server/audience.ts";
import { readLog } from "@schule/luecken/server/log-compat.ts";

/**
 * Nur Teil-Hausaufgaben und keine Freigabe: die Kinder, die sie haben (Vereinigung der Empfänger, nur Mitglieder) –
 * die anderen zählen in der Übersicht nicht mit. Sonst undefined (alle Kinder).
 */
function homeworkKidsOf(db: Db, classId: string, released: boolean, units: { assignmentId?: string; groupId?: string; audience: string }[]): string[] | undefined {
  if (released || !units.length || units.some((unit) => unit.audience !== "students")) return undefined;
  const maps = loadRecipients(db, {
    assignmentIds: units.filter((unit) => unit.assignmentId).map((unit) => unit.assignmentId!),
    groupIds: units.filter((unit) => unit.groupId).map((unit) => unit.groupId!),
  });
  const members = new Set(all<{ user_id: string }>(db, STUDENTS_SQL, classId).map((row) => row.user_id));
  const kids = new Set<string>();
  for (const set of [...maps.assignments.values(), ...maps.groups.values()]) for (const id of set) if (members.has(id)) kids.add(id);
  return [...kids];
}

const PLAN_NOT_FOUND = "Diesen Trainingsplan gibt es in dieser Klasse nicht.";
const SERIES_NOT_FOUND = "Diese Aufgabenserie gibt es in dieser Klasse nicht.";

export type RunRowFull = ResultRow & { ws_title?: string | null };

const parse = <T>(json: string | null | undefined): T | null => {
  if (!json) return null;
  try { return JSON.parse(unpackLog(json)!) as T; } catch { return null; }
};

/** Runde → Anzeige für die Lehrkraft (Protokoll, Titel) */
export function toRunDetail(row: RunRowFull, blockTitle: (id: string) => string | undefined): RunDetail {
  // Probearbeit: nur das Ergebnis, keine Einzelaufgaben
  if (row.kind === "block" && row.title === OWN_TEST_ROUND_TITLE) {
    return {
      id: String(row.id), kind: row.kind, blockId: row.block_id, worksheetId: null, title: OWN_TEST_ROUND_TITLE, level: isLevel(row.level) ? row.level : 1,
      assignmentId: null, createdAt: row.created_at, score: row.score, items: [], log: null, probe: true, correct: Number(row.correct), total: Number(row.total),
    };
  }
  const items = parse<ItemResult[]>(row.items_json) ?? [];
  return {
    id: String(row.id),
    kind: row.kind,
    blockId: row.block_id,
    worksheetId: row.worksheet_id,
    title: row.kind === "worksheet" ? (row.ws_title ?? row.title ?? DELETED_WORKSHEET_TITLE) : row.title || (row.block_id && blockTitle(row.block_id)) || row.block_id || "Übung",
    level: isLevel(row.level) ? row.level : 1,
    assignmentId: row.assignment_id,
    createdAt: row.created_at,
    score: items.length ? runScore(items) : row.score,
    items,
    log: readLog(parse<unknown>(row.log_json)),
    ...(row.mistakes_json ? { mistakes: parse<RunDetail["mistakes"]>(row.mistakes_json) ?? [] } : {}),
  };
}

// ---------------------------------------------------------------------------
// Schlüssel und Zählung

/** Zeilen eines Plans, wie die Kinder sie sehen (nur fertige Übungen) */
export const viewRows = (sections: readonly SheetSection[], catalog: BlockCatalog): PlanRowRef[] =>
  planRows(sections, (id) => !!readyBlock(catalog, id));

/** Zeile einer Runde über einen freigegebenen Plan: gespeichert (Schema 14), sonst aus Serie bzw. Übung(en) abgeleitet */
export function releaseRunKey(run: Pick<ResultRow, "entry_key" | "kind" | "block_id" | "worksheet_id" | "title" | "items_json">, rows: readonly PlanRowRef[]): string | null {
  if (run.entry_key) return run.entry_key;
  if (run.kind === "worksheet") return run.worksheet_id ? "serie:" + run.worksheet_id : null;
  // gemischte Runde: die Aufgaben tragen ihre Übung
  const ids = [...new Set((parse<ItemResult[]>(run.items_json) ?? []).map((item) => item.blockId).filter((id): id is string => !!id))];
  if (ids.length) {
    const fits = (row: PlanRowRef) => !!row.item.mix && ids.every((id) => row.item.blockIds.includes(id));
    const mix = rows.find((row) => fits(row) && (!run.title || row.item.text === run.title)) ?? rows.find(fits);
    if (mix) return mix.key;
  }
  return run.block_id;
}

/** Zeile eines Teils einer Hausaufgabe (Plan als Hausaufgabe): Serie, gemischter Eintrag bzw. Übung */
export function partKey(part: Pick<AssignmentRow, "kind" | "block_id" | "worksheet_id" | "options_json">): string | null {
  if (part.kind === "worksheet") return part.worksheet_id ? "serie:" + part.worksheet_id : null;
  const mix = parseOptions(part.options_json).mix;
  return mix && mix.length > 1 ? mix.join(",") : part.block_id;
}

/** Runde in die Zählung einer Zeile aufnehmen */
function addRun(map: Map<string, EntryTally>, key: string, run: Pick<ResultRow, "total" | "correct" | "score" | "created_at" | "items_json" | "level">) {
  const items = parse<ItemResult[]>(run.items_json) ?? [];
  const lastLevel = (items.at(-1)?.level ?? run.level) as Level;
  const current = map.get(key);
  if (!current) {
    map.set(key, { rounds: 1, tasks: Number(run.total), solved: Number(run.correct), last: run.created_at, level: isLevel(lastLevel) ? lastLevel : 1, best: Number(run.score) });
    return;
  }
  current.rounds++;
  current.tasks += Number(run.total);
  current.solved += Number(run.correct);
  current.best = Math.max(current.best, Number(run.score));
  if (run.created_at >= current.last) { current.last = run.created_at; current.level = isLevel(lastLevel) ? lastLevel : current.level; }
}

const RUN_COLUMNS = "r.id, r.user_id, r.kind, r.block_id, r.worksheet_id, r.title, r.level, r.assignment_id, r.correct, r.total, r.score, r.created_at, r.items_json, r.sheet_id, r.entry_key";

/** Kind: eigener Stand je Zeile eines freigegebenen Plans (nur Runden über diesen Plan) */
export function studentEntryProgress(db: Db, catalog: BlockCatalog, studentId: string, sheet: Pick<PracticeSheet, "id" | "sections">): Record<string, EntryTally> {
  const rows = viewRows(sheet.sections, catalog);
  const runs = all<ResultRow>(db, `SELECT ${RUN_COLUMNS} FROM results r WHERE r.sheet_id = ? AND r.user_id = ? ORDER BY r.created_at, r.id`, sheet.id, studentId);
  const map = new Map<string, EntryTally>();
  for (const run of runs) {
    const key = releaseRunKey(run, rows);
    if (key) addRun(map, key, run);
  }
  // Kurs-Zeilen: Stand aus dem Kursfortschritt
  return { ...Object.fromEntries(map), ...kursStaende(db, rows, [studentId]).get(studentId) };
}

/** Passt der Schlüssel zu einer Zeile des Plans und zur Runde? (sonst wird er nicht gespeichert) */
export function entryKeyFits(sheet: Pick<PracticeSheet, "sections">, catalog: BlockCatalog, key: unknown, run: { kind: "block" | "worksheet"; blockId: string | null; worksheetId: string | null; mix: boolean }): key is string {
  if (typeof key !== "string" || !key || key.length > 4000) return false;
  const row = viewRows(sheet.sections, catalog).find((entry) => entry.key === key);
  if (!row) return false;
  if (row.item.kurs) return false; // Kurs-Zeilen haben keine Runden
  if (row.item.worksheetId) return run.kind === "worksheet" && run.worksheetId === row.item.worksheetId;
  if (run.kind !== "block") return false;
  if (row.item.mix && !row.blockId && row.item.blockIds.length > 1) return run.mix && run.blockId !== null && row.item.blockIds.includes(run.blockId);
  return !run.mix && run.blockId === (row.blockId ?? row.item.blockIds[0]);
}

// ---------------------------------------------------------------------------
// Klasse: Pläne und Serien

const noteHomework = (current: ClassItemUse["homework"], due: string | null, today: string): ClassItemUse["homework"] => {
  const open = due === null || due >= today;
  if (!current || (open && !current.open)) return { due, open };
  if (open !== current.open) return current;
  const better = open ? (due !== null && (current.due === null || due < current.due)) : (due !== null && (current.due === null || due > current.due));
  return better ? { due, open } : current;
};

const studentsOf = (db: Db, classId: string): StudentInfo[] =>
  all<{ id: string; name: string; has_logged_in: number }>(
    db,
    `SELECT u.id, u.name, u.has_logged_in FROM memberships m JOIN users u ON u.id = m.user_id
     WHERE m.class_id = ? AND m.role = 'student' ORDER BY u.name COLLATE NOCASE`,
    classId,
  ).map((s) => ({ id: s.id, name: s.name, hasLoggedIn: s.has_logged_in === 1 }));

const STUDENTS_SQL = "SELECT user_id FROM memberships WHERE class_id = ? AND role = 'student'";

/** Pläne der Klasse: freigegeben oder als Hausaufgabe gegeben (neueste zuerst) */
export function classPlanUses(db: Db, builtinSheets: readonly PracticeSheet[], classId: string, today: string, catalog?: BlockCatalog): ClassItemUse[] {
  const uses = new Map<string, ClassItemUse & { at: string }>();
  for (const row of all<{ sheet_id: string; created_at: string }>(db, "SELECT sheet_id, created_at FROM sheet_classes WHERE class_id = ?", classId)) {
    const found = findSheet(db, builtinSheets, row.sheet_id);
    if (!found) continue;
    uses.set(row.sheet_id, { id: row.sheet_id, title: found.sheet.title, released: true, homework: null, at: row.created_at });
  }
  for (const row of all<{ sheet_id: string; title: string; due_date: string | null; created_at: string }>(
    db, "SELECT sheet_id, title, due_date, created_at FROM assignment_groups WHERE class_id = ? AND kind = 'plan' AND sheet_id IS NOT NULL", classId,
  )) {
    const use = uses.get(row.sheet_id) ?? { id: row.sheet_id, title: findSheet(db, builtinSheets, row.sheet_id)?.sheet.title ?? row.title, released: false, homework: null, at: row.created_at };
    use.homework = noteHomework(use.homework, row.due_date, today);
    if (row.created_at > use.at) use.at = row.created_at;
    uses.set(row.sheet_id, use);
  }
  // Einträge, deren Übungen zurückgezogen sind: die Kinder sehen sie nicht – die Lehrkraft soll es merken
  if (catalog) {
    for (const use of uses.values()) {
      const found = findSheet(db, builtinSheets, use.id);
      const gone = found ? entryCounts(db, found.sheet, catalog).withdrawnEntries : undefined;
      if (gone) use.withdrawnEntries = gone;
    }
  }
  return [...uses.values()].sort((a, b) => b.at.localeCompare(a.at)).map(({ at: _at, ...use }) => use);
}

/**
 * Übungen, die der Klasse verteilt sind: Hausaufgaben (auch Teile, gemischt, Aufgabenserien), freigegebene Übungen,
 * freigegebene Aufgabenserien und Trainingspläne (deren Übungen und Serien) – für „Kapitel, in denen etwas passiert ist“.
 */
export function classDistributedBlocks(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], classId: string, today: string): string[] {
  const ids = new Set(Object.keys(classCatalogStatus(db, catalog, classId, today).blocks));
  const fromSeries = (dataJson: string | null) => {
    if (!dataJson) return;
    try {
      const items = (JSON.parse(dataJson) as { items?: { blockId?: unknown }[] }).items ?? [];
      for (const item of items) if (typeof item.blockId === "string") ids.add(item.blockId);
    } catch { /* kaputte Serie */ }
  };
  for (const row of all<{ data_json: string | null }>(db, "SELECT w.data_json FROM worksheet_releases r JOIN worksheets w ON w.id = r.worksheet_id WHERE r.class_id = ?", classId)) fromSeries(row.data_json);
  for (const row of all<{ sheet_id: string }>(db, "SELECT sheet_id FROM sheet_classes WHERE class_id = ?", classId)) {
    const found = findSheet(db, builtinSheets, row.sheet_id);
    for (const section of found?.sheet.sections ?? []) {
      for (const item of section.items) {
        for (const id of item.blockIds ?? []) ids.add(id);
        if (item.worksheetId) fromSeries(get<{ data_json: string }>(db, "SELECT data_json FROM worksheets WHERE id = ?", item.worksheetId)?.data_json ?? null);
      }
    }
  }
  return [...ids].filter((id) => catalog.has(id));
}

/** Aufgabenserien der Klasse: freigegeben oder als Hausaufgabe (auch als Teil) gegeben */
export function classSeriesUses(db: Db, classId: string, today: string): ClassItemUse[] {
  const uses = new Map<string, ClassItemUse & { at: string }>();
  for (const row of all<{ worksheet_id: string; title: string; created_at: string }>(
    db, "SELECT r.worksheet_id, w.title, r.created_at FROM worksheet_releases r JOIN worksheets w ON w.id = r.worksheet_id WHERE r.class_id = ?", classId,
  )) uses.set(row.worksheet_id, { id: row.worksheet_id, title: row.title, released: true, homework: null, at: row.created_at });
  for (const row of all<{ worksheet_id: string; title: string; due_date: string | null; created_at: string }>(
    db, "SELECT a.worksheet_id, w.title, a.due_date, a.created_at FROM assignments a JOIN worksheets w ON w.id = a.worksheet_id WHERE a.class_id = ? AND a.kind = 'worksheet'", classId,
  )) {
    const use = uses.get(row.worksheet_id) ?? { id: row.worksheet_id, title: row.title, released: false, homework: null, at: row.created_at };
    use.homework = noteHomework(use.homework, row.due_date, today);
    if (row.created_at > use.at) use.at = row.created_at;
    uses.set(row.worksheet_id, use);
  }
  return [...uses.values()].sort((a, b) => b.at.localeCompare(a.at)).map(({ at: _at, ...use }) => use);
}

// ---------------------------------------------------------------------------
// Übersicht je Trainingsplan

interface PlanContext {
  title: string;
  sheet: Pick<PracticeSheet, "rules" | "sections">;
  rows: PlanRowRef[];
  released: boolean;
  groupIds: string[];
  homework: ClassItemUse["homework"];
  /** nur Teil-Hausaufgaben: die Kinder, die sie haben */
  homeworkKids?: string[];
  /** Einträge, deren Übungen alle zurückgezogen sind (nicht in rows) */
  withdrawnEntries?: number;
}

/** Plan in der Klasse (freigegeben, als Hausaufgabe, oder eigener/eingebauter) – sonst 404 */
function planContext(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], user: UserRow, classId: string, sheetId: string, today: string): PlanContext {
  requireClassAccess(db, classId, user, "view");
  const released = Boolean(get(db, "SELECT 1 FROM sheet_classes WHERE sheet_id = ? AND class_id = ?", sheetId, classId));
  const groups = all<{ id: string; title: string; data_json: string; due_date: string | null; audience: string }>(
    db, "SELECT id, title, data_json, due_date, audience FROM assignment_groups WHERE class_id = ? AND kind = 'plan' AND sheet_id = ? ORDER BY created_at DESC", classId, sheetId,
  );
  const found = findSheet(db, builtinSheets, sheetId);
  const own = !!found && (found.ownerId === null || found.ownerId === user.id);
  if (!released && !groups.length && !own) throw new HttpError(404, PLAN_NOT_FOUND);
  let title: string;
  let sheet: PlanContext["sheet"];
  const withdrawnEntries = found ? entryCounts(db, found.sheet, catalog).withdrawnEntries : undefined;
  if (found) {
    // wie die Kinder: gelöschte und ganz zurückgezogene Serien werden zu Platzhaltern (keine Spalte, zählen nicht mit – so sagt
    // es auch der Hinweis), Serien zeigen die Zahl der spielbaren Aufgaben
    const view = withSeries(db, publicView(found.sheet, catalog, true), true, catalog);
    title = view.title;
    sheet = { rules: view.rules, sections: view.sections };
  } else {
    // Plan gelöscht: Momentaufnahme der letzten Hausaufgabe
    const content = parse<{ sections?: SheetSection[]; rules?: PracticeSheet["rules"] }>(groups[0].data_json) ?? {};
    title = groups[0].title;
    sheet = { rules: content.rules, sections: Array.isArray(content.sections) ? content.sections : [] };
  }
  let homework: ClassItemUse["homework"] = null;
  for (const group of groups) homework = noteHomework(homework, group.due_date, today);
  const homeworkKids = homeworkKidsOf(db, classId, released, groups.map((g) => ({ groupId: g.id, audience: g.audience })));
  return { title, sheet, rows: viewRows(sheet.sections, catalog), released, groupIds: groups.map((g) => g.id), homework, ...(homeworkKids ? { homeworkKids } : {}), ...(withdrawnEntries ? { withdrawnEntries } : {}) };
}

/** Runden der Kinder der Klasse zum Plan (Freigabe und Hausaufgabe) mit ihrer Zeile */
function planRuns(db: Db, ctx: PlanContext, classId: string, sheetId: string, studentId?: string): { run: RunRowFull; key: string }[] {
  const who = studentId ? "r.user_id = ?" : `r.user_id IN (${STUDENTS_SQL})`;
  const whoArgs = studentId ? [studentId] : [classId];
  const out: { run: RunRowFull; key: string }[] = [];
  const released = all<RunRowFull>(
    db, `SELECT r.*, w.title AS ws_title FROM results r LEFT JOIN worksheets w ON w.id = r.worksheet_id WHERE r.sheet_id = ? AND ${who} ORDER BY r.created_at, r.id`, sheetId, ...whoArgs,
  );
  for (const run of released) {
    const key = releaseRunKey(run, ctx.rows);
    if (key) out.push({ run, key });
  }
  if (ctx.groupIds.length) {
    const marks = ctx.groupIds.map(() => "?").join(",");
    const homework = all<RunRowFull & { p_kind: "block" | "worksheet"; p_block: string | null; p_ws: string | null; p_options: string | null }>(
      db,
      `SELECT r.*, w.title AS ws_title, a.kind AS p_kind, a.block_id AS p_block, a.worksheet_id AS p_ws, a.options_json AS p_options
       FROM results r JOIN assignments a ON a.id = r.assignment_id LEFT JOIN worksheets w ON w.id = r.worksheet_id
       WHERE a.group_id IN (${marks}) AND ${who} ORDER BY r.created_at, r.id`,
      ...ctx.groupIds, ...whoArgs,
    );
    for (const run of homework) {
      const key = partKey({ kind: run.p_kind, block_id: run.p_block, worksheet_id: run.p_ws, options_json: run.p_options });
      if (key) out.push({ run, key });
    }
  }
  return out.sort((a, b) => a.run.created_at.localeCompare(b.run.created_at) || a.run.id - b.run.id);
}

export function planOverview(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], user: UserRow, classId: string, sheetId: string, today: string): ItemOverview {
  const ctx = planContext(db, catalog, builtinSheets, user, classId, sheetId, today);
  const blockTitle = (id: string) => catalog.get(id)?.title ?? id;
  const columns: OverviewColumn[] = ctx.rows.map((row) => {
    const section = ctx.sheet.sections[row.s]?.title ?? "";
    if (row.item.kurs) {
      return { key: row.key, section, title: row.item.text, kind: "kurs", blockIds: [], count: row.item.kursInfo?.levelIds.length ?? 0 };
    }
    if (row.item.worksheetId) {
      return { key: row.key, section, title: row.item.worksheetTitle ?? row.item.text, kind: "series", blockIds: [], worksheetId: row.item.worksheetId, count: row.item.worksheetCount ?? 0 };
    }
    const mix = !!row.item.mix && !row.blockId && row.item.blockIds.length > 1;
    return {
      key: row.key,
      section,
      title: row.blockId ? blockTitle(row.blockId) : row.item.text,
      ...(row.blockId ? { entry: row.item.text } : {}),
      kind: mix ? "mix" : "block",
      blockIds: row.blockId ? [row.blockId] : row.item.blockIds.filter((id) => readyBlock(catalog, id)),
      rules: entryRules(ctx.sheet, row.item),
    };
  });
  const byKey = new Map(columns.map((column) => [column.key, column]));
  const tallies = new Map<string, Map<string, EntryTally>>();
  for (const { run, key } of planRuns(db, ctx, classId, sheetId)) {
    if (!byKey.has(key)) continue; // Zeile gibt es im Plan nicht mehr
    const map = tallies.get(run.user_id) ?? new Map<string, EntryTally>();
    addRun(map, key, run);
    tallies.set(run.user_id, map);
  }
  const cells: ItemOverview["cells"] = {};
  for (const [studentId, map] of tallies) {
    cells[studentId] = Object.fromEntries([...map].map(([key, tally]): [string, OverviewCell] => {
      const column = byKey.get(key)!;
      return [key, { ...tally, done: column.rules ? entryDone(column.rules, tally.rounds, tally.tasks) : tally.rounds > 0 }];
    }));
  }
  const students = studentsOf(db, classId);
  for (const [studentId, stand] of kursStaende(db, ctx.rows, students.map((student) => student.id))) {
    cells[studentId] = { ...cells[studentId], ...Object.fromEntries(Object.entries(stand).map(([key, tally]) => [key, { ...tally, done: tally.rounds > 0 }])) };
  }
  return {
    kind: "plan", id: sheetId, title: ctx.title, classInfo: classInfoFor(db, classId, user), students,
    columns, cells, released: ctx.released, homework: ctx.homework, ...(ctx.homeworkKids ? { homeworkKids: ctx.homeworkKids } : {}),
    ...(ctx.withdrawnEntries ? { withdrawnEntries: ctx.withdrawnEntries } : {}),
  };
}

/** Runden eines Kindes in einer Zeile des Plans (neueste zuerst) */
export function planCellRuns(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], user: UserRow, classId: string, sheetId: string, studentId: string, key: string, today: string): RunDetail[] {
  const ctx = planContext(db, catalog, builtinSheets, user, classId, sheetId, today);
  const blockTitle = (id: string) => catalog.get(id)?.title;
  return planRuns(db, ctx, classId, sheetId, studentId)
    .filter((entry) => entry.key === key)
    .reverse()
    .slice(0, 30)
    .map((entry) => toRunDetail(entry.run, blockTitle));
}

// ---------------------------------------------------------------------------
// Übersicht je Aufgabenserie

/**
 * Spalte je Ergebnis einer Serien-Runde. Kinder spielen die Serie ohne zurückgezogene Übungen, ihr Ergebnis ist dann kürzer
 * als die Spaltenzahl: Dann ordnet die Übungs-Kennung (blockId) der Reihe nach zu (bzw. ohne Kennung die nicht zurückgezogenen
 * Spalten). Runden in voller Länge (ältere oder ohne Zurückziehen) bleiben positionsgenau.
 */
function seriesPositions(items: readonly ItemResult[], columns: readonly OverviewColumn[]): [ItemResult, number][] {
  if (items.length >= columns.length) return items.slice(0, columns.length).map((item, index): [ItemResult, number] => [item, index]);
  const out: [ItemResult, number][] = [];
  let from = 0;
  for (const item of items) {
    let at = -1;
    for (let c = from; c < columns.length; c++) {
      if (item.blockId ? columns[c].blockIds[0] === item.blockId : !columns[c].withdrawn) { at = c; break; }
    }
    if (at < 0) continue;
    out.push([item, at]);
    from = at + 1;
  }
  return out;
}

export function seriesOverview(db: Db, catalog: BlockCatalog, user: UserRow, classId: string, worksheetId: string, today: string): ItemOverview {
  requireClassAccess(db, classId, user, "view");
  const row = get<WorksheetRow>(db, "SELECT * FROM worksheets WHERE id = ?", worksheetId);
  const released = Boolean(row && get(db, "SELECT 1 FROM worksheet_releases WHERE worksheet_id = ? AND class_id = ?", worksheetId, classId));
  const assigned = row ? all<{ id: string; group_id: string | null; audience: string; due_date: string | null }>(db, "SELECT id, group_id, audience, due_date FROM assignments WHERE worksheet_id = ? AND class_id = ?", worksheetId, classId) : [];
  const inPlan = Boolean(row && get(
    db,
    `SELECT 1 FROM sheet_classes sc JOIN practice_sheets p ON p.id = sc.sheet_id WHERE sc.class_id = ? AND p.data_json LIKE ? LIMIT 1`,
    classId, `%"worksheetId":"${worksheetId.replace(/[%_"\\]/g, "")}"%`,
  ));
  if (!row || (row.owner_id !== user.id && !released && !assigned.length && !inPlan)) throw new HttpError(404, SERIES_NOT_FOUND);
  const sheet = worksheetFromRow(row, user.id);
  const blockTitle = (id: string) => catalog.get(id)?.title ?? id;
  let section = "";
  const columns: OverviewColumn[] = sheet.items.map((item, index) => {
    const head = [...(sheet.marks ?? [])].filter((mark) => mark.kind === "head" && mark.at === index).at(-1);
    if (head) section = head.text;
    return { key: String(index), section, title: blockTitle(item.blockId), kind: "task", blockIds: [item.blockId], level: item.level, ...(catalog.get(item.blockId)?.withdrawn ? { withdrawn: true as const } : {}) };
  });
  const runs = all<ResultRow>(
    db, `SELECT ${RUN_COLUMNS} FROM results r WHERE r.kind = 'worksheet' AND r.worksheet_id = ? AND r.user_id IN (${STUDENTS_SQL}) ORDER BY r.created_at, r.id`, worksheetId, classId,
  );
  const cells: ItemOverview["cells"] = {};
  const rounds: NonNullable<ItemOverview["rounds"]> = {};
  const byStudent = new Map<string, ResultRow[]>();
  for (const run of runs) byStudent.set(run.user_id, [...(byStudent.get(run.user_id) ?? []), run]);
  for (const [studentId, list] of byStudent) {
    const latest = list.at(-1)!;
    const items = parse<ItemResult[]>(latest.items_json) ?? [];
    rounds[studentId] = { rounds: list.length, last: latest.created_at, score: items.length ? runScore(items) : Number(latest.score) };
    cells[studentId] = Object.fromEntries(seriesPositions(items, columns).map(([item, index]): [string, OverviewCell] => [String(index), {
      rounds: list.length, tasks: 1, solved: item.outcome === "failed" ? 0 : 1, last: latest.created_at, level: item.level, best: item.outcome === "failed" ? 0 : 100,
      done: item.outcome !== "failed", outcome: item.outcome,
    }]));
  }
  let homework: ClassItemUse["homework"] = null;
  for (const entry of assigned) homework = noteHomework(homework, entry.due_date, today);
  // in einem freigegebenen Plan zählen alle Kinder (wie freigegeben)
  const homeworkKids = inPlan ? undefined : homeworkKidsOf(db, classId, released, assigned.map((a) => (a.group_id ? { groupId: a.group_id, audience: a.audience } : { assignmentId: a.id, audience: a.audience })));
  return {
    kind: "series", id: worksheetId, title: sheet.title, classInfo: classInfoFor(db, classId, user), students: studentsOf(db, classId),
    columns, cells, rounds, released, homework, ...(homeworkKids ? { homeworkKids } : {}),
  };
}
