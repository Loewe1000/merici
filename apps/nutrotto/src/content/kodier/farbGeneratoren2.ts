/**
 * Farbkodierung, Welle 2: das Lampen-Labor (RG1, neues Gerät „lampen“) und die Grautreppe (RG3).
 * Jede Aufgabe entsteht rein aus einem Seed. In RGB ist Schwarz 000000 und Weiß FFFFFF (Helligkeit), unabhängig von der
 * Zählweise der Bildkodierung.
 */
import type { AufgabeE, AufgabeZ } from "./aufgaben";
import { lampenName } from "./lampenHilfe";
import type { WeitererGenerator } from "./weitereGeneratoren";
import { zufall, type Zufall } from "./zufall";
import { zuBasis } from "./zahlen";

const STATION = "Farbmischer";

/** Seed je Übung mischen: Sonst ziehen alle Übungen bei gleichem Seed dasselbe. */
const seedFuer = (seed: number, id: string): number => {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (seed ^ h) >>> 0;
};

// ---------------------------------------------------------------------------
// RG1 · E: Das Lampen-Labor

interface LampenZiel {
  lampen: readonly [number, number, number];
  /** Satzende nach „dass die Bühne …“ */
  wie: string;
  erklaerung: string;
}

const ZIELE: Readonly<Record<string, LampenZiel>> = {
  Rot: { lampen: [1, 0, 0], wie: "rot leuchtet", erklaerung: "Ein Scheinwerfer allein leuchtet in seiner eigenen Farbe." },
  Grün: { lampen: [0, 1, 0], wie: "grün leuchtet", erklaerung: "Ein Scheinwerfer allein leuchtet in seiner eigenen Farbe." },
  Blau: { lampen: [0, 0, 1], wie: "blau leuchtet", erklaerung: "Ein Scheinwerfer allein leuchtet in seiner eigenen Farbe." },
  Gelb: {
    lampen: [1, 1, 0],
    wie: "gelb leuchtet",
    erklaerung: "Rot und Grün ergeben Gelb. Es gibt kein gelbes Licht, dein Auge macht Gelb daraus.",
  },
  Cyan: { lampen: [0, 1, 1], wie: "in Cyan leuchtet", erklaerung: "Grün und Blau ergeben Cyan, ein helles Blaugrün." },
  Magenta: { lampen: [1, 0, 1], wie: "in Magenta leuchtet", erklaerung: "Rot und Blau ergeben Magenta, ein leuchtendes Pink." },
  Weiß: { lampen: [1, 1, 1], wie: "weiß leuchtet", erklaerung: "Wenn alle drei Lampen voll leuchten, mischt sich das Licht zu Weiß." },
  Schwarz: { lampen: [0, 0, 0], wie: "ganz dunkel ist (Schwarz)", erklaerung: "Schwarz ist kein Licht. Dafür bleiben alle drei Lampen aus." },
};

/** Gelb, Cyan, Magenta und Weiß doppelt, weil dort das Lernen passiert; benachbarte Einträge (auch Ende und Anfang) sind verschieden. */
const REIHE: readonly string[] = ["Gelb", "Rot", "Cyan", "Grün", "Magenta", "Blau", "Weiß", "Gelb", "Schwarz", "Cyan", "Magenta", "Weiß"];

const ANZAHL_WORT = ["keine Lampe", "eine Lampe", "zwei Lampen", "drei Lampen"] as const;

function rg1LampenLabor(seed: number): AufgabeE {
  const z = zufall(seedFuer(seed, "rg1-lampen-labor"));
  const name = REIHE[((Math.floor(seed) % REIHE.length) + REIHE.length) % REIHE.length];
  const ziel = ZIELE[name];
  const anzahl = ziel.lampen.reduce((s, x) => s + x, 0);
  // Der Start ist nie schon die Lösung: alle aus, bei Schwarz eine zufällige Lampe an
  const start = name === "Schwarz" ? startMit(z) : [0, 0, 0];
  const [t1, t2] =
    name === "Schwarz"
      ? ["Schalte eine Lampe an und sieh, was die Bühne zeigt.", "Licht macht die Bühne heller. Wie dunkel ist sie, wenn gar kein Licht da ist?"]
      : anzahl === 1
        ? [
            "Probiere erst jede Lampe einzeln und schau, welche Farbe entsteht.",
            "Zwei Lampen zusammen mischen eine neue Farbe. Gesucht ist hier aber eine Farbe, die eine Lampe allein macht.",
          ]
        : ["Probiere erst jede Lampe einzeln und schau, welche Farbe entsteht.", "Schalte jetzt zwei Lampen zusammen an. Das Licht mischt sich."];
  const zahlen = ziel.lampen.map((x) => (x ? 255 : 0));
  return {
    id: "rg1-lampen-labor",
    seed,
    format: "E",
    station: STATION,
    kompetenz: "RG1",
    titel: "Das Lampen-Labor",
    auftrag: `Nutrottos Bühne hat drei Scheinwerfer. Schalte sie so, dass die Bühne ${ziel.wie}.`,
    regel: { titel: "Zum Mischen:", schritte: ["Die Scheinwerfer sind Rot, Grün und Blau.", "Das Licht von mehreren Scheinwerfern mischt sich."] },
    tipps: [t1, t2, `Das Ziel braucht ${ANZAHL_WORT[anzahl]}.`],
    erklaerung: `${ziel.erklaerung}\nIn Zahlen heißt an 255 und aus 0.`,
    geraet: "lampen",
    zielRgb: zahlen as unknown as readonly [number, number, number],
    zielName: lampenName(ziel.lampen),
    start,
  };
}

