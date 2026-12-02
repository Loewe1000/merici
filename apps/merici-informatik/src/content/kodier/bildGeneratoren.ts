/**
 * Bildkodierung (Pixelwand): Generatoren der Übungen BK1 bis BK3. Jede Aufgabe entsteht rein aus einem Seed.
 * Zählweise wie im Unterricht und immer im Auftrag genannt: weiß = 0, schwarz = 1; bei zwei Bit weiß 00, hellgrau 01,
 * dunkelgrau 10, schwarz 11. Bildgröße nur in Pixel, Bit und Byte.
 */
import type { AufgabeB, AufgabeE, AufgabeS, AufgabeT } from "./aufgaben";
import { MOTIVE, motivRaster, uebungsBild, unterscheidbar, zufallsbild } from "./pixelbilder";
import { STUFEN_NAMEN, bitsZuRaster, pixelBits, rasterZuBits, type Raster } from "./raster";
import type { WeitererGenerator } from "./weitereGeneratoren";
import { zufall, type Zufall } from "./zufall";

/** „ein Baum“ → „einen Baum“ (Akkusativ der männlichen Motive) */
const akkusativ = (mit: string) => mit.replace(/^ein (Pfeil|Stern|Baum)$/, "einen $1");

export const STATION = "Pixelwand";

/** Seed je Übung mischen: Sonst ziehen alle Übungen bei gleichem Seed dasselbe Bild. */
export const seedFuer = (seed: number, id: string): number => {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (seed ^ h) >>> 0;
};

const ORDNUNG = ["zweite", "dritte", "vierte", "fünfte", "sechste", "siebte", "achte", "neunte", "zehnte"] as const;
/** „Der dritte Block“ aus dem Index (ab 0) */
const ordnung = (index: number): string => (index >= 1 && index <= ORDNUNG.length ? ORDNUNG[index - 1] : `${index + 1}.`);

/** Große Zahlen mit festem Leerzeichen als Tausendertrenner (steht in Wortlisten; das Leerzeichen bricht nicht um) */
export const gross = (n: number): string => (n >= 10000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : String(n));

/** Ein Übungsbild mit den Eigenschaften, die man zum Unterscheiden der Fehler braucht (nie leer, spaltenweise anders) */
export function bildFuer(z: Zufall, breite: number, hoehe: number, bitProPixel: 1 | 2, motivAnteil = 0.6): Raster {
  for (let i = 0; i < 50; i++) {
    const r = uebungsBild(z, breite, hoehe, bitProPixel, motivAnteil);
    if (unterscheidbar(r)) return r;
  }
  return zufallsbild(z, breite, hoehe, bitProPixel);
}

// ---------------------------------------------------------------------------
// BK1 · E: Die Bitfolge ausmalen

const FORMEN_AUSMALEN: readonly (readonly [number, number])[] = [[4, 4], [5, 4], [6, 5], [8, 6]];

function bk1BildAusmalen(seed: number): AufgabeE {
  const z = zufall(seedFuer(seed, "bk1-bild-ausmalen"));
  const [b, h] = z.pick(FORMEN_AUSMALEN);
  const r = bildFuer(z, b, h, 1);
  const bits = rasterZuBits(r);
  return {
    id: "bk1-bild-ausmalen",
    seed,
    format: "E",
    station: STATION,
    kompetenz: "BK1",
    titel: "Die Pixelwand leuchtet",
    auftrag: `Nutrotto schickt ein Bild an seine Pixelwand. Es kommen nur Nullen und Einsen an. Das Bild ist ${b} Pixel breit. Male es.`,
    regel: { titel: "So liest du die Bitfolge:", schritte: ["0 heißt weiß, 1 heißt schwarz.", "Lies von links oben, Zeile für Zeile.", `Jede Zeile hat ${b} Ziffern.`] },
    tipps: [
      "Teile die Folge in Stücke. Jedes Stück ist eine Zeile. Das Raster zeigt dir, wie viele Zeilen das Bild hat.",
      `Eine Zeile hat so viele Ziffern, wie das Bild breit ist, hier ${b}. Der Bit-Strom zeigt dir jetzt die Zeilen.`,
      `Die ersten ${b} Ziffern sind die oberste Zeile: ${bits.slice(0, b)}. Male sie, dann die nächste.`,
    ],
    erklaerung: "Die Breite sagt, nach wie vielen Ziffern eine neue Zeile beginnt. Die Zahl der Zeilen ergibt sich dann von selbst.",
    geraet: "raster",
    raster: r,
    bitfolge: bits,
    breiteGenannt: true,
    zeigeBitStrom: "durchgehend",
  };
}

