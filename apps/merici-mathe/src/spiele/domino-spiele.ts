// Angaben der drei Domino-Spiele (Baustein: domino.ts, Oberfläche: ui/Domino.tsx) und des Frachthafens (frachthafen.ts,
// früher Dezimal-Domino; Block und Spiel-Id sind geblieben). Ohne React, damit Browser und Server
// dieselbe Liste kennen. Angemeldet in index.ts.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";
import type { SoloSpielInfo } from "@schule/kern/src/spiele/types";
import { EINHEITEN_DOMINO } from "./einheitenDomino";
import { TERM_DOMINO } from "./termDomino";
import { WURZEL_DOMINO } from "./wurzelDomino";

export const DOMINO_ZIEL = "Lege die Kette und gewinne das Duell, mit höchstens 3 Fehlern (Stufe 3: höchstens 4 Fehlern).";

export const DOMINO_ANLEITUNG = "Tippe einen Stein im Vorrat an. Passt er an ein Ende der Kette, fliegt er auf seinen Platz. Im Ring gibt es zwei Enden. Im Duell siehst du die Steine deines Gegners. Lege so, dass er nicht passt, und sperre einmal ein Ende. Wer zuerst keinen Stein mehr hat, gewinnt.";
const info = (id: string, titel: string, kurz: string, stufen: SoloSpielInfo["stufen"]): SoloSpielInfo => ({ id, titel, kurz, stufen, ziel: DOMINO_ZIEL, anleitung: DOMINO_ANLEITUNG });

export const DOMINO_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-groessen-domino",
    solo: info(EINHEITEN_DOMINO.id, "Einheiten-Domino", "Lege die Steine zum Ring und löse den Dominoeffekt aus. Zwei Hälften passen, wenn sie gleich viel sind.", {
      1: "Eine offene Kette mit ganzen Zahlen, dann ein kleines Duell gegen Eule Ella.",
      2: "Ein Ring mit gemischten Schreibweisen, dann ein Duell gegen Eule Ella.",
      3: "Ein großer Ring mit Komma und Nullen, dann ein Duell gegen die starke Eule Ella.",
    }),
  },
  {
    block: "spiel-dezimal-domino",
    solo: {
      id: "domino-dezimal",
      titel: "Frachthafen",
      kurz: "Wähle ein Schiff und lade es mit Containern. Stimmt das Gewicht genau, fährt es los.",
      stufen: {
        1: "Ein Zielgewicht treffen, mit Zehnteln.",
        2: "Rechts so schwer laden wie links, mit Zehnteln und Hundertsteln.",
        3: "Umladen: Container abladen und neue laden, bis zu drei Nachkommastellen.",
      },
      ziel: "Schicke alle Schiffe los, mit höchstens 3 falschen Ladungen.",
      anleitung: "Wähle zuerst das Schiff. Überschlage, dann tippe Container am Kai an. Tippe an Bord, um sie wieder abzuladen. „Ablegen“ wiegt das Schiff. Wenige Kranfahrten bringen den Bonus.",
    },
  },
  {
    block: "spiel-term-domino",
    solo: info(TERM_DOMINO.id, "Term-Domino", "Gleichwertige Terme gehören zusammen. Multipliziere aus, klammere aus und bringe die Rakete zum Start.", {
      1: "Eine offene Kette mit einer Klammer, dann ein kleines Duell gegen Roboter Rio.",
      2: "Ein Ring mit zwei Klammern, dann ein Duell gegen Roboter Rio.",
      3: "Ein großer Ring mit binomischen Formeln, dann ein Duell gegen den starken Rio.",
    }),
  },
  {
    block: "spiel-wurzel-domino",
    solo: info(WURZEL_DOMINO.id, "Wurzel-Domino", "Wurzelterme und ihre Werte gehören zusammen. Lege die Kette und lass den Baum wachsen. Ab Stufe 2 wird sie ein Ring.", {
      1: "Eine offene Kette mit Quadratwurzeln, dann ein kleines Duell gegen Papagei Pepe.",
      2: "Ein Ring mit Produkten und Quotienten, dann ein Duell gegen Papagei Pepe.",
      3: "Ein großer Ring mit Teilwurzeln, dann ein Duell gegen den starken Pepe.",
    }),
  },
];
