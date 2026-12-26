// App-Profil von Merici Physik (Typ und Zugriff: src/shared/profil.ts). Browser und Server lesen daraus.
import type { AppProfil } from "@schule/kern/src/shared/profil";

export const profil: AppProfil = {
  name: "Merici Physik",
  // slug, key und storage: alter Name aus Kompatibilität (MCP-Name, Datenbankdatei, OIDC-Client, Speicher-Präfixe im Browser)
  slug: "angelektron",
  key: "angelektron",
  fach: "Physik",
  kursMelden: true,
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
  mailFarben: { kraeftig: "#7f3a13", hell: "#fbeae1" },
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
    textFont: "ae-text-font",
    textFontDirty: "ae-text-font-dirty",
  },
};
