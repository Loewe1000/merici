// Jahrgang 12/13 · Kapitel 3 (3.6–3.8, Agent C): Helfer für Integralfunktionen, Rotationskörper, uneigentliche Integrale.
// Siehe scratchpad q/DESIGN-KAP3.md §0.3 (§6). Erweiterungen NUR additiv am Dateiende.
//
// §1 Exakte Brüche Q (kein Gleitkomma, beliebige Nenner) und Polynome QP mit Bruchkoeffizienten
//    (Stammfunktion, bestimmtes Integral, TeX, Term-Feld-Text, coord-Vorschrift)
// §2 Exakte Werte ExV = r + p·π + Σ c·e^s (Anzeige TeX/Term-Feld-Text, Zahlenwert)
// §3 Aufgabenbausteine: Term-Feld mit festen Tasten (TG), Zahlfeld (NG), Fenster für Graphen, Hilfen für Lösungswege

import { type NumberGap, type Rng, type TermGap, type Content } from "../types";
import { equivalentTerms, parseTerm } from "@schule/luecken/src/content/term";
import { N, T, tm, pm, cl, choiceOf, selGap, type Opt } from "./util-k12-k2c";
import { sample, shuffle, pick, randInt, retry, step, wl, text } from "./util-k8-k4";
import type { Coord } from "./util-k8-k4";
import { texNum } from "@schule/luecken/src/content/math";

export { N, T, tm, pm, cl, choiceOf, selGap, sample, shuffle, pick, randInt, retry, step, wl, text, texNum };
export type { Opt, Coord };

// ===========================================================================
// §1 Brüche und Polynome

export interface Q { n: number; d: number }
const gcd = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; };
/** Bruch n/d, gekürzt, Nenner > 0 */
export const Qn = (n: number, d = 1): Q => { const g = gcd(n, d); const s = d < 0 ? -1 : 1; return { n: (s * n) / g + 0, d: (s * d) / g }; };
export const Q0: Q = { n: 0, d: 1 };
export const Q1: Q = { n: 1, d: 1 };
export const qAdd = (a: Q, b: Q): Q => Qn(a.n * b.d + b.n * a.d, a.d * b.d);
export const qSub = (a: Q, b: Q): Q => Qn(a.n * b.d - b.n * a.d, a.d * b.d);
export const qMul = (a: Q, b: Q): Q => Qn(a.n * b.n, a.d * b.d);
export const qDiv = (a: Q, b: Q): Q => Qn(a.n * b.d, a.d * b.n);
export const qNeg = (a: Q): Q => Qn(-a.n, a.d);
export const qAbs = (a: Q): Q => Qn(Math.abs(a.n), a.d);
export const qVal = (a: Q): number => a.n / a.d;
export const qIsZero = (a: Q): boolean => a.n === 0;
export const qIsInt = (a: Q): boolean => a.d === 1;
export const qEq = (a: Q, b: Q): boolean => a.n === b.n && a.d === b.d;
export const qSign = (a: Q): -1 | 0 | 1 => (a.n === 0 ? 0 : a.n > 0 ? 1 : -1);
export const qPow = (a: Q, k: number): Q => { let r = Q1; for (let i = 0; i < Math.abs(k); i++) r = qMul(r, a); return k < 0 ? qDiv(Q1, r) : r; };
/** Dezimalzahl (≤ 6 Stellen) → Bruch */
export const qFrom = (v: number): Q => { const s = 1e6; return Qn(Math.round(v * s), s); };
/** Q als TeX: 3, -3, \frac{1}{2}, -\frac{1}{2} */
export const qTex = (a: Q): string => (a.n < 0 ? "-" : "") + (a.d === 1 ? String(Math.abs(a.n)) : `\\frac{${Math.abs(a.n)}}{${a.d}}`);
/** in Klammern, wenn negativ */
export const qTexP = (a: Q): string => (a.n < 0 ? `\\left(${qTex(a)}\\right)` : qTex(a));
/** Q als Term-Feld-Text: 3, -3, 1/2 */
export const qInp = (a: Q): string => (a.n < 0 ? "-" : "") + (a.d === 1 ? String(Math.abs(a.n)) : `${Math.abs(a.n)}/${a.d}`);
/** Q als Text mit Dezimalkomma, wenn abbrechend, sonst Bruch (Fließtext; Minus „−“) */
export function qText(a: Q): string {
  const s = a.n < 0 ? "−" : "";
  let d = a.d, twos = 0, fives = 0;
  while (d % 2 === 0) { d /= 2; twos++; }
  while (d % 5 === 0) { d /= 5; fives++; }
  if (d === 1 && a.d !== 1 && a.d <= 20) return s + String(Math.abs(qVal(a))).replace(".", ",");
  return s + (a.d === 1 ? String(Math.abs(a.n)) : `${Math.abs(a.n)}/${a.d}`);
}
/** Dezimalzahl mit Komma für Texte (Minus „−“) */
/** Faktoren als TeX-Produkt, Faktor 1 entfällt (nicht, wenn alle 1 sind) */
export const prodTex = (...f: (string | number)[]): string => { const l = f.map(String).filter((x) => x !== "1"); return l.length ? l.join("\\cdot ") : "1"; };
/** Dezimalzahl mit Komma für Texte (Minus „−“) */
export const dec = (v: number): string => String(cl(v)).replace("-", "−").replace(".", ",");
/** Dezimalzahl als TeX */
export const dtex = (v: number): string => texNum(cl(v));
/** abbrechende Dezimalzahl? (≤ 3 Stellen) */
export const isTerminating = (a: Q): boolean => { let d = a.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1 && a.d <= 1000; };

