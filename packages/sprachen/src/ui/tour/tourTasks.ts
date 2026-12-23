// Beispielaufgabe der Tour: eine Sprach-Übung, leichte Stufe, aus den vorhandenen Übungen (nichts Eigenes).
// Die erste Übung der Liste, die fertig ist, wird genommen.
import { blockDefs, createRng, generateTask, getBlockDef, isReady, type Level, type Task } from "../../content";
import { FixedTaskSource, type RoundSource } from "@schule/kern/src/ui/player/Player";

export function tourBlockId(): string | null {
  return blockDefs.find((def) => isReady(def.id))?.id ?? null;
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

/** genau eine Aufgabe, nichts wird gespeichert */
export function tourSource(task: Task): RoundSource {
  return new FixedTaskSource([task]);
}
