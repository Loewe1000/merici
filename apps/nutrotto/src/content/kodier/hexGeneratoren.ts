/**
 * Generatoren der Hexadezimal-Übungen aus Welle 1: Hex nach dezimal (HX3), Binär nach Hex (HX1) und der Hex-Farbcode
 * zurückgerechnet (RG3). Das Hex-Lesen benutzt den Baustein „Hex lesen im StellenFeld“ (R, art „stellen“, Basis 16,
 * Modus „lesen“, siehe pruefen.ts `hexLesenSoll`). Die Rückmeldungen zu den Fehlerarten stehen in hexLesenHilfe.ts.
 * Kein ASCII in diesen Übungen (ASCII hat ein eigenes Unterkapitel).
 */
import type { AufgabeR, AufgabeS, AufgabeT } from "./aufgaben";
import { FARBEN } from "./generatoren";
import type { Katalogeintrag } from "./katalog";
import { zufall, type Zufall } from "./zufall";
import { ZIFFERN, zuBasis } from "./zahlen";

/** Seed je Übung mischen: Sonst ziehen alle Hex-Übungen bei gleichem Seed dieselbe Zahl. */
const seedFuer = (seed: number, id: string): number => {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (seed ^ h) >>> 0;
};

const KANAL = ["Rot", "Grün", "Blau"] as const;

/** Linke und rechte Ziffer (Wert 0 bis 15) eines Hex-Bytes. Die linke ist nie 0 (außer `nullLinks`), beide sind nie gleich. */
function ziffernPaar(z: Zufall, nullLinks = false): [number, number] {
  const c = z.next();
  let l: number;
  let r: number;
  do {
    if (nullLinks && c < 0.15) {
      l = 0;
      r = z.int(1, 15);
    } else {
      const k = nullLinks ? (c - 0.15) / 0.85 : c;
      if (k < 0.25) {
        l = z.int(1, 9);
        r = z.int(0, 9);
      } else if (k < 0.55) {
        l = z.int(1, 9);
        r = z.int(10, 15);
      } else if (k < 0.8) {
        l = z.int(10, 15);
        r = z.int(0, 9);
      } else if (k < 0.95) {
        l = z.int(10, 15);
        r = z.int(10, 15);
      } else {
        l = z.int(1, 15);
        r = 0;
      }
    }
  } while (l === r);
  return [l, r];
}

/** Ein Hex-Byte als Beispiel im Tipp: nie das Byte der Aufgabe. */
const BEISPIELE = ["4C", "2E", "9A", "D3", "F5", "7B"] as const;
const beispielFuer = (hex: string): string => BEISPIELE.find((b) => b !== hex)!;

/** „die linke Ziffer 4“ oder „die linke Ziffer C (Wert 12)“ */
const ziffer = (seite: "linke" | "rechte", d: string): string => {
  const w = parseInt(d, 16);
  return `die ${seite} Ziffer ${d}${w > 9 ? ` (Wert ${w})` : ""}`;
};

/** HX3 · R: Hex-Byte mit der Stellenwerttabelle (16er und 1er) in eine Dezimalzahl umrechnen. */
function hx3Stellenwerte(seed: number): AufgabeR {
  const z = zufall(seedFuer(seed, "hx3-hex-stellenwerte"));
  const [l, r] = ziffernPaar(z);
  const zahl = l * 16 + r;
  const hex = zuBasis(zahl, 16, 2);
  const ex = beispielFuer(hex);
  const [el, er] = [parseInt(ex[0], 16), parseInt(ex[1], 16)];
  return {
    id: "hx3-hex-stellenwerte",
    seed,
    format: "R",
    art: "stellen",
    station: "Hexpult",
    kompetenz: "HX3",
    titel: "Die Hex-Stellenwerttabelle",
    auftrag: `Nutrotto liest im Speicher das Hex-Byte ${hex}. Wie viel ist das als Zahl?`,
    regel: { titel: "So rechnest du:", schritte: ["Schreibe zu jeder Ziffer ihren Wert.", "Rechne Wert mal Stellenwert.", "Addiere die beiden Beiträge."] },
    tipps: [
      "Die linke Ziffer steht an der 16er-Stelle, die rechte an der 1er-Stelle. Der Beitrag ist Wert mal Stellenwert.",
      "Mach aus jeder Ziffer erst eine Zahl von 0 bis 15. A ist 10, B ist 11, C ist 12, D ist 13, E ist 14, F ist 15. Die Tafel zeigt es.",
      `Zum Beispiel trägt bei ${ex} ${ziffer("linke", ex[0])} den Beitrag ${el} · 16 = ${el * 16}. Die rechte Ziffer ${ex[1]}${er > 9 ? ` (Wert ${er})` : ""} trägt ${er} · 1 = ${er} bei. Zusammen sind das ${el * 16 + er}.`,
    ],
    erklaerung: "Die linke Ziffer steht an der 16er-Stelle und zählt 16 mal, die rechte steht an der 1er-Stelle und zählt 1 mal.",
    zahl,
    basis: 16,
    stellen: 2,
    modus: "lesen",
    summe: true,
    tafel: "hex",
  };
}