/** Polynom mit Bruchkoeffizienten, Koeffizienten aufsteigend */
export type QP = Q[];
export const qpTrim = (p: QP): QP => { const o = [...p]; while (o.length > 1 && qIsZero(o[o.length - 1])) o.pop(); return o.length ? o : [Q0]; };
export const qp = (...cs: (number | Q)[]): QP => qpTrim(cs.map((c) => (typeof c === "number" ? qFrom(c) : c)));
export const qpFromNums = (p: number[]): QP => qpTrim(p.map(qFrom));
export const qpAdd = (a: QP, b: QP): QP => { const n = Math.max(a.length, b.length); const o: QP = []; for (let i = 0; i < n; i++) o.push(qAdd(a[i] ?? Q0, b[i] ?? Q0)); return qpTrim(o); };
export const qpScale = (a: QP, k: Q): QP => qpTrim(a.map((c) => qMul(c, k)));
export const qpSub = (a: QP, b: QP): QP => qpAdd(a, qpScale(b, Qn(-1)));
export const qpMul = (a: QP, b: QP): QP => { const o: QP = new Array(a.length + b.length - 1).fill(Q0); a.forEach((x, i) => b.forEach((y, j) => { o[i + j] = qAdd(o[i + j], qMul(x, y)); })); return qpTrim(o); };
export const qpPow = (a: QP, k: number): QP => { let r: QP = [Q1]; for (let i = 0; i < k; i++) r = qpMul(r, a); return r; };
export const qpDeg = (a: QP): number => qpTrim(a).length - 1;
export const qpEval = (a: QP, x: Q): Q => { let r = Q0; for (let i = a.length - 1; i >= 0; i--) r = qAdd(qMul(r, x), a[i]); return r; };
export const qpVal = (a: QP, x: number): number => { let r = 0; for (let i = a.length - 1; i >= 0; i--) r = r * x + qVal(a[i]); return r; };
/** Stammfunktion ohne Konstante */
export const qpInt = (a: QP): QP => qpTrim([Q0, ...a.map((c, i) => qDiv(c, Qn(i + 1)))]);
export const qpDer = (a: QP): QP => qpTrim(a.slice(1).map((c, i) => qMul(c, Qn(i + 1))));
/** bestimmtes Integral von a bis b (exakt) */
export const qpDef = (a: QP, lo: Q, hi: Q): Q => { const F = qpInt(a); return qSub(qpEval(F, hi), qpEval(F, lo)); };
/** Nullstellen als Bruch: Polynom aus Wurzeln */
export const qpRoots = (roots: (number | Q)[], lead: number | Q = 1): QP => roots.reduce<QP>((p, r) => qpMul(p, [qNeg(typeof r === "number" ? qFrom(r) : r), Q1]), [typeof lead === "number" ? qFrom(lead) : lead]);

