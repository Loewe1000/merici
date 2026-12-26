// App-Profil von Merici Mathe (Typ und Zugriff: src/shared/profil.ts). Browser und Server lesen daraus.
import type { AppProfil } from "@schule/kern/src/shared/profil";

export const profil: AppProfil = {
  name: "Merici Mathe",
  // slug, key und storage: alter Name aus Kompatibilität (MCP-Name, Datenbankdatei, OIDC-Client, Speicher-Präfixe im Browser)
  slug: "merici-mathe",
  key: "mericimathe",
  fach: "Mathe",
  kursMelden: true,
  gerechnet: "gerechnet",
  geuebt: "gerechnet",
  kursCode: "ma",
  unterricht: "Mathe",
  stunde: "Mathestunde",
  stunden: "Mathestunden",
  tag: "Mathetag",
  unterrichtstage: "Mathe-Unterrichtstage",
  claim: "Ich unterrichte hier Mathe",
  uebungen: "Übungen",
  mailFarben: { kraeftig: "#1b5c4b", hell: "#e4f7f2" },
  loginLead: "Mathe üben in deinem Tempo.",
  beispiele: {
    suche: "runden, Brüche kürzen, Quader",
    sucheKurz: "runden, Zahlenstrahl",
    sucheEins: "runden",
    serienTeil: "Teil 2: Zahlenstrahl",
    ordner: "Brüche",
  },
  storage: {
    dot: "mericimathe",
    legacyDot: "mathemarks",
    dash: "mm",
    textFont: "mm-text-font",
    textFontDirty: "mm-text-font-dirty",
  },
};
