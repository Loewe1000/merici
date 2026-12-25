// Tests: Simulations-Kurse auf dem Server (Paket @schule/kurse): Fortschritt der Kinder (/api/simkurs/progress), Freigaben der
// Lehrkraft über die Paket-Routen, Lernstand über den Physik-Katalog, Migration 43 → 44 – npx tsx --test server/tests/kurse.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { catalog as kursKatalog } from "../course-catalog.app.ts";
import { istErklaer } from "../../src/sim/kern/kurs.ts";
import { KURSE } from "../../src/sim/kurse.ts";
import { MAX_ATTEMPTS, MAX_DRAFT_CHARS } from "@schule/kurse/server/course-client-progress.ts";
import type { Level } from "../../src/content/types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = { grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a")] }] }] };
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));
const SECRET = "geheimes-sitzungsgeheimnis";

const mitSim = KURSE.filter((k) => k.sim !== null);
const kurs = mitSim[0]!;
const kapitel = kurs.kapitel[0]!;
const L1 = kapitel.level[0]!.id;
const L2 = kapitel.level[1]!.id;
const andererKurs = mitSim[1]!;
const FREMD = andererKurs.kapitel[0]!.level[0]!.id;

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
}

function world(cfg: Partial<typeof config> = {}) {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, coursesOpenByDefault: false, ...cfg }, secret: SECRET, catalog });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const g6b = { "1": { id: 2, uuid: "u6b", act: "klasse.6b", name: "Klasse 6b" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) =>
    provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true, g5a), other: mk("o", "Andere", true, g6b), s: mk("s", "Anna Beispiel", false, g5a), s2: mk("s2", "Ben Zweit", false, g5a) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const k6b = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 6b'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k5a);
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.other, k6b);
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: keyof typeof ids, method: string, p: string, body?: unknown, status = 200): Promise<T> => {
    const res = await req(who, method, p, body);
    const text = await res.text();
    assert.equal(res.status, status, `${method} ${p}: ${text}`);
    return JSON.parse(text) as T;
  };
  const release = (scope: string, targetIds: string[], studentIds?: string[]) =>
    json("t", "POST", `/api/classes/${k5a}/course/releases`, { scope, targetIds, ...(studentIds ? { studentIds } : {}) }, 201);
  const put = (who: keyof typeof ids, level: string, body: unknown, status = 200) => json<{ progress: Progress }>(who, "PUT", `/api/simkurs/progress/${level}`, body, status);
  return { db, ids, k5a, k6b, req, json, release, put };
}
interface Progress { taskId: string; version: number; completed: boolean; completedAt: string | null; attempts: number; bestSteps: number | null; hintLevelMax: number; conceptOk: boolean | null; conceptAnswer: number | null }
interface Standing { progress: Progress[]; access: { mode: string; openBy?: string; releasedTaskIds: string[]; unlockedTaskIds: string[]; visibleCourseIds: string[]; visibleChapterIds: string[]; openLabCourseIds: string[]; locked: Record<string, string> } }

test("Katalog: Kurs = Welt, Zusatz-Level sind keine Pflicht, Level- und Kapitel-IDs eindeutig, Verständnisfrage wird zur Prüffrage", () => {
  assert.equal(new Set(kursKatalog.levels.map((l) => l.id)).size, kursKatalog.levels.length);
  assert.equal(new Set(kursKatalog.chapters.map((c) => c.id)).size, kursKatalog.chapters.length);
  assert.equal(kursKatalog.levels.length, KURSE.reduce((n, k) => n + k.kapitel.reduce((m, c) => m + c.level.length, 0), 0));
  const chapter = kursKatalog.chapters.find((c) => c.id === kapitel.id)!;
  assert.equal(kursKatalog.courseOfChapter(chapter), kurs.id);
  assert.equal(kursKatalog.worldOfChapter(chapter), kurs.id);
  assert.equal(kursKatalog.worldTitle(kurs.id), kurs.titel);
  const zusatz = new Set(KURSE.flatMap((k) => k.kapitel.flatMap((kap) => kap.level.filter((l) => l.zusatz && kap.level.some((x) => !x.zusatz)).map((l) => l.id))));
  assert.ok(kursKatalog.levels.every((l) => kursKatalog.isPflicht(l) === !zusatz.has(l.id)));
  const mitFrage = kursKatalog.levels.find((l) => l.check)!;
  assert.equal(mitFrage.check!.options.some((o) => o.id === mitFrage.check!.correct), true);
});

