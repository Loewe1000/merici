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
      kurz: "Bau die Zielkarten aus Stäben. Sag voraus, ob sich drei Stäbe schließen, und klapp sie mit dem Finger zu. Knappe Fälle bringen doppelte Punkte.",
      stufen: {
        1: "4 Karten, 5 Stäbe",
        2: "5 Karten, 6 Stäbe, auch gleichschenklig und flach",
        3: "6 Karten, 7 Stäbe, größere Längen",
      },
      ziel: "Fülle alle Zielkarten. Die Herzen zeigen, wie viele falsche Vorhersagen frei sind.",
      anleitung: "Such dir eine Karte aus, tippe drei Stäbe an und sag voraus, was passiert. Dann klapp die Stäbe zu. Passt dein Bau zur Karte, ist sie gefüllt. Ein Bau kann auch zwei Karten füllen.",
    },
  },
  {
    block: "spiel-schatzkarte", // Kl. 7 · 5 Geometrische Konstruktionen
    solo: {
      id: "schatzkarte",
      titel: "Schatzkarten-Rallye",
      kurz: "Jeder Hinweis beschreibt einen geometrischen Ort. Konstruiere ihn auf der Schatzinsel und grabe am Schnittpunkt. Wer gut schätzt oder früh richtig gräbt, sammelt mehr Münzen.",
      stufen: {
        1: "Zwei Hinweise: Kreise und Mittelsenkrechten in wechselnder Folge",
        2: "Zwei Hinweise, auch die Winkelhalbierende zwischen zwei Wegen",
        3: "Drei Hinweise, und jeder wird gebraucht",
      },
      ziel: "Finde 3 Schätze mit höchstens 3 Fehlern (Stufe 3: höchstens 4).",
      anleitung: "Wähle zu jedem Hinweis ein Werkzeug und tippe die passenden Orte auf der Karte an. Beim Kreis stellst du den Radius ein. Dann tippe auf den Schnittpunkt und grabe. Vorher darfst du eine Fahne zum Schätzen setzen. Ab der ersten Linie darfst du auch einmal früh graben.",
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
      anleitung: "Wähle ein Werkzeug und tippe die Punkte an. Mit dem Zirkel tippst du erst den Mittelpunkt, dann einen Punkt des Kreises. Ein freier Radius geht auch, wenn du irgendwohin tippst. Einen gesuchten Punkt setzt du am Ende mit dem Werkzeug Punkt auf den Schnittpunkt.",
    },
  },
  {
    block: "spiel-waagenmeister", // Kl. 7 · 7 Gleichungen
    solo: {
      id: "waagenmeister",
      titel: "Waagenmeister",
      kurz: "Wähle die richtige Umformung für beide Seiten, bis eine Kiste allein steht. Kurze Wege und gewonnene Wetten füllen dein Regal mit Prunkgewichten.",
      stufen: {
        1: "Gewichte und Kisten wegnehmen, ab der zweiten Waage auch teilen",
        2: "Teilen mit größeren Zahlen und gemeinsamen Teilern",
        3: "Kisten auf beiden Seiten, mehrere Schritte nacheinander",
      },
      ziel: "Löse 4 Waagen mit höchstens 3 Fehlern. Zu viele Züge zählen als Fehler.",
      anleitung: "Wähle die Art und die Zahl, dann wende die Umformung auf beide Seiten an. Geht sie nicht, kippt die Waage. „Neu legen“ ist einmal ohne Fehler möglich. Vor dem ersten Zug darfst du wetten, wie schwer eine Kiste ist.",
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
      kurz: "Zwei Hinweise sind Gleichungen, der Schatz liegt auf beiden Linien. Rechne Punkte aus, steck die Pflöcke selbst und grabe. Wer ohne Seile wettet, bekommt dreifache Münzen.",
      stufen: {
        1: "Hinweise als y = mx + t, Schnittpunkt auf einem Gitterpunkt.",
        2: "Steigungen mit Brüchen, Hinweise auch als ax + by = c",
        3: "Erst aus den Gleichungen ablesen: ein Schatzplatz, keiner oder unendlich viele",
      },
      ziel: "Löse 4 Karten mit höchstens 3 Fehlern (Stufe 3: 4).",
      anleitung: "Wähle ein x, rechne y und tippe den Punkt auf der Karte an. Mit „Pflock“ steckst du ihn, zwei richtige Pflöcke spannen das Seil. Der erste schiefe Pflock je Karte ist frei. Auf der Nebelkarte musst du rechnen.",
    },
  },
];