// ---------------------------------------------------------------------------
// BK1 · T: Das Bild als Bitfolge aufschreiben

const FORMEN_SCHREIBEN: readonly (readonly [number, number])[] = [[4, 4], [5, 5], [6, 5], [8, 6]];

function bk1BitfolgeSchreiben(seed: number): AufgabeT {
  const z = zufall(seedFuer(seed, "bk1-bitfolge-schreiben"));
  const [b, h] = z.pick(FORMEN_SCHREIBEN);
  const r = bildFuer(z, b, h, 1, 0.5);
  const bits = rasterZuBits(r);
  const anfang = bits.slice(0, Math.min(4, b - 1));
  return {
    id: "bk1-bitfolge-schreiben",
    seed,
    format: "T",
    station: STATION,
    kompetenz: "BK1",
    titel: "Das Bild als Bitfolge",
    auftrag: "Nutrotto will dieses Bild speichern. Schreibe es als Bitfolge auf.",
    regel: { titel: "So schreibst du das Bild auf:", schritte: ["Weiß ist 0, schwarz ist 1.", "Lies von links oben, Zeile für Zeile.", "Jede Bildzeile ist eine Zeile in deiner Eingabe."] },
    tipps: [
      "Beginne links oben. Für jedes Pixel gehört eine Ziffer in die Bitfolge.",
      "Eine Zeile des Bildes ist eine Zeile der Eingabe. Weiß schreibst du als 0, schwarz als 1.",
      `Die oberste Zeile beginnt so: ${anfang} … Schreibe die Zeile zu Ende und mache mit der nächsten weiter.`,
    ],
    erklaerung: "Du schreibst die Zeilen von oben nach unten hintereinander. So wird aus dem Bild eine einzige Folge.",
    reiz: [{ art: "raster", raster: r, nummern: true }],
    eingabe: { label: "Bitfolge", platzhalter: "Nullen und Einsen", art: "bitzeilen", zeilen: h, breite: b, bitProPixel: 1 },
    erwartet: [bits],
  };
}

// ---------------------------------------------------------------------------
// BK1 · S: Welche Breite macht aus der Folge das Bild?

const BREITEN_WAHL = [4, 6, 8, 12, 16] as const;

