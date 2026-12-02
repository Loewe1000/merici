// Fachlogik: Stufen und Umwandlung von DB-Zeilen in API-Typen.

import type { Level } from "@app/src/content/types.ts";
import type { Assignment, LevelBy, SheetCountBy } from "@app/src/shared/api-types.ts";
import type { AssignmentRow } from "@app/server/db.ts";

export function isLevel(value: unknown): value is Level {
  return value === 1 || value === 2 || value === 3;
}

export const DELETED_WORKSHEET_TITLE = "Gelöschte Aufgabenserie";

/** Zeile mit Titel des Übungsblatts aus dem JOIN (siehe ASSIGNMENT_SELECT in api.ts). */
export type AssignmentRowWithTitle = AssignmentRow & { ws_title?: string | null };

/** Anzeigetitel: Blocktitel aus dem Katalog bzw. Titel des Übungsblatts. */
export function assignmentTitle(row: Pick<AssignmentRowWithTitle, "kind" | "block_id" | "ws_title">, blockTitle: (id: string) => string | undefined): string {
  if (row.kind === "worksheet") return row.ws_title ?? DELETED_WORKSHEET_TITLE;
  return (row.block_id && blockTitle(row.block_id)) || row.block_id || "Übung";
}

/** Einstellungen eines Teils (assignments.options_json, Schema 13); fehlt = wie bisher */
export interface PartOptions {
  countBy?: Exclude<SheetCountBy, "teacher">;
  levelBy?: Exclude<LevelBy, "child">;
  mix?: string[];
  entry?: [number, number];
  /** false = kein Knopf „So geht’s“ (Beispiel vor dem Lösen); fehlt = erlaubt */
  examples?: false;
  /** Titel eines gemischten Teils (Eintrag im Plan, z. B. „1.3 Runden“) */
  title?: string;
}

export function optionsJson(part: PartOptions): string | null {
  const options: PartOptions = {};
  if (part.countBy) options.countBy = part.countBy;
  if (part.levelBy) options.levelBy = part.levelBy;
  if (part.mix && part.mix.length > 1) options.mix = part.mix;
  if (part.entry) options.entry = part.entry;
  if (part.examples === false) options.examples = false;
  if (part.title && part.mix && part.mix.length > 1) options.title = part.title.slice(0, 120);
  return Object.keys(options).length ? JSON.stringify(options) : null;
}

/**
 * Ist ein Teil (Zuweisung) ganz zurückgezogen? Gemischter Teil (options.mix): erst, wenn ALLE seine Übungen zurückgezogen sind –
 * block_id ist dort nur die erste Übung. Eine Regel für Pausen, Dashboard, Klassenseite und Gruppen.
 */
/** Übungen (blockId) der Aufgaben einer Serie aus ihrem data_json (kaputt/leer → []) */
export function seriesBlockIds(dataJson: string | null | undefined): string[] {
  if (!dataJson) return [];
  try {
    const items = (JSON.parse(dataJson) as { items?: { blockId?: unknown }[] }).items ?? [];
    return items.map((item) => item.blockId).filter((id): id is string => typeof id === "string");
  } catch { return []; }
}

/** Wie viele dieser Übungen sind zurückgezogene Übungen? (alle zurückgezogen = die Kinder sehen nichts davon) */
export function withdrawnShare(blockIds: readonly string[], catalog: ReadonlyMap<string, { withdrawn?: boolean }>): { total: number; withdrawn: number } {
  return { total: blockIds.length, withdrawn: blockIds.filter((id) => catalog.get(id)?.withdrawn).length };
}

export function partWithdrawn(withdrawn: (blockId: string) => boolean, blockId: string | null | undefined, optionsJson: string | null | undefined): boolean {
  const mix = parseOptions(optionsJson).mix;
  if (mix && mix.length > 1) return mix.every(withdrawn);
  return Boolean(blockId && withdrawn(blockId));
}

export function parseOptions(json: string | null | undefined): PartOptions {
  if (!json) return {};
  try {
    const raw = JSON.parse(json) as PartOptions;
    const out: PartOptions = {};
    if (raw.countBy === "child" || raw.countBy === "min") out.countBy = raw.countBy;
    if (raw.levelBy === "fixed") out.levelBy = raw.levelBy;
    if (Array.isArray(raw.mix) && raw.mix.every((id) => typeof id === "string")) out.mix = raw.mix;
    if (Array.isArray(raw.entry) && raw.entry.length === 2 && raw.entry.every((n) => Number.isInteger(n))) out.entry = raw.entry;
    if (raw.examples === false) out.examples = false;
    if (typeof raw.title === "string" && raw.title) out.title = raw.title;
    return out;
  } catch {
    return {};
  }
}

/**
 * Ist ein Teil erledigt? „Mindestens n“: sobald insgesamt n Aufgaben geschafft sind (über alle Runden); sonst – vorgegeben
 * oder „Kind wählt“ – sobald eine Runde fertig ist (das Kind hat die gewählte bzw. vorgegebene Anzahl geschafft).
 */
export function partDone(part: { countBy?: SheetCountBy; count: number }, rounds: number, tasks: number): boolean {
  if (part.countBy === "min") return tasks >= part.count;
  return rounds > 0;
}

export function toAssignment(row: AssignmentRowWithTitle, blockTitle: (id: string) => string | undefined): Assignment {
  const assignment: Assignment = {
    id: row.id,
    classId: row.class_id,
    kind: row.kind,
    blockId: row.kind === "block" ? row.block_id : null,
    worksheetId: row.kind === "worksheet" ? row.worksheet_id : null,
    title: assignmentTitle(row, blockTitle),
    level: row.level as Level,
    count: row.count,
    dueDate: row.due_date,
    createdAt: row.created_at,
  };
  if (row.note) assignment.note = row.note;
  if (row.group_id) assignment.groupId = row.group_id;
  const options = parseOptions(row.options_json);
  if (options.countBy) assignment.countBy = options.countBy;
  if (options.levelBy) assignment.levelBy = options.levelBy;
  if (options.mix) assignment.mix = options.mix;
  if (options.examples === false) assignment.examples = false;
  if (options.title) assignment.title = options.title;
  return assignment;
}
