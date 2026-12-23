// App-Profil von Merici Spanisch (Typ und Zugriff: src/shared/profil.ts). Browser und Server lesen daraus.
import type { AppProfil } from "@schule/kern/src/shared/profil";

export const profil: AppProfil = {
  name: "Merici Spanisch",
  // slug, key und storage: Datenbankdatei, OIDC-Client, MCP-Name und Speicher-Präfixe im Browser, nie ändern, sobald die App Daten hat
  slug: "merici-spanisch",
  key: "mericispanisch",
  fach: "Spanisch",
  knobelnOffen: true,
  gerechnet: "gelöst",
  // Wörter für „Aufgabe klappte / klappte nicht“ in den Texten zum Ziel „sicher“ (Kern: shared/goal.ts); Standard wäre „ohne Lösungsweg“
  geklappt: { ok: "nicht gescheitert", miss: "gescheitert", gut: "geschaffte" },
  mitLoesung: "mit Lösung",
  gearbeitet: "gearbeitet",
  geuebt: "geübt",
  kursCode: "es",
  unterricht: "Spanischunterricht",
  stunde: "Spanischstunde",
  stunden: "Spanischstunden",
  tag: "Spanischtag",
  unterrichtstage: "Unterrichtstage",
  claim: "Ich unterrichte hier Spanisch",
  uebungen: "Übungen",
  mailFarben: { kraeftig: "#27509b", hell: "#e7edf8" },
  loginLead: "Spanisch üben in deinem Tempo.",
  beispiele: {
    suche: "Artikel, ser, Verben auf -ar",
    sucheKurz: "Artikel, ser",
    sucheEins: "Artikel",
    serienTeil: "Teil 2: Zusatzaufgaben",
    ordner: "Artikel",
  },
  storage: {
    dot: "mericispanisch",
    dash: "mes",
    textFont: "mes-text-font",
    textFontDirty: "mes-text-font-dirty",
  },
};
