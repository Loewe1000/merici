// Angaben der Spiele zu Geometrie, Gleichungen und Gleichungssystemen (Kl. 7 Kap. 4, 5, 7 und Kl. 8 Kap. 2, 5).
// Ohne React, damit Browser und Server dieselbe Liste kennen. Angemeldet in index.ts, Oberfläche: ui/anmelden-geometrie.ts.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";
import { landspiel } from "./landnahme";

export const GEOMETRIE_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-staebe-baukasten", // Kl. 7 · 4 Kongruente Figuren
    solo: {
      id: "staebe-baukasten",
      titel: "Stäbe-Baukasten",
      kurz: "Wähle drei Stäbe und lege sie zu einem Dreieck. Finde alle verschiedenen Dreiecke, die in den Kasten passen, und fülle das Album.",
      stufen: {
        1: "5 Stäbe, ganze Zentimeter",
        2: "6 Stäbe, zwei gleich lang (kongruente Dreiecke), Stäbe, die flach aufeinander liegen",
        3: "7 Stäbe, zwei Paare gleich lang, größere Längen und mehr Dreiecke",
      },
      ziel: "Fülle das ganze Album mit höchstens 2 Fehlversuchen (Stufe 2 und 3: höchstens 3).",
      anleitung: "Tippe drei Stäbe an und lege sie. Schließen sie sich, kommt das Dreieck ins Album.",
    },
  },
  {
    block: "spiel-schatzkarte", // Kl. 7 · 5 Geometrische Konstruktionen
    solo: {
      id: "schatzkarte",
      titel: "Schatzkarten-Rallye",
      kurz: "Jeder Hinweis beschreibt einen geometrischen Ort. Lege ihn auf die Karte und grabe den Schatz am Schnittpunkt aus.",
      stufen: {
        1: "Zwei Hinweise: Mittelsenkrechte und Kreis",
        2: "Zwei Hinweise, auch die Winkelhalbierende zwischen zwei Wegen",
        3: "Drei Hinweise: Mittelsenkrechte, Winkelhalbierende und Kreis",
      },
      ziel: "Finde 3 Schätze mit höchstens 3 Fehlern (Stufe 3: höchstens 4).",
      anleitung: "Wähle zu jedem Hinweis den passenden Ort, er wird auf die Karte gelegt. Tippe dann auf den Schnittpunkt und grabe dort.",
    },
  },
  {
    block: "spiel-konstruktions-werkstatt", // Kl. 7 · 5 Geometrische Konstruktionen (dazu 4.2 sss)
    solo: {
      id: "konstruktions-werkstatt",
      titel: "Konstruktions-Werkstatt",
      kurz: "Konstruiere nur mit Zirkel und Lineal, am besten in wenigen Schritten. Jede geschaffte Grundkonstruktion wird dein eigenes Werkzeug.",
      stufen: {
        1: "Grundkonstruktionen: gleichseitiges Dreieck, Mittelsenkrechte, Mittelpunkt, Senkrechte, Lot, Winkelhalbierende",
        2: "Anwenden: Parallele, Dreieck aus drei Seiten, Kreismittelpunkt, Tangente, 60°-Winkel.",
        3: "Dreieck und Kreis: Umkreis, Inkreis, Schwerpunkt, Höhenschnittpunkt, Thaleskreis, Tangente von außen",
      },
      ziel: "Löse alle Aufgaben mit höchstens 3 Fehlern. Mehr als 4 Schritte über dem Bestwert zählen als Fehler.",
      anleitung: "Wähle ein Werkzeug und tippe die Punkte an. Mit dem Zirkel tippst du erst den Mittelpunkt, dann einen Punkt des Kreises. Ein freier Radius geht auch, wenn du irgendwohin tippst.",
    },
  },
  {
    block: "spiel-waagenmeister", // Kl. 7 · 7 Gleichungen
    solo: {
      id: "waagenmeister",
      titel: "Waagenmeister",
      kurz: "Forme die Waage im Gleichgewicht um, bis eine Kiste allein steht. Was du links tust, tust du auch rechts.",
      stufen: {
        1: "Gewichte und Kisten wegnehmen",
        2: "zusätzlich beide Seiten teilen",
        3: "Kisten auf beiden Seiten, mehrere Schritte nacheinander",
      },
      ziel: "Löse 4 Waagen mit höchstens 3 Fehlern. Zu viele Züge zählen als Fehler.",
      anleitung: "Wähle die Anzahl, dann tippe einen Zug an. Jeder Zug gilt für beide Seiten. „Neu legen“ ist einmal frei, danach kostet es einen Fehler.",
    },
  },
  {
    block: "spiel-dreiecks-landnahme", // Kl. 8 · 2 Flächen und Volumen
    zug: landspiel,
  },
  {
    block: "spiel-piratenkarte", // Kl. 8 · 5 Lineare Gleichungssysteme
    solo: {
      id: "piratenkarte",
      titel: "Piratenkarte",
      kurz: "Zwei Hinweise sind Gleichungen, der Schatz liegt auf beiden Linien. Rechne Punkte aus, zeichne die Linien und grabe den Schatz aus.",
      stufen: {
        1: "Hinweise als y = mx + t, Schnittpunkt auf einem Gitterpunkt.",
        2: "Steigungen mit Brüchen, Hinweise auch als ax + by = c",
        3: "Auch Karten ohne Schatz oder mit unendlich vielen Schatzplätzen",
      },
      ziel: "Löse 4 Karten mit höchstens 3 Fehlern (Stufe 3: 4).",
      anleitung: "Rechne zwei Punkte je Linie aus, dann siehst du die Linie. Du kannst auch gleich x und y eintippen oder die Karte antippen. Ab dem dritten falschen Prüfen kostet jedes ein Herz.",
    },
  },
];
