// Schutz rund um das Speichern von Runden (POST /api/results) für Challenges und Klasse gegen Klasse. Siehe
// packages/kern/docs/CHALLENGES.md, „Schutz vor Fälschung“.
import type { Db } from "@app/server/db.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import { all } from "@app/server/db.ts";
import { HttpError } from "../errors.ts";
import { duelsAfterRound } from "./duels.ts";
import { emitRoundSaved, invalidateUser } from "../cache.ts";

/** So viele Runden darf ein Kind in einer Stunde speichern (länger als etwa 3 Minuten je Runde üben die meisten ohnehin) */
export const ROUNDS_PER_HOUR = 20;

export const RATE_LIMIT_TEXT = "Das waren sehr viele Runden in kurzer Zeit. Mach eine kleine Pause, in einer Stunde geht es weiter.";

/**
 * Bremse je Kind: wirft 429, wenn schon ROUNDS_PER_HOUR Runden in der letzten Stunde gespeichert sind. Zählt aus `results`
 * (Serverzeit), braucht also keinen eigenen Speicher und überlebt Neustarts. Wiederholungen derselben Runde (Idempotenzschlüssel)
 * müssen vorher beantwortet werden, damit sie nicht an der Bremse scheitern.
 */
export function requireRoundRate(db: Db, userId: string, now: Date = new Date()): void {
  const since = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
  const rows = all<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results WHERE user_id = ? AND created_at >= ?", userId, since);
  if ((rows[0]?.n ?? 0) >= ROUNDS_PER_HOUR) throw new HttpError(429, RATE_LIMIT_TEXT);
}

/** Nach dem Speichern einer Runde: laufende „zuerst sicher“-Duelle prüfen (Sieger mit dem Zeitpunkt der Runde) */
export function afterRoundSaved(db: Db, catalog: BlockCatalog, userId: string, at: string): void {
  // Zwischenspeicher (cache.ts): Auswertungen dieser Person und ihrer Klassen sind veraltet – zentral für alle Apps
  invalidateUser(db, userId);
  emitRoundSaved(db, userId);
  try { duelsAfterRound(db, catalog, userId, at); } catch (error) { console.warn("[duels] Prüfung nach der Runde fehlgeschlagen:", error); }
}
