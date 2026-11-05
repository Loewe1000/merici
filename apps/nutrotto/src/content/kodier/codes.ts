/**
 * Die Zeichentabellen der Codierwerkstatt: Morsecode, Braille-Schrift, Winkeralphabet.
 * Braille und Winkeralphabet folgen den Tafeln der Klasse (Arbeitsblätter „Braille-Schrift“ und „Winkeralphabet“).
 */

export const BUCHSTABEN = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export const MORSE: Readonly<Record<string, string>> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..",
  J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.",
  S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
  "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-",
  "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----.",
};

/** Ein Braille-Zeichen: sechs Punkte, Reihe für Reihe von links nach rechts (links oben, rechts oben, links Mitte …). */
export type BraillePunkte = readonly [0 | 1, 0 | 1, 0 | 1, 0 | 1, 0 | 1, 0 | 1];

const b = (...punkte: (0 | 1)[]) => punkte as unknown as BraillePunkte;
export const BRAILLE: Readonly<Record<string, BraillePunkte>> = {
  A: b(1, 0, 0, 0, 0, 0), B: b(1, 0, 1, 0, 0, 0), C: b(1, 1, 0, 0, 0, 0), D: b(1, 1, 0, 1, 0, 0),
  E: b(1, 0, 0, 1, 0, 0), F: b(1, 1, 1, 0, 0, 0), G: b(1, 1, 1, 1, 0, 0), H: b(1, 0, 1, 1, 0, 0),
  I: b(0, 1, 1, 0, 0, 0), J: b(0, 1, 1, 1, 0, 0), K: b(1, 0, 0, 0, 1, 0), L: b(1, 0, 1, 0, 1, 0),
  M: b(1, 1, 0, 0, 1, 0), N: b(1, 1, 0, 1, 1, 0), O: b(1, 0, 0, 1, 1, 0), P: b(1, 1, 1, 0, 1, 0),
  Q: b(1, 1, 1, 1, 1, 0), R: b(1, 0, 1, 1, 1, 0), S: b(0, 1, 1, 0, 1, 0), T: b(0, 1, 1, 1, 1, 0),
  U: b(1, 0, 0, 0, 1, 1), V: b(1, 0, 1, 0, 1, 1), W: b(0, 1, 1, 1, 0, 1), X: b(1, 1, 0, 0, 1, 1),
  Y: b(1, 1, 0, 1, 1, 1), Z: b(1, 0, 0, 1, 1, 1),
};

/** Punktnummern 1 bis 6 (wie in der Braille-Schrift üblich: links oben nach unten, dann rechts oben nach unten). */
export function punktNummern(punkte: BraillePunkte): number[] {
  // Reihenfolge der Daten: [r0c0, r0c1, r1c0, r1c1, r2c0, r2c1] → Nummern 1, 4, 2, 5, 3, 6
  const nummer = [1, 4, 2, 5, 3, 6];
  return punkte.flatMap((p, i) => (p ? [nummer[i]] : [])).sort((x, y) => x - y);
}

/**
 * Winkeralphabet. Eine Armstellung ist eine Zahl von 0 bis 7 in 45°-Schritten, für jeden Arm von seiner Seite aus:
 * 0 gerade nach unten, 1 schräg nach unten (nach außen), 2 waagerecht nach außen, 3 schräg nach oben (außen),
 * 4 gerade nach oben, 5 schräg nach oben über den Körper (nach innen), 6 waagerecht über den Körper,
 * 7 schräg nach unten über den Körper. Das Paar ist (Arm links im Bild, Arm rechts im Bild), wie auf der Tafel der
 * Klasse, die die Figur von vorn zeigt.
 */
export type Armstellung = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type Winkerpaar = readonly [Armstellung, Armstellung];

export const WINKER: Readonly<Record<string, Winkerpaar>> = {
  A: [1, 0], B: [2, 0], C: [3, 0], D: [4, 0], E: [0, 3], F: [0, 2], G: [0, 1],
  H: [2, 7], I: [1, 5], J: [4, 2], K: [1, 4], L: [1, 3], M: [1, 2], N: [1, 1],
  O: [2, 5], P: [2, 4], Q: [2, 3], R: [2, 2], S: [2, 1], T: [3, 4], U: [3, 3],
  V: [4, 1], W: [5, 2], X: [5, 1], Y: [3, 2], Z: [7, 2],
};

/** Beschreibung jeder Armstellung für Texte und Screenreader („im Bild“, von vorn gesehen). */
export const ARM_NAMEN: readonly string[] = [
  "gerade nach unten",
  "schräg nach unten, nach außen",
  "waagerecht nach außen",
  "schräg nach oben, nach außen",
  "gerade nach oben",
  "schräg nach oben über den Körper",
  "waagerecht über den Körper",
  "schräg nach unten über den Körper",
];

export const ARMSTELLUNGEN: readonly Armstellung[] = [0, 1, 2, 3, 4, 5, 6, 7];

/** Der Buchstabe zu einem Armpaar, falls es einen gibt. */
export function winkerBuchstabe(links: number, rechts: number): string | undefined {
  return BUCHSTABEN.find((z) => WINKER[z][0] === links && WINKER[z][1] === rechts);
}

/** Morse-Zeichenfolge eines Wortes, die Buchstaben getrennt durch Leerzeichen. */
export const morseWort = (wort: string): string =>
  wort
    .toUpperCase()
    .split("")
    .map((z) => MORSE[z] ?? "")
    .join(" ");
