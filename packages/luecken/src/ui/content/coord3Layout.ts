// Räumliches Koordinatensystem im Schrägbild (t:"coord3"): Projektion, Achsen, Beschriftungen – reines Modul ohne React
// (wird von der Ansicht, vom Lint und von Selbsttests benutzt).
// Projektion (Schulbild): x₂ nach rechts, x₃ nach oben, x₁ nach vorn-links unter 45° um den Faktor `depth` (Standard √2/2: eine Einheit = Kästchendiagonale) verkürzt.
import { labelChars } from "./vecLabelParse";
import type { Compass8, Coord3Content, Coord3Plane, Solid3Color, Vec3 } from "../../content/types";
import { axisLabelStep, buildScene, solid3Lint } from "../../content/solid3";
import { planeOccluders, projSchrag, splitBehindPlanes } from "../../content/solid3proj";

type XY = [number, number];

export const LABEL_SIZE = 17;
const NUM_SIZE = 13;

/** Bildpunkt in Einheiten (y nach oben) */
/** Kästchenregel: 1 LE auf x₁ = Diagonale eines Kästchens (x₂-Einheit = 2 Kästchen), also Verkürzung √2/2 ≈ 0,707 unter 45° */
export const DEFAULT_DEPTH = Math.SQRT1_2;

export function project3(p: readonly number[], depth = DEFAULT_DEPTH, angle = 45): XY {
  const a = (angle * Math.PI) / 180;
  return [p[1] - depth * Math.cos(a) * p[0], p[2] - depth * Math.sin(a) * p[0]];
}

const CANDIDATES: Record<Compass8, XY> = { n: [0, -1], ne: [0.8, -0.8], e: [1, 0], se: [0.8, 0.8], s: [0, 1], sw: [-0.8, 0.8], w: [-1, 0], nw: [-0.8, -0.8] };
const DEFAULT_ORDER: Compass8[] = ["ne", "nw", "se", "sw", "e", "w", "n", "s"];

export interface C3Label { key: string; cls: string; x: number; y: number; text: string; sub?: string; color?: Solid3Color }
/** hid: Stück hinter einem durchscheinenden Ebenenstück (gestrichelt, blasser); ein Pfeil sitzt nur am letzten Stück */
export interface C3Line { a: XY; b: XY; cls: string; arrow?: boolean; key: string; hid?: boolean; arrowFrom?: XY }
export interface C3Layout {
  /** viewBox */
  vx: number; vy: number; VW: number; VH: number; u: number;
  /** Bildpunkt (px) = (ox + Bild x · u, oy − Bild y · u) – für Körper, Schnitte u. a. (solid3.tsx), die in dasselbe Bild gezeichnet werden */
  ox: number; oy: number;
  planes: { key: string; pts: XY[]; cls: string; label?: C3Label }[];
  guides: { a: XY; b: XY; key: string }[];
  /** feines Gitter in der x₁x₂-Ebene (node.grid) */
  grid: { a: XY; b: XY; key: string }[];
  axes: C3Line[];
  ticks: { a: XY; b: XY; key: string }[];
  lines: C3Line[];
  dots: { at: XY; hollow: boolean; cls: string; key: string }[];
  labels: C3Label[];
  /** Beschriftungen, die sich mit anderen Beschriftungen/Punkten überdecken (nach der Suche) */
  collisions: string[];
}

interface Box { x: number; y: number; w: number; h: number }
const overlap = (a: Box, b: Box, gap = 1) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
const textW = (text: string, size = LABEL_SIZE) => labelChars(text) * size * 0.62 + 4;
const boxAt = (cx: number, cy: number, w: number, h: number): Box => ({ x: cx - w / 2, y: cy - h / 2, w, h });

/** Wie viele Stichproben einer Strecke liegen im Rechteck (Annäherung für „Linie quert Beschriftung“) */
function crossings(box: Box, lines: [XY, XY][]): number {
  let n = 0;
  const e = 1e-6; // Spielraum für Rundung
  for (const [a, b] of lines) {
    // Strecke ganz neben dem Rechteck: keine Stichprobe kann darin liegen
    if (Math.max(a[0], b[0]) < box.x - e || Math.min(a[0], b[0]) > box.x + box.w + e || Math.max(a[1], b[1]) < box.y - e || Math.min(a[1], b[1]) > box.y + box.h + e) continue;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(2, Math.ceil(len / 3));
    for (let i = 0; i <= steps; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / steps, y = a[1] + ((b[1] - a[1]) * i) / steps;
      if (x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) { n++; break; }
    }
  }
  return n;
}

