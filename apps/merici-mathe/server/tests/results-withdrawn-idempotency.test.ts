// Tests: Runde nur aus zurückgezogenen Übungen, Idempotenz von POST /api/results, Zuweisung nach dem
// Zurückziehen/Löschen, Kennzeichnung zurückgezogener Übungen bei Lehrkraft – npx tsx --test server/tests/results-withdrawn-idempotency.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, type CatalogBlock } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import type { AssignmentRoundState, ClassProgress, ClassCatalogStatus, PracticeSheet, Worksheet } from "../../src/shared/api-types.ts";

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
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown, extra: Record<string, string> = {}) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...extra, ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: keyof typeof ids, method: string, p: string, body?: unknown, status = 200) => {
    const res = await req(who, method, p, body);
    const text = await res.text();
    assert.equal(res.status, status, text);
    return JSON.parse(text) as T;
  };
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k5a);
  const original = new Map(catalog);
  const withdraw = (id: string) => catalog.set(id, { ...catalog.get(id)!, ready: false, withdrawn: true, workshop: true, title: `${catalog.get(id)!.title} (zurückgezogen)` });
  const restore = (id: string) => catalog.set(id, original.get(id)!);
  return { db, req, json, ids, k5a, catalog, withdraw, restore };
}

const task = (blockId: string) => ({ blockId, level: 1, task: { intro: [], steps: [{ instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }], hint: "", explanation: "" }] } });
const count = (db: Db, sql: string, ...args: (string | number)[]) => get<{ n: number }>(db, sql, ...args)!.n;

test("Serie nur aus zurückgezogenen Übungen: Ergebnis wird mit saved:false quittiert, nichts gespeichert", async () => {
  const w = world();
  const sheet = await w.json<{ id: string }>("t", "POST", "/api/worksheets", { title: "Beide", mode: "fixed", items: [task("a"), task("b")], slug: null, published: false }, 201);
  const made = await w.json<{ assignmentIds: string[] }>("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: sheet.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  w.withdraw("a");
  w.withdraw("b");
  const items = [{ level: 1, outcome: "first", blockId: "a" }, { level: 1, outcome: "first", blockId: "b" }];
  for (let i = 0; i < 2; i++) {
    const body = await w.json<{ saved: boolean; reason: string }>("s", "POST", "/api/results", { kind: "worksheet", worksheetId: sheet.id, level: 1, items, assignmentId: made.assignmentIds[0] });
    assert.deepEqual(body, { saved: false, reason: "withdrawn" });
  }
  assert.equal(count(w.db, "SELECT COUNT(*) AS n FROM results"), 0);
  assert.equal(count(w.db, "SELECT COUNT(*) AS n FROM block_states"), 0);
  // nur teilweise zurückgezogen: der Rest wird gespeichert
  w.restore("b");
  const part = await w.req("s", "POST", "/api/results", { kind: "worksheet", worksheetId: sheet.id, level: 1, items });
  assert.equal(part.status, 200);
  assert.equal(count(w.db, "SELECT COUNT(*) AS n FROM results"), 1);
  assert.equal(get<{ total: number }>(w.db, "SELECT total FROM results")!.total, 1);
  // eine Übung, die es nie gab, bleibt ein Fehler
  assert.equal((await w.req("s", "POST", "/api/results", { kind: "worksheet", worksheetId: sheet.id, level: 1, items: [{ level: 1, outcome: "first", blockId: "gibt-es-nicht" }] })).status, 400);
});

test("Idempotenz: dieselbe Runde (roundId) wird je Person nur einmal gespeichert, Wiederholung bekommt dieselbe Antwort", async () => {
  const w = world();
  const items = [{ level: 1, outcome: "first" }, { level: 1, outcome: "first" }, { level: 1, outcome: "second" }];
  const send = (who: "s" | "s2", roundId?: string) => w.json<Record<string, unknown>>(who, "POST", "/api/results", { kind: "block", blockId: "a", level: 1, items, ...(roundId ? { roundId } : {}) });
  const [first, again] = await Promise.all([send("s", "runde-0001"), send("s", "runde-0001")]);
  assert.deepEqual(again, first);
  assert.equal(count(w.db, "SELECT COUNT(*) AS n FROM results WHERE user_id = ?", w.ids.s), 1);
  assert.equal(get<{ sessions: number }>(w.db, "SELECT sessions FROM block_states WHERE user_id = ?", w.ids.s)!.sessions, 1);
  // später nochmal (z. B. Pending-Flush nach dem Speichern): weiter nur eine Runde
  assert.deepEqual(await send("s", "runde-0001"), first);
  assert.equal(count(w.db, "SELECT COUNT(*) AS n FROM results WHERE user_id = ?", w.ids.s), 1);
  // anderes Kind, gleicher Schlüssel: eigene Runde; neuer Schlüssel / ohne Schlüssel: neue Runde
  await send("s2", "runde-0001");
  await send("s", "runde-0002");
  await send("s");
  assert.equal(count(w.db, "SELECT COUNT(*) AS n FROM results"), 4);
});

test("Zuweisung nach Zurückziehen/Löschen: Stand bleibt lesbar (state), Liste lässt die zurückgezogene weg", async () => {
  const w = world();
  const made = await w.json<{ assignmentIds: string[] }>("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["a"] }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01", count: 3 }, 201);
  const id = made.assignmentIds[0];
  const state = () => w.json<AssignmentRoundState>("s", "GET", `/api/assignments/${id}/state`);
  assert.equal((await state()).state, "active");
  await w.json("s", "POST", "/api/results", { kind: "block", blockId: "a", level: 1, assignmentId: id, items: [{ level: 1, outcome: "first" }, { level: 1, outcome: "first" }, { level: 1, outcome: "first" }] });
  w.withdraw("a");
  const gone = await state();
  assert.equal(gone.state, "withdrawn");
  assert.equal(gone.assignment?.withdrawn, true);
  assert.equal(gone.assignment?.done, true);
  assert.equal((await w.json<unknown[]>("s", "GET", "/api/assignments")).length, 0);
  w.restore("a");
  assert.equal((await w.json<AssignmentRoundState>("t", "GET", `/api/assignments/${id}/state`, undefined, 403)).state, undefined);
  await w.json("t", "DELETE", `/api/assignments/${id}`);
  assert.deepEqual(await state(), { state: "deleted" });
});

