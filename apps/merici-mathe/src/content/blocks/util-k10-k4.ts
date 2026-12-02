// Helfer für Klasse 10, Kapitel 4 (Kreisberechnungen): Rundungsfelder mit Zwischenrundung, Kreis-, Ausschnitt- und
// Ringfiguren (Kästchen-Koordinaten, y nach UNTEN wie figure), Zahlformat.
//
// Kreisausschnitt und Kreisring gibt es (noch) nicht als eigenes figure-Element (FORMATE-8-10 #13). Sie werden hier aus
// vorhandenen Elementen gebaut: Die Fläche ist ein fein abgetastetes Vieleck (Schritt ≤ 2°, optisch ein Bogen), darüber
// liegen echte Bögen/Kreise. Beim Ring liegt die „Naht“ des Vielecks genau unter der gezeichneten Radius-Strecke.

import { formatNumber } from "../check";
import { roundName, roundTo } from "@schule/luecken/src/content/formats";
import type { Content, FigureItem, Inline, Mistake, NumberGap, Pt, Rng } from "../types";
import { clean, pick, randInt, shuffle } from "./util-k4";

export { roundName, roundTo };

export type Fig = Extract<Content, { t: "figure" }>;

/** Zahl deutsch ohne Gleitkomma-Reste */
export const fmt = (v: number) => formatNumber(clean(v));
/** gerundet mit genau d Nachkommastellen („10,0“) */
export function fx(v: number, d: number): string {
  const r = roundTo(v, d);
  if (d <= 0) return formatNumber(r);
  const [i, f] = Math.abs(r).toFixed(d).split(".");
  return (r < 0 ? "−" : "") + formatNumber(Number(i)) + "," + f;
}
/** „3,5 cm“ */
export const u = (v: number, unit: string) => `${fmt(v)} ${unit}`;
/** „≈ 18,85 cm“ gerundet */
export const ux = (v: number, d: number, unit: string) => `${fx(v, d)} ${unit}`;

/** sinnvolle Rundungsstelle nach Größe des Ergebnisses: ab 100 ganze Zahlen, ab 10 Zehntel, sonst Hundertstel */
export const placesFor = (v: number) => (Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2);

/** π-Vielfaches als Text: „π“, „3 π“, „4,5 π“ */
export const piText = (k: number) => (Math.abs(k - 1) < 1e-12 ? "π" : `${formatNumber(clean(k))} π`);

/** „auf Zehntel“ als Satzteil für Anweisungen */
export const roundWord = (d: number) => (d === 0 ? "auf ganze Zahlen" : `auf ${roundName(d)}`);

export const ALL_LEVELS = [1, 2, 3] as const;

/** Zufall: Dezimalzahl mit `digits` Nachkommastellen in [lo, hi] */
export const decIn = (rng: Rng, lo: number, hi: number, digits = 1) => clean(randInt(rng, Math.round(lo * 10 ** digits), Math.round(hi * 10 ** digits)) / 10 ** digits);

export { pick, randInt, shuffle, clean };

export interface RMistake { value: number; message: string; remark?: boolean; why?: string; tag?: string }

/**
 * Zahlfeld mit Rundungsvorgabe (streng). answer ungerundet. alts = Werte, die mit gerundeten Zwischenergebnissen
 * herauskommen → Anmerkung „rechne mit dem ungerundeten Zwischenergebnis weiter“ (kostet keinen Versuch).
 * Fehlerwerte werden auf dieselbe Stelle gerundet; solche, die mit der Lösung zusammenfallen, fallen weg.
 * pi314: Wert, der mit π ≈ 3,14 herauskommt → Anmerkung „nimm die π-Taste“.
 */