function qpTerms(p: QP): [Q, number][] {
  return qpTrim(p).map((c, i) => [c, i] as [Q, number]).filter(([c]) => !qIsZero(c)).reverse();
}
const xPow = (v: string, i: number) => (i === 0 ? "" : i === 1 ? v : `${v}^{${i}}`);
const xPowI = (v: string, i: number) => (i === 0 ? "" : i === 1 ? v : `${v}^${i}`);
/** Glied c·body als TeX: \frac{2x^{3}}{3}; Koeffizient 1 entfällt (nur mit body) */
export function termTex(c: Q, body: string): string {
  const n = Math.abs(c.n);
  const num = body && n === 1 ? body : String(n) + body;
  const core = c.d === 1 ? num : `\\frac{${num}}{${c.d}}`;
  return (c.n < 0 ? "-" : "") + core;
}
/** Glied c·body als Term-Feld-Text: 2x^3/3 */
export function termInp(c: Q, body: string): string {
  const n = Math.abs(c.n);
  const num = body && n === 1 ? body : String(n) + body;
  return (c.n < 0 ? "-" : "") + num + (c.d === 1 ? "" : `/${c.d}`);
}
const joinSigned = (parts: string[]): string => parts.reduce((s, t, i) => s + (i > 0 && !t.startsWith("-") ? "+" : "") + t, "");
export function qpTex(p: QP, v = "x"): string {
  const ts = qpTerms(p);
  return ts.length ? joinSigned(ts.map(([c, i]) => termTex(c, xPow(v, i)))) : "0";
}
export function qpInp(p: QP, v = "x"): string {
  const ts = qpTerms(p);
  return ts.length ? joinSigned(ts.map(([c, i]) => termInp(c, xPowI(v, i)))) : "0";
}
/** Vorschrift für coord.graphs (Dezimalzahlen) */
export function qpFn(p: QP): string {
  const ts = qpTerms(p);
  if (!ts.length) return "0";
  return ts.map(([c, i], k) => {
    const v = cl(Math.abs(qVal(c)), 6);
    const body = i === 0 ? "" : i === 1 ? "x" : `x^${i}`;
    return (c.n < 0 ? "-" : k > 0 ? "+" : "") + (body ? (v === 1 ? "" : `${v}*`) : String(v)) + body;
  }).join("");
}
/** Polynom in einer Klammer, wenn mehrere Glieder (TeX) */
export const qpTexP = (p: QP, v = "x"): string => (qpTerms(p).length > 1 ? `\\left(${qpTex(p, v)}\\right)` : qpTex(p, v));
export const qpNTerms = (p: QP): number => qpTerms(p).length;

// ===========================================================================
// §2 Exakte Werte: r + p·π + Σ c·e^s  (r, p, c, s rational)

