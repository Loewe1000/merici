// Ziel „sicher“ für Kinder: Punkteleiste (unter der Stufenwahl und über der Aufgabe) und die Rundenart „bis ich sicher bin“.
// Die Regel steckt im Kern (shared/sure.ts: levelStatus), die Rechnung und Texte in kern shared/goal.ts, die Stoppbedingung in
// content/session.ts (BlockSession mit untilSure, über kern content/untilSure.ts), die Darstellung in kern ui/GoalBar.tsx.
// Merici Informatik hat einen eigenen Player (ui/Player.tsx), darum steht die Anmeldung der Rundenart (OpenRound) hier und nicht im
// Baustein der Lückenübungen (luecken ui/untilSureKit.tsx, für Mathe und Physik). Leiste, Satz am Ende und Fortschreiben sind dieselben
// Funktionen für alle (kern ui/untilSureRound.tsx), hier bleibt nur der Anschluss an den eigenen Player von Merici Informatik.
// Hier steht außerdem, was Merici Informatik selbst bestimmt: für welche Übungen es ein Ziel gibt.
import type { ReactNode } from "react";
import { BlockSession, blockDefs, getBlockDef, type Level } from "../content";
import type { BlockProgress } from "../shared/api-types";
import { goalBar, hasGoal, recentAfter, UNTIL_SURE_LABEL, untilSureOffered, type UntilSureEnd } from "../shared/goal";
import { GoalBar } from "@schule/kern/src/ui/GoalBar";
import { untilSureParts } from "@schule/kern/src/ui/untilSureRound";

export { GoalBar };
export { recentAfter };

/**
 * Stufen, für die es ein Ziel gibt: die Stufen der Übung (bei nur einer Stufe zeigt goalBar nichts, „bis ich sicher bin“ wird nicht
 * angeboten). Keine Ziele haben die Level des Spiels (feste Welten, eigene Kurse in packages/kurse): sie sind keine Übungen des
 * Katalogs, der Server rechnet für sie kein „sicher“ nach Stufen.
 */
export const goalLevelsOf = (blockId: string): Level[] => getBlockDef(blockId)?.levels ?? [];

/**
 * Gibt es im Katalog überhaupt Übungen mit mehreren Stufen? Nur dann sprechen die Texte (Legenden, Glossar, Touren) vom Ziel mittel
 * und von „auf leicht geschafft“. Die eingebauten Übungen haben heute je nur eine Stufe, dort stünde das ins Leere.
 */
export const hasGoalBlocks = (): boolean => blockDefs.some((def) => hasGoal(def.levels));

/** „bis ich sicher bin“ ist im freien Üben angeboten, solange die Zielstufe noch nicht sicher ist */
export const untilSureOfferedFor = (blockId: string, progress: BlockProgress | null | undefined): boolean => untilSureOffered(goalLevelsOf(blockId), progress);

/** Leiste einer Übung aus dem Stand (Startseite der Übung); nichts bei nur einer Stufe */
export function GoalBarFor({ blockId, progress, compact = false }: { blockId: string; progress: BlockProgress | null | undefined; compact?: boolean }) {
  const model = goalBar({ levels: goalLevelsOf(blockId), recent: progress?.recent, sureLevel: progress?.sureLevel });
  return model ? <GoalBar model={model} compact={compact} /> : null;
}

/**
 * Rundenart mit offenem Ende („bis ich sicher bin“, nur freies Üben): die Runde läuft, bis die Zielstufe sicher ist. Der Player
 * (ui/Player.tsx) ruft das mit `openRound` auf; ohne sie verhält sich alles wie bisher.
 */
export interface OpenRound {
  /** Beschriftung des Knopfes neben den Anzahlen */
  label: string;
  /** anbieten? (nicht, wenn das Ziel schon erreicht ist oder die Übung nur eine Stufe hat) */
  offered: (blockId: string, progress: BlockProgress | null) => boolean;
  /** Sitzung dieser Art anlegen */
  create: (args: { block: NonNullable<ReturnType<typeof getBlockDef>>; startLevel: Level; state: BlockProgress | null; recentKeys: string[] }) => BlockSession;
  /** Pausierte Runde dieser Art fortsetzen (mit dem aktuellen Stand, damit sie wie der Server rechnet) */
  restore: (block: NonNullable<ReturnType<typeof getBlockDef>>, snap: Parameters<typeof BlockSession.restore>[1], recentKeys: string[], progress: BlockProgress | null) => BlockSession;
  /** Leiste (unter der Stufenwahl bzw. über der Aufgabe, dann mit session); wird nach jeder Aufgabe neu gezeichnet */
  bar: (args: { blockId: string; progress: BlockProgress | null; session: BlockSession | null; /** über der Aufgabe: knapp */ compact: boolean }) => ReactNode;
  /** Satz am Ende der Runde (null = keiner) */
  ending: (session: BlockSession) => UntilSureEnd | null;
  /** Stand lokal fortschreiben, wenn der Server-Stand fehlt (nicht gespeichert) */
  advance: (before: BlockProgress | null, session: BlockSession, next: BlockProgress) => BlockProgress;
}

export const UNTIL_SURE_ROUND: OpenRound = {
  label: UNTIL_SURE_LABEL,
  offered: (blockId, progress) => untilSureOfferedFor(blockId, progress),
  create: ({ block, startLevel, state, recentKeys }) => new BlockSession({ block, startLevel, state, recentKeys, untilSure: { recent: state?.recent } }),
  restore: (block, snap, recentKeys, progress) => BlockSession.restore(block, snap, recentKeys, progress?.recent),
  // bar, ending, advance: derselbe Kern wie bei Mathe und Physik (kern ui/untilSureRound.tsx)
  ...untilSureParts(goalLevelsOf),
};
