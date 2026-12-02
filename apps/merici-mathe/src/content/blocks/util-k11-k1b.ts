// Klasse 11 · Kapitel 1.4 Klassierte Daten und Streifzug Boxplots: gemeinsame Helfer (Kontexte, Klassen, Häufigkeitsprofile,
// Quartile, Darstellungen). Zufall nur über das übergebene rng.

import { formatNumber } from "../check";
import type { Content, Inline, Mistake, Rng, Step, WorkedLine } from "../types";
import { num, pick, randInt, shuffle } from "./util-f7-k6";

export { num, pick, randInt, shuffle, sample, sum, sel, P, r6, range } from "./util-f7-k6";

/** auf 6 Stellen runden (Gleitkomma-Reste weg) */
export const r = (x: number) => Math.round(x * 1e6) / 1e6;
/** deutsche Schreibweise */
export const de = (x: number) => formatNumber(r(x));
/** Anzahl Nachkommastellen (für Breite/Format) */
export const decimals = (x: number) => { const s = String(r(x)); const i = s.indexOf("."); return i < 0 ? 0 : s.length - i - 1; };

/** Fehlerhinweis mit Erklärung */
export const mis = (value: number, message: string, more: Partial<Mistake> = {}): Mistake => ({ value, message, ...more });

/** Zeilenanker der Fehlerhinweise an vorhandene Lösungsweg-Zeilen binden: zu große row klemmen, Zahlfelder ohne row auf die Ergebniszeile */
export function clampRows<D extends { steps: Step[] }>(draft: D): D {
  const fix = (list: unknown, max: number, fill: boolean) => {
    if (!Array.isArray(list) || max <= 0) return;
    for (const m of list) {
      if (!m || typeof m !== "object") continue;
      const o = m as Record<string, unknown>;
      if (typeof o.row === "number") { if (o.row >= max) o.row = max - 1; }
      else if (fill) o.row = max - 1;
    }
  };
  const walk = (x: unknown, max: number) => {
    if (Array.isArray(x)) { x.forEach((v) => walk(v, max)); return; }
    if (!x || typeof x !== "object") return;
    const o = x as Record<string, unknown>;
    if (o.gap === "number") fix(o.mistakes, max, true);
    else if (Array.isArray(o.mistakes)) fix(o.mistakes, max, false);
    for (const [key, v] of Object.entries(o)) if (key !== "mistakes") walk(v, max);
  };
  draft.steps.forEach((s) => walk(s.content, s.worked?.length ?? 0));
  return draft;
}

/** Schritt mit Lösungsweg */
export function st(instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[]): Step {
  return { instruction, content, hint, explanation, ...(worked?.length ? { worked } : {}) };
}
export const W = (title: string, text: string, calc?: string[]): WorkedLine => ({ title, text, ...(calc?.length ? { calc } : {}) });

/** Tabelle: Zellen als Inline oder Liste von Inline */
export function tbl(head: string[] | null, rows: (Inline | Inline[])[][]): Content {
  const cell = (x: Inline | Inline[]): Inline[] => (Array.isArray(x) ? x : [x]);
  return { t: "table", ...(head ? { head: head.map((h) => [h]) } : {}), rows: rows.map((row) => row.map(cell)) };
}

/** Lücke mit Breite nach der Zahl, Komma automatisch, wenn die Lösung Nachkommastellen hat */
export function gapOf(answer: number, extra: Parameters<typeof num>[1] = {}) {
  const a = r(answer);
  const { decimal, width, ...rest } = extra;
  return num(a, { ...rest, decimal: decimal ?? !Number.isInteger(a), width: width ?? Math.max(3, de(a).length + 1) });
}

// ---------------------------------------------------------------------------
// Kontexte für Messwerte

