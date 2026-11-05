// Jahrgang 12/13 · Kapitel 6 (Ebenen und ihre Lagebeziehungen; nur eA): gemeinsame Helfer für k12-k6a … k12-k6d.
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 0.3, und q/INFRA-K6.md. Erweiterungen NUR additiv am Dateiende, nie Signaturen ändern.
//
// §1 Ebenen in Koordinatenform Pl = { n, d } (n·x = d): plFromNormal/Param/Points, onPl, samePl, primitivePl, spannPair, anyPoint, paramOf, traces, traceLines
// §2 Lage Gerade–Ebene: lineVsPlane, classifyLinePlane, makeLinePlane
// §3 Lage Ebene–Ebene: planeVsPlane, makePlanePair, makeThree, classify3
// §4 Projektion und Matrizen: projB, projPt, matVec, rotMat, reflMat
// §5 Darstellung: texLhs, texPl, texNormalForm, texCross, texCrossNum, texDot, texMat, texEquSystem, kgInput (Koordinatengleichung als Feld)
// §6 Sachkontexte CTX6, Raumbild planePiece, spurMarks
// §7 Selbsttest checkK6()
//
// Regeln: alle Zahlen exakt (ganzzahlig, Brüche nur im exakten Kern), Ergebnis zuerst, Gegenprobe über einen zweiten Rechenweg.
// Notation (Lehrer): Einheiten in jeder Lösungswegzeile, Formeln als Formel-Baustein, Minus „−“, Dezimalkomma.

import type { Content, Coord3Content, Coord3Plane, MathContent, Rng } from "../types";
import { lineVsPlane as exLineVsPlane, planeVsPlane as exPlaneVsPlane, samePlaneEq, rank as vRank } from "@schule/luecken/src/content/vec";
import {
  N, V3, addV, subV, mulV, dotV, crossV, isZeroV, isCollinear, gcdV, randV, randDir, texVec, texPt, texCol, tn, tp, tx, retry, pick, shuffle, randInt, cl, coin, mx, mt, fixMinus, unitTex,
} from "./util-k12-k5";

export * from "./util-k12-k5";
export { W, regIn, ynChoice, planeGiven, lineGiven, plInput, glInput, optVec, dl, colTxt, ptTxt, ROW, ROWS_T, rowEqTex, addTerm, mulTex, sumTerm, rowTex, tSolve, ratioTex, gen, half } from "./util-k12-k5b";

// ===========================================================================
// §1 Ebenen n·x = d

