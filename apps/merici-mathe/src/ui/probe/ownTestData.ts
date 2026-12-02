// Probearbeit: Auswertung der Antworten, Themen, lokaler Puffer und das Ergebnis für den Lernstand (kein React).
import { stepsOf, type ItemResult, type Task } from "../../content";
import { locateBlock } from "../../content";
import { stepShown } from "@schule/luecken/src/content/steps";
import { profil } from "@schule/kern/src/shared/profil";
import type { OwnTestItem } from "@schule/kern/src/shared/own-tests";
import type { CheckLog, SessionResult } from "../../shared/api-types";
import type { ProbeRunData } from "../../api-own-tests";

type Logs = readonly (CheckLog | null)[];

/** leer = nichts eingetragen, partial = nicht alle Felder, done = alles ausgefüllt (egal ob richtig); wie in der Testseite */
export function progressOf(task: Task, answers: Logs | undefined): "empty" | "partial" | "done" {
  const logs = answers ?? [];
  if (!logs.some(Boolean)) return "empty";
  const complete = task.steps.every((step, index) => { const log = logs[index]; return log ? !log.status.includes("empty") : !!step.showIf; });
  return complete ? "done" : "partial";
}

/** richtig = die ganze Aufgabe: jeder gezeigte Schritt ist beantwortet und ohne falsches oder leeres Feld */
export function taskCorrect(task: Task, answers: Logs | undefined): boolean {
  const logs = answers ?? [];
  return task.steps.every((_step, index) => {
    if (!stepShown(task, index, (at) => logs[at]?.inputs)) return true;
    const log = logs[index];
    return !!log && log.status.length > 0 && log.status.every((status) => status === "ok");
  });
}

/** Aufgaben, die ganz richtig sind (Zahl je Aufgabe, in Reihenfolge) */
export const correctFlags = (items: readonly OwnTestItem<Task>[], answers: readonly Logs[]): boolean[] => items.map((item, index) => taskCorrect(item.task, answers[index]));

/** Unterkapitel einer Übung (für die Themen der Auswertung) */
export function topicOf(blockId: string): { key: string; title: string } {
  const place = locateBlock(blockId);
  return place ? { key: place.section.id, title: place.section.title } : { key: "?", title: "Weitere Aufgaben" };
}

export interface Topic { key: string; title: string; correct: number; total: number; blockIds: string[] }

/** Themen eines Durchgangs: je Unterkapitel richtig / Aufgaben, in der Reihenfolge des ersten Auftretens */
export function topicsOf(items: readonly OwnTestItem<Task>[], correct: readonly boolean[]): Topic[] {
  const map = new Map<string, Topic>();
  items.forEach((item, index) => {
    const { key, title } = topicOf(item.blockId);
    const topic = map.get(key) ?? { key, title, correct: 0, total: 0, blockIds: [] };
    topic.total += 1;
    if (correct[index]) topic.correct += 1;
    if (!topic.blockIds.includes(item.blockId)) topic.blockIds.push(item.blockId);
    map.set(key, topic);
  });
  return [...map.values()];
}

/** schwächstes Thema: kleinster Anteil richtig, bei Gleichstand mehr falsche; null, wenn nichts falsch war */
export function weakestTopic(topics: readonly Topic[]): Topic | null {
  const wrong = topics.filter((topic) => topic.correct < topic.total);
  if (!wrong.length) return null;
  return [...wrong].sort((a, b) => a.correct / a.total - b.correct / b.total || (b.total - b.correct) - (a.total - a.correct))[0];
}

/** Zeile „Zuletzt 8 von 10 richtig, davor 6“ aus den abgegebenen Durchgängen (neueste zuerst) */
export function lastResultsText(results: readonly { correct: number; total: number }[]): string | null {
  if (!results.length) return null;
  const [last, before] = results;
  return `Zuletzt ${last.correct} von ${last.total} richtig` + (before ? `, davor ${before.correct}` : "");
}

// ---------------------------------------------------------------------------
// lokaler Puffer der Antworten, bis das Speichern geklappt hat

const bufferKey = (testId: string, runId: string) => `${profil.storage.dot}.probe.${testId}.${runId}`;

export interface RunBuffer { answers: (CheckLog | null)[][]; at: string }

export function readBuffer(testId: string, runId: string): RunBuffer | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(bufferKey(testId, runId)) ?? "null") as RunBuffer | null;
    return parsed && Array.isArray(parsed.answers) ? parsed : null;
  } catch { return null; }
}
export function writeBuffer(testId: string, runId: string, answers: (CheckLog | null)[][]) {
  try { localStorage.setItem(bufferKey(testId, runId), JSON.stringify({ answers, at: new Date().toISOString() } satisfies RunBuffer)); } catch { /* ohne Speicher: nur der Server hält den Stand */ }
}
export function clearBuffer(testId: string, runId: string) {
  try { localStorage.removeItem(bufferKey(testId, runId)); } catch { /* ohne Speicher */ }
}

/** Antworten des Servers mit dem Puffer zusammenführen: was lokal noch nicht gespeichert war, gewinnt je Aufgabe */
export function mergeAnswers(run: Pick<ProbeRunData, "items" | "answers">, buffer: RunBuffer | null): (CheckLog | null)[][] {
  return run.items.map((item, index) => {
    const local = buffer?.answers[index];
    const remote = run.answers[index];
    if (local?.some(Boolean)) return item.task.steps.map((_, at) => local[at] ?? null);
    return item.task.steps.map((_, at) => remote?.[at] ?? null);
  });
}

// ---------------------------------------------------------------------------
// Runde für den Lernstand (/api/results mit probe: true, ohne Protokoll)

/** Übungen in der Reihenfolge des ersten Auftretens */
const blockOrder = (items: readonly OwnTestItem<Task>[]) => [...new Set(items.map((item) => item.blockId))];

/**
 * Runde für den Lernstand: nur Aufgaben, an denen das Kind etwas eingetragen hat (eine leer abgegebene Aufgabe sagt
 * nichts über das Können); null, wenn keine Aufgabe bearbeitet wurde.
 */
export function probeSessionResult(allItems: readonly OwnTestItem<Task>[], allCorrect: readonly boolean[], answers: readonly (readonly (CheckLog | null)[])[]): SessionResult | null {
  const keep = allItems.map((_, index) => !!answers[index]?.some(Boolean));
  const items = allItems.filter((_, index) => keep[index]);
  const correct = allCorrect.filter((_, index) => keep[index]);
  if (items.length === 0) return null;
  const ids = blockOrder(items);
  const mix = ids.length >= 2 ? ids : undefined;
  const results: ItemResult[] = items.map((item, index) => ({
    level: item.level,
    outcome: correct[index] ? "first" : "failed",
    ...(mix ? { blockId: item.blockId } : {}),
    ...stepsOf(item.task),
  }));
  return { kind: "block", blockId: ids[0] ?? null, ...(mix ? { mix } : {}), level: items[0]?.level ?? 1, items: results, probe: true };
}
