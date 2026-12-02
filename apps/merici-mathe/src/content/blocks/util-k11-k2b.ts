// Klasse 11 · Kapitel 2 (2.4 Wurzelfunktionen, 2.5 Parametervariation, Streifzug Umkehrfunktion): gemeinsame Helfer.
// Funktionsklassen als Modell (Kern, Vorschrift, Wert), Terme a · f(x − b) + c als TeX und als Vorschrift für coord.graphs,
// Ungleichungslücken, Zuordnungs-Fehlermeldungen. Zufall und Grundbausteine kommen aus util-k8-k4.

import { texNum } from "@schule/luecken/src/content/math";
import type { Content, MathContent, Mistake, NumberGap, Pt, Rng, SelectGap } from "../types";
import { mathOf, num, sel } from "./util-k8-k4";

export { Q } from "./util-f7-k3b";
export {
  card, choice, coin, coord, fmt, LETTERS, mathOf, mk, num, pick, r6, randInt, retry, sample, sel, shuffle, step, text, wl,
  type Coord, type Draft, type Piece, type Win,
} from "./util-k8-k4";

export const FN = ["f", "g", "h", "k"];
export const $ = (tex: string) => `$${tex}$`;
export const mathC = (tex: string): Content => ({ t: "math", tex });

// ---------------------------------------------------------------------------
// Funktionsklassen

export type ClsId = "x2" | "x3" | "x4" | "x5" | "sqrt" | "root3" | "root4" | "h1" | "h2" | "h3" | "exp" | "sin";

export interface Cls {
  id: ClsId;
  kind: "pow" | "root" | "hyper" | "exp" | "sin";
  /** Exponent bzw. Wurzelexponent */
  n: number;
  /** Name der Klasse (für Zuordnungen) */
  label: string;
  /** Kern ohne a und c; arg = Argument als TeX ("x", "x-2") */
  core(arg: string): string;
  /** Vorschrift für coord.graphs; arg = Ausdruck in x ("x", "(x-(2))") */
  fn(arg: string): string;
  /** Wert an der Stelle u (Argument) */
  ev(u: number): number;
  /** Stelle u im Definitionsbereich? */
  ok(u: number): boolean;
}

const par = (arg: string) => (arg === "x" ? "x" : `(${arg})`);

const make = (id: ClsId, kind: Cls["kind"], n: number, label: string, core: (arg: string) => string, fn: (arg: string) => string, ev: (u: number) => number, ok: (u: number) => boolean = () => true): Cls =>
  ({ id, kind, n, label, core, fn, ev, ok });

export const CLS: Record<ClsId, Cls> = {
  x2: make("x2", "pow", 2, "Potenzfunktion", (a) => `${par(a)}^{2}`, (a) => `${a}^2`, (u) => u ** 2),
  x3: make("x3", "pow", 3, "Potenzfunktion", (a) => `${par(a)}^{3}`, (a) => `${a}^3`, (u) => u ** 3),
  x4: make("x4", "pow", 4, "Potenzfunktion", (a) => `${par(a)}^{4}`, (a) => `${a}^4`, (u) => u ** 4),
  x5: make("x5", "pow", 5, "Potenzfunktion", (a) => `${par(a)}^{5}`, (a) => `${a}^5`, (u) => u ** 5),
  sqrt: make("sqrt", "root", 2, "Wurzelfunktion", (a) => `\\sqrt{${a}}`, (a) => `sqrt${a}`, (u) => Math.sqrt(u), (u) => u >= 0),
  root3: make("root3", "root", 3, "Wurzelfunktion", (a) => `\\sqrt[3]{${a}}`, (a) => `${a}^(1/3)`, (u) => Math.cbrt(u), (u) => u >= 0),
  root4: make("root4", "root", 4, "Wurzelfunktion", (a) => `\\sqrt[4]{${a}}`, (a) => `${a}^(1/4)`, (u) => u ** 0.25, (u) => u >= 0),
  h1: make("h1", "hyper", 1, "Hyperbel", (a) => `\\frac{1}{${a}}`, (a) => `1/${a}`, (u) => 1 / u, (u) => u !== 0),
  h2: make("h2", "hyper", 2, "Hyperbel", (a) => `${par(a)}^{-2}`, (a) => `${a}^(-2)`, (u) => u ** -2, (u) => u !== 0),
  h3: make("h3", "hyper", 3, "Hyperbel", (a) => `${par(a)}^{-3}`, (a) => `${a}^(-3)`, (u) => u ** -3, (u) => u !== 0),
  exp: make("exp", "exp", 2, "Exponentialfunktion", (a) => `2^{${a}}`, (a) => `2^${a}`, (u) => 2 ** u),
  sin: make("sin", "sin", 1, "Sinusfunktion", (a) => `\\sin\\left(${a}\\right)`, (a) => `sin${a}`, (u) => Math.sin(u)),
};

