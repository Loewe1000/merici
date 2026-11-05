// Gemeinsame Helfer für Kapitel 4 (Flächeninhalt und Umfang): Zufall, Bausteine, Flächen- und Längeneinheiten,
// Kästchenfiguren (Polyominos) und zusammengesetzte Rechteckfiguren.
// Alle Größen werden intern ganzzahlig gerechnet: Längen in mm, Flächen in mm² – keine Rundungsartefakte.

import { formatNumber } from "../check";
import type { BlockDef, Content, FigureItem, Inline, Level, Mistake, NumberGap, Pt, Rng, SelectGap, Step, Task } from "../types";

export type Draft = Omit<Task, "blockId" | "level" | "key">;
export const fmt = formatNumber;

// ---------------------------------------------------------------------------
// Zufall

export const randInt = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
export const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];
export const chance = (rng: Rng, p: number) => rng() < p;

export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const sample = <T,>(rng: Rng, items: readonly T[], count: number): T[] => shuffle(rng, items).slice(0, count);

export const NAMES = ["Tim", "Lea", "Ole", "Mia", "Jonas", "Emma", "Finn", "Lina", "Paul", "Hanna", "Ben", "Frieda", "Noah", "Ida", "Emil", "Maja"];

// ---------------------------------------------------------------------------
// Bausteine

