// Zeichnungen für Physik 7, Abschnitt 1.7 (Nahrung und Energie): Verpackung mit Namen und Inhalt, Blöcke zu je 100 g (Portion), Streifen aus Stücken zu je 10 g.
// Reine Sachskizzen (t: "sketch"), ohne Lücken; sie verraten die gesuchte Zahl nie.
import type { SketchContent, SketchItem } from "../types";
import { zahlText } from "./phy7-joule-kit";

const NB = " ";

/** Verpackung (Karton) mit Namen, Inhalt und Hinweis auf die Nährwerttabelle */
export function verpackung(name: string, inhaltG?: number, ton: "g1" | "g2" | "g3" = "g1"): SketchContent {
  const kurz = name.replace(/\s*\(.*?\)/g, "");
  const items: SketchItem[] = [
    { k: "rect", at: [0.3, 0.2], w: 6.4, h: 3.4, fill: ton },
    { k: "rect", at: [0.3, 3.0], w: 6.4, h: 0.6, fill: true },
    { k: "text", at: [3.5, 2.05], text: kurz, bold: true },
    ...(inhaltG ? [{ k: "text", at: [3.5, 1.2], text: `Inhalt: ${zahlText(inhaltG)}${NB}g` } as SketchItem] : []),
    { k: "text", at: [3.5, 0.55], text: "Nährwerte auf der Rückseite" },
  ];
  return { t: "sketch", width: 7, height: 3.9, items, alt: `Verpackung: ${kurz}${inhaltG ? `, Inhalt ${inhaltG} g` : ""}.` };
}

/** Blöcke zu je 100 g für eine Masse bis 500 g (50 g: ein halber Block) */
export function massenBloecke(gramm: number): SketchContent {
  const ganze = Math.floor(gramm / 100);
  const halb = gramm % 100 === 50;
  const n = ganze + (halb ? 1 : 0);
  const bw = 2.2, abstand = 0.3;
  const items: SketchItem[] = [];
  let x = 0;
  for (let i = 0; i < n; i++) {
    const halber = halb && i === n - 1;
    const w = halber ? bw / 2 : bw;
    items.push({ k: "rect", at: [x, 1.2], w, h: 1.6, fill: halber ? "g3" : "g2" });
    items.push({ k: "text", at: [x + w / 2, 2.0], text: halber ? `50${NB}g` : `100${NB}g`, bold: true });
    x += w + abstand;
  }
  const breite = x - abstand;
  items.push({ k: "dim", from: [0, 0.5], to: [breite, 0.5], label: `${zahlText(gramm)}${NB}g` });
  return { t: "sketch", width: breite + 0.2, height: 3.2, items, alt: `${gramm} g als ${halb ? (ganze ? `${ganze} Blöcke zu 100 g und ein halber Block` : "ein halber Block") : `${ganze} Blöcke zu je 100 g`}.` };
}

/** Streifen aus zehn Stücken zu je 10 g (100 g); die ersten g/10 Stücke sind gefüllt, ab 110 g kommen weitere Reihen dazu */
export function zehnerStreifen(gramm: number): SketchContent {
  const stuecke = Math.round(gramm / 10);
  const reihen = Math.max(1, Math.ceil(stuecke / 10));
  const items: SketchItem[] = [];
  const w = 1.0, abstand = 0.12;
  const breite = 10 * (w + abstand) - abstand;
  for (let r = 0; r < reihen; r++) {
    for (let i = 0; i < 10; i++) items.push({ k: "rect", at: [i * (w + abstand), 1.2 + r * 1.3], w, h: 1.0, fill: r * 10 + i < stuecke ? "g2" : false });
  }
  const oben = 1.2 + reihen * 1.3 + 0.3;
  items.push({ k: "text", at: [breite / 2, oben], text: `Zehn Stücke zu je 10${NB}g` });
  items.push({ k: "dim", from: [0, 0.6], to: [breite, 0.6], label: `100${NB}g` });
  return { t: "sketch", width: breite + 0.2, height: oben + 0.6, items, alt: `Zehn Stücke zu je 10 g ergeben 100 g. ${stuecke} Stücke sind gefüllt: ${gramm} g.` };
}

