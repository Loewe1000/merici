// App-Profil von Merici Informatik (Typ und Zugriff: src/shared/profil.ts). Browser und Server lesen daraus.
import type { AppProfil } from "@schule/kern/src/shared/profil";
import { jahrgang13HatEigenesBuch } from "@schule/kern/src/shared/grades";

// Q1 (12) und Q2 (13) sind zwei Bücher
jahrgang13HatEigenesBuch();

export const profil: AppProfil = {
  name: "Merici Informatik",
  // slug, key und storage: alter Name aus Kompatibilität (MCP-Name, Datenbankdatei, OIDC-Client, Speicher-Präfixe im Browser)
  slug: "nutrotto",
  key: "nutrotto",
  fach: "Informatik",
  kursMelden: true,
  gerechnet: "gelöst",
  // Wörter für „Aufgabe klappte / klappte nicht“ in den Texten zum Ziel „sicher“ (Kern: shared/goal.ts); Standard wäre „ohne Lösungsweg“
  geklappt: { ok: "nicht gescheitert", miss: "gescheitert", gut: "geschaffte" },
  mitLoesung: "mit Lösung",
  gearbeitet: "gearbeitet",
  lobKapitel: true,
  geuebt: "geübt",
  kursCode: "if",
  unterricht: "Unterricht",
  stunde: "Unterrichtsstunde",
  stunden: "Unterrichtsstunden",
  tag: "Unterrichtstag",
  unterrichtstage: "Unterrichtstage",
  claim: "Ich unterrichte hier Informatik",
  uebungen: "Übungen",
  mailFarben: { kraeftig: "#1d3d78", hell: "#e7edf8" },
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
    // „nu“ seit 08.12.2026: vorher „mm“ wie Mathe; unter einer gemeinsamen Adresse löschte das Abmelden in einem Fach sonst
    // die Editor-Sicherungen des anderen. Alte Schlüssel übernimmt main.tsx, wenn die App allein auf ihrer Adresse liegt.
    dash: "nu",
    legacyDash: "mm",
    textFont: "nutrotto.textFont",
    textFontDirty: "nutrotto.textFont.dirty",
  },
};
