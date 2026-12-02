// Jahrgang 12/13 · Kapitel 7 (Abstände und Winkel; nur eA): gemeinsame Helfer für k12-k7a, k12-k7b, k12-k7c.
// Siehe scratchpad q/DESIGN-KAP7.md, Abschnitt 13.3. Erweiterungen NUR additiv am Dateiende, nie Signaturen ändern.
//
// Alles von util-k12-k6 (und damit util-k12-k5) wird mit durchgereicht (V3, Pl, texPl, texLhs, planePiece, kgInput, mx, mt, W, regIn …).
//
// §1 Exakte Rechnung: Q = Rat (exact.ts), qTex, qText, ratDec, sqrtForm, distForm (Abstand als ganze Zahl / Bruch / a√b / a√b : c)
// §2 Abstände und Lotfußpunkte: distPointPlane, footPointPlane, distPointLine, footPointLine, distSkew
// §3 Winkel: angleLines, angleLinePlane, anglePlanes, exactSpecial
// §4 Zahlen „Ergebnis zuerst“: NORMS, normalVec, normalSurd, perpTo, makePointPlane, makePointLine, makeSkew, makeAnglePair, sphereArc
// §5 Darstellung: texSurd, texDistNumer, texDistFrac, texDistForm, distText, formField (Zahlfeld / Wurzelgruppe / Bruchgruppe passend zur Form)
// §6 Gegenproben und Selbsttest: checkK7() (unabhängig über zweiten Rechenweg)
//
// Regeln (Lehrer): Einheiten in jeder Lösungswegzeile, Formeln als Formel-Baustein, Minus „−“, Dezimalkomma, Abstand nie als lange Dezimalzahl.

import type { MathContent, Rng } from "../types";
import { add as qAdd, div as qDiv, eq as qEq, fromNumber, mul as qMul, rat, rvAdd, rvDot, rvFrom, rvScale, rvSub, sub as qSub, toNumber, ZERO, type Rat, type RV } from "@schule/luecken/src/content/exact";
import {
  N, V3, type Pl, addV, subV, mulV, dotV, crossV, n2V, isZeroV, gcdV, randV, QUADS, permSign, texCol, tn, tp, retry, pick, shuffle, randInt, cl, coin, mx, fixMinus,
} from "./util-k12-k6";
import { splitRoot } from "./util-k9-k1";

export * from "./util-k12-k6";
export type Q = Rat;

// ===========================================================================
// §1 Exakte Rechnung

/** Zahl → Bruch */
export const q = (x: number): Rat => fromNumber(x);
/** Bruch als Zahl (nur für Anzeige/Vergleich) */
export const qNum = (r: Rat): number => toNumber(r);
export const qIsInt = (r: Rat): boolean => r.d === 1n;
/** Bruch als TeX: 5, -\frac{2}{3}, \frac{7}{3} (Minus vor dem Bruch) */
export function qTex(r: Rat): string {
  if (r.d === 1n) return tn(Number(r.n));
  return `${r.n < 0n ? "-" : ""}\\frac{${(r.n < 0n ? -r.n : r.n).toString()}}{${r.d.toString()}}`;
}
/** Bruch als TeX, negative Werte in Klammern */
export const qTexP = (r: Rat): string => (r.n < 0n ? `\\left(${qTex(r)}\\right)` : qTex(r));
/** Bruch als Text: 5, −2/3 */
export function qText(r: Rat): string {
  if (r.d === 1n) return `${r.n < 0n ? "−" : ""}${(r.n < 0n ? -r.n : r.n).toString()}`;
  return `${r.n < 0n ? "−" : ""}${(r.n < 0n ? -r.n : r.n).toString()}/${r.d.toString()}`;
}
/** endliche Dezimalzahl (höchstens `places` Nachkommastellen), sonst null */
export function ratDec(r: Rat, places = 3): number | null {
  const x = toNumber(r);
  const f = 10 ** places;
  return Math.abs(x * f - Math.round(x * f)) < 1e-6 && qEq(fromNumber(cl(x, places)), r) ? cl(x, places) : null;
}
export const qAbs = (r: Rat): Rat => (r.n < 0n ? rat(-r.n, r.d) : r);
/** Rat-Vektor → Zahlen (nur wenn ganzzahlig, sonst null) */
export function rvInts(v: RV): V3 | null {
  return v.every((x) => x.d === 1n) ? (v.map((x) => Number(x.n)) as V3) : null;
}
export const rvNums = (v: RV): number[] => v.map((x) => cl(toNumber(x), 9));
const gcdN = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdN(b, a % b));

