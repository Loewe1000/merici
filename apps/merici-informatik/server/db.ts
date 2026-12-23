// SQLite-Datenbank (eingebautes node:sqlite). Eine Datei, keine weiteren Pakete.
//
// Gespeichert wird bewusst wenig: Name, Accountname, IServ-ID (sub/uuid), Rolle,
// Klassen-Mitgliedschaften und Übungsergebnisse. E-Mail-Adressen nur für Benachrichtigungen (kern/server/mail):
// Lehrkräfte, Kinder nur mit selbst eingeschalteter Benachrichtigung.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { fachSchluessel, openFachConnection } from "@schule/kern/server/fach-db/fach-database.ts";
import { profil } from "@schule/kern/src/shared/profil.ts";
import { FERIEN_BUILTIN } from "@schule/kern/src/shared/schoolcalendar.ts";
import type { ReportVerdict } from "@schule/kern/src/shared/reports.ts";
import { challengeSchemaSql, duelSchemaSql, ensureDuelFreezeColumns } from "@schule/kern/server/challenge/challenge-schema.ts";
import { ensureClassFocusColumn } from "@schule/kern/server/class-focus-schema.ts";
import { ensureClassFreePracticeColumn } from "@schule/kern/server/class-free-practice-schema.ts";
import { ensureMailSchema } from "@schule/kern/server/mail/schema.ts";
import { ensureLoginCodeSchema } from "@schule/kern/server/login-codes-schema.ts";
import { ensureSuggestionAttachmentSchema } from "@schule/kern/server/suggestion-attachments.ts";
import { ensureLocalAdminSchema, migrateUsersForLocalAdmin } from "@schule/kern/server/local-admin-schema.ts";
import { ensureSsoSchema } from "@schule/kern/server/sso-schema.ts";
import { ensureKontoSchema } from "@schule/kern/server/konto/schema.ts";
import { invitationSchemaSql } from "@schule/kern/server/invitations-schema.ts";
import { inputErrorsSchemaSql, purgeInputErrors } from "@schule/luecken/server/fehler-schema.ts";
import { treibgutSchemaSql } from "@schule/kurse/server/treibgut-schema.ts";
import { burgAuswahlSchemaSql, burgSchemaSql } from "@schule/kurse/server/burg-schema.ts";

export type Db = DatabaseSync;

/** Eine Schema-Stufe: bringt eine Datenbank von `version - 1` auf `version` (läuft in einer Transaktion). */
interface Migration {
  version: number;
  up: (db: Db) => void;
  /** Stufe führt ihre Transaktion selbst (Tabellenumbau mit PRAGMA foreign_keys = OFF, das in einer Transaktion nicht wirkt) */
  ownTransaction?: true;
}

/**
 * Schema-Stufen in aufsteigender Reihenfolge, lückenlos ab 1. Version 1 ist das vollständige Ausgangsschema;
 * spätere Änderungen kommen als neue Einträge (Version 2, 3, …) dazu – bestehende Stufen nie ändern.
 */
const MIGRATIONS: readonly Migration[] = [
  { version: 1, up: createSchemaV1 },
  { version: 2, up: createSchemaV2 },
  { version: 3, up: createSchemaV3 },
  { version: 4, up: createSchemaV4 },
  { version: 5, up: createSchemaV5 },
  { version: 6, up: createSchemaV6 },
  // lokales Admin-Konto (packages/kern/server/local-admin.ts): users.origin bekommt 'local', user_roles.role 'admin'
  { version: 7, up: (db) => migrateUsersForLocalAdmin(db, "Migration 7"), ownTransaction: true },
  // Einladungen (packages/kern/server/invitations.ts; Tabelle: invitationSchemaSql im Kern)
  { version: 8, up: (db) => db.exec(invitationSchemaSql) },
  // Häufige Fehler der Klasse (packages/luecken/server/fehler.ts)
  { version: 9, up: (db) => db.exec(inputErrorsSchemaSql) },
  // Spielstände von Treibgut (packages/kurse/server/treibgut-schema.ts)
  { version: 10, up: (db) => db.exec(treibgutSchemaSql) },
  // Spielstände von Crypto-Castle (packages/kurse/server/burg-schema.ts)
  { version: 11, up: (db) => db.exec(burgSchemaSql) },
  // Crypto-Castle: Themen je Klasse
  { version: 12, up: (db) => db.exec(burgAuswahlSchemaSql) },
];

export const SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;

/** `targetVersion` nur für Tests (z. B. eine Datenbank im Stand einer älteren Stufe erzeugen). */
export function openDatabase(file: string, options: { targetVersion?: number } = {}): Db {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  // Namensraum je Fach, falls die Datei eine Merici-Gesamtdatei ist (kern/server/fach-db); sonst wie bisher eine Datei je Fach
  const db = openFachConnection(file, fachSchluessel(profil.key));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    -- WAL: NORMAL sichert bei Absturz der Anwendung alles, bei Stromausfall höchstens die letzten Sekunden (kein Verlust der Datei)
    PRAGMA synchronous = NORMAL;
    PRAGMA cache_size = -65536;
    PRAGMA temp_store = MEMORY;
  `);
  migrate(db, options.targetVersion ?? SCHEMA_VERSION);
  ensureDuelFreezeColumns(db);
  ensureClassFocusColumn(db);
  ensureClassFreePracticeColumn(db);
  ensureMailSchema(db);
  ensureLoginCodeSchema(db);
  ensureSuggestionAttachmentSchema(db);
  ensureLocalAdminSchema(db);
  ensureSsoSchema(db);
  // gemeinsames Konto (Schema in kern/server/konto): nur mit KONTO_SCHICHT=an, mindestens zwei Fächern in FAECHER und auf einer Gesamtdatei, sonst ohne Wirkung
  ensureKontoSchema(db);
  // Runden eines Kindes im Zeitraum (loadKidData im Lernstand, Dashboard, Wochenziel): Suche über (Person, Zeit) statt über alle Runden der Person
  if (db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'results'").get()) {
    db.exec("CREATE INDEX IF NOT EXISTS results_user_created ON results(user_id, created_at)");
  }
  // Statistiken für den Abfrageplaner aktuell halten (billig; bei Bedarf wird analysiert)
  db.exec("PRAGMA optimize");
  return db;
}

/** Hebt die Datenbank stufenweise auf `target`. Eine Datenbank mit neuerem Stand als dieser Code wird nicht angefasst (Fehler). */
export function migrate(db: Db, target: number) {
  db.exec(`CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
  const current = Number(getMeta(db, "schema_version") ?? 0);
  if (current > SCHEMA_VERSION) {
    throw new Error(`Die Datenbank hat Schema ${current}, dieser Code kennt nur bis ${SCHEMA_VERSION}. Bitte die neuere Version der Anwendung starten.`);
  }
  for (const step of MIGRATIONS) {
    if (step.version <= current || step.version > target) continue;
    if (step.ownTransaction) {
      // bricht die Stufe ab, bleibt alles beim Alten; läuft sie durch, ist sie beim nächsten Mal ein No-op
      step.up(db);
      setMeta(db, "schema_version", String(step.version));
      continue;
    }
    transaction(db, () => {
      step.up(db);
      setMeta(db, "schema_version", String(step.version));
    });
  }
}

