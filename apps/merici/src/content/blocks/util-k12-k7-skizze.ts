// Jahrgang 12/13 · Kapitel 7.1/7.2/7.3 (Abstände): Raumskizzen für Aufgabe und Lösungsweg (Phase 2, Paket P12a).
// Baut auf den Skizzen aus Kapitel 5/6 auf (r3dFig: drehbar, ohne Zahlen, nicht entartet). Bilder in der Aufgabe zählen
// nicht zum Fingerabdruck (keyless). Lotfußpunkte, Abstände und Schnittpunkte stehen nur in Lösungsweg-Bildern.
// Kein Zufall: Die Bilder verbrauchen keine Zufallszahlen (Aufgaben und Fingerabdruck bleiben gleich).

import type { Content, Solid3Color } from "../types";
import { keyless } from "@schule/luecken/src/content/helpers";
import { Wfig } from "./util-k12-k5s";
import { r3dFig, type LineSpec, type R3dSpec } from "./util-k12-k5r3d";
import { spaceClean } from "./util-k12-k5s";
import { spaceOk } from "./util-k12-k5";
import { coord3Axes, project3 } from "@schule/luecken/src/ui/content/coord3Layout";
import type { Coord3Content } from "../types";
import { squareAt } from "./util-k12-k6-skizze";
import { solid3Lint } from "@schule/luecken/src/content/solid3";
import { projFromView } from "@schule/luecken/src/content/solid3proj";

export type P3 = [number, number, number];
const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a: readonly number[], b: readonly number[]): P3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: readonly number[], b: readonly number[]): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: readonly number[], k: number): P3 => [a[0] * k, a[1] * k, a[2] * k];
const len = (a: readonly number[]) => Math.hypot(a[0], a[1], a[2]);
const r3 = (p: readonly number[]): P3 => p.map((x) => Math.round(x * 1000) / 1000) as P3;

/** Bild für die Aufgabe: [Bild] (zählt nicht zum Fingerabdruck) oder leer, wenn es kein sauberes Schrägbild gibt */
export const taskFig = (f: Content | null | undefined): Content[] => (f ? [keyless(f)] : []);
/** Bild für die Aufgabe mit kurzer Bildunterschrift (z. B. „Höhen nicht maßstäblich“); beides zählt nicht zum Fingerabdruck */
export const taskFigNote = (f: Content | null | undefined, note: string): Content[] => (f ? [keyless(f), keyless<Content>({ t: "text", parts: [note] })] : []);
/** Lösungsweg-Zeile mit Bild (leer ohne sauberes Bild) */
export const workedFig = (title: string, text: string, f: Content | null | undefined) => (f ? [Wfig(title, text, f)] : []);
/** Skizze aus Punkten, Geraden, Strecken, Ebenenstücken (drehbar, ohne Zahlen); fit für große Sachmaße (in m) */
export function fig(o: R3dSpec, fit?: number): Content | null {
  const f = r3dFig(o, fit ? { fit } : {});
  if (f) return unmislead(f);
  return solidOf(o);
}

type XY = [number, number];
const AXES: P3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** Sinus des Winkels zwischen zwei Richtungen (2D oder 3D) */
const sin2 = (a: XY, b: XY) => { const la = Math.hypot(a[0], a[1]), lb = Math.hypot(b[0], b[1]); return la < 1e-9 || lb < 1e-9 ? 0 : Math.abs(a[0] * b[1] - a[1] * b[0]) / (la * lb); };
const sin3 = (a: readonly number[], b: readonly number[]) => { const c: P3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = len(a) * len(b); return l < 1e-9 ? 0 : len(c) / l; };
/**
 * Schrägbild täuscht (alle Bildwinkel sind korrekt, aber manche legen Falsches nahe): eine schräge Gerade/Strecke erscheint
 * parallel zu einer Achse, ein Punkt abseits der Achsen sitzt im Bild auf einer Achse, parallele Geraden fallen fast zusammen.
 */
