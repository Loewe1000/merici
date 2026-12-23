/**
 * Inhalt von Merici Latein: Gliederung, Übungen und Stichwörter der Fehlercodes. Die Technik (Formate, Prüfung, Übersetzer) steht in
 * packages/sprachen/src/content/sprache. Pilot: ein Kapitel in Jahrgang 6.
 */
import { kapitel, type FachInhalt } from "@app/src/content/sprache/fach";
import { EINTRAEGE, TAGS } from "./la6-1";

export const fach: FachInhalt = {
  sprache: "la",
  gliederung: [
    {
      id: "jg6",
      titel: "Jahrgang 6",
      grade: 6,
      kapitel: [kapitel("la6-1", "1", "Substantive und Verben", [
        "a- und o-Deklination: Nominativ und Akkusativ",
        "Präsens: a- und e-Konjugation und esse",
        "Subjekt, Prädikat, Objekt",
        "Wortschatz: Familie und Alltag",
      ])],
    },
  ],
  eintraege: [...EINTRAEGE],
  tags: { ...TAGS },
  // Entwurf: erst nach „Veröffentlichen“ (Verwaltung → Entwürfe) für Kinder und alle Lehrkräfte da
  entwurfKapitel: ["la6-1"],
};
