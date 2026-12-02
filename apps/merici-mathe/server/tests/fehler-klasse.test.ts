// Tests: Häufige Fehler der Klasse (server/fehler-klasse.ts, GET /api/classes/:id/lernstand/fehler) – nur Kinder der Klasse,
// Zugriffsschutz, Filter Kapitel/Abschnitt/Übung und Zeitraum, Regel aus den Runden
// – npx tsx --test server/tests/fehler-klasse.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level, Task } from "../../src/content/types.ts";
import type { CheckLog, TaskLog } from "../../src/shared/api-types.ts";
import type { ClassErrorList } from "../../src/shared/lernstand.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string, title: string) => ({ id, title, levels: { 1: "leicht", 2: "mittel" } });
const catalog = buildCatalog([
  { grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Plus", blocks: [block("plus", "Addieren")] }] }] },
  { grade: 6, chapters: [{ number: "2", title: "Brüche", sections: [{ number: "2.1", title: "Mal", blocks: [block("mal", "Multiplizieren")] }] }] },
], () => ({ levels: [1, 2] as Level[] }));

const task = (blockId = "plus", level: Level = 1): Task => ({
  blockId, level, key: `${blockId}-${level}`,
  steps: [{
    instruction: "Rechne 7 + 3.", hint: "Tipp", explanation: "So geht's",
    content: [{ t: "text", parts: ["7 + 3 = ", { gap: "number", answer: 10, mistakes: [{ value: 12, message: "Zu viel – zähl noch einmal.", tag: "aufgerundet" }] }] }],
  }],
} as unknown as Task);

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "geheim", catalog });
  const g5a = { "1": { id: 1, uuid: "grp-5a", act: "klasse.5a", name: "Klasse 5a" } };
  const g5b = { "2": { id: 2, uuid: "grp-5b", act: "klasse.5b", name: "Klasse 5b" } };
  const mk = (sub: string, name: string, account: string, teacher: boolean, groups: object) =>
    provisionUser(db, { sub, name, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    teacher: mk("t", "Herr Lehrer", "herr.lehrer", true, g5a), other: mk("o", "Frau Fremd", "frau.fremd", true, g5b),
    s1: mk("s1", "Lina Kranich", "lina.kranich", false, g5a), s2: mk("s2", "Mats Beispielmann", "mats.beispielmann", false, g5a),
    s3: mk("s3", "Nora Nebenan", "nora.nebenan", false, g5b),
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids | null, p: string) => app.request(p, { method: "GET", headers: who ? { Cookie: cookie[who] } : {} });
  const classOf = (userId: string) => get<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ?", userId)!.class_id;
  const classA = classOf(ids.s1), classB = classOf(ids.s3);
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.teacher, classA);
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.other, classB);
  return { db, ids, req, classA, classB };
}

const num = (text: string) => ({ kind: "number" as const, text });
const neu = (text: string, targeted: boolean, code: string | null = null, at = new Date().toISOString()): CheckLog => ({ inputs: [num(text)], status: ["error"], at, codes: [code], targeted: [targeted] });
function round(db: Db, userId: string, checks: CheckLog[][], t = task(), mistakes?: unknown) {
  const log: TaskLog[] = checks.map((list) => ({ task: t, outcome: "failed", steps: [{ hintOpened: false, solutionShown: true, checks: list }] }));
  run(db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json, log_json, mistakes_json) VALUES (?, 'block', ?, ?, 0, ?, 0, ?, ?, ?, ?)",
    userId, t.blockId, t.level, log.length, new Date().toISOString(), JSON.stringify(log.map(() => ({ level: t.level, outcome: "failed" }))), JSON.stringify(log), mistakes ? JSON.stringify(mistakes) : null);
}

const getList = async (w: ReturnType<typeof world>, who: Parameters<ReturnType<typeof world>["req"]>[0], classId: string, query = "") => {
  const res = await w.req(who, `/api/classes/${classId}/lernstand/fehler${query}`);
  assert.equal(res.status, 200);
  return (await res.json()) as ClassErrorList;
};