test("Lehrkraft: Serie nur aus zurückgezogenen Übungen ist gekennzeichnet und zählt nicht als offen; Listen nennen den Anteil", async () => {
  const w = world();
  const both = await w.json<{ id: string }>("t", "POST", "/api/worksheets", { title: "Beide", mode: "fixed", items: [task("a"), task("b")], slug: null, published: false }, 201);
  const only = await w.json<{ id: string }>("t", "POST", "/api/worksheets", { title: "Nur a", mode: "fixed", items: [task("a")], slug: null, published: false }, 201);
  for (const s of [both, only]) await w.json("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: s.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  const status = () => w.json<ClassCatalogStatus>("t", "GET", `/api/assign/status/${w.k5a}`);
  assert.equal((await status()).openAssignments, 2);
  w.withdraw("a");
  const after = await status();
  assert.equal(after.openAssignments, 1, "„Nur a“ zählt nicht als offen");
  assert.equal(after.withdrawnAssignments, 1);
  const progress = await w.json<ClassProgress>("t", "GET", `/api/classes/${w.k5a}/progress`);
  const byTitle = Object.fromEntries(progress.assignments.map((a) => [a.title, a]));
  assert.equal(byTitle["Nur a"].withdrawn, true);
  assert.equal(byTitle["Beide"].withdrawn, undefined);
  assert.equal(byTitle["Beide"].withdrawnItems, 1);
  const series = await w.json<Worksheet[]>("t", "GET", "/api/worksheets");
  assert.equal(series.find((s) => s.id === both.id)!.withdrawn, 1);
  assert.equal(series.find((s) => s.id === only.id)!.withdrawn, 1);
  // Plan: Eintrag mit zurückgezogener Übung
  const plan = await w.json<PracticeSheet>("t", "POST", "/api/sheets", {
    slug: "plan-r6", title: "Plan", published: false,
    sections: [{ title: "A", items: [{ text: "Eins", blockIds: ["a"] }, { text: "Zwei", blockIds: ["b"] }, { kind: "note", text: "Hinweis", blockIds: [] }] }],
  }, 201);
  const listed = (await w.json<PracticeSheet[]>("t", "GET", "/api/sheets")).find((p) => p.id === plan.id)!;
  assert.equal(listed.entries, 1);
  assert.equal(listed.withdrawnEntries, 1);
  // Kinder-Ansicht für die Vorschau der Lehrkraft: zurückgezogener Eintrag als Platzhalter
  const kids = await w.json<PracticeSheet>("t", "GET", `/api/sheets/${plan.id}/kids`);
  assert.equal(kids.sections[0].items.filter((item) => item.unavailable).length, 1);
  assert.equal(kids.sections[0].items[0].unavailable, true);
});

test("MCP-Daten: Verteilungen und Klassenstand kennzeichnen zurückgezogene Übungen", async () => {
  const w = world();
  const only = await w.json<{ id: string }>("t", "POST", "/api/worksheets", { title: "Nur a", mode: "fixed", items: [task("a")], slug: null, published: false }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: only.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["a", "b"] }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01", count: 6, title: "Zwei" }, 201);
  w.withdraw("a");
  const { classDistributions } = await import("../mcp/results.ts");
  const { distributionDto, classStatusDto } = await import("../mcp/anon.ts");
  const { classCatalogStatus } = await import("../assign.ts");
  const list = classDistributions(w.db, w.catalog, [], w.k5a, (w.db.prepare("SELECT id FROM users WHERE role = 'teacher' LIMIT 1").get() as { id: string }).id).map((d) => distributionDto(d));
  assert.equal(list.find((d) => d.titel === "Nur a")!.zurueckgezogen, true);
  const two = list.find((d) => d.titel === "Zwei")!;
  assert.equal(two.zurueckgezogen, undefined);
  assert.equal(two.teilweise_zurueckgezogen, 1);
  const status = classStatusDto(classCatalogStatus(w.db, w.catalog, w.k5a, "2026-01-01"), w.catalog);
  assert.equal(status.offene_hausaufgaben, 1);
  assert.equal(status.zurueckgezogene_hausaufgaben, 1);
});

test("Serie mit pausierter Runde, eine Übung mitten in der Runde zurückgezogen: Rest wird gespeichert (kein 409), Ergebnisse je ursprünglicher Position", async () => {
  const w = world();
  const sheet = await w.json<{ id: string }>("t", "POST", "/api/worksheets", { title: "Gemischt", mode: "fixed", items: [task("a"), task("b"), task("a"), task("b")], slug: null, published: false }, 201);
  const made = await w.json<{ assignmentIds: string[] }>("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: sheet.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  const assignmentId = made.assignmentIds[0];
  const source = "hw:" + assignmentId;
  // drei Aufgaben gesichert: first, failed, second
  const paused = {
    source, href: "#/x", title: "Gemischt", count: 4, done: 3, pos: { index: 3, phase: 0, key: "k4", step: 0, tries: 0 },
    state: { v: 1, player: { current: { index: 3, twin: false, task: { key: "k4" } }, recorded: null, stepIdx: 0, runs: [{ errors: 0 }], record: { outcomes: ["first", "failed", "second"] } }, logs: [] },
  };
  const put = await w.req("s", "PUT", "/api/paused", paused);
  assert.equal(put.status, 200, await put.text());
  w.withdraw("b");
  const items = ["a", "b", "a", "b"].map((blockId) => ({ level: 1, outcome: "first", blockId }));
  const res = await w.req("s", "POST", "/api/results", { kind: "worksheet", worksheetId: sheet.id, level: 1, items, assignmentId });
  assert.equal(res.status, 200, await res.text());
  const row = get<{ total: number; items_json: string }>(w.db, "SELECT total, items_json FROM results")!;
  assert.equal(row.total, 2);
  assert.deepEqual((JSON.parse(row.items_json) as { outcome: string }[]).map((item) => item.outcome), ["first", "second"]);
});

test("X-MM-User: ändernde Anfrage für eine andere Person als die der Sitzung wird abgelehnt (gemeinsamer PC, zweiter Tab)", async () => {
  const w = world();
  const paused = {
    source: "block:a", href: "#/x", title: "Übung a", count: 4, done: 1, pos: { index: 1, phase: 0, key: "k2", step: 0, tries: 0 },
    state: { v: 1, player: { current: { index: 1, twin: false, task: { key: "k2" } }, recorded: null, stepIdx: 0, runs: [{ errors: 0 }], record: { outcomes: ["first"] } }, logs: [] },
  };
  // Tab gehört Kind s, die Sitzung inzwischen Kind s2
  const res = await w.req("s2", "PUT", "/api/paused", paused, { "X-MM-User": w.ids.s });
  assert.equal(res.status, 401);
  assert.equal(count(w.db, "SELECT COUNT(*) AS n FROM paused_rounds"), 0);
  const ok = await w.req("s2", "PUT", "/api/paused", paused, { "X-MM-User": w.ids.s2 });
  assert.equal(ok.status, 200, await ok.text());
  // auch lesend abgelehnt (ein alter Tab zeigt sonst Daten des nächsten Kindes) – außer /api/me, über das der Tab die neue Person erfährt
  assert.equal((await w.req("s2", "GET", "/api/paused", undefined, { "X-MM-User": w.ids.s })).status, 401);
  assert.equal((await w.req("s2", "GET", "/api/me", undefined, { "X-MM-User": w.ids.s })).status, 200);
});
