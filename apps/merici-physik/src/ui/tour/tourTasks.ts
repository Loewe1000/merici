// Beispielaufgaben der Tour: je Jahrgang eine Übung, leichte Stufe, aus den vorhandenen Blöcken (nichts Eigenes).
// Die erste Übung der Liste, die fertig ist, wird genommen; sonst die nächste.
import { createRng, generateTask, getBlockDef, isReady, type Level, type Task } from "../../content";
import { FixedTaskSource, type RoundSource } from "@schule/kern/src/ui/player/Player";

/** Physik gibt es hier nur in Klasse 7; die Beispiele sind Energie-Übungen */
const BY_GRADE: Record<number, readonly string[]> = {
  7: ["energiearten-erkennen", "wandler-oder-speicher", "welcher-wandler"],
};
const FALLBACK = 7;
export const TOUR_GRADES = [7] as const;

/** Jahrgang des Kindes für die Beispiele (Physik: immer 7, solange es nur diesen Jahrgang gibt) */
export function tourGrade(_grades: readonly number[] | undefined): number {
  return FALLBACK;
}

export function tourBlockId(grade: number): string | null {
  const list = [...(BY_GRADE[grade] ?? BY_GRADE[FALLBACK]), ...BY_GRADE[FALLBACK]];
  return list.find((id) => isReady(id) && getBlockDef(id)) ?? null;
}

export function tourTask(blockId: string, level: Level = 1): Task | null {
  const def = getBlockDef(blockId);
  if (!def) return null;
  const use = def.levels.includes(level) ? level : def.levels[0];
  try {
    return generateTask(def, use, createRng(Math.floor(Math.random() * 2 ** 31)));
  } catch {
    return null;
  }
}

/** genau eine Aufgabe, nichts wird gespeichert; nach einem Lösungsweg darf eine ähnliche probiert werden */
export function tourSource(task: Task): RoundSource {
  return Object.assign(new FixedTaskSource([task]), { twin: (level: Level, blockId: string) => tourTask(blockId, level) });
}