export interface DataCtx {
  key: string;
  /** Zeitschrift „Körpergröße in cm“ – x-Achse */
  axis: string;
  unit: string;
  /** Kurzform für Achsenbeschriftungen (Dichte in % je …) */
  short: string;
  /** Satz vor der Urliste; n einsetzen */
  list: (n: number) => string;
  /** Satz, wenn die Daten schon klassiert sind */
  classed: string;
  starts: number[];
  widths: number[];
  uneven: number[][];
}

export const DATA_CTX: DataCtx[] = [
  { key: "körpergröße", short: "cm", axis: "Körpergröße in cm", unit: "cm", list: (n) => `${n} Jugendliche wurden gemessen (Körpergröße in cm):`, classed: "Die Körpergrößen (in cm) einer Jahrgangsstufe wurden in Klassen eingeteilt.", starts: [140, 145, 150, 155, 160], widths: [5, 10], uneven: [[140, 160, 170, 180, 200], [150, 160, 170, 180, 200], [140, 150, 160, 170, 190]] },
  { key: "wartezeit", short: "min", axis: "Wartezeit in min", unit: "min", list: (n) => `In einer Arztpraxis wurde ${n}-mal die Wartezeit gemessen (in min):`, classed: "Die Wartezeiten (in min) in einer Arztpraxis wurden in Klassen eingeteilt.", starts: [0], widths: [5, 10], uneven: [[0, 10, 20, 30, 60], [0, 5, 15, 30, 60], [0, 10, 20, 40, 60]] },
  { key: "schulweg", short: "min", axis: "Dauer des Schulwegs in min", unit: "min", list: (n) => `${n} Schülerinnen und Schüler nennen die Dauer ihres Schulwegs (in min):`, classed: "Die Dauer der Schulwege (in min) wurde in Klassen eingeteilt.", starts: [0, 5], widths: [5, 10], uneven: [[0, 10, 20, 30, 60], [0, 5, 10, 20, 40], [5, 15, 25, 35, 60]] },
  { key: "handyzeit", short: "min", axis: "Handyzeit pro Tag in min", unit: "min", list: (n) => `${n} Jugendliche notieren ihre Handyzeit pro Tag (in min):`, classed: "Die tägliche Handyzeit (in min) wurde in Klassen eingeteilt.", starts: [20, 40, 60, 80], widths: [20], uneven: [[0, 60, 120, 180, 300], [60, 120, 180, 240, 360], [30, 60, 120, 180, 300]] },
  { key: "weitsprung", short: "cm", axis: "Sprungweite in cm", unit: "cm", list: (n) => `Beim Weitsprung erreichen ${n} Jugendliche diese Weiten (in cm):`, classed: "Die Weiten (in cm) beim Weitsprung wurden in Klassen eingeteilt.", starts: [380, 400, 420], widths: [10, 20], uneven: [[380, 420, 440, 460, 500], [400, 440, 460, 480, 540], [360, 400, 440, 460, 520]] },
  { key: "puls", short: "Schl./min", axis: "Ruhepuls in Schlägen pro Minute", unit: "Schläge pro Minute", list: (n) => `Bei ${n} Jugendlichen wird der Ruhepuls gemessen (Schläge pro Minute):`, classed: "Der Ruhepuls (Schläge pro Minute) wurde in Klassen eingeteilt.", starts: [50, 55, 60], widths: [5, 10], uneven: [[50, 60, 70, 80, 100], [55, 65, 75, 85, 105], [50, 60, 70, 90, 110]] },
  { key: "taschengeld", short: "€", axis: "Taschengeld pro Monat in €", unit: "€", list: (n) => `${n} Jugendliche geben ihr Taschengeld pro Monat an (in €):`, classed: "Das monatliche Taschengeld (in €) wurde in Klassen eingeteilt.", starts: [0, 10], widths: [10, 20], uneven: [[0, 10, 20, 40, 80], [0, 10, 30, 50, 100], [10, 20, 30, 50, 90]] },
  { key: "temperatur", short: "°C", axis: "Höchsttemperatur in °C", unit: "°C", list: (n) => `An ${n} Sommertagen wurde in Bremen die Höchsttemperatur gemessen (in °C):`, classed: "Die Höchsttemperaturen (in °C) an Sommertagen wurden in Klassen eingeteilt.", starts: [10, 15, 18], widths: [5], uneven: [[10, 20, 25, 30, 40], [15, 20, 25, 30, 40], [10, 15, 20, 25, 35]] },
];

