// Jahrgang 12/13 · Kapitel 5: Skizzen im Schrägbild (coord3) für Aufgabe und Lösungsweg, Prüfung auf entartete Bilder.
// Skizzen in der Aufgabe tragen keyAs: [] – sie zählen nicht zum Fingerabdruck (taskKey bleibt stabil).

import type { Content, Coord3Content, Coord3Plane } from "../types";
import { coord3Axes, coord3Layout, project3 } from "@schule/luecken/src/ui/content/coord3Layout";
import { labelChars } from "@schule/luecken/src/ui/content/vecLabelParse";
import { W, space, spaceDistinct, spaceOk, type V3 } from "./util-k12-k5";

type XY = [number, number];
const pr = (c: Coord3Content, p: readonly number[]): XY => project3(p, c.depth, c.angle);
const len = (a: XY, b: XY) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const same = (a: XY, b: XY) => len(a, b) < 1e-6;

/** Abstand eines Punktes q von der Strecke ab und Lage t (0…1) des Fußpunkts */
function distSeg(q: XY, a: XY, b: XY): { d: number; t: number } {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l2));
  return { d: Math.hypot(q[0] - (a[0] + t * dx), q[1] - (a[1] + t * dy)), t };
}

/**
 * Schrägbild ohne Entartung: keine zwei Punkte auf demselben Bildpunkt, keine zwei Strecken (teilweise) aufeinander,
 * kein Punkt mitten auf einer fremden Strecke, keine zwei Kanten an einer Ecke unter 8° (fast in einer Flucht).
 */
export function spaceClean(c: Coord3Content): boolean {
  if (!spaceDistinct(c)) return false;
  const segs = (c.segments ?? []).map((s) => [pr(c, s.from), pr(c, s.to)] as [XY, XY]);
  for (let i = 0; i < segs.length; i++) {
    for (let j = i + 1; j < segs.length; j++) {
      const [a, b] = segs[i], [p, q] = segs[j];
      const u: XY = [b[0] - a[0], b[1] - a[1]], v: XY = [q[0] - p[0], q[1] - p[1]];
      const lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]);
      if (lu < 1e-9 || lv < 1e-9) continue;
      const sin = Math.abs(u[0] * v[1] - u[1] * v[0]) / (lu * lv);
      // gemeinsame Ecke: Winkel
      const shared = same(a, p) ? [1, 1] : same(a, q) ? [1, -1] : same(b, p) ? [-1, 1] : same(b, q) ? [-1, -1] : null;
      if (shared) {
        const cos = (shared[0] * shared[1] * (u[0] * v[0] + u[1] * v[1])) / (lu * lv);
        if (cos > Math.cos((8 * Math.PI) / 180)) return false;
        continue;
      }
      if (sin < 0.03 && distSeg(p, a, b).d < 0.06) {
        // parallel und auf einer Geraden: überlappen sie?
        const tp = ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / lu, tq = ((q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1]) / lu;
        const lo = Math.max(0, Math.min(tp, tq)), hi = Math.min(lu, Math.max(tp, tq));
        if (hi - lo > 0.1) return false;
      }
    }
  }
  for (const pt of c.points ?? []) {
    const q = pr(c, pt.at);
    for (const [a, b] of segs) {
      if (same(q, a) || same(q, b)) continue;
      if (distSeg(q, a, b).d < 0.07) return false;
    }
  }
  return true;
}

/** Schrägbild mit Prüfung (Lint, getrennte Punkte, nicht entartet) – sonst null */
export function sketch(c: Omit<Coord3Content, "t">): Coord3Content | null {
  const fig = space({ numbers: false, ...c });
  return spaceOk(fig) && spaceClean(fig) ? fig : null;
}
/** Skizze, die nicht zum Fingerabdruck (taskKey) zählt */
export const unkeyed = (c: Coord3Content): Coord3Content => ({ ...c, keyAs: [] });