export interface ExV { r: Q; pi: Q; es: { c: Q; s: Q }[] }
export const ex = (r: Q | number = Q0): ExV => ({ r: typeof r === "number" ? qFrom(r) : r, pi: Q0, es: [] });
export const exPi = (p: Q | number): ExV => ({ r: Q0, pi: typeof p === "number" ? qFrom(p) : p, es: [] });
export const exE = (c: Q | number, s: Q | number): ExV => exNorm({ r: Q0, pi: Q0, es: [{ c: typeof c === "number" ? qFrom(c) : c, s: typeof s === "number" ? qFrom(s) : s }] });
function exNorm(a: ExV): ExV {
  let r = a.r;
  const m = new Map<string, { c: Q; s: Q }>();
  for (const t of a.es) {
    if (qIsZero(t.c)) continue;
    if (qIsZero(t.s)) { r = qAdd(r, t.c); continue; }
    const key = `${t.s.n}/${t.s.d}`;
    const cur = m.get(key);
    m.set(key, cur ? { c: qAdd(cur.c, t.c), s: t.s } : t);
  }
  const es = [...m.values()].filter((t) => !qIsZero(t.c)).sort((x, y) => qVal(x.s) - qVal(y.s));
  return { r, pi: a.pi, es };
}
export const exAdd = (a: ExV, b: ExV): ExV => exNorm({ r: qAdd(a.r, b.r), pi: qAdd(a.pi, b.pi), es: [...a.es, ...b.es] });
export const exScale = (a: ExV, k: Q | number): ExV => { const q = typeof k === "number" ? qFrom(k) : k; return exNorm({ r: qMul(a.r, q), pi: qMul(a.pi, q), es: a.es.map((t) => ({ c: qMul(t.c, q), s: t.s })) }); };
export const exSub = (a: ExV, b: ExV): ExV => exAdd(a, exScale(b, -1));
export const exVal = (a: ExV): number => qVal(a.r) + qVal(a.pi) * Math.PI + a.es.reduce((s, t) => s + qVal(t.c) * Math.exp(qVal(t.s)), 0);
/** nur eine rationale Zahl? */
export const exIsRat = (a: ExV): boolean => qIsZero(a.pi) && a.es.length === 0;
const sTex = (s: Q): string => (qEq(s, Q1) ? "" : `^{${qTex(s)}}`);
const sInp = (s: Q): string => (qEq(s, Q1) ? "" : `^(${qInp(s)})`);
/** Summanden (Reihenfolge: Zahl, π, e-Terme) */
function exParts(a: ExV, kind: "tex" | "inp"): string[] {
  const parts: string[] = [];
  const f = kind === "tex" ? termTex : termInp;
  if (!qIsZero(a.r)) parts.push(kind === "tex" ? qTex(a.r) : qInp(a.r));
  if (!qIsZero(a.pi)) parts.push(f(a.pi, kind === "tex" ? "\\pi" : "π"));
  for (const t of a.es) parts.push(f(t.c, kind === "tex" ? `e${sTex(t.s)}` : `e${sInp(t.s)}`));
  return parts;
}
export const exTex = (a: ExV): string => { const p = exParts(a, "tex"); return p.length ? joinSigned(p) : "0"; };
export const exInp = (a: ExV): string => { const p = exParts(a, "inp"); return p.length ? joinSigned(p) : "0"; };
/** in Klammern, wenn Summe */
export const exTexP = (a: ExV): string => (exParts(a, "tex").length > 1 || exTex(a).startsWith("-") ? `\\left(${exTex(a)}\\right)` : exTex(a));
/** Anzeige im Fließtext (Unicode) */
export function exText(a: ExV): string {
  if (exIsRat(a)) return qText(a.r);
  return exInp(a).replace(/-/g, "−").replace(/e\^\(([^)]*)\)/g, (_m, s: string) => `e^${s}`);
}

// ===========================================================================
// §3 Aufgabenbausteine

