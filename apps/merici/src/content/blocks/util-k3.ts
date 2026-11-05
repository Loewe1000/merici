// Geometrie-Helfer für Kapitel 3 (Grundbegriffe der Geometrie).
// Alles, was gezeichnet wird, entsteht hier algorithmisch und wird geprüft:
// echte rechte Winkel und Parallelen auf Karopapier, Vierecksarten per Eigenschaften,
// Würfel-/Quadernetze per Falt-Simulation, Würfelgebäude mit Sichtbarkeitsprüfung.
//
// Koordinaten in figure: Kästchen, x nach rechts, y nach UNTEN.

import type { FigureItem, Pt, Rng } from "../types";
import { pick, randInt, shuffle } from "./util-k1a";

// ---------------------------------------------------------------------------
// Vektoren in der Ebene

export const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: Pt, k: number): Pt => [a[0] * k, a[1] * k];
export const dot = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];
export const cross = (a: Pt, b: Pt) => a[0] * b[1] - a[1] * b[0];
export const perp = (a: Pt): Pt => [-a[1], a[0]];
export const len2 = (a: Pt) => dot(a, a);
export const eqPt = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const r2 = (v: number) => Math.round(v * 100) / 100;
export const rp = (p: Pt): Pt => [r2(p[0]) + 0, r2(p[1]) + 0];

/** Richtung auf ganzzahlige, teilerfremde Form bringen (Vorzeichen normiert) */
export function primitive(v: Pt): Pt {
  const g = gcd(v[0], v[1]) || 1;
  let p: Pt = [v[0] / g, v[1] / g];
  if (p[0] < 0 || (p[0] === 0 && p[1] < 0)) p = [-p[0], -p[1]];
  return p;
}

export const isParallel = (a: Pt, b: Pt) => cross(a, b) === 0;
export const isPerp = (a: Pt, b: Pt) => dot(a, b) === 0;

/** Clip der Geraden p + t·d auf das Rechteck [x0,x1]×[y0,y1]; null, wenn sie es nicht trifft. */
export function clipLine(p: Pt, d: Pt, box: [number, number, number, number]): [Pt, Pt] | null {
  const [x0, y0, x1, y1] = box;
  let tMin = -Infinity;
  let tMax = Infinity;
  const axes: [number, number, number, number][] = [[p[0], d[0], x0, x1], [p[1], d[1], y0, y1]];
  for (const [p0, d0, lo, hi] of axes) {
    if (d0 === 0) {
      if (p0 < lo || p0 > hi) return null;
      continue;
    }
    const a = (lo - p0) / d0;
    const b = (hi - p0) / d0;
    tMin = Math.max(tMin, Math.min(a, b));
    tMax = Math.min(tMax, Math.max(a, b));
  }
  if (tMax - tMin < 1e-9) return null;
  return [add(p, mul(d, tMin)), add(p, mul(d, tMax))];
}

/** Schnittpunkt zweier Geraden (null bei parallel) */
export function intersect(p: Pt, d: Pt, q: Pt, e: Pt): Pt | null {
  const c = cross(d, e);
  if (c === 0) return null;
  const t = cross(sub(q, p), e) / c;
  return add(p, mul(d, t));
}

/** Abstand Punkt–Gerade (in Kästchen) */
export function distPointLine(pt: Pt, p: Pt, d: Pt): number {
  return Math.abs(cross(d, sub(pt, p))) / Math.sqrt(len2(d));
}

/** Schneiden sich die Strecken ab und cd (auch Berühren)? */
export function segmentsTouch(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const o = (p: Pt, q: Pt, r: Pt) => Math.sign(cross(sub(q, p), sub(r, p)));
  const onSeg = (p: Pt, q: Pt, r: Pt) => Math.min(p[0], q[0]) - 1e-9 <= r[0] && r[0] <= Math.max(p[0], q[0]) + 1e-9 && Math.min(p[1], q[1]) - 1e-9 <= r[1] && r[1] <= Math.max(p[1], q[1]) + 1e-9;
  const o1 = o(a, b, c), o2 = o(a, b, d), o3 = o(c, d, a), o4 = o(c, d, b);
  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSeg(a, b, c)) return true;
  if (o2 === 0 && onSeg(a, b, d)) return true;
  if (o3 === 0 && onSeg(c, d, a)) return true;
  if (o4 === 0 && onSeg(c, d, b)) return true;
  return false;
}

/** Abstand Punkt–Strecke */
export function distPointSegment(pt: Pt, a: Pt, b: Pt): number {
  const ab = sub(b, a);
  const t = Math.max(0, Math.min(1, dot(sub(pt, a), ab) / (len2(ab) || 1)));
  const q = add(a, mul(ab, t));
  return Math.sqrt(len2(sub(pt, q)));
}

// ---------------------------------------------------------------------------
// Figuren anordnen

export interface Sub {
  items: FigureItem[];
  w: number;
  h: number;
  /** Buchstabe über der Teilfigur (z. B. „A“) */
  label?: string;
}

export function shiftItem(item: FigureItem, dx: number, dy: number): FigureItem {
  const s = (p: Pt): Pt => rp([p[0] + dx, p[1] + dy]);
  switch (item.k) {
    case "segment": return { ...item, from: s(item.from), to: s(item.to) };
    case "polygon": return { ...item, points: item.points.map(s) };
    case "point": return { ...item, at: s(item.at) };
    case "right-angle": return { ...item, at: s(item.at), a: s(item.a), b: s(item.b) };
    case "text": return { ...item, at: s(item.at) };
    case "cuboid": return { ...item, at: s(item.at) };
    case "solid": return { ...item, at: s(item.at) };
    case "net": return { ...item, faces: item.faces.map(s) };
    case "cubes": return item;
    case "circle": return { ...item, center: s(item.center) };
    case "arc": return { ...item, center: s(item.center) };
    case "angle": return { ...item, at: s(item.at), a: s(item.a), b: s(item.b) };
  }
}

/** Teilfiguren in Zeilen anordnen (Beschriftung mittig darüber). */
export function arrange(subs: Sub[], cols = subs.length, gap = 2): { width: number; height: number; items: FigureItem[] } {
  const labelH = subs.some((s) => s.label) ? 2 : 0;
  const rows: Sub[][] = [];
  for (let i = 0; i < subs.length; i += cols) rows.push(subs.slice(i, i + cols));
  const colW = Array.from({ length: cols }, (_, c) => Math.max(...rows.map((row) => row[c]?.w ?? 0)));
  const items: FigureItem[] = [];
  let y = 0.5;
  for (const row of rows) {
    const rowH = Math.max(...row.map((s) => s.h));
    let x = 0.5;
    row.forEach((s, c) => {
      const ox = x + (colW[c] - s.w) / 2;
      const oy = y + labelH + (rowH - s.h);
      if (s.label) items.push({ k: "text", at: rp([ox + s.w / 2, y + 0.9]), text: s.label });
      for (const item of s.items) items.push(shiftItem(item, ox, oy));
      x += colW[c] + gap;
    });
    y += labelH + rowH + gap;
  }
  const width = Math.ceil(colW.reduce((a, b) => a + b, 0) + gap * (cols - 1) + 1);
  return { width, height: Math.ceil(y - gap + 0.5), items };
}

/** Rechteck als Polygon (x, y = linke obere Ecke) */
export const rectPoly = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

/** gestricheltes Rechteck aus vier Strecken */
export function dashedRect(x: number, y: number, w: number, h: number): FigureItem[] {
  const p = rectPoly(x, y, w, h);
  return p.map((a, i) => ({ k: "segment" as const, from: a, to: p[(i + 1) % 4], dashed: true, color: "muted" as const }));
}

// ---------------------------------------------------------------------------
// Vierecke

export const QUAD_TYPES = ["Quadrat", "Rechteck", "Raute", "Parallelogramm", "Trapez", "Drachenviereck"] as const;
export type QuadType = (typeof QUAD_TYPES)[number];

/** Artikel für „ein …“ */
export const QUAD_ARTICLE: Record<QuadType, string> = {
  Quadrat: "ein Quadrat", Rechteck: "ein Rechteck", Raute: "eine Raute", Parallelogramm: "ein Parallelogramm", Trapez: "ein Trapez", Drachenviereck: "ein Drachenviereck",
};
export const QUAD_PLURAL: Record<QuadType, string> = {
  Quadrat: "Quadrate", Rechteck: "Rechtecke", Raute: "Rauten", Parallelogramm: "Parallelogramme", Trapez: "Trapeze", Drachenviereck: "Drachenvierecke",
};

/** Ist das Viereck konvex und nicht entartet? */
export function isConvexQuad(p: Pt[]): boolean {
  const signs = p.map((_, i) => Math.sign(cross(sub(p[(i + 1) % 4], p[i]), sub(p[(i + 2) % 4], p[(i + 1) % 4]))));
  return signs.every((s) => s !== 0 && s === signs[0]);
}

/** alle Innenwinkel zwischen minDeg und 180° − minDeg (keine „fast entarteten“ Figuren) */
export function niceAngles(p: Pt[], minDeg: number): boolean {
  const n = p.length;
  for (let i = 0; i < n; i++) {
    const a = sub(p[(i + n - 1) % n], p[i]);
    const b = sub(p[(i + 1) % n], p[i]);
    const cos = dot(a, b) / Math.sqrt(len2(a) * len2(b));
    const deg = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
    if (deg < minDeg || deg > 180 - minDeg * 0.6) return false;
  }
  return true;
}

/** Alle Vierecksarten, zu denen das Viereck gehört (nach den Definitionen im Buch). */
export function quadTypes(p: Pt[]): QuadType[] {
  const side = (i: number) => sub(p[(i + 1) % 4], p[i]);
  const s = [0, 1, 2, 3].map((i) => len2(side(i)));
  const par02 = isParallel(side(0), side(2));
  const par13 = isParallel(side(1), side(3));
  const right = [0, 1, 2, 3].every((i) => isPerp(side(i), side((i + 1) % 4)));
  const allEqual = s.every((v) => v === s[0]);
  const types: QuadType[] = [];
  if (allEqual && right) types.push("Quadrat");
  if (right) types.push("Rechteck");
  if (allEqual) types.push("Raute");
  if (par02 && par13) types.push("Parallelogramm");
  if (par02 || par13) types.push("Trapez");
  if ((s[0] === s[1] && s[2] === s[3]) || (s[1] === s[2] && s[3] === s[0])) types.push("Drachenviereck");
  return types;
}

/** genaueste Bezeichnung (Reihenfolge wie QUAD_TYPES) */
export function mostSpecific(p: Pt[]): QuadType | null {
  const types = quadTypes(p);
  return types[0] ?? null;
}

/** Die Arten, die ein „typisches“ Viereck der Art t immer hat (Hierarchie aus dem Buch). */
export const QUAD_IS_A: Record<QuadType, QuadType[]> = {
  Quadrat: ["Quadrat", "Rechteck", "Raute", "Parallelogramm", "Trapez", "Drachenviereck"],
  Rechteck: ["Rechteck", "Parallelogramm", "Trapez"],
  Raute: ["Raute", "Parallelogramm", "Trapez", "Drachenviereck"],
  Parallelogramm: ["Parallelogramm", "Trapez"],
  Trapez: ["Trapez"],
  Drachenviereck: ["Drachenviereck"],
};

const DIRS_ROT: Pt[] = [[1, 1], [2, 1], [1, 2], [1, -1], [2, -1], [1, -2], [3, 1], [1, 3], [3, -1], [1, -3]];

/** Punkte so verschieben, dass die kleinste Koordinate `margin` ist */
export function normalize(points: Pt[], margin = 1): Pt[] {
  const minX = Math.min(...points.map((p) => p[0]));
  const minY = Math.min(...points.map((p) => p[1]));
  return points.map((p) => [p[0] - minX + margin, p[1] - minY + margin]);
}

export const bbox = (points: Pt[]) => ({
  minX: Math.min(...points.map((p) => p[0])), maxX: Math.max(...points.map((p) => p[0])),
  minY: Math.min(...points.map((p) => p[1])), maxY: Math.max(...points.map((p) => p[1])),
});

/**
 * Viereck einer Art auf Gitterpunkten erzeugen (ganzzahlig, konvex, genaueste Art = type).
 * rotated = schräge Lage; maxSpan = größte Ausdehnung in Kästchen.
 * Seitenlängen bleiben auf dem Karo „abzählbar“ (gleich lange Seiten haben dasselbe Kästchenmuster).
 */
