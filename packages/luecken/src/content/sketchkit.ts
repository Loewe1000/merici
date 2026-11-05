// Baukasten für Sachskizzen: fertige Szenen aus SketchItem-Elementen (src/content/sketch.ts, types.ts). Jede Szene nimmt Optionen
// vom Typ L für ihre Maße: undefined = im Bild weglassen (die Skizze verrät so nichts), string = Beschriftung, true = Maß bzw. Winkel
// ohne Text einzeichnen. Maßstab: Wo eine Szene `size` (echte Maße) annimmt oder Zahlen aus den Beschriftungen liest, zeichnet sie
// maßstäblich (Seitenverhältnisse, Steigungen, Winkel) – sonst sind Zahlen in den Optionen Zeichengrößen in Skizzen-Einheiten.
// Grundsatz: Was maßstäblich wirkt, muss maßstäblich sein; zeigt eine Skizze überhöht, steht das im Bild.
// Koordinaten: Ursprung links unten, y nach oben. Phase 2 baut die Aufgaben mit diesen Funktionen (oder mit eigenen Elementen).
import { vesselOutline } from "./sketch";
import { SCALE_PIC_ASPECT, type ScalePicName } from "./scalePics";
import type { Pt, SketchContent, SketchFill, SketchIconName, SketchItem, SketchTone, VesselShape } from "@app/src/content/types";