/** Abstand √(p/q) in der einfachsten Form a·√b : c (b quadratfrei, gcd(a, c) = 1): d = a·√b / c */
export interface Surd { a: number; b: number; c: number }
export function sqrtForm(p: number, qq = 1): Surd {
  // √(p/q) = √(p·q)/q
  const m = p * qq;
  const [k, b] = splitRoot(m);
  const g = gcdN(k, qq) || 1;
  return { a: k / g, b, c: qq / g };
}
/** Abstand aus d² (exakter Bruch) */
export function surdOf(d2: Rat): Surd {
  return sqrtForm(Number(d2.n), Number(d2.d));
}
export type DistForm =
  | { kind: "int"; v: number }
  | { kind: "frac"; p: number; q: number }
  | { kind: "root"; a: number; b: number }
  | { kind: "rootfrac"; a: number; b: number; den: number };
/** Form eines Abstands: ganze Zahl, Bruch p/q, a√b oder a√b : c */
export function distForm(s: Surd): DistForm {
  if (s.b === 1) return s.c === 1 ? { kind: "int", v: s.a } : { kind: "frac", p: s.a, q: s.c };
  return s.c === 1 ? { kind: "root", a: s.a, b: s.b } : { kind: "rootfrac", a: s.a, b: s.b, den: s.c };
}
/** Abstand als Zahl */
export const distValue = (s: Surd): number => (s.a * Math.sqrt(s.b)) / s.c;

// ===========================================================================
// §2 Abstände und Lotfußpunkte (exakt)

/** Abstand eines Punktes von einer Ebene: Zähler n·R − d₀ (mit Vorzeichen), n² = |n|² */
export interface Dist { num: number; n2: number }
export interface DistS extends Dist { signed: number }
export function distPointPlane(R: readonly number[], E: Pl): DistS {
  const num = cl(dotV(E.n, R) - E.d);
  return { num, signed: num, n2: n2V(E.n) };
}
/** Abstand aus Zähler und |n|² als Surd: d = |num| / √n2 */
export function distOfNum(dd: Dist): Surd {
  const num = Math.abs(dd.num);
  // |num|/√n2 = |num|·√n2 / n2
  const [k, b] = splitRoot(dd.n2);
  // √n2 = k√b: |num|/(k√b) = |num|·√b/(k·b)
  const den = k * b;
  const g = gcdN(num, den) || 1;
  return { a: num / g, b, c: den / g };
}
/** Lotfußpunkt F = R + t·n von R auf E (exakt): t = −(n·R − d₀)/|n|² */
export function footPointPlane(R: readonly number[], E: Pl): { t: Rat; F: Rat[] } {
  const dd = distPointPlane(R, E);
  const t = qDiv(q(-dd.num), q(dd.n2));
  return { t, F: rvAdd(rvFrom(R), rvScale(rvFrom(E.n), t)) };
}
/** Lotfußpunkt F = P + t·u von R auf die Gerade P + t·u (exakt): t = ((R − P)·u)/|u|², d² = |RF|² */
export function footPointLine(R: readonly number[], P: readonly number[], u: readonly number[]): { t: Rat; F: Rat[] } {
  const t = qDiv(rvDot(rvSub(rvFrom(R), rvFrom(P)), rvFrom(u)), q(n2V(u)));
  return { t, F: rvAdd(rvFrom(P), rvScale(rvFrom(u), t)) };
}
export function distPointLine(R: readonly number[], P: readonly number[], u: readonly number[]): { t: Rat; F: Rat[]; d2: Rat } {
  const { t, F } = footPointLine(R, P, u);
  const w = rvSub(rvFrom(R), F);
  return { t, F, d2: rvDot(w, w) };
}
/** Windschiefe Geraden g: P + s·u, h: Q + t·v. n = u × v, z = (Q − P)·n, d = |z|/|n|; Fußpunkte G ∈ g, H ∈ h des gemeinsamen Lotes (exakt, über das 2×2-System) */
export function distSkew(P: readonly number[], u: readonly number[], Qp: readonly number[], v: readonly number[]): { n: V3; z: number; n2: number; s: Rat; t: Rat; G: Rat[]; H: Rat[]; d2: Rat } {
  const n = crossV(u, v);
  const PQ = subV(Qp, P);
  const z = dotV(PQ, n);
  const n2 = n2V(n);
  // (P + s u − Q − t v)·u = 0 und ·v = 0:  s·uu − t·uv = PQ·u,  s·uv − t·vv = PQ·v
  const uu = q(n2V(u)), vv = q(n2V(v)), uv = q(dotV(u, v));
  const a = rvDot(rvFrom(PQ), rvFrom(u)), b = rvDot(rvFrom(PQ), rvFrom(v));
  const det = qSub(qMul(qSub(ZERO, uu), vv), qMul(qSub(ZERO, uv), uv)); // uu·(−vv) − (−uv)·uv
  // Cramer: [uu −uv; uv −vv]·[s; t] = [a; b]
  const s = qDiv(qSub(qMul(a, qSub(ZERO, vv)), qMul(qSub(ZERO, uv), b)), det);
  const t = qDiv(qSub(qMul(uu, b), qMul(uv, a)), det);
  const G = rvAdd(rvFrom(P), rvScale(rvFrom(u), s));
  const H = rvAdd(rvFrom(Qp), rvScale(rvFrom(v), t));
  const w = rvSub(G, H);
  return { n, z, n2, s, t, G, H, d2: rvDot(w, w) };
}

