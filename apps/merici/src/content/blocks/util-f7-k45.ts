// Helfer für Klasse 7, Kapitel 4 (Kongruente Figuren): Gitterfiguren und ihre Kongruenz, Dreiecke aus
// Bestimmungsstücken, Planfiguren, Konstruktionsbeschreibungen.
// Zeichnungen in Kästchen (5 mm), y zeigt nach unten; exakte Zeichnungen: 1 cm = 2 Kästchen.

import { formatNumber } from "../check";
import type { DrawColor, FigureItem, Pt, Rng } from "../types";
import { arcMark, dist, jitter, polar, pt, rad, randInt, seg, shuffle } from "./util-f6-k3";

export const fmt = formatNumber;
/** Zahl auf höchstens zwei Nachkommastellen, deutsch */
export const dn = (v: number) => fmt(Math.round(v * 100) / 100);
export const cm = (v: number) => `${dn(v)} cm`;
export const dg = (v: number) => `${dn(v)}°`;
/** Kästchen je cm in exakten Zeichnungen */
export const KPC = 2;

// ===========================================================================
// Gitterfiguren (Vielecke mit Ecken auf Gitterpunkten)
// ===========================================================================

export type Poly = Pt[];

/** die 8 Deckabbildungen des Karos: 0–3 Drehungen (um 0°, 90°, 180°, 270°), 4–7 Spiegelungen */
export const ORTHO: ((p: Pt) => Pt)[] = [
  ([x, y]) => [x, y],
  ([x, y]) => [-y, x],
  ([x, y]) => [-x, -y],
  ([x, y]) => [y, -x],
  ([x, y]) => [-x, y],
  ([x, y]) => [x, -y],
  ([x, y]) => [y, x],
  ([x, y]) => [-y, -x],
];

