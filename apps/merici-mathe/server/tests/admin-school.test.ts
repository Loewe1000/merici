// Schulüberblick für Admins (server/admin-school.ts): nur Admins, richtige Summen, keine Namen von Kindern, Ansicht je Admin
// – npx tsx --test server/tests/admin-school.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import type { SchoolLive, SchoolOverview, SchoolView } from "@schule/kern/src/shared/admin-school.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = { grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a"), block("b")] }] }] };
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
}

// Mittags Ortszeit: sonst rutscht der Tag kurz vor Mitternacht (Server rechnet in Ortszeit)
const daysAgo = (n: number) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d.toISOString(); };
function round(db: Db, userId: string, blockId: string, n: number, createdAt: string, level = 2) {
  const items = Array.from({ length: n }, () => ({ blockId, level, outcome: "first" }));
  run(db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json, log_json) VALUES (?, 'block', ?, ?, ?, ?, 100, ?, ?, '[]')", userId, blockId, level, n, n, createdAt, JSON.stringify(items));
}

function world() {
  const db = openDatabase(":memory:");
  const cfg = { ...config, demoMode: false, logRequests: false, adminAccounts: ["chef.admin"] as readonly string[] };
  const app = createApp({ db, config: cfg, secret: "s", catalog });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const g10a = { "2": { id: 2, uuid: "u10a", act: "klasse.10a", name: "Klasse 10a" } };
  const mk = (sub: string, name: string, account: string, teacher: boolean, groups: object) =>
    provisionUser(db, { sub, name, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    admin: mk("a", "Chef Admin", "chef.admin", true, {}),
    t: mk("t", "Frau Lehrerin", "frau.lehrerin", true, g5a),
    s: mk("s", "Anna Beispiel", "anna.beispiel", false, g5a),
    s2: mk("s2", "Ben Zweit", "ben.zweit", false, g5a),
    s3: mk("s3", "Clara Dritt", "clara.dritt", false, g10a),
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k5a);
  const call = (who: keyof typeof ids | null, p: string, method = "GET", body?: unknown) =>
    app.request(p, { method, headers: { ...(who ? { Cookie: cookie[who] } : {}), "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { db, ids, call };
}

test("Schulüberblick: nur Admins (403), ohne Anmeldung 401", async () => {
  const w = world();
  assert.equal((await w.call("t", "/api/admin/schule")).status, 403);
  assert.equal((await w.call("s", "/api/admin/schule")).status, 403);
  assert.equal((await w.call(null, "/api/admin/schule")).status, 401);
  assert.equal((await w.call("t", "/api/admin/schule/ansicht")).status, 403);
  assert.equal((await w.call("t", "/api/admin/schule/ansicht", "PUT", { hidden: ["zahlen"] })).status, 403);
  assert.equal((await w.call("admin", "/api/admin/schule")).status, 200);
});

test("Schulüberblick: Summen von Woche und Vorwoche, Klassenzeile, Übungen – und keine Namen von Kindern", async () => {
  const w = world();
  // diese Woche (heute): Anna 10 + 5 Aufgaben, Ben 4; Vorwoche (vor 7 Tagen): Anna 6; Clara (10a) übt nie
  round(w.db, w.ids.s, "a", 10, new Date().toISOString());
  round(w.db, w.ids.s, "b", 5, new Date().toISOString());
  round(w.db, w.ids.s2, "a", 4, new Date().toISOString());
  round(w.db, w.ids.s, "a", 6, daysAgo(7));
  const res = await w.call("admin", "/api/admin/schule");
  assert.equal(res.status, 200);
  const text = await res.text();
  const o = JSON.parse(text) as SchoolOverview;

  assert.deepEqual(o.zahlen.tasks, { now: 19, before: 6 });
  assert.deepEqual(o.zahlen.rounds, { now: 3, before: 1 });
  assert.deepEqual(o.zahlen.activeKids, { now: 2, before: 1 });
  assert.ok(o.zahlen.kidsTotal >= 2);
  assert.deepEqual(o.rekorde, { ...o.rekorde, tasks: 25, rounds: 4, kids: 2, praiseSent: 0, praiseOpened: 0, homeworkDue: 0, homeworkOnTime: 0 });
  assert.equal(o.verlauf.weeks.at(-1)?.current, true);
  assert.equal(o.verlauf.weeks.at(-1)?.tasks, 19);
  assert.equal(o.verlauf.weeks.at(-2)?.tasks, 6);
  // Tage: laufende Woche und die vier davor, ab einem Montag bis heute; Summen passen zu den Wochen
  const days = o.verlauf.days;
  assert.equal(new Date(days[0].date + "T12:00:00Z").getUTCDay(), 1);
  assert.ok(days.length >= 29 && days.length <= 35);
  assert.equal(days.at(-1)?.current, true);
  assert.equal(days.at(-1)?.date, o.today);
  assert.equal(days.filter((d) => d.date >= o.weekFrom).reduce((n, d) => n + d.tasks, 0), 19);
  assert.equal(days.filter((d) => d.date >= o.lastWeekFrom && d.date < o.weekFrom).reduce((n, d) => n + d.tasks, 0), 6);
  for (const d of days) if (new Date(d.date + "T12:00:00Z").getUTCDay() % 6 === 0) assert.equal(d.free, "Wochenende");
  const times = o.verlauf.times;
  assert.equal(times.morning + times.afternoon + times.evening + times.free, 25);

  // Klassen natürlich sortiert: 5a vor 10a
  assert.deepEqual(o.klassen.map((k) => k.name), ["Klasse 5a", "Klasse 10a"]);
  const k5 = o.klassen[0], k10 = o.klassen[1];
  assert.equal(k5.teacher, "Frau Lehrerin");
  assert.equal(k5.students, 2);
  assert.equal(k5.active, 2);
  assert.equal(k5.tasksPerKid, 9.5);
  assert.equal(k5.lastActive, o.today);
  assert.equal(k5.quietDays, null);
  assert.equal(k10.students, 1);
  assert.equal(k10.active, 0);
  assert.equal(k10.lastActive, null);

  // Übungen: „Übung a“ 20 Aufgaben bei 2 Kindern
  assert.deepEqual(o.inhalte.popular[0], { blockId: "a", title: "Übung a", tasks: 20, kids: 2 });
  assert.deepEqual(o.inhalte.tricky, [], "zu wenige Aufgaben und Kinder");

  for (const name of ["Anna", "Beispiel", "Ben Zweit", "Zweit", "Clara", "Dritt"]) assert.ok(!text.includes(name), `Name ${name} darf nicht in der Antwort stehen`);
  assert.ok(text.includes("Frau Lehrerin"));
});

test("Schulüberblick: Klasse ohne Runde seit 14 Tagen ist „ruhig“", async () => {
  const w = world();
  round(w.db, w.ids.s, "a", 5, daysAgo(20));
  const o = (await (await w.call("admin", "/api/admin/schule")).json()) as SchoolOverview;
  const k5 = o.klassen.find((k) => k.name === "Klasse 5a")!;
  assert.equal(k5.quietDays, 20);
  assert.equal(k5.active, 0);
});

test("Schulüberblick: Ansicht (ausgeblendete Abschnitte) wird je Admin gespeichert, Ungültiges abgelehnt", async () => {
  const w = world();
  assert.deepEqual(await (await w.call("admin", "/api/admin/schule/ansicht")).json(), { hidden: [] });
  const put = await w.call("admin", "/api/admin/schule/ansicht", "PUT", { hidden: ["rekorde", "zahlen", "rekorde"] });
  assert.equal(put.status, 200);
  assert.deepEqual(((await put.json()) as SchoolView).hidden, ["zahlen", "rekorde"]);
  assert.deepEqual(((await (await w.call("admin", "/api/admin/schule/ansicht")).json()) as SchoolView).hidden, ["zahlen", "rekorde"]);
  assert.equal((await w.call("admin", "/api/admin/schule/ansicht", "PUT", { hidden: ["nix"] })).status, 400);
  assert.equal((await w.call("admin", "/api/admin/schule/ansicht", "PUT", { hidden: "zahlen" })).status, 400);
  assert.equal((await w.call("admin", "/api/admin/schule/ansicht", "PUT", { hidden: [] })).status, 200);
  assert.deepEqual(((await (await w.call("admin", "/api/admin/schule/ansicht")).json()) as SchoolView).hidden, []);
});

const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000).toISOString();
function pausedRound(db: Db, userId: string, updatedAt: string, finishedAt: string | null = null) {
  const state = { v: 1, kind: "block", session: { count: 8, current: { task: { key: "k", level: 2 }, index: 2 }, lastLevel: 2 } };
  run(db, `INSERT INTO paused_rounds (user_id, source, assignment_id, href, title, task_index, phase, task_key, step, tries, done, count, state_json, draft_json, created_at, updated_at, finished_at)
    VALUES (?, 'block:a', NULL, '#/ueben/a', 'Übung a', 2, 0, 'k', 0, 0, 2, 8, ?, NULL, ?, ?, ?)`, userId, JSON.stringify(state), minutesAgo(10), updatedAt, finishedAt);
}

test("Schulüberblick live: nur Admins", async () => {
  const w = world();
  assert.equal((await w.call("t", "/api/admin/schule/live")).status, 403);
  assert.equal((await w.call("s", "/api/admin/schule/live")).status, 403);
  assert.equal((await w.call(null, "/api/admin/schule/live")).status, 401);
  assert.equal((await w.call("admin", "/api/admin/schule/live")).status, 200);
});

test("Schulüberblick live: „übt gerade“ je Schule und Klasse (laufende Runde, höchstens 5 Minuten alt), eben Fertige getrennt, keine Namen", async () => {
  const w = world();
  pausedRound(w.db, w.ids.s, minutesAgo(1)); // Anna (5a): übt gerade
  pausedRound(w.db, w.ids.s3, minutesAgo(1)); // Clara (10a): übt gerade
  pausedRound(w.db, w.ids.s2, minutesAgo(20)); // Ben (5a): vor 20 Minuten liegen gelassen, zählt nicht …
  run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json, log_json) VALUES (?, 'block', 'a', 2, 4, 5, 80, ?, '[]', '[]')", w.ids.s2, minutesAgo(2)); // … aber eben fertig
  const res = await w.call("admin", "/api/admin/schule/live");
  const text = await res.text();
  const o = JSON.parse(text) as SchoolLive;
  assert.equal(o.practicing, 2);
  assert.equal(o.online, 1);
  assert.equal(o.minutes, 5);
  const classes = Object.fromEntries(o.classes.map((c) => [c.classId, c]));
  const id5a = get<{ id: string }>(w.db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const id10a = get<{ id: string }>(w.db, "SELECT id FROM classes WHERE name = 'Klasse 10a'")!.id;
  assert.deepEqual(classes[id5a], { classId: id5a, practicing: 1, online: 1 });
  assert.deepEqual(classes[id10a], { classId: id10a, practicing: 1, online: 0 });
  for (const name of ["Anna", "Beispiel", "Ben", "Zweit", "Clara", "Dritt"]) assert.ok(!text.includes(name), `Name ${name} darf nicht in der Antwort stehen`);

  // eine fertig markierte Runde zählt nicht als laufend
  const w2 = world();
  pausedRound(w2.db, w2.ids.s, minutesAgo(1), minutesAgo(1));
  const o2 = (await (await w2.call("admin", "/api/admin/schule/live")).json()) as SchoolLive;
  assert.equal(o2.practicing, 0);
  assert.deepEqual(o2.classes, []);
});

test("Schulüberblick live: 24 Stunden, je Stunde verschiedene Kinder und Aufgaben, Ältere fehlen", async () => {
  const w = world();
  const at = (hoursAgo: number) => new Date(Date.now() - hoursAgo * 3_600_000).toISOString();
  round(w.db, w.ids.s, "a", 10, at(0));
  round(w.db, w.ids.s, "b", 5, at(0)); // dasselbe Kind, dieselbe Stunde: ein Kind
  round(w.db, w.ids.s2, "a", 4, at(0));
  round(w.db, w.ids.s3, "a", 7, at(3));
  round(w.db, w.ids.s, "a", 9, at(30)); // älter als 24 Stunden
  const o = (await (await w.call("admin", "/api/admin/schule/live")).json()) as SchoolLive;
  assert.equal(o.hours.length, 24);
  assert.equal(o.hours.at(-1)?.current, true);
  assert.equal(o.hours.filter((h) => h.current).length, 1);
  assert.ok(o.hours.every((h, i) => i === 0 || Date.parse(h.from) - Date.parse(o.hours[i - 1].from) === 3_600_000), "lückenlos, stündlich, älteste zuerst");
  assert.ok(o.hours.every((h) => Number.isInteger(h.hour) && h.hour >= 0 && h.hour <= 23));
  const barAt = (iso: string) => o.hours.filter((h) => h.from <= iso).at(-1)!;
  const now = barAt(at(0)), earlier = barAt(at(3));
  assert.deepEqual([now.tasks, now.kids], [19, 2]);
  assert.deepEqual([earlier.tasks, earlier.kids], [7, 1]);
  assert.equal(o.hours.reduce((n, h) => n + h.tasks, 0), 26, "die 30 Stunden alte Runde fehlt");
  assert.equal(o.hours[0].hour, (o.hours.at(-1)!.hour + 1) % 24, "24 Stunden: erste und letzte Stunde grenzen aneinander");
});

test("Schulüberblick live: offene Runde (vor 10 Minuten gesichert) zählt als Kind samt geprüfter Aufgaben in der Stunde ihrer Sicherung; wer „übt gerade“ zählt, ist in der laufenden Stunde", async () => {
  const w = world();
  pausedRound(w.db, w.ids.s2, minutesAgo(10)); // 2 geprüfte Aufgaben, offen
  pausedRound(w.db, w.ids.s, minutesAgo(1)); // übt gerade
  const o = (await (await w.call("admin", "/api/admin/schule/live")).json()) as SchoolLive;
  const barAt = (iso: string) => o.hours.filter((h) => h.from <= iso).at(-1)!;
  assert.equal(o.practicing, 1);
  assert.ok(barAt(minutesAgo(10)).kids >= 1);
  assert.ok(o.hours.at(-1)!.kids >= o.practicing, "laufende Stunde enthält alle, die gerade üben");
  assert.equal(o.hours.reduce((n, h) => n + h.tasks, 0), 4, "offene Runden: je 2 geprüfte Aufgaben");
  assert.equal(o.hours.reduce((n, h) => n + h.kids, 0) >= 2, true);
});