/** Kontext, der eine der erlaubten Breiten zulässt; liefert Kontext und Breite */
export function ctxWith(rng: Rng, widths: number[]): { ctx: DataCtx; w: number } {
  const ok = DATA_CTX.filter((c) => c.widths.some((w) => widths.includes(w)));
  const ctx = pick(rng, ok);
  return { ctx, w: pick(rng, ctx.widths.filter((w) => widths.includes(w))) };
}

export const edgesOf = (start: number, w: number, k: number) => Array.from({ length: k + 1 }, (_, i) => start + i * w);
export const classLabel = (a: number, b: number) => `${de(a)} ≤ x < ${de(b)}`;
export const classLabels = (edges: number[]) => edges.slice(0, -1).map((e, i) => classLabel(e, edges[i + 1]));
export const classMid = (edges: number[], i: number) => (edges[i] + edges[i + 1]) / 2;
export const classWidth = (edges: number[], i: number) => edges[i + 1] - edges[i];
/** Klassenindex eines Werts (Untergrenze gehört dazu) */
export const classIndex = (edges: number[], v: number) => { let k = 0; for (let i = 0; i < edges.length - 1; i++) if (v >= edges[i]) k = i; return k; };

// ---------------------------------------------------------------------------
// Häufigkeiten und Urlisten

/** k Klassenhäufigkeiten mit Summe n, jede mindestens min, glockenähnlich mit zufälligem Gipfel */
export function humpCounts(rng: Rng, k: number, n: number, min = 1): number[] {
  const peak = randInt(rng, 0, k - 1);
  const weights = Array.from({ length: k }, (_, i) => Math.max(0.35, 3 - 0.9 * Math.abs(i - peak)) * (0.6 + rng()));
  const total = weights.reduce((a, b) => a + b, 0);
  const free = n - min * k;
  const exact = weights.map((w) => (w / total) * free);
  const counts = exact.map((x) => Math.floor(x));
  let rest = free - counts.reduce((a, b) => a + b, 0);
  const order = exact.map((x, i) => ({ i, f: x - Math.floor(x) })).sort((a, b) => b.f - a.f);
  for (let j = 0; rest > 0; j = (j + 1) % k, rest--) counts[order[j].i]++;
  return counts.map((c) => c + min);
}

/**
 * Urliste zu den Klassenhäufigkeiten (ganze Zahlen). edge = Anzahl Werte genau auf einer Klassen-Untergrenze (Randwerte),
 * verteilt auf verschiedene Klassen ab der zweiten. Rückgabe: Werte gemischt.
 */
export function valuesFor(rng: Rng, edges: number[], counts: number[], edge = 0): number[] {
  const out: number[] = [];
  const edgeClasses = new Set(shuffle(rng, counts.map((_, i) => i).filter((i) => i >= 1 && counts[i] >= 2)).slice(0, edge));
  counts.forEach((c, i) => {
    const lo = edges[i], hi = edges[i + 1] - 1;
    for (let j = 0; j < c; j++) out.push(j === 0 && edgeClasses.has(i) ? lo : randInt(rng, lo + 1, hi));
  });
  return shuffle(rng, out);
}
export const countsOf = (edges: number[], values: number[]) => edges.slice(0, -1).map((_, i) => values.filter((v) => classIndex(edges, v) === i).length);
/** Zählergebnis, wenn Randwerte fälschlich zur unteren Klasse gezählt werden (Obergrenze gehört dazu) */
export const naiveCounts = (edges: number[], values: number[]) => edges.slice(0, -1).map((_, i) => values.filter((v) => (i === 0 ? v <= edges[1] : v > edges[i] && v <= edges[i + 1])).length);
export const listText = (values: number[]) => values.map((v) => de(v)).join("; ");

