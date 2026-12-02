/**
 * Welle 2, Brailleschrift: die Zelle nach Punktnummern einstellen, die Zelle als kleinstes Bild (2 mal 3 Pixel,
 * erhöht = 1, flach = 0, Zeile für Zeile gelesen) einstellen und Zellen ihren Bitfolgen zuordnen.
 * Die Rückmeldungen für die typischen Fehler stehen in brailleHilfe.ts.
 */
import type { AufgabeE, AufgabeZ } from "./aufgaben";
import { nummernZeilenweise, spaltenFolge, zeilenFolge } from "./brailleHilfe";
import { BRAILLE, BUCHSTABEN, punktNummern } from "./codes";
import type { Katalogeintrag } from "./katalog";
import { zufall } from "./zufall";

const gleich = (x: readonly number[], y: readonly number[]) => x.every((p, i) => p === y[i]);

/** Buchstaben mit mindestens einem Punkt rechts, bei denen Reihe für Reihe gezählte Nummern eine andere Zelle ergeben */
const MIT_RECHTS = BUCHSTABEN.filter((b) => BRAILLE[b][1] || BRAILLE[b][3] || BRAILLE[b][5]).filter(
  (b) => !gleich(nummernZeilenweise(BRAILLE[b]), BRAILLE[b]),
);
/** Buchstaben, deren Spalten- und Zeilenlesart verschieden sind */
const BITS_ZIEL = BUCHSTABEN.filter((b) => spaltenFolge(BRAILLE[b]) !== zeilenFolge(BRAILLE[b]));

const NUMMERN_RAHMEN: readonly ((punkte: string) => string)[] = [
  (p) => `Nutrotto bekommt einen Zettel mit den Punkten ${p}. Hebe genau diese Punkte in der Zelle an.`,
  (p) => `Für ein Schild in Brailleschrift steht auf Nutrottos Zettel: Punkte ${p}. Hebe genau diese Punkte an.`,
  (p) => `Nutrotto stanzt eine Zelle für einen blinden Freund. Auf dem Plan stehen die Punkte ${p}. Hebe diese Punkte an.`,
];

/** „1 und 4“, „2, 4 und 5“: Nummern als Aufzählung im Satz */
function aufzaehlung(nummern: readonly number[]): string {
  return nummern.length < 2 ? nummern.join("") : `${nummern.slice(0, -1).join(", ")} und ${nummern[nummern.length - 1]}`;
}

/** ZC1 · E: Eine Zelle nach Punktnummern einstellen. */
function zc1BrailleNummernEinstellen(seed: number): AufgabeE {
  const z = zufall(seed);
  const buchstabe = z.pick(MIT_RECHTS);
  const punkte = BRAILLE[buchstabe];
  const nummern = punktNummern(punkte);
  const text = nummern.join(" ");
  return {
    id: "zc1-braille-nummern-einstellen",
    seed,
    format: "E",
    station: "Zeichencodes",
    kompetenz: "ZC1",
    titel: "Punkte nach Nummern",
    auftrag: `${z.pick(NUMMERN_RAHMEN)(aufzaehlung(nummern))} Auf den Punkten stehen keine Nummern.`,
    tipps: [
      "Die sechs Punkte haben feste Nummern. Überlege, wo die 1 liegt und in welche Richtung man zählt.",
      "Links stehen von oben nach unten 1, 2, 3. Rechts stehen von oben nach unten 4, 5, 6.",
      "Gehe die Nummern vom Zettel nacheinander durch und tippe für jede den passenden Punkt an. Mit den Tasten 1 bis 6 geht es auch.",
    ],
    erklaerung: "Die Nummern laufen links von oben nach unten (1, 2, 3), dann rechts von oben nach unten (4, 5, 6).",
    geraet: "braille",
    buchstabe,
    zielPunkte: punkte,
    ohneNummern: true,
    zielText: text,
    zielLabel: "Punkte",
  };
}

const BITS_RAHMEN: readonly string[] = [
  "Nutrotto hat ein winziges Bild aus sechs Pixeln.",
  "Nutrotto liest eine Braille-Zelle wie ein Bild.",
  "Ein Bild mit nur sechs Pixeln liegt auf Nutrottos Tisch.",
];

