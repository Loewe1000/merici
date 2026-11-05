// Helfer für Klasse 9, Kapitel 3 (Quadratische Funktionen): Parabeln in Scheitelpunktform, allgemeiner und
// faktorisierter Form – Anzeige als Formel (TeX) und als Text, Vorschriften für coord.graphs, Parabel ziehen,
// Grafik-Kärtchen, Koeffizientenfelder, quadratische Regression (kleinste Quadrate wie die GeoGebra-Regression, Typ Polynom Grad 2).
// Auch für die Blöcke 3.6–3.9 (k9-k3b-quadgl.ts) gedacht – nur importieren, Änderungen nur hier.

import { texNum } from "@schule/luecken/src/content/math";
import { equivalentTerms, parseTerm, type TermNode } from "@schule/luecken/src/content/term";
import type { Content, CurveGap, Mistake, NumberGap, Rng, SelectGap, TermGap } from "../types";
import { coin, fmt, num, pick, r6, randInt, retry } from "./util-k8-k4";

export {
  add, card, choice, coin, coord, type Coord, div, dq, type Draft, fmt, fmtP, gcd, isDec, isInt, LETTERS, mathOf, mk, mul, NAMES, neg, num, nz,
  pick, places, Q, randInt, retry, r6, sample, sel, shuffle, step, sub, text, val, type Win, wl,
} from "./util-k8-k4";

// ---------------------------------------------------------------------------
// Parabeln

/** Scheitelpunktform y = a(x − d)² + e */
export interface Par { a: number; d: number; e: number }
export const par = (a: number, d = 0, e = 0): Par => ({ a, d, e });
export const pVal = (p: Par, x: number) => r6(p.a * (x - p.d) ** 2 + p.e);
/** allgemeine Form y = A x² + B x + C */
export interface Gen { A: number; B: number; C: number }
export const toGen = (p: Par): Gen => ({ A: r6(p.a), B: r6(-2 * p.a * p.d) + 0, C: r6(p.a * p.d * p.d + p.e) + 0 });
export const fromGen = (g: Gen): Par => { const d = r6(-g.B / (2 * g.A)) + 0; return { a: g.A, d, e: r6(g.C - g.A * d * d) + 0 }; };
/** Nullstellen (aufsteigend); [] = keine */
export function zerosOf(p: Par): number[] {
  const q = -p.e / p.a;
  if (Math.abs(q) < 1e-12) return [p.d];
  if (q < 0) return [];
  const s = Math.sqrt(q);
  return [r6(p.d - s), r6(p.d + s)];
}

/** Vorschrift für coord.graphs / cards */
export const pFn = (p: Par) => `${r6(p.a)}*(x-(${r6(p.d)}))^2+(${r6(p.e)})`;
export const genFn = (g: Gen) => `${r6(g.A)}*x^2+(${r6(g.B)})*x+(${r6(g.C)})`;

// ---------------------------------------------------------------------------
// Schreibweisen (TeX für Formeln, Text für Anweisungen/Auswahl)

/** Faktor vor einem Term: 1 → "", −1 → "-", 0,5 → "0{,}5" */
const coefT = (a: number) => (a === 1 ? "" : a === -1 ? "-" : texNum(a));
const coefP = (a: number) => (a === 1 ? "" : a === -1 ? "−" : fmt(a));
/** (x − d) bzw. x */
const shiftT = (d: number, v = "x") => (d === 0 ? v : `(${v} ${d > 0 ? "-" : "+"} ${texNum(Math.abs(d))})`);
const shiftP = (d: number, v = "x") => (d === 0 ? v : `(${v} ${d > 0 ? "−" : "+"} ${fmt(Math.abs(d))})`);
const constT = (e: number, first: boolean) => (e === 0 ? "" : first ? texNum(e) : ` ${e > 0 ? "+" : "-"} ${texNum(Math.abs(e))}`);
const constP = (e: number, first: boolean) => (e === 0 ? "" : first ? fmt(e) : ` ${e > 0 ? "+" : "−"} ${fmt(Math.abs(e))}`);

/** rechte Seite a(x − d)² + e als TeX */
export const vertexRhsTex = (p: Par, v = "x") => (p.a === 0 ? texNum(p.e) : `${coefT(p.a)}${shiftT(p.d, v)}^2${constT(p.e, false)}`);
export const vertexRhsText = (p: Par, v = "x") => (p.a === 0 ? fmt(p.e) : `${coefP(p.a)}${shiftP(p.d, v)}²${constP(p.e, false)}`);
export const vertexTex = (p: Par, lhs = "f(x)") => `${lhs} = ${vertexRhsTex(p)}`;
export const vertexText = (p: Par, lhs = "f(x)") => `${lhs} = ${vertexRhsText(p)}`;

