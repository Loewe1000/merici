// Gemeinsame Helfer für Klasse 6, Kapitel 3 (Kreis und Winkel) und Kapitel 6 (Winkel- und Symmetriebetrachtungen).
// Geometrie in Kästchen (5 mm), y zeigt im Bild nach unten. Winkelrichtungen in Grad wie in Mathe: 0° = rechts,
// gegen den Uhrzeigersinn positiv.

import type { AngleGap, Content, DrawColor, FigureItem, Mistake, NumberGap, Pt, Rng, Task } from "../types";
import { mistake, num, pick, randInt, sample, sel, shuffle, step, text } from "./util-k1a";
import { choice as choiceOf, matchNode, sortNode } from "./util-k1b";

export { mistake, num, pick, randInt, sample, sel, shuffle, step, text, choiceOf, matchNode, sortNode };

export type Draft = Omit<Task, "blockId" | "level" | "key">;

export const GREEK = ["α", "β", "γ", "δ", "ε"];
export const DEG = "°";
export const deg = (n: number) => `${n}°`;

// ---------------------------------------------------------------------------
// Zahlen

export const r3 = (v: number) => Math.round(v * 1000) / 1000;
export const rp = (p: Pt): Pt => [r3(p[0]), r3(p[1])];
export const rad = (d: number) => (d * Math.PI) / 180;
export const mod360 = (d: number) => ((d % 360) + 360) % 360;
export const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
export const randStep = (rng: Rng, min: number, max: number, stepSize: number) => min + stepSize * randInt(rng, 0, Math.floor((max - min) / stepSize));

/** Winkel-Lücke in Grad; Fehlerhinweise, die mit der Lösung zusammenfallen (auch in der Toleranz), fallen weg. */
export function angGap(answer: number, mistakes: Mistake[] = [], tolerance?: number): NumberGap {
  const tol = tolerance ?? 0;
  const seen = new Set<number>();
  const list = mistakes.filter((m) => {
    if (!Number.isFinite(m.value) || m.value < 0 || Math.abs(m.value - answer) <= tol + 1e-9 || seen.has(m.value)) return false;
    seen.add(m.value);
    return true;
  });
  const gap: NumberGap = { gap: "number", answer, unit: DEG };
  if (tolerance !== undefined) gap.tolerance = tolerance;
  if (list.length) gap.mistakes = list;
  return gap;
}

// ---------------------------------------------------------------------------
// Geometrie