/** Ebene in Koordinatenform n₁x₁ + n₂x₂ + n₃x₃ = d */
export interface Pl { n: V3; d: number }
export const plFromNormal = (n: readonly number[], p: readonly number[]): Pl => ({ n: [...n] as V3, d: dotV(n, p) });
export const plFromParam = (p: readonly number[], u: readonly number[], w: readonly number[]): Pl => plFromNormal(crossV(u, w), p);
export const plFromPoints = (A: readonly number[], B: readonly number[], C: readonly number[]): Pl => plFromParam(A, subV(B, A), subV(C, A));
export const onPl = (E: Pl, P: readonly number[]): boolean => Math.abs(dotV(E.n, P) - E.d) < 1e-9;
/** dieselbe Ebene (Vielfaches inkl. d, auch negativ) */
export const samePl = (E1: Pl, E2: Pl): boolean => samePlaneEq(E1.n, E1.d, E2.n, E2.d);
export const scalePl = (E: Pl, k: number): Pl => ({ n: mulV(E.n, k), d: cl(E.d * k) });
const gcd2 = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd2(b, a % b));
/** kleinste ganze Zahlen (ggT von n und d gleich 1), erste Zahl ≠ 0 positiv; d wird mitgekürzt */
export function primitivePl(E: Pl): Pl {
  const g = gcd2(gcdV(E.n), Math.round(Math.abs(E.d))) || 1;
  const f = E.n.find((x) => x !== 0)! < 0 ? -1 : 1;
  return { n: mulV(E.n, f / g), d: cl((E.d * f) / g) };
}
/** n so gekürzt, dass nur die Komponenten (nicht d) teilerfremd sind, erste Zahl ≠ 0 positiv */
export function primitiveVec(n: readonly number[]): V3 {
  const g = gcdV(n) || 1;
  const f = n.find((x) => x !== 0)! < 0 ? -1 : 1;
  return mulV(n, f / g);
}
/** ganzzahlige Vektoren (Komponenten −m … m) ⊥ n, ≠ o */
const orthoVecs = (n: readonly number[], m: number): V3[] => {
  const out: V3[] = [];
  for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) for (let c = -m; c <= m; c++) if ((a || b || c) && a * n[0] + b * n[1] + c * n[2] === 0) out.push([a, b, c]);
  return out;
};
/** zwei unabhängige ganzzahlige Vektoren in E (Richtungen), klein */
export function spannPair(E: Pl, rng: Rng, o: { max?: number } = {}): [V3, V3] {
  return retry(() => {
    for (const m of [o.max ?? 3, 4, 6]) {
      const c = orthoVecs(E.n, m);
      if (c.length < 2) continue;
      for (let i = 0; i < 40; i++) {
        const a = pick(rng, c), b = pick(rng, c);
        if (!isZeroV(crossV(a, b))) return [a, b] as [V3, V3];
      }
    }
    return null;
  });
}
/** ganzzahliger Punkt von E mit Koordinaten lo … hi (null, wenn keiner existiert) */
export function anyPoint(E: Pl, rng: Rng, lo = -6, hi = 8): V3 | null {
  const pts: V3[] = [];
  for (let a = lo; a <= hi; a++) for (let b = lo; b <= hi; b++) {
    if (E.n[2] !== 0) { const c = (E.d - E.n[0] * a - E.n[1] * b) / E.n[2]; if (Number.isInteger(c) && c >= lo && c <= hi) pts.push([a, b, c]); }
    else if (E.n[0] * a + E.n[1] * b === E.d) for (let c = lo; c <= hi; c++) pts.push([a, b, c]);
  }
  return pts.length ? pick(rng, pts) : null;
}
/** Parameterform von E: Stützpunkt und zwei Spannvektoren (Kombinationen, nie die Grundvektoren selbst) */
export function paramOf(E: Pl, rng: Rng): { p: V3; u: V3; w: V3 } {
  return retry(() => {
    const p = anyPoint(E, rng, -4, 6);
    if (!p) return null;
    const [a, b] = spannPair(E, rng);
    const k = pick(rng, [0, 1, -1, 2]), l = pick(rng, [0, 1, -1, 2]);
    const u = addV(a, mulV(b, k)), w = addV(mulV(a, l), b);
    if (1 - k * l === 0) return null;
    return !isZeroV(u) && !isZeroV(w) && !isZeroV(crossV(u, w)) && [u, w].every((v) => v.every((x) => Math.abs(x) <= 8)) ? { p, u, w } : null;
  });
}
/** Spurpunkte S₁, S₂, S₃ (Schnitt mit den Achsen); null, wenn die Achse parallel zu E verläuft oder in E liegt (nicht genau ein Punkt) */
export function traces(E: Pl): (V3 | null)[] {
  return [0, 1, 2].map((i) => {
    if (E.n[i] === 0) return null;
    const v: V3 = [0, 0, 0];
    v[i] = cl(E.d / E.n[i]);
    return v;
  });
}
export type CoordPlane = "x1x2" | "x1x3" | "x2x3";
export const COORD_PLANES: { id: CoordPlane; zero: number; name: string }[] = [
  { id: "x1x2", zero: 2, name: "x₁x₂-Ebene" },
  { id: "x1x3", zero: 1, name: "x₁x₃-Ebene" },
  { id: "x2x3", zero: 0, name: "x₂x₃-Ebene" },
];
/** Spurgerade in einer Koordinatenebene (Stützpunkt, Richtung); null, wenn E parallel zu dieser Koordinatenebene ist */
export function traceLine(E: Pl, plane: CoordPlane): { p: V3; u: V3 } | null {
  const k = COORD_PLANES.find((c) => c.id === plane)!.zero;
  const [i, j] = [0, 1, 2].filter((x) => x !== k);
  const a = E.n[i], b = E.n[j];
  const at = (idx: number, val: number): V3 => { const v: V3 = [0, 0, 0]; v[idx] = cl(val); return v; };
  if (a === 0 && b === 0) return null;
  if (a === 0) return { p: at(j, E.d / b), u: at(i, 1) };
  if (b === 0) return { p: at(i, E.d / a), u: at(j, 1) };
  if (E.d === 0) { const u: V3 = [0, 0, 0]; u[i] = b; u[j] = -a; return { p: [0, 0, 0], u: primitiveVec(u) }; }
  const Sa = at(i, E.d / a), Sb = at(j, E.d / b);
  return { p: Sa, u: subV(Sb, Sa) };
}
export const traceLines = (E: Pl): { plane: CoordPlane; line: { p: V3; u: V3 } | null }[] => COORD_PLANES.map((c) => ({ plane: c.id, line: traceLine(E, c.id) }));

