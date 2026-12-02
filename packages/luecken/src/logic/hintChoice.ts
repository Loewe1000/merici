// Welcher Tipp-Satz erscheint? Vor dem ersten Fehler S1 (step.hint), nach dem ersten Fehler der zweite Tipp
// (step.hintRetry), bei unveränderter Eingabe automatisch S2 (step.hintShow) oder ersatzweise hintRetry.
import type { Step } from "@app/src/content";

export type HintLevel = 0 | 1 | 2;

export function hintChoice(step: Step, o: { errors: number; sameAgain: boolean; level: HintLevel; hasPicture: boolean }): { text: string; level: HintLevel; retry: boolean } {
  const retry = step.hintRetry?.trim() ?? "";
  const useRetry = o.errors >= 1 && !!retry && retry !== step.hint.trim();
  // Gleiche Eingabe noch einmal: S2 mit Bild zeigen, wenn es eines gibt; sonst bleibt der zweite Tipp als Text.
  const level = o.sameAgain && o.hasPicture && o.level < 2 ? 2 : o.level;
  return { text: useRetry ? retry : step.hint, level, retry: useRetry };
}
