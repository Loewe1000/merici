/**
 * Der vollständige Katalog der Codierwerkstatt, nach Stationen und Kompetenzen aus docs/KODIERWELT.md.
 * Jeder Eintrag ist ein Generator; die Vorschau zeigt alle Einträge nach Themen gruppiert.
 */
import type { Aufgabe, Format } from "./aufgaben";
import { erzeugeE, erzeugeF, erzeugeR, erzeugeS, erzeugeT, erzeugeZ } from "./generatoren";
import { WEITERE_GENERATOREN } from "./weitereGeneratoren";
import { ZIFFER_EINTRAEGE } from "./zifferGeneratoren";
import { ANZAHL_EINTRAEGE } from "./anzahlGeneratoren";
import { ANZAHL2_EINTRAEGE } from "./anzahlGeneratoren2";
import { CODEBUCH_EINTRAEGE } from "./codebuchGeneratoren";
import { FARB2_EINTRAEGE } from "./farbGeneratoren2";
import { FARB3_EINTRAEGE } from "./farbGeneratoren3";
import { FARB4_EINTRAEGE } from "./farbGeneratoren4";
import { HEX_EINTRAEGE } from "./hexGeneratoren";
import { HEX2_EINTRAEGE } from "./hexGeneratoren2";
import { BRAILLE2_EINTRAEGE } from "./brailleGeneratoren2";
import { BRAILLE3_EINTRAEGE } from "./brailleGeneratoren3";
import { MORSE_SATZ_EINTRAEGE } from "./morseGeneratoren2";
import { MORSE3_EINTRAEGE } from "./morseGeneratoren3";
import { WINKER2_EINTRAEGE } from "./winkerGeneratoren2";
import { WINKER3_EINTRAEGE } from "./winkerGeneratoren3";
import { ALPHABETNUMMER_EINTRAEGE } from "./alphabetnummerProgramm";
import { ASCII_FEHLER_EINTRAEGE } from "./asciiSchreibenGeneratoren";
import { ASCII_HEX_EINTRAEGE } from "./asciiHexGeneratoren";
import { PRUEFZIFFER_EINTRAEGE } from "./pruefzifferGeneratoren";
import { erzeugeP, erzeugePCodebuch, erzeugePHex, erzeugePVerdoppeln } from "./programmGeneratoren";
import { KAPITEL_EINTRAEGE } from "./kapitel";

export interface Katalogeintrag {
  id: string;
  format: Format;
  kompetenz: string;
  station: string;
  titel: string;
  generator: (seed: number) => Aufgabe;
  /** Platz innerhalb der Kompetenz, wenn die Standardreihenfolge nach Format nicht passt (kleiner = früher; Format R = 0 … P = 7) */
  reihenfolge?: number;
  /**
   * Wo die Übung im Buch steht: id eines Unterkapitels aus gliederung.ts, z. B. `jg9-1-1`. Ohne `ort` gehört der Eintrag zu
   * den ursprünglichen Kodierungen (Einführungsphase, Kapitel 1, Unterkapitel 1.1 bis 1.10 nach KODIER_ABSCHNITTE in defs.ts).
   * Neue Einträge setzen `ort`, `station` auf den Kapiteltitel und `kompetenz` auf dieselbe id (siehe kapitel/hilfen.ts).
   */
  ort?: string;
}

const BESTEHENDE: readonly Katalogeintrag[] = [
  { id: "zc2-winker-lesen", format: "T", kompetenz: "ZC2", station: "Zeichencodes", titel: "Nutrotto winkt", generator: erzeugeT },
  { id: "zc2-morse-zuordnen", format: "Z", kompetenz: "ZC2", station: "Zeichencodes", titel: "Wer funkt da?", generator: erzeugeZ },
  { id: "bi2-schalter-einstellen", format: "E", kompetenz: "BI2", station: "Schalterreihe", titel: "Die Zahl einschalten", generator: erzeugeE, reihenfolge: -1 },
  { id: "bi2-fehler-finden", format: "F", kompetenz: "BI2", station: "Schalterreihe", titel: "Wo steckt der Fehler?", generator: erzeugeF },
  { id: "rg1-farbe-waehlen", format: "S", kompetenz: "RG1", station: "Farbmischer", titel: "Welche Farbe ist das?", generator: erzeugeS },
  { id: "hx2-division-hex", format: "R", kompetenz: "HX2", station: "Hexpult", titel: "Durch 16 teilen", generator: erzeugeR },
  // Format P: Programm im Python-Editor, geprüft mit der Kurs-Engine (siehe ui/exercise/kodier/KodierProgramm.tsx)
  { id: "bi2-programm", format: "P", kompetenz: "BI2", station: "Schalterreihe", titel: "Die Divisionsmethode als Programm", generator: erzeugeP },
  { id: "hx2-programm-hex", format: "P", kompetenz: "HX2", station: "Hexpult", titel: "Hex-Code als Programm", generator: erzeugePHex },
  { id: "ck1-programm-codebuch", format: "P", kompetenz: "CK1", station: "Codeknacker", titel: "Das Codebuch als Programm", generator: erzeugePCodebuch },
  { id: "ck2-programm-verdoppeln", format: "P", kompetenz: "CK4", station: "Codeknacker", titel: "Der Verdoppelungscode als Programm", generator: erzeugePVerdoppeln },
];

