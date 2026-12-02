// Jahrgang 12/13 · Kapitel 7 (eA), Datei k12-k7b (7.2 Abstand Punkt–Gerade, 7.3 windschiefe Geraden): gemeinsame Bausteine für util-k12-k7b-*.ts.
// Baut NUR auf util-k12-k7.ts, util-k12-k7a.ts, util-k12-k6.ts auf (importieren, nichts ändern). Siehe scratchpad q/DESIGN-KAP7.md.

import type { Content, MathContent, MathGroup, Rng, Step } from "../types";
import {
  W, cl, fm, mx, mt, step, tn, tp, pt, fe, numStep, formStep as formStep0, ensure, givenLines, choiceOf, pick, shuffle, coin, randInt, retry, dotV, n2V, subV, addV, mulV, texVec, linT, joinTerms,
  distForm, distText, formField, texDistForm, type V3, type Pl, type DistForm, type WorkedLine,
} from "./util-k12-k7a";
import { sqrtForm, surdOf, q as qq } from "./util-k12-k7";
import { crossV, gcdV, isZeroV, singleFixed, multiFixed, ptInput, vecInput, ptText, lineGiven, type Wrong, type Opt5 } from "./util-k12-k6";

export {
  W, cl, fm, mx, mt, step, tn, tp, pt, fe, numStep, formStep as formStep0, ensure, givenLines, choiceOf, pick, shuffle, coin, randInt, retry, dotV, n2V, subV, addV, mulV, texVec, linT, joinTerms,
  distForm, distText, formField, texDistForm, sqrtForm, surdOf, qq, crossV, gcdV, isZeroV, singleFixed, multiFixed, ptInput, vecInput, ptText, lineGiven,
};
export type { Content, MathContent, Rng, V3, Pl, DistForm, WorkedLine, Wrong, Opt5 };

/** Step um den zweiten Tipp ergänzen (nur hintRetry, sonst unverändert) */
export const withRetry = (st: Step, hintRetry: string): Step => ({ ...st, hintRetry });

/** Zeilen untereinander (aligned), Zeilen enthalten ihr eigenes & */
export const al = (rows: readonly string[]): string => `\\begin{aligned}${rows.join("\\\\")}\\end{aligned}`;

/** Punkt einer Geraden P + t·u */
export const onLineAt = (P: readonly number[], u: readonly number[], t: number): V3 => addV(P, mulV(u, t));

/** Geradengleichung als Formel: g\colon\ \vec{x}=(…)+t\cdot(…); unit hinter jedem Vektor (u ohne Einheit, wenn uUnit fehlt) */
export const gTex = (name: string, P: readonly number[], u: readonly number[], par = "t", o: { unit?: string; uUnit?: string } = {}): string =>
  `${name}\\colon\\ \\vec{x}=${texVec(P, { unit: o.unit })}+${par}\\cdot ${texVec(u, { unit: o.uUnit })}`;

/** Spaltenvektor aus Differenz B − A in Klammerform (Zeile `\overrightarrow{AB}=(b₁−a₁…)=(…)`) */
export function diffRow(na: string, nb: string, A: readonly number[], B: readonly number[], unit?: string): string {
  const D = subV(B, A);
  const U = unit ? `\\,\\text{${unit}}` : "";
  const col = (c: readonly string[]) => `\\begin{pmatrix}${c.join("\\\\")}\\end{pmatrix}`;
  return `\\overrightarrow{${na}${nb}}=${col(D.map((_, i) => `${tn(B[i])}-${tp(A[i])}`))}${U}=${texVec(D, { unit })}`;
}

/** Skalarprodukt in drei Zeilen: lhs = Vektor · Vektor = Produkte = Wert (negative Faktoren in Klammern); unit nur hinter dem Wert */
export function dotRows(lhs: string, a: readonly number[], b: readonly number[], o: { unitA?: string; unitB?: string; unitOut?: string } = {}): string {
  const prods = a.map((x, i) => x * b[i]);
  const val = prods.reduce((s, x) => s + x, 0);
  const uo = o.unitOut ? `\\,\\text{${o.unitOut}}` : "";
  return al([
    `${lhs}&=${texVec(a, { unit: o.unitA })}\\cdot ${texVec(b, { unit: o.unitB })}`,
    `&=${joinTerms(prods.map((x) => tn(x)))}`,
    `&=${tn(cl(val))}${uo}`,
  ]);
}