// ---------------------------------------------------------------------------
// Prozentprofile für Histogramme (relative Häufigkeiten in %, ganze Zahlen)

/**
 * relative Häufigkeiten p (ganze Prozent, Summe 100) zu den Klassenbreiten widths: p ist ein Vielfaches von stepOf(Breite)
 * (Standard: der Breite → die Dichte in % je Einheit ist ganzzahlig). minP = kleinster Anteil. ok prüft weitere Bedingungen.
 */
export function percentProfile(rng: Rng, widths: number[], opts: { stepOf?: (w: number) => number; minP?: number; maxP?: number; ok?: (p: number[]) => boolean } = {}): number[] {
  const stepOf = opts.stepOf ?? ((w: number) => w);
  const minP = opts.minP ?? 5;
  // erst streng (mindestens drei verschiedene Anteile, Höchstanteil maxP), dann gelockert
  for (const [maxP, distinct] of [[opts.maxP ?? 50, 3], [opts.maxP ?? 50, 2], [70, 2]] as [number, number][]) {
    for (let t = 0; t < 15000; t++) {
      const p = widths.map((w) => { const s = stepOf(w); return s * randInt(rng, Math.ceil(minP / s), Math.max(Math.ceil(minP / s), Math.floor(maxP / s))); });
      if (p.reduce((a, b) => a + b, 0) === 100 && new Set(p).size >= Math.min(distinct, p.length) && (opts.ok?.(p) ?? true)) return p;
    }
  }
  throw new Error("percentProfile: kein passendes Profil");
}

/** Dichte in % je Einheit */
export const densities = (p: number[], widths: number[]) => p.map((v, i) => r(v / widths[i]));

/** Achse für Säulenhöhen: Schritt yStep, Obergrenze mindestens ein Schritt über dem Maximum */
export function yAxisFor(heights: number[], yStep: number): { yMax: number; yStep: number } {
  const max = Math.max(...heights);
  return { yMax: r((Math.floor(max / yStep + 1e-9) + 1) * yStep), yStep };
}

// ---------------------------------------------------------------------------
// Quartile

export const median = (a: number[]): number => { const n = a.length; return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; };
export interface Five { min: number; q1: number; median: number; q3: number; max: number }
/** Quartile als Median der unteren bzw. oberen Hälfte (bei ungeradem n ohne den Median) */
export function fiveOf(sorted: number[]): Five {
  const n = sorted.length;
  return { min: sorted[0], q1: r(median(sorted.slice(0, Math.floor(n / 2)))), median: r(median(sorted)), q3: r(median(sorted.slice(Math.ceil(n / 2)))), max: sorted[n - 1] };
}
export const FIVE_HEAD = ["Minimum", "Q₁", "Median", "Q₃", "Maximum"];
export const fiveArr = (f: Five) => [f.min, f.q1, f.median, f.q3, f.max];

// ---------------------------------------------------------------------------
// Boxplots: Kontexte und Erzeugung

export interface BoxCtx {
  key: string;
  /** Achsenbeschriftung */
  axis: string;
  /** Name der Zeile (Etikett des Boxplots) */
  short: string;
  /** Einheit der Werte */
  unit: string;
  lo: number;
  hi: number;
  /** mögliche Schritte der Skala (alle fünf Werte liegen auf Vielfachen) */
  steps: number[];
  /** Gruppenname für Vergleiche: „Kurs“ → „Kurs A“ */
  noun: string;
  /** Situation für zwei Gruppen */
  pair: string;
}

