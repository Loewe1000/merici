// Ziel „sicher“ und Rundenart „bis ich sicher bin“ für Apps mit dem Übungsablauf aus diesem Paket (Merici Mathe, Merici Physik; Merici Informatik hat einen eigenen Player und meldet dieselben Teile an: apps/merici-informatik/src/ui/untilSure.tsx):
// Leiste unter der Stufenwahl, Anbieten im freien Üben und die Anmeldung beim Player (OpenRound). Die Regel steckt in
// kern shared/sure.ts (levelStatus), Rechnung und Texte in kern shared/goal.ts, die Stoppbedingung in der BlockSession der App
// (content/session.ts, über kern content/untilSure.ts), die Darstellung der Leiste in kern ui/GoalBar.tsx.
// Eine App gibt nur an, für welche Übungen es ein Ziel gibt (goalLevelsOf: die Stufen der Übung, [] = keines, z. B. bei
// „Knobeln und Spielen“) und bekommt GoalBarFor, untilSureOfferedFor und UNTIL_SURE_ROUND zurück.
import { BlockSession } from "@app/src/content";
import { type Level } from "../content/types";
import type { BlockProgress } from "@app/src/shared/api-types";
import { goalBar, UNTIL_SURE_LABEL, untilSureOffered } from "@schule/kern/src/shared/goal";
import { untilSureParts } from "@schule/kern/src/ui/untilSureRound";
import { GoalBar } from "@schule/kern/src/ui/GoalBar";
import type { OpenRound } from "./PracticeSession";

export function untilSureKit(goalLevelsOf: (blockId: string) => Level[]) {
  /** „bis ich sicher bin“ ist im freien Üben angeboten, solange die Zielstufe noch nicht sicher ist */
  const untilSureOfferedFor = (blockId: string, progress: BlockProgress | null | undefined): boolean => untilSureOffered(goalLevelsOf(blockId), progress);

  /** Leiste einer Übung aus dem Stand (Startseite der Übung); nichts bei nur einer Stufe */
  function GoalBarFor({ blockId, progress, compact = false }: { blockId: string; progress: BlockProgress | null | undefined; compact?: boolean }) {
    const model = goalBar({ levels: goalLevelsOf(blockId), recent: progress?.recent, sureLevel: progress?.sureLevel });
    return model ? <GoalBar model={model} compact={compact} /> : null;
  }

  // bar, ending, advance: derselbe Kern für alle Apps (kern ui/untilSureRound.tsx), hier nur an den Player angeschlossen
  const parts = untilSureParts(goalLevelsOf);

  /** Anmeldung beim Player (nur freies Üben): Knopf „bis ich sicher bin“, Leiste, Satz am Ende */
  const UNTIL_SURE_ROUND: OpenRound = {
    label: UNTIL_SURE_LABEL,
    offered: (blockId, progress) => untilSureOfferedFor(blockId, progress),
    create: ({ block, startLevel, state, recentKeys }) => new BlockSession({ block, startLevel, state, recentKeys, untilSure: { recent: state?.recent } }),
    restore: (block, snap, recentKeys, progress) => BlockSession.restore(block, snap, recentKeys, progress?.recent),
    bar: parts.bar,
    ending: parts.ending,
    advance: parts.advance,
  };

  return { goalLevelsOf, untilSureOfferedFor, GoalBarFor, UNTIL_SURE_ROUND };
}
