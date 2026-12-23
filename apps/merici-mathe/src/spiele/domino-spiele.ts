// Angaben der vier Domino-Spiele (Baustein: domino.ts, Oberfläche: ui/Domino.tsx). Ohne React, damit Browser und Server
// dieselbe Liste kennen. Angemeldet in index.ts.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";
import type { SoloSpielInfo } from "@schule/kern/src/spiele/types";
import { EINHEITEN_DOMINO } from "./einheitenDomino";
import { DEZIMAL_DOMINO } from "./dezimalDomino";
import { TERM_DOMINO } from "./termDomino";
import { WURZEL_DOMINO } from "./wurzelDomino";

export const DOMINO_ZIEL = "Lege alle Ketten mit höchstens 3 Fehlern (Stufe 3: höchstens 4 Fehlern).";

export const DOMINO_ANLEITUNG = "Tippe einen Stein im Vorrat an. Passt seine linke Hälfte an das Kettenende, wird er angelegt.";
const info = (id: string, titel: string, kurz: string, stufen: SoloSpielInfo["stufen"]): SoloSpielInfo => ({ id, titel, kurz, stufen, ziel: DOMINO_ZIEL, anleitung: DOMINO_ANLEITUNG });

export const DOMINO_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-groessen-domino",
    solo: info(EINHEITEN_DOMINO.id, "Einheiten-Domino", "Lege die Steine zu einer Kette. Die rechte Hälfte passt zur linken des nächsten Steins, wenn beide gleich viel sind.", {
      1: "Offene Kette aus 6 Steinen, ganze Zahlen, 1 Stein, der fast passt",
      2: "Kreis aus 8 Steinen, gemischte Schreibweisen, 2 Steine, die fast passen.",
      3: "Kreis aus 10 Steinen, weit entfernte Einheiten, 3 Steine, die fast passen",
    }),
  },
  {
    block: "spiel-dezimal-domino",
    solo: info(DEZIMAL_DOMINO.id, "Dezimal-Domino", "Aufgaben und Ergebnisse gehören zusammen. Rechne mit Dezimalzahlen und lege die Kette.", {
      1: "Offene Kette aus 6 Steinen, Zehntel, 1 Stein, der fast passt",
      2: "Kreis aus 8 Steinen, Zehntel und Hundertstel, 2 Steine, die fast passen",
      3: "Kreis aus 10 Steinen, Runden und Nullen, 3 Steine, die fast passen",
    }),
  },
  {
    block: "spiel-term-domino",
    solo: info(TERM_DOMINO.id, "Term-Domino", "Gleichwertige Terme gehören zusammen. Multipliziere aus, klammere aus und lege die Kette.", {
      1: "Offene Kette aus 6 Steinen, eine Klammer, 1 Stein, der fast passt",
      2: "Kreis aus 8 Steinen, zwei Klammern, 2 Steine, die fast passen",
      3: "Kreis aus 10 Steinen, binomische Formeln, 3 Steine, die fast passen",
    }),
  },
  {
    block: "spiel-wurzel-domino",
    solo: info(WURZEL_DOMINO.id, "Wurzel-Domino", "Wurzelterme und ihre Werte gehören zusammen. Lege die Kette. Ab Stufe 2 schließt sie sich zum Ring.", {
      1: "Offene Kette aus 6 Steinen, Quadratwurzeln, 1 Stein, der fast passt.",
      2: "Kreis aus 8 Steinen, Produkte und Quotienten, 2 Steine, die fast passen",
      3: "Kreis aus 10 Steinen, Teilwurzeln und Summen, 3 Steine, die fast passen",
    }),
  },
];
