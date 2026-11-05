// Zwischenspeicher (server/cache.ts): Tags, Frist, Obergrenze, Middleware – und mit der echten App: gleiche Antworten mit und ohne
// Speicher, nach jeder Änderung (Runde, Hausaufgabe, Klassenmitglied) sofort frische Daten, andere Klassen bleiben im Speicher.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/cache.test.ts   (in einer App; läuft in allen dreien)

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Hono } from "hono";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { get, openDatabase, run, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import { ALL_TAG, cacheInvalidation, cached, cacheEnabled, classTag, configureCache, invalidate, invalidateAll, userTag } from "../../cache.ts";

// ---------------------------------------------------------------------------
// Bausteine

test("cached: gleicher Schlüssel aus dem Speicher, Tag-Wechsel und Frist rechnen neu, ausgeschaltet immer neu", () => {
  const db = {};
  configureCache(db, { enabled: true });
  let calls = 0;
  const get1 = (key = "k", tags: string[] = [classTag("a")], nowMs = 1_000) => cached(db, "t", key, tags, () => ++calls, { nowMs });
  assert.equal(get1(), 1);
  assert.equal(get1(), 1, "zweiter Aufruf aus dem Speicher");
  assert.equal(get1("anderer"), 2, "anderer Schlüssel rechnet neu");
  invalidate(db, classTag("b"));
  assert.equal(get1(), 1, "ein fremdes Tag ändert nichts");
  invalidate(db, classTag("a"));
  assert.equal(get1(), 3, "das eigene Tag macht den Eintrag ungültig");
  assert.equal(get1(), 3);
  invalidateAll(db);
  assert.equal(get1(), 4, "alles ungültig (Tag *)");
  assert.equal(get1("k", [classTag("a")], 1_000 + 60_000 - 1), 4, "innerhalb von 60 s");
  assert.equal(get1("k", [classTag("a")], 1_000 + 60_000), 5, "nach 60 s neu");
  configureCache(db, { enabled: false });
  assert.equal(cacheEnabled(db), false);
  assert.equal(get1(), 6, "ausgeschaltet rechnet jedes Mal");
  assert.equal(get1(), 7);
});

test("cached: Datenbanken sind getrennt, Obergrenze verdrängt die am längsten unbenutzten Einträge", () => {
  const a = {}, b = {};
  configureCache(a, { enabled: true });
  configureCache(b, { enabled: true });
  let calls = 0;
  assert.equal(cached(a, "t", "k", [], () => ++calls), 1);
  assert.equal(cached(b, "t", "k", [], () => ++calls), 2, "andere Datenbank rechnet neu");
  // Obergrenze 3: k1..k3 füllen, k1 benutzen, k4 verdrängt k2
  const c = {};
  configureCache(c, { enabled: true });
  const hit = (key: string) => cached(c, "x", key, [], () => ++calls, { max: 3 });
  hit("k1"); hit("k2"); hit("k3");
  const before = calls;
  hit("k1");
  assert.equal(calls, before, "k1 ist noch da");
  hit("k4");
  assert.equal(calls, before + 1);
  hit("k1");
  assert.equal(calls, before + 1, "k1 wurde zuletzt benutzt und bleibt");
  hit("k2");
  assert.equal(calls, before + 2, "k2 war am längsten unbenutzt und ist weg");
});

test("Middleware: schreibende Anfragen und /auth/ leeren den Speicher, Lesen und die Schnellwege nicht", async () => {
  const db = openDatabase(":memory:");
  configureCache(db, { enabled: true });
  const app = new Hono();
  app.use("*", cacheInvalidation(db));
  app.all("*", (c) => c.json({ ok: true }));
  let calls = 0;
  const fill = () => cached(db, "t", "k", [classTag("a")], () => ++calls);
  const hit = async (method: string, path: string) => { fill(); await app.request(path, { method }); const before = calls; fill(); return calls !== before; };
  assert.equal(await hit("GET", "/api/dashboard"), false, "Lesen leert nicht");
  assert.equal(await hit("POST", "/api/results"), false, "Runde: gezielt über afterRoundSaved");
  assert.equal(await hit("PUT", "/api/paused"), false, "Pausieren");
  assert.equal(await hit("DELETE", "/api/paused/abc"), false);
  assert.equal(await hit("POST", "/api/client-error"), false);
  assert.equal(await hit("PUT", "/api/me/tours-seen"), false);
  assert.equal(await hit("POST", "/api/assignments"), true, "Hausaufgabe anlegen");
  assert.equal(await hit("PUT", "/api/classes/x/lesson-days"), true);
  assert.equal(await hit("DELETE", "/api/classes/x/students/y"), true);
  assert.equal(await hit("PUT", "/api/me/prefs"), true);
  assert.equal(await hit("POST", "/mcp"), true, "MCP schreibt");
  assert.equal(await hit("GET", "/auth/iserv/callback"), true, "Anmeldung legt Konten und Mitgliedschaften an");
  assert.equal(ALL_TAG, "*");
  assert.equal(userTag("u"), "user:u");
});

test("Middleware: schreibt ein Kind, werden nur seine Einträge und die seiner Klasse ungültig", async () => {
  const db = openDatabase(":memory:");
  configureCache(db, { enabled: true });
  const mk = (sub: string, group: object) => provisionUser(db, { sub, name: sub, groups: group }, options).user.id;
  const kid = mk("kid", { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } });
  const other = mk("other", { "2": { id: 2, uuid: "u5b", act: "klasse.5b", name: "Klasse 5b" } });
  const classOf = (id: string) => get<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ?", id)!.class_id;
  let who: { id: string; role: string } | null = { id: kid, role: "student" };
  const app = new Hono();
  app.use("*", async (c, next) => { if (who) (c as unknown as { set(k: string, v: unknown): void }).set("user", who); await next(); });
  app.use("*", cacheInvalidation(db));
  app.all("*", (c) => c.json({ ok: true }));
  const calls = { own: 0, mine: 0, theirs: 0 };
  const read = () => {
    cached(db, "t", "own", [userTag(kid)], () => ++calls.own);
    cached(db, "t", "mine", [classTag(classOf(kid))], () => ++calls.mine);
    cached(db, "t", "theirs", [classTag(classOf(other))], () => ++calls.theirs);
  };
  read();
  await app.request("/api/me/week-goal", { method: "PUT" });
  read();
  assert.deepEqual(calls, { own: 2, mine: 2, theirs: 1 }, "Kind: eigener Eintrag und Klasse neu, andere Klasse bleibt");
  who = { id: "t", role: "teacher" };
  await app.request("/api/assignments", { method: "POST" });
  read();
  assert.deepEqual(calls, { own: 3, mine: 3, theirs: 2 }, "Lehrkraft: alles neu");
});