/** Zeile des Lösungswegs mit Skizze (Spalte „Rechnung / Bild“); ohne Skizze eine gewöhnliche Zeile */
export function Wfig(title: string, text: string, fig: Content | null, math?: string, calc?: string[]) {
  const line = W(title, text, math, calc);
  return fig ? { ...line, show: [fig] } : line;
}

/** Koordinatenebene x_k = 0 als Ebenenstück, in den beiden anderen Richtungen von −m bis m */
export function zeroPlane(k: number, m: readonly number[], color: Coord3Plane["color"] = "accent"): Coord3Plane {
  const [i, j] = [0, 1, 2].filter((x) => x !== k);
  const at = (a: number, b: number): V3 => { const p: V3 = [0, 0, 0]; p[i] = a; p[j] = b; return p; };
  return { points: [at(-m[i], -m[j]), at(m[i], -m[j]), at(m[i], m[j]), at(-m[i], m[j])], color };
}

/**
 * Kein Punkt scheint im Schrägbild auf einer Achse zu liegen, auf der er nicht liegt (z. B. A über der x₃-Achse, C auf dem
 * Bild der x₂-Achse): Abstand des Bildpunkts vom Bild jeder fremden Achse mindestens 0,3 Einheiten.
 */
export function offAxes(c: Coord3Content): boolean {
  const { pos, neg } = coord3Axes(c);
  for (const pt of c.points ?? []) {
    const q = pr(c, pt.at);
    for (let k = 0; k < 3; k++) {
      // liegt wirklich auf der Achse k (oder im Ursprung)
      if ([0, 1, 2].every((j) => j === k || Math.abs(pt.at[j]) < 1e-9)) continue;
      const a: V3 = [0, 0, 0], b: V3 = [0, 0, 0];
      a[k] = -neg[k]; b[k] = pos[k] + 0.5;
      if (distSeg(q, pr(c, a), pr(c, b)).d < 0.3) return false;
    }
  }
  return true;
}

/** Ebenenstücke deutlich als Fläche (nicht fast von der Kante gesehen): Sinus zwischen den Bildkanten an einer Ecke ≥ minSin */
export function planesOpen(c: Coord3Content, minSin = 0.5): boolean {
  for (const pl of c.planes ?? []) {
    const pts = pl.points ? pl.points : [pl.p, [0, 1, 2].map((k) => pl.p[k] + pl.u[k]), [0, 1, 2].map((k) => pl.p[k] + pl.v[k])];
    if (pts.length < 3) continue;
    // größte Fläche eines Dreiecks aus Ecken im Verhältnis zu den Kantenlängen (robust für Vielecke)
    const q = pts.map((p) => pr(c, p));
    let best = 0;
    for (let i = 0; i < q.length; i++) {
      const a = q[i], b = q[(i + 1) % q.length], d = q[(i + q.length - 1) % q.length];
      const u: XY = [b[0] - a[0], b[1] - a[1]], v: XY = [d[0] - a[0], d[1] - a[1]];
      const lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]);
      if (lu > 1e-9 && lv > 1e-9) best = Math.max(best, Math.abs(u[0] * v[1] - u[1] * v[0]) / (lu * lv));
    }
    if (best < minSin) return false;
  }
  return true;
}

