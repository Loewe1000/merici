// Helfer für Klasse 9, Kapitel 4 (Ähnlichkeit): Zahlenlücken, Ähnlichkeit von Vielecken, Dreiecke aus Winkeln,
// Strahlensatzfiguren (V und X) in beliebiger Lage mit Beschriftung der Abschnitte.
// Zeichnungen in Kästchen, y zeigt nach UNTEN (wie figure). Rechnungen in „mathematischen“ Koordinaten (y nach oben)
// werden erst beim Zeichnen gespiegelt (toFig).

import { formatNumber } from "../check";
import type { Content, DrawColor, FigureItem, Mistake, NumberGap, Pt, Rng, SelectGap } from "../types";
import { figureLint } from "@schule/luecken/src/ui/content/figureLayoutLegacy";
import { besideLabel, clean, fit, pick, randInt, rp, shuffle } from "./util-k8-k2";

/** wiederholt, bis die Bedingung gilt; wirft, statt still einen ungültigen Versuch zu liefern */
export function retry<T>(make: () => T, ok: (value: T) => boolean, tries = 3000): T {
  for (let i = 0; i < tries; i++) { const v = make(); if (ok(v)) return v; }
  throw new Error("retry: keine gültige Aufgabe gefunden");
}

export const fmt = (v: number) => formatNumber(clean(v));
/** „3,5 cm“ */
export const u = (v: number, unit: string) => `${fmt(v)} ${unit}`;
export const deg = (v: number) => `${fmt(v)}°`;
export const rad = (d: number) => (d * Math.PI) / 180;
export const degOf = (r: number) => (r * 180) / Math.PI;

/** Wert hat höchstens `digits` Nachkommastellen */
export const nice = (v: number, digits = 1) => Math.abs(v * 10 ** digits - Math.round(v * 10 ** digits)) < 1e-7;

export interface NgOpts {
  unit?: string;
  mistakes?: Mistake[];
  signed?: boolean;
  /** Standard true: Komma-Taste für alle Felder (gleiche Tasten, verrät nichts) */
  decimal?: boolean;
  round?: number;
}

/**
 * Zahlenlücke: Fehlerwerte ohne die Lösung, ohne Doppelte, nur tippbare Werte (≤ 3 Nachkommastellen, bei unsigned > 0).
 * Bei Rundungsvorgabe zählen Fehlerwerte, die gerundet der Lösung gleichen, nicht.
 */
export function ng(answer: number, o: NgOpts = {}): NumberGap {
  const a = clean(answer);
  const gap: NumberGap = { gap: "number", answer: a };
  if (o.unit) gap.unit = o.unit;
  if (o.decimal !== false) gap.decimal = true;
  if (o.signed) gap.signed = true;
  if (o.round !== undefined) gap.round = o.round;
  const r = (v: number) => (o.round === undefined ? clean(v) : Math.round(v * 10 ** o.round) / 10 ** o.round);
  const seen = new Set<number>();
  const ms: Mistake[] = [];
  for (const m of o.mistakes ?? []) {
    const v = o.round === undefined ? clean(m.value) : r(m.value);
    if (!Number.isFinite(v) || Math.abs(v - r(a)) < 1e-9) continue;
    if (!o.signed && v <= 0) continue;
    if (!nice(v, 3)) continue;
    const key = Math.round(v * 1e6);
    if (seen.has(key)) continue;
    seen.add(key);
    ms.push({ ...m, value: v });
  }
  if (ms.length) gap.mistakes = ms;
  return gap;
}

/** Auswahl im Text mit gezielten Hinweisen je falscher Option */
export function selm(options: string[], answer: number, msgs: Record<number, string> = {}): SelectGap {
  const gap: SelectGap = { gap: "select", options, answer };
  const mistakes = Object.entries(msgs).map(([k, message]) => ({ option: Number(k), message })).filter((m) => m.option !== answer);
  if (mistakes.length) gap.mistakes = mistakes;
  return gap;
}

// ---------------------------------------------------------------------------
// Ähnlichkeit von Vielecken (auch gedreht/gespiegelt)

