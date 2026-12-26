// Gemeinsame Helfer für die Knobelaufgaben der Klasse 5 (Abschnitte „Knobeln und Spielen“ in den Kapiteln 1 bis 7).
// Die Rätsel selbst stehen je Übung in einer Datei in knobel-k5-raetsel.

import { formatNumber } from "../check";
import type { BlockDef, Level, Rng, Task } from "../types";
import { pick, randInt, sample, shuffle } from "./util-k1a";

export { pick, randInt, sample, shuffle };
export type Draft = Omit<Task, "blockId" | "level" | "key">;
export const fmt = formatNumber;
const ALL: Level[] = [1, 2, 3];

/** Rätsel (Knobelbrett): eine Runde ist ein Rätsel, die Aufgabe baut knobelAufgabe (packages/luecken/src/content/knobel) */
export const raetselBlock = (id: string, generate: (level: Level, rng: Rng) => Draft, levels: Level[] = ALL): BlockDef => ({ id, levels, generate, raetsel: true });

/** bis zu 500 Versuche, bis fn etwas liefert */
export function retry<T>(fn: () => T | null | undefined): T {
  for (let i = 0; i < 500; i++) {
    const out = fn();
    if (out !== null && out !== undefined) return out;
  }
  throw new Error("kein passender Zufallswert gefunden");
}

export const coin = (rng: Rng, p = 0.5) => rng() < p;
