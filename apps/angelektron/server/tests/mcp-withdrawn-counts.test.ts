// Tests: MCP (klassenstand, verteilungen_auflisten, ergebnisse, plan_lesen) wendet die Rückzugsregel der Kinder-Sicht einheitlich an
// npx tsx --test server/tests/mcp-withdrawn-counts.test.ts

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
  return `ae_session=${id}`;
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

test("Plan-Hausaufgabe aus nur zurückgezogener Serie: klassenstand, verteilungen_auflisten und ergebnisse stimmen überein", async () => {
  const w = world();
  const call = await w.connect();
  const ws = await w.json<{ id: string }>("t", "POST", "/api/worksheets", { title: "Serie AB", mode: "fixed", items: [item("a"), item("b")], slug: null, published: false }, 201);
  const plan = await w.json<PracticeSheet>("t", "POST", "/api/sheets", { slug: "plan-s", title: "Serienplan", published: false, sections: [{ title: "A", items: [{ text: "Serie", blockIds: [], worksheetId: ws.id }] }] }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: ws.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  const open = await call("klassenstand", { klasse: w.k5a });
  assert.equal(open.data.offene_hausaufgaben, 2);
  w.withdraw("a"); w.withdraw("b");
  const status = await call("klassenstand", { klasse: w.k5a });
  assert.equal(status.data.offene_hausaufgaben, 0);
  assert.equal(status.data.zurueckgezogene_hausaufgaben, 2);
  const list = await call("verteilungen_auflisten", { klasse: w.k5a });
  const homework = list.data.verteilungen.filter((d: any) => d.art === "hausaufgabe");
  assert.equal(homework.length, 2);
  assert.ok(homework.every((d: any) => d.zurueckgezogen === true), JSON.stringify(homework));
  const res = await call("ergebnisse", { klasse: w.k5a });
  for (const d of res.data.verteilungen.filter((v: any) => v.art === "hausaufgabe")) {
    assert.equal(d.zurueckgezogen, true);
    assert.equal(d.zaehlung, undefined, "keine offen-Zählung bei ganz zurückgezogener Verteilung");
    assert.equal(d.status, "zurueckgezogen");
  }
  // nur eine der beiden Übungen weg: bleibt offen, Serie nennt nur noch die spielbare Aufgabe
  w.restore("b");
  const half = await call("klassenstand", { klasse: w.k5a });
  assert.equal(half.data.offene_hausaufgaben, 2);
  const halfList = await call("verteilungen_auflisten", { klasse: w.k5a });
  assert.ok(halfList.data.verteilungen.every((d: any) => d.zurueckgezogen === undefined));
  w.restore("a");
});

test("plan_lesen: Serien-Eintrag nennt spielbare Aufgaben; gemischter Eintrag bleibt gemischt und nennt zurückgezogene Übungen", async () => {
  const w = world();
  const call = await w.connect();
  const ws = await w.json<{ id: string }>("t", "POST", "/api/worksheets", { title: "Serie AB", mode: "fixed", items: [item("a"), item("b"), item("c")], slug: null, published: false }, 201);
  const gone = await w.json<{ id: string }>("t", "POST", "/api/worksheets", { title: "Serie nur A", mode: "fixed", items: [item("a")], slug: null, published: false }, 201);
  const plan = await w.json<PracticeSheet>("t", "POST", "/api/sheets", {
    slug: "plan-m", title: "Mixplan", published: false,
    sections: [{ title: "A", items: [
      { text: "Mix AE", blockIds: ["a", "d"], mix: true },
      { text: "Serie", blockIds: [], worksheetId: ws.id },
      { text: "Nur A", blockIds: [], worksheetId: gone.id },
      { text: "Einzeln", blockIds: ["c"] },
    ] }],
  }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "release", classIds: [w.k5a] }, 201);
  w.withdraw("a");
  const read = await call("plan_lesen", { id: plan.id });
  const [mix, serie, nurA, einzeln] = read.data.gliederung[0].eintraege;
  assert.equal(mix.zurueckgezogene_uebungen, 1);
  assert.equal(mix.zurueckgezogen, undefined);
  assert.equal(serie.serie.aufgaben, 2);
  assert.equal(serie.serie.zurueckgezogene_aufgaben, 1);
  assert.equal(nurA.zurueckgezogen, true);
  assert.equal(nurA.serie.aufgaben, 0);
  assert.equal(nurA.serie.zurueckgezogene_aufgaben, 1);
  assert.equal(einzeln.zurueckgezogen, undefined);
  const res = await call("verteilungen_auflisten", { klasse: w.k5a });
  const freigabe = res.data.verteilungen.find((d: any) => d.id.startsWith("freigabe-plan"));
  const mixEntry = freigabe.eintraege.find((e: any) => e.text.includes("Mix"));
  assert.equal(mixEntry.art, "gemischt");
  assert.equal(mixEntry.zurueckgezogene_uebungen, 1);
  assert.deepEqual(mixEntry.uebungen, ["d"]);
  w.restore("a");
});