export const polyMap = (P: Poly, f: (p: Pt) => Pt): Poly => P.map(f);
export const shiftPoly = (P: Poly, dx: number, dy: number): Poly => P.map(([x, y]) => [x + dx, y + dy] as Pt);
/** linke obere Ecke auf (0|0) */
export function normalize(P: Poly): Poly {
  const x0 = Math.min(...P.map((p) => p[0])), y0 = Math.min(...P.map((p) => p[1]));
  return shiftPoly(P, -x0, -y0);
}
export const polyW = (P: Poly) => Math.max(...P.map((p) => p[0])) - Math.min(...P.map((p) => p[0]));
export const polyH = (P: Poly) => Math.max(...P.map((p) => p[1])) - Math.min(...P.map((p) => p[1]));
export function signedArea(P: Poly): number {
  let s = 0;
  P.forEach((p, i) => { const q = P[(i + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; });
  return s / 2;
}
export const area = (P: Poly) => Math.abs(signedArea(P));
export function perimeter(P: Poly): number {
  return P.reduce((s, p, i) => s + dist(p, P[(i + 1) % P.length]), 0);
}

const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

function segsCross(p1: Pt, p2: Pt, q1: Pt, q2: Pt): boolean {
  const d1 = cross(q1, q2, p1), d2 = cross(q1, q2, p2), d3 = cross(p1, p2, q1), d4 = cross(p1, p2, q2);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
  const on = (a: Pt, b: Pt, c: Pt) => Math.min(a[0], b[0]) <= c[0] && c[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= c[1] && c[1] <= Math.max(a[1], b[1]);
  if (d1 === 0 && on(q1, q2, p1)) return true;
  if (d2 === 0 && on(q1, q2, p2)) return true;
  if (d3 === 0 && on(p1, p2, q1)) return true;
  if (d4 === 0 && on(p1, p2, q2)) return true;
  return false;
}

/** einfaches Vieleck: keine Selbstüberschneidung, keine drei aufeinanderfolgenden Ecken auf einer Linie */
export function isSimple(P: Poly): boolean {
  const n = P.length;
  for (let i = 0; i < n; i++) if (cross(P[(i + n - 1) % n], P[i], P[(i + 1) % n]) === 0) return false;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (j === i + 1 || (i === 0 && j === n - 1)) continue;
      if (segsCross(P[i], P[(i + 1) % n], P[j], P[(j + 1) % n])) return false;
    }
  }
  return true;
}

/** gegen den Uhrzeigersinn (im Bild) – einheitliche Umlaufrichtung für Vergleiche */
function oriented(P: Poly): Poly {
  return signedArea(P) < 0 ? [...P].reverse() : P;
}

function signature(P: Poly): string[] {
  const n = P.length;
  return P.map((_, i) => {
    const a = P[i], b = P[(i + 1) % n], c = P[(i + 2) % n];
    const e: Pt = [b[0] - a[0], b[1] - a[1]], f: Pt = [c[0] - b[0], c[1] - b[1]];
    return `${e[0] ** 2 + e[1] ** 2}/${e[0] * f[0] + e[1] * f[1]}/${e[0] * f[1] - e[1] * f[0]}`;
  });
}

function sameCyclic(s: string[], t: string[]): boolean {
  if (s.length !== t.length) return false;
  for (let k = 0; k < s.length; k++) if (s.every((v, i) => v === t[(i + k) % t.length])) return true;
  return false;
}

/** deckungsgleich ohne Umklappen (nur Verschieben und Drehen) */
export function properlyCongruent(P: Poly, Q: Poly): boolean {
  return sameCyclic(signature(oriented(P)), signature(oriented(Q)));
}
/** deckungsgleich (auch mit Umklappen) */
export function congruent(P: Poly, Q: Poly): boolean {
  return properlyCongruent(P, Q) || properlyCongruent(P, Q.map(([x, y]) => [-x, y] as Pt));
}
/** gleiche Form (ähnlich), auch mit Umklappen – für Ablenker „gleiche Form, andere Größe“ */
export function scaled(P: Poly, k: number): Poly {
  return P.map(([x, y]) => [x * k, y * k] as Pt);
}

/** Hat die Figur eine Symmetrie des Karos (Drehung oder Spiegelung auf sich selbst)? */
export function hasGridSymmetry(P: Poly): boolean {
  const key = (Q: Poly) => normalize(Q).map((p) => p.join(",")).sort().join(" ");
  const edges = (Q: Poly) => { const N = normalize(Q); return N.map((p, i) => [p.join(","), N[(i + 1) % N.length].join(",")].sort().join("-")).sort().join(" "); };
  const k0 = key(P), e0 = edges(P);
  return ORTHO.slice(1).some((f) => key(P.map(f)) === k0 && edges(P.map(f)) === e0);
}

/** zufälliges einfaches Vieleck mit n Ecken im Rahmen w × h (Gitterpunkte), ohne Symmetrie */
export function randomPoly(rng: Rng, n: number, w: number, h: number, minArea = 3): Poly {
  for (let attempt = 0; attempt < 2000; attempt++) {
    const pts: Pt[] = [];
    const seen = new Set<string>();
    while (pts.length < n) {
      const p: Pt = [randInt(rng, 0, w), randInt(rng, 0, h)];
      if (seen.has(p.join(","))) continue;
      seen.add(p.join(","));
      pts.push(p);
    }
    const cx = pts.reduce((s, p) => s + p[0], 0) / n, cy = pts.reduce((s, p) => s + p[1], 0) / n;
    const P = normalize([...pts].sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx)));
    if (!isSimple(P) || area(P) < minArea) continue;
    if (polyW(P) < 2 || polyH(P) < 2) continue;
    if (P.some((p, i) => dist(p, P[(i + 1) % n]) < 1)) continue;
    if (hasGridSymmetry(P)) continue;
    // auch keine Spiegelsymmetrie mit schräger Achse (z. B. gleichschenklige Dreiecke)
    if (properlyCongruent(P, P.map(([x, y]) => [-x, y] as Pt))) continue;
    return P;
  }
  return [[0, 0], [3, 0], [1, 2]];
}

/** Ablenker: eine Ecke um ein Kästchen verschieben (bleibt einfach, ist nicht kongruent, gleiche Umlaufrichtung) */
export function nudge(rng: Rng, P: Poly): Poly {
  const moves: Pt[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let attempt = 0; attempt < 60; attempt++) {
    const i = randInt(rng, 0, P.length - 1);
    const m = moves[randInt(rng, 0, 3)];
    const Q = P.map((p, j) => (j === i ? ([p[0] + m[0], p[1] + m[1]] as Pt) : p));
    if (!isSimple(Q) || congruent(P, Q) || area(Q) < 2) continue;
    return normalize(Q);
  }
  return normalize(P.map(([x, y], j) => (j === 0 ? [x + 1, y] as Pt : [x, y] as Pt)));
}

// ===========================================================================
// Dreiecke
// ===========================================================================

