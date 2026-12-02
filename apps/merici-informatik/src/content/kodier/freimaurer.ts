/**
 * Freimaurer-Code (Pigpen) als Daten: Welcher Buchstabe wie gezeichnet wird. Die Zeichnung selbst steht in
 * src/ui/exercise/kodier/Freimaurer.tsx; Texte, Prüfungen und Tests rechnen hier.
 *
 * Zuordnung (die übliche, wie sie in den meisten Schlüsseltafeln steht):
 *
 *   Gitter 1, ohne Punkt, A bis I   Gitter 2, mit Punkt, J bis R     Kreuz 1, ohne Punkt, S bis V   Kreuz 2, mit Punkt, W bis Z
 *     A | B | C                       J | K | L                          \ S /                          \ W /
 *    ---+---+---                     ---+---+---                          X T U                          X X Y
 *     D | E | F                       M | N | O                          / V \                          / Z \
 *    ---+---+---                     ---+---+---
 *     G | H | I                       P | Q | R
 *
 * - Gitter: Die Felder zählen Zeile für Zeile von oben links (Feld 1 = links oben, Feld 5 = Mitte, Feld 9 = rechts unten).
 *   Das Zeichen eines Buchstabens besteht aus den Linien, die sein Feld einrahmen. Ein Eckfeld hat zwei Linien (A: rechts und unten),
 *   ein Randfeld drei (B: links, rechts und unten), die Mitte hat vier (E: ein Quadrat).
 * - Kreuz: Ein X teilt die Fläche in vier Keile. Die Felder zählen in Leserichtung: 1 oben (V-Form, Spitze unten), 2 links (>-Form),
 *   3 rechts (<-Form), 4 unten (^-Form). Das gilt für beide Kreuze: S oben, T links, U rechts, V unten; W oben, X links, Y rechts, Z unten.
 *   (Manche Tafeln zählen das erste Kreuz im Uhrzeigersinn: S oben, T rechts, U unten, V links. Hier gilt überall die Leserichtung.)
 * - Der Punkt steht mitten im Feld bzw. im Keil und macht aus dem ersten Gitter das zweite und aus dem ersten Kreuz das zweite.
 */

export type FmForm = "gitter" | "kreuz";

/** Die vier Gruppen der Tafel in der Reihenfolge der Tafel */
export const FM_GRUPPEN = [
  { id: "gitter1", form: "gitter", punkt: false, buchstaben: "ABCDEFGHI", name: "Gitter ohne Punkt" },
  { id: "gitter2", form: "gitter", punkt: true, buchstaben: "JKLMNOPQR", name: "Gitter mit Punkt" },
  { id: "kreuz1", form: "kreuz", punkt: false, buchstaben: "STUV", name: "Kreuz ohne Punkt" },
  { id: "kreuz2", form: "kreuz", punkt: true, buchstaben: "WXYZ", name: "Kreuz mit Punkt" },
] as const;

/** Seiten eines Gitterfelds, an denen eine Linie steht: o oben, r rechts, u unten, l links. Index = Feld 0 bis 8, Zeile für Zeile. */
export const FM_GITTER_LINIEN: readonly string[] = [
  "ru", // A: Ecke links oben, Linien rechts und unten
  "lru", // B
  "lu", // C
  "oru", // D
  "olru", // E: Mitte, ein Quadrat
  "olu", // F
  "or", // G
  "olr", // H
  "ol", // I
];

/** Die Keile eines Kreuzes in der Reihenfolge der Felder */
export const FM_KEILE = ["oben", "links", "rechts", "unten"] as const;

export interface FmZeichen {
  buchstabe: string;
  form: FmForm;
  punkt: boolean;
  /** Feld 0-basiert: Gitter 0 bis 8 (zeilenweise), Kreuz 0 bis 3 (oben, links, rechts, unten) */
  feld: number;
}

/** Das Zeichen eines Buchstabens (A bis Z, groß oder klein); alles andere ist kein Freimaurer-Buchstabe (undefined) */
export function fmZeichen(buchstabe: string): FmZeichen | undefined {
  const b = buchstabe.toUpperCase();
  for (const g of FM_GRUPPEN) {
    const i = g.buchstaben.indexOf(b);
    if (b.length === 1 && i >= 0) return { buchstabe: b, form: g.form, punkt: g.punkt, feld: i };
  }
  return undefined;
}

/** Umkehrung: der Buchstabe zu Form, Punkt und Feld */
export function fmBuchstabe(form: FmForm, punkt: boolean, feld: number): string | undefined {
  return FM_GRUPPEN.find((g) => g.form === form && g.punkt === punkt)?.buchstaben[feld];
}

/** Die Buchstaben (und Leerzeichen) einer Anzeige „freimaurer“, groß geschrieben; andere Zeichen werden ausgelassen */
export function fmBuchstaben(zeichen: string): string[] {
  return [...zeichen.toUpperCase()].filter((c) => c === " " || fmZeichen(c) !== undefined);
}

/** Ein Zeichen in Worten (ohne den Buchstaben zu nennen): „Gitter mit Punkt, Feld 5“, „Kreuz ohne Punkt, Keil oben“ */
export function fmBeschreibung(z: FmZeichen): string {
  return z.form === "gitter"
    ? `Gitter ${z.punkt ? "mit" : "ohne"} Punkt, Feld ${z.feld + 1}`
    : `Kreuz ${z.punkt ? "mit" : "ohne"} Punkt, Keil ${FM_KEILE[z.feld]}`;
}

/** Eine Anzeige „freimaurer“ als Text für Screenreader und Lehrkraft-Ansicht: je Zeichen seine Lage, Wörter durch „Wortlücke“ getrennt (nennt nie die Buchstaben) */
export function freimaurerText(zeichen: string): string {
  const teile = fmBuchstaben(zeichen).map((c) => {
    const z = fmZeichen(c);
    return z ? fmBeschreibung(z) : "Wortlücke";
  });
  return `Freimaurer-Zeichen: ${teile.join("; ") || "keine"}`;
}

/** Die Tafel als Text */
export const FREIMAURER_TAFEL_TEXT = `Tafel des Freimaurer-Codes: ${FM_GRUPPEN.map((g) => `${g.name}: ${g.buchstaben.split("").join(" ")}`).join("; ")}`;
