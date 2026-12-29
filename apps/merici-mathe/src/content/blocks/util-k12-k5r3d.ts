// Jahrgang 12/13 · Kapitel 5: Raumskizzen (coord3, drehbar) für Geraden, Punkte und Ebenenstücke – Phase 2, Paket P10.
// Für Aufgabe (dann keyless/unkeyed, zählt nicht zum Fingerabdruck) und Lösungsweg. Liefert null, wenn das Schrägbild
// entartet ist (Punkte aufeinander, Namen überdecken sich, zu klein) – die Aufgabe bleibt dann ohne Bild.

import type { Coord3Content, Coord3Plane, Solid3Color } from "../types";
import { coord3Axes, coord3Layout, LABEL_SIZE, project3 } from "@schule/luecken/src/ui/content/coord3Layout";
import { addV, crossV, dotV, mulV, n2V, space, spaceOk, subV, type V3 } from "./util-k12-k5";
import { figBadness, offAxes, spaceClean } from "./util-k12-k5s";

/** Ebenenstücke nicht fast von der Kante gesehen (sonst nur ein Strich im Schrägbild): Sinus der Bildkanten ≥ 0,35 */
function planesVisible(c: Coord3Content, minSin = 0.35): boolean {
  for (const pl of c.planes ?? []) {
    const pts = pl.points ? pl.points : [pl.p, addV(pl.p, pl.u), addV(pl.p, pl.v)];
    if (pts.length < 3) continue;
    const [a, b, d] = [pts[0], pts[1], pts[pts.length - 1]].map((p) => project3(p, c.depth, c.angle));
    const u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - a[0], d[1] - a[1]];
    const lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]);
    if (lu < 1e-9 || lv < 1e-9) return false;
    if (Math.abs(u[0] * v[1] - u[1] * v[0]) / (lu * lv) < minSin) return false;
  }
  return true;
}
/** Bildwinkel der x₁-Achse: Standard 45°, sonst der Reihe nach (wie cleanFig) */
const ANGLES = [undefined, 30, 60, 35, 55, 25, 65, 20];
/** Namen zweier Punkte, die im Bild dicht beieinander liegen, nach außen legen (vom Nachbarn weg) */
const COMPASS = ["e", "ne", "n", "nw", "w", "sw", "s", "se"] as const;
function spreadPlaces(c: Coord3Content): Coord3Content {
  const pts = c.points ?? [];
  if (pts.length < 2) return c;
  const q = pts.map((p) => project3(p.at, c.depth, c.angle));
  let changed = false;
  const out = pts.map((p, i) => {
    if (!p.label || p.place) return p;
    let best = -1, bd = Infinity;
    q.forEach((o, j) => { if (j !== i && pts[j].label) { const d = Math.hypot(o[0] - q[i][0], o[1] - q[i][1]); if (d < bd) { bd = d; best = j; } } });
    if (best < 0 || bd > 1.2 || bd < 1e-9) return p;
    const ang = Math.atan2(q[i][1] - q[best][1], q[i][0] - q[best][0]);
    changed = true;
    return { ...p, place: COMPASS[((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8] };
  });
  return changed ? { ...c, points: out } : c;
}
/** Strecken mit gemeinsamer Ecke stehen im Bild nicht fast in einer Flucht (mindestens 18°) – sonst wirkt z. B. ein Viereck wie ein Dreieck */
function cornersOpen(c: Coord3Content): boolean {
  const segs = (c.segments ?? []).map((q) => [project3(q.from, c.depth, c.angle), project3(q.to, c.depth, c.angle)] as const);
  const same = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6;
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    for (const [a, b] of [[segs[i][0], segs[i][1]], [segs[i][1], segs[i][0]]]) for (const [p, q] of [[segs[j][0], segs[j][1]], [segs[j][1], segs[j][0]]]) {
      if (!same(a, p)) continue;
      const u = [b[0] - a[0], b[1] - a[1]], v = [q[0] - p[0], q[1] - p[1]];
      const lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]);
      if (lu < 1e-9 || lv < 1e-9) continue;
      if (Math.abs(u[0] * v[1] - u[1] * v[0]) / (lu * lv) < Math.sin((18 * Math.PI) / 180)) return false;
    }
  }
  return true;
}
/** Ebenenstücke im Bild möglichst groß: Verhältnis Bildfläche zu wahrer Fläche (kleinstes aller Stücke; 1 = unverkürzt) */
function planeShrink(c: Coord3Content): number {
  let worst = 1;
  for (const pl of c.planes ?? []) {
    const pts = pl.points ? pl.points : [pl.p, addV(pl.p, pl.u), addV(addV(pl.p, pl.u), pl.v), addV(pl.p, pl.v)];
    if (pts.length < 3) continue;
    let a2 = 0;
    const q = pts.map((p) => project3(p, c.depth, c.angle));
    for (let i = 0; i < q.length; i++) { const j = (i + 1) % q.length; a2 += q[i][0] * q[j][1] - q[j][0] * q[i][1]; }
    const n = [0, 0, 0];
    for (let i = 1; i + 1 < pts.length; i++) { const cr = crossV(subV(pts[i], pts[0]), subV(pts[i + 1], pts[0])); for (let k = 0; k < 3; k++) n[k] += cr[k]; }
    const a3 = Math.sqrt(n2V(n as V3));
    if (a3 > 1e-9) worst = Math.min(worst, Math.abs(a2) / a3);
  }
  return worst;
}
/** tidy-Feinheiten (nur auf Wunsch, Runde 3): area = Gewicht gegen flach gesehene Ebenenstücke, depths = weitere Verkürzungen der x₁-Achse */
export interface TidyOpt { area?: number; depths?: number[] }
function cleanFig(fig0: Coord3Content, tidy = false, to: TidyOpt = {}): Coord3Content | null {
  // bisherige Wahl (für den Fingerabdruck): erster Winkel ohne Entartung
  let plain: Coord3Content | null = null;
  for (const angle of ANGLES) {
    const f = angle === undefined ? fig0 : { ...fig0, angle };
    if (spaceOk(f) && spaceClean(f) && planesVisible(f)) { plain = f; break; }
  }
  const keyed = (f: Coord3Content) => (plain && !fig0.keyAs && JSON.stringify(plain) !== JSON.stringify(f) ? { ...f, keyAs: [plain] } : f);
  // tidy: unter allen sauberen Ansichten die ruhigste (figBadness; Punkte auf fremden Achsen, Flächen von der Kante und
  // fluchtende Ecken schwer bestraft)
  if (tidy && plain) {
    // erst bewerten (billig), dann der Reihe nach die volle Prüfung (Lint mit Beschriftungen) – meist nur einmal
    const cands: { f: Coord3Content; sc: number; i: number }[] = [];
    const views = [undefined, ...(to.depths ?? [])].flatMap((depth) => [...ANGLES, 40, 50, 15, 70, 10, 75].map((angle) => ({ angle, depth })));
    views.forEach(({ angle, depth }, i) => {
      const f = spreadPlaces({ ...fig0, ...(angle === undefined ? {} : { angle }), ...(depth === undefined ? {} : { depth }) });
      if (spaceClean(f) && planesVisible(f)) cands.push({ f, i, sc: figBadness(f) + (offAxes(f) ? 0 : 60) + (planesVisible(f, 0.55) ? 0 : 40) + (cornersOpen(f) ? 0 : 40) + (to.area ? to.area * Math.max(0, 0.6 - planeShrink(f)) : 0) });
    });
    cands.sort((a, b) => a.sc - b.sc || a.i - b.i);
    const best = cands.find((c) => spaceOk(c.f))?.f;
    if (best) return keyed(best);
  }
  // bevorzugt: keine Punkte, die auf fremden Achsen zu liegen scheinen, Ebenenstücke deutlich als Fläche, Namen dicht
  // beieinanderliegender Punkte nach außen
  for (const level of [2, 1, 0]) for (const angle of level === 1 ? [...ANGLES, 40, 50, 15, 70, 10, 75] : ANGLES) {
    const f = spreadPlaces(angle === undefined ? fig0 : { ...fig0, angle });
    // 2: alles bevorzugt; 1: nur keine Punkte auf fremden Achsen; 0: wie bisher
    if (spaceOk(f) && spaceClean(f) && planesVisible(f, level === 2 ? 0.55 : 0.35) && (level === 0 || offAxes(f)) && (level < 2 || cornersOpen(f))) {
      return plain && !fig0.keyAs && JSON.stringify(plain) !== JSON.stringify(f) ? { ...f, keyAs: [plain] } : f;
    }
  }
  return plain;
}