/** HX3 · T: Ein Hex-Byte frei als Dezimalzahl schreiben. */
function hx3NachDezimal(seed: number): AufgabeT {
  const z = zufall(seedFuer(seed, "hx3-hex-nach-dezimal"));
  const u = z.next();
  let [l, r] = ziffernPaar(z);
  // 10 % rechte Ziffer 0 (A0), 10 % gleiche Ziffer links und rechts (77)
  if (u < 0.1) [l, r] = [z.int(1, 15), 0];
  else if (u < 0.2) {
    l = z.int(1, 15);
    r = l;
  }
  const zahl = l * 16 + r;
  const hex = zuBasis(zahl, 16, 2);
  const ex = beispielFuer(hex);
  const [el, er] = [parseInt(ex[0], 16), parseInt(ex[1], 16)];
  return {
    id: "hx3-hex-nach-dezimal",
    seed,
    format: "T",
    station: "Hexpult",
    kompetenz: "HX3",
    titel: "Hex-Byte als Zahl",
    auftrag: "Nutrottos Speicher zeigt dieses Hex-Byte. Welche Dezimalzahl steckt dahinter? Schreibe die Zahl auf.",
    tipps: [
      "Die linke Ziffer zählt 16 mal, die rechte Ziffer zählt 1 mal.",
      "Wandle erst jede Ziffer in eine Zahl von 0 bis 15 um (A ist 10 bis F ist 15). Multipliziere dann die linke Ziffer mit 16.",
      `Zum Beispiel ist ${ex} gleich ${el} · 16 + ${er}, also ${el * 16 + er}. Rechne dein Byte genauso.`,
    ],
    erklaerung: "Die linke Ziffer steht an der 16er-Stelle und zählt 16 mal. Ein Buchstabe ist dabei erst eine Zahl von 10 bis 15.",
    reiz: [{ art: "text", text: hex }],
    eingabe: { label: "Dezimalzahl", platzhalter: "ganze Zahl", art: "zahl" },
    erwartet: [String(zahl)],
    tafel: "hex",
    hinweis: "Rechne die linke Ziffer mal 16 und addiere die rechte Ziffer. Buchstaben sind Zahlen von 10 bis 15.",
  };
}

/** Ein Block mit vier Bit: die Einsen als Summe der Stellenwerte („8 + 2 + 1“) */
const blockSumme = (wert: number): string => {
  const teile = [8, 4, 2, 1].filter((g) => wert & g);
  return teile.length ? teile.join(" + ") : "0";
};

