/**
 * Bildkodierung, Welle 3 (P2): bk1-zeile-fehler (F), bk2-graustufen-schreiben (T), bk2-stufen-und-bit (B),
 * bk3-bildgroesse-bits (T). Gleiche Zählweise wie in bildGeneratoren.ts und immer im Auftrag genannt: weiß = 0, schwarz = 1;
 * bei zwei Bit weiß 00, hellgrau 01, dunkelgrau 10, schwarz 11. Bildgröße nur in Pixel, Bit und Byte (kein Kilobyte),
 * Schwerpunkt Bit. Die Rückmeldungen für falsche Antworten stehen in rasterHilfe.ts; was dort aus dem Seed zurückgerechnet
 * werden muss (Lückenarten, Fragearten), liefern die Pläne `stufenLuecken` und `bildgroessePlan` von hier.
 */
import type { AufgabeB, AufgabeF, AufgabeT } from "./aufgaben";
import { STATION, bildFuer, gross, seedFuer } from "./bildGeneratoren";
import { zufallsbild } from "./pixelbilder";
import { rasterZeilen, rasterZuBits } from "./raster";
import type { WeitererGenerator } from "./weitereGeneratoren";
import { zufall, type Zufall } from "./zufall";

// ---------------------------------------------------------------------------
// BK1 · F: Welche Zeile stimmt nicht?

const FORMEN_FEHLER: readonly (readonly [number, number])[] = [[6, 5], [8, 6], [8, 6]];

function bk1ZeileFehler(seed: number): AufgabeF {
  const z = zufall(seedFuer(seed, "bk1-zeile-fehler"));
  const [b, h] = z.pick(FORMEN_FEHLER);
  const r = bildFuer(z, b, h, 1, 0.6);
  const richtig = rasterZeilen(r);
  const index = z.int(0, h - 1);
  const kuerzen = z.next() < 0.4;
  const stelle = z.int(0, b - 1);
  const alt = richtig[index];
  const neu = kuerzen ? alt.slice(0, stelle) + alt.slice(stelle + 1) : alt.slice(0, stelle) + (alt[stelle] === "0" ? "1" : "0") + alt.slice(stelle + 1);
  const tokens = richtig.map((zeile, i) => (i === index ? neu : zeile));
  return {
    id: "bk1-zeile-fehler",
    seed,
    format: "F",
    art: "sequenz",
    station: STATION,
    kompetenz: "BK1",
    titel: "Welche Zeile stimmt nicht?",
    auftrag: `Nutrotto hat dieses Bild als Bitfolge aufgeschrieben, aber eine Zeile stimmt nicht. Tippe sie an.`,
    regel: { titel: "So prüfst du die Zeilen:", schritte: ["Weiß ist 0, schwarz ist 1.", "Jede Zeile gehört zu einer Bildzeile, von oben nach unten."] },
    tipps: [
      "Vergleiche Zeile für Zeile mit dem Bild.",
      `Eine Zeile hat so viele Ziffern, wie das Bild breit ist, hier ${b}.`,
      kuerzen
        ? "Zähle die Ziffern in jeder Zeile. Eine Zeile hat nicht die richtige Länge."
        : "Alle Zeilen haben die richtige Länge. Zähle in jeder Zeile die Einsen und vergleiche mit den schwarzen Pixeln im Bild.",
    ],
    erklaerung: kuerzen
      ? `Zeile ${index + 1} hat nur ${b - 1} Ziffern, das Bild ist aber ${b} Pixel breit.`
      : `In Zeile ${index + 1} steht an einer Stelle ${neu[stelle] === "1" ? "eine 1, wo das Pixel weiß ist" : "eine 0, wo das Pixel schwarz ist"}.`,
    reiz: { art: "raster", raster: r, nummern: true },
    tokens,
    richtig,
    fehlerIndex: index,
    fehlerCode: "bildzeile-falsch",
  };
}

// ---------------------------------------------------------------------------
// BK2 · T: Das Graustufenbild als Bitfolge

const FORMEN_GRAU_SCHREIBEN: readonly (readonly [number, number])[] = [[3, 3], [4, 3], [5, 4]];

