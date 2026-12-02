// Helfer für Klasse 6, Kapitel 5 (Symmetrie): Abbildungen im Kästchengitter, Figuren (Kästchen, Vielecke,
// Kreise) mit automatischer Symmetrie-Analyse, Pixel-Buchstaben, Motive und Körper im Schrägbild mit Ebenen.
//
// Koordinaten wie auf dem Kästchenpapier: x nach rechts, y nach UNTEN. „Gegen den Uhrzeigersinn“ meint immer
// das, was man auf dem Bildschirm sieht.

import { figureLint } from "@schule/luecken/src/ui/content/figureLayoutLegacy";
import type { FigureItem, Pt, Rng } from "../types";
import { pick, randInt, shuffle } from "./util-k1a";

export type Cell = [number, number];

// ---------------------------------------------------------------------------
// Grundrechnen mit Punkten

const R = (v: number) => Math.round(v * 1e6) / 1e6 + 0;
export const rpt = (p: Pt): Pt => [R(p[0]), R(p[1])];
export const eq = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
const K3 = (v: number) => Math.round(v * 1000) / 1000 + 0;
export const ptKey = (p: Pt) => `${K3(p[0])},${K3(p[1])}`;
export const cellKey = (c: Cell) => `${c[0]},${c[1]}`;
export type Map2 = (p: Pt) => Pt;

/** Spiegelung an der Geraden durch c mit dem Winkel deg (0° = waagerecht, gegen den Uhrzeigersinn wie gesehen) */
export function reflectAt(c: Pt, deg: number): Map2 {
  const t = (deg * Math.PI) / 180;
  const d: Pt = [Math.cos(t), -Math.sin(t)];
  return (p) => {
    const v: Pt = [p[0] - c[0], p[1] - c[1]];
    const s = v[0] * d[0] + v[1] * d[1];
    return rpt([c[0] + 2 * s * d[0] - v[0], c[1] + 2 * s * d[1] - v[1]]);
  };
}

/** Drehung um c um deg gegen den Uhrzeigersinn (wie gesehen; y zeigt nach unten) */
export function rotateAt(c: Pt, deg: number): Map2 {
  const t = (deg * Math.PI) / 180;
  const co = Math.cos(t), si = Math.sin(t);
  return (p) => {
    const dx = p[0] - c[0], dy = p[1] - c[1];
    return rpt([c[0] + dx * co + dy * si, c[1] - dx * si + dy * co]);
  };
}

export const translate = (v: Pt): Map2 => (p) => rpt([p[0] + v[0], p[1] + v[1]]);

/** Kästchen (linke obere Ecke) abbilden – über den Mittelpunkt */
export const mapCell = (m: Map2) => (c: Cell): Cell => {
  const q = m([c[0] + 0.5, c[1] + 0.5]);
  return [Math.round(q[0] - 0.5), Math.round(q[1] - 0.5)];
};

export const uniqCells = (cells: Cell[]): Cell[] => [...new Map(cells.map((c) => [cellKey(c), c] as [string, Cell])).values()];
export const cellSet = (cells: Cell[]) => new Set(cells.map(cellKey));
export const sameCells = (a: Cell[], b: Cell[]) => {
  const sa = cellSet(a), sb = cellSet(b);
  return sa.size === sb.size && [...sa].every((k) => sb.has(k));
};
export const shiftCells = (cells: Cell[], dx: number, dy: number): Cell[] => cells.map(([x, y]) => [x + dx, y + dy]);
export function cellsBox(cells: Cell[]) {
  const xs = cells.map((c) => c[0]), ys = cells.map((c) => c[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs) + 1, y1: Math.max(...ys) + 1 };
}
export const normCells = (cells: Cell[]): Cell[] => {
  const b = cellsBox(cells);
  return shiftCells(cells, -b.x0, -b.y0);
};

/** Kästchenmuster aus Zeilen ("X" = Kästchen) */
export function pix(rows: string[]): Cell[] {
  const out: Cell[] = [];
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "X") out.push([x, y]); }));
  return out;
}

/** zusammenhängend (über Kanten)? */
export function connected(cells: Cell[]): boolean {
  if (!cells.length) return false;
  const set = cellSet(cells);
  const seen = new Set<string>([cellKey(cells[0])]);
  const stack: Cell[] = [cells[0]];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as Cell[]) {
      const k = cellKey(n);
      if (set.has(k) && !seen.has(k)) { seen.add(k); stack.push(n); }
    }
  }
  return seen.size === set.size;
}

/** zufällige zusammenhängende Kästchenfigur mit n Kästchen in einem Rahmen w × h */
export function randomBlob(rng: Rng, n: number, w: number, h: number, start?: Cell): Cell[] {
  const cells: Cell[] = [start ?? [randInt(rng, 0, w - 1), randInt(rng, 0, h - 1)]];
  const set = cellSet(cells);
  for (let guard = 0; cells.length < n && guard < 500; guard++) {
    const [x, y] = pick(rng, cells);
    const [dx, dy] = pick(rng, [[1, 0], [-1, 0], [0, 1], [0, -1]] as Cell[]);
    const c: Cell = [x + dx, y + dy];
    if (c[0] < 0 || c[1] < 0 || c[0] >= w || c[1] >= h || set.has(cellKey(c))) continue;
    cells.push(c);
    set.add(cellKey(c));
  }
  return cells;
}

// ---------------------------------------------------------------------------
// Figuren mit Symmetrie-Analyse

