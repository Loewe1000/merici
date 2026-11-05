// Jahrgang 12/13 · Kapitel 4.4 Funktionenscharen (Agent B): Bausteine.
// Terme als Summen von Gliedern (Term/Expr) mit Ausgabe als TeX (Formel-Baustein, Lösungswege) UND als Term-Feld-Text;
// geprüft wird immer über die Term-Feld-Schreibweise (evaluateTerm), so dass TeX und Antwort denselben Ursprung haben.
// Scharparameter L (nie e; bei ln auch nie l oder n), Skalierung c (Antworten wachsen mit), Familien mit Extrem-/Wendepunkten,
// Ortskurven und Selbstprüfung famCheck (numerisch an mehreren Parametern).

import { evaluateTerm, parseTerm, type TermNode } from "@schule/luecken/src/content/term";
import type { Pt, Rng } from "../types";
import { cl, pick } from "./util-k12-k2c";

// ---------------------------------------------------------------------------
// Glieder und Terme

export interface Term { n: number; d: number; tex: string; inp: string; den?: { tex: string; inp: string } }
export interface Expr { sum: Term[]; mult?: { tex: string; inp: string } }

const gcd = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export function T0(n: number, tex = "", inp = tex, d = 1, den?: { tex: string; inp: string }): Term {
  const g = gcd(n, d);
  const s = d < 0 ? -1 : 1;
  return { n: (s * n) / g + 0, d: Math.abs(d) / g, tex, inp, ...(den ? { den } : {}) };
}
export const E = (sum: Term[], mult?: { tex: string; inp: string }): Expr => ({ sum: sum.filter((t) => t.n !== 0), ...(mult ? { mult } : {}) });
export const scaleExpr = (e: Expr, k: number, dk = 1): Expr => E(e.sum.map((t) => T0(t.n * k, t.tex, t.inp, t.d * dk, t.den)), e.mult);

function coefTex(a: number, rest: string): string { return a === 1 && rest ? rest : `${a}${rest}`; }
function termTex(t: Term, first: boolean): string {
  const a = Math.abs(t.n), sign = t.n < 0 ? "-" : first ? "" : "+";
  let core: string;
  if (t.den) core = `\\frac{${coefTex(a, t.tex)}}{${t.d > 1 ? t.d : ""}${t.den.tex}}`;
  else if (t.d > 1) core = `\\frac{${coefTex(a, t.tex)}}{${t.d}}`;
  else core = coefTex(a, t.tex);
  return sign + core;
}
function termInp(t: Term, first: boolean): string {
  const a = Math.abs(t.n), sign = t.n < 0 ? "-" : first ? "" : "+";
  const num = a === 1 && t.inp ? t.inp : `${a}${t.inp}`;
  let core = num;
  if (t.den) { const parts = [t.d > 1 ? String(t.d) : "", t.den.inp].filter(Boolean); core = parts.length === 1 && /^\w+$/.test(parts[0]) ? `${num}/${parts[0]}` : `${num}/(${parts.join("*")})`; }
  else if (t.d > 1) core = `${num}/${t.d}`;
  return sign + core;
}
const sumTex = (ts: Term[]): string => ts.map((t, i) => termTex(t, i === 0)).join("") || "0";
const sumInp = (ts: Term[]): string => ts.map((t, i) => termInp(t, i === 0)).join("") || "0";
export function exprTex(e: Expr): string {
  if (!e.sum.length) return "0";
  if (!e.mult) return sumTex(e.sum);
  if (e.sum.length === 1 && !e.sum[0].den && e.sum[0].d === 1) {
    const t = e.sum[0];
    const a = Math.abs(t.n);
    return `${t.n < 0 ? "-" : ""}${a === 1 ? "" : a}${t.tex}${t.tex || a !== 1 ? "\\," : ""}${e.mult.tex}`;
  }
  return `\\left(${sumTex(e.sum)}\\right)${e.mult.tex}`;
}
export function exprInp(e: Expr): string {
  if (!e.sum.length) return "0";
  if (!e.mult) return sumInp(e.sum);
  if (e.sum.length === 1 && !e.sum[0].den && e.sum[0].d === 1) {
    const t = e.sum[0];
    const a = Math.abs(t.n);
    const head = `${t.n < 0 ? "-" : ""}${a === 1 ? "" : a}${t.inp}`;
    return head === "" || head === "-" ? head + e.mult.inp : `${head}*${e.mult.inp}`;
  }
  return `(${sumInp(e.sum)})${e.mult.inp}`;
}
/** Text im Fließtext (Unicode-Minus, Dezimalkomma entfällt – nur ganze Zahlen) */
export const exprText = (e: Expr): string => exprInp(e).replace(/\*/g, "·").replace(/-/g, "−").replace(/\^\(([^)]*)\)/g, "^($1)");