type Seg3D = [readonly number[], readonly number[]];
/** Striche des Inhalts (Strecken, Pfeile, Geradenstücke) im Raum */
function strokes3(c: Coord3Content): Seg3D[] {
  const add = (p: readonly number[], v: readonly number[], t: number) => p.map((x, k) => x + t * v[k]);
  return [
    ...(c.segments ?? []).map((s): Seg3D => [s.from, s.to]),
    ...(c.vectors ?? []).map((v): Seg3D => { const a = v.at ?? [0, 0, 0]; return [a, add(a, v.v, 1)]; }),
    ...(c.lines ?? []).map((l): Seg3D => { const [t0, t1] = l.range ?? [-1, 1]; return [add(l.p, l.u, t0), add(l.p, l.u, t1)]; }),
  ];
}
/** kleinster Abstand zweier Strecken (2D oder 3D; nach Ericson, Real-Time Collision Detection 5.1.9) */
function segDist(a: Seg3D, b: Seg3D): number {
  const d1 = a[1].map((x, k) => x - a[0][k]), d2 = b[1].map((x, k) => x - b[0][k]), r = a[0].map((x, k) => x - b[0][k]);
  const dt = (x: number[], y: number[]) => x.reduce((acc, v, k) => acc + v * y[k], 0);
  const A = dt(d1, d1), E = dt(d2, d2), F = dt(d2, r);
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  let s = 0, t = 0;
  if (A < 1e-12 && E < 1e-12) { s = 0; t = 0; }
  else if (A < 1e-12) { s = 0; t = clamp(F / E); }
  else {
    const C = dt(d1, r);
    if (E < 1e-12) { t = 0; s = clamp(-C / A); }
    else {
      const B = dt(d1, d2), den = A * E - B * B;
      s = den > 1e-12 ? clamp((B * F - C * E) / den) : 0;
      t = (B * s + F) / E;
      if (t < 0) { t = 0; s = clamp(-C / A); } else if (t > 1) { t = 1; s = clamp((B - C) / A); }
    }
  }
  return Math.hypot(...a[0].map((x, k) => x + s * d1[k] - (b[0][k] + t * d2[k])));
}
/**
 * Unruhe eines Schrägbilds (kleiner = besser), für die Wahl der Ansicht: Striche, die sich im Raum nicht treffen, aber im Bild
 * kreuzen oder berühren (wirkt wie „schneidend“); Punkte dicht an fremden Strichen oder an Achsennamen; Namen, die auf
 * Achsen, Teilstrichen oder Linien liegen oder an andere Namen stoßen.
 */