export function makeQuad(rng: Rng, type: QuadType, rotated: boolean, maxSpan = 8): Pt[] {
  for (let attempt = 0; attempt < 500; attempt++) {
    const d: Pt = rotated ? pick(rng, DIRS_ROT.slice(0, 6)) : pick(rng, [[1, 0], [0, 1]] as Pt[]);
    const n = perp(d);
    let pts: Pt[];
    switch (type) {
      case "Quadrat": {
        const k = randInt(rng, rotated ? 1 : 2, rotated ? 3 : 6);
        const u = mul(d, k);
        const v = mul(n, k);
        pts = [[0, 0], u, add(u, v), v];
        break;
      }
      case "Rechteck": {
        const k = randInt(rng, rotated ? 1 : 2, rotated ? 4 : 8);
        let m = randInt(rng, rotated ? 1 : 2, rotated ? 3 : 6);
        if (m === k) m = k + 1;
        const u = mul(d, k);
        const v = mul(n, m);
        pts = [[0, 0], u, add(u, v), v];
        break;
      }
      case "Raute": {
        if (!rotated || rng() < 0.4) {
          // Diagonalen senkrecht (achsenparallel bzw. auf Kästchendiagonalen)
          const e: Pt = rotated ? [1, 1] : [1, 0];
          const f = perp(e);
          const s = randInt(rng, 1, rotated ? 2 : 4);
          let t = randInt(rng, 1, rotated ? 2 : 4);
          if (t === s) t = s + 1;
          const E = mul(e, s), F = mul(f, t);
          pts = [E, F, mul(E, -1), mul(F, -1)];
        } else {
          // Seiten (a|b) und (b|a): gleich lang, erkennbar am vertauschten Kästchenmuster
          const a = randInt(rng, 1, 4);
          let b = randInt(rng, 0, 4);
          if (b === a) b = a === 4 ? 1 : a + 1;
          const u: Pt = [a, b];
          const v: Pt = pick(rng, [[b, a], [-b, -a], [b, -a], [-b, a]] as Pt[]);
          if (isParallel(u, v) || isPerp(u, v)) continue;
          pts = [[0, 0], u, add(u, v), v];
        }
        break;
      }
      case "Parallelogramm": {
        const u = mul(d, randInt(rng, 2, rotated ? 3 : 6));
        const v: Pt = rotated ? [randInt(rng, -2, 2), randInt(rng, 2, 4)] : add(mul(n, randInt(rng, 2, 4)), mul(d, pick(rng, [-3, -2, -1, 1, 2, 3])));
        pts = [[0, 0], u, add(u, v), v];
        break;
      }
      case "Trapez": {
        const k = randInt(rng, rotated ? 2 : 3, rotated ? 4 : 8);
        const m = randInt(rng, 1, k - 1);
        const shift = randInt(rng, -1, k - m + 1);
        const h = randInt(rng, rotated ? 1 : 2, rotated ? 3 : 5);
        const A: Pt = [0, 0];
        const B = mul(d, k);
        const D = add(mul(n, h), mul(d, shift));
        const C = add(D, mul(d, m));
        pts = [A, B, C, D];
        break;
      }
      case "Drachenviereck": {
        const e: Pt = rotated ? pick(rng, [[1, 1], [1, -1]] as Pt[]) : pick(rng, [[1, 0], [0, 1]] as Pt[]);
        const f = perp(e);
        const a = randInt(rng, 1, rotated ? 2 : 3);
        let c = randInt(rng, rotated ? 2 : 3, rotated ? 4 : 7);
        if (c === a) c++;
        const t = randInt(rng, 1, rotated ? 2 : 3);
        const A = mul(e, -a), C = mul(e, c), B = mul(f, t), D = mul(f, -t);
        pts = rng() < 0.5 ? [A, B, C, D] : [C, D, A, B];
        break;
      }
    }
    if (!isConvexQuad(pts)) continue;
    if (!niceAngles(pts, 38)) continue;
    if (mostSpecific(pts) !== type) continue;
    const norm = normalize(pts, 0);
    const b = bbox(norm);
    if (b.maxX > maxSpan || b.maxY > maxSpan) continue;
    if (b.maxX < 2 || b.maxY < 2) continue;
    return norm;
  }
  throw new Error("makeQuad: keine Lösung für " + type);
}

// ---------------------------------------------------------------------------
// Vielecke (einfach, sternförmig um einen Mittelpunkt)

/** n-Eck auf Gitterpunkten ohne drei aufeinanderfolgende Punkte auf einer Linie */
export function makePolygon(rng: Rng, n: number, radius = 3, convex = false): Pt[] {
  for (let attempt = 0; attempt < 2000; attempt++) {
    const angles = Array.from({ length: n }, (_, i) => (2 * Math.PI * (i + 0.2 + rng() * 0.6)) / n + 0.3);
    const pts: Pt[] = angles.map((a) => {
      const r = convex ? radius : radius * (0.55 + rng() * 0.45);
      return [Math.round(r * Math.cos(a)), Math.round(r * Math.sin(a))];
    });
    let ok = true;
    for (let i = 0; i < n && ok; i++) {
      const a = pts[i], b = pts[(i + 1) % n], c = pts[(i + 2) % n];
      if (eqPt(a, b)) ok = false;
      else if (cross(sub(b, a), sub(c, b)) === 0) ok = false;
      else if (convex && cross(sub(b, a), sub(c, b)) < 0) ok = false;
    }
    // einfach: keine Kanten schneiden sich (außer Nachbarn)
    for (let i = 0; i < n && ok; i++) {
      for (let j = i + 2; j < n && ok; j++) {
        if (i === 0 && j === n - 1) continue;
        if (segmentsTouch(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) ok = false;
      }
    }
    // keine Punkte doppelt
    if (ok && new Set(pts.map((p) => p.join(","))).size !== n) ok = false;
    if (ok) return normalize(pts, 0);
  }
  throw new Error("makePolygon");
}

// ---------------------------------------------------------------------------
// 3D-Vektoren

export type V3 = [number, number, number];
export const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul3 = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const neg3 = (a: V3): V3 => [-a[0], -a[1], -a[2]];
export const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const key3 = (a: V3) => a.map((v) => Math.round(v * 1000) / 1000 + 0).join(",");
/** Achse eines Einheitsvektors: 0 = x, 1 = y, 2 = z */
export const axisOf = (v: V3) => (v[0] !== 0 ? 0 : v[1] !== 0 ? 1 : 2);

// ---------------------------------------------------------------------------
// Netze: Falten eines Netzes aus Rechtecken (Würfel = gleich große Quadrate)

export interface NetFace {
  /** linke obere Ecke und Größe in Kästchen */
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Frame { o: V3; ex: V3; ey: V3; n: V3 }

/** Kontakt zweier Rechtecke entlang einer Kante (Richtung von a nach b) */
function contact(a: NetFace, b: NetFace): { dir: "+x" | "-x" | "+y" | "-y"; full: boolean } | null {
  const overlap = (a0: number, a1: number, b0: number, b1: number) => Math.min(a1, b1) - Math.max(a0, b0);
  if (Math.abs(a.x + a.w - b.x) < 1e-9 && overlap(a.y, a.y + a.h, b.y, b.y + b.h) > 1e-9) return { dir: "+x", full: a.y === b.y && a.h === b.h };
  if (Math.abs(b.x + b.w - a.x) < 1e-9 && overlap(a.y, a.y + a.h, b.y, b.y + b.h) > 1e-9) return { dir: "-x", full: a.y === b.y && a.h === b.h };
  if (Math.abs(a.y + a.h - b.y) < 1e-9 && overlap(a.x, a.x + a.w, b.x, b.x + b.w) > 1e-9) return { dir: "+y", full: a.x === b.x && a.w === b.w };
  if (Math.abs(b.y + b.h - a.y) < 1e-9 && overlap(a.x, a.x + a.w, b.x, b.x + b.w) > 1e-9) return { dir: "-y", full: a.x === b.x && a.w === b.w };
  return null;
}

const rectsOverlap = (a: NetFace, b: NetFace) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1e-9 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1e-9;

/** Nachbar-Rahmen beim Umklappen über die Kante in Richtung dir (Einheitswürfel-Logik) */
function foldFrame(f: Frame, dir: "+x" | "-x" | "+y" | "-y"): Frame {
  const alongX = dir === "+x" || dir === "-x";
  const e = alongX ? f.ex : f.ey;
  if (dir[0] === "+") {
    const next = { o: add3(f.o, e), n: e, e2: neg3(f.n) };
    return alongX ? { o: next.o, ex: next.e2, ey: f.ey, n: next.n } : { o: next.o, ex: f.ex, ey: next.e2, n: next.n };
  }
  const e2 = f.n;
  const o = sub3(f.o, e2);
  return alongX ? { o, ex: e2, ey: f.ey, n: neg3(e) } : { o, ex: f.ex, ey: e2, n: neg3(e) };
}

export type NetVerdict = "ok" | "count" | "size" | "overlap" | "shape";

export interface FoldResult {
  verdict: NetVerdict;
  /** Außennormalen der Flächen nach dem Falten (Einheitsvektoren) */
  normals: V3[];
  /** für Würfelnetze: 3D-Ecken jeder Fläche in Reihenfolge (x,y),(x+1,y),(x+1,y+1),(x,y+1) der Netzzelle */
  frames: Frame[];
}

/**
 * Prüft, ob sich die Rechtecke zu einem Quader falten lassen.
 * count = nicht genau 6 Flächen · size = Kanten passen nicht (Fläche zu groß/klein) ·
 * overlap = zwei Flächen landen auf derselben Seite · shape = nicht zusammenhängend / Kontakte bilden Kreise.
 */
export function foldNet(faces: NetFace[]): FoldResult {
  const nF = faces.length;
  const empty: FoldResult = { verdict: "shape", normals: [], frames: [] };
  for (let i = 0; i < nF; i++) for (let j = i + 1; j < nF; j++) if (rectsOverlap(faces[i], faces[j])) return empty;
  const adj: { to: number; dir: "+x" | "-x" | "+y" | "-y"; full: boolean }[][] = faces.map(() => []);
  let edges = 0;
  for (let i = 0; i < nF; i++) {
    for (let j = 0; j < nF; j++) {
      if (i === j) continue;
      const c = contact(faces[i], faces[j]);
      if (c) { adj[i].push({ to: j, ...c }); if (i < j) edges++; }
    }
  }
  if (edges !== nF - 1) return empty; // Baum nötig (sonst Kreise oder nicht zusammenhängend)
  const frames: (Frame | null)[] = faces.map(() => null);
  frames[0] = { o: [0, 0, 0], ex: [1, 0, 0], ey: [0, 1, 0], n: [0, 0, -1] };
  const queue = [0];
  let sizeError = false;
  while (queue.length) {
    const i = queue.shift()!;
    for (const a of adj[i]) {
      if (frames[a.to]) continue;
      if (!a.full) sizeError = true;
      frames[a.to] = foldFrame(frames[i]!, a.dir);
      queue.push(a.to);
    }
  }
  if (frames.some((f) => !f)) return empty;
  const fr = frames as Frame[];
  const normals = fr.map((f) => f.n);
  // Maße je Achse
  const dims: (number | null)[] = [null, null, null];
  for (let i = 0; i < nF; i++) {
    for (const [axisVec, length] of [[fr[i].ex, faces[i].w], [fr[i].ey, faces[i].h]] as [V3, number][]) {
      const ax = axisOf(axisVec);
      if (dims[ax] === null) dims[ax] = length;
      else if (dims[ax] !== length) sizeError = true;
    }
  }
  if (nF !== 6) return { verdict: "count", normals, frames: fr };
  if (sizeError) return { verdict: "size", normals, frames: fr };
  if (new Set(normals.map(key3)).size !== 6) return { verdict: "overlap", normals, frames: fr };
  return { verdict: "ok", normals, frames: fr };
}

/**
 * Außennormalen beim Falten entlang eines Spannbaums der Kontakte – auch für Figuren, die kein Netz sind
 * (z. B. mit 2×2-Block). So sieht man, welche Flächen auf derselben Seite landen. Für Lösungswege.
 */
export function foldTreeNormals(faces: NetFace[]): V3[] {
  const frames: (Frame | null)[] = faces.map(() => null);
  if (!faces.length) return [];
  frames[0] = { o: [0, 0, 0], ex: [1, 0, 0], ey: [0, 1, 0], n: [0, 0, -1] };
  const queue = [0];
  while (queue.length) {
    const i = queue.shift()!;
    for (let j = 0; j < faces.length; j++) {
      if (frames[j]) continue;
      const c = contact(faces[i], faces[j]);
      if (!c) continue;
      frames[j] = foldFrame(frames[i]!, c.dir);
      queue.push(j);
    }
  }
  return frames.map((f) => (f ? f.n : ([0, 0, 0] as V3)));
}

// Polyominos ---------------------------------------------------------------

export type Cell = [number, number];

export function normCells(cells: Cell[]): Cell[] {
  const minX = Math.min(...cells.map((c) => c[0]));
  const minY = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - minX, y - minY] as Cell).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}
const cellsKey = (cells: Cell[]) => normCells(cells).map((c) => c.join(",")).join(";");

/** alle 8 Drehungen/Spiegelungen */
export function symmetries(cells: Cell[]): Cell[][] {
  const out: Cell[][] = [];
  let cur = cells;
  for (let r = 0; r < 4; r++) {
    cur = cur.map(([x, y]) => [-y, x] as Cell);
    out.push(normCells(cur));
    out.push(normCells(cur.map(([x, y]) => [-x, y] as Cell)));
  }
  return out;
}

const canonical = (cells: Cell[]) => symmetries(cells).map(cellsKey).sort()[0];

/** alle freien Polyominos mit n Zellen (Hexominos: 35) */
export function polyominoes(n: number): Cell[][] {
  let level = new Map<string, Cell[]>([["0,0", [[0, 0]]]]);
  for (let size = 2; size <= n; size++) {
    const next = new Map<string, Cell[]>();
    for (const cells of level.values()) {
      const have = new Set(cells.map((c) => c.join(",")));
      for (const [x, y] of cells) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const c: Cell = [x + dx, y + dy];
          if (have.has(c.join(","))) continue;
          const grown = [...cells, c];
          const key = canonical(grown);
          if (!next.has(key)) next.set(key, normCells(grown));
        }
      }
    }
    level = next;
  }
  return [...level.values()];
}

export const cellsToFaces = (cells: Cell[], size = 1, ox = 0, oy = 0): NetFace[] => cells.map(([x, y]) => ({ x: ox + x * size, y: oy + y * size, w: size, h: size }));

export const isCubeNet = (cells: Cell[]) => cells.length === 6 && foldNet(cellsToFaces(cells)).verdict === "ok";

const HEXOMINOES = polyominoes(6);
export const CUBE_NETS: Cell[][] = HEXOMINOES.filter(isCubeNet);
export const NON_NETS: Cell[][] = HEXOMINOES.filter((c) => !isCubeNet(c));
/** Nicht-Netze ohne 2×2-Block (sehen „fast richtig“ aus) */
export const TRICKY_NON_NETS: Cell[][] = NON_NETS.filter((cells) => {
  const s = new Set(cells.map((c) => c.join(",")));
  return !cells.some(([x, y]) => s.has(`${x + 1},${y}`) && s.has(`${x},${y + 1}`) && s.has(`${x + 1},${y + 1}`));
});

/** zufällige Lage (Drehung/Spiegelung) */
export const randomOrientation = (rng: Rng, cells: Cell[]): Cell[] => pick(rng, symmetries(cells));

/** Kreuznetz (1-4-1 mit den Seitenflächen am zweiten Quadrat) */
export const CROSS_NET: Cell[] = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [1, 3]];

/** Würfelnetz mit Seitenlänge `size` als Polygone */
export function cellsItems(cells: Cell[], size: number, marks?: (string | null)[]): { items: FigureItem[]; w: number; h: number } {
  const items: FigureItem[] = cells.map(([x, y]) => ({ k: "polygon" as const, points: rectPoly(x * size, y * size, size, size), fill: true }));
  marks?.forEach((m, i) => {
    if (m) items.push({ k: "text", at: [cells[i][0] * size + size / 2, cells[i][1] * size + size / 2], text: m });
  });
  const w = (Math.max(...cells.map((c) => c[0])) + 1) * size;
  const h = (Math.max(...cells.map((c) => c[1])) + 1) * size;
  return { items, w, h };
}

