// Tests: Kurse in Merici Mathe (Paket @schule/kurse): Katalog, Migration 49 → 50, Freigabe → Spielen → Lernstand, Hausaufgabe.
// Die Regeln selbst (Grenzwerte, Rechte, Rücknahme) prüfen die Tests des Pakets und von Merici Physik.
// npx tsx --test server/tests/kurse.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { catalog as kursKatalog } from "../course-catalog.app.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { KURSE, levelText, spielLevel } from "../../src/kurse/kurse.ts";
import { books } from "../../src/content/index.ts";
import type { Level } from "../../src/content/types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const catalog = buildCatalog(
  { grade: 7, chapters: [{ number: "1", title: "Kapitel", sections: [{ number: "1.1", title: "Abschnitt", blocks: [{ id: "a", title: "Übung", levels: { 1: "x" } }] }] }] },
  () => ({ levels: [1] as Level[] }),
);
const kurs = KURSE[0]!;
const [L1, L2, L3] = kurs.kapitel[0]!.level.map((l) => l.id) as [string, string, string];

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, coursesOpenByDefault: false }, secret: "s", catalog });
  const groups = { "1": { id: 1, uuid: "u7a", act: "klasse.7a", name: "Klasse 7a" } };
  const mk = (sub: string, name: string, teacher: boolean) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true), s: mk("s", "Anna Beispiel", false), s2: mk("s2", "Ben Zweit", false) };
  const cookie = { t: sessionFor(db, ids.t), s: sessionFor(db, ids.s), s2: sessionFor(db, ids.s2) };
  const klasse = get<{ id: string }>(db, "SELECT id FROM classes")!.id;
  run(db, "UPDATE classes SET owner_id = ?", ids.t);
  const json = async <T>(who: keyof typeof ids, method: string, p: string, body?: unknown, status = 200): Promise<T> => {
    const res = await app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
    const text = await res.text();
    assert.equal(res.status, status, `${method} ${p}: ${text}`);
    return JSON.parse(text) as T;
  };
  return { db, ids, klasse, json };
}
interface Stand { progress: { taskId: string; completed: boolean; attempts: number }[]; access: { unlockedTaskIds: string[]; visibleCourseIds: string[] } }

test("Katalog: ids stehen fest, jedes Level hat Text und Tipp, das Kapitel im Buch gibt es", () => {
  // Diese ids stehen in gespeicherten Freigaben und im Fortschritt der Kinder: nie ändern, nur ergänzen
  assert.deepEqual(kurs.kapitel.map((k) => [k.id, k.level.map((l) => l.id)]), [
    ["term-kapitel-1", ["term-1", "term-2", "term-3"]],
    ["term-kapitel-2", ["term-4", "term-5", "term-6", "term-7"]],
    ["term-kapitel-3", ["term-8", "term-9", "term-10"]],
    ["term-kapitel-4", ["term-11", "term-12", "term-13"]],
  ]);
  // Lernspiele: je Kürzel die Zahl der Level in den drei Kapiteln, das Zufallslevel steht immer am Ende
  const lernspiele = {
    insel: [3, 3, 4], faehre: [3, 3, 3], aufzug: [3, 3, 4], schachtel: [3, 3, 4], netze: [4, 3, 3], schaefer: [3, 3, 3], flut: [3, 3, 4], monster: [4, 3, 3], blasen: [3, 3, 4],
    floh: [3, 4, 3], krug: [3, 3, 4], fleder: [3, 3, 4], regen: [3, 3, 4], riese: [3, 3, 4], falz: [3, 3, 4], voll: [3, 3, 4], schleuse: [3, 3, 4],
  };
  for (const [kuerzel, zahlen] of Object.entries(lernspiele)) {
    const spiel = KURSE.find((k) => k.kapitel[0]!.id === `${kuerzel}-kapitel-1`)!;
    const nummern = zahlen.map((n, i) => Array.from({ length: n }, (_, j) => zahlen.slice(0, i).reduce((x, y) => x + y, 0) + j + 1));
    const letzte = zahlen.reduce((x, y) => x + y, 0);
    assert.deepEqual(spiel.kapitel.map((k) => [k.id, k.level.map((l) => l.id)]), nummern.map((ns, i) => [`${kuerzel}-kapitel-${i + 1}`, ns.map((n) => (n === letzte ? `${kuerzel}-zufall` : `${kuerzel}-${n}`))]));
  }
  assert.equal(kursKatalog.levels.length, KURSE.flatMap((k) => k.kapitel.flatMap((x) => x.level)).length);
  for (const level of kursKatalog.levels) {
    assert.deepEqual([level.concept, level.tips], [levelText(level.id).text, [levelText(level.id).tipp]], level.id);
    // freiwillig sind nur die Zufallslevel
    assert.equal(kursKatalog.isPflicht(level), !level.id.endsWith("-zufall"), level.id);
  }
  for (const l of kurs.kapitel.flatMap((k) => k.level)) assert.equal(spielLevel(l.id).name, l.titel);
  for (const k of KURSE) {
    const thema = books.find((b) => b.grade === k.jahrgang)?.chapters.find((c) => c.id === k.thema);
    assert.ok(thema, k.id);
    assert.equal(kursKatalog.worldMeta!(k.id)!.themaTitel, thema.title);
  }
  assert.equal(kursKatalog.worldMeta!(kurs.id)!.themaTitel, "Gleichungen");
});