// ---------------------------------------------------------------------------
// Bilder der Lebensmittel (Karten, Bildspalte, Packung): schlichte Skizzen ohne Zahlen, passend zu LEBENSMITTEL in phy7-nahrung-kit.ts

type Ton = "g1" | "g2" | "g3" | "mark" | "aux";
const kreis = (x: number, y: number, r: number, fill: Ton | boolean = false): SketchItem => ({ k: "circle", center: [x, y], r, fill });
const ellipsePts = (cx: number, cy: number, rx: number, ry: number, n = 28): [number, number][] => Array.from({ length: n }, (_, i) => [cx + rx * Math.cos((2 * Math.PI * i) / n), cy + ry * Math.sin((2 * Math.PI * i) / n)] as [number, number]);

const bezier = (a: [number, number], c: [number, number], b: [number, number], t: number): [number, number] => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
const skiz = (items: SketchItem[], alt: string): SketchContent => ({ t: "sketch", width: 4, height: 3.2, items, alt });

const rund = (ton: Ton, stiel = true, blatt = false): SketchItem[] => [
  kreis(2, 1.5, 1.0, ton),
  ...(stiel ? [{ k: "line", from: [2, 2.5], to: [2.15, 2.95] } as SketchItem] : []),
  ...(blatt ? [{ k: "poly", points: [[2.15, 2.8], [2.8, 3.0], [2.55, 2.45]], fill: "g3" } as SketchItem] : []),
];
const glas = (ton: Ton): SketchItem[] => [{ k: "vessel", at: [2, 0.3], h: 2.5, w: 1.3, shape: "taper", layers: [{ to: 0.8, tone: ton === "aux" ? "g1" : ton }] }];
const becher = (ton: Ton): SketchItem[] => [{ k: "vessel", at: [2, 0.3], h: 1.8, w: 1.7, shape: "cylinder", layers: [{ to: 0.85, tone: ton === "aux" ? "g1" : ton }] }, { k: "rect", at: [1.15, 2.15], w: 1.7, h: 0.2, fill: "aux" }];
const tafel = (ton: Ton, spalten: number, zeilen: number, w = 2.2, h = 2.4): SketchItem[] => {
  const x0 = 2 - w / 2, y0 = 0.4;
  return [
    { k: "rect", at: [x0, y0], w, h, fill: ton },
    ...Array.from({ length: spalten - 1 }, (_, i): SketchItem => ({ k: "line", from: [x0 + ((i + 1) * w) / spalten, y0], to: [x0 + ((i + 1) * w) / spalten, y0 + h] })),
    ...Array.from({ length: zeilen - 1 }, (_, i): SketchItem => ({ k: "line", from: [x0, y0 + ((i + 1) * h) / zeilen], to: [x0 + w, y0 + ((i + 1) * h) / zeilen] })),
  ];
};
const schale = (ton: Ton, kleinteile: [number, number][] = []): SketchItem[] => [
  { k: "vessel", at: [2, 0.4], h: 1.3, w: 3.0, shape: "bowl", layers: [{ to: 0.85, tone: ton === "aux" ? "g1" : ton }] },
  ...kleinteile.map(([x, y]) => kreis(x, y, 0.16, ton)),
];
const haeufchen = (ton: Ton, form: "kreis" | "bogen" = "kreis"): SketchItem[] => {
  const pos: [number, number][] = [[1.2, 0.75], [1.9, 0.7], [2.6, 0.75], [3.2, 0.7], [1.55, 1.35], [2.3, 1.3], [2.9, 1.35], [2.0, 1.9], [2.65, 1.9]];
  return pos.map(([x, y]) => (form === "kreis" ? kreis(x, y, 0.32, ton) : { k: "poly", points: ellipsePts(x, y, 0.4, 0.22, 14), fill: ton } as SketchItem));
};
const scheibe = (ton: Ton): SketchItem[] => [
  { k: "poly", points: [[0.9, 0.5], [3.1, 0.5], [3.1, 2.2], [2.6, 2.7], [1.4, 2.7], [0.9, 2.2]], fill: ton },
  { k: "poly", points: [[1.1, 0.7], [2.9, 0.7], [2.9, 2.1], [2.5, 2.5], [1.5, 2.5], [1.1, 2.1]], fill: false },
];
const langes = (ton: Ton, a: [number, number], b: [number, number], breite: number): SketchItem[] => {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), nx = (-dy / len) * breite, ny = (dx / len) * breite;
  return [{ k: "poly", points: [[a[0] + nx * 0.2, a[1] + ny * 0.2], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx * 0.2, a[1] - ny * 0.2]], fill: ton }];
};
const pizzaStueck = (): SketchItem[] => [
  { k: "sector", center: [2, 0.6], r: 2.3, from: 65, to: 115, fill: "mark" },
  { k: "arc", center: [2, 0.6], r: 2.3, from: 65, to: 115 },
  kreis(1.75, 1.8, 0.17, "g2"), kreis(2.25, 2.1, 0.17, "g2"), kreis(2.0, 1.3, 0.14, "g2"),
];

