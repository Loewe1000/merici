// Klasse 11 · Kapitel 4.4–4.6: Helfer für Ableitungsregeln, Tangenten, trigonometrische Ableitungen.
// Ein Term-Objekt (E) liefert Formel (TeX), Term-Feld-Text (answer), Vorschrift für coord.graphs, Wert und Ableitung –
// alle Sollwerte werden symbolisch aus den Gliedern berechnet, nie numerisch genähert.
//
// Glied: c · q · x^e   bzw.   c · q · sin(x) / cos(x)   (q = Parameterbuchstabe, piDiv = Koeffizient c/π)

import { equivalentTerms, parseTerm } from "@schule/luecken/src/content/term";
import type { Content, Inline, MathContent, MathSlot, Mistake, NumberGap, SolutionSet, TermGap } from "../types";
import { fmt, mk, num, r6, same, step, text, wl } from "./util-k11-k4a";
import { ratio } from "./util-k11-poly";

export { fmt, mk, num, r6, same, step, text, wl };
export { clampRows, coin, coord, pick, randInt, retry, sample, sel, shuffle, nz, M, mathOf, t, tx, tp, txp, isWhole, decimals, windowOf, segmentGraph, lineFn, mis, LETTERS, type Draft, type Win } from "./util-k11-k4a";

// ---------------------------------------------------------------------------
// Glieder und Terme

export interface T {
  /** Zahlenfaktor (mit Vorzeichen) */
  c: number;
  /** Exponent von x (ganz oder halbzahlig), bei sin/cos nicht benutzt */
  e: number;
  k?: "sin" | "cos";
  /** Parameterbuchstabe als zusätzlicher Faktor */
  q?: string;
  /** Koeffizient ist c/π */
  piDiv?: boolean;
}
export type E = T[];

export const pw = (c: number, e: number, q?: string): T => ({ c, e, ...(q ? { q } : {}) });
export const trig = (k: "sin" | "cos", c = 1, piDiv = false): T => ({ c, e: 0, k, ...(piDiv ? { piDiv } : {}) });

const DEFAULT_ENV: Record<string, number> = { a: 2, b: 3, c: 5, k: 7, m: 11, p: 13, q: 17 };

export function evalE(f: E, x: number, env: Record<string, number> = DEFAULT_ENV): number {
  return f.reduce((s, t) => {
    const f0 = t.c * (t.piDiv ? 1 / Math.PI : 1) * (t.q ? env[t.q] : 1);
    if (t.k === "sin") return s + f0 * Math.sin(x);
    if (t.k === "cos") return s + f0 * Math.cos(x);
    return s + f0 * x ** t.e;
  }, 0);
}

/** Ableitung nach x (Glied für Glied) */
export function derivE(f: E): E {
  const out: E = [];
  for (const t of f) {
    if (t.k === "sin") out.push({ ...t, k: "cos" });
    else if (t.k === "cos") out.push({ ...t, c: -t.c, k: "sin" });
    else if (t.e !== 0) out.push({ ...t, c: r6(t.c * t.e), e: t.e - 1 });
  }
  return out;
}

/** Bruch aus Zahl (Nenner ≤ 12) oder null */
function fr(a: number): [number, number] | null {
  const r = ratio(a, 12);
  return r && r[1] > 1 ? r : null;
}
const texNum = (a: number) => { const [i, d] = String(r6(a)).split("."); return i + (d ? "{,}" + d : ""); };
const inpNum = (a: number) => String(r6(a)).replace(".", ",");
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const sup = (n: number) => (n < 0 ? "⁻" : "") + String(Math.abs(n)).split("").map((d) => SUP[Number(d)]).join("");

export interface Fmt {
  /** Variable (Standard x) */
  v?: string;
  /** Koeffizienten als Dezimalzahl statt Bruch (wo es geht) */
  dec?: boolean;
  /** negative ganze Exponenten: Bruch (Standard in TeX und Term-Feld: "frac") oder Potenz x⁻ⁿ */
  neg?: "frac" | "pow";
}

interface Parts { neg: boolean; tex: string; inp: string }

