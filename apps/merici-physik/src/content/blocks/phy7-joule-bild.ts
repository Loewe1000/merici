// Bilder zu den Energiemengen aus dem Alltag (Physik 7, Abschnitt 1.6 Joule): je Eintrag aus ENERGIEWERTE eine schlichte Sachskizze
// ohne Zahlen und ohne Maß für die Energie, damit sie die gesuchte Menge nie verrät. Als Kärtchen (choice.cards, sort.cards) und als Szenenbild.
import type { Pt, SketchContent, SketchItem } from "../types";
import { energiewert } from "./phy7-joule-kit";

const B = 4;
const H = 3.2;

/** Ellipse als Vieleck */
export function ellipse(cx: number, cy: number, rx: number, ry: number, n = 28): Pt[] {
  return Array.from({ length: n }, (_, i) => [cx + rx * Math.cos((2 * Math.PI * i) / n), cy + ry * Math.sin((2 * Math.PI * i) / n)] as Pt);
}

const boden = (y = 0.35): SketchItem => ({ k: "line", from: [0.3, y], to: [B - 0.3, y], color: "aux" });
const hoehe = (von: number, bis: number, x = 3.4): SketchItem => ({ k: "dim", from: [x, von], to: [x, bis] });
const sk = (items: SketchItem[], alt: string): SketchContent => ({ t: "sketch", width: B, height: H, items, alt });

/** Eine Batterie (Zylinder mit Pluspol) */
const batterie = (x: number, y: number, w: number, h: number, ton: "g1" | "g2" | "g3" = "g2"): SketchItem[] => [
  { k: "rect", at: [x, y], w, h, fill: ton },
  { k: "rect", at: [x + w * 0.3, y + h], w: w * 0.4, h: 0.18, fill: true },
  { k: "text", at: [x + w / 2, y + h * 0.5], text: "+", bold: true },
];