/** Zahlenlücke; Fehlerhinweise für die richtige Antwort, doppelte oder ungültige Werte werden entfernt. */
export function num(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const gap: NumberGap = { gap: "number", answer: clean(answer), ...extra };
  gap.answer = clean(answer);
  if (!Number.isInteger(gap.answer)) gap.decimal = true;
  if (extra.mistakes) {
    const seen = new Set<number>();
    gap.mistakes = extra.mistakes
      .map((item) => ({ ...item, value: clean(item.value) }))
      .filter((item) => {
        if (!Number.isFinite(item.value) || item.value <= 0 || Math.abs(item.value - gap.answer) < 1e-9) return false;
        const key = Math.round(item.value * 1e6);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  return gap;
}

/** entfernt Gleitkomma-Reste (0,1 + 0,2 …) */
export const clean = (value: number) => Number(value.toPrecision(12));

export const mk = (value: number, message: string): Mistake => ({ value, message });

export const sel = (options: string[], answer: number): SelectGap => ({ gap: "select", options, answer });

export const text = (...parts: Inline[]): Content => ({ t: "text", parts });

export const step = (instruction: string, content: Content[], hint: string, explanation: string): Step => ({ instruction, content, hint, explanation });

export const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });

/** Einfach- oder Mehrfachauswahl; Reihenfolge gemischt, Texte eindeutig. */
export function choice(rng: Rng, correct: string[], wrong: string[]): Content {
  const uniqueWrong = [...new Set(wrong)].filter((item) => !correct.includes(item));
  const options = shuffle(rng, [...correct, ...uniqueWrong]);
  const answer = correct.map((item) => options.indexOf(item)).sort((a, b) => a - b);
  return correct.length > 1 ? { t: "choice", options, answer, multiple: true } : { t: "choice", options, answer };
}

/** Mehrfachauswahl, auch wenn nur eine Antwort richtig ist (das Kind weiß nicht, wie viele). */
export function multiChoice(rng: Rng, correct: string[], wrong: string[]): Content {
  const node = choice(rng, correct, wrong);
  if (node.t === "choice") node.multiple = true;
  return node;
}

/** Auswahl mit fester Reihenfolge (z. B. Aussagen-Erklärungen), answer = Index in options. */
export const fixedChoice = (options: string[], answer: number[], multiple = false): Content => (multiple ? { t: "choice", options, answer, multiple } : { t: "choice", options, answer });

/** Sortieren: Kärtchen liegen nie schon richtig. */
export function sortNode(rng: Rng, items: { text: string; key: number }[], ascending: boolean, direction: string): Content {
  let shown = shuffle(rng, items);
  const target = () => [...shown.keys()].sort((a, b) => (ascending ? shown[a].key - shown[b].key : shown[b].key - shown[a].key));
  for (let i = 0; i < 20 && target().every((value, index) => value === index); i++) shown = shuffle(rng, items);
  if (target().every((value, index) => value === index)) shown = [...shown].reverse();
  return { t: "sort", items: shown.map((item) => item.text), answer: target(), direction };
}

/** Zuordnen: Paare (links → rechts); rechte Seite gemischt, eindeutig. */
export function matchNode(rng: Rng, pairs: { left: string; right: string }[], extraRight: string[] = []): Content {
  const right = shuffle(rng, [...new Set([...pairs.map((pair) => pair.right), ...extraRight])]);
  return { t: "match", left: pairs.map((pair) => pair.left), right, answer: pairs.map((pair) => right.indexOf(pair.right)) };
}

export const CMP = ["<", "=", ">"];
export const cmpIndex = (a: number, b: number) => (a < b ? 0 : a === b ? 1 : 2);

// ---------------------------------------------------------------------------
// Einheiten (Längen in mm, Flächen in mm²)

export interface Unit { sym: string; f: number; name: string }

export const L = {
  km: { sym: "km", f: 1_000_000, name: "Kilometer" },
  m: { sym: "m", f: 1000, name: "Meter" },
  dm: { sym: "dm", f: 100, name: "Dezimeter" },
  cm: { sym: "cm", f: 10, name: "Zentimeter" },
  mm: { sym: "mm", f: 1, name: "Millimeter" },
} satisfies Record<string, Unit>;

export const F = {
  km2: { sym: "km²", f: 1e12, name: "Quadratkilometer" },
  ha: { sym: "ha", f: 1e10, name: "Hektar" },
  a: { sym: "a", f: 1e8, name: "Ar" },
  m2: { sym: "m²", f: 1e6, name: "Quadratmeter" },
  dm2: { sym: "dm²", f: 1e4, name: "Quadratdezimeter" },
  cm2: { sym: "cm²", f: 100, name: "Quadratzentimeter" },
  mm2: { sym: "mm²", f: 1, name: "Quadratmillimeter" },
} satisfies Record<string, Unit>;

/** Flächeneinheiten groß → klein (Umrechnungszahl jeweils 100) */
export const AREA_UNITS: Unit[] = [F.km2, F.ha, F.a, F.m2, F.dm2, F.cm2, F.mm2];
export const LENGTH_UNITS: Unit[] = [L.km, L.m, L.dm, L.cm, L.mm];

/** Flächeneinheit zur Längeneinheit (cm → cm²) */
export const SQUARE: Record<string, Unit> = { km: F.km2, m: F.m2, dm: F.dm2, cm: F.cm2, mm: F.mm2 };

export const areaIndex = (unit: Unit) => AREA_UNITS.indexOf(unit);
export const nextSmaller = (unit: Unit) => AREA_UNITS[areaIndex(unit) + 1];
export const nextBigger = (unit: Unit) => AREA_UNITS[areaIndex(unit) - 1];

/** Maßzahl von v (Grundeinheit) in unit, ohne Gleitkomma-Reste */
export const val = (v: number, unit: Unit) => clean(v / unit.f);
/** „3 m²“, „2,5 cm“ */
export const q = (v: number, unit: Unit) => `${fmt(val(v, unit))} ${unit.sym}`;
/** Ist v in unit eine ganze Zahl? */
export const whole = (v: number, unit: Unit) => Number.isInteger(val(v, unit));

/** 1 m² = 100 dm² */
export const areaLine = (big: Unit, small: Unit) => `1 ${big.sym} = ${fmt(big.f / small.f)} ${small.sym}`;

/** typische Fehler beim Umrechnen von Flächen: Umrechnungszahl 10 oder 1000 statt 100 (bzw. statt 100ⁿ). */
export function areaFactorMistakes(value: number, from: Unit, to: Unit): Mistake[] {
  const exact = from.f / to.f;
  const steps = Math.round(Math.log10(Math.max(exact, 1 / exact)) / 2);
  const down = exact > 1;
  const big = down ? from : to;
  const small = down ? to : from;
  const lengthLike = 10 ** steps; // so viel wäre es bei Längeneinheiten
  const wrongFactors = [lengthLike, 1000, 10 ** (2 * steps + 1)].filter((factor) => factor !== 10 ** (2 * steps));
  const out = [...new Set(wrongFactors)].map((factor) => {
    const wrong = down ? value * factor : value / factor;
    const message = factor === lengthLike
      ? `Das wäre die Umrechnung für Längen. Bei Flächen ist die Umrechnungszahl 100 für jeden Schritt: ${areaLine(big, small)}.`
      : `Prüfe die Umrechnungszahl: ${areaLine(big, small)}.`;
    return mk(wrong, message);
  });
  out.push(mk(value / exact, `Falsche Richtung: Von ${from.sym} nach ${to.sym} wird die Maßzahl ${down ? "größer" : "kleiner"}.`));
  return out;
}

// ---------------------------------------------------------------------------
// Kästchenfiguren (Polyominos). Kästchen [x, y] = linke obere Ecke, y nach unten.

export type Cell = [number, number];
const key = ([x, y]: Pt) => `${x},${y}`;

export const rectCells = (x: number, y: number, w: number, h: number): Cell[] => {
  const out: Cell[] = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.push([x + i, y + j]);
  return out;
};

export const shift = (cells: Cell[], dx: number, dy: number): Cell[] => cells.map(([x, y]) => [x + dx, y + dy]);

export function bbox(cells: readonly Pt[]) {
  const xs = cells.map((c) => c[0]);
  const ys = cells.map((c) => c[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys), maxX = Math.max(...xs), maxY = Math.max(...ys);
  return { minX, minY, maxX, maxY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

/** normiert auf linke obere Ecke (0, 0) */
export function normalize(cells: Cell[]): Cell[] {
  const b = bbox(cells);
  return shift(cells, -b.minX, -b.minY).sort((a, b2) => a[1] - b2[1] || a[0] - b2[0]);
}

/** Umfang in Kästchenlängen (Anzahl der Randkanten) */
export function cellPerimeter(cells: Cell[]): number {
  const set = new Set(cells.map(key));
  let count = 0;
  for (const [x, y] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!set.has(key([x + dx, y + dy]))) count++;
  return count;
}

/** zusammenhängend über Kanten? */
export function connected(cells: Cell[]): boolean {
  if (!cells.length) return false;
  const set = new Set(cells.map(key));
  const seen = new Set([key(cells[0])]);
  const stack = [cells[0]];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = key([x + dx, y + dy]);
      if (set.has(k) && !seen.has(k)) { seen.add(k); stack.push([x + dx, y + dy]); }
    }
  }
  return seen.size === set.size;
}

/** ohne Löcher und ohne Stellen, an denen sich zwei Kästchen nur an einer Ecke berühren */
export function simpleShape(cells: Cell[]): boolean {
  if (!connected(cells)) return false;
  const set = new Set(cells.map(key));
  const b = bbox(cells);
  // Ecken-Berührung
  for (let y = b.minY - 1; y <= b.maxY; y++) {
    for (let x = b.minX - 1; x <= b.maxX; x++) {
      const a = set.has(key([x, y])), r = set.has(key([x + 1, y])), d = set.has(key([x, y + 1])), rd = set.has(key([x + 1, y + 1]));
      if ((a && rd && !r && !d) || (r && d && !a && !rd)) return false;
    }
  }
  // Löcher: Flutfüllung von außen
  const outside = new Set<string>();
  const start: Pt = [b.minX - 1, b.minY - 1];
  const stack: Pt[] = [start];
  outside.add(key(start));
  while (stack.length) {
    const [x, y] = stack.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < b.minX - 1 || nx > b.maxX + 1 || ny < b.minY - 1 || ny > b.maxY + 1) continue;
      const k = key([nx, ny]);
      if (set.has(k) || outside.has(k)) continue;
      outside.add(k);
      stack.push([nx, ny]);
    }
  }
  const total = (b.w + 2) * (b.h + 2);
  return outside.size + set.size === total;
}