function coefParts(a: number, dec: boolean, bodyExists: boolean): { tex: string; inp: string } {
  if (bodyExists && a === 1) return { tex: "", inp: "" };
  const f = dec ? null : fr(a);
  if (f) return { tex: `\\frac{${f[0]}}{${f[1]}}`, inp: `${f[0]}/${f[1]}` };
  return { tex: texNum(a), inp: inpNum(a) };
}

function termParts(t: T, o: Fmt): Parts {
  const v = o.v ?? "x";
  const dec = o.dec ?? false;
  const neg = o.neg ?? "frac";
  const a = Math.abs(t.c);
  const q = t.q ?? "";
  const isNeg = t.c < 0;
  // Sinus/Kosinus
  if (t.k) {
    const fn = t.k;
    if (t.piDiv) return { neg: isNeg, tex: `\\frac{${a === 1 ? "1" : texNum(a)}}{\\pi}\\operatorname{${fn}}(${v})`, inp: `(${a === 1 ? "1" : inpNum(a)}/π)${fn}(${v})` };
    const c = coefParts(a, dec, true);
    return { neg: isNeg, tex: `${c.tex}${q}\\operatorname{${fn}}(${v})`, inp: `${c.inp}${q}${fn}(${v})` };
  }
  const e = t.e;
  const half = Math.abs(e % 1) === 0.5;
  if (e === 0) {
    const c = coefParts(a, dec, !!q);
    return { neg: isNeg, tex: (c.tex + q) || "1", inp: (c.inp + q) || "1" };
  }
  // Basis (ohne Koeffizient) für positive Exponenten
  const base = (ex: number): { tex: string; inp: string } => {
    const n = Math.floor(Math.abs(ex));
    if (!half) return n === 1 ? { tex: v, inp: v } : { tex: `${v}^{${n}}`, inp: v + sup(n) };
    if (n === 0) return { tex: `\\sqrt{${v}}`, inp: `√${v}` };
    if (n === 1) return { tex: `${v}\\sqrt{${v}}`, inp: `${v}√${v}` };
    return { tex: `${v}^{${n}}\\sqrt{${v}}`, inp: `${v}${sup(n)}√${v}` };
  };
  if (e > 0) {
    const b = base(e);
    const c = coefParts(a, dec, true);
    return { neg: isNeg, tex: c.tex + q + b.tex, inp: c.inp + q + b.inp };
  }
  // negativer Exponent
  if (neg === "pow" && !half) {
    const n = -e;
    const c = coefParts(a, dec, true);
    return { neg: isNeg, tex: `${c.tex}${q}${v}^{-${n}}`, inp: `${c.inp}${q}${v}${sup(e)}` };
  }
  const f = fr(a);
  const p = f ? f[0] : a, qd = f ? f[1] : 1;
  const b = base(-e);
  const numTex = (p === 1 ? "" : texNum(p)) + q || "1";
  const numInp = (p === 1 ? "" : inpNum(p)) + q || "1";
  const denTex = (qd === 1 ? "" : String(qd)) + b.tex;
  const denInp = (qd === 1 ? "" : String(qd)) + b.inp;
  const simple = qd === 1 && (!half && Math.floor(-e) >= 1) && !b.inp.includes("√");
  const denParen = simple || (qd === 1 && b.inp === `√${v}`) ? denInp : `(${denInp})`;
  return { neg: isNeg, tex: `\\frac{${numTex}}{${denTex}}`, inp: `${numInp}/${denParen}` };
}

function join(parts: Parts[], pick: "tex" | "inp"): string {
  if (!parts.length) return "0";
  return parts.map((p, k) => (p.neg ? "-" : k > 0 ? "+" : "") + p[pick]).join("");
}

/** TeX für den Formel-Baustein: 3x^{2}-\frac{1}{2}x+\sin(x) */
export function texE(f: E, o: Fmt = {}): string { return join(f.map((t) => termParts(t, o)), "tex"); }
/** Term-Feld-Text (answer, mistakes): 3x²−1/2x+sin(x) */
export function inpE(f: E, o: Fmt = {}): string { return join(f.map((t) => termParts(t, o)), "inp"); }

