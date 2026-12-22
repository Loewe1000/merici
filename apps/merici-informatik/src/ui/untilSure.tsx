// Ziel „sicher“ für Kinder: Punkteleiste (unter der Stufenwahl und über der Aufgabe) und die Rundenart „bis ich sicher bin“.
// Die Regel steckt im Kern (shared/sure.ts: levelStatus), die Rechnung und Texte in kern shared/goal.ts, die Stoppbedingung in
// content/session.ts (BlockSession mit untilSure, über kern content/untilSure.ts), die Darstellung in kern ui/GoalBar.tsx und die
// Anmeldung beim Ablauf der Runde (OpenRound) in kern ui/player/untilSureKit.tsx. Hier steht nur, was Informatik selbst bestimmt: für welche
// Übungen es ein Ziel gibt.
import { blockDefs, getBlockDef, type Level } from "../content";
import { hasGoal } from "../shared/goal";
import { untilSureKit } from "@schule/kern/src/ui/player/untilSureKit";

export { GoalBar } from "@schule/kern/src/ui/GoalBar";
export { recentAfter } from "../shared/goal";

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

export const { GoalBarFor, untilSureOfferedFor, UNTIL_SURE_ROUND } = untilSureKit(goalLevelsOf);