// ---------------------------------------------------------------------------
// mit der App

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = {
  grade: 5,
  chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b", "c"].map(block) }] }],
};
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, responseCache: true }, secret: "s", catalog });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const g5b = { "2": { id: 2, uuid: "u5b", act: "klasse.5b", name: "Klasse 5b" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    t: mk("t", "Lehrer", true, { ...g5a, ...g5b }),
    s1: mk("s1", "Anna Beispiel", false, g5a), s2: mk("s2", "Ben Zweit", false, g5a),
    s3: mk("s3", "Cem Dritt", false, g5b),
    // vier weitere Kinder in 5a (Challenge: zwei Teams mit je mindestens drei Kindern)
    s4: mk("s4", "Dora Viert", false, g5a), s5: mk("s5", "Emil Fünft", false, g5a), s6: mk("s6", "Fritz Sechst", false, g5a), s7: mk("s7", "Gina Siebt", false, g5a),
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const classA = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const classB = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5b'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id IN (?, ?)", ids.t, classA, classB);
  const call = (who: keyof typeof ids, p: string, method = "GET", body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = async (who: keyof typeof ids, p: string) => { const res = await call(who, p); assert.equal(res.status, 200, `${p} → ${res.status}`); return res.text(); };
  const json = async <T>(who: keyof typeof ids, p: string) => JSON.parse(await text(who, p)) as T;
  /** dieselbe Antwort ohne Speicher (Speicher kurz aus, danach wieder an) */
  const fresh = async (who: keyof typeof ids, p: string) => {
    configureCache(db, { enabled: false });
    try { return await text(who, p); } finally { configureCache(db, { enabled: true }); }
  };
  const roundOf = (who: keyof typeof ids, blockId: string, outcomes: ("first" | "second" | "failed")[]) =>
    call(who, "/api/results", "POST", { kind: "block", level: 2, blockId, items: outcomes.map((outcome) => ({ level: 2, outcome })), roundId: `r${Math.random().toString(36).slice(2)}${Date.now()}` });
  return { db, ids, classA, classB, call, text, json, fresh, roundOf };
}

const PATHS = (w: ReturnType<typeof world>) => [
  `/api/classes/${w.classA}/lernstand`, `/api/classes/${w.classA}/lernstand/kinder`, `/api/classes/${w.classA}/lernstand/raster`, `/api/classes/${w.classA}/jahr`,
  `/api/classes/${w.classA}/progress`, `/api/classes/${w.classA}/praise/queue`, `/api/lernstand/uebersicht`, `/api/dashboard`,
];

test("Antworten mit Speicher sind byteweise dieselben wie ohne (kalt, aus dem Speicher, frisch gerechnet)", async () => {
  const w = world();
  assert.equal(cacheEnabled(w.db), true);
  for (const who of ["s1", "s2"] as const) for (let i = 0; i < 3; i++) assert.equal((await w.roundOf(who, "a", ["first", "failed", "second", "first"])).status, 200);
  for (const path of PATHS(w)) {
    const cold = await w.text("t", path);
    const hit = await w.text("t", path);
    assert.equal(hit, cold, `${path}: aus dem Speicher`);
    assert.equal(await w.fresh("t", path), cold, `${path}: ohne Speicher`);
  }
  for (const path of ["/api/me/progress", "/api/progress", "/api/progress/summary", "/api/my-challenges", "/api/my-duels", "/api/home-cards"]) {
    const cold = await w.text("s1", path);
    assert.equal(await w.text("s1", path), cold, `${path}: aus dem Speicher`);
    assert.equal(await w.fresh("s1", path), cold, `${path}: ohne Speicher`);
  }
});

test("neue Runde: Lernstand, Übersicht, Kinderliste, Fortschritt des Kindes und Wochenzeile sind sofort aktuell", async () => {
  const w = world();
  const count = async () => (await w.json<{ kennzahlen: { practicedLast7: number } }>("t", `/api/classes/${w.classA}/lernstand`)).kennzahlen.practicedLast7;
  const summary = async () => (await w.json<{ week: { rounds: number } }>("s1", "/api/progress/summary")).week.rounds;
  const progress = async () => (await w.json<unknown[]>("s1", "/api/progress")).length;
  const overview = async () => (await w.json<{ classes: { classId: string; practicedLastWeek: number; students: number }[] }>("t", "/api/lernstand/uebersicht")).classes;
  // Speicher füllen
  assert.equal(await count(), 0);
  assert.equal(await summary(), 0);
  assert.equal(await progress(), 0);
  await overview();
  await w.text("t", `/api/classes/${w.classA}/lernstand/kinder`);
  await w.text("s1", "/api/me/progress");
  // Runde speichern
  assert.equal((await w.roundOf("s1", "a", ["first", "first", "first", "first", "first"])).status, 200);
  assert.equal(await summary(), 1, "Wochenzeile des Kindes");
  assert.equal(await progress(), 1, "Stand je Übung");
  for (const path of [`/api/classes/${w.classA}/lernstand`, `/api/classes/${w.classA}/lernstand/kinder`, `/api/classes/${w.classA}/progress`, "/api/lernstand/uebersicht", "/api/dashboard"]) {
    assert.equal(await w.text("t", path), await w.fresh("t", path), `${path} nach der Runde`);
  }
  assert.equal(await w.text("s1", "/api/me/progress"), await w.fresh("s1", "/api/me/progress"), "Mein Fortschritt");
  const lernstand = await w.json<{ chapters: unknown[] }>("t", `/api/classes/${w.classA}/lernstand`);
  assert.ok(lernstand.chapters.length > 0, "die geübte Übung steht im Lernstand (freies Üben zählt als Kapitel)");
  assert.equal(await count(), 1);
});

test("Runde in Klasse A lässt den Speicher von Klasse B stehen", async () => {
  const w = world();
  const pathB = `/api/classes/${w.classB}/lernstand`;
  const pathA = `/api/classes/${w.classA}/lernstand`;
  await w.text("t", pathA);
  await w.text("t", pathB);
  // Eintrag von B durch eine Marke erkennbar machen: in der Datenbank ändern, ohne zu melden – bleibt im Speicher unsichtbar
  run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'block', 'a', 2, 3, 3, 100, ?, ?)",
    w.ids.s3, new Date().toISOString(), JSON.stringify([{ level: 2, outcome: "first" }, { level: 2, outcome: "first" }, { level: 2, outcome: "first" }]));
  const staleB = await w.text("t", pathB);
  assert.equal((await w.roundOf("s1", "a", ["first", "first", "first"])).status, 200);
  assert.equal(await w.text("t", pathB), staleB, "Klasse B: weiter aus dem Speicher");
  assert.equal(await w.text("t", pathA), await w.fresh("t", pathA), "Klasse A: neu gerechnet");
  assert.notEqual(staleB, await w.fresh("t", pathB), "Voraussetzung: der Speicher von B zeigte wirklich den alten Stand");
});

