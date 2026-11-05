// Server liest gespeicherte und vom Gerät geschickte Aufgaben, Protokolle und Zustände in BEIDEN Formen (dauerhaft):
//
//   Altform (bis Schritt 2A, wird weiter geschrieben):
//     Aufgabe  { blockId, level, intro?, steps, key, … }
//     Protokoll { task: Aufgabe, outcome, steps: StepLog[], example?, twin? }
//   Neue Form (Kern-Modell, packages/kern/src/content/exercise.ts):
//     Aufgabe  { blockId, kind: "luecken", level, seed, key, data: { intro?, steps, alt?, verfahren?, templateVersion? } }
//     Protokoll { task: Aufgabe, outcome, log: { steps, example?, twin? } }   (steps/example/twin dürfen auch flach stehen)
//
// Alle Leser des Servers gehen durch dieses Modul und bekommen die Altform – so bleibt der übrige Servercode unverändert,
// bis auch das Schreiben umgestellt wird. Nicht erkennbare Einträge (andere Aufgabenart, kaputt) kommen unverändert zurück,
// damit die bisherigen Prüfungen sie wie bisher ablehnen oder überspringen.
import type { TaskLog } from "@app/src/shared/api-types.ts";
import type { Task } from "@app/src/content/types";
import { fromCore, isCoreLuecken, toLegacyTask } from "../src/adapter.ts";
import { unpackLog } from "./log-pack.ts";

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** Aufgabe aus Speicher/Anfrage in der Altform (beide Formen; sonst null). Idempotent. */
export function readTask(raw: unknown): Task | null {
  return toLegacyTask(raw) as unknown as Task | null;
}

/** Ein Protokolleintrag in der Altform (dieselbe Instanz, wenn schon Altform; unbekannte Einträge unverändert) */
export function readLogEntry<E>(entry: E): E {
  if (!isObject(entry)) return entry;
  let out: Record<string, unknown> = entry;
  if (isCoreLuecken(out.task)) out = { ...out, task: fromCore(out.task) };
  if (!Array.isArray(out.steps) && isObject(out.log) && Array.isArray(out.log.steps)) {
    const { log, ...rest } = out;
    const nested = log as Record<string, unknown>;
    out = { ...rest, steps: nested.steps, ...(nested.example !== undefined ? { example: nested.example } : {}), ...(nested.twin !== undefined ? { twin: nested.twin } : {}) };
  }
  return out as E;
}

/** Protokoll einer Runde (Liste der Aufgaben) in der Altform; kein Array: null */
export function readLog(raw: unknown): TaskLog[] | null {
  return Array.isArray(raw) ? (raw.map(readLogEntry) as TaskLog[]) : null;
}

/** Gespeicherten JSON-Text eines Protokolls lesen; kaputt oder kein Array: null */
export function parseLog(json: string | null | undefined): TaskLog[] | null {
  const text = unpackLog(json);
  if (!text) return null;
  try { return readLog(JSON.parse(text)); } catch { return null; }
}
