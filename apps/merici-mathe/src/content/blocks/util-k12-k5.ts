// Jahrgang 12/13 · Kapitel 5 (Vektoren, Geraden, Ebenen; gA + eA): gemeinsame Helfer für k12-k5a … k12-k5d.
// Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 0.3, und q/INFRA-VEK.md. Erweiterungen NUR additiv am Dateiende, nie Signaturen ändern.
//
// §1 Vektoren (V3) rein und exakt für ganze/halbe Zahlen: addV, subV, mulV, dotV, n2V, normV, crossV, isCollinear, factorOf, isOrthogonal, eqV
// §2 Pythagoreische Quadrupel (QUADS, quadVec, quadD), Tripel (TRIPLES2)
// §3 TeX-Darstellung (texVec, texPt, texAB, texAbs, texLine, texPlane, texCol, unitTex)
// §4 Formel-Baukasten mit Spaltenvektor- und Punktfeldern (Mx, vecInput, ptInput, Wrong)
// §5 Geraden: LinePair, makePair, classifyPair, onLine, onPlane, intersect, rowsFor, spurpunkte
// §6 Winkel (NICE_COS, niceCos, angleDeg, degRound, nearHalf)
// §7 Sachkontexte (CTX5), Raumbild-Hilfen (space, boxFigure), Lösungsweg-Hilfen
// §8 Selbsttest checkK5()
//
// Regeln (Lehrer): Einheiten in jeder Lösungswegzeile, Formeln als Formel-Baustein (MathML), Minus „−“, Dezimalkomma.

import type { Content, Coord3Content, MathContent, MathGroup, MathSlot, Mistake, NumberGap, Rng, TermGap, VecRule } from "../types";
import { equivalentTerms, parseTerm } from "@schule/luecken/src/content/term";
import { lineRel, rank as vRank } from "@schule/luecken/src/content/vec";
import { N, cl, tx, txp, pm, choiceOf, blk, byLevel, ALL, coin, fmt, mk, pick, randInt, retry, sample, shuffle, step, text, wl, isInt, cap, fm, tm, T, NT, selGap } from "./util-k12-k2c";
import { gcd } from "./util-f7-k3b";
import { coord3Lint, project3 } from "@schule/luecken/src/ui/content/coord3Layout";

export { N, cl, tx, txp, pm, choiceOf, blk, byLevel, ALL, coin, fmt, mk, pick, randInt, retry, sample, shuffle, step, text, wl, isInt, cap, fm, tm, T, NT, selGap };
export type { Content };

// ===========================================================================
// §1 Vektoren

export type V3 = [number, number, number];
export const v3 = (a: number, b: number, c: number): V3 => [cl(a), cl(b), cl(c)];
export const addV = (a: readonly number[], b: readonly number[]): V3 => a.map((x, i) => cl(x + b[i])) as V3;
export const subV = (a: readonly number[], b: readonly number[]): V3 => a.map((x, i) => cl(x - b[i])) as V3;
/** r · a */
export const mulV = (a: readonly number[], r: number): V3 => a.map((x) => cl(x * r)) as V3;
export const negV = (a: readonly number[]): V3 => mulV(a, -1);
export const dotV = (a: readonly number[], b: readonly number[]): number => cl(a.reduce((s, x, i) => s + x * b[i], 0));
/** |a|² (Quadratsumme) */
export const n2V = (a: readonly number[]): number => dotV(a, a);
export const normV = (a: readonly number[]): number => Math.sqrt(n2V(a));
/** Kreuzprodukt (nur für Konstruktion und Selbsttest, nie im Aufgabentext) */
export const crossV = (a: readonly number[], b: readonly number[]): V3 => [cl(a[1] * b[2] - a[2] * b[1]), cl(a[2] * b[0] - a[0] * b[2]), cl(a[0] * b[1] - a[1] * b[0])];
export const eqV = (a: readonly number[], b: readonly number[]): boolean => a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
export const isZeroV = (a: readonly number[]): boolean => a.every((x) => Math.abs(x) < 1e-9);
/** Mittelwert (Mitte der Strecke ab) */
export const midV = (a: readonly number[], b: readonly number[]): V3 => a.map((x, i) => cl((x + b[i]) / 2)) as V3;
/** Faktor r mit b = r·a (a ≠ o), sonst null; b = o gibt 0 */
export function factorOf(a: readonly number[], b: readonly number[]): number | null {
  if (isZeroV(a)) return null;
  const k = a.findIndex((x) => Math.abs(x) > 1e-9);
  const r = b[k] / a[k];
  return eqV(mulV(a, r), b) ? cl(r) : null;
}
/** kollinear: b = r·a (r ≠ 0 nicht verlangt) – Nullvektoren zählen als kollinear zu allem */
export const isCollinear = (a: readonly number[], b: readonly number[]): boolean => isZeroV(a) || isZeroV(b) || factorOf(a, b) !== null;
export const isOrthogonal = (a: readonly number[], b: readonly number[]): boolean => Math.abs(dotV(a, b)) < 1e-9;
/** Betrag, falls ganzzahlig, sonst null */
export const intNorm = (a: readonly number[]): number | null => { const n = n2V(a); const s = Math.round(Math.sqrt(n)); return Number.isInteger(n) && s * s === n ? s : null; };
/** ganzzahlig? */
export const isIntV = (a: readonly number[]): boolean => a.every((x) => Math.abs(x - Math.round(x)) < 1e-9);
/** Vektor mit Komponenten aus [lo; hi] */
export const randV = (rng: Rng, lo: number, hi: number, o: { noZero?: boolean; minZeros?: number; maxZeros?: number } = {}): V3 =>
  retry(() => {
    const v: V3 = [randInt(rng, lo, hi), randInt(rng, lo, hi), randInt(rng, lo, hi)];
    const z = v.filter((x) => x === 0).length;
    if (o.noZero && z > 0) return null;
    if (o.minZeros !== undefined && z < o.minZeros) return null;
    if (o.maxZeros !== undefined && z > o.maxZeros) return null;
    return v;
  });
