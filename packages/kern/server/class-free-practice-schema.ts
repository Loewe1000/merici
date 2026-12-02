// Spalte classes.free_practice („Frei üben“ je Klasse, class-free-practice.ts). Eigene Datei ohne App-Importe: db.ts der Apps
// ruft sie beim Öffnen auf (kein Kreis db.ts → access.ts → db.ts).

/**
 * Spalte nachrüsten (rein additiv, idempotent, läuft bei jedem Öffnen der Datenbank, ohne neue Schema-Version; wie
 * ensureClassFocusColumn): `classes.free_practice` TEXT (JSON, src/shared/frei-ueben.ts), NULL = nicht eingestellt = alles frei.
 */
export function ensureClassFreePracticeColumn(db: { exec(sql: string): unknown; prepare(sql: string): { all(): unknown[] } }): void {
  const cols = (db.prepare("PRAGMA table_info(classes)").all() as { name: string }[]).map((c) => c.name);
  if (cols.length && !cols.includes("free_practice")) db.exec("ALTER TABLE classes ADD COLUMN free_practice TEXT");
}
