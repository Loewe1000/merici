// Angaben der Spiele mit dem Zufallslabor (rein rechnerisch, ohne React). Baustein: zufallslabor.ts, Oberfläche: ui/Zufallslabor.tsx.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export const ZUFALLSLABOR_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-zufalls-detektiv",
    solo: {
      id: "zufalls-detektiv",
      titel: "Zufalls-Detektiv",
      kurz: "Am Tatort liegt ein Säckchen mit Kugeln. Ziehe, rechne die Anteile aus, vergleiche mit den Mischungen der Verdächtigen und klage die richtige Figur an.",
      stufen: {
        1: "Drei Verdächtige, zwei Farben, Mischungen in Prozent.",
        2: "Drei Farben, Mischungen als Kugelzahlen. Du rechnest die Anteile selbst.",
        3: "Vier Verdächtige mit verschieden großen Säckchen und ähnlichen Anteilen.",
      },
      ziel: "Löse 5 Fälle mit einer Münzkasse und höchstens 2 falschen Anklagen.",
      anleitung: "Ziehe Kugeln, jede kostet 1 Münze und kommt zurück. Tippe eine Figur an, rechne im Beweisblatt den Anteil aus und erhebe Anklage. Richtig gerechnet gibt Münzen zurück. Punkte gibt es vor allem für sichere Beweise: Mehr Kugeln, sicherer Beweis. Ab Fall 3 gibt es einen Komplizen mit fast gleicher Mischung.",
    },
  },
  {
    block: "spiel-kugelbahn-prognose",
    solo: {
      id: "kugelbahn-prognose",
      titel: "Kugelbahn-Prognose",
      kurz: "Berechne mit den Pfadregeln, wie viele Kugeln in ein Fach fallen. Stimmt die Rechnung, wählst du einen Fangkorb, und die Kugeln regnen durch die Bahn.",
      stufen: {
        1: "Faire Weichen (1/2 zu 1/2), erst zwei, dann drei Reihen.",
        2: "Weichen mit 1/3 zu 2/3, zwei Reihen.",
        3: "Drei Reihen mit verschiedenen Weichen hintereinander, auch zwei Fächer zusammen.",
      },
      ziel: "Rechne in 5 Runden richtig, mit höchstens 2 Fehlern. Mit dem Fangkorb sammelst du Punkte für einen Pokal.",
      anleitung: "An jeder Weiche steht, mit welcher Wahrscheinlichkeit die Kugel links oder rechts abbiegt. Gib ein, wie viele Kugeln du erwartest. Danach wählst du einen Korb: Je enger, desto mehr Punkte. Ab 60, 100 und 180 Punkten gibt es einen Pokal.",
    },
  },
  {
    block: "spiel-sigma-wanderung",
    solo: {
      id: "sigma-wanderung",
      titel: "Sigma-Wanderung",
      kurz: "Stelle einen Korb auf, der etwa 68 % oder 95 % der Ergebnisse fängt. Tippe, wie viele von 200 Bällen er fängt, und lass es regnen.",
      stufen: {
        1: "Bekanntes p mit glatter Standardabweichung, Zone für 68 %.",
        2: "Krumme Zahlen, Zone für 68 % oder 95 %.",
        3: "p ist verdeckt: erst Stichproben, dann die 95-%-Zone setzen.",
      },
      ziel: "Setze in 5 Runden eine passende Zone, mit höchstens 2 Fehlern.",
      anleitung: "Ziehe die Korbränder oder stelle sie als Trefferzahlen ein und tippe auf „Korb aufstellen“. Dann tippst du, wie viele Bälle im Korb landen. Je näher, desto mehr Punkte. Ein schmaler passender Korb gibt Bonus. Ist p unbekannt, ziehst du vorher Stichproben mit den Knöpfen unten. Taschenrechner erlaubt.",
    },
  },
];
