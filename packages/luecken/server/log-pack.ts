// Verdichtete Lösungsprotokolle: results.log_json älter als 120 Tage wird als „gz:“ + Base64 des gzip-Texts gespeichert (rund
// ein Zehntel des Platzes, die Protokolle wiederholen viel Aufgabentext). Alle Leser des Protokolls gehen durch unpackLog bzw.
// parseLog (log-compat.ts) und sehen denselben JSON-Text wie vorher – „Antworten ansehen“, Fehlerauswertung, Gesprächsbogen und
// Challenges brauchen die Protokolle weiter, deshalb wird nichts gelöscht (Löschen nach ATTEMPT_LOG_DAYS macht purgeOldLogs).
import zlib from "node:zlib";

const PREFIX = "gz:";

export const isPackedLog = (text: string | null | undefined): boolean => typeof text === "string" && text.startsWith(PREFIX);

export const packLog = (json: string): string => PREFIX + zlib.gzipSync(json, { level: 6 }).toString("base64");

/** Protokolltext in jedem Fall als JSON-Text (verdichtet → entpackt; kaputt → null) */
export function unpackLog(text: string | null | undefined): string | null {
  if (text == null) return null;
  if (!text.startsWith(PREFIX)) return text;
  try { return zlib.gunzipSync(Buffer.from(text.slice(PREFIX.length), "base64")).toString("utf8"); } catch { return null; }
}

// ---------------------------------------------------------------------------
// Verdichten (gedrosselter Hintergrundjob, index.ts)

import { all, getMeta, run, setMeta, transaction, type Db } from "@app/server/db.ts";

export const COMPACT_AFTER_DAYS = 120;

/**
 * Eine Portion Protokolle älter als `days` Tage verdichten, höchstens `budgetMs` Rechenzeit. true = es gibt noch mehr.
 * Nur Protokolle, die die Fehlerauswertung schon eingelesen hat (id ≤ meta „input_errors_upto“): ihr Nachziehen sucht im
 * Klartext. Schon verdichtete und leere Protokolle bleiben unberührt; Ergebnis und Reihenfolge ändern sich nie.
 */
export function compactLogs(db: Db, options: { days?: number; budgetMs?: number; batch?: number; now?: Date } = {}): boolean {
  const started = Date.now();
  const cutoff = new Date((options.now ?? new Date()).getTime() - (options.days ?? COMPACT_AFTER_DAYS) * 86_400_000).toISOString();
  // ohne Fehlerauswertung (Tabelle input_errors fehlt, z. B. Merici Informatik) gibt es nichts abzuwarten
  const indexed = !!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'input_errors'").get();
  const upto = indexed ? Number(getMeta(db, "input_errors_upto") ?? "0") || 0 : Number.MAX_SAFE_INTEGER;
  const batch = options.batch ?? 20;
  // Fortschritt in meta: nächste Portion beginnt hinter der letzten verdichteten Runde (kein Durchsuchen schon erledigter Zeilen)
  let from = Number(getMeta(db, "log_pack_from") ?? "0") || 0;
  for (;;) {
    const rows = all<{ id: number; log_json: string }>(
      db,
      `SELECT id, log_json FROM results WHERE id > ? AND id <= ? AND created_at < ? AND log_json IS NOT NULL AND substr(log_json, 1, 3) != 'gz:'
       ORDER BY id LIMIT ?`,
      from, upto, cutoff, batch,
    );
    if (!rows.length) return false;
    from = rows[rows.length - 1].id;
    transaction(db, () => {
      for (const row of rows) run(db, "UPDATE results SET log_json = ? WHERE id = ?", packLog(row.log_json), row.id);
      setMeta(db, "log_pack_from", String(from));
    });
    if (Date.now() - started > (options.budgetMs ?? 20)) return true;
  }
}