/** Betrag eines Vektors mit eingesetzten Zahlen: \sqrt{a²+b²+c²}=\sqrt{n}=… (Ganzzahl oder a√b, unit hinter jeder Zeile) */
export function lenRows(lhs: string, v: readonly number[], unit?: string): string {
  const n2 = n2V(v);
  const Un = unit ? `\\,\\text{${unit}}` : "";
  const sq = v.map((x) => `${tp(x)}^{2}`).join("+");
  const sf = sqrtForm(n2);
  const res = sf.b === 1 ? tn(sf.a) : sf.a === 1 ? `\\sqrt{${tn(sf.b)}}` : `${tn(sf.a)}\\sqrt{${tn(sf.b)}}`;
  const rows = [`${lhs}&=\\sqrt{${sq}}`, `&=\\sqrt{${tn(n2)}}`];
  if (res !== `\\sqrt{${tn(n2)}}`) rows.push(`&=${res}${Un}`);
  else rows[1] += Un;
  return al(rows);
}

/** Einsetz-Fehlerkarte: Antwort ≠ Wert, sonst keine */
export const feIf = (value: number, answer: number, message: string, next: string, row = 0, why?: string, short?: string, tag?: string, rule?: string): ReturnType<typeof fe>[] => (Math.abs(value - answer) < 1e-9 ? [] : [fe(value, message, next, row, why, short, tag, rule)]);

/** Zwei Antwortmöglichkeiten ja/nein in zufälliger Reihenfolge */
export function yesNo(rng: Rng, yes: string, no: string, right: "yes" | "no", m: { message: string; next: string; row?: number; why?: string; short?: string }): Content {
  return choiceOf(rng, right === "yes" ? yes : no, [{ text: right === "yes" ? no : yes, message: m.message, next: m.next, ...(m.why ? { why: m.why } : {}), ...(m.short ? { short: m.short } : {}) }], m.row ?? 0);
}

/** Einfachauswahl mit Fehlerkarten je Option (feste Reihenfolge der Optionen) */
export function pickFixed(options: readonly Opt5[], right: number, row = 0): Content {
  return singleFixed(options, right, row);
}

/** gemischte Einfachauswahl: eine richtige Option, falsche mit Meldung */
export function pickShuffled(rng: Rng, right: Opt5, wrongs: readonly Opt5[], row = 0): Content {
  const all = shuffle(rng, [{ o: right, r: true }, ...wrongs.map((o) => ({ o, r: false }))]);
  return singleFixed(all.map((x) => x.o), all.findIndex((x) => x.r), row);
}

/** Kommentarloser Einheitenzusatz */
export const U = (unit?: string): string => (unit ? `\\,\\text{${unit}}` : "");

/** Quadratsumme-Zeile Σ(a_i + c_i t)² ausmultipliziert: Koeffizienten (A t² + B t + C) */
export function quadCoef(a: readonly number[], c: readonly number[]): { A: number; B: number; C: number } {
  return { A: cl(c.reduce((s, x) => s + x * x, 0)), B: cl(2 * c.reduce((s, x, i) => s + x * a[i], 0)), C: cl(a.reduce((s, x) => s + x * x, 0)) };
}
/** At² + Bt + C als TeX (Faktor 1 entfällt, Nullglieder entfallen) */
export function quadTex(A: number, B: number, C: number, v = "t"): string {
  const parts: string[] = [];
  const term = (k: number, pw: string) => (Math.abs(k) === 1 && pw ? pw : `${tn(Math.abs(k))}${pw}`);
  if (A !== 0) parts.push(`${A < 0 ? "-" : ""}${term(A, `${v}^{2}`)}`);
  if (B !== 0) parts.push(`${B < 0 ? "-" : parts.length ? "+" : ""}${term(B, v)}`);
  if (C !== 0) parts.push(`${C < 0 ? "-" : parts.length ? "+" : ""}${tn(Math.abs(C))}`);
  return parts.join("") || "0";
}
/** At² + Bt + C als Term-Feld-Text: 9t^2-36t+41 */
export function quadInput(A: number, B: number, C: number, v = "t"): string {
  const parts: string[] = [];
  const term = (k: number, pw: string) => (Math.abs(k) === 1 && pw ? pw : `${Math.abs(k)}${pw}`);
  const fmtN = (k: number, pw: string, first: boolean) => `${k < 0 ? "-" : first ? "" : "+"}${term(k, pw)}`;
  if (A !== 0) parts.push(fmtN(A, `${v}^2`, parts.length === 0));
  if (B !== 0) parts.push(fmtN(B, v, parts.length === 0));
  if (C !== 0) parts.push(`${C < 0 ? "-" : parts.length ? "+" : ""}${Math.abs(C)}`);
  return parts.join("") || "0";
}