// ---------------------------------------------------------------------------
// Auswertung von Term-Feld-Text (für Selbstprüfung und Graphen)

const cache = new Map<string, TermNode>();
function node(inp: string): TermNode {
  let n = cache.get(inp);
  if (!n) {
    const r = parseTerm(inp, { exp: true, ln: true });
    if (!r.ok) throw new Error(`Term nicht lesbar: ${inp}`);
    n = r.node; cache.set(inp, n);
  }
  return n;
}
export const evInp = (inp: string, env: Record<string, number>): number => evaluateTerm(node(inp), env);
export const evExpr = (e: Expr, env: Record<string, number>): number => evInp(exprInp(e), env);
/** Vorschrift für coord.graphs: Parameter L durch den Wert ersetzt (√ → sqrt) */
export function graphFn(inp: string, L: string, val: number): string {
  const v = `(${cl(val, 6)})`;
  return inp.replace(new RegExp(L, "g"), v).replace(/√(\([^)]*\)|\w+|\(\d+\))/g, (_m, a: string) => `sqrt(${a.replace(/^\(|\)$/g, "")})`);
}

// ---------------------------------------------------------------------------
// Familien

export interface PtDef {
  /** Koordinaten als Terme im Parameter */
  x: Expr; y: Expr;
  /** Parameter in Abhängigkeit von x (für die Ortskurve) und die Ortskurve y(x); null = fester Punkt */
  tOfX: Expr | null; orts: Expr | null;
}
export interface Fam {
  key: string; L: string; c: number;
  f: Expr; f1: Expr; f2: Expr;
  extr: PtDef[]; wende: PtDef | null;
  /** Wendetangente als Term in x und L (nur Polynomfamilien), sonst null */
  wTangent: Expr | null;
  /** Ableitung nach dem PARAMETER (typischer Fehler: nach t statt nach x ableiten) */
  dL: Expr;
  /** Aufgabe verlangt „Sei L > 0“ */
  pos: boolean;
  exp: boolean; ln: boolean; roots: boolean;
  /** Parameterwerte zum Zeichnen */
  samples: number[];
}
const par = (L: string, j: number) => (j === 0 ? "" : j === 1 ? L : `${L}^{${j}}`);
const parI = (L: string, j: number) => (j === 0 ? "" : j === 1 ? L : `${L}^${j}`);
const xp = (i: number) => (i === 0 ? "" : i === 1 ? "x" : `x^{${i}}`);
const xpI = (i: number) => (i === 0 ? "" : i === 1 ? "x" : `x^${i}`);
/** n · L^j · x^i als Glied */
export const mono = (n: number, L: string, j: number, i: number): Term => {
  const tex = par(L, j) + xp(i);
  const lp = parI(L, j), xq = xpI(i);
  return T0(n, tex, lp && xq ? `${lp}*${xq}` : lp + xq);
};
const first = (ts: Term[]): Term[] => {
  const last = ts[ts.length - 1];
  return ts.length > 1 && ts[0].n < 0 && last.n > 0 && !/x/.test(last.tex) ? [last, ...ts.slice(0, -1)] : ts;
};
export const poly = (...ts: Term[]): Expr => E(first(ts.filter((t) => t.n !== 0)));