export interface Shape {
  /** Kästchen (linke obere Ecke) */
  cells?: Cell[];
  /** geschlossene Vielecke; fill = gefärbt */
  polys?: { pts: Pt[]; fill?: boolean }[];
  circles?: { c: Pt; r: number; fill?: boolean }[];
  /** offene Strecken */
  lines?: [Pt, Pt][];
}

export function mapShape(s: Shape, m: Map2): Shape {
  return {
    cells: s.cells?.map((c) => { const q = m([c[0] + 0.5, c[1] + 0.5]); return [R(q[0] - 0.5), R(q[1] - 0.5)] as Cell; }),
    polys: s.polys?.map((p) => ({ pts: p.pts.map(m), fill: p.fill })),
    circles: s.circles?.map((c) => ({ c: m(c.c), r: c.r, fill: c.fill })),
    lines: s.lines?.map(([a, b]) => [m(a), m(b)] as [Pt, Pt]),
  };
}

export const shiftShape = (s: Shape, dx: number, dy: number): Shape => mapShape(s, translate([dx, dy]));

function shapeKey(s: Shape): string {
  const cells = (s.cells ?? []).map((c) => ptKey(c)).sort().join(";");
  const polys = (s.polys ?? []).map((p) => {
    const edges = p.pts.map((a, i) => [ptKey(a), ptKey(p.pts[(i + 1) % p.pts.length])].sort().join("-")).sort().join("|");
    return (p.fill ? "F" : "O") + edges;
  }).sort().join("#");
  const circles = (s.circles ?? []).map((c) => `${ptKey(c.c)}r${K3(c.r)}${c.fill ? "F" : ""}`).sort().join(";");
  const lines = (s.lines ?? []).map(([a, b]) => [ptKey(a), ptKey(b)].sort().join("-")).sort().join(";");
  return [cells, polys, circles, lines].join("/");
}

export function featurePoints(s: Shape): Pt[] {
  return [
    ...(s.cells ?? []).map((c) => [c[0] + 0.5, c[1] + 0.5] as Pt),
    ...(s.polys ?? []).flatMap((p) => p.pts),
    ...(s.circles ?? []).map((c) => c.c),
    ...(s.lines ?? []).flat(),
  ];
}

export function centroidOf(points: Pt[]): Pt {
  const n = points.length || 1;
  return rpt([points.reduce((a, p) => a + p[0], 0) / n, points.reduce((a, p) => a + p[1], 0) / n]);
}

export const shapeCenter = (s: Shape) => centroidOf(featurePoints(s));
/** Abbildung bildet die Figur auf sich ab? (Kästchen exakt, Vielecke/Kreise/Strecken mit Toleranz) */
export function invariant(s: Shape, m: Map2): boolean {
  const t = mapShape(s, m);
  if (s.cells?.length) {
    const a = new Set(s.cells.map((c) => `${Math.round(c[0])},${Math.round(c[1])}`));
    if (!t.cells!.every((c) => Math.abs(c[0] - Math.round(c[0])) < 1e-6 && Math.abs(c[1] - Math.round(c[1])) < 1e-6 && a.has(`${Math.round(c[0])},${Math.round(c[1])}`))) return false;
  }
  const close = (p: Pt, q: Pt) => Math.abs(p[0] - q[0]) < 1e-4 && Math.abs(p[1] - q[1]) < 1e-4;
  const sameEdge = (e: [Pt, Pt], f: [Pt, Pt]) => (close(e[0], f[0]) && close(e[1], f[1])) || (close(e[0], f[1]) && close(e[1], f[0]));
  const edges = (pts: Pt[]) => pts.map((p, i) => [p, pts[(i + 1) % pts.length]] as [Pt, Pt]);
  const polyMatch = (P: { pts: Pt[]; fill?: boolean }, Q: { pts: Pt[]; fill?: boolean }) =>
    !!P.fill === !!Q.fill && P.pts.length === Q.pts.length && edges(P.pts).every((e) => edges(Q.pts).some((f) => sameEdge(e, f)));
  if (!(t.polys ?? []).every((P) => (s.polys ?? []).some((Q) => polyMatch(P, Q)))) return false;
  if (!(t.circles ?? []).every((c) => (s.circles ?? []).some((d) => close(c.c, d.c) && Math.abs(c.r - d.r) < 1e-4 && !!c.fill === !!d.fill))) return false;
  if (!(t.lines ?? []).every((l) => (s.lines ?? []).some((k) => sameEdge(l, k)))) return false;
  return true;
}
void shapeKey;

const onlyCells = (s: Shape) => !s.polys?.length && !s.circles?.length && !s.lines?.length;
const AXIS_ANGLES = Array.from({ length: 360 }, (_, i) => i / 2); // alle halben Grad
const ROT_ANGLES = Array.from({ length: 719 }, (_, i) => (i + 1) / 2);

/** Winkel (0 ≤ θ < 180) aller Symmetrieachsen; „Infinity“ bei einer Figur nur aus konzentrischen Kreisen */
export function axisAngles(s: Shape): number[] {
  const c = shapeCenter(s);
  const angles = onlyCells(s) ? [0, 45, 90, 135] : AXIS_ANGLES;
  return angles.filter((a) => invariant(s, reflectAt(c, a)));
}

/** Drehwinkel (0 < φ < 360), die die Figur auf sich abbilden */
export function rotationAngles(s: Shape): number[] {
  const c = shapeCenter(s);
  const angles = onlyCells(s) ? [90, 180, 270] : ROT_ANGLES;
  return angles.filter((a) => invariant(s, rotateAt(c, a)));
}