/** Maß/Winkel/Name: undefined = weglassen, string = Beschriftung, true = ohne Text zeigen */
export type L = string | true | undefined;
const on = (l: L): boolean => l !== undefined;
const txt = (l: L): string | undefined => (typeof l === "string" ? l : undefined);
const deg = (d: number) => (d * Math.PI) / 180;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Zahl aus einer Beschriftung („5,4 m“ → 5,4; „7 %“ → 7; „x“ → undefined) */
export const measure = (l: L): number | undefined => {
  const m = typeof l === "string" ? /^\s*(-?\d[\d\s]*(?:[,.]\d+)?)/.exec(l) : null;
  if (!m) return undefined;
  const n = Number(m[1].replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : undefined;
};
const sketch = (width: number, height: number, items: (SketchItem | false | null | undefined)[]): SketchContent => ({ t: "sketch", width, height, items: items.filter(Boolean) as SketchItem[] });
const dim = (l: L, from: Pt, to: Pt, offset?: number, color?: "accent" | "coral" | "muted", side?: "left" | "right"): SketchItem | false => on(l) && { k: "dim", from, to, offset, label: txt(l), ...(color ? { color } : {}), ...(side ? { side } : {}) };
/** Hinweis im Bild, wenn eine Richtung überhöht gezeichnet ist */
const exaggerated = (at: Pt, factor: number, place: "e" | "w" = "e"): SketchItem => ({ k: "text", at, text: `Höhe ${factor}-fach überhöht`, place, color: "muted" });

// ---------------------------------------------------------------------------
// Leiter an der Wand

export interface LadderOpts {
  /** Anstellwinkel am Boden (bzw. an der Wand, siehe angleAt) */ angle?: L;
  /** wo der Winkelbogen sitzt: zwischen Boden und Leiter (Standard) oder zwischen Leiter und Wand */ angleAt?: "ground" | "wall";
  /** Länge der Leiter */ length?: L;
  /** Höhe an der Wand */ height?: L;
  /** Abstand des Leiterfußes von der Wand */ base?: L;
  /** Person auf dem Boden daneben */ person?: boolean;
  /** gezeichneter Anstellwinkel in Grad (Standard 70) – die Leiter ist immer gleich lang */ steep?: number;
  /**
   * gleicher Rahmen für alle Winkel (für Bildkarten, damit die Leitern gleich lang erscheinen); Zahl = flachster Winkel der
   * Kartenreihe – dann ist der Rahmen nur so breit wie nötig (größere Leitern in schmalen Karten)
   */
  fixed?: boolean | number;
}
/** Leiter lehnt an einer Hauswand (rechts); die Wand ist schraffiert. Die Leiter hat immer dieselbe Länge, nur der Winkel ändert sich. */
export function ladderOnWall(o: LadderOpts = {}): SketchContent {
  const len = 5.2, a = deg(o.steep ?? 70), run = len * Math.cos(a), top = len * Math.sin(a);
  const margin = o.person ? 1.9 : 0.5;
  const fixed = o.fixed !== undefined && o.fixed !== false, widest = typeof o.fixed === "number" ? len * Math.cos(deg(o.fixed)) : len;
  const wall = fixed ? margin + widest : margin + run, foot = wall - run;
  // Winkelbogen kleiner als der Abstand Fuß–Wand (bei steilen Leitern sonst in der Wand)
  const r = clamp(run * 0.92, 0.5, 1.1);
  return sketch(wall + (on(o.height) ? 1.9 : fixed ? 0.5 : 0.9), fixed ? len + 0.3 : top + 0.5, [
    { k: "ground", from: [fixed ? 0 : Math.max(0, foot - 0.5 - (o.person ? 1.4 : 0)), 0], to: [wall, 0] },
    { k: "ground", from: [wall, 0], to: [wall, fixed ? len + 0.3 : top + 0.5], side: "right" },
    { k: "ladder", foot: [foot, 0], top: [wall - 0.12, top] },
    on(o.angle) && (o.angleAt === "wall"
      ? { k: "angle", at: [wall, top], a: [foot, 0], b: [wall, 0], label: txt(o.angle), r: clamp(top * 0.3, 0.5, 1.1) }
      : { k: "angle", at: [foot, 0], a: [wall, 0], b: [wall, top], label: txt(o.angle), r }),
    dim(o.length, [foot, 0], [wall, top], 0.55),
    dim(o.height, [wall, 0], [wall, top], -1),
    dim(o.base, [foot, 0], [wall, 0], -0.9),
    o.person && { k: "icon", name: "person", at: [Math.max(0.5, foot - 1.2), 0], h: 1.7 },
  ]);
}

// ---------------------------------------------------------------------------
// Rampe / Straße mit Steigungsdreieck

export interface RampOpts {
  /** "ramp" = Rampe als Dreieck (Wandfläche schraffiert), "road" = Straßenprofil mit gestricheltem Steigungsdreieck */ kind?: "ramp" | "road";
  /** waagerechte Strecke */ run?: L;
  /** Höhenunterschied */ rise?: L;
  /** Neigungswinkel am Boden */ angle?: L;
  /** Länge der schrägen Strecke */ surface?: L;
  /** Verkehrsschild mit Text (z. B. "7 %") am Straßenrand */ sign?: string;
  /**
   * gezeichnete Steigung (Höhe : Länge). Standard: aus dem Schild („7 %“) bzw. aus rise/run, wenn beide Zahlen sind, sonst 0,3.
   * Ist die Höhe dann zu klein zum Bemaßen, wird sie überhöht gezeichnet – mit Hinweis im Bild.
   */
  slope?: number;
}
export function ramp(o: RampOpts = {}): SketchContent {
  const road = o.kind === "road", run = 8;
  const fromSign = o.sign !== undefined && /%/.test(o.sign) ? measure(o.sign) : undefined;
  const r = measure(o.rise), w = measure(o.run);
  const slope = o.slope ?? (fromSign !== undefined ? fromSign / 100 : r !== undefined && w ? r / w : 0.3);
  // kleinste bemaßbare Höhe ≈ 0,5 Einheiten (Straße: 1,2, damit Steigung und Schild auch auf dem Handy lesbar sind): sonst
  // ganzzahlig überhöhen (und dazuschreiben)
  const least = road ? 1.2 : 1, factor = slope * run < least ? Math.ceil(least / (slope * run)) : 1;
  const rise = run * slope * factor;
  const A: Pt = [0.8, 0.9], B: Pt = [0.8 + run, 0.9], C: Pt = [0.8 + run, 0.9 + rise];
  const signX = A[0] + 1.6, signY = A[1] + 1.6 * (rise / run);
  return sketch(run + 2.2, rise + 1.4, [
    road
      ? { k: "line", from: A, to: C, thick: true }
      : { k: "poly", points: [A, B, C], hatch: "muted" },
    road && { k: "line", from: A, to: B, dashed: true, color: "muted" },
    road && { k: "line", from: B, to: C, dashed: true, color: "muted" },
    !road && { k: "ground", from: [0, 0.9], to: [B[0] + 0.6, 0.9] },
    on(o.angle) && { k: "angle", at: A, a: B, b: C, label: txt(o.angle), r: 2.6 },
    dim(o.run, A, B, -0.6),
    dim(o.rise, B, C, -0.75),
    dim(o.surface, A, C, 0.55),
    o.sign ? { k: "icon", name: "sign", at: [signX, signY], h: 2.6, text: o.sign } : false,
    // Straße: Hinweis rechts oben (links steht das Schild)
    // Hinweis dicht an der Zeichnung: Straße rechts oben über dem Ende, Rampe links in Höhe der Oberkante (über dem flachen Anfang)
    // (mit Schild: unter der Grundlinie, sonst stößt er an das Schild)
    factor > 1 && (road ? (o.sign ? exaggerated([B[0] + 0.6, A[1] - (on(o.run) ? 1.45 : 0.4)], factor, "w") : exaggerated([C[0], C[1] + 0.5], factor, "w")) : exaggerated([A[0], C[1]], factor)),
  ]);
}

// ---------------------------------------------------------------------------
// Dach (Giebel) und Haus

export interface RoofOpts {
  /** Breite des Hauses */ width?: L;
  /** Wandhöhe */ wallHeight?: L;
  /** Höhe des Dachs (First über der Traufe) */ roofHeight?: L;
  /** Gesamthöhe (Boden bis First), rechts */ total?: L;
  /** Länge des Sparrens (schräge Dachkante) */ rafter?: L;
  /** Dachneigung (Winkel an der Traufe) */ pitch?: L;
  /** halbe Hausbreite (Traufe bis unter den First) mit gestrichelter Senkrechter vom First – z. B. im Lösungsweg zum Sparren */ halfWidth?: L;
  /** Stockwerke (Trennlinien) */ floors?: number;
  /** Flachdach statt Satteldach */ flat?: boolean;
  /** je Stockwerk zwei Fenster */ windows?: boolean;
  /** echte Maße (gleiche Einheit): Breite, Wandhöhe, Dachhöhe – dann maßstäblich gezeichnet */ size?: { width: number; wall: number; roof?: number };
}
export function gableRoof(o: RoofOpts = {}): SketchContent {
  const s = o.size, k = s ? Math.min(6 / s.width, 4.8 / (s.wall + (o.flat ? 0 : s.roof ?? 0))) : 1;
  const W = s ? s.width * k : 6, H = s ? s.wall * k : 3, roof = o.flat ? 0 : s ? (s.roof ?? 0) * k : 2;
  const x0 = 1.4, x1 = x0 + W, g = 0.6, yE = g + H, at: Pt = [x0 + W / 2, g];
  // Gesamthöhe außen neben dem Dachmaß – mit Abstand für dessen Beschriftung
  const totalOff = on(o.roofHeight) || on(o.rafter) ? -2.3 : -0.8;
  return sketch(x1 + (on(o.total) ? -totalOff + 0.5 : 1.2), yE + roof + 0.4, [
    { k: "ground", from: [0.2, g], to: [x1 + 1, g] },
    { k: "house", at, w: W, h: H, roof, floors: o.floors, windows: o.windows, fill: "muted" },
    dim(o.width, [x0, g], [x1, g], -0.8),
    dim(o.wallHeight, [x0, g], [x0, yE], 0.85),
    roof ? dim(o.roofHeight, [x1, yE], [x1, yE + roof], -0.8) : false,
    roof ? dim(o.rafter, [x1, yE], [at[0], yE + roof], -0.55) : false,
    dim(o.total, [x1, g], [x1, yE + roof], totalOff),
    on(o.total) && roof > 0 && { k: "line", from: [at[0], yE + roof], to: [x1 - totalOff, yE + roof], dashed: true, color: "muted" },
    roof > 0 && on(o.halfWidth) && { k: "line", from: [at[0], yE + roof], to: [at[0], yE], dashed: true, color: "coral" },
    roof > 0 ? dim(o.halfWidth, [at[0], yE], [x1, yE], 0, "coral") : false,
    roof > 0 && on(o.pitch) && { k: "angle", at: [x0, yE], a: [x1, yE], b: [at[0], yE + roof], label: txt(o.pitch), r: 1.2 },
  ]);
}

// ---------------------------------------------------------------------------
// Bogen: Brücke, Halle, Tor

export interface ArchOpts {
  /** "bridge" = Bogen über einer Fahrbahn und Wasser, "hall" = Bogen auf dem Boden */ kind?: "bridge" | "hall";
  /** Breite zwischen den Fußpunkten */ span?: L;
  /** Höhe des Bogens über der Fahrbahn bzw. dem Boden */ rise?: L;
  /** echte Maße [Spannweite, Höhe] – Standard: aus span/rise, wenn beide Zahlen sind; sonst Form 1 : 0,6 */ size?: [number, number];
  /** Achsen ohne Zahlen: "center" = Ursprung in der Mitte der Fahrbahn, "foot" = am linken Fußpunkt */ axes?: "center" | "foot";
  /** Ursprung beschriften (z. B. "O") */ origin?: string;
  /** Scheitel markieren/beschriften */ vertex?: L;
  /** beide Fußpunkte markieren; Beschriftung am rechten */ foot?: L;
  /** Achsennamen */ axisLabels?: [string, string];
}
export function arch(o: ArchOpts = {}): SketchContent {
  const span = 6.8, ratio = o.size ? o.size[1] / o.size[0] : (() => { const a = measure(o.span), b = measure(o.rise); return a && b ? b / a : 0.6; })();
  const riseU = clamp(span * ratio, 0.9, 6);
  const bridge = o.kind !== "hall", y = 1.9, xl = 1.6, xr = xl + span, xm = (xl + xr) / 2, top = y + riseU, water = 0.9;
  const items: (SketchItem | false)[] = [
    bridge
      ? { k: "line", from: [0.4, y], to: [xr + 1.2, y], thick: true }
      : { k: "ground", from: [0.4, y], to: [xr + 1.2, y] },
    bridge && { k: "level", y: water, water: true, dashed: false, color: "muted" },
    bridge && { k: "line", from: [xl, y], to: [xl, water], color: "muted" },
    bridge && { k: "line", from: [xr, y], to: [xr, water], color: "muted" },
    { k: "curve", through: [[xl, y], [xm, top], [xr, y]], parabola: true, thick: true },
    dim(o.span, [xl, y], [xr, y], -0.75),
    // Höhe rechts neben dem Bogen: die obere Hilfslinie läuft waagerecht vom Scheitel nach rechts (Abstand zum Fußpunkt-Namen)
    dim(o.rise, [xm, y], [xm, top], -(xr - xm + 1.1), "coral"),
    on(o.vertex) && { k: "mark", at: [xm, top], label: txt(o.vertex), place: "ne" },
    on(o.foot) && { k: "mark", at: [xl, y] },
    on(o.foot) && { k: "mark", at: [xr, y], label: txt(o.foot), place: "ne" },
  ];
  const axisLabels = { xLabel: o.axisLabels?.[0], yLabel: o.axisLabels?.[1] };
  // x-Achse rechts über den Höhenpfeil (bei xr + 1,1) hinaus, sonst liegen beide Pfeilspitzen aufeinander
  const xAx = o.axes === "center" && on(o.rise) ? span / 2 + 2.1 : span / 2 + 1;
  if (o.axes === "center") items.push({ k: "axes", at: [xm, y], x: xAx, y: riseU + 0.9, ...axisLabels });
  if (o.axes === "foot") items.push({ k: "axes", at: [xl, y], x: span + 1, y: riseU + 0.9, ...axisLabels });
  if (o.origin && o.axes) items.push({ k: "mark", at: o.axes === "center" ? [xm, y] : [xl, y], label: o.origin, place: o.axes === "center" ? "sw" : "nw" });
  return sketch(Math.max(xr + 1.8, xm + xAx + 0.6), top + 1.1, items);
}

// ---------------------------------------------------------------------------
// Wurfbahn: Ball, Kugelstoß, Fontäne

export interface ThrowOpts {
  variant?: "ball" | "shot" | "fountain";
  /** Abwurf-/Düsenpunkt markieren/beschriften */ start?: L;
  /** Scheitel markieren/beschriften */ apex?: L;
  /** Aufprall-/Landepunkt markieren/beschriften */ landing?: L;
  /** Messpunkte auf der Bahn, gleichmäßig verteilt (Beschriftung oder true) – besser: marks mit x */ points?: L[];
  /** Punkte auf der Bahn an der Stelle x (mit size: echte x-Werte, sonst Anteil 0…1 zwischen Abwurf und Landepunkt) */ marks?: { x: number; label?: L }[];
  /** Achsen am Boden unter dem Abwurf (Ursprung dort); Achsennamen optional */ axes?: boolean | [string, string];
  /** Höhe des Scheitels über dem Boden */ height?: L;
  /** Wurfweite (Boden zwischen Abwurf und Landepunkt) */ range?: L;
  /** Abwurfhöhe */ startHeight?: L;
  /** echte Maße: Abwurfhöhe und Scheitel [x, y] (Abwurf bei x = 0) – dann maßstäblich, Landepunkt berechnet */ size?: { start: number; apex: [number, number] };
}
export function throwPath(o: ThrowOpts = {}): SketchContent {
  const v = o.variant ?? "ball";
  let [xs, ys, xv, yv] = v === "fountain" ? [1.6, 0.95, 3.7, 4.1] : v === "shot" ? [1.8, 2.15, 4.7, 3.9] : [1.2, 1.9, 4.2, 4.6];
  let k = 1;
  if (o.size) {
    const [ax, ay] = o.size.apex, a0 = (ay - o.size.start) / ax ** 2, land = ax + Math.sqrt(ay / a0);
    k = Math.min(8 / land, 4.8 / ay);
    xs = v === "ball" ? 1.2 : xs;
    [ys, xv, yv] = [o.size.start * k, xs + ax * k, ay * k];
  }
  const a = (yv - ys) / ((xv - xs) ** 2), xl = xv + Math.sqrt(yv / a);
  const W = xl + 1.8;
  const yAt = (x: number) => yv - a * (x - xv) ** 2;
  const markX = (x: number) => (o.size ? xs + x * k : xs + (xl - xs) * x);
  const items: (SketchItem | false | undefined)[] = [
    { k: "ground", from: [0, 0], to: [W, 0] },
    o.axes && { k: "axes", at: [xs, 0], x: xl - xs + 1.4, y: yv + 0.8, xLabel: Array.isArray(o.axes) ? o.axes[0] : undefined, yLabel: Array.isArray(o.axes) ? o.axes[1] : undefined },
    // Fontäne: schmales Rohr, das Becken endet vor der Pfeilspitze der x-Achse
    v === "fountain" && { k: "rect", at: [xs - 0.12, 0], w: 0.24, h: ys, fill: "muted" },
    v === "fountain" && { k: "rect", at: [xl - 0.9, -0.05], w: 1.5, h: 0.25, fill: "water" },
    v === "shot" && { k: "icon", name: "person", at: [xs - 0.55, 0], h: 2.35 },
    { k: "curve", through: [[xs, ys], [xv, yv], [xl, 0]], parabola: true, thick: true },
    on(o.start) && { k: "mark", at: [xs, ys], label: txt(o.start), place: "nw" },
    on(o.apex) && { k: "mark", at: [xv, yv], label: txt(o.apex), place: "n" },
    on(o.landing) && { k: "mark", at: [xl, 0], label: txt(o.landing), place: "ne", hollow: true },
    ...(o.points ?? []).map((l, i, arr): SketchItem => { const x = xs + ((xl - xs) * (i + 1)) / (arr.length + 1); return { k: "mark", at: [x, yAt(x)], label: txt(l), color: "coral" }; }),
    ...(o.marks ?? []).map((m): SketchItem => { const x = markX(m.x); return { k: "mark", at: [x, yAt(x)], label: txt(m.label), color: "coral", place: x < xv ? "nw" : "ne" }; }),
    dim(o.height, [xv, 0], [xv, yv], 0, "muted", "right"),
    dim(o.range, [xs, 0], [xl, 0], -0.75),
    dim(o.startHeight, [xs, 0], [xs, ys], 0.5),
  ];
  return sketch(W, yv + 1.2, items);
}

/** Senkrechter Fall bzw. Wurf: Balkon (Ball) oder Brücke (Stein) */
export interface FallOpts {
  scene?: "balcony" | "bridge";
  /** Fallstrecke/-höhe */ height?: L;
  /** Zeit (Name an der Bahn, z. B. "t = ?") */ time?: L;
  /** Richtung der Bahn: nach unten (Fall) oder oben (Wurf) */ direction?: "down" | "up";
  /** Höhe über dem Wasser/Boden als zweites Maß (z. B. Abwurfpunkt) */ base?: L;
  /** fallender Gegenstand (Standard: Ball); key = Schlüssel (Ring und Bart), fällt knapp vor dem Balkongeländer */ object?: "ball" | "stone" | "key";
  /** Skizzen-Einheiten je Meter (Standard 0,25: alle Fall-Skizzen im selben Maßstab); die Höhe liest sie aus `height` */ per?: number;
}
export function fall(o: FallOpts = {}): SketchContent {
  const bridge = o.scene === "bridge", up = o.direction === "up";
  // maßstäblich: Fallhöhe aus der Beschriftung (gleicher Maßstab für Balkon und Brücke), sonst Zeichengröße
  const meters = up ? undefined : measure(o.height), fallU = meters !== undefined ? clamp(meters * (o.per ?? 0.25), 1.6, 6) : bridge ? 3.7 : 4.2;
  const key = o.object === "key" && !bridge && !up;
  const deckY = bridge ? 0.9 + fallU : fallU, bx = bridge ? 4 : key ? 4 : 3;
  const items: (SketchItem | false)[] = bridge
    ? [
      // Brücke von der Seite: Fahrbahn, Geländer mit Pfosten, zwei Pfeiler im Wasser
      { k: "level", y: 0.9, water: true },
      { k: "rect", at: [0.2, deckY - 0.35], w: 7.4, h: 0.35, fill: "muted" },
      { k: "line", from: [0.2, deckY + 0.6], to: [7.6, deckY + 0.6], color: "muted" },
      ...[0.5, 1.6, 2.7, 5.3, 6.4, 7.4].map((x): SketchItem => ({ k: "line", from: [x, deckY], to: [x, deckY + 0.6], color: "muted" })),
      { k: "rect", at: [1, 0.9], w: 0.6, h: deckY - 0.35 - 0.9, hatch: "muted", color: "muted" },
      { k: "rect", at: [6.7, 0.9], w: 0.6, h: deckY - 0.35 - 0.9, hatch: "muted", color: "muted" },
    ]
    : [
      { k: "ground", from: [0.2, 0], to: [7.6, 0] },
      { k: "rect", at: [0.2, 0], w: 2.2, h: deckY + 1.2, hatch: "muted" },
      { k: "rect", at: [2.4, deckY - 0.18], w: 1.3, h: 0.18, fill: "muted" },
      // Geländer: Handlauf und Stäbe (durchgezogen – grau wäre gestrichelt und sähe wie ein Rahmen aus)
      { k: "line", from: [2.4, deckY + 0.7], to: [3.6, deckY + 0.7] },
      ...[3, 3.6].map((x): SketchItem => ({ k: "line", from: [x, deckY], to: [x, deckY + 0.7] })),
    ];
  // Schlüssel (hängend, leicht schräg): Ring oben, Schaft, zwei Zähne als Bart
  const kx = bx, ky = deckY + 0.55;
  const keyItems: SketchItem[] = key ? [
    { k: "circle", center: [kx - 0.06, ky + 0.2], r: 0.14 },
    { k: "line", from: [kx - 0.03, ky + 0.06], to: [kx + 0.03, ky - 0.42] },
    { k: "line", from: [kx + 0.02, ky - 0.3], to: [kx + 0.17, ky - 0.28] },
    { k: "line", from: [kx + 0.03, ky - 0.42], to: [kx + 0.19, ky - 0.4] },
  ] : [];
  const bottom = bridge ? 0.9 : 0;
  return sketch(8, deckY + 1.4, [
    ...items,
    ...(key ? keyItems : [{ k: "icon" as const, name: o.object === "stone" ? "stone" as const : "ball" as const, at: [bx, up ? deckY + 0.3 : deckY] as Pt, h: o.object === "stone" ? 0.4 : 0.45 }]),
    { k: "line", from: [bx, up ? deckY + 0.8 : key ? ky - 0.55 : deckY - 0.1], to: [bx, up ? deckY + 2.4 : bottom + 0.06], arrow: true, dashed: true, color: "coral", label: txt(o.time), side: key ? "left" : "right" },
    dim(o.height, [4.9, bottom], [4.9, deckY], 0, undefined, "right"),
    bridge && dim(o.base, [6.4, 0.9], [6.4, deckY], 0, undefined, "right"),
  ]);
}

/** Pendel: Faden mit Kugel, Aufhängung oben; tiefster Punkt gestrichelt */
export interface PendulumOpts {
  length?: L; angle?: L;
  /** Höhe der Kugel über dem tiefsten Punkt (Maß rechts) */ lift?: L;
  /** gezeichnete Auslenkung in Grad (Standard 24) */ swing?: number;
}
export function pendulum(o: PendulumOpts = {}): SketchContent {
  const P: Pt = [4, 4.5], len = 3.6, a = deg(o.swing ?? 24), Q: Pt = [P[0] - Math.sin(a) * len, P[1] - Math.cos(a) * len], low: Pt = [P[0], P[1] - len];
  return sketch(8, P[1] + 0.4, [
    { k: "ground", from: [2, P[1]], to: [6, P[1]], side: "above" },
    { k: "line", from: P, to: [P[0], low[1] - 0.5], dashed: true, color: "muted" },
    { k: "circle", center: low, r: 0.3, dashed: true, color: "muted" },
    // Fadenlänge steht am Faden selbst (ein versetzter Maßpfeil ragte über Decke und Kugel hinaus)
    { k: "line", from: P, to: Q, label: txt(o.length) },
    { k: "circle", center: Q, r: 0.3, fill: "coral", color: "coral" },
    on(o.angle) && { k: "angle", at: P, a: low, b: Q, label: txt(o.angle), r: 1.3 },
    on(o.lift) && { k: "line", from: Q, to: [P[0] + 1.4, Q[1]], dashed: true, color: "muted" },
    on(o.lift) && { k: "line", from: low, to: [P[0] + 1.4, low[1]], dashed: true, color: "muted" },
    dim(o.lift, [P[0] + 1.2, low[1]], [P[0] + 1.2, Q[1]], 0, "coral", "right"),
  ]);
}

// ---------------------------------------------------------------------------
// Höhenprofil

export interface ProfileOpts {
  /** Höhe der Punkte von links nach rechts, 0…1 (Zeichengröße; für gleiche Maßstäbe der Höhenunterschiede selbst umrechnen) */ heights: number[];
  /** Namen der Punkte (undefined = unbenannt) */ names?: (string | undefined)[];
  /** Höhe als Text je Punkt (z. B. "2193 m") */ values?: (string | undefined)[];
  /** Null-Linie (Meeresspiegel) in der Höhe zeroLevel (0…1) mit Beschriftung; Wasser darunter */ zero?: L;
  zeroLevel?: number;
  /** Gelände unter dem Streckenzug schraffieren */ terrain?: boolean;
  /** Höhenunterschiede: senkrechter Maßpfeil direkt unter bzw. über dem Punkt `to`, von der Höhe von `from` aus (gestrichelte Hilfslinie) */ dims?: { from: number; to: number; label?: L }[];
  /** weiche Kurve statt Streckenzug */ smooth?: boolean;
  /** Achsenkreuz (ohne Zahlen) mit Namen */ axes?: boolean | [string, string];
}
export function heightProfile(o: ProfileOpts): SketchContent {
  const n = o.heights.length, step = n > 6 ? 1.5 : 2, x0 = 1.4, W = x0 + (n - 1) * step + 1.6, base = 0.8;
  const zeroLevel = o.zeroLevel ?? 0;
  // ohne Null-Linie, Gelände und Achsen beginnt das Bild knapp unter dem tiefsten Punkt (kein leerer Streifen)
  // (tiefster Punkt 0,65 über dem Bildrand: Platz für seinen Namen; oben 0,7 für den Gipfelnamen)
  const free = !(on(o.zero) || o.terrain || o.axes);
  const lift = free ? Math.min(...o.heights) * 3.6 + 0.15 : 0;
  const pts: Pt[] = o.heights.map((h, i) => [x0 + i * step, base + h * 3.6 - lift]);
  const top = Math.max(...pts.map((p) => p[1]));
  // höchster Punkt ohne Namen: oben nur ein schmaler Rand
  const topNamed = pts.some((p, i) => p[1] === top && (o.names?.[i] || o.values?.[i]));
  const H = top + (free ? (topNamed ? 0.7 : 0.35) : 0.9);
  const items: (SketchItem | false | undefined)[] = [];
  if (on(o.zero)) items.push({ k: "level", y: base + zeroLevel * 3.6, label: txt(o.zero), water: true });
  // Gelände nur getönt (ohne Schraffur), damit Namen der Täler darin ruhig lesbar sind
  // Gelände reicht ein Stück unter den tiefsten Punkt – Platz für dessen Namen
  const floor = base - 0.7;
  if (o.terrain && !o.smooth) items.push({ k: "poly", points: [[pts[0][0], floor], ...pts, [pts[n - 1][0], floor]], fill: "muted", color: undefined });
  else if (o.terrain) items.push({ k: "curve", through: pts, fillTo: floor, fill: "muted", color: undefined, thick: true });
  else items.push(o.smooth ? { k: "curve", through: pts, thick: true } : { k: "poly", points: pts, open: true, color: undefined });
  pts.forEach((p, i) => {
    const name = o.names?.[i], val = o.values?.[i];
    // Gipfel (höher als die Nachbarn) beschriften wir oben, Täler unten (im Gelände auf der ruhigen, ungeschraffierten Fläche)
    const peak = (i === 0 || pts[i - 1][1] <= p[1]) && (i === n - 1 || pts[i + 1][1] <= p[1]);
    if (name || val) items.push({ k: "mark", at: p, label: [name, val].filter(Boolean).join(" "), place: peak ? "n" : i === 0 ? "se" : i === n - 1 ? "sw" : "s" }); else items.push({ k: "mark", at: p });
  });
  for (const d of o.dims ?? []) {
    const a = pts[d.from], b = pts[d.to];
    items.push({ k: "line", from: a, to: [b[0], a[1]], dashed: true, color: "muted" }, dim(d.label, [b[0], a[1]], b, 0, undefined, b[1] > a[1] ? "right" : "left"));
  }
  if (o.axes) { const names = Array.isArray(o.axes) ? o.axes : undefined; items.push({ k: "axes", at: [0.5, o.terrain ? floor - 0.2 : base - 0.3], x: W - 1, y: H - base, xLabel: names?.[0], yLabel: names?.[1] }); }
  return sketch(W, H, items);
}

/** Streckenzug-Profil mit Steigungsdreieck/Tangente (Kurve durch Messpunkte, Achsen ohne Zahlen) */
export interface CurveProfileOpts {
  /** Punkte der Kurve in Skizzen-Einheiten (Breite 10, Höhe 6) */ through: Pt[];
  /** Punkte auf der Kurve markieren: Index in through und Name */ marks?: { at: number; label?: string }[];
  /** Tangente im Punkt x (Einheiten), Länge len, mit Steigungsdreieck und Winkel zur Waagerechten */ tangent?: { x: number; slope: number; triangle?: boolean; angle?: L; normal?: boolean };
  /** waagerechte Tangente bzw. gestrichelte Senkrechte bei x */ verticals?: number[];
  axes?: [string, string] | boolean;
  /** Messpunkte ohne Namen als Punkte */ dots?: boolean;
  parabola?: boolean;
}
export function curveProfile(o: CurveProfileOpts): SketchContent {
  const items: (SketchItem | false | undefined)[] = [];
  if (o.axes) items.push({ k: "axes", at: [0.6, 0.6], x: 9, y: 5.2, xLabel: Array.isArray(o.axes) ? o.axes[0] : undefined, yLabel: Array.isArray(o.axes) ? o.axes[1] : undefined });
  items.push({ k: "curve", through: o.through, parabola: o.parabola, thick: true });
  const at = (i: number): Pt => o.through[i];
  for (const m of o.marks ?? []) items.push({ k: "mark", at: at(m.at), label: m.label, place: "nw" });
  if (o.dots) for (const p of o.through) items.push({ k: "mark", at: p });
  for (const x of o.verticals ?? []) items.push({ k: "line", from: [x, 0.6], to: [x, 5.6], dashed: true, color: "muted" });
  if (o.tangent) {
    const t = o.tangent, ys = (() => { const pts = o.through; let best = pts[0]; for (const p of pts) if (Math.abs(p[0] - t.x) < Math.abs(best[0] - t.x)) best = p; return best[1]; })();
    const P: Pt = [t.x, ys], d = 1.7, dir: Pt = [d, d * t.slope];
    items.push({ k: "line", from: [P[0] - dir[0], P[1] - dir[1]], to: [P[0] + dir[0], P[1] + dir[1]], color: "coral", thick: true }, { k: "mark", at: P, color: "coral" });
    if (t.triangle) {
      const Q: Pt = [P[0] + dir[0], P[1]], R: Pt = [P[0] + dir[0], P[1] + dir[1]];
      items.push({ k: "line", from: P, to: Q, dashed: true, color: "coral" }, { k: "line", from: Q, to: R, dashed: true, color: "coral" });
      if (on(t.angle)) items.push({ k: "angle", at: P, a: Q, b: R, label: txt(t.angle), r: 1.2, color: "coral" });
    }
    if (t.normal) {
      const nd: Pt = [-t.slope, 1], len = Math.hypot(nd[0], nd[1]);
      items.push({ k: "line", from: [P[0] - (nd[0] / len) * 1.6, P[1] - (nd[1] / len) * 1.6], to: [P[0] + (nd[0] / len) * 1.6, P[1] + (nd[1] / len) * 1.6], color: "accent", thick: true }, { k: "angle", at: P, a: [P[0] + dir[0], P[1] + dir[1]], b: [P[0] + (nd[0] / len), P[1] + nd[1] / len], right: true, r: 0.6 });
    }
  }
  return sketch(10, 6.2, items);
}

// ---------------------------------------------------------------------------
// Rechtecke: Zaun, Beet, Becken, Zimmer

export interface RectOpts {
  /** gezeichnete Breite/Höhe (Einheiten, Standard 6 × 3,6) */ w?: number; h?: number;
  /** echte Maße [Breite, Höhe] – dann maßstäblich (passt in 7 × 4 Einheiten); Standard: aus wLabel/hLabel, wenn beide Zahlen sind */ size?: [number, number];
  /** Maß der Breite (unten) und der Höhe (links) */ wLabel?: L; hLabel?: L;
  /** Höhenmaß zusätzlich rechts (z. B. zweimal x am Zaun) */ hLabelRight?: L;
  /** Breitenmaß zusätzlich oben */ wLabelTop?: L;
  /** Beschriftung in der Fläche (z. B. Flächeninhalt) */ area?: string;
  /** Füllung (true = Grün); Standard hell getönt */ fill?: SketchFill;
  /** Zaun: alle Seiten ("all") oder offene Seite am Bach/an der Mauer */ fence?: "all" | { open: "top" | "right" | "bottom" | "left"; as?: "stream" | "wall" };
  /** Name des Zauns an einer Zaunseite ohne Maß (z. B. "Zaun") */ fenceLabel?: string;
  /** Raster aus n × m Feldern (z. B. Kreidestäbe im Querschnitt) */ cells?: [number, number];
  /** Diagonale (grau gestrichelt) mit Beschriftung */ diagonal?: L;
  /** rechter Winkel an der Ecke unten rechts (Diagonale als Hypotenuse) */ diagonalRight?: boolean;
  /** Wasser statt Fläche (Becken im Längsschnitt, Wände etwas höher als das Wasser; hLabel = Wassertiefe) */ basin?: boolean;
  /** Becken: Breite (Tiefe nach hinten) – das Becken wird dann schräg von vorn gezeichnet, mit Maß an der schrägen Kante */ breadth?: L;
  /** Piktogramm in der Fläche (z. B. "person") */ icon?: SketchIconName;
}
export function rectangle(o: RectOpts = {}): SketchContent {
  const real = o.size ?? (() => { const a = measure(o.wLabel), b = measure(o.hLabel); return a && b && !o.w && !o.h ? [a, b] as [number, number] : undefined; })();
  const k = real ? Math.min(7 / real[0], 4 / real[1]) : 1;
  const w = real ? real[0] * k : o.w ?? 6, h = real ? real[1] * k : o.h ?? 3.6, x = 1.6, y = 1.2;
  const items: (SketchItem | false | undefined)[] = [];
  const fenceOpen = typeof o.fence === "object" ? o.fence.open : undefined;
  const side = (s: "bottom" | "right" | "top" | "left"): [Pt, Pt] => ({ bottom: [[x, y], [x + w, y]], right: [[x + w, y], [x + w, y + h]], top: [[x, y + h], [x + w, y + h]], left: [[x, y], [x, y + h]] } as Record<string, [Pt, Pt]>)[s];
  const rim = o.basin ? 0.35 : 0;
  // Becken mit Breite: Schrägbild (nach hinten rechts oben versetzt), damit alle drei Maße im Bild stehen
  // Schräge Kante: halbe Länge unter 40° (Schrägbild), maßstäblich, wenn die Breite eine Zahl ist
  const depth = o.basin && on(o.breadth) ? (measure(o.breadth) !== undefined && real ? clamp(measure(o.breadth)! * k * 0.5, 0.6, 2.4) : 1.3) : 0;
  const back: Pt = [depth * Math.cos(deg(40)), depth * Math.sin(deg(40))];
  if (o.basin) {
    const [bx, by] = back, T = y + h + rim;
    if (bx) items.push(
      { k: "poly", points: [[x, y + h], [x + w, y + h], [x + w + bx, y + h + by], [x + bx, y + h + by]], fill: "water", color: "muted" },
      { k: "poly", points: [[x + w, y], [x + w + bx, y + by], [x + w + bx, y + h + by], [x + w, y + h]], fill: "water", color: undefined },
      { k: "poly", points: [[x, T], [x + bx, T + by], [x + w + bx, T + by], [x + w + bx, y + by], [x + w, y]], open: true, color: undefined },
      { k: "line", from: [x + w, T], to: [x + w + bx, T + by] },
    );
    items.push({ k: "rect", at: [x, y], w, h, fill: "water", color: "muted" }, { k: "poly", points: [[x, y + h + rim], [x, y], [x + w, y], [x + w, y + h + rim]], open: true, color: undefined });
    if (bx) items.push(dim(o.breadth, [x + w, y], [x + w + bx, y + by], -0.45));
  } else {
    items.push({ k: "rect", at: [x, y], w, h, fill: o.fill ?? "accent", ...(o.fence ? { color: "muted" as const } : {}), label: o.area });
  }
  if (o.cells) {
    for (let i = 1; i < o.cells[0]; i++) items.push({ k: "line", from: [x + (w * i) / o.cells[0], y], to: [x + (w * i) / o.cells[0], y + h], color: "muted" });
    for (let j = 1; j < o.cells[1]; j++) items.push({ k: "line", from: [x, y + (h * j) / o.cells[1]], to: [x + w, y + (h * j) / o.cells[1]], color: "muted" });
  }
  if (o.fence) {
    // Name an die obere Zaunseite (unten und links stehen die Maße), sonst an die rechte
    const named = fenceOpen !== "top" && !on(o.wLabelTop) ? "top" : "right";
    for (const s of ["bottom", "right", "top", "left"] as const) {
      if (s === fenceOpen) continue;
      const [a, b] = side(s);
      items.push({ k: "line", from: a, to: b, color: "coral", thick: true, ...(o.fenceLabel && s === named ? { label: o.fenceLabel } : {}) });
    }
    if (fenceOpen) {
      const [a, b] = side(fenceOpen);
      if ((typeof o.fence === "object" ? o.fence.as : "stream") === "wall") items.push({ k: "ground", from: a, to: b, side: fenceOpen === "top" ? "above" : fenceOpen === "bottom" ? "below" : fenceOpen === "left" ? "left" : "right" });
      else {
        // Bach: gleichmäßige Welle genau über die ganze Seite, etwas nach außen versetzt
        const horizontal = fenceOpen === "top" || fenceOpen === "bottom", sign = fenceOpen === "top" || fenceOpen === "right" ? 1 : -1;
        const along = (t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const waves = Math.max(4, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8)) * 2;
        const wave = Array.from({ length: waves + 1 }, (_, i): Pt => { const p = along(i / waves); const d = (0.28 + (i % 2 ? 0.13 : -0.13)) * sign; return horizontal ? [p[0], p[1] + d] : [p[0] + d, p[1]]; });
        items.push({ k: "curve", through: wave, thick: true, color: "accent" });
      }
    }
  }
  if (o.diagonal !== undefined) items.push({ k: "line", from: [x, y], to: [x + w, y + h], dashed: true, label: txt(o.diagonal), color: "muted" });
  if (o.diagonalRight) items.push({ k: "angle", at: [x + w, y], a: [x, y], b: [x + w, y + h], right: true, r: 0.5 });
  items.push(dim(o.wLabel, [x, y], [x + w, y], -0.7), dim(o.hLabel, [x, y], [x, y + h], 0.7), dim(o.hLabelRight, [x + w, y], [x + w, y + h], -0.7), dim(o.wLabelTop, [x, y + h], [x + w, y + h], 0.7));
  if (o.icon) items.push({ k: "icon", name: o.icon, at: [x + w / 2, y + 0.15], h: Math.min(h - 0.4, 1.8) });
  return sketch(x + w + back[0] + 1.6, y + h + rim + back[1] + 1.2, items);
}

/** Rechteck wird geändert: Quadrat (oder Rechteck) mit Zugabe/Abzug an den Seiten; die Zugabe ist schraffiert, der Abzug gestrichelt und leer */
export interface RectChangeOpts {
  /** Maß der ganzen Ausgangsseite unten und links */ a?: L; b?: L;
  /** Zugabe rechts (Maß unten an der Zugabe) und oben (Maß rechts an der Zugabe) */ plusX?: L; plusY?: L;
  /** Abzug oben (der Streifen fällt weg, gestrichelt) und rechts */ minusY?: L; minusX?: L;
  /** gezeichnete Zugabe/Abzug (Einheiten); Standard: mit `per` aus den Zahlen der Beschriftungen, sonst 1,4 bzw. 1,2 */ dx?: number; dy?: number;
  /** Zeichen-Einheiten je Maßeinheit (z. B. Quadrat 3,6 für a ≈ 8 m → 0,45): dann sind Zugabe und Abzug maßstäblich */ per?: number;
  /** Beschriftung des ganzen Zuwachses (steht über der Figur, z. B. "Zuwachs 15 m²") */ area?: string;
  /** Name des wegfallenden (gestrichelten) Streifens; Standard „fällt weg“, "" = ohne */ minusLabel?: string;
  /** Hinweis „nicht maßstäblich“ unter der Figur (die Seiten sind Variablen, Zugabe und Abzug nur grob) */ notToScale?: boolean;
}
export function rectChange(o: RectChangeOpts = {}): SketchContent {
  const s = 3.6, x = 1.6, y = 1.2;
  const size = (l: L, fallback: number) => (o.per && measure(l) !== undefined ? measure(l)! * o.per : fallback);
  const px = o.plusX !== undefined ? o.dx ?? size(o.plusX, 1.4) : 0, py = o.plusY !== undefined ? o.dy ?? size(o.plusY, 1.4) : 0;
  const mx = o.minusX !== undefined ? size(o.minusX, 1.2) : 0, my = o.minusY !== undefined ? size(o.minusY, 1.2) : 0;
  // oben nur so viel Rand, wie die Beschriftungen brauchen (überstehende Beschriftungen erweitern die Zeichenfläche ohnehin)
  return sketch(x + s + px + 2, y + s + py + (o.area ? 1 : 0.5), [
    { k: "rect", at: [x, y], w: s - mx, h: s - my, fill: "accent", color: "muted" },
    px > 0 && { k: "rect", at: [x + s, y], w: px, h: s - my, hatch: "coral", color: "coral" },
    py > 0 && { k: "rect", at: [x, y + s], w: s + px, h: py, hatch: "coral", color: "coral" },
    my > 0 && { k: "rect", at: [x, y + s - my], w: s, h: my, dashed: true, color: "coral" },
    // Name über dem (schmalen) wegfallenden Streifen, nicht auf seinen Kanten
    my > 0 && (o.minusLabel ?? "fällt weg") !== "" && { k: "text", at: [x + s / 2, y + s + 0.1], text: o.minusLabel ?? "fällt weg", place: "n", color: "coral" },
    mx > 0 && { k: "rect", at: [x + s - mx, y], w: mx, h: s - my, dashed: true, color: "coral", ...(my > 0 ? {} : { label: o.minusLabel ?? "fällt weg" }) },
    dim(o.a, [x, y], [x + s, y], -0.7),
    dim(o.plusX, [x + s, y], [x + s + px, y], -0.7, "coral"),
    dim(o.b, [x, y], [x, y + s], 0.7),
    dim(o.plusY, [x + s + px, y + s], [x + s + px, y + s + py], -0.7, "coral"),
    dim(o.minusY, [x + s + px, y + s - my], [x + s + px, y + s], -0.7, "coral"),
    dim(o.minusX, [x + s - mx, y + s + py], [x + s, y + s + py], 0.7, "coral"),
    o.area !== undefined && { k: "text", at: [x + (s + px) / 2, y + s + py + 0.55], text: o.area, place: "n", color: "coral", bold: true },
    o.notToScale && { k: "text", at: [x + (s + px) / 2, y - 1.5], text: "nicht maßstäblich", place: "s", color: "muted" },
  ]);
}

// ---------------------------------------------------------------------------
// Kreise: Rad, Beet, Teich, Manege, Leuchtturm, Riesenrad, Uhr, Scheibenwischer

export interface CircleOpts {
  /** Mittelpunkt: "dot" = Punkt, "tower"/"person" = Piktogramm, "none" */ center?: "dot" | "tower" | "person" | "none";
  /** Radius (Strecke vom Mittelpunkt zum Rand) */ r?: L;
  /** Durchmesser (Strecke durch den Mittelpunkt) */ d?: L;
  /** Füllung */ fill?: SketchFill;
  /** Randlinie hervorheben: ganzer Umfang (true) oder ein Stück von-bis in Grad; label = Name */ edge?: boolean | { from: number; to: number; arrow?: boolean };
  edgeLabel?: string;
  /** gerade Strecke von Ufer zu Ufer (Sehne) abseits des Mittelpunkts, mit Name */ chord?: L;
  /** Kreis ist gestrichelt (z. B. Sichtweite) */ dashed?: boolean;
}
export function circleScene(o: CircleOpts = {}): SketchContent {
  const R = 2.3, c: Pt = [2.8, 2.7];
  const center = o.center ?? "dot";
  const items: (SketchItem | false | undefined)[] = [
    { k: "circle", center: c, r: R, fill: o.fill ?? (o.chord ? "water" : undefined), dashed: o.dashed, dot: center === "dot" && !on(o.r) },
    // ganzer Rand: Bogen ab unten, damit sein Name mittig über dem Kreis steht (nicht seitlich am Bildrand)
    o.edge && { k: "arc", center: c, r: R, from: typeof o.edge === "object" ? o.edge.from : 270, to: typeof o.edge === "object" ? o.edge.to : 269.9, thick: true, color: "coral", arrow: typeof o.edge === "object" && o.edge.arrow, label: o.edgeLabel },
    center === "tower" && { k: "icon", name: "tower", at: [c[0], c[1] - 0.8], h: 1.7 },
    center === "person" && { k: "icon", name: "person", at: [c[0], c[1] - 0.8], h: 1.6 },
    on(o.r) && { k: "line", from: c, to: [c[0] + R * Math.cos(deg(35)), c[1] + R * Math.sin(deg(35))], label: txt(o.r) },
    on(o.r) && center === "dot" && { k: "mark", at: c },
    on(o.d) && { k: "dim", from: [c[0] - R, c[1] - R - 0.1], to: [c[0] + R, c[1] - R - 0.1], offset: 0, label: txt(o.d) },
    on(o.chord) && { k: "line", from: [c[0] - R * Math.cos(deg(35)), c[1] - R * Math.sin(deg(35)) * 0.9 - 0.3], to: [c[0] + R * Math.cos(deg(35)), c[1] - R * Math.sin(deg(35)) * 0.9 - 0.3], thick: true, color: "coral", label: txt(o.chord) },
  ];
  return sketch(5.6, 5.6, items);
}

/** Rad rollt eine Umdrehung: Durchmesser als Maß links neben dem Rad (Hilfslinien), Abrollstrecke auf dem Boden (maßstäblich π·d) hervorgehoben */
export interface WheelOpts { d?: L; path?: L; spokes?: boolean }
export function wheel(o: WheelOpts = {}): SketchContent {
  const R = 1.3, g = 0.9, c: Pt = [2.4, g + R], len = 2 * Math.PI * R;
  return sketch(c[0] + len + 1.2, g + 2 * R + 0.4, [
    { k: "ground", from: [0.4, g], to: [c[0] + len + 0.8, g] },
    { k: "line", from: [c[0], g], to: [c[0] + len, g], thick: true, color: "coral", arrow: true, label: txt(o.path) },
    { k: "circle", center: c, r: R, fill: "muted", dot: true },
    ...(o.spokes ? [0, 60, 120].map((d): SketchItem => ({ k: "line", from: [c[0] - R * Math.cos(deg(d)), c[1] - R * Math.sin(deg(d))], to: [c[0] + R * Math.cos(deg(d)), c[1] + R * Math.sin(deg(d))], color: "muted" })) : []),
    // Durchmesser senkrecht: gestrichelt durch die Mitte, Maßpfeil links außen (die Beschriftung kreuzt so keine Kreislinie)
    on(o.d) && { k: "line", from: [c[0], g], to: [c[0], g + 2 * R], dashed: true, color: "muted" },
    on(o.d) && { k: "line", from: [c[0], g + 2 * R], to: [c[0] - R - 0.8, g + 2 * R], dashed: true, color: "muted" },
    dim(o.d, [c[0] - R - 0.6, g], [c[0] - R - 0.6, g + 2 * R], 0, undefined, "left"),
    { k: "mark", at: [c[0], g], color: "coral" },
  ]);
}

/** Riesenrad: Kreis mit Speichen, Gondel auf dem Kreis, Startposition; Maße als Pfeile vom Boden aus */
export interface FerrisOpts {
  /** Lage der markierten Gondel in Grad (0 = rechts, gegen den Uhrzeigersinn) */ gondola?: number;
  start?: boolean;
  /** Höhenpfeil Boden → höchster Punkt ohne Text (alt; besser top) */ heights?: boolean;
  /** Boden bis höchster Punkt (rechts) */ top?: L;
  /** Boden bis Achse (links) */ axle?: L;
  /** Durchmesser (waagerecht durch die Achse) */ diameter?: L;
  /** echte Maße [Durchmesser, Achshöhe] – dann maßstäblich */ size?: [number, number];
}
export function ferrisWheel(o: FerrisOpts = {}): SketchContent {
  const R = 2.3, g = 0.5, hub = o.size ? g + (2 * R * o.size[1]) / o.size[0] : 3.2, c: Pt = [3.9, hub], gon = o.gondola ?? 20;
  const at = (d: number, r = R): Pt => [c[0] + r * Math.cos(deg(d)), c[1] + r * Math.sin(deg(d))];
  // Stützen in Verlängerung der Speichen bei 240° und 300° – vom Radrand bis zum Boden (sie stehen hinter dem Rad)
  const leg = (d: number): Pt => { const t = (c[1] - g) / -Math.sin(deg(d)); return [c[0] + t * Math.cos(deg(d)), g]; };
  return sketch(7.8, c[1] + R + 0.4, [
    { k: "ground", from: [0.3, g], to: [7.5, g] },
    { k: "circle", center: c, r: R, fill: "muted", dot: true },
    ...[0, 30, 60, 90, 120, 150].map((d): SketchItem => ({ k: "line", from: at(d), to: at(d + 180), color: "muted" })),
    { k: "line", from: at(240), to: leg(240), thick: true },
    { k: "line", from: at(300), to: leg(300), thick: true },
    o.start && { k: "mark", at: at(0), hollow: true, label: "Start", place: "e" },
    { k: "mark", at: at(gon), color: "coral" },
    o.heights && { k: "dim", from: [c[0] + R + 1.1, g], to: [c[0] + R + 1.1, c[1] + R], single: false },
    on(o.top) && { k: "line", from: at(90), to: [c[0] + R + 1.3, c[1] + R], dashed: true, color: "muted" },
    dim(o.top, [c[0] + R + 1.1, g], [c[0] + R + 1.1, c[1] + R], 0, undefined, "right"),
    dim(o.axle, [c[0] - R - 0.9, g], [c[0] - R - 0.9, c[1]], 0, undefined, "left"),
    on(o.axle) && { k: "line", from: c, to: [c[0] - R - 1.1, c[1]], dashed: true, color: "muted" },
    dim(o.diameter, at(180), at(0), R + 0.7),
  ]);
}

/** Kreisausschnitt: Scheibenwischer (Radius = Wischerlänge, Bogen der Spitze mit Pfeil) bzw. Uhr (Zeiger, im Uhrzeigersinn) */
export interface FanOpts {
  r?: L; angle?: L;
  /** Bogen der Spitze (rot, mit Drehrichtung) */ arc?: L;
  clock?: boolean;
  /**
   * Winkel in Grad (0° = rechts, gegen den Uhrzeigersinn gezählt). Wischer: dreht von `from` nach `to` gegen den Uhrzeigersinn.
   * Uhr: Startzeiger bei `from` (Standard 90° = 12 Uhr), der Zeiger dreht im Uhrzeigersinn bis `to`.
   */
  from?: number; to?: number;
}
export function fan(o: FanOpts = {}): SketchContent {
  const R = 3.2;
  if (o.clock) {
    const c: Pt = [3.8, 3.8], from = o.from ?? 90, to = o.to ?? 30, hand = R * 0.92;
    const at = (d: number, r = R): Pt => [c[0] + r * Math.cos(deg(d)), c[1] + r * Math.sin(deg(d))];
    // im Uhrzeigersinn von `from` nach `to` = gegen den Uhrzeigersinn von `to` nach `from`
    return sketch(7.6, 7.6, [
      { k: "circle", center: c, r: R, fill: "muted" },
      ...Array.from({ length: 12 }, (_, i): SketchItem => ({ k: "line", from: at(i * 30, R * (i % 3 === 0 ? 0.8 : 0.88)), to: at(i * 30), thick: i % 3 === 0 })),
      { k: "sector", center: c, r: hand, from: to, to: from, fill: "accent", color: "accent" },
      { k: "line", from: c, to: at(from, hand), dashed: true, color: "muted" },
      { k: "line", from: c, to: at(to, hand), thick: true, label: txt(o.r) },
      { k: "arc", center: c, r: hand, from: to, to: from, thick: true, color: "coral", arrow: "start", label: txt(o.arc) },
      on(o.angle) && { k: "angle", at: c, a: at(to), b: at(from), label: txt(o.angle), r: 1.2 },
      { k: "mark", at: c },
    ]);
  }
  const from = o.from ?? 45, to = o.to ?? 115, c: Pt = [3.8, 1.1];
  const at = (d: number, r = R): Pt => [c[0] + r * Math.cos(deg(d)), c[1] + r * Math.sin(deg(d))];
  return sketch(7.6, c[1] + R + 0.6, [
    // Windschutzscheibe (Umriss, leicht blau), Unterkante als kräftige Linie
    { k: "poly", points: [[0.3, c[1] - 0.3], [7.3, c[1] - 0.3], [6.5, c[1] + R + 0.4], [1.1, c[1] + R + 0.4]], fill: "water", color: "muted" },
    { k: "line", from: [0.3, c[1] - 0.3], to: [7.3, c[1] - 0.3], thick: true },
    { k: "sector", center: c, r: R, from, to, fill: "muted", color: "muted", dashed: true },
    { k: "line", from: c, to: at(from), color: "muted" },
    { k: "line", from: c, to: at(to), thick: true, label: txt(o.r) },
    { k: "arc", center: c, r: R, from, to, thick: true, color: "coral", arrow: true, label: txt(o.arc) },
    on(o.angle) && { k: "angle", at: c, a: at(from), b: at(to), label: txt(o.angle), r: 1.2 },
    { k: "mark", at: c },
  ]);
}

// ---------------------------------------------------------------------------
// Schatten und Lichtstrahl

export interface ShadowOpts {
  object?: "tree" | "person" | "tower";
  /** Höhe des Gegenstands */ height?: L;
  /** Länge des Schattens */ shadow?: L;
  /** Sonnenwinkel (am Schattenende zwischen Boden und Strahl) */ angle?: L;
  /** Sonne und Lichtstrahl zeigen (Standard true) */ sun?: boolean;
  /** gezeichneter Sonnenwinkel in Grad (Standard: aus angle, wenn „36°“ o. ä., sonst 36) */ elevation?: number;
}
export function shadow(o: ShadowOpts = {}): SketchContent {
  const g = 0.5, hObj = 2.5, xo = 2.4, el = deg(o.elevation ?? measure(o.angle) ?? 36);
  const top: Pt = [xo, g + hObj];
  // Strahl über die höchste Stelle (auch beim Baum: Kronenspitze über dem Stamm) – sonst stimmt h : Schatten = tan(Winkel) nicht
  const E: Pt = [xo + hObj / Math.tan(el), g];
  // Sonne auf dem Strahl, ein Stück hinter dem Gegenstand
  const D = (E[0] - xo) / Math.cos(el) + 1.6, Sx: Pt = [E[0] - D * Math.cos(el), g + D * Math.sin(el)];
  return sketch(E[0] + 1.2, Sx[1] + 0.8, [
    { k: "ground", from: [0.2, g], to: [E[0] + 0.8, g] },
    { k: "line", from: [xo, g], to: E, thick: true, color: "muted" },
    { k: "icon", name: o.object ?? "tree", at: [xo, g], h: hObj },
    o.sun !== false && { k: "icon", name: "sun", at: [Sx[0] - 0.1, Sx[1] - 0.2], h: 1.1 },
    o.sun !== false && { k: "line", from: Sx, to: E, dashed: true, arrow: true, color: "coral" },
    on(o.angle) && { k: "angle", at: E, a: [xo, g], b: Sx, label: txt(o.angle), r: 1.3 },
    dim(o.height, [xo - 1.2, g], [xo - 1.2, top[1]], 0),
    on(o.height) && { k: "line", from: top, to: [xo - 1.4, top[1]], dashed: true, color: "muted" },
    dim(o.shadow, [xo, g], E, -0.75),
  ]);
}

// ---------------------------------------------------------------------------
// Kurs (Kompass)

export interface CourseOpts {
  /** Etappen: Richtung in Grad (0 = Norden, 90 = Osten, 135 = Südosten …), gezeichnete Länge, Beschriftung */ legs: { bearing: number; len: number; label?: L }[];
  /** Namen der Punkte (Start, …) – nicht S/W/N/O (Verwechslung mit Himmelsrichtungen) */ names?: (string | undefined)[];
  /** Winkel zwischen zwei Etappen im Punkt i beschriften (innen) */ angles?: { at: number; label?: L }[];
  /** Nordpfeil (Standard true) */ north?: boolean;
  /** Direktverbindung Start–Ziel gestrichelt mit Beschriftung */ direct?: L;
}
export function course(o: CourseOpts): SketchContent {
  const raw: Pt[] = [[0, 0]];
  for (const leg of o.legs) { const p = raw[raw.length - 1]; raw.push([p[0] + leg.len * Math.sin(deg(leg.bearing)), p[1] + leg.len * Math.cos(deg(leg.bearing))]); }
  const x0 = Math.min(...raw.map((p) => p[0])), y0 = Math.min(...raw.map((p) => p[1]));
  // seitlich Platz für Namen und Maße; oben und unten nur so viel, wie Namen und Nordpfeil brauchen (kein Leerraum)
  const m = 1.6, mb = 0.9;
  const pts = raw.map((p): Pt => [p[0] - x0 + m, p[1] - y0 + mb]);
  const W = Math.max(...pts.map((p) => p[0])) + m + 0.8, H = Math.max(Math.max(...pts.map((p) => p[1])) + 0.9, 2.4);
  const items: (SketchItem | false | undefined)[] = [];
  o.legs.forEach((leg, i) => items.push({ k: "line", from: pts[i], to: pts[i + 1], arrow: true, thick: true, label: txt(leg.label) }));
  if (on(o.direct)) items.push({ k: "line", from: pts[0], to: pts[pts.length - 1], dashed: true, color: "coral", label: txt(o.direct) });
  // Namen außen an den Knick (gegenüber den Nachbarpunkten), damit sie nicht in Winkel oder Strecken fallen
  const away = (i: number): "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw" => {
    let dx = 0, dy = 0;
    for (const j of [i - 1, i + 1]) { const q = pts[j]; if (!q) continue; const l = Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]) || 1; dx += (q[0] - pts[i][0]) / l; dy += (q[1] - pts[i][1]) / l; }
    const a = (Math.atan2(-dy, -dx) * 180) / Math.PI, k = ((Math.round(a / 45) % 8) + 8) % 8;
    return (["e", "ne", "n", "nw", "w", "sw", "s", "se"] as const)[k];
  };
  pts.forEach((p, i) => items.push({ k: "mark", at: p, label: o.names?.[i], place: away(i) }));
  for (const a of o.angles ?? []) items.push({ k: "angle", at: pts[a.at], a: pts[a.at - 1], b: pts[a.at + 1], label: txt(a.label), r: 1.5, color: "coral" });
  if (o.north !== false) items.push({ k: "north", at: [W - 0.9, H - 1.5], len: 1.2 });
  return sketch(W, H, items);
}

