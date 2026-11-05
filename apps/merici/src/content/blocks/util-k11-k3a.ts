// Klasse 11 · Kapitel 3.1–3.3: Bausteine für Summen/Differenzen, Verhalten für x → ±∞ und Symmetrie.
// Baut auf util-k11-poly.ts (Polynome) auf; Anzeige, Fenster für Graphen, Zufallspolynome, Terme mit 1/x.

import { formatNumber } from "../check";
import type { Content, Mistake, NumberGap, Rng } from "../types";
import { degree, polyFn, polyInput, polyTex, trim, at, type Poly } from "./util-k11-poly";
import { card, coin, coord, fmt, LETTERS, mk, num, pick, r6, randInt, retry, sample, sel, shuffle, step, text, wl, type Win } from "./util-k8-k4";
import { termGap } from "./util-k9-k3";

export { at, coin, degree, fmt, LETTERS, mk, num, pick, polyFn, r6, randInt, retry, sample, sel, shuffle, step, text, trim, wl, termGap };
export type { Poly, Win };
export { card, coord };
export const fmtN = formatNumber;

// ---------------------------------------------------------------------------
// Anzeige

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const sup = (n: number) => String(n).split("").map((d) => SUP[Number(d)]).join("");
/** Potenz als Text: x, x², x³ */
export const xPow = (n: number, v = "x") => (n === 0 ? "" : n === 1 ? v : v + sup(n));

/** TeX-Darstellung mit Dezimalkomma (Brüche nur, wenn ausdrücklich gewünscht) */
export const pT = (p: Poly, v = "x") => polyTex(p, { v, frac: false });
/** Term-Feld-Text (Eingabeschreibweise) */
export const pI = (p: Poly, v = "x") => polyInput(p, { v, frac: false });

/** Term als Text mit Leerzeichen: 2x³ − 5x + 4 (Dezimalkomma) */
export function polyText(p: Poly, v = "x"): string {
  const t = trim(p);
  const parts: { neg: boolean; s: string }[] = [];
  for (let i = t.length - 1; i >= 0; i--) {
    const c = t[i];
    if (c === 0) continue;
    const body = xPow(i, v);
    const abs = Math.abs(c);
    parts.push({ neg: c < 0, s: (body && abs === 1 ? "" : fmt(abs)) + body });
  }
  if (!parts.length) return "0";
  return parts.map((q, k) => (k === 0 ? (q.neg ? "−" : "") : q.neg ? " − " : " + ") + q.s).join("");
}

/** Funktionsname mit Argument als TeX: g(-2) */
export const call = (name: string, x: number) => `${name}(${x < 0 ? "-" : ""}${Math.abs(x)})`;
/** dasselbe als Text: g(−2) */
export const callT = (name: string, x: number) => `${name}(${fmt(x)})`;
/** Wert als Text in Klammern bei negativ */
export const par = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));

// ---------------------------------------------------------------------------
// Zufallspolynome

/** Polynom vom Grad deg; Koeffizienten aus lo…hi, Leitkoeffizient ≠ 0, fehlende Potenzen mit Wahrscheinlichkeit zeroP */
export function randPoly(rng: Rng, deg: number, lo = -4, hi = 4, zeroP = 0.25, opts: { constant?: boolean; leadPositive?: boolean } = {}): Poly {
  const c = new Array(deg + 1).fill(0);
  for (let i = 0; i <= deg; i++) {
    if (i === deg) { let v = 0; while (v === 0) v = randInt(rng, lo, hi); c[i] = opts.leadPositive ? Math.abs(v) : v; }
    else if (i === 0 && opts.constant === false) c[i] = 0;
    else c[i] = rng() < zeroP ? 0 : randInt(rng, lo, hi);
  }
  return trim(c);
}

/** Werte des Polynoms an den Stellen */
export const values = (p: Poly, xs: number[]) => xs.map((x) => at(p, x));

// ---------------------------------------------------------------------------
// Graphen und Fenster

