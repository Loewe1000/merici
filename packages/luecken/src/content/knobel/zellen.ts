// Gefärbte Kästchen eines Bretts als Liste (Spalte, Zeile)
import type { Zelle } from "./typen";

/** Farbe 1 oder 2; 0 = ungefärbt (auch mit Kreuz); ohne Angabe alle gefärbten Kästchen */
export type Figur = 0 | 1 | 2 | undefined;
/** Merkzeichen auf einem ungefärbten Kästchen */
export const KREUZ = 3;
export const istGefaerbt = (farbe: number): boolean => farbe === 1 || farbe === 2;

export function figurenZellen(farben: readonly number[], spalten: number, farbe?: number): Zelle[] {
  const out: Zelle[] = [];
  farben.forEach((f, i) => { if (farbe === 0 ? !istGefaerbt(f) : istGefaerbt(f) && (farbe === undefined || f === farbe)) out.push([i % spalten, Math.floor(i / spalten)]); });
  return out;
}
