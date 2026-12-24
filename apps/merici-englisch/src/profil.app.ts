// App-Profil von Merici Englisch (Typ und Zugriff: src/shared/profil.ts). Browser und Server lesen daraus.
import type { AppProfil } from "@schule/kern/src/shared/profil";

export const profil: AppProfil = {
  name: "Merici Englisch",
  // slug, key und storage: Datenbankdatei, OIDC-Client, MCP-Name und Speicher-Präfixe im Browser, nie ändern, sobald die App Daten hat
  slug: "merici-englisch",
  key: "mericienglisch",
  fach: "Englisch",
  knobelnOffen: true,
  gerechnet: "gelöst",
  // Wörter für „Aufgabe klappte / klappte nicht“ in den Texten zum Ziel „sicher“ (Kern: shared/goal.ts); Standard wäre „ohne Lösungsweg“
  geklappt: { ok: "nicht gescheitert", miss: "gescheitert", gut: "geschaffte" },
  mitLoesung: "mit Lösung",
  gearbeitet: "gearbeitet",
  geuebt: "geübt",
  kursCode: "en",
  unterricht: "Englischunterricht",
  stunde: "Englischstunde",
  stunden: "Englischstunden",
  tag: "Englischtag",
  unterrichtstage: "Unterrichtstage",
  claim: "Ich unterrichte hier Englisch",
  uebungen: "Übungen",
  mailFarben: { kraeftig: "#00576f", hell: "#e1f5fb" },
  loginLead: "Englisch üben in deinem Tempo.",
  beispiele: {
    suche: "Simple past, Verbformen, Fragen",
    sucheKurz: "Simple past, Fragen",
    sucheEins: "Simple past",
    serienTeil: "Teil 2: Zusatzaufgaben",
    ordner: "Simple past",
  },
  storage: {
    dot: "mericienglisch",
    dash: "men",
    textFont: "men-text-font",
    textFontDirty: "men-text-font-dirty",
  },
};