/** a x² + b x + c als TeX (Glieder mit 0 fallen weg) */
export function genRhsTex(g: Gen, v = "x"): string {
  const parts: string[] = [];
  const push = (c: number, body: string) => {
    if (c === 0) return;
    const abs = Math.abs(c);
    const s = body ? (abs === 1 ? body : `${texNum(abs)}${body}`) : texNum(abs);
    parts.push(parts.length ? `${c < 0 ? "-" : "+"} ${s}` : `${c < 0 ? "-" : ""}${s}`);
  };
  push(g.A, `${v}^2`); push(g.B, v); push(g.C, "");
  return parts.length ? parts.join(" ") : "0";
}
export function genRhsText(g: Gen, v = "x"): string {
  const parts: string[] = [];
  const push = (c: number, body: string) => {
    if (c === 0) return;
    const abs = Math.abs(c);
    const s = body ? (abs === 1 ? body : `${fmt(abs)}${body}`) : fmt(abs);
    parts.push(parts.length ? `${c < 0 ? "−" : "+"} ${s}` : `${c < 0 ? "−" : ""}${s}`);
  };
  push(g.A, `${v}²`); push(g.B, v); push(g.C, "");
  return parts.length ? parts.join(" ") : "0";
}
export const genTex = (g: Gen, lhs = "f(x)") => `${lhs} = ${genRhsTex(g)}`;
export const genText = (g: Gen, lhs = "f(x)") => `${lhs} = ${genRhsText(g)}`;

/** Nullstelle 0 zuerst (a · x(x − 3) statt a(x − 3)x) */
const zeroFirst = (x1: number, x2: number): [number, number] => (x2 === 0 && x1 !== 0 ? [0, x1] : [x1, x2]);
/** faktorisierte Form a(x − x₁)(x − x₂); x₁ = 0 → „x“ */
export const factRhsTex = (a: number, u: number, v: number) => factRhsTex0(a, ...zeroFirst(u, v));
export const factRhsText = (a: number, u: number, v: number) => factRhsText0(a, ...zeroFirst(u, v));
const factRhsTex0 = (a: number, x1: number, x2: number) => (x1 === x2 ? `${coefT(a)}${shiftT(x1)}^2` : `${coefT(a)}${shiftT(x1)}${x2 === 0 && x1 !== 0 ? "x" : shiftT(x2)}`);
const factRhsText0 = (a: number, x1: number, x2: number) => (x1 === x2 ? `${coefP(a)}${shiftP(x1)}²` : `${coefP(a)}${shiftP(x1)}${x2 === 0 && x1 !== 0 ? "x" : shiftP(x2)}`);
/** a(x − x₁)(x − x₂) in Tipp-Schreibweise für TermGap.answer */
export const factAnswer = (a: number, u: number, v: number) => {
  const [x1, x2] = zeroFirst(u, v);
  const f = (z: number) => (z === 0 ? "x" : `(x${z > 0 ? "-" : "+"}${String(Math.abs(z))})`);
  const lead = a === 1 ? "" : a === -1 ? "-" : String(a);
  return x1 === x2 ? `${lead}${f(x1) === "x" ? "x^2" : f(x1) + "^2"}` : `${lead}${f(x1)}${f(x2)}`;
};
/** a(x − d)² + e in Tipp-Schreibweise */
export const vertexAnswer = (p: Par) => {
  const lead = p.a === 1 ? "" : p.a === -1 ? "-" : String(p.a);
  const sq = p.d === 0 ? "x^2" : `(x${p.d > 0 ? "-" : "+"}${String(Math.abs(p.d))})^2`;
  return `${lead}${sq}${p.e === 0 ? "" : (p.e > 0 ? "+" : "-") + String(Math.abs(p.e))}`;
};
export const genAnswer = (g: Gen) => {
  let s = "";
  const add = (c: number, body: string) => { if (c === 0) return; const abs = Math.abs(c); s += (c < 0 ? "-" : s ? "+" : "") + (body && abs === 1 ? "" : String(abs)) + body; };
  add(g.A, "x^2"); add(g.B, "x"); add(g.C, "");
  return s || "0";
};

/** Punkt als Text: P(2 | −3) */
export const ptT = (name: string, x: number, y: number) => `${name}(${fmt(x)} | ${fmt(y)})`;

// ---------------------------------------------------------------------------
// Lücken

