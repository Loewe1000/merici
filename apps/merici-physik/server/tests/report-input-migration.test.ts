// Tests: Meldungs-Kategorie „Eingabe“ (Schema 33) – npx tsx --test server/tests/report-input-migration.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { all, get, openDatabase, run } from "../db.ts";
import { REPORT_CATEGORIES, REPORT_VERDICT_IDS } from "../../src/shared/api-types.ts";

test("Migration auf Schema 33: Meldungen, Nachrichten und Indizes bleiben erhalten, 'input' ist danach erlaubt", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-physik-v32-"));
  const file = path.join(dir, "prod.sqlite");
  let db = openDatabase(file, { targetVersion: 32 });
  assert.throws(() => run(db, "INSERT INTO reports (id, created_at, role, kind, category, comment) VALUES ('x', 'now', 'teacher', 'report', 'input', 'abc')"), /CHECK/);
  run(db, "INSERT INTO users (id, name, role, origin, created_at) VALUES ('u1', 'Frau', 'teacher', 'manual', 'now')".replace("'manual'", "'csv'"));
  const insert = "INSERT INTO reports (id, created_at, user_id, role, kind, block_id, level, task_key, step_index, category, comment, context_json, status, admin_note, updated_at, teacher_status, teacher_note, reporter_status, reporter_updated_at, retest_pending) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
  run(db, insert, "r1", "2026-01-01T10:00:00.000Z", "u1", "teacher", "report", "daten-a", 2, "k-1", 0, "hint", "Tipp passt nicht", '{"state":"edit"}', "erledigt", "geändert", "2026-01-02T10:00:00.000Z", "gesehen", "Notiz", "erledigt", "2026-01-02T10:00:00.000Z", 1);
  run(db, insert, "r2", "2026-01-03T10:00:00.000Z", null, "anonymous", "report", null, null, null, null, "task", "anonym", null, "neu", null, null, "neu", null, "neu", null, 0);
  run(db, insert, "r3", "2026-01-04T10:00:00.000Z", "u1", "teacher", "feedback", null, null, null, null, "bug", "Fehler", null, "neu", null, null, "neu", null, "neu", null, 0);
  run(db, "INSERT INTO report_messages (id, report_id, created_at, side, kind, ok, author_name, text) VALUES ('m1', 'r1', '2026-01-02T11:00:00.000Z', 'staff', 'reply', NULL, 'Admin', 'Danke')");
  run(db, "INSERT INTO report_messages (id, report_id, created_at, side, kind, ok, author_name, text) VALUES ('m2', 'r1', '2026-01-02T12:00:00.000Z', 'reporter', 'confirm', 1, 'Frau', 'passt')");
  const before = all(db, "SELECT * FROM reports ORDER BY id");
  const messagesBefore = all(db, "SELECT * FROM report_messages ORDER BY id");
  const indexesBefore = all<{ name: string }>(db, "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'reports' ORDER BY name").map((r) => r.name);
  assert.ok(indexesBefore.includes("reports_status") && indexesBefore.includes("reports_user"));
  db.close();

  db = openDatabase(file);
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")?.value, "47");
  // Schema 46 ergänzt reports.verdict (bei allen alten Meldungen NULL), sonst bleibt jede Zeile gleich
  const plain = (rows: unknown[]) => JSON.parse(JSON.stringify(rows));
  assert.deepEqual(plain(all(db, "SELECT * FROM reports ORDER BY id")), plain((before as object[]).map((r) => ({ ...r, verdict: null }))));
  assert.deepEqual(all(db, "SELECT * FROM report_messages ORDER BY id"), messagesBefore);
  assert.deepEqual(all<{ name: string }>(db, "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'reports' ORDER BY name").map((r) => r.name), indexesBefore);
  assert.equal(db.prepare("PRAGMA foreign_keys").get()?.foreign_keys, 1);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);

  for (const category of REPORT_CATEGORIES) {
    run(db, "INSERT INTO reports (id, created_at, role, kind, category, comment) VALUES (?, 'now', 'teacher', 'report', ?, 'abc')", "n-" + category, category);
  }
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM reports WHERE category = 'input'")?.n, 1);
  assert.throws(() => run(db, "INSERT INTO reports (id, created_at, role, kind, category, comment) VALUES ('bad', 'now', 'teacher', 'report', 'unsinn', 'abc')"), /CHECK/);
  // Nachrichten hängen weiter am Fremdschlüssel (Löschen einer Meldung nimmt ihre Nachrichten mit)
  run(db, "DELETE FROM reports WHERE id = 'r1'");
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM report_messages")?.n, 0);
  db.close();
});

test("Migration auf Schema 46: reports.verdict (Urteil des Baukastens) ist nullable, geprüft und lässt alte Meldungen unverändert", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "report-verdict-v45-"));
  const file = path.join(dir, "prod.sqlite");
  let db = openDatabase(file, { targetVersion: 45 });
  assert.ok(!all<{ name: string }>(db, "PRAGMA table_info(reports)").some((c) => c.name === "verdict"));
  run(db, "INSERT INTO reports (id, created_at, role, kind, category, comment) VALUES ('alt', '2026-01-01T10:00:00.000Z', 'teacher', 'report', 'hint', 'Tipp passt nicht')");
  db.close();

  db = openDatabase(file);
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")?.value, "47");
  const old = get<{ comment: string; verdict: string | null; category: string }>(db, "SELECT * FROM reports WHERE id = 'alt'")!;
  assert.deepEqual([old.comment, old.verdict, old.category], ["Tipp passt nicht", null, "hint"]);
  // jedes Urteil aus dem Kern ist erlaubt, comment darf leer sein (bleibt aber NOT NULL)
  for (const id of REPORT_VERDICT_IDS) run(db, "INSERT INTO reports (id, created_at, role, kind, category, verdict, comment) VALUES (?, 'now', 'student', 'report', 'task', ?, '')", "v-" + id, id);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM reports WHERE verdict IS NOT NULL")?.n, REPORT_VERDICT_IDS.length);
  assert.throws(() => run(db, "INSERT INTO reports (id, created_at, role, kind, category, verdict, comment) VALUES ('bad', 'now', 'student', 'report', 'task', 'unsinn', '')"), /CHECK/);
  assert.throws(() => run(db, "INSERT INTO reports (id, created_at, role, kind, category, verdict, comment) VALUES ('bad2', 'now', 'student', 'report', 'task', 'falsch', NULL)"), /NOT NULL/);
  // erneutes Öffnen ändert nichts (Spalte nur einmal)
  db.close();
  db = openDatabase(file);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM reports")?.n, REPORT_VERDICT_IDS.length + 1);
  db.close();
});
