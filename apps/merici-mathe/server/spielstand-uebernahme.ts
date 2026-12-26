// Spiele gegen die App waren früher Übungen, ihre Siege stehen nur in game_results. Heute ist jede Stufe ein Level eines Kurses
// (src/kurse/stufenspiele): Wer eine Stufe schon gewonnen hat, hat das Level geschafft. Läuft bei jedem Start; vorhandene Stände
// bleiben unberührt, Siege von heute stehen ohnehin schon im Fortschritt.
import { alleStufenLevel } from "../src/kurse/stufenspiele/stufenspiele.ts";
import { all, run, type Db } from "./db.ts";

/** Anzahl der neu eingetragenen Level; die Tabelle game_results legt spieleRouten an */
export function uebernehmeSpielstaende(db: Db): number {
  const levelVon = new Map([...alleStufenLevel()].map(([id, l]) => [`${l.spiel}/${l.variante}/${l.stufe}`, id]));
  let neu = 0;
  const siege = all<{ user_id: string; game: string; variant: string; level: number; am: string; versuche: number }>(
    db,
    `SELECT user_id, game, variant, level, MIN(CASE WHEN won = 1 THEN created_at END) AS am, COUNT(*) AS versuche
       FROM game_results WHERE mode = 'app' AND level IS NOT NULL GROUP BY user_id, game, variant, level HAVING MAX(won) = 1`,
  );
  for (const s of siege) {
    const id = levelVon.get(`${s.game}/${s.variant}/${s.level}`);
    if (!id) continue;
    neu += Number(run(db, "INSERT OR IGNORE INTO course_progress (user_id, task_id, version, completed_at, attempts) VALUES (?, ?, 1, ?, ?)", s.user_id, id, s.am, s.versuche).changes);
  }
  return neu;
}
