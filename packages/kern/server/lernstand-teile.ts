// Kleine, in allen Apps gleiche Bausteine des Lernstands, die die App-eigene server/lernstand.ts aufruft (dort bleibt das Laden
// der Daten und das Zusammenstellen; hier steht nur die Logik, ohne Datenbank und ohne App-Typen):
//  - leichtIn: Zahl „davon auf leicht geschafft“ für eine Liste von Übungen eines Kindes
//  - recentItemsOf: die letzten Aufgaben je Stufe für die Leiste „Ziel sicher“ und die Runde „bis ich sicher bin“
//  - Kapitelansicht der Schülerliste: noticesInBlocks, lastIn, nextRunningHomework
// Die Regeln „sicher“ usw. stehen in lernstand-rules.ts und shared/sure.ts; hier wird nichts davon nachgebaut.
import { leichtCount, type ZustandBlock } from "../src/shared/leicht.ts";
import { RECENT_PER_LEVEL, type RecentItem } from "../src/shared/goal.ts";
import type { Level } from "../src/content/exercise.ts";
import { partDone } from "./domain.ts";
import type { SheetCountBy } from "@app/src/shared/api-types.ts";

/**
 * Zahl „davon auf leicht geschafft“ für eine Liste von Übungen eines Kindes; das Trio wird nur für „auf dem Weg“ gebraucht
 * (nur dort gibt es „leicht“), `trioOf` wird deshalb nur dafür aufgerufen.
 */
export function leichtIn(blocks: readonly { id: string }[], statuses: readonly string[], trioOf: (blockId: string) => ZustandBlock["trio"]): number {
  return leichtCount(blocks.flatMap((b, i) => (statuses[i] === "weg" ? [{ status: "weg", trio: trioOf(b.id) }] : [])));
}

/**
 * Die letzten Aufgaben je Stufe (älteste zuerst, höchstens RECENT_PER_LEVEL) mit dem, was levelStatus braucht: ok und Runde
 * (Kennung der gespeicherten Runde). `items` sind dieselben Aufgaben wie beim Lernstand (ohne ähnliche Aufgaben), also keine
 * zweite Zählung. Übungen ohne „sicher“ (Knobeln und Spielen) und ohne Aufgaben: undefined.
 */
export function recentItemsOf(items: readonly { level: Level; ok: boolean; run: number }[] | undefined): Partial<Record<Level, RecentItem[]>> | undefined {
  const out: Partial<Record<Level, RecentItem[]>> = {};
  for (const item of items ?? []) (out[item.level] ??= []).push({ ok: item.ok, run: item.run });
  for (const level of Object.keys(out)) out[Number(level) as Level] = out[Number(level) as Level]!.slice(-RECENT_PER_LEVEL);
  return Object.keys(out).length ? out : undefined;
}

/** Hinweise, die zu Übungen aus `blockIds` gehören (Ansicht „Ein Kapitel“): dieselben Hinweise wie die Liste der Kinder, nur gefiltert; Hinweise ohne Übung (Pause, Erinnern) fallen weg */
export function noticesInBlocks<N extends { action: { type: string } }>(notices: readonly N[], blockIds: ReadonlySet<string>): N[] {
  return notices.filter((n) => n.action.type !== "none" && "blockId" in n.action && blockIds.has(String(n.action.blockId)));
}

/** Zeitpunkt der letzten Aufgabe in einer der Übungen; `itemsOf` liefert die Aufgaben einer Übung im Zeitraum (zeitlich geordnet); null = keine */
export function lastIn(blocks: readonly { id: string }[], itemsOf: (blockId: string) => readonly { at: string }[]): string | null {
  let last: string | null = null;
  for (const b of blocks) {
    const at = itemsOf(b.id).at(-1)?.at;
    if (at && (!last || at > last)) last = at;
  }
  return last;
}

/** Teil einer Hausaufgabe, soweit nextRunningHomework ihn braucht */
export interface HwPartLike { assignmentId: string; blockIds: readonly string[]; countBy?: SheetCountBy; count: number }

/**
 * Nächste laufende Hausaufgabe (frühester Termin, ohne Termin zuletzt) unter den Hausaufgaben eines Kapitels mit
 * Fortschritt: wie viele ihrer Übungen im Kapitel schon fertig sind (dieselbe Regel partDone wie unitState).
 * `unitOf` liefert die Teile der Hausaufgabe, `rounds` die Runden des Kindes (Hausaufgabe und Aufgaben je Runde).
 */
export function nextRunningHomework(
  entries: readonly { id: string; due: string | null; state: string }[],
  only: ReadonlySet<string>,
  unitOf: (id: string) => { parts: readonly HwPartLike[] } | undefined,
  rounds: readonly { assignmentId: string | null; tasks: number }[],
): { due: string | null; done: number; parts: number } | null {
  let best: { id: string; due: string | null } | null = null;
  for (const e of entries) {
    if (e.state !== "laeuft") continue;
    if (!best || (e.due !== null && (best.due === null || e.due < best.due))) best = e;
  }
  const unit = best && unitOf(best.id);
  if (!best || !unit) return null;
  const own = unit.parts.filter((part) => part.blockIds.some((id) => only.has(id)));
  const done = own.filter((part) => {
    let n = 0, tasks = 0;
    for (const round of rounds) if (round.assignmentId === part.assignmentId) { n++; tasks += round.tasks; }
    return partDone({ countBy: part.countBy, count: part.count }, n, tasks);
  }).length;
  return { due: best.due, done, parts: own.length };
}