export const isAxisSym = (s: Shape) => axisAngles(s).length > 0;
export const isPointSym = (s: Shape) => invariant(s, rotateAt(shapeCenter(s), 180));
export const isRotSym = (s: Shape) => rotationAngles(s).length > 0;
/** Kreis ohne weitere Teile (oder konzentrische Kreise): unendlich viele Achsen */
export const isCircleOnly = (s: Shape) => !!s.circles?.length && !s.cells?.length && !s.polys?.length && !s.lines?.length && s.circles.every((c) => eq(c.c, s.circles![0].c));

export function shapeBox(s: Shape) {
  const pts: Pt[] = [
    ...(s.cells ?? []).flatMap((c) => [[c[0], c[1]], [c[0] + 1, c[1] + 1]] as Pt[]),
    ...(s.polys ?? []).flatMap((p) => p.pts),
    ...(s.circles ?? []).flatMap((c) => [[c.c[0] - c.r, c.c[1] - c.r], [c.c[0] + c.r, c.c[1] + c.r]] as Pt[]),
    ...(s.lines ?? []).flat(),
  ];
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/** Figur so verschieben, dass die linke obere Ecke des Rahmens bei (0|0) liegt */
export function normShape(s: Shape): Shape {
  const b = shapeBox(s);
  return shiftShape(s, -b.x0, -b.y0);
}

/** Außenkanten einer Kästchenfigur als zusammengefasste Strecken */
export function cellOutline(cells: Cell[]): [Pt, Pt][] {
  const set = cellSet(cells);
  const has = (x: number, y: number) => set.has(`${x},${y}`);
  const out: [Pt, Pt][] = [];
  // waagerechte Kanten: zwischen Zeile y-1 und y
  const ys = cells.map((c) => c[1]), xs = cells.map((c) => c[0]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs) + 1, Math.min(...ys), Math.max(...ys) + 1];
  for (let y = y0; y <= y1; y++) {
    let start: number | null = null;
    let kind = 0;
    for (let x = x0; x <= x1; x++) {
      const k = x < x1 ? (has(x, y - 1) !== has(x, y) ? (has(x, y) ? 1 : 2) : 0) : 0;
      if (k !== kind) {
        if (kind && start !== null) out.push([[start, y], [x, y]]);
        start = k ? x : null;
        kind = k;
      }
    }
  }
  for (let x = x0; x <= x1; x++) {
    let start: number | null = null;
    let kind = 0;
    for (let y = y0; y <= y1; y++) {
      const k = y < y1 ? (has(x - 1, y) !== has(x, y) ? (has(x, y) ? 1 : 2) : 0) : 0;
      if (k !== kind) {
        if (kind && start !== null) out.push([[x, start], [x, y]]);
        start = k ? y : null;
        kind = k;
      }
    }
  }
  return out;
}

/** Zeichenelemente einer Figur (Kästchen: gefärbte Zeilenstücke + kräftiger Umriss) */
export function shapeItems(s: Shape): FigureItem[] {
  const items: FigureItem[] = [];
  if (s.cells?.length) {
    const byRow = new Map<number, number[]>();
    for (const [x, y] of s.cells) byRow.set(y, [...(byRow.get(y) ?? []), x]);
    for (const [y, list] of byRow) {
      const xs = [...new Set(list)].sort((a, b) => a - b);
      let start = xs[0];
      for (let i = 1; i <= xs.length; i++) {
        if (i === xs.length || xs[i] !== xs[i - 1] + 1) {
          const end = xs[i - 1] + 1;
          items.push({ k: "polygon", points: [[start, y], [end, y], [end, y + 1], [start, y + 1]], fill: true, color: "muted" });
          if (i < xs.length) start = xs[i];
        }
      }
    }
    for (const [a, b] of cellOutline(s.cells)) items.push({ k: "segment", from: a, to: b });
  }
  for (const p of s.polys ?? []) items.push(p.fill ? { k: "polygon", points: p.pts.map(rpt), fill: true } : { k: "polygon", points: p.pts.map(rpt) });
  for (const c of s.circles ?? []) items.push(c.fill ? { k: "circle", center: rpt(c.c), r: c.r, fill: true } : { k: "circle", center: rpt(c.c), r: c.r });
  for (const [a, b] of s.lines ?? []) items.push({ k: "segment", from: rpt(a), to: rpt(b) });
  return items;
}

export interface Sub2 { shape: Shape; label?: string }

/** Mehrere Figuren nebeneinander (Beschriftung darüber), Rückgabe: Zeichnung in Kästchen */
export function layout(subs: Sub2[], colsWanted = subs.length, gap = 2): { width: number; height: number; items: FigureItem[] } {
  // zu breit (kleine Figuren auf dem iPad)? Dann zwei Reihen
  const totalW = subs.reduce((acc, s) => { const bb = shapeBox(s.shape); return acc + (bb.x1 - bb.x0); }, 0) + gap * (subs.length - 1);
  const cols = subs.length === 4 && totalW > 24 ? 2 : colsWanted;
  const normed = subs.map((s) => ({ ...s, shape: normShape(s.shape) }));
  const boxes = normed.map((s) => shapeBox(s.shape));
  const labelH = subs.some((s) => s.label) ? 1.6 : 0;
  const rows: number[][] = [];
  for (let i = 0; i < subs.length; i += cols) rows.push(Array.from({ length: Math.min(cols, subs.length - i) }, (_, k) => i + k));
  const colW = Array.from({ length: cols }, (_, c) => Math.max(...rows.map((row) => (row[c] !== undefined ? Math.ceil(boxes[row[c]].x1) : 0))));
  const items: FigureItem[] = [];
  let y = 0.5;
  for (const row of rows) {
    const rowH = Math.max(...row.map((i) => Math.ceil(boxes[i].y1)));
    let x = 1;
    row.forEach((i, c) => {
      const w = Math.ceil(boxes[i].x1);
      const ox = x + Math.floor((colW[c] - w) / 2);
      const oy = Math.ceil(y + labelH) + Math.floor((rowH - Math.ceil(boxes[i].y1)) / 2);
      if (normed[i].label) items.push({ k: "text", at: rpt([ox + boxes[i].x1 / 2, Math.ceil(y + labelH) - 0.9]), text: normed[i].label! });
      items.push(...shapeItems(shiftShape(normed[i].shape, ox, oy)));
      x += colW[c] + gap;
    });
    y = Math.ceil(y + labelH) + rowH + gap - 0.5;
  }
  const width = Math.ceil(colW.reduce((a, b) => a + b, 0) + gap * (cols - 1) + 2);
  return { width, height: Math.ceil(y - gap + 1.5), items };
}

