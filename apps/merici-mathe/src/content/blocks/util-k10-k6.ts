// Helfer für Klasse 10, Kapitel 6 (Periodische Vorgänge): Winkel im Grad- und Bogenmaß, π-Vielfache als Formel und als
// Bruch-Gruppe („☐/☐ π“), allgemeine Sinusfunktionen a · sin(b(x − c)) + d als Formel, Vorschrift und gezogene Kurve,
// Koordinatensysteme mit Grad- bzw. π-Achse. Zufall und Grundbausteine kommen aus util-k8-k4 / util-k1a.

import { texNum } from "@schule/luecken/src/content/math";
import type { Content, CurveGap, Inline, MathContent, Mistake, NumberGap, Pt, Rng, Step } from "../types";
import { gcd, Q } from "./util-f7-k3b";
import { fmt, mathOf, num, type Coord, type Piece } from "./util-k8-k4";
import { shuffle } from "./util-k1a";

export { coin, fmt, mathOf, mk, num, r6, retry, sel, step, text, wl, LETTERS, type Coord, type Draft, type Piece } from "./util-k8-k4";
export { pick, randInt, sample, shuffle } from "./util-k1a";
export { gcd, Q } from "./util-f7-k3b";

// ---------------------------------------------------------------------------
// Zahlen und Winkel

/** auf 9 Stellen bereinigt (keine Artefakte wie 0,49999999) */
export const clean = (v: number) => Math.round(v * 1e9) / 1e9 + 0;
export const rad = (deg: number) => (deg * Math.PI) / 180;
export const sinD = (deg: number) => clean(Math.sin(rad(deg)));
export const cosD = (deg: number) => clean(Math.cos(rad(deg)));
/** Winkel als Text: „150°“, „−90°“ */
export const deg = (v: number) => `${fmt(v)}°`;
/** Winkel als TeX: 150^\circ */
export const degTex = (v: number) => `${texNum(v)}^\\circ`;
/** kaufmännisch runden auf k Stellen */
export const roundTo = (v: number, k: number) => { const f = 10 ** k; return Math.round((v + Math.sign(v) * 1e-12) * f) / f + 0; };
/** Zahl mit fester Stellenzahl als Text (deutsch) */
export const fixed = (v: number, k: number) => { const r = roundTo(v, k); return (r < 0 ? "−" : "") + Math.abs(r).toFixed(Math.max(0, k)).replace(".", ","); };
/** Winkel auf [0, 360) */
export const norm360 = (a: number) => ((a % 360) + 360) % 360;

// ---------------------------------------------------------------------------
// π-Vielfache: (n/d) · π

export interface PiQ { n: number; d: number }
export const piq = (n: number, d = 1): PiQ => { const q = Q(n, d); return { n: q.n, d: q.d }; };
export const piVal = (p: PiQ) => (p.n / p.d) * Math.PI;
export const piAdd = (p: PiQ, r: PiQ): PiQ => piq(p.n * r.d + r.n * p.d, p.d * r.d);
export const piNeg = (p: PiQ): PiQ => piq(-p.n, p.d);
export const piMul = (p: PiQ, k: number, l = 1): PiQ => piq(p.n * k, p.d * l);
/** Gradzahl → π-Vielfaches */
export const degToPi = (deg: number): PiQ => piq(deg, 180);
export const piToDeg = (p: PiQ) => clean((p.n * 180) / p.d);

/** TeX: 0, \pi, -\pi, 2\pi, \frac{\pi}{2}, -\frac{5\pi}{6} */
export function piTex(p: PiQ): string {
  if (p.n === 0) return "0";
  const sign = p.n < 0 ? "-" : "";
  const n = Math.abs(p.n);
  if (p.d === 1) return `${sign}${n === 1 ? "" : n}\\pi`;
  return `${sign}\\frac{${n === 1 ? "" : n}\\pi}{${p.d}}`;
}
/** als Text mit Formel: „$\frac{\pi}{2}$“ */
export const piStr = (p: PiQ) => `$${piTex(p)}$`;
/** schlichter Text ohne Formel (Kärtchen, Lösungsweg): 5π/6, −π/2, 2π */
export function piPlain(p: PiQ): string {
  if (p.n === 0) return "0";
  const sign = p.n < 0 ? "−" : "";
  const n = Math.abs(p.n);
  const top = `${n === 1 ? "" : n}π`;
  return p.d === 1 ? sign + top : `${sign}${top}/${p.d}`;
}

