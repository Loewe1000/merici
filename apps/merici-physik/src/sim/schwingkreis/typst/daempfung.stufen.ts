// Stufen für daempfung.typ: Spule 7,5 mH, Kondensator 2 µF, Widerstand von 0 bis 250 Ω (dabei der Grenzwiderstand); Werte aus kern/schaltung.ts
import { schwingung } from "../../kern/schaltung";
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

export const L_H = 7.5e-3;
export const C_F = 2e-6;
/** Grenzwiderstand 2·√(L/C) */
export const R_KRIT = 2 * Math.sqrt(L_H / C_F);
export const WIDERSTAENDE = [0, 10, 20, 40, 60, 80, 100, R_KRIT, 150, 250];

const de = (v: number, n: number) => v.toFixed(n).replace(".", ",");
/** Widerstand als Text: ganze Zahl, der Grenzwert mit einer Nachkommastelle */
export const rText = (R: number): string => (Number.isInteger(R) ? String(R) : de(R, 1));

export const stufen: Stufe[] = WIDERSTAENDE.map((R, i) => {
  const s = schwingung({ R, L: L_H, C: C_F });
  const w = s.art === "kriech" ? Math.sqrt(s.delta * s.delta - s.w0 * s.w0) : s.wd || s.w0;
  return { schluessel: String(i), inputs: { art: s.art, delta: s.delta.toFixed(3), w: w.toFixed(3), Rtext: rText(R) } };
});