// ===========================================================================
// §3 Winkel

/** spitzer Winkel zwischen zwei Geraden (Richtungen u, v): cos² exakt, Grad ungerundet */
export function angleLines(u: readonly number[], v: readonly number[]): { cos2: Rat; deg: number } {
  const d = dotV(u, v);
  const cos2 = qDiv(q(d * d), q(n2V(u) * n2V(v)));
  const c = Math.abs(d) / Math.sqrt(n2V(u) * n2V(v));
  return { cos2, deg: (Math.acos(Math.min(1, c)) * 180) / Math.PI };
}
/** Winkel zwischen Gerade (Richtung u) und Ebene (Normalenvektor n): sin² exakt, Grad ungerundet (asin, nicht acos) */
export function angleLinePlane(u: readonly number[], n: readonly number[]): { sin2: Rat; deg: number } {
  const d = dotV(u, n);
  const sin2 = qDiv(q(d * d), q(n2V(u) * n2V(n)));
  const s = Math.abs(d) / Math.sqrt(n2V(u) * n2V(n));
  return { sin2, deg: (Math.asin(Math.min(1, s)) * 180) / Math.PI };
}
/** Schnittwinkel zweier Ebenen (Normalenvektoren n₁, n₂): cos² exakt, Grad ungerundet */
export const anglePlanes = (n1: readonly number[], n2: readonly number[]): { cos2: Rat; deg: number } => angleLines(n1, n2);
/** cos² (bzw. sin²) → Sonderwinkel 0, 30, 45, 60, 90 (spitz), sonst null */
export function exactSpecial(x: Rat): 0 | 30 | 45 | 60 | 90 | null {
  const is = (p: bigint, qq: bigint) => x.n * qq === p * x.d;
  if (is(1n, 1n)) return 0;
  if (is(3n, 4n)) return 30;
  if (is(1n, 2n)) return 45;
  if (is(1n, 4n)) return 60;
  if (x.n === 0n) return 90;
  return null;
}

// ===========================================================================
// §4 Zahlen „Ergebnis zuerst“