// ---------------------------------------------------------------------------
// Brüche als Kreis oder Streifen

export interface FractionOpts {
  shape?: "circle" | "bar";
  /** Zahl der gleichen Teile */ parts: number;
  /** gefärbte Teile in der Reihenfolge: Anzahl und Ton (Rest bleibt leer); gefärbte Teile sind zusätzlich schraffiert (auch ohne Farbe erkennbar) */ groups: { count: number; tone?: SketchTone }[];
}
export function fraction(o: FractionOpts): SketchContent {
  const items: SketchItem[] = [];
  const toneAt = (i: number): SketchTone | undefined => { let n = 0; for (const g of o.groups) { n += g.count; if (i < n) return g.tone ?? "accent"; } return undefined; };
  if (o.shape === "bar") {
    const w = 6 / o.parts;
    for (let i = 0; i < o.parts; i++) { const t = toneAt(i); items.push({ k: "rect", at: [0.5 + i * w, 0.5], w, h: 1.4, fill: t, hatch: t }); }
    return sketch(7, 2.4, items);
  }
  const s = 360 / o.parts, c: Pt = [2.4, 2.4];
  for (let i = 0; i < o.parts; i++) { const t = toneAt(i); items.push({ k: "sector", center: c, r: 2.1, from: 90 - (i + 1) * s, to: 90 - i * s, fill: t, hatch: t }); }
  return sketch(4.8, 4.8, items);
}