/** Gerade x = p + t·u; ts = Parameterwerte, die sichtbar sein sollen (das Stück reicht etwas darüber hinaus) */
export interface LineSpec { p: V3; u: V3; label?: string; color?: Solid3Color; ts: number[]; dashed?: boolean; arrow?: boolean; /** Überstand im Parameter (Standard: etwa eine Längeneinheit, mindestens 0,6) */ ext?: number }
type C3 = Omit<Coord3Content, "t">;
export interface R3dSpec {
  points?: NonNullable<C3["points"]>;
  lines?: LineSpec[];
  segments?: NonNullable<C3["segments"]>;
  vectors?: NonNullable<C3["vectors"]>;
  planes?: Coord3Plane[];
  rights?: NonNullable<C3["rights"]>;
  angles?: NonNullable<C3["angles"]>;
}

const at = (p: V3, u: V3, t: number): V3 => addV(p, mulV(u, t));

/** Parameter (t, s) der einander nächsten Punkte von g: p + t·u und h: q + s·v (parallel: Lot von q auf g, s = 0) */
export function closestTs(p: V3, u: V3, q: V3, v: V3): [number, number] {
  const w = subV(p, q);
  const a = dotV(u, u), b = dotV(u, v), c = dotV(v, v), d = dotV(u, w), e = dotV(v, w);
  const den = a * c - b * b;
  if (Math.abs(den) < 1e-9 || n2V(crossV(u, v)) < 1e-9) return [-d / a, 0];
  return [(b * e - c * d) / den, (a * e - b * d) / den];
}

/** Skizze bauen; k = Verkleinerung (nur ohne Zahlen an den Achsen sinnvoll – Form und Lage bleiben) */
function build(o: R3dSpec, k: number, numbers: boolean, rotatable: boolean): Coord3Content {
  const sc = (p: readonly number[]): V3 => p.map((x) => x / k) as V3;
  const pad = 0.6;
  return space({
    numbers, rotatable,
    ...(o.points ? { points: o.points.map((p) => ({ ...p, at: sc(p.at) })) } : {}),
    ...(o.segments ? { segments: o.segments.map((s) => ({ ...s, from: sc(s.from), to: sc(s.to) })) } : {}),
    ...(o.vectors ? { vectors: o.vectors.map((v) => ({ ...v, ...(v.at ? { at: sc(v.at) } : {}), v: sc(v.v) })) } : {}),
    ...(o.lines ? {
      lines: o.lines.map((l) => {
        const lo = Math.min(...l.ts), hi = Math.max(...l.ts);
        const len = Math.sqrt(n2V(l.u)) || 1;
        // etwa eine Längeneinheit Überstand an beiden Enden, mindestens pad im Parameter
        const ext = l.ext ?? Math.max(pad, 1 / len);
        return { p: sc(l.p), u: sc(l.u), range: [lo - ext, hi + ext] as [number, number], ...(l.label ? { label: l.label } : {}), ...(l.color ? { color: l.color } : {}), ...(l.dashed ? { dashed: true } : {}), ...(l.arrow ? { arrow: true } : {}) };
      }),
    } : {}),
    ...(o.planes ? { planes: o.planes.map((pl) => (pl.points ? { ...pl, points: pl.points.map(sc) } : { ...pl, p: sc(pl.p), u: sc(pl.u), v: sc(pl.v) })) } : {}),
    ...(o.rights ? { rights: o.rights.map((r) => ({ at: sc(r.at), a: sc(r.a), b: sc(r.b), ...(r.r ? { r: r.r / k } : {}) })) } : {}),
    ...(o.angles ? { angles: o.angles.map((r) => ({ ...r, at: sc(r.at), a: sc(r.a), b: sc(r.b), ...(r.r ? { r: r.r / k } : {}) })) } : {}),
  });
}

