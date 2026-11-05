// Helfer für Klasse 8 · Kapitel 5 (Lineare Gleichungssysteme): Gleichungen ax + by = c exakt als Brüche (Q aus
// util-f7-k3b), Anzeige als TeX (echte Brüche), Lösen, Lösungsmengen-Feld für Zahlenpaare, kleine Koordinatensysteme.

import type { Content, NumberGap, Pt, SolutionSet } from "../types";
import {
  add, div, eq, isInt, mo, mul, neg, num as baseNum, polyTex, pt, Q, sub, tg, val, type Poly,
} from "./util-f7-k7";

export * from "./util-f7-k7";

// ---------------------------------------------------------------------------
// Gleichungen

/** a·x + b·y = c */
export interface Lin { a: Q; b: Q; c: Q }
/** y = m·x + n */
export interface YForm { m: Q; n: Q }

export const toQ = (v: number | Q): Q => (typeof v === "number" ? (Number.isInteger(v) ? Q(v) : Q(Math.round(v * 10000), 10000)) : v);
export const lin = (a: number | Q, b: number | Q, c: number | Q): Lin => ({ a: toQ(a), b: toQ(b), c: toQ(c) });
export const yf = (m: number | Q, n: number | Q): YForm => ({ m: toQ(m), n: toQ(n) });

/** y = mx + n als ax + by = c (−mx + y = n) */
export const linOfY = (f: YForm): Lin => ({ a: neg(f.m), b: Q(1), c: f.n });
/** ax + by = c als y = mx + n (b ≠ 0) */
export const yOfLin = (e: Lin): YForm => ({ m: div(neg(e.a), e.b), n: div(e.c, e.b) });
export const scaleLin = (e: Lin, k: number | Q): Lin => { const f = toQ(k); return { a: mul(e.a, f), b: mul(e.b, f), c: mul(e.c, f) }; };
export const addLin = (e: Lin, f: Lin): Lin => ({ a: add(e.a, f.a), b: add(e.b, f.b), c: add(e.c, f.c) });
export const subLin = (e: Lin, f: Lin): Lin => ({ a: sub(e.a, f.a), b: sub(e.b, f.b), c: sub(e.c, f.c) });

export const lhsOf = (e: Lin, x: Q, y: Q): Q => add(mul(e.a, x), mul(e.b, y));
export const holds = (e: Lin, x: Q, y: Q): boolean => eq(lhsOf(e, x, y), e.c);

/** Lösung eines 2×2-Systems: Zahlenpaar, "none" (parallel) oder "all" (identisch) */
export function solve(e1: Lin, e2: Lin): [Q, Q] | "none" | "all" {
  const det = sub(mul(e1.a, e2.b), mul(e2.a, e1.b));
  if (det.n !== 0) {
    const x = div(sub(mul(e1.c, e2.b), mul(e2.c, e1.b)), det);
    const y = div(sub(mul(e1.a, e2.c), mul(e2.a, e1.c)), det);
    return [x, y];
  }
  const same = eq(mul(e1.a, e2.c), mul(e2.a, e1.c)) && eq(mul(e1.b, e2.c), mul(e2.b, e1.c));
  return same ? "all" : "none";
}

// ---------------------------------------------------------------------------
// Anzeige (TeX)

export type Sty = "dec" | "frac";

/** Zahl als TeX: −3, \frac{1}{2}, 0{,}5 */
export const qTex = (v: Q, sty: Sty = "frac") => polyTex([mo(v)], sty);
/** negative Zahlen in Klammern */
export const parTex = (v: Q, sty: Sty = "frac") => (v.n < 0 ? `(${qTex(v, sty)})` : qTex(v, sty));
/** Poly als TeX (0 bei leer) */
export const pTex = (p: Poly, sty: Sty = "frac") => polyTex(p, sty);

export const lhsPoly = (e: Lin, order: "xy" | "yx" = "xy"): Poly => (order === "xy" ? [mo(e.a, "x"), mo(e.b, "y")] : [mo(e.b, "y"), mo(e.a, "x")]);
export const lhsTex = (e: Lin, sty: Sty = "frac", order: "xy" | "yx" = "xy") => polyTex(lhsPoly(e, order), sty);
export const linTex = (e: Lin, sty: Sty = "frac", order: "xy" | "yx" = "xy") => `${lhsTex(e, sty, order)} = ${qTex(e.c, sty)}`;
export const yPoly = (f: YForm): Poly => [mo(f.m, "x"), mo(f.n)];
export const yTex = (f: YForm, sty: Sty = "frac") => `y = ${polyTex(yPoly(f), sty)}`;
/** rechte Seite von y = … als TeX */
export const yRhsTex = (f: YForm, sty: Sty = "frac") => polyTex(yPoly(f), sty);