export function misleading(c: Coord3Content): number {
  const pr = (p: readonly number[]): XY => project3(p, c.depth, c.angle);
  const dir = (d: readonly number[]): XY => { const a = pr([0, 0, 0]), b = pr(d); return [b[0] - a[0], b[1] - a[1]]; };
  const dirs: { p: readonly number[]; u: readonly number[] }[] = [
    ...(c.lines ?? []).map((l) => ({ p: l.p, u: l.u })),
    ...(c.segments ?? []).map((s) => ({ p: s.from, u: sub(s.to, s.from) })),
  ];
  // Strafpunkte: je mehr und je deutlicher die Täuschungen, desto größer (0 = keine)
  let bad = 0;
  for (const { u } of dirs) {
    if (len(u) < 1e-9) continue;
    for (const e of AXES) if (sin3(u, e) > 0.2) bad += Math.max(0, 0.22 - sin2(dir(u), dir(e))) * 4;
  }
  // Strecken (Lote, Abstände) stark verkürzt: im Bild kaum zu sehen
  for (const sg of c.segments ?? []) {
    const L3 = len(sub(sg.to, sg.from));
    if (L3 < 0.5) continue;
    const d2 = dir(sub(sg.to, sg.from));
    bad += Math.max(0, 0.5 - Math.hypot(d2[0], d2[1]) / L3) * 4;
  }
  for (const pt of c.points ?? []) {
    const q = pr(pt.at);
    for (const e of AXES) {
      const off3 = len(sub(pt.at, mul(e, dot(pt.at, e))));
      if (off3 < 0.6) continue;
      const a = dir(e), la = Math.hypot(a[0], a[1]);
      bad += Math.max(0, 0.7 - Math.abs(q[0] * a[1] - q[1] * a[0]) / la) * 3;
    }
  }
  // gezeichnete Stücke (Achsen, Geraden, Strecken): kreuzen sie sich im Bild, ohne sich im Raum zu treffen, sieht es nach
  // einem Schnittpunkt aus (z. B. windschiefe Geraden, eine Gerade „schneidet“ eine Achse)
  const { pos, neg } = coord3Axes(c);
  const pieces: { a: P3; b: P3; axis?: boolean }[] = [
    ...AXES.map((e, k) => ({ a: mul(e, -neg[k]), b: mul(e, pos[k] + 0.7), axis: true })),
    ...(c.lines ?? []).map((l) => { const [r0, r1] = l.range ?? [-1, 1]; return { a: add(l.p, mul(l.u, r0)), b: add(l.p, mul(l.u, r1)) }; }),
    ...(c.segments ?? []).map((s) => ({ a: [...s.from] as P3, b: [...s.to] as P3 })),
  ];
  for (let i = 0; i < pieces.length; i++) for (let j = i + 1; j < pieces.length; j++) {
    const A = pieces[i], B = pieces[j];
    if (A.axis && B.axis) continue;
    const p1 = pr(A.a), p2 = pr(A.b), q1 = pr(B.a), q2 = pr(B.b);
    const d1: XY = [p2[0] - p1[0], p2[1] - p1[1]], d2: XY = [q2[0] - q1[0], q2[1] - q1[1]];
    const den = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(den) < 1e-9) continue;
    const wx = q1[0] - p1[0], wy = q1[1] - p1[1];
    const s = (wx * d2[1] - wy * d2[0]) / den, t = (wx * d1[1] - wy * d1[0]) / den;
    // Enden einer Geraden/Strecke auf einer Achse zählen mit (sieht wie ein Treffpunkt aus), Enden einer Achse nicht
    const okS = A.axis ? s > 0.02 && s < 0.98 : s > -0.04 && s < 1.04, okT = B.axis ? t > 0.02 && t < 0.98 : t > -0.04 && t < 1.04;
    if (!okS || !okT) continue;
    const gap = len(sub(add(A.a, mul(sub(A.b, A.a), s)), add(B.a, mul(sub(B.b, B.a), t))));
    if (gap > 0.5) bad += A.axis || B.axis ? 1.6 : 2;
  }
  // Gerade läuft im Bild über ein Ebenenstück, liegt aber weder in ihm noch stößt sie dort hindurch
  for (const pl of c.planes ?? []) {
    const P0 = pl.points ? pl.points : [pl.p, add(pl.p, pl.u), add(pl.p, add(pl.u, pl.v)), add(pl.p, pl.v)];
    if (P0.length < 3) continue;
    const n = (() => { const u = sub(P0[1], P0[0]), v = sub(P0[P0.length - 1], P0[0]); return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as P3; })();
    const poly = P0.map(pr);
    const inside = (q: XY) => { let w = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > q[1]) !== (yj > q[1]) && q[0] < ((xj - xi) * (q[1] - yi)) / (yj - yi) + xi) w = !w; } return w; };
    for (const l of c.lines ?? []) {
      const [r0, r1] = l.range ?? [-1, 1];
      const inPlane = Math.abs(dot(n, l.u)) < 1e-6 * len(n) * len(l.u) && Math.abs(dot(n, sub(l.p, P0[0]))) < 1e-6 * len(n);
      if (inPlane || Math.abs(dot(n, l.u)) > 1e-6 * len(n) * len(l.u)) continue; // in E oder durchstoßend: richtig
      let over = 0;
      for (let k = 1; k < 20; k++) if (inside(pr(add(l.p, mul(l.u, r0 + ((r1 - r0) * k) / 20))))) over++;
      bad += (over / 19) * 1.5;
    }
  }
  const ls = c.lines ?? [];
  for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) {
    const g = ls[i], h = ls[j];
    if (sin3(g.u, h.u) > 1e-6) continue;
    const w = sub(h.p, g.p), D = len(sub(w, mul(g.u, dot(w, g.u) / dot(g.u, g.u))));
    if (D < 0.3) continue;
    const a = dir(g.u), W2 = dir(w), la = Math.hypot(a[0], a[1]);
    if (la < 1e-9) continue;
    bad += Math.max(0, 0.35 - Math.abs(W2[0] * a[1] - W2[1] * a[0]) / la / D) * 6;
  }
  return bad;
}
const ALT = [30, 60, 35, 55, 25, 65, 20, 70, 40, 50, 15, 75];
/** Ebenenstücke im Bild nicht von der Kante gesehen */
function planesSeen(c: Coord3Content): boolean {
  for (const pl of c.planes ?? []) {
    const pts = pl.points ? pl.points : [pl.p, add(pl.p, pl.u), add(pl.p, pl.v)];
    if (pts.length < 3) continue;
    const [a, b, d] = [pts[0], pts[1], pts[pts.length - 1]].map((p) => project3(p, c.depth, c.angle));
    if (sin2([b[0] - a[0], b[1] - a[1]], [d[0] - a[0], d[1] - a[1]]) < 0.35) return false;
  }
  return true;
}
/** Schrägbild, in dem das Vieleck poly (z. B. ein Trapez) möglichst breit erscheint (größte Bildfläche im Verhältnis) – andere Bildwinkel der x₁-Achse */
export function widest(f: Content | null, poly: readonly (readonly number[])[]): Content | null {
  if (!f || f.t !== "coord3") return f;
  const area = (c: Coord3Content) => { const q = poly.map((p) => project3(p, c.depth, c.angle)); let a = 0; for (let i = 0; i < q.length; i++) { const [x1, y1] = q[i], [x2, y2] = q[(i + 1) % q.length]; a += x1 * y2 - x2 * y1; } return Math.abs(a) / 2; };
  let best = f, ba = area(f);
  for (const angle of ALT) {
    const g = { ...f, angle };
    const a = area(g);
    if (a > ba * 1.15 && misleading(g) <= misleading(f) + 1e-9 && spaceOk(g) && spaceClean(g) && planesSeen(g)) { best = g; ba = a; }
  }
  return best;
}
/** täuschendes Schrägbild: den Bildwinkel der x₁-Achse wählen, der am wenigsten täuscht (sonst bleibt das Bild, wie es ist) */
export function unmislead(f: Coord3Content): Coord3Content {
  let best = f, bs = misleading(f);
  for (const angle of ALT) {
    if (bs < 1e-9) break;
    const g = { ...f, angle };
    const sc = misleading(g);
    if (sc < bs - 0.02 && spaceOk(g) && spaceClean(g) && planesSeen(g)) { best = g; bs = sc; }
  }
  return best;
}
/**
 * Ersatz, wenn das Schrägbild entartet (z. B. Ebenenstück von der Kante gesehen): dieselbe Szene als drehbarer Körper-Baustein
 * (solid3d, eigene Startansicht, Achsen ohne Zahlen) – nur ohne sich überdeckende Beschriftungen, sonst null.
 */
