// Tests: Übersicht zählt Plan-/Mehrfach-Hausaufgaben mit, MCP kennzeichnet zurückgezogene Hausaufgaben und Serien-Aufgaben
// npx tsx --test server/tests/overview-mcp-withdrawn.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createApp } from "../app.ts";
import { buildCatalog, type TaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level, Task } from "../../src/content/types.ts";
import type { McpTokenCreated, PracticeSheet } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string, title: string) => ({ id, title, description: `Beschreibung ${title}`, coverage: "taught", levels: { 1: "leicht", 2: "mittel" } });
const book = {
  grade: 5,
  chapters: [
    { number: "1", title: "Natürliche Zahlen", sections: [
      { number: "1.1", title: "Daten", blocks: [block("a", "Strichlisten lesen"), block("b", "Tabellen füllen")] },
      { number: "1.2", title: "Runden", blocks: [block("c", "Auf Zehner runden")] },
    ] },
    { number: "2", title: "Rechnen", sections: [{ number: "2.1", title: "Plus", blocks: [block("d", "Addieren"), block("logarithmus-taschenrechner", "Logarithmen mit dem Taschenrechner")] }] },
  ],
};
const catalog = buildCatalog(book, () => ({ levels: [1, 2] as Level[] }));
/** Aufgabe mit Zahl aus dem Seed; 12 ist ein bekannter Fehler („aufgerundet“) */
const makeTask: TaskFactory = (blockId, level, seed = 7) => ({
  blockId, level, key: `${blockId}-${level}-${seed}`,
  steps: [{
    instruction: `Rechne ${seed} + 3.`, hint: "Tipp", explanation: "So geht's",
    content: [{ t: "text", parts: [`${seed} + 3 = `, { gap: "number", answer: seed + 3, mistakes: [{ value: seed + 5, message: "zu viel", tag: "aufgerundet" }] }] }],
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
  const cfg = { ...config, demoMode: false, logRequests: false, mcpEnabled: true, adminAccounts: ["chef.admin"] as readonly string[] };
  const app = createApp({ db, config: cfg, secret: "geheim", catalog, makeTask });
  const g5a = { "1": { id: 1, uuid: "grp-5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, account: string, teacher: boolean) =>
    provisionUser(db, { sub, name, preferred_username: account, "iserv:uuid": `uuid-${account}`, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user.id;
  const ids = { admin: mk("sub-admin", "Chef Admin", "chef.admin", true), t: mk("sub-t", "Herr Lehrer", "herr.lehrer", true), s1: mk("sub-s1", "Lina Kranich", "lina.kranich", false) };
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
  const original = new Map(catalog);
  const withdraw = (id: string) => (catalog as Map<string, any>).set(id, { ...catalog.get(id)!, ready: false, withdrawn: true, workshop: true });
  const restore = (id: string) => (catalog as Map<string, any>).set(id, original.get(id)!);
  const connect = async () => {
    await req("admin", "PUT", `/api/admin/mcp-roles/${ids.t}`, { hasRole: true });
    const created = await json<McpTokenCreated>("t", "POST", "/api/mcp/tokens", { label: "Claude", scopes: ["lesen", "bearbeiten", "verteilen", "ergebnisse"] }, 201);
    const client = new Client({ name: "test", version: "1.0.0" });
    const transport = new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), {
      requestInit: { headers: { Authorization: `Bearer ${created.token}` } },
      fetch: async (url, init) => app.request(String(url), init as RequestInit),
    });
    await client.connect(transport);
    return async (name: string, args: Record<string, unknown> = {}) => {
      const result = await client.callTool({ name, arguments: args }) as { isError?: boolean; content: { type: string; text: string }[] };
      const text = result.content.map((c) => c.text).join("\n");
      return { error: result.isError === true, text, data: result.isError ? null : JSON.parse(text.slice(text.indexOf("\n") + 1)) };
    };
  };
  return { db, req, json, ids, k5a, withdraw, restore, connect };
}

const item = (blockId: string) => ({ blockId, level: 1, task: { intro: [], steps: [{ instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }], hint: "", explanation: "" }] } });

test("N2: Übersicht listet Hausaufgaben aus mehreren Übungen und Trainingspläne mit; Zahl stimmt mit der Klassenkarte überein", async () => {
  const w = world();
  const plan = await w.json<PracticeSheet>("t", "POST", "/api/sheets", {
    slug: "plan-n2", title: "Mein Plan", published: false,
    sections: [{ title: "A", items: [{ text: "Eins", blockIds: ["a"] }, { text: "Zwei", blockIds: ["c"] }] }],
  }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["a", "b"] }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01", count: 6, title: "Zwei Übungen" }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-02-01" }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["d"] }, mode: "homework", classIds: [w.k5a], dueDate: "2999-03-01", count: 6 }, 201);
  type Board = { classes: { openAssignments: number }[]; assignments: { title: string }[]; groups?: { title: string; kind: string; partCount: number; studentCount: number; doneCount: number }[] };
  const board = await w.json<Board>("t", "GET", "/api/dashboard");
  assert.equal(board.groups?.length, 2);
  assert.deepEqual(board.groups!.map((g) => g.kind).sort(), ["blocks", "plan"]);
  assert.equal(board.assignments.length + board.groups!.length, board.classes[0].openAssignments, "Panel und Klassenkarte zählen gleich");
  assert.equal(board.groups!.every((g) => g.studentCount === 1 && g.doneCount === 0), true);
  // alle Übungen einer Gruppe zurückgezogen: nicht mehr in der Liste, Klassenkarte zieht mit
  w.withdraw("a"); w.withdraw("b");
  const after = await w.json<Board>("t", "GET", "/api/dashboard");
  assert.equal(after.groups!.some((g) => g.title === "Zwei Übungen"), false);
  assert.equal(after.assignments.length + after.groups!.length, after.classes[0].openAssignments);
  w.restore("a"); w.restore("b");
});

test("N6: serie_lesen zählt zurückgezogene Aufgaben wie serien_auflisten; klassenstand kennzeichnet zurückgezogene Hausaufgaben", async () => {
  const w = world();
  const call = await w.connect();
  const sheet = await w.json<{ id: string }>("t", "POST", "/api/worksheets", { title: "Serie", mode: "fixed", items: [item("a"), item("b")], slug: null, published: false }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["c"] }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01", count: 6 }, 201);
  const before = await call("klassenstand", { klasse: w.k5a });
  const c0 = before.data.uebungen.find((u: { id: string }) => u.id === "c");
  assert.equal(c0.hausaufgabe.offen, true);
  assert.equal(c0.hausaufgabe.zurueckgezogen, undefined);
  w.withdraw("a"); w.withdraw("c");
  const read = await call("serie_lesen", { id: sheet.id });
  const list = await call("serien_auflisten");
  assert.equal(read.data.zurueckgezogene_aufgaben, 1);
  assert.equal(list.data.serien[0].zurueckgezogene_aufgaben, 1);
  const after = await call("klassenstand", { klasse: w.k5a });
  const c1 = after.data.uebungen.find((u: { id: string }) => u.id === "c");
  assert.notEqual(c1.hausaufgabe.offen, true);
  assert.equal(c1.hausaufgabe.zurueckgezogen, true);
  assert.equal(after.data.offene_hausaufgaben, 0);
  w.restore("a"); w.restore("c");
});
