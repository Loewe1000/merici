// Unit-Tests: npx tsx --test server/tests/unit.test.ts

import "./support/test-catalog.ts"; // Prüfkatalog zuerst (der echte Katalog ist leer)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase } from "../db.ts";
import { applyOutcome, applyRun, initialBlockState, mistakeCode, roundMastery, runScore, suggestLevel, type ItemResult } from "../../src/content/progress.ts";
import type { Level } from "../../src/content/types.ts";
import { buildCatalog, ItemValidationError, loadBlockStates, MAX_LOG_BYTES, readyBlock, saveBlockState, validateItems, validateLog, type StoredBlockState } from "../blocks.ts";
import { purgeOldLogs } from "../db.ts";
import { createDemoLogger } from "../demo-logs.ts";
import type { PracticeSheet, RunDetail, StudentAssignment, TaskLog, TeacherDashboard, Worksheet } from "../../src/shared/api-types.ts";
import { insertSheet } from "@schule/kern/server/sheets.ts";
import { localDate } from "@schule/kern/server/dashboard.ts";
import crypto from "node:crypto";
import type { ClassInfo, ClassSharing, ClassSheet } from "../../src/shared/api-types.ts";
import { DEMO_SHEET_SLUG } from "../demo.ts";
import { publicView, validateSheet } from "@schule/kern/server/sheets.ts";
import { resultSource } from "../paused.ts";
import { planRows } from "../../src/shared/api-types.ts";
import type { Task } from "../../src/content/types.ts";
import { demoBlocks, seedDemoData } from "../demo.ts";
import { createApp } from "../app.ts";
import { config } from "../config.ts";
import { importRoster, parseRoster } from "@schule/kern/server/roster.ts";
import { isTeacher, parseClaims, provisionUser, selectClassGroups, type ProvisioningOptions } from "../provisioning.ts";
import { parseGrade } from "@schule/kern/src/shared/kurs-namen";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer", "ROLE_TEACHER"].map(normalizeName),
  teacherGroups: ["lehrer", "lehrkräfte"].map(normalizeName),
  classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"),
  classAllowlist: ["foerderkurs-physik"].map(normalizeName),
  secret: "test-secret",
};

// Format wie in einem echten IServ-ID-Token (BookStack-Issue #5496), plus Klassengruppen.
const iservGroups = {
  "10006": { id: 10006, uuid: "uuid-schueler", act: "schueler", name: "Schüler" },
  "10273": { id: 10273, uuid: "uuid-kollegium", act: "kollegium", name: "Kollegium" },
  "20001": { id: 20001, uuid: "uuid-5a", act: "klasse.5a", name: "Klasse 5a" },
  "20002": { id: 20002, uuid: "uuid-ph6b", act: "ph-6b", name: "PH-6b" },
  "20003": { id: 20003, uuid: "uuid-abi", act: "abitur2025", name: "Abitur 2025" },
  "20004": { id: 20004, uuid: "uuid-eltern", act: "eltern.5a", name: "Eltern 5a" },
  "20005": { id: 20005, uuid: "uuid-foerder", act: "foerderkurs-physik", name: "Förderkurs Physik" },
};

test("Standard-Klassenmuster", () => {
  const re = new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i");
  for (const yes of ["Klasse 5a", "klasse.5a", "klasse-05a", "5a", "05b", "10b", "PH-5a", "ph.7c", "Physik 6c", "Kl. 9d", "13a"]) {
    assert.ok(re.test(yes), `${yes} sollte passen`);
  }
  for (const no of ["Schüler", "schueler", "Kollegium", "Lehrer", "Eltern 5a", "Abitur 2025", "abitur2025", "5", "Klasse 5 a b c", "AG Schach", "14a", "Q1"]) {
    assert.ok(!re.test(no), `${no} sollte nicht passen`);
  }
});

test("Jahrgang aus Gruppennamen", () => {
  const re = new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i");
  assert.equal(parseGrade("Klasse 5a", re), 5);
  assert.equal(parseGrade("klasse.05a", re), 5);
  assert.equal(parseGrade("EP-if1", null), 11);
  assert.equal(parseGrade("EP_ph2", null), 11);
  assert.equal(parseGrade("ga12if1", null), 12);
  assert.equal(parseGrade("PH-10b", re), 10);
  assert.equal(parseGrade("Förderkurs Physik", re), null);
  assert.equal(parseGrade("Kurs 7 Physik", null), 7);
});

test("IServ-Gruppen-Claim (Objekt-Map) → Klassen", () => {
  const parsed = parseClaims({ sub: "s1", name: "Anna Test", preferred_username: "Anna.Test", groups: iservGroups });
  assert.equal(parsed.account, "anna.test");
  assert.equal(parsed.groups?.length, 7);
  const classes = selectClassGroups(parsed.groups!, options);
  assert.deepEqual(
    classes.map((c) => [c.name, c.grade]),
    [["Klasse 5a", 5], ["PH-6b", 6], ["Förderkurs Physik", null]],
  );
  assert.equal(classes[0].key, "uuid:uuid-5a");
});

test("Gruppen als String-Array und unter iserv:groups", () => {
  const parsed = parseClaims({ sub: "s1", "iserv:groups": ["klasse.5a", "schueler"] });
  assert.deepEqual(selectClassGroups(parsed.groups!, options).map((c) => c.name), ["klasse.5a"]);
});

test("Rollenerkennung", () => {
  const withRoleObjects = parseClaims({ sub: "t", roles: [{ id: "ROLE_TEACHER", name: "Lehrer" }] });
  assert.ok(isTeacher(withRoleObjects, options));
  const withRoleMap = parseClaims({ sub: "t", "iserv:roles": { "1": { name: "Lehrer" } } });
  assert.ok(isTeacher(withRoleMap, options));
  const withRoleStrings = parseClaims({ sub: "t", roles: ["Schüler", "Benutzer"] });
  assert.ok(!isTeacher(withRoleStrings, options));
  const viaGroup = parseClaims({ sub: "t", groups: { "1": { act: "lehrkraefte", name: "Lehrkräfte" } } });
  assert.ok(isTeacher(viaGroup, options));
  const nothing = parseClaims({ sub: "t" });
  assert.equal(nothing.groups, null);
  assert.equal(nothing.roles, null);
  assert.ok(!isTeacher(nothing, options));
});

test("Provisioning: anlegen, Klassen abgleichen, Gruppen entfernen, fehlender Claim", () => {
  const db = openDatabase(":memory:");
  const teacher = provisionUser(db, { sub: "t1", name: "Herr Beispiel", roles: [{ name: "Lehrer" }], groups: iservGroups }, options);
  assert.equal(teacher.user.role, "teacher");
  assert.equal(teacher.classIds.length, 3);
  const roles = all<{ role: string }>(db, "SELECT role FROM memberships WHERE user_id = ?", teacher.user.id);
  assert.ok(roles.every((r) => r.role === "teacher"));

  const s1 = provisionUser(db, { sub: "s1", name: "Anna Test", groups: { "20001": iservGroups["20001"], "20002": iservGroups["20002"] } }, options);
  assert.equal(s1.user.role, "student");
  assert.equal(s1.classIds.length, 2);

  // Schülerin verlässt PH-6b → beim nächsten Login entfernt
  const again = provisionUser(db, { sub: "s1", name: "Anna Test", groups: { "20001": iservGroups["20001"] } }, options);
  assert.equal(again.user.id, s1.user.id);
  assert.equal(again.classIds.length, 1);

  // Ohne Gruppen-Claim: Mitgliedschaften bleiben, Warnung
  const noGroups = provisionUser(db, { sub: "s1", name: "Anna Test" }, options);
  assert.equal(noGroups.classIds.length, 1);
  assert.ok(noGroups.warnings.some((w) => w.includes("Gruppen-Claim fehlt")));

  // Klasse wird nur einmal angelegt (Schlüssel = Gruppen-UUID)
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM classes WHERE iserv_key = 'uuid:uuid-5a'")!.n, 1);
});

test("CSV-Import und Verknüpfung beim ersten Login", () => {
  const db = openDatabase(":memory:");
  const teacher = provisionUser(db, { sub: "t1", name: "Herr Beispiel", roles: ["Lehrer"], groups: { "20001": iservGroups["20001"] } }, options);
  const classId = teacher.classIds[0];

  const csv = "﻿Vorname;Name;Account;E-Mail\nAnna;Test;anna.test;\n\"Ben, der Zweite\";Muster;;ben.muster@schule.de\nCleo;Beispiel;;\n;;;\n";
  const entries = parseRoster(csv);
  assert.deepEqual(entries, [
    { name: "Anna Test", account: "anna.test", email: null },
    { name: "Ben, der Zweite Muster", account: null, email: "ben.muster@schule.de" },
    { name: "Cleo Beispiel", account: null, email: null },
  ]);
  assert.equal(importRoster(db, classId, entries, options.secret), 3);
  assert.equal(importRoster(db, classId, entries, options.secret), 0, "erneuter Import legt nichts doppelt an");

  // E-Mail wird nicht im Klartext gespeichert
  const stored = all<{ email_hash: string | null }>(db, "SELECT email_hash FROM users WHERE email_hash IS NOT NULL");
  assert.equal(stored.length, 1);
  assert.ok(!JSON.stringify(stored).includes("@"));

  const anna = provisionUser(db, { sub: "s-anna", name: "Anna Test", preferred_username: "anna.test", groups: {} }, options);
  assert.ok(anna.linkedImport);
  assert.ok(anna.classIds.includes(classId), "CSV-Mitgliedschaft bleibt trotz leerem Gruppen-Claim");
  const ben = provisionUser(db, { sub: "s-ben", name: "Ben Muster", preferred_username: "b.muster", email: "Ben.Muster@schule.de" }, options);
  assert.ok(ben.linkedImport);
  assert.equal(ben.user.email_hash, null, "Hash wird nach dem Verknüpfen gelöscht");
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM users WHERE role = 'student'")!.n, 3);
});

test("CSV mit Komma, ohne Kopfzeile", () => {
  assert.deepEqual(parseRoster("Mia Sonne,mia.sonne\nTom Regen,tom.regen@schule.de"), [
    { name: "Mia Sonne", account: "mia.sonne", email: null },
    { name: "Tom Regen", account: null, email: "tom.regen@schule.de" },
  ]);
  assert.deepEqual(parseRoster("Benutzername,Vorname,Nachname\nlea.l,Lea,Lang"), [{ name: "Lea Lang", account: "lea.l", email: null }]);
});

// ---------------------------------------------------------------------------
// Blöcke (Regeln aus src/content/progress.ts über den Server-Pfad)

type TestBlock = { id: string; coverage: string; levels: Partial<Record<Level, string>> };
const b = (id: string, coverage = "taught", levels: Level[] = [1, 2, 3]): TestBlock => ({ id, coverage, levels: Object.fromEntries(levels.map((l) => [l, "x"])) });
const testBook = {
  chapters: [
    {
      number: "1",
      sections: [
        { number: "1.1", blocks: [b("daten-a"), b("daten-b", "new")] },
        { number: "1.4", blocks: [b("runden-stelle", "taught", [1, 2]), b("runden-grenzen")] },
        { number: "1.9", blocks: [b("spaeter")] },
      ],
    },
    { number: "2", sections: [{ number: "2.1", blocks: [b("kapitel2")] }] },
  ],
};
const defs: Record<string, { levels: Level[] }> = {
  "daten-a": { levels: [1, 2, 3] },
  "daten-b": { levels: [1, 2] },
  "runden-stelle": { levels: [1, 2] },
  "spaeter": { levels: [1, 2, 3] },
  "kapitel2": { levels: [2, 3] },
  // "runden-grenzen" hat (noch) keinen Generator
};
const catalog = buildCatalog(testBook, (id) => defs[id]);

test("Katalog: fertige Blöcke, Stufen aus dem Generator, Demo-Auswahl", () => {
  assert.ok(readyBlock(catalog, "runden-stelle"));
  assert.equal(readyBlock(catalog, "runden-grenzen"), undefined, "ohne Generator nicht übbar");
  assert.equal(readyBlock(catalog, "gibts-nicht"), undefined);
  assert.equal(readyBlock(catalog, 42), undefined);
  assert.deepEqual(catalog.get("runden-stelle")!.levels, [1, 2]);
  assert.deepEqual(demoBlocks(catalog).map((x) => x.id), ["daten-a", "daten-b", "runden-stelle"], "Kapitel 1, 1.1–1.8, Buchreihenfolge");
});