// ---------------------------------------------------------------------------
// Gefäße (Querschnitt) – auch als Kärtchen

export interface VesselCardOpts {
  fill?: number; labels?: { h?: string; d?: string }; w?: number; h?: number;
  /** Maß der Füllhöhe rechts (vom Boden bis zum Wasserspiegel), z. B. "h = ?" */ level?: L;
}
/** ein Gefäß im Querschnitt (Standard: ohne Maße und ohne Füllung) */
export function vesselCard(shape: VesselShape, o: VesselCardOpts = {}): SketchContent {
  const h = o.h ?? 4.4, w = o.w ?? 2.8, cx = (w + 1.2) / 2 + (o.labels?.h ? 0.5 : 0), fill = o.fill ?? 0;
  return sketch(w + 1.2 + (on(o.level) ? 1.3 : 0), h + 0.8, [
    { k: "vessel", at: [cx, 0.3], h, w, shape, fill: o.fill, labels: o.labels },
    on(o.level) && fill > 0 && dim(o.level, [cx + w / 2 + 0.45, 0.3], [cx + w / 2 + 0.45, 0.3 + fill * h], 0, "coral", "right"),
  ]);
}
/** mehrere Gefäße gleich groß – zum Einsetzen in choice.cards bzw. match.rightCards */
export const vesselCards = (shapes: VesselShape[], o: VesselCardOpts = {}): SketchContent[] => shapes.map((s) => vesselCard(s, o));