/** Fehlertext für „ganze Zahl oder Wurzelform“ eines Abstands aus d² (ganzzahlig) */
export const distFromD2 = (d2: number): DistForm => distForm(sqrtForm(d2));
export { surdOf as surdOfRat };
export const sgnWord = (x: number): string => (x > 0 ? "positiv" : x < 0 ? "negativ" : "null");

/** Gleichung-in-t-Zeilen für `a + c·t = rhs` mit einer Variablen v (Einheiten optional): Zeilen für aligned */
export function linSolveRows(c0: number, c1: number, rhs: number, v = "t"): string[] {
  const t = (rhs - c0) / c1;
  const rows = [`${linT(c0, c1, v)}=${tn(rhs)}`];
  if (c0 !== 0) rows.push(`${c1 === 1 ? "" : tn(c1)}${v}=${tn(rhs)}-${tp(c0)}=${tn(cl(rhs - c0))}`);
  if (c1 !== 1) rows.push(`${v}=\\frac{${tn(cl(rhs - c0))}}{${tn(c1)}}=${tn(cl(t))}`);
  else rows.push(`${v}=${tn(cl(t))}`);
  return rows;
}

export const isSquare = (n: number): boolean => Number.isInteger(Math.sqrt(n));

/**
 * Gerade A + t·dir in die Koordinatengleichung n·x = d0 einsetzen: Zeilen [Einsetzen, Zusammenfassen, Zahl nach rechts, t = …] (n, dir ganzzahlig, t ganzzahlig oder endlich dezimal)
 * Nullkoeffizienten entfallen, Faktor 1 entfällt; unit (z. B. "m") steht hinter jeder Zeile (t ist dimensionslos).
 */
export function substRows(n: readonly number[], d0: number, A: readonly number[], dir: readonly number[], unit?: string): { rows: string[]; t: number; nA: number; k: number } {
  const nA = dotV(n, A), k = dotV(n, dir);
  const t = cl((d0 - nA) / k);
  const Un = unit ? `\\,\\text{${unit}}` : "";
  const sub = joinTerms(n.map((ni, i) => {
    if (ni === 0) return "";
    const inner = `\\left(${linT(A[i], dir[i])}\\right)`;
    return ni === 1 ? inner : ni === -1 ? `-${inner}` : `${tn(ni)}${inner}`;
  }));
  const subTerms = n.map((ni, i) => {
    if (ni === 0) return "";
    const inner = `\\left(${linT(A[i], dir[i])}\\right)`;
    return ni === 1 ? inner : ni === -1 ? `-${inner}` : `${tn(ni)}${inner}`;
  }).filter((x) => x !== "");
  const first = subTerms.length >= 3 && sub.length > 40
    ? `\\begin{aligned}&${joinTerms(subTerms.slice(0, 2))}\\\\&\\quad${subTerms[2].startsWith("-") ? "" : "+"}${subTerms[2]}=${tn(d0)}${Un}\\end{aligned}`
    : `${sub}=${tn(d0)}${Un}`;
  const rows = [first, `${linT(nA, k)}=${tn(d0)}${Un}`];
  rows.push(`${k === 1 ? "" : tn(k)}t=${tn(d0)}-${tp(nA)}=${tn(cl(d0 - nA))}`);
  rows.push(k === 1 ? `t=${tn(t)}` : `t=\\frac{${tn(cl(d0 - nA))}}{${tn(k)}}=${tn(t)}`);
  return { rows, t, nA, k };
}
/** Hilfsebene senkrecht zu g durch R: n = u, d = u·R */
export const hilfsEbene = (u: readonly number[], R: readonly number[]): Pl => ({ n: [...u] as V3, d: dotV(u, R) });