/** Seiten a, b, c (cm) und Winkel α, β, γ (Grad) – Standardbezeichnung */
export interface Tri { a: number; b: number; c: number; al: number; be: number; ga: number }

const acosDeg = (v: number) => (Math.acos(Math.max(-1, Math.min(1, v))) * 180) / Math.PI;
const sinD = (d: number) => Math.sin(rad(d));
const cosD = (d: number) => Math.cos(rad(d));

export function triSSS(a: number, b: number, c: number): Tri | null {
  if (a + b <= c || a + c <= b || b + c <= a) return null;
  const al = acosDeg((b * b + c * c - a * a) / (2 * b * c));
  const be = acosDeg((a * a + c * c - b * b) / (2 * a * c));
  return { a, b, c, al, be, ga: 180 - al - be };
}
/** zwei Seiten b, c und der eingeschlossene Winkel α */
export function triSWS(b: number, c: number, al: number): Tri {
  const a = Math.sqrt(b * b + c * c - 2 * b * c * cosD(al));
  return triSSS(a, b, c)!;
}
/** Seite c und die anliegenden Winkel α, β */
export function triWSW(c: number, al: number, be: number): Tri | null {
  const ga = 180 - al - be;
  if (ga <= 0) return null;
  return { a: (c * sinD(al)) / sinD(ga), b: (c * sinD(be)) / sinD(ga), c, al, be, ga };
}
/** Dreieck in Standardlage: A links unten, B rechts, C oben (Kästchen, y nach unten), s = Kästchen je cm */
export function triPts(t: Tri, s = KPC, at: Pt = [0, 0]): [Pt, Pt, Pt] {
  const A = at;
  const B: Pt = [at[0] + t.c * s, at[1]];
  const C = polar(A, t.b * s, t.al);
  return [A, B, C];
}
/** Winkel und Seiten umbenennen: Rolle i (0 = A/a/α …) bekommt die Werte von Rolle perm[i] */
export function triPermute(t: Tri, perm: [number, number, number]): Tri {
  const s = [t.a, t.b, t.c], w = [t.al, t.be, t.ga];
  return { a: s[perm[0]], b: s[perm[1]], c: s[perm[2]], al: w[perm[0]], be: w[perm[1]], ga: w[perm[2]] };
}
export const triSides = (t: Tri) => [t.a, t.b, t.c];
export const triAngles = (t: Tri) => [t.al, t.be, t.ga];
/** gleich (Seiten bis 0,01 cm) – kongruent */
export function triCongruent(s: Tri, t: Tri): boolean {
  const x = [...triSides(s)].sort((p, q) => p - q), y = [...triSides(t)].sort((p, q) => p - q);
  return x.every((v, i) => Math.abs(v - y[i]) < 0.01);
}

// ---------------------------------------------------------------------------
// Bezeichnungen

export interface Names { P: [string, string, string]; s: [string, string, string]; w: [string, string, string] }
export const ABC: Names = { P: ["A", "B", "C"], s: ["a", "b", "c"], w: ["α", "β", "γ"] };
export const DEF: Names = { P: ["D", "E", "F"], s: ["d", "e", "f"], w: ["δ", "ε", "φ"] };

/** Bestimmungsstück: Seite (Index 0–2 = a, b, c) oder Winkel (0–2 = α, β, γ) */
export type Piece = { kind: "s" | "w"; i: number };
export const S = (i: number): Piece => ({ kind: "s", i });
export const W = (i: number): Piece => ({ kind: "w", i });
export const pieceValue = (t: Tri, p: Piece) => (p.kind === "s" ? triSides(t)[p.i] : triAngles(t)[p.i]);
export const pieceName = (n: Names, p: Piece) => (p.kind === "s" ? n.s[p.i] : n.w[p.i]);
export const pieceText = (n: Names, t: Tri, p: Piece, unitText = (v: number) => cm(v)) =>
  `${pieceName(n, p)} = ${p.kind === "s" ? unitText(pieceValue(t, p)) : dg(pieceValue(t, p))}`;

export type Satz = "sss" | "sws" | "wsw" | "SsW" | "keiner";
export const SAETZE: Satz[] = ["sss", "sws", "wsw", "SsW", "keiner"];

