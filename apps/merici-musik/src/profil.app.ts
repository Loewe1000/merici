// App-Profil von Merici Musik (Typ und Zugriff: src/shared/profil.ts). Browser und Server lesen daraus.
import type { AppProfil } from "@schule/kern/src/shared/profil";

export const profil: AppProfil = {
  name: "Merici Musik",
  // slug, key und storage: Datenbankdatei, OIDC-Client, MCP-Name und Speicher-Präfixe im Browser, nie ändern, sobald die App Daten hat
  slug: "merici-musik",
  key: "mericimusik",
  fach: "Musik",
  knobelnOffen: true,
  gerechnet: "gelöst",
  // Wörter für „Aufgabe klappte / klappte nicht“ in den Texten zum Ziel „sicher“ (Kern: shared/goal.ts); Standard wäre „ohne Lösungsweg“
  geklappt: { ok: "nicht gescheitert", miss: "gescheitert", gut: "geschaffte" },
  mitLoesung: "mit Lösung",
  gearbeitet: "gearbeitet",
  geuebt: "geübt",
  kursCode: "mu",
  unterricht: "Musik",
  stunde: "Musikstunde",
  stunden: "Musikstunden",
  tag: "Musiktag",
  unterrichtstage: "Musik-Unterrichtstage",
  claim: "Ich unterrichte hier Musik",
  uebungen: "Übungen",
  mailFarben: { kraeftig: "#50307f", hell: "#efe7f8" },
  loginLead: "Musik üben in deinem Tempo.",
  beispiele: {
    suche: "Notennamen, Notenwerte, Taktarten",
    sucheKurz: "Notennamen, Notenwerte",
    sucheEins: "Notennamen",
    serienTeil: "Teil 2: Zusatzaufgaben",
    ordner: "Notenwerte",
  },
  storage: {
    dot: "mericimusik",
    dash: "mu",
    textFont: "mu-text-font",
    textFontDirty: "mu-text-font-dirty",
  },
};
