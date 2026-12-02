// Stufen für schleife.typ: Zeit t von 0,1 s bis 4,7 s in Schritten von 0,2 s (24 Stufen, keine auf den Knickpunkten bei 0,6 s, 1,8 s, 3,0 s und 4,2 s).
// Zahlen wie im Versuch „Leiterschleife im Feld“: B = 0,5 T, Feldlänge 12 cm, Schleife 6 cm × 4 cm, v = 5 cm/s.
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

export const SCHLEIFE_T_MIN = 0.1;
export const SCHLEIFE_T_MAX = 4.7;
export const SCHLEIFE_B = 0.5;
export const SCHLEIFE_BREITE = 0.04;
export const SCHLEIFE_LAENGE = 0.06;
export const SCHLEIFE_V = 0.05;
export const SCHLEIFE_FELD = 0.12;
/** Fluss durch eine Windung in mWb (Fläche im Feld mal B) */
export const SCHLEIFE_PHI_MAX = SCHLEIFE_B * SCHLEIFE_BREITE * SCHLEIFE_LAENGE * 1000;
/** Fluss durch eine Windung in mWb zur Zeit t (Vorderkante bei −3 cm + v · t) */
export function schleifePhi(t: number): number {
  const xf = -0.03 + SCHLEIFE_V * t;
  const vorn = Math.min(Math.max(xf, 0), SCHLEIFE_FELD), hinten = Math.min(Math.max(xf - SCHLEIFE_LAENGE, 0), SCHLEIFE_FELD);
  return SCHLEIFE_B * SCHLEIFE_BREITE * (vorn - hinten) * 1000;
}
/** Phase zur Zeit t: vor dem Feld, Eintauchen, ganz im Feld, Austauchen, danach */
export function schleifePhase(t: number): "vor" | "ein" | "drin" | "aus" | "nach" {
  return t < 0.6 ? "vor" : t < 1.8 ? "ein" : t < 3.0 ? "drin" : t < 4.2 ? "aus" : "nach";
}
/** Änderungsrate des Flusses einer Windung in mWb je Sekunde */
export const schleifeRate = (t: number): number => { const p = schleifePhase(t); return p === "ein" ? SCHLEIFE_PHI_MAX / 1.2 : p === "aus" ? -SCHLEIFE_PHI_MAX / 1.2 : 0; };

export const stufen: Stufe[] = Array.from({ length: 24 }, (_, i) => {
  const t = Math.round((SCHLEIFE_T_MIN + 0.2 * i) * 10) / 10;
  return { schluessel: t.toFixed(1), inputs: { t: t.toFixed(1) } };
});