const prim = (a: number, b: number, c: number): boolean => gcdV([a, b, c]) === 1;
/** primitive Quadrupel je Betrag d (z. B. 3: (1,2,2); 7: (2,3,6); 9: (1,4,8), (4,4,7); 11: (2,6,9), (6,6,7); 13: (0,5,12), (3,4,12) …) */
export const NORMS: Record<number, [number, number, number][]> = (() => {
  const out: Record<number, [number, number, number][]> = {};
  for (const qd of QUADS) if (prim(qd.a, qd.b, qd.c)) (out[qd.d] ??= []).push([qd.a, qd.b, qd.c]);
  return out;
})();
/** Vektor mit ganzzahligem Betrag `norm` (Komponenten und Vorzeichen zufällig); opts.noZero: keine Nullkomponente, opts.zero: genau eine Null */
export function normalVec(rng: Rng, norm: number, o: { noZero?: boolean; zero?: boolean } = {}): V3 {
  const pool = (NORMS[norm] ?? []).filter(([a]) => (o.noZero ? a > 0 : o.zero ? a === 0 : true));
  if (!pool.length) throw new Error("kein Normalenvektor mit Betrag " + norm);
  return permSign(rng, pick(rng, pool));
}
/** Normalenvektor mit |n|² nicht quadratisch (a√b-Abstände): |n|² aus der Liste, Komponenten klein (≤ 3) */
export function normalSurd(rng: Rng, n2s: readonly number[] = [5, 6, 10, 11, 14]): V3 {
  return retry(() => {
    const v = randV(rng, -3, 3, { maxZeros: 1 });
    return n2s.includes(n2V(v)) && gcdV(v) === 1 ? v : null;
  });
}
/** ganzzahlige primitive Vektoren ⊥ n (Komponenten −m … m), Cache je (n, m) */
const perpCache = new Map<string, V3[]>();
export function perpList(n: readonly number[], m = 4): V3[] {
  const key = `${n.join(",")}/${m}`;
  let l = perpCache.get(key);
  if (!l) {
    l = [];
    for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) for (let c = -m; c <= m; c++) if ((a || b || c) && a * n[0] + b * n[1] + c * n[2] === 0 && gcdV([a, b, c]) === 1) l.push([a, b, c]);
    perpCache.set(key, l);
  }
  return l;
}
/** zufälliger primitiver ganzzahliger Vektor ⊥ n (Komponenten höchstens maxComp; sonst null) */
export function perpTo(n: readonly number[], rng: Rng, o: { maxComp?: number; not?: readonly (readonly number[])[]; noZero?: boolean } = {}): V3 | null {
  const l = perpList(n, o.maxComp ?? 4).filter((v) => (!o.noZero || v.every((x) => x !== 0)) && !(o.not ?? []).some((w) => isZeroV(crossV(v, w))));
  return l.length ? pick(rng, l) : null;
}

export interface PointPlane { E: Pl; R: V3; F: V3; k: number; dist: Dist }
/**
 * Punkt und Ebene mit ganzzahligem Lotfußpunkt: n aus nNorm (Betrag 3, 5, 7, 9, 11, 13 oder "surd" mit |n|² nicht quadratisch), F ∈ E, R = F + k·n.
 * Abstand = |k|·|n|, Zähler n·R − d₀ = k·|n|². Koordinaten von R, F höchstens maxCoord; fine(R, F, E) filtert zusätzlich (Sachkontexte).
 */
export function makePointPlane(rng: Rng, o: { nNorm: number | "surd"; k: readonly number[]; maxCoord?: number; fCoord?: number; fLo?: number; fHi?: number; zeroOk?: boolean; zero?: boolean; noZero?: boolean; maxN?: number; fine?: (R: V3, F: V3, E: Pl) => boolean }): PointPlane {
  const mc = o.maxCoord ?? 9, fc = o.fCoord ?? 4;
  return retry(() => {
    const n = o.nNorm === "surd" ? normalSurd(rng) : normalVec(rng, o.nNorm, { zero: o.zero, noZero: o.noZero });
    if (o.maxN !== undefined && n.some((x) => Math.abs(x) > o.maxN!)) return null;
    const F = randV(rng, o.fLo ?? -fc, o.fHi ?? fc + 1);
    const k = pick(rng, o.k);
    if (k === 0 && !o.zeroOk) return null;
    const R = addV(F, mulV(n, k));
    if (R.some((x) => Math.abs(x) > mc)) return null;
    const E: Pl = { n, d: dotV(n, F) };
    if (Math.abs(E.d) > 60) return null;
    if (o.fine && !o.fine(R, F, E)) return null;
    return { E, R, F, k, dist: { num: cl(k * n2V(n)), n2: n2V(n) } };
  });
}

