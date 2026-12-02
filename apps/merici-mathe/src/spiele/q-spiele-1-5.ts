// Angaben der Spiele der Qualifikationsphase, Kapitel 1 bis 5 (rein rechnerisch, ohne React).
// Logik: gauss.ts, baukasten.ts, stausee.ts, scharen.ts, kollision.ts. Oberfläche: ui/Gauss.tsx, Baukasten.tsx, Stausee.tsx,
// Scharen.tsx, Kollisionskurs.tsx.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export const Q_SPIELE_1_5: SpielAnmeldung[] = [
  {
    block: "spiel-gauss-werkstatt",
    solo: {
      id: "gauss-werkstatt",
      titel: "Gauß-Werkstatt",
      kurz: "Bringe das Zahlenschema eines Gleichungssystems mit Zeilenoperationen in möglichst wenigen Zügen in Stufenform. Danach liest du die Lösungsmenge ab.",
      stufen: {
        1: "Eindeutig lösbare Systeme mit kleinen Zahlen, danach x, y, z eintragen.",
        2: "Auch unlösbare und unterbestimmte Systeme, danach die Anzahl der Lösungen.",
        3: "Auch Zeilentausch, knappes Zugziel, du bestimmst Lösbarkeit und Lösung.",
      },
      ziel: "Schaffe 4 Systeme in Stufenform innerhalb des Zugziels und nenne die Lösungsmenge, mit höchstens 2 Fehlern.",
      anleitung: "Wähle die Zeile, die ersetzt wird, einen Faktor a und eine zweite Zeile mit Faktor b. „Rechnen“ führt das aus, „Zeilen tauschen“ vertauscht zwei Zeilen. Ist die Stufenform da, liest du Zeile III ab.",
    },
  },
  {
    block: "spiel-funktionsbaukasten",
    solo: {
      id: "funktionsbaukasten",
      titel: "Funktionsbaukasten",
      kurz: "Baue eine Kette aus Bausteinen wie Verschieben oder e-Funktion. Ihr Graph soll auf dem Zielgraphen liegen.",
      stufen: {
        1: "Ein Funktionsbaustein (e-Funktion, ln, Quadrat) mit Verschiebung oder Streckung, höchstens 3 Bausteine.",
        2: "Verschiebung vor, Streckung oder Verschiebung nach dem Funktionsbaustein, bis 4 Bausteine.",
        3: "Spiegelungen und zwei Funktionsbausteine, nur wenige Bausteine erlaubt.",
      },
      ziel: "Baue in 4 Runden eine Kette, die auf dem Zielgraphen liegt, mit höchstens 2 Fehlern.",
      anleitung: "Mit − und + wählst du die Zahl eines Bausteins. Tippe dann den Baustein an, er hängt sich an die Kette.",
    },
  },
  {
    block: "spiel-stausee-manager",
    solo: {
      id: "stausee-manager",
      titel: "Stausee-Manager",
      kurz: "Lege bei gegebenem Zufluss in einen Stausee den Abfluss je Block fest. Der Pegel ist der Bestand und muss im erlaubten Band bleiben.",
      stufen: {
        1: "Eine Regenspitze, die der Ablauf allein nicht schafft, also vorher Platz schaffen.",
        2: "Zusätzlich eine Trockenzeit, in der Restwasser weiterfließen muss.",
        3: "Dazu Turbinenbedarf in zwei Blöcken, der Abfluss ändert sich nur sanft.",
      },
      ziel: "Halte den Pegel in 3 Tagen im Band, mit höchstens 2 Fehlversuchen.",
      anleitung: "Mit + und − stellst du den Abfluss je Block ein. Gestrichelt ist die Grenze, gepunktet der Mindestabfluss. Rechne den Pegel um 24 Uhr aus und tippe ihn ein.",
    },
  },
  {
    block: "spiel-scharen-detektiv",
    solo: {
      id: "scharen-detektiv",
      titel: "Scharen-Detektiv",
      kurz: "Mehrere Kurven einer Funktionenschar liegen im Bild, ihr Parameter t ist verdeckt. Stelle t ein, bis deine gestrichelte Kurve auf einer Zielkurve liegt, und ordne sie zu.",
      stufen: {
        1: "Zwei Kurven, einfache Scharen. Aus einem Punkt jeder Kurve berechnest du t.",
        2: "Drei Kurven mit Nullstellen, e-Funktion, Hyperbel, Wendepunkt, t aus einem Punkt.",
        3: "Drei Kurven mit Extrempunkten, danach die Ortskurve aller Extrempunkte wählen.",
      },
      ziel: "Finde in 3 Runden alle Parameter, mit höchstens 3 Fehlern.",
      anleitung: "In Stufe 1 und 2 rechnest du t aus und trägst es ein. In Stufe 3 stellst du t mit + und − ein. Die gestrichelte Kurve soll auf einer Zielkurve liegen.",
    },
  },
  {
    block: "spiel-kollisionskurs",
    solo: {
      id: "kollisionskurs",
      titel: "Kollisionskurs",
      kurz: "Zwei Drohnen fliegen auf Geraden im Raum. Schneiden sich die Wege, und treffen sich die Drohnen dort zur selben Zeit?",
      stufen: {
        1: "Die Wege sollen sich schneiden, bestimme die dritte Richtungskomponente von Drohne 2.",
        2: "Schnittpunkt gegeben, die Drohnen sollen zusammenstoßen, verschiebe den Start von Drohne 2.",
        3: "Schnittpunkt gesucht, Tempo von Drohne 2 so einstellen, dass beide gleichzeitig ankommen.",
      },
      ziel: "Schaffe 4 Runden mit höchstens 2 Fehlflügen.",
      anleitung: "Stelle den Wert mit Plus und Minus ein und starte den Flug. Mit dem Zeit-Schieber siehst du, wo beide Drohnen zu einer Zeit sind.",
    },
  },
];