const eT = (g: string, gi: string) => ({ tex: `e^{${g}}`, inp: `e^(${gi})` });

/** Parabel c(x² − 2sLx) + uL (ein Tiefpunkt T(sL | …)) */
export function famPar(L: string, c: number, s: number, u: number): Fam {
  const f = poly(T0(c, "x^{2}", "x^2"), mono(-2 * c * s, L, 1, 1), mono(u, L, 1, 0));
  const f1 = poly(T0(2 * c, "x", "x"), mono(-2 * c * s, L, 1, 0));
  const f2 = E([T0(2 * c)]);
  const y = poly(mono(-c * s * s, L, 2, 0), mono(u, L, 1, 0));
  const x = E([mono(s, L, 1, 0)]);
  const orts = poly(T0(-c, "x^{2}", "x^2"), T0(u, "x", "x", s));
  const tOfX = E([T0(1, "x", "x", s)]);
  const dL = poly(mono(-2 * c * s, L, 0, 1), T0(u));
  return { key: "par", L, c, f, f1, f2, dL, extr: [{ x, y, tOfX, orts }], wende: null, wTangent: null, pos: false, exp: false, ln: false, roots: false, samples: [1, 1.5, 2, 2.5, 3] };
}
/** Kubik c(x³ − 3sLx²) + w x … nur t > 0: H(0 | 0), T(2sL | −4cs³L³), W(sL | −2cs³L³) */
export function famCub(L: string, c: number, s: number): Fam {
  const f = poly(T0(c, "x^{3}", "x^3"), mono(-3 * c * s, L, 1, 2));
  const f1 = poly(T0(3 * c, "x^{2}", "x^2"), mono(-6 * c * s, L, 1, 1));
  const f2 = poly(T0(6 * c, "x", "x"), mono(-6 * c * s, L, 1, 0));
  const h: PtDef = { x: E([T0(0)]), y: E([T0(0)]), tOfX: null, orts: null };
  const t: PtDef = { x: E([mono(2 * s, L, 1, 0)]), y: E([mono(-4 * c * s ** 3, L, 3, 0)]), tOfX: E([T0(1, "x", "x", 2 * s)]), orts: E([T0(-c, "x^{3}", "x^3", 2)]) };
  const w: PtDef = { x: E([mono(s, L, 1, 0)]), y: E([mono(-2 * c * s ** 3, L, 3, 0)]), tOfX: E([T0(1, "x", "x", s)]), orts: E([T0(-2 * c, "x^{3}", "x^3")]) };
  const wt = poly(mono(-3 * c * s * s, L, 2, 1), mono(c * s ** 3, L, 3, 0));
  const dL = poly(mono(-3 * c * s, L, 0, 2));
  return { key: "cub", L, c, f, f1, f2, dL, extr: [h, t], wende: w, wTangent: wt, pos: true, exp: false, ln: false, roots: false, samples: [0.5, 1, 1.5] };
}
/** Kubik c(x³ − 3L²x) + w: Extrempunkte (−L | 2cL³ + w) und (L | −2cL³ + w), Wendepunkt (0 | w) */
export function famCub2(L: string, c: number, w: number): Fam {
  const f = poly(T0(c, "x^{3}", "x^3"), mono(-3 * c, L, 2, 1), T0(w));
  const f1 = poly(T0(3 * c, "x^{2}", "x^2"), mono(-3 * c, L, 2, 0));
  const f2 = poly(T0(6 * c, "x", "x"));
  const h: PtDef = { x: E([mono(-1, L, 1, 0)]), y: poly(mono(2 * c, L, 3, 0), T0(w)), tOfX: E([T0(-1, "x", "x")]), orts: poly(T0(-2 * c, "x^{3}", "x^3"), T0(w)) };
  const t: PtDef = { x: E([mono(1, L, 1, 0)]), y: poly(mono(-2 * c, L, 3, 0), T0(w)), tOfX: E([T0(1, "x", "x")]), orts: poly(T0(-2 * c, "x^{3}", "x^3"), T0(w)) };
  const wp: PtDef = { x: E([T0(0)]), y: E([T0(w)]), tOfX: null, orts: null };
  const wt = poly(mono(-3 * c, L, 2, 1), T0(w));
  const dL = poly(mono(-6 * c, L, 1, 1));
  return { key: "cub2", L, c, f, f1, f2, dL, extr: [h, t], wende: wp, wTangent: wt, pos: true, exp: false, ln: false, roots: false, samples: [1, 1.5, 2] };
}
/** Kubik c(x³ − 3ax), a > 0: Extrempunkte (∓√a | ±2ca√a) */
export function famSqrt(L: string, c: number): Fam {
  const f = poly(T0(c, "x^{3}", "x^3"), mono(-3 * c, L, 1, 1));
  const f1 = poly(T0(3 * c, "x^{2}", "x^2"), mono(-3 * c, L, 1, 0));
  const f2 = poly(T0(6 * c, "x", "x"));
  const sq = T0(1, `\\sqrt{${L}}`, `√${L}`);
  const h: PtDef = { x: E([T0(-1, sq.tex, sq.inp)]), y: E([T0(2 * c, `${L}\\sqrt{${L}}`, `${L}√${L}`)]), tOfX: E([T0(1, "x^{2}", "x^2")]), orts: E([T0(-2 * c, "x^{3}", "x^3")]) };
  const t: PtDef = { x: E([sq]), y: E([T0(-2 * c, `${L}\\sqrt{${L}}`, `${L}√${L}`)]), tOfX: E([T0(1, "x^{2}", "x^2")]), orts: E([T0(-2 * c, "x^{3}", "x^3")]) };
  const wp: PtDef = { x: E([T0(0)]), y: E([T0(0)]), tOfX: null, orts: null };
  const dL = poly(mono(-3 * c, L, 0, 1));
  return { key: "sqrt", L, c, f, f1, f2, dL, extr: [h, t], wende: wp, wTangent: null, pos: true, exp: false, ln: false, roots: true, samples: [1, 2, 3] };
}
/** c·x·e^(−Lx), L > 0: H(1/L | c/(eL)), W(2/L | 2c/(e²L)) */
export function famExpC(L: string, c: number): Fam {
  const m = eT(`-${L}x`, `-${L}x`);
  const f = E([T0(c, "x", "x")], m);
  const f1 = E([T0(c), mono(-c, L, 1, 1)], m);
  const f2 = E([mono(c, L, 2, 1), mono(-2 * c, L, 1, 0)], m);
  const x1 = E([T0(1, "", "", 1, { tex: L, inp: L })]);
  const h: PtDef = { x: x1, y: E([T0(c, "", "", 1, { tex: `e\\,${L}`, inp: `e*${L}` })]), tOfX: E([T0(1, "", "", 1, { tex: "x", inp: "x" })]), orts: E([T0(c, "x", "x", 1, { tex: "e", inp: "e" })]) };
  const w: PtDef = { x: E([T0(2, "", "", 1, { tex: L, inp: L })]), y: E([T0(2 * c, "", "", 1, { tex: `e^{2}\\,${L}`, inp: `e^2*${L}` })]), tOfX: E([T0(2, "", "", 1, { tex: "x", inp: "x" })]), orts: E([T0(c, "x", "x", 1, { tex: "e^{2}", inp: "e^2" })]) };
  const dL = E([T0(-c, "x^{2}", "x^2")], m);
  return { key: "expC", L, c, f, f1, f2, dL, extr: [h], wende: w, wTangent: null, pos: true, exp: true, ln: false, roots: false, samples: [0.5, 1, 2] };
}
/** c(x + L)e^(−x): H(1 − L | c·e^(L−1)), W(2 − L | 2c·e^(L−2)) für alle L */
export function famExpD(L: string, c: number): Fam {
  const m = eT("-x", "-x");
  const f = E([T0(c, "x", "x"), T0(c, L, L)], m);
  const f1 = E([T0(c), T0(-c, "x", "x"), T0(-c, L, L)], m);
  const f2 = E([T0(c, "x", "x"), T0(c, L, L), T0(-2 * c)], m);
  const h: PtDef = { x: poly(T0(1), T0(-1, L, L)), y: E([T0(c, `e^{${L}-1}`, `e^(${L}-1)`)]), tOfX: poly(T0(1), T0(-1, "x", "x")), orts: E([T0(c, "e^{-x}", "e^(-x)")]) };
  const w: PtDef = { x: poly(T0(2), T0(-1, L, L)), y: E([T0(2 * c, `e^{${L}-2}`, `e^(${L}-2)`)]), tOfX: poly(T0(2), T0(-1, "x", "x")), orts: E([T0(2 * c, "e^{-x}", "e^(-x)")]) };
  const dL = E([T0(c)], m);
  return { key: "expD", L, c, f, f1, f2, dL, extr: [h], wende: w, wTangent: null, pos: false, exp: true, ln: false, roots: false, samples: [-1, 0, 1, 2] };
}
/** c(e^x − Lx), L > 0: T(ln L | c(L − L ln L)), kein Wendepunkt */
export function famExpI(L: string, c: number): Fam {
  const f = E([T0(c, "e^{x}", "e^(x)"), mono(-c, L, 1, 1)]);
  const f1 = E([T0(c, "e^{x}", "e^(x)"), T0(-c, L, L)]);
  const f2 = E([T0(c, "e^{x}", "e^(x)")]);
  const t: PtDef = {
    x: E([T0(1, `\\ln(${L})`, `ln(${L})`)]), y: E([T0(c, L, L), T0(-c, `${L}\\ln(${L})`, `${L}*ln(${L})`)]),
    tOfX: E([T0(1, "e^{x}", "e^(x)")]), orts: E([T0(c), T0(-c, "x", "x")], { tex: "e^{x}", inp: "e^(x)" }),
  };
  const dL = E([T0(-c, "x", "x")]);
  return { key: "expI", L, c, f, f1, f2, dL, extr: [t], wende: null, wTangent: null, pos: true, exp: true, ln: true, roots: false, samples: [1, 1.5, 2.5] };
}