/** Fenster mit ganzzahligen Grenzen, das alle Graphen auf [xMin, xMax] enthält (y-Schritt wählt die Spanne) */
export function fitWin(fns: ((x: number) => number)[], xMin: number, xMax: number, opts: { extraY?: number[]; maxSpan?: number } = {}): Win & { yLabelEvery: number } {
  let lo = 0, hi = 0;
  for (const f of fns) for (let x = xMin; x <= xMax + 1e-9; x += 0.25) { const v = f(x); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (const v of opts.extraY ?? []) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  let step = 1;
  const span = () => Math.ceil(hi / step) * step - Math.floor(lo / step) * step + 2 * step;
  for (const s of [1, 2, 5, 10, 20, 50]) { step = s; if (span() / s <= (opts.maxSpan ?? 24)) break; }
  const yMin = Math.floor(lo / step) * step - step, yMax = Math.ceil(hi / step) * step + step;
  return { xMin, xMax, yMin, yMax, ...(step !== 1 ? { yStep: step } : {}), yLabelEvery: step === 1 ? (yMax - yMin > 12 ? 2 : 1) : step };
}

/** coord-Inhalt mit Graphen; ohne Koordinatenanzeige, gemeinsames Fenster */
export function graphs(win: Win & { yLabelEvery?: number }, list: { fn: string; label?: string; color?: "accent" | "coral" | "muted"; dashed?: boolean; domain?: [number, number] }[], extra: Record<string, unknown> = {}): Content {
  return { t: "coord", ...win, graphs: list, ...extra } as Content;
}

/** Grafik-Kärtchen mit genau einem Graphen, gleiches Fenster für alle */
export const graphCard = (fn: string, win: Win & { yLabelEvery?: number }): Content => ({ t: "coord", ...win, graphs: [{ fn }] }) as Content;

/** Mindestens an 2 Stellen um ≥ 1 verschieden (Werte außerhalb des Fensters gelten als abgeschnitten) */
export function distinctOnGrid(fns: ((x: number) => number)[], xs: number[], yLo: number, yHi: number): boolean {
  const cl = (v: number) => Math.max(yLo, Math.min(yHi, v));
  for (let i = 0; i < fns.length; i++) for (let j = i + 1; j < fns.length; j++) {
    const diff = xs.filter((x) => Math.abs(cl(fns[i](x)) - cl(fns[j](x))) >= 1).length;
    if (diff < 2) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Terme mit 1/x: p(x) + c/x

export interface Lau { p: Poly; c: number }
export const lauAt = (l: Lau, x: number) => r6(at(l.p, x) + l.c / x);
export function lauTex(l: Lau): string {
  const hasP = trim(l.p).some((v) => v !== 0);
  const frac = `\\frac{${Math.abs(l.c) === 1 ? "1" : fmt(Math.abs(l.c))}}{x}`;
  if (!l.c) return pT(l.p);
  if (!hasP) return (l.c < 0 ? "-" : "") + frac;
  return pT(l.p) + (l.c < 0 ? "-" : "+") + frac;
}
export function lauInput(l: Lau): string {
  const hasP = trim(l.p).some((v) => v !== 0);
  const frac = `${fmt(Math.abs(l.c))}/x`;
  if (!l.c) return pI(l.p);
  if (!hasP) return (l.c < 0 ? "−" : "") + frac;
  return pI(l.p) + (l.c < 0 ? "−" : "+") + frac;
}
export function lauText(l: Lau): string {
  const hasP = trim(l.p).some((v) => v !== 0);
  const frac = `${fmt(Math.abs(l.c))}/x`;
  if (!l.c) return polyText(l.p);
  if (!hasP) return (l.c < 0 ? "−" : "") + frac;
  return polyText(l.p) + (l.c < 0 ? " − " : " + ") + frac;
}

// ---------------------------------------------------------------------------
// Lücken

export const nf = (answer: number, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap => num(answer, { mistakes, ...extra });
export const nfU = (answer: number, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap => num(answer, { mistakes, ...extra });
export const plus = (a: number) => (a >= 0 ? "+" : "−");