// ---------------------------------------------------------------------------
// Pixel-Buchstaben und -Ziffern (5 Kästchen hoch)

export const LETTERS: Record<string, string[]> = {
  A: [".XXX.", "X...X", "XXXXX", "X...X", "X...X"],
  B: ["XXXX.", "X...X", "XXXX.", "X...X", "XXXX."],
  C: [".XXXX", "X....", "X....", "X....", ".XXXX"],
  D: ["XXXX.", "X...X", "X...X", "X...X", "XXXX."],
  E: ["XXXX", "X...", "XXX.", "X...", "XXXX"],
  F: ["XXXX", "X...", "XXX.", "X...", "X..."],
  G: [".XXX", "X...", "X.XX", "X..X", ".XXX"],
  H: ["X...X", "X...X", "XXXXX", "X...X", "X...X"],
  I: ["XXX", ".X.", ".X.", ".X.", "XXX"],
  J: ["...X", "...X", "...X", "X..X", ".XX."],
  K: ["X..X", "X.X.", "XX..", "X.X.", "X..X"],
  L: ["X...", "X...", "X...", "X...", "XXXX"],
  M: ["X...X", "XX.XX", "X.X.X", "X...X", "X...X"],
  N: ["X...X", "XX..X", "X.X.X", "X..XX", "X...X"],
  O: [".XX.", "X..X", "X..X", "X..X", ".XX."],
  P: ["XXX.", "X..X", "XXX.", "X...", "X..."],
  R: ["XXX.", "X..X", "XXX.", "X.X.", "X..X"],
  S: [".XXX", "X...", ".XX.", "...X", "XXX."],
  T: ["XXXXX", "..X..", "..X..", "..X..", "..X.."],
  U: ["X...X", "X...X", "X...X", "X...X", ".XXX."],
  V: ["X...X", "X...X", ".X.X.", ".X.X.", "..X.."],
  W: ["X...X", "X...X", "X.X.X", "XX.XX", "X...X"],
  X: ["X...X", ".X.X.", "..X..", ".X.X.", "X...X"],
  Y: ["X...X", ".X.X.", "..X..", "..X..", "..X.."],
  Z: ["XXXXX", "...X.", "..X..", ".X...", "XXXXX"],
  "0": ["XXX", "X.X", "X.X", "X.X", "XXX"],
  "1": [".X.", "XX.", ".X.", ".X.", "XXX"],
  "3": ["XXX", "..X", "XXX", "..X", "XXX"],
  "4": ["X.X", "X.X", "XXX", "..X", "..X"],
  "6": ["XXX", "X..", "XXX", "X.X", "XXX"],
  "7": ["XXX", "..X", ".X.", ".X.", ".X."],
  "8": ["XXX", "X.X", "XXX", "X.X", "XXX"],
  "9": ["XXX", "X.X", "XXX", "..X", "XXX"],
};
export const letterShape = (ch: string): Shape => ({ cells: pix(LETTERS[ch]) });

// ---------------------------------------------------------------------------
// Motive aus Kästchen (senkrechte Achse in der Mitte) mit Namen

export interface Motif { name: string; rows: string[] }

/** kleine Motive (Hälfte bis 6 Kästchen) */
export const SMALL_MOTIFS: Motif[] = [
  { name: "Pfeil", rows: [".XX.", "XXXX", ".XX.", ".XX."] },
  { name: "Herz", rows: ["X..X", "XXXX", ".XX."] },
  { name: "Haus", rows: [".XX.", "XXXX", "X..X"] },
  { name: "Pokal", rows: ["XXXX", ".XX.", ".XX.", "XXXX"] },
  { name: "Krone", rows: ["X.XX.X", "XXXXXX"] },
  { name: "Schmetterling", rows: ["XX..XX", ".XXXX.", "XX..XX"] },
  { name: "Rakete", rows: [".XX.", ".XX.", "XXXX", "X..X"] },
  { name: "Pilz", rows: [".XXXX.", "XXXXXX", "..XX.."] },
  { name: "Tisch", rows: ["XXXXXX", "X....X", "X....X"] },
  { name: "Brücke", rows: ["XXXXXX", "XX..XX", "X....X"] },
  { name: "Becher", rows: ["X..X", "X..X", "XXXX"] },
  { name: "Tor", rows: ["XXXX", "X..X", "X..X"] },
];

