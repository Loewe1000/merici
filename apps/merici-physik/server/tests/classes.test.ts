// Tests: Klassen ausblenden, von Hand angelegte Klassen löschen, Anlegen nur ohne SSO – npx tsx --test server/tests/classes.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import type { AppConfig, ClassInfo, TeacherDashboard } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const book = { chapters: [{ number: "1", sections: [{ number: "1.1", blocks: [{ id: "daten-a", coverage: "taught", levels: { 1: "x" } }] }] }] };
const catalog = buildCatalog(book, (id) => (id === "daten-a" ? { levels: [1] as Level[] } : undefined));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
}

function world(sso = false) {
  const db = openDatabase(":memory:");
  const cfg = { ...config, demoMode: false, logRequests: false, sso: { ...config.sso, enabled: sso } };
  const app = createApp({ db, config: cfg, secret: "s", catalog });
  const g = {
    "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" },
    "2": { id: 2, uuid: "u6b", act: "klasse.6b", name: "Klasse 6b" },
  };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true, g), other: mk("o", "Andere", true, { "1": g["1"] }), s: mk("s", "Kind", false, { "1": g["1"] }) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const k6b = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 6b'")!.id;
  return { db, req, ids, k5a, k6b };
}

test("Klassen: ausblenden je Lehrkraft, wieder einblenden, Übersicht ohne ausgeblendete", async () => {
  const { req, k5a, k6b } = world();
  const list = async (who: "t" | "other" = "t") => (await (await req(who, "GET", "/api/classes")).json()) as ClassInfo[];
  assert.ok((await list()).every((c) => c.hidden === false));
  // Übung aufgeben → Owner, erscheint in der Übersicht
  assert.equal((await req("t", "POST", "/api/assignments", { classId: k5a, blockId: "daten-a", level: 1, count: 5, dueDate: null })).status, 201);
  const board = async () => (await (await req("t", "GET", "/api/dashboard")).json()) as TeacherDashboard;
  assert.equal((await board()).classes.length, 1);

  const hidden = (await (await req("t", "PUT", `/api/classes/${k5a}/hidden`, { hidden: true })).json()) as ClassInfo;
  assert.equal(hidden.hidden, true);
  assert.equal(hidden.access, "owner", "Rechte bleiben");
  assert.equal((await list()).find((c) => c.id === k5a)!.hidden, true);
  assert.equal((await list("other")).find((c) => c.id === k5a)!.hidden, false, "nur für diese Lehrkraft");
  const b = await board();
  assert.equal(b.classes.length, 0, "Übersicht ohne ausgeblendete Klasse");
  assert.equal(b.assignments.length, 0);
  assert.equal((await req("t", "GET", `/api/classes/${k5a}/progress`)).status, 200, "Daten weiter erreichbar");
  // doppelt ausblenden ist harmlos
  assert.equal((await req("t", "PUT", `/api/classes/${k5a}/hidden`, { hidden: true })).status, 200);
  assert.equal((await req("t", "PUT", `/api/classes/${k5a}/hidden`, { hidden: "ja" })).status, 400);
  assert.equal((await req("t", "PUT", `/api/classes/gibts-nicht/hidden`, { hidden: true })).status, 404);
  assert.equal((await req("other", "PUT", `/api/classes/${k6b}/hidden`, { hidden: true })).status, 404, "fremde Klasse");
  assert.equal((await req("s", "PUT", `/api/classes/${k5a}/hidden`, { hidden: true })).status, 403);

  assert.equal(((await (await req("t", "PUT", `/api/classes/${k5a}/hidden`, { hidden: false })).json()) as ClassInfo).hidden, false);
  assert.equal((await board()).classes.length, 1);
});

