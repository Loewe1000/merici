// Jahrgang 12/13 · Kapitel 4.3 Regression (Agent B): gemeinsame Bausteine.
// Regression wie GeoGebra: linear/quadratisch = kleinste Quadrate (Normalgleichungen), exponentiell = Ausgleichsgerade durch
// (x, ln y), konsistent mit Klasse 10 (util-k10-k3b: expFit/linFit). Siehe scratchpad q/DESIGN-KAP4.md, Abschnitt 4.3.

import type { Content, Inline, Rng } from "../types";
import { expFit, fixed, linFit, nearHalf, noisy, numR, rd } from "./util-k10-k3b";
import { cl } from "./util-k12-k2c";
import { num } from "./util-k8-k4";

export { expFit, fixed, linFit, nearHalf, noisy, numR, rd };

/** quadratische Regression y = a x² + b x + c (Normalgleichungen) */
export function quadFit(xs: readonly number[], ys: readonly number[]): { a: number; b: number; c: number } {
  const n = xs.length;
  const S = (f: (x: number, y: number) => number) => xs.reduce((s, x, i) => s + f(x, ys[i]), 0);
  const s0 = n, s1 = S((x) => x), s2 = S((x) => x * x), s3 = S((x) => x ** 3), s4 = S((x) => x ** 4);
  const t0 = S((_x, y) => y), t1 = S((x, y) => x * y), t2 = S((x, y) => x * x * y);
  // Gleichungssystem [s4 s3 s2; s3 s2 s1; s2 s1 s0] (a, b, c) = (t2, t1, t0), Cramer
  const det = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const M = [[s4, s3, s2], [s3, s2, s1], [s2, s1, s0]];
  const D = det(M);
  const rep = (col: number) => M.map((row, i) => row.map((v, j) => (j === col ? [t2, t1, t0][i] : v)));
  return { a: det(rep(0)) / D, b: det(rep(1)) / D, c: det(rep(2)) / D };
}

/** Zahl als TeX mit genau d Nachkommastellen (Dezimalkomma als {,}, Minus „-“) */
export const ftx = (v: number, d: number): string => fixed(v, d).replace("−", "-").replace(",", "{,}").replace(/\./g, "{,}");
/** Zahl als TeX, so kurz wie möglich (höchstens d Stellen, ohne Endnullen) */
export const stx = (v: number, d = 4): string => String(cl(rd(v, d), d)).replace("-", "-").replace(".", "{,}");
/** Text mit Dezimalkomma */
export const ftxt = (v: number, d: number): string => fixed(v, d);
export const dtx = (v: number): string => String(cl(v, 6)).replace(".", "{,}");

/** Datentabelle: bis 4 Werte waagerecht (höchstens 5 Spalten bei 375 px), sonst senkrecht (x | y); copy = Knopf „Daten kopieren“ für GeoGebra */
export function dataTable(xName: string, yName: string, xs: readonly number[], ys: readonly number[], copy = true, dx = 0, dy = 0): Content {
  const f = (v: number, d: number): string => fixed(v, d);
  const decs = (vals: readonly number[]) => vals.reduce((mx, v) => { for (let d = 0; d <= 4; d++) if (Math.abs(v * 10 ** d - Math.round(v * 10 ** d)) < 1e-7) return Math.max(mx, d); return Math.max(mx, 4); }, 0);
  const dxx = dx || decs(xs), dyy = dy || decs(ys);
  if (xs.length <= 4) {
    return { t: "table", head: [[xName], ...xs.map((x): Inline[] => [f(x, dxx)])], rows: [[[yName], ...ys.map((y): Inline[] => [f(y, dyy)])]], rowHeads: true, ...(copy ? { copy: true } : {}) };
  }
  return { t: "table", head: [[xName], [yName]], rows: xs.map((x, i): Inline[][] => [[f(x, dxx)], [f(ys[i], dyy)]]), ...(copy ? { copy: true } : {}) };
}