/** ggT der Beträge der Komponenten */
export const gcdV = (a: readonly number[]): number => a.reduce((g, x) => gcd(g, Math.abs(Math.round(x))), 0);
/** Vektor ohne gemeinsamen Teiler (ggT 1), nicht der Nullvektor */
export const randDir = (rng: Rng, dMax = 3, o: { maxZeros?: number } = {}): V3 =>
  retry(() => { const v = randV(rng, -dMax, dMax, { maxZeros: o.maxZeros ?? 1 }); return !isZeroV(v) && gcdV(v) === 1 ? v : null; });
export const randPt = (rng: Rng, lo: number, hi: number): V3 => randV(rng, lo, hi);

// ===========================================================================
// §2 Pythagoreische Quadrupel a² + b² + c² = d² (0 ≤ a ≤ b ≤ c, b > 0, d ≤ 30) und Tripel

export interface Quad { a: number; b: number; c: number; d: number }
export const QUADS: Quad[] = (() => {
  const out: Quad[] = [];
  for (let d = 1; d <= 30; d++)
    for (let a = 0; a <= d; a++)
      for (let b = a; b <= d; b++)
        for (let c = b; c <= d; c++) if (b > 0 && a * a + b * b + c * c === d * d) out.push({ a, b, c, d });
  return out;
})();
/** Tripel (a, b, d) mit a² + b² = d² – ebene Aufgaben (dritte Komponente 0) */
export const TRIPLES2: [number, number, number][] = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25], [15, 20, 25], [20, 21, 29]];

/** Komponenten, Reihenfolge und Vorzeichen zufällig */
export function permSign(rng: Rng, c: readonly number[]): V3 {
  const p = shuffle(rng, c);
  return p.map((x) => (x === 0 ? 0 : coin(rng) ? x : -x)) as V3;
}
/** Vektor mit ganzzahligem Betrag aus den Quadrupeln: Betrag d ∈ [dMin; dMax], noZero = keine Nullkomponente */
export function quadVec(rng: Rng, o: { dMax?: number; dMin?: number; noZero?: boolean } = {}): V3 {
  const pool = QUADS.filter((q) => q.d <= (o.dMax ?? 15) && q.d >= (o.dMin ?? 3) && (!o.noZero || q.a > 0));
  const q = pick(rng, pool);
  return permSign(rng, [q.a, q.b, q.c]);
}

// ===========================================================================
// §3 TeX-Darstellung

/** Zahl als TeX (Dezimalkomma, Minus „-“) */
export const tn = (x: number): string => tx(x);
/** Minus nach „|“ als Vorzeichen setzen (nicht als Rechenzeichen): `\\,|\\,-2` → `\\,|\\,{-}2` */
export const fixMinus = (tex: string): string => tex.replace(/\|\\,-/g, "|\\,{-}").replace(/\\,\|\\,-/g, "\\,|\\,{-}");
/** Spalte aus fertigen TeX-Stücken */
export const texCol = (cells: readonly string[]): string => `\\begin{pmatrix}${cells.join("\\\\")}\\end{pmatrix}`;
/** Einheit hinter einer Zahl oder einem Vektor: `\,\text{m}` */
export const unitTex = (unit?: string): string => (unit ? `\\,\\text{${unit.replace(/²/g, "^{2}")}}` : "");
/** Vektor als Spalte; unit steht hinter der Klammer */
export const texVec = (v: readonly number[], o: { unit?: string } = {}): string => texCol(v.map(tn)) + unitTex(o.unit);
/** Punkt A\left(1\,|\,2\,|\,3\right) (name leer: nur das Tripel) */
export const texPt = (name: string, p: readonly number[], o: { unit?: string } = {}): string =>
  `${name}\\left(${p.map((x) => tn(x) + unitTex(o.unit)).join("\\,|\\,")}\\right)`;
/** Verbindungsvektor `\overrightarrow{AB}` (Namen wie A, B oder W_1, W_2) */
export const texAB = (a: string, b: string): string => `\\overrightarrow{${a}${b}}`;
/** Betrag `\left|…\right|` um ein TeX-Stück */
export const texAbs = (x: string): string => `\\left|${x}\\right|`;
/** Geradengleichung g\colon\ \vec{x}=… */
export const texLine = (name: string, p: readonly number[], u: readonly number[], par = "t"): string =>
  `${name}\\colon\\ \\vec{x}=${texVec(p)}+${par}\\cdot ${texVec(u)}`;
