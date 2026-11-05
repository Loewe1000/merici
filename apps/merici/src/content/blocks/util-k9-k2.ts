// Helfer für Klasse 9, Kapitel 2 (Satzgruppe des Pythagoras): Zahlenlücken mit Einheit bzw. Rundungsvorgabe,
// exakte Wurzeln (Formel-Gruppe „☐√☐“), pythagoreische Tripel, rechtwinklige Dreiecke nach Rolle (Maßstab),
// Dreieck mit Höhe auf die Hypotenuse (Fußpunkt), Quader im Schrägbild.
// Baut auf util-k8-k2.ts (Bausteine, Figuren, Schrägbilder) und helpers.ts (rightTriangle) auf.

import { rightTriangle, type RightTriangleSpec } from "@schule/luecken/src/content/helpers";
import { roundName, roundTo } from "@schule/luecken/src/content/formats";
import { m } from "@schule/luecken/src/content/math";
import type { BlockDef, Content, FigureItem, Level, MathContent, Mistake, NumberGap, Pt, Rng, Task } from "../types";
import { figureLint } from "@schule/luecken/src/ui/content/figureLayoutLegacy";
import { clean, fmt, mapItem, num, prismSolid, type SolidOut, type V3 } from "./util-k8-k2";

export * from "./util-k8-k2";

export type Fig = Extract<Content, { t: "figure" }>;

/** Zahlenlücke mit Einheit; Fehlerwerte mit mehr als drei Nachkommastellen werden weggelassen */
export function nu(answer: number, unit = "", mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap {
  const ms = mistakes
    .map((mm) => ({ ...mm, value: clean(mm.value) }))
    .filter((mm) => Number.isFinite(mm.value) && Math.abs(mm.value * 1000 - Math.round(mm.value * 1000)) < 1e-6);
  return num(clean(answer), { ...(unit ? { unit } : {}), mistakes: ms, ...extra });
}

/** Zahlenlücke mit Rundungsvorgabe (answer ungerundet); Fehlerwerte werden ebenso gerundet */
export function rd(answer: number, digits: number, unit = "", mistakes: Mistake[] = []): NumberGap {
  const want = roundTo(answer, digits);
  const seen = new Set<number>();
  const ms: Mistake[] = [];
  for (const mm of mistakes) {
    if (!Number.isFinite(mm.value)) continue;
    const v = roundTo(mm.value, digits);
    if (!(v > 0) || Math.abs(v - want) < 1e-9 || seen.has(v)) continue;
    seen.add(v);
    ms.push({ ...mm, value: v });
  }
  const gap: NumberGap = { gap: "number", answer: clean(answer), decimal: true, round: digits };
  if (unit) gap.unit = unit;
  if (ms.length) gap.mistakes = ms;
  return gap;
}

/** „auf Zehntel“ */
export const roundWord = (digits: number) => `auf ${roundName(digits)}`;
/** gerundeter Wert deutsch */
export function fr(v: number, digits: number): string {
  const t = fmt(roundTo(v, digits));
  if (digits <= 0) return t;
  const [, dec = ""] = t.split(",");
  return (dec ? t : t + ",") + "0".repeat(Math.max(0, digits - dec.length));
}

/** √n = k·√r mit größtmöglichem k */
export function simplifyRoot(n: number): [number, number] {
  for (let k = Math.floor(Math.sqrt(n)); k >= 2; k--) if (n % (k * k) === 0) return [k, n / (k * k)];
  return [1, n];
}

/** „2√5“ bzw. „√13“ als Text */
export function rootText(n: number): string {
  const [k, r] = simplifyRoot(n);
  if (r === 1) return String(k);
  return `${k === 1 ? "" : k}√${r}`;
}

/** exakte Wurzel als Formel-Gruppe: „lhs = ☐√☐ unit“ (Faktor darf leer bleiben) */
export function rootEq(lhs: string, n: number, unit = ""): MathContent {
  const [k, r] = simplifyRoot(n);
  const coef: NumberGap = k === 1 ? { gap: "number", answer: 0, optional: true } : { gap: "number", answer: k };
  const node = m`${lhs} = ${coef}\sqrt{${{ gap: "number", answer: r }}}${unit ? `\\,\\text{${unit}}` : ""}`;
  node.groups = [{ kind: "root", coef: 0, rad: 1, value: [k, r] }];
  return node;
}

export const isSquare = (n: number) => Number.isInteger(n) && Number.isInteger(Math.round(Math.sqrt(n))) && Math.round(Math.sqrt(n)) ** 2 === n;

/** primitive pythagoreische Tripel (a < b < c) */
export const PRIMITIVE: [number, number, number][] = [
  [3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [12, 35, 37], [9, 40, 41], [28, 45, 53], [11, 60, 61],
  [16, 63, 65], [33, 56, 65], [48, 55, 73], [13, 84, 85], [36, 77, 85], [39, 80, 89], [65, 72, 97],
];

/** Tripel mit c ≤ maxC (auch Vielfache) */
export function triples(maxC: number, minC = 5): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const [a, b, c] of PRIMITIVE) for (let k = 1; k * c <= maxC; k++) if (k * c >= minC) out.push([a * k, b * k, c * k]);
  return out;
}