export function rgap(answer: number, d: number, opts: { unit?: string; mistakes?: RMistake[]; alts?: number[]; pi314?: number; label?: string } = {}): NumberGap {
  const want = roundTo(answer, d);
  const unitStep = 10 ** -d;
  const gap: NumberGap = { gap: "number", answer: clean(answer), round: d, decimal: true };
  if (opts.unit) gap.unit = opts.unit;
  if (opts.label) gap.roundLabel = opts.label;
  else if (d === 0) gap.roundLabel = "auf ganze Zahlen";
  const list: RMistake[] = [...(opts.mistakes ?? [])];
  if (opts.pi314 !== undefined) list.push({ value: opts.pi314, message: "Fast – rechne mit der π-Taste statt mit 3,14.", remark: true, tag: "π ≈ 3,14" });
  for (const alt of opts.alts ?? []) list.push({ value: alt, message: "Fast – rechne mit dem ungerundeten Zwischenergebnis weiter und runde erst am Ende.", remark: true, tag: "Zwischenergebnis gerundet" });
  const seen = new Set<number>();
  const out: Mistake[] = [];
  for (const m of list) {
    if (!Number.isFinite(m.value) || m.value <= 0) continue;
    const v = roundTo(m.value, d);
    if (v <= 0 || Math.abs(v - want) < unitStep / 2) continue;
    const key = Math.round(v / unitStep);
    if (seen.has(key)) continue;
    seen.add(key);
    const item: Mistake = { value: v, message: m.message };
    if (m.remark) item.remark = true;
    if (m.why) item.why = m.why;
    if (m.tag) item.tag = m.tag;
    out.push(item);
  }
  if (out.length) gap.mistakes = out;
  return gap;
}

/** exakte Zahlenlücke (ganzzahlig oder endliche Dezimalzahl) mit Fehlerhinweisen */
export function egap(answer: number, opts: { unit?: string; mistakes?: RMistake[] } = {}): NumberGap {
  const a = clean(answer);
  // Komma-Taste immer: sonst verriete ihr Fehlen, dass das Ergebnis ganzzahlig ist
  const gap: NumberGap = { gap: "number", answer: a, decimal: true };
  if (opts.unit) gap.unit = opts.unit;
  const seen = new Set<number>();
  const out: Mistake[] = [];
  for (const m of opts.mistakes ?? []) {
    const v = clean(m.value);
    if (!Number.isFinite(v) || v <= 0 || Math.abs(v - a) < 1e-9 || seen.has(v)) continue;
    if (Math.abs(v * 1000 - Math.round(v * 1000)) > 1e-6) continue;
    seen.add(v);
    const item: Mistake = { value: v, message: m.message };
    if (m.remark) item.remark = true;
    if (m.why) item.why = m.why;
    out.push(item);
  }
  if (out.length) gap.mistakes = out;
  return gap;
}

export const txt = (...parts: Inline[]): Content => ({ t: "text", parts });

// ---------------------------------------------------------------------------
// Figuren

const r3 = (v: number) => Math.round(v * 1000) / 1000;
/** Punkt auf dem Kreis um c mit Radius r beim Winkel deg (mathematisch, gegen den Uhrzeigersinn; y nach unten) */
export const onCircle = (c: Pt, r: number, deg: number): Pt => [r3(c[0] + r * Math.cos((deg * Math.PI) / 180)), r3(c[1] - r * Math.sin((deg * Math.PI) / 180))];

/** Punkte eines Bogens von `from` über `sweep` Grad (Schritt ≤ 2°) */
export function arcPts(c: Pt, r: number, from: number, sweep: number): Pt[] {
  const n = Math.max(2, Math.ceil(Math.abs(sweep) / 2));
  return Array.from({ length: n + 1 }, (_, i) => onCircle(c, r, from + (sweep * i) / n));
}

/**
 * Kreisausschnitt: gefüllte Fläche (Vieleck), Radien, Bogen; optional Winkelbogen mit Beschriftung und Radius-Beschriftung.
 * from = Startwinkel, sweep = Öffnungswinkel (Grad).
 */