/**
 * Welcher Kongruenzsatz passt zu drei Stücken? Seite a liegt dem Winkel α gegenüber.
 * Zwei Winkel und eine Seite → immer wsw (fehlender Winkel über die Winkelsumme).
 * lengths: Seitenlängen (für SsW: Winkel gegenüber der längeren Seite).
 */
export function satzOf(pieces: Piece[], lengths: number[]): Satz {
  const sides = pieces.filter((p) => p.kind === "s").map((p) => p.i);
  const angles = pieces.filter((p) => p.kind === "w").map((p) => p.i);
  if (sides.length === 3) return "sss";
  if (angles.length === 3) return "keiner";
  if (angles.length === 2) return "wsw";
  const w = angles[0];
  if (!sides.includes(w)) return "sws";
  const other = sides.find((s) => s !== w)!;
  return lengths[w] > lengths[other] ? "SsW" : "keiner";
}
/** Liegt die Seite zwischen den beiden Winkeln? (Seite i liegt zwischen den Winkeln ≠ i) */
export const sideBetween = (side: number, angles: number[]) => !angles.includes(side);

// ---------------------------------------------------------------------------
// Zeichnungen von Dreiecken

export interface TriDrawOpts {
  names?: Names;
  /** Seiten beschriften: Name, Name = Wert oder nichts */
  sideLabels?: (string | null)[];
  /** Winkelbögen: Index → Beschriftung (null = Bogen ohne Beschriftung) */
  angles?: { i: number; label?: string; color?: DrawColor }[];
  /** diese Seiten farbig hervorheben */
  mark?: number[];
  markColor?: DrawColor;
  /** Eckpunkte beschriften */
  points?: boolean;
  fill?: boolean;
}

/** Winkelbogen; die Beschriftung steht auf der äußeren Winkelhalbierenden, damit sie keinen Schenkel überdeckt */
export function wmark(V: Pt, a: Pt, b: Pt, label: string, deg: number): FigureItem[] {
  if (deg < 0) return [arcMark(V, a, b, label)];
  const ua: Pt = [a[0] - V[0], a[1] - V[1]], ub: Pt = [b[0] - V[0], b[1] - V[1]];
  const na = Math.hypot(ua[0], ua[1]) || 1, nb = Math.hypot(ub[0], ub[1]) || 1;
  let bx = ua[0] / na + ub[0] / nb, by = ua[1] / na + ub[1] / nb;
  const n = Math.hypot(bx, by);
  if (n < 1e-6) { bx = -ua[1] / na; by = ua[0] / na; } else { bx /= n; by /= n; }
  const half = (Math.max(5, Math.min(175, deg)) * Math.PI) / 360;
  const halfW = 0.55 + label.length * 0.22;
  const clear = (halfW * 0.65 + 0.45) / Math.max(0.2, Math.sin(half));
  const minLeg = Math.min(na, nb);
  const R = Math.min(Math.max(3 + label.length * 0.2, clear), minLeg * 0.9 + 1);
  return [arcMark(V, a, b), { k: "text", at: [V[0] - bx * R, V[1] - by * R], text: label }];
}

/** Dreieck aus drei Ecken (Reihenfolge A, B, C) mit Beschriftungen */
export function triItems(P: [Pt, Pt, Pt], o: TriDrawOpts = {}): FigureItem[] {
  const n = o.names ?? ABC;
  const [A, B, C] = P;
  // Seite i liegt gegenüber Ecke i: a = BC, b = CA, c = AB → sideLabels der polygon-Seiten AB, BC, CA = c, a, b
  const sl = o.sideLabels ?? [null, null, null];
  const items: FigureItem[] = [{ k: "polygon", points: [A, B, C], sideLabels: [sl[2], sl[0], sl[1]], ...(o.fill ? { fill: true } : {}) }];
  const ends: [Pt, Pt][] = [[B, C], [C, A], [A, B]];
  for (const i of o.mark ?? []) items.push(seg(ends[i][0], ends[i][1], { color: o.markColor ?? "accent" }));
  for (const ang of o.angles ?? []) {
    const V = P[ang.i], p = P[(ang.i + 1) % 3], q = P[(ang.i + 2) % 3];
    if (ang.label && ang.label.includes("=")) items.push(...wmark(V, p, q, ang.label, 180));
    else items.push(arcMark(V, p, q, ang.label, ang.color ? { color: ang.color } : {}));
  }
  if (o.points !== false) P.forEach((p, i) => items.push(pt(p, n.P[i])));
  return items;
}

