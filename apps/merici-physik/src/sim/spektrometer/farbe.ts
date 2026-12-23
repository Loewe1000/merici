// Kleine Helfer der Anzeigen des Spektrometers: Zahlen mit Dezimalkomma, Farbe zu einer Wellenlänge.
import { spektralRgb } from "../kern/welle";

export const de = (v: number, stellen: number): string => v.toFixed(stellen).replace(".", ",").replace("-", "−");
export const tex = (v: number, stellen: number): string => de(v, stellen).replace(",", "{,}");
export const rgb = (nm: number, hell = 1): string => { const c = spektralRgb(nm * 1e-9); return `rgb(${Math.round(c[0] * 255 * hell)}, ${Math.round(c[1] * 255 * hell)}, ${Math.round(c[2] * 255 * hell)})`; };
export const farbName = (nm: number): string => (nm < 380 ? "ultraviolett" : nm < 450 ? "violett" : nm < 495 ? "blau" : nm < 520 ? "türkis" : nm < 565 ? "grün" : nm < 590 ? "gelb" : nm < 625 ? "orange" : nm <= 780 ? "rot" : "infrarot");

/** Mischfarbe einer Lampe, wie sie in der 0. Ordnung (ohne Zerlegung) erscheint: Linien nach Helligkeit gemischt, sonst fast weiß */
export function mischFarbe(linien: readonly { nm: number; hell: number }[]): string {
  const c = [0, 0, 0];
  for (const l of linien) if (l.nm >= 380 && l.nm <= 780) spektralRgb(l.nm * 1e-9).forEach((v, i) => { c[i] = c[i]! + v * l.hell; });
  const max = Math.max(...c);
  return max ? `rgb(${c.map((v) => Math.round(80 + 175 * (v / max))).join(", ")})` : "rgb(255, 244, 220)";
}
