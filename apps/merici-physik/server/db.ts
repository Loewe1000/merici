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
import { migrateLegacyMistakeCodes } from "@schule/luecken/server/legacy-codes.ts";
import { courseSchemaSql, ensureCourseProgressAnswerColumn } from "@schule/kurse/server/course-schema.ts";
import type { ReportVerdict } from "@schule/kern/src/shared/reports.ts";
import { challengeSchemaSql, duelSchemaSql, ensureDuelFreezeColumns } from "@schule/kern/server/challenge/challenge-schema.ts";
import { ensureClassFocusColumn } from "@schule/kern/server/class-focus-schema.ts";
import { ensureMailSchema } from "@schule/kern/server/mail/schema.ts";
import { ensureLoginCodeSchema } from "@schule/kern/server/login-codes-schema.ts";
import { ensureSuggestionAttachmentSchema } from "@schule/kern/server/suggestion-attachments.ts";
import { ensureLocalAdminSchema, migrateUsersForLocalAdmin } from "@schule/kern/server/local-admin-schema.ts";
import { ensureSsoSchema } from "@schule/kern/server/sso-schema.ts";
import { ensureKontoSchema } from "@schule/kern/server/konto/schema.ts";
import { invitationSchemaSql } from "@schule/kern/server/invitations-schema.ts";
import { ensureClassFreePracticeColumn } from "@schule/kern/server/class-free-practice-schema.ts";

export type Db = DatabaseSync;

const SCHEMA_VERSION = 48;

/** `targetVersion` nur für Tests (z. B. eine Datenbank im Stand von Schema 5 erzeugen). */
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
  repairSchema21(db);
  addMissingColumns(db);
  ensureDuelFreezeColumns(db);
  ensureClassFocusColumn(db);
  ensureMailSchema(db);
  ensureLoginCodeSchema(db);
  ensureSuggestionAttachmentSchema(db);
  ensureLocalAdminSchema(db);
  ensureSsoSchema(db);
  // gemeinsames Konto (Schema in kern/server/konto): nur mit KONTO_SCHICHT=an, mindestens zwei Fächern in FAECHER und auf einer Gesamtdatei, sonst ohne Wirkung
  ensureKontoSchema(db);
  ensureClassFreePracticeColumn(db);
  // alte Fehlereinträge (nur Stichwort) bekommen ihre Kennung – einmal je Stand der Zuordnung (server/legacy-codes.ts)
  migrateLegacyMistakeCodes(db);
  // Runden eines Kindes im Zeitraum (loadKidData im Lernstand, Dashboard, Wochenziel): Suche über (Person, Zeit) statt über alle Runden der Person
  if (db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'results'").get()) {
    db.exec("CREATE INDEX IF NOT EXISTS results_user_created ON results(user_id, created_at)");
  }
  // Statistiken für den Abfrageplaner aktuell halten (billig; bei Bedarf wird analysiert)
  db.exec("PRAGMA optimize");
  return db;
}

/**
 * Schema 21 wurde vor dem ersten Deploy noch erweitert (paused_rounds.finished_at). Datenbanken, die schon auf 21 stehen,
 * bekommen fehlende Spalten/Indizes hier nachgetragen – idempotent, bei jedem Öffnen.
 */
function repairSchema21(db: Db) {
  const cols = (db.prepare("PRAGMA table_info(paused_rounds)").all() as { name: string }[]).map((c) => c.name);
  if (!cols.length) return;
  if (!cols.includes("finished_at")) db.exec("ALTER TABLE paused_rounds ADD COLUMN finished_at TEXT");
  db.exec("CREATE INDEX IF NOT EXISTS paused_rounds_updated ON paused_rounds(updated_at)");
  db.exec("CREATE INDEX IF NOT EXISTS paused_rounds_assignment ON paused_rounds(assignment_id)");
  db.exec(`CREATE TABLE IF NOT EXISTS plan_done (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, plan_key TEXT NOT NULL, entry_key TEXT NOT NULL,
    tasks INTEGER NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, plan_key, entry_key))`);
}

/**
 * Spalten, die unabhängig von der Schema-Version nachgerüstet werden (rein additiv, idempotent). Läuft bei JEDEM Öffnen –
 * auch wenn die Datenbank schon auf der aktuellen Version steht (migrate kehrt dann früh zurück).
 */
function addMissingColumns(db: Db) {
  migrateRoundKey(db);
  // Kurse: gewählte Antwort der Verständnisfrage je Kind und Level (Lehrkraft sieht sie im Lernstand)
  ensureCourseProgressAnswerColumn(db);
  // Formelschrift je Person (Fira Math / New Computer Modern Sans Math): Spalte unabhängig von der Schema-Version
  // nachrüsten (rein additiv, idempotent).
  {
    const cols = (db.prepare("PRAGMA table_info(user_prefs)").all() as { name: string }[]).map((c) => c.name);
    if (cols.length && !cols.includes("math_font")) db.exec("ALTER TABLE user_prefs ADD COLUMN math_font TEXT");
    // Schrift der Aufgabentexte (Standard/OpenDyslexic), ebenso nachgerüstet
    if (cols.length && !cols.includes("text_font")) db.exec("ALTER TABLE user_prefs ADD COLUMN text_font TEXT");
    // Formel-Schreibweise neuer Werkstatt-Übungen (TeX/Typst), ebenso nachgerüstet
    if (cols.length && !cols.includes("formula_notation")) db.exec("ALTER TABLE user_prefs ADD COLUMN formula_notation TEXT");
    // Wochenziel der Kinder (Übungstage je Woche: 2–4, 0 = aus, NULL = Vorgabe nach Jahrgang; server/weekgoal.ts)
    if (cols.length && !cols.includes("week_goal")) db.exec("ALTER TABLE user_prefs ADD COLUMN week_goal INTEGER");
    // Selbst gewählte schriftliche Rechenverfahren der Kinder (JSON je Rechenart, z. B. {"sub":"ae"}; src/content/methods.ts).
    // Rechenart vorhanden = schon gefragt; NULL/fehlend = noch nicht gefragt → Standard.
    if (cols.length && !cols.includes("calc_methods")) db.exec("ALTER TABLE user_prefs ADD COLUMN calc_methods TEXT");
  }

  // Fehler-Auswertung: angezeigte Fassung der Rechenverfahren (Task.verfahren, z. B. "sub=ae"; '' = ohne Fassung bzw. alte
  // Runde = Schlüssel-Fassung). Teil der Gruppierung, daher auch im deckenden Index. Rein additiv, idempotent.
  {
    const cols = (db.prepare("PRAGMA table_info(input_errors)").all() as { name: string }[]).map((c) => c.name);
    if (cols.length && !cols.includes("variant")) {
      db.exec("ALTER TABLE input_errors ADD COLUMN variant TEXT NOT NULL DEFAULT ''");
      db.exec("DROP INDEX IF EXISTS input_errors_group");
      db.exec("CREATE INDEX IF NOT EXISTS input_errors_group ON input_errors(block_id, level, step_idx, gap_idx, input_key, code, caught, variant, at)");
    }
  }

  // Urheber des Klassennamens (classes.name_by) und der internen Admin-Notiz (reports.admin_note_by): damit die MCP-Ausgabe
  // fremde Texte markiert, auch nach Übertragung/Übernahme einer Klasse. NULL = unbekannt/Altdaten = im Zweifel fremd
  // (IServ-/Demo-Klassen tragen Provisioning-Namen, dort wird name_by nicht gelesen). Rein additiv, idempotent.
  {
    const classCols = (db.prepare("PRAGMA table_info(classes)").all() as { name: string }[]).map((c) => c.name);
    if (classCols.length && !classCols.includes("name_by")) db.exec("ALTER TABLE classes ADD COLUMN name_by TEXT");
    const reportCols = (db.prepare("PRAGMA table_info(reports)").all() as { name: string }[]).map((c) => c.name);
    if (reportCols.length && !reportCols.includes("admin_note_by")) db.exec("ALTER TABLE reports ADD COLUMN admin_note_by TEXT");
  }

  // Werkstatt: eingereichte Version merken (Freigabe nimmt genau diese, nicht „die neueste“), ebenso nachgerüstet
  {
    const cols = (db.prepare("PRAGMA table_info(workshop_blocks)").all() as { name: string }[]).map((c) => c.name);
    if (cols.length && !cols.includes("submitted_version")) db.exec("ALTER TABLE workshop_blocks ADD COLUMN submitted_version INTEGER");
    // Zeitpunkt, bis zu dem die Autor:in die Meldungen zur Übung gesehen hat (neu = später eingegangen)
    if (cols.length && !cols.includes("reports_seen_at")) db.exec("ALTER TABLE workshop_blocks ADD COLUMN reports_seen_at TEXT");
    if (cols.length) {
      // „Meldungen gelesen“ je Person (nicht je Übung für alle); der alte Stand der Besitzer:in wird einmal übernommen
      db.exec(`CREATE TABLE IF NOT EXISTS workshop_report_seen (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        block_id TEXT NOT NULL REFERENCES workshop_blocks(id) ON DELETE CASCADE,
        seen_at TEXT NOT NULL,
        PRIMARY KEY (user_id, block_id))`);
      db.exec("INSERT OR IGNORE INTO workshop_report_seen (user_id, block_id, seen_at) SELECT owner_id, id, reports_seen_at FROM workshop_blocks WHERE owner_id IS NOT NULL AND reports_seen_at IS NOT NULL");
    }
  }
}

