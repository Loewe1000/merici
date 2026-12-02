// Helfer für Klasse 10, Kapitel 5 (Körperberechnungen): Rundungsfelder für Taschenrechner-Aufgaben, Rundungswege
// prüfen, Zylinder/Pyramide im Schrägbild (solid-Element aus src/content/solids.ts plus eigene Beschriftungen und
// Hervorhebungen), liegender Zylinder (Achse nach hinten), Zylindernetz (Rechteck + zwei Kreise) und Pyramidennetz
// (Vieleck + Dreiecke) aus figure-Grundelementen.
// Nutzbar auch für 5.5–5.9 (Kegel, Kugel, zusammengesetzte Körper) – Änderungen nur durch den Autor von 5.1–5.4.

import { formatNumber } from "../check";
import { drawSolid } from "@schule/luecken/src/content/solids";
import type { BlockDef, Content, DrawColor, FigureItem, Level, Mistake, MistakeDetail, NumberGap, Pt, Rng, Task } from "../types";
import { figureFrame, figureLabelBoxes, figureLines, figureLint } from "@schule/luecken/src/ui/content/figureLayoutLegacy";
import { centroid, clean, fit, proj, KARO, rp, type V3 } from "./util-k8-k2";

export { ALL, block, chance, choiceWith, clean, fit, multiWith, pick, randInt, retry, shuffle, st, text, W, type Draft, type Gen } from "./util-k8-k2";

// ---------------------------------------------------------------------------
// Zahlen, Runden

/** auf d Nachkommastellen runden (ohne Gleitkomma-Reste) */
export const roundTo = (v: number, d: number) => {
  const f = 10 ** d;
  return clean(Math.round(clean(v * f)) / f);
};
/** Zahl deutsch */
export const nf = (v: number) => formatNumber(clean(v));
/** gerundet deutsch */
export const rf = (v: number, d: number) => {
  const s = formatNumber(roundTo(v, d));
  if (d <= 0) return s;
  const [int, frac = ""] = s.split(",");
  return `${int},${frac.padEnd(d, "0")}`;
};
/** „3,5 cm“ */
export const un = (v: number, unit: string) => `${nf(v)} ${unit}`;
/** Name der Rundungsstelle für Anweisungen: „auf Zehntel“ */
export const roundWord = (d: number) => (d <= -1 ? "auf Zehner" : d === 0 ? "auf Einer" : d === 1 ? "auf Zehntel" : d === 2 ? "auf Hundertstel" : "auf Tausendstel");

/** Fehlerhinweis (mit ausführlicher Erklärung, wenn why gesetzt) */
export function mis(value: number, message: string, why?: string, extra: MistakeDetail = {}): Mistake {
  const m: Mistake = { value, message, ...extra };
  if (why) m.why = why;
  return m;
}

/**
 * Zahlenfeld mit Rundungsvorgabe (answer ungerundet). Fehlerwerte werden wie die Eingabe gerundet; Werte, die gerundet der
 * Lösung entsprechen, fallen weg. decimal immer an (gleiche Tasten für alle Felder).
 */
export function rgap(answer: number, d: number, unit?: string, mistakes: Mistake[] = []): NumberGap {
  const want = roundTo(answer, d);
  const seen = new Set<number>([want]);
  const list: Mistake[] = [];
  for (const m of mistakes) {
    if (!Number.isFinite(m.value) || m.value <= 0) continue;
    const v = roundTo(m.value, d);
    if (v <= 0) continue;
    if (seen.has(v)) continue;
    seen.add(v);
    list.push({ ...m, value: v });
  }
  const gap: NumberGap = { gap: "number", answer: clean(answer), decimal: true, round: d };
  if (unit) gap.unit = unit;
  if (list.length) gap.mistakes = list;
  return gap;
}

/**
 * Rundungsfeld für ein Ergebnis, das ein Vielfaches von π ist: Anmerkung für „mit 3,14 gerechnet“ kommt automatisch dazu;
 * alt = Werte, die beim Weiterrechnen mit gerundeten Zwischenergebnissen entstehen (Anmerkung, kein Versuchsverlust).
 */
export function rgapPi(answer: number, d: number, unit?: string, mistakes: Mistake[] = [], alt: number[] = []): NumberGap {
  return rgap(answer, d, unit, [...mistakes, piRemark((answer * 3.14) / Math.PI), ...alt.map((v) => ({ value: v, message: "Fast – rechne ohne zwischendurch zu runden.", remark: true, tag: "zwischengerundet" }) as Mistake)]);
}

/** Zahlenfeld ohne Rundung (exakte Lösung), mit Komma-Taste */
export function ngap(answer: number, unit?: string, mistakes: Mistake[] = []): NumberGap {
  const a = clean(answer);
  const seen = new Set<number>([a]);
  const list: Mistake[] = [];
  for (const m of mistakes) {
    const v = clean(m.value);
    if (!Number.isFinite(v) || v <= 0 || seen.has(v)) continue;
    seen.add(v);
    list.push({ ...m, value: v });
  }
  const gap: NumberGap = { gap: "number", answer: a, decimal: true };
  if (unit) gap.unit = unit;
  if (list.length) gap.mistakes = list;
  return gap;
}