/** Tasten für Term-Felder dieses Kapitels: in ALLEN Feldern eines Schritts gleich (die Tasten verraten nichts) */
export interface Keys { exp?: boolean; ln?: boolean; powers?: boolean; roots?: boolean; trig?: boolean; pi?: boolean; fraction?: boolean }
export const KEYS_ALL: Keys = { exp: true, ln: true, powers: true, roots: true, fraction: true };
/** Term-Feld mit festen Tasten */
export function TG(answer: string, vars: string[], mistakes: ReturnType<typeof tm>[] = [], keys: Keys = KEYS_ALL, extra: Partial<TermGap> = {}): TermGap {
  const gap = T(answer, mistakes, { vars, ...keys, ...extra });
  // T setzt exp/ln immer; hier die Wahl des Blocks übernehmen
  if (!keys.exp) delete gap.exp;
  if (!keys.ln) delete gap.ln;
  if (!keys.powers) delete gap.powers;
  if (!keys.roots) delete gap.roots;
  if (!keys.trig) delete gap.trig;
  if (!keys.pi) delete gap.pi;
  return gap;
}
/** Konstante (ohne Variable), exakt */
export const TC = (answer: string, mistakes: ReturnType<typeof tm>[] = [], keys: Keys = KEYS_ALL, extra: Partial<TermGap> = {}): TermGap => TG(answer, ["x"], mistakes, keys, { exact: true, ...extra });
/** Zahlfeld (Dezimalkomma, Minus) mit Einheit hinter dem Feld (optional) */
export function NG(answer: number, mistakes: Parameters<typeof N>[1] = [], extra: Partial<NumberGap> = {}): NumberGap { return N(answer, mistakes, extra); }

/** Fehlerterm nur, wenn er von der Lösung abweicht */
export function sameTerm(a: string, b: string, keys: Keys = KEYS_ALL): boolean {
  const o = { exp: keys.exp ?? true, ln: keys.ln ?? true };
  const x = parseTerm(a, o), y = parseTerm(b, o);
  return x.ok && y.ok && equivalentTerms(x.node, y.node);
}

/** Zeilenumbruch-Kette in TeX */
export const aligned = (rows: string[]): string => `\\begin{aligned}${rows.join(" \\\\ ")}\\end{aligned}`;
/** Differenzial-dx */
export const DX = "\\,\\mathrm{d}x";

/** Fenster ganzzahlig: Achsenwerte, in denen alle Punkte (Randabstand ≥ pad) liegen */
export interface Win { xMin: number; xMax: number; yMin: number; yMax: number; xStep: number; yStep: number }
const NICE = [0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100];
const niceStep = (span: number, maxTicks = 12): number => NICE.find((s) => span / s <= maxTicks) ?? 100;
/** Fenster aus Grenzen: x von lo bis hi, y von lo bis hi, jeweils mit Rand 10 %; Achsenschritt rund, Grenzen Vielfache des Schritts */
export function window2(xLo: number, xHi: number, yLo: number, yHi: number, o: { padX?: number; padY?: number; keepZero?: boolean } = {}): Win {
  if (o.keepZero !== false) { xLo = Math.min(xLo, 0); xHi = Math.max(xHi, 0); yLo = Math.min(yLo, 0); yHi = Math.max(yHi, 0); }
  const sx = Math.max(xHi - xLo, 1e-6), sy = Math.max(yHi - yLo, 1e-6);
  const px = o.padX ?? sx * 0.12, py = o.padY ?? sy * 0.12;
  const xStep = niceStep(sx + 2 * px), yStep = niceStep(sy + 2 * py);
  const xMin = Math.floor((xLo - px) / xStep + 1e-9) * xStep, xMax = Math.ceil((xHi + px) / xStep - 1e-9) * xStep;
  const yMin = Math.floor((yLo - py) / yStep + 1e-9) * yStep, yMax = Math.ceil((yHi + py) / yStep - 1e-9) * yStep;
  return { xMin: cl(xMin), xMax: cl(xMax), yMin: cl(yMin), yMax: cl(yMax), xStep, yStep };
}
export function coordOf(w: Win, extra: Partial<Coord> = {}): Coord {
  return { t: "coord", xMin: w.xMin, xMax: w.xMax, yMin: w.yMin, yMax: w.yMax, xStep: w.xStep, yStep: w.yStep, xLabelEvery: w.xStep, yLabelEvery: w.yStep, ...extra };
}
/** Punkt (x, y) liegt im Fenster, nicht auf dem Rand */
export const inside = (w: Win, x: number, y: number): boolean => x > w.xMin + 1e-9 && x < w.xMax - 1e-9 && y > w.yMin + 1e-9 && y < w.yMax - 1e-9;