export const PARAM_LETTERS = ["t", "a", "k", "b", "c", "m"];
/** Buchstabe ohne e; bei ln ohne l, n */
export const letter = (rng: Rng, avoid: string[] = []): string => pick(rng, PARAM_LETTERS.filter((l) => !avoid.includes(l)));
export const SCALES = [1, 1, 2, 3, -1, -2];

export const artOf = (fam: Fam, i: number, wende = false): "H" | "T" => {
  const p = (wende ? fam.wende : fam.extr[i])!;
  const L = fam.L;
  const lv = fam.samples[Math.floor(fam.samples.length / 2)];
  const x0 = evExpr(p.x, { [L]: lv, x: 0 });
  return evExpr(fam.f2, { [L]: lv, x: x0 }) > 0 ? "T" : "H";
};
export const artName = (a: "H" | "T") => (a === "H" ? "Hochpunkt" : "Tiefpunkt");

/** numerische Funktion f_L(x) */
export const fVal = (fam: Fam, x: number, lv: number): number => evExpr(fam.f, { x, [fam.L]: lv });

/** Selbstprüfung einer Familie: Ableitungen, Punkte, Ortskurven; liefert Fehlermeldungen */
export function famCheck(fam: Fam, lvals: number[]): string[] {
  const out: string[] = [];
  const L = fam.L, near = (a: number, b: number, tol = 1e-5) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
  const f = (x: number, l: number) => evExpr(fam.f, { x, [L]: l }), f1 = (x: number, l: number) => evExpr(fam.f1, { x, [L]: l }), f2 = (x: number, l: number) => evExpr(fam.f2, { x, [L]: l });
  const h = 1e-4;
  for (const l of lvals) {
    for (const x of [-1.3, -0.4, 0.3, 0.9, 1.7, 2.6]) {
      if (!near((f(x + h, l) - f(x - h, l)) / (2 * h), f1(x, l), 1e-4)) out.push(`${fam.key} f' x=${x} ${L}=${l}`);
      if (!near((f1(x + h, l) - f1(x - h, l)) / (2 * h), f2(x, l), 1e-4)) out.push(`${fam.key} f'' x=${x} ${L}=${l}`);
    }
    const pts: [string, PtDef | null, boolean][] = [...fam.extr.map((p, i): [string, PtDef | null, boolean] => [`extr${i}`, p, true]), ["wende", fam.wende, false]];
    for (const [name, p, isExtr] of pts) {
      if (!p) continue;
      const xv = evExpr(p.x, { [L]: l, x: 0 }), yv = evExpr(p.y, { [L]: l, x: 0 });
      if (isExtr ? !near(f1(xv, l), 0) : !near(f2(xv, l), 0)) out.push(`${fam.key} ${name} Bedingung ${L}=${l}`);
      if (!near(f(xv, l), yv)) out.push(`${fam.key} ${name} y ${L}=${l}: ${f(xv, l)} vs ${yv}`);
      if (isExtr && near(f2(xv, l), 0)) out.push(`${fam.key} ${name} f''=0`);
      if (p.orts && p.tOfX) {
        const tv = evExpr(p.tOfX, { x: xv, [L]: 0 });
        if (!near(tv, l)) out.push(`${fam.key} ${name} t(x) ${L}=${l}: ${tv}`);
        if (!near(evExpr(p.orts, { x: xv, [L]: 0 }), yv)) out.push(`${fam.key} ${name} Ortskurve ${L}=${l}`);
      }
    }
    if (fam.wTangent && fam.wende) {
      const xw = evExpr(fam.wende.x, { [L]: l, x: 0 });
      for (const x of [-1, 0.5, 2]) { const y = f1(xw, l) * (x - xw) + f(xw, l); if (!near(evExpr(fam.wTangent, { x, [L]: l }), y)) out.push(`${fam.key} Tangente ${L}=${l}`); }
    }
    for (const x of [-1.1, 0.4, 1.9]) if (!near((f(x, l + h) - f(x, l - h)) / (2 * h), evExpr(fam.dL, { x, [L]: l }), 1e-4)) out.push(`${fam.key} dL x=${x} ${L}=${l}`);
    // Art der Extrempunkte unabhängig vom Parameter
    fam.extr.forEach((p, i) => { const xv = evExpr(p.x, { [L]: l, x: 0 }); const a = f2(xv, l) > 0 ? "T" : "H"; if (a !== artOf(fam, i)) out.push(`${fam.key} extr${i} Art wechselt bei ${L}=${l}`); });
  }
  return out;
}
export const famRandom = (rng: Rng, L: string, key?: string): Fam => {
  const c = pick(rng, SCALES);
  const k = key ?? pick(rng, ["par", "cub", "cub2", "sqrt", "expC", "expD", "expI"]);
  switch (k) {
    case "par": { const s = pick(rng, [1, 1, 2, 3]); return famPar(L, c, s, pick(rng, [0, 0, s, 2 * s, -s])); }
    case "cub": return famCub(L, c, pick(rng, [1, 1, 2]));
    case "cub2": return famCub2(L, c, pick(rng, [0, 0, 1, 2, -1]));
    case "sqrt": return famSqrt(L, c);
    case "expC": return famExpC(L, pick(rng, [1, 2, 3, -1, -2]));
    case "expD": return famExpD(L, pick(rng, [1, 2, 3, -1, -2]));
    default: return famExpI(L, pick(rng, [1, 2, 3, -1, -2]));
  }
};
export type { Pt };
