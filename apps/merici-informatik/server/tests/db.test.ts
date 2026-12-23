// Schema-Stand der Datenbank: frische Datenbank = Version 7, erneutes Öffnen ändert nichts, zu neue Datenbank wird abgelehnt.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { get, getMeta, migrate, openDatabase, run, SCHEMA_VERSION, setMeta, all } from "../db.ts";

test("frische Datenbank steht auf Schema 9 und enthält die Tabellen der Plattform", () => {
  const db = openDatabase(":memory:");
  assert.equal(SCHEMA_VERSION, 10);
  assert.equal(getMeta(db, "schema_version"), String(SCHEMA_VERSION));
  const tables = new Set(all<{ name: string }>(db, "SELECT name FROM sqlite_master WHERE type = 'table'").map((row) => row.name));
  for (const name of ["users", "classes", "memberships", "local_logins", "auth_audit", "assignments", "results", "input_errors", "block_states", "user_roles", "paused_rounds", "school_holidays", "mcp_tokens", "course_drafts", "course_attempts", "course_progress", "course_world_rounds", "course_releases", "course_homework", "course_homework_recipients", "challenges", "challenge_teams", "challenge_members", "class_challenge_prefs", "duels", "duel_classes", "teacher_rights", "task_reviews", "task_review_samples", "task_review_log"]) {
    assert.ok(tables.has(name), name);
  }
  // gestrichene Funktionen haben keine Tabellen mehr
  for (const name of ["workshop_blocks", "ai_usage", "builtin_text_fixes"]) {
    assert.ok(!tables.has(name), name);
  }
  const classCols = all<{ name: string }>(db, "PRAGMA table_info(classes)").map((c) => c.name);
  assert.ok(classCols.includes("grade") && classCols.includes("grade_override"));
  assert.ok(!classCols.includes("level") && !classCols.includes("level_override"));
  assert.ok(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM school_holidays")!.n > 0);
});

test("migrate auf einer Datenbank im neuesten Stand ändert nichts; erneutes Öffnen behält die Daten", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-informatik-db-"));
  const file = path.join(dir, "db.sqlite");
  let db = openDatabase(file);
  run(db, "INSERT INTO users (id, name, role, origin, created_at) VALUES ('u1', 'Test', 'teacher', 'demo', '2026-01-01T00:00:00Z')");
  migrate(db, SCHEMA_VERSION);
  assert.equal(getMeta(db, "schema_version"), String(SCHEMA_VERSION));
  db.close();
  db = openDatabase(file);
  assert.equal(get<{ name: string }>(db, "SELECT name FROM users WHERE id = 'u1'")?.name, "Test");
  assert.equal(getMeta(db, "schema_version"), String(SCHEMA_VERSION));
  db.close();
});

test("Datenbank mit neuerem Schema als der Code wird nicht geöffnet (klarer Fehler)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-informatik-db-"));
  const file = path.join(dir, "db.sqlite");
  const db = openDatabase(file);
  setMeta(db, "schema_version", String(SCHEMA_VERSION + 1));
  db.close();
  assert.throws(() => openDatabase(file), new RegExp(`Schema ${SCHEMA_VERSION + 1}`));
});

test("Migration 1 → 2 ergänzt die Kurs-Tabellen und behält die Daten", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-informatik-db-"));
  const file = path.join(dir, "db.sqlite");
  let db = openDatabase(file, { targetVersion: 1 });
  assert.equal(getMeta(db, "schema_version"), "1");
  assert.equal(all(db, "SELECT name FROM sqlite_master WHERE name = 'course_progress'").length, 0);
  run(db, "INSERT INTO users (id, name, role, origin, created_at) VALUES ('u1', 'Test', 'student', 'demo', '2026-01-01T00:00:00Z')");
  db.close();
  db = openDatabase(file);
  assert.equal(getMeta(db, "schema_version"), String(SCHEMA_VERSION));
  assert.equal(get<{ name: string }>(db, "SELECT name FROM users WHERE id = 'u1'")?.name, "Test");
  assert.equal(all(db, "SELECT name FROM sqlite_master WHERE name = 'course_progress'").length, 1);
  assert.equal(all(db, "SELECT name FROM sqlite_master WHERE name = 'course_homework'").length, 1);
  db.close();
});

test("Schema 5: reports.verdict (Urteil des Baukastens) ist nullable und geprüft; alte Meldungen bleiben unverändert", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-informatik-verdict-"));
  const file = path.join(dir, "db.sqlite");
  let db = openDatabase(file, { targetVersion: 4 });
  assert.ok(!all<{ name: string }>(db, "PRAGMA table_info(reports)").some((c) => c.name === "verdict"));
  run(db, "INSERT INTO reports (id, created_at, role, kind, category, comment) VALUES ('alt', '2026-01-01T10:00:00.000Z', 'teacher', 'report', 'hint', 'Tipp passt nicht')");
  db.close();
  db = openDatabase(file);
  assert.equal(getMeta(db, "schema_version"), String(SCHEMA_VERSION));
  const old = get<{ comment: string; verdict: string | null }>(db, "SELECT * FROM reports WHERE id = 'alt'")!;
  assert.deepEqual([old.comment, old.verdict], ["Tipp passt nicht", null]);
  run(db, "INSERT INTO reports (id, created_at, role, kind, category, verdict, comment) VALUES ('neu', 'now', 'student', 'report', 'hint', 'hilft_nicht', '')");
  assert.equal(get<{ verdict: string }>(db, "SELECT verdict FROM reports WHERE id = 'neu'")?.verdict, "hilft_nicht");
  assert.throws(() => run(db, "INSERT INTO reports (id, created_at, role, kind, category, verdict, comment) VALUES ('bad', 'now', 'student', 'report', 'hint', 'unsinn', '')"), /CHECK/);
  db.close();
});