function shape(P: readonly Pt[]): { sides: number[]; angles: number[] } {
  const n = P.length;
  const sides = P.map((p, i) => Math.hypot(P[(i + 1) % n][0] - p[0], P[(i + 1) % n][1] - p[1]));
  const per = sides.reduce((s, v) => s + v, 0);
  const angles = P.map((p, i) => {
    const a = P[(i + n - 1) % n], c = P[(i + 1) % n];
    const v1 = [a[0] - p[0], a[1] - p[1]], v2 = [c[0] - p[0], c[1] - p[1]];
    return Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1])))));
  });
  return { sides: sides.map((s) => s / per), angles };
}

/** gleiche Form: gleiche Winkel und Seitenverhältnisse in zyklischer Reihenfolge (auch umgekehrt = gespiegelt) */
export function similarPoly(P: readonly Pt[], Q: readonly Pt[]): boolean {
  if (P.length !== Q.length) return false;
  const n = P.length;
  const a = shape(P);
  const eq = (x: number, y: number) => Math.abs(x - y) < 1e-6;
  for (const R of [Q, [...Q].reverse()]) {
    const b = shape(R);
    for (let k = 0; k < n; k++) {
      if (a.sides.every((s, i) => eq(s, b.sides[(i + k) % n])) && a.angles.every((w, i) => eq(w, b.angles[(i + k) % n]))) return true;
    }
  }
  return false;
}

/** Winkel (Grad) eines Dreiecks aus drei Punkten, sortiert */
export function triAnglesOf(P: readonly Pt[]): number[] {
  return shape(P).angles.map(degOf).sort((x, y) => x - y);
}
/** ähnliche Dreiecke: gleiche Winkel (Toleranz 0,1° wegen gerundeter Zeichenkoordinaten) */
export const similarTri = (P: readonly Pt[], Q: readonly Pt[]) => {
  const a = triAnglesOf(P), b = triAnglesOf(Q);
  return a.every((w, i) => Math.abs(w - b[i]) < 0.1);
};

// ---------------------------------------------------------------------------
// Geometrie in mathematischen Koordinaten (y nach oben)

export const polar = (c: Pt, r: number, d: number): Pt => [c[0] + r * Math.cos(rad(d)), c[1] + r * Math.sin(rad(d))];
/** math → Kästchen (y nach unten) */
export const toFig = (p: Pt): Pt => rp([p[0], -p[1]]);
export const lerp = (p: Pt, q: Pt, t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
export const len = (p: Pt, q: Pt) => Math.hypot(q[0] - p[0], q[1] - p[1]);

/** Dreieck mit Winkeln α (bei A) und β (bei B), Grundseite AB = c, A im Ursprung, C oberhalb (math) */
export function triFromAngles(al: number, be: number, c: number): [Pt, Pt, Pt] {
  const ga = 180 - al - be;
  const b = (c * Math.sin(rad(be))) / Math.sin(rad(ga));
  return [[0, 0], [c, 0], polar([0, 0], b, al)];
}

/** Dreieck aus drei Seiten a = BC, b = CA, c = AB (math, A im Ursprung, B auf der x-Achse, C oben) */
export function triFromSides(a: number, b: number, c: number): [Pt, Pt, Pt] | null {
  if (a + b <= c || a + c <= b || b + c <= a) return null;
  const x = (b * b + c * c - a * a) / (2 * c);
  const y = Math.sqrt(Math.max(0, b * b - x * x));
  return [[0, 0], [c, 0], [x, y]];
}

/** Winkel (Grad, gerundet) an den Ecken A, B, C */
export function anglesABC(P: readonly Pt[]): [number, number, number] {
  const at = (i: number) => {
    const p = P[i], a = P[(i + 1) % 3], b = P[(i + 2) % 3];
    const v1 = [a[0] - p[0], a[1] - p[1]], v2 = [b[0] - p[0], b[1] - p[1]];
    return degOf(Math.acos((v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1]))));
  };
  return [at(0), at(1), at(2)];
}

/** Punkte drehen (Grad, gegen den Uhrzeigersinn, math) und optional spiegeln (x → −x) */
export function transform(P: readonly Pt[], rot: number, mirror = false): Pt[] {
  const c = Math.cos(rad(rot)), s = Math.sin(rad(rot));
  return P.map(([x0, y]) => { const x = mirror ? -x0 : x0; return [x * c - y * s, x * s + y * c] as Pt; });
}
export const shiftPts = (P: readonly Pt[], dx: number, dy: number): Pt[] => P.map(([x, y]) => [x + dx, y + dy] as Pt);
export const scalePts = (P: readonly Pt[], k: number): Pt[] => P.map(([x, y]) => [x * k, y * k] as Pt);
export const bbox = (P: readonly Pt[]) => ({
  x0: Math.min(...P.map((p) => p[0])), x1: Math.max(...P.map((p) => p[0])),
  y0: Math.min(...P.map((p) => p[1])), y1: Math.max(...P.map((p) => p[1])),
});