/**
 * Planfigur (Skizze) eines Dreiecks mit hervorgehobenen gegebenen Stücken. Die Form ist eine freie Skizze
 * (nicht maßstäblich), damit man nichts abmessen kann.
 */
export function planItems(rng: Rng, given: Piece[], o: { names?: Names; values?: Tri; showValues?: boolean; unitText?: (v: number) => string; shape?: Tri } = {}): FigureItem[] {
  const n = o.names ?? ABC;
  const shape = o.shape ?? (o.values && o.values.al > 0 && o.values.be > 0 && o.values.ga > 0 ? o.values : undefined);
  let P: [Pt, Pt, Pt];
  if (shape) {
    // Skizze nach den echten Winkeln, leicht verzerrt (Winkelart bleibt: spitz, recht, stumpf)
    let al = jitter(rng, shape.al), be = jitter(rng, shape.be);
    if (al + be >= 172) { al = shape.al; be = shape.be; }
    const A: Pt = [0, 0];
    const ac = (9 * Math.sin(rad(be))) / Math.sin(rad(al + be));
    const C = polar(A, ac, al);
    const xs = [0, 9, C[0]], h = -C[1];
    const k = Math.min(1, 12 / (Math.max(...xs) - Math.min(...xs)), 7 / Math.max(h, 1));
    P = [A, [9 * k, 0], [C[0] * k, C[1] * k]];
  } else {
    const base = randInt(rng, 8, 10);
    P = [[0, 0], [base, 0], [randInt(rng, 3, base - 3) + (rng() < 0.5 ? 0.5 : 0), -randInt(rng, 5, 6)]];
  }
  const sideLabels: (string | null)[] = [0, 1, 2].map((i) => {
    const p = given.find((g) => g.kind === "s" && g.i === i);
    if (p && o.showValues && o.values) return pieceText(n, o.values, p, o.unitText);
    return n.s[i];
  });
  const angles = given.filter((g) => g.kind === "w").map((g) => ({
    i: g.i,
    label: o.showValues && o.values ? `${n.w[g.i]} = ${dg(pieceValue(o.values, g))}` : n.w[g.i],
    color: "accent" as DrawColor,
  }));
  return triItems(P, { names: n, sideLabels, angles, mark: given.filter((g) => g.kind === "s").map((g) => g.i) });
}

/** Drehung eines Punkts um c (Grad, gegen den Uhrzeigersinn im Bild) */
export function rotAround(p: Pt, c: Pt, d: number): Pt {
  const r = dist(p, c);
  if (r < 1e-9) return p;
  const a = (Math.atan2(-(p[1] - c[1]), p[0] - c[0]) * 180) / Math.PI;
  return polar(c, r, a + d);
}

// ===========================================================================
// Konstruktionsbeschreibungen (Grundkonstruktionen sss, sws, wsw, SsW)
// ===========================================================================

export type KonstrKind = "sss" | "sws" | "wsw" | "SsW";

export interface Konstr {
  kind: KonstrKind;
  /** Schritte in der richtigen Reihenfolge (ohne Planfigur) */
  steps: string[];
  /** gleichrangige Schritte (Indizes in steps), die in beliebiger Reihenfolge stehen dürfen */
  groups: number[][];
  /** plausible, aber falsche Schritte (für „aussortieren“) mit Begründung */
  wrong: { text: string; why: string }[];
  /** gegebene Stücke als Text, z. B. „c = 6 cm, b = 4 cm, a = 5 cm“ */
  given: string;
  /** gegebene Stücke (für die Planfigur) */
  pieces: Piece[];
  tri: Tri;
}

export const PLAN_STEP = "Skizziere eine Planfigur und markiere die gegebenen Stücke farbig.";

const rot3 = (i: number, k: number) => (i + k) % 3;

/**
 * Zufällige Grundkonstruktion. `start` = Index der Seite, mit der man beginnt (0 = a = BC, 1 = b = CA, 2 = c = AB).
 * Ecken der Startseite: Seite i hat die Ecken i+1 und i+2; gezeichnet wird „von“ Ecke i+1 „nach“ Ecke i+2.
 * Gleichrangige Schritte (zwei Kreise bei sss, zwei Winkel bei wsw) stehen auf EINER Karte, damit die Reihenfolge eindeutig ist.
 * withValues = false: Karten nennen nur die Namen der Stücke („Radius b“), keine Maße.
 */
