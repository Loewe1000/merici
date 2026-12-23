/**
 * Inhalt von Merici Spanisch: Gliederung, Übungen und Stichwörter der Fehlercodes. Die Technik (Formate, Prüfung, Übersetzer) steht in
 * packages/sprachen/src/content/sprache. Pilot: ein Kapitel in Jahrgang 6.
 */
import { kapitel, type FachInhalt } from "@app/src/content/sprache/fach";
import { EINTRAEGE, TAGS } from "./es6-1";

export const fach: FachInhalt = {
  sprache: "es",
  gliederung: [
    {
      id: "jg6",
      titel: "Jahrgang 6",
      grade: 6,
      kapitel: [kapitel("es6-1", "1", "Artikel, ser und Verben auf -ar", [
        "Artikel und Plural",
        "Das Verb ser",
        "Verben auf -ar",
        "Wortschatz: Schule und Familie",
      ])],
    },
  ],
  eintraege: [...EINTRAEGE],
  tags: { ...TAGS },
  // Entwurf: erst nach „Veröffentlichen“ (Verwaltung → Entwürfe) für Kinder und alle Lehrkräfte da
  entwurfKapitel: ["es6-1"],
};