export function figBadness(c: Coord3Content): number {
  let bad = 0;
  const s3 = strokes3(c);
  const s2 = s3.map(([a, b]): Seg3D => [pr(c, a), pr(c, b)]);
  for (let i = 0; i < s3.length; i++) for (let j = i + 1; j < s3.length; j++) {
    if (segDist(s3[i], s3[j]) < 0.05) continue;
    const d2 = segDist(s2[i], s2[j]);
    if (d2 < 0.12) bad += 25; else if (d2 < 0.3) bad += 8;
  }
  // stark verkürzte Striche (fast in Blickrichtung): Richtung und Länge sind im Bild nicht zu erkennen
  s3.forEach((s, i) => {
    const l3 = Math.hypot(...s[1].map((x, k) => x - s[0][k])), l2 = Math.hypot(...s2[i][1].map((x, k) => x - s2[i][0][k]));
    if (l3 > 0.3 && l2 < 0.4 * l3) bad += 15;
  });
  // Striche, die im Bild durch den Ursprung laufen oder ein Stück auf einer Achse liegen (ohne es im Raum zu tun)
  const { pos, neg } = coord3Axes(c);
  const O2 = pr(c, [0, 0, 0]);
  s3.forEach((s, i) => {
    if (segDist(s, [[0, 0, 0], [0, 0, 0]]) > 0.05 && segDist(s2[i], [O2, O2]) < 0.3) bad += 15;
    for (let k = 0; k < 3; k++) {
      const a = [0, 0, 0], b = [0, 0, 0]; a[k] = -neg[k]; b[k] = pos[k] + 0.5;
      const ax2: Seg3D = [pr(c, a), pr(c, b)];
      let near = 0, n = 12;
      for (let m = 0; m <= n; m++) {
        const t = m / n, p3 = s[0].map((x, j) => x + t * (s[1][j] - x));
        if (segDist([p3, p3], [a, b]) > 0.05 && segDist([pr(c, p3), pr(c, p3)], ax2) < 0.15) near++;
      }
      if (near >= 4) bad += 20;
    }
  });
  for (const pt of c.points ?? []) {
    const q = pr(c, pt.at);
    s3.forEach((s, i) => { if (segDist([pt.at, pt.at], s) > 0.05 && segDist([q, q], s2[i]) < 0.18) bad += 10; });
  }
  // benannte Punkte, die im Bild dicht beieinander liegen (wirken wie ein Punkt, Namen drängen sich)
  const named = (c.points ?? []).filter((p) => p.label);
  for (let i = 0; i < named.length; i++) for (let j = i + 1; j < named.length; j++) {
    const a = pr(c, named[i].at), b = pr(c, named[j].at);
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.6) bad += 20;
  }
  const lay = coord3Layout(c, 560);
  const u = lay.u;
  // Punkte dicht an Achsennamen – schmal (Handy) geprüft, dort liegen sie am engsten
  const layS = coord3Layout(c, 340);
  const names = layS.labels.filter((l) => l.cls === "c3-axisname").map((l) => [l.x, l.y] as const);
  for (const d of layS.dots) for (const [x, y] of names) { const dd = Math.hypot(d.at[0] - x, d.at[1] - y); if (dd < 26) bad += 25; else if (dd < 38) bad += 12; }
  const segs: (readonly [readonly number[], readonly number[]])[] = [...lay.axes.map((l) => [l.a, l.b] as const), ...lay.ticks.map((t) => [t.a, t.b] as const), ...lay.lines.map((l) => [l.a, l.b] as const)];
  const own = lay.labels.filter((l) => l.cls.startsWith("c3-label"));
  const boxOf = (l: (typeof lay.labels)[number]) => { const w = l.cls === "c3-axisname" ? 18 : l.cls === "c3-num" ? labelChars(l.text) * 8 + 4 : labelChars(l.text) * 10.5 + 4, h = l.cls === "c3-num" ? 14 : 18; return { x: l.x - w / 2, y: l.y - h / 2, w, h }; };
  for (const l of own) {
    const b = boxOf(l);
    for (const [a, e] of segs) {
      const len = Math.hypot(e[0] - a[0], e[1] - a[1]), n = Math.max(2, Math.ceil(len / 3));
      for (let i = 0; i <= n; i++) { const x = a[0] + ((e[0] - a[0]) * i) / n, y = a[1] + ((e[1] - a[1]) * i) / n; if (x > b.x + 1 && x < b.x + b.w - 1 && y > b.y + 1 && y < b.y + b.h - 1) { bad += 4; break; } }
    }
    for (const o of lay.labels) if (o !== l) { const p = boxOf(o); if (b.x < p.x + p.w && p.x < b.x + b.w && b.y < p.y + p.h && p.y < b.y + b.h) bad += o.cls.startsWith("c3-label") ? 6 : 12; }
  }
  // Stücke von Linien/Pfeilen hinter einem Ebenenstück (gestrichelt, blass): schwer zu lesen, besonders am Fuß eines Pfeils
  bad += lay.lines.filter((l) => l.hid).length * 6;
  // Linien des Inhalts durch Achsennamen
  for (const l of lay.labels.filter((x) => x.cls === "c3-axisname")) {
    const b = boxOf(l);
    for (const ln of lay.lines) {
      const [a, e] = [ln.a, ln.b], len = Math.hypot(e[0] - a[0], e[1] - a[1]), n = Math.max(2, Math.ceil(len / 3));
      for (let i = 0; i <= n; i++) { const x = a[0] + ((e[0] - a[0]) * i) / n, y = a[1] + ((e[1] - a[1]) * i) / n; if (x > b.x - 3 && x < b.x + b.w + 3 && y > b.y - 3 && y < b.y + b.h + 3) { bad += 12; break; } }
    }
  }
  bad += lay.collisions.length * 30;
  if (u < 22) bad += (22 - u) * 2;
  return bad;
}

