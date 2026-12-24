// App-Profil von Merici Latein (Typ und Zugriff: src/shared/profil.ts). Browser und Server lesen daraus.
import type { AppProfil } from "@schule/kern/src/shared/profil";

export const profil: AppProfil = {
  name: "Merici Latein",
  // slug, key und storage: Datenbankdatei, OIDC-Client, MCP-Name und Speicher-Präfixe im Browser, nie ändern, sobald die App Daten hat
  slug: "merici-latein",
  key: "mericilatein",
  fach: "Latein",
  knobelnOffen: true,
  gerechnet: "gelöst",
  // Wörter für „Aufgabe klappte / klappte nicht“ in den Texten zum Ziel „sicher“ (Kern: shared/goal.ts); Standard wäre „ohne Lösungsweg“
  geklappt: { ok: "nicht gescheitert", miss: "gescheitert", gut: "geschaffte" },
  mitLoesung: "mit Lösung",
  gearbeitet: "gearbeitet",
  geuebt: "geübt",
  kursCode: "la",
  unterricht: "Lateinunterricht",
  stunde: "Lateinstunde",
  stunden: "Lateinstunden",
  tag: "Lateintag",
  unterrichtstage: "Unterrichtstage",
  claim: "Ich unterrichte hier Latein",
  uebungen: "Übungen",
  mailFarben: { kraeftig: "#283a00", hell: "#f3fbe1" },
  loginLead: "Latein üben in deinem Tempo.",
  beispiele: {
    suche: "Substantive, Verbformen, Satzglieder",
    sucheKurz: "Substantive, Verbformen",
    sucheEins: "Verbformen",
    serienTeil: "Teil 2: Zusatzaufgaben",
    ordner: "Verbformen",
  },
  storage: {
    dot: "mericilatein",
    dash: "mla",
    textFont: "mla-text-font",
    textFontDirty: "mla-text-font-dirty",
  },
};
