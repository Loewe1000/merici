// Angaben der Spiele der Qualifikationsphase, Kapitel 6 bis 10 (rein rechnerisch, ohne React).
// Regeln und Wertung: ebenen-baumeister.ts, lotsen.ts, fairness.ts, pruefplan.ts, glocke.ts, konfidenz.ts. Oberfläche: ui/q-spiele-ui.ts.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export const Q_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-ebenen-baumeister",
    solo: {
      id: "ebenen-baumeister",
      titel: "Ebenen-Baumeister",
      kurz: "Stelle die Ebenengleichung ein und starte den Laserschnitt durch den Raum. Triff alle Kristalle und verfehle die Bombe.",
      stufen: {
        1: "Ebene durch einen Punkt mit Normalenvektor oder parallel zu einer Ebene.",
        2: "Ebene durch drei Punkte oder mit gegebenen Achsenabschnitten.",
        3: "Ebene durch Gerade, senkrecht zu Ebene oder parallel zu zwei Richtungen.",
      },
      ziel: "Baue in 5 Aufträgen eine passende Ebene, mit höchstens 2 Fehlern.",
      anleitung: "Stelle a, b, c und d so ein, dass a · x₁ + b · x₂ + c · x₃ = d gilt. Der gelbe Pfeil zeigt deinen Normalenvektor. Dann tippe auf „Laserschnitt“. Den Raum kannst du drehen.",
    },
  },
  {
    block: "spiel-lotsen",
    solo: {
      id: "lotsen-spiel",
      titel: "Lotsen-Spiel",
      kurz: "Deine Paketdrohne hat wenig Akku. Berechne den Lotfußpunkt und lande auf dem kürzesten Weg.",
      stufen: {
        1: "Landefläche ist eine Ebene, der Fußpunkt hat ganzzahlige Koordinaten.",
        2: "Der Landestreifen ist eine Gerade, das Lot steht senkrecht auf der Richtung.",
        3: "Zwei Landeflächen: beide Abstände (Punkt-Ebene) berechnen, dann auf der näheren landen.",
      },
      ziel: "Lande in 5 Runden auf dem kürzesten Weg, mit höchstens 2 Fehlern.",
      anleitung: "Stelle die drei Koordinaten von F ein und tippe auf „Landen“. Ziehe das Bild, um es zu drehen. In Stufe 3 trägst du zuerst beide Abstände ein und wählst die Fläche. Liegt F nicht auf der Fläche, kostet das kein Herz, aber Akku. Ein Akku reicht für alle 5 Pakete, Umwege zehren ihn auf. Mit Münzen kannst du nachladen.",
    },
  },
  {
    block: "spiel-fairness-labor",
    solo: {
      id: "fairness-labor",
      titel: "Fairness-Labor",
      kurz: "Deine Schulfestbude ist noch unfair. Setze den Gewinn so, dass der Erwartungswert 0 ist. Dann schicke Gäste hin und sieh, was in der Kasse passiert.",
      stufen: {
        1: "Glücksrad mit drei Feldern, ein Gewinn gesucht, Beiträge der Zeilen live.",
        2: "Zwei Würfel, zwei Gewinne mit einer Bedingung gesucht, ohne Hilfe.",
        3: "Zwei Ziehungen ohne Zurücklegen: Wahrscheinlichkeiten mit der Pfadregel selbst rechnen.",
      },
      ziel: "Mache in 4 Runden das Spiel fair, mit höchstens 2 Fehlern.",
      anleitung: "Setze die Gewinne so, dass der Erwartungswert 0 ist. Tippe dann auf „Bude öffnen“. Eine Formel steht unter „Tipp“.",
    },
  },
  {
    block: "spiel-pruefplan",
    solo: {
      id: "pruefplan-planer",
      titel: "Prüfplan-Planer",
      kurz: "Eine Fabrik prüft Lieferungen mit Stichproben. Stelle n und c so ein, dass gute angenommen und schlechte abgelehnt werden. Bleibe dabei im Budget.",
      stufen: {
        1: "Live-Kurve, du liest ab und sagst vorher, wie viele Kisten durchgehen. Großzügiges Budget.",
        2: "Du rechnest P(X ≤ c) selbst, begrenzte Tests, knapperes Budget.",
        3: "Wenige Tests zeigen nur Haken, knappes Budget, höhere Sicherheit.",
      },
      ziel: "Reiche in 3 Runden einen passenden Plan ein, mit höchstens 2 Fehlern (Stufe 1: 3 Fehler).",
      anleitung: "Stelle n und c mit den Knöpfen ein. „Plan einreichen“ lässt 12 Kisten über das Band laufen. Jede Lieferung bringt Lohn, Prüfen und falsch sortierte Kisten kosten Münzen. In Stufe 1 sagst du vorher voraus, wie viele von 100 Kisten durchgehen. „Plan testen“ zeigt das Ergebnis, kostet aber einen Test. In Stufe 2 und 3 kostet ein falsch eingereichter Plan ein Herz.",
    },
  },
  {
    block: "spiel-glocken-passer",
    solo: {
      id: "glocken-passer",
      titel: "Glockenkurven-Passer",
      kurz: "Stelle μ und σ einer Glocke so ein, dass sie zum Histogramm der Messdaten passt. Manche Daten sind nicht normalverteilt, dann passt keine Glocke.",
      stufen: {
        1: "Die Glocke ist beim Einstellen zu sehen, die Passung erst nach dem Prüfen.",
        2: "Ohne Glocke beim Einstellen: Lies μ und σ ab, die Glocke kommt beim Prüfen.",
        3: "Schiefe, zweigipflige oder gleichmäßige Daten: Passt keine Glocke, nenne den Grund.",
      },
      ziel: "Beurteile in 4 Runden die Daten richtig, mit höchstens 2 Fehlern.",
      anleitung: "Ziehe an den Punkten μ und σ oder nutze die Knöpfe und tippe auf „Glocke prüfen“. Erst dann siehst du die Passung. Wer beim ersten Prüfen trifft, bekommt drei Sterne. Zwischen μ − σ und μ + σ sollen etwa 68 % der Kugeln liegen. In Stufe 3 entscheidest du zuerst, ob eine Glocke passt.",
    },
  },
  {
    block: "spiel-konfidenz-faenger",
    solo: {
      id: "konfidenz-faenger",
      titel: "Konfidenz-Fänger",
      kurz: "Wirf 50 Netze nach dem wahren Anteil aus: Jedes Netz ist ein Konfidenzintervall. Bestelle dann die kleinste Befragung, die genügt.",
      stufen: {
        1: "Niveau 95 % fest, nur n wählen, ungünstigster Fall p = 0,5.",
        2: "Auch das Niveau wählen: Mehr Sicherheit kostet mehr Befragte.",
        3: "Der Anteil ist grob bekannt: Nutze das, um mit weniger Befragten auszukommen.",
      },
      ziel: "Gib in 4 Runden den billigsten passenden Plan ab, mit höchstens 2 Fehlern.",
      anleitung: "Rechne aus, wie viele Menschen du mindestens befragen musst. Jedes Netz ist das Intervall einer Umfrage und darf nicht weiter reichen als das gelbe Band. Der Probewurf ist gratis. „Befragen“ kostet Münzen aus der Kasse, die für alle 4 Aufträge reichen muss. Zu weite Netze reißen.",
    },
  },
];
