/**
 * Inhalt von Merici Französisch: Gliederung, Übungen und Stichwörter der Fehlercodes. Die Technik (Formate, Prüfung, Übersetzer) steht in
 * packages/sprachen/src/content/sprache. Pilot: ein Kapitel in Jahrgang 6.
 */
import { kapitel, type FachInhalt } from "@app/src/content/sprache/fach";
import { EINTRAEGE, TAGS } from "./fr6-1";

export const fach: FachInhalt = {
  sprache: "fr",
  gliederung: [
    {
      id: "jg6",
      titel: "Jahrgang 6",
      grade: 6,
      kapitel: [kapitel("fr6-1", "1", "Artikel, être und Verben auf -er", [
        "Bestimmter und unbestimmter Artikel",
        "Das Verb être",
        "Verben auf -er",
        "Wortschatz: Schule und Familie",
      ])],
    },
  ],
  eintraege: [...EINTRAEGE],
  tags: { ...TAGS },
  // Entwurf: erst nach „Veröffentlichen“ (Verwaltung → Entwürfe) für Kinder und alle Lehrkräfte da
  entwurfKapitel: ["fr6-1"],
};