// ===========================================================================
// §2 Lage Gerade–Ebene

export type LGRel = "schneidet" | "parallel" | "liegt";
export interface LinePlane { E: Pl; g: { p: V3; u: V3 }; rel: LGRel; /** Durchstoßpunkt und Parameterwert (nur schneidet) */ D?: V3; t?: number }
/** exakte Lage von g zu E (vec.ts) */
export function lineVsPlane(g: { p: readonly number[]; u: readonly number[] }, E: Pl): { rel: LGRel; t?: number; D?: V3; un: number } {
  const r = exLineVsPlane(E.n, E.d, g.p, g.u);
  return { rel: r.rel === "intersect" ? "schneidet" : r.rel === "inside" ? "liegt" : "parallel", ...(r.t !== undefined ? { t: cl(r.t) } : {}), ...(r.point ? { D: r.point.map((x) => cl(x)) as V3 } : {}), un: dotV(E.n, g.u) };
}
/** Gegenprobe über Rang der Richtung mit zwei Spannvektoren von E und über einen ganzzahligen Punkt von E */
export function classifyLinePlane(g: { p: readonly number[]; u: readonly number[] }, E: Pl): LGRel {
  const a = E.n[0] !== 0 || E.n[1] !== 0 ? crossV(E.n, [0, 0, 1]) : crossV(E.n, [1, 0, 0]);
  const b = crossV(E.n, a);
  if (vRank([g.u, a, b]) === 3) return "schneidet";
  // u liegt in der Richtung von E: Punkt p mit einem Punkt von E vergleichen (ganzzahlig suchen, sonst rationaler Punkt über n/|n|²)
  let P0: V3 | null = null;
  for (let x = -12; x <= 12 && !P0; x++) for (let y = -12; y <= 12 && !P0; y++) {
    if (E.n[2] !== 0) { const z = (E.d - E.n[0] * x - E.n[1] * y) / E.n[2]; if (Number.isInteger(z)) P0 = [x, y, z]; }
    else if (E.n[0] * x + E.n[1] * y === E.d) P0 = [x, y, 0];
  }
  if (!P0) return Math.abs(dotV(E.n, g.p) - E.d) < 1e-9 ? "liegt" : "parallel";
  return vRank([subV(g.p, P0), a, b]) === 2 ? "liegt" : "parallel";
}
/** Gerade-Ebene-Paar der gewünschten Lage; schneidet: Durchstoßpunkt D zuerst (ganzzahlig, t₀ ≠ 0), p = D − t₀·u */
export function makeLinePlane(rng: Rng, rel: LGRel, o: { nMax?: number; dMax?: number; pMax?: number; uMax?: number } = {}): LinePlane {
  const nMax = o.nMax ?? 4, dMax = o.dMax ?? 36, pMax = o.pMax ?? 8, uMax = o.uMax ?? 3;
  return retry(() => {
    const n = randV(rng, -nMax, nMax, { maxZeros: 1 });
    if (isZeroV(n) || gcdV(n) > 2) return null;
    if (rel === "schneidet") {
      const D = randV(rng, -4, 5);
      const E = plFromNormal(n, D);
      if (E.d === 0 || Math.abs(E.d) > dMax) return null;
      const u = randV(rng, -uMax, uMax, { maxZeros: 1 });
      if (isZeroV(u) || gcdV(u) !== 1 || dotV(n, u) === 0) return null;
      const t = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
      const p = subV(D, mulV(u, t));
      if (p.some((x) => Math.abs(x) > pMax)) return null;
      const res: LinePlane = { E, g: { p, u }, rel, D, t };
      const c = lineVsPlane(res.g, E);
      return c.rel === "schneidet" && c.t === t && c.D!.every((x, i) => x === D[i]) && classifyLinePlane(res.g, E) === "schneidet" ? res : null;
    }
    const P = randV(rng, -4, 5);
    const E0 = plFromNormal(n, P);
    if (E0.d === 0 || Math.abs(E0.d) > dMax) return null;
    const [a, b] = spannPair(E0, rng);
    const u = addV(mulV(a, pick(rng, [1, -1, 2])), mulV(b, pick(rng, [0, 1, -1])));
    if (isZeroV(u) || u.some((x) => Math.abs(x) > uMax + 1) || dotV(n, u) !== 0) return null;
    let p: V3;
    if (rel === "liegt") { const q = anyPoint(E0, rng, -6, 8); if (!q) return null; p = q; }
    else { p = randV(rng, -pMax, pMax); if (dotV(n, p) === E0.d) return null; }
    const res: LinePlane = { E: E0, g: { p, u }, rel };
    return lineVsPlane(res.g, E0).rel === rel && classifyLinePlane(res.g, E0) === rel ? res : null;
  });
}