const planeCorners = (pl: Coord3Plane): Vec3[] => {
  if (pl.points) return pl.points;
  const [r0, r1] = pl.r ?? [0, 1], [s0, s1] = pl.s ?? [0, 1];
  const at = (r: number, s: number): Vec3 => [0, 1, 2].map((k) => pl.p[k] + r * pl.u[k] + s * pl.v[k]) as Vec3;
  return [at(r0, s0), at(r1, s0), at(r1, s1), at(r0, s1)];
};

/** enthält der Knoten Körper, Schnittebenen, rechte Winkel, Winkelbögen, Kugelhüllen oder Maßlinien (siehe Space3Extra)? */
export const hasExtras = (node: Coord3Content): boolean => !!(node.parts?.length || node.cuts?.length || node.rights?.length || node.angles?.length || node.spheres?.length || node.dims?.length);

/** Alle Punkte des Inhalts (für Achsenlängen und Ausschnitt) */
export function coord3Points(node: Coord3Content): Vec3[] {
  const out: Vec3[] = [];
  for (const p of node.points ?? []) out.push(p.at);
  for (const s of node.segments ?? []) out.push(s.from, s.to);
  for (const v of node.vectors ?? []) { const at = v.at ?? [0, 0, 0]; out.push(at, [at[0] + v.v[0], at[1] + v.v[1], at[2] + v.v[2]]); }
  for (const l of node.lines ?? []) { const [t0, t1] = l.range ?? [-1, 1]; for (const t of [t0, t1]) out.push([0, 1, 2].map((k) => l.p[k] + t * l.u[k]) as Vec3); }
  for (const pl of node.planes ?? []) out.push(...planeCorners(pl));
  // Körper, Schnitte, Kugelhüllen …: Ecken ihres Quaders (nur wenn vorhanden)
  if (hasExtras(node)) { const sc = buildScene(node, { extrasOnly: true }); for (let i = 0; i < 8; i++) out.push([i & 1 ? sc.max[0] : sc.min[0], i & 2 ? sc.max[1] : sc.min[1], i & 4 ? sc.max[2] : sc.min[2]]); }
  return out;
}

/** Achsenlängen (positiv/negativ) je Achse */
export function coord3Axes(node: Coord3Content): { pos: Vec3; neg: Vec3 } {
  const pts = coord3Points(node);
  const pos: Vec3 = [2, 2, 2], neg: Vec3 = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    const max = Math.max(0, ...pts.map((p) => p[k])), min = Math.min(0, ...pts.map((p) => p[k]));
    pos[k] = Math.max(2, Math.ceil(max - 1e-9) + 1);
    neg[k] = min < -1e-9 ? Math.ceil(-min - 1e-9) + 1 : 0;
  }
  return { pos: node.axes?.pos ?? pos, neg: node.axes?.neg ?? neg };
}