/** HX1 · T: Acht Bit als Hex-Byte mit zwei Ziffern schreiben. */
function hx1BitsNachHex(seed: number): AufgabeT {
  const z = zufall(seedFuer(seed, "hx1-bits-nach-hex"));
  const u = z.next();
  let l: number;
  let r: number;
  if (u < 0.02) [l, r] = [0, 0];
  else if (u < 0.04) [l, r] = [15, 15];
  else {
    const c = z.next();
    do {
      if (c < 0.25) {
        l = z.int(10, 15);
        r = z.int(10, 15);
      } else if (c < 0.8125) {
        const buchstabe = z.int(10, 15);
        const zahlZiffer = z.int(0, 9);
        [l, r] = z.next() < 0.5 ? [buchstabe, zahlZiffer] : [zahlZiffer, buchstabe];
      } else {
        l = z.int(0, 9);
        r = z.int(0, 9);
      }
    } while (l === 0 && r === 0);
  }
  const bin = zuBasis(l * 16 + r, 2, 8);
  const hex = zuBasis(l * 16 + r, 16, 2);
  const mitLuecke = z.next() >= 0.25;
  const reiz = mitLuecke ? `${bin.slice(0, 4)} ${bin.slice(4)}` : bin;
  // Beispielblock im Tipp: nie ein Block der Aufgabe
  const bsp = [14, 12, 13, 11, 10, 15].find((w) => w !== l && w !== r)!;
  return {
    id: "hx1-bits-nach-hex",
    seed,
    format: "T",
    station: "Hexpult",
    kompetenz: "HX1",
    titel: "Bitmuster als Hex-Byte",
    auftrag: "Nutrottos Lichterkette zeigt acht Bit. Schreibe sie als Hex-Byte mit zwei Ziffern. Teile zuerst in zwei Viererblöcke.",
    tipps: [
      "Jeder Viererblock ist eine Hex-Ziffer. Der linke Block ergibt die linke Ziffer.",
      "Addiere in jedem Block die Stellenwerte 8, 4, 2 und 1 der Einsen. Das ergibt eine Zahl von 0 bis 15. Ab 10 schreibst du einen Buchstaben.",
      `Zum Beispiel ist ${zuBasis(bsp, 2, 4)} = ${blockSumme(bsp)} = ${bsp}, und ${bsp} ist ${ZIFFERN[bsp]}.`,
    ],
    erklaerung: "Jeder Viererblock ist eine Hex-Ziffer. Ab dem Wert 10 schreibst du einen Buchstaben.",
    reiz: [{ art: "text", text: reiz }],
    eingabe: { label: "Hex-Byte", platzhalter: "zwei Ziffern", art: "hex" },
    erwartet: [hex],
    tafel: "hex",
    hinweis: "Wandle jeden Viererblock in eine Hex-Ziffer um.",
  };
}

type Option = { text: string; hinweis?: string; fehlercode?: string };