export function sectorItems(c: Pt, r: number, from: number, sweep: number, opts: { fill?: boolean | "accent" | "coral" | "muted"; angleLabel?: string; rLabel?: string; arcColor?: "accent" | "coral"; rest?: "dashed" | "solid" | "none" } = {}): FigureItem[] {
  const items: FigureItem[] = [];
  const pts = [c, ...arcPts(c, r, from, sweep)];
  if (opts.rest !== "none" && sweep < 360) items.push({ k: "arc", center: c, r, from: from + sweep, to: from + 360, dashed: opts.rest !== "solid", color: "muted" });
  items.push({ k: "polygon", points: pts, fill: opts.fill ?? true });
  if (opts.arcColor) items.push({ k: "arc", center: c, r, from, to: from + sweep, color: opts.arcColor });
  const a = onCircle(c, r, from);
  const b = onCircle(c, r, from + sweep);
  if (opts.angleLabel !== undefined) items.push({ k: "angle", at: c, a, b, label: opts.angleLabel || undefined, reflex: sweep > 180, r: sweep < 45 ? r * 0.72 : Math.min(1.3, r * 0.3) });
  if (opts.rLabel) {
    const dir = labelDir(from, sweep);
    items.push({ k: "segment", from: c, to: onCircle(c, r, dir), label: opts.rLabel, dashed: true, color: "muted" });
  }
  items.push({ k: "point", at: c });
  return items;
}

/** Richtung für einen beschrifteten Hilfsradius: möglichst waagerecht und mindestens 35° außerhalb des Ausschnitts */
export function labelDir(from: number, sweep: number): number {
  const away = (d: number) => {
    const rel = (((d - from) % 360) + 360) % 360;
    if (rel <= sweep) return -1;
    return Math.min(rel - sweep, 360 - rel);
  };
  return [180, 0, 200, 340, 160, 20, 225, 315, 135, 45].find((d) => away(d) >= 35) ?? from + sweep / 2 + 180;
}

/** Kreisring: gefüllte Ringfläche, beide Kreise, Radien mit Beschriftung (außen bei outerDeg, innen bei innerDeg) */
export function ringItems(c: Pt, ra: number, ri: number, opts: { outerLabel?: string; innerLabel?: string; outerDeg?: number; innerDeg?: number; fill?: boolean | "accent" | "coral" | "muted"; holeFill?: boolean | "accent" | "coral" | "muted" } = {}): FigureItem[] {
  const t0 = opts.outerDeg ?? -25;
  const outer = arcPts(c, ra, t0, 360);
  const inner = arcPts(c, ri, t0 + 360, -360);
  const items: FigureItem[] = [
    { k: "polygon", points: [...outer, ...inner], fill: opts.fill ?? true },
  ];
  if (opts.holeFill) items.push({ k: "polygon", points: arcPts(c, ri, t0, 360), fill: opts.holeFill });
  items.push(
    { k: "circle", center: c, r: ra },
    { k: "circle", center: c, r: ri },
    // Außenradius als eine Strecke von M bis zum Außenkreis (nicht wie die Ringbreite aussehen lassen)
    { k: "segment", from: c, to: onCircle(c, ra, t0) },
  );
  if (opts.outerLabel) {
    // Beschriftung neben dem äußeren Teil des Radius (zwischen den Kreisen, seitlich versetzt – auf keiner Linie)
    const m = onCircle(c, (ri + ra) / 2, t0);
    const side = onCircle([0, 0], 0.5, t0 + 90);
    items.push({ k: "text", at: [Math.round((m[0] + side[0]) * 1000) / 1000, Math.round((m[1] + side[1]) * 1000) / 1000], text: opts.outerLabel });
  }
  if (opts.innerLabel !== undefined) items.push({ k: "segment", from: c, to: onCircle(c, ri, opts.innerDeg ?? t0 + 180), label: opts.innerLabel || undefined });
  items.push({ k: "point", at: c });
  return items;
}