test("Häufige Fehler der Klasse: nur Kinder dieser Klasse, mit Namen, Regel und Fehlerart", async () => {
  const w = world();
  const rule = [{ code: "aufgerundet", tag: "aufgerundet", rule: "Zähle genau nach.", n: 1, fixed: 0 }];
  round(w.db, w.ids.s1, [[neu("12", true, "aufgerundet")]], task(), rule);
  round(w.db, w.ids.s2, [[neu("12", true, "aufgerundet")], [neu("12", true, "aufgerundet")]], task(), rule);
  round(w.db, w.ids.s1, [[neu("99", false)]]);
  round(w.db, w.ids.s2, [[neu("99", false)]]);
  // Kind der anderen Klasse: darf nirgends auftauchen
  round(w.db, w.ids.s3, [[neu("12", true, "aufgerundet")], [neu("77", false)], [neu("77", false)]]);

  const list = await getList(w, "teacher", w.classA);
  assert.equal(list.students, 2);
  assert.equal(list.kidsWithErrors, 2);
  assert.equal(list.events, 5);
  assert.equal(list.groups.length, 2);
  const coded = list.groups[0];
  assert.equal(coded.code, "aufgerundet");
  assert.equal(coded.count, 3);
  assert.equal(coded.rule, "Zähle genau nach.");
  assert.equal(coded.blockTitle, "Addieren");
  // Ort: der Abschnitt mit Nummer („1.1 …“), nicht „Kapitel 1.1“
  assert.doesNotMatch(coded.place, /^Kapitel \d+\.\d/);
  assert.deepEqual(coded.kids.map((k) => [k.name, k.count]), [["Lina Kranich", 1], ["Mats Beispielmann", 2]]);
  const uncoded = list.groups[1];
  assert.equal(uncoded.code, null);
  assert.equal(uncoded.tag, "Eingabe 99");
  assert.equal(uncoded.kids.length, 2);
  assert.ok(!JSON.stringify(list).includes("Nora Nebenan") && !JSON.stringify(list).includes(w.ids.s3));
  assert.ok(list.scope.chapters.length >= 0);

  // die andere Klasse sieht nur ihr Kind (77 wird erst ab zwei Kindern gezeigt, 12 hat eine Fehlerart)
  const other = await getList(w, "other", w.classB);
  assert.equal(other.groups.length, 1);
  assert.deepEqual(other.groups[0].kids.map((k) => k.name), ["Nora Nebenan"]);
});

test("Häufige Fehler der Klasse: Filter Übung und Zeitraum", async () => {
  const w = world();
  round(w.db, w.ids.s1, [[neu("12", true, "aufgerundet")]]);
  round(w.db, w.ids.s1, [[neu("5", true, "falsch-mal")]], task("mal", 1));
  assert.equal((await getList(w, "teacher", w.classA)).groups.length, 2);
  assert.deepEqual((await getList(w, "teacher", w.classA, "?uebung=mal")).groups.map((g) => g.blockId), ["mal"]);
  assert.equal((await getList(w, "teacher", w.classA, "?uebung=gibtsnicht")).groups.length, 0);
  // Liste von Übungen (Warnzahl „n häufige Fehler“ der Klassenkarte): nur diese, Unbekanntes fällt weg
  const all = (await getList(w, "teacher", w.classA)).groups.map((g) => g.blockId).sort();
  assert.deepEqual((await getList(w, "teacher", w.classA, `?uebung=${all.join(",")}`)).groups.map((g) => g.blockId).sort(), all);
  assert.deepEqual((await getList(w, "teacher", w.classA, "?uebung=mal,gibtsnicht")).groups.map((g) => g.blockId), ["mal"]);
  // alter Fehler außerhalb von „letzte 4 Wochen“
  round(w.db, w.ids.s2, [[neu("12", true, "aufgerundet", "2026-01-05T10:00:00.000Z")]]);
  run(w.db, "UPDATE input_errors SET at = '2020-01-01T10:00:00.000Z' WHERE input_key LIKE '%5'");
  assert.equal((await getList(w, "teacher", w.classA, "?zeitraum=4w")).groups.length, 1);
});

