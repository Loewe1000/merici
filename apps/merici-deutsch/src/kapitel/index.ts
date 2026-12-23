/**
 * Inhalt von Merici Deutsch: Gliederung, Übungen und Stichwörter der Fehlercodes. Die Technik (Formate, Prüfung, Übersetzer) steht in
 * packages/sprachen/src/content/sprache. Pilot: ein Kapitel in Jahrgang 6.
 */
import { kapitel, type FachInhalt } from "@app/src/content/sprache/fach";
import { EINTRAEGE, TAGS } from "./de6-1";

export const fach: FachInhalt = {
  sprache: "de",
  gliederung: [
    {
      id: "jg6",
      titel: "Jahrgang 6",
      grade: 6,
      kapitel: [kapitel("de6-1", "1", "Wortarten, Zeitformen und Satzglieder", [
        "Wortarten bestimmen",
        "Zeitformen des Verbs",
        "Satzglieder bestimmen",
      ])],
    },
  ],
  eintraege: [...EINTRAEGE],
  tags: { ...TAGS },
  // Entwurf: erst nach „Veröffentlichen“ (Verwaltung → Entwürfe) für Kinder und alle Lehrkräfte da
  entwurfKapitel: ["de6-1"],
};
