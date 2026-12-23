// Angaben der Bingo-Spiele und der Schnäppchenjagd (rein rechnerisch, ohne React). Bingo: bingo.ts und ui/Bingo.tsx,
// Schnäppchenjagd: prozent-bingo.ts und ui/Schnaeppchen.tsx.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export const BINGO_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-teiler-bingo",
    solo: {
      id: "teiler-bingo",
      titel: "Teiler-Bingo",
      kurz: "Bingo gegen Robo Rudi: Die Trommel ruft Hinweise wie „durch 3 teilbar“. Stempel eine passende Zahl und hab vor Rudi eine Reihe voll.",
      anleitung: "Passen mehrere Zahlen, suchst du dir eine aus. Passt keine freie Zahl, tippe auf „Kein freies Feld passt“. Drei richtige am Stück geben einen Joker.",
      stufen: {
        1: "Endziffernregeln: Teilbarkeit durch 2, 5 und 10, dazu die Anzahl der Stellen.",
        2: "Teilbarkeit durch 3, 4, 6 und 9, dazu die Quersumme.",
        3: "Vierstellige Zahlen, drei Bedingungen, auch Teilbarkeit durch 8 und 12.",
      },
      ziel: "Gewinne zwei Karten gegen Rudi. Höchstens 3 Fehler.",
    },
  },
  {
    block: "spiel-bruch-bingo",
    solo: {
      id: "bruch-bingo",
      titel: "Bruch-Bingo",
      kurz: "Bingo gegen Robo Rudi: Rechne die Aufgabe aus der Trommel, stempel das Ergebnis und hab vor Rudi eine Reihe voll. Auf der Karte lauern typische Fehler.",
      anleitung: "Manche Ergebnisse stehen zweimal da, anders geschrieben: Dann suchst du dir ein Feld aus. Passt kein freies Feld, tippe auf „Kein freies Feld passt“. Drei richtige am Stück geben einen Joker.",
      stufen: {
        1: "Gleichnamige Brüche addieren und subtrahieren.",
        2: "Ungleichnamige Brüche, ein Nenner passt in den anderen.",
        3: "Beliebige Nenner, Ergebnisse auch als gemischte Zahl. Zwei Reihen voll.",
      },
      ziel: "Gewinne gegen Rudi (Stufe 1 und 2: zwei Karten, Stufe 3: eine Karte mit zwei Reihen). Höchstens 3 Fehler. Ein Bingo von Rudi kostet kein Herz.",
    },
  },
  {
    block: "spiel-prozent-bingo",
    solo: {
      id: "prozent-bingo",
      titel: "Schnäppchenjagd",
      kurz: "Geh mit Taschengeld einkaufen: Wähle das billigste Angebot, rechne an der Kasse und entlarve Schilder, die schwindeln. Am Ende muss es noch für deinen Wunsch reichen.",
      anleitung: "Wer zu teuer kauft, zahlt mehr. Wer sich verrechnet, gibt Kalle Trinkgeld. Wer Kalle beim Schwindeln erwischt, bekommt Geld zurück.",
      stufen: {
        1: "Angebote mit Rabatt in Prozent vergleichen und ein Schild prüfen.",
        2: "Euro oder Prozent? Rabattschilder prüfen und den alten Preis finden.",
        3: "Zwei Rabatte nacheinander, Preiserhöhungen und Rückwärtsrechnen.",
      },
      ziel: "Kaufe alles ein und behalte genug Geld für deinen Wunsch.",
    },
  },
];
