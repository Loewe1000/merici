// Spiele als Zusatz der Kennzahlen (Paket 10b): gespielte Runden und Spieltage aus game_results (Mathe, Musik). Spiele gehen nie in
// Aufgabensummen ein, sie stehen nur hier. Nur lesend; fehlt die Tabelle (noch nie gespielt), gibt es keinen Zusatz.
import { all, type Db } from "@app/server/db.ts";
import type { KennzahlenQuelle, KennzahlenZusatz } from "./quelle.ts";

export const spieleKennzahlenQuelle: KennzahlenQuelle = {
  id: "spiele",
  zusatz(dbRoh, kidIds, range) {
    const out = new Map<string, KennzahlenZusatz>();
    if (!kidIds.length) return out;
    const von = new Date(range.from + "T00:00:00").toISOString();
    const bis = new Date(range.to + "T23:59:59.999").toISOString();
    try {
      for (const row of all<{ user_id: string; n: number; tage: number }>(
        dbRoh as Db,
        `SELECT user_id, COUNT(*) AS n, COUNT(DISTINCT date(created_at, 'localtime')) AS tage FROM game_results
         WHERE user_id IN (${kidIds.map(() => "?").join(", ")}) AND created_at >= ? AND created_at <= ? GROUP BY user_id`,
        ...kidIds, von, bis,
      )) out.set(row.user_id, { spiele: { gespielt: row.n, spieltage: row.tage } });
    } catch { /* keine Tabelle: nichts gespielt */ }
    return out;
  },
};