test("Items validieren und auf Blockstufen begrenzen", () => {
  const block = catalog.get("runden-stelle")!;
  assert.deepEqual(validateItems([{ level: 3, outcome: "first" }, { level: 1, outcome: "failed" }], block), [
    { level: 2, outcome: "first" },
    { level: 1, outcome: "failed" },
  ]);
  const bad: unknown[] = [undefined, [], Array.from({ length: 21 }, () => ({ level: 1, outcome: "first" })), [{ level: 4, outcome: "first" }], [{ level: 1, outcome: "ok" }], [null]];
  for (const items of bad) assert.throws(() => validateItems(items, block), ItemValidationError);
  assert.equal(validateItems(Array.from({ length: 20 }, () => ({ level: 1, outcome: "first" })), block).length, 20);
});

test("Block-Stände in der Datenbank, unbekannte Blöcke ignoriert", () => {
  const db = openDatabase(":memory:");
  db.prepare("INSERT INTO users (id, name, role, origin, created_at) VALUES ('u1', 'X', 'student', 'csv', 'now')").run();
  const block = catalog.get("daten-a")!;
  const items: ItemResult[] = [{ level: 1, outcome: "first" }, { level: 1, outcome: "first" }, { level: 1, outcome: "second" }, { level: 2, outcome: "second" }];
  const state: StoredBlockState = { ...applyRun(initialBlockState(block, 1), items, block), sessions: 1 };
  saveBlockState(db, "u1", state);
  saveBlockState(db, "u1", { ...state, blockId: "geloescht" });
  const loaded = loadBlockStates(db, ["u1"], catalog).get("u1")!;
  assert.equal(loaded.length, 1);
  assert.deepEqual(loaded[0], state);
  assert.equal(loaded[0].level, 2);
  assert.equal(loaded[0].mastered, 1);
  assert.equal(loaded[0].bestScore, runScore(items));
});

test("Migration: alte Themen-Daten weg, Konten/Klassen/CSV bleiben", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-physik-test-"));
  const file = path.join(dir, "db.sqlite");
  let db = openDatabase(file);
  const t = provisionUser(db, { sub: "t1", name: "Herr Beispiel", roles: ["Lehrer"], groups: { "20001": iservGroups["20001"] } }, options);
  importRoster(db, t.classIds[0], [{ name: "Ole Wind", account: "ole.wind", email: null }], options.secret);
  // auf Schema 2 zurücksetzen und alte Tabellen simulieren
  db.exec(`DROP TABLE results; DROP TABLE assignments; DROP TABLE block_states;
    CREATE TABLE assignments (id TEXT PRIMARY KEY, class_id TEXT, topic_id TEXT NOT NULL, level INTEGER, count INTEGER, due_date TEXT, note TEXT, created_by TEXT, created_at TEXT);
    CREATE TABLE results (id INTEGER PRIMARY KEY, user_id TEXT, topic_id TEXT, level INTEGER, assignment_id TEXT REFERENCES assignments(id), correct INTEGER, total INTEGER, created_at TEXT);
    CREATE TABLE skill_states (user_id TEXT, topic_id TEXT, skill_id TEXT);
    INSERT INTO assignments VALUES ('a1', 'x', 'runden', 1, 5, NULL, NULL, NULL, 'now');
    UPDATE meta SET value = '2' WHERE key = 'schema_version';`);
  db.close();

  db = openDatabase(file);
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "48");
  assert.ok(all(db, "PRAGMA table_info(results)").some((c) => (c as { name: string }).name === "log_json"));
  assert.equal(get(db, "SELECT name FROM sqlite_master WHERE name = 'skill_states'"), undefined);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM assignments")!.n, 0, "alte Themen-Zuweisungen verworfen");
  assert.ok(all(db, "PRAGMA table_info(assignments)").some((c) => (c as { name: string }).name === "block_id"));
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM users")!.n, 2, "Lehrkraft + CSV-Schüler bleiben");
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM memberships")!.n, 2);
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test("Demo-Daten: Stände über applyRun, Neuaufbau bei neuen Blöcken, echte Daten bleiben", () => {
  const db = openDatabase(":memory:");
  assert.equal(seedDemoData(db, catalog), "seeded");
  assert.equal(seedDemoData(db, catalog), false);
  const assignments = all<{ block_id: string }>(db, "SELECT block_id FROM assignments ORDER BY id");
  assert.equal(assignments[0].block_id, "runden-stelle");
  assert.equal(assignments.length, 3);
  const states = loadBlockStates(db, Array.from({ length: 10 }, (_, i) => `demo-student-${i + 1}`), catalog);
  assert.ok(states.size >= 6, "mehrere Kinder haben Stände");
  const all_ = [...states.values()].flat();
  assert.ok(new Set(all_.map((s) => s.level)).size >= 2, "unterschiedliche Stufen");
  assert.ok(new Set(all_.map((s) => s.mastered)).size >= 2, "bunte Matrix (unterschiedlich gemeistert)");
  for (const s of all_) assert.ok(readyBlock(catalog, s.blockId));
  // Stand = applyRun über die Runden (Stichprobe: sessions = Anzahl Ergebnisse)
  const lina = states.get("demo-student-1")!;
  for (const s of lina) {
    const n = get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results WHERE user_id = 'demo-student-1' AND block_id = ?", s.blockId)!.n;
    assert.equal(s.sessions, n);
  }

  provisionUser(db, { sub: "echt", name: "Echte Person" }, options);
  const more = buildCatalog(testBook, (id) => defs[id] ?? (id === "runden-grenzen" ? { levels: [1, 2, 3] } : undefined));
  assert.equal(seedDemoData(db, more), "reseeded");
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM users WHERE origin = 'demo'")!.n, 11);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM classes WHERE source = 'demo'")!.n, 1);
  assert.ok(get(db, "SELECT 1 FROM users WHERE sub = 'echt'"), "echte Person bleibt erhalten");
});

test("API: Zuweisungen und POST /api/results mit Blöcken", async () => {
  const db = openDatabase(":memory:");
  seedDemoData(db, catalog);
  const app = createApp({ db, config: { ...config, demoMode: true, logRequests: false }, secret: "s", catalog });
  const json = { "Content-Type": "application/json" };
  const login = async (role: string) => {
    const res = await app.request("/api/demo-login", { method: "POST", headers: json, body: JSON.stringify({ role }) });
    const cookie = res.headers.getSetCookie().filter((c) => c.startsWith("ae_session=") && !c.includes("Max-Age=0")).pop()!;
    return cookie.split(";")[0];
  };
  const post = (cookie: string, path: string, body: unknown) => app.request(path, { method: "POST", headers: { ...json, Cookie: cookie }, body: JSON.stringify(body) });
  const getJson = async <T,>(cookie: string, path: string) => (await (await app.request(path, { headers: { Cookie: cookie } })).json()) as T;

  const teacher = await login("teacher");
  const clamped = (await (await post(teacher, "/api/assignments", { classId: "demo-class-5a", blockId: "runden-stelle", level: 3, count: 5, dueDate: null })).json()) as { level: number };
  assert.equal(clamped.level, 2, "Startstufe auf Blockstufen begrenzt");
  const created = await post(teacher, "/api/assignments", { classId: "demo-class-5a", blockId: "spaeter", level: 2, count: 5, dueDate: null });
  assert.equal(created.status, 201);
  const assignment = (await created.json()) as { id: string; blockId: string; level: number };
  assert.equal(assignment.blockId, "spaeter");
  for (const blockId of ["runden-grenzen", "gibts-nicht"]) {
    const res = await post(teacher, "/api/assignments", { classId: "demo-class-5a", blockId, level: 1, count: 5, dueDate: null });
    assert.equal(res.status, 400);
    assert.equal(((await res.json()) as { error: string }).error, "Diesen Block gibt es noch nicht.");
  }
  assert.equal((await post(teacher, "/api/assignments", { classId: "demo-class-5a", blockId: "daten-b", level: 1, count: 2, dueDate: null })).status, 400);

  const student = await login("student");
  const before = (await getJson<StoredBlockState[]>(student, "/api/progress")).find((p) => p.blockId === "spaeter");
  assert.equal(before, undefined);
  const items: ItemResult[] = [{ level: 2, outcome: "first" }, { level: 2, outcome: "first" }, { level: 2, outcome: "second" }];
  const res = await post(student, "/api/results", { blockId: "spaeter", level: 2, assignmentId: assignment.id, items });
  assert.equal(res.status, 200);
  // recent (die letzten Aufgaben je Stufe, für die Leiste „Ziel sicher“) kommt dazu; hier geht es um den Stand, siehe bis-sicher.test.ts
  const { recent: firstRecent, ...progress } = (await res.json()) as StoredBlockState & { recent?: unknown };
  assert.ok(firstRecent, "recent: die letzten Aufgaben je Stufe");
  const block = catalog.get("spaeter")!;
  const expected = { ...applyRun(initialBlockState(block, 2), items, block), sessions: 1 };
  // mittel in einer Runde mit 3 Aufgaben geschafft → gemeistert, aber noch nicht „sicher“ (Lernstand braucht 5 Aufgaben
  // in einer Runde oder 8 der letzten 10, server/lernstand-rules.ts levelStatus)
  // sureLevel (Lernstand-Regel, für die Startseite der Kinder) kommt dazu: 0, solange keine Stufe „sicher“ ist
  assert.deepEqual({ ...progress, lastPracticed: null }, {
    ...expected, lastPracticed: null, sureLevel: 0,
    // Stand vorher/nachher nach der Lernstand-Regel: 3 Aufgaben (gemeistert nach der alten Regel) sind noch nicht sicher
    stand: [{ blockId: "spaeter", before: { sure: false, sureLevel: 0 }, after: { sure: false, sureLevel: 0 } }],
  });
  assert.equal(progress.mastered, 2);
  assert.equal(progress.level, 2, "Stufe ändert sich nicht automatisch (zuletzt geübte Stufe)");

  // zweite Runde baut auf dem gespeicherten Stand auf
  const { recent: _secondRecent, ...second } = (await (await post(student, "/api/results", { blockId: "spaeter", level: 1, items: [{ level: 1, outcome: "second" }] })).json()) as StoredBlockState & { recent?: unknown };
  assert.equal(second.sessions, 2);
  assert.equal(second.attempts, 4);
  assert.deepEqual({ ...second, lastPracticed: null }, { ...applyRun(progress, [{ level: 1, outcome: "second" }], block), sessions: 2, lastPracticed: null });

  // dritte Runde mit 3 richtigen auf mittel: zusammen mit der ersten die letzten 6 Aufgaben der Stufe (über Rundengrenzen) →
  // mittel NEU sicher; die Antwort nennt den Stand vorher und nachher
  const third = (await (await post(student, "/api/results", { blockId: "spaeter", level: 2, items })).json()) as { stand: { blockId: string; before: { sure: boolean; sureLevel: number }; after: { sure: boolean; sureLevel: number } }[] };
  assert.deepEqual(third.stand, [{ blockId: "spaeter", before: { sure: false, sureLevel: 0 }, after: { sure: true, sureLevel: 2 } }]);

  const assignmentsForStudent = await getJson<{ id: string; done: boolean }[]>(student, "/api/assignments");
  assert.equal(assignmentsForStudent.find((a) => a.id === assignment.id)!.done, true);

  assert.equal((await post(student, "/api/results", { blockId: "runden-grenzen", level: 1, items })).status, 400);
  assert.equal((await post(student, "/api/results", { blockId: "spaeter", level: 1 })).status, 400);
  assert.equal((await post(student, "/api/results", { blockId: "spaeter", level: 5, items })).status, 400);

  const countBefore = get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM block_states")!.n;
  const fake = (await (await post(teacher, "/api/results", { blockId: "daten-a", level: 1, items: [{ level: 1, outcome: "first" }, { level: 1, outcome: "first" }, { level: 1, outcome: "first" }] })).json()) as StoredBlockState;
  assert.equal(fake.sessions, 1);
  assert.equal(fake.level, 1, "keine automatische Stufenänderung");
  assert.equal(fake.mastered, 1);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM block_states")!.n, countBefore, "Lehrkraft: nichts gespeichert");

  const cp = await getJson<{ progress: Record<string, StoredBlockState[]>; assignments: { id: string; doneBy: string[] }[] }>(teacher, "/api/classes/demo-class-5a/progress");
  assert.ok(cp.progress["demo-student-1"].some((p) => p.blockId === "spaeter" && p.sessions === 3));
  assert.deepEqual(cp.assignments.find((a) => a.id === assignment.id)!.doneBy, ["demo-student-1"]);
});

