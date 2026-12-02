// Stand „heute schon geholt“ zu Beginn der laufenden Runde, je Challenge bzw. Duell. Der Player (PlayerChallenge im RoundFrame)
// merkt ihn sich beim ersten Abruf von GET /api/my-count in einer Runde; das Rundenende liest ihn und vergleicht mit dem Stand nach
// dem Speichern (Differenz = Beitrag dieser Runde). Nur im Speicher des Tabs, ohne Server.
import type { KidBlockCount } from "../../shared/challenge-types";

let start: { roundKey: string; at: number; gained: Map<string, number> } | null = null;
/** älter als das (Runde abgebrochen, ohne Abruf neu begonnen): nicht mehr verwenden */
const MAX_AGE_MS = 3 * 60 * 60 * 1000;

/** Beginn einer Runde: Stände merken (nur beim ersten Aufruf je roundKey, spätere Abrufe derselben Runde ändern nichts) */
export function rememberRoundStart(roundKey: string, entries: readonly KidBlockCount[]): void {
  if (start?.roundKey === roundKey) { for (const e of entries) if (!start.gained.has(e.id)) start.gained.set(e.id, e.gainedToday); return; }
  start = { roundKey, at: Date.now(), gained: new Map(entries.map((e) => [e.id, e.gainedToday])) };
}

/** Stand zu Beginn der zuletzt gespielten Runde (undefined: unbekannt) */
export function roundStartGained(id: string): number | undefined {
  if (!start || Date.now() - start.at > MAX_AGE_MS) return undefined;
  return start.gained.get(id);
}
