// Angaben der Bingo-Spiele (rein rechnerisch, ohne React). Baustein: bingo.ts, Oberfläche: ui/Bingo.tsx.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export const BINGO_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-teiler-bingo",
    solo: {
      id: "teiler-bingo",
      titel: "Teiler-Bingo",
      kurz: "Auf der Karte stehen Zahlen. Tippe die Zahl an, die zum Hinweis passt, etwa „teilbar durch 3 und durch 4“. Manchmal passt keine.",
      stufen: {
        1: "Endziffernregeln: Teilbarkeit durch 2, 5 und 10, dazu die Anzahl der Stellen.",
        2: "Teilbarkeit durch 3, 4, 6 und 9, dazu die Quersumme.",
        3: "Vierstellige Zahlen, drei Bedingungen, auch Teilbarkeit durch 8 und 12.",
      },
      ziel: "Fülle auf jeder Karte eine Reihe (Stufe 3: zwei Reihen) mit höchstens 3 Fehlern.",
    },
  },
  {
    block: "spiel-bruch-bingo",
    solo: {
      id: "bruch-bingo",
      titel: "Bruch-Bingo",
      kurz: "Rechne Aufgaben mit Brüchen und tippe das Ergebnis auf der Karte an. Auf der Karte lauern auch die Ergebnisse typischer Fehler. Manche Ergebnisse stehen gar nicht darauf.",
      stufen: {
        1: "Gleichnamige Brüche addieren und subtrahieren.",
        2: "Ungleichnamige Brüche, ein Nenner passt in den anderen.",
        3: "Beliebige Nenner, Ergebnisse auch als gemischte Zahl. Zwei Reihen voll.",
      },
      ziel: "Fülle auf jeder Karte eine Reihe (Stufe 3: zwei Reihen) mit höchstens 3 Fehlern.",
    },
  },
  {
    block: "spiel-prozent-bingo",
    solo: {
      id: "prozent-bingo",
      titel: "Prozent-Bingo",
      kurz: "Rechne Aufgaben zur Prozentrechnung und tippe das Ergebnis auf der Karte an. Achte darauf, was gesucht ist. Manche Ergebnisse stehen nicht auf der Karte.",
      stufen: {
        1: "Prozentwert gesucht: wie viel sind 15 % von 80 €?",
        2: "Prozentwert und Grundwert gemischt, dazu Karten, auf denen der Prozentsatz gesucht ist.",
        3: "Rabatt, Aufschlag und Rückwärtsrechnen im Alltag. Zwei Reihen voll.",
      },
      ziel: "Fülle auf jeder Karte eine Reihe (Stufe 3: zwei Reihen) mit höchstens 3 Fehlern.",
    },
  },
];