export function makeKonstr(rng: Rng, kind: KonstrKind, n: Names = ABC, withValues = true): Konstr {
  const start = randInt(rng, 0, 2);
  const u = rot3(start, 1), v = rot3(start, 2); // Ecken der Startseite
  const segName = (i: number, j: number) => (i < j ? n.P[i] + n.P[j] : n.P[j] + n.P[i]);
  const len = () => randInt(rng, 6, 16) / 2; // 3 bis 8 cm in halben cm
  const S_ = (i: number, x: number) => (withValues ? `${n.s[i]} = ${cm(x)}` : n.s[i]);
  const W_ = (i: number, x: number) => (withValues ? `${n.w[i]} = ${dg(x)}` : n.w[i]);
  const givenText = (lens: number[], angs: number[], ps: Piece[]) =>
    [...ps].sort((p, q) => (p.kind === q.kind ? p.i - q.i : p.kind === "s" ? -1 : 1))
      .map((p) => (p.kind === "s" ? `${n.s[p.i]} = ${cm(lens[p.i])}` : `${n.w[p.i]} = ${dg(angs[p.i])}`)).join(", ");
  for (let attempt = 0; attempt < 200; attempt++) {
    if (kind === "sss") {
      const L = [len(), len(), len()];
      const t = triSSS(L[0], L[1], L[2]);
      if (!t || new Set(L).size < 3 || Math.min(t.al, t.be, t.ga) < 25) continue;
      const s = triSides(t);
      const pieces = [S(0), S(1), S(2)];
      return {
        kind, tri: t, pieces,
        given: givenText(s, [0, 0, 0], pieces),
        steps: [
          `Zeichne die Strecke ${segName(u, v)} mit ${S_(start, s[start])}.`,
          `Zeichne einen Kreis um ${n.P[u]} mit dem Radius ${S_(v, s[v])}.`,
          `Zeichne einen Kreis um ${n.P[v]} mit dem Radius ${S_(u, s[u])}.`,
          `Bezeichne einen Schnittpunkt der beiden Kreise mit ${n.P[start]}.`,
          `Verbinde ${n.P[start]} mit ${n.P[u]} und mit ${n.P[v]}.`,
        ],
        groups: [[1, 2]],
        wrong: [
          { text: `Zeichne einen Kreis um ${n.P[u]} mit dem Radius ${S_(u, s[u])}.`, why: `Die Seite ${n.s[u]} geht nicht von ${n.P[u]} aus. Um ${n.P[u]} gehört der Kreis mit dem Radius ${n.s[v]}.` },
          { text: `Zeichne einen Kreis um ${n.P[start]} mit dem Radius ${S_(start, s[start])}.`, why: `Den Punkt ${n.P[start]} gibt es erst am Ende – um ihn kann man noch keinen Kreis zeichnen.` },
          { text: `Trage in ${n.P[u]} den Winkel ${n.w[u]} an.`, why: `Bei sss ist kein Winkel gegeben.` },
        ],
      };
    }
    if (kind === "sws") {
      const w = randInt(rng, 5, 25) * 5;
      const L1 = len(), L2 = len();
      if (L1 === L2) continue;
      const lens = [0, 0, 0];
      lens[start] = L1; lens[v] = L2;
      lens[u] = triSWS(L1, L2, w).a;
      const t = triSSS(lens[0], lens[1], lens[2]);
      if (!t || Math.min(t.al, t.be, t.ga) < 20) continue;
      const A = triAngles(t);
      const pieces = [S(start), W(u), S(v)];
      return {
        kind, tri: t, pieces,
        given: givenText(lens, A, pieces),
        steps: [
          `Zeichne die Strecke ${segName(u, v)} mit ${S_(start, lens[start])}.`,
          `Trage in ${n.P[u]} den Winkel ${W_(u, A[u])} an.`,
          `Trage auf dem freien Schenkel von ${n.P[u]} aus ${S_(v, lens[v])} ab. Der Endpunkt ist ${n.P[start]}.`,
          `Verbinde ${n.P[start]} mit ${n.P[v]}.`,
        ],
        groups: [],
        wrong: [
          { text: `Trage in ${n.P[v]} den Winkel ${W_(u, A[u])} an.`, why: `Der Winkel ${n.w[u]} liegt bei ${n.P[u]}, nicht bei ${n.P[v]}.` },
          { text: `Zeichne einen Kreis um ${n.P[v]} mit dem Radius ${S_(v, lens[v])}.`, why: `Die Seite ${n.s[v]} geht von ${n.P[u]} aus und wird auf dem freien Schenkel abgetragen.` },
          { text: `Trage auf dem freien Schenkel von ${n.P[u]} aus ${S_(start, lens[start])} ab.`, why: `${n.s[start]} ist schon die erste Strecke. Abgetragen wird ${n.s[v]}.` },
        ],
      };
    }
    if (kind === "wsw") {
      const L = len();
      const w1 = randInt(rng, 6, 16) * 5, w2 = randInt(rng, 6, 16) * 5;
      if (w1 + w2 > 150 || w1 === w2) continue;
      const lens = [0, 0, 0], ang = [0, 0, 0];
      lens[start] = L; ang[u] = w1; ang[v] = w2; ang[start] = 180 - w1 - w2;
      const k = L / sinD(ang[start]);
      for (const i of [u, v]) lens[i] = k * sinD(ang[i]);
      const t = triSSS(lens[0], lens[1], lens[2]);
      if (!t) continue;
      const pieces = [W(u), S(start), W(v)];
      return {
        kind, tri: { a: lens[0], b: lens[1], c: lens[2], al: ang[0], be: ang[1], ga: ang[2] }, pieces,
        given: givenText(lens, ang, pieces),
        steps: [
          `Zeichne die Strecke ${segName(u, v)} mit ${S_(start, L)}.`,
          `Trage in ${n.P[u]} den Winkel ${W_(u, w1)} an.`,
          `Trage in ${n.P[v]} den Winkel ${W_(v, w2)} an, auf derselben Seite von ${segName(u, v)}.`,
          `Bezeichne den Schnittpunkt der beiden freien Schenkel mit ${n.P[start]}.`,
          `Miss zur Kontrolle den Winkel bei ${n.P[start]}: Er muss 180° − ${n.w[u]} − ${n.w[v]} groß sein.`,
        ],
        groups: [[1, 2]],
        wrong: [
          { text: `Trage in ${n.P[u]} den Winkel ${W_(v, w2)} an.`, why: `In ${n.P[u]} gehört der Winkel ${n.w[u]}, nicht ${n.w[v]}.` },
          { text: `Trage in ${n.P[v]} den Winkel ${W_(v, w2)} an, auf der anderen Seite von ${segName(u, v)}.`, why: `Beide Winkel müssen auf derselben Seite liegen, sonst schneiden sich die Schenkel nicht.` },
          { text: `Trage in ${n.P[start]} den Winkel ${n.w[start]} an.`, why: `Den Punkt ${n.P[start]} gibt es erst am Ende, und ${n.w[start]} ist nicht gegeben.` },
        ],
      };
    }
    // SsW: Startseite (Länge L1), Winkel an Ecke u, Kreis um v mit der längeren Seite (gegenüber u)
    const L1 = len(), L2 = len();
    const w = randInt(rng, 6, 24) * 5;
    if (L2 <= L1 + 0.5) continue;
    const lens = [0, 0, 0], ang = [0, 0, 0];
    lens[start] = L1; lens[u] = L2; ang[u] = w;
    const angStart = (Math.asin((L1 * sinD(w)) / L2) * 180) / Math.PI;
    ang[start] = angStart; ang[v] = 180 - w - angStart;
    if (ang[v] < 15 || angStart < 15) continue;
    lens[v] = (L2 * sinD(ang[v])) / sinD(w);
    const t: Tri = { a: lens[0], b: lens[1], c: lens[2], al: ang[0], be: ang[1], ga: ang[2] };
    const pieces = [S(start), W(u), S(u)];
    return {
      kind, tri: t, pieces,
      given: givenText(lens, ang, pieces),
      steps: [
        `Zeichne die Strecke ${segName(u, v)} mit ${S_(start, L1)}.`,
        `Trage in ${n.P[u]} den Winkel ${W_(u, w)} an.`,
        `Zeichne um ${n.P[v]} einen Kreis mit dem Radius ${S_(u, L2)}. Wo er den freien Schenkel schneidet, liegt ${n.P[start]}.`,
        `Verbinde ${n.P[start]} mit ${n.P[v]}.`,
      ],
      groups: [],
      wrong: [
        { text: `Zeichne um ${n.P[u]} einen Kreis mit dem Radius ${S_(u, L2)}.`, why: `Die Seite ${n.s[u]} liegt ${n.P[u]} gegenüber. Der Kreis gehört um ${n.P[v]}.` },
        { text: `Trage in ${n.P[v]} den Winkel ${W_(u, w)} an.`, why: `Der Winkel ${n.w[u]} liegt bei ${n.P[u]}, nicht bei ${n.P[v]}.` },
        { text: `Zeichne um ${n.P[v]} einen Kreis mit dem Radius ${S_(start, L1)}.`, why: `Der Radius des Kreises ist ${n.s[u]}, denn ${n.s[start]} ist schon gezeichnet.` },
      ],
    };
  }
  throw new Error("makeKonstr: keine Werte gefunden");
}

