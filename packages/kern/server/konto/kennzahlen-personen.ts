// Die Zuordnung zwischen Konto-Personen und den Personen eines Fachs für die internen Kennzahlen-Routen (Plan 8.2, Paket 10c). Die einzige
// Stelle, über die kennzahlen/routen.ts die Konto-Tabellen berührt (Wächterregel: Konto-Tabellen nur in server/konto/). Nur lesend, ohne @app.

import type { DatabaseSync } from "node:sqlite";
import { alle, kontoRoh, type KontoRoh } from "./db.ts";
import { zielPerson } from "./personen.ts";

const marken = (n: number) => Array(n).fill("?").join(", ");

/** Alle Personen, die (über merged_into, auch mehrstufig) in die Zielperson aufgegangen sind, einschließlich der Zielperson selbst */
function zusammengefuehrteIds(roh: KontoRoh, ziel: string): string[] {
  const ids = new Set<string>([ziel]);
  let front = [ziel];
  for (let runde = 0; runde < 25 && front.length; runde++) {
    const naechste = alle<{ id: string }>(roh, `SELECT id FROM konto__person WHERE merged_into IN (${marken(front.length)})`, ...front).map((r) => r.id).filter((id) => !ids.has(id));
    for (const id of naechste) ids.add(id);
    front = naechste;
  }
  return [...ids];
}

/** Die Personen dieses Fachs (users.id), die zur Konto-Person gehören (folgt merged_into), sortiert; leer, wenn es keine Zuordnung gibt */
export function userIdsDerPerson(db: DatabaseSync, fach: string, personId: string): string[] {
  const roh = kontoRoh(db);
  if (!roh) return [];
  const ziel = zielPerson(roh, personId);
  const ids = zusammengefuehrteIds(roh, ziel);
  return alle<{ user_id: string }>(roh, `SELECT user_id FROM konto__zuordnung WHERE fach = ? AND person_id IN (${marken(ids.length)}) ORDER BY user_id`, fach, ...ids).map((r) => r.user_id);
}

/** Konto-Person (Zielperson) je users.id dieses Fachs; Personen ohne Zuordnung fehlen */
export function personenDerUsers(db: DatabaseSync, fach: string, userIds: readonly string[]): Map<string, string> {
  const roh = kontoRoh(db);
  const aus = new Map<string, string>();
  if (!roh) return aus;
  for (let i = 0; i < userIds.length; i += 400) {
    const stueck = userIds.slice(i, i + 400);
    for (const z of alle<{ user_id: string; person_id: string }>(roh, `SELECT user_id, person_id FROM konto__zuordnung WHERE fach = ? AND user_id IN (${marken(stueck.length)})`, fach, ...stueck)) {
      aus.set(z.user_id, zielPerson(roh, z.person_id));
    }
  }
  return aus;
}