/** Punkt in Richtung d (Grad) im Abstand r von c (Bildkoordinaten, y nach unten) */
export const polar = (c: Pt, r: number, d: number): Pt => [c[0] + r * Math.cos(rad(d)), c[1] - r * Math.sin(rad(d))];
/** Richtung von a nach b in Grad (0 = rechts, gegen den Uhrzeigersinn) */
export const dirOf = (a: Pt, b: Pt) => mod360((Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI);
export const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
/** Innenwinkel bei v zwischen den Richtungen zu p und q (0…180) */
export function angleAt(v: Pt, p: Pt, q: Pt): number {
  const d = Math.abs(mod360(dirOf(v, q) - dirOf(v, p)));
  return d > 180 ? 360 - d : d;
}
/** Schnittpunkt der Geraden p + s·u und q + t·v (null bei parallel) */
export function intersect(p: Pt, u: Pt, q: Pt, v: Pt): { at: Pt; s: number; t: number } | null {
  const det = u[0] * v[1] - u[1] * v[0];
  if (Math.abs(det) < 1e-9) return null;
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const s = (dx * v[1] - dy * v[0]) / det;
  const t = (dx * u[1] - dy * u[0]) / det;
  return { at: [p[0] + s * u[0], p[1] + s * u[1]], s, t };
}
export const unit = (d: number): Pt => [Math.cos(rad(d)), -Math.sin(rad(d))];

// ---------------------------------------------------------------------------
// Zeichenelemente

type SegExtra = Partial<Extract<FigureItem, { k: "segment" }>>;
export const seg = (from: Pt, to: Pt, extra: SegExtra = {}): FigureItem => ({ k: "segment", from: rp(from), to: rp(to), ...extra });
export const pt = (at: Pt, label?: string): FigureItem => (label ? { k: "point", at: rp(at), label } : { k: "point", at: rp(at) });
export const txt = (at: Pt, s: string): FigureItem => ({ k: "text", at: rp(at), text: s });
export const arcMark = (at: Pt, a: Pt, b: Pt, label?: string, extra: { reflex?: boolean; r?: number; color?: DrawColor } = {}): FigureItem => {
  const item: FigureItem = { k: "angle", at: rp(at), a: rp(a), b: rp(b), ...extra };
  if (label) item.label = label;
  return item;
};
export const rightMark = (at: Pt, a: Pt, b: Pt): FigureItem => ({ k: "right-angle", at: rp(at), a: rp(a), b: rp(b) });
export const circle = (center: Pt, r: number, extra: Partial<Extract<FigureItem, { k: "circle" }>> = {}): FigureItem => ({ k: "circle", center: rp(center), r: r3(r), ...extra });
export const arc = (center: Pt, r: number, from: number, to: number, extra: Partial<Extract<FigureItem, { k: "arc" }>> = {}): FigureItem => ({ k: "arc", center: rp(center), r: r3(r), from, to, ...extra });
export const poly = (points: Pt[], extra: Partial<Extract<FigureItem, { k: "polygon" }>> = {}): FigureItem => ({ k: "polygon", points: points.map(rp), ...extra });

function shiftPt(p: Pt, dx: number, dy: number): Pt { return rp([p[0] + dx, p[1] + dy]); }

/** alle Punkte eines Elements (für die Ausdehnung) */
function extent(item: FigureItem): Pt[] {
  switch (item.k) {
    case "segment": return [item.from, item.to];
    case "circle": case "arc": return [[item.center[0] - item.r, item.center[1] - item.r], [item.center[0] + item.r, item.center[1] + item.r]];
    case "polygon": return item.points;
    case "angle": case "point": case "text": case "right-angle": return [item.at];
    default: return [];
  }
}

function shiftItem(item: FigureItem, dx: number, dy: number): FigureItem {
  const s = (p: Pt) => shiftPt(p, dx, dy);
  switch (item.k) {
    case "segment": return { ...item, from: s(item.from), to: s(item.to) };
    case "circle": case "arc": return { ...item, center: s(item.center) };
    case "polygon": return { ...item, points: item.points.map(s) };
    case "angle": return { ...item, at: s(item.at), a: s(item.a), b: s(item.b) };
    case "right-angle": return { ...item, at: s(item.at), a: s(item.a), b: s(item.b) };
    case "point": case "text": return { ...item, at: s(item.at) };
    default: return item;
  }
}

/**
 * Zeichnung aus Elementen: verschiebt alles so, dass links/oben `margin` Kästchen Rand bleiben, und passt
 * Breite/Höhe an. extra = weitere Punkte, die in die Zeichenfläche gehören (z. B. Platz für Beschriftungen).
 */
export function figure(items: FigureItem[], opts: { margin?: number; grid?: boolean; tool?: boolean; extra?: Pt[]; angle?: AngleGap; minW?: number; minH?: number } = {}): Content {
  const margin = opts.margin ?? 1.2;
  const pts = [...items.flatMap(extent), ...(opts.extra ?? [])];
  if (opts.angle) pts.push(opts.angle.at, opts.angle.from);
  const x0 = Math.min(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1]));
  const x1 = Math.max(...pts.map((p) => p[0])), y1 = Math.max(...pts.map((p) => p[1]));
  // auf ganze Kästchen verschieben, damit Gitterpunkte Gitterpunkte bleiben
  const dx = Math.round(margin - x0), dy = Math.round(margin - y0);
  const width = Math.max(opts.minW ?? 0, Math.ceil(x1 + dx + margin));
  const height = Math.max(opts.minH ?? 0, Math.ceil(y1 + dy + margin));
  const node: Content = { t: "figure", width, height, items: items.map((item) => shiftItem(item, dx, dy)) };
  if (opts.grid) node.grid = true;
  if (opts.tool) node.tool = "geodreieck";
  if (opts.angle) node.angle = { ...opts.angle, at: shiftPt(opts.angle.at, dx, dy), from: shiftPt(opts.angle.from, dx, dy) };
  return node;
}

/** Winkel mit zwei Schenkeln: Scheitel V, erster Schenkel in Richtung d0, Öffnung a gegen den Uhrzeigersinn */
export function angleItems(V: Pt, d0: number, a: number, len1: number, len2: number, label?: string, opts: { reflex?: boolean; color?: DrawColor; names?: [string, string, string]; r?: number } = {}): FigureItem[] {
  const A = polar(V, len1, d0);
  const B = polar(V, len2, d0 + a);
  const items: FigureItem[] = [seg(V, A), seg(V, B)];
  // Winkelbogen: bei a ≤ 180 von A nach B (kleiner Winkel), sonst überstumpf
  items.push(a <= 180 ? arcMark(V, A, B, label, { color: opts.color, r: opts.r }) : arcMark(V, A, B, label, { reflex: true, color: opts.color, r: opts.r }));
  if (opts.names) items.push(pt(V, opts.names[0]), pt(A, opts.names[1]), pt(B, opts.names[2]));
  return items;
}

/** Dreieck aus zwei Winkeln (bei A und B) und der Grundseite AB (waagerecht, C oben) */
export function triangleFromAngles(a: number, b: number, base: number, start: Pt = [0, 0]): [Pt, Pt, Pt] {
  const A = start;
  const B: Pt = [start[0] + base, start[1]];
  const ac = (base * Math.sin(rad(b))) / Math.sin(rad(a + b));
  const C = polar(A, ac, a);
  return [A, B, C];
}

/**
 * Viereck ABCD (gegen den Uhrzeigersinn, AB waagerecht unten) aus den Innenwinkeln α, β, γ, δ (Summe 360) und den
 * Seiten AB, BC. null, wenn es so nicht geht.
 */