// ===========================================================================
// §3 Lage Ebene–Ebene

export type EERel = "parallel" | "identisch" | "schneidet";
export interface PlanePair { E1: Pl; E2: Pl; rel: EERel; /** Schnittgerade (nur schneidet; Stützpunkt ganzzahlig) */ g?: { p: V3; u: V3 } }
export function planeVsPlane(E1: Pl, E2: Pl): { rel: EERel; g?: { p: number[]; u: number[] } } {
  const r = exPlaneVsPlane(E1.n, E1.d, E2.n, E2.d);
  return { rel: r.rel === "identical" ? "identisch" : r.rel === "parallel" ? "parallel" : "schneidet", ...(r.line ? { g: r.line } : {}) };
}
/** Gegenprobe über Rang des Gleichungssystems (Koeffizientenmatrix und erweiterte Matrix) */
export function classifyPlanePair(E1: Pl, E2: Pl): EERel {
  const rA = vRank([E1.n, E2.n]);
  const rB = vRank([[...E1.n, E1.d], [...E2.n, E2.d]]);
  return rA === 2 ? "schneidet" : rB === 1 ? "identisch" : "parallel";
}
/** Ebenenpaar der gewünschten Lage; schneidet: Schnittgerade zuerst (p ganzzahlig, u klein), n₁, n₂ ⊥ u nicht kollinear */
export function makePlanePair(rng: Rng, rel: EERel, o: { nMax?: number; dMax?: number; factors?: number[] } = {}): PlanePair {
  const nMax = o.nMax ?? 4, dMax = o.dMax ?? 36;
  return retry(() => {
    if (rel === "schneidet") {
      const u = randDir(rng, 2, { maxZeros: 1 });
      const p = randV(rng, -3, 4);
      const ns = orthoVecs(u, nMax).filter((v) => gcdV(v) === 1);
      if (ns.length < 2) return null;
      const n1 = pick(rng, ns), n2 = pick(rng, ns);
      if (isZeroV(crossV(n1, n2))) return null;
      const E1 = plFromNormal(n1, p), E2 = plFromNormal(n2, p);
      if (Math.abs(E1.d) > dMax || Math.abs(E2.d) > dMax) return null;
      const res: PlanePair = { E1, E2, rel, g: { p, u } };
      return planeVsPlane(E1, E2).rel === "schneidet" && classifyPlanePair(E1, E2) === "schneidet" ? res : null;
    }
    const n = randV(rng, -nMax, nMax, { maxZeros: 1 });
    if (isZeroV(n) || gcdV(n) > 1) return null;
    const E1 = plFromNormal(n, randV(rng, -3, 4));
    if (Math.abs(E1.d) > dMax) return null;
    const k = pick(rng, o.factors ?? [2, 3, -1, -2]);
    let E2 = scalePl(E1, k);
    if (rel === "parallel") E2 = { n: E2.n, d: cl(E2.d + pick(rng, [-3, -2, -1, 1, 2, 3])) };
    if (E2.n.some((x) => Math.abs(x) > 12) || Math.abs(E2.d) > 60) return null;
    return planeVsPlane(E1, E2).rel === rel && classifyPlanePair(E1, E2) === rel ? { E1, E2, rel } : null;
  });
}
export type ThreeKind = "punkt" | "gerade" | "prisma" | "parallel";
/** 3×3-System dreier Ebenen: Punkt (eindeutig), Gerade (Büschel), Prisma (paarweise schneidend, kein gemeinsamer Punkt), parallel (zwei Ebenen parallel) */
export interface Three { rows: Pl[]; kind: ThreeKind; X?: V3; g?: { p: V3; u: V3 } }
export function classify3(rows: readonly Pl[]): "punkt" | "gerade" | "keine" {
  const rA = vRank(rows.map((r) => r.n)), rB = vRank(rows.map((r) => [...r.n, r.d]));
  if (rA === 3) return "punkt";
  return rA === rB ? "gerade" : "keine";
}
export function makeThree(rng: Rng, kind: ThreeKind, o: { nMax?: number } = {}): Three {
  const nMax = o.nMax ?? 3;
  return retry(() => {
    if (kind === "punkt") {
      const X = randV(rng, -3, 4);
      const rows = [0, 1, 2].map(() => plFromNormal(randV(rng, -nMax, nMax, { maxZeros: 1 }), X));
      return rows.every((r) => !isZeroV(r.n)) && classify3(rows) === "punkt" ? { rows, kind, X } : null;
    }
    const pr = makePlanePair(rng, "schneidet", { nMax });
    const [n1, n2] = [pr.E1.n, pr.E2.n];
    if (kind === "gerade" || kind === "prisma") {
      const a = pick(rng, [1, 2, -1, -2]), b = pick(rng, [1, -1, 2]);
      const n3 = addV(mulV(n1, a), mulV(n2, b));
      if (isZeroV(n3) || n3.some((x) => Math.abs(x) > 8)) return null;
      const d3 = cl(a * pr.E1.d + b * pr.E2.d) + (kind === "prisma" ? pick(rng, [-2, -1, 1, 2]) : 0);
      const rows = [pr.E1, pr.E2, { n: n3, d: d3 }];
      return classify3(rows) === (kind === "gerade" ? "gerade" : "keine") ? { rows, kind, g: pr.g } : null;
    }
    const q = makePlanePair(rng, "parallel", { nMax });
    const rows = [pr.E1, q.E1, q.E2];
    // zwei parallele Ebenen und eine, die beide schneidet: Ebene 3 = pr.E1 mit n nicht kollinear zu q.E1.n
    const r3 = isZeroV(crossV(pr.E1.n, q.E1.n)) ? null : rows;
    return r3 && classify3(r3) === "keine" ? { rows: [q.E1, q.E2, pr.E1], kind } : null;
  });
}

