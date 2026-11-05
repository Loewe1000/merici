// „So geht’s“ – ein Beispiel: eine ähnliche Aufgabe (gleiche Übung, gleiche Stufe, andere Zahlen) mit Musterlösung.
// Das Beispiel zählt nicht, kommt nie aus den Aufgaben der Runde und ist nie die eigene Aufgabe.

import { contentKey, generateTask } from "@app/src/content/blocks/registry";
import { createRng } from "@app/src/content/rng";
import type { BlockDef, Rng, Task } from "@app/src/content/types";

/** Länge, ab der eine Kurzerklärung (explanation) als Musterlösung genügt */
const MIN_EXPLANATION = 20;

/** Hat jeder Schritt eine Musterlösung (worked oder ausführliche explanation)? Sonst gibt es kein Beispiel. */
export function exampleAvailable(task: Pick<Task, "steps">): boolean {
  return task.steps.length > 0 && task.steps.every((step) => (step.worked?.length ?? 0) > 0 || (step.explanation?.trim().length ?? 0) > MIN_EXPLANATION);
}

/**
 * Ein Beispiel zur eigenen Aufgabe `own`: andere Zahlen (Schlüssel nicht in `avoid`, auch nicht der eigene, und anderer
 * Inhalt als die eigene Aufgabe). null, wenn sich nach einigen Versuchen keins findet (sehr kleine Übungen).
 */
export function makeExample(block: BlockDef, own: Pick<Task, "key" | "level" | "intro" | "steps">, avoid: Iterable<string> = [], rng: Rng = createRng((Math.random() * 4294967296) >>> 0)): Task | null {
  const skip = new Set<string>([own.key, ...avoid]);
  const ownContent = contentKey(own);
  let fallback: Task | null = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const task = generateTask(block, own.level, rng, skip);
    if (skip.has(task.key) || !exampleAvailable(task)) continue;
    if (contentKey(task) !== ownContent) return task;
    fallback ??= task;
  }
  return fallback;
}