test("Hausaufgabe, Klassenmitglied und Klasseneinstellung: Speicher sofort ungültig", async () => {
  const w = world();
  const lernstand = () => w.json<{ students: number; kennzahlen: { homework: { open: number } } }>("t", `/api/classes/${w.classA}/lernstand`);
  const before = await lernstand();
  await w.text("t", `/api/classes/${w.classA}/lernstand/kinder`);
  await w.text("t", "/api/lernstand/uebersicht");
  await w.text("s1", "/api/assignments");
  // Hausaufgabe verteilen
  const posted = await w.call("t", "/api/assignments", "POST", { classId: w.classA, blockId: "a", level: 1, count: 3, dueDate: null });
  assert.ok(posted.status < 300, `POST /api/assignments → ${posted.status} ${await posted.clone().text()}`);
  const after = await lernstand();
  assert.equal(after.kennzahlen.homework.open, before.kennzahlen.homework.open + 1, "neue Hausaufgabe ist sofort da");
  assert.equal(await w.text("t", `/api/classes/${w.classA}/lernstand`), await w.fresh("t", `/api/classes/${w.classA}/lernstand`));
  assert.equal(await w.text("t", "/api/lernstand/uebersicht"), await w.fresh("t", "/api/lernstand/uebersicht"));
  // Kind aus der Klasse nehmen
  assert.equal(after.students, 6);
  const removed = await w.call("t", `/api/classes/${w.classA}/students/${w.ids.s2}`, "DELETE");
  assert.ok(removed.status < 300, `DELETE student → ${removed.status}`);
  assert.equal((await lernstand()).students, 5, "Kind ist sofort weg");
  const kinder = await w.json<{ students: { id: string }[] }>("t", `/api/classes/${w.classA}/lernstand/kinder`);
  assert.equal(kinder.students.length, 5);
  assert.ok(!kinder.students.some((s) => s.id === w.ids.s2));
  assert.equal(await w.text("t", `/api/classes/${w.classA}/lernstand/kinder`), await w.fresh("t", `/api/classes/${w.classA}/lernstand/kinder`));
  // Unterrichtstage der Klasse
  const lessons = await w.call("t", `/api/classes/${w.classA}/lesson-days`, "PUT", { days: [1, 3] });
  assert.ok(lessons.status < 300, `PUT lesson-days → ${lessons.status}`);
  assert.equal(await w.text("t", "/api/lernstand/uebersicht"), await w.fresh("t", "/api/lernstand/uebersicht"));
});

