import type { Point, Task } from "./engine.ts";

// Level, deren Text keine Fahne kennt bzw. von einer spricht, obwohl die Siegbedingung es anders nahelegt.
export const OHNE_FAHNE: ReadonlySet<string> = new Set(["bis-zum-ufer", "kante-und-wand", "schrittbudget"]);
const FAHNE_AM_ZIEL: ReadonlySet<string> = new Set(["jungtiere-zaehlen", "ruecken-mit-platz"]);

/** Feld, auf dem die Fahne gezeigt wird, oder `undefined`, wenn es keine gibt. */
export function flagTarget(task: Task): Point | undefined {
  if (OHNE_FAHNE.has(task.id)) return undefined;
  if (FAHNE_AM_ZIEL.has(task.id)) return task.goal;
  const position = task.expected?.position;
  if (position === false) return undefined;
  if (position === "start") return task.start;
  return position && typeof position === "object" ? position : task.goal;
}
