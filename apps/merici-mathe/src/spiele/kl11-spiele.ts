// Angaben der Kl.-11-Spiele der Einführungsphase (rein rechnerisch, ohne React). Logik und Oberfläche je Spiel:
//   Kennwert-Schmiede  Kap. 1  kennwert-schmiede.ts / ui/KennwertSchmiede.tsx
//   Faktor-Falle       Kap. 3  faktor-falle.ts / ui/FaktorFalle.tsx
//   Tangenten-Jagd     Kap. 4  tangenten-jagd.ts / ui/TangentenJagd.tsx
//   Extremwert-Werkstatt  Kap. 5  extremwert-werkstatt.ts / ui/ExtremwertWerkstatt.tsx
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export const KL11_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-kennwert-schmiede",
    solo: {
      id: "kennwert-schmiede",
      titel: "Kennwert-Schmiede",
      kurz: "Verschiebe Punkte auf dem Zahlenstrahl, bis Mittelwert, Median und Spannweite die Zielwerte haben.",
      stufen: {
        1: "Fünf Punkte, Ziele für Mittelwert, Median und Spannweite, live sichtbar.",
        2: "Sieben verschiedene Werte, unteres Quartil, Kennwerte nur beim Prüfen (sechsmal).",
        3: "Sage voraus, was sich ändert, bewege höchstens zwei Punkte, vier Prüfungen.",
      },
      ziel: "Löse drei Aufträge, wobei du in Stufe 2 und 3 nur begrenzt prüfen darfst.",
      anleitung: "Ziehe einen Punkt oder tippe ihn an und schiebe ihn mit den Knöpfen. Du kannst auch eine Stelle auf dem Strahl antippen.",
    },
  },
  {
    block: "spiel-faktor-falle",
    solo: {
      id: "faktor-falle",
      titel: "Faktor-Falle",
      kurz: "Öffne das Polynom-Schloss im Bild mit passenden Linearfaktoren. Der Einsetz-Rechner hilft bei den Nullstellen.",
      stufen: {
        1: "Grad 3, drei ganze Nullstellen. Du siehst das Absolutglied deiner Karten.",
        2: "Grad 3, mit doppelter Nullstelle oder Faktor (2x + 1), ohne Live-Produkt.",
        3: "Grad 4 mit doppelter Nullstelle, einer halbzahligen Nullstelle und Leitkoeffizient 2.",
      },
      ziel: "Öffne drei Schlösser, wobei jeder falsche Schlüssel ein Herz kostet.",
      anleitung: "Tippe eine Karte an, um sie in die Zeile zu setzen. Tippe einen belegten Platz an, um ihn zu leeren. Mit dem Einsetz-Rechner findest du Nullstellen.",
    },
  },
  {
    block: "spiel-tangenten-jagd",
    solo: {
      id: "tangenten-jagd",
      titel: "Tangenten-Jagd",
      kurz: "Stelle die Steigung ein und lege die Tangente an die drei Ziele auf dem Graphen. Sie trifft, wenn die Steigung genau genug passt.",
      stufen: {
        1: "Du siehst die Gerade live und liest die Steigung ab.",
        2: "Nur der Funktionsterm. Du leitest ab und rechnest die Steigung aus.",
        3: "Nur eine Wertetabelle. Du bestimmst die Steigung näherungsweise mit einem Differenzenquotienten.",
      },
      ziel: "Triff in zwei Runden alle Ziele, wobei jede falsche Steigung ein Herz kostet.",
      anleitung: "Stelle die Steigung mit − und + oder im Zahlfeld ein und lege die Tangente an.",
    },
  },
  {
    block: "spiel-extremwert-werkstatt",
    solo: {
      id: "extremwert-werkstatt",
      titel: "Extremwert-Werkstatt",
      kurz: "Stelle die Zielfunktion auf und berechne die Extremstelle mit A′(x) = 0. Prüfe den erlaubten Bereich.",
      stufen: {
        1: "Drei Gehege an Wänden: Zielfunktion wählen, x mit A′(x) = 0 berechnen.",
        2: "Fenster und Laufbahn mit Kreisen oder Dreiecken, Stelle meist nicht glatt.",
        3: "Rechteck unter der Parabel. Gesucht ist die größte Fläche, manchmal am Rand.",
      },
      ziel: "Löse drei Aufgaben, wobei jede falsche Wahl und jede falsche Stelle ein Herz kostet.",
      anleitung: "Wähle erst die Zielfunktion und tippe dann die Stelle mit A′ = 0 ein. In Stufe 3 gibst du danach die größte Fläche an.",
    },
  },
];