/** Hinweis für „mit 3,14 statt π gerechnet“ (Anmerkung, kostet keinen Versuch) */
export const piRemark = (value: number): Mistake => ({ value, message: "Fast – nimm die π-Taste statt 3,14.", remark: true, tag: "π gerundet" });

/**
 * Rundungsweg prüfen: Ergebnis aus gerundeten Zwischenergebnissen = gerundetes exaktes Ergebnis?
 * (Nur solche Zahlen nehmen, damit Kinder, die mit gerundeten Zwischenwerten weiterrechnen, nicht scheitern.)
 */
export const sameRounded = (a: number, b: number, d: number) => roundTo(a, d) === roundTo(b, d);

// ---------------------------------------------------------------------------
// Zeichnen: Grundlagen

/** Ellipse als Punktliste (Kästchen, y nach unten): Winkel in Grad, 0° = rechts, 90° = vorn (unten im Bild) */
export function ellipsePts(c: Pt, rx: number, ry: number, from: number, to: number, steps = 32): Pt[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return rp([c[0] + rx * Math.cos(t), c[1] + ry * Math.sin(t)]);
  });
}

/** Polylinie als Strecken (für gestrichelte oder farbige Kurvenstücke) */
export function polyline(points: Pt[], opts: { dashed?: boolean; color?: DrawColor } = {}): FigureItem[] {
  const out: FigureItem[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const seg: FigureItem = { k: "segment", from: points[i], to: points[i + 1] };
    if (opts.dashed) seg.dashed = true;
    if (opts.color) seg.color = opts.color;
    out.push(seg);
  }
  return out;
}

/** Beschriftung neben der Strecke p–q, weg vom Punkt away */
export function sideText(p: Pt, q: Pt, away: Pt, label: string, d = 0.7): FigureItem {
  const m: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const l = Math.hypot(dx, dy) || 1;
  let nx = -dy / l, ny = dx / l;
  if ((away[0] - m[0]) * nx + (away[1] - m[1]) * ny > 0) { nx = -nx; ny = -ny; }
  return { k: "text", at: rp([m[0] + nx * d, m[1] + ny * d]), text: label };
}

/** Maßstab: größtes Maß → `target` Kästchen (auf Zwanzigstel gerundet) */
export const scaleFor = (maxDim: number, target = 7) => Math.round((target / maxDim) * 20) / 20;

/** figure aus Elementen (verschoben mit Rand) */
export function figure(items: FigureItem[], margin = 1.2) {
  // Beschriftungen ragen je nach Textlänge über ihren Ankerpunkt hinaus: unsichtbare Randpunkte, damit nichts abgeschnitten wird
  const CH = 0.36; // Kästchen je Zeichen (großzügig)
  const pads: FigureItem[] = [];
  for (const it of items) {
    if (it.k === "solid") for (const l of drawSolid(it).labels) {
      const w = l.text.length * CH;
      const x = l.anchor === "start" ? l.at[0] + w : l.anchor === "end" ? l.at[0] - w : l.at[0] + (l.at[0] >= 0 ? w / 2 : -w / 2);
      pads.push({ k: "text", at: rp([x, l.at[1]]), text: "" });
      if (l.anchor === "middle") pads.push({ k: "text", at: rp([l.at[0] - w / 2, l.at[1]]), text: "" }, { k: "text", at: rp([l.at[0] + w / 2, l.at[1]]), text: "" });
    }
    if (it.k === "polygon" && it.sideLabels) {
      const c = centroid(it.points);
      it.sideLabels.forEach((lab, i) => {
        if (!lab) return;
        const p = it.points[i], q = it.points[(i + 1) % it.points.length];
        const m: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        const d = Math.hypot(m[0] - c[0], m[1] - c[1]) || 1;
        const off = 0.7 + lab.length * CH;
        pads.push({ k: "text", at: rp([m[0] + ((m[0] - c[0]) / d) * off, m[1] + ((m[1] - c[1]) / d) * 1.2]), text: "" });
      });
    }
    if (it.k === "text" && it.text) { const w = (it.text.length * CH) / 2; pads.push({ k: "text", at: rp([it.at[0] - w, it.at[1]]), text: "" }, { k: "text", at: rp([it.at[0] + w, it.at[1]]), text: "" }); }
  }
  return declutter(fit([...items, ...pads], { margin }));
}

type FigNode = Extract<Content, { t: "figure" }>;

/**
 * Eigene Beschriftungen (text-Elemente) einer fertigen Zeichnung von Kanten und anderen Beschriftungen weg schieben:
 * je Beschriftung kleine Schritte in acht Richtungen (so bleibt sie bei ihrer Linie), genommen wird ein Schritt nur,
 * wenn die Figuren-Prüfung (wie im Selbsttest) danach weniger Hinweise meldet. Ohne Hinweise bleibt alles, wie es ist.
 */
