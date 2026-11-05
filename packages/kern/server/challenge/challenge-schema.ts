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
 * Spalten für „Klasse gegen Klasse“ nachrüsten (rein additiv, idempotent, läuft bei jedem Öffnen der Datenbank): beim Start
 * festgehaltene Kinderliste je Klasse (`kids_json`) und der Stand der Themen-Übungen je Kind (`baseline_json`).
 * Duelle aus der Zeit davor haben NULL und werten wie bisher.
 */
export function ensureDuelFreezeColumns(db: { exec(sql: string): unknown; prepare(sql: string): { all(): unknown[] } }): void {
  const cols = (db.prepare("PRAGMA table_info(duel_classes)").all() as { name: string }[]).map((c) => c.name);
  if (!cols.length) return;
  if (!cols.includes("kids_json")) db.exec("ALTER TABLE duel_classes ADD COLUMN kids_json TEXT");
  if (!cols.includes("baseline_json")) db.exec("ALTER TABLE duel_classes ADD COLUMN baseline_json TEXT");
  // „Zufällig, ausgewogen“: team_mode erlaubt nur random/self, deshalb steht „ausgewogen“ als random + balanced = 1
  const prefs = (db.prepare("PRAGMA table_info(class_challenge_prefs)").all() as { name: string }[]).map((c) => c.name);
  if (prefs.length && !prefs.includes("balanced")) db.exec("ALTER TABLE class_challenge_prefs ADD COLUMN balanced INTEGER");
}
