import type { Task } from "../engine.ts";
import { musikMelodien, VERGLEICH_MELODIEN, ZWEITE_LOESUNG_MELODIEN } from "./musikTasksMelodien.ts";
import { musikTakt, VERGLEICH_TAKT, ZWEITE_LOESUNG_TAKT } from "./musikTasksTakt.ts";
import { musikBausteine, VERGLEICH_BAUSTEINE, ZWEITE_LOESUNG_BAUSTEINE } from "./musikTasksBausteine.ts";

/**
 * Alle Aufgaben der Musikwerkstatt („Nutrottos Spieluhr“): Anwenden-Aufgaben zu den Gartenkapiteln 1 bis 12,
 * 37 Pflichtaufgaben in drei Kapiteln der Welt. Die Gartenkapitel stehen in `anwendenMapping.ts`.
 *
 * Je Gartenkapitel gibt es eine Aufgabe mit zwei sinnvollen Lösungen (`ZWEITE_LOESUNG`, ein Test führt sie aus)
 * und einem kurzen Vergleich, den das Kind nach dem Lösen sieht (`Task.vergleich`).
 */
export const ZWEITE_LOESUNG: Readonly<Record<string, string>> = {
  ...ZWEITE_LOESUNG_MELODIEN,
  ...ZWEITE_LOESUNG_TAKT,
  ...ZWEITE_LOESUNG_BAUSTEINE,
};
export const VERGLEICH: Readonly<Record<string, string>> = {
  ...VERGLEICH_MELODIEN,
  ...VERGLEICH_TAKT,
  ...VERGLEICH_BAUSTEINE,
};

export const musikTasks: Task[] = [...musikMelodien, ...musikTakt, ...musikBausteine];
for (const task of musikTasks) if (VERGLEICH[task.id]) task.vergleich = VERGLEICH[task.id];