export function declutter(fig: FigNode, width = 560, card = false): FigNode {
  const score = (items: FigureItem[]) => figureLint({ ...fig, items }, width, card).filter((issue) => !issue.startsWith("Schrägbild")).length;
  let items = fig.items;
  let best = score(items);
  if (!best) return fig;
  const dirs: Pt[] = [[0, -1], [0, 1], [-1, 0], [1, 0], [0.7, -0.7], [-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]];
  for (let pass = 0; pass < 2 && best; pass++) {
    items.forEach((it, i) => {
      if (!best || it.k !== "text" || !it.text.trim()) return;
      for (const r of [0.35, 0.7, 1.05, 1.4, 1.75, 2.1]) {
        for (const [dx, dy] of dirs) {
          const moved: FigureItem = { ...it, at: rp([it.at[0] + dx * r, it.at[1] + dy * r]) };
          const trial = items.map((other, j) => (j === i ? moved : other));
          const value = score(trial);
          if (value < best) { best = value; items = trial; return; }
        }
      }
    });
  }
  return items === fig.items ? fig : { ...fig, items };
}

type Draft0 = Omit<Task, "blockId" | "level" | "key">;

/** Beschriftungen eines Entwurfs verschieben (declutter), Rückgabe: verbleibende Figuren-Hinweise */
export function figureRepair(d: Draft0): number {
  if (draftIssues(d)) draftFigs(d, (node, width, card, interactive) => (interactive ? node : declutter(node, width, card)));
  return draftIssues(d);
}

/** Figuren eines Entwurfs mit Prüfbreite (Bildkarten: 240 bzw. 150 px) – Selbsttest-Regel */
function draftFigs(draft: Draft0, visit: (node: FigNode, width: number, card: boolean, interactive: boolean) => FigNode): void {
  const seen = new Set<object>();
  const walk = (value: unknown, card: number): unknown => {
    if (!value || typeof value !== "object" || seen.has(value)) return value;
    seen.add(value);
    if (Array.isArray(value)) { value.forEach((v, i) => { value[i] = walk(v, card); }); return value; }
    const node = value as { t?: string };
    if (node.t === "figure") {
      const fig = node as FigNode;
      const interactive = !!fig.angle || !!fig.tool || !!fig.compass?.length || !!fig.place?.length;
      if (card) return visit(fig, card, true, false);
      // interaktive Zeichnung (Geodreieck, Zirkel, Punkt setzen): wird nicht skaliert – 560 und 340 px prüfen
      return interactive ? visit(visit(fig, 560, false, true), 340, false, true) : visit(fig, 560, false, false);
    }
    for (const [key, child] of Object.entries(node)) (node as Record<string, unknown>)[key] = walk(child, key === "cards" ? 240 : key === "rightCards" ? 150 : card);
    return value;
  };
  walk(draft.intro, 0);
  draft.steps.forEach((st) => walk(st.content, 0));
}

function draftIssues(draft: Draft0): number {
  let n = 0;
  draftFigs(draft, (node, width, card) => { n += figureLint(node, width, card).length; return node; });
  return n;
}

/**
 * Generator mit Figuren-Prüfung (dieselbe Regel wie der Selbsttest): zuerst eigene Beschriftungen (text) ein Stück
 * verschieben (declutter), bleiben Hinweise, neu würfeln – bis zu `tries` Versuche, sonst der Entwurf mit den wenigsten.
 * Aufgabenlogik und Lösungen bleiben unberührt; interaktive Zeichnungen werden nicht verändert.
 */
export function figChecked(def: BlockDef, tries = 40): BlockDef & { unchecked: BlockDef } {
  return {
    ...def,
    /** ungeprüfter Generator (für Auswertungen: wie oft wird neu gewürfelt?) */
    unchecked: def,
    generate: (level: Level, rng: Rng) => {
      let best: Draft0 | null = null, bestN = Infinity;
      for (let i = 0; i < tries; i++) {
        const d = def.generate(level, rng);
        const n = figureRepair(d);
        if (n === 0) return d;
        if (n < bestN) { best = d; bestN = n; }
      }
      return best!;
    },
  };
}

// ---------------------------------------------------------------------------
// Zylinder (stehend, solid-Element)

const FLAT = 0.35; // wie solids.ts

export type CylPart = "top" | "bottom" | "mantle" | "r" | "h" | "d";

export interface CylOpts {
  /** Maßstab Kästchen je Längeneinheit (Standard: passend) */
  s?: number;
  labels?: { r?: string; h?: string; d?: string };
  /** Hilfslinien (Radius, Höhe) */
  show?: ("r" | "h")[];
  /** ein Teil Koralle hervorheben */
  highlight?: CylPart;
  /** oben offen (Glas, Topf): Deckkreis bleibt, aber kein Deckel – nur Anzeige gleich */
  top?: "hidden";
}