function solidOf(o: R3dSpec, zoom?: { view: { az: number; el: number } }): Content | null {
  const node: Content = {
    t: "solid3d", axes: !zoom, numbers: false, rotatable: true, ...(zoom ? { view: zoom.view } : {}),
    ...(o.points ? { points: o.points } : {}),
    ...(o.segments ? { segments: o.segments } : {}),
    ...(o.vectors ? { vectors: o.vectors } : {}),
    ...(o.planes ? { planes: o.planes } : {}),
    ...(o.rights ? { rights: o.rights } : {}),
    ...(o.angles ? { angles: o.angles } : {}),
    ...(o.lines ? { lines: o.lines.map((l) => { const lo = Math.min(...l.ts), hi = Math.max(...l.ts), ext = 0.8 / (len(l.u) || 1); return { p: l.p, u: l.u, range: [lo - ext, hi + ext] as [number, number], ...(l.label ? { label: l.label } : {}), ...(l.color ? { color: l.color } : {}), ...(l.dashed ? { dashed: true } : {}), ...(l.arrow ? { arrow: true } : {}) }; }) } : {}),
  };
  return solid3Lint(node).length ? null : node;
}

/** Startansicht (solid3d) mit Blickrichtung möglichst entlang dir (von oben, el 12°–70°) */
export function viewAlong(dir: readonly number[]): { az: number; el: number } {
  let v = mul(dir, 1 / (len(dir) || 1));
  if (v[2] < 0) v = mul(v, -1);
  const el = Math.min(70, Math.max(12, (Math.asin(Math.min(1, v[2])) * 180) / Math.PI));
  const az = (Math.atan2(v[0], -v[1]) * 180) / Math.PI;
  return { az: Math.round(az), el: Math.round(el) };
}
/**
 * Ausschnitt ohne Achsen (solid3d, drehbar): für Lösungsweg-Bilder, in denen ein kurzes Lot zwischen weit vom Ursprung
 * entfernten Objekten sonst nur wenige Pixel lang wäre. Blickrichtung view (siehe viewAlong).
 */
export function zoomFig(o: R3dSpec, view?: { az: number; el: number }): Content | null {
  return solidOf(o, { view: view ?? bestView(o) });
}
/**
 * Startansicht für einen Ausschnitt: Strecken (Lote) kaum verkürzt und quer zu den Geraden, Ebenenstücke flächig,
 * Geraden kreuzen sich im Bild nicht scheinbar und laufen nicht über Ebenenstücke, in denen sie nicht liegen.
 */
