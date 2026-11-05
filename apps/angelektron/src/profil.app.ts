// App-Profil von Angelektron (Typ und Zugriff: src/shared/profil.ts). Browser und Server lesen daraus.
import type { AppProfil } from "@schule/kern/src/shared/profil";

export const profil: AppProfil = {
  name: "Merici Physik",
  slug: "angelektron",
  key: "angelektron",
  fach: "Physik",
  gerechnet: "gerechnet",
  geuebt: "gerechnet",
  kursCode: "ph",
  unterricht: "Physik",
  stunde: "Physikstunde",
  stunden: "Physikstunden",
  tag: "Physiktag",
  unterrichtstage: "Physik-Unterrichtstage",
  claim: "Ich unterrichte hier Physik",
  uebungen: "Physik-Übungen",
  loginLead: "Physik üben in deinem Tempo.",
  beispiele: {
    suche: "Energiekonten, Wandler, Pfeile",
    sucheKurz: "Energiekonten, Wandler",
    sucheEins: "Energiekonten",
    serienTeil: "Teil 2: Energiekonten",
    ordner: "Energie",
  },
  werkstatt: {
    vorlage: "energie",
    beispielName: "Energie eines Geräts",
    titel: "Energie eines Geräts berechnen",
    beschreibung: "Aus Leistung und Betriebszeit die aufgenommene Energie berechnen.",
    suche: "Energiekonten oder Pfeile beschriften",
  },
  storage: {
    dot: "angelektron",
    dash: "ae",
    lernstandSub: "ae-ls-sub",
    textFont: "ae-text-font",
    textFontDirty: "ae-text-font-dirty",
  },
};
