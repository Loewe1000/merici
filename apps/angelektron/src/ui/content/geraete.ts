// Bilder von Geräten für Energieflussdiagramme (t: "flow"): flache Zeichnungen im einheitlichen Stil (ohne Gesichter).
// Aus dem Projekt Energiemaschine (gleicher Autor), src/comic-art.js (Palette C, SYMBOLS, COMIC_LAYERS) – hier als ruhende
// Bilder ohne bewegliche Teile (Feder entspannt, Räder in Grundstellung) und ohne Abhängigkeit zum Spiel. Reine Darstellung:
// Eine Kennung, die es nicht gibt, ergibt kein Bild (nur Text im Kästchen).

/** Palette der Energiemaschine */
const C = { ink: "#293a40", cream: "#fff5d9", teal: "#4baaa0", coral: "#ef896d", yellow: "#f1ca58", blue: "#82bcda", grey: "#b9c4c6", white: "#fffdf6", dark: "#6e858d" };

const rect = (x: number, y: number, w: number, h: number, f: string, r = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const circle = (x: number, y: number, r: number, f: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const path = (d: string, f = "none") => `<path d="${d}" fill="${f}"/>`;
const line = (x1: number, y1: number, x2: number, y2: number) => `<path d="M${x1} ${y1}L${x2} ${y2}" fill="none"/>`;
const rotate = (deg: number, s: string) => `<g transform="rotate(${deg})">${s}</g>`;
const stand = (top: number, bottom: number, width = 38) => rect(-4, top, 8, bottom - top, C.grey, 1) + rect(-width / 2, bottom, width, 7, C.dark, 2);

type Bounds = [number, number, number, number];
const SYMBOLS: Record<string, { bounds: Bounds; markup: string }> = {};
const symbol = (id: string, [x, y, w, h]: Bounds, markup: string) => { SYMBOLS[id] = { bounds: [x - 2, y - 2, w + 4, h + 4], markup }; };

symbol("batterie", [-39, -55, 80, 109], rect(-30, -43, 60, 88, C.teal, 6) + rect(-24, -37, 48, 27, C.cream, 2) + path("M-17 -24h12M-11 -30v12M5 -24h12"));
symbol("kerze", [-32, -51, 64, 104], path("M0 -42v-7") + rect(-13, -40, 26, 77, C.cream, 2) + path("M-13 -28q8 0 8 9t8 0v-8") + path("M-29 36h58l-8 12h-42Z", C.yellow));
symbol("flamme", [-13, -26, 26, 37], path("M0 -23C-5 -10 -14 -2 -9 5Q0 16 9 5C14 -5 3 -12 0 -23Z", C.yellow) + path("M0 -7Q-7 5 0 9Q7 5 0 -7Z", C.coral));
symbol("luft", [-35, -45, 70, 90], [-20, 0, 20].map((x) => path(`M${x} 37q-12 -17 0 -34t0 -37M${x - 7} -25l7 -9 7 9`)).join(""));
symbol("generator", [-57, -35, 115, 74], rect(-41, -29, 86, 57, C.teal, 7) + rect(-38, 28, 78, 7, C.dark, 2) + path("M3 -16h28M3 -5h28M3 6h28"));
symbol("motor", [-54, -33, 108, 69], rect(-40, -26, 81, 52, C.coral, 7) + rect(-36, 26, 75, 7, C.dark, 2) + path("M-28 -16h22M-28 -5h22M-28 6h22"));
symbol("riemenscheibe", [-17, -17, 34, 34], circle(0, 0, 14, C.grey) + [0, 120, 240].map((a) => rotate(a, circle(0, -8, 2.5, C.dark))).join("") + circle(0, 0, 4, C.yellow));
symbol("lampenfuss", [-28, -34, 56, 91], stand(-30, 47, 48));
symbol("lampenschirm", [-28, -55, 59, 50], path("M-19 -41L26 -51V-9L-19 -19Z", C.yellow) + line(26, -51, 26, -9) + circle(0, -30, 7, C.grey));
symbol("solarzelle", [-46, -50, 103, 106], stand(-7, 46, 48) + rect(-41, -44, 79, 62, C.dark, 4) + rect(-35, -38, 67, 50, C.blue, 1) + '<path d="M-13 -38v50M10 -38v50M-35 -13h67" stroke="#fff5d9" stroke-width="2"/>');
// Feder in Grundstellung (entspannt): Rahmen, Windungen, Seil und Schieber
/** Windungen der entspannten Feder (Geometrie wie federGeometrie(0) der Energiemaschine) */
function springPath(): string {
  const x0 = -45, x1 = 46;
  const points: [number, number][] = [[x0, 0], [x0 + 3, 0]];
  for (let i = 0; i < 8; i++) points.push([Math.round((x0 + 3 + (x1 - x0 - 6) * (i + 0.5) / 8) * 10) / 10, i % 2 ? 11 : -11]);
  points.push([x1 - 3, 0], [x1, 0]);
  return points.map((p, i) => (i ? "L" : "M") + p.join(" ")).join("");
}
symbol("feder-rahmen", [-69, -23, 160, 52], rect(-64, 17, 150, 8, C.dark, 2) + rect(-64, -20, 19, 37, C.teal, 2) + path("M59 17V3M54 3H86"));
symbol("feder-windung", [-53, -29, 109, 49],
  '<path d="M-50 -12V-26Q-2 -14 50 -26V-18" fill="none" stroke="#9a7550" stroke-width="2"/>' +
  `<path d="${springPath()}" fill="none" stroke="${C.ink}" stroke-width="3"/>` +
  `<rect x="46" y="-18" width="8" height="35" rx="2" fill="${C.yellow}" stroke="${C.ink}" stroke-width="3"/>`);
symbol("glocke-rahmen", [-30, -117, 60, 18], rect(-28, -115, 56, 8, C.dark, 2) + circle(-19, -111, 2, C.cream) + circle(19, -111, 2, C.cream) + path("M0 -107v7"));
symbol("glocke", [-36, -49, 72, 102], path("M0 -46v9") + path("M-27 21q7 -13 7 -33q0 -22 20 -22t20 22q0 20 7 33l6 10h-66Z", C.yellow) + circle(0, 40, 6, C.coral));
symbol("pumpe", [-47, -58, 94, 113], path("M-10 -27v-25h20v25", C.blue) + path("M-27 27l-9 21h72l-9 -21", C.grey) + circle(0, 4, 32, C.teal) + circle(0, 4, 19, C.blue));
symbol("wasserrad-stand", [-40, -6, 80, 64], path("M-35 52L0 0L35 52", C.grey) + rect(-39, 49, 78, 7, C.dark, 2));
symbol("wasserrad-rotor", [-50, -50, 100, 100], circle(0, 0, 27, C.teal) + [0, 60, 120, 180, 240, 300].map((a) => rotate(a, path("M-5 -23L-5 -31L-16 -31L-16 -47L-13 -47L-13 -35L13 -35L13 -47L16 -47L16 -31L5 -31L5 -23Z", C.yellow))).join("") + circle(0, 0, 15, C.cream));
symbol("ventilator-stand", [-48, -26, 103, 93], stand(-22, 55, 51));
symbol("ventilator-rotor", [-35, -35, 70, 70], [0, 120, 240].map((a) => rotate(a, path("M0 -6C-26 -31 -1 -45 7 -24L4 -5Z", C.blue))).join("") + circle(0, 0, 7, C.yellow));
symbol("ventilator-korb", [-46, -46, 92, 92], circle(0, 0, 42, "none") + circle(0, 0, 36, "none") + circle(0, 0, 7, C.yellow));
symbol("windrad-stand", [-33, -18, 66, 81], stand(-12, 54, 46));
symbol("windrad-rotor", [-46, -46, 92, 92], [0, 90, 180, 270].map((a) => rotate(a, path("M-3 -4L-12 -37Q-12 -47 -4 -41L13 -16L5 -1Z", C.blue))).join("") + circle(0, 0, 8, C.yellow));
symbol("lautsprecher", [-46, -58, 90, 116], rect(-35, -52, 72, 104, C.dark, 5) + circle(1, -28, 13, C.cream) + circle(1, -28, 7, C.grey) + circle(1, 18, 26, C.cream));
symbol("membran", [-19, -19, 38, 38], circle(0, 0, 17, C.grey) + circle(0, 0, 7, C.ink));
symbol("kurbel", [-32, -32, 64, 64], circle(0, 0, 30, C.teal));
symbol("kurbelarm", [-13, -31, 80, 52], path("M0 0L44 -11") + circle(44, -11, 9, C.coral) + circle(0, 0, 10, C.yellow) + path("M46 -22h6q9 0 9 11t-9 11h-6q-6 0 -6 -6v-10q0 -6 6 -6Z", C.cream) + path("M48 -17h8M48 -11h8M48 -5h7") + path("M45 -19q-6 4 -4 10"));
symbol("heizplatte", [-52, -24, 104, 46], rect(-50, -18, 100, 36, C.coral) + path("M-38 -22h76") + circle(34, 4, 6, C.yellow));
symbol("wasser", [-32, -37, 64, 74], path("M-30 -35V35H30V-35", C.cream) + path("M-27 -5V31H27V-5Q14 -12 0 -5T-27 -5", C.blue) + path("M-20 -24h9M-20 -15h9"));
symbol("hochbehaelter", [-51, -52, 102, 110], rect(-45, -46, 90, 80, "#e3eef0") + rect(-49, -50, 98, 7, C.grey, 2) + path("M-37 -36V24H37", "none") + rect(-49, 34, 98, 8, C.dark, 2) + circle(-38, 38, 2, C.cream) + circle(38, 38, 2, C.cream) + path("M0 42v6") + circle(0, 48, 8, C.coral));

type Layer = [id: string, x?: number, y?: number, scale?: number];

interface DeviceDef {
  /** Anzeigename im Katalog */
  name: string;
  /** Namen, unter denen die Aufgabe das Gerät nennen darf (Auswahl-Optionen, Kästchen-Namen); der erste ist der Katalogname */
  names: string[];
  /** Zeichnung aus den Bauteilen; fehlt sie, braucht das Gerät ein Rasterbild (Eintrag in RASTER_BILDER) */
  layers?: Layer[];
}

/**
 * Rasterbilder (quadratisch, weißer Grund): Kennungen, zu denen es die Datei public/bilder/<kennung>.webp gibt. Ein Rasterbild hat
 * Vorrang vor der Zeichnung. Neues Gerät: Datei ablegen, Kennung hier eintragen und unten in DEVICES ein Objekt
 * `kennung: { name, names: [...] }` ergänzen (layers nur, wenn es zusätzlich oder ersatzweise eine Zeichnung gibt).
 * Die Kennungen stehen als Liste da (nie per Abfrage erraten); der Test prüft, dass jede Datei vorhanden ist.
 */
export const RASTER_BILDER: readonly string[] = ["foehn", "toaster", "wasserkocher", "buegeleisen", "heizluefter", "mixer", "akkuschrauber", "elektroauto", "taschenlampe", "kurbeltaschenlampe", "radio", "fernseher", "mikrofon", "pflanze", "gasherd", "turbine", "automotor", "tuerklingel", "led-lampe", "kuehlschrank", "feuerwerksrakete", "bogen", "lagerfeuer",
  "windkraftanlage", "elektromotor", "generator", "gluehlampe", "wasserrad", "handpumpe", "muskel", "wasserturm", "stausee", "fahrraddynamo",
  "glocke", "heizplatte", "solarzelle", "ventilator", "batterie", "windrad", "heizkessel", "auto"];
/** alte Kennungen, die jetzt das neue Rasterbild zeigen (Aufgaben, die sie ausdrücklich nennen) */
/** Hochbehälter (Zeichnung, wirkte wie eine weiße Leinwand) zeigt das Bild des Wasserturms */
const ALIAS: Record<string, string> = { led: "led-lampe", hochbehaelter: "wasserturm" };
export const rasterSrc = (id: string) => `/bilder/${id}.webp`;

const DEVICES: Record<string, DeviceDef> = {
  batterie: { name: "Batterie", names: ["Batterie", "Akku"], layers: [["batterie"]] },
  kerze: { name: "Kerze", names: ["Kerze", "Kerzenflamme"], layers: [["kerze"], ["flamme", 0, -48]] },
  luft: { name: "erwärmte Luft", names: ["erwärmte Luft", "heiße Luft"], layers: [["luft"]] },
  "generator-zeichnung": { name: "Generator (Zeichnung)", names: ["Generator (Zeichnung)"], layers: [["generator"], ["riemenscheibe", -22, 0]] },
  motor: { name: "Elektromotor (Zeichnung)", names: ["Elektromotor (Zeichnung)"], layers: [["motor"], ["riemenscheibe", 24, 0, 12 / 14]] },
  lampe: { name: "Glühlampe (Zeichnung)", names: ["Glühlampe (Zeichnung)"], layers: [["lampenfuss"], ["lampenschirm"]] },
  solarzelle: { name: "Solarzelle", names: ["Solarzelle"], layers: [["solarzelle"]] },
  feder: { name: "Feder", names: ["Feder", "gespannte Feder", "Startfeder"], layers: [["feder-rahmen"], ["feder-windung"], ["riemenscheibe", -50, 0, 12 / 14]] },
  glocke: { name: "Glocke", names: ["Glocke", "Gong"], layers: [["glocke-rahmen"], ["glocke", 0, -60]] },
  pumpe: { name: "Pumpe (Zeichnung)", names: ["Pumpe (Zeichnung)"], layers: [["pumpe"], ["riemenscheibe", 0, 4, 12 / 14]] },
  "wasserrad-zeichnung": { name: "Wasserrad (Zeichnung)", names: ["Wasserrad (Zeichnung)"], layers: [["wasserrad-stand"], ["wasserrad-rotor"], ["riemenscheibe"]] },
  ventilator: { name: "Ventilator", names: ["Ventilator"], layers: [["ventilator-stand"], ["ventilator-rotor", 0, -22], ["ventilator-korb", 0, -22]] },
  windrad: { name: "Dampf-Windrädchen", names: ["Dampf-Windrädchen", "Heißluft-Windrädchen", "Windrädchen"], layers: [["windrad-stand"], ["windrad-rotor", 0, -12], ["riemenscheibe", 0, -12, 12 / 14]] },
  lautsprecher: { name: "Lautsprecher", names: ["Lautsprecher"], layers: [["lautsprecher"], ["membran", 1, 18]] },
  kurbel: { name: "Handkurbel", names: ["Handkurbel", "Mensch an der Handkurbel"], layers: [["kurbel"], ["kurbelarm"]] },
  heizplatte: { name: "Heizplatte", names: ["Heizplatte", "Herdplatte"], layers: [["heizplatte"]] },
  wasser: { name: "Becher mit Wasser", names: ["Becher mit Wasser", "Becher", "Wasserbecher"], layers: [["wasser"]] },
  hochbehaelter: { name: "Hochbehälter", names: ["Hochbehälter", "Wassertank"], layers: [["hochbehaelter"]] },
  foehn: { name: "Föhn", names: ["Föhn", "Fön", "Haartrockner"] },
  toaster: { name: "Toaster", names: ["Toaster"] },
  wasserkocher: { name: "Wasserkocher", names: ["Wasserkocher"] },
  buegeleisen: { name: "Bügeleisen", names: ["Bügeleisen"] },
  heizluefter: { name: "Heizlüfter", names: ["Heizlüfter"] },
  mixer: { name: "Mixer", names: ["Mixer"] },
  akkuschrauber: { name: "Akkuschrauber", names: ["Akkuschrauber"] },
  elektroauto: { name: "Elektroauto", names: ["Elektroauto"] },
  taschenlampe: { name: "Taschenlampe", names: ["Taschenlampe"] },
  kurbeltaschenlampe: { name: "Kurbeltaschenlampe", names: ["Kurbeltaschenlampe"] },
  radio: { name: "Radio", names: ["Radio"] },
  fernseher: { name: "Fernseher", names: ["Fernseher", "Bildschirm"] },
  mikrofon: { name: "Mikrofon", names: ["Mikrofon"] },
  pflanze: { name: "Pflanze", names: ["Pflanze", "Blatt"] },
  gasherd: { name: "Gasherd", names: ["Gasherd"] },
  turbine: { name: "Turbine", names: ["Turbine", "Dampfturbine"] },
  automotor: { name: "Automotor", names: ["Automotor", "Verbrennungsmotor"] },
  tuerklingel: { name: "Türklingel", names: ["Türklingel"] },
  "led-lampe": { name: "LED", names: ["LED", "LED-Lampe"] },
  kuehlschrank: { name: "Kühlschrank", names: ["Kühlschrank"] },
  feuerwerksrakete: { name: "Rakete", names: ["Rakete", "Feuerwerksrakete"] },
  bogen: { name: "Bogen", names: ["Bogen"] },
  lagerfeuer: { name: "Lagerfeuer", names: ["Lagerfeuer"] },
  windkraftanlage: { name: "Windkraftanlage", names: ["Windkraftanlage", "Windrad"] },
  elektromotor: { name: "Elektromotor", names: ["Elektromotor", "Motor"] },
  generator: { name: "Generator", names: ["Generator", "Dynamo"] },
  fahrraddynamo: { name: "Fahrraddynamo", names: ["Fahrraddynamo"] },
  gluehlampe: { name: "Glühlampe", names: ["Glühlampe", "Lampe"] },
  wasserrad: { name: "Wasserrad", names: ["Wasserrad", "Schaufelrad"] },
  handpumpe: { name: "Handpumpe", names: ["Handpumpe", "Pumpe"] },
  muskel: { name: "Muskel", names: ["Muskel"] },
  wasserturm: { name: "Wasserturm", names: ["Wasserturm"] },
  stausee: { name: "Stausee", names: ["Stausee"] },
  heizkessel: { name: "Heizkessel", names: ["Heizkessel"] },
  auto: { name: "Auto", names: ["Auto"] },
};

export interface DevicePicture {
  id: string;
  name: string;
  viewBox: string;
  /** Zeichnung (Strichstil der Palette) – eigener, vertrauenswürdiger Text, nie Nutzereingabe; bei Rasterbild leer */
  markup: string;
  /** Rasterbild (/bilder/<kennung>.webp), wenn es eins gibt */
  src?: string;
}

const built = new Map<string, DevicePicture>();

function build(id: string): DevicePicture | null {
  const def = DEVICES[id];
  if (!def) return null;
  if (RASTER_BILDER.includes(id)) return { id, name: def.name, viewBox: "0 0 100 100", markup: "", src: rasterSrc(id) };
  if (!def.layers) return null;
  let box: Bounds | null = null;
  const uses = def.layers.map(([symbolId, x = 0, y = 0, scale = 1]) => {
    const symbolDef = SYMBOLS[symbolId];
    const [bx, by, bw, bh] = symbolDef.bounds;
    const left = x + bx * scale, top = y + by * scale, right = x + (bx + bw) * scale, bottom = y + (by + bh) * scale;
    box = box ? [Math.min(box[0], left), Math.min(box[1], top), Math.max(box[0] + box[2], right) - Math.min(box[0], left), Math.max(box[1] + box[3], bottom) - Math.min(box[1], top)] : [left, top, right - left, bottom - top];
    return `<g transform="translate(${x} ${y}) scale(${scale})">${symbolDef.markup}</g>`;
  });
  const [bx, by, bw, bh] = box as unknown as Bounds;
  return { id, name: def.name, viewBox: [bx, by, bw, bh].map((v) => Math.round(v * 10) / 10).join(" "), markup: `<g fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${uses.join("")}</g>` };
}

/** Bild zu einer Kennung (z. B. "lampe"); unbekannt → null (dann nur Text) */
export function devicePicture(given: string | undefined): DevicePicture | null {
  if (!given) return null;
  const id = ALIAS[given] ?? given;
  let picture = built.get(id);
  if (!picture) {
    const made = build(id);
    if (!made) return null;
    picture = made;
    built.set(id, picture);
  }
  return picture;
}

const BY_NAME = new Map<string, string>();
for (const [id, def] of Object.entries(DEVICES)) for (const name of def.names) BY_NAME.set(name.toLowerCase(), id);

/** Kennung des Bildes zu einem Gerätenamen („Glühlampe“ → "lampe"); kein Bild → undefined */
export const deviceIdOfName = (name: string): string | undefined => BY_NAME.get(name.trim().toLowerCase());

/** alle Kennungen mit Bild */
export const DEVICE_IDS = Object.keys(DEVICES);

/** Katalog für Autoren: Kennung, Name und die Namen, die automatisch das Bild bekommen */
export const DEVICE_CATALOG = DEVICE_IDS.map((id) => ({ id, name: DEVICES[id].name, names: DEVICES[id].names }));

// ---------------------------------------------------------------------------
// Silbentrennung langer Gerätenamen („Kurbel­taschen­lampe“): weiche Trennstriche an den Wortfugen, damit ein Name nie mitten in einer Silbe bricht

const FUGEN = ["kurbel", "taschen", "lampe", "wind", "kraft", "anlage", "fahrrad", "dynamo", "elektro", "motor", "auto", "hand", "pumpe", "wasser", "kocher", "rad", "turm", "heiz", "lüfter", "kühl", "schrank", "bügel", "eisen", "akku", "schrauber", "tür", "klingel", "lager", "feuer", "feuerwerks", "rakete", "verbrennungs", "dampf", "turbine", "laut", "sprecher", "glüh", "herd", "platte", "gas", "schreib", "tisch", "solar", "zelle", "haar", "trockner", "lade", "säule", "licht", "batterie", "stau", "see", "mauer", "hoch", "behälter", "körper", "werk", "schloss", "spiel", "uhr", "dach", "boot", "schiff", "flug", "zeug", "bahn", "berg", "luft", "ballon", "rutsche", "bogen", "schuss", "feder", "pendel", "stab", "magnet", "kugel", "bahn", "mühle", "fern", "seher", "bild", "schirm", "mikro", "fon", "lauf"];

const trennCache = new Map<string, string>();

/** Zerlegung eines Wortes in bekannte Wortteile (wenige Teile bevorzugt), sonst null */
function zerlegen(word: string): string[] | null {
  const lower = word.toLowerCase();
  const best: (string[] | null)[] = Array(lower.length + 1).fill(null);
  best[0] = [];
  for (let end = 1; end <= lower.length; end++) {
    for (const part of FUGEN) {
      const start = end - part.length;
      if (start < 0 || best[start] === null || lower.slice(start, end) !== part) continue;
      const candidate = [...best[start]!, word.slice(start, end)];
      if (best[end] === null || candidate.length < best[end]!.length) best[end] = candidate;
    }
  }
  return best[lower.length];
}

/** Gerätename mit weichen Trennstrichen an den Fugen langer Wörter (nur zur Anzeige; Vergleiche und Beschriftungen nehmen den Namen selbst) */
export function trennen(name: string): string {
  const cached = trennCache.get(name);
  if (cached !== undefined) return cached;
  const out = name.replace(/\p{L}{9,}/gu, (word) => {
    const parts = zerlegen(word);
    return parts && parts.length > 1 ? parts.join("­") : word;
  });
  trennCache.set(name, out);
  return out;
}
