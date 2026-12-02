// Tests: Schulalltag nach dem Zurückziehen einer Werkstatt-Übung (catalog: withdrawn) – pausierte Runden verschwinden
// (Daten bleiben), laufende Runden werden trotzdem gespeichert, Serien/Hausaufgaben der Lehrkraft nennen den Grund,
// Serien und Pläne mit zurückgezogenen Übungen bleiben speicherbar – npx tsx --test server/tests/withdrawn.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, withdrawnBlock, type CatalogBlock } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { validateWorksheet } from "../worksheets.ts";
import { workshopUsageRunning } from "@schule/luecken/server/workshop-usage.ts";
import type { Level } from "../../src/content/types.ts";
import type { ClassProgress, ClassSeries } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = { grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a"), block("b")] }] }] };

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
}

function world() {
  const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] })) as Map<string, CatalogBlock>;
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, teacher: boolean) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true), s: mk("s", "Anna", false), s2: mk("s2", "Ben", false) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: keyof typeof ids, method: string, p: string, body?: unknown, status = 200) => {
    const res = await req(who, method, p, body);
    const text = await res.text();
    assert.equal(res.status, status, text);
    return JSON.parse(text) as T;
  };
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k5a);
  /** Werkstatt-Übung zurückziehen / wieder freigeben (wie refreshCatalog es im Katalog abbildet) */
  const original = new Map(catalog);
  const withdraw = (id: string) => catalog.set(id, { ...catalog.get(id)!, ready: false, withdrawn: true, workshop: true, title: `${catalog.get(id)!.title} (zurückgezogen)` });
  const restore = (id: string) => catalog.set(id, original.get(id)!);
  return { db, req, json, ids, k5a, catalog, withdraw, restore };
}

function snap(index: number, key: string, source: string, count = 6) {
  return {
    source, href: "#/ueben/a/2/6", title: "Übung a", count, pos: { index, phase: 0, key, step: 0, tries: 0 }, done: index,
    state: { v: 1, player: { current: { index, twin: false, task: { key } }, recorded: null, stepIdx: 0, runs: [{ errors: 0 }], record: { outcomes: Array.from({ length: index }, () => "first") } }, logs: [] },
  };
}

test("Pausierte Runde einer zurückgezogenen Übung: nicht in der Liste, kein Laden, Sichern ohne Fehler – Daten bleiben", async () => {
  const w = world();
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(2, "k3", "block:a"))).status, 200);
  assert.equal((await w.json<unknown[]>("s", "GET", "/api/paused")).length, 1);
  w.withdraw("a");
  assert.equal((await w.json<unknown[]>("s", "GET", "/api/paused")).length, 0);
  assert.equal((await w.req("s", "GET", "/api/paused/one?source=block:a")).status, 404);
  // während des Übens zurückgezogen: weiter sichern ist kein Fehler, ändert aber nichts
  const before = get<{ task_index: number }>(w.db, "SELECT task_index FROM paused_rounds WHERE source = 'block:a'")!.task_index;
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(3, "k4", "block:a"))).status, 200);
  assert.equal(get<{ task_index: number }>(w.db, "SELECT task_index FROM paused_rounds WHERE source = 'block:a'")!.task_index, before);
  assert.equal((await w.req("s", "PUT", "/api/paused/draft", { source: "block:a", pos: { index: 2, phase: 0, key: "k3", step: 0, tries: 0 }, inputs: [] })).status, 200);
  // erneute Freigabe: die Runde ist wieder da
  w.restore("a");
  const list = await w.json<{ source: string; at: number }[]>("s", "GET", "/api/paused");
  assert.deepEqual(list.map((item) => [item.source, item.at]), [["block:a", 3]]);
  // nie freigegebene Übung bleibt ein Fehler (404)
  assert.equal((await w.req("s", "PUT", "/api/paused", snap(1, "k2", "block:gibt-es-nicht"))).status, 404);
});

test("Pausierte Hausaufgaben-Runde und Serie: ebenfalls ausgeblendet", async () => {
  const w = world();
  const made = await w.json<{ assignmentIds: string[] }>("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["a"] }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01", count: 6 }, 201);
  const hw = made.assignmentIds[0];
  assert.equal((await w.req("s", "PUT", "/api/paused", { ...snap(1, "k2", "hw:" + hw), href: "#/hausaufgabe/" + hw })).status, 200);
  w.withdraw("a");
  assert.deepEqual(await w.json("s", "GET", "/api/paused"), []);
  w.restore("a");
  assert.equal((await w.json<unknown[]>("s", "GET", "/api/paused")).length, 1);
});

test("Eine laufende Runde einer zurückgezogenen Übung wird trotzdem gespeichert (Hausaufgabe zählt mit)", async () => {
  const w = world();
  const made = await w.json<{ assignmentIds: string[] }>("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["a"] }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01", count: 3 }, 201);
  w.withdraw("a");
  const items = [{ level: 1, outcome: "first" }, { level: 1, outcome: "first" }, { level: 1, outcome: "second" }];
  const res = await w.req("s", "POST", "/api/results", { kind: "block", blockId: "a", level: 1, items, assignmentId: made.assignmentIds[0] });
  assert.equal(res.status, 200, await res.text());
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM results WHERE block_id = 'a'")!.n, 1);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM results WHERE assignment_id = ?", made.assignmentIds[0])!.n, 1);
  // eine Übung, die es nie gab, bleibt abgelehnt
  assert.equal((await w.req("s", "POST", "/api/results", { kind: "block", blockId: "gibt-es-nicht", level: 1, items })).status, 400);
  assert.ok(withdrawnBlock(w.catalog, "a"));
  assert.equal(withdrawnBlock(w.catalog, "b"), undefined);
});