/** Vorschrift für coord.graphs (nur ohne Parameter) */
export function fnE(f: E): string {
  if (!f.length) return "0";
  const cf = (a: number): string => { const q = fr(a); return q ? `(${q[0]}/${q[1]})` : String(r6(a)); };
  const xn = (n: number) => (n === 1 ? "x" : `x^${n}`);
  return f.map((t, k) => {
    const a = Math.abs(t.c);
    const sgn = t.c < 0 ? "-" : k > 0 ? "+" : "";
    const coef = t.piDiv ? `${cf(a)}/pi*` : a === 1 ? "" : `${cf(a)}*`;
    if (t.k) return `${sgn}${coef}${t.k}(x)`;
    if (t.e === 0) return `${sgn}${cf(a)}`;
    const n = Math.floor(Math.abs(t.e));
    if (t.e % 1 === 0) return t.e > 0 ? `${sgn}${coef}${xn(t.e)}` : `${sgn}${cf(a)}/${xn(-t.e)}`;
    const root = n === 0 ? "sqrt(x)" : `${xn(n)}*sqrt(x)`;
    return t.e > 0 ? `${sgn}${coef}${root}` : `${sgn}${cf(a)}/(${root})`;
  }).join("");
}

/** Hilfsobjekt: Term mit allem, was Generatoren brauchen */
export interface Fx {
  f: E;
  tex: string;
  inp: string;
  fn: string;
  val: (x: number) => number;
  d: Fx | null;
}
export function fx(f: E, o: Fmt = {}): Fx {
  const df = derivE(f);
  return { f, tex: texE(f, o), inp: inpE(f, o), fn: fnE(f), val: (x) => r6(evalE(f, x)), d: df.length || f.length ? fxLeaf(df, o) : null };
}
function fxLeaf(f: E, o: Fmt): Fx {
  return { f, tex: texE(f, o), inp: inpE(f, o), fn: fnE(f), val: (x) => r6(evalE(f, x)), d: null };
}
/** Ableitung als Fx (Term, Text, Wert) */
export const dOf = (f: E, o: Fmt = {}): Fx => fxLeaf(derivE(f), o);

/** Glieder von f an der Stelle x0 als Rechentext („2 · (−3) + 4“), für den ersten Teilschritt im zweiten Tipp. */
export function substTerms(f: E, x0: number): string {
  return f.map((tm) => {
    const a = Math.abs(tm.c);
    const body = (() => {
      if (tm.e === 0) return fmt(a);
      const val = x0 < 0 ? `(${fmt(x0)})` : fmt(x0);
      const base = tm.e === 1 ? val : Math.abs(tm.e % 1) === 0 && tm.e > 0 ? `${val}${sup(tm.e)}` : `${val}^(${fmt(tm.e)})`;
      return (a === 1 ? "" : `${fmt(a)} · `) + base;
    })();
    return { neg: tm.c < 0, body };
  }).map((p, i) => (i === 0 ? (p.neg ? "−" : "") + p.body : ` ${p.neg ? "−" : "+"} ${p.body}`)).join("");
}

// ---------------------------------------------------------------------------
// Term-Lücken

export interface TermMist { term: string; message: string; why?: string; tag?: string; short?: string; code?: string; row?: number; rule?: string; next?: string }
export interface TgOpts {
  vars?: string[];
  form?: TermGap["form"];
  powers?: boolean;
  fraction?: boolean;
  roots?: boolean;
  trig?: boolean;
  pi?: boolean;
  width?: number;
  mistakes?: TermMist[];
}

/** Term-Lücke; Fehlerterme, die als richtig gelten oder nicht lesbar sind, fallen weg */
export function tg(answer: string, o: TgOpts = {}): TermGap {
  const { mistakes, ...rest } = o;
  const gap: TermGap = { gap: "term", answer, ...rest };
  if (mistakes?.length) {
    const a = parseTerm(answer);
    const seen: string[] = [];
    const ok = mistakes.filter((m) => {
      const w = parseTerm(m.term);
      if (!w.ok || !a.ok || equivalentTerms(w.node, a.node) || seen.includes(m.term)) return false;
      seen.push(m.term);
      return true;
    }).map((m) => ({ row: 0, ...m }));
    if (ok.length) gap.mistakes = ok;
  }
  return gap;
}