function bk2GraustufenSchreiben(seed: number): AufgabeT {
  const z = zufall(seedFuer(seed, "bk2-graustufen-schreiben"));
  const [b, h] = z.pick(FORMEN_GRAU_SCHREIBEN);
  const r = zufallsbild(z, b, h, 2);
  const bits = rasterZuBits(r);
  const zeile1 = rasterZeilen(r)[0];
  return {
    id: "bk2-graustufen-schreiben",
    seed,
    format: "T",
    station: STATION,
    kompetenz: "BK2",
    titel: "Das Graustufenbild als Bitfolge",
    auftrag: "Nutrottos Pixelwand zeigt vier Grautöne. Schreibe das Bild als Bitfolge auf.",
    regel: { titel: "So schreibst du das Bild auf:", schritte: ["Jedes Pixel hat zwei Ziffern: 00 weiß, 01 hellgrau, 10 dunkelgrau, 11 schwarz.", "Lies von links oben, Zeile für Zeile.", "Jede Bildzeile ist eine Zeile in deiner Eingabe."] },
    tipps: [
      "Ein Pixel braucht zwei Ziffern.",
      "Lies die oberste Zeile Pixel für Pixel und schreibe zu jedem Pixel seinen Zweierblock. Dann kommt die nächste Zeile.",
      `Die oberste Zeile beginnt so: ${zeile1.slice(0, 4)} … Schreibe sie zu Ende und mache mit der nächsten weiter.`,
    ],
    erklaerung: "Jedes Pixel hat zwei Ziffern. Deine Zeilen sind also doppelt so lang wie das Bild breit.",
    reiz: [{ art: "raster", raster: r, nummern: true }],
    eingabe: { label: "Bitfolge", platzhalter: "Nullen und Einsen", art: "bitzeilen", zeilen: h, breite: b, bitProPixel: 2 },
    erwartet: [bits],
  };
}

// ---------------------------------------------------------------------------
// BK2 · B: Wie viele Stufen, wie viele Bit?

/** Was in einer Lücke gefragt ist */
export type StufenLuecke =
  | { art: "stufen"; bit: number }
  | { art: "bit"; stufen: number }
  | { art: "byte"; bit: number }
  | { art: "wort" };

const S = (bit: number): StufenLuecke => ({ art: "stufen", bit });
const B = (stufen: number): StufenLuecke => ({ art: "bit", stufen });
const Y = (bit: number): StufenLuecke => ({ art: "byte", bit });
const W: StufenLuecke = { art: "wort" };

interface StufenVariante {
  teile: readonly (string | StufenLuecke)[];
  woerter: readonly string[];
}

/**
 * Vier Satzbaupläne mit wechselnden Zahlen: Bit → Stufen für drei aufeinanderfolgende Bitzahlen, dann Stufen → Bit
 * (bei 256 Stufen auch das Byte); oder Bit → Stufen und zweimal Stufen → Bit; oder die Regel „verdoppelt“.
 * Ablenker: die Bitzahl selbst, Bit mal 2, die Hälfte, ein Byte statt Bit.
 */
function stufenVariante(z: Zufall): StufenVariante {
  const plan = z.int(0, 3);
  const a = z.int(1, 4);
  const ziel = (ohne: readonly number[]) => z.pick([2, 3, 4, 5, 6, 8].filter((m) => !ohne.includes(m)));
  let teile: (string | StufenLuecke)[];
  if (plan <= 1) {
    const m = ziel([a, a + 1, a + 2]);
    teile = [`Mit ${a} Bit gibt es `, S(a), ` Stufen, mit ${a + 1} Bit `, S(a + 1), ` Stufen und mit ${a + 2} Bit `, S(a + 2), ` Stufen. Für ${2 ** m} Stufen braucht ein Pixel `, B(2 ** m), " Bit."];
    if (m === 8) teile.push(" Das ist genau ", Y(8), " Byte.");
  } else if (plan === 2) {
    const k = z.int(2, 5);
    const p = ziel([k, 8]);
    teile = [`Ein Pixel mit ${k} Bit hat `, S(k), ` Stufen. Für ${2 ** p} Stufen braucht ein Pixel `, B(2 ** p), " Bit. Für 256 Stufen braucht es ", B(256), " Bit. Das sind ", Y(8), " Byte."];
  } else {
    teile = [`Mit ${a} Bit gibt es ${2 ** a} Stufen. Mit ${a + 1} Bit gibt es `, S(a + 1), ` Stufen. Mit ${a + 2} Bit gibt es `, S(a + 2), " Stufen. Mit jedem Bit mehr ", W, " sich die Zahl der Stufen."];
  }
  const luecken = teile.filter((t): t is StufenLuecke => typeof t !== "string");
  const loesungen = luecken.map(luckeLoesung);
  const ablenker = luecken.flatMap((l) =>
    l.art === "stufen" ? [String(l.bit), String(2 * l.bit)] : l.art === "bit" ? [String(l.stufen / 2)] : l.art === "byte" ? ["8"] : ["verdreifacht", "halbiert"],
  );
  return { teile, woerter: [...new Set([...loesungen, ...ablenker])] };
}

