// Verträge einer Runde mit Lückenaufgaben in der Form der Apps (Altform, packages/luecken adapter.ts): dieselben wie im Kern
// (kern ui/player/types.ts), nur mit der Aufgabe in der Altform und dem Pausen-Stand in Version 1 oder 2.
import type { Adjustment, LevelSuggestion, Outcome, PlayerSnapshot as PlayerSnapshotV2, RoundMistake, RoundPause as KernPause, RoundSource as KernSource } from "@schule/kern/src/ui/player/types";
import { FixedTaskSource as KernFixedTaskSource } from "@schule/kern/src/ui/player/types";
import { type Level, type Task } from "../content/types";
import type { ExampleLog, StepLog } from "../shared/logs";

export { partLetter, type PausePos, type RoundCard, type RoundRecord, type SeriesPart } from "@schule/kern/src/ui/player/types";

export type RoundSource = KernSource<Task>;
export class FixedTaskSource extends KernFixedTaskSource<Task> {}

/** Zustand des Players zum Pausieren (JSON-tauglich) – alles, was die Stelle ausmacht */
export interface PlayerSnapshotV1 {
  v: 1;
  current: { task: Task; adjustment: Adjustment; index: number; twin?: boolean };
  cardsSeen: number;
  stepIdx: number;
  runs: unknown[];
  hintLevel: 0 | 1 | 2 | 3;
  marks: { outcomes: Outcome[]; twins: Record<number, Outcome> };
  record: { outcomes: Outcome[]; levels: Level[]; twins: Outcome[]; mistakes: RoundMistake[]; fixedSteps: number };
  suggested: { harder: boolean; easier: boolean };
  suggestion: LevelSuggestion;
  pendingEasier: LevelSuggestion;
  pendingLevel: Level | null;
  recorded: string | null;
  log: { key: string; steps: StepLog[]; example?: ExampleLog };
}

/**
 * Gesicherter Zustand einer Runde: Version 1 (Lücken-Player, flach) oder Version 2 (Rahmen des Kerns, Lückenzustand in `view.state`).
 * Der Server liest beide (server/paused.ts pausePosOf); ineinander umwandeln: ui/snapshotCompat.ts.
 */
export type PlayerSnapshot = PlayerSnapshotV1 | PlayerSnapshotV2;
export type { PlayerSnapshotV2 };

/** Pausieren einer Runde: wie im Kern, gesichert wird Version 2, fortgesetzt auch Version 1 */
export type RoundPause<S = PlayerSnapshot> = KernPause<S>;