/** mehrere Gefäße nebeneinander in einem Bild (gleich groß), je mit Namen darunter – z. B. für den Lösungsweg */
export function vesselRow(shapes: VesselShape[], o: { fill?: number; names?: string[] } = {}): SketchContent {
  const w = 2.2, h = 3.4, gap = 0.9;
  return sketch(shapes.length * (w + gap) + 0.2, h + 0.6, shapes.map((shape, i): SketchItem => ({ k: "vessel", at: [0.1 + gap / 2 + w / 2 + i * (w + gap), 0.6], h, w, shape, fill: o.fill, label: o.names?.[i] })));
}

/** Füllgraph eines Gefäßes bei gleichmäßigem Zufluss: Punkte (t, h), beide 0…1 (aus dem Profil berechnet, Volumen ~ Kegelstümpfe) */
export function fillCurve(shape: VesselShape): Pt[] {
  const o = vesselOutline({ k: "vessel", at: [0, 0], h: 1, w: 2, shape });
  const prof = o.right.map((p): Pt => [p[1], Math.abs(p[0])]);
  const out: Pt[] = [[0, 0]];
  let V = 0;
  for (let i = 1; i < prof.length; i++) {
    const [u0, r0] = prof[i - 1], [u1, r1] = prof[i];
    if (u1 <= u0) continue;
    // fein unterteilen, damit auch Gefäße mit geraden Wänden (Trichter, Kegel) eine gekrümmte Kurve bekommen
    const n = Math.max(1, Math.ceil((u1 - u0) * 40));
    for (let j = 1; j <= n; j++) {
      const ua = u0 + ((u1 - u0) * (j - 1)) / n, ub = u0 + ((u1 - u0) * j) / n;
      const ra = r0 + ((r1 - r0) * (j - 1)) / n, rb = r0 + ((r1 - r0) * j) / n;
      V += ((ra * ra + ra * rb + rb * rb) / 3) * (ub - ua);
      out.push([V, ub]);
    }
  }
  return out.map(([v, u]) => [v / V, u]);
}
/** Füllgraphen (Füllhöhe h über der Zeit t) für mehrere Gefäße in einem Bild, je Feld mit Namen (z. B. A–D), zwei je Zeile */
export function fillGraphs(shapes: VesselShape[], names: string[] = shapes.map((_, i) => String.fromCharCode(65 + i))): SketchContent {
  const cols = 2, rows = Math.ceil(shapes.length / cols), pw = 5, ph = 4.4, side = 3;
  const items: SketchItem[] = [];
  shapes.forEach((shape, i) => {
    const ox = 0.9 + (i % cols) * pw, oy = 0.6 + (rows - 1 - Math.floor(i / cols)) * ph;
    items.push(
      { k: "axes", at: [ox, oy], x: side + 0.6, y: side + 0.5, xLabel: "t", yLabel: "h" },
      { k: "curve", through: fillCurve(shape).map(([t, h]): Pt => [ox + t * side, oy + h * side]), thick: true, color: "accent" },
      { k: "text", at: [ox + side + 0.6, oy + side + 0.7], text: names[i] ?? "", place: "w", bold: true },
    );
  });
  return sketch(cols * pw, rows * ph + 0.2, items);
}