const LM_BILD: Record<string, () => SketchItem[]> = {
  apfel: () => rund("g3", true, true),
  banane: () => [{ k: "poly", points: [...Array.from({ length: 13 }, (_, i) => bezier([0.7, 2.3], [1.9, 0.2], [3.3, 2.1], i / 12)), ...Array.from({ length: 13 }, (_, i) => bezier([3.3, 2.1], [1.9, 1.1], [0.7, 2.3], i / 12))], fill: "mark" }, { k: "line", from: [0.7, 2.3], to: [0.5, 2.6], thick: true }],
  karotte: () => [...langes("g2", [0.9, 2.2], [3.2, 0.8], 0.45), { k: "poly", points: [[0.9, 2.2], [0.5, 2.9], [0.9, 2.7], [1.0, 3.1], [1.2, 2.5]], fill: "g3" }],
  gurke: () => [{ k: "poly", points: ellipsePts(2, 1.5, 1.7, 0.6, 24), fill: "g3" }, { k: "line", from: [0.9, 1.5], to: [3.1, 1.5], color: "aux" }],
  tomate: () => rund("g2", false, true),
  kartoffel: () => [{ k: "poly", points: ellipsePts(1.7, 1.5, 1.1, 0.8, 20), fill: "g2" }, { k: "poly", points: ellipsePts(2.8, 1.2, 0.6, 0.5, 16), fill: "g2" }, { k: "circle", center: [1.4, 1.7], r: 0.07, fill: true }, { k: "circle", center: [2.0, 1.3], r: 0.07, fill: true }],
  nudeln: () => [...schale("mark"), { k: "curve", through: [[1.3, 1.5], [1.8, 2.0], [2.3, 1.55], [2.8, 2.05]], color: "mark", thick: true }, { k: "curve", through: [[1.4, 1.75], [1.9, 2.25], [2.4, 1.8], [2.9, 2.2]], color: "mark", thick: true }],
  reis: () => schale("aux", [[1.4, 1.6], [1.8, 1.8], [2.2, 1.65], [2.6, 1.85], [2.9, 1.6], [1.6, 1.55], [2.1, 1.9], [2.5, 1.55]]),
  vollkornbrot: () => scheibe("g2"),
  broetchen: () => [{ k: "poly", points: ellipsePts(2, 1.4, 1.4, 0.9), fill: "g2" }, { k: "curve", through: [[1.2, 1.5], [1.6, 1.95], [2.0, 1.55]] }, { k: "curve", through: [[2.0, 1.55], [2.4, 2.0], [2.8, 1.5]] }],
  haferflocken: () => schale("mark", [[1.5, 1.65], [2.0, 1.8], [2.5, 1.7], [2.9, 1.6], [1.8, 1.55]]),
  milch: () => glas("g1"),
  joghurt: () => becher("g1"),
  kaese: () => [{ k: "poly", points: [[0.7, 0.6], [3.3, 0.6], [2.8, 1.4], [0.7, 1.4]], fill: "mark" }, { k: "poly", points: [[0.7, 1.4], [2.8, 1.4], [3.3, 2.1], [1.2, 2.1]], fill: "mark" }, { k: "poly", points: [[2.8, 1.4], [3.3, 0.6], [3.3, 2.1]], fill: "mark" }, kreis(1.6, 1.0, 0.15), kreis(2.4, 0.9, 0.1), kreis(2.1, 1.75, 0.12)],
  ei: () => [{ k: "poly", points: ellipsePts(2, 1.5, 0.9, 1.2, 24), fill: "g2" }],
  butter: () => [{ k: "poly", points: [[0.8, 0.8], [2.8, 0.8], [3.3, 1.3], [3.3, 1.9], [1.3, 1.9], [0.8, 1.4]], fill: "mark" }, { k: "rect", at: [0.8, 0.8], w: 2.0, h: 0.6, fill: "mark" }, { k: "line", from: [2.8, 0.8], to: [3.3, 1.3] }, { k: "line", from: [2.8, 1.4], to: [3.3, 1.9] }],
  schoko: () => tafel("g2", 3, 4, 1.8, 2.4),
  gummi: () => [...[[1.1, 0.9, "g2"], [2.0, 0.8, "g3"], [2.9, 0.9, "mark"], [1.5, 1.7, "mark"], [2.4, 1.7, "g2"], [3.0, 1.8, "g3"]].map(([x, y, t]): SketchItem => ({ k: "poly", points: ellipsePts(x as number, y as number, 0.38, 0.5, 16), fill: t as Ton }))],
  chips: () => haeufchen("mark", "bogen"),
  erdnuss: () => haeufchen("g2", "bogen"),
  oejuice: () => glas("g2"),
  cola: () => [...glas("aux"), { k: "line", from: [2.2, 2.8], to: [2.7, 3.3] }],
  pizza: () => pizzaStueck(),
  pommes: () => [...[1.2, 1.7, 2.2, 2.7, 3.1].map((x, i): SketchItem => ({ k: "rect", at: [x - 0.12, 1.4 + (i % 2) * 0.25], w: 0.24, h: 1.4, fill: "mark" })), { k: "poly", points: [[1.0, 0.4], [3.3, 0.4], [3.1, 1.7], [1.2, 1.7]], fill: "g2" }],
  keks: () => [{ k: "rect", at: [0.9, 0.8], w: 2.2, h: 1.7, fill: "mark" }, ...[1.3, 1.9, 2.5].flatMap((x) => [1.15, 1.75].map((y): SketchItem => kreis(x, y, 0.08, true))), { k: "line", from: [0.9, 1.65], to: [3.1, 1.65], color: "aux" }],
  honig: () => [{ k: "rect", at: [1.3, 0.4], w: 1.4, h: 1.7, fill: "mark" }, { k: "rect", at: [1.2, 2.1], w: 1.6, h: 0.35, fill: "aux" }, { k: "rect", at: [1.5, 1.0], w: 1.0, h: 0.7, fill: false }],
  zucker: () => [{ k: "rect", at: [1.2, 0.8], w: 1.2, h: 1.2, fill: true }, { k: "poly", points: [[1.2, 2.0], [1.6, 2.4], [2.8, 2.4], [2.4, 2.0]], fill: true }, { k: "poly", points: [[2.4, 0.8], [2.8, 1.2], [2.8, 2.4], [2.4, 2.0]], fill: "aux" }],
};

