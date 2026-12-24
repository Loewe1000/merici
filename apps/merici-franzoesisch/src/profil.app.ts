// App-Profil von Merici Französisch (Typ und Zugriff: src/shared/profil.ts). Browser und Server lesen daraus.
import type { AppProfil } from "@schule/kern/src/shared/profil";

export const profil: AppProfil = {
  name: "Merici Französisch",
  // slug, key und storage: Datenbankdatei, OIDC-Client, MCP-Name und Speicher-Präfixe im Browser, nie ändern, sobald die App Daten hat
  slug: "merici-franzoesisch",
  key: "mericifranzoesisch",
  fach: "Französisch",
  knobelnOffen: true,
  gerechnet: "gelöst",
  // Wörter für „Aufgabe klappte / klappte nicht“ in den Texten zum Ziel „sicher“ (Kern: shared/goal.ts); Standard wäre „ohne Lösungsweg“
  geklappt: { ok: "nicht gescheitert", miss: "gescheitert", gut: "geschaffte" },
  mitLoesung: "mit Lösung",
  gearbeitet: "gearbeitet",
  geuebt: "geübt",
  kursCode: "fr",
  unterricht: "Französischunterricht",
  stunde: "Französischstunde",
  stunden: "Französischstunden",
  tag: "Französischtag",
  unterrichtstage: "Unterrichtstage",
  claim: "Ich unterrichte hier Französisch",
  uebungen: "Übungen",
  mailFarben: { kraeftig: "#62445d", hell: "#f5e6f3" },
  loginLead: "Französisch üben in deinem Tempo.",
  beispiele: {
    suche: "Artikel, être, Verben auf -er",
    sucheKurz: "Artikel, être",
    sucheEins: "Artikel",
    serienTeil: "Teil 2: Zusatzaufgaben",
    ordner: "Artikel",
  },
  storage: {
    dot: "mericifranzoesisch",
    dash: "mfr",
    textFont: "mfr-text-font",
    textFontDirty: "mfr-text-font-dirty",
  },
};
