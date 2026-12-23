/**
 * Inhalt von Merici Englisch: Gliederung, Übungen und Stichwörter der Fehlercodes. Die Technik (Formate, Prüfung, Übersetzer) steht in
 * packages/sprachen/src/content/sprache. Pilot: ein Kapitel in Jahrgang 6.
 */
import { kapitel, type FachInhalt } from "@app/src/content/sprache/fach";
import { EINTRAEGE, TAGS } from "./en6-1";

export const fach: FachInhalt = {
  sprache: "en",
  gliederung: [
    {
      id: "jg6",
      titel: "Jahrgang 6",
      grade: 6,
      kapitel: [kapitel("en6-1", "1", "Simple past", [
        "Regelmäßige Verben",
        "Unregelmäßige Verben",
        "Fragen und Verneinung mit did",
        "Wortschatz: Ferien und Freizeit",
      ])],
    },
  ],
  eintraege: [...EINTRAEGE],
  tags: { ...TAGS },
  // Entwurf: erst nach „Veröffentlichen“ (Verwaltung → Entwürfe) für Kinder und alle Lehrkräfte da
  entwurfKapitel: ["en6-1"],
};