export function quadFromAngles(al: number, be: number, ga: number, ab: number, bc: number): [Pt, Pt, Pt, Pt] | null {
  const A: Pt = [0, 0];
  const B: Pt = [ab, 0];
  const hBC = 180 - be;
  const C = polar(B, bc, hBC);
  const hCD = hBC + 180 - ga;
  const hit = intersect(C, unit(hCD), A, unit(al));
  if (!hit || hit.s < 1 || hit.t < 1) return null;
  return [A, B, C, hit.at];
}

/** Geradenkreuzung: Richtungen der zwei Geraden; liefert die vier Winkelbögen (gegen den Uhrzeigersinn ab d1) */
export function crossing(S: Pt, d1: number, d2: number, len: number, labels: (string | undefined)[], colors: (DrawColor | undefined)[] = []): FigureItem[] {
  // d1 < d2 < d1 + 180
  const dirs = [d1, d2, d1 + 180, d2 + 180];
  const items: FigureItem[] = [seg(polar(S, len, d1 + 180), polar(S, len, d1)), seg(polar(S, len, d2 + 180), polar(S, len, d2))];
  for (let i = 0; i < 4; i++) {
    const label = labels[i];
    if (label === undefined && !colors[i]) continue;
    items.push(arcMark(S, polar(S, 3, dirs[i]), polar(S, 3, dirs[(i + 1) % 4]), label, { color: colors[i] }));
  }
  return items;
}

/** leichte Verzerrung für „nicht maßstäbliche“ Skizzen: ±(3…7)°, ohne die Winkelart zu ändern */
export function jitter(rng: Rng, value: number, lo = 12, hi = 168): number {
  for (let i = 0; i < 20; i++) {
    const v = value + (rng() < 0.5 ? -1 : 1) * randInt(rng, 3, 7);
    if (v < lo || v > hi) continue;
    if ((value < 90) !== (v < 90) || value === 90) continue;
    return v;
  }
  return value;
}

export const NOT_TO_SCALE: Content = text("Skizze, nicht maßstäblich");

// ---------------------------------------------------------------------------
// Auswahl-Helfer

/** Einfachauswahl aus Texten (gemischt) */
export function single(rng: Rng, correct: string, wrong: string[]): Content {
  return choiceOf(rng, [correct], wrong.filter((w) => w !== correct));
}

/** Auswahl „stimmt / stimmt nicht“ als Tabelle; whyTrue/whyFalse sind optionale gezielte Rückmeldungen. */
export function truthTable(statements: { text: string; ok: boolean; whyTrue?: string; whyFalse?: string }[]): Content {
  return {
    t: "table",
    head: [["Aussage"], ["stimmt?"]],
    rows: statements.map((s) => {
      const gap = sel(["stimmt", "stimmt nicht"], s.ok ? 0 : 1);
      const why = s.ok ? s.whyTrue : s.whyFalse;
      if (why) gap.mistakes = [{ option: s.ok ? 1 : 0, message: why }];
      return [[s.text], [gap]];
    }),
  };
}

export const unique = <T,>(items: T[]) => [...new Set(items)];
export { sample as pickSome };

/** Ausdehnung einer Gruppe von Elementen */
export function bounds(items: FigureItem[]): [number, number, number, number] {
  const pts = items.flatMap(extent);
  return [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];
}

/** Gruppen nebeneinander (cols je Zeile), jede Gruppe in eine eigene Zelle, Abstand gap Kästchen */
export function arrange(groups: FigureItem[][], cols: number, gap = 2): FigureItem[] {
  const boxes = groups.map(bounds);
  const cellW = Math.max(...boxes.map((b) => b[2] - b[0]));
  const cellH = Math.max(...boxes.map((b) => b[3] - b[1]));
  const out: FigureItem[] = [];
  groups.forEach((group, i) => {
    const b = boxes[i];
    const col = i % cols, row = Math.floor(i / cols);
    // in der Zelle zentrieren
    const dx = col * (cellW + gap) + (cellW - (b[2] - b[0])) / 2 - b[0];
    const dy = row * (cellH + gap) + (cellH - (b[3] - b[1])) / 2 - b[1];
    out.push(...group.map((item) => shiftItem(item, dx, dy)));
  });
  return out;
}

export const moveItems = (items: FigureItem[], dx: number, dy: number) => items.map((item) => shiftItem(item, dx, dy));

/** Mehrfachauswahl („Wähle alle …“): immer als Mehrfachauswahl, auch wenn nur eine Antwort richtig ist. */
export function multi(rng: Rng, correct: string[], wrong: string[]): Content {
  const options = shuffle(rng, unique([...correct, ...wrong.filter((w) => !correct.includes(w))]));
  return { t: "choice", options, answer: correct.map((c) => options.indexOf(c)).sort((a, b) => a - b), multiple: true };
}

/** Behält eine verzerrte Zeichnung die Winkelart? (spitz/recht/stumpf, mindestens 4° Abstand zu 90°) */
export function keepsType(orig: number, drawn: number): boolean {
  if (orig === 90) return drawn === 90;
  if ((orig < 90) !== (drawn < 90)) return false;
  return Math.abs(drawn - 90) >= 4 && drawn >= 8 && drawn <= 172;
}
