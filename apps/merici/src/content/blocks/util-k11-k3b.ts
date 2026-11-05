// Klasse 11 · Kapitel 3 (3.4–3.6 und Streifzug Polynomdivision): Helfer für die Blöcke in k11-k3b-nullstellen.ts.
// Linearfaktoren als Text/TeX/Term-Feld-Antwort, Lösungsmengen-Feld, Zahl-/Gleichungs-/Term-Lücken mit einheitlichen Tasten,
// Koordinatensystem mit Polynomgraph (Fenster aus dem Polynom). Polynome selbst: util-k11-poly.ts.

import { formatTerm } from "@schule/luecken/src/content/term";
import type { Content, EquationGap, Mistake, MistakeDetail, NumberGap, Pt, SolutionSet, TermGap } from "../types";
import { at, factoredTex, polyFn, polyInput, trim, type Poly } from "./util-k11-poly";
import { mk } from "./util-k8-k4";
import { fmt, r6 } from "./util-k8-k4";
import { num as numBase } from "./util-k9-k1";
import { termGap } from "./util-k9-k3";

export { factoredTex, polyFn, polyInput };
export { ALL, blk, choiceFixed, distinctN, WF } from "./util-k9-k1";
export { card, coin, coord, fmt, fmtP, mk, pick, r6, randInt, retry, sample, sel, shuffle, step, text, wl, type Coord, type Draft } from "./util-k8-k4";

// ---------------------------------------------------------------------------
// Anzeige

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const sup = (n: number) => String(n).split("").map((d) => SUP[Number(d)]).join("");

/** Polynom als Text („x⁴ − 2x² + 1“, Minus „−“, Dezimalkomma) */
export const polyText = (p: Poly): string => formatTerm(polyInput(p, { frac: false }));

/** einzelner Linearfaktor als Text: (x − 3), (x + 2), x */
export const lf = (r: number): string => (r === 0 ? "x" : `(x ${r > 0 ? "−" : "+"} ${fmt(Math.abs(r))})`);
/** Linearfaktoren als Text: a(x + 1)²(x − 4); Nullstellen mit Vielfachheit, aufsteigend */
export function factorsText(roots: number[], a = 1): string {
  const counts = new Map<number, number>();
  for (const r of roots) counts.set(r, (counts.get(r) ?? 0) + 1);
  const pre = a === 1 ? "" : a === -1 ? "−" : fmt(a);
  return pre + [...counts.entries()].sort((x, y) => x[0] - y[0]).map(([r, n]) => lf(r) + (n > 1 ? sup(n) : "")).join("");
}
/** Linearfaktoren als Term-Feld-Antwort (answer): a(x+1)^2(x-4) */
export function factorsInput(roots: number[], a = 1): string {
  const counts = new Map<number, number>();
  for (const r of roots) counts.set(r, (counts.get(r) ?? 0) + 1);
  const pre = a === 1 ? "" : a === -1 ? "-" : String(r6(a));
  return pre + [...counts.entries()].sort((x, y) => x[0] - y[0]).map(([r, n]) => {
    const base = r === 0 ? "x" : `(x${r < 0 ? "+" : "-"}${String(r6(Math.abs(r)))})`;
    return n > 1 ? `${base}^${n}` : base;
  }).join("");
}
/** Ansatz-Koeffizienten als Text: a·x² + b·x + c → „ax² + bx + c“ (nur die angegebenen Exponenten) */
export const ansatzText = (exps: number[], letters = "abcdefg"): string =>
  [...exps].sort((x, y) => y - x).map((e, i) => letters[i] + (e === 0 ? "" : e === 1 ? "x" : "x" + sup(e))).join(" + ");
/** dasselbe als TeX */
export const ansatzTex = (exps: number[], letters = "abcdefg"): string =>
  [...exps].sort((x, y) => y - x).map((e, i) => letters[i] + (e === 0 ? "" : e === 1 ? "x" : `x^{${e}}`)).join("+");

/** Gleichung der Form p·a + q·b + … = y als Text: 4a + 2b + c = 5 */
export function linEqText(coefs: number[], rhs: number, letters = "abcd"): string {
  let left = "";
  coefs.forEach((c, i) => {
    if (c === 0) return;
    const abs = Math.abs(c);
    left += (c < 0 ? (left ? " − " : "−") : left ? " + " : "") + (abs === 1 ? "" : fmt(abs)) + letters[i];
  });
  return `${left || "0"} = ${fmt(rhs)}`;
}
/** dieselbe Gleichung als Term-Feld-Antwort (ASCII) */
export function linEqInput(coefs: number[], rhs: number, letters = "abcd"): string {
  let left = "";
  coefs.forEach((c, i) => {
    if (c === 0) return;
    const abs = Math.abs(c);
    left += (c < 0 ? "-" : left ? "+" : "") + (abs === 1 ? "" : String(r6(abs))) + letters[i];
  });
  return `${left || "0"}=${String(r6(rhs))}`;
}
/** Gleichung als TeX (Zeile eines Systems) */
export function linEqTex(coefs: number[], rhs: number, letters = "abcd"): string {
  let left = "";
  coefs.forEach((c, i) => {
    if (c === 0) return;
    const abs = Math.abs(c);
    left += (c < 0 ? "-" : left ? "+" : "") + (abs === 1 ? "" : tx(abs)) + letters[i];
  });
  return `${left || "0"} = ${tx(rhs)}`;
}
const tx = (v: number) => String(r6(v)).replace(".", "{,}");

/** Punkt als Text: A(2 | −3) */
export const pt = (name: string, x: number, y: number) => `${name}(${fmt(x)} | ${fmt(y)})`;
/** Punkt als TeX */
export const ptTex = (name: string, x: number, y: number) => `${name}\\left(${tx(x)} \\mid ${tx(y)}\\right)`;