/** Eine Lampe zufällig wählen, die bei Schwarz zu Beginn leuchtet */
function startMit(z: Zufall): number[] {
  const an = z.int(0, 2);
  return [0, 1, 2].map((i) => (i === an ? 1 : 0));
}

// ---------------------------------------------------------------------------
// RG3 · Z: Die Grautreppe

/** Der Hex-Block eines Grautons: Stufe k hat den Block kk und den Wert 17 · k */
const grauBlock = (k: number): string => zuBasis(k * 17, 16, 2);

function rg3Grautreppe(seed: number): AufgabeZ {
  const z = zufall(seedFuer(seed, "rg3-grautreppe"));
  // Vier verschiedene Stufen aus 1 bis 14, Abstand mindestens 2 (die Flächen bleiben unterscheidbar)
  let stufen: number[] = [];
  for (let i = 0; i < 200; i++) {
    const kandidat = z.auswahl(Array.from({ length: 14 }, (_, k) => k + 1), 4).sort((x, y) => x - y);
    if (kandidat.every((k, j) => j === 0 || k - kandidat[j - 1] >= 2)) {
      stufen = kandidat;
      break;
    }
  }
  if (stufen.length !== 4) stufen = [2, 5, 9, 13];
  // Gelegentlich wird die dunkelste Karte durch 00 (Schwarz) oder die hellste durch FF (Weiß) ersetzt, nie beide
  const r = z.next();
  if (r < 0.15) stufen[0] = 0;
  else if (r < 0.3) stufen[3] = 15;

  const codes = stufen.map((k) => `#${grauBlock(k).repeat(3)}`);
  const werte = stufen.map((k) => k * 17);
  // Die Reihenfolge links ist nie von dunkel nach hell
  let linksReihe = z.mischen([0, 1, 2, 3]);
  while (linksReihe.every((x, i) => x === i)) linksReihe = z.mischen([0, 1, 2, 3]);
  const rechtsReihe = z.mischen([0, 1, 2, 3]);
  const links = linksReihe.map((i) => ({ id: `h${i}`, anzeige: { art: "text" as const, text: codes[i] } }));
  const rechts = rechtsReihe.map((i) => ({
    id: `g${i}`,
    anzeige: { art: "farbe" as const, rgb: [werte[i], werte[i], werte[i]] as const, zeigeZahlen: true },
  }));
  // Beispiel für den Tipp: eine Stufe, die auf keiner Karte vorkommt
  const frei = Array.from({ length: 14 }, (_, k) => k + 1).filter((k) => !stufen.includes(k));
  const bsp = z.pick(frei);
  const bspZiffer = zuBasis(bsp, 16, 1);
  const mitteIndex = 1;
  const normal = stufen.find((k) => k > 0 && k < 15) ?? stufen[1];
  return {
    id: "rg3-grautreppe",
    seed,
    format: "Z",
    station: STATION,
    kompetenz: "RG3",
    titel: "Die Grautreppe",
    auftrag:
      "Nutrotto hat vier Grautöne für seine Treppe gestickt. Ordne jedem Hex-Code die passende Fläche mit ihren Zahlen zu. Wo steckt das Muster?",
    tipps: [
      "Ein Block wie 77 steht für eine Zahl. Je größer die Ziffer, desto größer die Zahl.",
      `Rechne einen Block mit zwei gleichen Ziffern so: ${bspZiffer}${bspZiffer} ist ${bsp} · 16 + ${bsp}.`,
      `Nur eine Fläche hat die Zahl ${werte[mitteIndex]}. Welcher Code passt dazu?`,
    ],
    erklaerung: `Bei Grau sind alle drei Blöcke gleich. Ein Block wie ${zuBasis(normal, 16, 1)}${zuBasis(normal, 16, 1)} ist ${normal} · 16 + ${normal} = ${normal * 17}, das ist ${normal} · 17.`,
    links,
    rechts,
    loesung: Object.fromEntries([0, 1, 2, 3].map((i) => [`h${i}`, `g${i}`])),
    tafel: "hex",
    hinweis: "Vergleiche die erste Ziffer. Welcher Code hat die größte, welche Fläche die größte Zahl?",
  };
}

export const FARB2_EINTRAEGE: readonly WeitererGenerator[] = [
  { id: "rg1-lampen-labor", format: "E", kompetenz: "RG1", station: STATION, titel: "Das Lampen-Labor", generator: rg1LampenLabor, reihenfolge: -2 },
  { id: "rg3-grautreppe", format: "Z", kompetenz: "RG3", station: STATION, titel: "Die Grautreppe", generator: rg3Grautreppe, reihenfolge: -1 },
];