export function bestView(o: R3dSpec, front?: readonly number[]): { az: number; el: number } {
  const lines = (o.lines ?? []).map((l) => { const ext = 0.8 / (len(l.u) || 1), lo = Math.min(...l.ts) - ext, hi = Math.max(...l.ts) + ext; return { a: add(l.p, mul(l.u, lo)), b: add(l.p, mul(l.u, hi)), u: l.u }; });
  const segs = (o.segments ?? []).map((s) => ({ a: s.from, b: s.to }));
  const planes = (o.planes ?? []).map((pl) => (pl.points ? pl.points : [pl.p, add(pl.p, pl.u), add(pl.p, add(pl.u, pl.v)), add(pl.p, pl.v)]));
  let best = { az: 30, el: 25 }, bs = Infinity;
  for (let el = 10; el <= 70; el += 10) for (let az = 0; az < 360; az += 10) {
    const pr = projFromView({ az, el });
    const P = (p: readonly number[]): XY => [dot(pr.R, p), dot(pr.U, p)];
    const D = (u: readonly number[]): XY => [dot(pr.R, u), dot(pr.U, u)];
    let bad = 0;
    for (const sg of segs) {
      const L = len(sub(sg.b, sg.a)); if (L < 1e-6) continue;
      const d2 = D(sub(sg.b, sg.a));
      bad += Math.max(0, 0.85 - Math.hypot(d2[0], d2[1]) / L) * 6;
      for (const l of lines) bad += Math.max(0, 0.6 - sin2(d2, D(l.u))) * 4;
    }
    for (const pts of planes) {
      const n = (() => { const u = sub(pts[1], pts[0]), v = sub(pts[pts.length - 1], pts[0]); return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; })();
      bad += Math.max(0, 0.55 - Math.abs(dot(pr.V, n)) / (len(n) || 1)) * 10;
      const poly = pts.map(P);
      const inside = (q: XY) => { let w = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > q[1]) !== (yj > q[1]) && q[0] < ((xj - xi) * (q[1] - yi)) / (yj - yi) + xi) w = !w; } return w; };
      const diam = Math.max(...poly.flatMap((p) => poly.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))));
      for (const l of lines) {
        if (Math.abs(dot(n, sub(l.a, pts[0]))) < 1e-6 * len(n) && Math.abs(dot(n, l.u)) < 1e-6 * len(n) * len(l.u)) continue;
        let over = 0;
        for (let k = 1; k < 20; k++) if (inside(P(add(l.a, mul(sub(l.b, l.a), k / 20))))) over++;
        bad += (over / 19) * 2;
        // Gerade parallel zur Ebene (nicht in ihr): im Bild mit deutlichem Abstand zum Ebenenstück, sonst wirkt sie, als
        // stiege sie aus der Ebene auf oder träfe eine Gerade darin
        if (Math.abs(dot(n, l.u)) < 1e-6 * len(n) * len(l.u)) {
          const A2 = P(l.a), B2 = P(l.b);
          const dPS = (q: XY, a: XY, b: XY) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; const t = L2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2)); return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); };
          let gap = Infinity;
          for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; gap = Math.min(gap, dPS(a, A2, B2), dPS(b, A2, B2), dPS(A2, a, b), dPS(B2, a, b)); }
          if (over > 0) gap = 0;
          const m = 0.12 * diam;
          bad += Math.max(0, m - gap) / (m || 1) * 3;
        }
      }
    }
    for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
      const A = lines[i], B = lines[j];
      const p1 = P(A.a), p2 = P(A.b), q1 = P(B.a), q2 = P(B.b);
      const d1: XY = [p2[0] - p1[0], p2[1] - p1[1]], d2: XY = [q2[0] - q1[0], q2[1] - q1[1]];
      const den = d1[0] * d2[1] - d1[1] * d2[0];
      // nicht parallele Geraden sollen im Bild nicht parallel wirken
      bad += Math.max(0, 0.35 - sin2(d1, d2)) * (sin3(A.u, B.u) > 1e-6 ? 8 : 2);
      if (Math.abs(den) < 1e-9) continue;
      const wx = q1[0] - p1[0], wy = q1[1] - p1[1];
      const s = (wx * d2[1] - wy * d2[0]) / den, t = (wx * d1[1] - wy * d1[0]) / den;
      const gap3 = (ss: number, tt: number) => len(sub(add(A.a, mul(sub(A.b, A.a), ss)), add(B.a, mul(sub(B.b, B.a), tt))));
      if (s > 0 && s < 1 && t > 0 && t < 1 && gap3(s, t) > 0.3) bad += 3;
      // Ende eines Stücks dicht am anderen (ohne Treffpunkt im Raum): sieht aus, als stieße es an
      else if (s > -0.15 && s < 1.15 && t > -0.15 && t < 1.15 && gap3(Math.max(0, Math.min(1, s)), Math.max(0, Math.min(1, t))) > 0.3) bad += 2;
    }
    // Geradenstücke kaum verkürzt (sonst wirken sie wie kurze Striche)
    for (const l of lines) { const L = len(sub(l.b, l.a)); if (L > 1e-6) { const d2 = D(sub(l.b, l.a)); bad += Math.max(0, 0.6 - Math.hypot(d2[0], d2[1]) / L) * 3; } }
    // front: diese Richtung zeigt zum Betrachter (z. B. von der Ebene zum Punkt R: R liegt vor dem Ebenenstück)
    if (front && dot(pr.V, front) / (len(front) || 1) < 0.15) bad += 3;
    // leicht bevorzugt: Blick schräg von oben
    bad += Math.abs(el - 30) / 300;
    if (bad < bs - 1e-9) { bs = bad; best = { az, el }; }
  }
  return best;
}