const stufenWahl = (seed: number) => {
  const z = zufall(seedFuer(seed, "bk2-stufen-und-bit"));
  return { z, variante: stufenVariante(z) };
};

const luckeLoesung = (l: StufenLuecke): string =>
  l.art === "stufen" ? String(2 ** l.bit) : l.art === "bit" ? String(Math.log2(l.stufen)) : l.art === "byte" ? String(l.bit / 8) : "verdoppelt";

/** Die Lückenarten einer Aufgabe in der Reihenfolge der Lücken (für die Rückmeldungen in rasterHilfe.ts) */
export function stufenLuecken(seed: number): StufenLuecke[] {
  return stufenWahl(seed).variante.teile.filter((t): t is StufenLuecke => typeof t !== "string");
}

function bk2StufenUndBit(seed: number): AufgabeB {
  const { z, variante } = stufenWahl(seed);
  const luecken = variante.teile.filter((t): t is StufenLuecke => typeof t !== "string");
  const mitByte = luecken.some((l) => l.art === "byte");
  let nr = 0;
  const teile = variante.teile.map((t) => (typeof t === "string" ? t : { luecke: nr++ }));
  return {
    id: "bk2-stufen-und-bit",
    seed,
    format: "B",
    station: STATION,
    kompetenz: "BK2",
    titel: "Wie viele Stufen, wie viele Bit?",
    auftrag: "Nutrottos Pixelwand zeigt Graustufen. Je mehr Bit ein Pixel hat, desto mehr Stufen gibt es. Fülle die Lücken.",
    regel: { titel: "So geht es:", schritte: ["Ein Kärtchen darfst du auch zweimal nehmen."] },
    tipps: [
      "Jedes zusätzliche Bit verdoppelt die Zahl der Stufen.",
      "1 Bit hat 2 Stufen. 2 Bit haben 2 · 2 Stufen.",
      `Verdopple Schritt für Schritt: 2, 4, 8, 16, … Die erste Zahl gehört zu 1 Bit, die zweite zu 2 Bit.${mitByte ? " Ein Byte sind 8 Bit." : ""}`,
    ],
    erklaerung: "Jedes Bit mehr verdoppelt die Stufen. Darum wächst die Zahl so schnell: 2, 4, 8, 16 und weiter.",
    teile,
    wortliste: z.mischen([...variante.woerter]),
    loesung: luecken.map(luckeLoesung),
    buehne: { art: "raster", raster: { breite: 4, hoehe: 1, bitProPixel: 2, pixel: [0, 1, 2, 3] }, bits: "im-pixel" },
  };
}

// ---------------------------------------------------------------------------
// BK3 · T: Wie viele Bit braucht das Bild?

export interface BildgroessePlan {
  breite: number;
  hoehe: number;
  bitProPixel: 1 | 2;
  /** Was gefragt ist */
  frage: "bit" | "byte";
}

/** Breite, Höhe, Bit je Pixel und Frage einer Aufgabe (bk3-bildgroesse-bits) */
export function bildgroessePlan(seed: number): BildgroessePlan {
  const z = zufall(seedFuer(seed, "bk3-bildgroesse-bits"));
  const art = z.int(0, 2);
  if (art === 2) return { breite: 8 * z.int(3, 15), hoehe: 5 * z.int(2, 16), bitProPixel: 1, frage: "byte" };
  return { breite: 5 * z.int(4, 24), hoehe: 5 * z.int(2, 16), bitProPixel: art === 1 ? 2 : 1, frage: "bit" };
}

