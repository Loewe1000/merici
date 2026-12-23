// Angaben der Spiele mit dem Zufallslabor (rein rechnerisch, ohne React). Baustein: zufallslabor.ts, Oberfläche: ui/Zufallslabor.tsx.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export const ZUFALLSLABOR_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-zufalls-detektiv",
    solo: {
      id: "zufalls-detektiv",
      titel: "Zufalls-Detektiv",
      kurz: "Ziehe Kugeln aus einem Säckchen, lies die Strichliste und schätze die verdeckten Anteile. Kommst du mit der Hälfte der Versuche aus, gibt es eine Sparsam-Marke.",
      stufen: {
        1: "Zwei Farben, höchstens 400 Versuche, Anteile in vollen Zehnern.",
        2: "Drei Farben, höchstens 500 Versuche, Anteile in vollen Zehnern.",
        3: "Drei Farben, Anteile in Fünfern, bis zu 500 Versuche.",
      },
      ziel: "Schätze in 5 Säckchen die Anteile richtig, mit höchstens 2 Fehlern.",
      anleitung: "Ziehe Kugeln. Stelle die Anteile mit − und + ein. Die letzte Farbe ergibt sich selbst.",
    },
  },
  {
    block: "spiel-kugelbahn-prognose",
    solo: {
      id: "kugelbahn-prognose",
      titel: "Kugelbahn-Prognose",
      kurz: "Berechne mit den Pfadregeln, wie viele Kugeln in ein Fach fallen. Gib deine Prognose ab, danach fallen die Kugeln.",
      stufen: {
        1: "Faire Weichen (1/2 zu 1/2), erst zwei, dann drei Reihen.",
        2: "Weichen mit 1/3 zu 2/3, zwei Reihen.",
        3: "Drei Reihen mit verschiedenen Weichen hintereinander, auch zwei Fächer zusammen.",
      },
      ziel: "Gib in 5 Runden eine Prognose nahe an der Rechnung ab, mit höchstens 2 Fehlern.",
      anleitung: "An jeder Weiche geht die Kugel mit der angegebenen Wahrscheinlichkeit nach links, sonst nach rechts. Mit Probekugeln lernst du die Bahn kennen.",
    },
  },
  {
    block: "spiel-sigma-wanderung",
    solo: {
      id: "sigma-wanderung",
      titel: "Sigma-Wanderung",
      kurz: "Setze die Zone so, dass etwa 68 % oder 95 % der Treffer darin liegen. Danach zeigen 200 Stichproben, wie deine Zone abschneidet.",
      stufen: {
        1: "Bekanntes p mit glatter Standardabweichung, Zone für 68 %.",
        2: "Krumme Zahlen, Zone für 68 % oder 95 %.",
        3: "p ist verdeckt: erst Stichproben, dann die 95-%-Zone setzen.",
      },
      ziel: "Setze in 5 Runden eine passende Zone, mit höchstens 2 Fehlern.",
      anleitung: "Trage die Zone als Trefferzahlen von … bis … ein. Ist p unbekannt, ziehst du vorher Stichproben mit den Knöpfen unten. Taschenrechner erlaubt.",
    },
  },
];
