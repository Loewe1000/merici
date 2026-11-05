// Datenmodell des Serien-Editors: eine Liste aus Aufgaben und Zwischenkarten (Überschrift und/oder Text auf einer Karte). Jede Zeile ist
// genau eine Aufgabe; „+“ im Katalog nimmt je Übung eine Aufgabe dazu (nochmal „+“ = eine weitere mit anderen Zahlen).
// Ältere Serien mit mehreren Aufgaben je Übung erscheinen als einzelne Zeilen. Alles ohne React (testbar).
import { clampLevel, createRng, generateTask, getBlockDef, type Level, type Task } from "@app/src/content";
import type { LevelBy, NewWorksheet, Worksheet, WorksheetMode } from "@app/src/shared/api-types";
import { defaultTitle, inBookOrder } from "@app/src/ui/assign/catalog";
import { rowKey } from "@app/src/ui/editor/ui";

export const MAX_TASKS = 30;

export interface TaskRow { key: string; kind: "task"; blockId: string; level: Level; task: Task }
/** Zwischenkarte: Überschrift und Text (beides optional). Gespeichert als marks head + note mit gleichem `at`. */
export interface MarkRow { key: string; kind: "mark"; head: string; text: string }
export type SeriesRow = TaskRow | MarkRow;

export interface SeriesDraft {
  /** "" = noch ohne Titel (der Editor bietet einen Vorschlag aus der Auswahl an) */
  title: string;
  intro: string;
  numbers: "per-child" | "same";
  levelBy: LevelBy;
  startLevel: Level;
  rows: SeriesRow[];
  slug: string | null;
  published: boolean;
}

export const isTask = (row: SeriesRow): row is TaskRow => row.kind === "task";
export const taskRows = (rows: readonly SeriesRow[]) => rows.filter(isTask);

export const levelFor = (blockId: string, level: Level): Level => clampLevel(level, getBlockDef(blockId)?.levels ?? [1, 2, 3]);

/** neue Aufgabe (anderes Beispiel als die in `avoid`) */
export function newTask(blockId: string, level: Level, avoid: Iterable<string> = []): Task {
  const def = getBlockDef(blockId)!;
  return generateTask(def, level, createRng(Math.floor(Math.random() * 2 ** 31)), new Set(avoid));
}

export function taskRow(blockId: string, level: Level, avoid: Iterable<string> = []): TaskRow {
  const used = levelFor(blockId, level);
  return { key: rowKey(), kind: "task", blockId, level: used, task: newTask(blockId, used, avoid) };
}

export function countsOf(rows: readonly SeriesRow[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of rows) if (isTask(row)) counts.set(row.blockId, (counts.get(row.blockId) ?? 0) + 1);
  return counts;
}

/** Übungen der Serie in Buchreihenfolge */
export const poolOf = (rows: readonly SeriesRow[]) => inBookOrder(countsOf(rows).keys());

// ---------------------------------------------------------------------------
// Umwandeln

export const modeOf = (draft: Pick<SeriesDraft, "numbers" | "levelBy">): WorksheetMode =>
  draft.numbers === "same" ? "fixed" : draft.levelBy === "child" ? "variant-free-level" : "variant-same-level";

/** Zwischenkarten ganz am Ende (hinter der letzten Aufgabe) sieht kein Kind */
export function trailingMarks(rows: readonly SeriesRow[]): Set<string> {
  const out = new Set<string>();
  for (let i = rows.length - 1; i >= 0 && !isTask(rows[i]); i--) out.add(rows[i].key);
  return out;
}