export const KATALOG: readonly Katalogeintrag[] = [
  ...BESTEHENDE,
  // Das Hex-Zuordnen aus der ersten Welle ist ein Bonus; der Plan zählt für RG3 fünf Formate.
  ...WEITERE_GENERATOREN.filter((e) => e.id !== "rg3-hex-zuordnen"),
  ...HEX_EINTRAEGE,
  ...HEX2_EINTRAEGE,
  ...ZIFFER_EINTRAEGE,
  ...ANZAHL_EINTRAEGE,
  ...ANZAHL2_EINTRAEGE,
  ...BRAILLE2_EINTRAEGE,
  ...BRAILLE3_EINTRAEGE,
  ...CODEBUCH_EINTRAEGE,
  ...FARB2_EINTRAEGE,
  ...FARB3_EINTRAEGE,
  ...FARB4_EINTRAEGE,
  ...MORSE_SATZ_EINTRAEGE,
  ...MORSE3_EINTRAEGE,
  ...WINKER2_EINTRAEGE,
  ...WINKER3_EINTRAEGE,
  ...ALPHABETNUMMER_EINTRAEGE,
  ...ASCII_FEHLER_EINTRAEGE,
  ...ASCII_HEX_EINTRAEGE,
  ...PRUEFZIFFER_EINTRAEGE,
  // Neue Bücher und Kapitel (Jahrgang 9 bis Q2): je Kapitel eine Datei in kapitel/
  ...KAPITEL_EINTRAEGE,
];

export interface KatalogKompetenz {
  id: string;
  titel: string;
}

export interface KatalogThema {
  id: string;
  label: string;
  kompetenzen: readonly KatalogKompetenz[];
}

export const KATALOG_THEMEN: readonly KatalogThema[] = [
  {
    id: "zeichencodes",
    label: "Zeichencodes",
    kompetenzen: [
      { id: "ZC1", titel: "Mit der Tabelle codieren" },
      { id: "ZC2", titel: "Mit der Tabelle decodieren" },
      { id: "ZC3", titel: "Den Aufbau eines Codes verstehen" },
    ],
  },
  {
    id: "schalterreihe",
    label: "Schalterreihe",
    kompetenzen: [
      { id: "BI1", titel: "Binär nach dezimal" },
      { id: "BI2", titel: "Dezimal nach binär" },
      { id: "BI3", titel: "Binärzahlen vergleichen" },
      { id: "BI4", titel: "Wie viele Muster passen in n Bit?" },
    ],
  },
  {
    id: "hexpult",
    label: "Hexpult",
    kompetenzen: [
      { id: "HX1", titel: "Hex und Binär verbinden" },
      { id: "HX2", titel: "Dezimal nach hex" },
      { id: "HX3", titel: "Hex nach dezimal" },
    ],
  },
  {
    id: "farbmischer",
    label: "Farbmischer",
    kompetenzen: [
      { id: "RG1", titel: "RGB-Modell und Farbe" },
      { id: "RG2", titel: "Grauton und Helligkeit" },
      { id: "RG3", titel: "Hex-Farbcodes" },
    ],
  },
  {
    id: "codeknacker",
    label: "Codeknacker",
    kompetenzen: [
      { id: "CK1", titel: "Einen neuen Code anwenden" },
      { id: "CK2", titel: "Ein Verfahren anwenden" },
      { id: "CK3", titel: "Öffentliche Zeichencodes (ASCII)" },
      { id: "CK4", titel: "Fehler erkennen" },
    ],
  },
  {
    id: "pixelwand",
    label: "Pixelwand",
    kompetenzen: [
      { id: "BK1", titel: "Schwarzweißbilder und Bits" },
      { id: "BK2", titel: "Graustufen und Bit pro Pixel" },
      { id: "BK3", titel: "Bildgröße und Bilddatei" },
    ],
  },
];

/**
 * Reihenfolge innerhalb einer Kompetenz: erst geführt (Rechenweg, Lückentext, Gerät einstellen, Zuordnen, Auswählen),
 * dann frei (Eintippen, Fehler finden, Programmieren). O und K hängen hinten an, damit die bisherigen Plätze gleich bleiben;
 * neue Kapitel ordnen ihre Einträge ohnehin selbst (Reihenfolge der Kapiteldatei).
 */
export const FORMAT_REIHENFOLGE: readonly Format[] = ["R", "B", "E", "Z", "S", "T", "F", "P", "O", "K"];

/** Sortierschlüssel einer Übung innerhalb ihrer Kompetenz */
export const reihenfolgeSchluessel = (e: Pick<Katalogeintrag, "format" | "reihenfolge">): number =>
  e.reihenfolge ?? FORMAT_REIHENFOLGE.indexOf(e.format);

export const eintraegeFuer = (station: string, kompetenz: string): readonly Katalogeintrag[] =>
  KATALOG.filter((e) => e.station === station && e.kompetenz === kompetenz).sort((a, b) => reihenfolgeSchluessel(a) - reihenfolgeSchluessel(b));
