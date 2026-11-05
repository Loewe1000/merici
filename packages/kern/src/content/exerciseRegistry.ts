// Fingerabdruck und Erzeugung von Aufgaben aus einer Übung (ExerciseDef).

import { createRng } from "./rng";
import type { ExerciseDef, Level, Rng, Task } from "./exercise";

/** Stufe auf die vorhandenen Stufen der Übung begrenzen */
export function clampLevel(level: number, levels: readonly Level[]): Level {
  const min = levels[0] ?? 1;
  const max = levels[levels.length - 1] ?? 3;
  return Math.min(max, Math.max(min, Math.round(level))) as Level;
}

/** Kurzer, stabiler Hash (cyrb53) – Fingerabdrücke werden zu Hunderten im Browser gespeichert. */
export function hash(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(36).padStart(7, "0") + (h1 >>> 0).toString(36).padStart(7, "0");
}

/** JSON mit sortierten Schlüsseln: gleicher Inhalt, gleicher Text (unabhängig von der Reihenfolge der Felder) */
function stable(value: unknown): string {
  return JSON.stringify(value, (_key, item) => {
    if (item && typeof item === "object" && !Array.isArray(item)) {
      return Object.fromEntries(Object.entries(item as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
    }
    return item;
  });
}

/** Fingerabdruck einer Nutzlast (Art + Daten) */
export function dataKey(kind: string, data: unknown): string {
  return hash(stable([kind, data ?? null]));
}

/** Fingerabdruck einer Aufgabe (keyFn der Übung, sonst Art + Daten, ggf. über keyOf verfeinert) */
export function taskKey<D>(task: Pick<Task<D>, "kind" | "data">, def?: Pick<ExerciseDef<D>, "keyOf" | "keyFn">): string {
  if (def?.keyFn) return def.keyFn(task);
  return dataKey(task.kind, def?.keyOf ? def.keyOf(task.data) : task.data);
}

/**
 * Inhaltsschlüssel NUR für die Wiederholungssperre in einer Sitzung („nie dieselbe Aufgabe direkt nacheinander“).
 * Standard: gleich dem Fingerabdruck der Nutzlast; eine Übung kann das über contentKey verfeinern.
 */
export function contentKey<D>(task: Pick<Task<D>, "kind" | "data">, def?: Pick<ExerciseDef<D>, "contentKey">): string {
  return def?.contentKey ? def.contentKey(task) : dataKey(task.kind, task.data);
}

function makeTask<D>(block: ExerciseDef<D>, level: Level, seed: number, draft: { data: D; title?: string; context?: string; key?: string }): Task<D> {
  const task: Task<D> = {
    blockId: block.id,
    kind: block.kind,
    level,
    seed,
    key: "",
    data: structuredClone(draft.data),
    ...(draft.title ? { title: draft.title } : {}),
    ...(draft.context ? { context: draft.context } : {}),
  };
  // vorberechneter Schlüssel (Lücken-Aufgaben: aus der Fassung vor der Anzeige-Nachbearbeitung) wird mitgetragen
  task.key = draft.key ?? taskKey(task, block);
  return task;
}

/** Aufgabe zu einem Zufallsstart (reproduzierbar). Ohne `present` (keine Anzeige-Nachbearbeitung). */
export function taskFromSeed<D>(block: ExerciseDef<D>, level: Level, seed: number): Task<D> {
  const used = clampLevel(level, block.levels);
  return makeTask(block, used, seed, block.generate(used, createRng(seed), seed));
}

/**
 * Erzeugt eine Aufgabe einer Übung auf einer Stufe (auf block.levels begrenzt). Versucht bis zu 30-mal eine Variante,
 * deren Fingerabdruck nicht in `avoid` liegt. `seeded: false`: Zufallsquelle der Runde direkt an generate, seed 0.
 * Am Ende `present` (Anzeige-Schritt nach dem Fingerabdruck), falls die Übung einen hat.
 */
export function generateTask<D>(block: ExerciseDef<D>, level: Level, rng: Rng, avoid?: ReadonlySet<string>): Task<D> {
  const used = clampLevel(level, block.levels);
  let task: Task<D> | null = null;
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      task = block.seeded === false ? makeTask(block, used, 0, block.generate(used, rng, 0)) : taskFromSeed(block, used, Math.floor(rng() * 4294967296));
    } catch (error) {
      if (block.retryable?.(error) && attempt < 29) continue;
      throw error;
    }
    if (!avoid?.has(task.key)) break;
  }
  return block.present ? block.present(task!) : task!;
}