/** Stücke für mathOf: π-Vielfaches als Bruch-Gruppe „☐/☐ π“ (gemeinsam nach dem Wert geprüft, Kürzen = Anmerkung) */
export const piPieces = (p: PiQ): Piece[] => [{ frac: Q(p.n, p.d) }, "\\,\\pi"];
/** fertige Formel „lhs = ☐/☐ π“ */
export const piField = (lhs: string, p: PiQ, rhsTail = ""): MathContent => mathOf([lhs ? `${lhs} = ` : "", ...piPieces(p), rhsTail]);

// ---------------------------------------------------------------------------
// Sinusfunktionen a · sin(b(x − c)) + d

/** c als Zahl oder als π-Vielfaches (für TeX) */
export interface SinP { a: number; b: number; c: number; d: number; cPi?: PiQ; bPi?: PiQ; fn?: "sin" | "cos" }

const js = (v: number) => (Math.abs(v) < 1e-12 ? "0" : String(clean(v)));
/** Vorschrift für coord.graphs (Punkt-Dezimalzahlen) */
export const sinFn = (p: SinP) => `${js(p.a)}*${p.fn ?? "sin"}(${js(p.b)}*(x-(${js(p.c)})))+(${js(p.d)})`;
export const sinAt = (p: SinP, x: number) => p.a * (p.fn === "cos" ? Math.cos : Math.sin)(p.b * (x - p.c)) + p.d;

/** Zahl als TeX, Brüche mit kleinem Nenner als \frac */
export function numTex(v: number): string {
  for (const q of [2, 3, 4, 5, 6, 8]) {
    const n = Math.round(v * q);
    if (Math.abs(v * q - n) < 1e-9 && Math.abs(v - Math.round(v)) > 1e-9 && gcd(Math.abs(n), q) === 1 && !isFiniteDecimal(q)) return `${n < 0 ? "-" : ""}\\frac{${Math.abs(n)}}{${q}}`;
  }
  return texNum(clean(v));
}
const isFiniteDecimal = (q: number) => q === 2 || q === 4 || q === 5 || q === 8;

/**
 * TeX der rechten Seite: 2\sin\left(3\left(x - \frac{\pi}{4}\right)\right) + 1. v = Variable. c/b mit π, wenn cPi/bPi gesetzt.
 * form "expanded" = Argument ausmultipliziert: sin(2x − π)
 */
export function sinTex(p: SinP, v = "x", form: "factored" | "expanded" = "factored"): string {
  const f = p.fn === "cos" ? "\\cos" : "\\sin";
  const aT = p.a === 1 ? "" : p.a === -1 ? "-" : `${numTex(p.a)} \\cdot `;
  const bT = p.bPi ? (p.bPi.n === 0 ? "0" : piTex(p.bPi)) : p.b === 1 ? "" : numTex(p.b);
  const bJoin = p.bPi ? `${bT} ` : bT;
  let arg: string;
  const cIsZero = p.cPi ? p.cPi.n === 0 : Math.abs(p.c) < 1e-12;
  if (cIsZero) arg = `${bJoin}${v}`;
  else if (form === "expanded" && p.cPi && !p.bPi) {
    const bc = piMul(p.cPi, Math.round(p.b * 1000), 1000); // b · c als π-Vielfaches
    arg = `${bJoin}${v} ${bc.n > 0 ? "-" : "+"} ${piTex(piq(Math.abs(bc.n), bc.d))}`;
  } else {
    const cAbs = p.cPi ? piTex(piq(Math.abs(p.cPi.n), p.cPi.d)) : numTex(Math.abs(p.c));
    const sign = (p.cPi ? p.cPi.n : p.c) > 0 ? "-" : "+";
    const inner = `${v} ${sign} ${cAbs}`;
    arg = bT === "" ? inner : `${bJoin}\\left(${inner}\\right)`;
  }
  const dT = Math.abs(p.d) < 1e-12 ? "" : ` ${p.d > 0 ? "+" : "-"} ${numTex(Math.abs(p.d))}`;
  return `${aT}${f}\\left(${arg}\\right)${dT}`;
}

