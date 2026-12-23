import type { Task } from "../course/engine.ts";
import { treibgutTasks } from "../course/universes/treibgutTasks.ts";
import { ALLE_WELTBEFEHLE, bausteine, SPRACHE } from "./baum.ts";
import type { RoboterId } from "./welt.ts";

/** „Aufgabe“ für Editor und Prüfung: der Vorrat eines Roboters mit den gekauften Ausbauten (Editor und Übersetzer der Kurse arbeiten je Aufgabe). */
export function spielAufgabe(roboter: RoboterId, ab: Record<string, number>): Task {
  const available = bausteine(ab, roboter);
  return { ...treibgutTasks[0], id: `treibgut-${roboter}`, available, toolbox: bausteine(ab, roboter, true), universeSetup: { roboter }, cases: undefined, starter: [], solution: [], requirements: undefined, maxBlocks: undefined };
}
/** Alles erlaubt, für jeden Roboter (Beispiele, Tests) */
export const FREIE_AUFGABE: Task = { ...spielAufgabe("steg", {}), id: "treibgut-frei", available: [...ALLE_WELTBEFEHLE, ...SPRACHE], toolbox: undefined };