/** Umriss eines einfachen Polyominos als Eckpunktliste (im Uhrzeigersinn auf dem Bildschirm). */
export function outline(cells: Cell[]): Pt[] {
  const set = new Set(cells.map(key));
  const next = new Map<string, Pt>();
  const add = (from: Pt, to: Pt) => next.set(key(from), to);
  for (const [x, y] of cells) {
    if (!set.has(key([x, y - 1]))) add([x, y], [x + 1, y]);
    if (!set.has(key([x + 1, y]))) add([x + 1, y], [x + 1, y + 1]);
    if (!set.has(key([x, y + 1]))) add([x + 1, y + 1], [x, y + 1]);
    if (!set.has(key([x - 1, y]))) add([x, y + 1], [x, y]);
  }
  // Start: oberste, dann linkeste Ecke
  const starts = [...next.keys()].map((k) => k.split(",").map(Number) as Pt).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const first = starts[0];
  const path: Pt[] = [first];
  let cur = next.get(key(first))!;
  for (let guard = 0; guard < 10_000 && key(cur) !== key(first); guard++) {
    path.push(cur);
    cur = next.get(key(cur))!;
  }
  // kollineare Punkte entfernen
  const out: Pt[] = [];
  for (let i = 0; i < path.length; i++) {
    const prev = path[(i - 1 + path.length) % path.length];
    const p = path[i];
    const nxt = path[(i + 1) % path.length];
    const cross = (p[0] - prev[0]) * (nxt[1] - p[1]) - (p[1] - prev[1]) * (nxt[0] - p[0]);
    if (cross !== 0) out.push(p);
  }
  return out;
}

