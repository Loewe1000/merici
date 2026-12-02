// Spalte classes.focus_chapter („Kapitel im Blick“ fest gewählt, class-focus.ts). Eigene Datei ohne App-Importe: db.ts der Apps
// ruft sie beim Öffnen auf (kein Kreis db.ts → access.ts → db.ts).

/**
 * Spalte nachrüsten (rein additiv, idempotent, läuft bei jedem Öffnen der Datenbank, ohne neue Schema-Version; wie
 * ensureDuelFreezeColumns): `classes.focus_chapter` TEXT, NULL = automatisch.
 */
export function ensureClassFocusColumn(db: { exec(sql: string): unknown; prepare(sql: string): { all(): unknown[] } }): void {
  const cols = (db.prepare("PRAGMA table_info(classes)").all() as { name: string }[]).map((c) => c.name);
  if (cols.length && !cols.includes("focus_chapter")) db.exec("ALTER TABLE classes ADD COLUMN focus_chapter TEXT");
}
