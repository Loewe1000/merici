// Pausen-Stand einer Lücken-Runde: Version 1 (früherer Player, flach, nur noch zum Lesen) → Version 2 (Rahmen des Kerns, Lückenzustand
// in `view.state`). Geschrieben wird nur Version 2; Stände der Version 1 aus der Zeit vor dem 2026-11-01 setzen den Rahmen beim
// Fortsetzen fort (upgradeSnapshot). Der Server liest beide Versionen (server/paused.ts pausePosOf).
//
//   v1: { v:1, current:{task,adjustment,index,twin?}, cardsSeen, stepIdx, runs, hintLevel, marks:{outcomes,twins}, record, suggested,
//         suggestion, pendingEasier, pendingLevel, recorded, log:{key,steps,example?} }
//   v2: { v:2, current:{task: Kern-Aufgabe,…}, cardsSeen, result:{outcome,log:{steps,example?,task?}}|null, marks, record, suggested,
//         suggestion, pendingEasier, pendingLevel, recorded, log:{key}, view:{ state: LueckenViewState, pos:{step,tries} } }
import type { Task } from "@app/src/content";
import type { ExampleLog, StepLog } from "@app/src/shared/api-types";
import { toCore } from "../adapter";
import { taskOutcome, type StepRun } from "../logic/stepRun";
import type { PlayerSnapshot, PlayerSnapshotV1, PlayerSnapshotV2 } from "./round";

/** Zustand der Lücken-Ansicht einer Aufgabe im Rahmen des Kerns (view.state) */
export interface LueckenViewState {
  stepIdx: number;
  runs: StepRun[];
  hintLevel: 0 | 1 | 2;
  /** Protokoll der Schritte, solange die Aufgabe offen ist (danach steht es im Ergebnis des Rahmens: result.log.steps) */
  steps?: StepLog[];
  example?: ExampleLog;
  /** gewählte Fassung (Schlüssel in task.alt), wenn sie von der Fassung des Rahmens abweicht */
  verfahren?: string;
}

/** Was die Ansicht beim Ergebnis meldet (log von onResult) */
export interface LueckenResultLog {
  steps: StepLog[];
  example?: ExampleLog;
  /** protokollierte Aufgabe, wenn sie Fassungen hat (ohne die anderen Fassungen); sonst aus der Aufgabe des Rahmens */
  task?: Omit<Task, "alt">;
}

/** Fassung der Aufgabe nach der Wahl des Verfahrens (wie resolveMethods, aber mit bekanntem Schlüssel) */
export function withVerfahren(task: Task, verfahren: string | undefined): Task {
  const variant = verfahren !== undefined ? task.alt?.[verfahren] : undefined;
  if (!variant || task.verfahren === verfahren) return task;
  const { intro: _drop, ...rest } = task;
  return { ...rest, ...(variant.intro ? { intro: variant.intro } : {}), steps: variant.steps, verfahren } as Task;
}

const tasksKey = (snapshot: { current: { index: number; task: { key: string } } }) => `${snapshot.current.index}:${snapshot.current.task.key}`;
const tries = (runs: readonly StepRun[]) => runs.reduce((sum, item) => sum + (item?.errors ?? 0), 0);

/** v1 → v2 */
export function toV2(v1: PlayerSnapshotV1): PlayerSnapshotV2 {
  const key = tasksKey(v1);
  const recorded = v1.recorded === key;
  const mine = v1.log.key === key;
  const steps = mine ? v1.log.steps : [];
  const example = mine ? v1.log.example : undefined;
  const runs = v1.runs as StepRun[];
  const task = v1.current.task;
  const resultLog: LueckenResultLog | null = recorded ? { steps, ...(example ? { example } : {}), ...(task.alt ? { task: withoutAlt(task) } : {}) } : null;
  const state: LueckenViewState = {
    stepIdx: v1.stepIdx, runs, hintLevel: v1.hintLevel,
    ...(recorded ? {} : { steps }), ...(!recorded && example ? { example } : {}),
  };
  return {
    v: 2,
    current: { task: toCore(task) as never, adjustment: v1.current.adjustment, index: v1.current.index, ...(v1.current.twin ? { twin: true } : {}) },
    cardsSeen: v1.cardsSeen,
    result: recorded ? { outcome: taskOutcome(runs), log: resultLog } : null,
    marks: { outcomes: [...v1.marks.outcomes], ...(Object.keys(v1.marks.twins).length ? { twins: { ...v1.marks.twins } } : {}) },
    record: {
      outcomes: [...v1.record.outcomes], levels: [...v1.record.levels], mistakes: v1.record.mistakes.map((item) => ({ ...item })),
      ...(v1.record.twins.length ? { twins: [...v1.record.twins] } : {}), ...(v1.record.fixedSteps ? { fixedSteps: v1.record.fixedSteps } : {}),
    },
    suggested: { ...v1.suggested }, suggestion: v1.suggestion, pendingEasier: v1.pendingEasier, pendingLevel: v1.pendingLevel,
    recorded: v1.recorded,
    log: { key: recorded ? key : "" },
    view: { state: state as unknown, pos: { step: v1.stepIdx, tries: tries(runs) } },
  };
}

function withoutAlt(task: Task): Omit<Task, "alt"> {
  const { alt: _alt, ...rest } = task;
  return rest;
}

/** Stand als v2 (Version erkennen; Stände der Version 1 stammen vom früheren Player und werden nur noch gelesen) */
export const upgradeSnapshot = (snapshot: PlayerSnapshot | null | undefined): PlayerSnapshotV2 | null => (!snapshot ? null : snapshot.v === 2 ? snapshot : toV2(snapshot));
