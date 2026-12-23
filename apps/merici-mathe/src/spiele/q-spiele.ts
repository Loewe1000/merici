// Angaben der Spiele der Qualifikationsphase, Kapitel 6 bis 10 (rein rechnerisch, ohne React).
// Regeln und Wertung: ebenen-baumeister.ts, lotsen.ts, fairness.ts, pruefplan.ts, glocke.ts, konfidenz.ts. Oberfläche: ui/q-spiele-ui.ts.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export const Q_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-ebenen-baumeister",
    solo: {
      id: "ebenen-baumeister",
      titel: "Ebenen-Baumeister",
      kurz: "Baue die Ebene, die der Auftrag verlangt, und gib ihre Koordinatengleichung ein. Die App zeigt deine Ebene im drehbaren Raum und markiert einen Punkt, der nicht passt.",
      stufen: {
        1: "Ebene durch einen Punkt mit Normalenvektor oder parallel zu einer Ebene.",
        2: "Ebene durch drei Punkte oder mit gegebenen Achsenabschnitten.",
        3: "Ebene durch Gerade, senkrecht zu Ebene oder parallel zu zwei Richtungen.",
      },
      ziel: "Baue in 5 Aufträgen eine passende Ebene, mit höchstens 2 Fehlern.",
      anleitung: "Trage a, b, c und d so ein, dass a · x₁ + b · x₂ + c · x₃ = d gilt. Die 3D-Ansicht lässt sich drehen.",
    },
  },
  {
    block: "spiel-lotsen",
    solo: {
      id: "lotsen-spiel",
      titel: "Lotsen-Spiel",
      kurz: "Eine Drohne soll auf dem kürzesten Weg zur Landefläche fliegen, gib den Lotfußpunkt ein. Die App zeigt, wie viel länger dein Weg ist.",
      stufen: {
        1: "Landefläche ist eine Ebene, der Fußpunkt hat ganzzahlige Koordinaten.",
        2: "Der Landestreifen ist eine Gerade, das Lot steht senkrecht auf der Richtung.",
        3: "Zwei Landeflächen: beide Abstände (Punkt-Ebene) berechnen, dann auf der näheren landen.",
      },
      ziel: "Lande in 5 Runden auf dem kürzesten Weg, mit höchstens 2 Fehlern.",
      anleitung: "Trage die drei Koordinaten von F ein. Ziehe die Figur, um sie zu drehen. In Stufe 3 trägst du zuerst beide Abstände ein und wählst die Fläche. Liegt F nicht auf der Fläche, kostet das kein Herz.",
    },
  },
  {
    block: "spiel-fairness-labor",
    solo: {
      id: "fairness-labor",
      titel: "Fairness-Labor",
      kurz: "Ein Pausenspiel ist noch unfair, setze die Gewinne so, dass der Erwartungswert 0 ist. Danach zeigen 1000 Spiele, wie der Durchschnitt auf 0 zuläuft.",
      stufen: {
        1: "Glücksrad mit drei Feldern, ein Gewinn gesucht, Beiträge der Zeilen live.",
        2: "Zwei Würfel, zwei Gewinne mit einer Bedingung gesucht, ohne Hilfe.",
        3: "Zwei Ziehungen ohne Zurücklegen: Wahrscheinlichkeiten mit der Pfadregel selbst rechnen.",
      },
      ziel: "Mache in 4 Runden das Spiel fair, mit höchstens 2 Fehlern.",
      anleitung: "Setze die Gewinne so, dass der Erwartungswert 0 ist. Tippe dann auf „Ist es fair?“. Eine Formel steht unter „Tipp“.",
    },
  },
  {
    block: "spiel-pruefplan",
    solo: {
      id: "pruefplan-planer",
      titel: "Prüfplan-Planer",
      kurz: "Eine Fabrik prüft Lieferungen mit Stichproben. Stelle n und c so ein, dass gute angenommen und schlechte abgelehnt werden. Bleibe dabei im Budget.",
      stufen: {
        1: "Live-Kurve der Annahmewahrscheinlichkeit, großzügiges Budget.",
        2: "Du rechnest P(X ≤ c) selbst, begrenzte Tests, knapperes Budget.",
        3: "Wenige Tests zeigen nur Haken, knappes Budget, höhere Sicherheit.",
      },
      ziel: "Reiche in 3 Runden einen passenden Plan ein, mit höchstens 2 Fehlern (Stufe 1: beliebig viele Versuche).",
      anleitung: "Stelle n und c mit den Knöpfen ein. „Plan testen“ zeigt das Ergebnis, kostet aber einen Test. In Stufe 2 und 3 kostet ein falsch eingereichter Plan ein Herz.",
    },
  },
  {
    block: "spiel-glocken-passer",
    solo: {
      id: "glocken-passer",
      titel: "Glockenkurven-Passer",
      kurz: "Stelle μ und σ einer Glocke so ein, dass sie zum Histogramm der Messdaten passt. Manche Daten sind nicht normalverteilt, dann passt keine Glocke.",
      stufen: {
        1: "Ein Passungsbalken und die Glocke zeigen live, wie gut es passt.",
        2: "Ohne Live-Anzeige: Lies μ und σ ab, die Glocke kommt beim Prüfen.",
        3: "Schiefe, zweigipflige oder gleichmäßige Daten: Passt keine Glocke, nenne den Grund.",
      },
      ziel: "Beurteile in 4 Runden die Daten richtig, mit höchstens 2 Fehlern.",
      anleitung: "Stelle μ und σ mit den Knöpfen ein und tippe auf „Glocke prüfen“. In Stufe 3 entscheidest du zuerst, ob eine Glocke passt.",
    },
  },
  {
    block: "spiel-konfidenz-faenger",
    solo: {
      id: "konfidenz-faenger",
      titel: "Konfidenz-Fänger",
      kurz: "Lass 50 Umfragen laufen und sieh, welche Intervalle den wahren Anteil verfehlen. Dann gib den billigsten passenden Plan ab.",
      stufen: {
        1: "Niveau 95 % fest, nur n wählen, ungünstigster Fall p = 0,5.",
        2: "Auch das Niveau wählen: Mehr Sicherheit kostet mehr Befragte.",
        3: "Der Anteil ist grob bekannt: Nutze das, um mit weniger Befragten auszukommen.",
      },
      ziel: "Gib in 4 Runden den billigsten passenden Plan ab, mit höchstens 2 Fehlern.",
      anleitung: "Ziehe Umfragen zum Ausprobieren, das kostet nichts. Gewertet wird der Plan, den du mit „Plan abgeben“ einreichst.",
    },
  },
];
