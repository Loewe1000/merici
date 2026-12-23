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
        1: "Fünf Punkte, höchstens zwei bewegen. Mittelwert, Median und Spannweite live.",
        2: "Sieben verschiedene Werte, unteres Quartil, Kennwerte nur beim Prüfen (sechsmal).",
        3: "Sage voraus, was sich ändert, bewege höchstens zwei Punkte, vier Prüfungen.",
      },
      ziel: "Löse drei Aufträge, wobei du in Stufe 2 und 3 nur begrenzt prüfen darfst.",
      anleitung: "Ziehe einen Punkt oder tippe ihn an und schiebe ihn mit den Knöpfen. In Stufe 1 kostet jeder neue Zug Glut. Ist sie aus, wird neu geheizt.",
    },
  },
  {
    block: "spiel-faktor-falle",
    solo: {
      id: "faktor-falle",
      titel: "Faktor-Falle",
      kurz: "Öffne das Polynom-Schloss im Bild mit passenden Linearfaktoren. Das Sonar hilft bei den Nullstellen.",
      stufen: {
        1: "Grad 3, drei ganze Nullstellen. Du siehst das Absolutglied deiner Karten.",
        2: "Grad 3, mit doppelter Nullstelle oder Faktor (2x + 1), ohne Live-Produkt.",
        3: "Grad 4 mit doppelter Nullstelle, einer halbzahligen Nullstelle und Leitkoeffizient 2.",
      },
      ziel: "Öffne drei Schlösser, wobei jeder falsche Schlüssel ein Herz kostet.",
      anleitung: "Tippe eine Karte an, um sie in die Zeile zu setzen. Tippe einen belegten Platz an, um ihn zu leeren. Tippe unter dem Sonar eine Stelle an, um f(x) zu messen. Wenige Messungen bringen mehr Sterne.",
    },
  },
  {
    block: "spiel-tangenten-jagd",
    solo: {
      id: "tangenten-jagd",
      titel: "Tangenten-Jagd",
      kurz: "Stelle die Steigung ein und lege die Tangente an die drei Ziele auf dem Graphen. Sie trifft, wenn die Steigung genau genug passt.",
      stufen: {
        1: "Du liest die Steigung am Graphen ab und schießt. Danach siehst du die Abweichung.",
        2: "Nur der Funktionsterm. Du leitest ab und rechnest die Steigung aus.",
        3: "Nur eine Wertetabelle. Du bestimmst die Steigung näherungsweise mit einem Differenzenquotienten.",
      },
      ziel: "Triff in zwei Runden alle Ziele, wobei jede falsche Steigung ein Herz kostet.",
      anleitung: "Stelle die Steigung ein und feuere. In Stufe 1 kannst du die Kanone auch mit dem Finger am Zielpunkt drehen.",
    },
  },
  {
    block: "spiel-extremwert-werkstatt",
    solo: {
      id: "extremwert-werkstatt",
      titel: "Extremwert-Werkstatt",
      kurz: "Schachtelfabrik: Schneide die Ecken eines Kartons aus und verpacke mehr als die Konkurrenz. Den besten Schnitt findest du mit V′(x) = 0.",
      stufen: {
        1: "Quadratischer Karton: Zielfunktion wählen, probieren, Meisterschnitt berechnen.",
        2: "Rechteckiger Karton, die Ableitung hat zwei Nullstellen.",
        3: "Die Stanze schneidet nur begrenzt tief. Das Beste liegt manchmal am Rand.",
      },
      ziel: "Erfülle drei Aufträge, wobei jede falsche Wahl und jede falsche Rechnung ein Herz kostet.",
      anleitung: "Wähle erst die Zielfunktion. Dann hast du drei Probeschnitte. Zum Schluss berechnest du den besten Schnitt mit V′(x) = 0.",
    },
  },
];
