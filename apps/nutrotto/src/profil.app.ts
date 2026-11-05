// App-Profil von Nutrotto (Typ und Zugriff: src/shared/profil.ts). Browser und Server lesen daraus.
import type { AppProfil } from "@schule/kern/src/shared/profil";

export const profil: AppProfil = {
  name: "Merici Informatik",
  slug: "nutrotto",
  key: "nutrotto",
  fach: "Informatik",
  gerechnet: "gelöst",
  geuebt: "geübt",
  kursCode: "if",
  unterricht: "Unterricht",
  stunde: "Unterrichtsstunde",
  stunden: "Unterrichtsstunden",
  tag: "Unterrichtstag",
  unterrichtstage: "Unterrichtstage",
  claim: "Ich unterrichte hier Informatik",
  uebungen: "Übungen",
  loginLead: "Programmieren lernen in deinem Tempo.",
  beispiele: {
    suche: "Schleife, Morse, Binär",
    sucheKurz: "Schleife, Morse",
    sucheEins: "Schleife",
    serienTeil: "Teil 2: Zusatzaufgaben",
    ordner: "Schleifen",
  },
  storage: {
    dot: "nutrotto",
    dash: "mm",
    lernstandSub: "nutrotto.ls-sub",
    textFont: "nutrotto.textFont",
    textFontDirty: "nutrotto.textFont.dirty",
  },
};
