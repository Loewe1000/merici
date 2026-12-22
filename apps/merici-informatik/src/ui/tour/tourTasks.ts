// Beispielaufgabe der Tour: eine Übung der Codierwerkstatt, leichte Stufe, aus den vorhandenen Übungen (nichts Eigenes).
// Die erste Übung der Liste, die fertig ist, wird genommen.
import { createRng, generateTask, getBlockDef, isReady, type Level, type Task } from "../../content";
import { FixedTaskSource, type RoundSource } from "@schule/kern/src/ui/player/Player";

const TOUR_BLOCKS: readonly string[] = ["zc2-morse-wort-waehlen", "bi1-bitreihe-auswaehlen", "rg1-farbe-waehlen"];

export function tourBlockId(): string | null {
  return TOUR_BLOCKS.find((id) => isReady(id) && getBlockDef(id)) ?? null;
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