/**
 * Version 2: Kurse (Programmier-Level mit Prüfung auf dem Server). Entwürfe, Versuche und Fortschritt je Level,
 * Welt-Token der laufenden Runden und die Freigaben der Lehrkräfte (Daten für die Lehrkraft-Oberfläche in P5).
 */
function createSchemaV2(db: Db) {
  db.exec(`
    -- letzter Stand je Kind und Level (nur die aktuelle Fassung des Levels)
    CREATE TABLE course_drafts (
      user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      task_id           TEXT NOT NULL,
      version           INTEGER NOT NULL,
      language          TEXT NOT NULL CHECK (language IN ('blocks', 'python', 'javascript', 'sql', 'automaton')),
      source            TEXT NOT NULL,
      program_json      TEXT,
      workspace_json    TEXT,
      editor_cache_json TEXT,
      world_seed        INTEGER,
      updated_at        TEXT NOT NULL,
      PRIMARY KEY (user_id, task_id)
    );

    -- jede Abgabe, mit allem, was die Lehrkraft später zum Ansehen braucht
    CREATE TABLE course_attempts (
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
    CREATE INDEX course_attempts_user_task ON course_attempts(user_id, task_id, created_at);
    CREATE UNIQUE INDEX course_attempts_key ON course_attempts(user_id, idempotency_key) WHERE idempotency_key IS NOT NULL;

    -- Stand je Kind und Level; erledigt zählt nur bei passender Fassung (version)
    CREATE TABLE course_progress (
      user_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      task_id        TEXT NOT NULL,
      version        INTEGER NOT NULL,
      completed_at   TEXT,
      attempts       INTEGER NOT NULL DEFAULT 0,
      best_steps     INTEGER,
      hint_level_max INTEGER NOT NULL DEFAULT 0,
      concept_ok     INTEGER CHECK (concept_ok IN (0, 1)),
      PRIMARY KEY (user_id, task_id)
    );

    -- ausgegebene Welten (der Schlüssel „seed“ legt die Welt fest; der Server baut sie bei der Abgabe neu)
    CREATE TABLE course_world_rounds (
      token      TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      task_id    TEXT NOT NULL,
      version    INTEGER NOT NULL,
      seed       INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );
    CREATE INDEX course_world_rounds_user ON course_world_rounds(user_id, created_at);

    -- Freigaben der Lehrkraft: ganzer Kurs (target_id = Welt wie "garten", "rakete"), Kapitel oder einzelnes Level;
    -- student_id gesetzt = nur für dieses Kind
    CREATE TABLE course_releases (
      class_id   TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      scope      TEXT NOT NULL CHECK (scope IN ('course', 'chapter', 'task')),
      target_id  TEXT NOT NULL,
      student_id TEXT REFERENCES users(id) ON DELETE CASCADE,
      created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL
    );
    CREATE UNIQUE INDEX course_releases_unique ON course_releases(class_id, scope, target_id, ifnull(student_id, ''));
  `);
}

/**
 * Version 3: Kurs-Level als Hausaufgabe (Lehrkraft-Seite). Eigene Tabellen statt einer weiteren Art in `assignments`:
 * Erledigt heißt hier „Level gelöst“ (course_progress), nicht Übungsrunden (results) – so bleibt die CHECK-Bedingung
 * von `assignments` unberührt. Empfänger wie bei Übungs-Hausaufgaben: ganze Klasse oder einzelne Kinder.
 */
/** Version 4: Challenges (Teams in der Klasse) und Klasse gegen Klasse (Kern: packages/kern/server/challenge, packages/kern/docs/CHALLENGES.md). Rein additiv. */
function createSchemaV4(db: Db) {
  db.exec(challengeSchemaSql);
  db.exec(duelSchemaSql);
}

/** Version 5: Urteil des Meldungs-Baukastens (reports.verdict, ids wie REPORT_VERDICT_IDS im Kern). Nullable; comment bleibt NOT NULL (mit Urteil darf er leer sein). Rein additiv. */
function createSchemaV5(db: Db) {
  const cols = (db.prepare("PRAGMA table_info(reports)").all() as { name: string }[]).map((c) => c.name);
  if (!cols.includes("verdict")) db.exec("ALTER TABLE reports ADD COLUMN verdict TEXT CHECK (verdict IS NULL OR verdict IN ('unklar', 'angabe_fehlt', 'falsch', 'nicht_angenommen', 'nicht_eingebbar', 'hilft_nicht', 'verraet_zu_viel', 'passt_nicht', 'schritt_fehlt'))");
}

