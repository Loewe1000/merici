// Welcher Tipp-Satz erscheint? Vor dem ersten Fehler S1 (step.hint), nach dem ersten Fehler der zweite Tipp
// (step.hintRetry), bei unveränderter Eingabe automatisch S2 (step.hintShow) oder ersatzweise hintRetry.
import type { Step } from "../content/types";

export type HintLevel = 0 | 1 | 2 | 3;

export function hintChoice(step: Step, o: { errors: number; sameAgain: boolean; level: HintLevel; hasPicture: boolean }): { text: string; level: HintLevel; retry: boolean } {
  if (step.hintMore?.length) return { text: step.hint, level: Math.min(o.level, 1 + step.hintMore.length) as HintLevel, retry: false };
  const retry = step.hintRetry?.trim() ?? "";
  const useRetry = o.errors >= 1 && !!retry && retry !== step.hint.trim();
  // Gleiche Eingabe noch einmal: S2 mit Bild zeigen, wenn es eines gibt; sonst bleibt der zweite Tipp als Text.
  const level = o.sameAgain && o.hasPicture && o.level < 2 ? 2 : o.level;
  return { text: useRetry ? retry : step.hint, level, retry: useRetry };
}

/**
 * Mehrstufige Tipps (step.hintMore): die schon aufgedeckten Sätze und was als Nächstes geht. Der letzte Tipp ist fast die Lösung,
 * es gibt ihn erst nach einem Fehlversuch.
 */
export function hintLadder(step: Pick<Step, "hint" | "hintMore">, level: number, errors: number): { shown: string[]; next: "more" | "locked" | null } {
  const all = [step.hint, ...(step.hintMore ?? [])];
  const open = Math.min(Math.max(level, 1), all.length);
  return { shown: all.slice(0, open), next: open >= all.length ? null : open === all.length - 1 && all.length > 2 && errors < 1 ? "locked" : "more" };
}