/** Gegenüberliegende Flächen eines Würfelnetzes: opp[i] = j */
export function opposites(cells: Cell[]): number[] {
  const r = foldNet(cellsToFaces(cells));
  return r.normals.map((n) => r.normals.findIndex((m) => key3(m) === key3(neg3(n))));
}

/** 3D-Ecke (Einheitswürfel) zum Netzpunkt (Zelle i, Ecke u,v ∈ {0,1}) */
export function cubeCorner(frames: Frame[], i: number, u: number, v: number): string {
  const f = frames[i];
  return key3(add3(add3(f.o, mul3(f.ex, u)), mul3(f.ey, v)));
}

// Quadernetze aus Würfelnetz-Layouts --------------------------------------------

/** Rechtecknetz: jedes Feld bekommt die Maße aus der gefalteten Lage; null, wenn sich Flächen berühren/überlappen. */
export function boxNetFromCells(cells: Cell[], dims: V3, unit = 1): NetFace[] | null {
  const unitFaces = cellsToFaces(cells);
  const fold = foldNet(unitFaces);
  if (!fold.frames.length) return null;
  // Baum der Zellen aus Nachbarschaften
  const faces: (NetFace | null)[] = cells.map(() => null);
  const size = (i: number): [number, number] => [dims[axisOf(fold.frames[i].ex)] * unit, dims[axisOf(fold.frames[i].ey)] * unit];
  const [w0, h0] = size(0);
  faces[0] = { x: 0, y: 0, w: w0, h: h0 };
  const queue = [0];
  while (queue.length) {
    const i = queue.shift()!;
    for (let j = 0; j < cells.length; j++) {
      if (faces[j]) continue;
      const c = contact(unitFaces[i], unitFaces[j]);
      if (!c) continue;
      const [w, h] = size(j);
      const a = faces[i]!;
      const f: NetFace =
        c.dir === "+x" ? { x: a.x + a.w, y: a.y, w, h } :
        c.dir === "-x" ? { x: a.x - w, y: a.y, w, h } :
        c.dir === "+y" ? { x: a.x, y: a.y + a.h, w, h } :
        { x: a.x, y: a.y - h, w, h };
      faces[j] = f;
      queue.push(j);
    }
  }
  const result = faces as NetFace[];
  const minX = Math.min(...result.map((f) => f.x));
  const minY = Math.min(...result.map((f) => f.y));
  const shifted = result.map((f) => ({ ...f, x: f.x - minX, y: f.y - minY }));
  // keine zusätzlichen Berührungen, keine Überlappung
  let contacts = 0;
  for (let i = 0; i < shifted.length; i++) {
    for (let j = i + 1; j < shifted.length; j++) {
      if (rectsOverlap(shifted[i], shifted[j])) return null;
      if (contact(shifted[i], shifted[j])) contacts++;
    }
  }
  if (contacts !== shifted.length - 1) return null;
  return shifted;
}

export function facesItems(faces: NetFace[], marks?: (string | null)[]): { items: FigureItem[]; w: number; h: number } {
  const items: FigureItem[] = faces.map((f) => ({ k: "polygon" as const, points: rectPoly(f.x, f.y, f.w, f.h), fill: true }));
  marks?.forEach((m, i) => {
    if (m) items.push({ k: "text", at: [faces[i].x + faces[i].w / 2, faces[i].y + faces[i].h / 2], text: m });
  });
  return { items, w: Math.max(...faces.map((f) => f.x + f.w)), h: Math.max(...faces.map((f) => f.y + f.h)) };
}

/** Blätter des Kontaktbaums (Flächen mit genau einem Nachbarn) und ihre Klapprichtung */
export function netLeaves(faces: NetFace[]): { index: number; dir: "+x" | "-x" | "+y" | "-y" }[] {
  const out: { index: number; dir: "+x" | "-x" | "+y" | "-y" }[] = [];
  faces.forEach((f, i) => {
    const cs = faces.map((g, j) => (i === j ? null : contact(g, f))).filter((c): c is NonNullable<typeof c> => !!c);
    if (cs.length === 1) out.push({ index: i, dir: cs[0].dir });
  });
  return out;
}

export { contact as netContact };

// ---------------------------------------------------------------------------
// Würfelgebäude / Körper aus Einheitswürfeln im Schrägbild
// 3D: x nach rechts, y nach hinten, z nach oben. Schrägbild: 1 Einheit = 2 Kästchen, Tiefe 1 Einheit = 1 Kästchendiagonale.

export interface Seg { from: Pt; to: Pt; dashed?: boolean }

/** Projektion ins Schrägbild (Kästchen, y nach unten), top = Höhe der Zeichnung in Kästchen */
export const oblique = (p: V3, unit = 2): [number, number] => [unit * p[0] + p[1] * (unit / 2), -(unit * p[2] + p[1] * (unit / 2))];

const VIEW: V3 = [1, -2, 1]; // Richtung zum Betrachter (Schrägbild, Tiefe verkürzt auf die Hälfte)

/** Liegt der Strahl p + t·VIEW (t > 0) durch das Innere einer Zelle? */
export function voxelOccluded(p: V3, cells: V3[], view: V3 = VIEW): boolean { return occluded(p, cells, view); }
function occluded(p: V3, cells: V3[], view: V3 = VIEW): boolean {
  for (const c of cells) {
    let lo = 1e-7;
    let hi = Infinity;
    for (let a = 0; a < 3; a++) {
      const t1 = (c[a] - p[a]) / view[a];
      const t2 = (c[a] + 1 - p[a]) / view[a];
      lo = Math.max(lo, Math.min(t1, t2));
      hi = Math.min(hi, Math.max(t1, t2));
    }
    if (hi - lo > 1e-7) return true;
  }
  return false;
}

/**
 * Kanten eines Körpers aus Einheitswürfeln.
 * mode "cubes": alle sichtbaren Würfelkanten (Würfelgebäude), verdeckte weggelassen.
 * mode "solid": nur echte Körperkanten, verdeckte gestrichelt (Schrägbild).
 */
export function voxelSegments(cells: V3[], mode: "cubes" | "solid", unit = 2): { segs: Seg[]; w: number; h: number } {
  const has = new Set(cells.map(key3));
  const filled = (x: number, y: number, z: number) => has.has(key3([x, y, z]));
  const seen = new Set<string>();
  const segs3: { a: V3; b: V3; dashed: boolean }[] = [];
  for (const [cx, cy, cz] of cells) {
    for (let axis = 0; axis < 3; axis++) {
      for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const a: V3 = [cx, cy, cz];
        const o = [(axis + 1) % 3, (axis + 2) % 3];
        a[o[0]] += u;
        a[o[1]] += v;
        const b: V3 = [...a] as V3;
        b[axis] += 1;
        const k = key3(a) + "|" + key3(b);
        if (seen.has(k)) continue;
        seen.add(k);
        // die vier Zellen um die Kante
        const around: boolean[] = [];
        for (const [du, dv] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) {
          const c: V3 = [...a] as V3;
          c[o[0]] += du;
          c[o[1]] += dv;
          around.push(filled(c[0], c[1], c[2]));
        }
        const count = around.filter(Boolean).length;
        if (count === 0 || count === 4) continue;
        const diagonal = count === 2 && around[0] === around[3];
        const flat = count === 2 && !diagonal;
        if (mode === "solid" && flat) continue;
        const mid = mul3(add3(a, b), 0.5);
        const hidden = occluded(mid, cells.map((c) => c));
        if (hidden && mode === "cubes") continue;
        segs3.push({ a, b, dashed: hidden });
      }
    }
  }
  // Kollineare Stücke gleicher Art zusammenfassen
  const merged = mergeCollinear(segs3);
  const pts = merged.flatMap((s) => [oblique(s.a, unit), oblique(s.b, unit)]);
  const minX = Math.min(...pts.map((p) => p[0]));
  const minY = Math.min(...pts.map((p) => p[1]));
  const segs = merged.map((s) => {
    const f = oblique(s.a, unit), t = oblique(s.b, unit);
    const seg: Seg = { from: [f[0] - minX, f[1] - minY], to: [t[0] - minX, t[1] - minY] };
    if (s.dashed) seg.dashed = true;
    return seg;
  });
  return { segs, w: Math.max(...pts.map((p) => p[0])) - minX, h: Math.max(...pts.map((p) => p[1])) - minY };
}

function mergeCollinear(segs: { a: V3; b: V3; dashed: boolean }[]): { a: V3; b: V3; dashed: boolean }[] {
  let list = segs.map((s) => ({ ...s }));
  let changed = true;
  while (changed) {
    changed = false;
    outer: for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const s = list[i], t = list[j];
        if (s.dashed !== t.dashed) continue;
        const ds = sub3(s.b, s.a), dt = sub3(t.b, t.a);
        if (key3(cross3(ds, dt)) !== key3([0, 0, 0])) continue;
        if (dot3(ds, dt) <= 0) continue;
        if (key3(s.b) === key3(t.a)) list[i] = { a: s.a, b: t.b, dashed: s.dashed };
        else if (key3(t.b) === key3(s.a)) list[i] = { a: t.a, b: s.b, dashed: s.dashed };
        else continue;
        list.splice(j, 1);
        changed = true;
        break outer;
      }
    }
  }
  return list;
}

export const segItems = (segs: Seg[], color?: "accent" | "muted"): FigureItem[] =>
  segs.map((s) => {
    const item: FigureItem = { k: "segment", from: rp(s.from), to: rp(s.to) };
    if (s.dashed) item.dashed = true;
    if (color) item.color = color;
    return item;
  });

/** Quaderzellen a × b × c (Breite × Tiefe × Höhe) */
export function boxCells(a: number, b: number, c: number, at: V3 = [0, 0, 0]): V3[] {
  const out: V3[] = [];
  for (let x = 0; x < a; x++) for (let y = 0; y < b; y++) for (let z = 0; z < c; z++) out.push([at[0] + x, at[1] + y, at[2] + z]);
  return out;
}

/** Ansichten eines Würfelgebäudes als Zellenmengen: vorn (x,z), oben (x,y), rechts (y,z) */
export function views(cells: V3[]): { front: Cell[]; top: Cell[]; right: Cell[] } {
  const uniq = (list: Cell[]) => [...new Map(list.map((c) => [c.join(","), c])).values()];
  return {
    front: uniq(cells.map((c) => [c[0], c[2]] as Cell)),
    top: uniq(cells.map((c) => [c[0], c[1]] as Cell)),
    right: uniq(cells.map((c) => [c[1], c[2]] as Cell)),
  };
}

/**
 * Ansicht als Kästchenbild: (h, v) mit v nach oben → Figur mit v nach unten.
 * Für „von oben“: vorn (y = 0) liegt unten im Bild.
 */
export function viewItems(cells: Cell[], unit = 2): { items: FigureItem[]; w: number; h: number } {
  const maxV = Math.max(...cells.map((c) => c[1]));
  const minH = Math.min(...cells.map((c) => c[0]));
  const items: FigureItem[] = cells.map(([hh, vv]) => ({ k: "polygon" as const, points: rectPoly((hh - minH) * unit, (maxV - vv) * unit, unit, unit), fill: true }));
  return { items, w: (Math.max(...cells.map((c) => c[0])) - minH + 1) * unit, h: (maxV + 1) * unit };
}

export const viewKey = (cells: Cell[]) => {
  const minH = Math.min(...cells.map((c) => c[0]));
  const minV = Math.min(...cells.map((c) => c[1]));
  return cells.map(([h, v]) => `${h - minH},${v - minV}`).sort().join(";");
};

// ---------------------------------------------------------------------------
// Quader im Schrägbild (Kanten einzeln, damit auch fehlerhafte Zeichnungen möglich sind)

export interface CuboidDrawOptions {
  /** Tiefe in Kästchen je cm in x- und y-Richtung (richtig: 1 und 1) */
  depthStep?: Pt;
  /** Kästchen je cm für Breite/Höhe (richtig: 2) */
  unit?: number;
  /** falsch: verdeckte Kanten durchgezogen */
  hiddenSolid?: boolean;
  /** falsch: sichtbare statt verdeckter Kanten gestrichelt (die Kanten an der Ecke B/F statt E) */
  wrongDashed?: boolean;
  /** falsch: verdeckte Kanten fehlen ganz */
  hiddenMissing?: boolean;
}

/** Eckpunkte A…H eines Quaders (a breit, b tief, c hoch in cm) im Schrägbild; A vorn links unten. */
export function cuboidCorners(a: number, b: number, c: number, opts: CuboidDrawOptions = {}): Record<string, Pt> {
  const u = opts.unit ?? 2;
  const [dx, dy] = opts.depthStep ?? [1, 1];
  const A: Pt = [0, 0], B: Pt = [a * u, 0], C: Pt = [a * u, -c * u], D: Pt = [0, -c * u];
  const t: Pt = [b * dx, -b * dy];
  return { A, B, C, D, E: add(A, t), F: add(B, t), G: add(C, t), H: add(D, t) };
}

export const CUBOID_EDGES: [string, string][] = [
  ["A", "B"], ["B", "C"], ["C", "D"], ["D", "A"],
  ["E", "F"], ["F", "G"], ["G", "H"], ["H", "E"],
  ["A", "E"], ["B", "F"], ["C", "G"], ["D", "H"],
];
/** im richtigen Schrägbild (Tiefe nach rechts hinten) verdeckt: die Kanten an E */
export const HIDDEN_EDGES = ["A-E", "E-F", "E-H"];

export function cuboidSegs(a: number, b: number, c: number, opts: CuboidDrawOptions = {}): { segs: Seg[]; corners: Record<string, Pt>; w: number; h: number } {
  const raw = cuboidCorners(a, b, c, opts);
  const all = Object.values(raw);
  const minX = Math.min(...all.map((p) => p[0]));
  const minY = Math.min(...all.map((p) => p[1]));
  const corners: Record<string, Pt> = {};
  for (const [k, p] of Object.entries(raw)) corners[k] = [p[0] - minX, p[1] - minY];
  const wrongSet = ["B-F", "F-G", "E-F"];
  const segs: Seg[] = [];
  for (const [p, q] of CUBOID_EDGES) {
    const name = `${p}-${q}`;
    const hidden = HIDDEN_EDGES.includes(name) || HIDDEN_EDGES.includes(`${q}-${p}`);
    if (hidden && opts.hiddenMissing) continue;
    let dashed = hidden && !opts.hiddenSolid;
    if (opts.wrongDashed) dashed = wrongSet.includes(name);
    const seg: Seg = { from: corners[p], to: corners[q] };
    if (dashed) seg.dashed = true;
    segs.push(seg);
  }
  const pts = Object.values(corners);
  return { segs, corners, w: Math.max(...pts.map((p) => p[0])), h: Math.max(...pts.map((p) => p[1])) };
}

