// Test: gemischter Hausaufgaben-Teil, nur die erste Übung zurückgezogen – Pause wird gesichert, Dashboard zählt ihn als offen – npx tsx --test server/tests/mix-part-withdrawn.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, type CatalogBlock } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = { grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a"), block("b"), block("c")] }] }] };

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



test("Gemischter HA-Teil, erste Übung zurückgezogen: Pause wird gesichert (nicht still verworfen)", async () => {
  const w = world();
  const plan = await w.json<any>("t", "POST", "/api/sheets", { slug: "mixp", title: "MixPlan", published: false, sections: [{ title: "A", items: [{ text: "Gemischt", blockIds: ["a","b"], mix: true }] }] }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01", count: 6 }, 201);
  const g = (await w.json<any[]>("s", "GET", "/api/groups"))[0];
  const gd = await w.json<any>("s", "GET", "/api/groups/"+g.id);
  const aid = gd.parts[0].assignmentId;
  w.withdraw("a");
  const r = await w.req("s", "PUT", "/api/paused", { ...snap(2, "k3", "hw:"+aid, 6), href: "#/x" });
  assert.equal(r.status, 200, await r.clone().text());
  assert.equal((w.db.prepare("SELECT source FROM paused_rounds").all() as unknown[]).length, 1);
  const gd2 = await w.json<any>("s", "GET", "/api/groups/"+g.id);
  assert.equal(gd2.parts.length, 1);
  // die Hausaufgaben-Liste des Kindes behält den Teil (nur die erste Übung ist zurückgezogen) – keine Sackgasse
  const own = await w.json<{ id: string; withdrawn?: boolean }[]>("s", "GET", "/api/assignments");
  assert.ok(own.some((a) => a.id === aid && !a.withdrawn), "Teil bleibt spielbar");
});

test("Gemischter HA-Teil, erste Übung zurückgezogen: Runde mit der übrigen Übung zählt für die Hausaufgabe", async () => {
  const w = world();
  const plan = await w.json<any>("t", "POST", "/api/sheets", { slug: "mixr", title: "MixPlan", published: false, sections: [{ title: "A", items: [{ text: "Gemischt", blockIds: ["a","b"], mix: true }] }] }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01", count: 6 }, 201);
  const g = (await w.json<any[]>("s", "GET", "/api/groups"))[0];
  const aid = (await w.json<any>("s", "GET", "/api/groups/"+g.id)).parts[0].assignmentId;
  w.withdraw("a");
  const task = (i: number) => ({ key: "k-b-" + i, intro: [], steps: [{ instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }], hint: "", explanation: "" }] });
  const log = Array.from({ length: 6 }, (_, i) => ({ task: task(i), outcome: "first", steps: [{ hintOpened: false, solutionShown: false, checks: [{ inputs: [{ kind: "number", text: "1" }], status: ["ok"], at: new Date().toISOString() }] }] }));
  const r = await w.req("s", "POST", "/api/results", { kind: "block", blockId: "b", level: 2, assignmentId: aid, items: log.map(() => ({ level: 2, outcome: "first" })), log });
  assert.ok(r.status < 300, await r.text());
  const row = w.db.prepare("SELECT assignment_id FROM results ORDER BY rowid DESC LIMIT 1").get() as { assignment_id: string | null };
  assert.equal(row.assignment_id, aid, "Ergebnis gehört zur Hausaufgabe");
  const last = () => (w.db.prepare("SELECT assignment_id FROM results ORDER BY rowid DESC LIMIT 1").get() as { assignment_id: string | null }).assignment_id;
  const body = (blockId: string) => ({ kind: "block", blockId, level: 2, assignmentId: aid, items: log.map(() => ({ level: 2, outcome: "first" })), log });
  // fremde Übung (nicht im mix) wird nicht zugeordnet
  const r2 = await w.req("s", "POST", "/api/results", body("c"));
  assert.ok(r2.status < 300, await r2.text());
  assert.equal(last(), null);
  // ohne Rückzug „erledigt“ eine Einzelübung des Mischteils den Teil nicht
  w.restore("a");
  const r3 = await w.req("s", "POST", "/api/results", body("b"));
  assert.ok(r3.status < 300, await r3.text());
  assert.equal(last(), null);
});