test("applyOutcome-Regeln (Kontrolle des gemeinsamen Moduls)", () => {
  const block = { levels: [1, 2, 3] as Level[] };
  let s = initialBlockState({ id: "x", levels: block.levels }, 1);
  s = applyOutcome(s, { level: 1, outcome: "first" }, block);
  s = applyOutcome(s, { level: 1, outcome: "first" }, block);
  assert.equal(s.level, 1, "Stufe bleibt – das Kind entscheidet");
  assert.equal(s.mastered, 0, "einzelne Aufgaben meistern keine Stufe");
  assert.deepEqual(suggestLevel(s, ["first", "first"], block), { direction: "harder", level: 2 });
  s = applyOutcome(s, { level: 2, outcome: "failed" }, block);
  assert.equal(s.level, 2);
  assert.equal(s.streak, 0);
  // „leichter?“ erst ab der 3. Aufgabe und nur nach 2 in Folge bzw. 2 von 3
  assert.equal(suggestLevel(s, ["first", "failed"], block), null, "zu früh in der Runde");
  assert.equal(suggestLevel(s, ["first", "first", "failed"], block), null, "ein einzelner Fehlschlag");
  assert.deepEqual(suggestLevel(s, ["first", "failed", "failed"], block), { direction: "easier", level: 1 });
  assert.deepEqual(suggestLevel(s, ["failed", "first", "failed"], block), { direction: "easier", level: 1 }, "2 von 3");
  assert.equal(suggestLevel(s, ["failed", "first", "first", "failed"], block), null, "nur 1 der letzten 3");
  assert.equal(suggestLevel({ ...s, level: 1 }, ["failed", "failed", "failed"], block), null, "unterste Stufe: kein Vorschlag");
});

test("Gemeistert: eine Runde mit ≥ 80 % (mind. 3 Aufgaben) ohne Lösungsweg, geht nie verloren, ähnliche Aufgaben zählen nicht", () => {
  const block = { levels: [1, 2, 3] as Level[] };
  const five = (level: Level, failed: number): ItemResult[] => Array.from({ length: 6 }, (_, i) => ({ level, outcome: i < failed ? "failed" : i % 2 ? "second" : "first" }));
  assert.equal(roundMastery(five(2, 1), block), 2, "5 von 6");
  assert.equal(roundMastery(five(2, 2), block), 0, "4 von 6");
  assert.equal(roundMastery([{ level: 1, outcome: "first" }, { level: 1, outcome: "first" }], block), 0, "zu wenige Aufgaben");
  assert.equal(roundMastery([{ level: 3, outcome: "first" }, { level: 3, outcome: "first" }, { level: 3, outcome: "second" }], block), 3, "3 von 3");
  // gemischte Stufen: je Stufe gezählt, die höchste gilt
  assert.equal(roundMastery([...five(1, 0).slice(0, 3), ...five(2, 0).slice(0, 3)], block), 2);
  // ähnliche Aufgaben zählen nicht
  assert.equal(roundMastery([{ level: 1, outcome: "first" }, { level: 1, outcome: "first" }, { level: 1, outcome: "first", twin: true }], block), 0);
  let s = applyRun(initialBlockState({ id: "x", levels: block.levels }, 2), five(2, 0), block);
  assert.equal(s.mastered, 2);
  s = applyRun(s, five(1, 6), block);
  assert.equal(s.mastered, 2, "bleibt gemeistert");
  assert.equal(runScore([{ level: 1, outcome: "first" }, { level: 1, outcome: "failed", twin: true }]), 100, "twin zählt nicht in die Punkte");
  assert.equal(mistakeCode({ tag: "Spalte verrutscht (3×)" }), "spalte verrutscht");
  assert.equal(mistakeCode({ code: "stw.shift-left", tag: "egal" }), "stw.shift-left");
  assert.equal(mistakeCode({}), null);
});

// ---------------------------------------------------------------------------
// Lösungsprotokolle

const numberStep = (answer: number) => ({ instruction: "Runde", content: [{ t: "text", parts: ["x = ", { gap: "number", answer }] }], hint: "h", explanation: "e" });
const taskLog = (outcome: "first" | "second" | "failed", answer = 40): TaskLog => ({
  task: { blockId: "spaeter", level: 1, steps: [numberStep(answer)], key: "k" } as unknown as Task,
  outcome,
  steps: [{
    checks: outcome === "first"
      ? [{ inputs: [{ kind: "number", text: String(answer) }], status: ["ok"], at: "2026-09-24T10:00:00Z" }]
      : [{ inputs: [{ kind: "number", text: "30" }], status: ["error"], at: "2026-09-24T10:00:00Z" }, { inputs: [{ kind: "number", text: String(answer) }], status: ["ok"], at: "2026-09-24T10:00:30Z" }],
    hintOpened: false,
    solutionShown: outcome === "failed",
  }],
});

test("Protokoll validieren", () => {
  assert.deepEqual(validateLog(undefined, 2), { log: null, reason: null });
  assert.ok(validateLog([taskLog("first"), taskLog("second")], 2).log);
  const bad: [unknown, string][] = [
    ["x", "kein Array"],
    [[taskLog("first")], "Länge"],
    [[{ ...taskLog("first"), task: null }, taskLog("first")], "task"],
    [[{ ...taskLog("first"), outcome: "ok" }, taskLog("first")], "outcome"],
    [[{ ...taskLog("first"), steps: [{ checks: [{ inputs: "5", status: [] }], hintOpened: false, solutionShown: false }] }, taskLog("first")], "inputs"],
    [[{ ...taskLog("first"), steps: [{ checks: [] }] }, taskLog("first")], "hintOpened"],
  ];
  for (const [raw, reason] of bad) {
    const result = validateLog(raw, 2);
    assert.ok(result.log === null && result.reason?.includes(reason), `${reason}: ${JSON.stringify(result)}`);
  }
  const huge = [{ ...taskLog("first"), task: { ...taskLog("first").task, intro: [{ t: "text", parts: ["x".repeat(MAX_LOG_BYTES)] }] } }];
  const hugeResult = validateLog(huge, 1);
  assert.ok(hugeResult.log === null && hugeResult.reason?.includes("zu groß"));
});

test("API: Runden mit Protokoll speichern und für die Lehrkraft abrufen", async () => {
  const db = openDatabase(":memory:");
  seedDemoData(db, catalog);
  const app = createApp({ db, config: { ...config, demoMode: true, logRequests: false, attemptLogDays: 365 }, secret: "s", catalog });
  const json = { "Content-Type": "application/json" };
  const login = async (role: string) => {
    const res = await app.request("/api/demo-login", { method: "POST", headers: json, body: JSON.stringify({ role }) });
    return res.headers.getSetCookie().filter((c) => c.startsWith("ae_session=") && !c.includes("Max-Age=0")).pop()!.split(";")[0];
  };
  const post = (cookie: string, body: unknown) => app.request("/api/results", { method: "POST", headers: { ...json, Cookie: cookie }, body: JSON.stringify(body) });
  const runs = async (cookie: string, path: string) => app.request(path, { headers: { Cookie: cookie } });

  const student = await login("student");
  const items: ItemResult[] = [{ level: 1, outcome: "first" }, { level: 1, outcome: "second" }];
  assert.equal((await post(student, { blockId: "spaeter", level: 1, items, log: [taskLog("first"), taskLog("second")] })).status, 200);
  // kaputtes Protokoll: Ergebnis zählt trotzdem, Protokoll verworfen
  assert.equal((await post(student, { blockId: "spaeter", level: 1, items, log: [taskLog("first")] })).status, 200);
  // ohne Protokoll
  assert.equal((await post(student, { blockId: "daten-a", level: 1, items: [{ level: 1, outcome: "failed" }] })).status, 200);

  const teacher = await login("teacher");
  const countBefore = get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results")!.n;
  await post(teacher, { blockId: "spaeter", level: 1, items, log: [taskLog("first"), taskLog("second")] });
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results")!.n, countBefore, "Lehrkraft: nichts gespeichert");

  const res = await runs(teacher, "/api/classes/demo-class-5a/students/demo-student-1/runs?blockId=spaeter");
  assert.equal(res.status, 200);
  const list = (await res.json()) as RunDetail[];
  assert.equal(list.length, 2);
  assert.ok(list.every((r) => r.blockId === "spaeter"));
  assert.equal(list[0].log, null, "neueste zuerst: die Runde mit verworfenem Protokoll");
  assert.equal(list[1].log?.length, 2);
  assert.deepEqual(list[1].log?.[1].steps[0].checks[0].inputs, [{ kind: "number", text: "30" }]);
  assert.deepEqual(list[1].items, items);
  assert.equal(list[1].score, runScore(items));
  assert.equal(typeof list[1].id, "string");

  const all30 = (await (await runs(teacher, "/api/classes/demo-class-5a/students/demo-student-1/runs")).json()) as RunDetail[];
  assert.ok(all30.length >= 3 && all30.length <= 30);
  assert.ok(all30.some((r) => r.blockId === "daten-a"));
  for (let i = 1; i < all30.length; i++) assert.ok(all30[i - 1].createdAt >= all30[i].createdAt, "neueste zuerst");

  assert.equal((await runs(teacher, "/api/classes/demo-class-5a/students/gibts-nicht/runs")).status, 404);
  assert.equal((await runs(teacher, "/api/classes/demo-class-5a/students/demo-teacher/runs")).status, 404, "nur Kinder der Klasse");
  assert.equal((await runs(teacher, "/api/classes/andere/students/demo-student-1/runs")).status, 404);
  assert.equal((await runs(student, "/api/classes/demo-class-5a/students/demo-student-1/runs")).status, 403);

  // Aufbewahrung: alte Protokolle löschen, Ergebnis bleibt
  const mitProtokoll = get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results WHERE log_json IS NOT NULL")!.n; // eigene Runde plus Demo-Protokolle
  assert.ok(mitProtokoll >= 1);
  db.prepare("UPDATE results SET created_at = '2020-01-01T00:00:00Z' WHERE log_json IS NOT NULL").run();
  assert.equal(purgeOldLogs(db, 365), mitProtokoll);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results WHERE log_json IS NOT NULL")!.n, 0);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results")!.n, countBefore);

  // ATTEMPT_LOG_DAYS=0: gar nicht speichern
  const noLogs = createApp({ db, config: { ...config, demoMode: true, logRequests: false, attemptLogDays: 0 }, secret: "s", catalog });
  await noLogs.request("/api/results", { method: "POST", headers: { ...json, Cookie: student }, body: JSON.stringify({ blockId: "spaeter", level: 1, items, log: [taskLog("first"), taskLog("second")] }) });
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results WHERE log_json IS NOT NULL")!.n, 0);
});