// ---------------------------------------------------------------------------
// Feder, Kerze, Becken

export interface SpringOpts {
  weights?: number; /** Gesamtlänge der Feder mit Gewichten */ length?: L;
  /** Zuwachs je Gewichtsstück: zwischen dem Federende mit einem Stück weniger (gestrichelt) und dem jetzigen Federende */ step?: L; rest?: L;
  /** Hinweis „Anzahl nur beispielhaft“ (die Tabelle hat mehr Stücke als das Bild) */ sample?: boolean;
}
/** Feder an einem Haken mit gestapelten Gewichtsstücken */
export function springLoad(o: SpringOpts = {}): SketchContent {
  const n = o.weights ?? 2, topY = 6.6, per = 0.7, len = 2.2 + n * per, x = 3, end = topY - 0.4 - len;
  const items: (SketchItem | false)[] = [
    { k: "ground", from: [1.6, topY], to: [4.4, topY], side: "above" },
    { k: "line", from: [x, topY], to: [x, topY - 0.4] },
    { k: "spring", from: [x, topY - 0.4], to: [x, end] },
  ];
  for (let i = 0; i < n; i++) items.push({ k: "icon", name: "weight", at: [x, end - 0.8 - i * 0.95], h: 0.85 });
  // Längenmaß mit Abstand rechts neben der Feder (die Beschriftung berührt die Windungen nicht)
  items.push(dim(o.length, [x + 1.6, topY - 0.4], [x + 1.6, end - 0.05], 0, undefined, "left"));
  if (on(o.step)) items.push(
    { k: "line", from: [x - 1.5, end + per], to: [x - 0.3, end + per], dashed: true, color: "muted" },
    { k: "line", from: [x - 1.5, end], to: [x - 0.3, end], dashed: true, color: "muted" },
    dim(o.step, [x - 1.3, end + per], [x - 1.3, end], 0, "coral", "left"),
  );
  items.push(dim(o.rest, [x + 2.4, topY - 0.4], [x + 2.4, topY - 0.4 - 2.4], 0, "muted"));
  if (o.sample) items.push({ k: "text", at: [x, end - 0.8 - (n - 1) * 0.95 - 0.2], text: "Anzahl nur beispielhaft", place: "s", color: "muted" });
  return sketch(6.4, topY + 0.35, items);
}