/** Streudiagramm-Fenster: Rand ≥ 10 %, Grenzen Vielfache des Schritts */
export interface Win { xMin: number; xMax: number; yMin: number; yMax: number; xStep: number; yStep: number }
const NICE = [0.1, 0.2, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
export function scatterWin(xs: readonly number[], ys: readonly number[], extraY: readonly number[] = []): Win {
  const all = [...ys, ...extraY];
  const xLo = Math.min(0, ...xs), xHi = Math.max(...xs);
  const yLo = Math.min(0, ...all), yHi = Math.max(...all);
  const px = (xHi - xLo) * 0.1, py = (yHi - yLo) * 0.12;
  const step = (span: number) => NICE.find((s) => span / s <= 10) ?? 1000;
  const xStep = step(xHi - xLo + 2 * px), yStep = step(yHi - yLo + 2 * py);
  const fl = (v: number, s: number) => cl(Math.floor(v / s + 1e-9) * s), ce = (v: number, s: number) => cl(Math.ceil(v / s - 1e-9) * s);
  return { xMin: fl(xLo - (xLo < 0 ? px : 0), xStep), xMax: ce(xHi + px, xStep), yMin: fl(yLo - (yLo < 0 ? py : 0), yStep), yMax: ce(yHi + py, yStep), xStep, yStep };
}
export function scatterCoord(w: Win, xs: readonly number[], ys: readonly number[], extra: Record<string, unknown> = {}): Content {
  return { t: "coord", xMin: w.xMin, xMax: w.xMax, yMin: w.yMin, yMax: w.yMax, xStep: w.xStep, yStep: w.yStep, xLabelEvery: w.xStep, yLabelEvery: w.yStep, dots: xs.map((x, i) => [x, ys[i]] as [number, number]), ...extra } as Content;
}

export const GGB = {
  lin: "In GeoGebra: Punkte eingeben und markieren, dann ⋯ → Regression → Typ „linear“ wählen. Kopiere das Ergebnis und übernimm es mit „Einfügen“.",
  quad: "In GeoGebra: Punkte eingeben und markieren, dann ⋯ → Regression → Typ „Polynom“ mit Grad 2 wählen. Kopiere das Ergebnis und übernimm es mit „Einfügen“.",
  exp: "In GeoGebra: Punkte eingeben und markieren, dann ⋯ → Regression → Typ „Wachstum“ wählen: Das liefert a · bˣ direkt. Wer den Typ „exponentiell“ (a · e^(kx)) nimmt, stellt vorher unter „Runden“ mindestens 6 Nachkommastellen ein und rechnet b = eᵏ. Kopiere das Ergebnis und übernimm es mit „Einfügen“.",
};

/** Vorzeichenweise Summe a·u + b·v … als TeX-Zeile mit Einheiten ist Sache der Blöcke; hier nur Rundungs-Hilfen */
export const roundTo = (v: number, d: number): number => cl(rd(v, d), 9);
/** liegt irgendein Wert zu nah an einer Rundungsgrenze (Hundertstel-Standard)? */
export const anyNear = (vs: readonly number[], ds: readonly number[]): boolean => vs.some((v, i) => nearHalf(v, ds[i]));

/** Zufällige Auswahl ohne Wiederholung, n Stück */
export function takeN<T>(rng: Rng, items: readonly T[], n: number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n);
}

/** Exponentialregression a·bˣ als nichtlineare kleinste Quadrate (Gauss-Newton, Start: ln-Linearisierung) */
export function expFitNL(xs: readonly number[], ys: readonly number[]): { a: number; b: number } {
  let { a, b } = expFit(xs, ys);
  for (let it = 0; it < 60; it++) {
    let s11 = 0, s12 = 0, s22 = 0, r1 = 0, r2 = 0;
    xs.forEach((x, i) => {
      const f = a * b ** x, ja = b ** x, jb = a * x * b ** (x - 1), r = ys[i] - f;
      s11 += ja * ja; s12 += ja * jb; s22 += jb * jb; r1 += ja * r; r2 += jb * r;
    });
    const det = s11 * s22 - s12 * s12;
    if (Math.abs(det) < 1e-18) break;
    const da = (r1 * s22 - r2 * s12) / det, db = (s11 * r2 - s12 * r1) / det;
    a += da; b += db;
    if (Math.abs(da) + Math.abs(db) < 1e-12) break;
  }
  return { a, b };
}
/** beide Verfahren (GeoGebra-Verhalten nicht gesichert): Mittelwert und Spielraum in Einheiten der letzten Stelle */
export interface Both { v: number; lo: number; hi: number }
export const bothOf = (v1: number, v2: number): Both => ({ v: (v1 + v2) / 2, lo: Math.min(v1, v2), hi: Math.max(v1, v2) });
/** Zahlfeld, das beide Varianten annimmt: Mittelwert mit Toleranz, die beide auf `round` Stellen gerundeten Werte abdeckt */
export function bothGap(b: Both, round: number, extra: Partial<import("../types").NumberGap> = {}, pad = 0): import("../types").NumberGap {
  const unit = 10 ** -round;
  const tolerance = cl(Math.max((b.hi - b.lo) / 2 + 0.5 * unit, 0.5 * unit) + Math.abs(rd(b.v, round) - b.v) + pad + 1e-9, 9);
  return num(cl(rd(b.v, round), 9), { tolerance, decimal: true, ...extra });
}
