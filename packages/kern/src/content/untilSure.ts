// Runde „bis ich sicher bin“ (nur freies Üben): Zustand, Stopp und Karte „Weiter auf mittel?“ als reine Funktionen, für alle Apps
// gleich. Die Sitzung der App (BlockSession in content/session.ts) hält nur den Zustand `UntilSureState` und ruft diese Funktionen
// auf; die Regel „sicher“ steht allein in shared/sure.ts (levelStatus), gerechnet wird mit den Aufgaben der Zielstufe
// (shared/goal.ts), genau wie der Server sie nach dem Speichern aus den gespeicherten Runden nimmt.
import type { Level } from "./exercise";
import { GOAL_CARD_GAP, goalCardText, goalLevel, hasGoal, levelItemsWith, nextRun, UNTIL_SURE_MAX, type RecentByLevel } from "../shared/goal";
import { levelStatus } from "../shared/sure";

/**
 * Angaben beim Anlegen der Runde. `count` der Sitzung ist dann die Obergrenze (Pausieren, Zähler), nicht die Länge.
 */
export interface UntilSureOptions {
  /** Zielstufe; fehlt = die Zielstufe der Übung (goalLevel) */
  goal?: Level;
  /** bisherige Aufgaben je Stufe (BlockProgress.recent) */
  recent?: RecentByLevel;
  /** Obergrenze (Standard UNTIL_SURE_MAX) */
  max?: number;
  /** Kennung der Runde (Standard: größer als alle bisherigen) und Stand der Karte „Weiter auf mittel?“, beim Fortsetzen einer pausierten Runde */
  run?: number;
  cardAt?: number | null;
}

/** Gesicherter Zustand einer Runde „bis ich sicher bin“ (BlockSessionSnapshot.until) */
export interface UntilSureState { goal: Level; recent: RecentByLevel; max: number; run: number; cardAt: number | null }

/** Zustand anlegen; null, wenn nichts angefragt ist oder die Übung kein Ziel hat (nur eine Stufe, dann bleibt es eine feste Runde) */
export function startUntilSure(open: UntilSureOptions | undefined, levels: readonly Level[]): UntilSureState | null {
  if (!open || !hasGoal(levels)) return null;
  const recent = open.recent ?? {};
  return { goal: open.goal ?? goalLevel(levels), recent, max: open.max ?? UNTIL_SURE_MAX, run: open.run ?? nextRun(recent), cardAt: open.cardAt ?? null };
}

/** Aufgaben einer Stufe: bisherige plus die dieser Runde (Eingabe für levelStatus) */
export const untilItems = (until: UntilSureState, round: readonly { level: Level; ok: boolean }[], level: Level) => levelItemsWith(until.recent, level, round, until.run);

/**
 * Ziel erreicht? Wie im Lernstand (levelStatusIn, sure.ts): die Zielstufe ist nach levelStatus „sicher“ (bisherige Aufgaben plus
 * diese Runde) ODER eine höhere Stufe ist es (dann gilt die Zielstufe mit als sicher).
 */
export const untilReached = (until: UntilSureState, levels: readonly Level[], round: readonly { level: Level; ok: boolean }[]): boolean =>
  levels.some((level) => level >= until.goal && levelStatus(untilItems(until, round, level)) === "sicher");

/**
 * Karte „Weiter auf mittel?“: sobald die Stufe unterhalb des Ziels sicher ist (levelStatus, bisherige Aufgaben plus diese Runde);
 * bleibt das Kind unten, kommt sie frühestens nach GOAL_CARD_GAP weiteren Aufgaben wieder. Merkt sich dafür `cardAt`.
 * „schwerer?“ gibt es in dieser Rundenart sonst nicht (das Ziel ist die Zielstufe), „leichter?“ lässt die Sitzung wie sonst zu.
 */
export function untilGoalCard(until: UntilSureState, level: Level, round: readonly { level: Level; ok: boolean }[]): { direction: "harder"; level: Level; text: { question: string; yes: string; no: string } } | null {
  if (level < until.goal && levelStatus(untilItems(until, round, level)) === "sicher" && (until.cardAt === null || round.length - until.cardAt >= GOAL_CARD_GAP)) {
    until.cardAt = round.length;
    return { direction: "harder", level: until.goal, text: goalCardText(level, until.goal) };
  }
  return null;
}

/**
 * Pausierte Runde fortsetzen: wurde zwischendurch eine andere Runde gespeichert, rechnet die fortgesetzte Runde mit dem aktuellen
 * Stand (freshRecent = BlockProgress.recent) und einer neuen Kennung, sonst weicht der Stopp vom Server-Stand ab.
 * Ergebnis: die Angaben für UntilSureOptions (oder undefined bei festen Runden).
 */
export function resumeUntilSure(saved: UntilSureState | undefined, freshRecent?: RecentByLevel): UntilSureOptions | undefined {
  if (!saved) return undefined;
  const until = freshRecent ? { ...saved, recent: freshRecent, run: nextRun(freshRecent) } : saved;
  return { goal: until.goal, recent: until.recent, max: until.max, run: until.run, cardAt: until.cardAt };
}