/** Lotfußpunkt von R auf die Ebene n · x = d */
export const footOnPlane = (R: readonly number[], n: readonly number[], d: number): P3 => add(R, mul(n, (d - dot(n, R)) / dot(n, n)));
/** Lotfußpunkt von R auf die Gerade p + t·u und sein Parameter */
export function footOnLine(R: readonly number[], p: readonly number[], u: readonly number[]): { F: P3; t: number } {
  const t = dot(sub(R, p), u) / dot(u, u);
  return { F: add(p, mul(u, t)), t };
}
/** quadratisches Ebenenstück mit Mitte c (Ebene mit Normalenvektor n), halbe Seitenlänge h */
export const square = (c: readonly number[], n: readonly number[], h: number, label?: string, color: Solid3Color = "accent") => squareAt(c, n, h, { ...(label ? { label } : {}), color });
/** halbe Seitenlänge eines Ebenenstücks, das alle Punkte (Abstand von der Mitte c, in der Ebene gemessen) mit Rand enthält */
export function halfFor(c: readonly number[], n: readonly number[], pts: readonly (readonly number[])[], min = 2): number {
  const nn = dot(n, n);
  let m = 0;
  for (const p of pts) { const w = sub(p, c); const inPl = sub(w, mul(n, dot(w, n) / nn)); m = Math.max(m, len(inPl)); }
  return Math.max(min, Math.ceil(m + 1));
}

/** rechter Winkel am Punkt at zwischen den Richtungen zu a und zu at + dir */
export const rightAt = (at: readonly number[], a: readonly number[], dir: readonly number[]) => ({ at: r3(at), a: r3(a), b: r3(add(at, dir)) });

/**
 * Punkt R und Ebene E: n · x = d. Ebenenstück um den Lotfußpunkt; mit foot (nur Lösungsweg!): Lotfußpunkt F, Lot RF und
 * rechter Winkel. extra: weitere Punkte (z. B. Spurpunkte) mit Strecken von R aus (Vergleichsstrecken).
 */
export function pointPlaneFig(R: readonly number[], E: { n: readonly number[]; d: number }, o: { rName?: string; eName?: string; foot?: string; dist?: string; extra?: { at: P3; label?: string }[]; more?: P3[]; traces?: boolean; zoom?: boolean } = {}) {
  const F = footOnPlane(R, E.n, E.d);
  const h = halfFor(F, E.n, [R, ...(o.extra ?? []).map((x) => x.at), ...(o.more ?? [])], Math.max(2, Math.ceil(len(sub(R, F)) * 0.8)));
  // traces: Spurdreieck (Schnitt mit den Koordinatenachsen), wenn alle Achsenabschnitte positiv und nicht zu groß sind und
  // F darin liegt – zeigt ehrlich, dass E nicht durch den Ursprung geht (ein Quadrat um F kann den Ursprung im Bild überdecken)
  const cut = E.n.map((x) => (Math.abs(x) < 1e-9 ? Infinity : E.d / x));
  const tri = o.traces && cut.every((c) => c > 0 && c <= 16) && F.every((x) => x >= -1e-9)
    ? { points: cut.map((c, i) => r3(mul(AXES[i], c))), label: o.eName ?? "E", color: "accent" as const } : null;
  // im Ausschnitt (zoom) ein kleineres Stück: das Lot bleibt im Verhältnis lang
  const pl = tri ?? square(F, E.n, o.zoom && !o.extra?.length && !o.more?.length ? Math.max(1.5, Math.min(h, Math.ceil(len(sub(R, F)) * 1.2))) : h, o.eName ?? "E");
  const any = pl.points![0];
  const spec: R3dSpec = {
    planes: [pl],
    points: [{ at: [...R] as P3, label: o.rName ?? "R" }, ...(o.foot ? [{ at: r3(F), label: o.foot, color: "g3" as const }] : []), ...(o.extra ?? [])],
    segments: [
      ...(o.foot ? [{ from: [...R] as P3, to: r3(F), color: "coral" as const, ...(o.dist ? { label: o.dist } : {}) }] : []),
      ...(o.extra ?? []).map((x) => ({ from: [...R] as P3, to: x.at, dashed: true, color: "muted" as const })),
    ],
    ...(o.foot ? { rights: [rightAt(F, R, sub(any, F))] } : {}),
  };
  // zoom: Ausschnitt ohne Achsen, Blick quer zum Lot (Lot kaum verkürzt, Ebenenstück noch flächig)
  if (o.zoom && len(sub(R, F)) > 1e-6) {
    const z = zoomFig(spec, bestView({ ...spec, segments: [{ from: [...R] as P3, to: r3(F) }] }, sub(R, F)));
    if (z) return z;
  }
  return fig(spec);
}

/**
 * Punkt R und Gerade g: p + t·u (Stück um Stützpunkt und Lotfußpunkt). hilf: Hilfsebene H durch R senkrecht zu g (Ebenenstück);
 * foot (nur Lösungsweg!): Lotfußpunkt F, Strecke RF, rechter Winkel. pts: weitere Punkte (z. B. A, B, Stützpunkt).
 */
