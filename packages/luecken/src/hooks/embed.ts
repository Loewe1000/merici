// Ansicht im Rahmen des Kerns (kern/ui/player): die Anbindung, über die der Zustand der Aufgabe (useRoundState) Aufgabe, gesicherten
// Stand und Rahmen (Bereich unten, Weiter, Ergebnis) erreicht.
import type { RefObject } from "react";
import type { ExerciseHost, ExerciseMistake } from "@schule/kern/src/ui/player/types";
import type { GapInput } from "../content/types";
import type { Outcome } from "@app/src/content";
import type { Current } from "../logic/stepRun";
import type { PlayerSnapshotV1 } from "../ui/round";

export interface EmbedLink {
  host: ExerciseHost;
  /** gezeigte Aufgabe in der Altform (nach der Wahl des Verfahrens), Stelle in der Runde, ähnliche Aufgabe? */
  current: Current;
  /** fortgesetzte Aufgabe: gesicherter Zustand in der flachen Form PlayerSnapshotV1 (aus viewState umgewandelt), sonst null */
  resume: PlayerSnapshotV1 | null;
  /** Eingaben beim Pausieren */
  draft: GapInput[] | null;
  /** Fühler im Rahmen (erstes Element der Ansicht): von hier aus werden Hauptbereich und Rahmen gefunden */
  anchor: RefObject<HTMLElement | null>;
  /** Aufgabe fertig: Ergebnis an den Rahmen */
  result(outcome: Outcome, log: unknown, mistakes: ExerciseMistake[], extra: { fixedSteps: number }): void;
}

/** ref.current liest immer das Element im Rahmen (der Hauptbereich gehört dem Rahmen, nicht der Ansicht) */
export function bindToFrame<T extends HTMLElement>(ref: RefObject<T | null>, anchor: RefObject<HTMLElement | null>, selector: string) {
  if (Object.getOwnPropertyDescriptor(ref, "current")?.get) return;
  Object.defineProperty(ref, "current", { configurable: true, get: () => (anchor.current?.closest(selector) as T | null) ?? null, set: () => {} });
}