// ===========================================================================
// §4 Projektion und Matrizen

export type Mat = number[][];
/** Schrägbild-Matrix: (p₁ | p₂ | p₃) ↦ (a·p₁ + p₂ | b·p₁ + p₃) */
export const projB = (a: number, b: number): Mat => [[a, 1, 0], [b, 0, 1]];
export const matVec = (M: Mat, v: readonly number[]): number[] => M.map((row) => cl(row.reduce((s, x, i) => s + x * v[i], 0)));
export const projPt = (a: number, b: number, P: readonly number[]): [number, number] => [cl(a * P[0] + P[1]), cl(b * P[0] + P[2])];
/** Drehung um eine Koordinatenachse (axis 1, 2, 3) um 90°, 180° oder 270° (exakt, ganzzahlig) */
export function rotMat(axis: 1 | 2 | 3, deg: 90 | 180 | 270): Mat {
  const c = deg === 180 ? -1 : 0, s = deg === 90 ? 1 : deg === 270 ? -1 : 0;
  if (axis === 1) return [[1, 0, 0], [0, c, -s], [0, s, c]];
  if (axis === 2) return [[c, 0, s], [0, 1, 0], [-s, 0, c]];
  return [[c, -s, 0], [s, c, 0], [0, 0, 1]];
}
/** Spiegelung an einer Koordinatenebene */
export function reflMat(plane: CoordPlane): Mat {
  const z = COORD_PLANES.find((c) => c.id === plane)!.zero;
  return [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? (i === z ? -1 : 1) : 0)));
}

// ===========================================================================
// §5 Darstellung

/** Summe c₁x₁ + c₂x₂ + c₃x₃ als TeX: Koeffizient 1 und 0 entfallen, Minus „−“ (TeX „-“); alles 0 → 0 */
export function texLhs(n: readonly number[], vars: readonly string[] = ["x_1", "x_2", "x_3"]): string {
  let s = "";
  n.forEach((c, i) => {
    if (c === 0) return;
    const a = Math.abs(c);
    const body = `${a === 1 ? "" : tn(a)}${vars[i]}`;
    s += s === "" ? (c < 0 ? `-${body}` : body) : `${c < 0 ? "-" : "+"}${body}`;
  });
  return s || "0";
}
/** Koordinatengleichung E\colon\ 2x_1-x_2+3x_3=9 (name leer: nur die Gleichung) */
export const texPl = (E: Pl, name = "E"): string => `${name ? `${name}\\colon\\ ` : ""}${texLhs(E.n)}=${tn(E.d)}`;
/** Koordinatengleichung als reiner Text (für explanation/Tipps): 2x₁ − x₂ + 3x₃ = 9 */
export function txtPl(E: Pl): string {
  let s = "";
  E.n.forEach((c, i) => {
    if (c === 0) return;
    const a = Math.abs(c);
    const body = `${a === 1 ? "" : String(a)}x${"₁₂₃"[i]}`;
    s += s === "" ? (c < 0 ? `−${body}` : body) : ` ${c < 0 ? "−" : "+"} ${body}`;
  });
  return `${s || "0"} = ${String(E.d).replace("-", "−").replace(".", ",")}`;
}
/** Normalengleichung (x⃗ − p⃗) · n⃗ = 0; p = Nullvektor: x⃗ · n⃗ = 0 */
export const texNormalForm = (p: readonly number[], n: readonly number[], o: { unit?: string; name?: string } = {}): string =>
  `${o.name ? `${o.name}\\colon\\ ` : ""}${isZeroV(p) ? `\\vec{x}\\cdot ${texVec(n)}` : `\\left(\\vec{x}-${texVec(p, { unit: o.unit })}\\right)\\cdot ${texVec(n)}`}=0`;