/** Sortierkarten: Schritte in Zielreihenfolge → gemischt (nie schon richtig); groups = gleichrangige Schritte (Indizes in steps) */
export function sortSteps(rng: Rng, steps: string[], groups: number[][] = []): { t: "sort"; items: string[]; answer: number[]; direction: string; groups?: number[][] } {
  let order = shuffle(rng, steps.map((_, i) => i));
  const groupOf = (i: number) => { const g = groups.findIndex((x) => x.includes(i)); return g >= 0 ? "g" + g : "i" + i; };
  const solved = (o: number[]) => o.every((v, j) => groupOf(v) === groupOf(j));
  for (let i = 0; i < 30 && solved(order); i++) order = shuffle(rng, order);
  if (solved(order)) order = [...order].reverse();
  const items = order.map((i) => steps[i]);
  const answer = steps.map((_, i) => order.indexOf(i));
  const node: { t: "sort"; items: string[]; answer: number[]; direction: string; groups?: number[][] } = { t: "sort", items, answer, direction: "erster Schritt zuerst" };
  if (groups.length) node.groups = groups.map((g) => g.map((i) => order.indexOf(i)));
  return node;
}

/** Dreieck aus drei Stücken (sss, sws, wsw auch mit gegenüberliegendem Winkel, SsW); null, wenn nicht eindeutig/unmöglich */
export function solvePieces(given: { p: Piece; v: number }[]): Tri | null {
  const s: (number | null)[] = [null, null, null], w: (number | null)[] = [null, null, null];
  for (const g of given) (g.p.kind === "s" ? s : w)[g.p.i] = g.v;
  const ns = s.filter((x) => x !== null).length, nw = w.filter((x) => x !== null).length;
  if (ns === 3) return triSSS(s[0]!, s[1]!, s[2]!);
  if (nw >= 2 && ns >= 1) {
    const known = w.map((x) => x ?? 0).reduce((a, b) => a + b, 0);
    const full = w.map((x) => (x === null ? 180 - known : x));
    if (full.some((x) => x <= 0)) return null;
    const i = s.findIndex((x) => x !== null);
    const k = s[i]! / sinD(full[i]);
    return { a: k * sinD(full[0]), b: k * sinD(full[1]), c: k * sinD(full[2]), al: full[0], be: full[1], ga: full[2] };
  }
  if (ns === 2 && nw === 1) {
    const v = w.findIndex((x) => x !== null);
    const ang = w[v]!;
    if (ang >= 180) return null;
    if (s[v] === null) {
      // eingeschlossen
      const [x, y] = [0, 1, 2].filter((i) => i !== v);
      const opp = Math.sqrt(s[x]! ** 2 + s[y]! ** 2 - 2 * s[x]! * s[y]! * cosD(ang));
      const out = [0, 0, 0]; out[v] = opp; out[x] = s[x]!; out[y] = s[y]!;
      return triSSS(out[0], out[1], out[2]);
    }
    // SsW: Winkel gegenüber s[v]
    const j = [0, 1, 2].find((i) => i !== v && s[i] !== null)!;
    if (!(s[v]! > s[j]!)) return null;
    const angJ = (Math.asin((s[j]! * sinD(ang)) / s[v]!) * 180) / Math.PI;
    const full = [0, 0, 0]; full[v] = ang; full[j] = angJ; const k3 = 3 - v - j; full[k3] = 180 - ang - angJ;
    if (full[k3] <= 0) return null;
    const k = s[v]! / sinD(ang);
    return { a: k * sinD(full[0]), b: k * sinD(full[1]), c: k * sinD(full[2]), al: full[0], be: full[1], ga: full[2] };
  }
  return null;
}
