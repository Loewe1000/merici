// Vektorrechnung für Prüfung und Generatoren (Kapitel Vektoren, Geraden, Ebenen): reine Zahlenfunktionen ohne Oberfläche.
// check.ts/formats.ts prüfen damit offene Vektor-Antworten (VecGroup); Generatoren nutzen box3 u. a. für Schrägbilder.

import type { Coord3Content, Vec3 } from "@app/src/content/types";
import {
  eq as eqR, fromNumber, lineRelation, mul as mulR, planeContainsPoint, planeLineRelation, planePlaneRelation, rat, ratEqProportional, rvCollinear, rvDot, rvEq, rvFactor, rvFrom, rvInSpan, rvIsZero, rvOnLine, rvOnPlane, rvRank, toNumber,
  type LineRelation, type PlaneLineRelation, type PlanePlaneRelation,
} from "./exact";

export type V = readonly number[];

export const vAdd = (a: V, b: V): number[] => a.map((x, i) => x + b[i]);
export const vSub = (a: V, b: V): number[] => a.map((x, i) => x - b[i]);
export const vScale = (a: V, r: number): number[] => a.map((x) => x * r);
export const dot = (a: V, b: V): number => a.reduce((sum, x, i) => sum + x * b[i], 0);
export const norm = (a: V): number => Math.sqrt(dot(a, a));
export const cross = (a: V, b: V): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Alle folgenden Prüfungen rechnen exakt mit Brüchen (exact.ts); Zahlen werden auf 12 gültige Stellen gelesen.
export const isZero = (a: V): boolean => rvIsZero(rvFrom(a));
export const vEqual = (a: V, b: V): boolean => rvEq(rvFrom(a), rvFrom(b));

/** Faktor r mit v = r·u (u ≠ 0), sonst null. v = o ergibt r = 0. */
export function factorOf(v: V, u: V): number | null {
  const r = rvFactor(rvFrom(v), rvFrom(u));
  return r === null ? null : toNumber(r);
}

/** kollinear: v = r·u für ein r (auch v = o) bzw. u = o: nur wenn v = o */
export const collinear = (v: V, u: V): boolean => rvCollinear(rvFrom(v), rvFrom(u));

/** Rang der Vektorliste (0–3) */
export const rank = (vs: readonly V[]): number => rvRank(vs.map(rvFrom));

/** v liegt in der Spannmenge von of (v = Linearkombination; auch v = o) */
export const inSpan = (v: V, of: readonly V[]): boolean => rvInSpan(rvFrom(v), of.map(rvFrom));

/** Punkt q liegt auf der Geraden p + t·u */
export const onLine = (q: V, p: V, u: V): boolean => rvOnLine(rvFrom(q), rvFrom(p), rvFrom(u));

/** Punkt q liegt auf der Ebene p + r·u + s·w (u, w unabhängig; sonst Gerade bzw. Punkt) */
export const onPlane = (q: V, p: V, u: V, w: V): boolean => rvOnPlane(rvFrom(q), rvFrom(p), rvFrom(u), rvFrom(w));

/** zwei Geraden (Stütz-, Richtungsvektor) sind gleich */
export const sameLine = (p1: V, u1: V, p2: V, u2: V): boolean => !isZero(u1) && !isZero(u2) && collinear(u1, u2) && onLine(p1, p2, u2);

/** zwei Ebenen (Stützvektor, zwei Spannvektoren) sind gleich */
export function samePlane(p1: V, u1: V, w1: V, p2: V, u2: V, w2: V): boolean {
  if (rank([u1, w1]) !== 2 || rank([u2, w2]) !== 2) return false;
  return inSpan(u1, [u2, w2]) && inSpan(w1, [u2, w2]) && onPlane(p1, p2, u2, w2);
}

/** Lage zweier Geraden (Richtungsvektoren ≠ o): identisch, echt parallel, schneidend (mit Schnittpunkt) oder windschief */
export function lineRel(p: V, u: V, q: V, v: V): { rel: LineRelation; point?: number[] } {
  const r = lineRelation(rvFrom(p), rvFrom(u), rvFrom(q), rvFrom(v));
  return { rel: r.rel, ...(r.point ? { point: r.point.map(toNumber) } : {}) };
}

/**
 * Quader mit den Ecken a (kleinste Koordinaten) und b (größte) als zwölf Strecken für coord3. Verdeckt sind die drei Kanten
 * an der hinteren Ecke (kleinstes x₁, x₂, x₃ – von vorn-rechts-oben gesehen): gestrichelt. color/dashedHidden anpassbar.
 */
