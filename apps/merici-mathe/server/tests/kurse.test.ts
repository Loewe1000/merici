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
    floh: [3, 4, 3], krug: [3, 3, 4], fleder: [3, 3, 4], regen: [3, 3, 4], riese: [3, 3, 4], falz: [3, 3, 4], voll: [3, 3, 4], schleuse: [3, 3, 4], kobold: [3, 3, 4],
    ballon: [3, 3, 4], suppe: [3, 3, 4], affe: [3, 3, 4], turm: [3, 3, 4], sprung: [3, 3, 4], lava: [3, 3, 4], fliesen: [3, 3, 3], kristall: [3, 3, 4], lift: [3, 3, 4], weiche: [3, 3, 4],
    schleim: [3, 3, 4], domino: [3, 3, 3], strand: [3, 3, 4],
    kaese: [3, 3, 4], potenz: [3, 3, 4], rad: [3, 4, 3], hub: [3, 3, 4],
    bruchdomino: [3, 3, 3], minusdomino: [3, 3, 3], termdomino: [3, 3, 3], potenzdomino: [3, 3, 3],
  };
  for (const [kuerzel, zahlen] of Object.entries(lernspiele)) {
    const spiel = KURSE.find((k) => k.kapitel[0]!.id === `${kuerzel}-kapitel-1`)!;
    const nummern = zahlen.map((n, i) => Array.from({ length: n }, (_, j) => zahlen.slice(0, i).reduce((x, y) => x + y, 0) + j + 1));
    const letzte = zahlen.reduce((x, y) => x + y, 0);
    assert.deepEqual(spiel.kapitel.map((k) => [k.id, k.level.map((l) => l.id)]), nummern.map((ns, i) => [`${kuerzel}-kapitel-${i + 1}`, ns.map((n) => (n === letzte ? `${kuerzel}-zufall` : `${kuerzel}-${n}`))]));
  }
  // Spiele mit Stufen: je Variante ein Kapitel <kurs>-<variante>, darin die Stufen 1 bis 3; Einzelspiele haben ein Kapitel
  const stufenspiele: Record<string, string[] | null> = {
    "wer-sagt-20": ["zwanzig", "dreissig", "fuenfundzwanzig"], teilerjagd: ["bis14", "bis18", "bis30"], nim: ["minus15", "minus20", "ziel5", "rueck"],
    "schiffe-versenken": ["klein", "gross", "schraeg"], "konstruktions-werkstatt": null, "zufalls-detektiv": null, "dreiecks-landnahme": ["waagerecht", "beliebig"],
    "schraege-quadrate": ["gerade", "schraeg", "gross"], "mal-tausend": ["hundert", "tausend", "kleine"], "zwischen-duell": ["sechs", "zehn", "zwoelf"], "uboot-jagd": null,
  };
  for (const [id, varianten] of Object.entries(stufenspiele)) {
    const stufen = (vor: string) => [1, 2, 3].map((n) => `${vor}-${n}`);
    assert.deepEqual(KURSE.find((k) => k.id === id)!.kapitel.map((k) => [k.id, k.level.map((l) => l.id)]),
      varianten ? varianten.map((v) => [`${id}-${v}`, stufen(`${id}-${v}`)]) : [[`${id}-kapitel-1`, stufen(id)]]);
  }
  for (const ids of [KURSE.map((k) => k.id), KURSE.flatMap((k) => k.kapitel.map((c) => c.id)), KURSE.flatMap((k) => k.kapitel.flatMap((c) => c.level.map((l) => l.id)))]) {
    assert.equal(new Set(ids).size, ids.length, "ids sind über alle Kurse eindeutig");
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

test("Einstellung je Klasse: festlegen, ändern, dem Kind überlassen; das Kind bekommt sie mit den Freigaben, zuletzt geändert gilt", async () => {
  const w = world();
  const tabelle = () => all(w.db, "SELECT name FROM sqlite_master WHERE name = 'course_settings'").length;
  assert.equal(tabelle(), 0, "bestehende Datenbank ohne die Tabelle");
  const url = (klasse = w.klasse) => `/api/classes/${klasse}/course/settings`;
  const werte = async (who: "t" | "s" | "s2") => (await w.json<{ access: { settings?: unknown } }>(who, "GET", "/api/simkurs/progress")).access.settings;
  const setze = (value: string | null, klasse?: string) => w.json<{ settings: unknown }>("t", "PUT", url(klasse), { courseId: "flohsprung", settingId: "brueche", value });
  const derKlasse = async () => (await w.json<{ settings: unknown }>("t", "GET", `/api/classes/${w.klasse}/course/releases`)).settings;

  assert.deepEqual([await derKlasse(), await werte("s")], [{}, undefined]);
  assert.equal(tabelle(), 1);
  assert.deepEqual((await setze("unecht")).settings, { flohsprung: { brueche: "unecht" } });
  assert.deepEqual(await derKlasse(), { flohsprung: { brueche: "unecht" } });
  assert.deepEqual([await werte("s"), await werte("s2")], [{ flohsprung: { brueche: "unecht" } }, { flohsprung: { brueche: "unecht" } }]);
  assert.equal(await werte("t"), undefined, "Vorschau der Lehrkraft: nichts festgelegt");
  await setze("gemischt");
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM course_settings")!.n, 1);

  // zweite Klasse desselben Kindes: die spätere Änderung gilt, auch wenn die Zeile älter ist
  run(w.db, "INSERT INTO classes (id, name, source, owner_id, created_at) SELECT 'zweite', 'Förderkurs', source, owner_id, created_at FROM classes WHERE id = ?", w.klasse);
  run(w.db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) SELECT 'zweite', user_id, role, source, created_at FROM memberships WHERE class_id = ? AND user_id = ?", w.klasse, w.ids.s);
  await setze("unecht", "zweite");
  run(w.db, "UPDATE course_settings SET updated_at = '2026-01-01T00:00:00.000Z' WHERE class_id = ?", w.klasse);
  assert.deepEqual([await werte("s"), await werte("s2")], [{ flohsprung: { brueche: "unecht" } }, { flohsprung: { brueche: "gemischt" } }]);
  await setze("gemischt");
  run(w.db, "UPDATE course_settings SET updated_at = '2026-01-01T00:00:00.000Z' WHERE class_id = 'zweite'");
  assert.deepEqual(await werte("s"), { flohsprung: { brueche: "gemischt" } });

  // Kind wählt: Zeile weg, die andere Klasse gilt weiter
  assert.deepEqual((await setze(null)).settings, {});
  assert.deepEqual([await werte("s"), await werte("s2")], [{ flohsprung: { brueche: "unecht" } }, undefined]);
  // was der Katalog nicht mehr kennt, kommt nirgends an
  run(w.db, "UPDATE course_settings SET value = 'alt'");
  assert.equal(await werte("s"), undefined);
});

test("Einstellung: falsche Angaben 400, Kinder und fremde Lehrkräfte 403, dann bleibt alles, wie es war", async () => {
  const w = world();
  const url = `/api/classes/${w.klasse}/course/settings`;
  const gut = { courseId: "riese-zwerg", settingId: "brueche", value: "unecht" };
  for (const falsch of [{ value: "dezimal" }, { value: undefined }, { value: 1 }, { settingId: "ton" }, { settingId: undefined }, { courseId: "randvoll" }, { courseId: "gibtsnicht" }, { courseId: ["riese-zwerg"] }]) {
    await w.json("t", "PUT", url, { ...gut, ...falsch }, 400);
  }
  await w.json("s", "PUT", url, gut, 403);
  run(w.db, "UPDATE classes SET owner_id = ?", w.ids.s2); // jetzt gehört die Klasse jemand anderem
  await w.json("t", "PUT", url, gut, 403);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM course_settings")!.n, 0);
  assert.deepEqual([...kursKatalog.settings!.keys()], ["flohsprung", "riese-zwerg", "kobold-am-tor", "domino-brueche"]);
});
