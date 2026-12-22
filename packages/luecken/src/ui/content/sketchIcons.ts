// Piktogramme der Sachskizze (reine Daten, ohne React): Formen in Einheiten der Höhe – x von der Mitte aus, y von unten nach
// oben, Höhe 1. Gezeichnet in sketch.tsx (Strichstärke bleibt in Pixeln, die Formen wachsen mit h).
import type { SketchIconName } from "../../content/types";

export type IconTone = "soft" | "ink" | "accent" | "coral" | "water" | "muted" | "leaf" | "none" | "signred" | "signink";
export type IconShape =
  /** Linienzug bzw. Vieleck; bold = kräftiger Strich */
  | { t: "poly"; pts: [number, number][]; closed?: boolean; fill?: IconTone; bold?: boolean }
  | { t: "circle"; c: [number, number]; r: number; fill?: IconTone; bold?: boolean };

export interface IconDef {
  /** Breite : Höhe */
  aspect: number;
  shapes: IconShape[];
  /** Platz für einen Text im Bild (Schild): Mitte und Schriftgröße in Einheiten der Höhe */
  text?: { at: [number, number]; size: number };
}

/** Punkte um c drehen (Grad, gegen den Uhrzeigersinn) */
function rot(pts: [number, number][], deg: number, c: [number, number]): [number, number][] {
  const a = (deg * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a);
  return pts.map(([x, y]) => [c[0] + (x - c[0]) * cs - (y - c[1]) * sn, c[1] + (x - c[0]) * sn + (y - c[1]) * cs]);
}

