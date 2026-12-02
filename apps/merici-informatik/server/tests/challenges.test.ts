// Challenges und Klasse gegen Klasse in Merici Informatik (Kern: packages/kern/server/challenge, Fach: server/challenge.app.ts,
// Regeln: packages/kern/docs/CHALLENGES.md) – npx tsx --test server/tests/challenges.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import type { ChallengeStanding, StudentChallengeView } from "@schule/kern/src/shared/challenge-types.ts";
import type { DuelStanding, StudentDuelView } from "@schule/kern/src/shared/duel-types.ts";
import { beforeLeavingClass } from "@schule/kern/server/challenge/leave.ts";
import { COURSE_TASKS } from "@schule/kurse/server/course-access.ts";
import { CHAPTER_BY_ID } from "@schule/kurse/server/course-teacher-catalog.ts";
import { catalog as courseCatalog } from "../course-catalog.app.ts";
import { COURSE_LEVEL_POINTS } from "@schule/kurse/src/shared/course-points.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, levels: { 1: "x", 2: "y", 3: "z" } });
const book = { id: "codier", chapters: [{ number: "1", title: "Zeichen", sections: [{ number: "1.1", title: "Zeichen codieren", blocks: ["a", "b"].map(block) }] }] };
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `nutrotto_session=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog });
  const g = (id: number, name: string) => ({ [String(id)]: { id, uuid: `u${id}`, act: `klasse.${name}`, name: `Klasse ${name}` } });
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    t: mk("t", "Lehrer", true, { ...g(1, "5a"), ...g(2, "5b") }),
    a1: mk("a1", "Anna Eins", false, g(1, "5a")), a2: mk("a2", "Ben Zwei", false, g(1, "5a")),
    b1: mk("b1", "Cem Drei", false, g(2, "5b")),
    // fünf weitere Kinder der Klasse: jedes Team braucht mindestens 3 Kinder
    e1: mk("e1", "Extra 1", false, g(2, "5b")), e2: mk("e2", "Extra 2", false, g(2, "5b")), e3: mk("e3", "Extra 3", false, g(2, "5b")), e4: mk("e4", "Extra 4", false, g(2, "5b")), e5: mk("e5", "Extra 5", false, g(2, "5b")),
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const cls = (name: string) => get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", `Klasse ${name}`)!.id;
  const k = { a: cls("5a"), b: cls("5b") };
  run(db, "UPDATE classes SET owner_id = ? WHERE id IN (?, ?)", ids.t, k.a, k.b);
  run(db, "INSERT INTO class_challenge_prefs (class_id, enabled, team_mode) VALUES (?, 1, 'random')", k.b);
  const call = (who: keyof typeof ids, p: string, method = "GET", body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const json = async <T>(who: keyof typeof ids, p: string, method = "GET", body?: unknown) => (await call(who, p, method, body)).json() as Promise<T>;
  return { db, ids, k, call, json };
}

function round(w: ReturnType<typeof world>, kid: keyof ReturnType<typeof world>["ids"], at: string, items: object[], blockId = "a") {
  run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'block', ?, 1, 1, ?, 0, ?, ?)", w.ids[kid], blockId, items.length, at, JSON.stringify(items));
}

test("Schema 4 hat die Tabellen für Challenges und Klasse gegen Klasse", () => {
  const w = world();
  for (const name of ["class_challenge_prefs", "challenges", "challenge_teams", "challenge_members", "duels", "duel_classes"]) {
    assert.ok(get(w.db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?", name), name);
  }
});

test("Challenge: anlegen, starten, Punkte nach Stufe (Zwillinge zählen nicht), Kind sieht Team", async () => {
  const w = world();
  const created = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k.b, teamCount: 2, settings: { fromHour: 0, toHour: 24 } });
  assert.equal(created.challenge.state, "forming");
  const started = await w.json<ChallengeStanding>("t", `/api/challenges/${created.challenge.id}/start`, "POST");
  assert.equal(started.challenge.state, "running");
  run(w.db, "UPDATE challenge_members SET joined_at = '2000-01-01T00:00:00.000Z'");
  const at = new Date().toISOString();
  round(w, "b1", at, [{ level: 2, outcome: "first" }, { level: 3, outcome: "second" }, { level: 3, outcome: "first", twin: true }, { level: 1, outcome: "failed" }]);
  const after = await w.json<ChallengeStanding>("t", `/api/challenges/${created.challenge.id}`);
  assert.equal(Object.values(after.total).reduce((a, b) => a + b, 0), 3.5, "2 + 3 (zweiter Versuch halb: 1,5) Punkte");
  const mine = await w.json<StudentChallengeView[]>("b1", "/api/my-challenges");
  assert.equal(mine.length, 1);
  assert.ok(mine[0]!.myTeam);
  assert.equal((await w.json<StudentChallengeView[]>("a1", "/api/my-challenges")).length, 0, "andere Klasse");
  assert.equal((await w.call("t", "/api/challenges", "POST", { classId: w.k.b, teamCount: 3 })).status, 400, "3 Teams brauchen 9 Kinder");
});

test("Klasse gegen Klasse: Üben zählt Punkte je Kind, Thema zuerst sicher kommt aus der Codierwerkstatt", async () => {
  const w = world();
  const settings = { practice: { fromHour: 0, toHour: 24, capPerBlock: 10 } };
  const duel = await w.json<DuelStanding>("t", "/api/duels", "POST", { kind: "practice", classId: w.k.a, opponentIds: [w.k.b], settings });
  assert.equal(duel.duel.state, "running", "beide Klassen gehören derselben Lehrkraft");
  run(w.db, "UPDATE duel_classes SET accepted_at = '2000-01-01T00:00:00.000Z'");
  round(w, "a1", new Date().toISOString(), [{ level: 3, outcome: "first" }, { level: 1, outcome: "first" }]);
  round(w, "b1", new Date().toISOString(), [{ level: 2, outcome: "first" }], "b");
  const stand = await w.json<DuelStanding>("t", `/api/duels/${duel.duel.id}`);
  assert.equal(stand.values[w.k.a], 2, "4 Punkte durch 2 Kinder");
  assert.equal(stand.values[w.k.b], 0.3, "2 Punkte durch 6 Kinder");
  const kid = await w.json<StudentDuelView[]>("a2", "/api/my-duels");
  assert.equal(kid.length, 1);

  const topic = { book: "codier", chapter: "1", section: "1.1" };
  const mastery = await w.call("t", "/api/duels", "POST", { kind: "mastery", classId: w.k.a, opponentIds: [w.k.b], settings: { mastery: { topic, goalPercent: 80 } } });
  assert.equal(mastery.status, 200);
  const created = (await mastery.json()) as DuelStanding;
  assert.equal(created.duel.settings.mastery?.topic.label, "Abschnitt 1.1: Zeichen codieren");
  const wrong = await w.call("t", "/api/duels", "POST", { kind: "mastery", classId: w.k.a, opponentIds: [w.k.b], settings: { mastery: { topic: { book: "codier", chapter: "9" } } } });
  assert.equal(wrong.status, 400, "Kapitel ohne Übungen");
  const noGrade = await w.call("t", "/api/duels", "POST", { kind: "mastery", classId: w.k.a, opponentIds: [w.k.b], settings: { mastery: { topic: { grade: 5, chapter: "1" } } } });
  assert.equal(noGrade.status, 400, "Informatik wählt über das Buch, nicht über den Jahrgang");
});

const pflichtLevel2 = (otherThan: string) => COURSE_TASKS.find((task) => task.chapterId === pflichtLevel().chapterId && task.id !== otherThan && courseCatalog.isPflicht(task));
const pflichtLevel = () => COURSE_TASKS.find((task) => task.chapterId && courseCatalog.isPflicht(task))!;
function solveLevel(w: ReturnType<typeof world>, kid: keyof ReturnType<typeof world>["ids"], taskId: string, version: number, at: string) {
  run(w.db, "INSERT INTO course_progress (user_id, task_id, version, completed_at, attempts) VALUES (?, ?, ?, ?, 1)", w.ids[kid], taskId, version, at);
}

test("Kurs-Level zählen einmal je Kind mit festen Punkten, Kapitel der Kurse sind ein Thema für zuerst sicher", async () => {
  const w = world();
  const task = pflichtLevel();
  const chapterId = task.chapterId!;
  const version = task.version ?? 1;
  const created = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k.b, teamCount: 2, settings: { fromHour: 0, toHour: 24 } });
  await w.json<ChallengeStanding>("t", `/api/challenges/${created.challenge.id}/start`, "POST");
  run(w.db, "UPDATE challenge_members SET joined_at = '2000-01-01T00:00:00.000Z'");
  solveLevel(w, "b1", task.id, version, new Date().toISOString());
  solveLevel(w, "e1", task.id, version + 1, new Date().toISOString()); // veraltete Fassung zählt nicht
  round(w, "e1", new Date().toISOString(), [{ level: 2, outcome: "first" }]);
  const after = await w.json<ChallengeStanding>("t", `/api/challenges/${created.challenge.id}`);
  assert.equal(Object.values(after.total).reduce((a, b) => a + b, 0), COURSE_LEVEL_POINTS + 2);

  const chapter = CHAPTER_BY_ID.get(chapterId)!;
  const duel = await w.call("t", "/api/duels", "POST", { kind: "mastery", classId: w.k.b, opponentIds: [w.k.a], settings: { mastery: { topic: { book: "kurse", chapter: chapterId }, goalPercent: 50 } } });
  assert.equal(duel.status, 200);
  const stand = (await duel.json()) as DuelStanding;
  assert.equal(stand.duel.settings.mastery?.topic.label, chapter.title);
  assert.equal(stand.values[w.k.b], 0, "Stand beim Start zählt nicht (b1 hatte das Level schon)");
  const second = pflichtLevel2(task.id);
  if (second) { solveLevel(w, "e2", second.id, second.version ?? 1, new Date(Date.now() + 5000).toISOString()); assert.ok(((await w.json<DuelStanding>("t", `/api/duels/${stand.duel.id}`)).values[w.k.b] ?? 0) > 0, "neu gelöst seit dem Start"); }
  const unknown = await w.call("t", "/api/duels", "POST", { kind: "mastery", classId: w.k.a, opponentIds: [w.k.b], settings: { mastery: { topic: { book: "kurse", chapter: "gibt-es-nicht" } } } });
  assert.equal(unknown.status, 400);
});

test("Fairness: Kurs-Level in der Zählart Aufgaben, Kapitel-Thema begrenzt, keine Rundenbremse", async () => {
  const w = world();
  const task = pflichtLevel();
  const day = new Date().toISOString();
  const created = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k.b, teamCount: 2, settings: { fromHour: 0, toHour: 24, unit: "tasks", topic: { book: "kurse", chapter: task.chapterId! } } });
  assert.equal(created.challenge.settings.topic?.book, "kurse");
  await w.json<ChallengeStanding>("t", `/api/challenges/${created.challenge.id}/start`, "POST");
  run(w.db, "UPDATE challenge_members SET joined_at = '2000-01-01T00:00:00.000Z'");
  solveLevel(w, "b1", task.id, task.version ?? 1, day);
  const after = await w.json<ChallengeStanding>("t", `/api/challenges/${created.challenge.id}`);
  assert.equal(Object.values(after.total).reduce((a, b) => a + b, 0), 3, "ein Level zählt 3 Aufgaben");
  // Runden der Codierwerkstatt fallen bei einem Kurs-Thema heraus
  round(w, "e1", day, [{ level: 3, outcome: "first" }]);
  assert.equal(Object.values((await w.json<ChallengeStanding>("t", `/api/challenges/${created.challenge.id}`)).total).reduce((a, b) => a + b, 0), 3);
  for (let i = 0; i < 20; i++) round(w, "b1", day, [{ level: 1, outcome: "first" }]);
  // keine Rundenbremse: die 21. Runde wird gespeichert (zählt hier nicht, weil sie nicht zum Kapitel-Thema gehört)
  assert.notEqual((await w.call("b1", "/api/results", "POST", { kind: "block", level: 2, blockId: "a", items: [] })).status, 429, "nie wegen der Anzahl abgelehnt");
});

test("Themenliste: mehrere Einträge aus demselben Buch, verschiedene Bücher abgelehnt", async () => {
  const w = world();
  const topics = [{ book: "codier", chapter: "1" }, { book: "codier", chapter: "1", section: "1.1" }];
  const ok = await w.call("t", "/api/challenges", "POST", { classId: w.k.b, teamCount: 2, settings: { topics } });
  assert.equal(ok.status, 200);
  const stand = (await ok.json()) as ChallengeStanding;
  assert.equal(stand.challenge.settings.topics!.length, topics.length);
  assert.ok(stand.challenge.settings.topicsLabel);
  assert.equal((await w.call("t", "/api/challenges", "POST", { classId: w.k.b, teamCount: 2, settings: { topics: [...topics, { book: "kurse", chapter: pflichtLevel().chapterId! }] } })).status, 400);
});

test("Austritt, Beitritt und Bearbeiten: Kind fällt sofort heraus, Neue kommen ins kleinste Team, Ende und Zeitfenster sind änderbar", async () => {
  const w = world();
  run(w.db, "UPDATE memberships SET created_at = '2000-01-01T00:00:00.000Z'");
  const created = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k.b, teamCount: 2, settings: { fromHour: 0, toHour: 24 } });
  const id = created.challenge.id;
  const started = await w.json<ChallengeStanding>("t", `/api/challenges/${id}/start`, "POST");
  assert.deepEqual(started.challenge.teams.map((t) => t.size), [3, 3]);
  // Beitritt: a1 kommt heute dazu und landet im kleineren Team (beide gleich groß: eines von beiden), Ziel heute nach neuer Größe
  run(w.db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'student', 'manual', ?)", w.k.b, w.ids.a1, new Date().toISOString());
  const joined = await w.json<ChallengeStanding>("t", `/api/challenges/${id}`);
  assert.deepEqual(joined.challenge.teams.map((t) => t.size).sort(), [3, 4]);
  const big = joined.challenge.teams.find((t) => t.size === 4)!;
  assert.equal(joined.goals[big.id], joined.challenge.settings.goalPerKid * 4);
  // Austritt: e1 geht, die Teamgröße und das Ziel sinken sofort
  const leaving = joined.challenge.teams.flatMap((t) => t.members).includes(w.ids.e1) ? w.ids.e1 : w.ids.e2;
  beforeLeavingClass(w.db, w.k.b, leaving);
  run(w.db, "DELETE FROM memberships WHERE user_id = ? AND class_id = ?", leaving, w.k.b);
  const left = await w.json<ChallengeStanding>("t", `/api/challenges/${id}`);
  assert.equal(left.challenge.teams.reduce((n, t) => n + t.size, 0), 6);
  assert.equal(left.challenge.teams.flatMap((t) => t.members).includes(leaving), false);
  // Bearbeiten: Ende und Zeitfenster ja, Beginn nein
  const day = left.today.date;
  const later = new Date(day + "T12:00:00Z");
  later.setUTCDate(later.getUTCDate() + 10);
  const endsOn = later.toISOString().slice(0, 10);
  const changed = await w.json<ChallengeStanding>("t", `/api/challenges/${id}`, "PATCH", { endsOn, settings: { fromHour: 6, toHour: 22 } });
  assert.equal(changed.challenge.endsOn, endsOn);
  assert.deepEqual([changed.challenge.settings.fromHour, changed.challenge.settings.toHour], [6, 22]);
  assert.equal((await w.call("t", `/api/challenges/${id}`, "PATCH", { startsOn: day })).status, 409);
});