/** Zeilen sammeln: Lösungsweg */
export type Worked = ReturnType<typeof wl>;
export const W = (title: string, t: string, math?: string, calc?: string[]): Worked => wl(title, t, math, calc);

/** Fehlerzahl nur, wenn sie von der Lösung abweicht */
export const nearly = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

/** Auswahl mit 3–4 Optionen, bei der die richtige nicht systematisch auffällt: Optionen in Zufallsreihenfolge (choiceOf mischt) */
export type { Content, Rng };

/** Kasus-sichere Namen für Funktionen: f, g, h, k, p (Kontext wählt) */
export const FNAMES = ["f", "g", "h", "k", "p"];

// ===========================================================================
// §4 Terme aus Gliedern: c·x^n, c·e^(r·x), c·sin(r·x), c·cos(r·x) (für Integralfunktionen)

export type TK =
  | { k: "pow"; c: Q; n: number }
  | { k: "exp"; c: Q; r: Q }
  | { k: "sin" | "cos"; c: Q; r: Q };
export type TL = TK[];
export const kPow = (c: number | Q, n: number): TK => ({ k: "pow", c: typeof c === "number" ? qFrom(c) : c, n });
export const kExp = (c: number | Q, r: number | Q): TK => ({ k: "exp", c: typeof c === "number" ? qFrom(c) : c, r: typeof r === "number" ? qFrom(r) : r });
export const kSin = (c: number | Q, r: number | Q): TK => ({ k: "sin", c: typeof c === "number" ? qFrom(c) : c, r: typeof r === "number" ? qFrom(r) : r });
export const kCos = (c: number | Q, r: number | Q): TK => ({ k: "cos", c: typeof c === "number" ? qFrom(c) : c, r: typeof r === "number" ? qFrom(r) : r });

