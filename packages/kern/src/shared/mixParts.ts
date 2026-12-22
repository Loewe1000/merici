// Gemischte Runde mit eigener Stufe und Anzahl je Übung („Runde für heute“): Reihenfolge der Übungen.
import type { Level } from "../content/exercise.ts";

export interface MixPart { blockId: string; level: Level; count: number }

/** Reihenfolge: zuerst die Übung mit den meisten offenen Aufgaben, möglichst nie zweimal dieselbe nacheinander */
export function partOrder(parts: readonly MixPart[], rng: () => number): string[] {
  const left = parts.map((part) => part.count);
  const out: string[] = [];
  let previous = -1;
  for (let n = left.reduce((a, b) => a + b, 0); n > 0; n--) {
    const open = left.map((_, i) => i).filter((i) => left[i] > 0);
    const other = open.filter((i) => i !== previous);
    const pool = other.length ? other : open;
    const most = Math.max(...pool.map((i) => left[i]));
    const best = pool.filter((i) => left[i] === most);
    previous = best[Math.floor(rng() * best.length)];
    left[previous]--;
    out.push(parts[previous].blockId);
  }
  return out;
}