/** u⃗ × w⃗ mit ausgeschriebenen Spalten */
export const texCross = (a: readonly number[], b: readonly number[]): string => `${texVec(a)}\\times ${texVec(b)}`;
/** Skalarprodukt mit Einsetzwerten: 1·2 + 2·(−1) + 3·3 (negative Zahlen in Klammern) */
export const texDot = (a: readonly number[], b: readonly number[]): string => a.map((x, i) => `${tp(x)}\\cdot ${tp(b[i])}`).join("+");
/** wie texDot, aber nur innerhalb von aligned (nach &): bricht lange Summen nach dem zweiten Summanden um */
export const texDotBr = (a: readonly number[], b: readonly number[]): string => {
  const t = a.map((x, i) => `${tp(x)}\\cdot ${tp(b[i])}`);
  const one = t.join("+");
  return one.length > 62 ? `${t[0]}+${t[1]}\\\\&\\quad+${t[2]}` : one;
};
/** Kreuzprodukt-Rechnung mit eingesetzten Zahlen als Spalte (u₂w₃ − u₃w₂ usw.) */
export const texCrossNum = (u: readonly number[], w: readonly number[]): string =>
  texCol([[1, 2], [2, 0], [0, 1]].map(([i, j]) => `${tp(u[i])}\\cdot ${tp(w[j])}-${tp(u[j])}\\cdot ${tp(w[i])}`));
/** Matrix als pmatrix (Zeilen mit &) */
export const texMat = (M: Mat): string => `\\begin{pmatrix}${M.map((r) => r.map((x) => tn(x)).join("&")).join("\\\\")}\\end{pmatrix}`;
/** Gleichungssystem I, II, III (Koordinatengleichungen) als aligned */
export const texEquSystem = (rows: readonly Pl[]): string => `\\begin{aligned}${rows.map((r, i) => `\\text{${["I", "II", "III", "IV"][i]}}\\quad&${texLhs(r.n)}=${tn(r.d)}`).join("\\\\")}\\end{aligned}`;
/** Koordinatengleichung als offene Antwort (immer vier Felder, Gruppe coordEq); rule siehe INFRA-K6 §1; sol = Musterlösung */
export function kgInput(sol: Pl, rule: Parameters<typeof kgGroup>[1], o: { name?: string; groupName?: string } = {}): MathContent {
  const f = mx().t(o.name === "" ? "" : `${o.name ?? "E"}\\colon\\ `);
  f.num(sol.n[0], [], { width: 3 }).t("\\,x_1+");
  f.num(sol.n[1], [], { width: 3 }).t("\\,x_2+");
  f.num(sol.n[2], [], { width: 3 }).t("\\,x_3=");
  f.num(sol.d, [], { width: 3 });
  const out = f.done("left");
  out.groups = [kgGroup([0, 1, 2], rule, o.groupName, 3)];
  return out;
}
function kgGroup(n: [number, number, number], rule: Extract<NonNullable<MathContent["groups"]>[number], { kind: "coordEq" }>["rule"], name?: string, d = 3): NonNullable<MathContent["groups"]>[number] {
  return { kind: "coordEq", n, d, rule, ...(name ? { name } : {}) };
}
/** Koordinatengleichung als feste Antwort (KG-fest): vier Zahlfelder, Ersatzform */
export function kgFixed(sol: Pl, o: { name?: string } = {}): MathContent {
  const f = mx().t(`${o.name ?? "E"}\\colon\\ `);
  f.num(sol.n[0], [], { width: 3 }).t("\\,x_1+");
  f.num(sol.n[1], [], { width: 3 }).t("\\,x_2+");
  f.num(sol.n[2], [], { width: 3 }).t("\\,x_3=");
  f.num(sol.d, [], { width: 3 });
  return f.done("left");
}