/** a·v₁ + b·v₂ als TeX (Nullglieder entfallen, Faktor 1 entfällt); beide 0 → 0 */
export function lin2(a: number, b: number, v1 = "s", v2 = "t"): string {
  const one = (k: number, v: string) => (Math.abs(k) === 1 ? v : `${tn(Math.abs(k))}${v}`);
  const parts: string[] = [];
  if (a !== 0) parts.push(`${a < 0 ? "-" : ""}${one(a, v1)}`);
  if (b !== 0) parts.push(`${b < 0 ? "-" : parts.length ? "+" : ""}${one(b, v2)}`);
  return parts.join("") || "0";
}
/** a·s + b·t + c als Term-Feld-Text: -5s+t+7 */
export function lin2Input(a: number, b: number, c: number, v1 = "s", v2 = "t"): string {
  const one = (k: number, v: string) => (Math.abs(k) === 1 ? v : `${Math.abs(k)}${v}`);
  const parts: string[] = [];
  if (a !== 0) parts.push(`${a < 0 ? "-" : ""}${one(a, v1)}`);
  if (b !== 0) parts.push(`${b < 0 ? "-" : parts.length ? "+" : ""}${one(b, v2)}`);
  if (c !== 0) parts.push(`${c < 0 ? "-" : parts.length ? "+" : ""}${Math.abs(c)}`);
  return parts.join("") || "0";
}
/** Gleichungssystem I: a₁s + b₁t = r₁, II: a₂s + b₂t = r₂ (ganzzahlig) mit Eliminationszeilen (t eliminieren, dann t aus I); sv, tv = Lösung */
export function sysRows(a1: number, b1: number, r1: number, a2: number, b2: number, r2: number, sv: number, tv: number): string {
  const lhs = (k: number, row: string) => (k === 1 ? row : k === -1 ? `-\\left(${row}\\right)` : `${tp(k)}\\cdot\\left(${row}\\right)`);
  void lhs;
  const D = a1 * b2 - a2 * b1, R = r1 * b2 - r2 * b1;
  const rows = [
    `\\text{I}\\quad&${lin2(a1, b1)}=${tn(r1)}`,
    `\\text{II}\\quad&${lin2(a2, b2)}=${tn(r2)}`,
  ];
  const cs = (k: number) => (k === 1 ? "" : k === -1 ? "-" : tn(k));
  if (b1 === 0) rows.push(`\\text{aus I}\\quad&${cs(a1)}s=${tn(r1)}\\\\&\\Rightarrow\\ s=${tn(sv)}`);
  else if (b2 === 0) rows.push(`\\text{aus II}\\quad&${cs(a2)}s=${tn(r2)}\\\\&\\Rightarrow\\ s=${tn(sv)}`);
  else rows.push(`${tp(b2)}\\cdot\\text{I}-${tp(b1)}\\cdot\\text{II}\\quad&${cs(D)}s=${tn(R)}\\\\&\\Rightarrow\\ s=${tn(sv)}`);
  const [ea, eb, er, lab] = b1 !== 0 ? [a1, b1, r1, "I"] : [a2, b2, r2, "II"];
  rows.push(`s\\text{ in ${lab}}\\quad&${ea === 0 ? (eb < 0 ? "-" : "") : `${tp(ea)}\\cdot ${tp(sv)}${eb < 0 ? "-" : "+"}`}${Math.abs(eb) === 1 ? "" : tn(Math.abs(eb))}t=${tn(er)}\\\\&\\Rightarrow\\ t=${tn(tv)}`);
  return al(rows);
}

/**
 * Koordinatengleichung als offene Antwort in zwei Zeilen (Gruppe coordEq, vier Zahlfelder): schmal genug für 375 px.
 * Regeln siehe INFRA-K6 §1; sol = Musterlösung.
 */
export function kgInput2(sol: Pl, rule: Extract<MathGroup, { kind: "coordEq" }>["rule"], o: { name?: string } = {}): MathContent {
  const f = mx().t(`\\begin{aligned}${o.name ?? "E"}\\colon\\ &`);
  f.num(sol.n[0], [], { width: 3 }).t("\\,x_1+");
  f.num(sol.n[1], [], { width: 3 }).t("\\,x_2\\\\&\\quad+");
  f.num(sol.n[2], [], { width: 3 }).t("\\,x_3=");
  f.num(sol.d, [], { width: 3 }).t("\\end{aligned}");
  const out = f.done("left");
  out.groups = [{ kind: "coordEq", n: [0, 1, 2], d: 3, rule }];
  return out;
}

/** wie formStep (k7a), aber der Wurzelfaktor 1 darf leer bleiben (Slot optional) */
export const formStep: typeof formStep0 = (o) => {
  const st = formStep0(o);
  for (const c of st.content) {
    if (c.t === "math" && c.groups) for (const g of c.groups) if (g.kind === "root" && g.coef !== undefined && g.value[0] === 1 && c.slots) (c.slots[g.coef] as { optional?: boolean }).optional = true;
  }
  return st;
};
