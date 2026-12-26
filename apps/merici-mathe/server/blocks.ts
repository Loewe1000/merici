// Blöcke (Buch → Kapitel → Abschnitt → Block; ein Block = eine Kompetenz) und die Anwendung der
// Anpassungsregeln aus src/content/progress.ts auf den gespeicherten Stand.

import type { Level, Niveau, Task } from "../src/content/types.ts";
import { inNiveau } from "../src/content/types.ts";
import type { BlockState, ItemResult, Outcome, RoundMistake } from "../src/content/progress.ts";
import type { PracticeSheet, TaskLog } from "../src/shared/api-types.ts";
import { clampLevel, MAX_ROUND_MISTAKES } from "../src/content/progress.ts";
import { isLevel } from "@schule/kern/server/domain.ts";
import { all, type Db } from "./db.ts";
import { applyDrafts, viewableBlock as viewableBlockOf } from "@schule/kern/server/entwurf.ts";
import type { PublishedSet } from "@schule/kern/src/shared/entwurf.ts";
import { ALTE_SPIELE } from "../src/content/alte-spiele.ts";
import { readLog } from "@schule/luecken/server/log-compat.ts";

export interface CatalogBlock {
  id: string;
  /** Titel laut Katalog („als Handlung formuliert“) */
  title: string;
  /** Stufen laut Generator (bei nicht fertigen Blöcken: laut Katalog) */
  levels: Level[];
  /** hat einen Generator (getBlockDef) und ist kein Entwurf → kann geübt und zugewiesen werden */
  ready: boolean;
  /**
   * Entwurf (im Code `entwurf`, noch nicht veröffentlicht): hat einen Generator, aber `ready` ist false (alle Tore bleiben zu).
   * Nur Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“ dürfen ihn öffnen und testen (viewableBlock) – nur gesetzt, wenn true
   */
  draft?: boolean;
  chapter: string;
  /** Abschnittsnummer, z. B. "1.4" ("" bei Streifzügen) */
  section: string;
  /** Jahrgang des Buchs (5, 6, …) */
  grade: number;
  /** Reihenfolge im Buch */
  order: number;
  /** Titel von Kapitel und Abschnitt (für „Zum Üben“; "" wenn im Buch nicht angegeben) */
  chapterTitle: string;
  sectionTitle: string;
  /** ein Satz, was geübt wird, und Beschreibung je Stufe (aus dem Katalog; für MCP) */
  description?: string;
  levelTexts?: Partial<Record<Level, string>>;
  /** nur im erhöhten Niveau (eA, Jahrgang 12/13; Kapitel/Abschnitt/Block geerbt) – nur gesetzt, wenn true */
  eaOnly?: boolean;
  /** Werkstatt-Übung (neu oder Ersatz einer eingebauten) – nur gesetzt, wenn true; die Demo ignoriert sie */
  workshop?: boolean;
  /** der Abschnitt stammt aus der Werkstatt (Titel schrieb die Themen-Moderation) – nur gesetzt, wenn true */
  sectionWorkshop?: boolean;
  /** zurückgezogene Werkstatt-Übung oder früheres Spiel: nicht mehr zu üben (ready = false), aber Titel und frühere Ergebnisse bleiben sichtbar */
  withdrawn?: boolean;
  /** Abschnitt „Knobeln“ (freiwillig): zählt nicht für Kapitel-Kennzahlen – nur gesetzt, wenn true */
  knobeln?: boolean;
}

/** Gehört der Block zum Kurs mit diesem Niveau? (null = kein Niveau/alles; nur "gA" blendet eA-only aus) */
export const visibleIn = (block: Pick<CatalogBlock, "eaOnly">, niveau: Niveau | null | undefined): boolean => inNiveau(block.eaOnly === true, niveau);

export type BlockCatalog = ReadonlyMap<string, CatalogBlock>;

interface BookLike {
  grade?: number;
  chapters: {
    id?: string;
    number: string;
    title?: string;
    level?: "eA";
    sections: { id?: string; number: string; title?: string; level?: "eA"; knobeln?: boolean; blocks: { id: string; title?: string; description?: string; level?: "eA"; levels: Partial<Record<Level, string>> }[] }[];
  }[];
}