/** Namen an Pfeilen und Strecken weglassen (Punkte und Geraden behalten ihre Namen) – letzter Ausweg bei Überdeckung */
const stripLabels = (o: R3dSpec): R3dSpec => ({ ...o, ...(o.vectors ? { vectors: o.vectors.map(({ label: _l, ...v }) => v) } : {}), ...(o.segments ? { segments: o.segments.map(({ label: _l, ...v }) => v) } : {}) });
/** größter Betrag einer Koordinate in der Skizze (für die Verkleinerung großer Sachmaße) */
function extent(o: R3dSpec): number {
  const ps: (readonly number[])[] = [
    ...(o.points ?? []).map((p) => p.at),
    ...(o.segments ?? []).flatMap((s) => [s.from, s.to]),
    ...(o.lines ?? []).flatMap((l) => l.ts.map((t) => at(l.p, l.u, t))),
    ...(o.planes ?? []).flatMap((pl) => (pl.points ? pl.points : [pl.p, addV(pl.p, pl.u), addV(pl.p, pl.v)])),
  ];
  return Math.max(1, ...ps.flatMap((p) => p.map(Math.abs)));
}

/**
 * Raumskizze ohne Entartung: zuerst in Originalgröße, sonst (ohne Zahlen) gleichmäßig verkleinert, jeweils mit den
 * Ausweich-Winkeln der x₁-Achse aus cleanFig. Standard: ohne Zahlen, drehbar.
 */
export function r3dFig(o: R3dSpec, opt: { numbers?: boolean; rotatable?: boolean; fit?: number; tidy?: boolean } & TidyOpt = {}): Coord3Content | null {
  const numbers = opt.numbers ?? false, rotatable = opt.rotatable ?? true, tidy = !!opt.tidy;
  const to: TidyOpt = { area: opt.area, depths: opt.depths };
  // fit: große Sachmaße (z. B. in m) gleichmäßig verkleinern, sodass die größte Koordinate etwa fit Einheiten lang ist
  if (opt.fit && !numbers) {
    const k0 = Math.max(1, extent(o) / opt.fit);
    for (const spec of [o, stripLabels(o)]) for (const k of [k0, k0 * 1.4, k0 * 2]) {
      const fig = cleanFig(build(spec, k, false, rotatable), tidy, to);
      if (fig) return fig;
    }
    return null;
  }
  for (const spec of [o, stripLabels(o)]) {
    for (const k of numbers ? [1] : [1, 2, 3]) {
      const fig = cleanFig(build(spec, k, numbers, rotatable), tidy, to);
      if (fig) return fig;
    }
  }
  return null;
}

/** Ebenenstück p + r·u + s·w über die Parameterbereiche (halbtransparent) */
export const planePiece = (p: V3, u: V3, w: V3, r: [number, number], s: [number, number], color: Solid3Color = "blue", label?: string): Coord3Plane =>
  ({ p: at(at(p, u, r[0]), w, s[0]), u: mulV(u, r[1] - r[0]), v: mulV(w, s[1] - s[0]), color, ...(label ? { label } : {}) });

/** Koordinatenebene x_k = 0 als Ebenenstück über dem Bereich der Punkte (projiziert, mit Rand 1 und immer mit dem Ursprung) */
export function coordPlane(k: number, pts: readonly (readonly number[])[], color: Solid3Color = "g3", label?: string, margin = 1): Coord3Plane {
  const [i, j] = [0, 1, 2].filter((x) => x !== k);
  const lo0 = (a: number) => Math.min(0, ...pts.map((p) => p[a])) - margin, hi0 = (a: number) => Math.max(0, ...pts.map((p) => p[a])) + margin;
  // kein schmaler Streifen: jede Richtung mindestens 40 % so lang wie die andere (in positiver Richtung verlängert)
  const span = Math.max(hi0(i) - lo0(i), hi0(j) - lo0(j));
  const lo = lo0, hi = (a: number) => Math.max(hi0(a), lo0(a) + 0.4 * span);
  const pt = (a: number, b: number): V3 => { const p: V3 = [0, 0, 0]; p[i] = a; p[j] = b; return p; };
  return { points: [pt(lo(i), lo(j)), pt(hi(i), lo(j)), pt(hi(i), hi(j)), pt(lo(i), hi(j))], color, ...(label ? { label } : {}) };
}

/**
 * Zwei Geraden g: p + t·u und h: q + s·v im Raum (drehbar): Stützpunkte, Stücke um die einander nächsten Punkte,
 * optional Schnittpunkt S, Richtungsvektoren als Pfeile an den Stützpunkten; identische Geraden: h gestrichelt.
 */
export function pairFig(g: { p: V3; u: V3 }, h: { q: V3; v: V3 }, o: { S?: V3; sLabel?: string; names?: [string, string]; arrows?: boolean; supports?: boolean; extra?: LineSpec[]; tidy?: boolean; ts?: [number[], number[]] } = {}): Coord3Content | null {
  const [t, s] = closestTs(g.p, g.u, h.q, h.v);
  const [ng, nh] = o.names ?? ["g", "h"];
  const same = n2V(crossV(g.u, h.v)) < 1e-9 && n2V(crossV(subV(h.q, g.p), g.u)) < 1e-9;
  return r3dFig({
    lines: [
      { p: g.p, u: g.u, ts: o.ts?.[0] ?? [0, t, ...(same ? [] : [1])], label: ng, color: "g1" },
      // identisch: h (gestrichelt) über dasselbe Stück wie g, damit beide sichtbar aufeinanderliegen
      { p: h.q, u: h.v, ts: o.ts?.[1] ?? (same ? [0, dotV(subV(g.p, h.q), h.v) / n2V(h.v), dotV(subV(addV(g.p, mulV(g.u, t)), h.q), h.v) / n2V(h.v)] : [0, s, 1]), label: nh, color: "g2", ...(same ? { dashed: true } : {}) },
      ...(o.extra ?? []),
    ],
    ...(o.arrows ? { vectors: [{ at: g.p, v: g.u, label: "$\\vec{u}$", color: "g1" as const }, { at: h.q, v: h.v, label: "$\\vec{v}$", color: "g2" as const }] } : {}),
    points: [...(o.supports ? [{ at: g.p }, { at: h.q }] : []), ...(o.S ? [{ at: o.S, label: o.sLabel ?? "S" }] : [])],
  }, { tidy: o.tidy });
}