/** stehender Zylinder als Elemente (Mittelpunkt der Grundfläche bei [0, 0]) */
export function cylinderItems(r: number, h: number, opts: CylOpts = {}): FigureItem[] {
  const s = opts.s ?? scaleFor(Math.max(2 * r, h), 6);
  const R = rp([r * s, 0])[0], H = rp([h * s, 0])[0];
  const item: FigureItem = { k: "solid", shape: "cylinder", at: [0, 0], r: R, h: H };
  if (opts.labels) item.labels = { ...opts.labels };
  if (opts.show?.length) item.show = [...opts.show];
  if (opts.top) (item as { top?: "hidden" }).top = opts.top;
  const out: FigureItem[] = [];
  const ry = R * FLAT;
  switch (opts.highlight) {
    case "top": out.push({ k: "polygon", points: ellipsePts([0, -H], R, ry, 0, 360, 48), fill: "coral", color: "coral" }); break;
    case "bottom": out.push(...hatchItems(ellipsePts([0, 0], R, ry, 0, 360, 48), 0.3)); break;
    case "mantle": out.push({ k: "polygon", points: [...ellipsePts([0, 0], R, ry, 0, 180), ...ellipsePts([0, -H], R, ry, 180, 0)], fill: "coral", color: "coral" }); break;
    case "r": out.push({ k: "segment", from: [0, 0], to: [R, 0], color: "coral" }, { k: "point", at: [0, 0] }); break;
    case "d": out.push({ k: "segment", from: [-R, 0], to: [R, 0], color: "coral" }, { k: "point", at: [0, 0] }); break;
    case "h": out.push({ k: "segment", from: [0, 0], to: [0, -H], color: "coral" }, { k: "point", at: [0, 0] }, { k: "point", at: [0, -H] }); break;
  }
  // Flächen unter die Kanten (gestrichelte Kanten bleiben sichtbar), Strecken darüber
  return [...out.filter((i) => i.k === "polygon"), item, ...out.filter((i) => i.k !== "polygon")];
}

/** stehender Zylinder als figure */
export const cylinderFig = (r: number, h: number, opts: CylOpts = {}) => figure(cylinderItems(r, h, opts));

/**
 * Liegender Zylinder, Achse nach hinten (Karo-Schrägbild): vorderer Kreis unverzerrt, hinterer Kreis um (len/2, −len/2)
 * versetzt, vordere Hälfte des hinteren Kreises verdeckt (gestrichelt). labels: r/d am vorderen Kreis, len = Länge (Höhe
 * des Zylinders) an der unteren Mantellinie.
 */
export function lyingCylinderItems(r: number, len: number, opts: { s?: number; labels?: { r?: string; d?: string; len?: string }; highlight?: "r" | "d" | "len" } = {}): FigureItem[] {
  const s = opts.s ?? scaleFor(Math.max(2 * r, len * 0.75), 6);
  const R = r * s, Lz = len * s;
  const F: Pt = [0, 0], B = proj(KARO, [0, 0, Lz]);
  const at = (c: Pt, deg: number): Pt => rp([c[0] + R * Math.cos((deg * Math.PI) / 180), c[1] - R * Math.sin((deg * Math.PI) / 180)]);
  const items: FigureItem[] = [
    // hinterer Kreis: sichtbar der Bogen nach oben rechts (−45° … 135°), verdeckt der Rest
    { k: "arc", center: B, r: R, from: -45, to: 135 },
    { k: "arc", center: B, r: R, from: 135, to: 315, dashed: true },
    { k: "segment", from: at(F, 135), to: at(B, 135) },
    { k: "segment", from: at(F, -45), to: at(B, -45) },
    { k: "circle", center: F, r: R, fill: true },
  ];
  const L = opts.labels ?? {};
  const color = (part: string): DrawColor | undefined => (opts.highlight === part ? "coral" : undefined);
  if (L.r || opts.highlight === "r") {
    const seg: FigureItem = { k: "segment", from: F, to: [R, 0], dashed: opts.highlight !== "r" };
    const c = color("r"); if (c) seg.color = c;
    items.push(seg, { k: "point", at: F });
    if (L.r) items.push({ k: "text", at: rp([R / 2, 0.55]), text: L.r });
  }
  if (L.d || opts.highlight === "d") {
    const seg: FigureItem = { k: "segment", from: [-R, 0], to: [R, 0], dashed: opts.highlight !== "d" };
    const c = color("d"); if (c) seg.color = c;
    items.push(seg, { k: "point", at: F });
    if (L.d) items.push({ k: "text", at: rp([0, R + 0.6]), text: L.d });
  }
  if (opts.highlight === "len") items.push({ k: "segment", from: at(F, -45), to: at(B, -45), color: "coral" });
  if (L.len) {
    const p = at(F, -45), q = at(B, -45);
    items.push(sideText(p, q, [p[0] - 5, p[1] - 5], L.len, 0.8));
  }
  return items;
}

// ---------------------------------------------------------------------------
// Zylindernetz: Rechteck (Breite = Umfang) mit zwei Kreisen

export interface CylNetOpts {
  s: number;
  /** Rechteckbreite (Standard 2πr) */
  width?: number;
  /** Radius der Kreise (Standard r) */
  rc?: number;
  /** Lage der Kreise längs der Rechteckkante (0…1 der Breite, Mittelpunkt) */
  topAt?: number;
  bottomAt?: number;
  /** beide Kreise oben (falsches Netz) */
  sameSide?: boolean;
  labels?: { r?: string; d?: string; h?: string; w?: string };
}

