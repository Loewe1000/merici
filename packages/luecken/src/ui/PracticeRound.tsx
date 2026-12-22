// Eine Runde des Lücken-Players: der Rahmen des Kerns (kern/ui/player) mit der Lücken-Ansicht (ui/LueckenExerciseView).
// Der alte Player (LueckenView) wurde am 2026-11-01 entfernt; gespeicherte Pausen-Stände der Version 1 werden beim Fortsetzen
// in Version 2 umgewandelt (ui/snapshotCompat.ts upgradeSnapshot), geschrieben wird nur Version 2.
import { useMemo } from "react";
import { PracticeRound as KernRound, type RoundFrameProps } from "@schule/kern/src/ui/player/RoundFrame";
import type { FrameLog, RoundPause as KernPause, RoundSource as KernSource } from "@schule/kern/src/ui/player/types";
import type { GapInput } from "../content/types";
import type { TaskLog } from "@app/src/shared/api-types";
import { fromCore, toCore } from "../adapter";
import { type PlayerSnapshot, type RoundPause, type RoundSource } from "./round";
import { upgradeSnapshot, type LueckenResultLog } from "./snapshotCompat";
import "../frameSlots";

/** Eigenschaften einer Runde, wie sie die Apps übergeben (Aufgaben in der Altform, Pausen-Stand in Version 1 oder 2) */
export type PublicRoundProps = Omit<RoundFrameProps, "source" | "pause" | "onLog" | "cardKeys"> & { source: RoundSource; pause?: RoundPause; onLog?: (entry: TaskLog) => void };

export function PracticeRound({ source, pause, onLog, ...rest }: PublicRoundProps) {
  const framed = useMemo(() => kernSource(source), [source]);
  return <KernRound {...rest} source={framed} pause={kernPause(pause)} onLog={onLog ? (entry) => onLog(taskLogOf(entry)) : undefined} cardKeys />;
}

/** Quelle der Apps (Aufgaben in der Altform) als Quelle des Kerns */
export function kernSource(source: RoundSource): KernSource {
  return {
    get count() { return source.count; },
    next() {
      const next = source.next();
      return next ? { ...next, task: toCore(next.task) as never } : null;
    },
    record: (outcome) => source.record(outcome),
    ...(source.setLevel ? { setLevel: (level) => source.setLevel!(level) } : {}),
    ...(source.twin ? { twin: (level, blockId) => { const twin = source.twin!(level, blockId); return twin ? (toCore(twin) as never) : null; } } : {}),
    ...(source.askedKeys ? { askedKeys: () => source.askedKeys!() } : {}),
    // Getter (nicht kopieren): Stand der Quelle wird bei jedem Zugriff gelesen
    get openEnd() { return !!source.openEnd; },
    get finished() { return !!source.finished; },
  };
}

/** Protokoll des Rahmens als gespeichertes Protokoll in der Altform (Server liest beide, geschrieben wird die Altform) */
export function taskLogOf(entry: FrameLog): TaskLog {
  const log = (entry.log ?? { steps: [] }) as LueckenResultLog;
  const { alt: _alt, ...legacy } = fromCore(entry.task as never);
  return { task: log.task ?? legacy, outcome: entry.outcome, steps: log.steps, ...(log.example ? { example: log.example } : {}) } as TaskLog;
}

function kernPause(pause: RoundPause | undefined): KernPause | undefined {
  if (!pause) return undefined;
  return {
    resume: upgradeSnapshot(pause.resume as PlayerSnapshot | null | undefined),
    draft: pause.draft,
    save: (snapshot, pos) => pause.save(snapshot, pos),
    draftInputs: (draft, pos, leaving) => pause.draftInputs(draft as GapInput[], pos, leaving),
    onPause: (snapshot, pos) => pause.onPause(snapshot, pos),
    onDiscard: () => pause.onDiscard(),
    begin: () => pause.begin(),
    watchStale: (onStale) => pause.watchStale(onStale),
    homework: pause.homework,
    ...(pause.gesendet ? { gesendet: () => pause.gesendet!() } : {}),
    ...(pause.isSaved ? { isSaved: () => pause.isSaved!() } : {}),
    ...(pause.watchSaved ? { watchSaved: (listener: () => void) => pause.watchSaved!(listener) } : {}),
  };
}