/** Termlücke (Standard: Variable x, Taste ²); Fehler-Terme, die zur Lösung gleichwertig sind, fallen weg */
export function termGap(answer: string, extra: Partial<TermGap> = {}): TermGap {
  const gap: TermGap = { gap: "term", answer, vars: ["x"], ...extra };
  if (extra.mistakes) {
    const sol = parseTerm(answer);
    const seen: TermNode[] = [];
    gap.mistakes = extra.mistakes.filter((m) => {
      const t = parseTerm(m.term);
      if (!t.ok || !sol.ok || equivalentTerms(t.node, sol.node) || seen.some((n) => equivalentTerms(n, t.node))) return false;
      seen.push(t.node);
      return true;
    });
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  return gap;
}
/** Zahlfeld mit Fehlerwerten */
export const nf = (answer: number, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap => num(answer, { mistakes, ...extra });
/** Vorzeichen-Auswahl „+ / −“ */
export const signSel = (positive: boolean, mistakeMsg?: string, why?: string): SelectGap => {
  const answer = positive ? 0 : 1;
  const base: SelectGap = { gap: "select", options: ["+", "−"], answer };
  if (mistakeMsg) base.mistakes = [{ option: 1 - answer, message: mistakeMsg, ...(why ? { why } : {}) }];
  return base;
};

/** Parabel ziehen */
export function drawPar(p: Par, label?: string, extra: Partial<Extract<CurveGap, { kind: "parabola" }>> = {}): CurveGap {
  // Anfasser der Musterlösung: S(d | e) und P(d + 1 | e + a) – y-Raster so fein, dass P darauf liegt
  const snapY = extra.snapY ?? (Number.isInteger(p.a) && Number.isInteger(p.e) ? undefined : [1, 0.5, 0.25].find((s) => Math.abs((p.e + p.a) / s - Math.round((p.e + p.a) / s)) < 1e-9 && Math.abs(p.e / s - Math.round(p.e / s)) < 1e-9));
  return { gap: "curve", kind: "parabola", answer: { a: p.a, d: p.d, e: p.e }, ...(label ? { label } : {}), ...(snapY && snapY !== 1 ? { snapY } : {}), ...extra };
}

// ---------------------------------------------------------------------------
// Koordinatensystem

export type CoordC = Extract<Content, { t: "coord" }>;
/** Fenster, in dem die Parabel mit Scheitel gut zu sehen ist (ganze Zahlen, höchstens 40 Kästchen) */
export function parWindow(p: Par, half = 5, span = 10): { xMin: number; xMax: number; yMin: number; yMax: number } {
  const xMin = Math.floor(p.d) - half, xMax = Math.ceil(p.d) + half;
  const e = Math.round(p.e);
  const [yMin, yMax] = p.a > 0 ? [Math.min(-2, e - 2), Math.max(e - 2 + span, 3)] : [Math.min(e + 2 - span, -3), Math.max(2, e + 2)];
  return { xMin, xMax, yMin, yMax };
}
/** Kärtchen mit Parabel(n) */
export const parCard = (ps: Par[], w = { xMin: -4, xMax: 4, yMin: -4, yMax: 4 }): CoordC => ({ t: "coord", ...w, graphs: ps.map((p) => ({ fn: pFn(p) })) });

// ---------------------------------------------------------------------------
// Zufall

/** Streckfaktoren nach Art */
export const A_INT = [2, 3, -2, -3, -1];
export const A_HALF = [0.5, -0.5, 1.5, -1.5, 2, -2];
export const nzInt = (rng: Rng, lo: number, hi: number) => retry(() => { const v = randInt(rng, lo, hi); return v !== 0 ? v : null; });
export const signed = (rng: Rng, v: number) => (coin(rng) ? v : -v);
export const pickPar = (rng: Rng, as: number[], ds: number[], es: number[]): Par => par(pick(rng, as), pick(rng, ds), pick(rng, es));

// ---------------------------------------------------------------------------
// Quadratische Regression (kleinste Quadrate, wie die GeoGebra-Regression, Typ Polynom Grad 2)

function solve3(M: number[][], v: number[]): number[] {
  const A = M.map((row, i) => [...row, v[i]]);
  for (let c = 0; c < 3; c++) {
    let p = c;
    for (let r = c + 1; r < 3; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < 3; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let k = c; k < 4; k++) A[r][k] -= f * A[c][k];
    }
  }
  return [A[0][3] / A[0][0], A[1][3] / A[1][1], A[2][3] / A[2][2]];
}
/** a, b, c der Ausgleichsparabel a x² + b x + c */
export function quadFit(xs: number[], ys: number[]): { a: number; b: number; c: number } {
  const s = (k: number) => xs.reduce((acc, x) => acc + x ** k, 0);
  const t = (k: number) => xs.reduce((acc, x, i) => acc + x ** k * ys[i], 0);
  const [a, b, c] = solve3([[s(4), s(3), s(2)], [s(3), s(2), s(1)], [s(2), s(1), xs.length]], [t(2), t(1), t(0)]);
  return { a, b, c };
}
/** Summe der Abweichungsquadrate */
export const sse = (f: (x: number) => number, xs: number[], ys: number[]) => xs.reduce((acc, x, i) => acc + (f(x) - ys[i]) ** 2, 0);
