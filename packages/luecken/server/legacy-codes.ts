// Alte Fehlereinträge mit den neuen zusammenführen (Entscheidung der Lehrkraft).
//
// Bis Commit d417fca speicherten Runden nur das Stichwort einer Fehlerart, nicht ihre Kennung: die Fehlerart (mistakeCode) war
// dann das normalisierte Stichwort („übertrag vergessen“, „nachbarziffer nicht verringert“) statt „ss.uebertrag-vergessen“.
// Neue Runden tragen die Kennung – ohne Zusammenführen stünden alte und neue Einträge derselben Fehlerart getrennt (Lernstand,
// „Das fällt auf“, Gesprächsbogen, Runden & Fehler, Export, MCP, Admin-Fehlerauswertung) und das neutrale Lehrkraft-Stichwort
// (src/shared/method-codes.ts) griffe bei den alten nie.
//
// Zwei Wege, beide mit derselben Zuordnung (server/legacy-mistake-codes.ts, erzeugt von scripts/gen-mistake-codes.ts):
//  1. Migration beim Start (migrateLegacyMistakeCodes): results.mistakes_json und input_errors.code bekommen die Kennung –
//     einmal je Stand der Zuordnung (meta „legacy_codes“), in einer Transaktion, idempotent. Stichwort-Text bleibt erhalten.
//  2. Rückfall beim Lesen und Speichern (legacyCode/canonicalMistakes): Runden von Geräten mit alter App, Protokolle (log_json)
//     und alles, was die Migration nicht erreicht.
// Nur eindeutige Zuordnungen; mehrdeutige Stichwörter bleiben unverändert. Es wird nichts gelöscht.

import type { DatabaseSync } from "node:sqlite";
import type { RoundMistake } from "@app/src/content/progress.ts";
import { LEGACY_BY_BLOCK, LEGACY_CODES_VERSION, LEGACY_GLOBAL } from "@app/server/legacy-mistake-codes.ts";

/**
 * Kennung einer Fehlerart aus einer alten Runde: `code` ist das normalisierte Stichwort (ohne Kennung gespeichert) → die
 * eindeutige Kennung der Übung; sonst unverändert. `blockIds` = Übungen der Runde (eine: Zuordnung dieser Übung; mehrere:
 * nur übungsübergreifend eindeutige Stichwörter, die in einer der Übungen vorkommen; keine: unverändert).
 */
export function legacyCode(blockIds: readonly string[], code: string): string {
  if (!code || code.includes(".")) return code;
  if (blockIds.length === 1) return LEGACY_BY_BLOCK[blockIds[0]]?.[code] ?? code;
  const global = LEGACY_GLOBAL[code];
  return global && blockIds.some((id) => LEGACY_BY_BLOCK[id]?.[code] === global) ? global : code;
}

/** Fehlerarten einer Runde mit zugeordneter Kennung; dieselbe Art zweimal (alt + neu in einer Runde) wird zusammengezählt */
export function canonicalMistakes(blockIds: readonly string[], list: readonly RoundMistake[]): RoundMistake[] {
  if (!list.some((m) => m && typeof m.code === "string" && legacyCode(blockIds, m.code) !== m.code)) return list as RoundMistake[];
  const out: RoundMistake[] = [];
  for (const m of list) {
    if (!m || typeof m.code !== "string") { out.push(m); continue; }
    const code = legacyCode(blockIds, m.code);
    const seen = out.find((o) => o?.code === code);
    if (seen) {
      seen.n += m.n;
      seen.fixed = (seen.fixed ?? 0) + (m.fixed ?? 0);
      if (!seen.rule && m.rule) seen.rule = m.rule;
    } else out.push({ ...m, code });
  }
  return out;
}

/** Übungen einer Runde (wie loadKidData: blockId je Aufgabe, sonst die der Runde) */
export function roundBlockIds(itemsJson: string | null | undefined, blockId: string | null | undefined): string[] {
  const ids = new Set<string>();
  if (itemsJson) {
    try {
      const items = JSON.parse(itemsJson) as unknown;
      if (Array.isArray(items)) {
        for (const item of items) {
          if (!item || typeof item !== "object" || (item as { twin?: unknown }).twin) continue;
          const id = (item as { blockId?: unknown }).blockId ?? blockId;
          if (typeof id === "string" && id) ids.add(id);
        }
      }
    } catch { /* unlesbar: Runde der Übung */ }
  }
  if (!ids.size && blockId) ids.add(blockId);
  return [...ids];
}

const META_KEY = "legacy_codes";

/**
 * Migration (beim Öffnen der Datenbank): gespeicherte alte Fehlereinträge bekommen die passende Kennung – einmal je Stand der
 * Zuordnung, in einer Transaktion. Gibt die Zahl geänderter Runden und Fehler-Zeilen zurück (null = schon erledigt).
 */
export function migrateLegacyMistakeCodes(db: DatabaseSync, version = LEGACY_CODES_VERSION): { results: number; inputErrors: number } | null {
  const tables = new Set((db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).map((t) => t.name));
  if (!tables.has("meta") || !tables.has("results")) return null;
  const done = db.prepare("SELECT value FROM meta WHERE key = ?").get(META_KEY) as { value: string } | undefined;
  if (done?.value === version) return null;
  const resultCols = (db.prepare("PRAGMA table_info(results)").all() as { name: string }[]).map((c) => c.name);
  let results = 0, inputErrors = 0;
  db.exec("BEGIN IMMEDIATE");
  try {
    if (resultCols.includes("mistakes_json")) {
      const rows = db.prepare("SELECT id, block_id, items_json, mistakes_json FROM results WHERE mistakes_json IS NOT NULL").all() as { id: number; block_id: string | null; items_json: string | null; mistakes_json: string }[];
      const update = db.prepare("UPDATE results SET mistakes_json = ? WHERE id = ?");
      for (const row of rows) {
        let list: unknown;
        try { list = JSON.parse(row.mistakes_json); } catch { continue; }
        if (!Array.isArray(list) || !list.every((m) => m && typeof m === "object" && typeof (m as RoundMistake).code === "string")) continue;
        const next = canonicalMistakes(roundBlockIds(row.items_json, row.block_id), list as RoundMistake[]);
        if (next === list) continue;
        update.run(JSON.stringify(next), row.id);
        results++;
      }
    }
    if (tables.has("input_errors")) {
      const pairs = db.prepare("SELECT DISTINCT block_id, code FROM input_errors WHERE code <> '' AND instr(code, '.') = 0").all() as { block_id: string; code: string }[];
      const update = db.prepare("UPDATE input_errors SET code = ? WHERE block_id = ? AND code = ?");
      for (const { block_id, code } of pairs) {
        const next = legacyCode([block_id], code);
        if (next !== code) inputErrors += Number(update.run(next, block_id, code).changes);
      }
    }
    db.prepare("INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(META_KEY, version);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return { results, inputErrors };
}