// ---------------------------------------------------------------------------
// Grundkörper (Zylinder, Kegel, Kugel, Prismen, Pyramiden) in Parallelprojektion von schräg oben

export type BodyKind = "Würfel" | "Quader" | "dreiseitiges Prisma" | "sechsseitiges Prisma" | "quadratische Pyramide" | "dreiseitige Pyramide" | "Zylinder" | "Kegel" | "Kugel";

const ALPHA = 0.45; // Drehung um die senkrechte Achse
const BETA = 0.38; // Blick von oben

/** 3D → Bildschirm (x rechts, y nach unten) und Tiefe (größer = näher am Betrachter) */
function proj(p: V3): { s: Pt; depth: number } {
  const x1 = p[0] * Math.cos(ALPHA) + p[1] * Math.sin(ALPHA);
  const y1 = -p[0] * Math.sin(ALPHA) + p[1] * Math.cos(ALPHA);
  const up = y1 * Math.sin(BETA) + p[2] * Math.cos(BETA);
  return { s: [x1, -up], depth: -y1 * Math.cos(BETA) + p[2] * Math.sin(BETA) };
}

function faceVisible(normal: V3): boolean {
  // Richtung zum Betrachter im Objektsystem: Rückdrehung von (0, -cos β, sin β)
  const vy1 = -Math.cos(BETA);
  const vz = Math.sin(BETA);
  // x1 = x cos α + y sin α, y1 = -x sin α + y cos α  →  Objektvektor (vx, vy) mit x1 = 0, y1 = vy1
  const vx = -vy1 * Math.sin(ALPHA);
  const vy = vy1 * Math.cos(ALPHA);
  return dot3(normal, [vx, vy, vz]) > 1e-9;
}

interface Poly3 { verts: V3[]; faces: number[][] }

function prism(base: [number, number][], h: number, z0 = 0): Poly3 {
  const n = base.length;
  const verts: V3[] = [...base.map(([x, y]) => [x, y, z0] as V3), ...base.map(([x, y]) => [x, y, z0 + h] as V3)];
  const faces: number[][] = [base.map((_, i) => i), base.map((_, i) => n + i)];
  for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n + (i + 1) % n, n + i]);
  return { verts, faces };
}

function pyramid(base: [number, number][], h: number, z0 = 0): Poly3 {
  const n = base.length;
  const cx = base.reduce((s, p) => s + p[0], 0) / n;
  const cy = base.reduce((s, p) => s + p[1], 0) / n;
  const verts: V3[] = [...base.map(([x, y]) => [x, y, z0] as V3), [cx, cy, z0 + h]];
  const faces: number[][] = [base.map((_, i) => i)];
  for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n]);
  return { verts, faces };
}

const regular = (n: number, r: number, phase = 0): [number, number][] => Array.from({ length: n }, (_, i) => [r * Math.cos(phase + (2 * Math.PI * i) / n), r * Math.sin(phase + (2 * Math.PI * i) / n)]);

interface Drawn3 { a: V3; b: V3; hidden: boolean; top?: boolean }

function polyEdges(poly: Poly3): Drawn3[] {
  const c = poly.verts.reduce((s, v) => add3(s, v), [0, 0, 0] as V3).map((v) => v / poly.verts.length) as V3;
  const vis = poly.faces.map((f) => {
    const a = poly.verts[f[0]], b = poly.verts[f[1]], d = poly.verts[f[2]];
    let n = cross3(sub3(b, a), sub3(d, a));
    const centroid = f.reduce((s, i) => add3(s, poly.verts[i]), [0, 0, 0] as V3).map((v) => v / f.length) as V3;
    if (dot3(n, sub3(centroid, c)) < 0) n = neg3(n);
    return faceVisible(n);
  });
  const map = new Map<string, { a: number; b: number; faces: number[] }>();
  poly.faces.forEach((f, fi) => {
    f.forEach((vi, k) => {
      const vj = f[(k + 1) % f.length];
      const key = Math.min(vi, vj) + "-" + Math.max(vi, vj);
      if (!map.has(key)) map.set(key, { a: vi, b: vj, faces: [] });
      map.get(key)!.faces.push(fi);
    });
  });
  return [...map.values()].map((e) => ({ a: poly.verts[e.a], b: poly.verts[e.b], hidden: !e.faces.some((fi) => vis[fi]) }));
}

/** Kreis in waagerechter Ebene: vordere Hälfte sichtbar, hintere gestrichelt (visibleBack = Deckel ganz sichtbar) */
function circleEdges(r: number, z: number, allVisible: boolean, n = 20): Drawn3[] {
  const out: Drawn3[] = [];
  // Parameter im gedrehten System: vorn = y1 < 0
  for (let i = 0; i < n; i++) {
    const t1 = (2 * Math.PI * i) / n, t2 = (2 * Math.PI * (i + 1)) / n;
    const p1: V3 = [r * Math.cos(t1), r * Math.sin(t1), z];
    const p2: V3 = [r * Math.cos(t2), r * Math.sin(t2), z];
    const mid: V3 = [r * Math.cos((t1 + t2) / 2), r * Math.sin((t1 + t2) / 2), z];
    const front = proj(mid).depth >= proj([0, 0, z]).depth - 1e-9;
    out.push({ a: p1, b: p2, hidden: !allVisible && !front });
  }
  return out;
}

export interface BodyDrawing { segs: Seg[]; w: number; h: number; hull: Pt[] }

/** Körper als Liste von 3D-Kanten (für Zusammensetzen), Maßeinheit beliebig */
/** Drehung des Dreiecks der dreiseitigen Pyramide: bei -0,4 lag bei vielen Maßen eine verdeckte Kante fast auf einer sichtbaren (entartetes Schrägbild) */
export const TETRA_PHASE = 0;
/** frühere Drehung – nur für taskKey (keyAs), damit die Fingerabdrücke gleich bleiben */
export const TETRA_PHASE_OLD = -0.4;

export function bodyEdges(kind: BodyKind, dims: { a?: number; b?: number; c?: number; r?: number; h?: number }, z0 = 0, phase = TETRA_PHASE): { edges: Drawn3[]; outline: V3[]; top: number } {
  const a = dims.a ?? 2, b = dims.b ?? 2, c = dims.c ?? 2, r = dims.r ?? 1.5, h = dims.h ?? 3;
  const rect = (w: number, d: number): [number, number][] => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  let poly: Poly3 | null = null;
  switch (kind) {
    case "Würfel": poly = prism(rect(a, a), a, z0); break;
    case "Quader": poly = prism(rect(a, b), c, z0); break;
    case "dreiseitiges Prisma": {
      // liegendes Prisma (Dachform): dreieckige Stirnflächen links und rechts
      const verts: V3[] = [[-a / 2, -b / 2, z0], [-a / 2, b / 2, z0], [-a / 2, 0, z0 + c], [a / 2, -b / 2, z0], [a / 2, b / 2, z0], [a / 2, 0, z0 + c]];
      poly = { verts, faces: [[0, 1, 2], [3, 4, 5], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]] };
      break;
    }
    case "sechsseitiges Prisma": poly = prism(regular(6, r, 0.2), h, z0); break;
    case "quadratische Pyramide": poly = pyramid(rect(a, a), h, z0); break;
    case "dreiseitige Pyramide": poly = pyramid(regular(3, r, phase), h, z0); break;
    default: break;
  }
  if (poly) return { edges: polyEdges(poly), outline: poly.verts, top: Math.max(...poly.verts.map((v) => v[2])) };
  const ring = (rr: number, z: number) => Array.from({ length: 48 }, (_, i) => [rr * Math.cos((2 * Math.PI * i) / 48), rr * Math.sin((2 * Math.PI * i) / 48), z] as V3);
  if (kind === "Zylinder") {
    const edges = [...circleEdges(r, z0, false), ...circleEdges(r, z0 + h, true)];
    // Umrisslinien links und rechts (senkrecht im Bild)
    for (const sgn of [-1, 1]) {
      const p: V3 = [sgn * r * Math.cos(ALPHA), sgn * r * Math.sin(ALPHA), 0];
      edges.push({ a: [p[0], p[1], z0], b: [p[0], p[1], z0 + h], hidden: false });
    }
    return { edges, outline: [...ring(r, z0), ...ring(r, z0 + h)], top: z0 + h };
  }
  if (kind === "Kegel") {
    const apex: V3 = [0, 0, z0 + h];
    const base = circleEdges(r, z0, false, 24);
    // Tangentenpunkte: im Bild Ellipse mit Halbachsen r und r·sin β, Spitze darüber
    const bb = r * Math.sin(BETA);
    const y0 = h * Math.cos(BETA);
    const st = Math.min(0.99, bb / y0);
    const ct = Math.sqrt(1 - st * st);
    const tangents: V3[] = [-1, 1].map((sgn) => {
      // Bildschirm (sgn·r·ct, up = bb·st) ↔ gedrehte Koordinaten x1 = sgn·r·ct, y1 = r·st
      const x1 = sgn * r * ct, y1 = r * st;
      return [x1 * Math.cos(ALPHA) - y1 * Math.sin(ALPHA), x1 * Math.sin(ALPHA) + y1 * Math.cos(ALPHA), z0] as V3;
    });
    // Grundkreis: hinter den Tangentenpunkten verdeckt
    const edges: Drawn3[] = base.map((e) => {
      const mid = mul3(add3(e.a, e.b), 0.5);
      const x1 = mid[0] * Math.cos(ALPHA) + mid[1] * Math.sin(ALPHA);
      const y1 = -mid[0] * Math.sin(ALPHA) + mid[1] * Math.cos(ALPHA);
      void x1;
      return { ...e, hidden: y1 > r * st + 1e-9 };
    });
    for (const t of tangents) edges.push({ a: t, b: apex, hidden: false });
    return { edges, outline: [...ring(r, z0), apex], top: z0 + h };
  }
  // Kugel: Umriss (Kreis im Bild) + Äquator
  const edges: Drawn3[] = circleEdges(r, z0 + r, false, 24);
  const right: V3 = [Math.cos(ALPHA), Math.sin(ALPHA), 0];
  const upv: V3 = [-Math.sin(ALPHA) * Math.sin(BETA), Math.cos(ALPHA) * Math.sin(BETA), Math.cos(BETA)];
  const sil = Array.from({ length: 36 }, (_, i) => add3([0, 0, z0 + r], add3(mul3(right, r * Math.cos((2 * Math.PI * i) / 36)), mul3(upv, r * Math.sin((2 * Math.PI * i) / 36)))));
  return { edges, outline: sil, top: z0 + 2 * r };
}

/** Umrisskreis der Kugel im Bild (als Strecken) */
function sphereOutline(r: number, zc: number): Seg[] {
  const c = proj([0, 0, zc]).s;
  return Array.from({ length: 40 }, (_, i) => {
    const t1 = (2 * Math.PI * i) / 40, t2 = (2 * Math.PI * (i + 1)) / 40;
    return { from: [c[0] + r * Math.cos(t1), c[1] + r * Math.sin(t1)] as Pt, to: [c[0] + r * Math.cos(t2), c[1] + r * Math.sin(t2)] as Pt };
  });
}

function hull(points: Pt[]): Pt[] {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const lower: Pt[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(sub(lower[lower.length - 1], lower[lower.length - 2]), sub(p, lower[lower.length - 1])) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Pt[] = [];
  for (const p of [...pts].reverse()) {
    while (upper.length >= 2 && cross(sub(upper[upper.length - 1], upper[upper.length - 2]), sub(p, upper[upper.length - 1])) <= 0) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

function insideHull(h: Pt[], p: Pt, eps = 0.03): boolean {
  let sign = 0;
  for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length];
    const c = cross(sub(b, a), sub(p, a)) / Math.sqrt(len2(sub(b, a)));
    if (Math.abs(c) < eps) return false;
    const sg = Math.sign(c);
    if (sign === 0) sign = sg;
    else if (sg !== sign) return false;
  }
  return true;
}

export interface BodyPart { kind: BodyKind; dims: { a?: number; b?: number; c?: number; r?: number; h?: number } }

/**
 * Körper (auch übereinander gestapelt: parts[0] unten) als Strecken.
 * scale = Kästchen je Einheit. Verdeckte Kanten gestrichelt; Kanten auf der Deckfläche eines unteren Körpers,
 * die hinter dem oberen Körper liegen, ebenfalls gestrichelt.
 */
export function drawBodies(parts: BodyPart[], scale = 2, phase = TETRA_PHASE): BodyDrawing {
  let z = 0;
  const pieces: { edges: Drawn3[]; outline: V3[]; top: number; kind: BodyKind; dims: BodyPart["dims"]; z0: number }[] = [];
  for (const part of parts) {
    const e = bodyEdges(part.kind, part.dims, z, phase);
    pieces.push({ ...e, kind: part.kind, dims: part.dims, z0: z });
    z = e.top;
  }
  const segs: Seg[] = [];
  pieces.forEach((piece, idx) => {
    const above = pieces[idx + 1];
    const aboveHull = above ? hull(above.outline.map((v) => proj(v).s)) : null;
    for (const e of piece.edges) {
      const onTop = Math.abs(e.a[2] - piece.top) < 1e-6 && Math.abs(e.b[2] - piece.top) < 1e-6;
      if (aboveHull && onTop && !e.hidden) {
        // in Stücke teilen (kurze Bogenstücke nicht – gestrichelte Minis sähen durchgezogen aus)
        const N = Math.sqrt(len2(sub(proj(e.a).s, proj(e.b).s))) < 0.8 ? 1 : 8;
        for (let i = 0; i < N; i++) {
          const p = add3(e.a, mul3(sub3(e.b, e.a), i / N));
          const q = add3(e.a, mul3(sub3(e.b, e.a), (i + 1) / N));
          const m = proj(mul3(add3(p, q), 0.5)).s;
          segs.push({ from: proj(p).s, to: proj(q).s, dashed: insideHull(aboveHull, m) || undefined });
        }
        continue;
      }
      segs.push({ from: proj(e.a).s, to: proj(e.b).s, dashed: e.hidden || undefined });
    }
    if (piece.kind === "Kugel") segs.push(...sphereOutline(piece.dims.r ?? 1.5, piece.z0 + (piece.dims.r ?? 1.5)));
  });
  // doppelte Kanten (z. B. Kegel auf Zylinder) nur einmal zeichnen – durchgezogen gewinnt
  const uniq = new Map<string, Seg>();
  for (const sg of segs) {
    const k1 = rp(sg.from).join(",") + "|" + rp(sg.to).join(","), k2 = rp(sg.to).join(",") + "|" + rp(sg.from).join(",");
    const old = uniq.get(k1) ?? uniq.get(k2);
    if (old) { if (!sg.dashed) old.dashed = undefined; continue; }
    uniq.set(k1, { ...sg });
  }
  segs.length = 0;
  segs.push(...uniq.values());
  // skalieren und verschieben
  const all = segs.flatMap((s) => [s.from, s.to]);
  const minX = Math.min(...all.map((p) => p[0]));
  const minY = Math.min(...all.map((p) => p[1]));
  const out = mergeScreen(segs.map((s) => ({ from: rp(mul(sub(s.from, [minX, minY]), scale)), to: rp(mul(sub(s.to, [minX, minY]), scale)), dashed: s.dashed })));
  const pts = out.flatMap((s) => [s.from, s.to]);
  return { segs: out, w: r2(Math.max(...pts.map((p) => p[0]))), h: r2(Math.max(...pts.map((p) => p[1]))), hull: [] };
}

/** kurze, gleichartige, aneinanderhängende Stücke derselben Geraden verbinden */
function mergeScreen(segs: Seg[]): Seg[] {
  const list = segs.map((s) => ({ ...s, dashed: s.dashed ? true : undefined }));
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < list.length && !changed; i++) {
      for (let j = 0; j < list.length && !changed; j++) {
        if (i === j) continue;
        const s = list[i], t = list[j];
        if (!!s.dashed !== !!t.dashed) continue;
        if (!eqPt(s.to, t.from)) continue;
        const d1 = sub(s.to, s.from), d2 = sub(t.to, t.from);
        if (Math.abs(cross(d1, d2)) > 1e-6 * Math.sqrt(len2(d1) * len2(d2)) || dot(d1, d2) <= 0) continue;
        list[i] = { from: s.from, to: t.to, dashed: s.dashed };
        list.splice(j, 1);
        changed = true;
      }
    }
  }
  return list.map((s) => (s.dashed ? s : { from: s.from, to: s.to }));
}