/** größere Motive (Hälfte bis 12 Kästchen), senkrechte Achse */
export const BIG_MOTIFS: Motif[] = [
  { name: "Tanne", rows: ["..XX..", ".XXXX.", "XXXXXX", ".XXXX.", "XXXXXX", "..XX.."] },
  { name: "Männchen", rows: ["..XX..", "XXXXXX", "..XX..", "..XX..", ".X..X.", "X....X"] },
  { name: "Flugzeug", rows: ["..XX..", "..XX..", "XXXXXX", "..XX..", ".XXXX."] },
  { name: "Katze", rows: ["X....X", "XX..XX", "XXXXXX", "X.XX.X", ".XXXX."] },
  { name: "Leuchtturm", rows: ["..XX..", ".XXXX.", "..XX..", "..XX..", ".XXXX.", "XXXXXX"] },
  { name: "Schiff", rows: ["...XX...", "..XXXX..", "...XX...", "XXXXXXXX", ".XXXXXX."] },
  { name: "Käfer", rows: [".X..X.", "..XX..", "XXXXXX", ".XXXX.", "XXXXXX", ".X..X."] },
  { name: "Rakete", rows: ["..XX..", ".XXXX.", ".XXXX.", ".XXXX.", "XXXXXX", "X.XX.X"] },
  { name: "Kirche", rows: ["..XX..", "..XX..", ".XXXX.", "XXXXXX", "XX..XX"] },
  { name: "Blume", rows: [".X..X.", "XXXXXX", ".XXXX.", "..XX..", "X.XX.X", ".XXXX."] },
];

export const motifCells = (m: Motif) => pix(m.rows);

// ---------------------------------------------------------------------------
// Regelmäßige Vielecke, Sterne, Windräder

export function regularPoly(n: number, r: number, c: Pt = [0, 0], phaseDeg = 90): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const t = ((phaseDeg + (360 * i) / n) * Math.PI) / 180;
    return rpt([c[0] + r * Math.cos(t), c[1] - r * Math.sin(t)]);
  });
}

export function starPoly(n: number, r: number, ri: number, c: Pt = [0, 0], phaseDeg = 90): Pt[] {
  return Array.from({ length: 2 * n }, (_, i) => {
    const t = ((phaseDeg + (180 * i) / n) * Math.PI) / 180;
    const rr = i % 2 === 0 ? r : ri;
    return rpt([c[0] + rr * Math.cos(t), c[1] - rr * Math.sin(t)]);
  });
}