export const BOX_CTX: BoxCtx[] = [
  { key: "mathetest", axis: "Punkte", short: "Punkte", unit: "Punkte", lo: 20, hi: 100, steps: [5, 10], noun: "Kurs", pair: "Zwei Kurse schreiben denselben Mathetest (Punkte)." },
  { key: "wartezeit", axis: "Wartezeit in min", short: "Wartezeit", unit: "min", lo: 5, hi: 60, steps: [5], noun: "Praxis", pair: "In zwei Arztpraxen wird die Wartezeit gemessen (in min)." },
  { key: "weitsprung", axis: "Sprungweite in cm", short: "Weite", unit: "cm", lo: 360, hi: 560, steps: [10], noun: "Team", pair: "Zwei Teams springen weit (Weiten in cm)." },
  { key: "schulweg", axis: "Schulweg in min", short: "Schulweg", unit: "min", lo: 5, hi: 50, steps: [5], noun: "Stadtteil", pair: "In zwei Stadtteilen wird die Dauer des Schulwegs erfasst (in min)." },
  { key: "puls", axis: "Ruhepuls in Schlägen pro Minute", short: "Ruhepuls", unit: "Schläge/min", lo: 50, hi: 110, steps: [5], noun: "Gruppe", pair: "Zwei Gruppen lassen ihren Ruhepuls messen (Schläge pro Minute)." },
  { key: "handyzeit", axis: "Handyzeit pro Tag in min", short: "Handyzeit", unit: "min", lo: 40, hi: 300, steps: [20], noun: "Jahrgang", pair: "In zwei Jahrgängen wird die Handyzeit pro Tag erfasst (in min)." },
  { key: "taschengeld", axis: "Taschengeld pro Monat in €", short: "Taschengeld", unit: "€", lo: 5, hi: 80, steps: [5], noun: "Klasse", pair: "In zwei Klassen wird das Taschengeld pro Monat erfasst (in €)." },
  { key: "temperatur", axis: "Höchsttemperatur in °C", short: "Temperatur", unit: "°C", lo: 10, hi: 34, steps: [2], noun: "Ort", pair: "An zwei Orten wird die Höchsttemperatur im Sommer gemessen (in °C)." },
];

/** fünf Werte auf dem Raster step (aufsteigend, je Abstand ≥ step), nicht symmetrisch */
export function fiveOnGrid(rng: Rng, ctx: BoxCtx, step: number, maxSpan = 14): Five {
  const L = Math.ceil(ctx.lo / step), H = Math.floor(ctx.hi / step);
  for (let t = 0; t < 5000; t++) {
    const g = [randInt(rng, 1, 5), randInt(rng, 1, 4), randInt(rng, 1, 4), randInt(rng, 1, 5)];
    const span = g.reduce((a, b) => a + b, 0);
    if (span > H - L - 2 || span > maxSpan || span < Math.min(8, H - L - 3) || (g[0] === g[3] && g[1] === g[2])) continue;
    const start = randInt(rng, L + 1, H - 1 - span);
    const v = [start, start + g[0], start + g[0] + g[1], start + g[0] + g[1] + g[2], start + span].map((i) => i * step);
    return { min: v[0], q1: v[1], median: v[2], q3: v[3], max: v[4] };
  }
  throw new Error("fiveOnGrid: keine Werte gefunden");
}

/** Achse um die Werte, mit Rand von 1–2 Schritten */
export function axisAround(rng: Rng, vals: number[], step: number, label: string, snapLow = 0): { min: number; max: number; step: number; label: string } {
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const min = Math.max(snapLow, Math.floor(lo / step) * step - step * randInt(rng, 0, 1) - (lo % step === 0 ? step : 0));
  const max = Math.ceil(hi / step) * step + step * randInt(rng, 0, 1) + (hi % step === 0 ? step : 0);
  return { min: r(min), max: r(max), step, label };
}