export function cylNetItems(r: number, h: number, o: CylNetOpts): FigureItem[] {
  const s = o.s;
  const W = rp([(o.width ?? 2 * Math.PI * r) * s, 0])[0], H = rp([h * s, 0])[0], R = rp([(o.rc ?? r) * s, 0])[0];
  const L = o.labels ?? {};
  // mit Breiten-Beschriftung oben: Deckkreis an den Rand, damit die Beschriftung frei bleibt
  const topAt = L.w ? ((o.topAt ?? 0.3) < 0.5 ? Math.min(0.22, o.topAt ?? 0.22) : Math.max(0.78, o.topAt ?? 0.78)) : (o.topAt ?? 0.3);
  const x1 = Math.max(R, Math.min(W - R, W * topAt));
  const x2 = Math.max(R, Math.min(W - R, W * (o.bottomAt ?? 0.7)));
  // Rechteck; Seite 0 = oben (Breite), Seite 1 = rechts (Höhe) – die App setzt Seitenbeschriftungen passend nach außen
  const rect: FigureItem = { k: "polygon", points: [[0, 0], [W, 0], [W, H], [0, H]], fill: true };
  // Breite innen an der oberen Kante (außen liegen die Kreise), Höhe außen rechts
  if (L.h) rect.sideLabels = [null, L.h, null, null];
  const items: FigureItem[] = [rect];
  if (L.w) items.push({ k: "text", at: rp([W / 2, 0.6]), text: L.w });
  let c1: Pt = rp([x1, -R]);
  let c2: Pt = rp([x2, H + R]);
  if (o.sameSide) { c1 = rp([R + 0.1, -R]); c2 = rp([Math.max(3 * R + 0.5, W - R - 0.1), -R]); }
  items.push({ k: "circle", center: c1, r: R }, { k: "circle", center: c2, r: R });
  if (L.r) items.push({ k: "segment", from: c2, to: rp([c2[0] + R, c2[1]]), dashed: true }, { k: "point", at: c2 }, { k: "text", at: rp([c2[0], c2[1] + R + 0.6]), text: L.r });
  if (L.d) items.push({ k: "segment", from: rp([c2[0] - R, c2[1]]), to: rp([c2[0] + R, c2[1]]), dashed: true }, { k: "text", at: rp([c2[0], c2[1] + R + 0.6]), text: L.d });
  return items;
}

export const cylNetFig = (r: number, h: number, o: CylNetOpts) => figure(cylNetItems(r, h, o), 1.4);

// ---------------------------------------------------------------------------
// Pyramide im Schrägbild (solid-Element) mit eigenen Beschriftungen

export type PyrPart = "base" | "face" | "apex" | "h" | "hs" | "edge" | "baseEdge";

export interface PyrOpts {
  /** Maßstab Kästchen je Längeneinheit */
  s?: number;
  /** Spitze über (x, z) der Grundfläche (echte Maße), Standard Schwerpunkt */
  apex?: Pt;
  /** Beschriftung: a = vordere Grundkante, b = rechte Grundkante (Tiefe), h = Körperhöhe, hs = Seitenhöhe (am
   * Stützdreieck zur rechten Kante), s = Seitenkante (vorn links), hf = Seitenhöhe zur vorderen Kante */
  labels?: { a?: string; b?: string; h?: string; hs?: string; s?: string; hf?: string };
  /** Hilfslinien: h = Körperhöhe, hs = Stützdreieck zur rechten Kante, hf = Seitenhöhe zur vorderen Kante,
   * diag = halbe Diagonale zur Ecke vorn rechts mit Seitenkante (Koralle) */
  show?: ("h" | "hs" | "triangle" | "hf" | "diag")[];
  highlight?: PyrPart;
  /** Eckennamen (A, B, C, … in Reihenfolge der Grundfläche) und Spitze S */
  names?: boolean;
}

/**
 * Pyramide: base = Ecken der Grundfläche in echten Maßen (x nach rechts, z nach hinten; Ecke 0 → 1 = vordere Kante),
 * h = Körperhöhe. Liefert Elemente und die Projektion (echte 3D-Maße → Kästchen).
 */
export function pyramidItems(base: Pt[], h: number, opts: PyrOpts = {}): { items: FigureItem[]; P: (v: V3) => Pt } {
  // Schrägbild entartet (zwei Kanten fast in einer Flucht: bei der Karo-Regel und h ≈ a/2 fallen Seitenkante und verdeckte
  // Tiefenkante vorn links fast zusammen; sehr spitze Pyramiden): Höhe nur in der Zeichnung strecken/stauchen – so wenig
  // wie möglich; alle Höhenmaße laufen über P und bleiben zueinander stimmig. Liegt eine hintere Ecke im Bild genau über
  // einer vorderen (Rechteck mit b = 2a), hilft nur eine etwas andere Tiefe der Grundfläche in der Zeichnung.
  return drawnVariant((k, depth) => pyramidAt(base, h, opts, k, depth), (out) => out.items);
}

/** Streckfaktoren der Höhe (1 zuerst, dann immer weiter weg) und der Tiefe für drawnVariant */
const STRETCH = [1, ...Array.from({ length: 8 }, (_, i) => [1.1 ** (i + 1), 1.1 ** -(i + 1)]).flat()];
const DEPTH = [1, 0.85, 1.15, 0.7, 1.3, 1.6, 2, 2.5];

/** erste Zeichen-Variante (Höhe × stretch, Tiefe × depth) ohne entartetes Schrägbild; sonst die unveränderte */
export function drawnVariant<T>(make: (stretch: number, depth: number) => T, itemsOf: (out: T) => FigureItem[]): T {
  const issuesOf = (out: T) => figureLint(fit(itemsOf(out), { margin: 1 }));
  // 1. kaum veränderte Höhe (bis ±30 %), ganz ohne Hinweise – auch Beschriftungen finden so Platz
  for (const k of STRETCH.slice(0, 7)) { const out = make(k, 1); if (!issuesOf(out).length) return out; }
  // 2. sonst die erste Variante ohne entartetes Schrägbild (Beschriftungen ordnet danach declutter)
  let first: T | null = null;
  for (const k of STRETCH) for (const depth of DEPTH) {
    const out = make(k, depth);
    first ??= out;
    if (!issuesOf(out).some((issue) => issue.startsWith("Schrägbild"))) return out;
  }
  return first!;
}

