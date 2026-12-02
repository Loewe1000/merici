// Die Teile der Rundenart „bis ich sicher bin“, die nichts vom Player wissen: Leiste (Startseite und laufende Runde), Satz am
// Ende, Stand fortschreiben. EINE Stelle für alle Apps: der Baustein der Lückenübungen (luecken ui/untilSureKit.tsx: Mathe,
// Physik) und der eigene Player von Merici Informatik (apps/merici-informatik/src/ui/untilSure.tsx) holen sich genau diese Funktionen. Was zum Player
// gehört (Sitzung anlegen und fortsetzen: create, restore) steht weiter in den beiden Anmeldungen, die Regeln nirgends zweimal.
import type { ReactNode } from "react";
import type { Level } from "../content/exercise";
import { goalBar, nextRun, recentAfter, untilSureEnding, type RecentByLevel, type UntilSureEnd } from "../shared/goal";
import { levelStatus, type LsItem } from "../shared/sure";
import { GoalBar } from "./GoalBar";

/** Was die Teile von der Sitzung der App (BlockSession) brauchen */
export interface UntilSession {
  readonly openEnd: boolean;
  readonly untilRecent: RecentByLevel | undefined;
  readonly roundOk: readonly { level: Level; ok: boolean }[];
  readonly untilRun: number | null;
  readonly untilGoal: Level | null;
  readonly untilSureReached: boolean;
  readonly currentState: { level: Level };
  levelItems(level: Level): LsItem[];
}

/** Was die Teile vom Stand einer Übung brauchen (BlockProgress der App) */
export interface UntilProgress { recent?: RecentByLevel; sureLevel?: number }

export function untilSureParts(goalLevelsOf: (blockId: string) => Level[]) {
  /** Leiste: auf der Startseite aus dem Stand, in der laufenden Runde aus den Aufgaben der Runde (wird nach jeder Aufgabe neu gezeichnet) */
  const bar = ({ blockId, progress, session, compact }: { blockId: string; progress: UntilProgress | null | undefined; session: UntilSession | null; compact: boolean }): ReactNode => {
    const levels = goalLevelsOf(blockId);
    const model = session?.openEnd
      ? goalBar({ levels, recent: session.untilRecent, sureLevel: progress?.sureLevel, roundItems: session.roundOk, run: session.untilRun ?? undefined })
      : goalBar({ levels, recent: progress?.recent, sureLevel: progress?.sureLevel });
    return model ? <GoalBar model={model} compact={compact} /> : null;
  };

  /** Satz am Ende der Runde (null = keiner) */
  const ending = (session: UntilSession): UntilSureEnd | null => {
    const goal = session.untilGoal;
    if (goal === null) return null;
    const finalLevel = session.currentState.level;
    return untilSureEnding({ goal, finalLevel, goalIsSure: session.untilSureReached, finalIsSure: levelStatus(session.levelItems(finalLevel)) === "sicher" });
  };

  /** Stand lokal fortschreiben, wenn der Server-Stand fehlt (nicht gespeichert) */
  const advance = <P extends UntilProgress>(before: P | null | undefined, session: UntilSession, next: P): P => ({
    ...next,
    recent: recentAfter(before?.recent, session.roundOk, session.untilRun ?? nextRun(before?.recent)),
  });

  return { bar, ending, advance };
}