// ===========================================================================
// §6 Sachkontexte und Raumbild

export interface Ctx6 {
  id: string;
  /** Nominativ der Fläche mit unbestimmtem und bestimmtem Artikel, Dativ mit bestimmtem Artikel */
  a: string;
  the: string;
  dat: string;
  /** zweites Objekt (Gerade): Nominativ/Dativ mit Artikel */
  obj: string;
  objThe: string;
  objDat: string;
  unit: string;
  /** Bedeutung der Achsen als Satz */
  axes: string;
}
export const CTX6: Ctx6[] = [
  { id: "dach", a: "Eine Dachfläche", the: "Die Dachfläche", dat: "der Dachfläche", obj: "Ein Mast", objThe: "Der Mast", objDat: "dem Mast", unit: "m", axes: "x₁ und x₂ geben die Lage am Boden an, x₃ die Höhe (alle Werte in m)." },
  { id: "solar", a: "Ein Solarmodul", the: "Das Solarmodul", dat: "dem Solarmodul", obj: "Ein Sonnenstrahl", objThe: "Der Sonnenstrahl", objDat: "dem Sonnenstrahl", unit: "m", axes: "x₁ und x₂ geben die Lage am Boden an, x₃ die Höhe (alle Werte in m)." },
  { id: "zelt", a: "Eine Zeltwand", the: "Die Zeltwand", dat: "der Zeltwand", obj: "Eine Zeltstange", objThe: "Die Zeltstange", objDat: "der Zeltstange", unit: "m", axes: "x₁ und x₂ geben die Lage am Boden an, x₃ die Höhe (alle Werte in m)." },
  { id: "laser", a: "Eine Glasscheibe", the: "Die Glasscheibe", dat: "der Glasscheibe", obj: "Ein Laserstrahl", objThe: "Der Laserstrahl", objDat: "dem Laserstrahl", unit: "m", axes: "x₁ und x₂ geben die Lage im Raum an, x₃ die Höhe über dem Boden (alle Werte in m)." },
  { id: "wand", a: "Eine schräge Wand", the: "Die schräge Wand", dat: "der schrägen Wand", obj: "Eine Bohrung", objThe: "Die Bohrung", objDat: "der Bohrung", unit: "m", axes: "x₁ und x₂ geben die Lage im Keller an, x₃ die Höhe (alle Werte in m)." },
  { id: "spiegel", a: "Ein ebener Spiegel", the: "Der ebene Spiegel", dat: "dem ebenen Spiegel", obj: "Ein Lichtstrahl", objThe: "Der Lichtstrahl", objDat: "dem Lichtstrahl", unit: "m", axes: "x₁ und x₂ geben die Lage im Raum an, x₃ die Höhe (alle Werte in m)." },
];
/** Ebenenstück für ein Schrägbild (halbtransparent): aus den Spurpunkten, sonst aus zwei Richtungen; null, wenn E nicht darstellbar ist */
export function planePiece(E: Pl, o: { label?: string; color?: "accent" | "coral" | "muted" } = {}): Coord3Plane | null {
  const tr = traces(E);
  const have = tr.filter((x): x is V3 => !!x);
  const base = { ...(o.label ? { label: o.label } : {}), ...(o.color ? { color: o.color } : {}) };
  if (E.d !== 0 && have.length === 3) return { points: have, ...base };
  if (E.d !== 0 && have.length === 2) {
    const k = tr.findIndex((x) => x === null);
    const dir: V3 = [0, 0, 0]; dir[k] = 1;
    const len = k === 0 ? 3 : 2;
    return { p: have[0], u: subV(have[1], have[0]), v: mulV(dir, len), ...base };
  }
  if (E.d !== 0 && have.length === 1) {
    const i = tr.findIndex((x) => x !== null);
    const [j, k] = [0, 1, 2].filter((x) => x !== i);
    const a: V3 = [0, 0, 0], b: V3 = [0, 0, 0]; a[j] = 3; b[k] = 3;
    return { p: have[0], u: a, v: b, ...base };
  }
  return null;
}
/** Spurpunkte beschriftet (S₁ S₂ S₃, verraten keine Zahlen) */
export function spurMarks(E: Pl): NonNullable<Coord3Content["points"]> {
  const names = ["S₁", "S₂", "S₃"];
  return traces(E).map((t, i) => (t ? { at: t, label: names[i] } : null)).filter((x): x is NonNullable<typeof x> => !!x);
}
/** Koordinatenzahl d : n als Spurpunkt-Wert: höchstens eine Nachkommastelle (Halbe) */
export const halfOk = (x: number): boolean => Math.abs(x * 2 - Math.round(x * 2)) < 1e-9;

