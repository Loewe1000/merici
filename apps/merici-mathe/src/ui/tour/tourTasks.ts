// Beispielaufgaben der Tour: je Jahrgang eine Übung, leichte Stufe, aus den vorhandenen Blöcken (nichts Eigenes).
// Die erste Übung der Liste, die fertig ist, wird genommen; sonst die nächste (ältere Jahrgänge fallen auf 5–7 zurück).
import { createRng, generateTask, getBlockDef, isReady, type Level, type Task } from "../../content";
import { FixedTaskSource, type RoundSource } from "@schule/kern/src/ui/player/Player";

const BY_GRADE: Record<number, readonly string[]> = {
  5: ["kopf-add-sub-kette", "kopf-add-zerlegen"],
  6: ["bruch-add-gleichnamig", "kopf-add-sub-kette"],
  7: ["prozentwert-kopf", "kopf-add-sub-kette"],
  8: ["wdh-term-wert", "kopf-add-sub-kette"],
  9: ["wurzel-quadrieren", "wdh-term-wert"],
  10: ["pot-berechnen", "wurzel-quadrieren"],
  11: ["lagemass-median", "pot-berechnen"],
};
export const TOUR_GRADES = [5, 6, 7, 8, 9, 10, 11] as const;

/** Jahrgang des Kindes für die Beispiele (mehrere Klassen: die höchste; unbekannt: 5) */
export function tourGrade(grades: readonly number[] | undefined): number {
  const known = (grades ?? []).filter((grade) => grade in BY_GRADE);
  return known.length ? Math.max(...known) : (grades ?? []).some((g) => g > 11) ? 11 : 5;
}

export function tourBlockId(grade: number): string | null {
  const list = [...(BY_GRADE[grade] ?? BY_GRADE[5]), "kopf-add-sub-kette"];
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