/** Katalog aus einem oder mehreren Büchern (Reihenfolge = Buchreihenfolge); Block-IDs sind buchübergreifend eindeutig. */
export function buildCatalog(bookOrBooks: BookLike | readonly BookLike[], getDef: (id: string) => { levels: readonly Level[] } | undefined, isWorkshop?: (id: string) => boolean, isWorkshopSection?: (id: string) => boolean): BlockCatalog {
  const catalog = new Map<string, CatalogBlock>();
  let order = 0;
  const books: readonly BookLike[] = Array.isArray(bookOrBooks) ? bookOrBooks : [bookOrBooks as BookLike];
  for (const book of books) for (const chapter of book.chapters) {
    // frühere Spiele (heute Kurse): nur noch Titel für alte Daten, am Ende ihres Kapitels
    const knobeln = chapter.id === undefined ? undefined : chapter.sections.find((s) => s.knobeln);
    const alte = knobeln ? ALTE_SPIELE.filter((s) => s.kapitel === chapter.id) : [];
    for (const section of chapter.sections) {
      for (const block of section.blocks) {
        const def = getDef(block.id);
        const catalogLevels = ([1, 2, 3] as const).filter((l) => block.levels[l]);
        const levels = [...(def?.levels.length ? def.levels : catalogLevels.length ? catalogLevels : [1, 2, 3])].sort() as Level[];
        catalog.set(block.id, { id: block.id, title: block.title ?? block.id, levels, ready: Boolean(def), chapter: chapter.number, section: section.number, grade: book.grade ?? 5, order: order++, chapterTitle: chapter.title ?? "", sectionTitle: section.title ?? "", description: block.description, levelTexts: block.levels, ...(chapter.level === "eA" || section.level === "eA" || block.level === "eA" ? { eaOnly: true } : {}), ...(isWorkshop?.(block.id) ? { workshop: true } : {}), ...(section.id && isWorkshopSection?.(section.id) ? { sectionWorkshop: true } : {}), ...(section.knobeln ? { knobeln: true } : {}) });
      }
    }
    for (const { id, titel } of alte) {
      catalog.set(id, { id, title: titel, levels: [1, 2, 3], ready: false, withdrawn: true, knobeln: true, chapter: chapter.number, section: knobeln!.number, grade: book.grade ?? 5, order: order++, chapterTitle: chapter.title ?? "", sectionTitle: knobeln!.title ?? "", ...(chapter.level === "eA" || knobeln!.level === "eA" ? { eaOnly: true } : {}) });
    }
  }
  return catalog;
}

/**
 * Katalog aus src/content (alle Bücher + Generatoren). Dynamisch geladen, damit die übrigen Server-Module
 * (und Tests mit eigenem Katalog) nicht von den Generatoren abhängen.
 */
export async function loadBlockCatalog(published?: PublishedSet): Promise<BlockCatalog> {
  const content = await import("../src/content/index.ts");
  const catalog = buildCatalog(content.books, content.getBlockDef, content.isWorkshopManaged, content.isWorkshopSection);
  // Entwürfe sperren (ohne Liste der Veröffentlichten: alle Entwürfe zu; refreshCatalog setzt den Stand aus der Datenbank)
  applyDrafts(catalog, content.books, published);
  return catalog;
}

/**
 * Erzeugt eine neue Aufgabe eines fertigen Blocks (null = Block ohne Generator). Mit `seed` reproduzierbar (dieselbe
 * Aufgabe für denselben Seed) – null, wenn der Generator für diesen Seed keine Aufgabe liefert.
 */
export type TaskFactory = (blockId: string, level: Level, seed?: number) => Task | null;

/** Aufgaben-Generatoren aus src/content (für Blätter, die der Server zusammenstellt). Dynamisch wie loadBlockCatalog. */
export async function loadTaskFactory(): Promise<TaskFactory> {
  const content = await import("../src/content/index.ts");
  return (blockId, level, seed) => {
    const def = content.getBlockDef(blockId);
    if (!def) return null;
    if (seed !== undefined) {
      try { return content.generateTask(def, level, content.createRng(seed)); } catch { return null; }
    }
    // Manche Generatoren verwerfen seltene Zahlenkombinationen per Ausnahme – dann mit neuem Zufallsstart nochmal.
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return content.generateTask(def, level, content.createRng(Math.floor(Math.random() * 2 ** 31)));
      } catch { /* nächster Versuch */ }
    }
    return null;
  };
}