/** Ebenengleichung E\colon\ \vec{x}=… */
export const texPlane = (name: string, p: readonly number[], u: readonly number[], w: readonly number[], pars: [string, string] = ["r", "s"]): string =>
  `${name}\\colon\\ \\vec{x}=${texVec(p)}+${pars[0]}\\cdot ${texVec(u)}+${pars[1]}\\cdot ${texVec(w)}`;
/** Zahl mit Klammer, wenn negativ (TeX) */
export const tp = (x: number): string => txp(x);
/** Name eines Punktes als Ortsvektor: "A" → \\vec{a}, "W_{1}" → \\vec{w}_{1}, "P'" → \\vec{p}\\,' */
export function vecNm(name: string): string {
  const base = name[0].toLowerCase();
  const rest = name.slice(1);
  return `\\vec{${base}}${rest.replace(/'/g, "\\,'")}`;
}
/** TeX-Name mit Index für Fließtext: "W_{1}" → "W₁", "P'" → "P′" */
export const subTxt = (tex: string): string => tex.replace(/_\{(\d)\}/g, (_m, d: string) => "₀₁₂₃₄₅₆₇₈₉"[Number(d)]).replace(/'/g, "′");
/** Verbindungsvektor als Rechenkette: AB = b − a = (…) − (…) = (b₁ − a₁ …) = (…); unit hinter jeder Spalte */
export function abLine(na: string, nb: string, A: readonly number[], B: readonly number[], unit?: string): string {
  const D = subV(B, A);
  return `${texAB(na, nb)}=${vecNm(nb)}-${vecNm(na)}=${texVec(B, { unit })}-${texVec(A, { unit })}=${texCol(D.map((_, i) => diffTex(B[i], A[i])))}${unitTex(unit)}=${texVec(D, { unit })}`;
}
/** Quadrat einer Zahl als TeX: 4^{2} bzw. \left(-3\right)^{2} */
export const sqTex = (x: number): string => `${txp(x)}^{2}`;
/** Differenz a − b mit Klammer um negatives b */
export const diffTex = (a: number, b: number): string => `${tn(a)}-${tp(b)}`;
/** Summe a + b mit Klammer um negatives b */
export const sumTex = (a: number, b: number): string => `${tn(a)}+${tp(b)}`;
/** Faktor r vor einem Vektor: 1 entfällt, −1 als „-“, Brüche als \frac */
export function facTex(r: number): string {
  if (r === 1) return "";
  if (r === -1) return "-";
  const f = fracParts(r);
  if (f) return `${r < 0 ? "-" : ""}\\frac{${f[0]}}{${f[1]}}`;
  return tn(r);
}
/** Bruch p/q (q ≤ 24, q > 1) von |r|, sonst null */
export function fracParts(r: number): [number, number] | null {
  const a = Math.abs(r);
  if (Math.abs(a - Math.round(a)) < 1e-9) return null;
  for (let q = 2; q <= 24; q++) { const p = Math.round(a * q); if (Math.abs(p / q - a) < 1e-9) return [p, q]; }
  return null;
}
/** Zeichenkette für Fließtext: Punkt P(1 | 2 | 3) */
export const ptText = (name: string, p: readonly number[], unit?: string): string => `${name}(${p.map((x) => fm(x) + (unit ? " " + unit : "")).join(" | ")})`;
/** Vektor im Fließtext: (1 | −2 | 3)ᵀ */
export const vecText = (v: readonly number[], unit?: string): string => `(${v.map((x) => fm(x)).join(" | ")})ᵀ${unit ? " " + unit : ""}`;

// ===========================================================================
// §4 Formel-Baukasten mit Vektor- und Punktfeldern

/** typischer Fehlvektor mit Rückmeldung (ohne Lösung); wird auf die Felder verteilt */
export interface Wrong { v: readonly number[]; message: string; why?: string; next?: string; short?: string; code?: string; row?: number; tag?: string }

/** Zahlfelder für einen Vektor: je Feld die Fehlwerte der Wrong-Vektoren (Fehlwert ≠ Lösung, je Wert eine Karte) */
export function vecGaps(v: readonly number[], wrongs: readonly Wrong[] = [], o: { width?: number; extra?: Partial<NumberGap> } = {}): NumberGap[] {
  const width = o.width ?? Math.max(3, ...v.map((x) => String(x).length));
  return v.map((x, i) => {
    const seen = new Set<number>();
    const ms: Mistake[] = [];
    for (const w of wrongs) {
      let val = w.v[i];
      if (val !== undefined && Math.abs(val * 100 - Math.round(val * 100)) > 1e-9) val = Math.round(val * 100) / 100;
      if (val === undefined || Math.abs(val - x) < 1e-9 || seen.has(cl(val))) continue;
      seen.add(cl(val));
      ms.push(pm(cl(val), w.message, w.why, w.next, w.row ?? 0, w.short, w.code));
      if (w.tag) ms[ms.length - 1].tag = w.tag;
      ms[ms.length - 1].groupMessage = w.message;
    }
    return N(x, ms, { width, ...(o.extra ?? {}) });
  });
}

/** Formel-Baukasten: TeX, Felder und Gruppen mit richtigen Indizes */
export class Mx {
  tex = "";
  slots: MathSlot[] = [];
  groups: MathGroup[] = [];
  t(s: string | number): this { this.tex += typeof s === "number" ? tn(s) : s; return this; }
  gap(g: MathSlot): this { this.tex += `\\slot{${this.slots.length}}`; this.slots.push(g); return this; }
  /** Zahlfeld (Minus- und Komma-Taste immer) */
  num(answer: number, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): this { return this.gap(N(answer, mistakes, extra)); }
  /** Spaltenvektor mit n Feldern (n = Länge von v) */
  col(v: readonly number[], o: { wrongs?: readonly Wrong[]; rule?: VecRule; not?: number[][]; name?: string; width?: number; extra?: Partial<NumberGap> } = {}): this {
    const gaps = vecGaps(v, o.wrongs, { width: o.width, extra: o.extra });
    const idx = gaps.map((g) => { this.slots.push(g); return this.slots.length - 1; });
    this.tex += texCol(idx.map((i) => `\\slot{${i}}`));
    if (o.rule) this.groups.push({ kind: "vec", v: idx, rule: o.rule, ...(o.not ? { not: o.not } : {}), ...(o.name ? { name: o.name } : {}) });
    return this;
  }
  /** Punktfeld (☐ | ☐ | ☐) */
  pt(v: readonly number[], o: { wrongs?: readonly Wrong[]; width?: number; name?: string; extra?: Partial<NumberGap>; unit?: string } = {}): this {
    const gaps = vecGaps(v, o.wrongs, { width: o.width, extra: o.extra });
    const idx = gaps.map((g) => { this.slots.push(g); return this.slots.length - 1; });
    this.tex += `${o.name ?? ""}\\left(${idx.map((i) => `\\slot{${i}}${unitTex(o.unit)}`).join("\\,|\\,")}\\right)`;
    return this;
  }
  done(align?: "left" | "center"): MathContent {
    const out: MathContent = { t: "math", tex: fixMinus(this.tex) };
    if (this.slots.length) out.slots = this.slots;
    if (this.groups.length) out.groups = this.groups;
    if (align) out.align = align;
    return out;
  }
}
export const mx = (): Mx => new Mx();
/** Formel ohne Lücken */
export const mt = (tex: string): MathContent => ({ t: "math", tex: fixMinus(tex) });

/** `lead = (☐ ☐ ☐)ᵀ trail`: Spaltenvektor-Feld mit Fehlvektoren */
export function vecInput(v: readonly number[], o: { lead?: string; trail?: string; wrongs?: readonly Wrong[]; rule?: VecRule; not?: number[][]; width?: number; align?: "left" | "center" } = {}): MathContent {
  return mx().t(o.lead ?? "").col(v, o).t(o.trail ?? "").done(o.align);
}
/** `lead(☐ | ☐ | ☐) trail`: Punktfeld */
export function ptInput(v: readonly number[], o: { lead?: string; trail?: string; name?: string; wrongs?: readonly Wrong[]; width?: number; unit?: string } = {}): MathContent {
  return mx().t(o.lead ?? "").pt(v, o).t(o.trail ?? "").done();
}

/** Schritt, in dem EIN Vektor eingegeben wird (Vektorfeld, Fehlvektoren verteilt auf die Felder) */
export function vecGapStep(instruction: string, lead: string, v: readonly number[], hint: string, explanation: string, o: { wrongs?: readonly Wrong[]; trail?: string; before?: Content[]; worked?: ReturnType<typeof wl>[] } = {}) {
  return step(instruction, [...(o.before ?? []), vecInput(v, { lead, trail: o.trail, wrongs: o.wrongs })], hint, explanation, o.worked);
}
/** Schritt, in dem EIN Punkt eingegeben wird */
export function ptGapStep(instruction: string, lead: string, p: readonly number[], hint: string, explanation: string, o: { wrongs?: readonly Wrong[]; trail?: string; name?: string; before?: Content[]; worked?: ReturnType<typeof wl>[] } = {}) {
  return step(instruction, [...(o.before ?? []), ptInput(p, { lead, trail: o.trail, wrongs: o.wrongs, name: o.name })], hint, explanation, o.worked);
}

// ===========================================================================
// §5 Geraden

export type PairKind = "identisch" | "parallel" | "schneidend" | "windschief";
export interface LinePair {
  /** g: x = p + r·u */
  g: { p: V3; u: V3 };
  /** h: x = q + s·v */
  h: { q: V3; v: V3 };
  kind: PairKind;
  /** Schnittpunkt und Parameterwerte (nur schneidend) */
  S?: V3;
  r?: number;
  s?: number;
}

/** Lage zweier Geraden, unabhängig von vec.ts (Kreuzprodukt und Spatprodukt) */
export function classifyPair(g: { p: readonly number[]; u: readonly number[] }, h: { q: readonly number[]; v: readonly number[] }): PairKind {
  const n = crossV(g.u, h.v);
  const d = subV(h.q, g.p);
  if (isZeroV(n)) return isZeroV(crossV(d, g.u)) ? "identisch" : "parallel";
  return Math.abs(dotV(d, n)) < 1e-9 ? "schneidend" : "windschief";
}
/** Schnittpunkt von g und h, falls sie sich in genau einem Punkt schneiden */
export function intersect(g: { p: readonly number[]; u: readonly number[] }, h: { q: readonly number[]; v: readonly number[] }): { S: V3; r: number; s: number } | null {
  if (classifyPair(g, h) !== "schneidend") return null;
  const n = crossV(g.u, h.v);
  const d = subV(h.q, g.p);
  const nn = n2V(n);
  const r = cl(dotV(crossV(d, h.v), n) / nn, 9);
  const s = cl(dotV(crossV(d, g.u), n) / nn, 9);
  return { S: addV(g.p, mulV(g.u, r)), r, s };
}
/** Parameter t, wenn P auf g liegt (p + t·u), sonst null */
export function onLine(g: { p: readonly number[]; u: readonly number[] }, P: readonly number[]): number | null {
  return factorOf(g.u, subV(P, g.p));
}
/** Parameter (r, s), wenn P auf E liegt (p + r·u + s·w), sonst null */
export function onPlane(E: { p: readonly number[]; u: readonly number[]; w: readonly number[] }, P: readonly number[]): [number, number] | null {
  const n = crossV(E.u, E.w);
  if (isZeroV(n)) return null;
  const d = subV(P, E.p);
  if (Math.abs(dotV(d, n)) > 1e-9) return null;
  const nn = n2V(n);
  return [cl(dotV(crossV(d, E.w), n) / nn, 9), cl(dotV(crossV(E.u, d), n) / nn, 9)];
}
/** drei Gleichungen a_i·r − b_i·s = c_i aus p + r·u = q + s·v (Anzeige und Fehlerzeilen) */
export function rowsFor(g: { p: readonly number[]; u: readonly number[] }, h: { q: readonly number[]; v: readonly number[] }): { a: number; b: number; c: number }[] {
  return [0, 1, 2].map((i) => ({ a: g.u[i], b: h.v[i], c: cl(h.q[i] - g.p[i]) }));
}
/** Spurpunkte: Schnitt mit x₁x₂- (x₃ = 0), x₁x₃- (x₂ = 0), x₂x₃-Ebene (x₁ = 0); null, wenn die Gerade parallel zur Ebene verläuft */
export function spurpunkte(g: { p: readonly number[]; u: readonly number[] }): { plane: "x1x2" | "x1x3" | "x2x3"; t: number; P: V3 }[] | null[] {
  const mk3 = (coord: number, plane: "x1x2" | "x1x3" | "x2x3") => {
    if (Math.abs(g.u[coord]) < 1e-9) return null;
    const t = cl(-g.p[coord] / g.u[coord], 9);
    return { plane, t, P: addV(g.p, mulV(g.u, t)) };
  };
  return [mk3(2, "x1x2"), mk3(1, "x1x3"), mk3(0, "x2x3")] as never;
}

export interface PairOpts { range?: number; rMax?: number; sMax?: number; dMax?: number; maxZeros?: number }
const nzInt = (rng: Rng, m: number): number => retry(() => { const v = randInt(rng, -m, m); return v !== 0 ? v : null; });
/** Geradenpaar der gewünschten Lage: Schnittpunkt zuerst, danach Stützvektoren rückwärts (immer exakt nachgeprüft) */
export function makePair(rng: Rng, kind: PairKind, o: PairOpts = {}): LinePair {
  const range = o.range ?? 5, rMax = o.rMax ?? 3, sMax = o.sMax ?? 3, dMax = o.dMax ?? 3;
  const dirOpts = { maxZeros: o.maxZeros ?? 1 };
  return retry(() => {
    if (kind === "schneidend" || kind === "windschief") {
      const S = randPt(rng, -range, range);
      const u = randDir(rng, dMax, dirOpts), v = randDir(rng, dMax, dirOpts);
      if (isZeroV(crossV(u, v))) return null;
      const r = nzInt(rng, rMax), s = nzInt(rng, sMax);
      const p = subV(S, mulV(u, r)), q = subV(S, mulV(v, s));
      if (kind === "schneidend") {
        const pair: LinePair = { g: { p, u }, h: { q, v }, kind, S, r, s };
        return classifyPair(pair.g, pair.h) === "schneidend" ? pair : null;
      }
      // windschief: eine Stützvektor-Koordinate von h um ±1 … ±3 verschieben
      const k = randInt(rng, 0, 2);
      const q2: V3 = [...q] as V3;
      q2[k] = cl(q2[k] + nzInt(rng, 3));
      const pair: LinePair = { g: { p, u }, h: { q: q2, v }, kind };
      return classifyPair(pair.g, pair.h) === "windschief" ? pair : null;
    }
    // parallel / identisch: gleiche Richtung, verschiedene Vielfache
    const d = randDir(rng, dMax, dirOpts);
    const a = nzInt(rng, 2), b = nzInt(rng, 3);
    if (a === b) return null;
    const u = mulV(d, a), v = mulV(d, b);
    const p = randPt(rng, -range, range);
    if (kind === "identisch") {
      const t = nzInt(rng, 3);
      const q = addV(p, mulV(u, t));
      const pair: LinePair = { g: { p, u }, h: { q, v }, kind };
      return classifyPair(pair.g, pair.h) === "identisch" ? pair : null;
    }
    const w = randV(rng, -4, 4);
    const q = addV(p, w);
    const pair: LinePair = { g: { p, u }, h: { q, v }, kind };
    return classifyPair(pair.g, pair.h) === "parallel" ? pair : null;
  });
}

// ===========================================================================
// §6 Winkel

/** Winkel mit exaktem Kosinus (Sonderfälle, hilfsmittelfrei) */
export const NICE_COS: { cosTex: string; cos: number; deg: number }[] = [
  { cosTex: "0", cos: 0, deg: 90 },
  { cosTex: "\\frac{1}{2}", cos: 0.5, deg: 60 },
  { cosTex: "-\\frac{1}{2}", cos: -0.5, deg: 120 },
  { cosTex: "\\frac{\\sqrt{2}}{2}", cos: Math.SQRT1_2, deg: 45 },
  { cosTex: "-\\frac{\\sqrt{2}}{2}", cos: -Math.SQRT1_2, deg: 135 },
  { cosTex: "\\frac{\\sqrt{3}}{2}", cos: Math.sqrt(3) / 2, deg: 30 },
  { cosTex: "-\\frac{\\sqrt{3}}{2}", cos: -Math.sqrt(3) / 2, deg: 150 },
  { cosTex: "1", cos: 1, deg: 0 },
  { cosTex: "-1", cos: -1, deg: 180 },
];
export const niceCos = (rng: Rng): { cosTex: string; cos: number; deg: number } => pick(rng, NICE_COS);
/** Winkel zwischen a und b in Grad (ungerundet) */
export function angleDeg(a: readonly number[], b: readonly number[]): number {
  const c = dotV(a, b) / (normV(a) * normV(b));
  return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
}
/** auf d Nachkommastellen runden */
export const degRound = (x: number, d = 1): number => cl(Math.round(x * 10 ** d) / 10 ** d, d + 2);
/** liegt x nahe an einer Rundungsgrenze (…,x5 bei d Stellen)? */
export const nearHalf = (x: number, d = 1, eps = 0.02): boolean => { const f = (x * 10 ** d) % 1; const a = Math.abs(f); return Math.abs(a - 0.5) < eps || a < eps || a > 1 - eps; };

// ===========================================================================
// §7 Sachkontexte und Raumbild

export interface Ctx5 {
  id: string;
  /** Nominativ mit unbestimmtem Artikel („Eine Drohne“) und bestimmtem („Die Drohne“) */
  a: string;
  the: string;
  /** Verb der Bewegung in der 3. Person: „fliegt“ */
  move: string;
  unit: string;
  /** Koordinatenbereiche in Einheiten (nur Vielfache von step) */
  step: number;
  x1: [number, number];
  x2: [number, number];
  x3: [number, number];
  /** Bedeutung der Achsen als Satz */
  axes: string;
  /** Name der Stationen: Plural-Wort für Punkte („Wegpunkte“) mit Einzahl „Wegpunkt“ */
  pointWord: string;
}
export const CTX5: Ctx5[] = [
  { id: "drohne", a: "Eine Drohne", the: "Die Drohne", move: "fliegt", unit: "m", step: 10, x1: [0, 120], x2: [0, 120], x3: [10, 100], axes: "x₁ und x₂ geben die Lage am Boden an, x₃ die Höhe (alle Werte in m).", pointWord: "Wegpunkt" },
  { id: "seilbahn", a: "Eine Gondel", the: "Die Gondel", move: "fährt", unit: "m", step: 100, x1: [0, 900], x2: [0, 900], x3: [0, 400], axes: "x₁ und x₂ geben die Lage auf der Karte an, x₃ die Höhe (alle Werte in m).", pointWord: "Stützenpunkt" },
  { id: "kran", a: "Ein Lasthaken", the: "Der Lasthaken", move: "fährt", unit: "m", step: 5, x1: [0, 40], x2: [0, 40], x3: [0, 50], axes: "x₁ und x₂ geben die Lage auf der Baustelle an, x₃ die Höhe (alle Werte in m).", pointWord: "Haltepunkt" },
  { id: "laser", a: "Ein Laserstrahl", the: "Der Laserstrahl", move: "verläuft", unit: "m", step: 2, x1: [0, 20], x2: [0, 20], x3: [0, 12], axes: "x₁ und x₂ geben die Lage im Raum an, x₃ die Höhe über dem Boden (alle Werte in m).", pointWord: "Messpunkt" },
  { id: "rutsche", a: "Ein Paket", the: "Das Paket", move: "gleitet", unit: "m", step: 1, x1: [0, 12], x2: [0, 12], x3: [0, 8], axes: "x₁ und x₂ geben die Lage in der Halle an, x₃ die Höhe (alle Werte in m).", pointWord: "Wegpunkt" },
];
/** Koordinatenwert des Kontexts: Vielfaches von step im Bereich */
export const ctxCoord = (rng: Rng, c: Ctx5, axis: 0 | 1 | 2): number => {
  const [lo, hi] = [c.x1, c.x2, c.x3][axis];
  return randInt(rng, Math.ceil(lo / c.step), Math.floor(hi / c.step)) * c.step;
};

/** Schrägbild als Inhalt (Kästchenregel der Infrastruktur als Standard) */
export const space = (c: Omit<Coord3Content, "t">): Coord3Content => ({ t: "coord3", ...c });
export { box3 } from "@schule/luecken/src/content/vec";
/** keine zwei benannten Punkte im Bild auf demselben Bildpunkt (Kästchenregel: Verschiebung k·(2 | 1 | 1) fällt zusammen) */
export const spaceDistinct = (c: Coord3Content): boolean => { const keys = (c.points ?? []).map((p) => project3(p.at, c.depth, c.angle).map((x) => x.toFixed(3)).join()); return new Set(keys).size === keys.length; };
/** Schrägbild ohne Lint-Fehler (Namen überdecken sich nicht, Zeichnung nicht zu klein) bei 340 und 560 px; „Hinweis:“ zählt nicht */
export const spaceOk = (c: Coord3Content): boolean => coord3Lint(c).filter((m) => !m.startsWith("Hinweis:")).length === 0;

/** Koordinaten in Text: „A(1 | 2 | 3)“ aus Name und Punkt – siehe ptText. Rang einer Vektorliste (exakt, vec.ts) */
export const rankOf = (vs: readonly (readonly number[])[]): number => vRank(vs);
/** Lage nach vec.ts (exakt) – für Gegenproben */
export const lineRelExact = (p: readonly number[], u: readonly number[], q: readonly number[], v: readonly number[]) => lineRel(p, u, q, v);

/** gegebene Punkte als Formel: bis zu zwei Punkte ohne Einheit in einer Zeile, sonst untereinander (schmale Bildschirme) */
export const ptLines = (items: readonly [string, readonly number[]][], unit?: string): Content[] =>
  items.length <= 2 && !unit
    ? [mt(items.map(([n, p]) => texPt(n, p)).join(",\\quad "))]
    : [mt(`\\begin{aligned}${items.map(([n, p]) => `&${texPt(n, p, { unit })}`).join("\\\\")}\\end{aligned}`)];
/** Lösungsweg-Zeile mit Formel */
/** lange Gleichungsketten (a = b = c = d) auf schmalen Bildschirmen umbrechen: eine Zeile je „=“ (nur wenn lang, ohne Folgepfeil/Aufzählung) */
export function breakEq(tex: string): string {
  if (tex.length < 70 || /\\begin\{aligned\}|\\Rightarrow|\\quad|\\neq|\\approx|\\mapsto|\\checkmark/.test(tex)) return tex;
  const parts: string[] = [];
  let depth = 0, cur = "";
  for (let i = 0; i < tex.length; i++) {
    const ch = tex[i];
    if (ch === "{") depth++;
    if (ch === "}") depth--;
    if (ch === "=" && depth === 0 && !/\\(left|right)\.?$/.test(cur)) { parts.push(cur); cur = ""; } else cur += ch;
  }
  parts.push(cur);
  if (parts.length < 3) return tex;
  return `\\begin{aligned}${parts[0]}&=${parts[1]}${parts.slice(2).map((x) => `\\\\&=${x}`).join("")}\\end{aligned}`;
}
export const W = (title: string, t: string, math?: string, calc?: string[]) => wl(title, t, math ? breakEq(fixMinus(math)) : math, calc);
/** ausgerichtete Zeilen */
export const aligned = (rows: string[]): string => `\\begin{aligned}${rows.join(" \\\\ ")}\\end{aligned}`;
/** Pfeil in der Ebene als coord.lines-Eintrag: von from um v, Spitze am Ende */
export const vecArrow = (from: readonly [number, number], v: readonly [number, number], label?: string, color?: "accent" | "coral" | "muted") => ({ points: [[from[0], from[1]], [from[0] + v[0], from[1] + v[1]]] as [number, number][], arrow: true as const, ...(label ? { label } : {}), ...(color ? { color } : {}) });
/** Namen einer Punktfolge als Text: „A, B und C“ */
export const listNames = (names: readonly string[]): string => (names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} und ${names[names.length - 1]}`);
/** Unterschiedlichkeit prüfen: alle Optionen/Werte verschieden */
export const allDistinct = (xs: readonly (string | number)[]): boolean => new Set(xs).size === xs.length;

// ---------------------------------------------------------------------------
// Term-Feld (Parameter, z. B. 6 + 2k²): ohne e/ln-Tasten; Fehlerterme gleichwertig zur Lösung fallen weg

export interface TermMis { term: string; message: string; why?: string; next?: string; short?: string; row?: number }
/** Term-Feld mit Variablen vars (z. B. ["k"]), Potenz-Taste; mistakes werden auf Verschiedenheit zur Lösung und untereinander geprüft */
export function tgap(answer: string, vars: string[], mistakes: TermMis[] = [], extra: Partial<TermGap> = {}): TermGap {
  const gap: TermGap = { gap: "term", answer, vars, powers: true, ...extra };
  const sol = parseTerm(answer);
  const seen: ReturnType<typeof parseTerm>[] = [];
  const keep = mistakes.filter((m) => {
    const t = parseTerm(m.term);
    if (!t.ok || !sol.ok || equivalentTerms(t.node, sol.node)) return false;
    if (seen.some((x) => x.ok && equivalentTerms(x.node, t.node))) return false;
    seen.push(t);
    return true;
  }).map((m) => ({ term: m.term, message: m.message, ...(m.why ? { why: m.why } : {}), ...(m.next ? { next: m.next } : {}), row: m.row ?? 0, ...(m.short ? { short: m.short } : {}) }));
  if (keep.length) gap.mistakes = keep;
  return gap;
}

// ---------------------------------------------------------------------------
// Auswahl mit mehreren richtigen Optionen

export interface Opt5 { text: string; message?: string; why?: string; next?: string; short?: string }
/** Mehrfachauswahl in fester Reihenfolge; message einer falschen Option = Rückmeldung, wenn sie mitgewählt wird, einer richtigen = wenn sie fehlt */
export function multiFixed(options: readonly Opt5[], rightIdx: readonly number[], row = 0): Extract<Content, { t: "choice" }> {
  const mistakes = options.map((o, i) => (o.message ? { option: i, message: o.message, ...(o.why ? { why: o.why } : {}), ...(o.next ? { next: o.next } : {}), ...(o.short ? { short: o.short } : {}), row } : null)).filter((m): m is NonNullable<typeof m> => !!m);
  return { t: "choice", options: options.map((o) => o.text), answer: [...rightIdx].sort((a, b) => a - b), multiple: true, ...(mistakes.length ? { mistakes } : {}) };
}
/** Mehrfachauswahl, Reihenfolge gemischt */
export function multiOf(rng: Rng, rights: readonly Opt5[], wrongs: readonly Opt5[], row = 0): Extract<Content, { t: "choice" }> {
  const all = shuffle(rng, [...rights.map((o) => ({ o, r: true })), ...wrongs.map((o) => ({ o, r: false }))]);
  return multiFixed(all.map((x) => x.o), all.map((x, i) => (x.r ? i : -1)).filter((i) => i >= 0), row);
}
/** Einfachauswahl in fester Reihenfolge (z. B. „keine · eine · zwei · drei“) */
export function singleFixed(options: readonly Opt5[], right: number, row = 0): Extract<Content, { t: "choice" }> {
  const mistakes = options.map((o, i) => (i !== right && o.message ? { option: i, message: o.message, ...(o.why ? { why: o.why } : {}), ...(o.next ? { next: o.next } : {}), ...(o.short ? { short: o.short } : {}), row } : null)).filter((m): m is NonNullable<typeof m> => !!m);
  return { t: "choice", options: options.map((o) => o.text), answer: [right], ...(mistakes.length ? { mistakes } : {}) };
}

// ===========================================================================
// §8 Selbsttest

/** Selbsttest der Helfer (2000 Seeds): `npx tsx src/content/blocks/util-k12-k5.ts` */
export function checkK5(): string[] {
  const errs: string[] = [];
  const fail = (m: string) => { if (errs.length < 50) errs.push(m); };
  for (const q of QUADS) if (q.a ** 2 + q.b ** 2 + q.c ** 2 !== q.d ** 2) fail("Quadrupel falsch " + JSON.stringify(q));
  const rng = (() => { let s = 12345; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; })();
  const kinds: PairKind[] = ["identisch", "parallel", "schneidend", "windschief"];
  for (let i = 0; i < 2000; i++) {
    const kind = kinds[i % 4];
    const pair = makePair(rng, kind);
    if (classifyPair(pair.g, pair.h) !== kind) fail("classifyPair " + kind);
    const ex = lineRel(pair.g.p, pair.g.u, pair.h.q, pair.h.v);
    const map: Record<string, PairKind> = { identical: "identisch", parallel: "parallel", intersect: "schneidend", skew: "windschief" };
    if (map[ex.rel] !== kind) fail(`vec.ts lineRel ${ex.rel} ≠ ${kind}`);
    if (kind === "schneidend") {
      const it = intersect(pair.g, pair.h);
      if (!it || !eqV(it.S, pair.S!) || it.r !== pair.r || it.s !== pair.s) fail("intersect");
      if (onLine(pair.g, pair.S!) === null || onLine({ p: pair.h.q, u: pair.h.v }, pair.S!) === null) fail("onLine(S)");
    }
    if (kind === "identisch" && onLine(pair.g, pair.h.q) === null) fail("identisch: q nicht auf g");
    if (kind === "parallel" && onLine(pair.g, pair.h.q) !== null) fail("parallel: q auf g");
    const q = quadVec(rng, { dMax: 15 });
    if (intNorm(q) === null) fail("quadVec Betrag nicht ganzzahlig");
    const E = { p: randPt(rng, -3, 3), u: randDir(rng), w: randDir(rng) };
    if (isZeroV(crossV(E.u, E.w))) continue;
    const rr = randInt(rng, -3, 3), ss = randInt(rng, -3, 3);
    const P = addV(E.p, addV(mulV(E.u, rr), mulV(E.w, ss)));
    const rs = onPlane(E, P);
    if (!rs || rs[0] !== rr || rs[1] !== ss) fail("onPlane");
    if (onPlane(E, addV(P, crossV(E.u, E.w))) !== null) fail("onPlane (außerhalb)");
  }
  for (const n of NICE_COS) if (Math.abs(Math.cos((n.deg * Math.PI) / 180) - n.cos) > 1e-12) fail("NICE_COS " + n.deg);
  if (Math.abs(angleDeg([1, 0, 0], [1, 1, 0]) - 45) > 1e-9) fail("angleDeg");
  return errs;
}
declare const process: { argv: string[] };
if (typeof process !== "undefined" && process.argv[1]?.endsWith("util-k12-k5.ts")) {
  const e = checkK5();
  console.log(e.length ? "FEHLER:\n" + e.join("\n") : "checkK5 ok");
  console.log("QUADS:", QUADS.length, "davon a>0:", QUADS.filter((q) => q.a > 0).length);
}