const BILDER: Record<string, () => SketchContent> = {
  "apfel-heben": () => sk([boden(), { k: "circle", center: [1.9, 2.5], r: 0.45, fill: "g2" }, { k: "line", from: [1.9, 2.95], to: [2.05, 3.15] }, { k: "line", from: [1.9, 2.05], to: [1.9, 0.45], dashed: true, color: "aux" }, { k: "circle", center: [1.9, 0.8], r: 0.45, fill: false, dashed: true, color: "aux" }, hoehe(0.8, 2.5)], "Ein Apfel wird um einen Meter angehoben."),
  "mehl-heben": () => sk([boden(), { k: "rect", at: [1.4, 1.8], w: 1.1, h: 1.3, fill: "g1" }, { k: "text", at: [1.95, 2.45], text: "Mehl", bold: true }, { k: "rect", at: [1.4, 0.35], w: 1.1, h: 1.3, fill: false, dashed: true, color: "aux" }, hoehe(0.35, 1.8)], "Ein Päckchen Mehl wird um einen Meter angehoben."),
  "flasche-heben": () => sk([boden(), { k: "vessel", at: [1.95, 1.8], h: 1.4, w: 0.7, shape: "cylinder", fill: 0.8 }, { k: "vessel", at: [1.95, 0.35], h: 1.4, w: 0.7, shape: "cylinder", fill: 0, color: "aux" }, hoehe(0.35, 1.8)], "Eine Wasserflasche wird um einen Meter angehoben."),
  stufe: () => sk([{ k: "poly", points: [[0.4, 0.35], [1.7, 0.35], [1.7, 1.0], [3.0, 1.0], [3.0, 0.35]], open: true }, { k: "ground", from: [0.2, 0.35], to: [3.8, 0.35] }, { k: "icon", name: "person", at: [1.0, 0.35], h: 1.5 }, { k: "icon", name: "person", at: [2.4, 1.0], h: 1.5, color: "g2" }], "Ein Kind steigt eine Treppenstufe hinauf."),
  fussball: () => sk([boden(), { k: "icon", name: "ball", at: [2.2, 1.7], h: 0.8 }, { k: "line", from: [0.5, 1.9], to: [1.5, 1.9], arrow: false, dashed: true, color: "aux" }, { k: "line", from: [0.8, 2.3], to: [1.6, 2.3], dashed: true, color: "aux" }, { k: "line", from: [0.8, 1.5], to: [1.6, 1.5], dashed: true, color: "aux" }, { k: "line", from: [3.0, 2.1], to: [3.7, 2.1], arrow: true, color: "g2" }], "Ein kräftig geschossener Fußball fliegt."),
  streichholz: () => sk([{ k: "line", from: [0.8, 0.7], to: [2.7, 1.9], thick: true }, { k: "circle", center: [2.8, 1.97], r: 0.2, fill: "g2" }, { k: "poly", points: [[2.7, 2.15], [2.55, 2.7], [2.8, 2.5], [2.95, 3.0], [3.05, 2.3]], fill: "mark" }], "Ein Streichholz brennt."),
  fahrrad: () => sk([boden(), { k: "circle", center: [0.95, 0.95], r: 0.6, fill: false }, { k: "circle", center: [2.9, 0.95], r: 0.6, fill: false }, { k: "poly", points: [[0.95, 0.95], [1.65, 1.95], [2.5, 1.95], [1.7, 0.95]], open: true }, { k: "line", from: [2.5, 1.95], to: [2.9, 0.95] }, { k: "line", from: [2.35, 2.2], to: [2.85, 2.2] }, { k: "line", from: [1.5, 2.15], to: [1.8, 2.15] }, { k: "line", from: [1.65, 1.95], to: [1.65, 2.15] }], "Ein Fahrrad."),
  mignon: () => sk([...batterie(1.55, 0.5, 0.9, 2.0)], "Eine Batterie vom Typ Mignon."),
  handy: () => sk([{ k: "rect", at: [1.25, 0.2], w: 1.5, h: 2.8, fill: false }, { k: "rect", at: [1.4, 0.65], w: 1.2, h: 2.0, fill: "g1" }, { k: "circle", center: [2.0, 0.42], r: 0.1, fill: true }, { k: "rect", at: [1.7, 1.45], w: 0.6, h: 0.4, fill: "g3" }, { k: "rect", at: [2.3, 1.55], w: 0.07, h: 0.2, fill: true }], "Ein Handy mit vollem Akku."),
  laptop: () => sk([{ k: "rect", at: [0.9, 1.0], w: 2.2, h: 1.5, fill: "g1" }, { k: "poly", points: [[0.4, 0.7], [3.6, 0.7], [3.2, 1.0], [0.8, 1.0]], fill: "aux" }], "Ein Laptop."),
  ebike: () => sk([{ k: "rect", at: [0.6, 1.0], w: 2.5, h: 1.1, fill: "g2" }, { k: "rect", at: [3.1, 1.35], w: 0.2, h: 0.4, fill: true }, { k: "text", at: [1.85, 1.55], text: "Akku", bold: true }, { k: "line", from: [0.9, 1.0], to: [0.9, 0.55], color: "aux" }, { k: "line", from: [2.8, 1.0], to: [2.8, 0.55], color: "aux" }], "Ein Akku für ein E-Bike."),
  autobatterie: () => sk([{ k: "rect", at: [0.6, 0.5], w: 2.8, h: 1.7, fill: "g3" }, { k: "rect", at: [0.9, 2.2], w: 0.5, h: 0.25, fill: true }, { k: "rect", at: [2.6, 2.2], w: 0.5, h: 0.25, fill: true }, { k: "text", at: [1.15, 1.35], text: "+", bold: true }, { k: "text", at: [2.85, 1.35], text: "−", bold: true }], "Eine Autobatterie."),
  zucker: () => sk([{ k: "rect", at: [1.4, 0.8], w: 1.2, h: 1.2, fill: "mark" }, { k: "poly", points: [[1.4, 2.0], [1.8, 2.4], [3.0, 2.4], [2.6, 2.0]], fill: true }, { k: "poly", points: [[2.6, 0.8], [3.0, 1.2], [3.0, 2.4], [2.6, 2.0]], fill: "aux" }], "Ein Würfelzucker."),
  tee: () => sk([{ k: "vessel", at: [1.7, 0.45], h: 1.5, w: 1.4, shape: "cylinder", fill: 0.85 }, { k: "arc", center: [2.4, 1.2], r: 0.4, from: -90, to: 90 }, { k: "curve", through: [[1.4, 2.2], [1.6, 2.6], [1.4, 3.0]], color: "aux" }, { k: "curve", through: [[2.0, 2.2], [2.2, 2.6], [2.0, 3.0]], color: "aux" }], "Eine Tasse Tee mit Dampf."),
  auto: () => sk([boden(0.4), { k: "icon", name: "car", at: [1.9, 0.4], h: 1.3, w: 2.4 }, { k: "line", from: [0.3, 2.3], to: [0.9, 2.3], dashed: true, color: "aux" }, { k: "line", from: [0.2, 1.9], to: [0.7, 1.9], dashed: true, color: "aux" }], "Ein fahrendes Auto."),
  "apfel-essen": () => sk([{ k: "circle", center: [2.0, 1.4], r: 0.9, fill: "g3" }, { k: "line", from: [2.0, 2.3], to: [2.15, 2.8] }, { k: "poly", points: [[2.15, 2.65], [2.7, 2.9], [2.5, 2.4]], fill: "g1" }], "Ein Apfel."),
  broetchen: () => sk([{ k: "poly", points: ellipse(2.0, 1.4, 1.3, 0.85), fill: "g2" }, { k: "curve", through: [[1.2, 1.5], [1.6, 1.9], [2.0, 1.55]], color: "ink" }, { k: "curve", through: [[2.0, 1.55], [2.4, 1.95], [2.8, 1.5]], color: "ink" }], "Ein Brötchen."),
  schoko: () => sk([{ k: "rect", at: [1.0, 0.4], w: 2.0, h: 2.6, fill: "g2" }, ...[1.65, 2.3].map((x): SketchItem => ({ k: "line", from: [x, 0.4], to: [x, 3.0], color: "ink" })), ...[1.05, 1.7, 2.35].map((y): SketchItem => ({ k: "line", from: [1.0, y], to: [3.0, y], color: "ink" }))], "Eine Tafel Schokolade."),
  pizza: () => sk([{ k: "circle", center: [2.0, 1.6], r: 1.3, fill: "mark" }, { k: "circle", center: [2.0, 1.6], r: 1.3, fill: false }, ...[0, 60, 120].map((w): SketchItem => ({ k: "line", from: [2.0 + 1.3 * Math.cos((w * Math.PI) / 180), 1.6 + 1.3 * Math.sin((w * Math.PI) / 180)], to: [2.0 - 1.3 * Math.cos((w * Math.PI) / 180), 1.6 - 1.3 * Math.sin((w * Math.PI) / 180)], color: "ink" })), { k: "circle", center: [1.5, 2.1], r: 0.2, fill: "g2" }, { k: "circle", center: [2.5, 1.0], r: 0.2, fill: "g2" }, { k: "circle", center: [2.4, 2.3], r: 0.2, fill: "g2" }, { k: "circle", center: [1.4, 1.0], r: 0.2, fill: "g2" }], "Eine ganze Pizza."),
  tagesbedarf: () => sk([boden(0.4), { k: "icon", name: "person", at: [1.3, 0.4], h: 2.2 }, { k: "icon", name: "sun", at: [3.0, 1.9], h: 0.9 }], "Ein Kind an einem ganzen Tag."),
  holz: () => sk([boden(0.4), { k: "circle", center: [1.3, 0.85], r: 0.45, fill: "g2" }, { k: "circle", center: [2.2, 0.85], r: 0.45, fill: "g2" }, { k: "circle", center: [1.75, 1.65], r: 0.45, fill: "g2" }, { k: "circle", center: [1.3, 0.85], r: 0.15, fill: false }, { k: "circle", center: [2.2, 0.85], r: 0.15, fill: false }, { k: "circle", center: [1.75, 1.65], r: 0.15, fill: false }, { k: "poly", points: [[1.4, 2.2], [1.2, 2.8], [1.6, 2.6], [1.8, 3.1], [2.1, 2.4]], fill: "mark" }], "Ein Holzstapel, ein Holzscheit brennt."),
  kohle: () => sk([boden(0.4), { k: "poly", points: [[0.9, 0.4], [1.2, 1.2], [1.8, 1.0], [2.2, 1.5], [2.7, 0.9], [3.1, 0.4]], fill: "ink" }, { k: "poly", points: [[1.3, 1.2], [1.6, 1.8], [2.1, 1.5], [1.9, 1.0]], fill: "ink" }], "Ein Haufen Steinkohle."),
  benzin: () => sk([{ k: "rect", at: [1.2, 0.4], w: 1.7, h: 2.0, fill: "g2" }, { k: "poly", points: [[1.2, 2.4], [1.6, 2.8], [2.5, 2.8], [2.9, 2.4]], fill: "g2" }, { k: "rect", at: [1.7, 2.8], w: 0.5, h: 0.25, fill: true }, { k: "circle", center: [2.05, 1.4], r: 0.45, fill: "mark" }], "Ein Benzinkanister."),
};