/** Formel mit Lücken (Reihenfolge der \slot im TeX = Reihenfolge der Slots) */
export const slotMath = (tex: string, slots: MathSlot[]): MathContent => ({ t: "math", tex, slots });

// ---------------------------------------------------------------------------
// typische Ableitungsfehler (ein Glied ändern)

export type WK = "exp" | "factor" | "swap" | "const" | "lin" | "sign" | "bigger" | "drop";
export interface Wrong { kind: WK; d: E; message: string; why: string; tag: string; short: string; code: string }

const MSG: Record<WK, { message: string; why: string; tag: string; short: string; code: string }> = {
  exp: { message: "Der Exponent wird um 1 kleiner.", why: "Der Faktor nach vorn stimmt, aber die Hochzahl ist gleich geblieben.", tag: "Exponent nicht verringert", short: "Hochzahl um 1 verkleinern.", code: "regel.exp-nicht-kleiner" },
  factor: { message: "Die Hochzahl kommt als Faktor nach vorn.", why: "Der Exponent ist richtig verkleinert, aber die alte Hochzahl fehlt als Faktor.", tag: "Faktor vergessen", short: "Hochzahl als Faktor nach vorn.", code: "regel.faktor-fehlt" },
  swap: { message: "Faktor und Exponent: n · xⁿ⁻¹ – nicht (n − 1) · xⁿ.", why: "Die beiden Zahlen sind vertauscht: Der Faktor ist die alte Hochzahl, der neue Exponent ist um 1 kleiner.", tag: "vertauscht", short: "Faktor = alte Hochzahl, neue Hochzahl = um 1 kleiner.", code: "regel.vertauscht" },
  const: { message: "Eine Zahl ohne x hat die Ableitung 0; sie fällt weg.", why: "Das Glied ohne x bleibt in deiner Ableitung stehen.", tag: "Konstante bleibt", short: "Konstante Glieder fallen weg.", code: "regel.konstante" },
  lin: { message: "Die Ableitung von c · x ist c.", why: "Bei einem Glied mit x¹ ist der Faktor die Ableitung – x selbst fällt weg.", tag: "x bleibt stehen", short: "Aus c · x wird c.", code: "regel.linear" },
  sign: { message: "Die Hochzahl kommt mit ihrem Vorzeichen nach vorn.", why: "Der Exponent ist negativ, also auch der Faktor.", tag: "Vorzeichen", short: "Negative Hochzahl = negativer Faktor.", code: "regel.vorzeichen" },
  drop: { message: "Jedes Glied wird abgeleitet – hier fehlt eines.", why: "Ein Glied der Funktion taucht in deiner Ableitung nicht mehr auf.", tag: "Glied fehlt", short: "Alle Glieder ableiten.", code: "regel.glied-fehlt" },
  bigger: { message: "Der Exponent wird um 1 kleiner: bei −2 ist das −3.", why: "Bei negativen Hochzahlen wird −2 − 1 = −3, nicht −1.", tag: "Exponent größer", short: "Exponent minus 1, auch bei negativen Hochzahlen.", code: "regel.exp-groesser" },
};