/** Eingebaute Übungsseiten (src/content/sheets.ts). */
export async function loadBuiltinSheets(): Promise<PracticeSheet[]> {
  return (await import("../src/content/sheets.ts")).builtinSheets;
}

/** Nur Blöcke mit Generator dürfen geübt/zugewiesen werden. */
export function readyBlock(catalog: BlockCatalog, blockId: unknown): CatalogBlock | undefined {
  if (typeof blockId !== "string") return undefined;
  const block = catalog.get(blockId);
  return block?.ready ? block : undefined;
}

/** Wie readyBlock, aber Personen mit `canSee` (Admin oder Recht „Aufgaben prüfen“) bekommen auch Entwürfe – nur zum Testen, nie zum Zuweisen */
export const viewableBlock = (catalog: BlockCatalog, blockId: unknown, canSee: boolean): CatalogBlock | undefined => viewableBlockOf(catalog, blockId, canSee);

/**
 * Zurückgezogene Werkstatt-Übung (gab es mal): eine Runde, die beim Zurückziehen noch lief, wird trotzdem gespeichert
 * (statt „Diesen Block gibt es noch nicht.“); üben und zuweisen geht nicht mehr (readyBlock).
 */
export function withdrawnBlock(catalog: BlockCatalog, blockId: unknown): CatalogBlock | undefined {
  if (typeof blockId !== "string") return undefined;
  const block = catalog.get(blockId);
  return block?.withdrawn ? block : undefined;
}

export { seriesBlockIds, withdrawnShare } from "@schule/kern/server/domain.ts";

const OUTCOMES: readonly Outcome[] = ["first", "second", "failed"];
export const MAX_ITEMS = 20;

export class ItemValidationError extends Error {}

/** Schrittzahl einer Aufgabe (ItemResult.steps): nur ganze Zahlen ab 2, höchstens MAX_STEPS; alles andere (fehlt, 1, Unsinn) bleibt weg = 1 Schritt */
export const MAX_STEPS = 10;
const cleanSteps = (raw: unknown): { steps?: number } => (typeof raw === "number" && Number.isInteger(raw) && raw >= 2 ? { steps: Math.min(raw, MAX_STEPS) } : {});

/** Prüft die Aufgaben einer Runde; Stufen außerhalb von block.levels werden auf den Block begrenzt. */
export function validateItems(raw: unknown, block: CatalogBlock): ItemResult[] {
  if (!Array.isArray(raw)) throw new ItemValidationError("Die Liste der Aufgaben (items) fehlt.");
  if (raw.length < 1 || raw.length > MAX_ITEMS) throw new ItemValidationError(`Eine Runde muss 1 bis ${MAX_ITEMS} Aufgaben haben.`);
  return raw.map((entry, index) => {
    const item = (entry ?? {}) as Partial<Record<keyof ItemResult, unknown>>;
    if (!isLevel(item.level)) throw new ItemValidationError(`Aufgabe ${index + 1}: Die Stufe muss 1, 2 oder 3 sein.`);
    if (typeof item.outcome !== "string" || !OUTCOMES.includes(item.outcome as Outcome)) {
      throw new ItemValidationError(`Aufgabe ${index + 1}: Ergebnis muss first, second oder failed sein.`);
    }
    return { level: clampLevel(item.level, block.levels), outcome: item.outcome as Outcome, ...(item.twin === true ? { twin: true as const } : {}), ...cleanSteps(item.steps) };
  });
}

const cleanText = (value: unknown, max: number): string | null => {
  if (typeof value !== "string") return null;
  const text = value.replace(/\s+/g, " ").trim();
  return text && text.length <= max ? text : null;
};

/** Fehlerart: Kennung der Generatoren („form.klammer-vorzeichen“) oder – ohne Kennung – das daraus abgeleitete Stichwort in Kleinbuchstaben (src/content/progress.ts mistakeCode: Buchstaben, Leerzeichen, Bindestrich) */
const MISTAKE_CODE = /^[\p{L}\p{N}][\p{L}\p{N}\p{M} ._:-]{0,59}$/u;
/**
 * Fehler-Stichwort: kurze Wortgruppe wie „Vorzeichen in der Klammer“ oder „Skalarprodukt ≠ 0“ – Buchstaben, Ziffern, Leerzeichen und
 * die Zeichen, die in den Stichwörtern der Generatoren vorkommen (Datenlage: 3 830 Stichwörter, längstes 39 Zeichen); keine Satzzeichen
 * für ganze Sätze, keine Zeilenumbrüche, Klammern/Anführungszeichen nur wie in den Generatoren.
 */
