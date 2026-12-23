// Spielstände von Treibgut: eine Zeile je Konto (Routen: treibgut.ts). Eigene Datei, weil server/db.ts der App nur das Schema braucht.
export const treibgutSchemaSql = `
  CREATE TABLE IF NOT EXISTS treibgut_staende (
    user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    state_json TEXT NOT NULL,
    revision   INTEGER NOT NULL,
    updated_at TEXT NOT NULL
  );`;