/** Figur aus n gedrehten Kopien eines Teils (Punkte relativ zum Zentrum 0|0) */
export function rotated(part: Shape, n: number, c: Pt = [0, 0]): Shape {
  const out: Shape = { polys: [], circles: [], lines: [] };
  for (let k = 0; k < n; k++) {
    const m = rotateAt(c, (360 * k) / n);
    const s = mapShape(part, m);
    out.polys!.push(...(s.polys ?? []));
    out.circles!.push(...(s.circles ?? []));
    out.lines!.push(...(s.lines ?? []));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Körper im Schrägbild (Parallelprojektion von schräg vorn oben) mit Ebenen

export type V3 = [number, number, number];
const ALPHA = 0.5, BETA = 0.42;

/** Kavalier-Schrägbild (Vorderfläche unverzerrt, Tiefe schräg nach rechts hinten) statt Parallelprojektion von schräg */
let KAVALIER = false;
const KDX = 0.55, KDZ = 0.4; // Tiefe schräg nach rechts hinten (nicht auf dem Kästchenraster → keine Doppeldeutigkeit)
export function proj3(p: V3): Pt {
  if (KAVALIER) return [p[0] + KDX * p[1], -(p[2] + KDZ * p[1])];
  const x1 = p[0] * Math.cos(ALPHA) + p[1] * Math.sin(ALPHA);
  const y1 = -p[0] * Math.sin(ALPHA) + p[1] * Math.cos(ALPHA);
  return [x1, -(y1 * Math.sin(BETA) + p[2] * Math.cos(BETA))];
}
/** Richtung zum Betrachter */
const VIEW_O: V3 = [Math.sin(ALPHA) * Math.cos(BETA), -Math.cos(ALPHA) * Math.cos(BETA), Math.sin(BETA)];
const VIEW_K: V3 = [KDX, -1, KDZ];
let VIEW: V3 = VIEW_O;
/** Projektion wählen (gilt für folgende bodyDrawing-/buildingDrawing-Aufrufe) */
export function setKavalier(on: boolean) { KAVALIER = on; VIEW = on ? VIEW_K : VIEW_O; }
export const viewDir = (): V3 => VIEW;
const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export interface Seg3 { a: V3; b: V3; hidden: boolean }

/** Kanten eines konvexen Vielflachs; verdeckt, wenn keine angrenzende Fläche zum Betrachter zeigt */
export function polyEdges(verts: V3[], faces: number[][]): Seg3[] {
  const c = verts.reduce((s, v) => [s[0] + v[0] / verts.length, s[1] + v[1] / verts.length, s[2] + v[2] / verts.length] as V3, [0, 0, 0] as V3);
  const vis = faces.map((f) => {
    let n = cross3(sub3(verts[f[1]], verts[f[0]]), sub3(verts[f[2]], verts[f[0]]));
    const fc = f.reduce((s, i) => [s[0] + verts[i][0] / f.length, s[1] + verts[i][1] / f.length, s[2] + verts[i][2] / f.length] as V3, [0, 0, 0] as V3);
    if (dot3(n, sub3(fc, c)) < 0) n = [-n[0], -n[1], -n[2]];
    return dot3(n, VIEW) > 1e-9;
  });
  const map = new Map<string, { a: number; b: number; faces: number[] }>();
  faces.forEach((f, fi) => f.forEach((vi, k) => {
    const vj = f[(k + 1) % f.length];
    const key = Math.min(vi, vj) + "-" + Math.max(vi, vj);
    if (!map.has(key)) map.set(key, { a: vi, b: vj, faces: [] });
    map.get(key)!.faces.push(fi);
  }));
  return [...map.values()].map((e) => ({ a: verts[e.a], b: verts[e.b], hidden: !e.faces.some((fi) => vis[fi]) }));
}

export type BodyKind = "Quader" | "Würfel" | "Säule" | "Haus" | "Pyramide" | "Zylinder" | "Kegel" | "Kugel";

export interface Body {
  kind: BodyKind;
  /** Quader/Säule/Würfel/Haus: a = Breite (x), b = Tiefe (y), c = Höhe (z); Haus: d = Höhe der Wand; Pyramide: a, c; Zylinder/Kegel: r, c; Kugel: r */
  a?: number; b?: number; c?: number; d?: number; r?: number;
}

function boxVF(a: number, b: number, c: number): { v: V3[]; f: number[][] } {
  const v: V3[] = [[-a / 2, -b / 2, 0], [a / 2, -b / 2, 0], [a / 2, b / 2, 0], [-a / 2, b / 2, 0], [-a / 2, -b / 2, c], [a / 2, -b / 2, c], [a / 2, b / 2, c], [-a / 2, b / 2, c]];
  return { v, f: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] };
}

/** Kanten eines Körpers (3D) */
export function bodyEdges(body: Body): Seg3[] {
  const { kind } = body;
  if (kind === "Quader" || kind === "Würfel" || kind === "Säule") {
    const { v, f } = boxVF(body.a!, body.b!, body.c!);
    return polyEdges(v, f);
  }
  if (kind === "Haus") {
    // Giebel vorn und hinten (Ebenen y = ±b/2), First entlang y
    const a = body.a!, b = body.b!, c = body.c!, d = body.d!;
    const front = (y: number): V3[] => [[-a / 2, y, 0], [a / 2, y, 0], [a / 2, y, d], [0, y, c], [-a / 2, y, d]];
    const v: V3[] = [...front(-b / 2), ...front(b / 2)];
    const f = [[0, 1, 2, 3, 4], [5, 6, 7, 8, 9], [0, 1, 6, 5], [1, 2, 7, 6], [2, 3, 8, 7], [3, 4, 9, 8], [4, 0, 5, 9]];
    return polyEdges(v, f);
  }
  if (kind === "Pyramide") {
    const a = body.a!, b = body.b ?? body.a!, c = body.c!;
    const v: V3[] = [[-a / 2, -b / 2, 0], [a / 2, -b / 2, 0], [a / 2, b / 2, 0], [-a / 2, b / 2, 0], [0, 0, c]];
    return polyEdges(v, [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]);
  }
  const r = body.r!;
  const N = 48;
  const ring = (z: number, i: number): V3 => [r * Math.cos((2 * Math.PI * i) / N), r * Math.sin((2 * Math.PI * i) / N), z];
  const front = (i: number) => {
    const t = (2 * Math.PI * (i + 0.5)) / N;
    return Math.cos(t) * VIEW[0] + Math.sin(t) * VIEW[1] > 0;
  };
  const out: Seg3[] = [];
  if (kind === "Zylinder") {
    const c = body.c!;
    for (let i = 0; i < N; i++) {
      out.push({ a: ring(0, i), b: ring(0, i + 1), hidden: !front(i) });
      out.push({ a: ring(c, i), b: ring(c, i + 1), hidden: false });
    }
    // Umrisslinien: dort, wo die Blickrichtung den Kreis berührt
    const t0 = Math.atan2(-VIEW[0], VIEW[1]);
    for (const t of [t0, t0 + Math.PI]) out.push({ a: [r * Math.cos(t), r * Math.sin(t), 0], b: [r * Math.cos(t), r * Math.sin(t), c], hidden: false });
    return out;
  }
  if (kind === "Kegel") {
    const c = body.c!;
    const apex: V3 = [0, 0, c];
    const A = proj3(apex);
    // Berührpunkte der Mantellinien am Grundkreis (im Bild): Vorzeichenwechsel von cross(Tangente, P − A)
    const f = (t: number) => {
      const p = proj3([r * Math.cos(t), r * Math.sin(t), 0]);
      const q = proj3([r * Math.cos(t + 1e-4), r * Math.sin(t + 1e-4), 0]);
      return (q[0] - p[0]) * (p[1] - A[1]) - (q[1] - p[1]) * (p[0] - A[0]);
    };
    const tangents: number[] = [];
    const M = 720;
    for (let i = 0; i < M; i++) {
      const t1 = (2 * Math.PI * i) / M, t2 = (2 * Math.PI * (i + 1)) / M;
      if (Math.sign(f(t1)) !== Math.sign(f(t2))) tangents.push((t1 + t2) / 2);
    }
    const visibleArc = (t: number) => {
      // vorderster Punkt ist sichtbar; zwischen den Berührpunkten wechselt die Sichtbarkeit
      const tf = Math.atan2(VIEW[1], VIEW[0]);
      const inArc = (x: number, lo: number, hi: number) => { const w = (v: number) => ((v % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); return w(x - lo) <= w(hi - lo); };
      if (tangents.length < 2) return true;
      const [t1, t2] = tangents;
      return inArc(t, t1, t2) === inArc(tf, t1, t2);
    };
    for (let i = 0; i < N; i++) out.push({ a: ring(0, i), b: ring(0, i + 1), hidden: !visibleArc((2 * Math.PI * (i + 0.5)) / N) });
    for (const t of tangents.slice(0, 2)) out.push({ a: [r * Math.cos(t), r * Math.sin(t), 0], b: apex, hidden: false });
    return out;
  }
  // Kugel: Äquator (vorn durchgezogen, hinten gestrichelt); Umriss kommt als Kreis dazu
  for (let i = 0; i < N; i++) out.push({ a: ring(r, i), b: ring(r, i + 1), hidden: !front(i) });
  return out;
}

export interface Plane3 { pts: V3[]; label?: string; color?: "accent" | "coral" }

/** Rechteckige Ebene: Mittelpunkt, zwei Richtungen (halbe Ausdehnung) */
export function planeRect(center: V3, u: V3, v: V3): V3[] {
  const p = (s: number, t: number): V3 => [center[0] + s * u[0] + t * v[0], center[1] + s * u[1] + t * v[1], center[2] + s * u[2] + t * v[2]];
  return [p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)];
}

/** Zeichnung eines Körpers mit Ebenen, skaliert (Kästchen je Einheit), links oben bei (0|0) + Rand */
export function bodyDrawing(body: Body, planes: Plane3[], scale = 2, margin = 0.8, texts: { at: V3; text: string; off: Pt }[] = []): { items: FigureItem[]; w: number; h: number } {
  const edges = bodyEdges(body);
  const segs = edges.map((e) => ({ a: proj3(e.a), b: proj3(e.b), hidden: e.hidden }));
  const extra: Pt[] = [];
  let sphere: { c: Pt; r: number } | null = null;
  if (body.kind === "Kugel") {
    sphere = { c: proj3([0, 0, body.r!]), r: body.r! };
    extra.push([sphere.c[0] - sphere.r, sphere.c[1] - sphere.r], [sphere.c[0] + sphere.r, sphere.c[1] + sphere.r]);
  }
  const planePts = planes.map((p) => p.pts.map(proj3));
  const all: Pt[] = [...segs.flatMap((s) => [s.a, s.b]), ...extra, ...planePts.flat()];
  const minX = Math.min(...all.map((p) => p[0])), minY = Math.min(...all.map((p) => p[1]));
  const T = (p: Pt): Pt => rpt([(p[0] - minX) * scale + margin, (p[1] - minY) * scale + margin]);
  const items: FigureItem[] = [];
  planes.forEach((plane, i) => {
    const pts = planePts[i].map(T);
    items.push({ k: "polygon", points: pts, fill: true, color: plane.color ?? "accent" });
  });
  for (const s of mergeSegs(segs)) {
    const item: FigureItem = { k: "segment", from: T(s.a), to: T(s.b) };
    if (s.hidden) item.dashed = true;
    items.push(item);
  }
  if (sphere) items.push({ k: "circle", center: T(sphere.c), r: R(sphere.r * scale) });
  const labelItems: { index: number; label: string; top: Pt }[] = [];
  planes.forEach((plane, i) => {
    if (!plane.label) return;
    // Beschriftung an der Ecke rechts oben, etwas nach außen
    const pts = planePts[i].map(T);
    const top = [...pts].sort((p, q) => p[1] - q[1] || q[0] - p[0])[0];
    labelItems.push({ index: items.length, label: plane.label, top });
    items.push({ k: "text", at: rpt([top[0] + 0.9, top[1] - 0.2]), text: plane.label });
  });
  for (const t of texts) { const q = T(proj3(t.at)); items.push({ k: "text", at: rpt([q[0] + t.off[0], q[1] + t.off[1]]), text: t.text }); }
  const extent = () => {
    const pts = items.flatMap((it) => (it.k === "segment" ? [it.from, it.to] : it.k === "polygon" ? it.points : it.k === "circle" ? [[it.center[0] + it.r, it.center[1] + it.r] as Pt] : it.k === "text" ? [it.at] : []));
    return { w: Math.ceil(Math.max(...pts.map((p) => p[0])) + margin), h: Math.ceil(Math.max(...pts.map((p) => p[1])) + margin) };
  };
  // Liegt eine Ebenen-Beschriftung auf einer Linie (Figurenprüfung), weicht sie auf eine freie Stelle aus; sonst bleibt sie an der Standardstelle
  const flagged = (label: string) => { const e = extent(); return [0, 1].some((extra) => figureLint({ t: "figure", width: e.w, height: e.h + extra, grid: false, items } as never, 560).some((m) => m.startsWith("Beschriftung auf einer Linie") && m.includes(`„${label}“`))); };
  const OFFSETS: Pt[] = [[-0.9, -0.2], [0.9, -1.0], [-0.9, -1.0], [1.6, -0.2], [-1.6, -0.2], [0, -1.1], [1.6, -1.2], [-1.6, -1.2], [0.9, 0.7], [-0.9, 0.7]];
  for (const r of [1.2, 1.7, 2.3, 3]) for (let a = 0; a < 16; a++) OFFSETS.push([Math.cos((a * Math.PI) / 8) * r, Math.sin((a * Math.PI) / 8) * r]);
  for (const li of labelItems) {
    if (!flagged(li.label)) continue;
    for (const o of OFFSETS) {
      items[li.index] = { k: "text", at: rpt([li.top[0] + o[0], li.top[1] + o[1]]), text: li.label };
      if (!flagged(li.label)) break;
    }
  }
  return { items, ...extent() };
}

/** kurze Bogenstücke gleicher Art zusammenfassen wäre optisch egal – nur exakt fortlaufende Stücke derselben Geraden */
function mergeSegs(segs: { a: Pt; b: Pt; hidden: boolean }[]) {
  return segs;
}

// ---------------------------------------------------------------------------
// Richtig/Falsch-Aussagen

/** why = Begründung, wenn die Aussage falsch ist; whyOk = Begründung, wenn sie wahr ist (Rückmeldung bei falscher Wahl, Lösungsweg) */
export interface Claim { text: string; ok: boolean; why: string; whyOk?: string }

/** n Aussagen, mindestens eine richtige und eine falsche; Reihenfolge gemischt */
export function pickClaims(rng: Rng, pool: Claim[], n: number): Claim[] {
  for (let guard = 0; guard < 200; guard++) {
    const chosen = shuffle(rng, pool).slice(0, n);
    // keine zwei Aussagen mit demselben Anfang (vermeidet Doppelungen wie „Ein Kreis …“ zweimal)
    const starts = new Set(chosen.map((c) => c.text.split(" ").slice(0, 4).join(" ")));
    if (chosen.some((c) => c.ok) && chosen.some((c) => !c.ok) && starts.size === chosen.length) return chosen;
  }
  return shuffle(rng, pool).slice(0, n);
}

// ---------------------------------------------------------------------------
// Würfelgebäude im Kavalier-Schrägbild (Tiefe verkürzt, nicht auf dem Gitterraster → keine Doppeldeutigkeit)

/** Kanten eines Würfelgebäudes (sichtbare Würfelkanten) und Ebene; Einheiten wie bodyDrawing (scale Kästchen je Würfel) */
export function buildingDrawing(cells: V3[], plane: Plane3 | null, occluded: (p: V3, cells: V3[], view: V3) => boolean, scale = 2, margin = 0.8, texts: { at: V3; text: string; off: Pt }[] = []): { items: FigureItem[]; w: number; h: number } {
  const was = KAVALIER;
  setKavalier(true);
  const has = new Set(cells.map((c) => c.join(",")));
  const filled = (x: number, y: number, z: number) => has.has(`${x},${y},${z}`);
  // unsere Koordinaten: x rechts, y nach hinten, z nach oben
  const seen = new Set<string>();
  const segs: { a: V3; b: V3 }[] = [];
  for (const [cx, cy, cz] of cells) {
    for (let axis = 0; axis < 3; axis++) {
      for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const a: V3 = [cx, cy, cz];
        const o = [(axis + 1) % 3, (axis + 2) % 3];
        a[o[0]] += u; a[o[1]] += v;
        const b: V3 = [...a] as V3; b[axis] += 1;
        const k = a.join(",") + "|" + b.join(",");
        if (seen.has(k)) continue;
        seen.add(k);
        const around: boolean[] = [];
        for (const [du, dv] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) {
          const c: V3 = [...a] as V3; c[o[0]] += du; c[o[1]] += dv;
          around.push(filled(c[0], c[1], c[2]));
        }
        const count = around.filter(Boolean).length;
        if (count === 0 || count === 4) continue;
        // in Viertel teilen: teilweise verdeckte Kanten werden nur so weit gezeichnet, wie sie sichtbar sind
        for (let q = 0; q < 4; q++) {
          const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
          if (!occluded(at((q + 0.5) / 4), cells, VIEW_K)) segs.push({ a: at(q / 4), b: at((q + 1) / 4) });
        }
      }
    }
  }
  const P2 = (p: V3) => proj3(p);
  const all: Pt[] = [...segs.flatMap((s) => [P2(s.a), P2(s.b)]), ...(plane ? plane.pts.map(P2) : [])];
  const minX = Math.min(...all.map((p) => p[0])), minY = Math.min(...all.map((p) => p[1]));
  const T = (p: Pt): Pt => rpt([(p[0] - minX) * scale + margin, (p[1] - minY) * scale + margin]);
  const items: FigureItem[] = [];
  // sichtbare Deckflächen leicht getönt (Tiefeneindruck)
  for (const [x, y, z] of cells) {
    if (filled(x, y, z + 1)) continue;
    if (occluded([x + 0.5, y + 0.5, z + 1], cells, VIEW_K)) continue;
    const top: V3[] = [[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]];
    items.push({ k: "polygon", points: top.map((q) => T(P2(q))), fill: true, color: "muted" });
  }
  if (plane) items.push({ k: "polygon", points: plane.pts.map((q) => T(P2(q))), fill: true, color: plane.color ?? "accent" });
  for (const s of segs) items.push({ k: "segment", from: T(P2(s.a)), to: T(P2(s.b)) });
  if (plane?.label) {
    const pts = plane.pts.map((q) => T(P2(q)));
    const top = [...pts].sort((p, q) => p[1] - q[1] || q[0] - p[0])[0];
    items.push({ k: "text", at: rpt([top[0] + 0.9, top[1] - 0.2]), text: plane.label });
  }
  for (const t of texts) { const q = T(P2(t.at)); items.push({ k: "text", at: rpt([q[0] + t.off[0], q[1] + t.off[1]]), text: t.text }); }
  setKavalier(was);
  const pts = items.flatMap((it) => (it.k === "segment" ? [it.from, it.to] : it.k === "polygon" ? it.points : it.k === "text" ? [it.at] : []));
  return { items, w: Math.ceil(Math.max(...pts.map((p) => p[0])) + margin), h: Math.ceil(Math.max(...pts.map((p) => p[1])) + margin) };
}
