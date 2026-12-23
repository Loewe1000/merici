// App-Profil von Merici Deutsch (Typ und Zugriff: src/shared/profil.ts). Browser und Server lesen daraus.
import type { AppProfil } from "@schule/kern/src/shared/profil";

export const profil: AppProfil = {
  name: "Merici Deutsch",
  // slug, key und storage: Datenbankdatei, OIDC-Client, MCP-Name und Speicher-Präfixe im Browser, nie ändern, sobald die App Daten hat
  slug: "merici-deutsch",
  key: "mericideutsch",
  fach: "Deutsch",
  knobelnOffen: true,
  gerechnet: "gelöst",
  // Wörter für „Aufgabe klappte / klappte nicht“ in den Texten zum Ziel „sicher“ (Kern: shared/goal.ts); Standard wäre „ohne Lösungsweg“
  geklappt: { ok: "nicht gescheitert", miss: "gescheitert", gut: "geschaffte" },
  mitLoesung: "mit Lösung",
  gearbeitet: "gearbeitet",
  geuebt: "geübt",
  kursCode: "de",
  unterricht: "Deutschunterricht",
  stunde: "Deutschstunde",
  stunden: "Deutschstunden",
  tag: "Deutschtag",
  unterrichtstage: "Unterrichtstage",
  claim: "Ich unterrichte hier Deutsch",
  uebungen: "Übungen",
  mailFarben: { kraeftig: "#27509b", hell: "#e7edf8" },
  loginLead: "Deutsch üben in deinem Tempo.",
  beispiele: {
    suche: "Wortarten, Zeitformen, Satzglieder",
    sucheKurz: "Wortarten, Satzglieder",
    sucheEins: "Satzglieder",
    serienTeil: "Teil 2: Zusatzaufgaben",
    ordner: "Satzglieder",
  },
  storage: {
    dot: "mericideutsch",
    dash: "mde",
    textFont: "mde-text-font",
    textFontDirty: "mde-text-font-dirty",
  },
};
