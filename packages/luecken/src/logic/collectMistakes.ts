// Fehlerarten einer Runde sammeln.
import { type RoundMistake } from "@app/src/content";
import type { ExerciseMistake } from "@schule/kern/src/ui/player/types";
import { codeOf } from "./cardDetail";
import { type StepRun } from "./stepRun";

/** Fehlerarten einer Runde sammeln: je Schritt jede Art einmal; selbst verbessert, wenn der Schritt im 2. Versuch gelang */
export function collectMistakes(target: Map<string, RoundMistake>, runs: readonly StepRun[]) {
  for (const run of runs) {
    const found = new Map<string, { tag: string; rule?: string }>();
    for (const attempt of run.tries ?? []) {
      for (const verdict of attempt.verdicts) {
        const code = codeOf(verdict);
        if (!code || found.has(code) || verdict.status !== "error") continue;
        found.set(code, { tag: (verdict.tag ?? code).slice(0, 60), rule: verdict.rule });
      }
    }
    for (const [code, info] of found) {
      const entry = target.get(code) ?? { code, tag: info.tag, n: 0, fixed: 0, ...(info.rule ? { rule: info.rule } : {}) };
      entry.n += 1;
      if (run.result === "second") entry.fixed += 1;
      if (!entry.rule && info.rule) entry.rule = info.rule;
      target.set(code, entry);
    }
  }
}

/** Dieselben Fehlerarten als Liste für den Rahmen des Kerns: je Schritt jede Art einmal, `fixed` = der Schritt gelang im 2. Versuch */
export function listMistakes(runs: readonly StepRun[]): ExerciseMistake[] {
  const out: ExerciseMistake[] = [];
  for (const run of runs) {
    const found = new Map<string, { tag: string; rule?: string }>();
    for (const attempt of run.tries ?? []) {
      for (const verdict of attempt.verdicts) {
        const code = codeOf(verdict);
        if (!code || found.has(code) || verdict.status !== "error") continue;
        found.set(code, { tag: (verdict.tag ?? code).slice(0, 60), rule: verdict.rule });
      }
    }
    for (const [code, info] of found) out.push({ code, tag: info.tag, ...(info.rule ? { rule: info.rule } : {}), fixed: run.result === "second" });
  }
  return out;
}