function pyramidAt(base: Pt[], h: number, opts: PyrOpts, stretch: number, depth: number): { items: FigureItem[]; P: (v: V3) => Pt } {
  const maxDim = Math.max(...base.map((p) => p[0]), ...base.map((p) => p[1] * 0.5), h);
  const s = opts.s ?? scaleFor(maxDim, 6.5);
  const B: Pt[] = base.map(([x, z]) => rp([x * s, z * s * depth]));
  const c = centroid(base);
  const apex2: Pt = opts.apex ?? c;
  const P = (v: V3): Pt => proj(KARO, [v[0] * s, v[1] * s * stretch, v[2] * s * depth]);
  const show = new Set(opts.show ?? []);
  const item: FigureItem = { k: "solid", shape: "pyramid", at: [0, 0], base: B, h: rp([h * stretch * s, 0])[0] };
  if (opts.apex) (item as { apex?: Pt }).apex = rp([apex2[0] * s, apex2[1] * s * depth]);
  const sh: ("h" | "r" | "s" | "triangle")[] = [];
  if (show.has("h")) sh.push("h");
  if (show.has("triangle")) sh.push("triangle");
  else if (show.has("hs")) sh.push("s");
  if (sh.length) item.show = sh;
  const L = opts.labels ?? {};
  const lab: { a?: string; h?: string; hs?: string } = {};
  if (L.a) lab.a = L.a;
  if (L.h && (show.has("h") || show.has("triangle"))) lab.h = L.h;
  if (L.hs && (show.has("hs") || show.has("triangle"))) lab.hs = L.hs;
  if (Object.keys(lab).length) item.labels = lab;
  const S3: V3 = [apex2[0], h, apex2[1]];
  const foot3: V3 = [apex2[0], 0, apex2[1]];
  const V = base.map(([x, z]) => [x, 0, z] as V3);
  const center = P([c[0], h / 3, c[1]]);
  const items: FigureItem[] = [];
  // Hervorhebungen unter die Kanten
  switch (opts.highlight) {
    case "base": items.push(...hatchItems(V.map(P), 0.35)); break;
    case "face": items.push({ k: "polygon", points: [P(V[0]), P(V[1]), P(S3)], fill: "coral", color: "coral" }); break;
  }
  items.push(item);
  switch (opts.highlight) {
    case "apex": items.push({ k: "point", at: P(S3) }, { k: "circle", center: P(S3), r: 0.45, color: "coral" }); break;
    case "h": items.push({ k: "segment", from: P(S3), to: P(foot3), color: "coral" }, { k: "right-angle", at: P(foot3), a: P(S3), b: P(V[1]) }); break;
    case "hs": {
      const F = footOnEdge(foot3, V[0], V[1]);
      items.push({ k: "segment", from: P(S3), to: P(F), color: "coral" }, { k: "right-angle", at: P(F), a: P(S3), b: P(V[1]) });
      break;
    }
    case "edge": items.push({ k: "segment", from: P(V[1]), to: P(S3), color: "coral" }); break;
    case "baseEdge": items.push({ k: "segment", from: P(V[0]), to: P(V[1]), color: "coral" }); break;
  }
  if (show.has("hf")) {
    const F = footOnEdge(foot3, V[0], V[1]);
    items.push({ k: "segment", from: P(S3), to: P(F), dashed: true, color: "coral" });
    // Beschriftung rechts neben dem unteren Teil der Linie (die Körperhöhe steht links in halber Höhe)
    if (L.hf) items.push({ k: "text", at: rp([P(F)[0] + (P(S3)[0] - P(F)[0]) * 0.3 + 0.6, P(F)[1] + (P(S3)[1] - P(F)[1]) * 0.3]), text: L.hf, hf: true } as FigureItem);
  }
  if (show.has("diag")) {
    // halbe Diagonale vom Fußpunkt zur Ecke vorn rechts, Seitenkante dorthin hervorgehoben
    items.push({ k: "segment", from: P(foot3), to: P(V[1]), dashed: true, color: "coral" });
    items.push({ k: "segment", from: P(S3), to: P(V[1]), color: "coral" });
    items.push({ k: "right-angle", at: P(foot3), a: P(S3), b: P(V[1]) });
  }
  if (L.s) {
    // Seitenkante: bei diag die vorn rechts, sonst vorn links
    const e = show.has("diag") ? V[1] : V[0];
    items.push(sideText(P(e), P(S3), center, L.s, 0.65));
  }
  if (L.b && V.length >= 3) items.push(sideText(P(V[1]), P(V[2]), center, L.b, 0.75));
  if (opts.names) {
    const letters = ["A", "B", "C", "D", "E", "F", "G", "H"];
    V.forEach((v, i) => {
      const p = P(v);
      const d: Pt = [p[0] - center[0], p[1] - center[1]];
      const l = Math.hypot(d[0], d[1]) || 1;
      items.push({ k: "text", at: rp([p[0] + (d[0] / l) * 0.7, p[1] + (d[1] / l) * 0.7]), text: letters[i] });
    });
    items.push({ k: "text", at: rp([P(S3)[0], P(S3)[1] - 0.7]), text: "S" });
  }
  // h₁-Beschriftung: Standardplatz, sonst weiter oben/unten bzw. links neben der Linie (Figuren-Prüfung wie im Selbsttest)
  const hfAt = items.findIndex((it) => (it as { hf?: boolean }).hf);
  if (hfAt >= 0) {
    const { hf: _hf, ...plain } = items[hfAt] as FigureItem & { hf?: boolean };
    items[hfAt] = plain as FigureItem;
    if (figureLint(fit(items, { margin: 1 })).some((issue) => !issue.startsWith("Schrägbild"))) {
      const F = footOnEdge(foot3, V[0], V[1]);
      const text = (plain as { text: string }).text, w = 0.3 + text.length * 0.18;
      // zuerst rechts neben der Linie (alle Höhen), erst zuletzt links
      const right = [0.3 + w / 2, 0.6 + w / 2].flatMap((dx) => [0.3, 0.45, 0.2, 0.6, 0.15, 0.75].map((t): Pt => rp([P(F)[0] + (P(S3)[0] - P(F)[0]) * t + dx, P(F)[1] + (P(S3)[1] - P(F)[1]) * t])));
      const trialAt = (at: Pt) => items.map((it, i) => (i === hfAt ? { ...plain, at } as FigureItem : it));
      const ok = (trial: FigureItem[], strict: boolean) => { const f = fit(trial, { margin: 1 }); return !figureLint(f).some((issue) => !issue.startsWith("Schrägbild")) && (!strict || labelsClear(f)); };
      // rechts neben der Linie ohne Berührung, sonst rechts mit Prüfung wie im Selbsttest; bleibt es eng, ordnet declutter
      const pick = right.map(trialAt).find((t) => ok(t, true)) ?? right.map(trialAt).find((t) => ok(t, false));
      if (pick) items.splice(0, items.length, ...pick);
    }
  }
  return { items, P };
}

