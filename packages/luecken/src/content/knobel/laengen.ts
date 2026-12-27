// Längen im Gitter, genau gerechnet: Quadrate statt gerundeter Wurzeln, Text „5“ oder „√13“, Summen wie „9 + √13 ≈ 12,6“.
import { formatNumber } from "../check";
import type { Punkt } from "./ebene";

/** Quadrat der Entfernung */
export const laengenQuadrat = (a: Punkt, b: Punkt): number => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
/** Wurzel, wenn sie eine ganze Zahl ist; sonst null */
export const ganzeWurzel = (q: number): number | null => { const w = Math.round(Math.sqrt(q)); return w * w === q ? w : null; };
/** „5“ oder „√13“ */
export const laengeText = (q: number): string => { const w = ganzeWurzel(q); return w === null ? `√${q}` : String(w); };
export const gitterOrt = ([x, y]: Punkt): string => `(${formatNumber(x)}|${formatNumber(y)})`;
/** doppelte Fläche des Dreiecks mit Vorzeichen: 0 = auf einer Geraden */
export const drehsinn = (a: Punkt, b: Punkt, c: Punkt): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** Liegt p auf der Strecke ab (Enden zählen)? */
export const aufStrecke = (p: Punkt, a: Punkt, b: Punkt): boolean => drehsinn(a, b, p) === 0 && p[0] >= Math.min(a[0], b[0]) && p[0] <= Math.max(a[0], b[0]) && p[1] >= Math.min(a[1], b[1]) && p[1] <= Math.max(a[1], b[1]);
/** Haben die Strecken ab und cd einen Punkt gemeinsam? */
export const treffenSich = (a: Punkt, b: Punkt, c: Punkt, d: Punkt): boolean => {
  const s = [drehsinn(a, b, c), drehsinn(a, b, d), drehsinn(c, d, a), drehsinn(c, d, b)].map(Math.sign);
  return (s[0] * s[1] < 0 && s[2] * s[3] < 0) || aufStrecke(c, a, b) || aufStrecke(d, a, b) || aufStrecke(a, c, d) || aufStrecke(b, c, d);
};

export interface LaengenSumme { /** Summe der glatten Längen */ ganz: number; /** Quadrat und Anzahl der übrigen */ krumm: [q: number, n: number][]; wert: number }
export function laengenSumme(quadrate: readonly number[]): LaengenSumme {
  const krumm = new Map<number, number>();
  let ganz = 0;
  for (const q of quadrate) { const w = ganzeWurzel(q); if (w === null) krumm.set(q, (krumm.get(q) ?? 0) + 1); else ganz += w; }
  return { ganz, krumm: [...krumm].sort((a, b) => a[0] - b[0]), wert: quadrate.reduce((s, q) => s + Math.sqrt(q), 0) };
}
/** gerundet, aber nie so, dass es wie die Grenze aussieht: 12,04 bei Grenze 12 bleibt 12,04 */
export function rundNeben(wert: number, grenze: number, stellen = 1): string {
  for (let k = stellen; k < 6; k++) { const r = Math.round(wert * 10 ** k) / 10 ** k; if (r !== grenze || Math.abs(wert - grenze) < 1e-9) return formatNumber(r); }
  return formatNumber(wert);
}
/** „13“ bzw. „≈ 16,2“ */
export const kurzeSumme = ({ ganz, krumm, wert }: LaengenSumme, neben: number): string => (krumm.length ? `≈ ${rundNeben(wert, neben)}` : String(ganz));
/** „13“ bzw. „9 + 2 · √13 ≈ 16,2“, bei mehr als drei verschiedenen Wurzeln nur „etwa 16,2“ */
export const summenText = ({ ganz, krumm, wert }: LaengenSumme, neben: number): string =>
  krumm.length > 3 ? `etwa ${rundNeben(wert, neben)}` : krumm.length ? `${[...(ganz ? [String(ganz)] : []), ...krumm.map(([q, n]) => (n > 1 ? `${n} · √${q}` : `√${q}`))].join(" + ")} ≈ ${rundNeben(wert, neben)}` : String(ganz);