export function pointLineFig(R: readonly number[], g: { p: readonly number[]; u: readonly number[] }, o: { rName?: string; gName?: string; hilf?: string; foot?: string; dist?: string; pts?: { at: P3; label?: string }[]; ts?: number[]; zoom?: boolean; uName?: string } = {}) {
  const { F, t } = footOnLine(R, g.p, g.u);
  const d = len(sub(R, F));
  // Hilfsebene: Quadrat um die Mitte von R und F (beide liegen in H), gerade groß genug für beide
  const hh = Math.max(1.5, Math.ceil(d / 2 + 1));
  const planes = o.hilf ? [square(mul(add(R, F), 0.5), g.u, hh, o.hilf, "aux")] : [];
  // mit Hilfsebene: g ragt zu beiden Seiten deutlich aus H heraus (H steht senkrecht auf g)
  const L = o.hilf ? (hh + 1.5) / len(g.u) : 0;
  const lines: LineSpec[] = [{ p: [...g.p] as P3, u: [...g.u] as P3, ts: [0, t, ...(o.hilf ? [t - L, t + L] : []), ...(o.zoom ? [t - 1.5 / len(g.u), t + 1.5 / len(g.u)] : []), ...(o.uName ? [-0.4, 1.4] : []), ...(o.ts ?? [])], label: o.gName ?? "g", color: "g1" }];
  // fällt F mit einem gegebenen Punkt zusammen, steht der Name dort als „B = F“
  const same = (p: readonly number[]) => len(sub(p, F)) < 1e-6;
  const pts = (o.pts ?? []).map((q) => (o.foot && same(q.at) ? { ...q, label: `${q.label} = ${o.foot}`, color: "g3" as const } : q));
  // Name des Fußpunkts auf der vom Lot abgewandten Seite der Geraden, etwas zur Seite (nicht auf dem Lot, nicht am Winkelzeichen)
  const lotDir = d > 1e-6 ? mul(sub(F, R), 1 / d) : null;
  const footDir = lotDir ? r3(add(lotDir, mul(g.u, 0.5 / (len(g.u) || 1)))) : undefined;
  const footPt = o.foot && !(o.pts ?? []).some((q) => same(q.at)) ? [{ at: r3(F), label: o.foot, color: "g3" as const, ...(footDir ? { labelDir: footDir } : {}) }] : [];
  const spec: R3dSpec = {
    planes, lines,
    // uName: Richtungsvektor u als Pfeil am Stützpunkt
    ...(o.uName ? { vectors: [{ at: [...g.p] as P3, v: [...g.u] as P3, label: o.uName, color: "g1" as const }] } : {}),
    points: [{ at: [...R] as P3, label: o.rName ?? "R" }, ...pts, ...footPt],
    ...(o.foot ? { segments: [{ from: [...R] as P3, to: r3(F), color: "g3" as const, dashed: true, ...(o.dist ? { label: o.dist } : {}) }], rights: [{ ...rightAt(F, R, g.u), r: Math.round(d * 16) / 100 }] } : {}),
  };
  // zoom: Ausschnitt ohne Achsen, Blick quer zum Lot (auch in der Aufgabe, wo das Lot nicht gezeichnet ist)
  if (o.zoom && d > 1e-6) {
    const z = zoomFig(spec, bestView({ ...spec, segments: [{ from: [...R] as P3, to: r3(F) }] }));
    if (z) return z;
  }
  return fig(spec);
}

/**
 * Zwei Geraden g: p + s·u und h: q + t·v mit Stücken um die einander nächsten Punkte. lot (nur Lösungsweg!): Fußpunkte des
 * gemeinsamen Lots mit Namen [G, H], Lot als Strecke, rechte Winkel. plane: Ebenenstück durch g parallel zu h (Hilfsebene).
 */