/** Bild eines Lebensmittels (Karte, Bildspalte, Packung) ohne Zahlen */
export function lebensmittelBild(id: string, name: string): SketchContent {
  const f = LM_BILD[id];
  if (!f) throw new Error(`Lebensmittelbild ${id} fehlt`);
  return skiz(f(), `${name}.`);
}

// ---------------------------------------------------------------------------
// Tätigkeiten (nahrung-bedarf): ein Kind bei der Sache, ohne Zahlen

const bodenLinie = (y = 0.4): SketchItem => ({ k: "line", from: [0.3, y], to: [3.7, y], color: "aux" });
const TAETIGKEIT_BILD: Record<string, () => SketchItem[]> = {
  schlafen: () => [{ k: "rect", at: [0.5, 0.5], w: 3.0, h: 0.5, fill: "g1" }, { k: "rect", at: [0.5, 0.4], w: 0.15, h: 0.6, fill: true }, { k: "rect", at: [0.6, 1.0], w: 0.9, h: 0.25, fill: "g2" }, kreis(1.0, 1.55, 0.28, "mark"), { k: "poly", points: [[1.3, 1.0], [3.3, 1.0], [3.3, 1.45], [1.3, 1.45]], fill: "g3" }, { k: "text", at: [3.0, 2.3], text: "z z", bold: true }],
  sitzen: () => [{ k: "poly", points: [[1.0, 2.2], [1.0, 1.1], [2.6, 1.1], [2.6, 0.4]], open: true }, { k: "line", from: [1.0, 1.1], to: [1.0, 0.4] }, { k: "line", from: [2.6, 1.1], to: [3.5, 1.1] }, kreis(1.8, 2.45, 0.28, "mark"), { k: "line", from: [1.8, 2.15], to: [1.8, 1.3] }, { k: "line", from: [1.8, 1.3], to: [2.9, 1.3] }, { k: "line", from: [2.9, 1.3], to: [2.9, 0.4] }, { k: "rect", at: [2.0, 1.5], w: 1.4, h: 0.12, fill: "aux" }],
  gehen: () => [bodenLinie(), { k: "icon", name: "person", at: [1.6, 0.4], h: 2.4 }, { k: "line", from: [2.4, 1.6], to: [3.4, 1.6], arrow: true, color: "g2" }],
  tanzen: () => [bodenLinie(), { k: "icon", name: "person", at: [2.0, 0.4], h: 2.4 }, { k: "text", at: [0.9, 2.5], text: "♪", bold: true }, { k: "text", at: [3.2, 2.0], text: "♫", bold: true }, { k: "text", at: [0.7, 1.4], text: "♫", bold: true }],
  rad: () => [bodenLinie(), kreis(1.0, 0.95, 0.55), kreis(2.9, 0.95, 0.55), { k: "poly", points: [[1.0, 0.95], [1.7, 1.8], [2.55, 1.8], [1.8, 0.95]], open: true }, { k: "line", from: [2.55, 1.8], to: [2.9, 0.95] }, kreis(1.75, 2.75, 0.25, "mark"), { k: "line", from: [1.75, 2.45], to: [1.7, 1.85] }, { k: "line", from: [1.7, 1.85], to: [2.4, 1.85] }],
  schwimmen: () => [{ k: "level", y: 1.4, water: true }, kreis(1.9, 1.55, 0.27, "mark"), { k: "line", from: [2.2, 1.5], to: [3.2, 1.5], color: "g1", thick: true }, { k: "line", from: [0.9, 1.4], to: [1.5, 1.4], color: "g1" }],
  fussball: () => [bodenLinie(), { k: "icon", name: "person", at: [1.3, 0.4], h: 2.4 }, { k: "icon", name: "ball", at: [3.0, 0.4], h: 0.7 }, { k: "line", from: [2.0, 0.9], to: [2.6, 0.7], dashed: true, color: "aux" }],
  joggen: () => [bodenLinie(), { k: "icon", name: "person", at: [2.4, 0.4], h: 2.4 }, { k: "line", from: [0.5, 1.9], to: [1.5, 1.9], dashed: true, color: "aux" }, { k: "line", from: [0.7, 1.4], to: [1.5, 1.4], dashed: true, color: "aux" }, { k: "line", from: [0.5, 0.9], to: [1.5, 0.9], dashed: true, color: "aux" }],
  treppe: () => [{ k: "poly", points: [[0.4, 0.4], [1.2, 0.4], [1.2, 0.9], [2.0, 0.9], [2.0, 1.4], [2.8, 1.4], [2.8, 1.9], [3.6, 1.9], [3.6, 0.4]], fill: "aux" }, { k: "icon", name: "person", at: [2.4, 1.4], h: 1.7 }],
};

/** Bild zu einer Tätigkeit aus TAETIGKEITEN (phy7-nahrung-koerper.ts) */
export function taetigkeitBild(id: string, name: string): SketchContent {
  const f = TAETIGKEIT_BILD[id];
  if (!f) throw new Error(`Tätigkeitsbild ${id} fehlt`);
  return skiz(f(), `${name}.`);
}