export const ICONS: Record<SketchIconName, IconDef> = {
  person: {
    aspect: 0.4,
    shapes: [
      { t: "poly", pts: [[0, 0.8], [0, 0.45]], bold: true },
      { t: "poly", pts: [[-0.16, 0.6], [0, 0.74], [0.16, 0.6]], bold: true },
      { t: "poly", pts: [[-0.13, 0], [0, 0.45], [0.13, 0]], bold: true },
      { t: "circle", c: [0, 0.9], r: 0.09, fill: "soft", bold: true },
    ],
  },
  tree: {
    aspect: 0.7,
    shapes: [
      { t: "poly", pts: [[-0.05, 0], [0.05, 0], [0.05, 0.38], [-0.05, 0.38]], closed: true, fill: "muted" },
      { t: "circle", c: [0, 0.68], r: 0.3, fill: "leaf" },
    ],
  },
  car: {
    aspect: 2,
    shapes: [
      { t: "poly", pts: [[-0.95, 0.17], [0.95, 0.17], [0.95, 0.46], [0.5, 0.52], [0.3, 0.88], [-0.42, 0.88], [-0.62, 0.52], [-0.95, 0.46]], closed: true, fill: "soft" },
      { t: "poly", pts: [[-0.34, 0.54], [-0.34, 0.8], [0.22, 0.8], [0.38, 0.54]], closed: true, fill: "none" },
      { t: "circle", c: [-0.55, 0.17], r: 0.17, fill: "ink" },
      { t: "circle", c: [0.55, 0.17], r: 0.17, fill: "ink" },
    ],
  },
  boat: {
    aspect: 1.5,
    shapes: [
      { t: "poly", pts: [[-0.72, 0.22], [0.72, 0.22], [0.5, 0], [-0.5, 0]], closed: true, fill: "soft" },
      { t: "poly", pts: [[0, 0.22], [0, 1]], bold: true },
      { t: "poly", pts: [[0.06, 0.96], [0.06, 0.34], [0.55, 0.34]], closed: true, fill: "accent" },
      { t: "poly", pts: [[-0.06, 0.88], [-0.06, 0.34], [-0.42, 0.34]], closed: true, fill: "soft" },
    ],
  },
  sun: {
    aspect: 1,
    shapes: [
      { t: "circle", c: [0, 0.5], r: 0.2, fill: "coral" },
      ...Array.from({ length: 8 }, (_, i): IconShape => {
        const a = (i * Math.PI) / 4;
        return { t: "poly", pts: [[Math.cos(a) * 0.3, 0.5 + Math.sin(a) * 0.3], [Math.cos(a) * 0.46, 0.5 + Math.sin(a) * 0.46]], bold: true };
      }),
    ],
  },
  bird: {
    aspect: 1.6,
    shapes: [{ t: "poly", pts: [[-0.8, 0.4], [-0.55, 0.78], [-0.3, 0.9], [-0.1, 0.62], [0, 0.44], [0.1, 0.62], [0.3, 0.9], [0.55, 0.78], [0.8, 0.4]], bold: true }],
  },
  flag: {
    aspect: 0.6,
    shapes: [
      { t: "poly", pts: [[-0.2, 0], [-0.2, 1]], bold: true },
      { t: "poly", pts: [[-0.2, 1], [0.32, 0.86], [-0.2, 0.72]], closed: true, fill: "coral" },
    ],
  },
  wreck: {
    aspect: 1.5,
    shapes: [
      // gekippter Rumpf, abgebrochener Mast, Luftblasen
      { t: "poly", pts: rot([[-0.7, 0.2], [0.7, 0.2], [0.48, 0], [-0.48, 0]], -22, [0, 0.1]).map(([x, y]): [number, number] => [x, y + 0.1]), closed: true, fill: "muted" },
      { t: "poly", pts: [[0.0, 0.22], [0.2, 0.62], [0.16, 0.7]], bold: true },
      { t: "poly", pts: [[0.16, 0.7], [0.3, 0.6], [0.34, 0.74]], closed: true, fill: "soft" },
      { t: "circle", c: [-0.45, 0.62], r: 0.04, fill: "none" },
      { t: "circle", c: [-0.38, 0.78], r: 0.055, fill: "none" },
      { t: "circle", c: [-0.5, 0.9], r: 0.035, fill: "none" },
    ],
  },
  candle: {
    aspect: 0.3,
    shapes: [
      { t: "poly", pts: [[-0.12, 0], [0.12, 0], [0.12, 0.8], [-0.12, 0.8]], closed: true, fill: "soft" },
      { t: "poly", pts: [[0, 0.8], [0, 0.87]] },
      // Flamme als Tropfen: Spitze oben, runder Bauch unten
      { t: "poly", pts: [[0, 1.0], [0.045, 0.926], [0.05, 0.91], [0.049, 0.893], [0.042, 0.878], [0.031, 0.866], [0.016, 0.858], [0.0, 0.855], [-0.016, 0.858], [-0.031, 0.866], [-0.042, 0.878], [-0.049, 0.893], [-0.05, 0.91], [-0.045, 0.926]], closed: true, fill: "coral" },
    ],
  },
  weight: {
    aspect: 0.7,
    shapes: [
      { t: "poly", pts: [[-0.3, 0], [0.3, 0], [0.22, 0.58], [-0.22, 0.58]], closed: true, fill: "muted" },
      { t: "poly", pts: [[0, 0.58], [0, 0.7]], bold: true },
      { t: "circle", c: [0, 0.82], r: 0.12, fill: "none" },
    ],
  },
  sign: {
    // Gefahrzeichen „Steigung“: weißes Dreieck mit rotem Rand, schwarzer Keil, Prozentangabe – auch im Dunkelmodus wie ein echtes Schild
    aspect: 0.62,
    shapes: [
      { t: "poly", pts: [[-0.018, 0], [0.018, 0], [0.018, 0.5], [-0.018, 0.5]], closed: true, fill: "muted" },
      { t: "poly", pts: [[-0.31, 0.5], [0.31, 0.5], [0, 1]], closed: true, fill: "signred" },
      { t: "poly", pts: [[-0.17, 0.555], [0.17, 0.555], [0.17, 0.625]], closed: true, fill: "signink" },
    ],
    // Text unter der Dreiecksmitte, wo das Dreieck breit genug ist („7 %“ ≈ 0,24 h breit, Dreieck dort ≈ 0,3 h)
    text: { at: [0, 0.7], size: 0.12 },
  },
  ball: {
    aspect: 1,
    shapes: [
      { t: "circle", c: [0, 0.5], r: 0.5, fill: "coral" },
      { t: "poly", pts: [[-0.5, 0.5], [-0.3, 0.64], [0, 0.7], [0.3, 0.64], [0.5, 0.5]] },
    ],
  },
  // Kiesel: unregelmäßig, ohne Ballnaht (fallender Stein)
  stone: {
    aspect: 1.25,
    shapes: [
      { t: "poly", pts: [[-0.6, 0.3], [-0.42, 0.78], [-0.05, 0.98], [0.38, 0.88], [0.62, 0.5], [0.5, 0.12], [0.08, 0], [-0.38, 0.05]], closed: true, fill: "muted", bold: true },
    ],
  },
  mountain: {
    aspect: 1.2,
    shapes: [
      { t: "poly", pts: [[-0.6, 0], [-0.12, 0.8], [0.05, 0.92], [0.6, 0]], closed: true, fill: "muted" },
      { t: "poly", pts: [[-0.17, 0.72], [-0.12, 0.8], [0.05, 0.92], [0.17, 0.74], [0.06, 0.7], [-0.04, 0.76]], closed: true, fill: "soft" },
    ],
  },
  tower: {
    aspect: 0.5,
    shapes: [
      { t: "poly", pts: [[-0.17, 0], [0.17, 0], [0.11, 0.74], [-0.11, 0.74]], closed: true, fill: "soft" },
      { t: "poly", pts: [[-0.15, 0.74], [0.15, 0.74], [0.15, 0.88], [-0.15, 0.88]], closed: true, fill: "none" },
      { t: "poly", pts: [[-0.18, 0.88], [0.18, 0.88], [0, 1]], closed: true, fill: "coral" },
    ],
  },
};