export function twoLinesFig(g: { p: readonly number[]; u: readonly number[] }, h: { q: readonly number[]; v: readonly number[] }, o: { names?: [string, string]; lot?: [string, string]; dist?: string; plane?: string; pts?: { at: P3; label?: string }[]; extra?: LineSpec[]; S?: { at: P3; label: string }; zoom?: boolean } = {}) {
  const w = sub(g.p, h.q);
  const a = dot(g.u, g.u), b = dot(g.u, h.v), c = dot(h.v, h.v), dd = dot(g.u, w), e = dot(h.v, w);
  const den = a * c - b * b;
  const par = Math.abs(den) < 1e-9;
  const s = par ? 0 : (b * e - c * dd) / den, t = par ? e / c : (a * e - b * dd) / den;
  const G = add(g.p, mul(g.u, s)), H = add(h.q, mul(h.v, t));
  const [ng, nh] = o.names ?? ["g", "h"];
  // Ebenenstück und Geradenstücke wachsen mit dem Abstand (sonst wirkt das Ebenenstück neben einem langen Lot winzig)
  const k = Math.max(2.5, Math.min(5, 0.7 * len(sub(H, G))));
  const planes = o.plane ? (() => {
    const lu = len(g.u), lv = len(h.v);
    const corner = (x: number, y: number) => r3(add(G, add(mul(g.u, (x * k) / lu), mul(h.v, (y * k) / lv))));
    return [{ points: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], label: o.plane, color: "aux" as const }];
  })() : [];
  const segs = o.lot ? [{ from: r3(G), to: r3(H), color: "g3" as const, dashed: true, ...(o.dist ? { label: o.dist } : {}) }] : [];
  const spec: R3dSpec = {
    planes,
    lines: [
      // gleich lange Stücke (je etwa 2,5 LE zu beiden Seiten der einander nächsten Punkte), mit Hilfsebene etwas länger als sie
      { p: [...g.p] as P3, u: [...g.u] as P3, ts: [s - (o.plane ? k + 0.5 : 2.5) / len(g.u), s + (o.plane ? k + 0.5 : 2.5) / len(g.u)], label: ng, color: "g1" },
      { p: [...h.q] as P3, u: [...h.v] as P3, ts: [t - (o.plane ? k + 0.5 : 2.5) / len(h.v), t + (o.plane ? k + 0.5 : 2.5) / len(h.v)], label: nh, color: "g2" },
      ...(o.extra ?? []),
    ],
    points: [...(o.pts ?? []), ...(o.lot ? [{ at: r3(G), label: o.lot[0], color: "g3" as const }, { at: r3(H), label: o.lot[1], color: "g3" as const }] : []), ...(o.S ? [{ at: o.S.at, label: o.S.label, color: "g3" as const }] : [])],
    ...(segs.length ? { segments: segs } : {}),
    // Winkelzeichen nicht größer als ein Drittel des Lots (sonst überdecken sie bei kurzem Lot Geraden und Lot)
    ...(o.lot && len(sub(H, G)) > 1e-6 ? { rights: [rightAt(G, H, g.u), rightAt(H, G, h.v)].map((r) => ({ ...r, r: Math.round(Math.min(0.55, 0.3 * len(sub(H, G))) * 100) / 100 })) } : {}),
  };
  // zoom (Lösungsweg): Ausschnitt ohne Achsen, Blick quer zum Lot (Lot kaum verkürzt), etwas von der Seite auf g und h
  const GH = sub(H, G);
  // Aufgabe mit Hilfsebene (ohne Lot): Blick, Lage des Ebenenstücks (entlang g) und Ausschnitt von h gemeinsam suchen, sodass
  // h im Bild deutlich neben (über) dem Stück liegt und die Bildgeraden von g und h sich weit außerhalb beider Stücke
  // kreuzen (sonst wirkt h, als stiege es aus E auf oder träfe g)
  if (o.plane && !o.lot && o.zoom && len(GH) > 1e-6 && !par) {
    const lu = len(g.u), lv = len(h.v);
    const eu = mul(g.u, 1 / lu), ev = mul(h.v, 1 / lv);
    const nE = [eu[1] * ev[2] - eu[2] * ev[1], eu[2] * ev[0] - eu[0] * ev[2], eu[0] * ev[1] - eu[1] * ev[0]];
    const nn = mul(nE, 1 / (len(nE) || 1));
    const e2 = [nn[1] * eu[2] - nn[2] * eu[1], nn[2] * eu[0] - nn[0] * eu[2], nn[0] * eu[1] - nn[1] * eu[0]];
    const hk = k + 0.5;
    const dPS = (q: XY, p1: XY, p2: XY) => { const dx = p2[0] - p1[0], dy = p2[1] - p1[1], L2 = dx * dx + dy * dy; const tt = L2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((q[0] - p1[0]) * dx + (q[1] - p1[1]) * dy) / L2)); return Math.hypot(q[0] - p1[0] - tt * dx, q[1] - p1[1] - tt * dy); };
    const cross2 = (p1: XY, p2: XY, q1: XY, q2: XY) => { const d1 = [p2[0] - p1[0], p2[1] - p1[1]], d2 = [q2[0] - q1[0], q2[1] - q1[1]]; const den2 = d1[0] * d2[1] - d1[1] * d2[0]; if (Math.abs(den2) < 1e-9) return null; const tt = ((q1[0] - p1[0]) * d2[1] - (q1[1] - p1[1]) * d2[0]) / den2; return [p1[0] + tt * d1[0], p1[1] + tt * d1[1]] as XY; };
    let best: { view: { az: number; el: number }; c: number; m: number } | null = null, bs = Infinity;
    for (let el = 15; el <= 65; el += 5) for (let az = 0; az < 360; az += 10) {
      const pr = projFromView({ az, el });
      const face = Math.abs(dot(pr.V, nn));
      if (face < 0.4) continue;
      const P = (x: readonly number[]): XY => [dot(pr.R, x), dot(pr.U, x)];
      const fg = Math.hypot(...P(eu)), fh = Math.hypot(...P(ev));
      if (fg < 0.6 || fh < 0.6) continue;
      for (const c of [-1.5, -1, -0.5, 0, 0.5, 1, 1.5]) for (const m of [-1, -0.5, 0, 0.5, 1]) {
        const C = add(G, mul(eu, c * k));
        const poly = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => P(add(C, add(mul(eu, x * k), mul(e2, y * k)))));
        const diam = Math.max(...poly.flatMap((p1) => poly.map((q) => Math.hypot(p1[0] - q[0], p1[1] - q[1]))));
        const g1 = P(add(C, mul(eu, -(k + 0.5)))), g2 = P(add(C, mul(eu, k + 0.5)));
        const Hm = add(H, mul(ev, m * k));
        const h1 = P(add(Hm, mul(ev, -hk))), h2 = P(add(Hm, mul(ev, hk)));
        // Abstand von h zum Ebenenstück im Bild (Schnitt der Ränder = 0)
        let gap = Infinity;
        for (let i = 0; i < 4; i++) { const p1 = poly[i], p2 = poly[(i + 1) % 4]; gap = Math.min(gap, dPS(p1, h1, h2), dPS(p2, h1, h2), dPS(h1, p1, p2), dPS(h2, p1, p2)); if (cross2(p1, p2, h1, h2)) { const X = cross2(p1, p2, h1, h2)!; if (dPS(X, p1, p2) < 1e-6 && dPS(X, h1, h2) < 1e-6) gap = 0; } }
        let bad = Math.max(0, 0.25 * diam - gap) / (0.25 * diam) * 10;
        // Kreuzung der Bildgeraden weit weg von beiden Stücken (oder fast parallel, aber nicht täuschend parallel)
        const X = cross2(g1, g2, h1, h2);
        const Lg = Math.hypot(g2[0] - g1[0], g2[1] - g1[1]), Lh = Math.hypot(h2[0] - h1[0], h2[1] - h1[1]);
        if (X) bad += Math.max(0, 0.5 - dPS(X, g1, g2) / Lg) * 8 + Math.max(0, 0.5 - dPS(X, h1, h2) / Lh) * 8;
        bad += Math.max(0, 0.3 - sin2([g2[0] - g1[0], g2[1] - g1[1]], [h2[0] - h1[0], h2[1] - h1[1]])) * 6;
        bad += Math.max(0, 0.6 - face) * 3 + Math.abs(el - 30) / 200 + Math.abs(c) / 20 + Math.abs(m) / 20;
        // h im Bild über dem Ebenenstück (nicht darunter)
        const ctr: XY = [(poly[0][0] + poly[2][0]) / 2, (poly[0][1] + poly[2][1]) / 2];
        if ((h1[1] + h2[1]) / 2 < ctr[1]) bad += 0.5;
        if (bad < bs - 1e-9) { bs = bad; best = { view: { az, el }, c, m }; }
      }
    }
    if (best) {
      const C = add(G, mul(eu, best.c * k));
      const corner = (x: number, y: number) => r3(add(C, add(mul(eu, x * k), mul(e2, y * k))));
      const sC = s + (best.c * k) / lu, tH = t + (best.m * k) / lv;
      const spec2: R3dSpec = {
        planes: [{ points: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], label: o.plane, color: "aux" as const }],
        lines: [
          { p: [...g.p] as P3, u: [...g.u] as P3, ts: [sC - (k + 0.5) / lu, sC + (k + 0.5) / lu], label: ng, color: "g1" },
          { p: [...h.q] as P3, u: [...h.v] as P3, ts: [tH - hk / lv, tH + hk / lv], label: nh, color: "g2" },
          ...(o.extra ?? []),
        ],
        ...(spec.points?.length ? { points: spec.points } : {}),
      };
      const z = zoomFig(spec2, best.view);
      if (z) return z;
    }
  }
  if (o.zoom && len(GH) > 1e-6) {
    // Blick wie mit Lot (auch in der Aufgabe, wo es nicht gezeichnet ist)
    const z = zoomFig(spec, bestView({ ...spec, segments: [{ from: r3(G), to: r3(H) }] }));
    if (z) return z;
  }
  return fig(spec);
}