/** keine Linie berührt eine Beschriftung (ganze Textbox plus Rand) – strenger als figureLint */
function labelsClear(fig: FigNode, pad = 3): boolean {
  const lines = figureLines(fig, figureFrame(fig));
  const hits = (a: [number, number], b: [number, number], r: { x0: number; x1: number; y0: number; y1: number }) => {
    let t0 = 0, t1 = 1;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const clip = (p: number, q: number) => { if (Math.abs(p) < 1e-12) return q >= 0; const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } return true; };
    return clip(-dx, a[0] - r.x0) && clip(dx, r.x1 - a[0]) && clip(-dy, a[1] - r.y0) && clip(dy, r.y1 - a[1]) && t0 <= t1;
  };
  return figureLabelBoxes(fig).every((r) => !lines.some((l) => hits(l.a, l.b, { x0: r.x0 - pad, x1: r.x1 + pad, y0: r.y0 - pad, y1: r.y1 + pad })));
}

/** Lotfußpunkt von p auf die Kante a–b (3D, y = 0) */
export function footOnEdge(p: V3, a: V3, b: V3): V3 {
  const e: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const t = ((p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1] + (p[2] - a[2]) * e[2]) / (e[0] * e[0] + e[1] * e[1] + e[2] * e[2]);
  return [a[0] + e[0] * t, a[1] + e[1] * t, a[2] + e[2] * t];
}

export const pyramidFig = (base: Pt[], h: number, opts: PyrOpts = {}) => figure(pyramidItems(base, h, opts).items);

/** Grundflächen (echte Maße, x nach rechts, z nach hinten) */
export const squareBase = (a: number): Pt[] => [[0, 0], [a, 0], [a, a], [0, a]];
export const rectBase = (a: number, b: number): Pt[] => [[0, 0], [a, 0], [a, b], [0, b]];
/** gleichseitiges Dreieck, Kante vorn */
/**
 * gleichseitiges Dreieck so gedreht, dass es im Karo-Schrägbild möglichst „rund“ aussieht (kleinster Winkel im Bild ≈ 33°):
 * Ecke 0 vorn links, Ecke 1 rechts, Ecke 2 hinten links (Kante 2 → 0 läuft genau nach hinten).
 */
export function triBaseEq(a: number, turn = 0): Pt[] {
  const R = a / Math.sqrt(3);
  const raw = [-120, 0, 120].map((deg) => [R * Math.cos(((deg + turn) * Math.PI) / 180), R * Math.sin(((deg + turn) * Math.PI) / 180)] as Pt);
  const minX = Math.min(...raw.map((p) => p[0])), minZ = Math.min(...raw.map((p) => p[1]));
  return raw.map(([x, z]) => rp([x - minX, z - minZ]));
}