/**
 * Sachskizze Bewegung im Raum (F170 Stufe 3, F181, F184): Boden (x₃ = 0) als Ebenenstück, Punkte mit Lot auf den Boden (Höhe),
 * Flugbahn als Strecke; Sachmaße in m verkleinert, die Höhe bei Bedarf überhöht (ohne Zahlen an den Achsen), drehbar.
 * Gesuchte Punkte (Aufsetzpunkt, Position nach t Sekunden) nur im Lösungsweg.
 */
export function flightFig(pts0: { at: V3; label: string; hot?: boolean }[], path0: { from: V3; to: V3; arrow?: boolean; dashed?: boolean; label?: string; color?: Solid3Color }[], ground = "Boden", tidy = false) {
  // Höhe überhöht (nicht maßstäblich), damit flache Flugbahnen über weitem Gelände sichtbar werden
  const all0 = [...pts0.map((p) => p.at), ...path0.flatMap((q) => [q.from, q.to])];
  const hz = Math.max(...all0.flatMap((p) => [Math.abs(p[0]), Math.abs(p[1])])), hmax = Math.max(...all0.map((p) => p[2]));
  const zf = hmax > 0 ? Math.max(1, (0.6 * hz) / hmax) : 1;
  const z = (p: V3): V3 => [p[0], p[1], p[2] * zf];
  const pts = pts0.map((p) => ({ ...p, at: z(p.at) })), path = path0.map((q) => ({ ...q, from: z(q.from), to: z(q.to) }));
  const all = [...pts.map((p) => p.at), ...path.flatMap((q) => [q.from, q.to])];
  return r3dFig({
    // Rand des Bodens im Verhältnis zur Szene (Sachmaße in m werden danach verkleinert): Punkte nicht auf der Kante
    planes: [coordPlane(2, all.map((p) => [p[0], p[1], 0]), "aux", ground, Math.max(1, 0.12 * hz))],
    points: pts.map((p) => ({ at: p.at, label: p.label, ...(p.hot ? { color: "g2" as const } : {}) })),
    segments: [
      ...pts.filter((p) => p.at[2] > 0).map((p) => ({ from: p.at, to: [p.at[0], p.at[1], 0] as V3, dashed: true, color: "aux" as const })),
      ...path.map((q) => ({ from: q.from, to: q.to, color: q.color ?? ("g1" as const), ...(q.arrow ? { arrow: true } : {}), ...(q.dashed ? { dashed: true } : {}), ...(q.label ? { label: q.label } : {}) })),
    ],
  }, { fit: 6, tidy });
}

/**
 * Namen der Punkte (ohne eigene Lage) quer zu einer Geraden mit Richtung dir setzen, auf der Seite weg vom Ursprung (dort
 * laufen die Achsen) – für Punkte auf einer Geraden, z. B. Spurpunkte (Runde 3). Erst nach der Wahl der Ansicht anwenden.
 */
