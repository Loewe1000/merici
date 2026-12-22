// Tabelle der falschen Eingaben (server/fehler.ts): je falsch beantworteter Lücke eine Zeile, abgeleitet aus results.log_json und mit dem
// Protokoll gelöscht (ON DELETE CASCADE bzw. purgeInputErrors). Mathe und Physik haben sie seit Schema 31, Informatik und Musik legen sie hiermit an.
import type { DatabaseSync } from "node:sqlite";

export const inputErrorsSchemaSql = `
  CREATE TABLE IF NOT EXISTS input_errors (
    result_id  INTEGER NOT NULL REFERENCES results(id) ON DELETE CASCADE,
    task_idx   INTEGER NOT NULL,
    step_idx   INTEGER NOT NULL,
    check_idx  INTEGER NOT NULL,
    gap_idx    INTEGER NOT NULL,
    block_id   TEXT NOT NULL,
    level      INTEGER NOT NULL,
    at         TEXT NOT NULL,
    -- normalisierte Eingabe (Gruppierung; wird nie roh ausgegeben)
    input_key  TEXT NOT NULL,
    -- Fehlerart (mistakeCode) oder '' (keine)
    code       TEXT NOT NULL DEFAULT '',
    -- 1 = gezielte Rückmeldung, 0 = nicht abgefangen
    caught     INTEGER NOT NULL,
    -- angezeigte Fassung der Rechenverfahren (nur Mathe), sonst ''
    variant    TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS input_errors_group ON input_errors(block_id, level, step_idx, gap_idx, input_key, code, caught, variant, at);
  CREATE INDEX IF NOT EXISTS input_errors_result ON input_errors(result_id);
  CREATE INDEX IF NOT EXISTS input_errors_at ON input_errors(at);
`;

/** Zeilen ohne Protokoll löschen (Aufbewahrungsfrist). Von input_errors aus geprüft, nicht über alle Runden: sonst läse jede Ausführung die ganze Tabelle. */
export function purgeInputErrors(db: DatabaseSync): void {
  if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'input_errors'").get()) return;
  db.prepare("DELETE FROM input_errors WHERE NOT EXISTS (SELECT 1 FROM results r WHERE r.id = input_errors.result_id AND r.log_json IS NOT NULL)").run();
}