export interface CandleOpts {
  height?: L;
  /** Abbrand (z. B. "2,5 cm pro Stunde"): Maß am oberen Ende, das Stück darüber gestrichelt; maßstäblich, wenn height und burn Zahlen sind */ burn?: L;
  /** Anteil des Abbrands an der Kerzenhöhe (Standard: aus burn/height, sonst 0,125) */ burnShare?: number;
  /** Zeitpfeil darunter (ohne Zahlen) */ time?: boolean;
}
/** Kerze mit Höhenmaß und Abbrand */
export function candle(o: CandleOpts = {}): SketchContent {
  const g = 0.6, H = 4.6, body = 0.8 * H, x = 2.4, topY = g + body, wHalf = 0.12 * H;
  const share = o.burnShare ?? (() => { const a = measure(o.height), b = measure(o.burn); return a && b ? b / a : 0.125; })();
  const cut = topY - share * body;
  return sketch(6.4, g + H + 0.3, [
    { k: "ground", from: [0.4, g], to: [6, g] },
    { k: "icon", name: "candle", at: [x, g], h: H },
    dim(o.height, [x - wHalf - 0.6, g], [x - wHalf - 0.6, topY], 0, undefined, "left"),
    // Abbrand: Hilfslinien grau, Maßpfeil in Tinte (Orange ist Graph 2 vorbehalten)
    on(o.burn) && { k: "line", from: [x - wHalf, cut], to: [x + wHalf + 0.9, cut], dashed: true, color: "muted" },
    on(o.burn) && { k: "line", from: [x + wHalf, topY], to: [x + wHalf + 0.9, topY], color: "muted" },
    dim(o.burn, [x + wHalf + 0.7, topY], [x + wHalf + 0.7, cut], 0, undefined, "left"),
    o.time && { k: "axes", at: [4.4, 0.2], x: 1.6, y: 0, xLabel: "Zeit" },
  ]);
}

export interface TankOpts {
  /** Zulauf (oben) und Ablauf (unten rechts) als Pfeile mit Beschriftung */ inflow?: L; outflow?: L;
  /** Füllstand 0…1 (Zeichnung) */ level?: number;
  /** Füllstandsmaß h am Wasserspiegel */ levelLabel?: L;
  /** Grenze (gestrichelte Linie) mit Beschriftung */ limit?: L;
  /** Höhe der Grenze 0…1 */ limitAt?: number;
}
/** Becken im Querschnitt (Klärbecken, Auffangbecken) */
export function tank(o: TankOpts = {}): SketchContent {
  // ohne Ablauf-Beschriftung (unter dem Becken) kaum Rand unten, ohne Zulauf-Pfeil kaum Rand oben –
  // sonst leere Streifen über und unter der Skizze
  const x0 = 2.2, x1 = 7, y0 = on(o.outflow) ? 0.8 : 0.2, H = 3.8, lv = (o.level ?? 0.55) * H;
  const lim = (o.limitAt ?? 0.88) * H;
  return sketch(9, on(o.inflow) ? 6.4 : y0 + H + 0.25, [
    { k: "rect", at: [x0, y0], w: x1 - x0, h: lv, fill: "water", color: "muted" },
    { k: "poly", points: [[x0, y0 + H], [x0, y0], [x1, y0], [x1, y0 + H]], open: true, thick: undefined } as SketchItem,
    on(o.limit) && { k: "line", from: [x0 - 0.5, y0 + lim], to: [x1 + 0.5, y0 + lim], dashed: true, color: "coral", label: txt(o.limit) },
    dim(o.levelLabel, [x1 + 0.9, y0], [x1 + 0.9, y0 + lv], 0),
    on(o.inflow) && { k: "line", from: [4.6, 6.1], to: [4.6, y0 + lv + 0.15], arrow: true, color: "accent", thick: true, label: txt(o.inflow) },
    // Ablauf: Beschriftung unter dem Pfeil, außerhalb des Beckens
    on(o.outflow) && { k: "line", from: [x1, y0 + 0.5], to: [x1 + 1.5, y0 + 0.5], arrow: true, color: "coral", thick: true },
    on(o.outflow) && { k: "text", at: [x1 + 0.2, y0 - 0.05], text: txt(o.outflow) ?? "", place: "se", color: "coral" },
  ]);
}

// ---------------------------------------------------------------------------
// Null-Linie: Meeresspiegel

export interface SeaOpts {
  /** Beschriftung der Null-Linie (z. B. "Meeresspiegel") */ zero?: L;
  /** Dinge über der Linie (Piktogramm + Name) und darunter */ above?: { icon: SketchIconName; label?: string; height?: number }[];
  below?: { icon: SketchIconName; label?: string; height?: number }[];
}
/** Piktogramme über und unter einer Null-Linie (nicht maßstäblich) – für Höhen und Tiefen mit Zahlen besser relief() */
export function seaLevel(o: SeaOpts): SketchContent {
  const above = o.above ?? [], below = o.below ?? [], n = Math.max(above.length, below.length, 1), W = 2.6 * n + 1.6, y = 3.1;
  const items: (SketchItem | false)[] = [{ k: "level", y, water: true, label: txt(o.zero) }];
  above.forEach((a, i) => items.push({ k: "icon", name: a.icon, at: [1.6 + i * 2.6, y + (a.icon === "bird" ? 1.4 : 0.05)], h: a.height ?? (a.icon === "mountain" ? 2.4 : a.icon === "bird" ? 0.6 : 1.3), label: a.label }));
  below.forEach((b, i) => items.push({ k: "icon", name: b.icon, at: [1.6 + i * 2.6, y - 1.9], h: b.height ?? 1.1, label: b.label }));
  return sketch(W, 6.2, items);
}

/** Gebirge und Meeresgraben im Schnitt, maßstäblich zueinander: Gipfel über, Grabensohle unter dem Meeresspiegel */
export interface ReliefOpts {
  /** Beschriftung des Meeresspiegels (Null-Linie) */ zero?: L;
  /** Gipfel: Name, Höhe (Zahl, für den Maßstab) und Maß-Beschriftung */ peak: { name?: string; value: number; label?: L };
  /** tiefste Stelle unter dem Meeresspiegel: Name, Tiefe (positive Zahl) und Maß-Beschriftung */ deep: { name?: string; value: number; label?: L };
  /** Abstand Gipfel – tiefste Stelle als Maß ganz rechts (z. B. "?") */ gap?: L;
}
export function relief(o: ReliefOpts): SketchContent {
  // Höhe und Tiefe maßstäblich zueinander, aber jede Seite mindestens 1,6 Einheiten (sonst laufen die Maßpfeile zusammen)
  const k = 5.4 / (o.peak.value + o.deep.value), bottom = 0.4, MIN = 1.8;
  let dp = o.peak.value * k, dd = o.deep.value * k;
  if (dp < MIN) { dd -= MIN - dp; dp = MIN; }
  if (dd < MIN) { dp -= MIN - dd; dd = MIN; }
  const zeroY = bottom + dd, peakY = zeroY + dp;
  const coast = 4.4, xp = 2.2, xd = 7, depth = zeroY - bottom;
  // das Land beginnt links auf Höhe des Meeresspiegels (nicht abgeschnitten in der Luft)
  // flaches Ufer links, dann steiler Hang: der Höhenpfeil links (x = 0,7) steht frei neben dem Berg, nicht dicht am Hang
  const land: Pt[] = [[0.3, zeroY], [1.05, zeroY], [1.6, zeroY + (peakY - zeroY) * 0.5], [xp, peakY], [3.1, zeroY + (peakY - zeroY) * 0.5], [coast, zeroY]];
  const bed: Pt[] = [[coast, zeroY], [5.2, zeroY - depth * 0.25], [6.3, zeroY - depth * 0.35], [xd, bottom], [7.6, zeroY - depth * 0.4], [9.6, zeroY - depth * 0.3]];
  const floor = bottom - 0.7, right = 9.6, xDeep = right + 0.6, xGap = right + 5;
  return sketch((on(o.gap) ? xGap : xDeep + 1.6) + 0.6, peakY + 0.9, [
    { k: "poly", points: [...bed, [right, zeroY]], fill: "water", color: undefined },
    { k: "poly", points: [[0.3, floor], ...land, ...bed.slice(1), [right, floor]], hatch: "muted", fill: "muted", color: undefined },
    { k: "line", from: [0.3, zeroY], to: [xDeep + 0.2, zeroY], dashed: true, color: "muted" },
    on(o.zero) && { k: "text", at: [xDeep + 0.2, zeroY + 0.1], text: txt(o.zero) ?? "", place: "nw", color: "muted" },
    // Name knapp über der gestrichelten Gipfellinie (nicht auf ihr)
    { k: "mark", at: [xp, peakY], label: o.peak.name, place: "ne" },
    // Name der tiefsten Stelle unter dem Schnitt (darüber und daneben laufen Meeresboden und Schraffur)
    { k: "mark", at: [xd, bottom] },
    o.deep.name !== undefined && { k: "text", at: [xd, floor - 0.3], text: o.deep.name, place: "s" },
    // Höhe links vom Gipfel, Tiefe und Abstand rechts außerhalb des Bilds (Hilfslinien gestrichelt)
    dim(o.peak.label, [xp - 1.5, zeroY], [xp - 1.5, peakY], 0, undefined, "left"),
    on(o.peak.label) && { k: "line", from: [xp, peakY], to: [xp - 1.7, peakY], dashed: true, color: "muted" },
    { k: "line", from: [xd, bottom], to: [on(o.gap) ? xGap + 0.2 : xDeep + 0.2, bottom], dashed: true, color: "muted" },
    dim(o.deep.label, [xDeep, zeroY], [xDeep, bottom], 0, undefined, "left"),
    on(o.gap) && { k: "line", from: [xp, peakY], to: [xGap + 0.2, peakY], dashed: true, color: "muted" },
    dim(o.gap, [xGap, bottom], [xGap, peakY], 0, "coral", "right"),
    // die Breiten sind frei gezeichnet (und kleine Höhen notfalls vergrößert)
    { k: "text", at: [(on(o.gap) ? xGap : xDeep + 1.6) + 0.6, peakY + 0.4], text: "nicht maßstäblich", place: "nw", color: "muted" },
  ]);
}

/** Thermometer-Skala mit markierter Null; Punkte darüber/darunter (Höhe at: −1 … 1, 0 = Null) – Stufe „Frost und Wärme“ */
export interface ThermoOpts { zero?: L; marks?: { at: number; label?: string }[]; unit?: string }
export function thermometer(o: ThermoOpts = {}): SketchContent {
  const zeroY = 3.4, step = 1.3, x = 1.8;
  const items: (SketchItem | false)[] = [
    { k: "rect", at: [x - 0.25, 0.9], w: 0.5, h: 5, fill: "ink" },
    { k: "circle", center: [x, 0.7], r: 0.5, fill: "coral" },
    { k: "rect", at: [x - 0.1, 0.9], w: 0.2, h: zeroY - 0.9 - 0.2, fill: "coral", color: "coral" },
  ];
  for (let i = -2; i <= 2; i++) items.push({ k: "line", from: [x - 0.25, zeroY + i * step * 0.5 * 1.0], to: [x - (i === 0 ? 0.75 : 0.5), zeroY + i * step * 0.5], color: i === 0 ? undefined : "muted" });
  if (on(o.zero)) items.push({ k: "line", from: [x - 0.75, zeroY], to: [x + 3.4, zeroY], dashed: true, color: "muted" }, { k: "text", at: [x - 0.9, zeroY], text: txt(o.zero) ?? "0", place: "w", bold: true });
  (o.marks ?? []).forEach((m, i) => {
    const y = zeroY + m.at * step, mx = x + 0.9 + (i % 2) * 1.4;
    items.push({ k: "line", from: [x + 0.25, y], to: [mx, y], dashed: true, color: "muted" }, { k: "mark", at: [mx, y], label: m.label, place: "e" });
  });
  return sketch(6, 6.4, items);
}