export interface PointLine { P: V3; u: V3; R: V3; F: V3; t0: number; w: V3; d2: number }
/**
 * Punkt R und Gerade P + t·u mit ganzzahligem Lotfußpunkt F = P + t₀·u: |u| ganzzahlig (uNorm), w ⊥ u, R = F + w. Abstand √(|w|²):
 * wNorm "int" (|w| ganzzahlig) oder "surd" (|w|² nicht quadratisch, a√b möglich).
 */
export function makePointLine(rng: Rng, o: { uNorm: number; wNorm: "int" | "surd"; t0: readonly number[]; maxCoord?: number; wMax?: number }): PointLine {
  const mc = o.maxCoord ?? 9;
  return retry(() => {
    const u = normalVec(rng, o.uNorm);
    const t0 = pick(rng, o.t0);
    if (t0 === 0) return null;
    const P = randV(rng, -3, 4);
    const F = addV(P, mulV(u, t0));
    const w = perpTo(u, rng, { maxComp: o.wMax ?? 6 });
    if (!w) return null;
    const k = pick(rng, [-2, -1, 1, 2]);
    const wk = mulV(w, k);
    const w2 = n2V(wk);
    const isSq = Number.isInteger(Math.sqrt(w2));
    if ((o.wNorm === "int") !== isSq) return null;
    const R = addV(F, wk);
    if ([R, F, P].some((p) => p.some((x) => Math.abs(x) > mc))) return null;
    return { P, u, R, F, t0, w: wk, d2: w2 };
  });
}

export interface Skew { P: V3; u: V3; Q: V3; v: V3; n: V3; G: V3; H: V3; s: number; t: number; dist: Dist }
/**
 * Windschiefe Geraden g: P + s·u, h: Q + t·v mit gemeinsamem Lot G → H = G + k·n (n aus nNorm oder "surd"); u, v ⊥ n, nicht parallel;
 * P = G − a·u (also s = a am Fußpunkt), Q = H + b·v (t = −b). Abstand = |k|·|n|. orth: u ⊥ v zusätzlich.
 */
export function makeSkew(rng: Rng, o: { nNorm: number | "surd"; k: readonly number[]; a: readonly number[]; b: readonly number[]; orth?: boolean; maxCoord?: number; maxComp?: number; fine?: (s: Skew) => boolean }): Skew {
  const mc = o.maxCoord ?? 9;
  return retry(() => {
    const n = o.nNorm === "surd" ? normalSurd(rng) : normalVec(rng, o.nNorm);
    const u = perpTo(n, rng, { maxComp: o.maxComp ?? 4 });
    const v = u && perpTo(n, rng, { maxComp: o.maxComp ?? 4, not: [u] });
    if (!u || !v) return null;
    if (o.orth && dotV(u, v) !== 0) return null;
    const G = randV(rng, -3, 3);
    const k = pick(rng, o.k);
    const a = pick(rng, o.a), b = pick(rng, o.b);
    if (k === 0) return null;
    const H = addV(G, mulV(n, k));
    const P = subV(G, mulV(u, a)), Qp = addV(H, mulV(v, b));
    if ([P, Qp, G, H].some((p) => p.some((x) => Math.abs(x) > mc))) return null;
    const out: Skew = { P, u, Q: Qp, v, n, G, H, s: a, t: -b, dist: { num: cl(k * n2V(n)), n2: n2V(n) } };
    if (o.fine && !o.fine(out)) return null;
    return out;
  });
}