export function toWorksheet(draft: SeriesDraft): NewWorksheet {
  const items = taskRows(draft.rows).map((row) => ({ blockId: row.blockId, level: row.level, task: row.task }));
  const marks: NonNullable<NewWorksheet["marks"]> = [];
  let seen = 0;
  for (const row of draft.rows) {
    if (isTask(row)) { seen++; continue; }
    if (seen >= items.length) continue; // hinter der letzten Aufgabe sieht kein Kind die Karte
    if (row.head.trim()) marks.push({ at: seen, kind: "head", text: row.head.trim() });
    if (row.text.trim()) marks.push({ at: seen, kind: "note", text: row.text.trim() });
  }
  const sheet: NewWorksheet = {
    title: draft.title.trim(),
    intro: draft.intro.trim() || undefined,
    mode: modeOf(draft),
    items,
    startLevel: draft.startLevel,
    pool: poolOf(draft.rows),
    slug: draft.published ? (draft.slug ?? "").trim() || null : draft.slug?.trim() || null,
    published: draft.published,
  };
  if (marks.length) sheet.marks = marks;
  return sheet;
}

export function fromWorksheet(sheet: Pick<Worksheet, "title" | "intro" | "mode" | "items" | "marks" | "startLevel" | "slug" | "published">): SeriesDraft {
  const rows: SeriesRow[] = [];
  const marks = [...(sheet.marks ?? [])];
  sheet.items.forEach((item, index) => {
    // je Stelle: n-te Überschrift + n-ter Hinweis = eine Zeile; überzählige bleiben eigene Karten (nichts geht verloren)
    const here = marks.filter((entry) => entry.at === index);
    const heads = here.filter((entry) => entry.kind === "head");
    const notes = here.filter((entry) => entry.kind === "note");
    for (let i = 0; i < Math.max(heads.length, notes.length); i++) {
      rows.push({ key: rowKey(), kind: "mark", head: heads[i]?.text ?? "", text: notes[i]?.text ?? "" });
    }
    rows.push({ key: rowKey(), kind: "task", blockId: item.blockId, level: item.level, task: item.task });
  });
  // Startstufe: gespeichert, sonst die häufigste Stufe der Aufgaben (ältere Serien), sonst mittel
  let startLevel = sheet.startLevel;
  if (!startLevel) {
    const tally = new Map<Level, number>();
    for (const item of sheet.items) tally.set(item.level, (tally.get(item.level) ?? 0) + 1);
    startLevel = [...tally].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 2;
  }
  return {
    title: sheet.title,
    intro: sheet.intro ?? "",
    numbers: sheet.mode === "fixed" ? "same" : "per-child",
    levelBy: sheet.mode === "variant-free-level" ? "child" : "fixed",
    startLevel,
    rows,
    slug: sheet.slug,
    published: sheet.published,
  };
}

export const emptySeries = (): SeriesDraft => ({
  title: "", intro: "", numbers: "per-child", levelBy: "fixed", startLevel: 2,
  rows: [], slug: null, published: false,
});

/**
 * Je Übung genau eine neue Aufgabe an der Einfügestelle (sonst ans Ende) – andere Zahlen als die Aufgaben derselben Übung,
 * die schon in der Serie stehen. Höchstens bis MAX_TASKS; added = die neuen Zeilen.
 */
export function addTasks(draft: SeriesDraft, blockIds: readonly string[], insertAt?: number): { draft: SeriesDraft; added: TaskRow[] } {
  const room = MAX_TASKS - taskRows(draft.rows).length;
  const ids = blockIds.filter((id) => getBlockDef(id)).slice(0, Math.max(0, room));
  if (!ids.length) return { draft, added: [] };
  const added = ids.map((id) => taskRow(id, levelFor(id, draft.startLevel), taskRows(draft.rows).filter((row) => row.blockId === id).map((row) => row.task.key)));
  const at = insertAt === undefined ? draft.rows.length : Math.min(insertAt, draft.rows.length);
  const rows = [...draft.rows.slice(0, at), ...added, ...draft.rows.slice(at)];
  return { draft: { ...draft, rows }, added };
}

export const autoTitle = (pool: readonly string[]) => (pool.length ? defaultTitle(pool) : "");