export interface ListCtx { key: string; axis: string; unit: string; list: (n: number) => string; lo: number; hi: number }
export const INT_LISTS: ListCtx[] = [
  { key: "klausur", axis: "Punkte", unit: "Punkte", list: (n) => `${n} Schülerinnen und Schüler erreichen in einer Klausur diese Punktzahlen:`, lo: 6, hi: 30 },
  { key: "kasse", axis: "Wartezeit in min", unit: "min", list: (n) => `An einer Supermarktkasse wurde ${n}-mal die Wartezeit gemessen (in min):`, lo: 1, hi: 24 },
  { key: "schulweg", axis: "Schulweg in min", unit: "min", list: (n) => `${n} Kinder geben die Dauer ihres Schulwegs an (in min):`, lo: 4, hi: 40 },
  { key: "buecher", axis: "Bücher pro Jahr", unit: "Bücher", list: (n) => `${n} Jugendliche nennen, wie viele Bücher sie im Jahr lesen:`, lo: 0, hi: 24 },
  { key: "puls", axis: "Pulsschläge in 15 s", unit: "Schläge", list: (n) => `Bei ${n} Jugendlichen werden die Pulsschläge in 15 Sekunden gezählt:`, lo: 14, hi: 34 },
  { key: "mai", axis: "Höchsttemperatur in °C", unit: "°C", list: (n) => `An ${n} Tagen im Mai wurde in Bremen die Höchsttemperatur gemessen (in °C):`, lo: 8, hi: 30 },
  { key: "korbwurf", axis: "Treffer", unit: "Treffer", list: (n) => `${n} Jugendliche werfen je 30-mal auf den Korb. Treffer:`, lo: 3, hi: 26 },
];
export const DEC_LISTS: ListCtx[] = [
  { key: "lauf", axis: "Zeit in s", unit: "s", list: (n) => `${n} Jugendliche laufen 100 m (Zeiten in s):`, lo: 13, hi: 17.9 },
  { key: "weitsprung", axis: "Weite in m", unit: "m", list: (n) => `${n} Jugendliche springen weit (Weiten in m):`, lo: 3.2, hi: 5.4 },
  { key: "akku", axis: "Laufzeit in h", unit: "h", list: (n) => `${n} Handys wurden im Dauerbetrieb getestet (Akkulaufzeit in h):`, lo: 6, hi: 14.9 },
  { key: "verbrauch", axis: "Verbrauch in l pro 100 km", unit: "l", list: (n) => `${n} Autos wurden getestet (Verbrauch in l pro 100 km):`, lo: 4.5, hi: 9.9 },
  { key: "kugel", axis: "Weite in m", unit: "m", list: (n) => `${n} Jugendliche stoßen die Kugel (Weiten in m):`, lo: 5.5, hi: 11.9 },
  { key: "see", axis: "Wassertemperatur in °C", unit: "°C", list: (n) => `Die Wassertemperatur eines Badesees wurde ${n}-mal gemessen (in °C):`, lo: 14, hi: 24.9 },
];

/** n verschiedene Werte, aufsteigend; dec = 0 (ganze Zahlen) oder 1 (Zehntel) */
export function randomSorted(rng: Rng, n: number, lo: number, hi: number, dec: 0 | 1): number[] {
  const f = dec ? 10 : 1;
  const pool: number[] = [];
  for (let v = Math.round(lo * f); v <= Math.round(hi * f); v++) pool.push(v);
  return shuffle(rng, pool).slice(0, n).sort((a, b) => a - b).map((v) => r(v / f));
}

/** typische Fehler bei Quartilen: Median in beide Hälften (ungerades n), bei geradem n nur ein mittlerer Wert statt Mittelung */
export function quartileMistakes(sorted: number[]): { q1: number[]; q3: number[]; median: number[] } {
  const n = sorted.length;
  if (n % 2) return { q1: [r(median(sorted.slice(0, (n + 1) / 2)))], q3: [r(median(sorted.slice((n - 1) / 2)))], median: [] };
  const h = n / 2;
  const mids = (half: number[]) => (half.length % 2 ? [] : [half[half.length / 2 - 1], half[half.length / 2]]);
  return { q1: mids(sorted.slice(0, h)), q3: mids(sorted.slice(h)), median: [sorted[h - 1], sorted[h]] };
}