test("Klassen: von Hand angelegte löschen (nur Owner), IServ-Klassen nicht; Anlegen nur ohne SSO", async () => {
  const { db, req, ids, k5a } = world();
  const created = (await (await req("t", "POST", "/api/classes", { name: "Förderkurs", grade: 5 })).json()) as ClassInfo;
  assert.equal(created.canDelete, true);
  assert.equal(created.source, "manual");
  const iserv = (await (await req("t", "GET", "/api/classes")).json() as ClassInfo[]).find((c) => c.id === k5a)!;
  assert.equal(iserv.canDelete, false);
  // Zuweisung + Ergebnis in der manuellen Klasse
  run(db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'student', 'manual', 'x')", created.id, ids.s);
  const assignment = (await (await req("t", "POST", "/api/assignments", { classId: created.id, blockId: "daten-a", level: 1, count: 5, dueDate: null })).json()) as { id: string };
  assert.equal((await req("s", "POST", "/api/results", { blockId: "daten-a", level: 1, assignmentId: assignment.id, items: [{ level: 1, outcome: "first" }] })).status, 200);
  run(db, "INSERT INTO class_hidden (teacher_id, class_id, created_at) VALUES (?, ?, 'x')", ids.t, created.id);

  assert.equal((await req("other", "DELETE", `/api/classes/${created.id}`)).status, 404, "fremde Lehrkraft");
  assert.equal((await req("s", "DELETE", `/api/classes/${created.id}`)).status, 403);
  // IServ-Klasse: auch als Owner nicht löschbar
  await req("t", "POST", `/api/classes/${k5a}/claim`);
  assert.equal((await req("t", "DELETE", `/api/classes/${k5a}`)).status, 400);

  assert.equal((await req("t", "DELETE", `/api/classes/${created.id}`)).status, 200);
  assert.equal(get(db, "SELECT 1 FROM classes WHERE id = ?", created.id), undefined);
  assert.equal(get(db, "SELECT 1 FROM assignments WHERE id = ?", assignment.id), undefined, "Zuweisungen weg");
  assert.equal(get(db, "SELECT 1 FROM class_hidden WHERE class_id = ?", created.id), undefined);
  const result = get<{ assignment_id: string | null }>(db, "SELECT assignment_id FROM results WHERE user_id = ?", ids.s)!;
  assert.equal(result.assignment_id, null, "Ergebnis bleibt, ohne Zuweisung");
  assert.ok(get(db, "SELECT 1 FROM block_states WHERE user_id = ?", ids.s), "Lernstand bleibt");
  assert.ok(get(db, "SELECT 1 FROM users WHERE id = ?", ids.s), "Kind bleibt");

  // mit SSO: Anlegen abgelehnt, Konfiguration sagt es der Oberfläche
  const sso = world(true);
  assert.equal((await sso.req("t", "POST", "/api/classes", { name: "Neu", grade: 5 })).status, 403);
  assert.equal(((await (await sso.req("t", "GET", "/api/config")).json()) as AppConfig).manualClasses, false);
  assert.equal(((await (await req("t", "GET", "/api/config")).json()) as AppConfig).manualClasses, true);
});

test("Unterrichtstage: setzen nur mit Bearbeitungsrecht, gelten für alle Lehrkräfte der Klasse, prüfen", async () => {
  const { db, req, ids, k5a, k6b } = world();
  const put = (who: "t" | "other" | "s", classId: string, days: unknown) => req(who, "PUT", `/api/classes/${classId}/lesson-days`, { days });
  const info = async (who: "t" | "other", classId: string) => ((await (await req(who, "GET", "/api/classes")).json()) as ClassInfo[]).find((c) => c.id === classId);

  // Klasse ohne Betreuung: Mitglied darf verteilen (übernimmt dann), setzen erst nach Übernahme
  assert.deepEqual((await info("t", k5a))!.lessonDays, [], "canAssign → Tage sichtbar (leer)");
  assert.equal((await put("t", k5a, [2, 4])).status, 403, "noch nicht übernommen");
  await req("t", "POST", `/api/classes/${k5a}/claim`);
  const saved = (await (await put("t", k5a, [4, 2, 2])).json()) as ClassInfo;
  assert.deepEqual(saved.lessonDays, [2, 4], "sortiert, ohne Doppelte");
  assert.equal(get<{ lesson_days: string }>(db, "SELECT lesson_days FROM classes WHERE id = ?", k5a)!.lesson_days, "[2,4]");

  // andere Lehrkraft (Mitglied ohne Zugriff): sieht die Tage nicht, darf nicht setzen
  assert.equal((await info("other", k5a))!.lessonDays, undefined, "ohne Zugriff keine Tage");
  assert.equal((await put("other", k5a, [1])).status, 403);
  // nur ansehen: sieht die Tage, darf nicht setzen
  assert.equal((await req("t", "PUT", `/api/classes/${k5a}/sharing`, { teacherId: ids.other, access: "view" })).status, 200);
  assert.deepEqual((await info("other", k5a))!.lessonDays, [2, 4], "gelten für alle Lehrkräfte der Klasse");
  assert.equal((await put("other", k5a, [1])).status, 403);
  // bearbeiten: darf setzen
  assert.equal((await req("t", "PUT", `/api/classes/${k5a}/sharing`, { teacherId: ids.other, access: "edit" })).status, 200);
  assert.deepEqual(((await (await put("other", k5a, [1, 3])).json()) as ClassInfo).lessonDays, [1, 3]);
  assert.deepEqual((await info("t", k5a))!.lessonDays, [1, 3]);

  // Kind, fremde Klasse, ungültige Tage
  assert.equal((await put("s", k5a, [2])).status, 403);
  assert.equal(((await (await req("s", "GET", "/api/classes")).json()) as ClassInfo[])[0].lessonDays, undefined, "Kinder bekommen keine Tage");
  assert.equal((await put("other", k6b, [2])).status, 404);
  for (const bad of [[0], [6], ["Di"], "2", null, [1, 2, 3, 4, 5, 1]]) assert.equal((await put("t", k5a, bad)).status, 400, JSON.stringify(bad));
  // leeren
  assert.deepEqual(((await (await put("t", k5a, [])).json()) as ClassInfo).lessonDays, []);
  assert.equal(get<{ lesson_days: string | null }>(db, "SELECT lesson_days FROM classes WHERE id = ?", k5a)!.lesson_days, null);
});