/** Fn-Argument (x − b) als JS-Ausdruck in Klammern */
const jsArg = (b: number) => (b === 0 ? "(x)" : `(x-(${b}))`);
/** Fn-Argument als TeX */
export const argTex = (b: number, v = "x") => (b === 0 ? v : `${v}${b > 0 ? "-" : "+"}${texNum(Math.abs(b))}`);

/** a · f(x − b) + c als TeX (rechte Seite) */
export function termTex(cls: Cls, a: number, b: number, c: number, v = "x"): string {
  const arg = argTex(b, v);
  let head: string;
  if (cls.id === "h1") head = `${a < 0 ? "-" : ""}\\frac{${texNum(Math.abs(a))}}{${arg}}`;
  else {
    const core = cls.core(arg);
    head = a === 1 ? core : a === -1 ? `-${core}` : `${texNum(a)}\\cdot ${core}`;
  }
  return c === 0 ? head : `${head} ${c < 0 ? "-" : "+"} ${texNum(Math.abs(c))}`;
}
/** g(x) = … als TeX */
export const eqTex = (name: string, cls: Cls, a: number, b: number, c: number) => `${name}(x) = ${termTex(cls, a, b, c)}`;
/** Vorschrift für coord.graphs */
export function fnStr(cls: Cls, a = 1, b = 0, c = 0): string {
  const core = cls.fn(jsArg(b));
  return `${a}*${core.startsWith("1/") || core.includes("/") ? `(${core})` : core}+(${c})`;
}
/** Funktionswert a · f(x − b) + c */
export const val = (cls: Cls, a: number, b: number, c: number, x: number) => a * cls.ev(x - b) + c;

// ---------------------------------------------------------------------------
// Zahlen

export const fix = (v: number) => Math.round(v * 1e6) / 1e6 + 0;
/** Zahl als Text mit Minus-Zeichen, Dezimalkomma */
export const t = (v: number) => {
  const r = fix(v);
  const [i, f] = String(Math.abs(r)).split(".");
  return (r < 0 ? "−" : "") + i + (f ? "," + f : "");
};
export const isGrid = (v: number, step = 1) => Math.abs(v / step - Math.round(v / step)) < 1e-9;

// ---------------------------------------------------------------------------
// Ungleichungslücke „x ☐ ☐“

/** Relationen der Ungleichungslücke – immer alle fünf, damit der Rand nicht verraten wird */
export const RELS = ["≥", ">", "≤", "<", "≠"];
export const REL_TEX = ["\\ge", ">", "\\le", "<", "\\ne"];

/** Ungleichung lhs ☐ ☐ als Formel-Baustein; relIdx = Index in RELS */
export function ineq(lhs: string, relIdx: number, rhs: number, relMistakes: SelectGap["mistakes"] = [], rhsMistakes: Mistake[] = [], prefix = ""): MathContent {
  const relGap = sel(RELS, relIdx, relMistakes?.filter((x) => x.option !== relIdx));
  const numGap: NumberGap = num(rhs, rhsMistakes.length ? { mistakes: rhsMistakes } : {});
  return mathOf([prefix, lhs + "\\;", relGap as never, "\\;", numGap]);
}

// ---------------------------------------------------------------------------
// Zuordnen

/** Fehlermeldungen für alle falschen Paarungen left[i] → right[j] (msg bekommt i und j) */
export function pairMistakes(pos: number[], msg: (i: number, j: number) => string): { left: number; right: number; message: string }[] {
  const out: { left: number; right: number; message: string }[] = [];
  pos.forEach((_, i) => pos.forEach((jj, j) => { if (i !== j) out.push({ left: i, right: jj, message: msg(i, j) }); }));
  return out;
}

/** Gitterpunkt im Fenster? */
export const inWin = (p: Pt, w: { xMin: number; xMax: number; yMin: number; yMax: number }) => p[0] >= w.xMin && p[0] <= w.xMax && p[1] >= w.yMin && p[1] <= w.yMax;

/** Kärtchen-Buchstaben */
export const CARD = ["A", "B", "C", "D", "E"];

/** Richtungswort */
export const dirWord = (dx: number, dy: number) => (dx !== 0 ? (dx > 0 ? "rechts" : "links") : dy > 0 ? "oben" : "unten");
export const DIRS = ["oben", "unten", "links", "rechts"];

/** Zufalls-Namen für Funktionen (Wiederholungssperre macht der Test, hier nur Wechsel) */
export const fname = (rng: Rng) => FN[Math.floor(rng() * FN.length)];