/** Vektoren a, v mit exaktem (a·v)² · qq = p · |a|² · |v|² (cos² = p/qq), ganzzahlig, Komponenten höchstens maxA bzw. 4; `deg` nur zur Kontrolle (spitzer Winkel) */
export function makeAnglePair(rng: Rng, o: { cos2: [number, number]; maxA?: number; maxV?: number; noZero?: boolean }): { a: V3; v: V3 } {
  const [p, qq] = o.cos2;
  const ma = o.maxA ?? 3, mv = o.maxV ?? 4;
  return retry(() => {
    const a = randV(rng, -ma, ma, { noZero: o.noZero, maxZeros: 1 });
    const v = randV(rng, -mv, mv, { noZero: o.noZero, maxZeros: 1 });
    if (isZeroV(a) || isZeroV(v)) return null;
    const d = dotV(a, v);
    return d * d * qq === p * n2V(a) * n2V(v) ? { a, v } : null;
  });
}

/** Bogenlänge auf einem Großkreis: α/360° · U (Erdumfang U = 40 000 km als Modell); Rundung durch den Aufrufer */
export const sphereArc = (alphaDeg: number, U = 40000): number => (alphaDeg / 360) * U;

// ===========================================================================
// §5 Darstellung

/** a√b als TeX (a = 1 entfällt) */
export const texSurd = (a: number, b: number): string => (b === 1 ? tn(a) : `${a === 1 ? "" : tn(a)}\\sqrt{${tn(b)}}`);
/** Zähler n₁r₁ + n₂r₂ + n₃r₃ − d₀ mit eingesetzten Zahlen (negative in Klammern; Faktor-0-Glieder bleiben stehen); unit hinter den Koordinaten nicht (Zähler hat die Einheit nur im Ergebnis) */
export function texDistNumer(R: readonly number[], E: Pl): string {
  const terms = E.n.map((c, i) => `${tp(c)}\\cdot ${tp(R[i])}`).join("+");
  return `${terms}${E.d < 0 ? `-\\left(${tn(E.d)}\\right)` : `-${tn(E.d)}`}`;
}
/** Abstandsform als TeX: 6, \frac{14}{3}, 2\sqrt{6}, \frac{4\sqrt{6}}{3} (unit hinter dem Ganzen) */
export function texDistForm(f: DistForm, unit?: string): string {
  const u = unit ? `\\,\\text{${unit}}` : "";
  switch (f.kind) {
    case "int": return `${tn(f.v)}${u}`;
    case "frac": return `\\frac{${tn(f.p)}}{${tn(f.q)}}${u}`;
    case "root": return `${texSurd(f.a, f.b)}${u}`;
    case "rootfrac": return `\\frac{${texSurd(f.a, f.b)}}{${tn(f.den)}}${u}`;
  }
}
/** Abstandsform als Text: 6, 14/3, 2√6, 4√6/3 */
export function distText(f: DistForm): string {
  switch (f.kind) {
    case "int": return String(f.v);
    case "frac": return `${f.p}/${f.q}`;
    case "root": return `${f.a === 1 ? "" : f.a}√${f.b}`;
    case "rootfrac": return `${f.a === 1 ? "" : f.a}√${f.b}/${f.den}`;
  }
}
/** Abstand aus Zähler/|n|² als Form (z. B. num = 14, n² = 9 → 14/3) */
export const distFormOfNum = (dd: Dist): DistForm => distForm(distOfNum(dd));

/**
 * Abstandsfeld `lead ☐ trail` passend zur Form: ganze Zahl → Zahlfeld, a√b → Wurzelgruppe (Anmerkung bei nicht vereinfachtem Radikanden),
 * Bruch p/q → Bruchgruppe (Anmerkung bei nicht gekürztem Bruch), a√b : c → rootfrac. Einheit als TeX hinter dem Feld (unit).
 */