// ---------------------------------------------------------------------------
// Lücken: einheitliche Tasten (Minus immer da), Fehlerhinweise ohne Doppelte

/** Zahlfeld mit Minus-Taste (auch bei positiver Lösung); decimal nur, wenn der Block Dezimalzahlen braucht */
export function nn(answer: number, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap {
  const gap = numBase(answer, { mistakes, ...extra });
  gap.signed = true;
  return gap;
}

/** Fehlerhinweis mit allen Teilen der Fehlerkarte (message = am Feld; why ohne Lösung; next = nächster Handgriff; row/short = Lösungsweg) */
export function mis(value: number, message: string, why: string, next: string, row = 0, short?: string, code?: string): Mistake {
  return mk(value, message, why, code, { next, row, ...(short ? { short } : {}) });
}
/** dasselbe für Auswahl-Optionen */
export const misSel = (option: number, message: string, why: string, next: string, row = 0, short?: string) =>
  ({ option, message, why, next, row, ...(short ? { short } : {}) });

/** Lösungsmengen-Feld: Zahlen aufsteigend, Minus-Taste, immer `fields` Felder (verrät die Anzahl nicht) */
export function lm(answer: number[], o: Partial<SolutionSet> = {}): SolutionSet {
  const sorted = [...new Set(answer.map(r6))].sort((x, y) => x - y);
  const out: SolutionSet = { t: "solset", answer: sorted, fields: 4, signed: true, allLabel: false, ...o };
  if (out.mistakes) {
    const seen = new Set<string>();
    out.mistakes = out.mistakes.filter((m) => {
      const v = m.value as number;
      const key = String(v);
      if (sorted.some((a) => Math.abs(a - v) < 1e-9) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (!out.mistakes.length) delete out.mistakes;
  }
  return out;
}
/** Lösungsmengen-Feld für Punkte (Paare) */
export function lmPairs(answer: Pt[], o: Partial<SolutionSet> = {}): SolutionSet {
  const sorted = [...answer].sort((p, q) => p[0] - q[0]);
  const out: SolutionSet = { t: "solset", answer: sorted, pairs: true, fields: 4, signed: true, allLabel: false, ...o };
  if (out.mistakes) {
    const seen = new Set<string>();
    out.mistakes = out.mistakes.filter((m) => {
      const v = m.value as number[];
      const key = v.join("|");
      if (sorted.some((p) => Math.abs(p[0] - v[0]) < 1e-9 && Math.abs(p[1] - v[1]) < 1e-9) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (!out.mistakes.length) delete out.mistakes;
  }
  return out;
}

/** Term-Feld (Potenz-Taste, Variable x), Fehler-Terme gleichwertig zur Lösung fallen weg */
export function tf(answer: string, extra: Partial<TermGap> = {}): TermGap {
  return termGap(answer, { powers: true, ...extra });
}
/** Gleichungs-Feld */
export function eq(answer: string, extra: Partial<EquationGap> = {}): EquationGap {
  return { gap: "equation", answer, vars: ["x"], ...extra };
}

// ---------------------------------------------------------------------------
// Koordinatensystem mit Polynomgraph

export interface PolyWin { xMin: number; xMax: number; yMin: number; yMax: number; xStep: number; yStep: number; yLabelEvery: number }
/** Fenster zu Polynomen über [xLo, xHi]: ganze Grenzen, Schritt 1/2/5/10, höchstens `cap` (Graph wird sonst abgeschnitten) */
export function polyWin(ps: Poly[], xLo: number, xHi: number, cap = 60, fixedStep?: number): PolyWin {
  let lo = 0, hi = 0;
  for (let x = xLo; x <= xHi + 1e-9; x += 0.25) for (const p of ps) { const v = at(p, x); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  lo = Math.max(lo, -cap); hi = Math.min(hi, cap);
  const span = Math.max(hi - lo, 4);
  const yStep = fixedStep ?? (span <= 14 ? 1 : span <= 26 ? 2 : span <= 70 ? 5 : 10);
  const yMin = Math.floor(lo / yStep) * yStep - (lo % yStep === 0 ? yStep : 0);
  const yMax = Math.ceil(hi / yStep) * yStep + (hi % yStep === 0 ? yStep : 0);
  const cells = (yMax - yMin) / yStep;
  return { xMin: xLo, xMax: xHi, yMin, yMax, xStep: 1, yStep, yLabelEvery: cells > 14 ? yStep * 2 : yStep };
}
/** Koordinatensystem mit den Graphen der Polynome (keine Beschriftung der Graphen, wenn label fehlt) */
export function polyCoord(ps: Poly[], win: PolyWin, labels: (string | undefined)[] = []): Extract<Content, { t: "coord" }> {
  return {
    t: "coord", xMin: win.xMin, xMax: win.xMax, yMin: win.yMin, yMax: win.yMax, xStep: win.xStep, yStep: win.yStep, yLabelEvery: win.yLabelEvery,
    graphs: ps.map((p, i) => ({ fn: polyFn(p), ...(labels[i] ? { label: labels[i] } : {}) })),
  };
}

// ---------------------------------------------------------------------------
// Zahlen

/** p(x) mit Term in Klammern als Text: f(−2) */
export const fx = (name: string, x: number) => `${name}(${fmt(x)})`;
export const isInt = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
export const uniq = <T,>(xs: T[]) => [...new Set(xs)];
export const coefAbsMax = (p: Poly) => Math.max(...trim(p).map((c) => Math.abs(c)));
export type { MistakeDetail };