/** Bild zu einem Eintrag aus ENERGIEWERTE (Kärtchen und Szene) */
export function energieBild(id: string): SketchContent {
  energiewert(id);
  const f = BILDER[id];
  if (!f) throw new Error(`Energiebild ${id} fehlt`);
  return f();
}

/** Kerze (für Aufgaben mit abbrennender Kerze) */
export const kerzeBild = (): SketchContent => sk([boden(0.4), { k: "icon", name: "candle", at: [2.0, 0.4], h: 2.2 }], "Eine brennende Kerze.");
/** Gespannte Feder (Spannenergie) */
export const federBild = (): SketchContent => sk([{ k: "ground", from: [0.4, 0.6], to: [0.4, 2.6], side: "left" }, { k: "spring", from: [0.4, 1.6], to: [2.6, 1.6], coils: 8 }, { k: "rect", at: [2.6, 1.1], w: 0.9, h: 1.0, fill: "g2" }], "Eine gespannte Feder drückt gegen einen Klotz.");
/** Wasserkocher mit Dampf */
export const kocherBild = (): SketchContent => sk([{ k: "poly", points: [[1.3, 0.4], [2.7, 0.4], [2.5, 2.2], [1.5, 2.2]], fill: "g1" }, { k: "arc", center: [2.8, 1.4], r: 0.5, from: -80, to: 80 }, { k: "line", from: [1.3, 1.9], to: [0.8, 2.2] }, { k: "curve", through: [[0.5, 2.5], [0.7, 2.8], [0.5, 3.1]], color: "aux" }], "Ein Wasserkocher mit Dampf.");