test("Migration 43 → 44: leere und bestehende Datenbank bekommen die Kurs-Tabellen, Daten bleiben", () => {
  const tables = (db: Db) => all<{ name: string }>(db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'course_%'").map((r) => r.name).sort();
  const alle = ["course_attempts", "course_drafts", "course_homework", "course_homework_recipients", "course_labs", "course_progress", "course_releases"];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kurse-mig-"));
  const file = path.join(dir, "t.sqlite");
  // bestehende Datenbank im Stand 43, mit einer Person
  const alt = openDatabase(file, { targetVersion: 43 });
  assert.equal(get<{ value: string }>(alt, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "43");
  assert.deepEqual(tables(alt), []);
  const user = provisionUser(alt, { sub: "x", name: "Alt", groups: {} }, options).user.id;
  alt.close();
  // mit dem Code von heute öffnen: auf 44, Person bleibt, zweites Öffnen ändert nichts
  const neu = openDatabase(file);
  assert.equal(get<{ value: string }>(neu, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "48");
  assert.deepEqual(tables(neu), alle);
  assert.equal(get<{ n: number }>(neu, "SELECT COUNT(*) AS n FROM users WHERE id = ?", user)!.n, 1);
  neu.close();
  const nochmal = openDatabase(file);
  assert.deepEqual(tables(nochmal), alle);
  nochmal.close();
  fs.rmSync(dir, { recursive: true, force: true });
  // leere Datenbank direkt auf 44
  const db = openDatabase(":memory:");
  assert.deepEqual(tables(db), alle);
  // 'sim' ist eine zulässige Sprache der Entwürfe, andere unbekannte nicht
  const id = provisionUser(db, { sub: "y", name: "Neu", groups: {} }, options).user.id;
  run(db, "INSERT INTO course_drafts (user_id, task_id, version, language, source, updated_at) VALUES (?, 'x', 1, 'sim', '', '2026-01-01T00:00:00.000Z')", id);
  assert.throws(() => run(db, "INSERT INTO course_drafts (user_id, task_id, version, language, source, updated_at) VALUES (?, 'y', 1, 'cobol', '', '2026-01-01T00:00:00.000Z')", id));
});

test("Kind: ohne Freigabe gesperrt (GET zeigt nichts offen, PUT 403), mit Freigabe des Kurses speichert PUT", async () => {
  const w = world();
  const before = await w.json<Standing>("s", "GET", "/api/simkurs/progress");
  assert.equal(before.access.mode, "released");
  assert.deepEqual(before.access.unlockedTaskIds, []);
  assert.equal(before.access.locked[L1], "not_released");
  const denied = await w.req("s", "PUT", `/api/simkurs/progress/${L1}`, { geschafft: false, versuche: 1, tipps: 0 });
  assert.equal(denied.status, 403);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM course_progress")!.n, 0);

  await w.release("course", [kurs.id]);
  const after = await w.json<Standing>("s", "GET", "/api/simkurs/progress");
  assert.ok(after.access.unlockedTaskIds.includes(L1));
  assert.ok(!after.access.unlockedTaskIds.includes(FREMD), "anderer Kurs bleibt zu");
  assert.deepEqual(after.access.visibleCourseIds, [kurs.id]);
  assert.equal((await w.req("s", "PUT", `/api/simkurs/progress/${FREMD}`, { geschafft: false, versuche: 1, tipps: 0 })).status, 403);

  const r = await w.put("s", L1, { geschafft: false, versuche: 2, tipps: 1 });
  assert.deepEqual({ ...r.progress, completedAt: null }, { taskId: L1, version: 1, completed: false, completedAt: null, attempts: 2, bestSteps: null, hintLevelMax: 1, conceptOk: null, conceptAnswer: null });
  const done = await w.put("s", L1, { geschafft: true, versuche: 3, tipps: 1, verstanden: true });
  assert.equal(done.progress.completed, true);
  assert.ok(done.progress.completedAt);
  assert.equal(done.progress.conceptOk, true);
  const standing = await w.json<Standing>("s", "GET", "/api/simkurs/progress");
  assert.equal(standing.progress.length, 1);
  assert.equal(standing.progress[0]!.attempts, 3);
  // je Prüfen eine Zeile, die letzte ist der Erfolg
  const rows = all<{ status: string; language: string; source: string }>(w.db, "SELECT status, language, source FROM course_attempts WHERE user_id = ? ORDER BY created_at, rowid", w.ids.s);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map((x) => x.status), ["fail", "fail", "success"]);
  assert.ok(rows.every((x) => x.language === "sim" && x.source === ""));
  // das andere Kind sieht nichts davon
  assert.deepEqual((await w.json<Standing>("s2", "GET", "/api/simkurs/progress")).progress, []);
});

test("PUT: Werte begrenzt, geschafft nie zurückgenommen, Zähler fallen nicht, ungültige Eingaben 400/404", async () => {
  const w = world();
  await w.release("task", [L1]);
  const big = await w.put("s", L1, { geschafft: false, versuche: 99_999_999, tipps: 99 });
  assert.equal(big.progress.attempts, MAX_ATTEMPTS);
  assert.equal(big.progress.hintLevelMax, 3);
  assert.ok(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM course_attempts")!.n <= 5, "wenige Zeilen, nicht 10000");
  const neg = await w.put("s", L1, { geschafft: false, versuche: -4, tipps: -1.5 });
  assert.equal(neg.progress.attempts, MAX_ATTEMPTS, "kleiner gemeldeter Zähler senkt nicht");
  assert.equal(neg.progress.hintLevelMax, 3);

  const w2 = world();
  await w2.release("task", [L1]);
  const first = await w2.put("s", L1, { geschafft: true, versuche: 2.9, tipps: 2, verstanden: false });
  assert.equal(first.progress.attempts, 2, "gerundet nach unten");
  const at = first.progress.completedAt;
  const back = await w2.put("s", L1, { geschafft: false, versuche: 1, tipps: 0, verstanden: null });
  assert.equal(back.progress.completed, true, "geschafft bleibt");
  assert.equal(back.progress.completedAt, at);
  assert.equal(back.progress.attempts, 2);
  assert.equal(back.progress.hintLevelMax, 2);
  assert.equal(back.progress.conceptOk, false, "verstanden null ändert nichts");
  const again = await w2.put("s", L1, { geschafft: true, versuche: 3, tipps: 1 });
  assert.equal(again.progress.completedAt, at, "Zeitpunkt des ersten Schaffens bleibt");
  assert.deepEqual(all<{ status: string }>(w2.db, "SELECT status FROM course_attempts ORDER BY created_at, rowid").map((r) => r.status), ["fail", "success", "fail"]);

  assert.equal((await w2.req("s", "PUT", `/api/simkurs/progress/${L1}`, { geschafft: "ja", versuche: 1, tipps: 0 })).status, 400);
  assert.equal((await w2.req("s", "PUT", `/api/simkurs/progress/${L1}`, { geschafft: true, versuche: "x", tipps: 0 })).status, 400);
  assert.equal((await w2.req("s", "PUT", `/api/simkurs/progress/${L1}`, { geschafft: true, versuche: 1, tipps: 0, verstanden: "ja" })).status, 400);
  assert.equal((await w2.req("s", "PUT", `/api/simkurs/progress/gibt-es-nicht`, { geschafft: true, versuche: 1, tipps: 0 })).status, 404);
  assert.equal((await w2.req("s", "PUT", `/api/simkurs/progress/${L1}`, undefined)).status, 400);
  const nobody = await world().req("s", "GET", "/api/simkurs/progress");
  assert.equal(nobody.status, 200);
  assert.equal((await fetchNoCookie()).status, 401);
});

test("Verständnisfrage: gewählte Antwort wird gespeichert, kommt im Lernstand der Lehrkraft an; alter Client und ungültige Werte", async () => {
  const w = world();
  await w.release("course", [kurs.id]);
  const frage = kursKatalog.levels.find((l) => l.check && l.id === L1) ?? kursKatalog.levels.find((l) => l.check && l.universe === kurs.id)!;
  const richtig = Number(frage.check!.correct);
  const falsch = richtig === 0 ? 1 : 0;
  // alter Client ohne Feld: geht weiter, keine Antwort gespeichert
  const alt = await w.put("s", frage.id, { geschafft: true, versuche: 1, tipps: 0, verstanden: true });
  assert.equal(alt.progress.conceptAnswer, null);
  // neuer Client: falsche Antwort, Level bleibt geschafft
  const neu = await w.put("s", frage.id, { geschafft: true, versuche: 1, tipps: 0, verstanden: false, antwort: falsch });
  assert.equal(neu.progress.conceptAnswer, falsch);
  assert.equal(neu.progress.conceptOk, false);
  assert.equal(neu.progress.completed, true, "geschafft bleibt unabhängig von der Antwort");
  // eine Meldung ohne antwort lässt die gespeicherte stehen
  assert.equal((await w.put("s", frage.id, { geschafft: true, versuche: 2, tipps: 0 })).progress.conceptAnswer, falsch);
  assert.equal((await w.json<Standing>("s", "GET", "/api/simkurs/progress")).progress.find((p) => p.taskId === frage.id)!.conceptAnswer, falsch);
  // Lehrkraft: Matrix (Zelle) und Einzelansicht
  const matrix = await w.json<{ students: { id: string; cells: Record<string, { concept: boolean | null; answer?: number }> }[] }>("t", "GET", `/api/classes/${w.k5a}/course/progress?world=${kurs.id}`);
  const zelle = matrix.students.find((k) => k.id === w.ids.s)!.cells[frage.id]!;
  assert.deepEqual([zelle.concept, zelle.answer], [false, falsch]);
  const detail = await w.json<{ cell: { answer?: number; concept: boolean | null }; concept: { prompt: string; options: { id: string; label: string }[]; correct?: string } }>("t", "GET", `/api/classes/${w.k5a}/course/student/${w.ids.s}/task/${frage.id}`);
  assert.equal(detail.cell.answer, falsch);
  assert.equal(detail.concept.correct, String(richtig));
  assert.equal(detail.concept.options[falsch]!.id, String(falsch));
  // Kind ohne Antwort: Feld fehlt
  const anderes = await w.json<{ students: { id: string; cells: Record<string, { answer?: number }> }[] }>("t", "GET", `/api/classes/${w.k5a}/course/progress?world=${kurs.id}`);
  assert.equal(anderes.students.find((k) => k.id === w.ids.s2)!.cells[frage.id]?.answer, undefined);
  // ungültig: 400, nichts geändert
  for (const antwort of [-1, 10, 1.5, "0", true]) {
    assert.equal((await w.req("s", "PUT", `/api/simkurs/progress/${frage.id}`, { geschafft: true, versuche: 1, tipps: 0, antwort })).status, 400, String(antwort));
  }
  assert.equal((await w.put("s", frage.id, { geschafft: true, versuche: 2, tipps: 0, antwort: null })).progress.conceptAnswer, falsch);
});

test("Migration: course_progress ohne Spalte concept_answer bekommt sie beim Öffnen, Daten bleiben", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kurse-ans-"));
  const file = path.join(dir, "t.sqlite");
  const alt = openDatabase(file);
  const user = provisionUser(alt, { sub: "x", name: "Alt", groups: {} }, options).user.id;
  alt.exec("ALTER TABLE course_progress DROP COLUMN concept_answer");
  run(alt, "INSERT INTO course_progress (user_id, task_id, version, attempts, hint_level_max, concept_ok) VALUES (?, ?, 1, 2, 0, 1)", user, L1);
  alt.close();
  const neu = openDatabase(file);
  assert.equal(get<{ n: number }>(neu, "SELECT COUNT(*) AS n FROM pragma_table_info('course_progress') WHERE name = 'concept_answer'")!.n, 1);
  assert.deepEqual({ ...get<{ attempts: number; concept_ok: number; concept_answer: number | null }>(neu, "SELECT attempts, concept_ok, concept_answer FROM course_progress WHERE user_id = ?", user) }, { attempts: 2, concept_ok: 1, concept_answer: null });
  neu.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

async function fetchNoCookie() {
  const w = world();
  const app = createApp({ db: w.db, config: { ...config, demoMode: false, logRequests: false }, secret: SECRET, catalog });
  return app.request("/api/simkurs/progress");
}

test("Lehrkraft und Demo: alles offen; Voreinstellung „offen“ gibt Kindern alles", async () => {
  const w = world();
  const t = await w.json<Standing>("t", "GET", "/api/simkurs/progress");
  assert.equal(t.access.mode, "all");
  assert.equal(t.access.openBy, "teacher");
  assert.equal(t.access.unlockedTaskIds.length, kursKatalog.levels.length);
  await w.put("t", FREMD, { geschafft: true, versuche: 1, tipps: 0 });
  const open = world({ coursesOpenByDefault: true });
  const s = await open.json<Standing>("s", "GET", "/api/simkurs/progress");
  assert.equal(s.access.openBy, "default");
  assert.equal(s.access.unlockedTaskIds.length, kursKatalog.levels.length);
  await open.put("s", FREMD, { geschafft: false, versuche: 1, tipps: 0 });
  const demo = world({ demoMode: true });
  assert.equal((await demo.json<Standing>("s", "GET", "/api/simkurs/progress")).access.openBy, "demo");
});

test("Freigaben über die Paket-Routen: Physik-Kurs, Kapitel, Level, einzelnes Kind, Rücknahme; fremde Klasse darf nicht", async () => {
  const w = world();
  const empty = await w.json<{ releases: unknown[]; students: { id: string }[] }>("t", "GET", `/api/classes/${w.k5a}/course/releases`);
  assert.deepEqual(empty.releases, []);
  assert.equal(empty.students.length, 2);
  await w.release("chapter", [kapitel.id]);
  let s = await w.json<Standing>("s", "GET", "/api/simkurs/progress");
  assert.deepEqual(s.access.visibleChapterIds, [kapitel.id]);
  assert.deepEqual(s.access.releasedTaskIds.sort(), kapitel.level.map((l) => l.id).sort());
  // nur für ein Kind
  await w.release("task", [FREMD], [w.ids.s2]);
  assert.ok((await w.json<Standing>("s2", "GET", "/api/simkurs/progress")).access.unlockedTaskIds.includes(FREMD));
  assert.ok(!(await w.json<Standing>("s", "GET", "/api/simkurs/progress")).access.unlockedTaskIds.includes(FREMD));
  // zurücknehmen
  await w.json("t", "POST", `/api/classes/${w.k5a}/course/releases/revoke`, { scope: "chapter", targetIds: [kapitel.id] });
  s = await w.json<Standing>("s", "GET", "/api/simkurs/progress");
  assert.deepEqual(s.access.unlockedTaskIds, []);
  // unbekannte Ziele, Kind darf nicht freigeben, fremde Klasse
  await w.json("t", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "course", targetIds: ["garten"] }, 400);
  await w.json("s", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "course", targetIds: [kurs.id] }, 403);
  await w.json("other", "POST", `/api/classes/${w.k5a}/course/releases`, { scope: "course", targetIds: [kurs.id] }, 404);
});

test("Lernstand der Lehrkraft über den Physik-Katalog: Matrix, Zelle gelöst/hängt, Kursübersicht, Einzelansicht", async () => {
  const w = world();
  await w.release("course", [kurs.id]);
  await w.put("s", L1, { geschafft: true, versuche: 2, tipps: 0, verstanden: true });
  await w.put("s", L2, { geschafft: false, versuche: 6, tipps: 3 });
  type Matrix = { world: string; title: string; chapters: { id: string; tasks: { id: string; pflicht: boolean; hasCheck: boolean }[] }[]; worlds: { id: string; title: string; solved: number; stuck: number }[];
    students: { id: string; cells: Record<string, { state?: string } | null>; solved: number; stuck: number; pflichtDone: number }[] };
  const m = await w.json<Matrix>("t", "GET", `/api/classes/${w.k5a}/course/progress?world=${kurs.id}`);
  assert.equal(m.world, kurs.id);
  assert.equal(m.title, kurs.titel);
  assert.deepEqual(m.chapters.map((c) => c.id), kurs.kapitel.map((c) => c.id));
  assert.ok(m.chapters[0]!.tasks.every((t) => t.pflicht === kursKatalog.isPflicht(kursKatalog.levels.find((l) => l.id === t.id)!)));
  assert.ok(m.worlds.some((x) => x.id === kurs.id));
  const anna = m.students.find((x) => x.id === w.ids.s)!;
  assert.equal(anna.solved, 1);
  assert.equal(anna.stuck, 1, "6 Prüfen und letzter Tipp: hängt");
  assert.ok(anna.pflichtDone >= 1);
  assert.equal(m.students.find((x) => x.id === w.ids.s2)!.solved, 0);
  const detail = await w.json<{ task: { id: string; course: string; pflicht: boolean; tipCount: number } }>("t", "GET", `/api/classes/${w.k5a}/course/student/${w.ids.s}/task/${L1}`);
  assert.equal(detail.task.id, L1);
  assert.equal(detail.task.course, kurs.id);
  // Tipps: Simulations-Level haben drei, Erklär-Level keine (der erste Kurs beginnt mit einem Erklär-Level, L2 ist ein Simulations-Level)
  assert.equal(detail.task.tipCount, istErklaer(kapitel.level[0]!) ? 0 : 3);
  const zweites = await w.json<{ task: { tipCount: number } }>("t", "GET", `/api/classes/${w.k5a}/course/student/${w.ids.s}/task/${L2}`);
  assert.ok(!istErklaer(kapitel.level[1]!));
  assert.equal(zweites.task.tipCount, 3);
  const overview = await w.json<unknown>("t", "GET", `/api/classes/${w.k5a}/course/overview`);
  assert.ok(overview);
  // fremde Lehrkraft sieht die Klasse nicht
  await w.json("other", "GET", `/api/classes/${w.k5a}/course/progress`, undefined, 404);
});

test("Aktivität: „Zuletzt geübt“ und aktive Kinder kennen die Kurs-Abgaben, Lehrkraft-Startseite bleibt gesund", async () => {
  const w = world();
  await w.release("course", [kurs.id]);
  await w.put("s", L1, { geschafft: true, versuche: 1, tipps: 0 });
  const recent = await w.req("t", "GET", `/api/dashboard`);
  assert.equal(recent.status, 200);
  const text = await recent.text();
  assert.ok(text.includes(kapitel.level[0]!.titel) || text.includes(L1), "Kurs-Abgabe taucht in der Lehrkraft-Startseite auf");
});

test("Freies Experimentieren: Lehrkraft schaltet je Kurs für die Klasse frei, Kind sieht es nur im sichtbaren Kurs, Rücknahme, Rechte", async () => {
  const w = world();
  const url = `/api/classes/${w.k5a}/course/labs`;
  const start = await w.json<{ labCourses: string[]; labs: string[] }>("t", "GET", `/api/classes/${w.k5a}/course/releases`);
  assert.deepEqual(start.labCourses.sort(), mitSim.map((k) => k.id).sort()); // Spiel-Kurse haben kein freies Experimentieren
  assert.deepEqual(start.labs, []);
  // Lehrkraft und Demo: alle Labor-Kurse offen; Voreinstellung „offen“ ebenso
  assert.deepEqual((await w.json<Standing>("t", "GET", "/api/simkurs/progress")).access.openLabCourseIds.sort(), start.labCourses.sort());
  assert.deepEqual((await world({ coursesOpenByDefault: true }).json<Standing>("s", "GET", "/api/simkurs/progress")).access.openLabCourseIds.sort(), start.labCourses.sort());
  assert.deepEqual((await world({ demoMode: true }).json<Standing>("s", "GET", "/api/simkurs/progress")).access.openLabCourseIds.sort(), start.labCourses.sort());
  // Kind ohne Freigabe: nichts; Labor ohne sichtbaren Kurs zählt nicht
  assert.deepEqual((await w.json<Standing>("s", "GET", "/api/simkurs/progress")).access.openLabCourseIds, []);
  const on = await w.json<{ labs: string[] }>("t", "POST", url, { courseId: kurs.id }, 201);
  assert.deepEqual(on.labs, [kurs.id]);
  assert.deepEqual((await w.json<Standing>("s", "GET", "/api/simkurs/progress")).access.openLabCourseIds, []);
  await w.release("course", [kurs.id]);
  assert.deepEqual((await w.json<Standing>("s", "GET", "/api/simkurs/progress")).access.openLabCourseIds, [kurs.id]);
  assert.deepEqual((await w.json<Standing>("s2", "GET", "/api/simkurs/progress")).access.openLabCourseIds, [kurs.id]);
  // doppelt einschalten ist harmlos; lesen zeigt es
  await w.json("t", "POST", url, { courseId: kurs.id }, 201);
  assert.deepEqual((await w.json<{ labs: string[] }>("t", "GET", `/api/classes/${w.k5a}/course/releases`)).labs, [kurs.id]);
  // Kind einer anderen Klasse sieht nichts
  assert.deepEqual((await w.json<{ labs: string[] }>("other", "GET", `/api/classes/${w.k6b}/course/releases`)).labs, []);
  // ausschalten
  const off = await w.json<{ labs: string[] }>("t", "POST", `${url}/revoke`, { courseId: kurs.id });
  assert.deepEqual(off.labs, []);
  assert.deepEqual((await w.json<Standing>("s", "GET", "/api/simkurs/progress")).access.openLabCourseIds, []);
  // ungültig, keine Rechte, fremde Klasse
  await w.json("t", "POST", url, { courseId: "garten" }, 400);
  await w.json("t", "POST", url, {}, 400);
  await w.json("s", "POST", url, { courseId: kurs.id }, 403);
  await w.json("other", "POST", url, { courseId: kurs.id }, 404);
});

test("Freies Experimentieren: fehlt course_labs auf einer bestehenden Datenbank, wird die Tabelle beim Lesen und Schalten angelegt", async () => {
  const w = world();
  const tabelle = () => all<{ name: string }>(w.db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'course_labs'").length;
  w.db.exec("DROP TABLE course_labs");
  assert.equal(tabelle(), 0);
  // Kind liest den Zugang: kein Fehler, Tabelle ist wieder da
  const stand = await w.json<Standing>("s", "GET", "/api/simkurs/progress");
  assert.deepEqual(stand.access.openLabCourseIds, []);
  assert.equal(tabelle(), 1);
  // Schalten auf einer anderen Datenbank ohne Tabelle
  const v = world();
  v.db.exec("DROP TABLE course_labs");
  const on = await v.json<{ labs: string[] }>("t", "POST", `/api/classes/${v.k5a}/course/labs`, { courseId: kurs.id }, 201);
  assert.deepEqual(on.labs, [kurs.id]);
  assert.equal(all<{ name: string }>(v.db, "SELECT name FROM sqlite_master WHERE name = 'course_labs'").length, 1);
});

// ---- Entwürfe begonnener Level (Abmelden nach Inaktivität) ----

const MIT_KONTO = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", FAECHER: "mathe,physik,informatik,musik" };
async function mitUmgebung(env: Record<string, string | undefined>, f: () => Promise<void>) {
  const alt = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]]));
  const setze = (e: Record<string, string | undefined>) => { for (const [k, v] of Object.entries(e)) if (v === undefined) delete process.env[k]; else process.env[k] = v; };
  setze(env);
  try { await f(); } finally { setze(alt); }
}
type MitEntwurf = Standing & { entwuerfe?: { taskId: string; stand: unknown }[] };
const entwurfUrl = (level: string) => `/api/simkurs/progress/${level}/entwurf`;