// ---------------------------------------------------------------------------
// Würfel: Drehungen, Kanten und Ecken im Netz

/** alle 24 Drehungen des Würfels (Matrizen mit Einträgen −1, 0, 1 und Determinante 1) */
export const ROTATIONS: number[][][] = (() => {
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const out: number[][][] = [];
  for (const p of perms) for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) {
    const m = [0, 1, 2].map((r) => [0, 0, 0].map((_, c) => (c === p[r] ? [sx, sy, sz][r] : 0)));
    const det = m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    if (det === 1) out.push(m);
  }
  return out;
})();
export const rotate = (m: number[][], v: V3): V3 => [0, 1, 2].map((r) => m[r][0] * v[0] + m[r][1] * v[1] + m[r][2] * v[2]) as V3;

export interface NetEdge { a: Pt; b: Pt; out: Pt; edge3: string }

/** Randkanten (2D, in Zellen-Einheiten) eines Würfelnetzes mit ihrer 3D-Kante und Zuordnung Netzpunkt → Würfelecke */
export function cubeNetGeometry(cells: Cell[]): { edges: NetEdge[]; vertex3: Map<string, string>; normals: V3[] } {
  const fold = foldNet(cellsToFaces(cells));
  const has = new Set(cells.map((c) => c.join(",")));
  const edges: NetEdge[] = [];
  const vertex3 = new Map<string, string>();
  const sides: { uv: [[number, number], [number, number]]; nb: Pt; out: Pt }[] = [
    { uv: [[0, 0], [1, 0]], nb: [0, -1], out: [0, -1] },
    { uv: [[1, 0], [1, 1]], nb: [1, 0], out: [1, 0] },
    { uv: [[0, 1], [1, 1]], nb: [0, 1], out: [0, 1] },
    { uv: [[0, 0], [0, 1]], nb: [-1, 0], out: [-1, 0] },
  ];
  cells.forEach(([cx, cy], i) => {
    for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) vertex3.set(`${cx + u},${cy + v}`, cubeCorner(fold.frames, i, u, v));
    for (const sd of sides) {
      if (has.has(`${cx + sd.nb[0]},${cy + sd.nb[1]}`)) continue;
      const [p, q] = sd.uv;
      const k1 = cubeCorner(fold.frames, i, p[0], p[1]), k2 = cubeCorner(fold.frames, i, q[0], q[1]);
      edges.push({ a: [cx + p[0], cy + p[1]], b: [cx + q[0], cy + q[1]], out: sd.out, edge3: [k1, k2].sort().join("|") });
    }
  });
  return { edges, vertex3, normals: fold.normals };
}

// ---------------------------------------------------------------------------
// Netze anderer Körper (für „Netz → Körper“)

const circlePts = (c: Pt, r: number, n = 24, from = 0, to = 2 * Math.PI): Pt[] => Array.from({ length: n + 1 }, (_, i) => rp([c[0] + r * Math.cos(from + ((to - from) * i) / n), c[1] + r * Math.sin(from + ((to - from) * i) / n)]));

export type OtherNet = "Würfel" | "Quader" | "dreiseitiges Prisma" | "sechsseitiges Prisma" | "quadratische Pyramide" | "dreiseitige Pyramide" | "Zylinder" | "Kegel";

export function otherNet(kind: OtherNet, rng: Rng): { items: FigureItem[]; w: number; h: number } {
  const P = (points: Pt[]): FigureItem => ({ k: "polygon", points: points.map(rp), fill: true });
  const items: FigureItem[] = [];
  const k = 0.9 + rng() * 0.3;
  switch (kind) {
    case "Würfel":
    case "Quader": {
      const a = kind === "Würfel" ? 2 : 3, b = 2, c = kind === "Würfel" ? 2 : 1.5;
      // Kreuznetz: Grundfläche a×b, Mantel nach oben/unten, Seiten links/rechts
      const x0 = c, y0 = c;
      items.push(P(rectPoly(x0, 0, a, c)), P(rectPoly(x0, y0, a, b)), P(rectPoly(x0, y0 + b, a, c)), P(rectPoly(x0, y0 + b + c, a, b)), P(rectPoly(0, y0, c, b)), P(rectPoly(x0 + a, y0, c, b)));
      return { items, w: 2 * c + a, h: 2 * (b + c) };
    }
    case "dreiseitiges Prisma": {
      const sd = 2 * k, L = 3.2 * k, ht = (sd * Math.sqrt(3)) / 2;
      for (let i = 0; i < 3; i++) items.push(P(rectPoly(i * sd, ht, sd, L)));
      items.push(P([[sd, ht], [2 * sd, ht], [1.5 * sd, 0]]), P([[sd, ht + L], [2 * sd, ht + L], [1.5 * sd, 2 * ht + L]]));
      return { items, w: 3 * sd, h: 2 * ht + L };
    }
    case "sechsseitiges Prisma": {
      const sd = 1.3 * k, L = 3 * k, hh = sd * Math.sqrt(3);
      for (let i = 0; i < 6; i++) items.push(P(rectPoly(i * sd, hh, sd, L)));
      const hex = (cy: number, up: boolean): Pt[] => {
        const cx = 2.5 * sd;
        const c: Pt = [cx, up ? cy - hh / 2 : cy + hh / 2];
        return Array.from({ length: 6 }, (_, i) => [c[0] + sd * Math.cos((Math.PI / 3) * i), c[1] + sd * Math.sin((Math.PI / 3) * i)] as Pt);
      };
      items.push(P(hex(hh, true)), P(hex(hh + L, false)));
      return { items, w: 6 * sd, h: 2 * hh + L };
    }
    case "quadratische Pyramide": {
      const sd = 2.2 * k, ht = 2 * k;
      const o: Pt = [ht, ht];
      items.push(P(rectPoly(o[0], o[1], sd, sd)));
      items.push(P([[o[0], o[1]], [o[0] + sd, o[1]], [o[0] + sd / 2, 0]]), P([[o[0] + sd, o[1]], [o[0] + sd, o[1] + sd], [2 * ht + sd, o[1] + sd / 2]]), P([[o[0], o[1] + sd], [o[0] + sd, o[1] + sd], [o[0] + sd / 2, 2 * ht + sd]]), P([[o[0], o[1]], [o[0], o[1] + sd], [0, o[1] + sd / 2]]));
      return { items, w: 2 * ht + sd, h: 2 * ht + sd };
    }
    case "dreiseitige Pyramide": {
      const sd = 2.6 * k, ht = (sd * Math.sqrt(3)) / 2;
      const A: Pt = [0, 2 * ht], B: Pt = [2 * sd, 2 * ht], C: Pt = [sd, 0];
      const mAB: Pt = [sd, 2 * ht], mBC: Pt = [1.5 * sd, ht], mCA: Pt = [0.5 * sd, ht];
      items.push(P([A, mAB, mCA]), P([mAB, B, mBC]), P([mCA, mBC, C]), P([mCA, mAB, mBC]));
      return { items, w: 2 * sd, h: 2 * ht };
    }
    case "Zylinder": {
      const r = 1 * k, H = 2.6 * k, W = 2 * Math.PI * r;
      items.push(P(rectPoly(0, 2 * r, W, H)), P(circlePts([W / 2, r], r, 24).slice(0, 24)), P(circlePts([W / 2, 3 * r + H], r, 24).slice(0, 24)));
      return { items, w: W, h: 4 * r + H };
    }
    case "Kegel": {
      const r = 1.1 * k, R = 3.2 * k, ang = (2 * Math.PI * r) / R;
      const apex: Pt = [R, 0];
      const arc = circlePts(apex, R, 20, Math.PI / 2 - ang / 2, Math.PI / 2 + ang / 2);
      items.push(P([apex, ...arc]), P(circlePts([R, R + r], r, 24).slice(0, 24)));
      return { items, w: 2 * R, h: R + 2 * r };
    }
  }
}

// ---------------------------------------------------------------------------
// Sonstiges

export const LOWER = ["a", "b", "c", "d", "e", "f", "g", "h"];
export const LINE_NAMES = ["f", "g", "h", "k", "p", "q", "s"];

/** n verschiedene Großbuchstaben (ohne O, I) in alphabetischer Reihenfolge */
export function pointNames(rng: Rng, n: number): string[] {
  const letters = "ABCDEFGHKLMNPQRST".split("");
  const start = randInt(rng, 0, letters.length - n);
  return letters.slice(start, start + n);
}

export { shuffle };

// ===========================================================================
// Fehlerarten für Kapitel 3 (Klasse 5, „Grundbegriffe der Geometrie“).
// Jede Fehlerart hat ein Stichwort (tag, fließt in den Lernstand), eine Regel, den nächsten Handgriff (next) und eine
// Zeile für den Lösungsweg (short). Welche Fehlerart zu welchem Schritt eines Blocks gehört, steht fest in der
// Tabelle GUIDES in k3-geometrie.ts – es wird nichts aus dem Aufgabentext geraten.
// (Regeln nennen keine Zahlen ab zehn, damit sie nie eine Lösung enthalten.)

export interface KindInfo {
  /** Stichwort, 1–3 Wörter */
  tag: string;
  /** Regel in einem Satz */
  rule: string;
  /** nächster Handgriff, ohne Ergebnis */
  next: string;
  /** Zeile im Lösungsweg nach dem 2. Versuch */
  short: string;
}

const kind = (tag: string, rule: string, next: string, short: string): KindInfo => ({ tag, rule, next, short });