/** Eckennamen außen (weg vom Schwerpunkt), in Kästchen-Koordinaten */
export function namesAt(P: readonly Pt[], names: readonly string[], d = 0.75): FigureItem[] {
  const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cy = P.reduce((s, p) => s + p[1], 0) / P.length;
  return P.map((p, i) => {
    const vx = p[0] - cx, vy = p[1] - cy;
    const l = Math.hypot(vx, vy) || 1;
    return { k: "text", at: rp([p[0] + (vx / l) * d, p[1] + (vy / l) * d]), text: names[i] } as FigureItem;
  });
}

/** Winkelbogen an Ecke i eines Dreiecks (Kästchen-Koordinaten) */
export function angleAt(P: readonly Pt[], i: number, label?: string, color?: DrawColor, r?: number): FigureItem {
  const n = P.length;
  const item: FigureItem = { k: "angle", at: rp(P[i]), a: rp(P[(i + 1) % n]), b: rp(P[(i + n - 1) % n]) };
  if (r) item.r = r;
  if (label) item.label = label;
  if (color) item.color = color;
  return item;
}

// ---------------------------------------------------------------------------
// Strahlensatzfigur

export interface InterSpec {
  kind: "V" | "X";
  /** Abstände von Z auf Strahl 1 bzw. 2 (je Parallele einer; bei X: der zweite Wert negativ = andere Seite) */
  d1: number[];
  d2: number[];
  /** Namen: Zentrum, Punkte auf Strahl 1 und 2 (je Parallele) */
  z: string;
  n1: string[];
  n2: string[];
  /** Kästchen je Längeneinheit */
  scale: number;
  /** Richtung von Strahl 1 (Grad, math) und Öffnungswinkel */
  rot: number;
  spread: number;
  mirror?: boolean;
  /** Parallelen als parallel markieren (Pfeilspitzen) – false z. B. bei der Umkehrung */
  marks?: boolean;
  /** Beschriftungen an Strecken zwischen zwei benannten Punkten (Zentrum eingeschlossen) */
  labels?: { from: string; to: string; text: string }[];
  /** Farbe der Parallelen (Standard accent) */
  parColor?: DrawColor | "ink";
  /** zusätzliche Elemente in math-Koordinaten (z. B. Winkelbögen), bekommen die Punkte als Wörterbuch */
  extra?: (pts: Record<string, Pt>) => FigureItem[];
}