export function coord3Layout(node: Coord3Content, avail: number, maxH = 440, maxU = 64): C3Layout {
  const depth = node.depth ?? DEFAULT_DEPTH;
  const { pos, neg } = coord3Axes(node);
  const P = (p: readonly number[]) => project3(p, depth, node.angle);
  const axisEnd = (k: number, s: number): Vec3 => { const v: Vec3 = [0, 0, 0]; v[k] = s; return v; };
  // Ausschnitt in Einheiten
  const unitPts: XY[] = [];
  for (let k = 0; k < 3; k++) unitPts.push(P(axisEnd(k, pos[k] + 0.7)), P(axisEnd(k, -neg[k])));
  for (const p of coord3Points(node)) unitPts.push(P(p));
  const xs = unitPts.map((p) => p[0]), ys = unitPts.map((p) => p[1]);
  const wU = Math.max(...xs) - Math.min(...xs), hU = Math.max(...ys) - Math.min(...ys);
  const margin = 34;
  const u = Math.max(14, Math.min((avail - 2 * margin) / Math.max(wU, 1), (maxH - 2 * margin) / Math.max(hU, 1), maxU));
  const ox = -Math.min(...xs) * u, oy = Math.max(...ys) * u;
  const X = (p: readonly number[]): XY => { const q = P(p); return [ox + q[0] * u, oy - q[1] * u]; };
  // Ebenenstücke verdecken (durchscheinend): Teile von Achsen, Geraden, Strecken und Vektoren dahinter werden gestrichelt
  const pr = projSchrag(depth, node.angle);
  const occ = planeOccluders((node.planes ?? []).map(planeCorners), pr);
  const pieces = (key: string, p: Vec3, q: Vec3, cls: string, arrow: boolean | undefined, out: C3Line[]) => {
    const parts = splitBehindPlanes(p, q, occ, pr);
    const at = (t: number): Vec3 => [0, 1, 2].map((k) => p[k] + t * (q[k] - p[k])) as Vec3;
    parts.forEach((r, i) => out.push({ a: X(at(r.t0)), b: X(at(r.t1)), cls: cls + (r.hidden ? " hid" : ""), arrow: arrow && i === parts.length - 1, arrowFrom: arrow && i === parts.length - 1 ? X(p) : undefined, key: parts.length > 1 ? key + "-" + i : key, ...(r.hidden ? { hid: true } : {}) }));
  };

  const planes: C3Layout["planes"] = [];
  (node.planes ?? []).forEach((pl, i) => {
    const pts = planeCorners(pl).map(X);
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    planes.push({ key: "pl" + i, pts, cls: "c3-plane" + (pl.color ? " " + pl.color : "") + (pl.dashed ? " dashed" : ""), label: pl.label ? { key: "pll" + i, cls: "c3-label plane", x: cx, y: cy, text: pl.label, color: pl.color } : undefined });
  });

  const grid: C3Layout["grid"] = [];
  if (node.grid) {
    const x1a = -Math.floor(neg[0]), x1b = Math.floor(pos[0]), x2a = -Math.floor(neg[1]), x2b = Math.floor(pos[1]);
    for (let i = x1a; i <= x1b; i++) if (i !== 0) grid.push({ a: X([i, x2a, 0]), b: X([i, x2b, 0]), key: "gr1" + i });
    for (let j = x2a; j <= x2b; j++) if (j !== 0) grid.push({ a: X([x1a, j, 0]), b: X([x1b, j, 0]), key: "gr2" + j });
  }
  const guides: C3Layout["guides"] = [];
  (node.points ?? []).forEach((pt, i) => {
    const mode = pt.guides ?? node.guides;
    if (!mode) return;
    const [a, b, c] = pt.at;
    const seg = (p: Vec3, q: Vec3) => guides.push({ a: X(p), b: X(q), key: `g${i}-${guides.length}` });
    if (mode === "path") { seg([0, 0, 0], [a, 0, 0]); seg([a, 0, 0], [a, b, 0]); seg([a, b, 0], [a, b, c]); return; }
    seg([a, 0, 0], [a, b, 0]); seg([0, b, 0], [a, b, 0]); seg([a, b, 0], [a, b, c]);
    seg([a, 0, 0], [a, 0, c]); seg([0, 0, c], [a, 0, c]); seg([a, 0, c], [a, b, c]);
    seg([0, b, 0], [0, b, c]); seg([0, 0, c], [0, b, c]); seg([0, b, c], [a, b, c]);
  });

  // Achsen mit Pfeil (Spitze 0,5 Einheiten hinter dem positiven Ende), Einheitsstriche und Zahlen
  const axes: C3Layout["axes"] = [];
  const ticks: C3Layout["ticks"] = [];
  const labels: C3Label[] = [];
  const fixed: Box[] = [];
  const drawn: [XY, XY][] = [];
  const showNumbers = node.numbers !== false;
  for (let k = 0; k < 3; k++) {
    const a = X(axisEnd(k, -neg[k])), b = X(axisEnd(k, pos[k] + 0.5));
    pieces("ax" + k, axisEnd(k, -neg[k]), axisEnd(k, pos[k] + 0.5), "c3-axis", true, axes);
    drawn.push([a, b]);
    const dir: XY = [b[0] - a[0], b[1] - a[1]];
    const len = Math.hypot(dir[0], dir[1]) || 1;
    const nrm: XY = [-dir[1] / len, dir[0] / len];
    // Zahlen: x₁ links oben der Achse, x₂ unter, x₃ links
    const side: XY = k === 0 ? [-0.7, -0.7] : k === 1 ? [0, 1] : [-1, 0];
    for (let v = -Math.floor(neg[k]); v <= Math.floor(pos[k]); v++) {
      if (v === 0) continue;
      const q = X(axisEnd(k, v));
      ticks.push({ a: [q[0] - nrm[0] * 4, q[1] - nrm[1] * 4], b: [q[0] + nrm[0] * 4, q[1] + nrm[1] * 4], key: `t${k}${v}` });
      const stepPx = (u * (k === 0 ? depth : 1));
      if (!showNumbers || stepPx < 17) continue;
      // drehbare Ansicht: Zahlen sparsam (wie in der 3D-Ansicht), sonst wird es zu dicht
      if (node.rotatable && v % axisLabelStep(Math.max(pos[k], neg[k])) !== 0) continue;
      const text = String(v).replace("-", "−");
      const w = textW(text, NUM_SIZE), h = NUM_SIZE + 2;
      const cx = q[0] + side[0] * (k === 2 ? 5 + w / 2 : k === 0 ? 13 : 9), cy = q[1] + side[1] * (k === 1 ? 4 + h / 2 + 3 : k === 0 ? 13 : 9);
      labels.push({ key: `n${k}${v}`, cls: "c3-num", x: cx, y: cy, text });
      fixed.push(boxAt(cx, cy, w, h));
    }
    // Achsenname hinter der Pfeilspitze
    const nameAt: XY = [b[0] + (dir[0] / len) * 14, b[1] + (dir[1] / len) * 14 + (k === 2 ? -2 : 4)];
    labels.push({ key: "name" + k, cls: "c3-axisname", x: nameAt[0], y: nameAt[1], text: "x", sub: String(k + 1) });
    fixed.push(boxAt(nameAt[0], nameAt[1], 22, 22));
  }

  // Strecken, Vektoren, Geraden
  const lines: C3Layout["lines"] = [];
  const addLine = (key: string, p: Vec3, q: Vec3, opts: { dashed?: boolean; color?: Solid3Color; arrow?: boolean; label?: string }) => {
    const a = X(p), b = X(q);
    pieces(key, p, q, "c3-line" + (opts.color ? " " + opts.color : "") + (opts.dashed ? " dashed" : ""), opts.arrow, lines);
    drawn.push([a, b]);
    return { a, b, label: opts.label };
  };
  const lineLabels: { key: string; a: XY; b: XY; text: string; color?: Solid3Color }[] = [];
  (node.segments ?? []).forEach((s, i) => { const r = addLine("s" + i, s.from, s.to, s); if (s.label) lineLabels.push({ key: "sl" + i, a: r.a, b: r.b, text: s.label, color: s.color }); });
  (node.vectors ?? []).forEach((v, i) => {
    const at = v.at ?? [0, 0, 0];
    const r = addLine("v" + i, at, [at[0] + v.v[0], at[1] + v.v[1], at[2] + v.v[2]], { ...v, arrow: true, color: v.color ?? "coral" });
    if (v.label) lineLabels.push({ key: "vl" + i, a: r.a, b: r.b, text: v.label, color: v.color ?? "coral" });
  });
  (node.lines ?? []).forEach((l, i) => {
    const [t0, t1] = l.range ?? [-1, 1];
    const at = (t: number): Vec3 => [0, 1, 2].map((k) => l.p[k] + t * l.u[k]) as Vec3;
    const r = addLine("l" + i, at(t0), at(t1), { ...l, color: l.color });
    if (l.label) lineLabels.push({ key: "ll" + i, a: r.a, b: r.b, text: l.label, color: l.color });
  });

  // Punkte
  const dots: C3Layout["dots"] = [];
  const pointPx: XY[] = [];
  (node.points ?? []).forEach((pt, i) => { const at = X(pt.at); pointPx.push(at); dots.push({ at, hollow: !!pt.hollow, cls: "c3-dot" + (pt.color ? " " + pt.color : ""), key: "p" + i }); });
  const dotBoxes = pointPx.map((p) => boxAt(p[0], p[1], 11, 11));

  // Beschriftungen: Punkte zuerst (feste Wünsche), dann Linien, jeweils die beste freie Lage
  const placed: Box[] = [...fixed];
  const collisions: string[] = [];
  const axisLines: [XY, XY][] = [...axes.map((l) => [l.a, l.b] as [XY, XY]), ...ticks.map((t) => [t.a, t.b] as [XY, XY])];
  const edgeLines: [XY, XY][] = [...drawn, ...planes.flatMap((pl) => pl.pts.map((p, i) => [p, pl.pts[(i + 1) % pl.pts.length]] as [XY, XY]))];
  const best = (key: string, text: string, cands: XY[], cls: string, color?: Solid3Color, selfDot?: number) => {
    const w = textW(text), h = LABEL_SIZE + 3;
    let bestScore = Infinity, bestAt: XY = cands[0];
    cands.forEach((c, idx) => {
      const box = boxAt(c[0], c[1], w, h);
      let score = idx * 1.5;
      for (const o of placed) if (overlap(box, o)) score += 1000;
      dotBoxes.forEach((o, j) => { if (j !== selfDot && overlap(box, o, 0)) score += 600; });
      score += crossings(box, edgeLines) * 18;
      // Achsen und ihre Striche wiegen schwerer: ein Name auf einer Achse wirkt wie deren Beschriftung (P10/P11, Runde 5)
      score += crossings(box, axisLines) * 25;
      if (score < bestScore) { bestScore = score; bestAt = c; }
    });
    if (bestScore >= 1000) collisions.push(text);
    placed.push(boxAt(bestAt[0], bestAt[1], w, LABEL_SIZE + 3));
    labels.push({ key, cls, x: bestAt[0], y: bestAt[1], text, color });
  };
  (node.points ?? []).forEach((pt, i) => {
    if (!pt.label) return;
    const [px, py] = pointPx[i];
    const w = textW(pt.label), h = LABEL_SIZE + 3, r = 9;
    const order = pt.place ? [pt.place, ...DEFAULT_ORDER.filter((c) => c !== pt.place)] : DEFAULT_ORDER;
    const cands = order.map((c): XY => { const [dx, dy] = CANDIDATES[c]; return [px + dx * (r + (Math.abs(dx) > 0.3 ? w / 2 : 0)), py + dy * (r + (Math.abs(dy) > 0.3 ? h / 2 : 0))]; });
    best("pl" + i, pt.label, cands, "c3-label point", pt.color, i);
  });
  lineLabels.forEach((l) => {
    const dx = l.b[0] - l.a[0], dy = l.b[1] - l.a[1], len = Math.hypot(dx, dy) || 1;
    let nx = -dy / len, ny = dx / len;
    if (ny > 0) { nx = -nx; ny = -ny; }
    const w = textW(l.text), h = LABEL_SIZE + 3;
    const off = (side: number) => 8 + Math.abs(nx) * w / 2 + Math.abs(ny) * h / 2 + (side > 1 ? 10 : 0);
    const cands: XY[] = [];
    for (const t of [0.5, 0.4, 0.6, 0.3, 0.7]) for (const side of [1, -1, 2]) { const s = side < 0 ? -1 : 1; cands.push([l.a[0] + dx * t + s * nx * off(side), l.a[1] + dy * t + s * ny * off(side)]); }
    best(l.key, l.text, cands, "c3-label line", l.color);
  });
  // Namen der Ebenenstücke: in einer Ecke (etwas nach innen) oder in der Mitte, wo sie nichts überdecken
  const nColl = collisions.length;
  for (const pl of planes) if (pl.label) {
    const L = pl.label;
    // weiter innen liegende Ecklagen als letzte Wahl (lange Namen wie „Boden“ stießen sonst an eine schräge Kante)
    const cands: XY[] = [...pl.pts.map((p): XY => [p[0] + 0.28 * (L.x - p[0]), p[1] + 0.28 * (L.y - p[1])]), [L.x, L.y], ...pl.pts.map((p): XY => [p[0] + 0.42 * (L.x - p[0]), p[1] + 0.42 * (L.y - p[1])])];
    best(L.key, L.text, cands, L.cls, L.color);
  }
  collisions.length = nColl; // Ebenennamen zählen (wie bisher) nicht als Überdeckung

  // Ausschnitt: alles, was gezeichnet wird, plus Rand
  const all: XY[] = [...drawn.flat(), ...planes.flatMap((p) => p.pts), ...guides.flatMap((g) => [g.a, g.b])];
  const boxes = [...placed];
  const minX = Math.min(...all.map((p) => p[0]), ...boxes.map((b) => b.x)) - 8;
  const maxX = Math.max(...all.map((p) => p[0]), ...boxes.map((b) => b.x + b.w)) + 8;
  const minY = Math.min(...all.map((p) => p[1]), ...boxes.map((b) => b.y)) - 8;
  const maxY = Math.max(...all.map((p) => p[1]), ...boxes.map((b) => b.y + b.h)) + 8;
  return { vx: minX, vy: minY, VW: maxX - minX, VH: maxY - minY, u, ox, oy, planes, guides, grid, axes, ticks, lines, dots, labels, collisions };
}

