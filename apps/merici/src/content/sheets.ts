// Eingebaute Übungsseiten (öffentlich, ohne Anmeldung übbar, nichts wird gespeichert).
// Eigene Seiten legen Lehrkräfte in der Lehreransicht an (Datenbank); diese hier sind im Code
// hinterlegt und damit versioniert.

import type { PracticeSheet } from "../shared/api-types";

/**
 * Klassenarbeit 1 · MA-5a (Schuljahr 26/27) – nach der Checkliste „Das kann ich schon“
 * (Stand 24.09.2026: ohne Maßstab). Reihenfolge wie im Unterricht, nicht wie im Buch.
 */
const ka1MA5a: PracticeSheet = {
  id: "builtin-ka1-5a",
  slug: "ka1-5a",
  title: "Klassenarbeit 1",
  subtitle: "MA-5a",
  published: true,
  source: "builtin",
  updatedAt: "2026-09-24T09:00:00.000Z",
  sections: [
    {
      title: "1 · Daten",
      items: [
        { text: "Strichliste und Häufigkeitstabelle anlegen", blockIds: ["daten-urliste-strichliste", "daten-haeufigkeitstabelle"] },
        { text: "ein Säulen- und ein Balkendiagramm zeichnen", blockIds: ["daten-saeulendiagramm-zeichnen"] },
        { text: "aus einem Diagramm die Werte ablesen", blockIds: ["daten-diagramm-ablesen"] },
      ],
    },
    {
      title: "2 · Große Zahlen",
      items: [
        { text: "Zahlen in die Stellenwerttafel eintragen", blockIds: ["zahl-stellenwerttafel-eintragen", "zahl-stellenwerttafel-ablesen"] },
        { text: "Zahlwort und Zahl ineinander übersetzen", blockIds: ["zahl-zahlwort-zu-zahl", "zahl-zahl-zu-zahlwort"] },
        { text: "Zahlen der Größe nach ordnen", blockIds: ["zahl-ordnen", "zahl-vergleichen"] },
      ],
    },
    {
      title: "3 · Zahlenstrahl",
      items: [
        { text: "ablesen, welche Zahlen markiert sind", blockIds: ["zstrahl-ablesen"] },
        { text: "Zahlen am Zahlenstrahl eintragen", blockIds: ["zstrahl-eintragen"] },
      ],
    },
    {
      title: "4 · Runden",
      items: [
        { text: "eine Zahl auf eine vorgegebene Stelle runden", blockIds: ["runden-stelle", "runden-zahlenstrahl"] },
      ],
    },
    {
      title: "5 · Größen",
      items: [
        { text: "Einheiten nennen: Länge, Gewicht, Zeit, Geld", blockIds: ["groesse-einheit-zuordnen", "groesse-einheit-passend"] },
        { text: "Größen über mehrere Einheiten umrechnen", blockIds: ["einheit-mehrschritt"] },
        { text: "gemischte Angaben umrechnen", blockIds: ["einheit-gemischt", "komma-gemischt"] },
        { text: "Größen mit Kommazahlen umrechnen", blockIds: ["komma-einheitentafel", "komma-ohne-komma", "komma-mit-komma"] },
        { text: "Größen vergleichen und der Größe nach ordnen", blockIds: ["einheit-vergleichen-ordnen", "komma-vergleichen-ordnen"] },
        { text: "mit Größen rechnen und einfache Sachaufgaben lösen", blockIds: ["groesse-rechnen", "einheit-sachkontext"] },
      ],
    },
  ],
};

export const builtinSheets: PracticeSheet[] = [ka1MA5a];