/** Kleinbuchstabe der Seite gegenüber einer Ecke (A → a) */
export const lower = (name: string) => name.toLowerCase();

/**
 * Rechtwinkliges Dreieck nach Rolle mit Maßstab: Katheten la (gegenüber names[0]) und lb (gegenüber names[1]) in echten
 * Längen, gezeichnet so, dass die längere Kathete `size` Kästchen lang ist. Rechter Winkel bei names[2].
 */
export function rtFig(la: number, lb: number, spec: Omit<RightTriangleSpec, "a" | "b"> = {}, size = 8): Fig {
  const s = size / Math.max(la, lb);
  return padLabels(rightTriangle({ ...spec, a: la * s, b: lb * s }));
}

/**
 * Rand für Beschriftungen: Seitenbeschriftungen und Texte dürfen nicht über die Zeichenfläche hinausragen (sonst schneidet
 * die App sie am Rand bzw. in Auswahlkarten ab). Nachgebildet wie in drawings.tsx (Schrift 17 px, 0,6 · Größe je Zeichen,
 * Rand 26 px) mit einem angenommenen Maßstab von 20 px je Kästchen; verbreitert die Figur links bzw. rechts nach Bedarf.
 */
export function padLabels(fig: Fig): Fig {
  const U = 20, PAD = 26 / U;
  const w = (t: string) => (t.length * 17 * 0.6) / U;
  let minX = 0, maxX = fig.width, minY = 0, maxY = fig.height;
  const extend = (cx: number, cy: number, width: number) => {
    minX = Math.min(minX, cx - width / 2 + PAD); maxX = Math.max(maxX, cx + width / 2 - PAD);
    minY = Math.min(minY, cy - 0.5 + PAD); maxY = Math.max(maxY, cy + 0.5 - PAD);
  };
  for (const it of fig.items) {
    if (it.k === "text") extend(it.at[0], it.at[1], w(it.text));
    if (it.k === "polygon" && it.sideLabels) {
      const pts = it.points;
      const c: Pt = [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
      it.sideLabels.forEach((t, i) => {
        if (!t) return;
        const p = pts[i], q = pts[(i + 1) % pts.length];
        const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
        const dx = q[0] - p[0], dy = q[1] - p[1];
        const l = Math.hypot(dx, dy) || 1;
        let nx = -dy / l, ny = dx / l;
        if ((mx - c[0]) * nx + (my - c[1]) * ny < 0) { nx = -nx; ny = -ny; }
        const off = (12 + w(t) * U * Math.abs(nx) * 0.5) / U;
        extend(mx + nx * off, my + ny * off, w(t));
      });
    }
  }
  const left = Math.max(0, -minX), right = Math.max(0, maxX - fig.width), top = Math.max(0, -minY), bottom = Math.max(0, maxY - fig.height);
  if (left + right + top + bottom < 0.01) return fig;
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const items = fig.items.map((it) => mapItem(it, ([x, y]) => [x + left, y + top]));
  return { ...fig, width: r2(fig.width + left + right), height: r2(fig.height + top + bottom), items };
}

/** Fußpunkt der Höhe in einer rightTriangle-Figur mit altitude (Ende der gestrichelten Strecke) */
export function altitudeFoot(fig: Fig): Pt | null {
  const seg = fig.items.find((it) => it.k === "segment" && it.dashed);
  return seg && seg.k === "segment" ? seg.to : null;
}

/** Ecke mit Namen `name` in einer rightTriangle-Figur (über die Beschriftung neben der Ecke) */
export function cornerOf(fig: Fig, index: 0 | 1 | 2): Pt {
  const poly = fig.items.find((it) => it.k === "polygon" && it.sideLabels);
  if (!poly || poly.k !== "polygon") throw new Error("kein Dreieck");
  return poly.points[index];
}

/** Text neben einem Punkt, weg von `away` */
export function nameAt(p: Pt, away: Pt, text: string, d = 0.8): FigureItem {
  const dx = p[0] - away[0], dy = p[1] - away[1];
  const l = Math.hypot(dx, dy) || 1;
  return { k: "text", at: [Math.round((p[0] + (dx / l) * d) * 100) / 100, Math.round((p[1] + (dy / l) * d) * 100) / 100], text };
}

// ---------------------------------------------------------------------------
// Quader im Schrägbild: Ecken A B C D unten (A vorn links, B vorn rechts, C hinten rechts, D hinten links), E F G H oben

export interface Box {
  s: SolidOut;
  V: Record<"A" | "B" | "C" | "D" | "E" | "F" | "G" | "H", V3>;
}

/** Quader a (Breite) × b (Tiefe) × c (Höhe) in Kästchen */
export function box(a: number, b: number, c: number): Box {
  const s = prismSolid([[0, 0], [a, 0], [a, b], [0, b]], c, false);
  const V = {
    A: [0, 0, 0], B: [a, 0, 0], C: [a, 0, b], D: [0, 0, b],
    E: [0, c, 0], F: [a, c, 0], G: [a, c, b], H: [0, c, b],
  } as Box["V"];
  return { s, V };
}

/** Eckennamen eines Quaders (außen, weg vom Bildmittelpunkt) */
export function boxNames(bx: Box, which: (keyof Box["V"])[] = ["A", "B", "C", "D", "E", "F", "G", "H"]): FigureItem[] {
  return which.map((k) => nameAt(bx.s.P(bx.V[k]), bx.s.center, k, 0.7));
}

// ---------------------------------------------------------------------------
// Figuren-Prüfung im Generator: dieselbe Regel wie der Selbsttest (figureLint), bei Treffern neu würfeln


type Draft0 = Omit<Task, "blockId" | "level" | "key">;

/** alle Zeichnungen eines Entwurfs; card = Breite der Bildkarte (0 = normale Figur) */
function draftFigures(draft: Draft0): { node: Fig; card: number }[] {
  const out: { node: Fig; card: number }[] = [];
  const seen = new Set<object>();
  const walk = (value: unknown, card: number) => {
    if (!value || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value)) { value.forEach((v) => walk(v, card)); return; }
    const node = value as { t?: string };
    if (node.t === "figure") { out.push({ node: node as Fig, card }); return; }
    for (const [key, child] of Object.entries(node)) walk(child, key === "cards" ? 240 : key === "rightCards" ? 150 : card);
  };
  walk(draft.intro, 0);
  draft.steps.forEach((s) => walk(s.content, 0));
  return out;
}

/** Anzahl der Figuren-Hinweise (Überdeckung, Beschriftung auf Linie, abgeschnitten, Schrägbild entartet) */
export function figureIssues(draft: Draft0): number {
  let n = 0;
  for (const { node, card } of draftFigures(draft)) {
    const interactive = !!node.angle || !!node.tool || !!node.compass?.length || !!node.place?.length;
    const widths = card ? [card] : interactive ? [560, 340] : [560];
    for (const w of widths) n += figureLint(node, w, !!card).length;
  }
  return n;
}

/** Generator mit Figuren-Prüfung: bis zu `tries` Versuche, sonst der Entwurf mit den wenigsten Hinweisen */
export function lintChecked(def: BlockDef, tries = 40): BlockDef {
  return {
    ...def,
    generate: (level: Level, rng: Rng) => {
      let best: Draft0 | null = null, bestN = Infinity;
      for (let i = 0; i < tries; i++) {
        const d = def.generate(level, rng);
        const n = figureIssues(d);
        if (n === 0) return d;
        if (n < bestN) { best = d; bestN = n; }
      }
      return best!;
    },
  };
}
