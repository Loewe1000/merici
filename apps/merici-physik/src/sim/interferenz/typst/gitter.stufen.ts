// Stufen der Abbildung „Intensität bei N Spalten“: Spaltzahl N = 2, 3, 5, 10 und 20 (Werte stehen hier, damit Bild und Widget dieselben nutzen).
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

export const GITTER_N = [2, 3, 5, 10, 20] as const;
export type GitterN = (typeof GITTER_N)[number];

export const stufen: Stufe[] = GITTER_N.map((n) => ({ schluessel: String(n), inputs: { n: String(n) } }));
