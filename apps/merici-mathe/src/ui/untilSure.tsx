// Ziel „sicher“ für Kinder: Punkteleiste (unter der Stufenwahl und über der Aufgabe) und die Rundenart „bis ich sicher bin“.
// Die Regel steckt im Kern (shared/sure.ts: levelStatus), die Rechnung und Texte in kern shared/goal.ts, die Stoppbedingung in
// content/session.ts (BlockSession mit untilSure, über kern content/untilSure.ts), die Darstellung in kern ui/GoalBar.tsx und die
// Anmeldung beim Player (OpenRound) in kern ui/player/untilSureKit.tsx. Hier steht nur, was Mathe selbst bestimmt: für welche Übungen
// es ein Ziel gibt.
import { getBlockDef, locateBlock, type Level } from "../content";
import { untilSureKit } from "@schule/kern/src/ui/player/untilSureKit";

export { GoalBar } from "@schule/kern/src/ui/GoalBar";
export { recentAfter } from "../shared/goal";

/** Stufen, für die es ein Ziel gibt: Übungen aus „Knobeln und Spielen“ haben kein „sicher“ (der Server rechnet sie nicht), dort gar keins */
export const goalLevelsOf = (blockId: string): Level[] => (locateBlock(blockId)?.section.knobeln ? [] : getBlockDef(blockId)?.levels ?? []);

export const { GoalBarFor, untilSureOfferedFor, UNTIL_SURE_ROUND } = untilSureKit(goalLevelsOf);