/** Argument r·v als TeX: x, 2x, \frac{1}{2}x, -x */
function argTex(r: Q, v: string): string {
  if (qEq(r, Q1)) return v;
  if (qEq(r, Qn(-1))) return `-${v}`;
  return r.d === 1 ? `${r.n}${v}` : `${r.n < 0 ? "-" : ""}\\frac{${Math.abs(r.n)}}{${r.d}}${v}`;
}
function argInp(r: Q, v: string): string {
  if (qEq(r, Q1)) return v;
  if (qEq(r, Qn(-1))) return `-${v}`;
  return r.d === 1 ? `${r.n}${v}` : `(${qInp(r)})${v}`;
}
const bodyTex = (t: TK, v: string): string => (t.k === "pow" ? xPow(v, t.n) : t.k === "exp" ? `e^{${argTex(t.r, v)}}` : `\\${t.k}\\left(${argTex(t.r, v)}\\right)`);
const bodyInp = (t: TK, v: string): string => (t.k === "pow" ? xPowI(v, t.n) : t.k === "exp" ? `e^(${argInp(t.r, v)})` : `${t.k}(${argInp(t.r, v)})`);
export function tlTex(ts: TL, v = "x"): string {
  return ts.length ? joinSigned(ts.map((t) => (t.k === "pow" && t.n === 0 ? qTex(t.c) : termTex(t.c, bodyTex(t, v))))) : "0";
}
export function tlInp(ts: TL, v = "x"): string {
  return ts.length ? joinSigned(ts.map((t) => (t.k === "pow" && t.n === 0 ? qInp(t.c) : termInp(t.c, bodyInp(t, v))))) : "0";
}
export function tlFn(ts: TL): string {
  return ts.map((t, i) => {
    const c = qVal(t.c);
    const body = t.k === "pow" ? (t.n === 0 ? "1" : `x^${t.n}`) : t.k === "exp" ? `exp(${cl(qVal(t.r))}*x)` : `${t.k}(${cl(qVal(t.r))}*x)`;
    return (c < 0 ? "-" : i > 0 ? "+" : "") + `${cl(Math.abs(c), 6)}*${body}`;
  }).join("") || "0";
}
export const tlVal = (ts: TL, x: number): number => ts.reduce((s, t) => s + qVal(t.c) * (t.k === "pow" ? x ** t.n : t.k === "exp" ? Math.exp(qVal(t.r) * x) : t.k === "sin" ? Math.sin(qVal(t.r) * x) : Math.cos(qVal(t.r) * x)), 0);
/** Stammfunktion ohne Konstante (c·e^(rx) → c/r·e^(rx) …) */
export function tlInt(ts: TL): TL {
  return ts.map((t): TK => {
    if (t.k === "pow") return { k: "pow", c: qDiv(t.c, Qn(t.n + 1)), n: t.n + 1 };
    if (t.k === "exp") return { k: "exp", c: qDiv(t.c, t.r), r: t.r };
    if (t.k === "sin") return { k: "cos", c: qNeg(qDiv(t.c, t.r)), r: t.r };
    return { k: "sin", c: qDiv(t.c, t.r), r: t.r };
  });
}
/** Ableitung (nur zum Prüfen) */
export function tlDer(ts: TL): TL {
  return ts.flatMap((t): TK[] => {
    if (t.k === "pow") return t.n === 0 ? [] : [{ k: "pow", c: qMul(t.c, Qn(t.n)), n: t.n - 1 }];
    if (t.k === "exp") return [{ k: "exp", c: qMul(t.c, t.r), r: t.r }];
    if (t.k === "sin") return [{ k: "cos", c: qMul(t.c, t.r), r: t.r }];
    return [{ k: "sin", c: qNeg(qMul(t.c, t.r)), r: t.r }];
  });
}
/** Stelle: rational r + p·π */
export interface Pt { r: Q; pi: Q }
/** exakter Wert des Terms an einer Stelle; trig nur, wenn r·(p·π) ein Vielfaches von π/2 ist */
export function tlEx(ts: TL, at: Pt): ExV {
  let out = ex(0);
  const hasPi = !qIsZero(at.pi);
  for (const t of ts) {
    if (t.k === "pow") {
      if (!hasPi) out = exAdd(out, ex(qMul(t.c, qPow(at.r, t.n))));
      else if (t.n === 0) out = exAdd(out, ex(t.c));
      else if (t.n === 1 && qIsZero(at.r)) out = exAdd(out, exPi(qMul(t.c, at.pi)));
      else throw new Error("tlEx: Potenz an π-Stelle");
    } else if (t.k === "exp") {
      if (hasPi) throw new Error("tlEx: exp an π-Stelle");
      out = exAdd(out, exE(t.c, qMul(t.r, at.r)));
    } else {
      if (!qIsZero(at.r)) throw new Error("tlEx: trig an gemischter Stelle");
      const m = qMul(qMul(t.r, at.pi), Qn(2)); // Argument = m·π/2
      if (!qIsInt(m)) throw new Error("tlEx: trig-Argument kein Vielfaches von π/2");
      const q = ((m.n % 4) + 4) % 4;
      const sinV = [0, 1, 0, -1][q], cosV = [1, 0, -1, 0][q];
      out = exAdd(out, ex(qMul(t.c, Qn(t.k === "sin" ? sinV : cosV))));
    }
  }
  return out;
}
/** Term-Feld-Text von F(x) − F(u) (Konstante angehängt) */
export function withConst(inp: string, c: ExV): string {
  const s = exInp(c);
  return s === "0" ? inp : inp + (s.startsWith("-") ? "" : "+") + s;
}
export function withConstTex(tex: string, c: ExV): string {
  const s = exTex(c);
  return s === "0" ? tex : tex + (s.startsWith("-") ? "" : "+") + s;
}