export function placeOffLine(c: Coord3Content | null, dir: V3): Coord3Content | null {
  if (!c?.points) return c;
  const o = project3([0, 0, 0], c.depth, c.angle), d0 = project3(dir, c.depth, c.angle);
  const d = [d0[0] - o[0], d0[1] - o[1]], len = Math.hypot(d[0], d[1]);
  if (len < 1e-9) return c;
  const n = [-d[1] / len, d[0] / len];
  return {
    ...c,
    points: c.points.map((p) => {
      if (!p.label || p.place) return p;
      const q = project3(p.at, c.depth, c.angle);
      const away = (q[0] - o[0]) * n[0] + (q[1] - o[1]) * n[1] >= 0 ? 1 : -1;
      // Bildkoordinaten: y nach oben; Kompass: e = 0°, n = 90°
      const ang = Math.atan2(away * n[1], away * n[0]);
      return { ...p, place: COMPASS[((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8] };
    }),
  };
}

/** Abstand Punkt–Strecke (Bildpunkte) */
function dSeg(p: readonly number[], a: readonly number[], b: readonly number[]): number {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 < 1e-9 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
const twOf = (t: string) => t.replace(/[$\\{}^_]|vec/g, "").length * LABEL_SIZE * 0.62 + 4;
/** Abstand Rechteck (Mitte cx, cy, Breite w, Höhe h) – Strecke ab (0, wenn sie es schneidet) */
function dRectSeg(cx: number, cy: number, w: number, h: number, a: readonly number[], b: readonly number[]): number {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  const inR = (p: readonly number[]) => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1;
  if (inR(a) || inR(b)) return 0;
  const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  // schneidet ab eine Rechteckkante?
  const cr = (p: readonly number[], q: readonly number[], r: readonly number[]) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  for (let i = 0; i < 4; i++) {
    const c = corners[i], d = corners[(i + 1) % 4];
    if (cr(a, b, c) * cr(a, b, d) <= 0 && cr(c, d, a) * cr(c, d, b) <= 0) return 0;
  }
  const dPR = (p: readonly number[]) => Math.hypot(Math.max(x0 - p[0], 0, p[0] - x1), Math.max(y0 - p[1], 0, p[1] - y1));
  return Math.min(dPR(a), dPR(b), ...corners.map((c) => dSeg(c, a, b)));
}
/**
 * Freiraum (px, höchstens 14) um den Namen des Punkts i im fertigen Layout: Abstand zu Achsen, Strichen, Strecken,
 * Ebenenkanten und anderen Namen; Striche, die im eigenen Punkt enden, zählen nicht (sie berühren den Namen immer fast).
 */
function clearOf(L: ReturnType<typeof coord3Layout>, i: number | string): number {
  const lab = L.labels.find((l) => l.key === (typeof i === "number" ? "pl" + i : i));
  if (!lab) return 14;
  const own = typeof i === "number" ? L.dots[i]?.at : undefined;
  const w = twOf(lab.text), h = LABEL_SIZE + 3;
  const segs: [readonly number[], readonly number[]][] = [...L.axes, ...L.lines, ...L.ticks, ...L.guides].map((l) => [l.a, l.b] as const);
  L.planes.forEach((pl) => pl.pts.forEach((a, m) => segs.push([a, pl.pts[(m + 1) % pl.pts.length]])));
  const near = (p: readonly number[]) => !!own && Math.hypot(p[0] - own[0], p[1] - own[1]) < 2;
  let d = 14;
  // im eigenen Punkt endende Striche erst ab 12 px Abstand vom Punkt zählen
  const cut = (p: readonly number[], q: readonly number[]): readonly number[] => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return l <= 12 ? q : [p[0] + ((q[0] - p[0]) * 12) / l, p[1] + ((q[1] - p[1]) * 12) / l]; };
  for (const [a0, b0] of segs) {
    if (near(a0) && near(b0)) continue;
    const a = near(a0) ? cut(a0, b0) : a0, b = near(b0) ? cut(b0, a0) : b0;
    d = Math.min(d, dRectSeg(lab.x, lab.y, w, h, a, b));
  }
  // andere Namen: Abstand der Rechtecke (Überdeckung zählt stark negativ); fremde Punkte
  for (const o of L.labels) if (o.key !== lab.key) {
    const ow = o.key.startsWith("name") ? 24 : twOf(o.text);
    const gx = Math.abs(lab.x - o.x) - (w + ow) / 2, gy = Math.abs(lab.y - o.y) - h;
    d = Math.min(d, gx < 0 && gy < 0 ? -20 : Math.max(gx, gy));
  }
  L.dots.forEach((dt, j) => { if (j !== i) d = Math.min(d, dRectSeg(lab.x, lab.y, w, h, dt.at, dt.at) - 4); });

  return d;
}
/** kleinster Freiraum (px, höchstens 14) aller Punktnamen im fertigen Layout (Breite avail) – unter etwa 2 px berührt ein Name einen fremden Strich */
export function minLabelClear(c: Coord3Content, avail = 560): number {
  const L = coord3Layout(c, avail);
  return Math.min(14, ...(c.points ?? []).flatMap((p, i) => (p.label ? [clearOf(L, i)] : [])));
}
/**
 * Lage der Punktnamen nachbessern (P10/P11, Runde 5): Jeder Name, der einen fremden Strich (Achse, Achsenstrich, Kante)
 * oder einen anderen Namen berührt, bekommt die Kompasslage mit dem größten Freiraum. Der Fingerabdruck bleibt (keyAs).
 */
export function freePlaces(c: Coord3Content | null, avails: number[] = [300, 340, 380, 460, 560], need = 4): Coord3Content | null {
  if (!c?.points?.some((p) => p.label)) return c;
  // Freiraum des Namens i und der übrigen Namen, jeweils der schlechtere Wert über alle Bildbreiten (Handy, Desktop)
  // Achsen, Achsenstriche, fremde Namen und Punkte zählen voll; Strecken und Ebenenkanten nur schwach (ein Name an
  // einem Spurpunkt mitten in seinem Ebenenstück berührt immer eine Kante – das ist erträglich, Achsenstriche nicht)
  const hard = (L: ReturnType<typeof coord3Layout>, i: number) => {
    const lab = L.labels.find((l) => l.key === "pl" + i);
    if (!lab) return 14;
    const w = twOf(lab.text), h = LABEL_SIZE + 3;
    let d = 14;
    for (const l of [...L.axes, ...L.ticks]) d = Math.min(d, dRectSeg(lab.x, lab.y, w, h, l.a, l.b));
    for (const o of L.labels) if (o.key !== lab.key) {
      const ow = o.key.startsWith("name") ? 24 : twOf(o.text);
      const gx = Math.abs(lab.x - o.x) - (w + ow) / 2, gy = Math.abs(lab.y - o.y) - h;
      d = Math.min(d, gx < 0 && gy < 0 ? -20 : Math.max(gx, gy));
    }
    L.dots.forEach((dt, j) => { if (j !== i) d = Math.min(d, dRectSeg(lab.x, lab.y, w, h, dt.at, dt.at) - 4); });
    return d + 0.25 * Math.min(clearOf(L, i), d);
  };
  type Layout = ReturnType<typeof coord3Layout>;
  const layouts = (f: Coord3Content): Layout[] => avails.map((av) => coord3Layout(f, av));
  /** kleinster Freiraum des Namens i über alle Bildbreiten */
  const ownOf = (Ls: Layout[], i: number) => Ls.reduce((d, L) => Math.min(d, hard(L, i)), 99);
  /** kleinster Freiraum der übrigen Namen über alle Bildbreiten */
  const restOf = (f: Coord3Content, Ls: Layout[], i: number) => {
    let rest = 99;
    for (const L of Ls) f.points!.forEach((q, j) => { if (q.label && j !== i) rest = Math.min(rest, hard(L, j)); });
    return rest;
  };
  /**
   * Freiraum des Namens i in f, wenn er über minOwn liegt und kein anderer Name unter minRest fällt, sonst null. Bricht bei der
   * ersten Bildbreite ab, die das ausschließt (der Freiraum über alle Breiten ist ein Minimum und kann nur kleiner werden).
   */
  const better = (f: Coord3Content, i: number, minOwn: number, minRest: number): number | null => {
    let own = 99;
    for (const av of avails) {
      const L = coord3Layout(f, av);
      own = Math.min(own, hard(L, i));
      if (!(own > minOwn)) return null;
      if (f.points!.some((q, j) => q.label && j !== i && !(hard(L, j) >= minRest))) return null;
    }
    return own;
  };
  const optimize = (start: Coord3Content) => {
    let cur = start, curL = layouts(cur);
    for (let round = 0; round < 2; round++) {
      let changed = false;
      cur.points!.forEach((p, i) => {
        if (!p.label) return;
        let best = ownOf(curL, i), bestC = cur;
        if (best >= need) return;
        // die anderen Namen dürfen nicht schlechter werden
        const minRest = Math.min(restOf(cur, curL, i), need);
        for (const place of COMPASS) {
          if (place === p.place) continue;
          const tryC = { ...cur, points: cur.points!.map((q, j) => (j === i ? { ...q, place } : q)) };
          const own = better(tryC, i, best + 0.5, minRest);
          if (own !== null) { best = own; bestC = tryC; }
        }
        if (bestC !== cur) { cur = bestC; curL = layouts(cur); changed = true; }
      });
      if (!changed) break;
    }
    // auch Achsennamen, Pfeilnamen und Ebenennamen frei (sonst wandert das Problem nur zu einem anderen Namen)
    // Gesamtwert: je Bildbreite der kleinste Freiraum aller Namen (Punkte, Achsen, Pfeile, Ebenen), über die Breiten gemittelt
    // (bei 300 px ist oft nichts ganz frei – ein Minimum über alle Breiten unterschiede die Ansichten nicht mehr)
    const worst = curL.reduce((sum, L) => {
      const v = Math.min(axisNameClear(L), segLabelClear(L), planeLabelClear(L), ownSegNear(L), ...cur.points!.flatMap((p, i) => (p.label ? [hard(L, i)] : [])));
      return sum + Math.max(-10, Math.min(8, v));
    }, 0) / avails.length;
    return { f: cur, worst };
  };
  let best = optimize(tipsFree(c));
  // reicht die Lage der Namen nicht: weitere Ansichten (nicht entartet), jeweils mit eigener Lage der Namen
  if (best.worst < need) {
    const { keyAs: _k, ...plain } = c;
    for (const depth of [undefined, 0.9, 1, 0.5]) for (const angle of [30, 60, 35, 55, 25, 65, 20, 40, 50, 45, 70]) {
      const f: Coord3Content = tipsFree({ ...plain, angle, ...(depth ? { depth } : {}) });
      if (f.angle === c.angle && f.depth === c.depth) continue;
      if (!(spaceOk(f) && spaceClean(f) && offAxes(f))) continue;
      // Ebenenstücke kaum flacher als bisher (Spielraum 0,07; ab 0,6 der wahren Fläche gilt ein Stück als breit genug)
      if (planeShrink(f) < Math.min(planeShrink(c) - 0.07, 0.6)) continue;
      const r = optimize(f);
      if (r.worst > best.worst + 1) best = r;
      if (best.worst >= need) break;
    }
  }
  const cur = best.f;
  return cur === c ? c : { ...cur, keyAs: c.keyAs ?? [c] };
}
/**
 * Achsenspitzen frei (Runde 5): Liegt ein Punkt im Bild nahe an der Spitze einer Achse (z. B. C an der Pfeilspitze von x₁,
 * „x₁“ und „C“ übereinander), wird diese Achse um zwei Einheiten verlängert.
 */
function tipsFree(c: Coord3Content): Coord3Content {
  const { pos, neg } = coord3Axes(c);
  const P = (p: readonly number[]) => project3(p, c.depth, c.angle);
  const np = [...pos] as [number, number, number];
  let changed = false;
  for (let k = 0; k < 3; k++) {
    const tip: V3 = [0, 0, 0]; tip[k] = pos[k] + 0.5;
    const t = P(tip);
    if ((c.points ?? []).some((p) => { const q = P(p.at); return Math.hypot(q[0] - t[0], q[1] - t[1]) < 1.3; })) { np[k] = pos[k] + 2; changed = true; }
  }
  return changed ? { ...c, axes: { pos: np, neg } } : c;
}
/** Pfeil- und Streckennamen nahe am eigenen Strich (Runde 5): 14 bis 10 px Abstand, darüber je px weniger */
function ownSegNear(L: ReturnType<typeof coord3Layout>): number {
  let d = 14;
  for (const lab of L.labels) {
    const m = /^(sl|vl)(\d+)$/.exec(lab.key);
    if (!m) continue;
    const key = (m[1] === "sl" ? "s" : "v") + m[2];
    const own = L.lines.filter((l) => l.key === key || l.key.startsWith(key + "-"));
    if (!own.length) continue;
    const w = twOf(lab.text), h = LABEL_SIZE + 3;
    const dist = Math.min(...own.map((l) => dRectSeg(lab.x, lab.y, w, h, l.a, l.b)));
    d = Math.min(d, 14 - Math.max(0, dist - 10));
  }
  return d;
}
/** Namen an Pfeilen/Strecken (sl…): Abstand zu Achsen und Achsenstrichen (die eigene Strecke zählt nicht) */
function segLabelClear(L: ReturnType<typeof coord3Layout>): number {
  let d = 14;
  for (const lab of L.labels) {
    if (!lab.key.startsWith("sl") && !lab.key.startsWith("vl") && !lab.key.startsWith("ll")) continue;
    const w = twOf(lab.text), h = LABEL_SIZE + 3;
    for (const l of [...L.axes, ...L.ticks]) d = Math.min(d, dRectSeg(lab.x, lab.y, w, h, l.a, l.b));
  }
  return d;
}
/** Achsennamen x₁, x₂, x₃: Abstand zu Strecken, Geraden, Ebenenkanten und Punkten der Zeichnung */
function axisNameClear(L: ReturnType<typeof coord3Layout>): number {
  let d = 14;
  const segs: [readonly number[], readonly number[]][] = L.lines.map((l) => [l.a, l.b] as const);
  L.planes.forEach((pl) => pl.pts.forEach((a, m) => segs.push([a, pl.pts[(m + 1) % pl.pts.length]])));
  for (const lab of L.labels) {
    if (!lab.key.startsWith("name")) continue;
    for (const [a, b] of segs) d = Math.min(d, dRectSeg(lab.x, lab.y, 22, 22, a, b));
    for (const dt of L.dots) d = Math.min(d, dRectSeg(lab.x, lab.y, 22, 22, dt.at, dt.at) - 4);
  }
  return d;
}
/** Namen der Ebenenstücke: Abstand zu Achsen, Strichen, Strecken, allen Ebenenkanten (auch der eigenen) und Punkten */
function planeLabelClear(L: ReturnType<typeof coord3Layout>): number {
  let d = 14;
  const segs: [readonly number[], readonly number[]][] = [...L.axes, ...L.ticks, ...L.lines].map((l) => [l.a, l.b] as const);
  L.planes.forEach((pl) => pl.pts.forEach((a, m) => segs.push([a, pl.pts[(m + 1) % pl.pts.length]])));
  for (const lab of L.labels) {
    if (!lab.key.startsWith("pll")) continue;
    const w = twOf(lab.text), h = LABEL_SIZE + 3;
    for (const [a, b] of segs) d = Math.min(d, dRectSeg(lab.x, lab.y, w, h, a, b));
    for (const dt of L.dots) d = Math.min(d, dRectSeg(lab.x, lab.y, w, h, dt.at, dt.at) - 4);
  }
  return d;
}
/** kleinster Abstand zweier Namen (ohne Achsennamen untereinander) */
function labelGap(L: ReturnType<typeof coord3Layout>): number {
  let d = 14;
  const ls = L.labels;
  for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) {
    const a = ls[i], b = ls[j];
    if (a.key.startsWith("name") && b.key.startsWith("name")) continue;
    const wa = a.key.startsWith("name") ? 24 : twOf(a.text), wb = b.key.startsWith("name") ? 24 : twOf(b.text);
    const gx = Math.abs(a.x - b.x) - (wa + wb) / 2, gy = Math.abs(a.y - b.y) - (LABEL_SIZE + 3);
    d = Math.min(d, Math.max(gx, gy));
  }
  return d;
}
/** Ecken von Ebenenstücken und Enden von Geradenstücken, die im Bild auf einer fremden Achse liegen (Anzahl) */
function cornersOnAxes(c: Coord3Content): number {
  const { pos, neg } = coord3Axes(c);
  const pts: (readonly number[])[] = [];
  for (const pl of c.planes ?? []) pts.push(...(pl.points ?? [pl.p, addV(pl.p, pl.u), addV(addV(pl.p, pl.u), pl.v), addV(pl.p, pl.v)]));
  for (const l of c.lines ?? []) { const [t0, t1] = l.range ?? [-1, 1]; pts.push(addV(l.p, mulV(l.u, t0)), addV(l.p, mulV(l.u, t1))); }
  let n = 0;
  for (const p of pts) {
    const q = project3(p, c.depth, c.angle);
    for (let k = 0; k < 3; k++) {
      if ([0, 1, 2].every((j) => j === k || Math.abs(p[j]) < 1e-6)) continue;
      const a: V3 = [0, 0, 0], b: V3 = [0, 0, 0]; a[k] = -neg[k]; b[k] = pos[k] + 0.5;
      if (dSeg(q, project3(a, c.depth, c.angle), project3(b, c.depth, c.angle)) < 0.15) n++;
    }
  }
  return n;
}
/** Geraden- und Streckenstücke, die im Bild eine Achse kreuzen, ohne sie im Raum zu treffen (Anzahl; wirkt wie ein Schnittpunkt) */
function falseAxisCrossings(c: Coord3Content): number {
  const { pos, neg } = coord3Axes(c);
  const strokes: [V3, V3][] = [
    ...(c.lines ?? []).map((l) => { const [t0, t1] = l.range ?? [-1, 1]; return [addV(l.p, mulV(l.u, t0)), addV(l.p, mulV(l.u, t1))] as [V3, V3]; }),
    ...(c.segments ?? []).filter((q) => !q.dashed).map((q) => [q.from as V3, q.to as V3] as [V3, V3]),
  ];
  const P = (p: readonly number[]) => project3(p, c.depth, c.angle);
  const cr = (o: readonly number[], a: readonly number[], b: readonly number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  let n = 0;
  for (const [a3, b3] of strokes) for (let k = 0; k < 3; k++) {
    const e0: V3 = [0, 0, 0], e1: V3 = [0, 0, 0]; e0[k] = -neg[k]; e1[k] = pos[k] + 0.5;
    const a = P(a3), b = P(b3), p = P(e0), q = P(e1);
    if (!(cr(a, b, p) * cr(a, b, q) < 0 && cr(p, q, a) * cr(p, q, b) < 0)) continue;
    // trifft das Stück die Achse im Raum? (Abstand der Geraden)
    const u = subV(b3, a3), ax: V3 = [0, 0, 0]; ax[k] = 1;
    const w = crossV(u, ax), lw = Math.sqrt(n2V(w));
    const dist = lw < 1e-9 ? Math.sqrt(n2V(crossV(a3, ax))) : Math.abs(dotV(a3, w)) / lw;
    if (dist > 0.15) n++;
  }
  return n;
}
/** Scheinbare Treffpunkte mit Achsen (Ecken auf fremden Achsen, Kreuzungen ohne Schnitt) in den üblichen Ansichten zusammen */
export function axisClashes(c: Omit<Coord3Content, "t">): number {
  let n = 0;
  for (const angle of [45, 30, 35, 60]) { const f = { ...c, t: "coord3" as const, angle }; n += cornersOnAxes(f) + falseAxisCrossings(f); }
  return n;
}
/**
 * Ansicht mit freien Namen (Runde 3): Liegt ein Punktname auf einem fremden Strich oder ein Pfeilname auf einer Achse,
 * weitere Winkel und Verkürzungen der x₁-Achse prüfen (nicht entartet) und die freieste nehmen. Fingerabdruck bleibt.
 */
export function clearView(c: Coord3Content | null, avail: number | number[] = 560, o: { area?: number; /** Gewicht gegen stark verkürzte Pfeile (Bildlänge / wahre Länge unter 0,8) */ arrows?: number } = {}): Coord3Content | null {
  if (!c) return c;
  const arrowShrink = (f: Coord3Content) => (f.segments ?? []).filter((q) => q.arrow).reduce((sum, q) => {
    const l3 = Math.sqrt(n2V(subV(q.to as V3, q.from as V3)));
    const a = project3(q.from, f.depth, f.angle), b = project3(q.to, f.depth, f.angle);
    return l3 < 1e-9 ? sum : sum + Math.max(0, 0.8 - Math.hypot(b[0] - a[0], b[1] - a[1]) / l3);
  }, 0);
  // billiger Teil (ohne Layout): Ecken auf fremden Achsen, scheinbare Achsentreffer, schmale Ebenenstücke, Punkte auf Achsen
  const cheap = (f: Coord3Content) => -6 * cornersOnAxes(f) - 4 * falseAxisCrossings(f) - (o.area ? o.area * Math.max(0, 0.45 - planeShrink(f)) : 0) - (o.arrows ? o.arrows * arrowShrink(f) : 0);
  // teurer Teil: Freiraum der Namen im fertigen Layout; unter 6 px zählt jeder Pixel
  // mehrere Breiten (Runde 5): der schlechteste Wert zählt – im Lösungsweg und am Handy ist das Bild nur etwa 300 px breit
  const freeOf = (f: Coord3Content) => {
    const free = Math.min(...(Array.isArray(avail) ? avail : [avail]).map((av) => {
      const L = coord3Layout(f, av);
      return Math.min(segLabelClear(L), axisNameClear(L), planeLabelClear(L), labelGap(L), ...(f.points ?? []).flatMap((p, i) => (p.label ? [clearOf(L, i)] : [])));
    }));
    return Math.min(free, 6) + 0.1 * free;
  };
  let best = c, bestSc = cheap(c) + freeOf(c);
  if (bestSc >= 6 + 0.6) return c;
  const { keyAs, ...plain } = c;
  const cands: { f: Coord3Content; ub: number }[] = [];
  for (const depth of [undefined, 0.9, ...(o.area ? [0.5] : [])]) for (const angle of [45, 30, 60, 35, 55, 25, 65, 20, 40, 50]) {
    const f: Coord3Content = { ...plain, angle, ...(depth ? { depth } : {}) };
    // obere Schranke: Freiraum höchstens 6 + 1,4
    cands.push({ f, ub: cheap(f) - (offAxes(f) ? 0 : 5) + 7.4 });
  }
  cands.sort((x, y) => y.ub - x.ub);
  for (const { f, ub } of cands) {
    if (ub <= bestSc + 1.5) break;
    if (!(spaceOk(f) && spaceClean(f))) continue;
    const sc = ub - 7.4 + freeOf(f);
    if (sc > bestSc + 1.5) { best = { ...f, keyAs: keyAs ?? [c] }; bestSc = sc; }
  }
  return best;
}

// Für P10/P11 (Phase 2, Runde 2): dieselben Bilder, aber mit der ruhigsten Ansicht (tidy) – P12 nutzt weiter die alte Wahl
export const r3dTidy = (o: R3dSpec, opt: { numbers?: boolean; rotatable?: boolean; fit?: number } & TidyOpt = {}) => r3dFig(o, { ...opt, tidy: true });
export const pairTidy = (g: Parameters<typeof pairFig>[0], h: Parameters<typeof pairFig>[1], o: Parameters<typeof pairFig>[2] = {}) => pairFig(g, h, { ...o, tidy: true });
export const flightTidy = (pts0: Parameters<typeof flightFig>[0], path0: Parameters<typeof flightFig>[1], ground = "Boden") => flightFig(pts0, path0, ground, true);
/** Bildbreiten für clearView/freePlaces (Runde 5): Lösungsweg und Handy (etwa 300 px), Handy breit, Desktop */
export const W_NARROW = [300, 340, 380, 460, 560];
/**
 * Ansicht für Winkelbögen (Runde 5): Der Name des Bogens (z. B. δ, φ) soll nicht auf einer Achse stehen und der Winkel
 * im Bild nicht zu einem schmalen Spalt zusammenfallen. Bewertet ohne Layout (Bildeinheiten); Fingerabdruck bleibt.
 */
export function angleView(c: Coord3Content | null): Coord3Content | null {
  if (!c?.angles?.length) return c;
  const sc = (f: Coord3Content) => {
    const P = (p: readonly number[]) => project3(p, f.depth, f.angle);
    const { pos, neg } = coord3Axes(f);
    const axes = [0, 1, 2].map((k) => { const a: V3 = [0, 0, 0], b: V3 = [0, 0, 0]; a[k] = -neg[k]; b[k] = pos[k] + 0.5; return [P(a), P(b)] as const; });
    let s = 99;
    for (const g of f.angles!) {
      const ua = subV(g.a as V3, g.at as V3), ub = subV(g.b as V3, g.at as V3);
      const na = Math.sqrt(n2V(ua)), nb = Math.sqrt(n2V(ub));
      if (na < 1e-9 || nb < 1e-9) continue;
      const bis = addV(mulV(ua, 1 / na), mulV(ub, 1 / nb));
      const nbis = Math.sqrt(n2V(bis)) || 1;
      const r = g.r ?? 0.6;
      // der Name steht etwas außerhalb des Bogens (Lage je nach Platz): mehrere Stellen auf der Winkelhalbierenden prüfen
      const labs = [1.2, 1.6, 2.1].map((t) => P(addV(g.at as V3, mulV(bis, (t * r) / nbis))));
      const A = P(g.at), a2 = P(g.a), b2 = P(g.b);
      const v1 = [a2[0] - A[0], a2[1] - A[1]], v2 = [b2[0] - A[0], b2[1] - A[1]];
      const open = Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / ((Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1])) || 1))));
      const dAx = Math.min(...labs.flatMap((lab) => axes.map(([a, b]) => dSeg(lab, a, b))));
      s = Math.min(s, Math.min(dAx, 0.8) + Math.min(open / 0.6, 1));
    }
    return s;
  };
  const base = sc(c);
  if (base >= 1.75) return c;
  const { keyAs, ...plain } = c;
  let best = c, bestSc = base;
  for (const depth of [undefined, 0.9, 0.5]) for (const angle of [45, 30, 60, 35, 55, 25, 65, 20, 40, 50]) {
    const f: Coord3Content = { ...plain, angle, ...(depth ? { depth } : {}) };
    if (!(spaceOk(f) && spaceClean(f) && offAxes(f))) continue;
    const v = sc(f);
    if (v > bestSc + 0.15) { best = { ...f, keyAs: keyAs ?? [c] }; bestSc = v; }
  }
  return best;
}
/**
 * Ebenenstück als breite Fläche (Runde 5): Erscheint ein Ebenenstück im Bild stark verkürzt (unter min der wahren Fläche,
 * z. B. eine senkrechte Ebene als schmaler Streifen), die nicht entartete Ansicht mit der breitesten Fläche nehmen.
 */
export function broadView(c: Coord3Content | null, min = 0.6): Coord3Content | null {
  if (!c?.planes?.length || planeShrink(c) >= min) return c;
  const { keyAs, ...plain } = c;
  let best = c, bestSc = planeShrink(c);
  for (const depth of [undefined, 0.9, 1, 0.5]) for (const angle of [45, 30, 60, 35, 55, 25, 65, 20, 40, 50, 70]) {
    const f: Coord3Content = { ...plain, angle, ...(depth ? { depth } : {}) };
    if (!(spaceOk(f) && spaceClean(f) && offAxes(f))) continue;
    const v = planeShrink(f);
    if (v > bestSc + 0.08) { best = { ...f, keyAs: keyAs ?? [c] }; bestSc = v; }
  }
  return best;
}
/** Verkürzung der Ebenenstücke im Bild (kleinste Bildfläche / wahre Fläche), für Bausteine außerhalb dieser Datei */
export const planeShrinkOf = (c: Coord3Content): number => planeShrink(c);