export const KINDS: Record<string, KindInfo> = {
  // ---- Strecke, Strahl, Gerade ----
  "lin.enden": kind("Enden prüfen", "Ob eine Linie aufhört, siehst du an jedem Ende einzeln: Sie hört nur dort auf, wo sie wirklich nicht weitergezeichnet ist.", "Schau zuerst am einen Punkt und dann am anderen: Hört die Linie hier auf, oder geht sie darüber hinaus weiter?", "Hier werden die Enden einzeln geprüft."),
  "lin.art": kind("Linienart", "Eine Strecke hat zwei Endpunkte. Ein Strahl hat einen Anfangspunkt und geht auf der anderen Seite immer weiter. Eine Gerade hat keinen Endpunkt.", "Prüfe die beiden Enden der Linie nacheinander: Wo endet sie, und wo geht sie weiter?", "Hier wird die Linie nach ihren Enden benannt."),
  "lin.strahlname": kind("Name des Strahls", "Im Namen eines Strahls steht zuerst der Anfangspunkt und danach ein Punkt, der auf dem Strahl liegt.", "Suche den Punkt, an dem der Strahl aufhört. Er ist der Anfangspunkt und steht im Namen zuerst.", "Hier wird der Anfangspunkt gesucht."),
  "lin.strahlseite": kind("Seite des Strahls", "Ein Strahl geht vom Anfangspunkt aus nur in eine Richtung weiter. Punkte auf der anderen Seite liegen nicht auf ihm.", "Schau, in welche Richtung der Strahl vom Anfangspunkt aus weitergeht, und prüfe, auf welcher Seite jeder Punkt liegt.", "Hier wird geprüft, welche Punkte auf dem Strahl liegen."),

  // ---- Längen messen und abtragen ----
  "mess.ablesen": kind("Länge ablesen", "Beginnt die Strecke bei der 0, ist die Zahl am anderen Ende schon die Länge. Gezählt werden Abstände, nicht Striche.", "Lies die Zahl an dem Strich ab, an dem der Endpunkt liegt. Die langen Striche mit Zahl sind ganze Zentimeter.", "Hier wird die Länge am Lineal abgelesen."),
  "mess.einheit": kind("Einheit", "Zehn Millimeter sind ein Zentimeter. Die Zahlen am Lineal sind Zentimeter, die kleinen Striche dazwischen Millimeter.", "Lies die Einheit hinter dem Feld und rechne die Zahl bei Bedarf in diese Einheit um.", "Hier wird in die gefragte Einheit umgerechnet."),
  "mess.stelle": kind("Stelle ablesen", "Die Zahl links vom Punkt zählt ganze Zentimeter. Von dort zählst du die kleinen Striche, das sind Millimeter, bis zum Punkt.", "Suche die Zahl links vom Punkt, rechne sie in Millimeter um und zähle die kleinen Abstände bis zum Punkt dazu.", "Hier wird die Stelle des Punkts in Millimeter bestimmt."),
  "mess.differenz": kind("Ende minus Anfang", "Beginnt die Strecke nicht bei der 0, ist die Länge die Stelle des Endpunkts minus die Stelle des Anfangspunkts.", "Ziehe die Stelle des Anfangspunkts von der Stelle des Endpunkts ab.", "Hier wird Ende minus Anfang gerechnet."),
  "mess.abtragen": kind("Strecke abtragen", "Beim Zeichnen gehst du vom Anfangspunkt aus die gegebene Länge weiter. Dabei zählst du Abstände, nicht Zahlen.", "Lies die Stelle des Anfangspunkts ab. Stelle plus Länge ergibt die Stelle des Endpunkts.", "Hier wird die Stelle des Endpunkts berechnet."),
  "mess.start": kind("Anfang beachten", "Gemessen wird immer vom Anfangspunkt der Strecke aus und nicht von der 0.", "Suche zuerst die Stelle des Anfangspunkts am Lineal und trage die Länge von dort aus ab.", "Hier wird vom Anfangspunkt aus gemessen."),
  "mess.mm": kind("Millimeter vergessen", "Eine Länge besteht aus ganzen Zentimetern und den übrigen Millimetern. Beides wird abgetragen.", "Trage zuerst die ganzen Zentimeter ab und danach die übrigen Millimeter.", "Hier werden Zentimeter und Millimeter getrennt abgetragen."),

  // ---- parallel, senkrecht, Abstand ----
  "par.muster": kind("Kästchenmuster", "Parallele Geraden haben dasselbe Kästchenmuster. Senkrechte Geraden haben das gedrehte Muster: Die Zahlen sind vertauscht und eine Richtung ist umgedreht.", "Bestimme bei jeder Geraden das Kästchenmuster und vergleiche die Muster.", "Hier werden die Kästchenmuster verglichen."),
  "sen.winkel": kind("Rechter Winkel", "Senkrechte Geraden bilden an ihrem Schnittpunkt einen rechten Winkel. Nicht jede Kreuzung ist senkrecht.", "Prüfe an der Kreuzung, ob der Winkel ein rechter ist, zum Beispiel mit dem Kästchenmuster.", "Hier wird der rechte Winkel geprüft."),
  "sen.bedingungen": kind("Zwei Bedingungen", "Die gesuchte Gerade muss beide Bedingungen erfüllen: die richtige Richtung haben und durch den Punkt gehen.", "Prüfe zuerst die Richtung und danach, ob die Gerade durch den Punkt geht.", "Hier werden beide Bedingungen geprüft."),
  "sen.parallel": kind("Parallel verwechselt", "Parallele Geraden schneiden sich nie. Senkrechte Geraden schneiden sich im rechten Winkel.", "Frage dich: Haben die Geraden dieselbe Richtung, oder kreuzen sie sich im rechten Winkel?", "Hier wird parallel von senkrecht unterschieden."),
  "par.richtung": kind("Gleiche Richtung", "Parallele Geraden haben überall denselben Abstand und dasselbe Kästchenmuster.", "Vergleiche das Kästchenmuster jeder Geraden mit dem Muster von g.", "Hier wird die Richtung mit g verglichen."),
  "par.abstand": kind("Abstand zählen", "Der Abstand zu einer Geraden wird quer zu ihr gezählt, in Kästchen.", "Zähle von g aus quer zu g die Kästchen bis zur anderen Linie oder bis zum Punkt.", "Hier wird der Abstand in Kästchen gezählt."),
  "abst.kuerzeste": kind("Kürzester Weg", "Der Abstand ist die kürzeste Verbindung. Sie trifft die Gerade im rechten Winkel, jede schräge Verbindung ist länger.", "Suche die Strecke, die die Gerade im rechten Winkel trifft.", "Hier wird die kürzeste Verbindung gesucht."),
  "abst.zaehlen": kind("Kästchen zählen", "Den Abstand zählst du in Kästchen zwischen den Linien, nicht in Gitterlinien.", "Zähle die Kästchen zwischen den beiden Linien noch einmal, quer zu g.", "Hier werden die Kästchen zwischen den Linien gezählt."),
  "abst.umrechnen": kind("Kästchen in Millimeter", "Ein Kästchen ist fünf Millimeter breit. Länge in Millimeter = Anzahl der Kästchen mal fünf.", "Nimm die Anzahl der Kästchen mal fünf Millimeter und achte auf die Einheit hinter dem Feld.", "Hier werden Kästchen in Millimeter umgerechnet."),
  "abst.parallelen": kind("Punkte im gleichen Abstand", "Alle Punkte mit demselben Abstand von g liegen auf einer Parallelen zu g.", "Denk dir viele Punkte im gleichen Abstand von g und schau, auf welcher Linie sie alle liegen.", "Hier liegen die Punkte auf Parallelen zu g."),
  "abst.seiten": kind("Beide Seiten", "Punkte mit demselben Abstand von g gibt es auf beiden Seiten von g, auf jeder Seite auf einer Parallelen.", "Prüfe, auf welchen Seiten von g solche Punkte liegen.", "Hier werden beide Seiten von g betrachtet."),
  "lage.skizze": kind("Skizze anlegen", "Aus Angaben wie „senkrecht“ und „parallel“ folgerst du am besten mit einer Skizze: erst eine Gerade waagerecht, dann die anderen dazu.", "Zeichne die erste Gerade waagerecht und trage die Angaben der Reihe nach ein.", "Hier wird die Skizze gezeichnet."),
  "lage.zweisenkrechte": kind("Zwei Senkrechte", "Stehen zwei Geraden senkrecht auf derselben Geraden, haben sie dieselbe Richtung und sind parallel.", "Zeichne die dritte Gerade waagerecht und trage die beiden Senkrechten darauf ein.", "Hier wird gefolgert, wie zwei Senkrechte zueinander liegen."),
  "lage.kette": kind("Angaben verketten", "Bei jeder Angabe bleibt die Richtung gleich (parallel) oder dreht sich um einen rechten Winkel (senkrecht).", "Gehe die Angaben der Reihe nach durch und notiere bei jeder, ob die Richtung bleibt oder sich dreht.", "Hier werden die Angaben der Reihe nach verfolgt."),
  "lage.gegenbeispiel": kind("Gegenbeispiel suchen", "Eine Aussage mit „immer“ stimmt nur, wenn es kein einziges Gegenbeispiel gibt.", "Suche mit einer Skizze oder einem Gegenstand einen Fall, in dem die Angabe zutrifft, die Folgerung aber nicht.", "Hier wird ein Gegenbeispiel gesucht."),
  "lage.begruendung": kind("Begründung prüfen", "Eine Begründung muss selbst stimmen und genau zu den Angaben der Aussage passen.", "Prüfe jeden Satz an einer Skizze und frage, ob er die Aussage wirklich erklärt.", "Hier wird die passende Begründung gewählt."),

  // ---- Parallelverschiebung ----
  "vs.paar": kind("Punkt und Bildpunkt", "Gezählt wird von einem Punkt bis zu seinem Bildpunkt, nicht die Größe der Figur und nicht die Lücke zwischen den Figuren.", "Wähle einen Eckpunkt und zähle von ihm bis zu seinem Bildpunkt.", "Hier wird von einem Punkt zu seinem Bildpunkt gezählt."),
  "vs.zaehlen": kind("Kästchen zählen", "Bei einer Verschiebung zählst du Kästchen, nicht Gitterlinien, und zählst Schritt für Schritt.", "Zähle waagerecht und danach senkrecht Kästchen für Kästchen, am besten mit dem Finger.", "Hier werden die Kästchen der Verschiebung gezählt."),
  "vs.richtung": kind("Richtung der Verschiebung", "Der Verschiebungspfeil zeigt von einem Punkt der Figur zu seinem Bildpunkt.", "Lies ab, ob der Bildpunkt rechts oder links und oben oder unten vom Punkt liegt.", "Hier wird die Richtung des Pfeils bestimmt."),
  "vs.komponente": kind("Beide Richtungen", "Eine Verschiebung hat einen waagerechten und einen senkrechten Teil. Beide gehören zum Pfeil.", "Zähle waagerecht und senkrecht getrennt und trage beide Zahlen ein.", "Hier werden beide Richtungen getrennt gezählt."),
  "vs.laenge": kind("Verschiebelänge", "Jeder Punkt wandert um genau so viele Kästchen, wie der Pfeil angibt.", "Zähle die Kästchen für jede Richtung noch einmal am Pfeil und dann vom Punkt aus.", "Hier wird um die Kästchenzahl des Pfeils verschoben."),
  "vs.vertauscht": kind("Zahlen vertauscht", "Die erste Zahl des Pfeils gilt für waagerecht, die zweite für senkrecht.", "Prüfe, welche Zahl zur waagerechten und welche zur senkrechten Richtung gehört.", "Hier stehen waagerecht und senkrecht an ihrer Stelle."),
  "vs.zuordnung": kind("Bildpunkt zuordnen", "Bei einer Verschiebung wandert jeder Punkt um denselben Pfeil. Der Bildpunkt liegt nicht einfach beim nächsten Punkt.", "Bestimme an einem sicheren Paar den Pfeil und wende ihn auf jeden Punkt an.", "Hier werden alle Bildpunkte mit demselben Pfeil bestimmt."),
  "band.periode": kind("Bis zur nächsten Figur", "Die Verschiebung reicht von einer Ecke bis zur gleichen Ecke der nächsten gleichen Figur: Breite der Figur plus Lücke.", "Zähle von einer Ecke bis zur gleichen Ecke der nächsten Grundfigur.", "Hier wird bis zur nächsten gleichen Figur gezählt."),
  "band.grundfigur": kind("Grundfigur", "Die Grundfigur enthält alle Teile, die sich wiederholen, in derselben Lage und im richtigen Abstand, ohne Drehung und ohne Spiegelung.", "Vergleiche jede Figur mit dem Ornament: Sind alle Teile da, richtig herum und im richtigen Abstand?", "Hier wird die Grundfigur geprüft."),

  // ---- Vielecke und Vierecke ----
  "vier.ecken": kind("Ecken zählen", "Jede Ecke, an der die Linie abknickt, zählt genau einmal, auch eine Ecke, die nach innen zeigt.", "Fahre die Figur mit dem Finger einmal ab und hake jede Ecke im Kopf ab.", "Hier werden die Ecken gezählt."),
  "vier.vieleck": kind("Name des Vielecks", "Ein Vieleck heißt nach der Zahl seiner Ecken, zum Beispiel Dreieck, Viereck, Fünfeck, Sechseck, Siebeneck, Achteck.", "Zähle die Ecken und suche den Namen, der zu dieser Zahl passt.", "Hier steht der Name zur Zahl der Ecken."),
  "vier.teile": kind("Figuren zählen", "Zähle systematisch: erst die kleinsten Teile, dann Figuren aus zwei, drei und mehr zusammenhängenden Teilen, bis zur ganzen Figur.", "Zähle der Reihe nach Figuren aus einem Teil, aus zwei Teilen, aus drei Teilen und so weiter und zähle alles zusammen.", "Hier wird systematisch gezählt."),
  "vier.seiten-winkel": kind("Seiten und Winkel", "Prüfe zwei Dinge einzeln: Sind die Seiten gleich lang, und sind die Winkel rechte Winkel?", "Zähle die Kästchen jeder Seite und prüfe, ob an jeder Ecke ein rechter Winkel entsteht.", "Hier werden Seiten und Winkel geprüft."),
  "vier.genau": kind("Genaueste Bezeichnung", "Wähle die Vierecksart, deren Pflicht-Eigenschaften alle erfüllt sind und die am meisten aussagt. Ein Quadrat ist auch ein Rechteck, heißt aber am genauesten Quadrat.", "Prüfe die Pflicht-Eigenschaften der Reihe nach und wähle die Art, die alle erfüllt und am meisten sagt.", "Hier wird die genaueste Bezeichnung gesucht."),
  "vier.zuallgemein": kind("Zu allgemein", "Erfüllt ein Viereck die Eigenschaften einer genaueren Art, wählst du diese. Die allgemeinere Bezeichnung stimmt zwar, sagt aber weniger.", "Prüfe, ob das Viereck noch mehr Eigenschaften hat, zum Beispiel rechte Winkel oder vier gleich lange Seiten.", "Hier ist eine genauere Bezeichnung möglich."),
  "vier.fehlt": kind("Eigenschaft fehlt", "Eine Vierecksart gilt nur, wenn alle ihre Pflicht-Eigenschaften erfüllt sind.", "Prüfe an der Figur, ob die Pflicht-Eigenschaft der gewählten Art wirklich erfüllt ist.", "Hier wird die Pflicht-Eigenschaft geprüft."),
  "vier.lage": kind("Lage täuscht", "Die Lage einer Figur ändert ihre Art nicht. Prüfe Seiten und Winkel, nicht die Lage im Bild.", "Miss die Seiten und prüfe die Winkel, auch wenn die Figur schräg oder auf der Spitze steht.", "Hier zählen Seiten und Winkel, nicht die Lage."),
  "vier.pflicht": kind("Pflicht-Eigenschaften", "Eine Eigenschaft gilt für eine Art nur, wenn jedes Viereck dieser Art sie hat. Ein einziges Gegenbeispiel genügt zum Widerlegen.", "Stelle dir ein Viereck dieser Art vor, das die Eigenschaft nicht hat.", "Hier werden die Pflicht-Eigenschaften der Arten geprüft."),
  "vier.satz": kind("Satz für Satz", "Gesucht ist die Art, bei der jeder Satz immer gilt, nicht nur manchmal.", "Prüfe jeden Satz einzeln und streiche die Arten, bei denen er nicht immer gilt.", "Hier werden die Arten Satz für Satz gestrichen."),
  "vier.hierarchie": kind("Ober- und Unterart", "Jedes Viereck einer Art gehört auch zu einer anderen Art, wenn es alles hat, was diese Art mindestens haben muss.", "Vergleiche die Pflicht-Eigenschaften beider Arten und suche ein Viereck, das die eine Art hat, die andere aber nicht.", "Hier werden die Pflicht-Eigenschaften beider Arten verglichen."),
  "vier.begruendung": kind("Begründung prüfen", "Eine Begründung muss selbst stimmen und genau die beiden Arten vergleichen, um die es geht.", "Prüfe zuerst, ob der Satz stimmt, und dann, ob er die Frage beantwortet.", "Hier wird die passende Begründung gesucht."),
  "erg.gegenseite": kind("Gegenseite übertragen", "In Rechteck, Quadrat, Raute und Parallelogramm liegen gegenüberliegende Seiten parallel und sind gleich lang. Der Schritt einer Seite wird an der Gegenseite wiederholt.", "Bestimme den Schritt von einer Ecke zur Nachbarecke und gehe ihn von der gegenüberliegenden Ecke aus noch einmal.", "Hier wird der Schritt der Gegenseite übertragen."),
  "erg.falscheseite": kind("Falsche Seite übertragen", "Übertragen wird der Schritt der gegenüberliegenden Seite, nicht der einer Nachbarseite.", "Suche die Seite, die der fehlenden Seite gegenüberliegt, und übernimm ihren Schritt.", "Hier wird der Schritt der gegenüberliegenden Seite genommen."),
  "erg.reihenfolge": kind("Reihenfolge der Ecken", "Die Ecken eines Vierecks liegen der Reihe nach ringsherum: A, B, C, D.", "Gehe die Ecken der Reihe nach ab. Die gesuchte Ecke muss zwischen ihren beiden Nachbarn liegen.", "Hier liegen die Ecken der Reihe nach."),
  "erg.allgemein": kind("Eckpunkt setzen", "Die gesuchte Ecke ergibt sich aus den Eigenschaften der Vierecksart und aus den gegebenen Seiten, Kästchen für Kästchen.", "Zähle die Schritte der gegebenen Seite noch einmal nach und übertrage sie Richtung für Richtung.", "Hier wird der Eckpunkt aus den gegebenen Seiten bestimmt."),
  "erg.trapez": kind("Parallele Seite CD", "Bei einem Trapez mit AB parallel zu CD verläuft CD in derselben Richtung wie AB und hat die angegebene Länge.", "Gehe von C aus in die Richtung von AB und zähle die angegebene Zahl an Kästchen ab.", "Hier wird CD parallel zu AB abgetragen."),
  "erg.zaehlen": kind("Schritt verzählt", "Beim Übertragen eines Schritts zählst du jede Richtung einzeln, waagerecht und senkrecht.", "Zähle den Schritt der Seite noch einmal und übertrage ihn Richtung für Richtung.", "Hier wird der Schritt gezählt."),
  "erg.spiegel": kind("Spiegelpunkt", "Im Drachenviereck liegen B und D spiegelbildlich zur Linie AC: gleich weit von ihr entfernt, auf der anderen Seite.", "Zähle von der Ecke senkrecht zur Linie AC und gehe auf der anderen Seite genauso weit.", "Hier wird der Spiegelpunkt bestimmt."),
  "erg.drachen": kind("Drachen, kein Parallelogramm", "Im Drachenviereck sind nicht die gegenüberliegenden, sondern die benachbarten Seiten gleich lang.", "Prüfe, welche benachbarten Seiten gleich lang sein müssen.", "Hier sind die benachbarten Seiten gleich lang."),
  "diag.seite": kind("Diagonale oder Seite", "Eine Diagonale verbindet zwei Ecken, die nicht nebeneinanderliegen. Verbindet eine Strecke Nachbarecken, ist sie eine Seite.", "Prüfe bei jeder Strecke, ob ihre Endpunkte Nachbarecken sind.", "Hier werden Seiten und Diagonalen unterschieden."),
  "diag.eigenschaft": kind("Diagonalen-Eigenschaft", "Eine Eigenschaft der Diagonalen gilt für eine Art nur, wenn sie bei jedem Viereck dieser Art zutrifft.", "Zeichne die Diagonalen eines Vierecks dieser Art und prüfe die Eigenschaft mit den Kästchenmustern.", "Hier werden die Diagonalen der Arten verglichen."),
  "diag.ecke": kind("Diagonalen einer Ecke", "Von einer Ecke geht keine Diagonale zu ihr selbst und zu ihren zwei Nachbarecken.", "Streiche von allen Ecken die Ecke selbst und die zwei Nachbarn. Zu den übrigen gehen Diagonalen.", "Hier werden die Diagonalen von einer Ecke gezählt."),
  "diag.dreiecke": kind("Dreiecke zählen", "Die Diagonalen von einer Ecke zerlegen das Vieleck in Dreiecke: eins mehr als Diagonalen.", "Zähle die Diagonalen von einer Ecke und denke an das eine Dreieck mehr.", "Hier werden die Dreiecke gezählt."),
  "diag.eckenzahl": kind("Ecken statt Diagonalen", "Gezählt werden die Diagonalen, nicht die Ecken. Von einer Ecke gehen weniger Diagonalen aus, als das Vieleck Ecken hat.", "Streiche von den Ecken die Ecke selbst und ihre zwei Nachbarecken und zähle den Rest.", "Hier werden Diagonalen gezählt, nicht Ecken."),
  "diag.wachstum": kind("Kein gleichmäßiges Wachstum", "Die Zahl der Diagonalen wächst schneller als die Zahl der Ecken: Jede neue Ecke bringt mehrere neue Diagonalen dazu.", "Rechne für jede Eckenzahl einzeln und schließe nicht von einer Zeile auf die nächste.", "Hier wird für jede Eckenzahl neu gerechnet."),
  "diag.insgesamt": kind("Alle Diagonalen", "Jede Diagonale hat zwei Enden und wird beim Zählen von jeder Ecke aus einmal erfasst. Deshalb teilst du am Ende durch zwei.", "Rechne Ecken mal Diagonalen von einer Ecke und teile durch zwei.", "Hier wird durch zwei geteilt, weil jede Diagonale doppelt gezählt wurde."),

  // ---- Koordinatensystem ----
  "koord.ablesen": kind("Koordinaten ablesen", "Vom Ursprung aus zählst du erst nach rechts, das ist x, dann nach oben, das ist y. Gezählt werden Schritte, nicht Linien.", "Starte im Ursprung und zähle an jeder Achse die Schritte bis unter beziehungsweise neben den Punkt.", "Hier wird vom Ursprung aus gezählt."),
  "koord.vertauscht": kind("x und y vertauscht", "Die erste Zahl (x) sagt, wie weit nach rechts, die zweite (y), wie weit nach oben.", "Prüfe: Gehört diese Zahl zum Weg nach rechts oder zum Weg nach oben?", "Hier stehen x (rechts) und y (oben) an ihrer Stelle."),
  "koord.eintragen": kind("Vom Ursprung zählen", "Die erste Zahl sagt, wie viele Schritte du vom Ursprung nach rechts gehst, die zweite, wie viele du dann nach oben gehst.", "Starte im Ursprung und zähle die Schritte auf jeder Achse einzeln. Die Linie am Ursprung ist Schritt 0.", "Hier wird Schritt für Schritt vom Ursprung aus gezählt."),
  "koord.start": kind("Start bei null", "Am Ursprung steht die 0. Der erste Schritt führt von der 0 zur 1.", "Beginne nicht bei der 1, sondern bei der Linie durch den Ursprung.", "Hier beginnt das Zählen bei 0."),
  "koord.hoehe": kind("Höhe und Breite", "Höhen liest du an den y-Koordinaten ab, Breiten an den x-Koordinaten.", "Frage dich: Ist das eine Höhe (y) oder eine Breite (x), und welche Punkte gehören dazu?", "Hier werden Höhe und Breite aus den Koordinaten bestimmt."),
  "koord.schritte": kind("Schritte zählen", "Strecken misst du in Kästchen zwischen den Punkten, nicht in Gitterlinien.", "Zähle die Kästchen zwischen den beiden Punkten, ohne die Linie am Start mitzuzählen.", "Hier werden Kästchen gezählt, nicht Linien."),
  "koord.fehlerart": kind("Fehlerart erkennen", "Vergleiche die Koordinaten des eingetragenen Punkts mit denen des richtigen Punkts: Daran erkennst du die Art des Fehlers.", "Lies zuerst ab, wo der Punkt liegt, und schreibe ihn als (x|y). Vergleiche dann mit dem richtigen Punkt.", "Hier wird der Fehler benannt."),
  "koord.achse": kind("Achseneinteilung", "Auf jeder Achse muss der Abstand von Zahl zu Zahl gleich groß sein und keine Zahl darf fehlen.", "Prüfe auf beiden Achsen Zahl für Zahl den Abstand zur nächsten Zahl.", "Hier wird die Einteilung der Achsen geprüft."),
  "koord.achsenlaenge": kind("Achsenlänge", "Die x-Achse muss bis zur größten ersten Zahl reichen, die y-Achse bis zur größten zweiten Zahl. Nicht länger als nötig.", "Suche in allen Punkten die größte erste und die größte zweite Zahl.", "Hier wird die größte Koordinate gesucht."),
  "kv.regel": kind("Verschiebungsregel", "Bei einer Verschiebung ändert sich nur die Koordinate der Verschiebungsrichtung. Größer heißt dazuzählen, kleiner heißt abziehen.", "Lies in der Regel ab, welche Koordinate sich wie ändert, und rechne bei jedem Punkt einzeln.", "Hier wird die Regel auf jeden Punkt angewendet."),
  "kv.richtung": kind("Richtung aus Koordinaten", "Größere x-Koordinate heißt weiter rechts, kleinere weiter links. Größere y-Koordinate heißt weiter oben, kleinere weiter unten.", "Vergleiche die Koordinaten vorher und nachher: Welche wird größer, welche kleiner?", "Hier wird die Richtung an den Koordinaten abgelesen."),
  "kv.aenderung": kind("Änderung, nicht Wert", "Gefragt ist, um wie viel sich eine Koordinate ändert, nicht der neue Wert der Koordinate.", "Bilde die Differenz zwischen alter und neuer Koordinate.", "Hier wird die Änderung der Koordinate bestimmt."),
  "kp.linie": kind("Punktmenge", "Alle Punkte mit derselben x-Koordinate liegen auf einer senkrechten Linie, alle mit derselben y-Koordinate auf einer waagerechten Linie.", "Nimm zwei Beispielpunkte, die die Bedingung erfüllen, trage sie ein und schau, wie sie zueinander liegen.", "Hier werden Beispielpunkte gesucht."),
  "kp.mehr": kind("Nicht nur ein Punkt", "Die Bedingung legt nur eine Koordinate fest. Die andere ist frei, deshalb ergibt sich eine ganze Linie.", "Suche mehrere Punkte, die die Bedingung erfüllen, und schau, ob es nur einer ist.", "Hier ergibt sich eine ganze Linie."),
  "kp.achse": kind("Punkt auf der Achse", "Auf der x-Achse ist y = 0, auf der y-Achse ist x = 0.", "Schau bei jedem Punkt, ob die passende Koordinate 0 ist.", "Hier wird jeder Punkt geprüft."),
  "plan.finden": kind("Planquadrat", "Ein Planquadrat besteht aus dem Buchstaben der Spalte und der Zahl der Zeile: erst die Spalte, dann die Zeile.", "Gehe vom Ort senkrecht zum Buchstaben am Rand und waagerecht zur Zahl am Rand.", "Hier werden Spalte und Zeile abgelesen."),
  "plan.suchen": kind("Planquadrat suchen", "Der Buchstabe nennt die Spalte, die Zahl die Zeile. Suche den Ort dort, wo sich beide treffen.", "Suche zuerst die Spalte, gehe dann in dieser Spalte bis zur richtigen Zeile.", "Hier wird das Planquadrat Schritt für Schritt gesucht."),
  "plan.koord": kind("Planquadrat und Koordinaten", "Ein Planquadrat ist ein ganzes Feld, ein Punkt im Koordinatensystem eine genaue Stelle.", "Prüfe, ob die Aussage ein ganzes Feld oder eine genaue Stelle meint.", "Hier werden Planquadrat und Koordinaten unterschieden."),

  // ---- Körper ----
  "koerper.form": kind("Körperform erkennen", "Körper erkennst du an ihren Begrenzungsflächen: Ist eine Fläche gewölbt? Gibt es eine Spitze? Welche Form haben die ebenen Flächen?", "Frage dich der Reihe nach: gewölbte Fläche? Spitze? Form der ebenen Flächen?", "Hier werden die Flächen des Körpers beschrieben."),
  "koerper.flaechen": kind("Begrenzungsflächen", "Zu einem Körper gehören alle Begrenzungsflächen, auch die verdeckten hinten, links und unten.", "Gehe den Körper systematisch durch und denke an die Flächen, die du nicht siehst.", "Hier werden alle Flächen gezählt, auch die verdeckten."),
  "koerper.gewoelbt": kind("Gewölbte Fläche", "Auch eine gewölbte Fläche ist eine Fläche. Der Mantel eines Zylinders oder Kegels ist eine einzige Fläche.", "Zähle die ebenen Flächen und dazu jede zusammenhängende gewölbte Fläche einmal.", "Hier werden ebene und gewölbte Flächen getrennt gezählt."),
  "koerper.begriffe": kind("Ecke, Kante, Fläche", "Ecken sind Punkte, Kanten sind Linien zwischen zwei Flächen, Flächen sind die Begrenzungen des Körpers.", "Zähle Ecken, Kanten und Flächen getrennt und prüfe, was in welches Feld gehört.", "Hier werden Ecken, Kanten und Flächen einzeln gezählt."),
  "koerper.nursichtbar": kind("Nur Sichtbares", "Sichtbar sind die durchgezogenen Kanten und die Ecken, die man in der Zeichnung sieht. Verdeckte Kanten sind gestrichelt und zählen hier nicht.", "Zähle nur die durchgezogenen Kanten und die Ecken, die nicht verdeckt sind.", "Hier wird nur das Sichtbare gezählt."),
  "koerper.nurverdeckt": kind("Nur Verdecktes", "Verdeckt sind nur die gestrichelten Kanten und die Ecke, an der sie zusammenstoßen. Alles andere sieht man.", "Zähle nur die gestrichelten Kanten und die Ecke, an der sie sich treffen.", "Hier wird nur das Verdeckte gezählt."),
  "koerper.verdeckt": kind("Verdeckte Ecken", "Auch verdeckte Ecken und Kanten gehören zum Körper. Sie werden im Bild gestrichelt gezeichnet.", "Zähle die gestrichelten Kanten und die Ecken hinten mit.", "Hier werden auch die verdeckten Teile gezählt."),
  "koerper.zaehlen": kind("Ecken und Kanten zählen", "Zähle Ecken, Kanten und Flächen getrennt an Grundfläche, Deckfläche oder Spitze und den Seitenflächen.", "Gehe die Teile des Körpers der Reihe nach durch und zähle jede Sorte für sich.", "Hier werden Ecken, Kanten und Flächen einzeln gezählt."),
  "koerper.rund": kind("Runde Körper", "Eine Ecke ist ein Punkt, an dem Kanten zusammenstoßen. Eine Kante ist eine Linie, an der zwei Flächen zusammenstoßen. Wo das fehlt, gibt es keine.", "Suche Stellen, an denen zwei Flächen oder mehrere Kanten zusammenstoßen.", "Hier wird nach Kanten und Ecken gesucht."),
  "koerper.modell": kind("Kantenmodell", "Im Kantenmodell sind die Knetkugeln die Ecken und die Stäbchen die Kanten. Flächen braucht man dafür nicht.", "Zähle, wo Stäbchen aneinanderstoßen, und wie viele Kanten es gibt.", "Hier werden Ecken und Kanten des Modells gezählt."),
  "koerper.steckbrief": kind("Steckbrief vergleichen", "Ein Körper passt nur, wenn alle Angaben des Steckbriefs stimmen: Ecken, Kanten und Flächen.", "Vergleiche die Zahlen des Steckbriefs nacheinander mit den Zahlen jedes Körpers.", "Hier wird der Steckbrief mit den Körpern verglichen."),
  "koerper.aussage": kind("Aussage prüfen", "Eine Aussage trifft auf einen Körper nur zu, wenn seine Zahlen sie erfüllen.", "Prüfe den Körper Punkt für Punkt an der Aussage.", "Hier wird jeder Körper an der Aussage geprüft."),
  "koerper.gegenbeispiel": kind("Gegenbeispiel suchen", "Eine Aussage über „jeden“ Körper stimmt nur, wenn es kein einziges Gegenbeispiel gibt.", "Gehe die Grundkörper durch und suche einen, für den die Aussage nicht stimmt.", "Hier wird nach einem Gegenbeispiel gesucht."),
  "koerper.begruendung": kind("Begründung prüfen", "Eine Begründung muss selbst stimmen und zur Aussage passen. Ein Gegenbeispiel muss ein Körper sein, für den die Aussage nicht gilt.", "Prüfe jeden Satz an einem Körper, den du dir vorstellst.", "Hier wird die passende Begründung gewählt."),
  "koerper.zerlegen": kind("Grundkörper erkennen", "Einen zusammengesetzten Körper zerlegst du in Gedanken in einfache Grundkörper und erkennst jeden Teil an seinen Flächen.", "Zerlege den Körper von unten nach oben und benenne jeden Teil an seinen Flächen.", "Hier wird der Körper in Grundkörper zerlegt."),
  "koerper.teile": kind("Teile zählen", "Jeder Teil zählt einzeln, auch wenn dieselbe Art mehrmals vorkommt.", "Gehe von unten nach oben und zähle ein neues Teil, wo sich die Form ändert.", "Hier werden die Teile von unten nach oben gezählt."),
  "koerper.schnitt": kind("Schnittfläche", "Die Schnittfläche entsteht dort, wo das Messer den Körper durchschneidet. Ihre Form hängt vom Körper und von der Schnittrichtung ab.", "Stell dir vor, du schneidest den Körper durch und siehst auf die frische Fläche: Welche Form hat sie?", "Hier wird die Schnittfläche vorgestellt."),

  // ---- Netze ----
  "netz.wuerfel": kind("Würfelnetz prüfen", "Ein Würfelnetz besteht aus sechs Quadraten, die beim Falten jede Würfelseite genau einmal belegen.", "Wähle ein Quadrat als Boden und klappe die anderen in Gedanken hoch: Landet jedes auf einer anderen Seite?", "Hier wird gedanklich gefaltet."),
  "netz.viererblock": kind("Vier Quadrate im Block", "An einer Würfelecke stoßen nur drei Quadrate zusammen. Vier Quadrate im Block passen deshalb nicht um eine Ecke.", "Suche einen Block aus vier Quadraten und stell dir vor, wie er um eine Ecke klappen soll.", "Hier wird geprüft, ob Quadrate um eine Ecke passen."),
  "netz.reihe": kind("Lange Reihe", "Eine Reihe aus vier Quadraten reicht ringsherum um den Würfel. Ein fünftes Quadrat in der Reihe würde auf das erste fallen.", "Zähle, wie viele Quadrate in einer geraden Reihe liegen.", "Hier wird die Länge der Reihe geprüft."),
  "netz.ueberlappen": kind("Flächen übereinander", "Beim Falten muss jede Fläche auf einer anderen Seite landen. Zwei Flächen auf derselben Seite ergeben kein Netz.", "Wähle ein Quadrat als Boden und klappe die anderen hoch: Landen zwei auf derselben Seite?", "Hier wird gedanklich gefaltet."),
  "netz.quader": kind("Quadernetz prüfen", "Prüfe drei Dinge: sechs Rechtecke, passende Kantenlängen beim Falten und jede Fläche landet auf einer anderen Seite.", "Gehe die drei Prüfungen der Reihe nach für jede Figur durch.", "Hier wird jedes Netz in drei Schritten geprüft."),
  "netz.anzahl": kind("Anzahl der Flächen", "Ein Quadernetz besteht aus genau sechs Rechtecken: vorn, hinten, oben, unten, links, rechts.", "Zähle die Rechtecke in jeder Figur.", "Hier wird die Zahl der Flächen geprüft."),
  "netz.kanten": kind("Passende Kanten", "Beim Falten müssen die Kanten, die aufeinandertreffen, gleich lang sein. Gegenüberliegende Flächen sind gleich groß.", "Vergleiche die Kanten, die beim Falten aufeinandertreffen.", "Hier werden die Kantenlängen verglichen."),
  "netz.fehlerart": kind("Fehlerart zuordnen", "Ein Netz kann falsch sein, weil Flächen fehlen, Kanten nicht passen oder sich Flächen überdecken.", "Prüfe jede Figur auf Anzahl, Kantenlängen und Überdeckung.", "Hier wird jedem Netz sein Fehler zugeordnet."),
  "netz.masse": kind("Kantenlängen vergleichen", "Jede Kantenlänge des Quaders kommt im Netz als Seite von Rechtecken vor. Miss sie in Kästchen.", "Miss die Seiten der Rechtecke im Netz und suche den Quader mit denselben drei Längen.", "Hier werden Netz und Quader über die Kantenlängen zugeordnet."),
  "netz.koerper": kind("Netz und Körper", "Die Flächenformen im Netz verraten den Körper. Zähle sie und vergleiche mit den Begrenzungsflächen der Körper.", "Bestimme die Formen der Flächen im Netz und suche den Körper, der von genau diesen Flächen begrenzt wird.", "Hier werden Netze über ihre Flächenformen zugeordnet."),
  "netz.ergaenzen": kind("Fehlende Fläche", "Nach dem Ergänzen muss ein Netz entstehen, bei dem jede Fläche beim Falten auf einer anderen Seite landet.", "Klappe die ergänzte Fläche in Gedanken um: Landet sie auf einer noch freien Seite?", "Hier wird die ergänzte Fläche gedanklich gefaltet."),
  "netz.groesse": kind("Passende Fläche", "Die fehlende Fläche muss so groß sein wie ihr Gegenstück und beim Falten auf die freie Seite klappen.", "Suche die Fläche ohne Gegenstück und prüfe Größe und Lage der Kandidaten.", "Hier wird die fehlende Fläche gesucht."),
  "netz.kante": kind("Kanten beim Falten", "Zwei Kanten treffen beim Falten aufeinander, wenn sie an einer Innenecke des Netzes zusammenstoßen: Die Lücke schließt sich.", "Suche die Innenecke an der Kante und klappe die beiden Quadrate hoch.", "Hier wird gedanklich gefaltet."),
  "netz.ecke": kind("Würfelecken", "An jeder Würfelecke stoßen genau drei Quadrate und damit drei Netzpunkte zusammen.", "Klappe die Quadrate rund um den Punkt in Gedanken zusammen und schau, welche Punkte sich treffen.", "Hier werden die Punkte einer Würfelecke gesucht."),
  "netz.gegenueber": kind("Gegenüberliegende Flächen", "Gegenüberliegende Flächen haben im Netz nie eine gemeinsame Kante. In einer geraden Reihe aus drei Quadraten liegen das erste und das dritte gegenüber.", "Suche eine gerade Reihe aus drei Quadraten: Ihre Enden liegen einander gegenüber.", "Hier werden gegenüberliegende Flächen gesucht."),
  "netz.augen": kind("Augenzahlen", "Auf einem Spielwürfel ergeben gegenüberliegende Augenzahlen zusammen sieben, und jede Zahl kommt genau einmal vor.", "Suche die gegenüberliegende Fläche und ergänze ihre Zahl zu sieben.", "Hier wird die Zahl der Gegenfläche zu sieben ergänzt."),

  // ---- Schrägbild ----
  "sb.regeln": kind("Regeln des Schrägbilds", "Im Schrägbild bleibt die Vorderfläche in echter Form. Tiefenkanten verlaufen schräg und verkürzt, verdeckte Kanten sind gestrichelt.", "Unterscheide Vorderfläche, Tiefenkanten und verdeckte Kanten und prüfe, welche gemeint ist.", "Hier stehen die Regeln des Schrägbilds."),
  "sb.umrechnen": kind("Zentimeter und Kästchen", "Bei Breite und Höhe sind zwei Kästchen ein Zentimeter. Bei der Tiefe ist eine Kästchendiagonale ein Zentimeter.", "Rechne Breite und Höhe mal zwei und nimm die Zentimeterzahl der Tiefe für die Diagonalen.", "Hier werden Zentimeter und Kästchen umgerechnet."),
  "sb.ablesen": kind("Kästchen in Zentimeter", "Beim Ablesen teilst du die Kästchen von Breite und Höhe durch zwei, denn zwei Kästchen sind ein Zentimeter. Bei der Tiefe zählst du die Kästchendiagonalen, jede ist ein Zentimeter.", "Zähle die Kästchen und teile sie bei Breite und Höhe durch zwei. Zähle bei der Tiefe die Diagonalen.", "Hier werden Kästchen in Zentimeter umgerechnet."),
  "sb.wirklichkeit": kind("Bild und Wirklichkeit", "Im Schrägbild sind Längen der Tiefe und manche Winkel verändert. Was in der Zeichnung schräg aussieht, kann am Körper rechtwinklig sein.", "Vergleiche die Zeichnung mit dem echten Körper: Welche Kanten sind verkürzt, welche Winkel verändert?", "Hier wird die Zeichnung mit dem echten Körper verglichen."),
  "sb.pruefen": kind("Schrägbild prüfen", "Ein richtiges Schrägbild hat eine maßgetreue Vorderfläche, schräge und verkürzte Tiefenkanten und gestrichelte verdeckte Kanten.", "Prüfe jedes Bild der Reihe nach: Vorderfläche, Tiefenkanten und Strichart.", "Hier werden die Bilder Punkt für Punkt geprüft."),
  "sb.tiefe": kind("Tiefe verkürzt", "Nur die Tiefe wird verkürzt: eine Kästchendiagonale je Zentimeter. Die Vorderfläche bleibt maßgetreu.", "Zähle die Kästchendiagonalen der Kante nach hinten und vergleiche mit der Tiefe in Zentimetern.", "Hier wird die Tiefe geprüft."),
  "sb.strich": kind("Sichtbare und verdeckte Kanten", "Sichtbare Kanten werden durchgezogen, verdeckte Kanten gestrichelt gezeichnet.", "Stell dir vor, du schaust von vorn rechts oben auf den Körper: Welche Kanten verdeckt er?", "Hier werden verdeckte Kanten gestrichelt."),
  "sb.zaehlen": kind("Kästchen zählen", "Zähle an jeder Kante die Kästchen, bei der Tiefe die Kästchendiagonalen, und nicht die Gitterlinien.", "Zähle Kästchen für Kästchen an der Kante entlang und beginne beim Anfang mit null.", "Hier werden Kästchen und Diagonalen gezählt."),
  "sb.teilkoerper": kind("Ganzer Körper", "Bei zusammengesetzten Körpern misst du die Breite unten und addierst die Höhen aller Teile.", "Unterscheide, welche Maße zum unteren Quader und welche zum oberen gehören.", "Hier werden die Maße der Teile getrennt bestimmt."),
  "sb.hinten": kind("Hintere Punkte setzen", "Jeder hintere Punkt liegt so viele Kästchendiagonalen hinter dem vorderen, wie die Tiefe in Zentimetern angibt: gleich weit nach rechts wie nach oben.", "Gehe vom vorderen Punkt aus ebenso viele Kästchen nach rechts wie nach oben.", "Hier werden die hinteren Punkte gesetzt."),
  "sb.verdeckt": kind("Verdeckte Kanten", "Verdeckt sind die drei Kanten, die an der Ecke hinten links unten zusammenstoßen.", "Frage bei jeder Kante: Siehst du sie von vorn rechts oben, oder verdeckt der Körper sie?", "Hier werden die verdeckten Kanten bestimmt."),
  "sb.netz": kind("Würfel aus dem Netz", "Im Schrägbild sieht man drei Flächen, die an einer Ecke zusammenstoßen, nie zwei gegenüberliegende. Ihre Reihenfolge rund um die Ecke bleibt beim Falten erhalten.", "Suche im Netz die gegenüberliegenden Flächen und prüfe die Reihenfolge der drei sichtbaren Flächen um die Ecke.", "Hier wird das Netz gedanklich gefaltet."),
  "sb.ansicht": kind("Ansichten unterscheiden", "Von vorn, von oben und von rechts sieht derselbe Körper verschieden aus. Zähle jeweils die Kästchen, die man von dort sieht.", "Stell dich in Gedanken auf die gefragte Seite und zähle die Kästchen, die du siehst.", "Hier wird die gefragte Ansicht bestimmt."),
  "sb.wuerfel": kind("Würfel zählen", "Zähle Stockwerk für Stockwerk und hake jeden Würfel ab, auch die, die hinten oder unter anderen stehen.", "Zähle erst die unterste Schicht, dann die Schichten darüber.", "Hier wird Stockwerk für Stockwerk gezählt."),
};
