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
import type { SchoolOverview, SchoolView } from "@schule/kern/src/shared/admin-school.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = { id: "b5", chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a"), block("b")] }] }] };
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `nutrotto_session=${id}`;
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
