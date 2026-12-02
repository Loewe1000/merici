// „Sicher“ je Stufe: DIE eine Regel (Lernstand-Regel, KONZEPT 4.1) als reine Funktionen für Server UND Client, für alle Apps
// gleich (Kern). Der Server rechnet damit den Stand aus allen gespeicherten Runden (server/lernstand-rules.ts), der Client dort,
// wo es keinen Server-Stand gibt (öffentliche Pläne, Lehrkraft-Probe): nur aus den Aufgaben der laufenden Sitzung.
// „ok“ heißt in jeder App dasselbe (1. oder 2. Versuch richtig); nur das Wort dafür ist je App anders (Profil `geklappt`).
// Die Apps haben in src/shared/sure.ts nur noch eine Zeile: export * from "@schule/kern/src/shared/sure";

import type { Level } from "../content/exercise";
import type { LsStatus } from "@app/src/shared/lernstand";

export interface LsItem {
  level: Level;
  /** ohne Lösungsweg bzw. nicht gescheitert gelöst (1. oder 2. Versuch richtig) */
  ok: boolean;
  /** im 1. Versuch richtig (nur für Export und Gesprächsbogen) */
  first?: boolean;
  at: string;
  /** Runde (results.id) */
  run: number;
}

/** Werte der Regel „sicher / noch schwierig“ einer Stufe */
export const SURE_RULES = {
  /** so viele letzte Aufgaben zählen */
  window: 10,
  /** davon mindestens so viele ohne Lösungsweg bzw. nicht gescheitert → sicher */
  sureOk: 8,
  /** oder: letzte Runde der Stufe bzw. die letzten so viele Aufgaben, mindestens … */
  sureRoundMin: 5,
  /** … diesem Anteil ohne Lösungsweg bzw. nicht gescheitert → sicher */
  sureRoundShare: 0.8,
  /** ab so vielen Aufgaben kann „noch schwierig“ gelten */
  helpMin: 5,
  /** unter diesem Anteil (letzte 10, leicht/mittel) → noch schwierig */
  helpShare: 0.5,
} as const;

export const okCount = (items: readonly { ok: boolean }[]) => items.reduce((n, item) => n + (item.ok ? 1 : 0), 0);

/**
 * Starke letzte Aufgaben: die letzte Runde der Stufe, mindestens aber die letzten 5 Aufgaben der Stufe (über Rundengrenzen
 * hinweg), davon mindestens 80 % ok. Eine kurze fehlerfreie Runde (3 von 3) nimmt „sicher“ nach 6 von 6 so nicht
 * weg; eine schwache Runde danach (zählt ins Fenster) stuft weiter zurück.
 */
export function strongLastRound(items: readonly LsItem[]): boolean {
  if (items.length < SURE_RULES.sureRoundMin) return false;
  const run = items[items.length - 1].run;
  let start = items.length - 1;
  while (start > 0 && items[start - 1].run === run) start--;
  const own = items.slice(Math.min(start, items.length - SURE_RULES.sureRoundMin));
  return okCount(own) / own.length >= SURE_RULES.sureRoundShare - 1e-9;
}

/**
 * Stand einer Stufe (Aufgaben nur dieser Stufe): sicher = 8 der letzten 10 ok (mindestens 10 Aufgaben) oder
 * die letzte Runde bzw. die letzten 5 Aufgaben (strongLastRound) zu mindestens 80 %; noch schwierig = mindestens 5 Aufgaben
 * und in den letzten 10 unter 50 %; sonst auf dem Weg. Eine schwache Runde nach „sicher“ führt so höchstens auf „auf dem
 * Weg“ zurück.
 */
export function levelStatus(items: readonly LsItem[]): LsStatus {
  if (items.length === 0) return "offen";
  const last = items.slice(-SURE_RULES.window);
  if ((items.length >= SURE_RULES.window && okCount(last) >= SURE_RULES.sureOk) || strongLastRound(items)) return "sicher";
  if (items.length >= SURE_RULES.helpMin && okCount(last) / last.length < SURE_RULES.helpShare) return "hilfe";
  return "weg";
}

/**
 * Stand einer Stufe innerhalb einer Übung: sicher auch, wenn eine höhere Stufe sicher ist (Altbestand ohne gespeicherte
 * Aufgaben: die gemeisterte Stufe), niedrigere Stufen gelten dann als geschafft.
 */
export function levelStatusIn(items: readonly LsItem[], level: Level, levels: readonly Level[], mastered = 0): LsStatus {
  const own = levelStatus(items.filter((item) => item.level === level));
  if (own === "sicher" || (items.length === 0 && mastered >= level)) return "sicher";
  for (const higher of levels) if (higher > level && levelStatus(items.filter((item) => item.level === higher)) === "sicher") return "sicher";
  return own;
}

/** Höchste sichere Stufe einer Übung (0 = keine) nach levelStatusIn */
export function sureTopOf(items: readonly LsItem[], levels: readonly Level[], mastered = 0): Level | 0 {
  let top: Level | 0 = 0;
  for (const level of levels) if (level > top && levelStatusIn(items, level, levels, mastered) === "sicher") top = level;
  return top;
}