test("Entwurf: gesichert nur für die eigene Person und nur in freigegebenen Leveln; null löscht, Schaffen löscht", () => mitUmgebung(MIT_KONTO, async () => {
  const w = world();
  const lies = async (who: "s" | "s2" | "t") => (await w.json<MitEntwurf>(who, "GET", "/api/simkurs/progress")).entwuerfe;
  const sichere = async (who: "s" | "s2" | "t", level: string, stand: unknown) => (await w.req(who, "PUT", entwurfUrl(level), { stand })).status;
  assert.deepEqual(await lies("s"), []);
  assert.equal(await sichere("s", L1, { text: "1,76" }), 403, "nicht freigegeben");
  await w.release("course", [kurs.id], [w.ids.s]);
  assert.equal(await sichere("s", L1, { text: "1,7" }), 200);
  assert.equal(await sichere("s", L1, { text: "1,76" }), 200);
  assert.equal(await sichere("s", FREMD, { text: "1" }), 403, "anderer Kurs bleibt zu");
  assert.equal(await sichere("s2", L1, { text: "9" }), 403, "Freigabe gilt nur für das andere Kind");
  assert.deepEqual(await lies("s"), [{ taskId: L1, stand: { text: "1,76" } }]);
  assert.deepEqual(await lies("s2"), []);
  assert.deepEqual(await lies("t"), []);
  // Lehrkraft: „begonnen“, aber nie die ungeprüften Eingaben
  const detail = await (await w.req("t", "GET", `/api/classes/${w.k5a}/course/student/${w.ids.s}/task/${L1}`)).text();
  assert.equal((JSON.parse(detail) as { draft: unknown }).draft, null);
  assert.ok(!detail.includes("1,76"));
  // ein Versuch ohne Erfolg lässt den Entwurf stehen, ein geschafftes Level braucht ihn nicht mehr
  await w.put("s", L1, { geschafft: false, versuche: 1, tipps: 0 });
  assert.equal((await lies("s"))!.length, 1);
  await w.put("s", L1, { geschafft: true, versuche: 2, tipps: 0 });
  assert.deepEqual(await lies("s"), []);
  assert.equal(await sichere("s", L2, { text: "1" }), 200);
  assert.equal(await sichere("s", L2, null), 200);
  assert.deepEqual(await lies("s"), []);
  // ältere Fassung des Levels: nicht mehr ausgeliefert
  await sichere("s", L2, { text: "1" });
  run(w.db, "UPDATE course_drafts SET version = 99");
  assert.deepEqual(await lies("s"), []);
  for (const stand of [undefined, "x", 3, ["x"]]) assert.equal(await sichere("s", L2, stand), 400);
  assert.equal(await sichere("s", L2, { text: "x".repeat(MAX_DRAFT_CHARS) }), 413);
  assert.equal(await sichere("s", "gibt-es-nicht", { text: "1" }), 404);
  // Person gelöscht: Entwürfe weg
  run(w.db, "DELETE FROM users WHERE id = ?", w.ids.s);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM course_drafts")!.n, 0);
}));

test("Entwurf: ohne Konto-Sitzung und im Einzel-Container wie vorher, keine Route, kein Feld", async () => {
  for (const env of [{ ...MIT_KONTO, KONTO_SITZUNG: undefined }, { ...MIT_KONTO, FAECHER: undefined }, { ...MIT_KONTO, FAECHER: "physik" }, { ...MIT_KONTO, FAECHER: "mathe,musik" }]) {
    await mitUmgebung(env, async () => {
      const w = world();
      await w.release("course", [kurs.id]);
      assert.equal((await w.req("s", "PUT", entwurfUrl(L1), { stand: { text: "1" } })).status, 404);
      assert.ok(!("entwuerfe" in (await w.json<MitEntwurf>("s", "GET", "/api/simkurs/progress"))));
      assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM course_drafts")!.n, 0);
    });
  }
});
