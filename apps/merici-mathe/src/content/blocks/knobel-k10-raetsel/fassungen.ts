// Gedrehte und gespiegelte Fassungen quadratischer Bretter und Aufzählungen in Texten.
import type { Rng } from "../../types";
import { coin } from "../util-knobel5";

/** eine der acht Lagen eines Quadrats: Nummer eines Kästchens vorher → nachher */
export function drehung(rng: Rng, n: number): (i: number) => number {
  const quer = coin(rng), hoch = coin(rng), kippen = coin(rng);
  return (i) => { const a = i % n, c = Math.floor(i / n), x = quer ? n - 1 - a : a, y = hoch ? n - 1 - c : c; return kippen ? x * n + y : y * n + x; };
}
/** „1, 2 und 4“ */
export const reihung = (teile: readonly (string | number)[]): string => (teile.length < 2 ? `${teile[0] ?? ""}` : `${teile.slice(0, -1).join(", ")} und ${teile.at(-1)}`);
/** „zwei“ bis „zwölf“ */
export const zahlwort = (n: number): string => ["null", "eine", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"][n] ?? String(n);
/** Anteil als Zahl der Zeichen „0“ bis „z“ */
export const ziffer = (z: string): number => parseInt(z, 36);