import { publicView } from "@schule/kern/server/sheets.ts";
import { planRows } from "../../src/shared/api-types.ts";
import { viewRows } from "../overview.ts";

test("Plan-Schlüssel: Kinder-Ansicht (publicView + planRows) und Server (viewRows) stimmen bei jedem Rückzug überein, Mischschlüssel bleibt stabil", () => {
  const w = world();
  const sheet: any = { id: "p", title: "P", sections: [{ title: "A", items: [
    { text: "Mix", blockIds: ["a", "b", "c"], mix: true },
    { text: "Alt", blockIds: ["a", "b"] },
    { text: "Nur b", blockIds: ["b"] },
  ] }] };
  const full = viewRows(sheet.sections, w.catalog).map((row) => row.key);
  for (const gone of [[], ["a"], ["b"], ["a", "b"], ["a", "c"]]) {
    for (const id of ["a", "b", "c"]) w.restore(id);
    for (const id of gone) w.withdraw(id);
    const kid = publicView(sheet, w.catalog, true);
    const kidKeys = planRows(kid.sections).map((row) => row.key);
    const serverKeys = viewRows(sheet.sections, w.catalog).map((row) => row.key);
    assert.deepEqual(kidKeys, serverKeys, `zurückgezogen: ${gone.join(",")}`);
    // der Mischeintrag behält den Schlüssel der vollen Liste und fällt nie mit „Nur b“ zusammen
    assert.equal(kidKeys[0], "a,b,c", `zurückgezogen: ${gone.join(",")}`);
  }
  assert.equal(full[0], "a,b,c");
});

test("Mischrunde: Titel nur als echter Eintragstext, fremde Übung in mix ordnet nicht zu", async () => {
  const w = world();
  const plan = await w.json<any>("t", "POST", "/api/sheets", { slug: "mixt", title: "MixPlan", published: false, sections: [{ title: "A", items: [{ text: "Gemischt", blockIds: ["a","b"], mix: true }] }] }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01", count: 6 }, 201);
  const g = (await w.json<any[]>("s", "GET", "/api/groups"))[0];
  const aid = (await w.json<any>("s", "GET", "/api/groups/"+g.id)).parts[0].assignmentId;
  const task = (b: string, i: number) => ({ key: `k-${b}-${i}`, intro: [], steps: [{ instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }], hint: "", explanation: "" }] });
  const round = (ids: string[], title: string) => {
    const blocks = Array.from({ length: 4 }, (_, i) => ids[i % ids.length]);
    const log = blocks.map((b, i) => ({ task: task(b, i), outcome: "first", steps: [{ hintOpened: false, solutionShown: false, checks: [{ inputs: [{ kind: "number", text: "1" }], status: ["ok"], at: new Date().toISOString() }] }] }));
    return { kind: "block", blockId: ids[0], mix: ids, title, level: 2, assignmentId: aid, items: blocks.map((blockId) => ({ level: 2, outcome: "first", blockId })), log };
  };
  const last = () => w.db.prepare("SELECT assignment_id, title FROM results ORDER BY rowid DESC LIMIT 1").get() as { assignment_id: string | null; title: string | null };
  let r = await w.req("s", "POST", "/api/results", round(["a", "b"], "Gemischt"));
  assert.ok(r.status < 300, await r.text());
  assert.deepEqual({ ...last() }, { assignment_id: aid, title: "Gemischt" });
  r = await w.req("s", "POST", "/api/results", round(["a", "b"], "Mats ist doof, ruf 0171 1234567 an"));
  assert.ok(r.status < 300, await r.text());
  assert.deepEqual({ ...last() }, { assignment_id: aid, title: null });
  r = await w.req("s", "POST", "/api/results", round(["a", "c"], "Gemischt"));
  assert.ok(r.status < 300, await r.text());
  assert.equal(last().assignment_id, null);
});