/** Schnittgerade zweier nicht paralleler Ebenen (Punkt und Richtung) oder null */
export function planesLine(E1: { n: readonly number[]; d: number }, E2: { n: readonly number[]; d: number }): { p: P3; u: P3 } | null {
  const u: P3 = [E1.n[1] * E2.n[2] - E1.n[2] * E2.n[1], E1.n[2] * E2.n[0] - E1.n[0] * E2.n[2], E1.n[0] * E2.n[1] - E1.n[1] * E2.n[0]];
  const uu = dot(u, u);
  if (uu < 1e-9) return null;
  // p = ((d1·n2 − d2·n1) × u) / |u|² liegt auf beiden Ebenen
  const a = sub(mul(E2.n, E1.d), mul(E1.n, E2.d));
  const p: P3 = [(a[1] * u[2] - a[2] * u[1]) / uu, (a[2] * u[0] - a[0] * u[2]) / uu, (a[0] * u[1] - a[1] * u[0]) / uu];
  return { p: r3(p), u };
}

/** Schema (ohne Koordinaten): Ebene E mit Normalenvektor n und parallele Ebenen im Abstand d darüber (+1) bzw. darunter (−1) */
export function parallelPlanesSketch(sides: { side: 1 | -1; label: string }[], dText: string): Content {
  // flacher Blick und deutlicher Abstand: die drei Ebenenstücke überdecken sich im Bild nicht
  const h = 2;
  const sq = (z: number): P3[] => [[-2, -2, z], [2, -2, z], [2, 2, z], [-2, 2, z]];
  return keyless<Content>({
    t: "solid3d", rotatable: false, view: { az: 28, el: 14 },
    planes: [{ points: sq(0), label: "E", color: "accent" }, ...sides.map((s) => ({ points: sq(s.side * h), label: s.label, color: "coral" as const }))],
    // Normalenvektor nahe einer Ecke (der Name E steht in der Mitte), Maßlinien deutlich rechts neben den Ebenenstücken
    vectors: [{ at: [1.3, -1.4, 0], v: [0, 0, 0.9], label: "$\\vec{n}$", color: "g3" }],
    dims: sides.map((s) => ({ from: [3.2, 3.2, 0] as P3, to: [3.2, 3.2, s.side * h] as P3, text: dText })),
  });
}
