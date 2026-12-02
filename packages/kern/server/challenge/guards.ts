// Nach dem Speichern von Runden (POST /api/results) für Challenges und Klasse gegen Klasse. Speichern wird nie blockiert (keine
// Rundenbremse); der Schutz steckt in den Deckeln von countPoints (subject.ts). Siehe packages/kern/docs/CHALLENGES.md, „Schutz vor Fälschung“.
import type { Db } from "@app/server/db.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import { duelsAfterRound } from "./duels.ts";
import { emitRoundSaved, invalidateUser } from "../cache.ts";

/** Nach dem Speichern einer Runde: laufende „zuerst sicher“-Duelle prüfen (Sieger mit dem Zeitpunkt der Runde) */
export function afterRoundSaved(db: Db, catalog: BlockCatalog, userId: string, at: string): void {
  // Zwischenspeicher (cache.ts): Auswertungen dieser Person und ihrer Klassen sind veraltet – zentral für alle Apps
  invalidateUser(db, userId);
  emitRoundSaved(db, userId);
  try { duelsAfterRound(db, catalog, userId, at); } catch (error) { console.warn("[duels] Prüfung nach der Runde fehlgeschlagen:", error); }
}