const MISTAKE_TAG = /^[\p{L}\p{N}(√∞−+±°][\p{L}\p{N}\p{M} %'()+±,\-/:=?^°·“„…′″‴−√∞≈≠²³.]{0,59}$/u;
/** Regel-Sätze der Generatoren sind frei formuliert (1 229 verschiedene, bis 162 Zeichen) und lassen sich nicht gegen eine Liste prüfen – Länge und keine Auszeichnung/Adressen; die Ausgabe über MCP ist ohnehin gefiltert und markiert */
const MISTAKE_RULE_FORBIDDEN = /[<>{}`\\]|https?:|www\./i;

/**
 * Fehlerarten einer Runde (SessionResult.mistakes): nur Form und Länge prüfen, Ungültiges still weglassen (die Runde
 * soll wegen einer Zusammenfassung nie verloren gehen). Höchstens MAX_ROUND_MISTAKES, häufigste zuerst.
 * Fehlerart (code) nur als Kennung, Stichwort (tag) nur als kurze Wortgruppe (sonst gilt die Kennung als Stichwort), Regel nur
 * ohne Auszeichnung/Adressen. Texte von Kindergeräten sind trotzdem nie vertrauenswürdig: MCP filtert und markiert sie.
 */
export function validateMistakes(raw: unknown): RoundMistake[] {
  if (!Array.isArray(raw)) return [];
  const out: RoundMistake[] = [];
  for (const entry of raw.slice(0, 50)) {
    if (!isObject(entry)) continue;
    const code = cleanText(entry.code, 60);
    const tagText = cleanText(entry.tag, 60);
    const tag = tagText && MISTAKE_TAG.test(tagText) ? tagText : code;
    const n = entry.n;
    const fixed = entry.fixed ?? 0;
    if (!code || !MISTAKE_CODE.test(code) || !tag || typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > 50) continue;
    if (typeof fixed !== "number" || !Number.isInteger(fixed) || fixed < 0 || fixed > n) continue;
    const ruleText = entry.rule === undefined || entry.rule === null ? null : cleanText(entry.rule, 300);
    const rule = ruleText && !MISTAKE_RULE_FORBIDDEN.test(ruleText) ? ruleText : null;
    if (out.some((item) => item.code === code)) continue;
    out.push({ code, tag, n, fixed, ...(rule ? { rule } : {}) });
  }
  return out.sort((a, b) => b.n - a.n).slice(0, MAX_ROUND_MISTAKES);
}

// Protokolle enthalten die ganze Aufgabe inkl. Lösungsweg (bis ~17 KB je Aufgabe) – knapp unter dem Body-Limit von 1 MB
export const MAX_LOG_BYTES = 900_000;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Grobe Formprüfung des Lösungsprotokolls. Gibt das Protokoll oder einen Grund zurück, warum es verworfen wird
 * (das Ergebnis der Runde wird in jedem Fall gespeichert – Kinder sollen wegen eines Protokollfehlers nichts verlieren).
 */
export function validateLog(raw: unknown, itemCount: number): { log: TaskLog[] } | { log: null; reason: string | null } {
  if (raw === undefined || raw === null) return { log: null, reason: null };
  if (!Array.isArray(raw)) return { log: null, reason: "kein Array" };
  if (raw.length !== itemCount) return { log: null, reason: `Länge ${raw.length} statt ${itemCount}` };
  const size = Buffer.byteLength(JSON.stringify(raw));
  if (size > MAX_LOG_BYTES) return { log: null, reason: `zu groß (${Math.round(size / 1000)} KB)` };
  // beide Formen lesen (Altform und Kern-Modell, log-compat.ts); gespeichert wird weiter die Altform
  const entries: unknown[] = readLog(raw) ?? [];
  for (const [i, entry] of entries.entries()) {
    const where = `Aufgabe ${i + 1}`;
    if (!isObject(entry) || !isObject(entry.task) || !Array.isArray(entry.task.steps)) return { log: null, reason: `${where}: task fehlt` };
    if (!OUTCOMES.includes(entry.outcome as Outcome)) return { log: null, reason: `${where}: outcome ungültig` };
    if (!Array.isArray(entry.steps)) return { log: null, reason: `${where}: steps fehlt` };
    // „Beispiel angesehen“ („So geht’s“): nur die Marke behalten, Ungültiges still weglassen
    if (entry.example !== undefined) {
      const ex = entry.example;
      const count = (value: unknown) => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 200;
      if (isObject(ex) && typeof ex.at === "string" && ex.at.length <= 40 && !Number.isNaN(Date.parse(ex.at)) && count(ex.steps) && count(ex.total)) {
        entry.example = { at: ex.at, steps: Math.min(ex.steps as number, ex.total as number), total: ex.total, ...(ex.all === true ? { all: true } : {}), ...(ex.again === true ? { again: true } : {}) };
      } else delete entry.example;
    }
    for (const step of entry.steps) {
      if (!isObject(step) || !Array.isArray(step.checks)) return { log: null, reason: `${where}: checks fehlt` };
      if (typeof step.hintOpened !== "boolean" || typeof step.solutionShown !== "boolean") return { log: null, reason: `${where}: hintOpened/solutionShown fehlt` };
      for (const check of step.checks) {
        if (!isObject(check) || !Array.isArray(check.inputs) || !Array.isArray(check.status)) return { log: null, reason: `${where}: Prüfung ohne inputs/status` };
        if (!check.inputs.every(isObject) || !check.status.every((s) => typeof s === "string")) return { log: null, reason: `${where}: Prüfung fehlerhaft` };
      }
    }
  }
  return { log: entries as TaskLog[] };
}

export const MAX_WORKSHEET_RESULT_ITEMS = 30;

/** Aufgaben einer Übungsblatt-Runde: jede trägt ihre blockId (fertiger Block), Stufe wird auf den Block begrenzt. */
export function validateWorksheetItems(raw: unknown, catalog: BlockCatalog): (ItemResult & { blockId: string })[] {
  if (!Array.isArray(raw)) throw new ItemValidationError("Die Liste der Aufgaben (items) fehlt.");
  if (raw.length < 1 || raw.length > MAX_WORKSHEET_RESULT_ITEMS) throw new ItemValidationError(`Eine Aufgabenserie hat 1 bis ${MAX_WORKSHEET_RESULT_ITEMS} Aufgaben.`);
  return raw.map((entry, index) => {
    const item = (entry ?? {}) as Partial<Record<keyof ItemResult, unknown>>;
    const block = readyBlock(catalog, item.blockId);
    if (!block) throw new ItemValidationError(`Aufgabe ${index + 1}: Diesen Block gibt es noch nicht.`);
    const [checked] = validateItems([{ level: item.level, outcome: item.outcome, twin: item.twin, steps: item.steps }], block);
    return { ...checked, blockId: block.id };
  });
}

// ---------------------------------------------------------------------------
// Datenbank

export interface StoredBlockState extends BlockState {
  sessions: number;
}

interface BlockStateRow {
  user_id: string;
  block_id: string;
  level: number;
  streak: number;
  mastered: number;
  attempts: number;
  solved: number;
  best_score: number;
  sessions: number;
  last_practiced: string | null;
}

function toState(row: BlockStateRow): StoredBlockState | null {
  if (!isLevel(row.level)) return null;
  return {
    blockId: row.block_id,
    level: row.level,
    streak: row.streak,
    mastered: (isLevel(row.mastered) ? row.mastered : 0) as Level | 0,
    attempts: row.attempts,
    solved: row.solved,
    bestScore: row.best_score,
    lastPracticed: row.last_practiced,
    sessions: row.sessions,
  };
}

/** Gespeicherte Stände, gruppiert nach user_id; Blöcke, die es im Katalog nicht (mehr) gibt, werden ausgelassen. */
export function loadBlockStates(db: Db, userIds: readonly string[], catalog: BlockCatalog, blockId?: string): Map<string, StoredBlockState[]> {
  const out = new Map<string, StoredBlockState[]>();
  if (userIds.length === 0) return out;
  const placeholders = userIds.map(() => "?").join(",");
  const rows = blockId
    ? all<BlockStateRow>(db, `SELECT * FROM block_states WHERE user_id IN (${placeholders}) AND block_id = ?`, ...userIds, blockId)
    : all<BlockStateRow>(db, `SELECT * FROM block_states WHERE user_id IN (${placeholders})`, ...userIds);
  for (const row of rows) {
    const block = catalog.get(row.block_id);
    const state = block ? toState(row) : null;
    if (!state) continue;
    const list = out.get(row.user_id) ?? [];
    list.push(state);
    out.set(row.user_id, list);
  }
  for (const list of out.values()) list.sort((a, b) => catalog.get(a.blockId)!.order - catalog.get(b.blockId)!.order);
  return out;
}

/** Aufgaben je Stufe: userId → blockId → Stufe → { tasks, solvedWithout } */
export type LevelTallies = Map<string, Map<string, Partial<Record<Level, { tasks: number; solvedWithout: number }>>>>;

/**
 * Aufgaben je Kind, Übung und Stufe aus allen gespeicherten Runden (per SQL über items_json): jede Aufgabe zählt auf ihrer
 * eigenen Stufe (auch in Runden mit Stufenwechsel) und bei ihrer Übung (gemischte Runden, Serien: blockId der Aufgabe).
 * Ähnliche Aufgaben (twin) zählen nicht. Ältere Runden ohne items_json zählen mit ihrer Stufe und correct/total.
 * Stufen werden wie bei der Meisterung auf die Stufen der Übung begrenzt; unbekannte Übungen fallen weg.
 */
export function loadLevelTallies(db: Db, userIds: readonly string[], catalog: BlockCatalog): LevelTallies {
  const out: LevelTallies = new Map();
  if (userIds.length === 0) return out;
  const marks = userIds.map(() => "?").join(",");
  const rows = all<{ user_id: string; block_id: string | null; level: number | null; tasks: number; solved: number }>(
    db,
    `SELECT r.user_id AS user_id, COALESCE(json_extract(j.value, '$.blockId'), r.block_id) AS block_id,
            CAST(json_extract(j.value, '$.level') AS INTEGER) AS level, COUNT(*) AS tasks,
            SUM(CASE WHEN json_extract(j.value, '$.outcome') IN ('first', 'second') THEN 1 ELSE 0 END) AS solved
       FROM results r, json_each(CASE WHEN json_valid(r.items_json) AND json_type(r.items_json) = 'array' THEN r.items_json ELSE '[]' END) j
      WHERE r.user_id IN (${marks}) AND r.items_json IS NOT NULL AND json_type(j.value) = 'object'
        AND COALESCE(json_extract(j.value, '$.twin'), 0) = 0
      GROUP BY 1, 2, 3
     UNION ALL
     SELECT user_id, block_id, level, SUM(total), SUM(correct) FROM results
      WHERE user_id IN (${marks}) AND items_json IS NULL AND block_id IS NOT NULL
      GROUP BY 1, 2, 3`,
    ...userIds, ...userIds,
  );
  for (const row of rows) {
    const block = row.block_id ? catalog.get(row.block_id) : undefined;
    if (!block || row.level === null || !Number.isFinite(Number(row.level))) continue;
    const level = clampLevel(Number(row.level), block.levels);
    const perUser = out.get(row.user_id) ?? new Map();
    out.set(row.user_id, perUser);
    const perBlock = perUser.get(block.id) ?? {};
    perUser.set(block.id, perBlock);
    const tally = perBlock[level] ?? { tasks: 0, solvedWithout: 0 };
    tally.tasks += Number(row.tasks);
    tally.solvedWithout += Number(row.solved ?? 0);
    perBlock[level] = tally;
  }
  return out;
}

export function saveBlockState(db: Db, userId: string, s: StoredBlockState) {
  db.prepare(
    `INSERT INTO block_states (user_id, block_id, level, streak, mastered, attempts, solved, best_score, sessions, last_practiced)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, block_id) DO UPDATE SET
       level = excluded.level, streak = excluded.streak, mastered = excluded.mastered, attempts = excluded.attempts,
       solved = excluded.solved, best_score = excluded.best_score, sessions = excluded.sessions,
       last_practiced = excluded.last_practiced`,
  ).run(userId, s.blockId, s.level, s.streak, s.mastered, s.attempts, s.solved, s.bestScore, s.sessions, s.lastPracticed);
}
