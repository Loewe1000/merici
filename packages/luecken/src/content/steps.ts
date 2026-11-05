// Bedingte Schritte: Ein Schritt mit `showIf` erscheint nur, wenn in einem früheren Schritt eine bestimmte Auswahl
// getroffen wurde (z. B. nur nach „falsch“: „Korrigiere den Fehler“). Sonst wird er übersprungen und zählt als erledigt.

import { collectGaps, solutionInput } from "@app/src/content/check";
import type { GapInput, Step, Task } from "@app/src/content/types";

/** Ist die Bedingung eines Schritts erfüllt? inputsOf(i) = Eingaben von Schritt i (undefined = noch nicht bearbeitet) */
export function stepShown(task: Pick<Task, "steps">, index: number, inputsOf: (step: number) => readonly GapInput[] | undefined): boolean {
  const cond = task.steps[index]?.showIf;
  if (!cond) return true;
  const inputs = inputsOf(cond.step);
  const input = inputs?.[cond.gap ?? 0];
  if (!input) return false;
  if (input.kind === "choice") return input.indices.some((value) => cond.equals.includes(value));
  if (input.kind === "select") return input.index !== null && cond.equals.includes(input.index);
  return false;
}

/** nächster zu zeigender Schritt nach `from` (−1 = keiner mehr, die Aufgabe ist fertig) */
export function nextShownStep(task: Pick<Task, "steps">, from: number, inputsOf: (step: number) => readonly GapInput[] | undefined): number {
  for (let index = from + 1; index < task.steps.length; index++) if (stepShown(task, index, inputsOf)) return index;
  return -1;
}

/** Selbsttest: showIf zeigt auf einen früheren Schritt mit Auswahl-Lücke und gültige Optionen */
export function checkShowIf(steps: readonly Step[], index: number): string | null {
  const cond = steps[index].showIf;
  if (!cond) return null;
  if (cond.step < 0 || cond.step >= index) return "showIf muss auf einen früheren Schritt zeigen";
  const gap = collectGaps(steps[cond.step])[cond.gap ?? 0];
  if (!gap) return "showIf: Lücke gibt es nicht";
  const options = "t" in gap && gap.t === "choice" ? gap.options.length : "gap" in gap && gap.gap === "select" ? gap.options.length : 0;
  if (!options) return "showIf: die Lücke muss eine Auswahl sein (choice oder select)";
  if (!cond.equals.length || cond.equals.some((value) => value < 0 || value >= options)) return "showIf: equals außerhalb der Optionen";
  return null;
}

/**
 * Eingaben eines Schritts für showIf: Wurde die Lösung gezeigt (Schritt nicht geschafft), gilt die Musterlösung – sonst
 * entschiede die falsche Wahl des Kindes, ob z. B. der Korrektur-Schritt kommt.
 */
export function conditionInputs(step: Step, run: { mode?: string; result?: string | null; inputs: readonly GapInput[] } | undefined): readonly GapInput[] | undefined {
  if (!run) return undefined;
  return run.mode === "solution" || run.result === "failed" ? collectGaps(step).map(solutionInput) : run.inputs;
}