/** Auffälligkeiten (leer = in Ordnung); „Hinweis: …“ ist nur eine Information (z. B. zwei Punkte decken sich im Bild) */
export function coord3Lint(node: Coord3Content): string[] {
  const out: string[] = [];
  const { pos, neg } = coord3Axes(node);
  const pts = coord3Points(node);
  if (!pts.length && !(node.points?.length)) out.push("coord3 ohne Inhalt");
  if (pts.some((p) => p.some((x) => !Number.isFinite(x)))) out.push("coord3: Koordinate keine Zahl");
  for (const p of pts) for (let k = 0; k < 3; k++) if (p[k] > pos[k] + 0.5 + 1e-9 || p[k] < -neg[k] - 1e-9) { out.push(`coord3: Punkt (${p.join("|")}) liegt außerhalb der Achsen (axes zu klein)`); break; }
  for (const s of node.segments ?? []) if (s.from.every((x, k) => x === s.to[k])) out.push("coord3: Strecke der Länge 0");
  for (const v of node.vectors ?? []) if (v.v.every((x) => x === 0)) out.push("coord3: Nullvektor als Pfeil");
  for (const l of node.lines ?? []) if (l.u.every((x) => x === 0)) out.push("coord3: Gerade mit Richtungsvektor o");
  for (const pl of node.planes ?? []) {
    const c = planeCorners(pl).map((p) => project3(p, node.depth ?? DEFAULT_DEPTH, node.angle));
    let area = 0; c.forEach((p, i) => { const q = c[(i + 1) % c.length]; area += p[0] * q[1] - q[0] * p[1]; });
    if (Math.abs(area) / 2 < 0.05) out.push("coord3: Ebenenstück im Schrägbild fast eine Linie (Sicht von der Kante)");
  }
  for (const w of [340, 560]) {
    const lay = coord3Layout(node, w);
    if (lay.collisions.length) out.push(`coord3: Beschriftungen überdecken sich bei ${w} px: ${[...new Set(lay.collisions)].join(", ")}`);
    if (lay.u < 18) out.push(`coord3: Zeichnung bei ${w} px sehr klein (${lay.u.toFixed(0)} px je Einheit)`);
  }
  if (hasExtras(node)) out.push(...solid3Lint(node));
  const lab = (node.points ?? []).filter((p) => p.label);
  for (let i = 0; i < lab.length; i++) for (let j = i + 1; j < lab.length; j++) {
    const a = project3(lab[i].at, node.depth ?? DEFAULT_DEPTH, node.angle), b = project3(lab[j].at, node.depth ?? DEFAULT_DEPTH, node.angle);
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.15) out.push(`Hinweis: coord3: ${lab[i].label} und ${lab[j].label} haben denselben Bildpunkt`);
  }
  return out;
}