/** Zufälliges einfaches Polyomino mit n Kästchen innerhalb von maxW × maxH (kompakt bevorzugt). */
export function randomPolyomino(rng: Rng, n: number, maxW: number, maxH: number, compact = 1): Cell[] {
  for (let attempt = 0; attempt < 400; attempt++) {
    const cells: Cell[] = [[Math.floor(maxW / 2), Math.floor(maxH / 2)]];
    const set = new Set(cells.map(key));
    while (cells.length < n) {
      const frontier: { c: Cell; w: number }[] = [];
      for (const [x, y] of cells) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const c: Cell = [x + dx, y + dy];
          if (c[0] < 0 || c[1] < 0 || c[0] >= maxW || c[1] >= maxH || set.has(key(c))) continue;
          const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([ex, ey]) => set.has(key([c[0] + ex, c[1] + ey]))).length;
          frontier.push({ c, w: nb ** compact });
        }
      }
      if (!frontier.length) break;
      const total = frontier.reduce((s, f) => s + f.w, 0);
      let r = rng() * total;
      let chosen = frontier[0].c;
      for (const f of frontier) { r -= f.w; if (r <= 0) { chosen = f.c; break; } }
      cells.push(chosen);
      set.add(key(chosen));
    }
    if (cells.length === n && simpleShape(cells)) return normalize(cells);
  }
  return rectCells(0, 0, n, 1);
}

// ---------------------------------------------------------------------------
// Polygone

export function shoelace(points: readonly Pt[]): number {
  let s = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    s += x1 * y2 - x2 * y1;
  }
  return Math.abs(s) / 2;
}

export function inside(points: readonly Pt[], [px, py]: Pt): boolean {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Anteil des Kästchens [x, y], der in der Figur liegt (Stichproben 10 × 10, Diagonalen nie getroffen). */
export function coverage(points: readonly Pt[], x: number, y: number): number {
  let count = 0;
  for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) if (inside(points, [x + (i + 0.31) / 10, y + (j + 0.67) / 10])) count++;
  return count / 100;
}

export const segLen = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export const scalePts = (points: readonly Pt[], k: number, dx = 0, dy = 0): Pt[] => points.map(([x, y]) => [clean(x * k + dx), clean(y * k + dy)]);

/** Figur-Knoten; Maße in Kästchen */
export const figure = (width: number, height: number, items: FigureItem[], grid = false): Content => ({ t: "figure", width, height, grid, items });

/** Seitenbeschriftungen einer rechtwinkligen Figur: Länge je Seite (in Einheiten des Polygons) */
export const sideLengths = (points: readonly Pt[]) => points.map((p, i) => Math.round(segLen(p, points[(i + 1) % points.length]) * 1e6) / 1e6);

/** Tabelle ohne Kopf */
export const table = (rows: Inline[][][], head?: Inline[][], rowHeads = false): Content => ({ t: "table", head, rows, rowHeads });