/** Grundfläche um ihren Schwerpunkt drehen (Grad) und wieder an x, z ≥ 0 legen – nur für die Zeichnung */
export function turnBase(base: Pt[], deg: number): Pt[] {
  if (!deg) return base;
  const c = centroid(base), t = (deg * Math.PI) / 180;
  const raw = base.map(([x, z]) => [c[0] + (x - c[0]) * Math.cos(t) - (z - c[1]) * Math.sin(t), c[1] + (x - c[0]) * Math.sin(t) + (z - c[1]) * Math.cos(t)] as Pt);
  const minX = Math.min(...raw.map((p) => p[0])), minZ = Math.min(...raw.map((p) => p[1]));
  return raw.map(([x, z]) => rp([x - minX, z - minZ]));
}

/** unverändertes Schrägbild (ohne Strecken) nicht entartet? – schnelle Vorprüfung, z. B. für eine gedrehte Grundfläche */
export function plainSolidOk(base: Pt[], h: number): boolean {
  const s = scaleFor(Math.max(...base.map((p) => p[0]), ...base.map((p) => p[1] * 0.5), h), 6.5);
  return !figureLint(fit([{ k: "solid", shape: "pyramid", at: [0, 0], base: base.map(([x, z]) => rp([x * s, z * s])), h: rp([h * s, 0])[0] }], { margin: 1 })).some((issue) => issue.startsWith("Schrägbild"));
}

/** Füllung ohne Umriss durch Schraffur-Striche (für Flächen, deren Rand verdeckte Kanten enthält); poly konvex */
export function hatchItems(poly: Pt[], step = 0.35, color: DrawColor = "coral"): FigureItem[] {
  const out: FigureItem[] = [];
  const ys = poly.map((p) => p[1] - p[0]);
  const lo = Math.min(...ys), hi = Math.max(...ys);
  for (let c = lo + step / 2; c < hi; c += step) {
    // Linie y − x = c schneiden
    const hits: Pt[] = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const fp = p[1] - p[0] - c, fq = q[1] - q[0] - c;
      if ((fp < 0) !== (fq < 0)) { const s = fp / (fp - fq); hits.push([p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s]); }
    }
    if (hits.length >= 2) {
      hits.sort((m, n) => m[0] - n[0]);
      const A = hits[0], B = hits[hits.length - 1];
      const inset = 0.08, len = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (len > 2 * inset) {
        const ux = (B[0] - A[0]) / len, uy = (B[1] - A[1]) / len;
        out.push({ k: "segment", from: rp([A[0] + ux * inset, A[1] + uy * inset]), to: rp([B[0] - ux * inset, B[1] - uy * inset]), color });
      }
    }
  }
  return out;
}

/** regelmäßiges n-Eck mit Kantenlänge a, eine Kante vorn (Ecke 0 → 1) */
export function regularBase(n: number, a: number): Pt[] {
  if (n === 3) return triBaseEq(a);
  const R = a / (2 * Math.sin(Math.PI / n));
  const start = -Math.PI / 2 - Math.PI / n;
  return Array.from({ length: n }, (_, i) => {
    const t = start + (2 * Math.PI * i) / n;
    return rp([R + R * Math.cos(t), R * Math.cos(Math.PI / n) + R * Math.sin(t)]);
  });
}

// ---------------------------------------------------------------------------
// Pyramidennetz: Grundfläche mit Dreiecken an den Kanten (Kästchen, y nach unten)

/** Dreieck über der Kante p → q nach außen (weg von inner) mit Höhe t (Spitze über der Kantenmitte) */
export function triOnEdge(p: Pt, q: Pt, inner: Pt, t: number): Pt[] {
  const m: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const l = Math.hypot(dx, dy) || 1;
  let nx = -dy / l, ny = dx / l;
  if ((inner[0] - m[0]) * nx + (inner[1] - m[1]) * ny > 0) { nx = -nx; ny = -ny; }
  return [rp(p), rp(q), rp([m[0] + nx * t, m[1] + ny * t])];
}

/**
 * Dreieck mit den Seiten |PR| = toP, |QR| = toQ an die Strecke P–Q angelegt, auf der Seite weg von `away`
 * (für Seitenflächen, die an eine Seitenkante statt an die Grundfläche angelegt sind).
 */
export function triOnSide(P: Pt, Q: Pt, toP: number, toQ: number, away: Pt): Pt[] {
  const d = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
  const ex = (Q[0] - P[0]) / d, ey = (Q[1] - P[1]) / d;
  const x = (toP * toP - toQ * toQ + d * d) / (2 * d);
  const y = Math.sqrt(Math.max(0, toP * toP - x * x));
  let nx = -ey, ny = ex;
  const m: Pt = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
  if ((away[0] - m[0]) * nx + (away[1] - m[1]) * ny > 0) { nx = -nx; ny = -ny; }
  return [rp(P), rp(Q), rp([P[0] + ex * x + nx * y, P[1] + ey * x + ny * y])];
}

/** Netz: Vieleck (Kästchen) + je Kante ein Dreieck der Höhe t[i] (null = keins) */
export function pyrNetPolys(base: Pt[], t: (number | null)[]): { base: Pt[]; tris: (Pt[] | null)[] } {
  const c = centroid(base);
  const tris = base.map((p, i) => (t[i] === null ? null : triOnEdge(p, base[(i + 1) % base.length], c, t[i] as number)));
  return { base: base.map(rp), tris };
}

/** Grafik-Kärtchen aus Elementen */
export const card = (items: FigureItem[]): Content => fit(items, { margin: 0.8 });