test("Migration 15: classes.lesson_days kommt dazu (NULL), bestehende Klassen bleiben", async () => {
  const fs = await import("node:fs");
  const os = await import("node:os");
  const path = await import("node:path");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-physik-v14-"));
  const file = path.join(dir, "prod.sqlite");
  let db = openDatabase(file, { targetVersion: 14 });
  provisionUser(db, { sub: "t", name: "Lehrer", roles: ["Lehrer"], groups: { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } } }, options);
  const cols = () => (db.prepare("PRAGMA table_info(classes)").all() as { name: string }[]).map((c) => c.name);
  assert.equal(cols().includes("lesson_days"), false);
  const before = db.prepare("SELECT * FROM classes").all();
  db.close();
  db = openDatabase(file);
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "48");
  assert.ok(cols().includes("lesson_days"));
  assert.deepEqual(db.prepare("SELECT * FROM classes").all().map((row) => ({ ...row })), before.map((row) => ({ ...row, lesson_days: null, grade_override: null, level: null, level_override: null })));
  db.close();
  db = openDatabase(file); // erneutes Öffnen ändert nichts
  assert.ok(cols().includes("lesson_days"));
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test("Jahrgang von Hand: setzen/zurücksetzen, Rechte wie Unterrichtstage, wirksam in ClassInfo, Sortierung und Kinder-Jahrgängen", async () => {
  const { db, req, ids, k5a, k6b } = world();
  const put = (who: "t" | "other" | "s", classId: string, grade: unknown) => req(who, "PUT", `/api/classes/${classId}/grade`, { grade });
  const list = async (who: "t" | "other" | "s") => (await (await req(who, "GET", "/api/classes")).json()) as ClassInfo[];
  const info = async (who: "t" | "other" | "s", classId: string) => (await list(who)).find((c) => c.id === classId);

  const auto = (await info("t", k5a))!;
  assert.deepEqual([auto.grade, auto.gradeAuto, auto.gradeOverride], [5, 5, null], "automatisch aus dem Namen");
  assert.equal((await put("t", k5a, 8)).status, 403, "noch nicht übernommen");
  await req("t", "POST", `/api/classes/${k5a}/claim`);
  await req("t", "POST", `/api/classes/${k6b}/claim`);

  const saved = (await (await put("t", k5a, 7)).json()) as ClassInfo;
  assert.deepEqual([saved.grade, saved.gradeAuto, saved.gradeOverride], [7, 5, 7]);
  assert.deepEqual({ ...get<object>(db, "SELECT grade, grade_override FROM classes WHERE id = ?", k5a) }, { grade: 5, grade_override: 7 });
  assert.deepEqual((await list("t")).map((c) => c.id), [k6b, k5a], "sortiert nach wirksamem Jahrgang (6 vor 7)");
  const progress = (await (await req("t", "GET", `/api/classes/${k5a}/progress`)).json()) as { classInfo: ClassInfo };
  assert.equal(progress.classInfo.grade, 7, "Lernstand nutzt den wirksamen Jahrgang");

  // Kind: wirksamer Jahrgang, aber ohne auto/override; Jahrgänge des Kindes (Buch) folgen dem Override
  const child = (await info("s", k5a))!;
  assert.equal(child.grade, 7);
  assert.equal("gradeAuto" in child || "gradeOverride" in child, false, "Kinder bekommen nur den wirksamen Jahrgang");
  assert.deepEqual(((await (await req("s", "GET", "/api/me")).json()) as { grades: number[] }).grades, [7]);

  // andere Lehrkraft: ohne Zugriff weder Felder noch Setzen; nur ansehen: sieht, darf nicht; bearbeiten: darf
  const none = (await info("other", k5a))!;
  assert.equal(none.grade, 7);
  assert.equal(none.gradeAuto, undefined, "ohne Zugriff keine Einstellungen");
  assert.equal((await put("other", k5a, 6)).status, 403);
  assert.equal((await req("t", "PUT", `/api/classes/${k5a}/sharing`, { teacherId: ids.other, access: "view" })).status, 200);
  assert.deepEqual([(await info("other", k5a))!.gradeAuto, (await info("other", k5a))!.gradeOverride], [5, 7]);
  assert.equal((await put("other", k5a, 6)).status, 403, "nur ansehen");
  assert.equal((await req("t", "PUT", `/api/classes/${k5a}/sharing`, { teacherId: ids.other, access: "edit" })).status, 200);
  assert.equal(((await (await put("other", k5a, 6)).json()) as ClassInfo).grade, 6);

  // Kind, fremde Klasse, ungültige Werte
  assert.equal((await put("s", k5a, 5)).status, 403);
  assert.equal((await put("other", k6b, 5)).status, 404, "fremde Klasse");
  assert.equal((await put("t", "gibts-nicht", 5)).status, 404);
  for (const bad of [4, 14, 5.5, "7", true, [7]]) assert.equal((await put("t", k5a, bad)).status, 400, JSON.stringify(bad));
  assert.equal((await req("t", "PUT", `/api/classes/${k5a}/grade`, {})).status, 400, "grade fehlt");
  assert.equal((await info("t", k5a))!.gradeOverride, 6, "unverändert nach Fehlern");

  // zurück auf automatisch
  const reset = (await (await put("t", k5a, null)).json()) as ClassInfo;
  assert.deepEqual([reset.grade, reset.gradeAuto, reset.gradeOverride], [5, 5, null]);
  assert.equal(get<{ grade_override: number | null }>(db, "SELECT grade_override FROM classes WHERE id = ?", k5a)!.grade_override, null);
});

