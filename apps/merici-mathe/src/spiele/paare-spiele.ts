// Angaben der drei Memory-Spiele (Baustein: paare.ts, Oberfläche: ui/Paare.tsx). Ohne React, damit Browser und Server dieselbe
// Liste kennen. Angemeldet in index.ts.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";
import { BRUCH_STUFEN, BRUCH_ZIEL } from "./paare-bruch";
import { GLEICHUNG_STUFEN, GLEICHUNG_ZIEL } from "./paare-gleichung";
import { ZUORDNUNG_STUFEN, ZUORDNUNG_ZIEL } from "./paare-zuordnung";

export const PAARE_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-bruch-memory",
    solo: {
      id: "bruch-memory",
      titel: "Bruch-Memory",
      kurz: "Decke Karten auf und finde ohne Zeitdruck, was zusammengehört: Bild, Bruch, Dezimalzahl und Prozent.",
      stufen: BRUCH_STUFEN,
      ziel: BRUCH_ZIEL,
      anleitung: "Decke Karten auf, die zusammengehören. Die Rückseite zeigt die Art der Karte. Ein Herz verlierst du nur, wenn die falsche oder die passende Karte schon einmal offen war.",
    },
  },
  {
    block: "spiel-zuordnung-memory",
    solo: {
      id: "darstellungs-memory",
      titel: "Darstellungs-Memory",
      kurz: "Finde die Vierergruppen: Zu jeder Zuordnung gehören Text, Tabelle, Graph und Term.",
      stufen: ZUORDNUNG_STUFEN,
      ziel: ZUORDNUNG_ZIEL,
      anleitung: "Decke Karten auf, die zusammengehören. Die Rückseite zeigt die Art der Karte. Ein Herz verlierst du nur, wenn die falsche oder die passende Karte schon einmal offen war.",
    },
  },
  {
    block: "spiel-gleichung-memory",
    solo: {
      id: "gleichungs-memory",
      titel: "Gleichungs-Memory",
      kurz: "Finde die Vierergruppen: Aufgabe, Waage, Gleichung und Lösung zeigen eine Gleichung.",
      stufen: GLEICHUNG_STUFEN,
      ziel: GLEICHUNG_ZIEL,
      anleitung: "Decke Karten auf, die zusammengehören. Die Rückseite zeigt die Art der Karte. Ein Herz verlierst du nur, wenn die falsche oder die passende Karte schon einmal offen war.",
    },
  },
];