/** Zahlenpaar (x | y) als TeX */
export const pairTex = (x: Q, y: Q, sty: Sty = "frac") => `(${qTex(x, sty)} \\mid ${qTex(y, sty)})`;
/** $…$ für Texte */
export const $ = (tex: string) => `$${tex}$`;

/** Einsetzen: „2 · 3 + 4 · (−1)“ für die linke Seite von e mit x, y (Reihenfolge wie angezeigt) */
export function substTex(e: Lin, x: Q, y: Q, sty: Sty = "frac", order: "xy" | "yx" = "xy"): string {
  const terms: [Q, Q][] = order === "xy" ? [[e.a, x], [e.b, y]] : [[e.b, y], [e.a, x]];
  const list = terms.filter(([c]) => c.n !== 0);
  return list.map(([c, v], i) => {
    const absC = Q(Math.abs(c.n), c.d);
    const one = absC.n === 1 && absC.d === 1;
    const body = one ? parTex(v, sty) : `${qTex(absC, sty)} \\cdot ${parTex(v, sty)}`;
    if (i === 0) return (c.n < 0 ? "-" : "") + body;
    return (c.n < 0 ? " - " : " + ") + body;
  }).join("");
}

/** Term-Antwort (Tipp-Schreibweise) */
export const pAns = (p: Poly) => pt(p);

/** Termlücke mit den Tasten x und y (verrät nicht, welche Variable vorkommt) */
export function tgxy(p: Poly, mistakes: { term: string; message: string }[] = [], fraction?: boolean, form?: "combined") {
  const frac = fraction ?? p.some((t) => !isInt(t.c));
  return tg(pt(p), { vars: ["x", "y"], ...(frac ? { fraction: true } : {}), ...(form ? { form } : {}), mistakes, width: 8 });
}

// ---------------------------------------------------------------------------
// Lücken

/** Zahlenlücke: immer mit Minus-Taste und gleicher Breite (verrät weder Vorzeichen noch Stellen) */
export const nn = (answer: number | Q, extra: Partial<NumberGap> = {}): NumberGap =>
  baseNum(typeof answer === "number" ? answer : val(answer), { signed: true, width: 3, ...(typeof answer !== "number" && !isInt(answer) ? { decimal: true } : {}), ...extra });

/**
 * Lösungsmenge für Zahlenpaare – im ganzen Kapitel gleich: ein Paarfeld, Knöpfe „L = { }“ und „unendlich viele Lösungen“
 * (öffnet „y = ☐x + ☐“). decimal für die ganze Stufe gleich setzen.
 */
export function pairSet(answer: [Q, Q] | "none" | YForm, opts: Partial<SolutionSet> = {}): SolutionSet {
  const ans: SolutionSet["answer"] = answer === "none" ? [] : Array.isArray(answer) ? [[val(answer[0]), val(answer[1])]] : { m: val(answer.m), b: val(answer.n) };
  return { t: "solset", answer: ans, pairs: true, lineForm: true, fields: 1, signed: true, decimal: false, ...opts };
}

// ---------------------------------------------------------------------------
// Koordinatensystem

/** Vorschrift in x für y = mx + n (für coord.graphs) */
export const fnOf = (f: YForm) => `(${f.m.n}/${f.m.d})*x+(${f.n.n}/${f.n.d})`;

export type Coord = Extract<Content, { t: "coord" }>;

/** kleines Koordinatensystem mit Geraden (Grafik-Kärtchen, Anzeige) */
export function linesCard(lines: { f?: YForm; x?: number; dashed?: boolean; color?: "accent" | "coral" | "muted"; label?: string }[], r = 5): Coord {
  const node: Coord = { t: "coord", xMin: -r, xMax: r, yMin: -r, yMax: r, xLabelEvery: r > 4 ? 2 : 1, yLabelEvery: r > 4 ? 2 : 1 };
  const graphs: NonNullable<Coord["graphs"]> = [];
  const vlines: NonNullable<Coord["vlines"]> = [];
  for (const l of lines) {
    if (l.f) graphs.push({ fn: fnOf(l.f), ...(l.dashed ? { dashed: true } : {}), ...(l.color ? { color: l.color } : {}), ...(l.label ? { label: l.label } : {}) });
    else if (l.x !== undefined) vlines.push({ x: l.x, solid: !l.dashed, ...(l.color ? { color: l.color } : {}), ...(l.label ? { label: l.label } : {}) });
  }
  if (graphs.length) node.graphs = graphs;
  if (vlines.length) node.vlines = vlines;
  return node;
}

/** Punkt als [x, y] in Zahlen */
export const ptOf = (x: Q, y: Q): Pt => [val(x), val(y)];