// ---------------------------------------------------------------------------
// Plan mit Planquadraten, Wegskizze, Rechenbaum

export interface PlanOpts {
  cols: number; rows: number;
  /** Gegenstände auf dem Plan: Feld [Spalte, Zeile] (ab 1, Zeile 1 oben), Piktogramm oder Name */ objects?: { cell: [number, number]; icon?: SketchIconName; label?: string }[];
  /** Spalten mit Buchstaben, Zeilen mit Zahlen beschriften (Standard true) */ headers?: boolean;
}
export function planGrid(o: PlanOpts): SketchContent {
  const s = 1.3, x0 = 1, y0 = 0.6, W = x0 + o.cols * s + 0.6, H = y0 + o.rows * s + 1;
  const items: SketchItem[] = [{ k: "rect", at: [x0, y0], w: o.cols * s, h: o.rows * s, fill: "ink" }];
  for (let i = 1; i < o.cols; i++) items.push({ k: "line", from: [x0 + i * s, y0], to: [x0 + i * s, y0 + o.rows * s], color: "muted" });
  for (let j = 1; j < o.rows; j++) items.push({ k: "line", from: [x0, y0 + j * s], to: [x0 + o.cols * s, y0 + j * s], color: "muted" });
  if (o.headers !== false) {
    for (let i = 0; i < o.cols; i++) items.push({ k: "text", at: [x0 + (i + 0.5) * s, y0 + o.rows * s + 0.5], text: String.fromCharCode(65 + i), bold: true });
    for (let j = 0; j < o.rows; j++) items.push({ k: "text", at: [x0 - 0.5, y0 + (o.rows - j - 0.5) * s], text: String(j + 1), bold: true });
  }
  for (const ob of o.objects ?? []) {
    const cx = x0 + (ob.cell[0] - 0.5) * s, cy = y0 + (o.rows - ob.cell[1] + 0.5) * s;
    if (ob.icon) items.push({ k: "icon", name: ob.icon, at: [cx, cy - 0.5], h: ob.icon === "car" ? 0.55 : 0.95, ...(ob.icon === "car" ? { w: 1 } : {}) });
    else items.push({ k: "mark", at: [cx, cy], label: ob.label });
  }
  return sketch(W, H, items);
}

export interface RouteOpts {
  /** Orte von links nach rechts (Namen) */ stops: (string | undefined)[];
  /** Beschriftung der Teilstrecken (zwischen je zwei Orten) */ legs?: L[];
  /** echte Längen der Teilstrecken (z. B. cm auf der Karte) – dann maßstäblich; Standard: aus den Zahlen in legs, sonst gleich lang */ lens?: number[];
  /** Maßstabsleiste: Länge (mit lens/Zahlen in legs: in derselben Einheit, sonst Skizzen-Einheiten) und Beschriftung, z. B. "1 cm ≙ 400 m" */ scale?: { len: number; label?: string };
}
export function route(o: RouteOpts): SketchContent {
  const n = o.stops.length;
  const real = o.lens ?? (o.legs && o.legs.every((l) => measure(l) !== undefined) ? o.legs.map((l) => measure(l)!) : undefined);
  const k = real ? 7.5 / real.reduce((a, b) => a + b, 0) : 1;
  const lens = real ? real.map((r) => r * k) : Array.from({ length: n - 1 }, () => 3.35);
  // Strecken abwechselnd um ±26° geneigt
  const pts: Pt[] = [[1.2, 2.4]];
  lens.forEach((len, i) => { const p = pts[i], a = deg(i % 2 === 0 ? 26 : -26); pts.push([p[0] + len * Math.cos(a), p[1] + len * Math.sin(a)]); });
  const W = Math.max(...pts.map((p) => p[0])) + 1.4, H = Math.max(...pts.map((p) => p[1])) + 1;
  const items: (SketchItem | false | undefined)[] = [];
  pts.slice(0, -1).forEach((p, i) => items.push({ k: "line", from: p, to: pts[i + 1], thick: true, color: "coral", label: txt(o.legs?.[i]), side: i % 2 === 0 ? "left" : "right" }));
  pts.forEach((p, i) => items.push({ k: "mark", at: p, label: o.stops[i], place: i % 2 ? "n" : "s" }));
  if (o.scale) {
    const len = o.scale.len * k, sy = 0.4;
    items.push({ k: "line", from: [W - 1.2 - len, sy], to: [W - 1.2, sy], thick: true }, { k: "line", from: [W - 1.2 - len, sy - 0.2], to: [W - 1.2 - len, sy + 0.2] }, { k: "line", from: [W - 1.2, sy - 0.2], to: [W - 1.2, sy + 0.2] });
    if (o.scale.label) items.push({ k: "text", at: [W - 1.4 - len, sy], text: o.scale.label, place: "w" });
  }
  return sketch(W, H, items);
}

/** Rechenbaum von oben nach unten: leere Kästchen (label fehlt) oder beschriftete; kids = zwei Kinder */
export interface CalcNode { label?: string; kids?: [CalcNode, CalcNode] }
export function calcTree(root: CalcNode): SketchContent {
  const depth = (n: CalcNode): number => 1 + (n.kids ? Math.max(depth(n.kids[0]), depth(n.kids[1])) : 0);
  const leaves = (n: CalcNode): number => (n.kids ? leaves(n.kids[0]) + leaves(n.kids[1]) : 1);
  const items: SketchItem[] = [];
  const D = depth(root), bw = 1.9, bh = 0.9, gx = 0.4, gy = 1.0;
  const W = leaves(root) * (bw + gx) + 0.4, H = D * (bh + gy) + 0.2;
  let leaf = 0;
  const place = (n: CalcNode, level: number): number => {
    const y = H - 0.2 - (level + 1) * bh - level * gy;
    let cx: number;
    if (n.kids) {
      const a = place(n.kids[0], level + 1), b = place(n.kids[1], level + 1);
      cx = (a + b) / 2;
      items.push({ k: "line", from: [cx, y], to: [a, y - gy], color: "muted" }, { k: "line", from: [cx, y], to: [b, y - gy], color: "muted" });
    } else cx = 0.2 + leaf++ * (bw + gx) + bw / 2 + gx / 2;
    items.push({ k: "rect", at: [cx - bw / 2, y], w: bw, h: bh, fill: "ink", label: n.label });
    return cx;
  };
  place(root, 0);
  return sketch(W, H, items);
}

// ---------------------------------------------------------------------------
// Maßstab: Plan (bzw. Bild/Modell) und Wirklichkeit nebeneinander

export interface ScaleSideOpts {
  /** Überschrift über dem Kasten, z. B. „auf dem Plan“ */ title: string;
  /** Maß unter dem Kasten, z. B. „6 cm“ oder „?“ */ label: string;
  /** Name im Kasten, z. B. „Garage“ */ name?: string;
}
export interface ScaleCompareOpts {
  /** links: Plan, Bild oder Modell */ left: ScaleSideOpts;
  /** rechts: Wirklichkeit */ right: ScaleSideOpts;
  /** Rechenzeichen am Pfeil, z. B. „· 100“ oder „: 100“ */ op: string;
  /** Pfeilrichtung: von links nach rechts (Plan → Wirklichkeit) oder umgekehrt */ arrow: "right" | "left";
  /** welcher Kasten groß ist: Wirklichkeit (Verkleinerung, Standard) oder das Bild (Vergrößerung) */ big?: "left" | "right";
  /** Bild statt der Rechtecke: in beiden Kästen dasselbe Bild, groß und klein */ pic?: ScalePicName;
  /** was gemessen wird: Länge/Breite (waagerechte Maßlinie darunter, Standard) oder Höhe (senkrecht daneben) */ measure?: "w" | "h";
}
/**
 * Zwei Rechtecke nebeneinander – das kleine (Plan) und das große (Wirklichkeit), je mit Maßlinie, dazwischen ein Pfeil mit
 * der Rechnung („· 100“). Nicht maßstäblich (das Verhältnis ist nur angedeutet), deshalb mit Hinweis im Bild.
 */
export function scaleCompare(o: ScaleCompareOpts): SketchContent {
  const bigLeft = o.big === "left";
  const tall = o.measure === "h";
  // Bild: Kasten in der Form des Objekts (längere Seite groß 3,6 / klein 1,5), damit die Maßlinie genau darüber reicht
  const picBox = (side: number) => { const a = SCALE_PIC_ASPECT[o.pic!]; return a >= 1 ? { w: side, h: side / a } : { w: side * a, h: side }; };
  const small = o.pic ? picBox(1.5) : tall ? { w: 1.3, h: 2.2 } : { w: 2.2, h: 1.3 }, large = o.pic ? picBox(3.6) : tall ? { w: 3, h: 5 } : { w: 5, h: 3 };
  const L = bigLeft ? large : small, R = bigLeft ? small : large;
  // senkrechte Maßlinien stehen außen (links vom linken, rechts vom rechten Kasten) – dafür seitlich Platz
  const y0 = tall ? 1.1 : o.pic ? 2.2 : 1.9, gap = 3, x0 = tall ? 1.6 : 0.5;
  const lx = x0, rx = x0 + L.w + gap;
  const W = rx + R.w + (tall ? 1.6 : 0.5), H = y0 + Math.max(L.h, R.h) + 1;
  const midY = y0 + Math.min(L.h, R.h) / 2;
  const box = (x: number, s: { w: number; h: number }, side: ScaleSideOpts, tone: "accent" | "muted"): (SketchItem | false)[] => [
    o.pic ? { k: "pic", name: o.pic, at: [x, y0], w: s.w, h: s.h } : { k: "rect", at: [x, y0], w: s.w, h: s.h, fill: tone === "accent" ? "accent" : "muted", label: side.name },
    { k: "text", at: [x + s.w / 2, y0 + s.h + 0.15], text: side.title, place: "n", bold: true },
    tall
      ? (x === lx
        ? { k: "dim", from: [x, y0], to: [x, y0 + s.h], offset: 0.45, side: "left", label: side.label, color: side.label === "?" ? "coral" : undefined }
        : { k: "dim", from: [x + s.w, y0], to: [x + s.w, y0 + s.h], offset: -0.45, side: "right", label: side.label, color: side.label === "?" ? "coral" : undefined })
      : { k: "dim", from: [x, y0], to: [x + s.w, y0], offset: o.pic ? -0.8 : -0.45, side: "right", label: side.label, color: side.label === "?" ? "coral" : undefined },
  ];
  const from: Pt = [lx + L.w + 0.35, midY], to: Pt = [rx - 0.35, midY];
  return sketch(W, H, [
    ...box(lx, L, o.left, "accent"),
    ...box(rx, R, o.right, "muted"),
    { k: "line", from: o.arrow === "right" ? from : to, to: o.arrow === "right" ? to : from, arrow: true, thick: true, label: o.op },
    { k: "text", at: [W / 2, 0.15], text: "Skizze, nicht maßstäblich", place: "n", color: "muted" },
  ]);
}