/** a < 0 → a > 0 durch Verschieben um eine halbe Periode (gleiche Kurve) */
export function sinPositive(p: SinP): SinP {
  if (p.a >= 0) return p;
  return { ...p, a: -p.a, c: p.c + Math.PI / p.b, cPi: undefined };
}

/** Sinuskurve zum Ziehen (Anfasser H = Hochpunkt, N = Mittellinie steigend) */
export function drawSin(p: SinP, label?: string, extra: Partial<Extract<CurveGap, { kind: "sin" }>> = {}): CurveGap {
  const q = sinPositive(p);
  return { gap: "curve", kind: "sin", answer: { a: clean(q.a), b: q.b, d: q.c, e: q.d }, ...(label ? { label } : {}), ...extra };
}

// ---------------------------------------------------------------------------
// Koordinatensysteme

/** Fenster mit π-Achse: x von from·π/den bis to·π/den, Schritt π/den */
export function piCoord(from: number, to: number, den: number, yMin: number, yMax: number, yStep = 1, extra: Partial<Coord> = {}): Coord {
  const s = Math.PI / den;
  return { t: "coord", xMin: from * s, xMax: to * s, xStep: s, xPi: den, yMin, yMax, yStep, ...extra };
}

/** Fenster mit Grad-Achse */
export function degCoord(xMin: number, xMax: number, xStep: number, labelEvery: number, yMin: number, yMax: number, yStep: number, extra: Partial<Coord> = {}): Coord {
  return { t: "coord", xMin, xMax, xStep, xLabelEvery: labelEvery, yMin, yMax, yStep, yLabelEvery: yStep >= 0.5 ? yStep : 0.5, xLabel: "α in °", yLabel: "y", ...extra };
}

/** Vorschrift in Grad: sin(x · π/180) */
export const degFn = (fn: "sin" | "cos", a = 1, d = 0) => `${a}*${fn}(x*pi/180)+(${d})`;

/** periodischer Linienzug: eine Periode (Punkte von x0 bis x0 + p) wiederholt im Bereich [from, to] */
export function repeatPeriod(period: Pt[], p: number, from: number, to: number): Pt[] {
  const out: Pt[] = [];
  const x0 = period[0][0];
  const kMin = Math.floor((from - x0) / p) - 1, kMax = Math.ceil((to - x0) / p) + 1;
  for (let k = kMin; k <= kMax; k++) for (let i = 0; i < period.length - (k < kMax ? 1 : 0); i++) {
    const x = clean(period[i][0] + k * p);
    out.push([x, period[i][1]]);
  }
  return clip(out, from, to);
}

/** Linienzug auf [from, to] zuschneiden (Randpunkte interpoliert) */
export function clip(points: Pt[], from: number, to: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    if (x >= from - 1e-9 && x <= to + 1e-9) { out.push([clean(x), y]); continue; }
    const prev = points[i - 1], next = points[i + 1];
    if (x < from && next && next[0] > from) out.push([from, clean(y + ((next[1] - y) * (from - x)) / (next[0] - x))]);
    if (x > to && prev && prev[0] < to) out.push([to, clean(prev[1] + ((y - prev[1]) * (to - prev[0])) / (x - prev[0]))]);
  }
  return out.filter((p, i) => i === 0 || Math.abs(p[0] - out[i - 1][0]) > 1e-9 || p[1] !== out[i - 1][1]);
}

/** Wert eines Linienzugs bei x (lineare Interpolation) */
export function polyAt(points: Pt[], x: number): number {
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1], [x1, y1] = points[i];
    if (x >= x0 - 1e-9 && x <= x1 + 1e-9) return x1 === x0 ? y1 : clean(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0));
  }
  return NaN;
}

// ---------------------------------------------------------------------------
// Auswahl