test("Aufgabenserien „Zum Üben“: nur Aufgaben verfügbarer Übungen zählen, ohne eine bleibt keine Karte", async () => {
  const w = world();
  const task = (blockId: string) => ({ blockId, level: 1, task: { intro: [], steps: [{ instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }], hint: "", explanation: "" }] } });
  const mk = async (title: string, blocks: string[]) => w.json<{ id: string }>("t", "POST", "/api/worksheets", { title, mode: "fixed", items: blocks.map(task), slug: null, published: false }, 201);
  const both = await mk("Beide", ["a", "b"]);
  const only = await mk("Nur a", ["a"]);
  for (const s of [both, only]) await w.json("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: s.id }, mode: "release", classIds: [w.k5a] }, 201);
  const counts = async () => Object.fromEntries((await w.json<ClassSeries[]>("s", "GET", "/api/my-series")).map((item) => [item.worksheet.title, item.worksheet.count]));
  assert.deepEqual(await counts(), { Beide: 2, "Nur a": 1 });
  w.withdraw("a");
  assert.deepEqual(await counts(), { Beide: 1 });
  // die Serie lässt sich weiter bearbeiten und speichern (zurückgezogene Übung bleibt darin)
  const res = await w.req("t", "PUT", `/api/worksheets/${both.id}`, { title: "Beide", mode: "fixed", items: [task("a"), task("b")], slug: null, published: false });
  assert.equal(res.status, 200, await res.text());
  w.restore("a");
  assert.deepEqual(await counts(), { Beide: 2, "Nur a": 1 });
});

test("Lehrkraft: Zuweisung und Hausaufgabe aus mehreren Übungen nennen die zurückgezogene Übung", async () => {
  const w = world();
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["a"] }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01", count: 6 }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["a", "b"] }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-02", count: 6, title: "Beide" }, 201);
  w.withdraw("a");
  const progress = await w.json<ClassProgress>("t", "GET", `/api/classes/${w.k5a}/progress`);
  assert.equal(progress.assignments.filter((item) => item.withdrawn).length, 1);
  const group = progress.groups!.find((item) => item.title === "Beide")!;
  assert.equal(group.partCount, 1);
  assert.equal(group.withdrawnParts, 1);
  const list = await w.json<{ id: string; title: string }[]>("t", "GET", "/api/withdrawn-blocks");
  assert.deepEqual(list.map((item) => item.id), ["a"]);
  assert.match(list[0].title, /zurückgezogen/);
  assert.equal((await w.req("s", "GET", "/api/withdrawn-blocks")).status, 403);
  assert.equal(all(w.db, "SELECT 1 FROM assignments").length, 3);
});

test("validateWorksheet: eine zurückgezogene Übung bleibt in der Serie erlaubt, eine unbekannte nicht", () => {
  const w = world();
  w.withdraw("a");
  const item = (blockId: string) => ({ blockId, level: 1, task: { intro: [], steps: [{ instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }], hint: "", explanation: "" }] } });
  const sheet = (blockId: string) => ({ title: "S", mode: "fixed", items: [item(blockId)], slug: null, published: false });
  assert.equal(validateWorksheet(sheet("a"), w.catalog).items[0].blockId, "a");
  assert.throws(() => validateWorksheet(sheet("nope"), w.catalog));
});

test("Nutzung vor dem Zurückziehen: nur laufende Hausaufgaben, Gruppe/Plan einmal, abgelaufene und fertige nicht", async () => {
  const w = world();
  const hw = (blocks: string[], dueDate: string, extra: object = {}) =>
    w.json<{ assignmentIds: string[]; groupIds: string[] }>("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: blocks }, mode: "homework", classIds: [w.k5a], dueDate, count: 3, ...extra }, 201);
  const running = await hw(["a"], "2999-01-01");
  await hw(["a"], "2000-01-01"); // abgelaufen
  await hw(["a", "b"], "2999-02-01", { title: "Beide" }); // Gruppe: eine Hausaufgabe, nicht zwei Teile
  let usage = workshopUsageRunning(w.db, "a");
  assert.equal(usage.assignments, 2);
  assert.match(usage.summary, /^2 laufende Hausaufgaben/);
  // beide Kinder haben die laufende Einzel-Hausaufgabe erledigt: zählt nicht mehr
  for (const who of ["s", "s2"] as const) {
    const res = await w.req(who, "POST", "/api/results", { kind: "block", blockId: "a", level: 1, items: [{ level: 1, outcome: "first" }, { level: 1, outcome: "first" }, { level: 1, outcome: "first" }], assignmentId: running.assignmentIds[0] });
    assert.equal(res.status, 200, await res.text());
  }
  usage = workshopUsageRunning(w.db, "a");
  assert.equal(usage.assignments, 1);
  assert.equal(workshopUsageRunning(w.db, "gibt-es-nicht").summary, "wird nirgends verwendet");
});
