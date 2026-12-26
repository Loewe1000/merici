// Gefärbte Kästchen eines Bretts als Liste (Spalte, Zeile)
import type { Zelle } from "./typen";

/** Farbe 1 oder 2; ohne Angabe alle gefärbten Kästchen */
export type Figur = 1 | 2 | undefined;

export function figurenZellen(farben: readonly number[], spalten: number, farbe?: number): Zelle[] {
  const out: Zelle[] = [];
  farben.forEach((f, i) => { if (f > 0 && (farbe === undefined || f === farbe)) out.push([i % spalten, Math.floor(i / spalten)]); });
  return out;
}
