// Kurse: Tabellen für Apps, die erst später Kurse bekommen (Physik: Simulations-Kurse, im Browser geprüft). Stand wie in Merici Informatik
// Schema V2/V3 (apps/merici-informatik/server/db.ts), aber ohne course_world_rounds (nur die Programmier-Engine würfelt Welten) und mit
// 'sim' in der Sprache der Entwürfe. Die eigenen Migrationen von Merici Informatik bleiben unverändert. `IF NOT EXISTS`: mehrfach ausführbar.
// Freies Experimentieren (Labor) je Kurs und Klasse: eine Zeile = für die ganze Klasse freigeschaltet (nur Apps mit labCourses im Katalog).
// Eigene Konstante, weil die Tabelle auch auf bestehenden Datenbanken nachgerüstet wird (ensureCourseLabsTable).
const courseLabsSql = `-- Freies Experimentieren (Labor) je Kurs und Klasse
  CREATE TABLE IF NOT EXISTS course_labs (
    class_id   TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    course_id  TEXT NOT NULL,
    created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (class_id, course_id)
  );`;

// Festgelegte Einstellungen (nur Apps mit settings im Katalog): eine Zeile je Klasse, Kurs und Einstellung; keine Zeile = das Kind wählt.
// Entsteht erst beim ersten Gebrauch, auch auf neuen Datenbanken (ensureCourseSettingsTable).
const courseSettingsSql = `CREATE TABLE IF NOT EXISTS course_settings (
    class_id   TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    course_id  TEXT NOT NULL,
    setting_id TEXT NOT NULL,
    value      TEXT NOT NULL,
    updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (class_id, course_id, setting_id)
  );`;

export const courseSchemaSql = `
  -- letzter Stand je Kind und Level (nur die aktuelle Fassung des Levels)
  CREATE TABLE IF NOT EXISTS course_drafts (
    user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    task_id           TEXT NOT NULL,
    version           INTEGER NOT NULL,
    language          TEXT NOT NULL CHECK (language IN ('blocks', 'python', 'javascript', 'sql', 'automaton', 'sim')),
    source            TEXT NOT NULL,
    program_json      TEXT,
    workspace_json    TEXT,
    editor_cache_json TEXT,
    world_seed        INTEGER,
    updated_at        TEXT NOT NULL,
    PRIMARY KEY (user_id, task_id)
  );

  -- Abgaben (bei Simulations-Kursen: eine leichte Zeile je „Prüfen“, language 'sim')
  CREATE TABLE IF NOT EXISTS course_attempts (
    id               TEXT PRIMARY KEY,
    user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    task_id          TEXT NOT NULL,
    version          INTEGER NOT NULL,
    language         TEXT NOT NULL,
    source           TEXT NOT NULL,
    program_json     TEXT,
    workspace_json   TEXT,
    world_seed       INTEGER,
    status           TEXT NOT NULL CHECK (status IN ('success', 'fail', 'error')),
    error_category   TEXT,
    diagnostics_json TEXT NOT NULL,
    evaluation_json  TEXT NOT NULL,
    hint_level       INTEGER NOT NULL DEFAULT 0,
    concept_answer   TEXT,
    created_at       TEXT NOT NULL,
    idempotency_key  TEXT
  );
  CREATE INDEX IF NOT EXISTS course_attempts_user_task ON course_attempts(user_id, task_id, created_at);
  CREATE UNIQUE INDEX IF NOT EXISTS course_attempts_key ON course_attempts(user_id, idempotency_key) WHERE idempotency_key IS NOT NULL;

  -- Stand je Kind und Level; erledigt zählt nur bei passender Fassung (version)
  CREATE TABLE IF NOT EXISTS course_progress (
    user_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    task_id        TEXT NOT NULL,
    version        INTEGER NOT NULL,
    completed_at   TEXT,
    attempts       INTEGER NOT NULL DEFAULT 0,
    best_steps     INTEGER,
    hint_level_max INTEGER NOT NULL DEFAULT 0,
    concept_ok     INTEGER CHECK (concept_ok IN (0, 1)),
    concept_answer INTEGER CHECK (concept_answer BETWEEN 0 AND 9),
    PRIMARY KEY (user_id, task_id)
  );

  -- Freigaben der Lehrkraft: ganzer Kurs (target_id = Kurs-ID), Kapitel oder einzelnes Level; student_id gesetzt = nur für dieses Kind
  CREATE TABLE IF NOT EXISTS course_releases (
    class_id   TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    scope      TEXT NOT NULL CHECK (scope IN ('course', 'chapter', 'task')),
    target_id  TEXT NOT NULL,
    student_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS course_releases_unique ON course_releases(class_id, scope, target_id, ifnull(student_id, ''));

  ${courseLabsSql}

  -- Kurs-Level als Hausaufgabe (Erledigt = Level gelöst in course_progress)
  CREATE TABLE IF NOT EXISTS course_homework (
    id            TEXT PRIMARY KEY,
    class_id      TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    title         TEXT NOT NULL,
    task_ids_json TEXT NOT NULL,
    due_date      TEXT,
    note          TEXT,
    audience      TEXT NOT NULL DEFAULT 'class' CHECK (audience IN ('class', 'students')),
    created_by    TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at    TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS course_homework_class ON course_homework(class_id);

  CREATE TABLE IF NOT EXISTS course_homework_recipients (
    homework_id TEXT NOT NULL REFERENCES course_homework(id) ON DELETE CASCADE,
    user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at  TEXT NOT NULL,
    PRIMARY KEY (homework_id, user_id)
  );
  CREATE INDEX IF NOT EXISTS course_homework_recipients_user ON course_homework_recipients(user_id);
`;

