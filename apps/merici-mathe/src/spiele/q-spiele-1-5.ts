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
      kurz: "Bringe das Zahlenschema eines Gleichungssystems mit Zeilenoperationen in möglichst wenigen Zügen in Stufenform. Baue die Treppe aus Nullen und bestimme die Lösungsmenge.",
      stufen: {
        1: "Eindeutig lösbare Systeme mit kleinen Zahlen, danach x, y, z eintragen.",
        2: "Auch unlösbare und unterbestimmte Systeme, danach die Anzahl der Lösungen.",
        3: "Auch Zeilentausch, knappes Zugziel, du bestimmst Lösbarkeit und Lösung.",
      },
      ziel: "Schaffe 4 Systeme in Stufenform innerhalb des Zugziels und nenne die Lösungsmenge, mit höchstens 2 Fehlern.",
      anleitung: "Jeder Zug zählt, auch ein zurückgenommener. Tippe die Zahl an, die 0 werden soll, oder wähle die Zeile, die ersetzt wird. Dann drehst du die Faktoren mit „−“ und „+“ und wählst die zweite Zeile. Bei „Rechnen“ sagst du zuerst selbst voraus, was in der neuen Zeile steht, dann „Zeile gießen“. Für richtige Vorhersagen und gesparte Züge gibt es Münzen. „Zeilen tauschen“ vertauscht zwei Zeilen. Ist die Treppe fertig, bestimmst du die Lösungsmenge.",
    },
  },
  {
    block: "spiel-funktionsbaukasten",
    solo: {
      id: "funktionsbaukasten",
      titel: "Funktionsbaukasten",
      kurz: "Baue eine Maschinenstraße aus Bausteinen wie Verschieben oder e-Funktion. Ihr Graph soll auf dem Zielgraphen liegen.",
      stufen: {
        1: "Ein Funktionsbaustein (e-Funktion, ln, Quadrat) mit Verschiebung oder Streckung, höchstens 3 Bausteine.",
        2: "Verschiebung vor, Streckung oder Verschiebung nach dem Funktionsbaustein, bis 4 Bausteine.",
        3: "Spiegelungen und zwei Funktionsbausteine, nur wenige Bausteine erlaubt.",
      },
      ziel: "Baue in 4 Runden eine Kette, die auf dem Zielgraphen liegt, mit höchstens 2 Fehlern.",
      anleitung: "Mit − und + wählst du die Zahl eines Bausteins. Tippe dann den Baustein an, er hängt sich an die Kette. „Band starten“ schickt eine Zahl durch alle Maschinen.",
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
      anleitung: "Mit + und − stellst du den Abfluss je Block ein. Gestrichelt ist die Grenze, gepunktet der Mindestabfluss. Rechne den Pegel um 24 Uhr aus, tippe ihn ein und starte den Tag.",
    },
  },
  {
    block: "spiel-scharen-detektiv",
    solo: {
      id: "scharen-detektiv",
      titel: "Scharen-Detektiv",
      kurz: "Kristalle sitzen auf verdeckten Kurven einer Funktionenschar. Berechne t aus dem Punkt, sprenge den Kristall mit dem Laser und bring die Kurve zum Leuchten.",
      stufen: {
        1: "Zwei Kurven, einfache Scharen. Aus einem Punkt jeder Kurve berechnest du t.",
        2: "Drei Kurven mit Nullstellen, e-Funktion, Hyperbel, Wendepunkt, t aus einem Punkt.",
        3: "Drei Kurven mit Extrempunkten, danach die Ortskurve aller Extrempunkte wählen.",
      },
      ziel: "Finde in 3 Runden alle Parameter, mit höchstens 3 Fehlern.",
      anleitung: "Rechne t aus, trage es ein und feuere den Laser. Jedes t, dessen Kurve durch den Kristall geht, zählt. Trifft ein Strahl zwei Kristalle, gibt es Bonus. Danach sagst du beim Kettenschuss die Höhe eines zweiten Kristalls voraus. In Stufe 3 wählst du die Ortskurve.",
    },
  },
  {
    block: "spiel-kollisionskurs",
    solo: {
      id: "kollisionskurs",
      titel: "Kollisionskurs",
      kurz: "Eine Drohne ist mit einem Paket ausgerissen. Rechne, ob deine Fang-Drohne sie zur selben Zeit am selben Ort erwischt.",
      stufen: {
        1: "Kreuzungspunkt bekannt: Flugzeiten berechnen, Treffen beurteilen und einen neuen Startpunkt finden.",
        2: "Zeiten und Höhen selbst berechnen: treffen sie sich, kreuzen sich nur die Bahnen oder nichts davon?",
        3: "Die Ausreißerin fangen: Richtung oder Startpunkt berechnen, auch mit späterem Start.",
      },
      ziel: "Rette 3 Pakete mit höchstens 3 Fehlern.",
      anleitung: "Rechne, trag deine Zahlen mit den Tasten ein und lass die Drohnen fliegen. Jeder Fehler bringt die Ausreißerin näher ans Funkloch. Im ersten Versuch gibt es die meisten Punkte. Du kannst den Luftraum mit dem Finger drehen. Nach dem Flug zeigt der Zeit-Schieber, wo beide Drohnen gleichzeitig waren.",
    },
  },
];