/** ZC3 · E: Aus einer Bitfolge und der Breite 2 die Zelle als kleinstes Bild einstellen. */
function zc3BrailleBitfolgeEinstellen(seed: number): AufgabeE {
  const z = zufall(seed);
  const buchstabe = z.pick(BITS_ZIEL);
  const punkte = BRAILLE[buchstabe];
  const folge = zeilenFolge(punkte);
  return {
    id: "zc3-braille-bitfolge-einstellen",
    seed,
    format: "E",
    station: "Zeichencodes",
    kompetenz: "ZC3",
    titel: "Das kleinste Bild der Welt",
    auftrag: `${z.pick(BITS_RAHMEN)} Stelle die Zelle zur Bitfolge ${folge} ein.`,
    regel: { titel: "So liest du die Bitfolge:", schritte: ["Das Bild ist 2 Pixel breit und 3 Zeilen hoch.", "Lies Zeile für Zeile, von links oben nach rechts unten.", "1 heißt: Punkt erhöht. 0 heißt: Punkt flach."] },
    tipps: [
      "Breite 2 heißt: In jeder Zeile stehen zwei Pixel.",
      "Teile die Bitfolge in Päckchen mit je zwei Ziffern. Jedes Päckchen ist eine Zeile der Zelle.",
      "Das erste Päckchen gehört in die oberste Reihe, das letzte in die unterste.",
    ],
    erklaerung: "Breite 2 heißt: Nach je zwei Ziffern beginnt eine neue Zeile. Die 1 steht für einen erhöhten Punkt.",
    geraet: "braille",
    buchstabe,
    zielPunkte: punkte,
    ohneNummern: true,
    zielText: folge,
    zielLabel: "Bitfolge (Breite 2)",
    bitfolge: folge,
  };
}

/** Passt zu einer Auswahl von Buchstaben, wenn die Spaltenlesart eines Buchstabens die Zeilenfolge eines anderen ist (dann gibt es einen Pärchen-Fehler) */
const hatPaerchen = (auswahl: readonly string[]) =>
  auswahl.some((x) => auswahl.some((y) => x !== y && spaltenFolge(BRAILLE[x]) === zeilenFolge(BRAILLE[y])));

/** ZC3 · Z: Fünf Zellen ihren Bitfolgen zuordnen (Zeile für Zeile gelesen). */
function zc3BrailleBildZuordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const gruppe = z.pick([BUCHSTABEN.slice(0, 10), BUCHSTABEN.slice(10, 20)]);
  let auswahl = z.auswahl(gruppe, 5);
  for (let versuch = 0; versuch < 40 && !hatPaerchen(auswahl); versuch++) auswahl = z.auswahl(gruppe, 5);
  const links = auswahl.map((b, i) => ({
    id: `z${i}`,
    anzeige: { art: "braille" as const, folge: [BRAILLE[b]], nummern: false },
  }));
  const rechts = z.mischen(auswahl.map((b, i) => ({ id: `b${i}`, anzeige: { art: "text" as const, text: zeilenFolge(BRAILLE[b]) } })));
  z.int(0, 4);
  return {
    id: "zc3-braille-bild-zuordnen",
    seed,
    format: "Z",
    station: "Zeichencodes",
    kompetenz: "ZC3",
    titel: "Welche Bitfolge gehört zur Zelle?",
    auftrag: "Nutrotto liest Zellen wie Bilder. Ordne jede Zelle ihrer Bitfolge zu.",
    regel: { titel: "So liest du die Zelle:", schritte: ["Jede Zelle ist 2 Pixel breit und 3 Zeilen hoch.", "Ein erhöhter Punkt ist 1, ein flacher Punkt ist 0.", "Lies Zeile für Zeile, von links oben nach rechts unten."] },
    tipps: [
      "Eine Zelle hat drei Zeilen mit je zwei Punkten. Schreibe für jede Zeile zwei Ziffern.",
      "Die oberste Reihe kommt zuerst. Erhöht ist 1, flach ist 0.",
      "Fang mit der Zelle an, die nur einen erhöhten Punkt hat. Nur eine Bitfolge hat genau eine 1.",
    ],
    erklaerung: "Lies die Zelle Zeile für Zeile: Ein erhöhter Punkt ist 1, ein flacher Punkt ist 0.",
    links,
    rechts,
    loesung: Object.fromEntries(auswahl.map((_, i) => [`z${i}`, rechts.find((r) => r.anzeige.text === zeilenFolge(BRAILLE[auswahl[i]]))!.id])),
    hinweis: "Lies jede Zelle Zeile für Zeile: erst die oberste Reihe von links nach rechts, dann die mittlere, dann die untere.",
  };
}

export const BRAILLE2_EINTRAEGE: readonly Katalogeintrag[] = [
  { id: "zc1-braille-nummern-einstellen", format: "E", kompetenz: "ZC1", station: "Zeichencodes", titel: "Punkte nach Nummern", generator: zc1BrailleNummernEinstellen, reihenfolge: 1.5 },
  { id: "zc3-braille-bitfolge-einstellen", format: "E", kompetenz: "ZC3", station: "Zeichencodes", titel: "Das kleinste Bild der Welt", generator: zc3BrailleBitfolgeEinstellen },
  { id: "zc3-braille-bild-zuordnen", format: "Z", kompetenz: "ZC3", station: "Zeichencodes", titel: "Welche Bitfolge gehört zur Zelle?", generator: zc3BrailleBildZuordnen },
];