/**
 * Auswahl mit Bildkärtchen: `bilder` ordnet dem Text einer Option ihr Bild zu. Der Fingerabdruck bleibt der der Auswahl ohne Bilder
 * (keyAs), denn die Bilder ändern nur die Darstellung.
 */
export function mitKarten<T extends { t: "choice" | "sort"; options?: string[]; items?: string[] }>(node: T, bilder: Record<string, SketchContent>): T & { cards: SketchContent[]; keyAs: [T] } {
  const texte = node.options ?? node.items ?? [];
  const cards = texte.map((t) => { const b = bilder[t]; if (!b) throw new Error(`Bildkärtchen für „${t}“ fehlt`); return b; });
  return { ...node, cards, keyAs: [node] };
}

/** Umrechnungstreppe: J, kJ und MJ nebeneinander, nach rechts „: 1000“ (größere Einheit, weniger Stücke), nach links „· 1000“ (kleinere Einheit, mehr Stücke) */
export function umrechnungsTreppe(): SketchContent {
  const kasten = (x: number, t: string, ton: "g1" | "g2" | "g3"): SketchItem[] => [{ k: "rect", at: [x, 0.5], w: 2, h: 1.5, fill: ton }, { k: "text", at: [x + 1, 1.25], text: t, bold: true }];
  return {
    t: "sketch", width: 10, height: 3.2,
    items: [
      ...kasten(0.4, "J", "g1"), ...kasten(4, "kJ", "g2"), ...kasten(7.6, "MJ", "g3"),
      { k: "line", from: [2.5, 1.7], to: [3.9, 1.7], arrow: true, label: ": 1000", color: "g1" }, { k: "line", from: [6.1, 1.7], to: [7.5, 1.7], arrow: true, label: ": 1000", color: "g1" },
      { k: "line", from: [3.9, 0.8], to: [2.5, 0.8], arrow: true, label: "· 1000", color: "g2" }, { k: "line", from: [7.5, 0.8], to: [6.1, 0.8], arrow: true, label: "· 1000", color: "g2" },
    ],
    alt: "Umrechnungstreppe: von J nach kJ und von kJ nach MJ teilst du durch 1000, in die andere Richtung multiplizierst du mit 1000.",
  };
}
