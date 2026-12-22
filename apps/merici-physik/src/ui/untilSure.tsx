// Ziel „sicher“ für Kinder: Punkteleiste (unter der Stufenwahl und über der Aufgabe) und die Rundenart „bis ich sicher bin“.
// Die Regel steckt im Kern (shared/sure.ts: levelStatus), die Rechnung und Texte in kern shared/goal.ts, die Stoppbedingung in
// content/session.ts (BlockSession mit untilSure, über kern content/untilSure.ts), die Darstellung in kern ui/GoalBar.tsx und die
// Anmeldung beim Player (OpenRound) in kern ui/player/untilSureKit.tsx. Hier steht nur, was Physik selbst bestimmt: für welche Übungen
// es ein Ziel gibt.
import { getBlockDef, type Level } from "../content";
import { untilSureKit } from "@schule/kern/src/ui/player/untilSureKit";

export { GoalBar } from "@schule/kern/src/ui/GoalBar";
export { recentAfter } from "../shared/goal";

/** Stufen, für die es ein Ziel gibt: die des Generators; Übungen ohne Stufen oder mit nur einer haben kein Ziel (hasGoal im Kern: mehr als eine Stufe) */
export const goalLevelsOf = (blockId: string): Level[] => getBlockDef(blockId)?.levels ?? [];

export const { GoalBarFor, untilSureOfferedFor, UNTIL_SURE_ROUND } = untilSureKit(goalLevelsOf);