export function formField(lead: string, f: DistForm, o: { trail?: string; unit?: string; mistakes?: ReturnType<typeof N>["mistakes"]; width?: number } = {}): MathContent {
  const u = o.unit ? `\\,\\text{${o.unit}}` : "";
  const m = mx().t(lead);
  const w = o.width ?? 3;
  if (f.kind === "int") {
    m.num(f.v, o.mistakes ?? [], { width: w });
    m.t(u + (o.trail ?? ""));
    return m.done("left");
  }
  if (f.kind === "root") {
    const i = m.slots.length;
    m.num(f.a, [], { width: w }).t("\\sqrt{").num(f.b, [], { width: w }).t("}");
    m.t(u + (o.trail ?? ""));
    const out = m.done("left");
    out.groups = [{ kind: "root", coef: i, rad: i + 1, value: [f.a, f.b], simplify: "remark" }];
    return out;
  }
  if (f.kind === "frac") {
    const i = m.slots.length;
    m.t("\\frac{").num(f.p, [], { width: w }).t("}{").num(f.q, [], { width: w }).t("}");
    m.t(u + (o.trail ?? ""));
    const out = m.done("left");
    out.groups = [{ kind: "frac", num: i, den: i + 1, value: [f.p, f.q], reduce: "remark" }];
    return out;
  }
  const i = m.slots.length;
  m.t("\\frac{").num(f.a, [], { width: w }).t("\\sqrt{").num(f.b, [], { width: w }).t("}}{").num(f.den, [], { width: w }).t("}");
  m.t(u + (o.trail ?? ""));
  const out = m.done("left");
  out.groups = [{ kind: "rootfrac", coef: i, rad: i + 1, den: i + 2, value: [f.a, f.b, f.den] }];
  return out;
}

// ===========================================================================
// §6 Gegenproben und Selbsttest