function bk1BreiteWaehlen(seed: number): AufgabeS {
  const z = zufall(seedFuer(seed, "bk1-breite-waehlen"));
  const motiv = z.pick(MOTIVE);
  const r = motivRaster(motiv);
  const bits = rasterZuBits(r);
  const n = bits.length;
  const breiten = z.mischen([r.breite, ...z.auswahl(BREITEN_WAHL.filter((w) => w !== r.breite), 3)]);
  const optionen = breiten.map((w) => {
    const gelesen = bitsZuRaster(bits, w, 1) as Raster;
    const richtig = w === r.breite;
    return {
      id: `b${w}`,
      anzeige: { art: "raster" as const, raster: gelesen, beschriftung: `Breite ${w}` },
      text: `Breite ${w}`,
      ...(richtig
        ? {}
        : {
            hinweis: `Mit Breite ${w} geht die Rechnung auf (${n} = ${w} · ${n / w}), aber das Bild ist kein ${motiv.nomen}. Lies die Zeilen.`,
            fehlercode: "breite-falsch",
          }),
    };
  });
  return {
    id: "bk1-breite-waehlen",
    seed,
    format: "S",
    station: STATION,
    kompetenz: "BK1",
    titel: "Was fehlt? Die Breite",
    auftrag: `Nutrotto hat ${akkusativ(motiv.mit)} gespeichert und die Breite vergessen. Die Bitfolge hat ${n} Ziffern. Mit welcher Breite wird es ${motiv.mit}? Weiß ist 0, schwarz ist 1.`,
    tipps: [
      "Dieselben Ziffern können zu ganz verschiedenen Bildern werden. Es kommt auf die Breite an.",
      `Die Breite muss in die Zahl der Ziffern passen. Teile die ${n}: Welche Breiten gehen auf?`,
      `Sieh dir jedes Bild an: Welches zeigt ${akkusativ(motiv.mit)}? Achte auf die oberste Zeile.`,
    ],
    erklaerung: "Dieselben Ziffern ergeben bei jeder Breite ein anderes Bild. Darum gehört zu einem Bild immer die Breite.",
    reiz: { art: "bitstrom", bits },
    optionen,
    richtig: `b${r.breite}`,
  };
}

// ---------------------------------------------------------------------------
// BK2 · E: Vier Graustufen ausmalen

const FORMEN_GRAU: readonly (readonly [number, number])[] = [[3, 3], [4, 3], [5, 4], [5, 6]];

function bk2GraustufenAusmalen(seed: number): AufgabeE {
  const z = zufall(seedFuer(seed, "bk2-graustufen-ausmalen"));
  const [b, h] = z.pick(FORMEN_GRAU);
  const r = zufallsbild(z, b, h, 2);
  const bits = rasterZuBits(r);
  const pixel = r.pixel;
  const k = Math.max(1, pixel.findIndex((w) => w !== pixel[0]));
  const bsp = (i: number) => `${pixelBits(pixel[i], 2)}, das ist ${STUFEN_NAMEN[pixel[i]]}`;
  return {
    id: "bk2-graustufen-ausmalen",
    seed,
    format: "E",
    station: STATION,
    kompetenz: "BK2",
    titel: "Vier Graustufen",
    auftrag: `Jetzt zeigt die Pixelwand vier Grautöne. Das Bild ist ${b} Pixel breit. Male es.`,
    regel: { titel: "So liest du die Bitfolge:", schritte: ["Zwei Ziffern sind ein Pixel.", "00 weiß, 01 hellgrau, 10 dunkelgrau, 11 schwarz.", "Lies von links oben, Zeile für Zeile."] },
    tipps: [
      "Immer zwei Ziffern gehören zu einem Pixel.",
      `Teile die Folge in Zweierblöcke. Der Bit-Strom zeigt dir jetzt die Blöcke und die Zeilen: ${b} Pixel je Zeile.`,
      `Der erste Block ist ${bsp(0)}. Der ${ordnung(k)} Block ist ${bsp(k)}.`,
    ],
    erklaerung: "Erst Zweierblöcke bilden, dann nach der Breite in Zeilen teilen. Ein Block ist immer ein Pixel.",
    geraet: "raster",
    raster: r,
    bitfolge: bits,
    breiteGenannt: true,
    zeigeBitStrom: "durchgehend",
  };
}

// ---------------------------------------------------------------------------
// BK3 · B: Wie groß ist das Bild?

