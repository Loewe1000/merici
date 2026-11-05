// Tests: pausierte Runden nach dem Zurückziehen einer Übung (geändert, ersetzt, Lehrkraft), doppelt beendete Runde (duplicate),
// Positionen mit „Ähnlichen Aufgaben“, Dashboard ohne zurückgezogene Hausaufgaben – npx tsx --test server/tests/paused-changed-duplicate.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, type CatalogBlock } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { localDate } from "@schule/kern/server/dashboard.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = { grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a"), block("b")] }] }] };

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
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


const task = (blockId: string) => ({ blockId, level: 1, task: { intro: [], steps: [{ instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }], hint: "", explanation: "" }] } });

test("Serie mit zurückgezogener Übung: pausierte Runde ist „geändert“ (keine Karte), neue Runde ersetzt sie ohne 409, Lehrkraft zählt sie nicht als angefangen", async () => {
  const w = world();
  const sheet = await w.json<{ id: string }>("t", "POST", "/api/worksheets", { title: "Gemischt", mode: "fixed", items: [task("a"), task("b"), task("a"), task("b")], slug: null, published: false }, 201);
  const made = await w.json<{ assignmentIds: string[] }>("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: sheet.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  const source = "hw:" + made.assignmentIds[0];
  assert.equal((await w.req("s", "PUT", "/api/paused", { ...snap(2, "k3", source, 4), href: "#/x" })).status, 200);
  assert.equal((await w.json<{ changed?: boolean }[]>("s", "GET", "/api/paused"))[0].changed, undefined);
  const started = async () => (await w.json<{ assignments: { id: string; pausedBy?: object }[] }>("t", "GET", `/api/classes/${w.k5a}/progress`)).assignments.find((a) => a.id === made.assignmentIds[0])!.pausedBy;
  assert.ok(await started(), "Lehrkraft: vor dem Rückzug „angefangen“");
  w.withdraw("b");
  const list = await w.json<{ source: string; changed?: boolean }[]>("s", "GET", "/api/paused");
  assert.deepEqual(list.map((item) => [item.source, item.changed]), [[source, true]]);
  assert.equal((await w.json<{ changed?: boolean }>("s", "GET", "/api/paused/one?source=" + encodeURIComponent(source))).changed, true);
  assert.equal(await started(), undefined, "Lehrkraft: nicht „angefangen“");
  // neue Runde mit der verbliebenen Anzahl (2): ersetzt die alte, kein „anderes Fenster“
  assert.equal((await w.req("s", "PUT", "/api/paused", { ...snap(0, "n1", source, 2), href: "#/x" })).status, 200);
  assert.equal((await w.json<{ changed?: boolean; count: number }[]>("s", "GET", "/api/paused"))[0].changed, undefined);
  // erneute Freigabe: alte Zählung passt wieder nicht zur neuen Runde (2 ≠ 4) – die neue Runde gilt als geändert, kein Absturz
  w.restore("b");
  assert.equal((await w.json<unknown[]>("s", "GET", "/api/paused")).length, 1);
});

test("Doppelt beendete Runde: das zweite Gerät bekommt saved:false/duplicate, nichts wird doppelt gezählt", async () => {
  const w = world();
  const paused = { ...snap(1, "k2", "block:a", 2), href: "#/x" };
  paused.state.logs = [{ task: { key: "k1" } }] as never;
  assert.equal((await w.req("s", "PUT", "/api/paused", paused)).status, 200);
  const items = [{ level: 1, outcome: "first" }, { level: 1, outcome: "first" }];
  const log = [{ task: { key: "k1" } }, { task: { key: "k2" } }];
  const one = await w.req("s", "POST", "/api/results", { kind: "block", blockId: "a", level: 1, items, log, roundId: "geraet-eins" });
  assert.equal(one.status, 200, await one.text());
  const two = await w.json<{ saved: boolean; reason: string; message: string }>("s", "POST", "/api/results", { kind: "block", blockId: "a", level: 1, items, log, roundId: "geraet-zwei" });
  assert.deepEqual([two.saved, two.reason], [false, "duplicate"]);
  assert.match(two.message, /anderen Gerät beendet/);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM results")!.n, 1);
  // andere erste Aufgabe = andere Runde: wird gewertet
  const other = await w.req("s", "POST", "/api/results", { kind: "block", blockId: "a", level: 1, items, log: [{ task: { key: "x9" } }], roundId: "geraet-drei" });
  assert.equal(other.status, 200);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM results")!.n, 2);
});

test("settlePaused über POST /api/results: „Ähnliche Aufgaben“ (twin) verschieben die Positionen nicht", async () => {
  const w = world();
  const paused = { ...snap(2, "k3", "block:a", 3), href: "#/x" };
  paused.state.player.record.outcomes = ["first", "failed"];
  assert.equal((await w.req("s", "PUT", "/api/paused", paused)).status, 200);
  const items = [{ level: 1, outcome: "first" }, { level: 1, outcome: "first", twin: true }, { level: 1, outcome: "first" }, { level: 1, outcome: "second" }];
  const res = await w.req("s", "POST", "/api/results", { kind: "block", blockId: "a", level: 1, items });
  assert.equal(res.status, 200, await res.text());
  const row = get<{ items_json: string }>(w.db, "SELECT items_json FROM results")!;
  assert.deepEqual((JSON.parse(row.items_json) as { outcome: string }[]).map((item) => item.outcome), ["first", "failed", "second"]);
});

test("Dashboard „Braucht Aufmerksamkeit“ führt keine zurückgezogenen Hausaufgaben", async () => {
  const w = world();
  const due = localDate(new Date(), 0); // „noch nicht begonnen“ zählt erst am Fälligkeitstag
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["a"] }, mode: "homework", classIds: [w.k5a], dueDate: due, count: 6 }, 201);
  const board = () => w.json<{ attention: unknown[] }>("t", "GET", "/api/dashboard");
  assert.ok((await board()).attention.length > 0);
  w.withdraw("a");
  assert.equal((await board()).attention.length, 0);
  assert.equal((await w.json<{ attention: unknown[] }>("t", "GET", `/api/classes/${w.k5a}/highlights`)).attention.length, 0);
});