test("Jahrgang von Hand: IServ-Abgleich schreibt nur den automatischen Jahrgang, nie den Override", async () => {
  const { db, req, k5a } = world();
  const put = (grade: number | null) => req("t", "PUT", `/api/classes/${k5a}/grade`, { grade });
  await req("t", "POST", `/api/classes/${k5a}/claim`);
  assert.equal((await put(8)).status, 200);
  const row = () => ({ ...get<object>(db, "SELECT name, grade, grade_override FROM classes WHERE id = ?", k5a) });

  // erneuter Login mit gleicher Gruppe
  provisionUser(db, { sub: "t", name: "Lehrer", roles: ["Lehrer"], groups: { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } } }, options);
  assert.deepEqual(row(), { name: "Klasse 5a", grade: 5, grade_override: 8 });
  // Gruppe umbenannt (neues Schuljahr): automatischer Jahrgang folgt, Override bleibt wirksam
  provisionUser(db, { sub: "t", name: "Lehrer", roles: ["Lehrer"], groups: { "1": { id: 1, uuid: "u5a", act: "klasse.6a", name: "Klasse 6a" } } }, options);
  assert.deepEqual(row(), { name: "Klasse 6a", grade: 6, grade_override: 8 });
  const info = ((await (await req("t", "GET", "/api/classes")).json()) as ClassInfo[]).find((c) => c.id === k5a)!;
  assert.deepEqual([info.grade, info.gradeAuto, info.gradeOverride], [8, 6, 8]);
  // Override zurücksetzen → wieder der Wert aus dem Namen
  assert.equal(((await (await put(null)).json()) as ClassInfo).grade, 6);
});

test("Migration 17: classes.grade_override kommt dazu (NULL), bestehende Klassen bleiben", async () => {
  const fs = await import("node:fs");
  const os = await import("node:os");
  const path = await import("node:path");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-physik-v16-"));
  const file = path.join(dir, "prod.sqlite");
  let db = openDatabase(file, { targetVersion: 16 });
  provisionUser(db, { sub: "t", name: "Lehrer", roles: ["Lehrer"], groups: { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } } }, options);
  run(db, "UPDATE classes SET lesson_days = '[2]'");
  const cols = () => (db.prepare("PRAGMA table_info(classes)").all() as { name: string }[]).map((c) => c.name);
  assert.equal(cols().includes("grade_override"), false);
  const before = db.prepare("SELECT * FROM classes").all();
  db.close();
  db = openDatabase(file);
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "48");
  assert.ok(cols().includes("grade_override"));
  assert.deepEqual(db.prepare("SELECT * FROM classes").all().map((row) => ({ ...row })), before.map((row) => ({ ...row, grade_override: null, level: null, level_override: null })));
  db.close();
  db = openDatabase(file); // erneutes Öffnen ändert nichts
  assert.ok(cols().includes("grade_override"));
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});
