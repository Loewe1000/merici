import type { PixelSetup } from "../../../course/universes/pixel";

/** Malfarben der Leinwand (3D, 2D und Zielbild): satt, bei Tag und Abend klar zu unterscheiden. */
export const pixelFill: Record<string, string> = {
  black: "#2b2d38",
  red: "#d9432f",
  blue: "#2f6fd6",
  yellow: "#f7c52f",
  green: "#2f9e58",
};
/** Leeres Feld */
export const LEER = "#fdf9ef";
/** Schraffur der markierten Felder */
export const MARKE = "#c2477a";
export const feldFarbe = (farbe: string): string => (farbe && pixelFill[farbe]) || LEER;
const dunkel = new Set(["black", "red", "blue", "green"]);
/** Braucht die Zahl auf dieser Feldfarbe helle Schrift? */
export const helleZahl = (farbe: string): boolean => dunkel.has(farbe);

/** Hinweis der Aufgabe, was gemalt werden soll (steht auf dem Zettel im Atelier). */
export function ruleNote(setup: PixelSetup): string {
  switch (setup.rule) {
    case "marked":
      return "Schraffierte Felder werden gemalt.";
    case "checker":
      return "Felder mit gerader Summe aus Spalte und Zeile werden gemalt.";
    case "towers":
      return "Die Zahl ist die Höhe der Säule.";
    case "squares":
      return "Die Zahl ist die Seitenlänge des Quadrats.";
    case "picture":
      return setup.output
        ? "Das Bild bleibt unverändert. Die gesuchten Werte gibst du mit „gib … aus“ aus."
        : setup.inputs?.length
          ? "Das Zielbild entsteht aus den Eingaben, die du mit „nächste Eingabe“ liest."
          : "";
    case "bars":
      return "Die Eingaben bestimmen die Größe der Balken.";
    default:
      return "";
  }
}
