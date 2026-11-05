// Schema-Stand der Datenbank: frische Datenbank = Version 3, erneutes Öffnen ändert nichts, zu neue Datenbank wird abgelehnt.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { get, getMeta, migrate, openDatabase, run, SCHEMA_VERSION, setMeta, all } from "../db.ts";

test("frische Datenbank steht auf Schema 4 und enthält die Tabellen der Plattform", () => {
  const db = openDatabase(":memory:");
  assert.equal(SCHEMA_VERSION, 4);
  assert.equal(getMeta(db, "schema_version"), String(SCHEMA_VERSION));
  const tables = new Set(all<{ name: string }>(db, "SELECT name FROM sqlite_master WHERE type = 'table'").map((row) => row.name));
  for (const name of ["users", "classes", "memberships", "assignments", "results", "block_states", "user_roles", "paused_rounds", "school_holidays", "mcp_tokens", "course_drafts", "course_attempts", "course_progress", "course_world_rounds", "course_releases", "course_homework", "course_homework_recipients", "challenges", "challenge_teams", "challenge_members", "class_challenge_prefs", "duels", "duel_classes"]) {
    assert.ok(tables.has(name), name);
  }
  // gestrichene Funktionen haben keine Tabellen mehr
  for (const name of ["teacher_rights", "input_errors", "task_reviews", "workshop_blocks", "ai_usage", "builtin_text_fixes"]) {
    assert.ok(!tables.has(name), name);
  }
  const classCols = all<{ name: string }>(db, "PRAGMA table_info(classes)").map((c) => c.name);
  assert.ok(classCols.includes("grade") && classCols.includes("grade_override"));
  assert.ok(!classCols.includes("level") && !classCols.includes("level_override"));
  assert.ok(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM school_holidays")!.n > 0);
});

test("migrate auf einer Datenbank im neuesten Stand ändert nichts; erneutes Öffnen behält die Daten", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nutrotto-db-"));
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nutrotto-db-"));
  const file = path.join(dir, "db.sqlite");
  const db = openDatabase(file);
  setMeta(db, "schema_version", String(SCHEMA_VERSION + 1));
  db.close();
  assert.throws(() => openDatabase(file), /Schema 5/);
});

test("Migration 1 → 2 ergänzt die Kurs-Tabellen und behält die Daten", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nutrotto-db-"));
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