function bk3BildgroesseBits(seed: number): AufgabeT {
  const { breite: b, hoehe: h, bitProPixel: bpp, frage } = bildgroessePlan(seed);
  const pixel = b * h;
  const bit = pixel * bpp;
  const byte = bit / 8;
  const wert = frage === "byte" ? byte : bit;
  const auftrag =
    frage === "byte"
      ? `Nutrotto speichert ein Schwarzweißbild, ${b} Pixel breit und ${h} Pixel hoch. Wie viele Byte braucht es?`
      : bpp === 2
        ? `Nutrotto speichert ein Bild mit vier Graustufen, ${b} Pixel breit und ${h} Pixel hoch. Wie viele Bit braucht es?`
        : `Nutrotto speichert ein Schwarzweißbild, ${b} Pixel breit und ${h} Pixel hoch. Wie viele Bit braucht es?`;
  const regel =
    frage === "byte"
      ? { titel: "Zum Rechnen:", schritte: ["Weiß ist 0, schwarz ist 1, also 1 Bit je Pixel.", "Ein Byte sind 8 Bit."] }
      : bpp === 2
        ? { titel: "Zum Rechnen:", schritte: ["Jedes Pixel hat zwei Bit: 00 weiß, 01 hellgrau, 10 dunkelgrau, 11 schwarz."] }
        : { titel: "Zum Rechnen:", schritte: ["Weiß ist 0, schwarz ist 1, also 1 Bit je Pixel."] };
  const rechnung =
    frage === "byte"
      ? `${gross(b)} · ${gross(h)} = ${gross(pixel)} Pixel\nJedes Pixel braucht 1 Bit, also ${gross(bit)} Bit.\n${gross(bit)} : 8 = ${gross(byte)} Byte`
      : bpp === 2
        ? `${gross(b)} · ${gross(h)} = ${gross(pixel)} Pixel\n${gross(pixel)} · 2 = ${gross(bit)} Bit`
        : `${gross(b)} · ${gross(h)} = ${gross(pixel)} Pixel\nJedes Pixel braucht 1 Bit, also ${gross(bit)} Bit.`;
  return {
    id: "bk3-bildgroesse-bits",
    seed,
    format: "T",
    station: STATION,
    kompetenz: "BK3",
    titel: "Wie viel Speicher braucht das Bild?",
    auftrag,
    regel,
    tipps: [
      "Zähle erst die Pixel.",
      frage === "byte"
        ? "Pixel sind Breite mal Höhe. Bei 1 Bit je Pixel ist das schon die Zahl der Bit."
        : "Pixel sind Breite mal Höhe. Dann kommt es darauf an, wie viele Bit ein Pixel braucht.",
      frage === "byte"
        ? "Teile die Zahl der Bit durch 8. Ein Byte sind 8 Bit."
        : bpp === 2
          ? "Jedes Pixel braucht 2 Bit. Nimm die Zahl der Pixel mal 2."
          : "Bei 1 Bit je Pixel ist die Zahl der Bit gleich der Zahl der Pixel.",
    ],
    erklaerung: `Erst die Pixel, dann die Bit.\n${rechnung}`,
    reiz: [{ art: "text", text: `Bild: ${b} Pixel breit, ${h} Pixel hoch` }],
    eingabe: { label: frage === "byte" ? "Anzahl der Byte" : "Anzahl der Bit", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(wert)],
  };
}

export const BILD_GENERATOREN_2: readonly WeitererGenerator[] = [
  { id: "bk1-zeile-fehler", format: "F", kompetenz: "BK1", station: STATION, titel: "Welche Zeile stimmt nicht?", generator: bk1ZeileFehler },
  { id: "bk2-graustufen-schreiben", format: "T", kompetenz: "BK2", station: STATION, titel: "Das Graustufenbild als Bitfolge", generator: bk2GraustufenSchreiben },
  { id: "bk2-stufen-und-bit", format: "B", kompetenz: "BK2", station: STATION, titel: "Wie viele Stufen, wie viele Bit?", generator: bk2StufenUndBit, reihenfolge: -1 },
  { id: "bk3-bildgroesse-bits", format: "T", kompetenz: "BK3", station: STATION, titel: "Wie viel Speicher braucht das Bild?", generator: bk3BildgroesseBits },
];