test("Nach Ablauf der Frist kommt wieder ein frischer Stand (auch ohne gemeldete Änderung)", () => {
  const w = world();
  let calls = 0;
  const hit = (nowMs: number) => cached(w.db, "ctx", "x", [classTag(w.classA)], () => ++calls, { nowMs });
  assert.equal(hit(10_000), 1);
  run(w.db, "UPDATE classes SET name = 'Umbenannt' WHERE id = ?", w.classA); // Schreiben am Speicher vorbei
  assert.equal(hit(10_000 + 59_000), 1);
  assert.equal(hit(10_000 + 60_000), 2);
});

test("Startseite der Kinder: GET /api/home-cards = my-challenges + my-duels (+ Tests), Challenge-Stand nach Runden aktuell", async () => {
  const w = world();
  const first = await w.json<{ challenges: unknown[]; duels: unknown[]; exams: unknown[]; refreshMs: number }>("s1", "/api/home-cards");
  assert.deepEqual([first.challenges, first.duels], [[], []]);
  assert.equal(first.refreshMs, 60_000, "ohne Test: Takt 60 s");
  const teacher403 = await w.call("t", "/api/home-cards");
  assert.equal(teacher403.status, 403, "nur Kinder");
  // Challenge: einschalten, anlegen, starten
  run(w.db, "INSERT INTO class_challenge_prefs (class_id, enabled, team_mode) VALUES (?, 1, 'random')", w.classA);
  const created = await w.call("t", "/api/challenges", "POST", { classId: w.classA, teamCount: 2, settings: { fromHour: 0, toHour: 24 } }); // Tageszeit egal: Runden zählen immer
  assert.equal(created.status, 200, await created.clone().text());
  const challenge = await created.json() as { challenge: { id: string } };
  const started = await w.call("t", `/api/challenges/${challenge.challenge.id}/start`, "POST");
  assert.equal(started.status, 200, await started.clone().text());
  for (const who of ["s1", "s4"] as const) {
    const home = await w.json<{ challenges: unknown[]; duels: unknown[] }>(who, "/api/home-cards");
    assert.equal(home.challenges.length, 1);
    assert.deepEqual(home.challenges, await w.json(who, "/api/my-challenges"));
    assert.deepEqual(home.duels, await w.json(who, "/api/my-duels"));
  }
  // Stand der Challenge ändert sich mit den Runden der Klasse: nach jeder Runde dasselbe wie ohne Speicher
  const stand = () => w.text("s4", "/api/home-cards");
  const before = await stand();
  assert.equal((await w.roundOf("s1", "a", ["first", "first", "first", "first", "first", "first"])).status, 200);
  assert.equal((await w.roundOf("s5", "b", ["first", "second", "first", "first", "first", "first"])).status, 200);
  assert.equal(await stand(), await w.fresh("s4", "/api/home-cards"), "nach den Runden wie neu gerechnet");
  assert.notEqual(await stand(), before, "und tatsächlich verändert");
  // Lehrkraft-Detail und Liste ebenso
  for (const path of ["/api/challenges", `/api/challenges/${challenge.challenge.id}`]) assert.equal(await w.text("t", path), await w.fresh("t", path), path);
});