test("Migration 49 → 50: bestehende Datenbank bekommt die Kurs-Tabellen, Daten bleiben, zweites Öffnen ändert nichts", () => {
  const tabellen = (db: Db) => all<{ name: string }>(db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'course_%'").length;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kurse-mig-"));
  try {
    const file = path.join(dir, "t.sqlite");
    const alt = openDatabase(file, { targetVersion: 49 });
    assert.equal(tabellen(alt), 0);
    provisionUser(alt, { sub: "x", name: "Alt", groups: {} }, options);
    alt.close();
    for (let i = 0; i < 2; i++) {
      const db = openDatabase(file);
      assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "50");
      assert.equal(tabellen(db), 7);
      assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM users")!.n, 1);
      db.close();
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("Freigabe → Spielen → Lernstand: nur freigegebene Level gehen, geschafft und hängt kommen bei der Lehrkraft an", async () => {
  const w = world();
  const stand = (who: "s" | "s2") => w.json<Stand>(who, "GET", "/api/simkurs/progress");
  assert.deepEqual((await stand("s")).access.visibleCourseIds, []);
  await w.json("s", "PUT", `/api/simkurs/progress/${L1}`, { geschafft: true, versuche: 1, tipps: 0 }, 403);

  // einzelne Level, dann ein weiteres nur für ein Kind
  await w.json("t", "POST", `/api/classes/${w.klasse}/course/releases`, { scope: "task", targetIds: [L1, L2] }, 201);
  await w.json("t", "POST", `/api/classes/${w.klasse}/course/releases`, { scope: "task", targetIds: [L3], studentIds: [w.ids.s2] }, 201);
  assert.deepEqual((await stand("s")).access.unlockedTaskIds, [L1, L2]);
  assert.deepEqual((await stand("s2")).access.unlockedTaskIds, [L1, L2, L3]);

  await w.json("s", "PUT", `/api/simkurs/progress/${L1}`, { geschafft: true, versuche: 2, tipps: 0, verstanden: true });
  await w.json("s", "PUT", `/api/simkurs/progress/${L2}`, { geschafft: false, versuche: 2, tipps: 1 });
  const { progress } = await stand("s");
  assert.deepEqual(progress.map((p) => [p.taskId, p.completed, p.attempts]), [[L1, true, 2], [L2, false, 2]]);

  const m = await w.json<{ students: { id: string; solved: number; stuck: number }[] }>("t", "GET", `/api/classes/${w.klasse}/course/progress?world=${kurs.id}`);
  assert.deepEqual(m.students.map((x) => [x.id === w.ids.s, x.solved, x.stuck]).sort(), [[false, 0, 0], [true, 1, 1]].sort());
  const start = await w.json<{ courseStuck?: { studentId: string; taskId: string }[]; recent: { kind: string; title: string }[] }>("t", "GET", "/api/dashboard");
  assert.deepEqual(start.courseStuck?.map((k) => [k.studentId, k.taskId]), [[w.ids.s, L2]]);
  assert.ok(start.recent.some((r) => r.kind === "level" && r.title.includes("Erste Fahrt")));
});

test("Level als Hausaufgabe: Kind sieht Stand und nächstes Level, erledigt nach dem letzten", async () => {
  const w = world();
  await w.json("t", "POST", "/api/course/homework?today=2026-12-01", { classId: w.klasse, taskIds: [L1, L2], dueDate: "2026-12-08" }, 201);
  const meine = async () => (await w.json<{ solved: number; total: number; nextTaskId: string | null; state: string }[]>("s", "GET", "/api/me/course-homework?today=2026-12-02"))[0]!;
  assert.deepEqual([(await meine()).solved, (await meine()).total, (await meine()).nextTaskId], [0, 2, L1]);
  await w.json("s", "PUT", `/api/simkurs/progress/${L1}`, { geschafft: true, versuche: 1, tipps: 0 });
  assert.equal((await meine()).nextTaskId, L2);
  await w.json("s", "PUT", `/api/simkurs/progress/${L2}`, { geschafft: true, versuche: 1, tipps: 0 });
  const fertig = await meine();
  assert.equal(fertig.solved, 2);
  assert.ok(["ontime", "late"].includes(fertig.state), fertig.state);
});