/**
 * Spalte course_progress.concept_answer (Index der gewählten Antwort der Verständnisfrage, Physik-Kurse) nachrüsten, wenn die Tabelle
 * ohne sie angelegt wurde. Rein additiv und idempotent; läuft bei jedem Öffnen der Datenbank (Aufruf in addMissingColumns der App).
 */
export function ensureCourseProgressAnswerColumn(db: { prepare(sql: string): { all(): unknown[] }; exec(sql: string): void }): void {
  const cols = (db.prepare("PRAGMA table_info(course_progress)").all() as { name: string }[]).map((c) => c.name);
  if (cols.length && !cols.includes("concept_answer")) db.exec("ALTER TABLE course_progress ADD COLUMN concept_answer INTEGER CHECK (concept_answer BETWEEN 0 AND 9)");
}

/** Hat diese Datenbank die Spalte? (course_progress von Merici Informatik hat sie nicht; die Lehrkraft-Abfragen fragen deshalb vorher.) */
const answerColumn = new WeakMap<object, boolean>();
export function hasProgressAnswerColumn(db: { prepare(sql: string): { all(): unknown[] } }): boolean {
  let known = answerColumn.get(db);
  if (known === undefined) {
    known = (db.prepare("PRAGMA table_info(course_progress)").all() as { name: string }[]).some((c) => c.name === "concept_answer");
    answerColumn.set(db, known);
  }
  return known;
}

/**
 * Tabelle course_labs auf bestehenden Datenbanken nachrüsten (courseSchemaSql läuft nur bei der Migration 44). Idempotent
 * (`IF NOT EXISTS`) und je Datenbank-Objekt nur einmal ausgeführt; wird vor jedem Lesen/Schreiben von course_labs aufgerufen.
 */
const labsEnsured = new WeakSet<object>();
export function ensureCourseLabsTable(db: { exec(sql: string): void }): void {
  if (labsEnsured.has(db)) return;
  db.exec(courseLabsSql);
  labsEnsured.add(db);
}

/** Tabelle course_settings anlegen, falls sie fehlt; je Datenbank-Objekt einmal, vor jedem Lesen und Schreiben (wie course_labs). */
const settingsEnsured = new WeakSet<object>();
export function ensureCourseSettingsTable(db: { exec(sql: string): void }): void {
  if (settingsEnsured.has(db)) return;
  db.exec(courseSettingsSql);
  settingsEnsured.add(db);
}
