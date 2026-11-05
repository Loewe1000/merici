// Beschriftung eines Schritts.
import { type Task } from "@app/src/content";

/**
 * „Schritt 2 von 3“ – bei Aufgaben mit bedingten Schritten (showIf) ohne Gesamtzahl und ohne übersprungene Schritte
 * („Schritt 2“), sonst verriete die Gesamtzahl das Urteil (Korrekturschritt nur bei fehlerhafter Rechnung).
 */
export function stepLabel(task: Task, runs: readonly ({ skipped?: boolean } | undefined)[], index: number): string {
  if (!task.steps.some((step) => step.showIf)) return `Schritt ${index + 1} von ${task.steps.length}`;
  const shown = runs.slice(0, index + 1).filter((run) => run && !run.skipped).length;
  return `Schritt ${shown}`;
}