test("Häufige Fehler in einer Hausaufgabe: nur die Empfänger:innen (?kinder=) und Fehler seit dem Verteilen (?zeitraum=frei&von=)", async () => {
  const w = world();
  round(w.db, w.ids.s1, [[neu("12", true, "aufgerundet")]]);
  round(w.db, w.ids.s2, [[neu("12", true, "aufgerundet")]]);
  const both = await getList(w, "teacher", w.classA, "?uebung=plus");
  assert.deepEqual(both.groups[0].kids.map((k) => k.id).sort(), [w.ids.s1, w.ids.s2].sort());
  const one = await getList(w, "teacher", w.classA, `?uebung=plus&kinder=${w.ids.s1}`);
  assert.equal(one.students, 1);
  assert.deepEqual(one.groups[0].kids.map((k) => k.id), [w.ids.s1]);
  // Kind einer anderen Klasse in „kinder“ zählt nicht
  assert.equal((await getList(w, "teacher", w.classA, `?uebung=plus&kinder=${w.ids.s3}`)).students, 0);
  // Fehler von vor drei Tagen, Hausaufgabe heute verteilt: gehören nicht dazu
  run(w.db, "UPDATE input_errors SET at = ?", new Date(Date.now() - 3 * 86_400_000).toISOString());
  const today = new Date().toLocaleDateString("sv-SE");
  assert.equal((await getList(w, "teacher", w.classA, `?uebung=plus&zeitraum=frei&von=${today}`)).groups.length, 0);
});

test("Häufige Fehler in einer Hausaufgabe (?aufgabe=): nur Runden dieser Hausaufgabe, keine selbst gewählten Stufen; fremde Hausaufgabe 404", async () => {
  const w = world();
  run(w.db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, created_by, created_at) VALUES ('hw1', ?, 'block', 'plus', 1, 6, ?, ?)", w.classA, w.ids.teacher, new Date().toISOString());
  run(w.db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, created_by, created_at) VALUES ('hwB', ?, 'block', 'plus', 1, 6, ?, ?)", w.classB, w.ids.other, new Date().toISOString());
  // s1: Runde der Hausaufgabe (Stufe leicht); s2: selbst gewählte Runde auf Stufe mittel in derselben Übung
  round(w.db, w.ids.s1, [[neu("12", true, "aufgerundet")]], task("plus", 1));
  run(w.db, "UPDATE results SET assignment_id = 'hw1' WHERE user_id = ?", w.ids.s1);
  round(w.db, w.ids.s2, [[neu("12", true, "aufgerundet")]], task("plus", 2));
  const all = await getList(w, "teacher", w.classA, "?uebung=plus");
  assert.equal(all.groups.length, 2, "ohne ?aufgabe= beide Stufen");
  const hw = await getList(w, "teacher", w.classA, "?uebung=plus&aufgabe=hw1");
  assert.equal(hw.groups.length, 1);
  assert.equal(hw.groups[0].level, 1);
  assert.deepEqual(hw.groups[0].kids.map((k) => k.id), [w.ids.s1]);
  assert.equal((await w.req("teacher", `/api/classes/${w.classA}/lernstand/fehler?uebung=plus&aufgabe=hwB`)).status, 404, "Hausaufgabe einer anderen Klasse");
});

test("Häufige Fehler der Klasse: fremde Lehrkraft, Kinder und Abgemeldete bekommen nichts", async () => {
  const w = world();
  round(w.db, w.ids.s1, [[neu("12", true, "aufgerundet")]]);
  const path = (id: string) => `/api/classes/${id}/lernstand/fehler`;
  const stranger = await w.req("other", path(w.classA));
  assert.equal(stranger.status, 404, "fremde Lehrkraft");
  // Einsicht (geteilt zum Ansehen) genügt
  run(w.db, "INSERT INTO class_shares (class_id, teacher_id, access, created_at) VALUES (?, ?, 'view', '2026-01-01T00:00:00.000Z')", w.classA, w.ids.other);
  assert.equal((await w.req("other", path(w.classA))).status, 200);
  assert.equal((await w.req("s1", path(w.classA))).status, 403);
  assert.equal((await w.req("s3", path(w.classA))).status, 403);
  assert.equal((await w.req(null, path(w.classA))).status, 401);
  assert.equal((await w.req("teacher", path("gibt-es-nicht"))).status >= 400, true);
});
