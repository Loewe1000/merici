// „Diese Woche“ auf der Startseite: Kinder je Tag, 3+-Tage, nur eigene Klassen; Säule antippen: wer an dem Tag geübt hat – npx tsx --test server/tests/week-activity.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import { get, openDatabase, run } from "@app/server/db.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { classScope, dayActivity, localDate, teacherScope, weekActivity } from "../../dashboard.ts";

test("weekActivity: Kinder und Aufgaben je Tag, regelmäßig = 3+ Tage, nur Kinder der eigenen Klassen", () => {
  const db = openDatabase(":memory:");
  const options: ProvisioningOptions = { teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s" };
  const g = (n: string) => ({ "1": { id: 1, uuid: `u${n}`, act: `klasse.${n}`, name: `Klasse ${n}` } });
  const mk = (sub: string, teacher: boolean, cls: string) => provisionUser(db, { sub, name: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g(cls) }, options).user.id;
  const t = mk("t", true, "5a"), other = mk("other", true, "5b");
  const [a, b, c] = ["a", "b", "c"].map((k) => mk(k, false, "5a")), x = mk("x", false, "5b");
  const k1 = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id, k2 = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5b'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", t, k1); run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", other, k2);
  const now = new Date(2026, 9, 21, 12); // Mittwoch 21.10.2026 (Ortszeit)
  const at = (offset: number, hour = 10) => new Date(2026, 9, 21 + offset, hour).toISOString();
  const round = (user: string, when: string, total: number) =>
    run(db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json, log_json) VALUES (?, 'block', 'a', 1, ?, ?, 100, ?, '[]', '[]')", user, total, total, when);
  // a: heute, gestern, vorgestern (3 Tage, zwei Runden heute); b: heute; c: vor 7 Tagen (außerhalb); x: fremde Klasse
  round(a, at(0), 5); round(a, at(0, 14), 5); round(a, at(-1), 4); round(a, at(-2), 6);
  round(b, at(0), 3); round(c, at(-7), 9); round(x, at(0), 50);

  const w = weekActivity(db, teacherScope(t), now);
  assert.equal(w.days.length, 7);
  assert.equal(w.days[6].date, "2026-10-21");
  assert.equal(w.days[0].date, "2026-10-15");
  assert.deepEqual(w.days.map((d) => d.kids), [0, 0, 0, 0, 1, 1, 2]);
  assert.deepEqual(w.days.map((d) => d.tasks), [0, 0, 0, 0, 6, 4, 13]);
  assert.deepEqual(w.days.map((d) => d.regularKids), [0, 0, 0, 0, 1, 1, 1], "a übt an 3 Tagen, b nur an einem");
  assert.equal(w.practiced, 2, "c (vor 7 Tagen) und x (fremde Klasse) zählen nicht");
  assert.equal(w.total, 3);
  assert.equal(w.regular, 1);
  assert.equal(w.days[3].schoolDay, false, "Samstag 17.10. ist kein Schultag");
  // einzelne Klasse: gleiche Zählung nur für diese Klasse
  assert.equal(weekActivity(db, classScope(k2), now).practiced, 1);
});

test("dayActivity: wer an einem Tag geübt hat, mit Aufgaben, Runden und Übungen, nur eigene Klassen", () => {
  const db = openDatabase(":memory:");
  const options: ProvisioningOptions = { teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s" };
  const g = (n: string) => ({ "1": { id: 1, uuid: `u${n}`, act: `klasse.${n}`, name: `Klasse ${n}` } });
  const mk = (sub: string, teacher: boolean, cls: string) => provisionUser(db, { sub, name: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g(cls) }, options).user.id;
  const t = mk("t", true, "5a"), other = mk("other", true, "5b");
  const [a, b, c] = ["anna", "ben", "cem"].map((k) => mk(k, false, "5a")), x = mk("x", false, "5b");
  const k1 = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id, k2 = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5b'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", t, k1); run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", other, k2);
  const at = (offset: number, hour = 10) => new Date(2026, 9, 21 + offset, hour).toISOString();
  const round = (user: string, when: string, total: number, block = "a") =>
    run(db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json, log_json) VALUES (?, 'block', ?, 1, ?, ?, 100, ?, '[]', '[]')", user, block, total, total, when);
  // a: zwei Runden in zwei Übungen am 21.10., b: eine Runde am 21.10. spät abends, c: am Tag davor, x: fremde Klasse
  round(a, at(0, 9), 5, "a"); round(a, at(0, 14), 4, "b"); round(b, at(0, 23), 3); round(c, at(-1, 23), 9); round(x, at(0), 50);
  const titles: Record<string, string> = { a: "Runden", b: "Schätzen" };

  const day = dayActivity(db, teacherScope(t), "2026-10-21", (id) => titles[id]);
  assert.equal(day.date, "2026-10-21");
  assert.deepEqual(day.students.map((s) => s.name), ["anna", "ben"], "meiste Aufgaben zuerst; c (Vortag) und x (fremde Klasse) fehlen");
  assert.equal(day.students[0].tasks, 9);
  assert.equal(day.students[0].rounds, 2);
  assert.deepEqual(day.students[0].titles, ["Runden", "Schätzen"]);
  assert.equal(day.students[0].classId, k1);
  assert.equal(day.students[0].levels, undefined, "ohne Kurse kein Feld");
  // einzelne Klasse und ein Tag ohne Runden
  assert.deepEqual(dayActivity(db, classScope(k2), "2026-10-21", () => undefined).students.map((s) => s.tasks), [50]);
  assert.deepEqual(dayActivity(db, teacherScope(t), "2026-10-19", () => undefined).students, []);
});

test("GET /api/dashboard/day und /api/classes/:id/day: falscher, unmöglicher, künftiger oder zu alter Tag ergibt 400, fremde Klasse keinen Zugriff", async () => {
  const db = openDatabase(":memory:");
  const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [{ id: "a", title: "Übung a", coverage: "taught", levels: { 1: "x" } }] }] }] }, () => ({ levels: [1] as (1 | 2 | 3)[] }));
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog });
  const options: ProvisioningOptions = { teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s" };
  const g = (n: string) => ({ "1": { id: 1, uuid: `u${n}`, act: `klasse.${n}`, name: `Klasse ${n}` } });
  const mk = (sub: string, teacher: boolean, cls: string) => provisionUser(db, { sub, name: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g(cls) }, options).user.id;
  const t = mk("t", true, "5a"), other = mk("other", true, "5b");
  mk("anna", false, "5a"); mk("x", false, "5b");
  const k1 = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id, k2 = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5b'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", t, k1); run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", other, k2);
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), t, now, "2999-01-01T00:00:00.000Z", now);
  const status = async (p: string) => (await app.request(p, { headers: { Cookie: `${SESSION_COOKIE}=${id}` } })).status;

  const today = localDate(new Date());
  for (const base of ["/api/dashboard/day", `/api/classes/${k1}/day`]) {
    assert.equal(await status(`${base}?datum=${today}`), 200, `${base}: heute`);
    assert.equal(await status(`${base}?datum=${localDate(new Date(), 1)}`), 400, `${base}: morgen`);
    assert.equal(await status(`${base}?datum=${localDate(new Date(), -400)}`), 400, `${base}: mehr als ein Jahr zurück`);
    assert.equal(await status(`${base}?datum=abc`), 400, `${base}: kein Datum`);
    assert.equal(await status(`${base}?datum=2026-02-30`), 400, `${base}: unmöglicher Tag`);
    assert.equal(await status(base), 400, `${base}: ohne Datum`);
  }
  assert.ok([403, 404].includes(await status(`/api/classes/${k2}/day?datum=${today}`)), "fremde Klasse");
});