/** HX1 · S: Viererblock, Wert und Hex-Ziffer verbinden (drei Varianten über den Seed). */
function hx1ZifferWaehlen(seed: number): AufgabeS {
  const z = zufall(seedFuer(seed, "hx1-ziffer-waehlen"));
  const variante = z.int(0, 2);
  // Variante a: 70 % Buchstabe; b und c: immer Buchstabe
  const wert = variante === 0 && z.next() >= 0.7 ? z.int(0, 9) : z.int(10, 15);
  const zeichen = ZIFFERN[wert];
  const richtigText = variante === 1 ? String(wert) : zeichen;
  const optionen: Option[] = [{ text: richtigText }];
  const zeigtDazu = (o: Option) => {
    if (!optionen.some((x) => x.text === o.text) && o.text !== "") optionen.push(o);
  };
  const richtung = z.next() < 0.5 ? 1 : -1;
  // Nachbarwerte innerhalb von 0 bis 15, in zufälliger Richtung zuerst; der Wert selbst nie
  const nachbarn = [wert + richtung, wert - richtung, wert + 2 * richtung, wert - 2 * richtung, wert + 3 * richtung, wert - 3 * richtung].filter(
    (w) => w >= 0 && w <= 15,
  );
  let auftrag: string;
  let reiz: AufgabeS["reiz"];
  let tipps: AufgabeS["tipps"];
  let erklaerung: string;
  if (variante === 0) {
    const bin = zuBasis(wert, 2, 4);
    const gespiegelt = parseInt([...bin].reverse().join(""), 2);
    auftrag = "Nutrotto hat einen Viererblock aus vier Lampen gelesen. Welche Hex-Ziffer ist das? Wähle eine Antwort.";
    reiz = { art: "bits", bits: bin.split("").map(Number) };
    zeigtDazu({ text: ZIFFERN[nachbarn[0]], fehlercode: "ziffer-daneben", hinweis: "Du bist um eins daneben. Rechne den Wert des Blocks noch einmal aus." });
    if (gespiegelt !== wert)
      zeigtDazu({ text: ZIFFERN[gespiegelt], fehlercode: "block-gespiegelt", hinweis: "Das ist der Block rückwärts gelesen. Der Stellenwert 8 steht links." });
    if (wert > 9)
      zeigtDazu({ text: String(wert), fehlercode: "wert-statt-ziffer", hinweis: "Der Wert stimmt. Aber eine Hex-Ziffer ist ein einziges Zeichen, ab 10 ein Buchstabe." });
    tipps = [
      "Die Stellenwerte des Blocks sind 8, 4, 2 und 1.",
      "Addiere die Stellenwerte der Einsen. Das ergibt eine Zahl von 0 bis 15.",
      "Ab 10 schreibt man einen Buchstaben. A ist 10, B ist 11, C ist 12, D ist 13, E ist 14, F ist 15.",
    ];
    erklaerung = "Eine Hex-Ziffer ist ein einziges Zeichen. Ein Block mit dem Wert 10 bis 15 heißt deshalb A bis F.";
  } else if (variante === 1) {
    auftrag = "Nutrotto liest diese Hex-Ziffer. Welchen Wert hat sie? Wähle eine Antwort.";
    reiz = { art: "text", text: zeichen };
    zeigtDazu({ text: String(nachbarn[0]), fehlercode: "ziffer-daneben", hinweis: "Fast. Zähle von A als 10 weiter: A, B, C, D und so fort." });
    zeigtDazu({
      text: String(zeichen.charCodeAt(0) - 64),
      fehlercode: "alphabet-position",
      hinweis: "Du hast im Alphabet gezählt. In Hex ist schon A gleich 10, die Buchstaben zählen also anders.",
    });
    zeigtDazu({ text: String(nachbarn[1]), fehlercode: "ziffer-daneben", hinweis: "Fast. Zähle von A als 10 weiter: A, B, C, D und so fort." });
    tipps = [
      "Die Hex-Ziffern zählen so: 0 bis 9, dann geht es mit Buchstaben weiter.",
      "A ist 10. Zähle von dort Buchstabe für Buchstabe weiter.",
      "Die Tafel zeigt zu jeder Ziffer ihren Wert. Suche deine Ziffer dort.",
    ];
    erklaerung = "In Hex zählen die Buchstaben ab A = 10 weiter, nicht nach ihrem Platz im Alphabet.";
  } else {
    auftrag = "Nutrotto will diesen Wert als Hex-Ziffer speichern. Welches einzelne Zeichen schreibt er? Wähle eine Antwort.";
    reiz = { art: "text", text: String(wert) };
    zeigtDazu({ text: ZIFFERN[nachbarn[0]], fehlercode: "ziffer-daneben", hinweis: "Fast. Die Ziffer liegt direkt daneben. Zähle von A als 10 weiter." });
    zeigtDazu({ text: String(wert), fehlercode: "wert-statt-ziffer", hinweis: "Der Wert stimmt, aber eine Hex-Ziffer ist ein einziges Zeichen. Ab 10 schreibt man einen Buchstaben." });
    zeigtDazu({ text: ZIFFERN[nachbarn[1]], fehlercode: "ziffer-daneben", hinweis: "Fast. Die Ziffer liegt direkt daneben. Zähle von A als 10 weiter." });
    tipps = [
      "Eine Hex-Ziffer ist ein einziges Zeichen. Es gibt 16 Ziffern für die Werte 0 bis 15.",
      "Bis 9 gibt es die gewohnten Ziffern. Ab 10 schreibt man Buchstaben. A ist 10.",
      "Zähle von A als 10 weiter, bis du den Wert erreichst. Oder sieh in der Tafel nach.",
    ];
    erklaerung = "Eine Hex-Ziffer ist ein einziges Zeichen. Ab 10 steht dafür ein Buchstabe.";
  }
  // auf vier Antworten auffüllen (weitere Nachbarn)
  for (const w of nachbarn) {
    if (optionen.length >= 4) break;
    zeigtDazu({ text: variante === 1 ? String(w) : ZIFFERN[w] });
  }
  for (let w = 0; optionen.length < 4 && w <= 15; w++) if (w !== wert) zeigtDazu({ text: variante === 1 ? String(w) : ZIFFERN[w] });
  const bunt = z.mischen(optionen.slice(0, 4)).map((o, i) => ({
    id: `o${i}`,
    anzeige: { art: "text" as const, text: o.text },
    text: o.text,
    ...(o.hinweis ? { hinweis: o.hinweis, fehlercode: o.fehlercode! } : {}),
  }));
  return {
    id: "hx1-ziffer-waehlen",
    seed,
    format: "S",
    station: "Hexpult",
    kompetenz: "HX1",
    titel: "Hex-Ziffern lesen",
    auftrag,
    tipps,
    erklaerung,
    reiz,
    optionen: bunt,
    richtig: bunt.find((o) => o.text === richtigText)!.id,
    tafel: "hex",
    hinweis: "Rechne den Wert noch einmal aus. Die Tafel zeigt, welche Hex-Ziffer zu welchem Wert gehört.",
  };
}