function bk3BildgroesseLuecken(seed: number): AufgabeB {
  const z = zufall(seedFuer(seed, "bk3-bildgroesse-luecken"));
  const sonder = z.int(0, 9) === 0;
  const zweiBit = !sonder && z.int(0, 2) === 0;
  const mitByte = !sonder && z.int(0, 3) === 0;
  const bpp = zweiBit ? 2 : 1;
  let b = sonder ? 1920 : z.int(4, 16);
  let h = sonder ? 1080 : z.int(3, 12);
  if (mitByte) for (let i = 0; i < 200 && (b * h * bpp) % 8 !== 0; i++) { b = z.int(4, 16); h = z.int(3, 12); }
  const pixel = b * h;
  const bit = pixel * bpp;
  const byte = bit / 8;
  const summe = b + h;
  const raster: Raster | undefined = sonder ? undefined : zufallsbild(z, b, h, bpp);
  const woerter = [...new Set([b, h, pixel, summe, pixel * 2, pixel * 4, ...(sonder ? [3000, 207360, 20736000] : []), ...(mitByte ? [byte] : [])])];
  const wortliste = z.mischen(woerter.map(gross));
  const loesung = [gross(b), gross(h), gross(pixel), gross(bit), ...(mitByte ? [gross(byte)] : [])];
  return {
    id: "bk3-bildgroesse-luecken",
    seed,
    format: "B",
    station: STATION,
    kompetenz: "BK3",
    titel: "Wie groß ist das Bild?",
    auftrag: "Nutrotto will wissen, wie viel Speicher dieses Bild braucht. Fülle die Lücken mit Zahlen aus der Liste.",
    regel: { titel: "So geht es:", schritte: ["Eine Zahl darfst du auch zweimal nehmen."] },
    tipps: [
      "Zähle erst die Pixel, dann die Bit.",
      "Die Zahl der Pixel ist die Breite mal die Höhe. Addieren hilft hier nicht.",
      mitByte
        ? "Pixel mal Bit je Pixel gibt die Bit. Ein Byte sind 8 Bit: Teile die Zahl der Bit durch 8."
        : bpp === 2
          ? "Jedes Pixel braucht 2 Bit. Nimm die Zahl der Pixel mal 2."
          : "Bei 1 Bit je Pixel ist die Zahl der Bit gleich der Zahl der Pixel.",
    ],
    erklaerung: "Die Pixel zählst du mit Breite mal Höhe, nicht mit plus. Dann kommt es darauf an, wie viele Bit ein Pixel braucht.",
    teile: [
      "Das Bild ist ",
      { luecke: 0 },
      " Pixel breit und ",
      { luecke: 1 },
      " Pixel hoch. Es hat Breite mal Höhe, also ",
      { luecke: 2 },
      ` Pixel. Jedes Pixel braucht ${bpp} Bit. Das Bild braucht ${bpp === 2 ? "also " : ""}`,
      { luecke: 3 },
      " Bit.",
      ...(mitByte ? [" Das sind ", { luecke: 4 }, " Byte."] : []),
    ],
    wortliste,
    loesung,
    buehne: raster ? { art: "raster", raster } : { art: "text", text: "Ein Bildschirm mit 1920 mal 1080 Pixeln" },
  };
}

export const BILD_GENERATOREN: readonly WeitererGenerator[] = [
  { id: "bk1-bild-ausmalen", format: "E", kompetenz: "BK1", station: STATION, titel: "Die Pixelwand leuchtet", generator: bk1BildAusmalen },
  { id: "bk1-bitfolge-schreiben", format: "T", kompetenz: "BK1", station: STATION, titel: "Das Bild als Bitfolge", generator: bk1BitfolgeSchreiben },
  { id: "bk1-breite-waehlen", format: "S", kompetenz: "BK1", station: STATION, titel: "Was fehlt? Die Breite", generator: bk1BreiteWaehlen },
  { id: "bk2-graustufen-ausmalen", format: "E", kompetenz: "BK2", station: STATION, titel: "Vier Graustufen", generator: bk2GraustufenAusmalen },
  { id: "bk3-bildgroesse-luecken", format: "B", kompetenz: "BK3", station: STATION, titel: "Wie groß ist das Bild?", generator: bk3BildgroesseLuecken },
];