function migrateRoundKey(db: Db) {
  // Idempotenzschlüssel der Runde (POST /api/results): je Person höchstens einmal speichern; gespeicherte Antwort für Wiederholungen
  const cols = (db.prepare("PRAGMA table_info(results)").all() as { name: string }[]).map((c) => c.name);
  if (!cols.length) return;
  if (!cols.includes("round_key")) db.exec("ALTER TABLE results ADD COLUMN round_key TEXT");
  if (!cols.includes("response_json")) db.exec("ALTER TABLE results ADD COLUMN response_json TEXT");
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS results_round_key ON results(user_id, round_key) WHERE round_key IS NOT NULL");
}

function migrate(db: Db, target: number) {
  db.exec(`CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
  const current = Number(getMeta(db, "schema_version") ?? 0);
  if (current >= target) return;

  if (current < 1) db.exec(`
    CREATE TABLE IF NOT EXISTS users (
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
    CREATE INDEX IF NOT EXISTS users_account ON users(account);
    CREATE INDEX IF NOT EXISTS users_email_hash ON users(email_hash);

    CREATE TABLE IF NOT EXISTS classes (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      grade       INTEGER,
      source      TEXT NOT NULL CHECK (source IN ('iserv', 'manual', 'demo')),
      -- Schlüssel der IServ-Gruppe (UUID bzw. Accountname), nur bei source = 'iserv'
      iserv_key   TEXT UNIQUE,
      created_at  TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS memberships (
      class_id  TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role      TEXT NOT NULL CHECK (role IN ('teacher', 'student')),
      -- woher die Mitgliedschaft stammt; beim IServ-Login werden nur 'iserv'-Einträge abgeglichen
      source    TEXT NOT NULL CHECK (source IN ('iserv', 'manual', 'csv', 'demo')),
      created_at TEXT NOT NULL,
      PRIMARY KEY (class_id, user_id)
    );
    CREATE INDEX IF NOT EXISTS memberships_user ON memberships(user_id);

    CREATE TABLE IF NOT EXISTS sessions (
      -- SHA-256 der Session-ID; die ID selbst steht nur im Cookie
      id_hash     TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at  TEXT NOT NULL,
      expires_at  TEXT NOT NULL,
      renewed_at  TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);

    -- laufende IServ-Anmeldungen (state/nonce/PKCE), 10 Minuten gültig
    CREATE TABLE IF NOT EXISTS oidc_flows (
      id            TEXT PRIMARY KEY,
      state         TEXT NOT NULL,
      nonce         TEXT NOT NULL,
      code_verifier TEXT,
      created_at    TEXT NOT NULL
    );
  `);

  // Version 3: Buch → Kapitel → Abschnitt → Block. Zuweisungen und Ergebnisse beziehen sich jetzt auf Blöcke.
  // Alte Themen-Zuweisungen, Themen-Ergebnisse und Kompetenz-Stände (Version 1/2) werden verworfen –
  // Konten, Klassen, Mitgliedschaften (inkl. CSV-Importe) und Sitzungen bleiben erhalten.
  if (current < 3 && target >= 3) {
    transaction(db, () => {
      db.exec(`
        DROP TABLE IF EXISTS results;
        DROP TABLE IF EXISTS skill_states;
        DROP TABLE IF EXISTS assignments;

        CREATE TABLE assignments (
          id          TEXT PRIMARY KEY,
          class_id    TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
          block_id    TEXT NOT NULL,
          level       INTEGER NOT NULL CHECK (level BETWEEN 1 AND 3),
          count       INTEGER NOT NULL,
          due_date    TEXT,
          note        TEXT,
          created_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
          created_at  TEXT NOT NULL
        );
        CREATE INDEX assignments_class ON assignments(class_id);

        -- eine Zeile je Übungsrunde (Statistik und „Zuweisung erledigt“)
        CREATE TABLE results (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          block_id      TEXT NOT NULL,
          level         INTEGER NOT NULL CHECK (level BETWEEN 1 AND 3),
          assignment_id TEXT REFERENCES assignments(id) ON DELETE SET NULL,
          correct       INTEGER NOT NULL,
          total         INTEGER NOT NULL,
          score         INTEGER NOT NULL,
          created_at    TEXT NOT NULL
        );
        CREATE INDEX results_user ON results(user_id);
        CREATE INDEX results_assignment ON results(assignment_id);

        -- Stand je Kind und Block (Regeln: src/content/progress.ts)
        CREATE TABLE IF NOT EXISTS block_states (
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
          PRIMARY KEY (user_id, block_id)
        );
      `);
      // Demo-Daten beim nächsten Start neu erzeugen.
      db.prepare("DELETE FROM meta WHERE key IN ('demo_version', 'demo_seeded')").run();
    });
  }
  // Version 4: Aufgaben der Runde (items) und Lösungsprotokoll (log) je Runde speichern.
  if (current < 4 && target >= 4) {
    transaction(db, () => {
      db.exec(`
        ALTER TABLE results ADD COLUMN items_json TEXT;
        -- Protokoll aller Prüfungen (TaskLog[]), wird nach ATTEMPT_LOG_DAYS gelöscht
        ALTER TABLE results ADD COLUMN log_json TEXT;
        CREATE INDEX IF NOT EXISTS results_user_block ON results(user_id, block_id, created_at);
      `);
      db.prepare("DELETE FROM meta WHERE key IN ('demo_version', 'demo_seeded')").run();
    });
  }
  // Version 5: Übungsseiten von Lehrkräften (öffentlich übbar ohne Konto, es wird nichts gespeichert).
  if (current < 5 && target >= 5) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS practice_sheets (
          id          TEXT PRIMARY KEY,
          slug        TEXT NOT NULL UNIQUE,
          owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          -- { title, subtitle?, intro?, sections }
          data_json   TEXT NOT NULL,
          published   INTEGER NOT NULL DEFAULT 0,
          created_at  TEXT NOT NULL,
          updated_at  TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS practice_sheets_owner ON practice_sheets(owner_id);
      `);
      db.prepare("DELETE FROM meta WHERE key IN ('demo_version', 'demo_seeded')").run();
    });
  }
  // Version 6: Übungsblätter (konkrete Aufgaben) und Zuweisungen/Ergebnisse dazu. block_id wird dafür
  // NULL-fähig – SQLite kann NOT NULL nicht per ALTER entfernen, deshalb werden assignments und results nach dem
  // offiziellen Verfahren neu aufgebaut (Fremdschlüssel aus, kopieren, umbenennen, prüfen). Alle Zeilen und IDs
  // bleiben erhalten – die Datenbank läuft produktiv.
  if (current < 6 && target >= 6) migrateTo6(db);

  // Version 7: Datenzugriff je Klasse. IServ-Gruppen enthalten ALLE Lehrkräfte der Klasse – die Mitgliedschaft gibt
  // keinen Einblick mehr. Zugriff nur für den Owner (betreuende Lehrkraft) und ausdrückliche Freigaben.
  // Rein additiv: keine bestehenden Zeilen werden gelöscht.
  if (current < 7 && target >= 7) {
    transaction(db, () => {
      const hasOwner = (db.prepare("PRAGMA table_info(classes)").all() as { name: string }[]).some((c) => c.name === "owner_id");
      if (!hasOwner) db.exec("ALTER TABLE classes ADD COLUMN owner_id TEXT REFERENCES users(id) ON DELETE SET NULL");
      db.exec(`
        CREATE INDEX IF NOT EXISTS classes_owner ON classes(owner_id);
        CREATE TABLE IF NOT EXISTS class_shares (
          class_id    TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
          teacher_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          access      TEXT NOT NULL CHECK (access IN ('view', 'edit')),
          granted_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
          created_at  TEXT NOT NULL,
          PRIMARY KEY (class_id, teacher_id)
        );
        CREATE INDEX IF NOT EXISTS class_shares_teacher ON class_shares(teacher_id);

        -- Owner für bestehende Klassen: Ersteller der ältesten Zuweisung (sofern noch Lehrkraft) …
        UPDATE classes SET owner_id = (
          SELECT a.created_by FROM assignments a JOIN users u ON u.id = a.created_by AND u.role = 'teacher'
          WHERE a.class_id = classes.id ORDER BY a.created_at LIMIT 1
        ) WHERE owner_id IS NULL;
        -- … sonst bei manuell angelegten Klassen deren Ersteller (älteste manuelle Lehrkraft-Mitgliedschaft).
        UPDATE classes SET owner_id = (
          SELECT m.user_id FROM memberships m WHERE m.class_id = classes.id AND m.role = 'teacher' AND m.source = 'manual'
          ORDER BY m.created_at LIMIT 1
        ) WHERE owner_id IS NULL AND source = 'manual';
      `);
    });
  }

  // Version 8: Übungsseiten für Klassen freigeben (freiwilliges Üben, keine To-dos). sheet_id ist die ID einer
  // Lehrkraft-Seite ODER einer eingebauten Seite (src/content/sheets.ts) – deshalb ohne Fremdschlüssel; beim Löschen
  // einer Lehrkraft-Seite räumt sheets.ts die Zeilen selbst weg. Rein additiv.
  if (current < 8 && target >= 8) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS sheet_classes (
          sheet_id    TEXT NOT NULL,
          class_id    TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
          teacher_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at  TEXT NOT NULL,
          PRIMARY KEY (sheet_id, class_id)
        );
        CREATE INDEX IF NOT EXISTS sheet_classes_class ON sheet_classes(class_id);
      `);
      const hasSheet = (db.prepare("PRAGMA table_info(results)").all() as { name: string }[]).some((c) => c.name === "sheet_id");
      if (!hasSheet) db.exec("ALTER TABLE results ADD COLUMN sheet_id TEXT");
    });
  }

  // Version 9: Rückmeldungen „Ergibt keinen Sinn?“ aus dem Aufgaben-Player und Vorschläge für Aufgabentypen
  // (nur Admins lesen sie) sowie ausgeblendete Klassen je Lehrkraft. Rein additiv.
  // user_id/class_id werden beim Löschen der Person/Klasse NULL – die Meldung bleibt anonym erhalten.
  if (current < 9 && target >= 9) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS reports (
          id            TEXT PRIMARY KEY,
          created_at    TEXT NOT NULL,
          user_id       TEXT REFERENCES users(id) ON DELETE SET NULL,
          -- Rolle beim Melden; 'anonymous' = ohne Anmeldung (öffentliche Übungsseite/-blatt)
          role          TEXT NOT NULL CHECK (role IN ('teacher', 'student', 'anonymous')),
          -- erste Klasse des Kindes (nur Schüler:innen)
          class_id      TEXT REFERENCES classes(id) ON DELETE SET NULL,
          block_id      TEXT,
          level         INTEGER CHECK (level IS NULL OR level BETWEEN 1 AND 3),
          task_key      TEXT,
          step_index    INTEGER,
          -- 'report' = „Ergibt keinen Sinn?“ (alle), 'suggestion' = „Aufgabentyp vorschlagen“ (nur Lehrkräfte)
          kind          TEXT NOT NULL DEFAULT 'report' CHECK (kind IN ('report', 'suggestion')),
          -- bei Vorschlägen immer 'other'
          category      TEXT NOT NULL CHECK (category IN ('task', 'hint', 'feedback', 'solution', 'other')),
          comment       TEXT NOT NULL,
          -- Meldung: ReportContext, Vorschlag: SuggestionContext (src/shared/api-types.ts)
          context_json  TEXT,
          -- Meldung: neu/erledigt; Vorschlag: neu/geplant/umgesetzt/abgelehnt
          status        TEXT NOT NULL DEFAULT 'neu' CHECK (status IN ('neu', 'erledigt', 'geplant', 'umgesetzt', 'abgelehnt')),
          admin_note    TEXT,
          updated_at    TEXT
        );
        CREATE INDEX IF NOT EXISTS reports_status ON reports(kind, status, created_at);
        CREATE INDEX IF NOT EXISTS reports_user ON reports(user_id);

        -- Klassen, die eine Lehrkraft aus ihrer Liste ausgeblendet hat (IServ bringt alle Gruppen mit; löschen
        -- ginge nicht, weil der nächste Login sie zurückbrächte). Nur Anzeige, Rechte und Daten bleiben.
        CREATE TABLE IF NOT EXISTS class_hidden (
          teacher_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          class_id    TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
          created_at  TEXT NOT NULL,
          PRIMARY KEY (teacher_id, class_id)
        );
        CREATE INDEX IF NOT EXISTS class_hidden_class ON class_hidden(class_id);
      `);
    });
  }

  // Version 10: Übungen „zum Üben freigeben“ direkt je Klasse (ohne eigene Übungsseite). Eine Zeile je Klasse und
  // Block; die Kinder sehen sie unter „Zum Üben“ als Seite je Kapitel (server/releases.ts). Rein additiv.
  // teacher_id wird beim Löschen der Lehrkraft NULL – die Freigabe bleibt für die Klasse bestehen.
  if (current < 10 && target >= 10) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS class_releases (
          class_id    TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
          -- Block-ID aus dem Katalog (ohne Fremdschlüssel, wie assignments.block_id)
          block_id    TEXT NOT NULL,
          teacher_id  TEXT REFERENCES users(id) ON DELETE SET NULL,
          created_at  TEXT NOT NULL,
          PRIMARY KEY (class_id, block_id)
        );
      `);
    });
  }

  // Version 11: neues Verteil-Modell (WAS × WIE). Rein additiv:
  // - assignment_groups: EINE Hausaufgabe aus mehreren Übungen bzw. ein Trainingsplan als Hausaufgabe; die Teile sind
  //   gewöhnliche Zuweisungen (assignments.group_id), damit Ergebnisse, Rechte und „erledigt“ wie bisher funktionieren.
  // - worksheet_releases: Aufgabenserie (Übungsblatt) zum freiwilligen Üben freigeben (ohne To-do).
  if (current < 11 && target >= 11) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS assignment_groups (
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
          created_at  TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS assignment_groups_class ON assignment_groups(class_id);

        CREATE TABLE IF NOT EXISTS worksheet_releases (
          worksheet_id TEXT NOT NULL REFERENCES worksheets(id) ON DELETE CASCADE,
          class_id     TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
          teacher_id   TEXT REFERENCES users(id) ON DELETE SET NULL,
          created_at   TEXT NOT NULL,
          PRIMARY KEY (worksheet_id, class_id)
        );
        CREATE INDEX IF NOT EXISTS worksheet_releases_class ON worksheet_releases(class_id);
      `);
      const hasGroup = (db.prepare("PRAGMA table_info(assignments)").all() as { name: string }[]).some((c) => c.name === "group_id");
      if (!hasGroup) db.exec("ALTER TABLE assignments ADD COLUMN group_id TEXT REFERENCES assignment_groups(id) ON DELETE CASCADE");
      db.exec("CREATE INDEX IF NOT EXISTS assignments_group ON assignments(group_id)");
    });
  }

  // Version 12: Zugang über MCP (Claude Code u. a.). Rein additiv:
  // - user_roles: zusätzliche Rollen einer Lehrkraft, vom Admin vergeben (bisher nur 'mcp')
  // - mcp_tokens: Zugangsschlüssel je Lehrkraft, nur als SHA-256-Hash; widerrufen statt löschen (Anzeige „zuletzt benutzt“)
  // - mcp_audit: Protokoll der Werkzeugaufrufe (wer, welches Werkzeug, welche IDs, wann) – ohne Inhalte
  // - mcp_undo: kurze Rückgängig-Codes für Verteilungen über MCP (verweisen auf die IDs, die „Rückgängig“ braucht)
  if (current < 12 && target >= 12) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS user_roles (
          user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          role        TEXT NOT NULL CHECK (role IN ('mcp')),
          granted_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
          granted_at  TEXT NOT NULL,
          PRIMARY KEY (user_id, role)
        );

        CREATE TABLE IF NOT EXISTS mcp_tokens (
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
        CREATE INDEX IF NOT EXISTS mcp_tokens_user ON mcp_tokens(user_id);

        CREATE TABLE IF NOT EXISTS mcp_audit (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id     TEXT REFERENCES users(id) ON DELETE SET NULL,
          token_id    TEXT,
          tool        TEXT NOT NULL,
          -- nur IDs aus den Argumenten (Klassen, Serien, Pläne, Übungen), keine Texte
          ids_json    TEXT,
          ok          INTEGER NOT NULL,
          created_at  TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS mcp_audit_created ON mcp_audit(created_at);

        CREATE TABLE IF NOT EXISTS mcp_undo (
          code        TEXT PRIMARY KEY,
          user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          -- AssignUndo (src/shared/api-types.ts)
          undo_json   TEXT NOT NULL,
          created_at  TEXT NOT NULL
        );
      `);
    });
  }

  // Version 13: Einstellungen je Zuweisung (Teile eines Trainingsplans als Hausaufgabe). Rein additiv; NULL = wie
  // bisher (Anzahl vorgegeben, Kind wählt die Stufe, eine Übung). JSON: { countBy?: "child" | "min",
  // levelBy?: "fixed", mix?: string[] (gemischter Eintrag, block_id = erste Übung), entry?: [Abschnitt, Zeile] }.
  if (current < 13 && target >= 13) {
    transaction(db, () => {
      const hasOptions = (db.prepare("PRAGMA table_info(assignments)").all() as { name: string }[]).some((c) => c.name === "options_json");
      if (!hasOptions) db.exec("ALTER TABLE assignments ADD COLUMN options_json TEXT");
    });
  }

  // Version 14: Zeile eines freigegebenen Trainingsplans an der Runde (planEntryKey in src/shared/api-types.ts), damit
  // „geschafft“ je Zeile aus den gespeicherten Runden folgt (bisher nur auf dem Gerät gemerkt). Rein additiv; ältere
  // Runden ohne Schlüssel werden beim Lesen aus Übung/Serie abgeleitet (server/overview.ts).
  if (current < 14 && target >= 14) {
    transaction(db, () => {
      const hasEntry = (db.prepare("PRAGMA table_info(results)").all() as { name: string }[]).some((c) => c.name === "entry_key");
      if (!hasEntry) db.exec("ALTER TABLE results ADD COLUMN entry_key TEXT");
      db.exec("CREATE INDEX IF NOT EXISTS results_sheet ON results(sheet_id, user_id)");
    });
  }

  // Version 15: Unterrichtstage je Klasse, von einer Lehrkraft mit Bearbeitungsrecht eingestellt; gelten für alle
  // Lehrkräfte der Klasse. JSON-Liste der Wochentage 1 = Mo … 5 = Fr (src/shared/schedule.ts). Rein additiv; NULL =
  // noch nicht eingestellt (Termin-Vorschläge dann wie bisher nach Schultagen).
  if (current < 15 && target >= 15) {
    transaction(db, () => {
      const hasDays = (db.prepare("PRAGMA table_info(classes)").all() as { name: string }[]).some((c) => c.name === "lesson_days");
      if (!hasDays) db.exec("ALTER TABLE classes ADD COLUMN lesson_days TEXT");
    });
  }

  // Version 16: Rückmeldung für Kinder. Fehlerarten je Runde (mistakes_json: [{ code, tag, rule?, n, fixed }], ohne
  // Eingaben – bleibt auch bei ATTEMPT_LOG_DAYS=0, gelöscht nur mit der Runde) und Zeitpunkt der letzten neu gemeisterten
  // Stufe je Übung (mastered_at, für „Diese Woche: … gemeistert“). Rein additiv; ältere Runden haben NULL.
  if (current < 16 && target >= 16) {
    transaction(db, () => {
      const cols = (table: string) => (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name);
      if (!cols("results").includes("mistakes_json")) db.exec("ALTER TABLE results ADD COLUMN mistakes_json TEXT");
      if (!cols("block_states").includes("mastered_at")) db.exec("ALTER TABLE block_states ADD COLUMN mastered_at TEXT");
      db.exec("CREATE INDEX IF NOT EXISTS results_user_block ON results(user_id, block_id, created_at)");
    });
  }

  // Version 17: Jahrgang von Hand (grade_override). Der IServ-Abgleich schreibt weiter nur grade (aus dem Gruppennamen);
  // wirksam ist grade_override ?? grade (server/access.ts). Rein additiv; NULL = automatisch.
  if (current < 17 && target >= 17) {
    transaction(db, () => {
      const hasOverride = (db.prepare("PRAGMA table_info(classes)").all() as { name: string }[]).some((c) => c.name === "grade_override");
      if (!hasOverride) db.exec("ALTER TABLE classes ADD COLUMN grade_override INTEGER");
    });
  }

  // Version 18: Ordner je Lehrkraft (einstufig, gemeinsam für Aufgabenserien und Trainingspläne; server/folders.ts).
  // Rein additiv; folder_id NULL = „Ohne Ordner“. Ordner löschen → Inhalt wandert nach „Ohne Ordner“ (SET NULL).
  if (current < 18 && target >= 18) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS folders (
          id          TEXT PRIMARY KEY,
          owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          name        TEXT NOT NULL,
          created_at  TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS folders_owner ON folders(owner_id);
      `);
      const cols = (table: string) => (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name);
      if (!cols("worksheets").includes("folder_id")) db.exec("ALTER TABLE worksheets ADD COLUMN folder_id TEXT REFERENCES folders(id) ON DELETE SET NULL");
      if (!cols("practice_sheets").includes("folder_id")) db.exec("ALTER TABLE practice_sheets ADD COLUMN folder_id TEXT REFERENCES folders(id) ON DELETE SET NULL");
      db.exec("CREATE INDEX IF NOT EXISTS worksheets_folder ON worksheets(folder_id)");
      db.exec("CREATE INDEX IF NOT EXISTS practice_sheets_folder ON practice_sheets(folder_id)");
    });
  }

  // Version 19: Download-Protokoll für Exporte (CSV, PDF, Gesprächsbogen; server/export.ts). Es wird nur protokolliert,
  // DASS exportiert wurde, nicht der Inhalt; Aufbewahrung 365 Tage (purgeOldLogs). Rein additiv.
  if (current < 19 && target >= 19) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS export_log (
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
        CREATE INDEX IF NOT EXISTS export_log_teacher ON export_log(teacher_id, created_at);
        CREATE INDEX IF NOT EXISTS export_log_created ON export_log(created_at);
      `);
    });
  }

  // Version 20: Ordner in Ordnern (höchstens 3 Ebenen; Prüfung in server/folders.ts). Rein additiv; NULL = oberste Ebene.
  // Beim Löschen hängt server/folders.ts Unterordner und Inhalt vorher eine Ebene höher (CASCADE greift nur, wenn die
  // Lehrkraft selbst gelöscht wird).
  if (current < 20 && target >= 20) {
    transaction(db, () => {
      const hasParent = (db.prepare("PRAGMA table_info(folders)").all() as { name: string }[]).some((c) => c.name === "parent_id");
      if (!hasParent) db.exec("ALTER TABLE folders ADD COLUMN parent_id TEXT REFERENCES folders(id) ON DELETE CASCADE");
      db.exec("CREATE INDEX IF NOT EXISTS folders_parent ON folders(parent_id)");
    });
  }

  // Version 21: pausierte Runden (server/paused.ts) – je Kind und Quelle (Übung, Hausaufgabe, Plan-Zeile, Serie)
  // höchstens eine, mit dem vollständigen Zustand als JSON; zählt für keine Statistik. Verfällt nach 14 Tagen, als
  // Hausaufgabe erst mit der Hausaufgabe (assignment_id, CASCADE). Dazu „geschafft“ je Zeile öffentlicher Trainingspläne für angemeldete
  // Kinder (vorher nur im localStorage des Geräts). Rein additiv.
  if (current < 21 && target >= 21) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS paused_rounds (
          user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          -- block:<id> | hw:<assignmentId> | plan:<sheetId>:<entryKey> | series:<worksheetId>[:<sheetId>]
          source        TEXT NOT NULL,
          assignment_id TEXT REFERENCES assignments(id) ON DELETE CASCADE,
          href          TEXT NOT NULL,
          title         TEXT NOT NULL,
          -- Stelle (nur vorwärts): Aufgabe (0-basiert), Phase (0 Aufgabe, 1 fertig, 2 ähnliche, 3 ähnliche fertig),
          -- Fingerabdruck der Aufgabe, Schritt, Fehlversuche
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
        CREATE INDEX IF NOT EXISTS paused_rounds_updated ON paused_rounds(updated_at);
        CREATE INDEX IF NOT EXISTS paused_rounds_assignment ON paused_rounds(assignment_id);

        CREATE TABLE IF NOT EXISTS plan_done (
          user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          plan_key    TEXT NOT NULL,
          entry_key   TEXT NOT NULL,
          tasks       INTEGER NOT NULL,
          updated_at  TEXT NOT NULL,
          PRIMARY KEY (user_id, plan_key, entry_key)
        );
      `);
    });
  }

  // Version 22: Hausaufgabe an einzelne Kinder (Teilverteilung, server/audience.ts). audience 'class' = ganze Klasse wie
  // bisher, 'students' = nur die Kinder in homework_recipients (die noch Mitglied der Klasse sind). Teile einer Gruppe
  // übernehmen audience von der Gruppe, die Empfänger stehen nur an der Gruppe. Rein additiv.
  if (current < 22 && target >= 22) {
    transaction(db, () => {
      const cols = (table: string) => (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name);
      if (!cols("assignments").includes("audience")) {
        db.exec("ALTER TABLE assignments ADD COLUMN audience TEXT NOT NULL DEFAULT 'class' CHECK (audience IN ('class', 'students'))");
      }
      if (!cols("assignment_groups").includes("audience")) {
        db.exec("ALTER TABLE assignment_groups ADD COLUMN audience TEXT NOT NULL DEFAULT 'class' CHECK (audience IN ('class', 'students'))");
      }
      db.exec(`
        CREATE TABLE IF NOT EXISTS homework_recipients (
          -- Einzel-HA (auch Serie als HA)
          assignment_id TEXT REFERENCES assignments(id) ON DELETE CASCADE,
          -- Gruppe/Plan als HA (gilt für alle Teile)
          group_id      TEXT REFERENCES assignment_groups(id) ON DELETE CASCADE,
          user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          added_by      TEXT REFERENCES users(id) ON DELETE SET NULL,
          created_at    TEXT NOT NULL,
          CHECK ((assignment_id IS NULL) <> (group_id IS NULL))
        );
        CREATE UNIQUE INDEX IF NOT EXISTS hr_a ON homework_recipients(assignment_id, user_id) WHERE assignment_id IS NOT NULL;
        CREATE UNIQUE INDEX IF NOT EXISTS hr_g ON homework_recipients(group_id, user_id) WHERE group_id IS NOT NULL;
        CREATE INDEX IF NOT EXISTS hr_user ON homework_recipients(user_id);
      `);
    });
  }

  // Version 23: allgemeines Feedback (kind 'feedback', Kategorien 'bug'/'idea'/'other') in der Tabelle reports. Die
  // CHECK-Constraints erlauben das bisher nicht, deshalb Tabelle neu anlegen, Zeilen unverändert kopieren, Indizes neu.
  // Auf reports verweist keine andere Tabelle.
  if (current < 23 && target >= 23) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE reports_new (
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
          category      TEXT NOT NULL CHECK (category IN ('task', 'hint', 'feedback', 'solution', 'other', 'bug', 'idea')),
          comment       TEXT NOT NULL,
          -- Meldung: ReportContext, Vorschlag: SuggestionContext, Feedback: FeedbackContext (src/shared/api-types.ts)
          context_json  TEXT,
          status        TEXT NOT NULL DEFAULT 'neu' CHECK (status IN ('neu', 'erledigt', 'geplant', 'umgesetzt', 'abgelehnt')),
          admin_note    TEXT,
          updated_at    TEXT
        );
        INSERT INTO reports_new (id, created_at, user_id, role, class_id, block_id, level, task_key, step_index, kind, category, comment, context_json, status, admin_note, updated_at)
          SELECT id, created_at, user_id, role, class_id, block_id, level, task_key, step_index, kind, category, comment, context_json, status, admin_note, updated_at FROM reports;
        DROP TABLE reports;
        ALTER TABLE reports_new RENAME TO reports;
        CREATE INDEX IF NOT EXISTS reports_status ON reports(kind, status, created_at);
        CREATE INDEX IF NOT EXISTS reports_user ON reports(user_id);
      `);
    });
  }

  // Version 24: Einstieg für Schüler:innen (optionale Tour). Je Person höchstens eine Zeile; fehlt sie, wurde die Tour noch
  // nie angeboten. state: 'later' = später noch einmal anbieten, 'never' = nicht mehr fragen, 'done' = angesehen.
  if (current < 24 && target >= 24) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS onboarding_tour (
          user_id     TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          state       TEXT NOT NULL CHECK (state IN ('later', 'never', 'done')),
          updated_at  TEXT NOT NULL
        );
      `);
    });
  }

  // Version 25: persönliche Einstellungen (Anordnung des Tastenfelds). Je Person höchstens eine Zeile; fehlt sie,
  // gilt der Standard „block“ (Kompakt-Block). Additiv, gilt für Schüler:innen und Lehrkräfte.
  if (current < 25 && target >= 25) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS user_prefs (
          user_id     TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          pad_layout  TEXT CHECK (pad_layout IS NULL OR pad_layout IN ('block', 'layers', 'float')),
          updated_at  TEXT NOT NULL
        );
      `);
    });
  }

  // Version 26: (a) Zugriffsprotokoll: wenn der Admin eine fremde Klasse öffnet oder ändert (ohne Fremdschlüssel – die
  // Einträge überleben das Löschen von Klasse/Konto; Aufbewahrung 180 Tage). (b) Aufgaben-Meldungen: Status und
  // Notiz der Lehrkräfte (teacher_status/teacher_note) getrennt vom Status und der internen Notiz des Admins. Rein additiv.
  if (current < 26 && target >= 26) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS admin_access_log (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          created_at  TEXT NOT NULL,
          admin_id    TEXT NOT NULL,
          admin_name  TEXT NOT NULL,
          class_id    TEXT NOT NULL,
          class_name  TEXT NOT NULL,
          -- 'ansehen' (Lesen, höchstens einmal je 30 Minuten) | 'aendern' (Schreiben)
          action      TEXT NOT NULL CHECK (action IN ('ansehen', 'aendern')),
          -- Kurzangabe (Route), nie Inhalte
          detail      TEXT,
          via         TEXT NOT NULL DEFAULT 'app' CHECK (via IN ('app', 'mcp'))
        );
        CREATE INDEX IF NOT EXISTS admin_access_log_class ON admin_access_log(class_id, created_at);
        CREATE INDEX IF NOT EXISTS admin_access_log_time ON admin_access_log(created_at);
        ALTER TABLE reports ADD COLUMN teacher_status TEXT NOT NULL DEFAULT 'neu' CHECK (teacher_status IN ('neu', 'gesehen', 'erledigt'));
        ALTER TABLE reports ADD COLUMN teacher_note TEXT;
        ALTER TABLE reports ADD COLUMN teacher_note_by TEXT;
        ALTER TABLE reports ADD COLUMN teacher_note_at TEXT;
      `);
    });
  }

  // Version 27: Kursniveau (Jahrgang 12/13): level = aus dem IServ-Gruppennamen erkannt ('gA' | 'eA'), level_override = von
  // Hand; wirksam ist level_override ?? level (server/access.ts). Rein additiv; NULL = unbekannt/automatisch.
  if (current < 27 && target >= 27) {
    transaction(db, () => {
      const cols = (db.prepare("PRAGMA table_info(classes)").all() as { name: string }[]).map((c) => c.name);
      if (!cols.includes("level")) db.exec("ALTER TABLE classes ADD COLUMN level TEXT");
      if (!cols.includes("level_override")) db.exec("ALTER TABLE classes ADD COLUMN level_override TEXT");
    });
  }

  // Version 28: gesehene Lehrkräfte-Touren geräteübergreifend (JSON-Liste der Tour-Kennungen in user_prefs). Rein additiv.
  if (current < 28 && target >= 28) {
    transaction(db, () => {
      const cols = (db.prepare("PRAGMA table_info(user_prefs)").all() as { name: string }[]).map((c) => c.name);
      if (!cols.includes("tours_seen")) db.exec("ALTER TABLE user_prefs ADD COLUMN tours_seen TEXT");
    });
  }

  // Version 29: Zugriffsprotokoll des Admins entfällt (Entscheidung des Lehrers) – Tabelle samt Einträgen löschen.
  if (current < 29 && target >= 29) {
    transaction(db, () => {
      db.exec("DROP TABLE IF EXISTS admin_access_log");
    });
  }

  // Version 30: Rückmeldungen als Ticket – Antworten der Lehrkraft/des Admins und Rückantworten der meldenden Person
  // (report_messages), für die meldende Person sichtbarer Stand (reporter_status, getrennt von interner Notiz und internem
  // Status), „ungelesen“ (reporter_updated_at > reporter_seen_at) und „bitte noch einmal testen“ (retest_pending). Rein additiv.
  if (current < 30 && target >= 30) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS report_messages (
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
        CREATE INDEX IF NOT EXISTS report_messages_report ON report_messages(report_id, created_at);
      `);
      const cols = (db.prepare("PRAGMA table_info(reports)").all() as { name: string }[]).map((c) => c.name);
      if (!cols.includes("reporter_status")) db.exec("ALTER TABLE reports ADD COLUMN reporter_status TEXT NOT NULL DEFAULT 'neu' CHECK (reporter_status IN ('neu', 'in_bearbeitung', 'erledigt', 'nicht_geaendert'))");
      if (!cols.includes("reporter_updated_at")) db.exec("ALTER TABLE reports ADD COLUMN reporter_updated_at TEXT");
      if (!cols.includes("reporter_seen_at")) db.exec("ALTER TABLE reports ADD COLUMN reporter_seen_at TEXT");
      if (!cols.includes("retest_pending")) db.exec("ALTER TABLE reports ADD COLUMN retest_pending INTEGER NOT NULL DEFAULT 0");
      // bestehende, schon erledigte Rückmeldungen: Stand für die Person übernehmen (ohne „ungelesen“, ohne Retest)
      db.exec("UPDATE reports SET reporter_status = 'erledigt' WHERE status IN ('erledigt', 'umgesetzt') OR teacher_status = 'erledigt'");
      db.exec("UPDATE reports SET reporter_status = 'in_bearbeitung' WHERE reporter_status = 'neu' AND (status = 'geplant' OR teacher_status = 'gesehen')");
      db.exec("UPDATE reports SET reporter_status = 'nicht_geaendert' WHERE status = 'abgelehnt'");
    });
  }

  // Version 31: Fehler-Auswertung für Admins (server/fehler.ts) – je falsch beantworteter Lücke eine Zeile, ohne Personenbezug
  // in der Ausgabe; abgeleitet aus results.log_json (beim Speichern bzw. in Portionen nachgezogen, Stand in meta „input_errors_upto“) und mit dem
  // Protokoll gelöscht (ON DELETE CASCADE bzw. purgeOldLogs). Rein additiv.
  if (current < 31 && target >= 31) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS input_errors (
          result_id  INTEGER NOT NULL REFERENCES results(id) ON DELETE CASCADE,
          task_idx   INTEGER NOT NULL,
          step_idx   INTEGER NOT NULL,
          check_idx  INTEGER NOT NULL,
          gap_idx    INTEGER NOT NULL,
          block_id   TEXT NOT NULL,
          level      INTEGER NOT NULL,
          at         TEXT NOT NULL,
          -- normalisierte Eingabe (Gruppierung; wird nie roh ausgegeben)
          input_key  TEXT NOT NULL,
          -- Fehlerart (mistakeCode) oder '' (keine)
          code       TEXT NOT NULL DEFAULT '',
          -- 1 = gezielte Rückmeldung, 0 = nicht abgefangen (nur „Deine … stimmt noch nicht.“)
          caught     INTEGER NOT NULL
        );
        -- deckt die Gruppierung ab (ohne Sortieren, ohne Tabellenzugriff)
        CREATE INDEX IF NOT EXISTS input_errors_group ON input_errors(block_id, level, step_idx, gap_idx, input_key, code, caught, at);
        CREATE INDEX IF NOT EXISTS input_errors_result ON input_errors(result_id);
        CREATE INDEX IF NOT EXISTS input_errors_at ON input_errors(at);
      `);
    });
  }

  // Version 32: Prüfung der Aufgaben durch den Admin (server/reviews.ts) – je Übung × Stufe × Aspekt (Aufgabe & Darstellung,
  // Lösung & Prüfung, Tipps & Rückmeldungen) „ok“ oder „Problem“ mit Notiz, Fingerabdruck des Generators beim Prüfen
  // (geändert seit Prüfung), Textform einer Beispielaufgabe je Fingerabdruck (Vorher/Nachher) und ein Verlauf. Rein additiv.
  if (current < 32 && target >= 32) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS task_reviews (
          block_id     TEXT NOT NULL,
          level        INTEGER NOT NULL CHECK (level BETWEEN 1 AND 3),
          -- 'task' = Aufgabe & Darstellung, 'solution' = Lösung & Prüfung, 'hints' = Tipps & Rückmeldungen
          aspect       TEXT NOT NULL CHECK (aspect IN ('task', 'solution', 'hints')),
          status       TEXT NOT NULL CHECK (status IN ('ok', 'problem')),
          note         TEXT,
          -- Meldung (reports.id), die aus einem „Problem“ entstanden ist
          report_id    TEXT,
          reviewer_id  TEXT REFERENCES users(id) ON DELETE SET NULL,
          -- Fingerabdruck der erzeugten Aufgaben beim Prüfen (server/reviews.ts, reviewFingerprint)
          fingerprint  TEXT NOT NULL,
          created_at   TEXT NOT NULL,
          updated_at   TEXT NOT NULL,
          PRIMARY KEY (block_id, level, aspect)
        );
        -- Textform der ersten Beispielaufgabe je Fingerabdruck (Vorher/Nachher bei „geändert seit Prüfung“)
        CREATE TABLE IF NOT EXISTS task_review_samples (
          block_id     TEXT NOT NULL,
          level        INTEGER NOT NULL,
          fingerprint  TEXT NOT NULL,
          sample_text  TEXT NOT NULL,
          created_at   TEXT NOT NULL,
          PRIMARY KEY (block_id, level, fingerprint)
        );
        -- Verlauf: jede Änderung (auch Zurücksetzen, status 'cleared')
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
      `);
    });
  }

  // Version 33: neue Meldungs-Kategorie „Eingabe“ ('input': Probleme beim Antworten). Der CHECK-Constraint von reports.category
  // erlaubt sie nicht, deshalb Tabelle neu anlegen (CREATE-Anweisung aus sqlite_master, damit alle später per ALTER
  // ergänzten Spalten erhalten bleiben), Zeilen kopieren, Indizes/Trigger neu. Auf reports verweist report_messages
  // (ON DELETE CASCADE): Fremdschlüssel dafür ausschalten, sonst würde DROP TABLE die Nachrichten mitlöschen.
  if (current < 33 && target >= 33) {
    db.exec("PRAGMA foreign_keys = OFF");
    try {
      transaction(db, () => {
        const table = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'reports'").get() as { sql: string } | undefined;
        if (!table) throw new Error("Migration 33: Tabelle reports fehlt.");
        const oldList = "'task', 'hint', 'feedback', 'solution', 'other', 'bug', 'idea'";
        if (!table.sql.includes(oldList)) throw new Error("Migration 33: CHECK für reports.category nicht gefunden. Abgebrochen, nichts geändert.");
        const create = table.sql.replace(oldList, "'task', 'input', 'hint', 'feedback', 'solution', 'other', 'bug', 'idea'").replace(/^CREATE TABLE\s+(?:"reports"|reports\b)/, "CREATE TABLE reports_new");
        if (!create.startsWith("CREATE TABLE reports_new")) throw new Error("Migration 33: CREATE-Anweisung von reports nicht erkannt.");
        const extras = db.prepare("SELECT sql FROM sqlite_master WHERE tbl_name = 'reports' AND type IN ('index', 'trigger') AND sql IS NOT NULL").all() as { sql: string }[];
        const before = (db.prepare("SELECT COUNT(*) AS n FROM reports").get() as { n: number }).n;
        db.exec(create);
        db.exec("INSERT INTO reports_new SELECT * FROM reports");
        db.exec("DROP TABLE reports");
        db.exec("ALTER TABLE reports_new RENAME TO reports");
        for (const extra of extras) db.exec(extra.sql);
        const after = (db.prepare("SELECT COUNT(*) AS n FROM reports").get() as { n: number }).n;
        if (after !== before) throw new Error(`Migration 33: ${before} Meldungen vor, ${after} nach dem Kopieren. Abgebrochen.`);
        const broken = db.prepare("PRAGMA foreign_key_check").all();
        if (broken.length) throw new Error(`Migration 33: ${broken.length} verletzte Fremdschlüssel. Abgebrochen, nichts geändert.`);
      });
    } finally {
      db.exec("PRAGMA foreign_keys = ON");
    }
  }

  // Version 34: Rechte je Lehrkraft (vom Admin vergeben, erweiterbar). Rein additiv. Erstes Recht: 'review' („Aufgaben
  // prüfen“: Reiter „Prüfung“ in der Verwaltung). Der Rechtename wird im Code geprüft (server/rights.ts), damit weitere
  // Rechte ohne Tabellenumbau dazukommen können. Entzug löscht nur die Zeile; bereits gesetzte Prüf-Haken bleiben.
  if (current < 34 && target >= 34) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS teacher_rights (
          user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          right_key   TEXT NOT NULL,
          granted_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
          granted_at  TEXT NOT NULL,
          PRIMARY KEY (user_id, right_key)
        );
      `);
    });
  }

  // Version 35: Aufgaben-Werkstatt (src/content/workshop/FORMAT.md). Rein additiv.
  // - workshop_blocks: eine Werkstatt-Übung (ID = Block-ID, stabil; replaces = 1, wenn sie eine eingebaute Übung gleicher ID
  //   ersetzt). status: draft → submitted → published (archived = zurückgezogen). published_version = die Version, die live ist.
  // - workshop_versions: jede gespeicherte Fassung (nie überschreiben), template = JSON der Vorlage, test_ok = letzter Prüflauf.
  // - workshop_comments: Rückmeldungen zwischen Autor:in und Moderation.
  // - workshop_sections: neue Abschnitte (Themen-Moderation), hinter einem bestehenden Abschnitt eines Kapitels.
  // - workshop_images: Abbildungen (hochgeladen oder per KI erzeugt), als BLOB.
  // - app_settings: Einstellungen des Admins (KI-Schlüssel verschlüsselt, Modelle, Monatslimits).
  // - ai_usage: Verbrauch je Person und Monat (Tokens, Bilder); ai_user_limits: abweichende Monatslimits je Person.
  if (current < 35 && target >= 35) {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS workshop_blocks (
          id                TEXT PRIMARY KEY,
          owner_id          TEXT REFERENCES users(id) ON DELETE SET NULL,
          title             TEXT NOT NULL,
          section_id        TEXT,
          replaces          INTEGER NOT NULL DEFAULT 0,
          status            TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'published', 'archived')),
          published_version INTEGER,
          published_at      TEXT,
          published_by      TEXT REFERENCES users(id) ON DELETE SET NULL,
          created_at        TEXT NOT NULL,
          updated_at        TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS workshop_versions (
          block_id    TEXT NOT NULL REFERENCES workshop_blocks(id) ON DELETE CASCADE,
          version     INTEGER NOT NULL,
          template    TEXT NOT NULL,
          author_id   TEXT REFERENCES users(id) ON DELETE SET NULL,
          note        TEXT,
          test_ok     INTEGER,
          created_at  TEXT NOT NULL,
          PRIMARY KEY (block_id, version)
        );
        CREATE TABLE IF NOT EXISTS workshop_comments (
          id          TEXT PRIMARY KEY,
          block_id    TEXT NOT NULL REFERENCES workshop_blocks(id) ON DELETE CASCADE,
          author_id   TEXT REFERENCES users(id) ON DELETE SET NULL,
          text        TEXT NOT NULL,
          created_at  TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS workshop_comments_block ON workshop_comments(block_id, created_at);
        CREATE TABLE IF NOT EXISTS workshop_sections (
          id          TEXT PRIMARY KEY,
          chapter_id  TEXT NOT NULL,
          after_id    TEXT,
          title       TEXT NOT NULL,
          created_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
          created_at  TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS workshop_images (
          id          TEXT PRIMARY KEY,
          owner_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
          block_id    TEXT,
          mime        TEXT NOT NULL,
          bytes       INTEGER NOT NULL,
          data        BLOB NOT NULL,
          prompt      TEXT,
          created_at  TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS app_settings (
          key         TEXT PRIMARY KEY,
          value       TEXT NOT NULL,
          updated_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
          updated_at  TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS ai_usage (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id     TEXT REFERENCES users(id) ON DELETE SET NULL,
          month       TEXT NOT NULL,
          kind        TEXT NOT NULL CHECK (kind IN ('chat', 'image')),
          provider    TEXT NOT NULL,
          tokens      INTEGER NOT NULL DEFAULT 0,
          images      INTEGER NOT NULL DEFAULT 0,
          created_at  TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS ai_usage_user_month ON ai_usage(user_id, month);
        CREATE TABLE IF NOT EXISTS ai_user_limits (
          user_id       TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          chat_tokens   INTEGER,
          images        INTEGER,
          updated_at    TEXT NOT NULL
        );
      `);
    });
  }

  // Version 36: Textkorrekturen eingebauter Übungen (server/textfix.ts, src/content/textfix.ts). Rein additiv.
  if (current < 36 && target >= 36) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS builtin_text_fixes (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        block_id    TEXT NOT NULL,
        -- nur diese Stufe; NULL = alle Stufen
        level       INTEGER CHECK (level IS NULL OR level IN (1, 2, 3)),
        find        TEXT NOT NULL,
        replace     TEXT NOT NULL,
        created_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
        created_at  TEXT NOT NULL,
        updated_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
        updated_at  TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS builtin_text_fixes_block ON builtin_text_fixes(block_id);
    `);
  }

  // Version 37: Loben-Karten (server/praise.ts) – Lehrkraft schickt einem Kind ein Lob, das Kind sieht es beim nächsten
  // Öffnen. Rein additiv.
  if (current < 37 && target >= 37) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS praise_cards (
        id          TEXT PRIMARY KEY,
        class_id    TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
        student_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        teacher_id  TEXT REFERENCES users(id) ON DELETE SET NULL,
        -- Anlässe (Übungen, die sicher/besser geworden sind): [{blockId, title, kind}]
        reasons_json TEXT NOT NULL DEFAULT '[]',
        message     TEXT,
        motif       TEXT NOT NULL DEFAULT 'sonne',
        created_at  TEXT NOT NULL,
        seen_at     TEXT
      );
      CREATE INDEX IF NOT EXISTS praise_cards_student ON praise_cards(student_id, created_at);
      CREATE INDEX IF NOT EXISTS praise_cards_class ON praise_cards(class_id, created_at);
    `);
  }

  // Version 38: Loben-Karten „geöffnet“ und „Danke“ (opened_at, thanked_at). Alte, schon gesehene Karten gelten als geöffnet.
  if (current < 38 && target >= 38) {
    const cols = (db.prepare("PRAGMA table_info(praise_cards)").all() as { name: string }[]).map((c) => c.name);
    if (!cols.includes("opened_at")) db.exec("ALTER TABLE praise_cards ADD COLUMN opened_at TEXT");
    if (!cols.includes("thanked_at")) db.exec("ALTER TABLE praise_cards ADD COLUMN thanked_at TEXT");
    db.exec("UPDATE praise_cards SET opened_at = seen_at WHERE opened_at IS NULL AND seen_at IS NOT NULL");
  }

  // Version 39: Erinnerungen an Hausaufgaben (server/reminders.ts) – Lehrkraft erinnert ein Kind, das Kind sieht es auf der
  // Startseite. assignment_id ohne Fremdschlüssel (Einzel-Zuweisung oder Gruppe). Rein additiv.
  if (current < 39 && target >= 39) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS homework_reminders (
        id            TEXT PRIMARY KEY,
        class_id      TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
        assignment_id TEXT NOT NULL,
        student_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        teacher_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
        created_at    TEXT NOT NULL,
        seen_at       TEXT
      );
      CREATE INDEX IF NOT EXISTS homework_reminders_student ON homework_reminders(student_id, seen_at);
      CREATE INDEX IF NOT EXISTS homework_reminders_assignment ON homework_reminders(assignment_id, student_id, created_at);
    `);
  }

  // Version 40: Schulferien in der Datenbank (server/ferien.ts) – Admins aktualisieren sie von openholidaysapi.org.
  // Startbestand: die eingebauten Ferien Niedersachsens (source 'builtin'). Rein additiv.
  if (current < 40 && target >= 40) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS school_holidays (
        id         TEXT PRIMARY KEY,
        state      TEXT NOT NULL DEFAULT 'NI',
        from_date  TEXT NOT NULL,
        to_date    TEXT NOT NULL,
        name       TEXT NOT NULL,
        source     TEXT NOT NULL DEFAULT 'builtin',
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS school_holidays_dates ON school_holidays(state, from_date);
    `);
    const now = new Date().toISOString();
    const insert = db.prepare("INSERT OR IGNORE INTO school_holidays (id, state, from_date, to_date, name, source, updated_at) VALUES (?, 'NI', ?, ?, ?, 'builtin', ?)");
    for (const [from, to, name] of FERIEN_BUILTIN) insert.run(`builtin-NI-${from}`, from, to, name, now);
  }

  // Version 41: aus der Klasse genommene Kinder (Lehrkraft „Aus der Klasse nehmen“). Die Anmeldung über IServ holt sie nicht
  // zurück, solange der Eintrag besteht; „Wieder aufnehmen“ löscht ihn. Die Daten des Kindes bleiben am Konto. Rein additiv.
  if (current < 41 && target >= 41) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS class_removals (
        class_id   TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
        user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        removed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        removed_at TEXT NOT NULL,
        PRIMARY KEY (class_id, user_id)
      );
    `);
  }

  // Version 42: Lob-Vorlagen je Lehrkraft (privat; mehrere Sätze je Grund, Platzhalter wie {name}) und welche Vorlagen auf einer
  // Karte benutzt wurden (für den Wechsel der Sätze je Kind). Rein additiv.
  if (current < 42 && target >= 42) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS praise_templates (
        id         TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        ground     TEXT NOT NULL,
        text       TEXT NOT NULL,
        sort       INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS praise_templates_teacher ON praise_templates(teacher_id, ground, sort);
    `);
    const cols = (db.prepare("PRAGMA table_info(praise_cards)").all() as { name: string }[]).map((c) => c.name);
    if (!cols.includes("templates_json")) db.exec("ALTER TABLE praise_cards ADD COLUMN templates_json TEXT");
  }

  // Version 43: KI-Freitext („Nenne ein Gerät“, server/ki-routen.ts). ki_verdicts: Wissensbasis OHNE Nutzer (ein Urteil je
  // normalisiertem Text und Frage; v/v_text = aktuelles Urteil, status offen/bestaetigt/korrigiert, decided_by = Lehrkraft);
  // ki_answers: Antworten einzelner Kinder, die offen oder von der KI beurteilt waren (mit dem Ergebnis gelöscht);
  // ki_calls: echte Modellaufrufe (für Limits und Zähler); kid_notices: Mitteilungen an Kinder; ki_class_pause: „KI-Freitext
  // heute aus“ je Klasse und Tag. Rein additiv.
  if (current < 43 && target >= 43) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS ki_verdicts (
        id           TEXT PRIMARY KEY,
        text_norm    TEXT NOT NULL,
        text_raw     TEXT NOT NULL,
        frage_key    TEXT NOT NULL,
        frage_json   TEXT NOT NULL,
        kennung      TEXT,
        einordnung_json TEXT,
        sicher       INTEGER NOT NULL DEFAULT 0,
        sicherheit   REAL,
        quelle       TEXT NOT NULL DEFAULT 'ki',
        modell       TEXT,
        v            TEXT NOT NULL DEFAULT 'offen',
        v_text       TEXT,
        status       TEXT NOT NULL DEFAULT 'offen',
        decided_by   TEXT REFERENCES users(id) ON DELETE SET NULL,
        decided_at   TEXT,
        created_at   TEXT NOT NULL,
        UNIQUE (text_norm, frage_key)
      );
      CREATE INDEX IF NOT EXISTS ki_verdicts_status ON ki_verdicts(status, created_at);
      CREATE TABLE IF NOT EXISTS ki_answers (
        id          TEXT PRIMARY KEY,
        user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        result_id   INTEGER NOT NULL REFERENCES results(id) ON DELETE CASCADE,
        task_no     INTEGER NOT NULL DEFAULT 0,
        gap_no      INTEGER NOT NULL DEFAULT 0,
        text        TEXT NOT NULL,
        verdict_id  TEXT NOT NULL REFERENCES ki_verdicts(id) ON DELETE CASCADE,
        v           TEXT NOT NULL,
        src         TEXT NOT NULL,
        notified_v  TEXT,
        created_at  TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS ki_answers_verdict ON ki_answers(verdict_id);
      CREATE INDEX IF NOT EXISTS ki_answers_user ON ki_answers(user_id, created_at);
      CREATE INDEX IF NOT EXISTS ki_answers_result ON ki_answers(result_id);
      CREATE TABLE IF NOT EXISTS ki_calls (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        day        TEXT NOT NULL,
        source     TEXT NOT NULL,
        ms         INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS ki_calls_day ON ki_calls(day);
      CREATE INDEX IF NOT EXISTS ki_calls_user_day ON ki_calls(user_id, day);
      CREATE TABLE IF NOT EXISTS kid_notices (
        id         TEXT PRIMARY KEY,
        user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        kind       TEXT NOT NULL DEFAULT 'ki',
        ref        TEXT,
        text       TEXT NOT NULL,
        created_at TEXT NOT NULL,
        seen_at    TEXT
      );
      CREATE INDEX IF NOT EXISTS kid_notices_user ON kid_notices(user_id, seen_at, created_at);
      CREATE TABLE IF NOT EXISTS ki_class_pause (
        class_id   TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
        day        TEXT NOT NULL,
        set_by     TEXT REFERENCES users(id) ON DELETE SET NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (class_id, day)
      );
    `);
  }

  // Version 44: Kurse (Simulations-Kurse, Fortschritt auf dem Server): Entwürfe, Abgaben, Fortschritt, Freigaben und Hausaufgaben
  // je Level (Tabellen des Pakets @schule/kurse, server/course-schema.ts). Rein additiv.
  if (current < 44 && target >= 44) {
    db.exec(courseSchemaSql);
  }

  // Version 45: Challenges (Teams in der Klasse) und Klasse gegen Klasse (Kern: packages/kern/server/challenge, Tabellen wie in
  // Merici Schema 44/45; packages/kern/docs/CHALLENGES.md). Rein additiv.
  if (current < 45 && target >= 45) {
    db.exec(challengeSchemaSql);
    db.exec(duelSchemaSql);
  }

  // Version 46: Urteil des Meldungs-Baukastens (reports.verdict, ids wie REPORT_VERDICT_IDS im Kern: packages/kern/src/shared/reports.ts).
  // Nullable: ältere Meldungen und „Etwas anderes“ haben keins; comment bleibt NOT NULL (mit Urteil darf er leer sein). Rein additiv.
  if (current < 46 && target >= 46) {
    const cols = (db.prepare("PRAGMA table_info(reports)").all() as { name: string }[]).map((c) => c.name);
    if (!cols.includes("verdict")) db.exec("ALTER TABLE reports ADD COLUMN verdict TEXT CHECK (verdict IS NULL OR verdict IN ('unklar', 'angabe_fehlt', 'falsch', 'nicht_angenommen', 'nicht_eingebbar', 'hilft_nicht', 'verraet_zu_viel', 'passt_nicht', 'schritt_fehlt'))");
  }

  // Version 47: lokales Admin-Konto (packages/kern/server/local-admin.ts): users.origin bekommt 'local', user_roles.role 'admin'.
  // SQLite kann CHECK nicht ändern: beide Tabellen werden einmal neu angelegt (Fremdschlüssel aus, danach foreign_key_check,
  // Zeilenzahl gleich; Ablauf in packages/kern/server/local-admin-schema.ts).
  if (current < 47 && target >= 47) migrateUsersForLocalAdmin(db, "Migration 47");

  // Version 48: Einladungen (packages/kern/server/invitations.ts; Tabelle: invitationSchemaSql im Kern). Rein additiv.
  if (current < 48 && target >= 48) db.exec(invitationSchemaSql);

  setMeta(db, "schema_version", String(Math.min(target, SCHEMA_VERSION)));
}