/** Fehlerhafte Ableitungen von f: je Glied höchstens eine Änderung */
export function wrongDerivs(f: E, kinds: WK[] = ["exp", "factor", "swap", "const", "lin", "sign", "bigger"]): Wrong[] {
  const out: Wrong[] = [];
  const good = f.map((t) => derivE([t])[0] ?? null);
  f.forEach((t, i) => {
    if (t.k) return;
    if (kinds.includes("drop") && f.length > 1 && good[i]) out.push({ kind: "drop", d: good.filter((g, j) => j !== i && g) as E, ...MSG.drop });
    const make = (kind: WK, repl: T | null) => {
      const d = good.map((g, j) => (j === i ? repl : g)).filter((g): g is T => !!g);
      const half = Math.abs(t.e % 1) === 0.5;
      const base = MSG[kind];
      const ntxt = (v: number) => fmt(r6(v));
      const halfTxt = (v: number) => { const r = fr(v); return r ? `${r[0]}/${r[1]}` : ntxt(v); };
      const alt = half && kind === "exp" ? { message: "Aus x^(1/2) wird x^(−1/2): Die Wurzel steht danach im Nenner.", why: "Die Hochzahl wurde nicht um 1 verkleinert; bei ½ entsteht −½, also 1 : √x.", short: "Hochzahl −½ heißt: Wurzel im Nenner." }
        : half && kind === "factor" ? { message: `Die Hochzahl ${halfTxt(Math.abs(t.e))} kommt als Faktor nach vorn: Ein Faktor ${halfTxt(Math.abs(t.e))} fehlt.`, why: `Der Faktor ${halfTxt(Math.abs(t.e))} fehlt.`, short: `Faktor ${halfTxt(Math.abs(t.e))} nicht vergessen.` }
          : kind === "bigger" ? { message: `Der Exponent wird um 1 kleiner: bei ${ntxt(t.e)} ist das ${ntxt(t.e - 1)}.`, why: `Bei negativen Hochzahlen wird ${ntxt(t.e)} − 1 = ${ntxt(t.e - 1)}, nicht ${ntxt(t.e + 1)}.`, short: "Exponent minus 1, auch bei negativen Hochzahlen." }
            : {};
      out.push({ kind, d, ...base, ...alt });
    };
    const e = t.e;
    if (e === 0 && kinds.includes("const")) make("const", { ...t, c: t.c });
    if (e === 1 && kinds.includes("lin")) make("lin", { ...t, c: t.c / Math.abs(t.c || 1), e: 1 });
    if (e === 1 && kinds.includes("lin")) make("lin", { ...t, c: t.c, e: 1 });
    if (e !== 0 && e !== 1 && kinds.includes("exp")) make("exp", { ...t, c: r6(t.c * e), e });
    if (e !== 0 && e !== 1 && kinds.includes("factor")) make("factor", { ...t, c: t.c, e: e - 1 });
    if (e >= 2 && Math.abs(t.c) === 1 && kinds.includes("swap") && e - 1 !== 1) make("swap", { ...t, c: r6(e - 1), e });
    if (e < 0 && e % 1 === 0 && kinds.includes("sign")) make("sign", { ...t, c: r6(-t.c * e), e: e - 1 });
    if (e <= -2 && e % 1 === 0 && kinds.includes("bigger")) make("bigger", { ...t, c: r6(t.c * e), e: e + 1 });
  });
  // doppelte Terme (gleicher Text) entfernen
  const seen = new Set<string>();
  return out.filter((w) => { const key = inpE(w.d); if (seen.has(key)) return false; seen.add(key); return true; });
}

/** Fehlerterme für ein Term-Feld aus wrongDerivs */
export function termMistakes(f: E, o: Fmt = {}, kinds?: WK[], max = 4, row = 0): TermMist[] {
  return wrongDerivs(f, kinds).slice(0, max).map((w) => ({ term: inpE(w.d, o), message: w.message, why: w.why, tag: w.tag, short: w.short, code: w.code, row }));
}

// ---------------------------------------------------------------------------
// Sonstiges

/** Zahlenlücke, ganz und ohne Komma */
export const int = (answer: number, extra: Partial<NumberGap> = {}) => num(answer, { decimal: false, ...extra });

/** Lösungsmengen-Feld (Zahlen oder Paare) */
export function solset(answer: number[] | [number, number][], extra: Partial<SolutionSet> = {}): SolutionSet {
  return { t: "solset", answer: answer as never, signed: true, ...extra };
}

/** in Text: Formel */
export const dollars = (tex: string) => `$${tex}$`;

/** Variablenwahl (Name + Buchstabe) */
export type Inl = Inline;
export type Cnt = Content;
export type Mis = Mistake;