/** Mehrfachauswahl: Optionen gemischt, richtige als answer, Meldungen je Option (bei richtigen: wenn vergessen) */
export function multiChoice(rng: Rng, items: { text: string; ok: boolean; msg?: string }[]): Extract<Content, { t: "choice" }> {
  const order = shuffle(rng, items);
  const answer = order.map((it, i) => (it.ok ? i : -1)).filter((i) => i >= 0);
  const mistakes = order.map((it, i) => (it.msg ? { option: i, message: it.msg } : null)).filter((x): x is { option: number; message: string } => !!x);
  return { t: "choice", options: order.map((it) => it.text), answer, multiple: true, ...(mistakes.length ? { mistakes } : {}) };
}

/** Einfachauswahl mit festen Optionen (Reihenfolge bleibt), Meldungen je falscher Option */
export function fixedChoice(options: string[], answer: number, msgs: (string | undefined)[] = []): Extract<Content, { t: "choice" }> {
  const mistakes = msgs.map((m, i) => (m && i !== answer ? { option: i, message: m } : null)).filter((x): x is { option: number; message: string } => !!x);
  return { t: "choice", options, answer: [answer], ...(mistakes.length ? { mistakes } : {}) };
}

/** Einfachauswahl gemischt */
export function shuffledChoice(rng: Rng, correct: string, wrong: { text: string; msg?: string }[]): Extract<Content, { t: "choice" }> {
  const all = shuffle(rng, [{ text: correct, msg: undefined as string | undefined }, ...wrong]);
  const mistakes = all.map((it, i) => (it.msg && it.text !== correct ? { option: i, message: it.msg } : null)).filter((x): x is { option: number; message: string } => !!x);
  return { t: "choice", options: all.map((it) => it.text), answer: [all.findIndex((it) => it.text === correct)], ...(mistakes.length ? { mistakes } : {}) };
}

// ---------------------------------------------------------------------------
// Lücken

/** Zahlfeld mit Toleranz (Ablesen), Minus- und Komma-Taste */
export function readGap(answer: number, tolerance: number, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap {
  // Fehlerwerte werden nur exakt erkannt: abgelesene Eingaben sind gerundet, also die üblichen Rundungen mit aufnehmen.
  const all: Mistake[] = [];
  const add = (m: Mistake) => { if (Math.abs(m.value - answer) > tolerance + 1e-9 && !all.some((x) => Math.abs(x.value - m.value) < 1e-9)) all.push(m); };
  const variants = (m: Mistake) => { add(m); add({ ...m, value: roundTo(m.value, 2) }); add({ ...m, value: roundTo(m.value, 1) }); };
  mistakes.forEach(variants);
  if (Math.abs(answer) > 2 * tolerance + 1e-9 && extra.signed !== false) variants({ value: -answer, message: "Achte auf das Vorzeichen.", code: "vorzeichen" });
  return num(answer, { tolerance, mistakes: all, ...extra });
}

/** Zahlfeld mit Rundungsvorgabe (answer ungerundet) */
export const roundGap = (answer: number, round: number, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap =>
  num(answer, { round, mistakes: mistakes.filter((m) => Math.abs(roundTo(m.value, round) - roundTo(answer, round)) > 1e-9 && Math.abs(roundTo(m.value, round)) > 1e-9).map((m) => ({ ...m, value: roundTo(m.value, round) })), ...extra });

/** Bruch n/m zu einer Zahl (Nenner ≤ 12) */
export function fracOf(v: number): [number, number] {
  for (let m = 1; m <= 12; m++) { const n = Math.round(v * m); if (Math.abs(v * m - n) < 1e-9) return [n, m]; }
  return [Math.round(v * 1000), 1000];
}
/** Zahl als Text, Brüche mit kleinem Nenner als „2/3“ */
export const fracText = (v: number) => { const [n, m] = fracOf(v); return m === 1 || [2, 4, 5, 8, 10].includes(m) ? fmt(clean(v)) : `${n < 0 ? "−" : ""}${Math.abs(n)}/${m}`; };

export const ROUND_WORD: Record<number, string> = { 0: "auf ganze Zahlen", 1: "auf Zehntel", 2: "auf Hundertstel", 3: "auf Tausendstel" };

export type Inl = Inline;
export type St = Step;
