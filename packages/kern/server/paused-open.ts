// Pausierte Runde „bis ich sicher bin“ in der Liste der angefangenen Runden (server/paused.ts der App): Hat der gesicherte
// Zustand eine offene Runde, ist `count` nur die Obergrenze (höchstens 15). Die Rechnung dazu steht in shared/goal.ts
// (untilPauseInfo); hier nur das Lesen des gesicherten Zustands und die Zahlen für die Zusammenfassung.
import { untilPauseInfo } from "../src/shared/goal.ts";

/** Runde „bis ich sicher bin“ aus dem gesicherten Zustand (null bei festen Runden und bei unlesbarem Zustand) */
export function openInfo(stateJson: string): ReturnType<typeof untilPauseInfo> {
  try {
    return untilPauseInfo((JSON.parse(stateJson) as { session?: unknown } | null)?.session);
  } catch {
    return null;
  }
}

/**
 * Zahlen einer pausierten Runde für die Zusammenfassung: `count` (bei fertiger offener Runde alle bisherigen Aufgaben statt der
 * Obergrenze 15), `at` (Aufgabe, bei der es weitergeht) und `open` (offene Runde).
 */
export function pausedCounts(row: { state_json: string; done: number | string; count: number | string }): { count: number; at: number; open: boolean } {
  const open = openInfo(row.state_json);
  const count = open?.finished ? Math.max(1, Math.min(Number(row.count), Number(row.done))) : Number(row.count);
  return { count, at: Math.min(count, Number(row.done) + 1), open: !!open };
}