const RAHMEN_FARBE: readonly ((hex: string) => string)[] = [
  (hex) => `Auf Nutrottos Cappy ist der Farbcode ${hex} gestickt.`,
  (hex) => `Nutrotto findet im Speicher den Farbcode ${hex} und will die Zahlen dahinter wissen.`,
  (hex) => `Die Lampe an Nutrottos Mütze leuchtet im Farbcode ${hex}.`,
];

/** RG3 · R: Einen Zweierblock des Hex-Farbcodes (Rot, Grün oder Blau) mit der Stellenwerttabelle zurück in eine Zahl rechnen. */
function rg3HexZurueckrechnen(seed: number): AufgabeR {
  const z = zufall(seedFuer(seed, "rg3-hex-zurueckrechnen"));
  let rgb: [number, number, number];
  let kanal: 0 | 1 | 2;
  do {
    const [l, r] = ziffernPaar(z, true);
    kanal = z.int(0, 2) as 0 | 1 | 2;
    const kanalWert = () => {
      const u = z.next();
      return u < 0.08 ? z.pick([0, 255]) : z.int(16, 254);
    };
    rgb = [kanalWert(), kanalWert(), kanalWert()];
    rgb[kanal] = l * 16 + r;
    // Die Farbe soll keine bekannte aus dem Katalog sein (nicht auswendig wissen)
  } while (FARBEN.some((f) => f.rgb[0] === rgb[0] && f.rgb[1] === rgb[1] && f.rgb[2] === rgb[2]));
  const zahl = rgb[kanal];
  const hex = `#${rgb.map((w) => zuBasis(w, 16, 2)).join("")}`;
  const block = zuBasis(zahl, 16, 2);
  const ex = beispielFuer(block);
  const [el, er] = [parseInt(ex[0], 16), parseInt(ex[1], 16)];
  return {
    id: "rg3-hex-zurueckrechnen",
    seed,
    format: "R",
    art: "stellen",
    station: "Farbmischer",
    kompetenz: "RG3",
    titel: "Den Hex-Code zurückrechnen",
    auftrag: `${z.pick(RAHMEN_FARBE)(hex)} Rechne den Block für ${KANAL[kanal]} (${block}) in eine Zahl um.`,
    regel: { titel: "So rechnest du den Block um:", schritte: ["Schreibe zu jeder Ziffer ihren Wert.", "Rechne Wert mal Stellenwert.", "Addiere die beiden Beiträge."] },
    tipps: [
      "Ein Zweierblock ist eine Zahl. Die linke Ziffer zählt 16 mal, die rechte Ziffer 1 mal.",
      "Schlag die Buchstaben in der Hex-Tafel nach. A ist 10, B ist 11 und so weiter.",
      `Beim Block ${ex} rechnest du erst ${el} · 16 = ${el * 16}. Dann kommt ${er} dazu, also ${el * 16} + ${er} = ${el * 16 + er}.`,
    ],
    erklaerung: "Das ist die Umkehrung der Divisionsmethode durch 16: linke Ziffer mal 16, plus die rechte Ziffer.",
    zahl,
    basis: 16,
    stellen: 2,
    modus: "lesen",
    summe: true,
    rgb,
    kanal,
    tafel: "hex",
  };
}

export const HEX_EINTRAEGE: readonly Katalogeintrag[] = [
  { id: "hx1-ziffer-waehlen", format: "S", kompetenz: "HX1", station: "Hexpult", titel: "Hex-Ziffern lesen", generator: hx1ZifferWaehlen, reihenfolge: -0.5 },
  { id: "hx1-bits-nach-hex", format: "T", kompetenz: "HX1", station: "Hexpult", titel: "Bitmuster als Hex-Byte", generator: hx1BitsNachHex, reihenfolge: 5.5 },
  { id: "hx3-hex-stellenwerte", format: "R", kompetenz: "HX3", station: "Hexpult", titel: "Die Hex-Stellenwerttabelle", generator: hx3Stellenwerte },
  { id: "hx3-hex-nach-dezimal", format: "T", kompetenz: "HX3", station: "Hexpult", titel: "Hex-Byte als Zahl", generator: hx3NachDezimal },
  { id: "rg3-hex-zurueckrechnen", format: "R", kompetenz: "RG3", station: "Farbmischer", titel: "Den Hex-Code zurückrechnen", generator: rg3HexZurueckrechnen, reihenfolge: 0.5 },
];