// ===========================================================================
// §7 Selbsttest

/** Selbsttest der Helfer (2000 Seeds): `npx tsx src/content/blocks/util-k12-k6.ts` */
export function checkK6(): string[] {
  const errs: string[] = [];
  const fail = (m: string) => { if (errs.length < 50) errs.push(m); };
  const rng = (() => { let s = 777; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; })();
  const rels: LGRel[] = ["schneidet", "parallel", "liegt"];
  const eerels: EERel[] = ["schneidet", "parallel", "identisch"];
  for (let i = 0; i < 2000; i++) {
    const rel = rels[i % 3];
    const lp = makeLinePlane(rng, rel);
    const c = lineVsPlane(lp.g, lp.E);
    if (c.rel !== rel || classifyLinePlane(lp.g, lp.E) !== rel) fail("makeLinePlane " + rel);
    if (rel === "schneidet" && (!c.D || c.D.some((x, k) => x !== lp.D![k]) || c.t !== lp.t)) fail("Durchstoßpunkt");
    if (rel === "schneidet" && !onPl(lp.E, lp.D!)) fail("D nicht in E");
    const er = eerels[i % 3];
    const pp = makePlanePair(rng, er);
    if (planeVsPlane(pp.E1, pp.E2).rel !== er || classifyPlanePair(pp.E1, pp.E2) !== er) fail("makePlanePair " + er);
    if (er === "schneidet" && (!onPl(pp.E1, pp.g!.p) || !onPl(pp.E2, pp.g!.p) || dotV(pp.E1.n, pp.g!.u) !== 0 || dotV(pp.E2.n, pp.g!.u) !== 0)) fail("Schnittgerade");
    const kinds: ThreeKind[] = ["punkt", "gerade", "prisma", "parallel"];
    const k3 = kinds[i % 4];
    const th = makeThree(rng, k3);
    const want = k3 === "punkt" ? "punkt" : k3 === "gerade" ? "gerade" : "keine";
    if (classify3(th.rows) !== want) fail("makeThree " + k3);
    if (th.X && !th.rows.every((r) => onPl(r, th.X!))) fail("makeThree X");
    const E = plFromPoints(randV(rng, -3, 3), randV(rng, -3, 3), randV(rng, -3, 3));
    if (!isZeroV(E.n)) {
      const pf = primitivePl(E);
      if (!samePl(E, pf)) fail("primitivePl");
      const sp = spannPair(E, rng);
      if (sp.some((v) => dotV(v, E.n) !== 0) || isZeroV(crossV(sp[0], sp[1]))) fail("spannPair");
      const tl = traceLines(E);
      for (const { plane, line } of tl) {
        if (!line) continue;
        const z = COORD_PLANES.find((c2) => c2.id === plane)!.zero;
        if (line.p[z] !== 0 || line.u[z] !== 0 || Math.abs(dotV(E.n, line.p) - E.d) > 1e-6 || Math.abs(dotV(E.n, line.u)) > 1e-6) fail("traceLine " + plane);
      }
      const ap = anyPoint(E, rng);
      if (ap && !onPl(E, ap)) fail("anyPoint");
    }
  }
  if (JSON.stringify(rotMat(3, 90)) !== JSON.stringify([[0, -1, 0], [1, 0, 0], [0, 0, 1]])) fail("rotMat");
  if (matVec(projB(1, 2), [1, 2, 3]).join() !== "3,5") fail("projB");
  if (texLhs([2, -1, 3]) !== "2x_1-x_2+3x_3" || texLhs([-1, 0, 4]) !== "-x_1+4x_3") fail("texLhs");
  void texPt; void coin; void shuffle; void randInt; void tx; void fixMinus; void unitTex; void mt; void N; void isCollinear; void texPt;
  return errs;
}
declare const process: { argv: string[] };
if (typeof process !== "undefined" && process.argv[1]?.endsWith("util-k12-k6.ts")) {
  const e = checkK6();
  console.log(e.length ? "FEHLER:\n" + e.join("\n") : "checkK6 ok");
}
export type { Content };