test("Zweites Gerät spielt nach dem Ende auf dem ersten weiter: sein Sichern legt die fertige Runde nicht neu an, das Ergebnis zählt nicht doppelt", async () => {
  const w = world();
  const at = (index: number, key: string) => { const p = { ...snap(index, key, "block:a", 3), href: "#/x" }; p.state.logs = [{ task: { key: "k1" } }] as never; return p; };
  assert.equal((await w.req("s", "PUT", "/api/paused", at(2, "k3"))).status, 200);
  // Gerät 2 setzt fort (Stand 3 von 3 gesichert) und beendet die Runde
  w.db.prepare("UPDATE paused_rounds SET done = 3").run();
  const items = [1, 2, 3].map(() => ({ level: 1, outcome: "first" }));
  const log = [{ task: { key: "k1" } }, { task: { key: "k2" } }, { task: { key: "k3" } }];
  assert.equal((await w.req("s", "POST", "/api/results", { kind: "block", blockId: "a", level: 1, items, log, roundId: "geraet-zwei" })).status, 200);
  // Gerät 1 (stand bei 2) sichert weiter: 409, keine offene Runde entsteht
  assert.equal((await w.req("s", "PUT", "/api/paused", at(2, "k3"))).status, 409);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM paused_rounds WHERE finished_at IS NULL")!.n, 0);
  // und sein Ergebnis gilt als schon beendet
  const again = await w.json<{ saved: boolean; reason: string }>("s", "POST", "/api/results", { kind: "block", blockId: "a", level: 1, items, log, roundId: "geraet-eins" });
  assert.deepEqual([again.saved, again.reason], [false, "duplicate"]);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM results")!.n, 1);
  // eine wirklich neue Runde (sichert mit 0 bzw. 1 fertigen Aufgaben) wird angelegt
  assert.equal((await w.req("s", "PUT", "/api/paused", at(1, "k2"))).status, 200);
});

test("Gerät 2 überschreibt eine gesicherte Runde nicht mit einer NEUEN Runde derselben Quelle (409 „anderes Fenster“)", async () => {
  const w = world();
  const withFirst = (index: number, key: string, first: string) => { const p = { ...snap(index, key, "block:a", 6), href: "#/x" }; p.state.logs = [{ task: { key: first } }] as never; return p; };
  assert.equal((await w.req("s", "PUT", "/api/paused", withFirst(1, "k2", "alt-1"))).status, 200);
  // neue Runde (andere erste Aufgabe), gleiche Stelle: nicht überschreiben
  const res = await w.req("s", "PUT", "/api/paused", withFirst(1, "n2", "neu-1"));
  assert.equal(res.status, 409);
  assert.match(await res.text(), /anderen Fenster/);
  // dieselbe Runde weiterspielen geht
  assert.equal((await w.req("s", "PUT", "/api/paused", withFirst(2, "k3", "alt-1"))).status, 200);
});
