// Spielstände von Crypto-Castle: eine Zeile je Konto und Bereich (Routen: burg.ts). state_json NULL: neu begonnen, die Revision zählt weiter.
// durchgang zählt, wie oft neu begonnen wurde: Eine alte Kopie im Browser gehört dann nicht mehr dazu.
export const burgSchemaSql = `
  CREATE TABLE IF NOT EXISTS burg_staende (
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    bereich    TEXT NOT NULL,
    state_json TEXT,
    revision   INTEGER NOT NULL,
    durchgang  INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (user_id, bereich)
  );`;

// Themen je Klasse, eingestellt von der Lehrkraft (burg-wahl.ts). Ohne Zeile gilt die Vorgabe. themen: z. B. „c12345-s124-a123“, hoehle: „csa“
export const burgAuswahlSchemaSql = `
  CREATE TABLE IF NOT EXISTS burg_auswahl (
    class_id   TEXT PRIMARY KEY REFERENCES classes(id) ON DELETE CASCADE,
    themen     TEXT NOT NULL,
    hoehle     TEXT NOT NULL,
    updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    updated_at TEXT NOT NULL
  );`;