/** Ausdehnung der Elemente (grob, für das Einpassen) */
function extent(items: FigureItem[]): { minX: number; minY: number; maxX: number; maxY: number } {
  const pts: Pt[] = [];
  for (const it of items) {
    switch (it.k) {
      case "segment": pts.push(it.from, it.to); break;
      case "circle": pts.push([it.center[0] - it.r, it.center[1] - it.r], [it.center[0] + it.r, it.center[1] + it.r]); break;
      // Bogen: nur die Bogenpunkte und der Mittelpunkt (sonst würde ein Viertelbogen wie ein Vollkreis Platz belegen)
      case "arc": pts.push(it.center, ...arcPts(it.center, it.r, it.from, ((((it.to - it.from) % 360) + 360) % 360) || 360)); break;
      case "polygon": pts.push(...it.points); break;
      case "point": case "text": pts.push(it.at); break;
      case "angle": case "right-angle": pts.push(it.at); break;
      default: break;
    }
  }
  return {
    minX: Math.min(...pts.map((p) => p[0])), minY: Math.min(...pts.map((p) => p[1])),
    maxX: Math.max(...pts.map((p) => p[0])), maxY: Math.max(...pts.map((p) => p[1])),
  };
}

function moveItem(it: FigureItem, dx: number, dy: number): FigureItem {
  const mv = (p: Pt): Pt => [r3(p[0] + dx), r3(p[1] + dy)];
  switch (it.k) {
    case "segment": return { ...it, from: mv(it.from), to: mv(it.to) };
    case "circle": case "arc": return { ...it, center: mv(it.center) };
    case "polygon": return { ...it, points: it.points.map(mv) };
    case "point": case "text": return { ...it, at: mv(it.at) };
    case "angle": case "right-angle": return { ...it, at: mv(it.at), a: mv(it.a), b: mv(it.b) };
    default: return it;
  }
}

/** Zeichnung einpassen (Rand margin Kästchen); grid = ganzzahlig verschieben, Karo anzeigen */
export function fitFig(items: FigureItem[], opts: { margin?: number; grid?: boolean } = {}): Fig {
  const m = opts.margin ?? 1.4;
  const e = extent(items);
  let dx = m - e.minX, dy = m - e.minY;
  if (opts.grid) { dx = Math.round(dx); dy = Math.round(dy); }
  const moved = items.map((it) => moveItem(it, dx, dy));
  let width = r3(e.maxX + dx + m), height = r3(e.maxY + dy + m);
  if (opts.grid) { width = Math.ceil(width); height = Math.ceil(height); }
  const fig: Fig = { t: "figure", width, height, items: moved };
  if (opts.grid) fig.grid = true;
  return fig;
}

/** Kreis mit Mittelpunkt und beschriftetem Radius bzw. Durchmesser (Skizze) */
export function circleFig(label: string, mode: "r" | "d", opts: { R?: number; deg?: number; fill?: boolean } = {}): Fig {
  const R = opts.R ?? 3.4;
  const c: Pt = [0, 0];
  const deg = opts.deg ?? 0;
  const items: FigureItem[] = [{ k: "circle", center: c, r: R, fill: opts.fill ?? false }];
  if (mode === "r") items.push({ k: "segment", from: c, to: onCircle(c, R, deg), label });
  else items.push({ k: "segment", from: onCircle(c, R, deg + 180), to: onCircle(c, R, deg), label });
  // beim Durchmesser säße der Mittelpunkt (×, „M“) genau unter der Beschriftung – dann ohne Mittelpunkt
  // „M“ links unter das Kreuz, damit es nicht wie ein Teil von „r = …“ gelesen wird
  if (mode === "r") items.push({ k: "point", at: c }, { k: "text", at: [c[0] - 0.55, c[1] + 0.55], text: "M" });
  return fitFig(items);
}

/** zufällige „schöne“ Startrichtung für Ausschnitte */
export const startDeg = (rng: Rng) => pick(rng, [0, 10, 20, 30, 45, 60, 90, 120, 180, 200, 270, 300]);

// ---------------------------------------------------------------------------
// Kontexte

export const KIDS = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Aylin", "Noah", "Greta", "Mats", "Yusuf", "Lina", "Ben", "Karla", "Levi", "Nele", "Deniz", "Janne", "Sam"];