/** Bildwinkel der x₁-Achse, die der Reihe nach versucht werden, wenn das Standardbild (45°) entartet ist */
const ANGLES = [30, 60, 35, 55, 25, 65, 20];
/** weitere Winkel, nur für die bevorzugte Wahl (keine Punkte auf fremden Achsen) */
const MORE_ANGLES = [40, 50, 15, 70, 10, 75];
/** Schrägbild ohne Entartung: zuerst Standard (45°), sonst anderer Winkel der x₁-Achse (deterministisch), sonst null; Bilder ohne Punkte auf fremden Achsen bevorzugt */
export function cleanFig(fig: Coord3Content, opt: { tidy?: boolean } = {}): Coord3Content | null {
  const find = (strict: boolean) => {
    for (const angle of [undefined, ...ANGLES]) {
      const f = angle === undefined ? fig : { ...fig, angle };
      if (spaceOk(f) && spaceClean(f) && (!strict || (offAxes(f) && planesOpen(f)))) return f;
    }
    return null;
  };
  // zweite Wahl: nur keine Punkte auf fremden Achsen (auch mit weiteren Winkeln)
  const findAxes = () => {
    for (const angle of [undefined, ...ANGLES, ...MORE_ANGLES]) {
      const f = angle === undefined ? fig : { ...fig, angle };
      if (spaceOk(f) && spaceClean(f) && offAxes(f)) return f;
    }
    return null;
  };
  const plain = find(false);
  if (!plain) return null;
  // tidy: unter allen sauberen Ansichten die ruhigste (figBadness, Punkte auf fremden Achsen und Flächen von der Kante schwer bestraft)
  const tidy = () => {
    // erst bewerten (billig), dann der Reihe nach die volle Prüfung (Lint mit Beschriftungen) – meist nur einmal
    const cands: { f: Coord3Content; sc: number; i: number }[] = [];
    [undefined, ...ANGLES, ...MORE_ANGLES].forEach((angle, i) => {
      const f = angle === undefined ? fig : { ...fig, angle };
      if (spaceClean(f)) cands.push({ f, i, sc: figBadness(f) + (offAxes(f) ? 0 : 60) + (planesOpen(f) ? 0 : 25) });
    });
    cands.sort((a, b) => a.sc - b.sc || a.i - b.i);
    return cands.find((c) => spaceOk(c.f))?.f ?? null;
  };
  const best = opt.tidy ? tidy() : find(true) ?? findAxes();
  if (!best || best.angle === plain.angle) return plain;
  // anderer Winkel als bisher: der Fingerabdruck (taskKey) bleibt der des bisherigen Bildes
  return fig.keyAs ? best : { ...best, keyAs: [plain] };
}

type Seg3 = NonNullable<Coord3Content["segments"]>[number];
/** Hervorgehobene Strecken über Grundstrecken legen: liegt eine auf einer Grundstrecke (gleiche Endpunkte, beliebige Richtung), wird diese umgefärbt statt doppelt gezeichnet (Sichtbarkeit/gestrichelt bleibt) */
export function mergeSegs(base: Seg3[], extra: Seg3[]): Seg3[] {
  const out = base.map((b) => ({ ...b }));
  const eq = (a: readonly number[], b: readonly number[]) => a.every((x, i) => x === b[i]);
  for (const e of extra) {
    const hit = out.find((b) => (eq(b.from, e.from) && eq(b.to, e.to)) || (eq(b.from, e.to) && eq(b.to, e.from)));
    if (hit) { if (e.color) hit.color = e.color; if (e.label) hit.label = e.label; } else out.push(e);
  }
  return out;
}

/** cleanFig mit der ruhigsten Ansicht (P10/P11) */
export const cleanTidy = (fig: Coord3Content): Coord3Content | null => cleanFig(fig, { tidy: true });