/** Selbsttest der Helfer (2000 Seeds, unabhängige Gegenproben): `npx tsx src/content/blocks/util-k12-k7.ts` */
export function checkK7(): string[] {
  const errs: string[] = [];
  const fail = (m: string) => { if (errs.length < 50) errs.push(m); };
  const rng = (() => { let s = 4242; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; })();
  const sqrtNum = (r: Rat) => Math.sqrt(toNumber(r));
  // Normalenvektoren: Betrag ganzzahlig, Liste vollständig (Anzahl Varianten)
  for (const d of [3, 5, 7, 9, 11, 13, 15]) {
    const l = NORMS[d];
    if (!l?.length) fail("NORMS fehlt " + d);
    for (const [a, b, c] of l ?? []) if (a * a + b * b + c * c !== d * d) fail("NORMS falsch " + d);
  }
  const perp = perpList([2, 3, 6], 4);
  if (perp.length !== 12 && perp.length !== 24) fail(`perpList (2|3|6) Länge ${perp.length}`);
  for (let i = 0; i < 2000; i++) {
    // Punkt–Ebene: Formel gegen Lotfußpunkt
    const nn = pick(rng, [3, 5, 7, 9, 11, "surd"] as const);
    const pp = makePointPlane(rng, { nNorm: nn, k: [-3, -2, -1, 1, 2, 3] });
    const dd = distPointPlane(pp.R, pp.E);
    if (dd.num !== pp.dist.num || dd.n2 !== pp.dist.n2) fail("distPointPlane ≠ Konstruktion");
    const fp = footPointPlane(pp.R, pp.E);
    const fInt = rvInts(fp.F);
    if (!fInt || fInt.some((x, j) => x !== pp.F[j])) fail("footPointPlane ≠ F");
    const w = rvSub(rvFrom(pp.R), fp.F);
    const d2 = rvDot(w, w);
    const viaFormula = qDiv(q(dd.num * dd.num), q(dd.n2));
    if (!qEq(d2, viaFormula)) fail("Punkt–Ebene: Lot-Quadrat ≠ Formel");
    const form = distFormOfNum(dd);
    const val = form.kind === "int" ? form.v : form.kind === "frac" ? form.p / form.q : form.kind === "root" ? form.a * Math.sqrt(form.b) : (form.a * Math.sqrt(form.b)) / form.den;
    if (Math.abs(val - sqrtNum(d2)) > 1e-9) fail("distFormOfNum Wert");
    if (!qEq(fp.t, q(-pp.k))) fail("t ≠ −k");
    // Punkt–Gerade: Lotfuß gegen Scheitel von d²(t) = |R − P − t·u|² = |u|²·t² − 2((R−P)·u)·t + |R−P|²
    const wInt = coin(rng);
    const nl = pick(rng, wInt ? [3, 5, 7] : [3, 5, 7, 9, 11]);
    const pl = makePointLine(rng, { uNorm: nl, wNorm: wInt ? "int" : "surd", t0: [-3, -2, -1, 1, 2, 3] });
    const a2 = n2V(pl.u), b1 = -2 * dotV(subV(pl.R, pl.P), pl.u), c0 = n2V(subV(pl.R, pl.P));
    const tScheitel = qDiv(q(-b1), q(2 * a2));
    const dmin2 = qSub(q(c0), qDiv(q(b1 * b1), q(4 * a2)));
    if (!qEq(tScheitel, q(pl.t0))) fail("Scheitel t₀ ≠ Konstruktion");
    if (!qEq(dmin2, q(pl.d2))) fail("Scheitelwert d² ≠ |w|²");
    const dl = distPointLine(pl.R, pl.P, pl.u);
    if (!qEq(dl.d2, q(pl.d2)) || !qEq(dl.t, q(pl.t0))) fail("distPointLine ≠ Konstruktion");
    if (dotV(subV(pl.R, pl.F), pl.u) !== 0) fail("RF nicht ⊥ u");
    // windschief: Hilfsebene gegen Fußpunkte
    const sk = makeSkew(rng, { nNorm: pick(rng, [3, 7, 9, "surd"] as const), k: [-3, -2, -1, 1, 2, 3], a: [-2, -1, 0, 1, 2], b: [-2, -1, 1, 2] });
    const ds = distSkew(sk.P, sk.u, sk.Q, sk.v);
    const kz = qDiv(q(ds.z * ds.z), q(ds.n2));
    if (!qEq(ds.d2, kz)) fail("windschief: Fußpunkte ≠ Hilfsebene");
    if (!qEq(kz, qDiv(q(sk.dist.num * sk.dist.num), q(sk.dist.n2)))) fail("windschief: ≠ Konstruktion");
    const gI = rvInts(ds.G), hI = rvInts(ds.H);
    if (!gI || !hI || gI.some((x, j) => x !== sk.G[j]) || hI.some((x, j) => x !== sk.H[j])) fail("Fußpunkte G, H ≠ Konstruktion");
    if (isZeroV(ds.n)) fail("u ∥ v");
  }
  // Winkel: exakte Sonderfälle und asin/acos
  for (const [cs, deg] of [[[1, 4], 60], [[1, 2], 45], [[3, 4], 30], [[0, 1], 90]] as [[number, number], number][]) {
    for (let i = 0; i < 40; i++) {
      const ap = makeAnglePair(rng, { cos2: cs });
      const al = angleLines(ap.a, ap.v);
      if (exactSpecial(al.cos2) !== deg || Math.abs(al.deg - deg) > 1e-9) fail(`makeAnglePair cos²=${cs} → ${deg}`);
      if (Math.abs(angleLinePlane(ap.a, ap.v).deg + angleLines(ap.a, ap.v).deg - 90) > 1e-9) fail("Gerade–Ebene = 90° − Winkel der Vektoren");
    }
  }
  if (sqrtForm(24, 1).a !== 2 || sqrtForm(24, 1).b !== 6 || surdOf(q(2)).b !== 2 || distForm(sqrtForm(49)).kind !== "int") fail("sqrtForm");
  const half = sqrtForm(1, 4);
  if (half.a !== 1 || half.b !== 1 || half.c !== 2) fail("sqrtForm 1/4");
  if (Math.abs(sphereArc(60) - 6666.6666666) > 1e-3) fail("sphereArc");
  void texCol; void shuffle; void randInt; void addV; void gcdV; void qAdd; void fixMinus;
  return errs;
}
declare const process: { argv: string[] };
if (typeof process !== "undefined" && process.argv[1]?.endsWith("util-k12-k7.ts")) {
  const e = checkK7();
  console.log(e.length ? "FEHLER:\n" + e.join("\n") : "checkK7 ok");
  console.log("NORMS:", Object.entries(NORMS).map(([d, l]) => `${d}:${l.length}`).join(" "));
}
