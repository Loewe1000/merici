// Fassungen für Rätsel im Raum: Koordinatenachsen vertauschen und spiegeln. Aus einem gespeicherten Eintrag werden bis zu 48.
import type { V, V3 } from "@schule/luecken/src/content/knobel/raum";
import type { Rng } from "../../types";
import { coin, shuffle } from "../util-knobel5";

/** Würfelfeld mit Koordinaten von von bis bis in eine zufällige der 48 Lagen drehen oder spiegeln */
export function raumlage(rng: Rng, von: number, bis: number): (p: V) => V3 {
  const achse = shuffle(rng, [0, 1, 2]), um = [coin(rng), coin(rng), coin(rng)];
  return (p) => achse.map((a, k) => (um[k] ? von + bis - p[a] : p[a])) as V3;
}
/** „204113“ → [[2, 0, 4], [1, 1, 3]]; minus = so viel wird von jeder Ziffer abgezogen */
export const raumpunkte = (ziffern: string, minus = 0): V3[] => Array.from({ length: ziffern.length / 3 }, (_, i) => [0, 1, 2].map((k) => +ziffern[3 * i + k] - minus) as V3);
/** Spaltenvektor als TeX */
export const vektorTex = (v: V): string => `\\begin{pmatrix}${v.map(String).join("\\\\")}\\end{pmatrix}`;