export function box3(a: Vec3, b: Vec3, opts: { color?: "accent" | "coral" | "muted"; hidden?: boolean } = {}): NonNullable<Coord3Content["segments"]> {
  const lo = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])];
  const hi = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])];
  const corner = (i: number, j: number, k: number): Vec3 => [i ? hi[0] : lo[0], j ? hi[1] : lo[1], k ? hi[2] : lo[2]];
  const out: NonNullable<Coord3Content["segments"]> = [];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
    // Kanten von (i,j,k) in positive Richtung der drei Achsen
    for (let axis = 0; axis < 3; axis++) {
      const idx = [i, j, k];
      if (idx[axis] === 1) continue;
      const next = [...idx]; next[axis] = 1;
      const from = corner(i, j, k), to = corner(next[0], next[1], next[2]);
      // verdeckt: Kante geht von der hinteren Ecke (0,0,0) aus
      const hiddenEdge = i === 0 && j === 0 && k === 0;
      out.push({ from, to, dashed: opts.hidden === false ? false : hiddenEdge, ...(opts.color ? { color: opts.color } : {}) });
    }
  }
  return out;
}

// --- Ebenen in Koordinatenform n·x = d (Kapitel 6/7), exakt; Wrapper für Generatoren und Selbsttests ---

/** Lage der Geraden p + t·u zur Ebene n·x = d: "intersect" (mit Durchstoßpunkt, orthogonal = u ∥ n), "parallel" (echt) oder "inside" */
export function lineVsPlane(n: V, d: number, p: V, u: V): { rel: PlaneLineRelation; point?: number[]; t?: number; orthogonal?: boolean } {
  const r = planeLineRelation(rvFrom(n), fromNumber(d), rvFrom(p), rvFrom(u));
  return { rel: r.rel, ...(r.point ? { point: r.point.map(toNumber) } : {}), ...(r.t ? { t: toNumber(r.t) } : {}), ...(r.orthogonal !== undefined ? { orthogonal: r.orthogonal } : {}) };
}

/** Lage zweier Ebenen; bei "intersect" die Schnittgerade (u = n₁ × n₂) */
export function planeVsPlane(n1: V, d1: number, n2: V, d2: number): { rel: PlanePlaneRelation; line?: { p: number[]; u: number[] } } {
  const r = planePlaneRelation(rvFrom(n1), fromNumber(d1), rvFrom(n2), fromNumber(d2));
  return { rel: r.rel, ...(r.line ? { line: { p: r.line.p.map(toNumber), u: r.line.u.map(toNumber) } } : {}) };
}

/** dieselbe Ebene: (n₂, d₂) ist ein Vielfaches (≠ 0, auch negativ) von (n₁, d₁) */
export const samePlaneEq = (n1: V, d1: number, n2: V, d2: number): boolean => ratEqProportional(rvFrom(n1), fromNumber(d1), rvFrom(n2), fromNumber(d2)) !== null;

/** Punkt P liegt auf der Ebene n·x = d */
export const pointOnPlaneEq = (P: V, n: V, d: number): boolean => planeContainsPoint(rvFrom(n), fromNumber(d), rvFrom(P));

/** Cosinus² der Sonderwinkel 0°, 30°, 45°, 60°, 90°, 120°, 135°, 150°, 180° als exakter Bruch [Zähler, Nenner] und Vorzeichen von cos */
export const SPECIAL_ANGLES: Readonly<Record<number, { cos2: [number, number]; sign: -1 | 0 | 1 }>> = {
  0: { cos2: [1, 1], sign: 1 }, 30: { cos2: [3, 4], sign: 1 }, 45: { cos2: [1, 2], sign: 1 }, 60: { cos2: [1, 4], sign: 1 }, 90: { cos2: [0, 1], sign: 0 },
  120: { cos2: [1, 4], sign: -1 }, 135: { cos2: [1, 2], sign: -1 }, 150: { cos2: [3, 4], sign: -1 }, 180: { cos2: [1, 1], sign: -1 },
};

/**
 * Winkel zwischen den Vektoren a und b (beide ≠ o) in Grad (0…180). Sonderwinkel exakt: liefert dann ganze Grad (z. B. 60),
 * sonst Gleitkomma. Nur Anzeige/Generator – die Prüfung eingegebener Vektoren (Regel „angle“) rechnet exakt.
 */
export function angleDeg(a: V, b: V): number {
  const ra = rvFrom(a), rb = rvFrom(b);
  const d = rvDot(ra, rb), aa = rvDot(ra, ra), bb = rvDot(rb, rb);
  const lhs = mulR(d, d), rhs = mulR(aa, bb);
  for (const [deg, s] of Object.entries(SPECIAL_ANGLES)) {
    if (Math.sign(Number(d.n)) === s.sign && eqR(lhs, mulR(rhs, rat(BigInt(s.cos2[0]), BigInt(s.cos2[1]))))) return Number(deg);
  }
  const c = toNumber(d) / Math.sqrt(toNumber(aa) * toNumber(bb));
  return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
}
