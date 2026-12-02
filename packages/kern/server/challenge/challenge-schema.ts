// Challenges und Klasse gegen Klasse: Tabellen für alle Apps (Plattform-Funktion im Kern). Wie `courseSchemaSql` im Paket kurse
// ein Textbaustein, den jede App in einer eigenen Migration ausführt. `IF NOT EXISTS`: mehrfach ausführbar.
// Merici hat diese Tabellen seit Schema 44/45 (dort steht derselbe Text in den Migrationen, bestehende Datenbanken bleiben unberührt).
// Ablauf und Regeln: packages/kern/docs/CHALLENGES.md.

/** Challenges (Teams in der Klasse): Gespeichert wird nur, wer in welchem Team ist; Punkte und Tagessiege werden beim Abruf berechnet. */
export const challengeSchemaSql = `
  CREATE TABLE IF NOT EXISTS class_challenge_prefs (
    class_id  TEXT PRIMARY KEY REFERENCES classes(id) ON DELETE CASCADE,
    enabled   INTEGER NOT NULL DEFAULT 1,
    team_mode TEXT NOT NULL DEFAULT 'random' CHECK (team_mode IN ('random', 'self'))
  );
  CREATE TABLE IF NOT EXISTS challenges (
    id            TEXT PRIMARY KEY,
    class_id      TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    teacher_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
    title         TEXT NOT NULL,
    team_mode     TEXT NOT NULL CHECK (team_mode IN ('random', 'self')),
    settings_json TEXT NOT NULL,
    state         TEXT NOT NULL DEFAULT 'forming' CHECK (state IN ('forming', 'running', 'ended')),
    starts_on     TEXT NOT NULL,
    ends_on       TEXT NOT NULL,
    created_at    TEXT NOT NULL,
    ended_at      TEXT
  );
  CREATE INDEX IF NOT EXISTS challenges_class ON challenges(class_id, created_at);
  CREATE TABLE IF NOT EXISTS challenge_teams (
    id           TEXT PRIMARY KEY,
    challenge_id TEXT NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    name         TEXT NOT NULL,
    icon         TEXT NOT NULL,
    color        INTEGER NOT NULL,
    sort         INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS challenge_teams_challenge ON challenge_teams(challenge_id, sort);
  CREATE TABLE IF NOT EXISTS challenge_members (
    challenge_id TEXT NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    team_id      TEXT NOT NULL REFERENCES challenge_teams(id) ON DELETE CASCADE,
    student_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at    TEXT NOT NULL,
    PRIMARY KEY (challenge_id, student_id)
  );
  CREATE INDEX IF NOT EXISTS challenge_members_team ON challenge_members(team_id);
  CREATE INDEX IF NOT EXISTS challenge_members_student ON challenge_members(student_id);

`;

/** Klasse gegen Klasse: duels.winner_json = bei „mastery“ die Klasse, die das Ziel zuerst erreicht hat, samt Zeitpunkt. */
export const duelSchemaSql = `
  CREATE TABLE IF NOT EXISTS duels (
    id            TEXT PRIMARY KEY,
    kind          TEXT NOT NULL CHECK (kind IN ('practice', 'mastery')),
    title         TEXT NOT NULL,
    settings_json TEXT NOT NULL,
    state         TEXT NOT NULL DEFAULT 'invited' CHECK (state IN ('invited', 'running', 'ended', 'declined')),
    starts_on     TEXT NOT NULL,
    ends_on       TEXT NOT NULL,
    created_by    TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at    TEXT NOT NULL,
    ended_at      TEXT,
    winner_json   TEXT
  );
  CREATE TABLE IF NOT EXISTS duel_classes (
    duel_id     TEXT NOT NULL REFERENCES duels(id) ON DELETE CASCADE,
    class_id    TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    invited_at  TEXT NOT NULL,
    accepted_at TEXT,
    accepted_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    declined_at TEXT,
    PRIMARY KEY (duel_id, class_id)
  );
  CREATE INDEX IF NOT EXISTS duel_classes_class ON duel_classes(class_id);

`;

/**
 * Spalten nachrüsten (rein additiv, idempotent, läuft bei jedem Öffnen der Datenbank, ohne neue Schema-Version):
 * - `duel_classes.baseline_json`: Stand der Themen-Übungen je Kind („zuerst sicher“); neue Kinder bekommen ihren Eintrag beim ersten Abruf.
 * - `duel_classes.kids_json`: nur noch von älteren Duellen gelesen (Kinder beim Start zählen ab dem Start mit); neue Duelle schreiben es nicht mehr.
 * - `challenges.frozen_json` und `duels.frozen_json`: festgeschriebene Tage bzw. Endstand (Austritt, Beitritt und Bearbeiten ändern nur heute und später).
 * - `duel_classes.added_at`: Zeitpunkt, zu dem eine Klasse einem schon laufenden Duell hinzugefügt wurde (sonst leer); bis zu ihrer Zustimmung zählt sie nicht mit und verschiebt den Start nicht.
 * - `duels.edited_json`: wer die Klasse gegen Klasse zuletzt geändert hat (`{ by, at }`).
 */
export function ensureDuelFreezeColumns(db: { exec(sql: string): unknown; prepare(sql: string): { all(): unknown[] } }): void {
  const columns = (table: string) => (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name);
  const add = (table: string, column: string, type: string) => {
    const cols = columns(table);
    if (cols.length && !cols.includes(column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
  };
  add("duel_classes", "kids_json", "TEXT");
  add("duel_classes", "baseline_json", "TEXT");
  add("duel_classes", "added_at", "TEXT");
  add("duels", "frozen_json", "TEXT");
  add("duels", "edited_json", "TEXT");
  add("challenges", "frozen_json", "TEXT");
  // „Zufällig, ausgewogen“: team_mode erlaubt nur random/self, deshalb steht „ausgewogen“ als random + balanced = 1
  add("class_challenge_prefs", "balanced", "INTEGER");
}
