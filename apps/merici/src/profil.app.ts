// App-Profil von Merici-Mathe (Typ und Zugriff: src/shared/profil.ts). Browser und Server lesen daraus.
import type { AppProfil } from "@schule/kern/src/shared/profil";

export const profil: AppProfil = {
  name: "Merici Mathe",
  slug: "merici-mathe",
  key: "mericimathe",
  fach: "Mathe",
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
    lernstandSub: "mm-ls-sub",
    textFont: "mm-text-font",
    textFontDirty: "mm-text-font-dirty",
  },
};