function migrateTo6(db: Db) {
  db.exec("PRAGMA foreign_keys = OFF");
  try {
    transaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS worksheets (
          id          TEXT PRIMARY KEY,
          owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          title       TEXT NOT NULL,
          -- öffentliche Adresse #/blatt/<slug>; NULL = nicht öffentlich
          slug        TEXT UNIQUE,
          published   INTEGER NOT NULL DEFAULT 0,
          -- { intro?, mode, items: [{ blockId, level, task }] }
          data_json   TEXT NOT NULL,
          created_at  TEXT NOT NULL,
          updated_at  TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS worksheets_owner ON worksheets(owner_id);

        CREATE TABLE assignments_v6 (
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
          CHECK ((kind = 'block' AND block_id IS NOT NULL) OR (kind = 'worksheet' AND worksheet_id IS NOT NULL))
        );
        INSERT INTO assignments_v6 (id, class_id, kind, block_id, worksheet_id, level, count, due_date, note, created_by, created_at)
          SELECT id, class_id, 'block', block_id, NULL, level, count, due_date, note, created_by, created_at FROM assignments;
        DROP TABLE assignments;
        ALTER TABLE assignments_v6 RENAME TO assignments;
        CREATE INDEX assignments_class ON assignments(class_id);
        CREATE INDEX assignments_worksheet ON assignments(worksheet_id);

        CREATE TABLE results_v6 (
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
          log_json      TEXT
        );
        INSERT INTO results_v6 (id, user_id, kind, block_id, worksheet_id, title, level, assignment_id, correct, total, score, created_at, items_json, log_json)
          SELECT id, user_id, 'block', block_id, NULL, NULL, level, assignment_id, correct, total, score, created_at, items_json, log_json FROM results;
        DROP TABLE results;
        ALTER TABLE results_v6 RENAME TO results;
        CREATE INDEX results_user ON results(user_id);
        CREATE INDEX results_assignment ON results(assignment_id);
        CREATE INDEX results_user_block ON results(user_id, block_id, created_at);
        CREATE INDEX results_created ON results(created_at);
      `);
      const broken = db.prepare("PRAGMA foreign_key_check").all();
      if (broken.length) throw new Error(`Migration 6: ${broken.length} verletzte Fremdschlüssel. Abgebrochen, nichts geändert.`);
    });
  } finally {
    db.exec("PRAGMA foreign_keys = ON");
  }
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
  /** Unterrichtstage als JSON (Schema 15), NULL = nicht eingestellt */
  lesson_days?: string | null;
  /** „Kapitel im Blick“ fest gewählt (kern/server/class-focus.ts, nachgerüstet), NULL = automatisch */
  focus_chapter?: string | null;
  /** „Frei üben“ je Klasse (kern/server/class-free-practice.ts, nachgerüstet), NULL = alle Jahrgänge */
  free_practice?: string | null;
  /** Jahrgang von Hand (Schema 17), NULL = automatisch aus grade */
  grade_override?: number | null;
  /** Kursniveau aus dem IServ-Gruppennamen (Schema 27): 'gA' | 'eA', NULL = unbekannt */
  level?: "gA" | "eA" | null;
  /** Kursniveau von Hand (Schema 27), NULL = automatisch */
  level_override?: "gA" | "eA" | null;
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
  /** Teil einer Hausaufgabe aus mehreren Übungen (Schema 11) */
  group_id?: string | null;
  /** Einstellungen des Teils (Schema 13), siehe groups.ts PartOptions */
  options_json?: string | null;
  /** Empfänger (Schema 22): 'class' = ganze Klasse, 'students' = nur homework_recipients */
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
  /** Zeile eines freigegebenen Plans (Schema 14) */
  entry_key?: string | null;
  /** Fehlerarten der Runde als JSON (Schema 16) */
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
  /** Urteil des Baukastens (Schema 46); null bei älteren Meldungen und bei „other“ */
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
  // Fehler-Auswertung (input_errors) folgt den Protokollen
  if ((db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'input_errors'").get())) {
    // (von input_errors aus prüfen, nicht über alle Runden: „IN (SELECT … FROM results)“ las bei jeder Ausführung die ganze Tabelle,
    // in der Lastmessung 4 s am Stück im Haupt-Thread, stündlich)
    db.prepare("DELETE FROM input_errors WHERE NOT EXISTS (SELECT 1 FROM results r WHERE r.id = input_errors.result_id AND r.log_json IS NOT NULL)").run();
  }
  // KI-Antworten einzelner Kinder folgen dem Protokoll (die Wissensbasis ki_verdicts hat keinen Nutzer und bleibt)
  if ((db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'ki_answers'").get())) {
    db.prepare("DELETE FROM ki_answers WHERE result_id IN (SELECT id FROM results WHERE log_json IS NULL)").run();
    db.prepare("DELETE FROM ki_calls WHERE created_at < ?").run(new Date(Date.now() - 400 * 24 * 60 * 60 * 1000).toISOString());
    db.prepare("DELETE FROM ki_class_pause WHERE day < ?").run(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
  }
  // Zustand einer Runde vor einer Satz-Korrektur (enthält das Protokoll) folgt dem Protokoll
  if ((db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'ki_ergebnis_vorher'").get())) {
    db.prepare("DELETE FROM ki_ergebnis_vorher WHERE result_id IN (SELECT id FROM results WHERE log_json IS NULL)").run();
  }
  if ((db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'export_log'").get())) {
    db.prepare("DELETE FROM export_log WHERE created_at < ?").run(new Date(Date.now() - STATS_DAYS * 24 * 60 * 60 * 1000).toISOString());
  }
  return Number(result.changes);
}

/** Aufbewahrung für Kurzstatistik je Runde und Download-Protokoll (KONZEPT 7) */
export const STATS_DAYS = 365;
