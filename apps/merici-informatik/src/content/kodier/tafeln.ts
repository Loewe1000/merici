/**
 * Zeichen-Tafeln als Daten: Morse-Ziffern, Braille-Zahlen und die ASCII-Tabelle. Die Oberfläche (ZeichenTafel in
 * ui/exercise/kodier/Codebuch.tsx) zeigt sie als Tabelle; Generatoren und Prüfungen schlagen hier nach.
 * Welche Tafel eine Aufgabe zeigt, steht in ihrem Feld `tafel` (siehe TafelArt in aufgaben.ts).
 */
import type { TafelArt } from "./aufgaben";
import { BRAILLE, MORSE, type BraillePunkte } from "./codes";
import { zuBasis } from "./zahlen";

/** Die Ziffern 0 bis 9 in der Reihenfolge der Tafel */
export const ZIFFERN_REIHE = "0123456789".split("");

/** Morse-Ziffern: [Ziffer, Morsecode] */
export const MORSE_ZIFFERN: readonly (readonly [string, string])[] = ZIFFERN_REIHE.map((z) => [z, MORSE[z]] as const);

/** Zahlzeichen der Braille-Schrift: Punkte 3, 4, 5 und 6 (Daten Reihe für Reihe: links oben, rechts oben, links Mitte …) */
export const BRAILLE_ZAHLZEICHEN: BraillePunkte = [0, 1, 0, 1, 1, 1];

/** Nach dem Zahlzeichen zählen die Zellen A bis I als 1 bis 9 und J als 0 */
const ZIFFER_BUCHSTABE: Readonly<Record<string, string>> = { "1": "A", "2": "B", "3": "C", "4": "D", "5": "E", "6": "F", "7": "G", "8": "H", "9": "I", "0": "J" };

/** Braille-Ziffern: [Ziffer, Zelle] (die Zelle von A bis J; vor der Zahl steht BRAILLE_ZAHLZEICHEN) */
export const BRAILLE_ZIFFERN: readonly (readonly [string, BraillePunkte])[] = ZIFFERN_REIHE.map((z) => [z, BRAILLE[ZIFFER_BUCHSTABE[z]]] as const);

/** Eine Zahl in Braille-Zellen: erst das Zahlzeichen, dann je Ziffer eine Zelle */
export function brailleZahl(zahl: string): BraillePunkte[] {
  return [BRAILLE_ZAHLZEICHEN, ...[...zahl].map((z) => BRAILLE[ZIFFER_BUCHSTABE[z]])];
}

/** Zeichen der ASCII-Tafel in der Reihenfolge der Tafel: Leerzeichen, Ziffern, Großbuchstaben */
export const ASCII_ZEICHEN: readonly string[] = [" ", ...ZIFFERN_REIHE, ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

/** ASCII-Nummer eines Zeichens der Tafel (dezimal) */
export const asciiNummer = (zeichen: string): number => zeichen.charCodeAt(0);

/** ASCII-Tafel: [Zeichen, dezimale Nummer] */
export const ASCII_TAFEL: readonly (readonly [string, number])[] = ASCII_ZEICHEN.map((z) => [z, asciiNummer(z)] as const);

/** Das Zeichen zu einer ASCII-Nummer, falls die Tafel es enthält */
export const asciiZeichen = (nummer: number): string | undefined => ASCII_TAFEL.find(([, n]) => n === nummer)?.[0];

/** Die kleinen Buchstaben a bis z (ASCII 97 bis 122) */
export const ASCII_KLEIN_ZEICHEN: readonly string[] = "abcdefghijklmnopqrstuvwxyz".split("");

/** Die ASCII-Tafel mit Groß- und Kleinbuchstaben: [Großbuchstaben, kleine Buchstaben], je [Zeichen, dezimale Nummer] */
export const ASCII_GROSS_TAFEL: readonly (readonly [string, number])[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((z) => [z, asciiNummer(z)] as const);
export const ASCII_KLEIN_TAFEL: readonly (readonly [string, number])[] = ASCII_KLEIN_ZEICHEN.map((z) => [z, asciiNummer(z)] as const);

/** Ein Byte in Hex: immer zwei Ziffern, Großbuchstaben (65 wird 41) */
const hexByteVon = (n: number): string => zuBasis(n, 16, 2);

/** ASCII-Tafel mit Hex, erste Tabelle: Leerzeichen, Satzzeichen und der Zeilenumbruch (↵ steht für LF, Hex 0A): [Zeichen, Hex-Byte, Beschreibung] */
export const ASCII_HEX_ZEICHEN: readonly (readonly [string, string, string])[] = [
  [" ", hexByteVon(32), "Leerzeichen"],
  ["!", hexByteVon(33), "Ausrufezeichen"],
  [",", hexByteVon(44), "Komma"],
  ["-", hexByteVon(45), "Bindestrich"],
  [".", hexByteVon(46), "Punkt"],
  [":", hexByteVon(58), "Doppelpunkt"],
  ["?", hexByteVon(63), "Fragezeichen"],
  ["↵", hexByteVon(10), "Zeilenumbruch"],
];

/** ASCII-Tafel mit Hex, große und kleine Buchstaben: [Zeichen, Hex-Byte] */
export const ASCII_GROSS_HEX: readonly (readonly [string, string])[] = ASCII_GROSS_TAFEL.map(([z, n]) => [z, hexByteVon(n)] as const);
export const ASCII_KLEIN_HEX: readonly (readonly [string, string])[] = ASCII_KLEIN_TAFEL.map(([z, n]) => [z, hexByteVon(n)] as const);

/** Überschrift der Tafel (alle Arten) */
export const TAFEL_TITEL: Readonly<Record<TafelArt, string>> = {
  morse: "Morse-Tafel",
  winker: "Winkeralphabet A bis Z",
  braille: "Braille-Tafel",
  hex: "Hex-Tafel 0 bis F",
  "morse-ziffern": "Morse-Ziffern",
  brailleZahl: "Braille-Zahlen",
  ascii: "ASCII-Tabelle",
  asciiKlein: "ASCII-Tabelle, groß und klein",
  asciiHex: "ASCII-Tabelle mit Hex",
  freimaurer: "Tafel des Freimaurer-Codes",
  ean8: "EAN-8-Kodierungstabelle",
};