test("Demo-Protokolle mit echten Aufgaben sind in sich stimmig", async () => {
  const content = await import("../../src/content/index.ts");
  const ready = content.blockDefs.slice(0, 5);
  assert.ok(ready.length > 0, "mindestens ein fertiger Block");
  const makeLog = createDemoLogger();
  let r = 1;
  const random = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (const def of ready) {
    for (const outcome of ["first", "second", "failed"] as const) {
      const log = makeLog(def.id, def.levels[0], outcome, random, "2026-09-20T10:00:00Z")!;
      assert.equal(log.outcome, outcome);
      assert.equal(log.steps.length, log.task.steps.length);
      const last = log.steps[log.steps.length - 1];
      const final = last.checks[last.checks.length - 1];
      if (outcome === "failed") {
        assert.equal(last.checks.length, 2);
        assert.ok(last.solutionShown);
      } else {
        assert.ok(final.status.every((st) => st === "ok"), `${def.id} ${outcome}: letzte Prüfung richtig`);
      }
      if (outcome === "second") assert.equal(last.checks.length, 2);
      for (const step of log.steps) for (const c of step.checks) assert.equal(c.inputs.length, c.status.length);
    }
  }
  // mit Demo-Daten
  const db = openDatabase(":memory:");
  const realCatalog = buildCatalog(content.books, content.getBlockDef);
  seedDemoData(db, realCatalog, makeLog);
  assert.ok(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results WHERE log_json IS NOT NULL")!.n > 0);
  assert.ok(get(db, "SELECT 1 FROM results WHERE log_json LIKE '%\"error\"%'"), "enthält falsche Versuche");
});

// ---------------------------------------------------------------------------
// Übungsseiten

const builtin: PracticeSheet = {
  id: "builtin-test",
  slug: "ka1-test",
  title: "Eingebaut",
  published: true,
  source: "builtin",
  updatedAt: "2026-09-24T09:00:00.000Z",
  sections: [
    { title: "A", items: [{ text: "fertig + unfertig", blockIds: ["daten-a", "runden-grenzen"] }, { text: "nur unfertig", blockIds: ["runden-grenzen"] }] },
    { title: "B (leer nach Filter)", items: [{ text: "x", blockIds: ["gibts-nicht"] }] },
  ],
};
const newSheet = (over: Record<string, unknown> = {}) => ({
  slug: "wiederholung-5a",
  title: "Wiederholung",
  intro: "Übt fleißig!",
  published: true,
  sections: [{ title: "Daten", items: [{ text: "Tabellen", blockIds: ["daten-a", "daten-b"], note: "S. 12" }] }],
  ...over,
});

test("Übungsseite validieren", () => {
  const ok = validateSheet({ ...newSheet({ slug: " Mein-Test ", title: "  Titel   mit  Leerzeichen " }), extra: "weg" }, catalog);
  assert.equal(ok.slug, "mein-test");
  assert.equal(ok.title, "Titel mit Leerzeichen");
  assert.ok(!("extra" in ok));
  const bad: [Record<string, unknown>, RegExp][] = [
    [newSheet({ slug: "ab" }), /Adresse/],
    [newSheet({ slug: "a--b" }), /Adresse/],
    [newSheet({ slug: "Übung" }), /Adresse/],
    [newSheet({ slug: "x".repeat(61) }), /Adresse/],
    [newSheet({ title: "" }), /Titel/],
    [newSheet({ title: "x".repeat(121) }), /Titel/],
    [newSheet({ intro: "x".repeat(1001) }), /Einleitung/],
    [newSheet({ sections: [] }), /1–30 Abschnitte/],
    [newSheet({ sections: Array.from({ length: 31 }, () => newSheet().sections[0]) }), /1–30 Abschnitte/],
    [newSheet({ sections: [{ title: "A", items: [] }] }), /mindestens einen Eintrag/],
    [newSheet({ sections: [{ title: "", items: [] }] }), /Überschrift oder Zeilen/],
    [newSheet({ sections: [{ title: "A", items: Array.from({ length: 41 }, () => ({ text: "t", blockIds: ["daten-a"] })) }] }), /höchstens 40 Zeilen/],
    [newSheet({ sections: [{ title: "A", items: [{ text: "t", blockIds: [] }] }] }), /1–6 Übungen/],
    [newSheet({ sections: [{ title: "A", items: [{ text: "t", blockIds: ["a", "b", "c", "d", "e", "f", "g"] }] }] }), /1–6 Übungen/],
    [newSheet({ sections: [{ title: "A", items: [{ text: "t", blockIds: [], worksheetId: "x" }] }] }), /Aufgabenserie gibt es nicht/],
    [newSheet({ sections: [{ title: "A", items: [{ text: "t", blockIds: ["daten-a", "runden-grenzen", "quatsch"] }] }] }), /runden-grenzen, quatsch/],
    [newSheet({ published: "ja" }), /published/],
  ];
  for (const [raw, message] of bad) assert.throws(() => validateSheet(raw, catalog), (e: Error) => message.test(e.message), String(message));
  assert.throws(() => validateSheet(newSheet({ intro: "x".repeat(110_000) }), catalog), (e: Error & { status?: number }) => e.status === 413);
});

test("Öffentliche Ansicht: nur fertige Blöcke, leere Zeilen/Abschnitte weg", () => {
  const view = publicView({ ...builtin, editable: true }, catalog);
  // Positionen bleiben: ein Eintrag ohne verfügbare Übung steht als „unavailable“ an seiner Stelle (Links/QR-Codes wandern nicht)
  assert.equal(view.sections.length, 2, "Abschnitt B am Ende bleibt als Platzhalter stehen (Link darauf: „gerade nicht verfügbar“)");
  assert.deepEqual(view.sections[1].items, [{ text: "", blockIds: [], unavailable: true }]);
  assert.deepEqual(view.sections[0].items, [{ text: "fertig + unfertig", blockIds: ["daten-a"] }, { text: "", blockIds: [], unavailable: true }], "Platzhalter ohne Inhalt");
  assert.ok(!("editable" in view));
  // kompakt (Momentaufnahme einer Hausaufgabe): Lücken geschlossen
  const compact = publicView({ ...builtin, editable: true }, catalog, false, true);
  assert.deepEqual(compact.sections[0].items, [{ text: "fertig + unfertig", blockIds: ["daten-a"] }]);
  assert.equal(compact.sections.length, 1);
});

test("Plan-Eintrag: Rückzug einer Übung verschiebt keine Adresse", () => {
  const plan: PracticeSheet = {
    ...builtin,
    sections: [{ title: "A", items: [
      { text: "P", blockIds: ["runden-grenzen"] },
      { text: "Q", blockIds: ["daten-a"] },
    ] }],
  };
  const view = publicView(plan, catalog);
  assert.equal(view.sections[0].items[0].unavailable, true);
  assert.equal(view.sections[0].items[1].text, "Q", "Q bleibt an Stelle 0-1");
  const rows = planRows(view.sections);
  assert.deepEqual(rows.map((row) => [row.s, row.i]), [[0, 1]]);
});

test("Pause-Quelle: gemischter Eintrag hat eine eigene Quelle, geschrumpft erbt er die Pause des Einzeleintrags nicht", () => {
  const single = resultSource({ kind: "block", blockId: "daten-a", sheetId: "S", entryKey: "daten-a" });
  const shrunk = resultSource({ kind: "block", blockId: "daten-a", sheetId: "S", entryKey: "daten-a", mixEntry: true });
  const mixed = resultSource({ kind: "block", blockId: "daten-a", mix: ["daten-a", "b"], sheetId: "S", entryKey: "daten-a,b" });
  assert.equal(resultSource({ kind: "block", blockId: "daten-a", mix: ["daten-a", "b"] }), null, "gemischt ohne Plan („Runde für heute“): schließt keine pausierte Einzelrunde ab");
  assert.equal(single, "plan:S:daten-a");
  assert.equal(shrunk, "plan:S:daten-a~mix");
  assert.equal(mixed, "plan:S:daten-a,b~mix");
  assert.notEqual(single, shrunk);
});

test("API: Übungsseiten (öffentlich ohne Login, Rechte, Slug-Kollision, Demo-Seite)", async () => {
  const db = openDatabase(":memory:");
  seedDemoData(db, catalog, undefined, [builtin]);
  const app = createApp({ db, config: { ...config, demoMode: true, logRequests: false }, secret: "s", catalog, builtinSheets: [builtin] });
  const json = { "Content-Type": "application/json" };
  const login = async (role: string) => {
    const res = await app.request("/api/demo-login", { method: "POST", headers: json, body: JSON.stringify({ role }) });
    return res.headers.getSetCookie().filter((c) => c.startsWith("ae_session=") && !c.includes("Max-Age=0")).pop()!.split(";")[0];
  };
  const req = (method: string, path: string, cookie?: string, body?: unknown) =>
    app.request(path, { method, headers: { ...(body !== undefined ? json : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });

  // öffentlich ohne Session
  const cfg = await req("GET", "/api/config");
  assert.equal(cfg.status, 200);
  const pub = await req("GET", "/api/sheets/public/ka1-test");
  assert.equal(pub.status, 200);
  assert.equal(pub.headers.get("cache-control"), "public, max-age=60");
  const pubSheet = (await pub.json()) as PracticeSheet;
  assert.equal(pubSheet.sections.length, 2, "Abschnitt B bleibt als Platzhalter („gerade nicht verfügbar“)");
  assert.equal(pubSheet.sections[1].items[0].unavailable, true);
  assert.equal(pubSheet.source, "builtin");
  const demoPub = await req("GET", `/api/sheets/public/${DEMO_SHEET_SLUG}`);
  assert.equal(demoPub.status, 200, "Demo-Seite veröffentlicht");
  const demoText = await demoPub.text();
  assert.ok(!demoText.includes("Frau Demo") && !demoText.includes("demo-teacher") && !demoText.includes("owner"), "keine personenbezogenen Daten (Name/ID der Lehrkraft)");
  const missing = await req("GET", "/api/sheets/public/gibts-nicht");
  assert.equal(missing.status, 404);
  assert.equal(((await missing.json()) as { error: string }).error, "Diesen Trainingsplan gibt es nicht (mehr).");
  assert.equal(missing.headers.get("cache-control"), "no-store");

  // Rechte
  assert.equal((await req("GET", "/api/sheets")).status, 401);
  const student = await login("student");
  assert.equal((await req("GET", "/api/sheets", student)).status, 403);
  assert.equal((await req("POST", "/api/sheets", student, newSheet())).status, 403);

  const teacher = await login("teacher");
  const list = (await (await req("GET", "/api/sheets", teacher)).json()) as PracticeSheet[];
  assert.deepEqual(list.map((s) => [s.slug, s.source, s.editable]), [[DEMO_SHEET_SLUG, "teacher", true], ["ka1-test", "builtin", false]]);

  // anlegen (unveröffentlicht) → öffentlich 404, veröffentlichen → 200
  const created = await req("POST", "/api/sheets", teacher, newSheet({ published: false }));
  assert.equal(created.status, 201);
  const sheet = (await created.json()) as PracticeSheet;
  assert.equal(sheet.editable, true);
  assert.equal(sheet.source, "teacher");
  assert.equal((await req("GET", "/api/sheets/public/wiederholung-5a")).status, 404, "unveröffentlicht nicht öffentlich");
  const updated = await req("PUT", `/api/sheets/${sheet.id}`, teacher, newSheet({ published: true, title: "Neu" }));
  assert.equal(updated.status, 200);
  assert.equal(((await updated.json()) as PracticeSheet).title, "Neu");
  const pubOwn = (await (await req("GET", "/api/sheets/public/wiederholung-5a")).json()) as PracticeSheet;
  assert.equal(pubOwn.title, "Neu");
  assert.equal(pubOwn.sections[0].items[0].note, "S. 12");
  assert.ok(!("editable" in pubOwn));

  // Kollisionen
  for (const slug of ["wiederholung-5a", "ka1-test", DEMO_SHEET_SLUG]) {
    const res = await req("POST", "/api/sheets", teacher, newSheet({ slug }));
    assert.equal(res.status, 409, slug);
    assert.equal(((await res.json()) as { error: string }).error, "Diese Adresse ist schon vergeben.");
  }
  assert.equal((await req("PUT", `/api/sheets/${sheet.id}`, teacher, newSheet({ slug: "ka1-test" }))).status, 409);
  assert.equal((await req("PUT", `/api/sheets/${sheet.id}`, teacher, newSheet({ slug: "wiederholung-5a" }))).status, 200, "eigene Adresse behalten");
  assert.equal((await req("POST", "/api/sheets", teacher, newSheet({ slug: "neu-1", sections: [{ title: "A", items: [{ text: "t", blockIds: ["runden-grenzen"] }] }] }))).status, 400);

  // fremde Seite: andere Lehrkraft darf nicht ändern/löschen
  provisionUser(db, { sub: "t2", name: "Andere Lehrkraft", roles: ["Lehrer"] }, options);
  const otherId = get<{ id: string }>(db, "SELECT id FROM users WHERE sub = 't2'")!.id;
  const otherSheetId = get<{ id: string }>(db, "SELECT id FROM practice_sheets WHERE owner_id = ?", "demo-teacher")!.id;
  db.prepare("UPDATE practice_sheets SET owner_id = ? WHERE id = ?").run(otherId, otherSheetId);
  assert.equal((await req("PUT", `/api/sheets/${otherSheetId}`, teacher, newSheet({ slug: "gekapert" }))).status, 404);
  assert.equal((await req("DELETE", `/api/sheets/${otherSheetId}`, teacher)).status, 404);
  assert.ok(!((await (await req("GET", "/api/sheets", teacher)).json()) as PracticeSheet[]).some((s) => s.id === otherSheetId), "fremde Seiten nicht in der Liste");
  assert.equal((await req("DELETE", `/api/sheets/builtin-test`, teacher)).status, 404, "eingebaute nicht löschbar");

  // löschen
  assert.equal((await req("DELETE", `/api/sheets/${sheet.id}`, teacher)).status, 200);
  assert.equal((await req("GET", "/api/sheets/public/wiederholung-5a")).status, 404);

  // CSRF: fremder Origin bei POST abgelehnt, GET öffentlich unberührt
  const cross = await app.request("/api/sheets", { method: "POST", headers: { ...json, Cookie: teacher, Origin: "https://boese.example" }, body: JSON.stringify(newSheet({ slug: "boese" })) });
  assert.equal(cross.status, 403);
  const crossGet = await app.request("/api/sheets/public/ka1-test", { headers: { Origin: "https://andere.example" } });
  assert.equal(crossGet.status, 200);
});

// ---------------------------------------------------------------------------
// Migration 5 → 6 mit echten Daten (produktiv!)

test("Migration 5 → 6: alle echten Daten bleiben verlustfrei erhalten", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-physik-v5-"));
  const file = path.join(dir, "prod.sqlite");
  let db = openDatabase(file, { targetVersion: 5 });
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "5");
  const teacher = provisionUser(db, { sub: "t1", name: "Frau Echt", roles: ["Lehrer"], groups: { "20001": iservGroups["20001"] } }, options);
  const classId = teacher.classIds[0];
  importRoster(db, classId, [{ name: "Ole Wind", account: "ole.wind", email: null }], options.secret);
  const student = provisionUser(db, { sub: "s1", name: "Anna Test", groups: { "20001": iservGroups["20001"] } }, options);
  db.prepare("INSERT INTO assignments (id, class_id, block_id, level, count, due_date, note, created_by, created_at) VALUES ('as1', ?, 'daten-a', 1, 6, '2026-10-01', 'Bis Freitag', ?, '2026-09-20T10:00:00Z')").run(classId, teacher.user.id);
  const items = JSON.stringify([{ level: 1, outcome: "first" }, { level: 1, outcome: "failed" }]);
  for (let i = 0; i < 3; i++) {
    db.prepare("INSERT INTO results (user_id, block_id, level, assignment_id, correct, total, score, created_at, items_json, log_json) VALUES (?, 'daten-a', 1, 'as1', 1, 2, 50, ?, ?, ?)")
      .run(student.user.id, `2026-09-2${i}T10:00:00Z`, items, i === 0 ? "[]" : null);
  }
  saveBlockState(db, student.user.id, { ...initialBlockState({ id: "daten-a", levels: [1, 2, 3] }, 1), attempts: 6, solved: 3, sessions: 3, bestScore: 50 });
  insertSheet(db, teacher.user.id, { slug: "meine-seite", title: "Seite", published: true, sections: [{ title: "A", items: [{ text: "t", blockIds: ["daten-a"] }] }] }, []);
  db.prepare("INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES ('h', ?, 'x', '2999-01-01T00:00:00Z', 'x')").run(student.user.id);
  const snapshot = (d: typeof db) => ({
    users: all(d, "SELECT * FROM users ORDER BY id"),
    classes: all(d, "SELECT * FROM classes ORDER BY id"),
    memberships: all(d, "SELECT * FROM memberships ORDER BY class_id, user_id"),
    results: all<Record<string, unknown>>(d, "SELECT id, user_id, block_id, level, assignment_id, correct, total, score, created_at, items_json, log_json FROM results ORDER BY id"),
    assignments: all<Record<string, unknown>>(d, "SELECT id, class_id, block_id, level, count, due_date, note, created_by, created_at FROM assignments ORDER BY id"),
    states: all(d, "SELECT * FROM block_states"),
    sheets: all(d, "SELECT * FROM practice_sheets"),
    sessions: all(d, "SELECT * FROM sessions"),
  });
  const before = snapshot(db);
  db.close();

  db = openDatabase(file, { targetVersion: 6 }); // → Schema 6
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "6");
  assert.deepEqual(snapshot(db), before, "nichts verloren, IDs unverändert");
  assert.equal(get<{ kind: string }>(db, "SELECT kind FROM assignments WHERE id = 'as1'")!.kind, "block");
  assert.ok(all<{ kind: string }>(db, "SELECT kind FROM results").every((r) => r.kind === "block"));
  assert.equal(get<{ foreign_keys: number }>(db, "PRAGMA foreign_keys")!.foreign_keys, 1, "Fremdschlüssel wieder an");
  assert.deepEqual(all(db, "PRAGMA foreign_key_check"), []);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM users WHERE origin = 'demo'")!.n, 0, "keine Demo-Daten");
  // AUTOINCREMENT läuft weiter, Fremdschlüssel wirken weiter
  db.prepare("INSERT INTO results (user_id, block_id, level, correct, total, score, created_at) VALUES (?, 'daten-a', 1, 1, 1, 100, 'now')").run(student.user.id);
  assert.equal(get<{ id: number }>(db, "SELECT MAX(id) AS id FROM results")!.id, 4);
  db.prepare("DELETE FROM assignments WHERE id = 'as1'").run();
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results WHERE assignment_id IS NULL")!.n, 4, "ON DELETE SET NULL wirkt");
  db.close();
  // erneutes Öffnen ändert nichts
  db = openDatabase(file, { targetVersion: 6 });
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results")!.n, 4);
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

// ---------------------------------------------------------------------------
// Übungsblätter, Zuweisungen darauf, Ergebnisse, Dashboard

const wsTask = (blockId: string, level: number, answer = 7): Task =>
  ({ blockId, level, key: "k", steps: [{ instruction: "Rechne", content: [{ t: "text", parts: ["3 + 4 = ", { gap: "number", answer }] }], hint: "h", explanation: "e" }] }) as unknown as Task;
const newWorksheet = (over: Record<string, unknown> = {}) => ({
  title: "Blatt 1",
  intro: "Viel Erfolg",
  mode: "fixed",
  slug: null,
  published: false,
  items: [{ blockId: "daten-a", level: 1, task: wsTask("daten-a", 1) }, { blockId: "runden-stelle", level: 2, task: wsTask("runden-stelle", 2) }, { blockId: "daten-a", level: 2, task: wsTask("daten-a", 2) }],
  ...over,
});

async function setupApp() {
  const db = openDatabase(":memory:");
  seedDemoData(db, catalog);
  const app = createApp({ db, config: { ...config, demoMode: true, logRequests: false }, secret: "s", catalog });
  const json = { "Content-Type": "application/json" };
  const login = async (role: string) => {
    const res = await app.request("/api/demo-login", { method: "POST", headers: json, body: JSON.stringify({ role }) });
    return res.headers.getSetCookie().filter((c) => c.startsWith("ae_session=") && !c.includes("Max-Age=0")).pop()!.split(";")[0];
  };
  const req = (method: string, path: string, cookie?: string, body?: unknown) =>
    app.request(path, { method, headers: { ...(body !== undefined ? json : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  return { db, app, login, req };
}

test("Übungsblätter: validieren, CRUD, Rechte, öffentlich", async () => {
  const { db, login, req } = await setupApp();
  const teacher = await login("teacher");
  const student = await login("student");

  const bad: [Record<string, unknown>, number, RegExp][] = [
    [newWorksheet({ title: "" }), 400, /Titel/],
    [newWorksheet({ intro: "x".repeat(501) }), 400, /Hinweis/],
    [newWorksheet({ mode: "zufall" }), 400, /mode/],
    [newWorksheet({ items: [] }), 400, /1–30/],
    [newWorksheet({ items: Array.from({ length: 31 }, () => newWorksheet().items[0]) }), 400, /1–30/],
    [newWorksheet({ items: [{ blockId: "runden-grenzen", level: 1, task: wsTask("runden-grenzen", 1) }] }), 400, /noch keine Aufgaben/],
    [newWorksheet({ items: [{ blockId: "runden-stelle", level: 3, task: wsTask("runden-stelle", 3) }] }), 400, /Stufe 3/],
    [newWorksheet({ items: [{ blockId: "daten-a", level: 1, task: { steps: [{ content: [{ t: "text", parts: ["ohne Lücke"] }] }] } }] }), 400, /keine Lücke/],
    [newWorksheet({ items: [{ blockId: "daten-a", level: 1, task: "nix" }] }), 400, /Aufgabe fehlt/],
    [newWorksheet({ slug: "A B" }), 400, /Adresse/],
    [newWorksheet({ intro: "x".repeat(450), items: Array.from({ length: 30 }, () => ({ blockId: "daten-a", level: 1, task: { ...wsTask("daten-a", 1), intro: [{ t: "text", parts: ["y".repeat(14_000)] }] } })) }), 413, /zu groß/],
  ];
  for (const [body, status, message] of bad) {
    const res = await req("POST", "/api/worksheets", teacher, body);
    assert.equal(res.status, status, String(message));
    assert.match(((await res.json()) as { error: string }).error, message);
  }
  assert.equal((await req("POST", "/api/worksheets", student, newWorksheet())).status, 403);
  assert.equal((await req("GET", "/api/worksheets")).status, 401);

  const created = await req("POST", "/api/worksheets", teacher, newWorksheet({ slug: "blatt-eins", published: false }));
  assert.equal(created.status, 201);
  const ws = (await created.json()) as Worksheet;
  assert.equal(ws.editable, true);
  assert.equal(ws.items.length, 3);
  assert.equal(ws.items[1].task.blockId, "runden-stelle");
  assert.equal((await req("GET", "/api/worksheets/public/blatt-eins")).status, 404, "unveröffentlicht");
  assert.equal((await req("POST", "/api/worksheets", teacher, newWorksheet({ slug: "blatt-eins" }))).status, 409);

  const updated = (await (await req("PUT", `/api/worksheets/${ws.id}`, teacher, newWorksheet({ slug: "blatt-eins", published: true, title: "Blatt 1 (neu)" }))).json()) as Worksheet;
  assert.equal(updated.title, "Blatt 1 (neu)");
  const pub = await req("GET", "/api/worksheets/public/blatt-eins");
  assert.equal(pub.status, 200);
  assert.equal(pub.headers.get("cache-control"), "public, max-age=60");
  const pubText = await pub.text();
  assert.ok(!pubText.includes("editable") && !pubText.includes("demo-teacher") && !pubText.includes("Frau Demo"));

  // Schüler:in: nur wenn der eigenen Klasse zugewiesen
  assert.equal((await req("GET", `/api/worksheets/${ws.id}`, student)).status, 404);
  const assignRes = await req("POST", "/api/assignments", teacher, { classId: "demo-class-5a", kind: "worksheet", worksheetId: ws.id, level: 1, count: 99, dueDate: null });
  assert.equal(assignRes.status, 201);
  const assignment = (await assignRes.json()) as { id: string; kind: string; count: number; title: string; blockId: string | null; worksheetId: string };
  assert.deepEqual([assignment.kind, assignment.count, assignment.title, assignment.blockId, assignment.worksheetId], ["worksheet", 3, "Blatt 1 (neu)", null, ws.id]);
  const forStudent = await req("GET", `/api/worksheets/${ws.id}`, student);
  assert.equal(forStudent.status, 200);
  assert.ok(!("editable" in ((await forStudent.json()) as Worksheet)));

  // fremde Lehrkraft
  provisionUser(db, { sub: "t2", name: "Andere", roles: ["Lehrer"] }, options);
  const other = get<{ id: string }>(db, "SELECT id FROM users WHERE sub = 't2'")!.id;
  db.prepare("UPDATE worksheets SET owner_id = ? WHERE id = ?").run(other, ws.id);
  assert.equal((await req("GET", `/api/worksheets/${ws.id}`, teacher)).status, 404);
  assert.equal((await req("PUT", `/api/worksheets/${ws.id}`, teacher, newWorksheet())).status, 404);
  assert.equal((await req("DELETE", `/api/worksheets/${ws.id}`, teacher)).status, 404);
  assert.equal((await req("POST", "/api/assignments", teacher, { classId: "demo-class-5a", kind: "worksheet", worksheetId: ws.id, level: 1, count: 3, dueDate: null })).status, 400, "nur eigene Blätter zuweisen");
  assert.deepEqual((await (await req("GET", "/api/worksheets", teacher)).json()) as Worksheet[], [], "Liste nur eigene");
});

test("Übungsblatt-Runde: Blockstände je Aufgabe, Zuweisung, bestScore/rounds, Runs, Löschen", async () => {
  const { db, login, req } = await setupApp();
  const teacher = await login("teacher");
  const student = await login("student");
  const ws = (await (await req("POST", "/api/worksheets", teacher, newWorksheet({ title: "Mix" }))).json()) as Worksheet;
  const assignment = (await (await req("POST", "/api/assignments", teacher, { classId: "demo-class-5a", kind: "worksheet", worksheetId: ws.id, level: 1, count: 3, dueDate: null })).json()) as { id: string };

  const before = new Map((loadBlockStates(db, ["demo-student-1"], catalog).get("demo-student-1") ?? []).map((s) => [s.blockId, s]));
  const items = [
    { blockId: "daten-a", level: 1, outcome: "first" },
    { blockId: "runden-stelle", level: 3, outcome: "failed" }, // Stufe wird auf [1, 2] begrenzt
    { blockId: "daten-a", level: 1, outcome: "first" },
  ];
  const res = await req("POST", "/api/results", student, { kind: "worksheet", worksheetId: ws.id, level: 1, assignmentId: assignment.id, items });
  assert.equal(res.status, 200);
  const first = (await res.json()) as StoredBlockState;
  assert.equal(first.blockId, "daten-a", "Antwort: Stand des Blocks der ersten Aufgabe");
  const after = new Map(loadBlockStates(db, ["demo-student-1"], catalog).get("demo-student-1")!.map((s) => [s.blockId, s]));
  for (const [id, blockItems] of [["daten-a", [items[0], items[2]]], ["runden-stelle", [{ ...items[1], level: 2 }]]] as const) {
    const block = catalog.get(id)!;
    const base = before.get(id) ?? { ...initialBlockState(block, blockItems[0].level as Level), sessions: 0 };
    const expected = { ...applyRun(base, blockItems.map((i) => ({ level: i.level as Level, outcome: i.outcome as "first" })), block), sessions: base.sessions + 1 };
    assert.deepEqual({ ...after.get(id)!, lastPracticed: null }, { ...expected, lastPracticed: null }, id);
  }
  const row = get<{ kind: string; block_id: string | null; worksheet_id: string; title: string; score: number }>(db, "SELECT * FROM results ORDER BY id DESC LIMIT 1")!;
  assert.deepEqual([row.kind, row.block_id, row.worksheet_id, row.title], ["worksheet", null, ws.id, "Mix"]);

  // zweite, bessere Runde
  await req("POST", "/api/results", student, { kind: "worksheet", worksheetId: ws.id, level: 1, assignmentId: assignment.id, items: items.map((i) => ({ ...i, outcome: "first" })) });
  const mine = ((await (await req("GET", "/api/assignments", student)).json()) as StudentAssignment[]).find((a) => a.id === assignment.id)!;
  assert.equal(mine.done, true);
  assert.equal(mine.rounds, 2);
  assert.equal(mine.bestScore, 100);
  assert.equal(mine.title, "Mix");
  const blockAssignment = ((await (await req("GET", "/api/assignments", student)).json()) as StudentAssignment[]).find((a) => a.kind === "block")!;
  assert.equal(typeof blockAssignment.title, "string");
  assert.ok(blockAssignment.title.length > 0);

  // Fehler: unfertiger Block, fremdes Blatt, Blatt nicht zugewiesen
  assert.equal((await req("POST", "/api/results", student, { kind: "worksheet", worksheetId: ws.id, level: 1, items: [{ blockId: "runden-grenzen", level: 1, outcome: "first" }] })).status, 400);
  assert.equal((await req("POST", "/api/results", student, { kind: "worksheet", worksheetId: "gibts-nicht", level: 1, items })).status, 404);
  const unassigned = (await (await req("POST", "/api/worksheets", teacher, newWorksheet({ title: "Geheim" }))).json()) as Worksheet;
  assert.equal((await req("POST", "/api/results", student, { kind: "worksheet", worksheetId: unassigned.id, level: 1, items })).status, 404);
  // Lehrkraft: nur berechnen
  const count = get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results")!.n;
  assert.equal((await req("POST", "/api/results", teacher, { kind: "worksheet", worksheetId: ws.id, level: 1, items })).status, 200);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results")!.n, count);

  // Runs mit worksheetId-Filter
  const runs = (await (await req("GET", `/api/classes/demo-class-5a/students/demo-student-1/runs?worksheetId=${ws.id}`, teacher)).json()) as RunDetail[];
  assert.equal(runs.length, 2);
  assert.ok(runs.every((r) => r.kind === "worksheet" && r.worksheetId === ws.id && r.blockId === null && r.title === "Mix"));
  assert.equal(runs[0].items[0].blockId, "daten-a");
  const blockRuns = (await (await req("GET", "/api/classes/demo-class-5a/students/demo-student-1/runs?blockId=runden-stelle", teacher)).json()) as RunDetail[];
  assert.ok(blockRuns.every((r) => r.kind === "block" && r.title !== ""));

  // Löschen: Zuweisung weg, Ergebnisse bleiben mit gespeichertem Titel
  assert.equal((await req("DELETE", `/api/worksheets/${ws.id}`, teacher)).status, 200);
  assert.equal(get(db, "SELECT 1 FROM assignments WHERE id = ?", assignment.id), undefined);
  const kept = (await (await req("GET", `/api/classes/demo-class-5a/students/demo-student-1/runs?worksheetId=${ws.id}`, teacher)).json()) as RunDetail[];
  assert.equal(kept.length, 2);
  assert.equal(kept[0].title, "Mix");
  assert.equal(kept[0].assignmentId, null);
  assert.equal((await req("GET", `/api/worksheets/${ws.id}`, student)).status, 404);
});

test("Dashboard: Inhalte und Rechte", async () => {
  const { db, login, req } = await setupApp();
  const teacher = await login("teacher");
  const student = await login("student");
  assert.equal((await req("GET", "/api/dashboard", student)).status, 403);
  assert.equal((await req("GET", "/api/dashboard")).status, 401);

  const now = new Date();
  const tomorrow = localDate(now, 0); // heute fällig: erst am Fälligkeitstag zählt „noch nicht begonnen“
  // Zuweisung fällig heute: niemand hat angefangen → „not-started“ für alle Kinder
  const soon = (await (await req("POST", "/api/assignments", teacher, { classId: "demo-class-5a", kind: "block", blockId: "daten-b", level: 1, count: 5, dueDate: tomorrow })).json()) as { id: string };
  // schwache Runde bei einer Zuweisung → „low-score“
  await req("POST", "/api/results", student, { blockId: "daten-b", level: 1, assignmentId: soon.id, items: [{ level: 1, outcome: "failed" }, { level: 1, outcome: "failed" }, { level: 1, outcome: "second" }] });
  // viel Aktivität für Lina diese Woche
  for (let i = 0; i < 3; i++) await req("POST", "/api/results", student, { blockId: "daten-a", level: 1, items: Array.from({ length: 10 }, () => ({ level: 1, outcome: "first" })) });

  const dash = (await (await req("GET", "/api/dashboard", teacher)).json()) as TeacherDashboard;
  assert.equal(dash.classes.length, 1);
  assert.equal(dash.classes[0].id, "demo-class-5a");
  assert.ok(dash.classes[0].activeThisWeek >= 1);
  assert.ok(dash.classes[0].openAssignments >= 1);
  const soonA = dash.assignments.find((a) => a.id === soon.id)!;
  assert.equal(soonA.className, "5a");
  assert.equal(soonA.doneCount, 1);
  assert.equal(soonA.averageScore, 17);
  assert.equal(soonA.studentCount, 10);
  assert.ok(dash.assignments.length <= 50);
  assert.equal(dash.mostActive[0].studentId, "demo-student-1");
  assert.ok(dash.mostActive[0].tasks >= 30);
  assert.ok(dash.mostActive.length <= 5);
  assert.equal(dash.recent.length, Math.min(80, get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results")!.n));
  assert.equal(dash.recent[0].studentName, "Lina K.");
  assert.equal(dash.recent[0].title, catalog.get("daten-a")!.title);
  for (let i = 1; i < dash.recent.length; i++) assert.ok(dash.recent[i - 1].at >= dash.recent[i].at);
  assert.ok(dash.attention.length <= 10);
  assert.ok(dash.attention.some((a) => a.reason === "not-started" && a.assignmentId === soon.id && a.studentId !== "demo-student-1"));
  assert.ok(dash.attention.some((a) => a.reason === "low-score" && a.studentId === "demo-student-1" && a.bestScore === 17));
  assert.ok(!dash.attention.some((a) => a.reason === "not-started" && a.studentId === "demo-student-1" && a.assignmentId === soon.id));

  // andere Lehrkraft sieht nichts von dieser Klasse; fremde Kinder erscheinen nicht
  provisionUser(db, { sub: "t9", name: "Fremd", roles: ["Lehrer"], groups: { "20001": iservGroups["20001"] } }, options);
  db.prepare("INSERT INTO users (id, name, role, origin, created_at) VALUES ('fremd', 'Fremdes Kind', 'student', 'csv', 'x')").run();
  db.prepare("INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at) VALUES ('fremd', 'block', 'daten-a', 1, 99, 99, 100, ?)").run(new Date().toISOString());
  const again = (await (await req("GET", "/api/dashboard", teacher)).json()) as TeacherDashboard;
  assert.ok(!JSON.stringify(again).includes("Fremdes Kind"));
});

// ---------------------------------------------------------------------------
// Klassen-Zugriff: Owner, Freigaben, IServ-Mitglied ohne Zugriff

test("Migration 6 → 7/8 mit echten Daten: Owner aus ältester Zuweisung, manuell = Ersteller, sonst keiner", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-physik-v6-"));
  const file = path.join(dir, "prod.sqlite");
  let db = openDatabase(file, { targetVersion: 6 });
  const groups6b = { "20002": { id: 20002, uuid: "uuid-6b", act: "klasse.6b", name: "Klasse 6b" } };
  const a = provisionUser(db, { sub: "ta", name: "Frau A", roles: ["Lehrer"], groups: { ...groups6b, "20001": iservGroups["20001"] } }, options);
  const b = provisionUser(db, { sub: "tb", name: "Herr B", roles: ["Lehrer"], groups: { "20001": iservGroups["20001"] } }, options);
  const s1 = provisionUser(db, { sub: "s1", name: "Kind Eins", groups: { "20001": iservGroups["20001"] } }, options);
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const k6b = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 6b'")!.id;
  db.prepare("INSERT INTO classes (id, name, grade, source, created_at) VALUES ('man', 'Förder', NULL, 'manual', 'x')").run();
  db.prepare("INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES ('man', ?, 'teacher', 'manual', 'x')").run(a.user.id);
  db.prepare("INSERT INTO assignments (id, class_id, kind, block_id, level, count, created_by, created_at) VALUES ('late', ?, 'block', 'daten-a', 1, 5, ?, '2026-09-22')").run(k5a, a.user.id);
  db.prepare("INSERT INTO assignments (id, class_id, kind, block_id, level, count, created_by, created_at) VALUES ('early', ?, 'block', 'daten-a', 1, 5, ?, '2026-09-20')").run(k5a, b.user.id);
  db.prepare("INSERT INTO results (user_id, kind, block_id, level, assignment_id, correct, total, score, created_at) VALUES (?, 'block', 'daten-a', 1, 'early', 3, 4, 75, 'x')").run(s1.user.id);
  const snap = (d: typeof db) => ({
    users: all(d, "SELECT * FROM users ORDER BY id"),
    classes: all(d, "SELECT id, name, grade, source, iserv_key, created_at FROM classes ORDER BY id"),
    memberships: all(d, "SELECT * FROM memberships ORDER BY class_id, user_id"),
    assignments: all(d, "SELECT id, class_id, kind, block_id, worksheet_id, level, count, due_date, note, created_by, created_at FROM assignments ORDER BY id"),
    results: all(d, "SELECT id, user_id, kind, block_id, worksheet_id, title, level, assignment_id, correct, total, score, created_at, items_json, log_json FROM results ORDER BY id"),
  });
  const before = snap(db);
  db.close();
  db = openDatabase(file); // → aktuelles Schema (7 bis 12)
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "48");
  assert.deepEqual(snap(db), before, "alle Daten unverändert");
  const owner = (id: string) => get<{ owner_id: string | null }>(db, "SELECT owner_id FROM classes WHERE id = ?", id)!.owner_id;
  assert.equal(owner(k5a), b.user.id, "Ersteller der ältesten Zuweisung");
  assert.equal(owner(k6b), null, "ohne Zuweisung kein Owner");
  assert.equal(owner("man"), a.user.id, "manuelle Klasse: Ersteller");
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM class_shares")!.n, 0);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results WHERE sheet_id IS NULL")!.n, 1, "neue Spalte sheet_id leer");
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM sheet_classes")!.n, 0);
  assert.equal(get<{ foreign_keys: number }>(db, "PRAGMA foreign_keys")!.foreign_keys, 1);
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

/** Sitzung direkt anlegen (für Konten ohne Demo-Anmeldung). */
function sessionFor(db: ReturnType<typeof openDatabase>, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  db.prepare("INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)")
    .run(crypto.createHash("sha256").update(id).digest("hex"), userId, nowIsoTest(), "2999-01-01T00:00:00.000Z", nowIsoTest());
  return `ae_session=${id}`;
}
const nowIsoTest = () => new Date().toISOString();

async function accessWorld() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog, builtinSheets: [builtin] });
  const g5a = { "20001": iservGroups["20001"] };
  const g6b = { "20002": { id: 20002, uuid: "uuid-6b", act: "klasse.6b", name: "Klasse 6b" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) =>
    provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    owner: mk("o", "Owner", true, { ...g5a, ...g6b }),
    edit: mk("e", "Edit", true, g5a),
    view: mk("v", "View", true, g5a),
    member: mk("m", "Mitglied", true, { ...g5a, ...g6b }),
    foreign: mk("f", "Fremd", true, {}),
    student: mk("s", "Kind Klasse", false, g5a),
    student6b: mk("s6", "Kind Sechs", false, g6b),
  };
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const k6b = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 6b'")!.id;
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const json = { "Content-Type": "application/json" };
  const req = (who: keyof typeof ids | null, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { ...(body !== undefined ? json : {}), ...(who ? { Cookie: cookie[who] } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  return { db, ids, k5a, k6b, req };
}

test("Klassen-Zugriff: Rechte-Matrix für alle Klassen-Endpunkte", async () => {
  const { db, ids, k5a, req } = await accessWorld();
  // Owner übernimmt und gibt frei
  assert.equal((await req("owner", "POST", `/api/classes/${k5a}/claim`)).status, 200);
  assert.equal((await req("owner", "PUT", `/api/classes/${k5a}/sharing`, { teacherId: ids.edit, access: "edit" })).status, 200);
  assert.equal((await req("owner", "PUT", `/api/classes/${k5a}/sharing`, { teacherId: ids.view, access: "view" })).status, 200);
  const newAssignment = { classId: k5a, kind: "block", blockId: "daten-a", level: 1, count: 5, dueDate: null };
  const ownerAssignment = (await (await req("owner", "POST", "/api/assignments", newAssignment)).json()) as { id: string };
  // Kind übt → Daten vorhanden
  await req("student", "POST", "/api/results", { blockId: "daten-a", level: 1, assignmentId: ownerAssignment.id, items: [{ level: 1, outcome: "first" }] });

  // GET /api/classes: access, ownerName, canAssign, studentCount
  const classesOf = async (who: "owner" | "edit" | "view" | "member" | "foreign") =>
    ((await (await req(who, "GET", "/api/classes")).json()) as ClassInfo[]).find((c) => c.id === k5a);
  const expected = { owner: ["owner", true, 1], edit: ["shared-edit", true, 1], view: ["shared-view", false, 1], member: ["none", false, 0] } as const;
  for (const [who, [access, canAssign, count]] of Object.entries(expected)) {
    const info = (await classesOf(who as "owner"))!;
    assert.deepEqual([info.access, info.canAssign, info.studentCount, info.ownerName], [access, canAssign, count, "Owner"], who);
  }
  assert.equal(await classesOf("foreign"), undefined, "fremde Lehrkraft sieht die Klasse nicht");

  const matrix: [string, string, unknown, Record<string, number>][] = [
    ["GET", `/api/classes/${k5a}/progress`, undefined, { owner: 200, edit: 200, view: 200, member: 403, foreign: 404 }],
    ["GET", `/api/classes/${k5a}/students/${ids.student}/runs`, undefined, { owner: 200, edit: 200, view: 200, member: 403, foreign: 404 }],
    ["POST", `/api/classes/${k5a}/roster`, { csv: "Vorname;Nachname\nNeu;Kind" }, { owner: 200, edit: 200, view: 403, member: 403, foreign: 404 }],
    ["POST", "/api/assignments", newAssignment, { owner: 201, edit: 201, view: 403, member: 403, foreign: 404 }],
    ["GET", `/api/classes/${k5a}/sharing`, undefined, { owner: 200, edit: 403, view: 403, member: 403, foreign: 404 }],
    ["POST", `/api/classes/${k5a}/claim`, undefined, { owner: 409, edit: 409, view: 409, member: 409, foreign: 404 }],
  ];
  for (const [method, p, body, statuses] of matrix) {
    for (const [who, status] of Object.entries(statuses)) {
      const res = await req(who as "owner", method, p, body);
      assert.equal(res.status, status, `${who} ${method} ${p}`);
      if (who === "member" && status === 403 && p.includes("progress")) {
        assert.equal(((await res.json()) as { error: string }).error, "Diese Klasse wird von einer anderen Lehrkraft betreut.");
      }
    }
  }
  // Mitglied ohne Zugriff sieht keine Namen/Zuweisungen
  const memberAssignments = (await (await req("member", "GET", "/api/assignments")).json()) as unknown[];
  assert.equal(memberAssignments.length, 0);
  for (const who of ["owner", "edit", "view"] as const) {
    assert.ok(((await (await req(who, "GET", "/api/assignments")).json()) as { id: string }[]).some((a) => a.id === ownerAssignment.id), who);
  }
  // Dashboard
  for (const who of ["owner", "edit", "view"] as const) {
    const dash = (await (await req(who, "GET", "/api/dashboard")).json()) as TeacherDashboard;
    assert.deepEqual(dash.classes.map((c) => c.id), [k5a], who);
    assert.ok(dash.recent.some((r) => r.studentName === "Kind Klasse"), who);
  }
  for (const who of ["member", "foreign"] as const) {
    const dash = (await (await req(who, "GET", "/api/dashboard")).json()) as TeacherDashboard;
    assert.equal(dash.classes.length, 0, who);
    assert.ok(!JSON.stringify(dash).includes("Kind Klasse"), who);
  }
  // Zuweisung löschen: shared-edit nur eigene; view/member nicht; Owner alle
  const editAssignment = (await (await req("edit", "POST", "/api/assignments", newAssignment)).json()) as { id: string };
  assert.equal((await req("edit", "DELETE", `/api/assignments/${ownerAssignment.id}`)).status, 403);
  assert.equal((await req("view", "DELETE", `/api/assignments/${editAssignment.id}`)).status, 403);
  assert.equal((await req("member", "DELETE", `/api/assignments/${editAssignment.id}`)).status, 404);
  assert.equal((await req("foreign", "DELETE", `/api/assignments/${editAssignment.id}`)).status, 404);
  assert.equal((await req("edit", "DELETE", `/api/assignments/${editAssignment.id}`)).status, 200);
  assert.equal((await req("owner", "DELETE", `/api/assignments/${ownerAssignment.id}`)).status, 200);
  // Schüler:innen-Sicht unverändert
  const studentClasses = (await (await req("student", "GET", "/api/classes")).json()) as ClassInfo[];
  assert.equal(studentClasses[0].studentCount, 2);
  assert.equal(studentClasses[0].access, "none");
  void db;
});

test("Klassen-Zugriff: Auto-Übernahme bei erster Zuweisung (auch gleichzeitig), claim/release/sharing/transfer", async () => {
  const { db, ids, k5a, k6b, req } = await accessWorld();
  const assign = (who: "owner" | "member" | "edit", classId: string) =>
    req(who, "POST", "/api/assignments", { classId, kind: "block", blockId: "daten-a", level: 1, count: 5, dueDate: null });
  const ownerOf = (id: string) => get<{ owner_id: string | null }>(db, "SELECT owner_id FROM classes WHERE id = ?", id)!.owner_id;

  // Klasse ohne Owner: zwei Mitglieder weisen „gleichzeitig“ zu → genau eine:r wird Owner
  assert.equal(ownerOf(k6b), null);
  const [r1, r2] = await Promise.all([assign("member", k6b), assign("owner", k6b)]);
  assert.deepEqual([r1.status, r2.status].sort(), [201, 403]);
  const winner = r1.status === 201 ? ids.member : ids.owner;
  assert.equal(ownerOf(k6b), winner);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM assignments WHERE class_id = ?", k6b)!.n, 1, "Verlierer:in legt keine Zuweisung an");
  // ungültige Zuweisung übernimmt die Klasse nicht
  assert.equal((await req("owner", "POST", "/api/assignments", { classId: k5a, kind: "block", blockId: "gibts-nicht", level: 1, count: 5, dueDate: null })).status, 400);
  assert.equal(ownerOf(k5a), null);

  // claim / release
  assert.equal((await req("owner", "POST", `/api/classes/${k5a}/claim`)).status, 200);
  assert.equal(ownerOf(k5a), ids.owner);
  assert.equal((await req("member", "POST", `/api/classes/${k5a}/claim`)).status, 409);
  await req("owner", "PUT", `/api/classes/${k5a}/sharing`, { teacherId: ids.view, access: "view" });
  const released = (await (await req("owner", "POST", `/api/classes/${k5a}/release`)).json()) as ClassInfo;
  assert.deepEqual([released.access, released.ownerName, released.canAssign], ["none", null, true]);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM class_shares WHERE class_id = ?", k5a)!.n, 0, "Freigaben enden");
  assert.equal((await req("view", "GET", `/api/classes/${k5a}/progress`)).status, 403);
  assert.equal((await req("member", "POST", `/api/classes/${k5a}/release`)).status, 403);

  // sharing
  assert.equal((await req("owner", "POST", `/api/classes/${k5a}/claim`)).status, 200);
  const sharing = (await (await req("owner", "GET", `/api/classes/${k5a}/sharing`)).json()) as ClassSharing;
  assert.equal(sharing.owner?.teacherId, ids.owner);
  assert.ok(!sharing.candidates.some((c) => c.teacherId === ids.owner), "nicht sich selbst");
  const firstOutside = sharing.candidates.findIndex((c) => !c.inClassGroup);
  assert.ok(firstOutside > 0 && sharing.candidates.slice(firstOutside).every((c) => !c.inClassGroup), "Gruppenmitglieder zuerst");
  assert.ok(sharing.candidates.some((c) => c.teacherId === ids.foreign && !c.inClassGroup));
  assert.ok(!sharing.candidates.some((c) => c.teacherId === ids.student), "keine Schüler:innen");
  for (const body of [{ teacherId: ids.owner, access: "view" }, { teacherId: ids.student, access: "view" }, { teacherId: ids.edit, access: "admin" }]) {
    assert.equal((await req("owner", "PUT", `/api/classes/${k5a}/sharing`, body)).status, 400, JSON.stringify(body));
  }
  let shared = (await (await req("owner", "PUT", `/api/classes/${k5a}/sharing`, { teacherId: ids.foreign, access: "view" })).json()) as ClassSharing;
  assert.deepEqual(shared.shares.map((s) => [s.name, s.access]), [["Fremd", "view"]]);
  assert.equal((await req("foreign", "GET", `/api/classes/${k5a}/progress`)).status, 200, "Freigabe auch ohne IServ-Mitgliedschaft");
  shared = (await (await req("owner", "PUT", `/api/classes/${k5a}/sharing`, { teacherId: ids.foreign, access: "edit" })).json()) as ClassSharing;
  assert.deepEqual(shared.shares.map((s) => s.access), ["edit"]);
  shared = (await (await req("owner", "PUT", `/api/classes/${k5a}/sharing`, { teacherId: ids.foreign, access: null })).json()) as ClassSharing;
  assert.equal(shared.shares.length, 0);
  assert.equal((await req("foreign", "GET", `/api/classes/${k5a}/progress`)).status, 404);

  // transfer
  await req("owner", "PUT", `/api/classes/${k5a}/sharing`, { teacherId: ids.edit, access: "edit" });
  assert.equal((await req("owner", "POST", `/api/classes/${k5a}/transfer`, { teacherId: ids.student })).status, 400);
  assert.equal((await req("edit", "POST", `/api/classes/${k5a}/transfer`, { teacherId: ids.member })).status, 403);
  const after = (await (await req("owner", "POST", `/api/classes/${k5a}/transfer`, { teacherId: ids.edit })).json()) as ClassInfo;
  assert.equal(after.access, "none");
  assert.equal(after.ownerName, "Edit");
  assert.equal(ownerOf(k5a), ids.edit);
  assert.equal(get(db, "SELECT 1 FROM class_shares WHERE class_id = ? AND teacher_id = ?", k5a, ids.edit), undefined, "Freigabe des Ziels entfällt");
  assert.equal((await req("owner", "GET", `/api/classes/${k5a}/progress`)).status, 403, "bisheriger Owner verliert den Zugriff");
  assert.equal((await req("edit", "GET", `/api/classes/${k5a}/sharing`)).status, 200);

  // Verlust der IServ-Mitgliedschaft: Owner-Status bleibt
  provisionUser(db, { sub: "e", name: "Edit", roles: ["Lehrer"], groups: {} }, options);
  assert.equal(ownerOf(k5a), ids.edit);
  assert.equal((await req("edit", "GET", `/api/classes/${k5a}/progress`)).status, 200);
});

// ---------------------------------------------------------------------------
// Übungsseiten für Klassen (freiwilliges Üben)

test("Übungsseiten für Klassen: Rechte, fremde Freigaben, Schüler:innen-Sicht, Ergebnisse, Löschen", async () => {
  const { db, ids, k5a, k6b, req } = await accessWorld();
  await req("owner", "POST", `/api/classes/${k5a}/claim`);
  await req("owner", "PUT", `/api/classes/${k5a}/sharing`, { teacherId: ids.edit, access: "edit" });
  await req("owner", "PUT", `/api/classes/${k5a}/sharing`, { teacherId: ids.view, access: "view" });
  const own = (await (await req("owner", "POST", "/api/sheets", newSheet({ slug: "owner-seite", published: false }))).json()) as PracticeSheet;
  assert.deepEqual(own.classIds, []);
  const rows = () => all<{ sheet_id: string; class_id: string; teacher_id: string }>(db, "SELECT sheet_id, class_id, teacher_id FROM sheet_classes ORDER BY sheet_id, class_id").map((r) => ({ ...r }));
  const put = (who: "owner" | "edit" | "view" | "member" | "foreign" | "student", sheetId: string, classIds: unknown) =>
    req(who, "PUT", `/api/sheets/${sheetId}/classes`, { classIds });

  // Rechte: shared-view und none → 403, fremde/unsichtbare Klasse → 404, Schüler:in → 403, nichts geschrieben
  assert.equal((await put("view", "builtin-test", [k5a])).status, 403);
  assert.equal((await put("member", "builtin-test", [k5a])).status, 403);
  assert.equal((await put("foreign", "builtin-test", [k5a])).status, 404);
  assert.equal((await put("student", "builtin-test", [k5a])).status, 403);
  assert.equal((await put("owner", "builtin-test", "k5a")).status, 400);
  assert.equal((await put("edit", own.id, [k5a])).status, 404, "fremde Lehrkraft-Seite nicht freigebbar");
  assert.equal((await put("owner", "gibts-nicht", [k5a])).status, 404);
  assert.deepEqual(rows(), []);
  // Teilweise erlaubt → alles oder nichts (auch keine Übernahme der Klasse ohne Owner)
  assert.equal((await put("member", "builtin-test", [k6b, k5a])).status, 403);
  assert.equal(get<{ owner_id: string | null }>(db, "SELECT owner_id FROM classes WHERE id = ?", k6b)!.owner_id, null);
  assert.deepEqual(rows(), []);

  // shared-edit gibt die eingebaute Seite frei; Owner gibt eigene Seite frei
  const byEdit = (await (await put("edit", "builtin-test", [k5a])).json()) as PracticeSheet;
  assert.deepEqual(byEdit.classIds, [k5a]);
  assert.equal(byEdit.source, "builtin");
  assert.deepEqual(((await (await put("owner", own.id, [k5a])).json()) as PracticeSheet).classIds, [k5a]);
  // Owner gibt dieselbe eingebaute Seite frei → schon vorhanden; Zeile der anderen Lehrkraft bleibt
  assert.deepEqual(((await (await put("owner", "builtin-test", [k5a])).json()) as PracticeSheet).classIds, [k5a]);
  assert.deepEqual(rows().find((r) => r.sheet_id === "builtin-test"), { sheet_id: "builtin-test", class_id: k5a, teacher_id: ids.edit });
  // Owner entfernt „seine“ Freigaben → fremde Zeile bleibt unberührt
  assert.deepEqual(((await (await put("owner", "builtin-test", [])).json()) as PracticeSheet).classIds, [k5a]);
  assert.equal(rows().filter((r) => r.sheet_id === "builtin-test").length, 1);
  // Freigabe zählt als Übernahme: Klasse ohne Owner, Lehrkraft ist Mitglied
  const claimed = (await (await put("member", "builtin-test", [k6b])).json()) as PracticeSheet;
  assert.deepEqual(claimed.classIds, [k6b]);
  assert.equal(get<{ owner_id: string }>(db, "SELECT owner_id FROM classes WHERE id = ?", k6b)!.owner_id, ids.member);

  // classIds in Lehrkraft-Antworten nur für Klassen mit eigenem Zugriff
  const listOf = async (who: "owner" | "view" | "member") => (await (await req(who, "GET", "/api/sheets")).json()) as PracticeSheet[];
  assert.deepEqual((await listOf("owner")).find((s) => s.id === "builtin-test")!.classIds, [k5a]);
  assert.deepEqual((await listOf("owner")).find((s) => s.id === own.id)!.classIds, [k5a]);
  assert.deepEqual((await listOf("view")).find((s) => s.id === "builtin-test")!.classIds, [k5a], "shared-view sieht die Freigabe");
  assert.deepEqual((await listOf("member")).find((s) => s.id === "builtin-test")!.classIds, [k6b], "nur eigene Klasse, nicht 5a");
  assert.deepEqual(((await (await req("owner", "GET", `/api/sheets/${own.id}`)).json()) as PracticeSheet).classIds, [k5a]);
  assert.equal((await req("edit", "GET", `/api/sheets/${own.id}`)).status, 404);

  // Schüler:innen: nur Seiten der eigenen Klassen (auch unveröffentlichte), neueste zuerst
  db.prepare("UPDATE sheet_classes SET created_at = '2026-01-01T00:00:00Z' WHERE sheet_id = 'builtin-test' AND class_id = ?").run(k5a);
  const mine = (await (await req("student", "GET", "/api/my-sheets")).json()) as ClassSheet[];
  assert.deepEqual(mine.map((m) => [m.sheet.id, m.classId, m.className]), [[own.id, k5a, "Klasse 5a"], ["builtin-test", k5a, "Klasse 5a"]]);
  assert.equal(mine[0].sheet.published, false, "auch unveröffentlicht");
  assert.ok(!JSON.stringify(mine).includes("runden-grenzen"), "nur fertige Blöcke");
  assert.ok(!("classIds" in mine[0].sheet) && !("editable" in mine[0].sheet));
  assert.equal((await req("student", "GET", `/api/my-sheets/${own.id}`)).status, 200);
  const other = (await (await req("student6b", "GET", "/api/my-sheets")).json()) as ClassSheet[];
  assert.deepEqual(other.map((m) => [m.sheet.id, m.classId]), [["builtin-test", k6b]]);
  assert.equal((await req("student6b", "GET", `/api/my-sheets/${own.id}`)).status, 404, "fremde Klasse");
  assert.deepEqual((await (await req("owner", "GET", "/api/my-sheets")).json()) as unknown[], []);
  assert.equal((await req("owner", "GET", `/api/my-sheets/${own.id}`)).status, 404);
  assert.equal((await req(null, "GET", "/api/my-sheets")).status, 401);
  // gelöschte eingebaute Seite wird übersprungen
  db.prepare("INSERT INTO sheet_classes (sheet_id, class_id, teacher_id, created_at) VALUES ('builtin-weg', ?, ?, '2027-01-01T00:00:00Z')").run(k5a, ids.owner);
  assert.equal(((await (await req("student", "GET", "/api/my-sheets")).json()) as ClassSheet[]).length, 2);

  // Ergebnis über eine Übungsseite: wie freies Üben, Blockstand fortgeschrieben, keine Zuweisung
  const assignment = (await (await req("owner", "POST", "/api/assignments", { classId: k5a, kind: "block", blockId: "daten-a", level: 1, count: 5, dueDate: null })).json()) as { id: string };
  const before = loadBlockStates(db, [ids.student], catalog).get(ids.student)?.find((s) => s.blockId === "daten-a");
  const res = await req("student", "POST", "/api/results", { blockId: "daten-a", level: 1, sheetId: own.id, assignmentId: assignment.id, items: [{ level: 1, outcome: "first" }, { level: 1, outcome: "first" }, { level: 1, outcome: "first" }] });
  assert.equal(res.status, 200);
  const progress = (await res.json()) as StoredBlockState;
  assert.equal(progress.sessions, (before?.sessions ?? 0) + 1);
  assert.equal(progress.mastered, 1);
  let last = get<{ sheet_id: string | null; assignment_id: string | null }>(db, "SELECT sheet_id, assignment_id FROM results ORDER BY id DESC LIMIT 1")!;
  assert.deepEqual([last.sheet_id, last.assignment_id], [own.id, null]);
  // nicht freigegebene Seite → Ergebnis zählt, sheet_id leer
  assert.equal((await req("student6b", "POST", "/api/results", { blockId: "daten-a", level: 1, sheetId: own.id, items: [{ level: 1, outcome: "first" }] })).status, 200);
  last = get(db, "SELECT sheet_id, assignment_id FROM results ORDER BY id DESC LIMIT 1")!;
  assert.equal(last.sheet_id, null);

  // Dashboard: 6b steht da, weil member sie betreut (betreute Klassen immer) – nicht wegen der Seiten-Freigabe
  const dashMember = (await (await req("member", "GET", "/api/dashboard")).json()) as TeacherDashboard;
  assert.deepEqual(dashMember.classes.map((c) => c.id), [k6b], "betreute 6b, auch nur mit Seite und ohne Zuweisung");
  const dashOwner = (await (await req("owner", "GET", "/api/dashboard")).json()) as TeacherDashboard;
  assert.deepEqual(dashOwner.classes.map((c) => c.id), [k5a]);
  assert.equal((await req("view", "GET", `/api/classes/${k5a}/progress`)).status, 200);
  assert.equal((await req("member", "GET", `/api/classes/${k5a}/progress`)).status, 403);

  // Löschen der Seite räumt die Freigaben auf; Ergebnisse bleiben
  assert.equal((await req("owner", "DELETE", `/api/sheets/${own.id}`)).status, 200);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM sheet_classes WHERE sheet_id = ?", own.id)!.n, 0);
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results WHERE sheet_id = ?", own.id)!.n, 1);
  assert.equal((await req("student", "GET", `/api/my-sheets/${own.id}`)).status, 404);
});

test("Dashboard: betreute Klasse erscheint auch ohne Zuweisung, ausgeblendete nicht", async () => {
  const { db, login, req } = await setupApp();
  const teacher = await login("teacher");
  const created = await req("POST", "/api/classes", teacher, { name: "7c", grade: 7 });
  assert.equal(created.status, 201);
  const { id } = (await created.json()) as { id: string };
  assert.equal(get(db, "SELECT 1 AS x FROM assignments WHERE class_id = ?", id), undefined, "noch nichts verteilt");
  const dash = (await (await req("GET", "/api/dashboard", teacher)).json()) as TeacherDashboard;
  assert.ok(dash.classes.some((c) => c.id === id), "betreute Klasse ohne Zuweisung steht in der Übersicht");
  db.prepare("INSERT INTO class_hidden (class_id, teacher_id, created_at) VALUES (?, (SELECT owner_id FROM classes WHERE id = ?), ?)").run(id, id, new Date().toISOString());
  const hidden = (await (await req("GET", "/api/dashboard", teacher)).json()) as TeacherDashboard;
  assert.ok(!hidden.classes.some((c) => c.id === id), "ausgeblendet bleibt ausgeblendet");
});