/**
 * Version 6: Prüfung der Aufgaben wie in Mathe (@schule/kern/server/reviews.ts) und Rechte je Lehrkraft (server/rights.ts).
 * - task_reviews: je Übung × Stufe × Aspekt (Aufgabe & Darstellung, Lösung & Prüfung, Tipps & Rückmeldungen) „ok“ oder
 *   „Problem“ mit Notiz und dem Fingerabdruck der erzeugten Aufgaben beim Prüfen (geändert seit Prüfung)
 * - task_review_samples: Textform der ersten Beispielaufgabe je Fingerabdruck (Vorher/Nachher)
 * - task_review_log: Verlauf (auch Zurücksetzen, status 'cleared')
 * - teacher_rights: vom Admin vergebene Rechte, bisher nur 'review' („Aufgaben prüfen“). Rein additiv.
 */
function createSchemaV6(db: Db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS task_reviews (
      block_id     TEXT NOT NULL,
      level        INTEGER NOT NULL CHECK (level BETWEEN 1 AND 3),
      aspect       TEXT NOT NULL CHECK (aspect IN ('task', 'solution', 'hints')),
      status       TEXT NOT NULL CHECK (status IN ('ok', 'problem')),
      note         TEXT,
      report_id    TEXT,
      reviewer_id  TEXT REFERENCES users(id) ON DELETE SET NULL,
      fingerprint  TEXT NOT NULL,
      created_at   TEXT NOT NULL,
      updated_at   TEXT NOT NULL,
      PRIMARY KEY (block_id, level, aspect)
    );
    CREATE TABLE IF NOT EXISTS task_review_samples (
      block_id     TEXT NOT NULL,
      level        INTEGER NOT NULL,
      fingerprint  TEXT NOT NULL,
      sample_text  TEXT NOT NULL,
      created_at   TEXT NOT NULL,
      PRIMARY KEY (block_id, level, fingerprint)
    );
    CREATE TABLE IF NOT EXISTS task_review_log (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      block_id     TEXT NOT NULL,
      level        INTEGER NOT NULL,
      aspect       TEXT NOT NULL,
      status       TEXT NOT NULL CHECK (status IN ('ok', 'problem', 'cleared')),
      note         TEXT,
      reviewer_id  TEXT REFERENCES users(id) ON DELETE SET NULL,
      fingerprint  TEXT,
      at           TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS task_review_log_unit ON task_review_log(block_id, level, at);
    CREATE TABLE IF NOT EXISTS teacher_rights (
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      right_key   TEXT NOT NULL,
      granted_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
      granted_at  TEXT NOT NULL,
      PRIMARY KEY (user_id, right_key)
    );
  `);
}

function createSchemaV3(db: Db) {
  db.exec(`
    CREATE TABLE course_homework (
      id           TEXT PRIMARY KEY,
      class_id     TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      title        TEXT NOT NULL,
      -- Level-IDs in der gewünschten Reihenfolge (JSON-Liste)
      task_ids_json TEXT NOT NULL,
      due_date     TEXT,
      note         TEXT,
      -- 'class' = ganze Klasse, 'students' = nur course_homework_recipients
      audience     TEXT NOT NULL DEFAULT 'class' CHECK (audience IN ('class', 'students')),
      created_by   TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at   TEXT NOT NULL
    );
    CREATE INDEX course_homework_class ON course_homework(class_id);

    CREATE TABLE course_homework_recipients (
      homework_id TEXT NOT NULL REFERENCES course_homework(id) ON DELETE CASCADE,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at  TEXT NOT NULL,
      PRIMARY KEY (homework_id, user_id)
    );
    CREATE INDEX course_homework_recipients_user ON course_homework_recipients(user_id);
  `);
}

/** Version 1: das gesamte Ausgangsschema. */
function createSchemaV1(db: Db) {
  // --- Personen, Klassen, Anmeldung ---
  db.exec(`
    CREATE TABLE users (
      id            TEXT PRIMARY KEY,
      -- OIDC-Subject (bei IServ pro Client pseudonymisiert, "pairwise")
      sub           TEXT UNIQUE,
      -- globale IServ-UUID (Scope iserv:uuid), falls geliefert
      iserv_uuid    TEXT UNIQUE,
      -- IServ-Accountname (preferred_username), klein geschrieben; zum Verknüpfen von CSV-Importen
      account       TEXT,
      -- nur für per CSV importierte Personen ohne Accountname: SHA-256-HMAC der E-Mail, wird beim ersten Login gelöscht
      email_hash    TEXT,
      name          TEXT NOT NULL,
      role          TEXT NOT NULL CHECK (role IN ('teacher', 'student')),
      origin        TEXT NOT NULL CHECK (origin IN ('iserv', 'csv', 'demo')),
      has_logged_in INTEGER NOT NULL DEFAULT 0,
      created_at    TEXT NOT NULL,
      last_login_at TEXT
    );
    CREATE INDEX users_account ON users(account);
    CREATE INDEX users_email_hash ON users(email_hash);

    CREATE TABLE classes (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      -- Jahrgang (reine Information); grade_override = von Hand gesetzt, sonst automatisch aus grade
      grade       INTEGER,
      source      TEXT NOT NULL CHECK (source IN ('iserv', 'manual', 'demo')),
      -- Schlüssel der IServ-Gruppe (UUID bzw. Accountname), nur bei source = 'iserv'
      iserv_key   TEXT UNIQUE,
      created_at  TEXT NOT NULL,
      owner_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
      -- Unterrichtstage als JSON, NULL = nicht eingestellt
      lesson_days TEXT,
      grade_override INTEGER,
      -- Urheber des Klassennamens (MCP markiert fremde Texte); NULL = unbekannt = im Zweifel fremd
      name_by     TEXT
    );
    CREATE INDEX classes_owner ON classes(owner_id);

    CREATE TABLE memberships (
      class_id  TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role      TEXT NOT NULL CHECK (role IN ('teacher', 'student')),
      -- woher die Mitgliedschaft stammt; beim IServ-Login werden nur 'iserv'-Einträge abgeglichen
      source    TEXT NOT NULL CHECK (source IN ('iserv', 'manual', 'csv', 'demo')),
      created_at TEXT NOT NULL,
      PRIMARY KEY (class_id, user_id)
    );
    CREATE INDEX memberships_user ON memberships(user_id);

    -- aus der Klasse genommene Kinder: die IServ-Anmeldung holt sie nicht zurück, solange der Eintrag besteht
    CREATE TABLE class_removals (
      class_id   TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      removed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      removed_at TEXT NOT NULL,
      PRIMARY KEY (class_id, user_id)
    );

    CREATE TABLE class_shares (
      class_id    TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      teacher_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      access      TEXT NOT NULL CHECK (access IN ('view', 'edit')),
      granted_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at  TEXT NOT NULL,
      PRIMARY KEY (class_id, teacher_id)
    );
    CREATE INDEX class_shares_teacher ON class_shares(teacher_id);

    CREATE TABLE class_hidden (
      teacher_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      class_id    TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      created_at  TEXT NOT NULL,
      PRIMARY KEY (teacher_id, class_id)
    );
    CREATE INDEX class_hidden_class ON class_hidden(class_id);

    CREATE TABLE sessions (
      -- SHA-256 der Session-ID; die ID selbst steht nur im Cookie
      id_hash     TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at  TEXT NOT NULL,
      expires_at  TEXT NOT NULL,
      renewed_at  TEXT NOT NULL
    );
    CREATE INDEX sessions_user ON sessions(user_id);

    CREATE TABLE oidc_flows (
      id            TEXT PRIMARY KEY,
      state         TEXT NOT NULL,
      nonce         TEXT NOT NULL,
      code_verifier TEXT,
      created_at    TEXT NOT NULL
    );

    -- Rollen der Lehrkräfte (heute nur 'mcp': darf den MCP-Zugang nutzen)
    CREATE TABLE user_roles (
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role        TEXT NOT NULL CHECK (role IN ('mcp')),
      granted_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
      granted_at  TEXT NOT NULL,
      PRIMARY KEY (user_id, role)
    );
  `);

  // --- Einstellungen, Einstieg ---
  db.exec(`
    -- persönliche Einstellungen: Schrift der Texte, gesehene Touren (JSON), Wochenziel (0 = aus, NULL = Vorgabe)
    CREATE TABLE user_prefs (
      user_id     TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      updated_at  TEXT NOT NULL,
      tours_seen  TEXT,
      text_font   TEXT,
      week_goal   INTEGER
    );

    -- Einstieg für Schüler:innen: 'later' = später wieder anbieten, 'never' = nicht mehr fragen, 'done' = angesehen
    CREATE TABLE onboarding_tour (
      user_id     TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      state       TEXT NOT NULL CHECK (state IN ('later', 'never', 'done')),
      updated_at  TEXT NOT NULL
    );

    CREATE TABLE app_settings (
      key         TEXT PRIMARY KEY,
      value       TEXT NOT NULL,
      updated_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
      updated_at  TEXT NOT NULL
    );

    CREATE TABLE school_holidays (
      id         TEXT PRIMARY KEY,
      state      TEXT NOT NULL DEFAULT 'NI',
      from_date  TEXT NOT NULL,
      to_date    TEXT NOT NULL,
      name       TEXT NOT NULL,
      source     TEXT NOT NULL DEFAULT 'builtin',
      updated_at TEXT NOT NULL
    );
    CREATE INDEX school_holidays_dates ON school_holidays(state, from_date);
  `);
  // Startbestand: die eingebauten Ferien Niedersachsens
  const now = new Date().toISOString();
  const insertHoliday = db.prepare("INSERT OR IGNORE INTO school_holidays (id, state, from_date, to_date, name, source, updated_at) VALUES (?, 'NI', ?, ?, ?, 'builtin', ?)");
  for (const [from, to, name] of FERIEN_BUILTIN) insertHoliday.run(`builtin-NI-${from}`, from, to, name, now);

  // --- Ordner, Übungsblätter, Trainingspläne, Freigaben ---
  db.exec(`
    CREATE TABLE folders (
      id          TEXT PRIMARY KEY,
      owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name        TEXT NOT NULL,
      created_at  TEXT NOT NULL,
      parent_id   TEXT REFERENCES folders(id) ON DELETE CASCADE
    );
    CREATE INDEX folders_owner ON folders(owner_id);
    CREATE INDEX folders_parent ON folders(parent_id);

    CREATE TABLE worksheets (
      id          TEXT PRIMARY KEY,
      owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title       TEXT NOT NULL,
      -- öffentliche Adresse #/blatt/<slug>; NULL = nicht öffentlich
      slug        TEXT UNIQUE,
      published   INTEGER NOT NULL DEFAULT 0,
      -- { intro?, mode, items: [{ blockId, level, task }] }
      data_json   TEXT NOT NULL,
      created_at  TEXT NOT NULL,
      updated_at  TEXT NOT NULL,
      folder_id   TEXT REFERENCES folders(id) ON DELETE SET NULL
    );
    CREATE INDEX worksheets_owner ON worksheets(owner_id);
    CREATE INDEX worksheets_folder ON worksheets(folder_id);

    CREATE TABLE worksheet_releases (
      worksheet_id TEXT NOT NULL REFERENCES worksheets(id) ON DELETE CASCADE,
      class_id     TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      teacher_id   TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at   TEXT NOT NULL,
      PRIMARY KEY (worksheet_id, class_id)
    );
    CREATE INDEX worksheet_releases_class ON worksheet_releases(class_id);

    CREATE TABLE practice_sheets (
      id          TEXT PRIMARY KEY,
      slug        TEXT NOT NULL UNIQUE,
      owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      -- { title, subtitle?, intro?, sections }
      data_json   TEXT NOT NULL,
      published   INTEGER NOT NULL DEFAULT 0,
      created_at  TEXT NOT NULL,
      updated_at  TEXT NOT NULL,
      folder_id   TEXT REFERENCES folders(id) ON DELETE SET NULL
    );
    CREATE INDEX practice_sheets_owner ON practice_sheets(owner_id);
    CREATE INDEX practice_sheets_folder ON practice_sheets(folder_id);

    -- Plan (eigene oder eingebaute Seite, daher ohne Fremdschlüssel auf sheet_id) für eine Klasse freigegeben
    CREATE TABLE sheet_classes (
      sheet_id    TEXT NOT NULL,
      class_id    TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      teacher_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at  TEXT NOT NULL,
      PRIMARY KEY (sheet_id, class_id)
    );
    CREATE INDEX sheet_classes_class ON sheet_classes(class_id);

    CREATE TABLE class_releases (
      class_id    TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      -- Block-ID aus dem Katalog (ohne Fremdschlüssel, wie assignments.block_id)
      block_id    TEXT NOT NULL,
      teacher_id  TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at  TEXT NOT NULL,
      PRIMARY KEY (class_id, block_id)
    );
  `);

  // --- Hausaufgaben, Ergebnisse, Lernstand ---
  db.exec(`
    CREATE TABLE assignment_groups (
      id          TEXT PRIMARY KEY,
      class_id    TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      -- 'blocks' = mehrere Übungen (Kapitel, Abschnitt, Auswahl), 'plan' = Trainingsplan als Hausaufgabe
      kind        TEXT NOT NULL CHECK (kind IN ('blocks', 'plan')),
      -- nur bei 'plan': Trainingsplan (eigene oder eingebaute Seite, daher ohne Fremdschlüssel)
      sheet_id    TEXT,
      title       TEXT NOT NULL,
      -- Momentaufnahme für die Kinder: { subtitle?, intro?, sections: [{ title, items: SheetItem[] }] }
      data_json   TEXT NOT NULL,
      due_date    TEXT,
      note        TEXT,
      created_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at  TEXT NOT NULL,
      audience    TEXT NOT NULL DEFAULT 'class' CHECK (audience IN ('class', 'students'))
    );
    CREATE INDEX assignment_groups_class ON assignment_groups(class_id);

    CREATE TABLE assignments (
      id           TEXT PRIMARY KEY,
      class_id     TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      kind         TEXT NOT NULL DEFAULT 'block' CHECK (kind IN ('block', 'worksheet')),
      block_id     TEXT,
      worksheet_id TEXT REFERENCES worksheets(id) ON DELETE CASCADE,
      level        INTEGER NOT NULL CHECK (level BETWEEN 1 AND 3),
      count        INTEGER NOT NULL,
      due_date     TEXT,
      note         TEXT,
      created_by   TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at   TEXT NOT NULL,
      -- Teil einer Hausaufgabe aus mehreren Übungen; options_json = Einstellungen des Teils
      group_id     TEXT REFERENCES assignment_groups(id) ON DELETE CASCADE,
      options_json TEXT,
      -- Empfänger: 'class' = ganze Klasse, 'students' = nur homework_recipients
      audience     TEXT NOT NULL DEFAULT 'class' CHECK (audience IN ('class', 'students')),
      CHECK ((kind = 'block' AND block_id IS NOT NULL) OR (kind = 'worksheet' AND worksheet_id IS NOT NULL))
    );
    CREATE INDEX assignments_class ON assignments(class_id);
    CREATE INDEX assignments_worksheet ON assignments(worksheet_id);
    CREATE INDEX assignments_group ON assignments(group_id);

    CREATE TABLE homework_recipients (
      -- Einzel-HA (auch Serie als HA)
      assignment_id TEXT REFERENCES assignments(id) ON DELETE CASCADE,
      -- Gruppe/Plan als HA (gilt für alle Teile)
      group_id      TEXT REFERENCES assignment_groups(id) ON DELETE CASCADE,
      user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      added_by      TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at    TEXT NOT NULL,
      CHECK ((assignment_id IS NULL) <> (group_id IS NULL))
    );
    CREATE UNIQUE INDEX hr_a ON homework_recipients(assignment_id, user_id) WHERE assignment_id IS NOT NULL;
    CREATE UNIQUE INDEX hr_g ON homework_recipients(group_id, user_id) WHERE group_id IS NOT NULL;
    CREATE INDEX hr_user ON homework_recipients(user_id);

    -- Erinnerungen der Lehrkraft an ein Kind (assignment_id ohne Fremdschlüssel: Einzel-Zuweisung oder Gruppe)
    CREATE TABLE homework_reminders (
      id            TEXT PRIMARY KEY,
      class_id      TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      assignment_id TEXT NOT NULL,
      student_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      teacher_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at    TEXT NOT NULL,
      seen_at       TEXT
    );
    CREATE INDEX homework_reminders_student ON homework_reminders(student_id, seen_at);
    CREATE INDEX homework_reminders_assignment ON homework_reminders(assignment_id, student_id, created_at);

    CREATE TABLE results (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind          TEXT NOT NULL DEFAULT 'block' CHECK (kind IN ('block', 'worksheet')),
      block_id      TEXT,
      -- bewusst ohne Fremdschlüssel: Ergebnisse bleiben, wenn das Blatt gelöscht wird
      worksheet_id  TEXT,
      -- Titel des Übungsblatts zum Zeitpunkt der Runde (für gelöschte Blätter)
      title         TEXT,
      level         INTEGER NOT NULL CHECK (level BETWEEN 1 AND 3),
      assignment_id TEXT REFERENCES assignments(id) ON DELETE SET NULL,
      correct       INTEGER NOT NULL,
      total         INTEGER NOT NULL,
      score         INTEGER NOT NULL,
      created_at    TEXT NOT NULL,
      items_json    TEXT,
      log_json      TEXT,
      -- Plan und Zeile des Plans, aus dem die Runde stammt
      sheet_id      TEXT,
      entry_key     TEXT,
      -- Fehlerarten der Runde als JSON (RoundMistake[])
      mistakes_json TEXT,
      -- Idempotenzschlüssel der Runde (POST /api/results) und die gespeicherte Antwort für Wiederholungen
      round_key     TEXT,
      response_json TEXT
    );
    CREATE INDEX results_user ON results(user_id);
    CREATE INDEX results_assignment ON results(assignment_id);
    CREATE INDEX results_user_block ON results(user_id, block_id, created_at);
    CREATE INDEX results_created ON results(created_at);
    CREATE INDEX results_sheet ON results(sheet_id, user_id);
    CREATE UNIQUE INDEX results_round_key ON results(user_id, round_key) WHERE round_key IS NOT NULL;

    CREATE TABLE block_states (
      user_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      block_id       TEXT NOT NULL,
      level          INTEGER NOT NULL CHECK (level BETWEEN 1 AND 3),
      streak         INTEGER NOT NULL DEFAULT 0,
      mastered       INTEGER NOT NULL DEFAULT 0 CHECK (mastered BETWEEN 0 AND 3),
      attempts       INTEGER NOT NULL DEFAULT 0,
      solved         INTEGER NOT NULL DEFAULT 0,
      best_score     INTEGER NOT NULL DEFAULT 0,
      sessions       INTEGER NOT NULL DEFAULT 0,
      last_practiced TEXT,
      mastered_at    TEXT,
      PRIMARY KEY (user_id, block_id)
    );

    -- angehaltene Runden (Fortsetzen auf anderem Gerät)
    CREATE TABLE paused_rounds (
      user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      -- block:<id> | hw:<assignmentId> | plan:<sheetId>:<entryKey> | series:<worksheetId>[:<sheetId>]
      source        TEXT NOT NULL,
      assignment_id TEXT REFERENCES assignments(id) ON DELETE CASCADE,
      href          TEXT NOT NULL,
      title         TEXT NOT NULL,
      -- Stelle (nur vorwärts): Aufgabe (0-basiert), Phase, Fingerabdruck der Aufgabe, Schritt, Fehlversuche
      task_index    INTEGER NOT NULL,
      phase         INTEGER NOT NULL,
      task_key      TEXT NOT NULL,
      step          INTEGER NOT NULL,
      tries         INTEGER NOT NULL,
      done          INTEGER NOT NULL,
      count         INTEGER NOT NULL,
      state_json    TEXT NOT NULL,
      -- Eingaben der laufenden Aufgabe (zwischendurch/beim Verlassen), gilt nur an genau dieser Stelle
      draft_json    TEXT,
      created_at    TEXT NOT NULL,
      updated_at    TEXT NOT NULL,
      -- abgeschlossen (Ergebnis gespeichert): Marke gegen verspätetes Sichern, nach einem Tag gelöscht
      finished_at   TEXT,
      PRIMARY KEY (user_id, source)
    );
    CREATE INDEX paused_rounds_updated ON paused_rounds(updated_at);
    CREATE INDEX paused_rounds_assignment ON paused_rounds(assignment_id);

    -- in Plänen erledigte Zeilen (Aufgabenzahl je Zeile)
    CREATE TABLE plan_done (
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan_key    TEXT NOT NULL,
      entry_key   TEXT NOT NULL,
      tasks       INTEGER NOT NULL,
      updated_at  TEXT NOT NULL,
      PRIMARY KEY (user_id, plan_key, entry_key)
    );

    -- Lob-Karten der Lehrkraft an ein Kind und Lob-Vorlagen je Lehrkraft
    CREATE TABLE praise_cards (
      id          TEXT PRIMARY KEY,
      class_id    TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      student_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      teacher_id  TEXT REFERENCES users(id) ON DELETE SET NULL,
      -- Anlässe (Übungen, die sicher/besser geworden sind): [{blockId, title, kind}]
      reasons_json TEXT NOT NULL DEFAULT '[]',
      message     TEXT,
      motif       TEXT NOT NULL DEFAULT 'sonne',
      created_at  TEXT NOT NULL,
      seen_at     TEXT,
      opened_at   TEXT,
      thanked_at  TEXT,
      -- benutzte Vorlagen (für den Wechsel der Sätze je Kind)
      templates_json TEXT
    );
    CREATE INDEX praise_cards_student ON praise_cards(student_id, created_at);
    CREATE INDEX praise_cards_class ON praise_cards(class_id, created_at);

    CREATE TABLE praise_templates (
      id         TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      ground     TEXT NOT NULL,
      text       TEXT NOT NULL,
      sort       INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE INDEX praise_templates_teacher ON praise_templates(teacher_id, ground, sort);
  `);

  // --- Meldungen, Vorschläge, Rückmeldungen ---
  db.exec(`
    CREATE TABLE reports (
      id            TEXT PRIMARY KEY,
      created_at    TEXT NOT NULL,
      user_id       TEXT REFERENCES users(id) ON DELETE SET NULL,
      role          TEXT NOT NULL CHECK (role IN ('teacher', 'student', 'anonymous')),
      class_id      TEXT REFERENCES classes(id) ON DELETE SET NULL,
      block_id      TEXT,
      level         INTEGER CHECK (level IS NULL OR level BETWEEN 1 AND 3),
      task_key      TEXT,
      step_index    INTEGER,
      -- 'report' = „Ergibt keinen Sinn?“ (alle), 'suggestion' = „Aufgabentyp vorschlagen“ (nur Lehrkräfte),
      -- 'feedback' = „Feedback zur App“ (angemeldete Lehrkräfte und Schüler:innen)
      kind          TEXT NOT NULL DEFAULT 'report' CHECK (kind IN ('report', 'suggestion', 'feedback')),
      -- Vorschläge immer 'other'; Feedback: 'bug' | 'idea' | 'other'
      category      TEXT NOT NULL CHECK (category IN ('task', 'input', 'hint', 'feedback', 'solution', 'other', 'bug', 'idea')),
      comment       TEXT NOT NULL,
      -- Meldung: ReportContext, Vorschlag: SuggestionContext, Feedback: FeedbackContext (src/shared/api-types.ts)
      context_json  TEXT,
      status        TEXT NOT NULL DEFAULT 'neu' CHECK (status IN ('neu', 'erledigt', 'geplant', 'umgesetzt', 'abgelehnt')),
      admin_note    TEXT,
      updated_at    TEXT,
      -- Sicht der Lehrkräfte (getrennt vom Status und der internen Notiz des Admins)
      teacher_status TEXT NOT NULL DEFAULT 'neu' CHECK (teacher_status IN ('neu', 'gesehen', 'erledigt')),
      teacher_note  TEXT,
      teacher_note_by TEXT,
      teacher_note_at TEXT,
      -- Sicht der meldenden Person
      reporter_status TEXT NOT NULL DEFAULT 'neu' CHECK (reporter_status IN ('neu', 'in_bearbeitung', 'erledigt', 'nicht_geaendert')),
      reporter_updated_at TEXT,
      reporter_seen_at TEXT,
      retest_pending INTEGER NOT NULL DEFAULT 0,
      -- Urheber der Admin-Notiz (MCP markiert fremde Texte)
      admin_note_by TEXT
    );
    CREATE INDEX reports_status ON reports(kind, status, created_at);
    CREATE INDEX reports_user ON reports(user_id);

    CREATE TABLE report_messages (
      id          TEXT PRIMARY KEY,
      report_id   TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
      created_at  TEXT NOT NULL,
      -- 'staff' = Lehrkraft/Admin, 'reporter' = meldende Person
      side        TEXT NOT NULL CHECK (side IN ('staff', 'reporter')),
      -- 'reply' = Nachricht, 'confirm' = Rückmeldung nach erneutem Testen („Passt es jetzt?“, ok = 1/0)
      kind        TEXT NOT NULL DEFAULT 'reply' CHECK (kind IN ('reply', 'confirm')),
      ok          INTEGER,
      author_id   TEXT,
      author_name TEXT,
      text        TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX report_messages_report ON report_messages(report_id, created_at);
  `);

  // --- Protokolle ---
  db.exec(`
    -- Download-Protokoll (nur DASS exportiert wurde)
    CREATE TABLE export_log (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id  TEXT REFERENCES users(id) ON DELETE SET NULL,
      class_id    TEXT REFERENCES classes(id) ON DELETE CASCADE,
      -- NULL = ganze Klasse
      student_id  TEXT REFERENCES users(id) ON DELETE CASCADE,
      format      TEXT NOT NULL CHECK (format IN ('csv', 'pdf')),
      -- chapter | block | student | print | gespraech
      level       TEXT NOT NULL,
      pseudo      INTEGER NOT NULL DEFAULT 0,
      from_day    TEXT NOT NULL,
      to_day      TEXT NOT NULL,
      created_at  TEXT NOT NULL
    );
    CREATE INDEX export_log_teacher ON export_log(teacher_id, created_at);
    CREATE INDEX export_log_created ON export_log(created_at);
  `);

  // --- MCP-Zugang ---
  db.exec(`
    CREATE TABLE mcp_tokens (
      id            TEXT PRIMARY KEY,
      user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label         TEXT NOT NULL,
      -- SHA-256 (hex) des Schlüssels; der Schlüssel selbst wird nur einmal angezeigt
      token_hash    TEXT NOT NULL UNIQUE,
      -- Kommaliste, z. B. "lesen,bearbeiten,verteilen,ergebnisse"
      scopes        TEXT NOT NULL,
      created_at    TEXT NOT NULL,
      last_used_at  TEXT,
      revoked_at    TEXT
    );
    CREATE INDEX mcp_tokens_user ON mcp_tokens(user_id);

    CREATE TABLE mcp_audit (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     TEXT REFERENCES users(id) ON DELETE SET NULL,
      token_id    TEXT,
      tool        TEXT NOT NULL,
      -- nur IDs aus den Argumenten (Klassen, Serien, Pläne, Übungen), keine Texte
      ids_json    TEXT,
      ok          INTEGER NOT NULL,
      created_at  TEXT NOT NULL
    );
    CREATE INDEX mcp_audit_created ON mcp_audit(created_at);

    CREATE TABLE mcp_undo (
      code        TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      -- AssignUndo (src/shared/api-types.ts)
      undo_json   TEXT NOT NULL,
      created_at  TEXT NOT NULL
    );
  `);
}

export function getMeta(db: Db, key: string): string | undefined {
  const row = db.prepare("SELECT value FROM meta WHERE key = ?").get(key) as { value: string } | undefined;
  return row?.value;
}

export function setMeta(db: Db, key: string, value: string) {
  db.prepare("INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, value);
}

/** Führt fn in einer Transaktion aus (node:sqlite ist synchron, daher ohne await). */
export function transaction<T>(db: Db, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function all<T>(db: Db, sql: string, ...params: SQLInputValue[]): T[] {
  return db.prepare(sql).all(...params) as T[];
}

export function get<T>(db: Db, sql: string, ...params: SQLInputValue[]): T | undefined {
  return db.prepare(sql).get(...params) as T | undefined;
}

export function run(db: Db, sql: string, ...params: SQLInputValue[]) {
  return db.prepare(sql).run(...params);
}

export function newId(): string {
  return crypto.randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** Liefert SESSION_SECRET oder ein beim ersten Start erzeugtes, in der Datenbank abgelegtes Geheimnis. */
export function resolveSecret(db: Db, fromEnv: string | undefined): string {
  if (fromEnv) return fromEnv;
  let secret = getMeta(db, "generated_secret");
  if (!secret) {
    secret = crypto.randomBytes(32).toString("base64url");
    setMeta(db, "generated_secret", secret);
  }
  return secret;
}

// ---------------------------------------------------------------------------
// Zeilentypen

export interface UserRow {
  id: string;
  sub: string | null;
  iserv_uuid: string | null;
  account: string | null;
  email_hash: string | null;
  name: string;
  role: "teacher" | "student";
  origin: "iserv" | "csv" | "demo" | "local";
  has_logged_in: number;
  created_at: string;
  last_login_at: string | null;
  /** nur zur Laufzeit (nicht in der Datenbank): Admin laut ADMIN_ACCOUNTS – wird beim Laden der Sitzung bzw. des MCP-Schlüssels gesetzt */
  admin?: boolean;
  /** nur zur Laufzeit: 1 = Rolle „admin“ in user_roles (lokales Admin-Konto); beim Laden der Sitzung bzw. des MCP-Schlüssels gesetzt */
  admin_role?: number;
  /** nur zur Laufzeit: 1 = Admin über eine Admin-Gruppe eines eingeschalteten Anmeldeanbieters (kern/server/sso-admins.ts); gesetzt wie admin_role */
  sso_admin?: number;
  /** nur zur Laufzeit: Kurzangabe der laufenden Anfrage fürs Zugriffsprotokoll (Route) */
  requestLabel?: string;
  via?: "app" | "mcp";
}

export interface ClassRow {
  id: string;
  name: string;
  grade: number | null;
  source: "iserv" | "manual" | "demo";
  iserv_key: string | null;
  created_at: string;
  owner_id?: string | null;
  /** Unterrichtstage als JSON, NULL = nicht eingestellt */
  lesson_days?: string | null;
  /** „Kapitel im Blick“ fest gewählt (kern/server/class-focus.ts, nachgerüstet), NULL = automatisch */
  focus_chapter?: string | null;
  /** „Frei üben“ je Klasse (kern/server/class-free-practice.ts, nachgerüstet), NULL = alle Jahrgänge */
  free_practice?: string | null;
  /** Jahrgang von Hand, NULL = automatisch aus grade */
  grade_override?: number | null;
}

export interface AssignmentRow {
  id: string;
  class_id: string;
  kind: "block" | "worksheet";
  block_id: string | null;
  worksheet_id: string | null;
  level: number;
  count: number;
  due_date: string | null;
  note: string | null;
  created_by: string | null;
  created_at: string;
  /** Teil einer Hausaufgabe aus mehreren Übungen */
  group_id?: string | null;
  /** Einstellungen des Teils, siehe groups.ts PartOptions */
  options_json?: string | null;
  /** Empfänger: 'class' = ganze Klasse, 'students' = nur homework_recipients */
  audience?: "class" | "students";
}

export interface ResultRow {
  id: number;
  user_id: string;
  kind: "block" | "worksheet";
  block_id: string | null;
  worksheet_id: string | null;
  title: string | null;
  level: number;
  assignment_id: string | null;
  correct: number;
  total: number;
  score: number;
  created_at: string;
  items_json: string | null;
  log_json: string | null;
  sheet_id?: string | null;
  /** Zeile eines freigegebenen Plans */
  entry_key?: string | null;
  /** Fehlerarten der Runde als JSON */
  mistakes_json?: string | null;
}

export interface ReportRow {
  id: string;
  created_at: string;
  user_id: string | null;
  role: "teacher" | "student" | "anonymous";
  kind: "report" | "suggestion" | "feedback";
  class_id: string | null;
  block_id: string | null;
  level: number | null;
  task_key: string | null;
  step_index: number | null;
  category: "task" | "input" | "hint" | "feedback" | "solution" | "other" | "bug" | "idea";
  comment: string;
  /** Urteil des Baukastens (Schema 5); null bei älteren Meldungen und bei „other“ */
  verdict: ReportVerdict | null;
  context_json: string | null;
  status: "neu" | "erledigt" | "geplant" | "umgesetzt" | "abgelehnt";
  admin_note: string | null;
  admin_note_by?: string | null;
  updated_at: string | null;
  teacher_status: "neu" | "gesehen" | "erledigt";
  teacher_note: string | null;
  teacher_note_by: string | null;
  teacher_note_at: string | null;
  reporter_status: "neu" | "in_bearbeitung" | "erledigt" | "nicht_geaendert";
  reporter_updated_at: string | null;
  reporter_seen_at: string | null;
  retest_pending: number;
}

/** Protokolle älter als `days` Tage löschen (Ergebnis und Stand bleiben). */
export function purgeOldLogs(db: Db, days: number): number {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const result = db.prepare("UPDATE results SET log_json = NULL WHERE log_json IS NOT NULL AND created_at < ?").run(cutoff);
  // Kurzstatistik (Fehlerarten je Runde) und Download-Protokoll folgen der Frist für Protokolle, damit nicht still eine
  // längere zweite Datenhaltung entsteht – höchstens 365 Tage (auch bei ATTEMPT_LOG_DAYS=0 bleiben sie bis dahin).
  const statsCutoff = new Date(Date.now() - Math.max(1, Math.min(days || STATS_DAYS, STATS_DAYS)) * 24 * 60 * 60 * 1000).toISOString();
  db.prepare("UPDATE results SET mistakes_json = NULL WHERE mistakes_json IS NOT NULL AND created_at < ?").run(statsCutoff);
  purgeInputErrors(db);
  db.prepare("DELETE FROM export_log WHERE created_at < ?").run(new Date(Date.now() - STATS_DAYS * 24 * 60 * 60 * 1000).toISOString());
  return Number(result.changes);
}

/** Aufbewahrung für Kurzstatistik je Runde und Download-Protokoll (KONZEPT 7) */
export const STATS_DAYS = 365;
