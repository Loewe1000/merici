// Nur für Tests: Pausen-Stand v2 → v1 (die Form, die der frühere Player schrieb). Gespeicherte v1-Stände werden nur noch gelesen
// (ui/snapshotCompat.ts upgradeSnapshot); dies erzeugt Muster dafür und prüft, dass die Umwandlung verlustfrei ist.
import type { Task } from "@app/src/content";
import { fromCore } from "../adapter";
import { newRun } from "../logic/stepRun";
import type { PlayerSnapshotV1, PlayerSnapshotV2 } from "../ui/round";
import { type LueckenResultLog, type LueckenViewState, withVerfahren } from "../ui/snapshotCompat";

const tasksKey = (snapshot: { current: { index: number; task: { key: string } } }) => `${snapshot.current.index}:${snapshot.current.task.key}`;

/** v2 → v1 */
export function toV1(v2: PlayerSnapshotV2): PlayerSnapshotV1 {
  const state = v2.view?.state as LueckenViewState | undefined;
  const base = fromCore(v2.current.task as never) as Task;
  const task = withVerfahren(base, state?.verfahren);
  const key = tasksKey(v2);
  const recorded = v2.recorded === key;
  const resultLog = v2.result?.log as LueckenResultLog | undefined;
  const steps = state?.steps ?? resultLog?.steps ?? [];
  const example = state?.example ?? resultLog?.example;
  const runs = state?.runs ?? [newRun(task.steps[0])];
  return {
    v: 1,
    current: { task, adjustment: v2.current.adjustment, index: v2.current.index, ...(v2.current.twin ? { twin: true } : {}) },
    cardsSeen: v2.cardsSeen,
    stepIdx: state?.stepIdx ?? 0,
    runs,
    hintLevel: state?.hintLevel ?? 0,
    marks: { outcomes: [...v2.marks.outcomes], twins: { ...(v2.marks.twins ?? {}) } },
    record: {
      outcomes: [...v2.record.outcomes], levels: [...v2.record.levels], twins: [...(v2.record.twins ?? [])],
      mistakes: v2.record.mistakes.map((item) => ({ ...item })), fixedSteps: v2.record.fixedSteps ?? 0,
    },
    suggested: { ...v2.suggested }, suggestion: v2.suggestion, pendingEasier: v2.pendingEasier, pendingLevel: v2.pendingLevel,
    recorded: v2.recorded,
    log: { key: steps.length || example || recorded ? key : "", steps, ...(example ? { example } : {}) },
  };
}