/** Strahlensatzfigur als figure: Zentrum, zwei Strahlen (V) bzw. Geraden (X), Parallelen; Namen und Längen außen */
export function interFig(spec: InterSpec): Extract<Content, { t: "figure" }> {
  const dir1 = spec.rot, dir2 = spec.rot + (spec.mirror ? -spec.spread : spec.spread);
  const Z: Pt = [0, 0];
  const pts: Record<string, Pt> = { [spec.z]: Z };
  const math: Record<string, Pt> = { [spec.z]: Z };
  spec.d1.forEach((d, i) => { math[spec.n1[i]] = polar(Z, d * spec.scale, dir1); });
  spec.d2.forEach((d, i) => { math[spec.n2[i]] = polar(Z, d * spec.scale, dir2); });
  for (const [k, p] of Object.entries(math)) pts[k] = toFig(p);
  const items: FigureItem[] = [];
  const far = (ds: number[], sign: number) => Math.max(...ds.map((d) => d * sign), 0);
  for (const [ds, dir] of [[spec.d1, dir1], [spec.d2, dir2]] as [number[], number][]) {
    const pos = far(ds, 1) * spec.scale, neg = far(ds, -1) * spec.scale;
    const from = neg > 0 ? polar(Z, -(neg + 1.2), dir) : Z;
    items.push({ k: "segment", from: toFig(from), to: toFig(polar(Z, pos + 1.5, dir)) });
  }
  spec.d1.forEach((_, i) => {
    const seg: FigureItem = { k: "segment", from: pts[spec.n1[i]], to: pts[spec.n2[i]] };
    if (spec.marks !== false) seg.parallel = 1;
    if (spec.parColor !== "ink") seg.color = spec.parColor ?? "accent";
    items.push(seg);
  });
  // Beschriftungen: Strecke auf einem Strahl → Seite weg vom anderen Strahl; Parallele → weg von Z
  const onRay = (name: string): { ray: 1 | 2; d: number } | null => {
    const i1 = spec.n1.indexOf(name);
    if (i1 >= 0) return { ray: 1, d: spec.d1[i1] };
    const i2 = spec.n2.indexOf(name);
    if (i2 >= 0) return { ray: 2, d: spec.d2[i2] };
    return name === spec.z ? null : null;
  };
  for (const l of spec.labels ?? []) {
    const p = pts[l.from], q = pts[l.to];
    const a = onRay(l.from), b = onRay(l.to);
    let away: Pt;
    const ray = a?.ray ?? b?.ray;
    const sameRay = !a || !b || a.ray === b.ray;
    if (sameRay && ray) {
      const dm = ((a?.d ?? 0) + (b?.d ?? 0)) / 2;
      away = toFig(polar(Z, dm * spec.scale, ray === 1 ? dir2 : dir1));
    } else away = Z;
    const segLen = Math.hypot(q[0] - p[0], q[1] - p[1]);
    items.push(besideLabel(p, q, away, l.text, segLen < 3 ? 0.9 : 0.6));
  }
  // Punkte und Namen
  items.push({ k: "point", at: Z });
  const bis = rad((dir1 + dir2) / 2);
  const zOff: Pt = spec.kind === "V" ? [-Math.cos(bis), Math.sin(bis)] : [Math.sin(bis), Math.cos(bis)];
  items.push({ k: "text", at: rp([zOff[0] * 0.9, zOff[1] * 0.9]), text: spec.z });
  // Namen: senkrecht zum eigenen Strahl, auf der vom Partner (anderer Strahl) abgewandten Seite, leicht nach außen
  spec.d1.forEach((_, i) => {
    for (const [name, partner] of [[spec.n1[i], spec.n2[i]], [spec.n2[i], spec.n1[i]]]) {
      const p = pts[name], o = pts[partner];
      const zf = pts[spec.z];
      const rl = Math.hypot(p[0] - zf[0], p[1] - zf[1]) || 1;
      const ux = (p[0] - zf[0]) / rl, uy = (p[1] - zf[1]) / rl;
      let nx = -uy, ny = ux;
      if ((o[0] - p[0]) * nx + (o[1] - p[1]) * ny > 0) { nx = -nx; ny = -ny; }
      items.push({ k: "point", at: p }, { k: "text", at: rp([p[0] + nx * 0.8 + ux * 0.25, p[1] + ny * 0.8 + uy * 0.25]), text: name });
    }
  });
  if (spec.extra) items.push(...spec.extra(pts));
  return fit(items, { margin: 1 });
}

/** zufällige Lage einer Strahlensatzfigur */
export function randomLayout(rng: Rng, kind: "V" | "X"): { rot: number; spread: number; mirror: boolean } {
  const mirror = rng() < 0.5;
  const spread = kind === "V" ? randInt(rng, 30, 42) : randInt(rng, 38, 55);
  const b = kind === "V" ? pick(rng, [-10, -5, 0, 5, 10, 175, 180, 185]) : pick(rng, [-15, -8, 0, 8, 15]);
  return { rot: mirror ? b + spread / 2 : b - spread / 2, spread, mirror };
}

export { shuffle };

// ---------------------------------------------------------------------------
// Beschriftungen dürfen sich nicht überdecken – dieselbe Formel wie die Darstellung (src/ui/content/figureLayout.ts)

type FigNode = Extract<Content, { t: "figure" }>;

/** true, wenn die Figur Hinweise hat (Beschriftungen überdecken sich, liegen auf einer Linie oder sind abgeschnitten) */
export function figureCrowded(fig: FigNode): boolean {
  return figureLint(fig).length > 0;
}

/** alle Figuren einer Aufgabe (Schritte und Einleitung) */
export function figuresOf(d: { intro?: Content[]; steps: { content: Content[] }[] }): FigNode[] {
  return [...(d.intro ?? []), ...d.steps.flatMap((s) => s.content)].filter((c): c is FigNode => c.t === "figure");
}
