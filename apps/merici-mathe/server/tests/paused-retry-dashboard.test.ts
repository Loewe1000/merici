// Tests: Sichern beim Pausieren (nie „gespeichert“ ohne Bestätigung), zurückgezogene Hausaufgaben in
// Zähler/MCP, Teil-Hausaufgaben mit zurückgezogenem Teil – npx tsx --test server/tests/paused-retry-dashboard.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, type CatalogBlock } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import type { PracticeSheet } from "../../src/shared/api-types.ts";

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
  const original = new Map(catalog);
  const withdraw = (id: string) => catalog.set(id, { ...catalog.get(id)!, ready: false, withdrawn: true, workshop: true, title: `${catalog.get(id)!.title} (zurückgezogen)` });
  const restore = (id: string) => catalog.set(id, original.get(id)!);
  return { db, req, json, ids, k5a, catalog, withdraw, restore };
}

const task = (blockId: string) => ({ blockId, level: 1, task: { intro: [], steps: [{ instruction: "x", content: [{ t: "text", parts: [{ gap: "number", answer: 1 }] }], hint: "", explanation: "" }] } });

test("Übersicht: zurückgezogene Hausaufgaben zählen nicht als offen und fehlen in der Liste (wie MCP klassenstand)", async () => {
  const w = world();
  const only = await w.json<{ id: string }>("t", "POST", "/api/worksheets", { title: "Nur a", mode: "fixed", items: [task("a")], slug: null, published: false }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: only.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["a", "b"] }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01", count: 6, title: "Zwei" }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["b"] }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01", count: 6 }, 201);
  type Board = { classes: { id: string; openAssignments: number }[]; assignments: { title: string }[] };
  const before = await w.json<Board>("t", "GET", "/api/dashboard");
  assert.equal(before.classes[0].openAssignments, 3);
  w.withdraw("a");
  const after = await w.json<Board>("t", "GET", "/api/dashboard");
  assert.equal(after.classes[0].openAssignments, 2, "„Nur a“ zählt nicht");
  assert.ok(!after.assignments.some((a) => a.title.includes("Nur a")));
  // Klassenseite: Zeile kennzeichnet, Reiterzahl (ohne zurückgezogene) = Abschnittszahl
  const { classCatalogStatus } = await import("../assign.ts");
  assert.equal(classCatalogStatus(w.db, w.catalog, w.k5a, "2026-01-01").openAssignments, 2);
  w.withdraw("b");
  const none = await w.json<Board>("t", "GET", "/api/dashboard");
  assert.equal(none.classes[0].openAssignments, 0, "Gruppe mit allen Teilen zurückgezogen");
});

test("MCP ergebnisse: Plan-Freigabe und Kapitel-Freigabe tragen zurückgezogen / teilweise_zurueckgezogen", async () => {
  const w = world();
  const plan = await w.json<PracticeSheet>("t", "POST", "/api/sheets", {
    slug: "plan-r7", title: "Plan", published: false,
    sections: [{ title: "A", items: [{ text: "Eins", blockIds: ["a"] }, { text: "Zwei", blockIds: ["b"] }] }],
  }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "release", classIds: [w.k5a] }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["a", "b"] }, mode: "release", classIds: [w.k5a] }, 201);
  w.withdraw("a");
  const { classDistributions } = await import("../mcp/results.ts");
  const { resultsDto } = await import("../mcp/anon.ts");
  const dists = classDistributions(w.db, w.catalog, [], w.k5a, (w.db.prepare("SELECT id FROM users WHERE role = 'teacher' LIMIT 1").get() as { id: string }).id);
  const data = resultsDto({ id: w.k5a, name: "5a" }, dists, new Map(), new Map(), new Map());
  const byRef = Object.fromEntries(data.verteilungen.map((d) => [d.id as string, d]));
  const planDist = byRef["freigabe-plan:" + plan.id];
  assert.equal(planDist.teilweise_zurueckgezogen, 1);
  assert.equal(planDist.zurueckgezogen, undefined);
  const chapter = Object.values(byRef).find((d) => String(d.id).startsWith("freigabe-kapitel"))!;
  assert.equal(chapter.teilweise_zurueckgezogen, 1);
  w.withdraw("b");
  const all = resultsDto({ id: w.k5a, name: "5a" }, classDistributions(w.db, w.catalog, [], w.k5a, (w.db.prepare("SELECT id FROM users WHERE role = 'teacher' LIMIT 1").get() as { id: string }).id), new Map(), new Map(), new Map());
  const again = Object.fromEntries(all.verteilungen.map((d) => [d.id as string, d]));
  assert.equal(again["freigabe-plan:" + plan.id].zurueckgezogen, true);
});

test("Kind: Serie teils zurückgezogen zeigt die spielbare Anzahl; Hausaufgabe aus Teilen nummeriert zurückgezogene Teile weiter", async () => {
  const w = world();
  const both = await w.json<{ id: string }>("t", "POST", "/api/worksheets", { title: "Beide", mode: "fixed", items: [task("a"), task("b")], slug: null, published: false }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: both.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  const mine = () => w.json<{ title: string; count: number }[]>("s", "GET", "/api/assignments");
  assert.equal((await mine())[0].count, 2);
  w.withdraw("a");
  assert.equal((await mine())[0].count, 1);
  w.restore("a");
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "blocks", blockIds: ["a", "b"] }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01", count: 6, title: "Zwei" }, 201);
  const groupId = (await w.json<{ id: string }[]>("s", "GET", "/api/groups"))[0].id;
  const whole = await w.json<{ parts: unknown[]; partNumbers?: number[] }>("s", "GET", `/api/groups/${groupId}`);
  assert.equal(whole.partNumbers, undefined);
  w.withdraw("a");
  const part = await w.json<{ parts: unknown[]; partNumbers?: number[] }>("s", "GET", `/api/groups/${groupId}`);
  assert.equal(part.parts.length, 1);
  assert.deepEqual(part.partNumbers, [2]);
});

test("Zurückziehen: Nutzung nennt als Hausaufgabe verteilte Serien", async () => {
  const w = world();
  const s1 = await w.json<{ id: string }>("t", "POST", "/api/worksheets", { title: "Eins", mode: "fixed", items: [task("a")], slug: null, published: false }, 201);
  await w.json<{ id: string }>("t", "POST", "/api/worksheets", { title: "Zwei", mode: "fixed", items: [task("a")], slug: null, published: false }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "series", worksheetId: s1.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01" }, 201);
  const { workshopUsageRunning } = await import("@schule/luecken/server/workshop-usage.ts");
  const usage = workshopUsageRunning(w.db, "a", "2026-01-01");
  assert.equal(usage.series, 2);
  assert.equal(usage.seriesHomework, 1);
  assert.match(usage.summary, /2 Aufgabenserien \(davon 1 als Hausaufgabe verteilt\)/);
});

/** Minimales window für den Pauser: Timer (verkürzt), Ereignisse (online) */
function fakeWindow(delay: (ms: number) => number) {
  const listeners = new Map<string, Set<() => void>>();
  return {
    setTimeout: (fn: () => void, ms = 0) => setTimeout(fn, delay(ms)),
    clearTimeout: (id: ReturnType<typeof setTimeout>) => clearTimeout(id),
    addEventListener: (name: string, fn: () => void) => { (listeners.get(name) ?? listeners.set(name, new Set()).get(name)!).add(fn); },
    removeEventListener: (name: string, fn: () => void) => { listeners.get(name)?.delete(fn); },
    dispatch: (name: string) => { for (const fn of [...(listeners.get(name) ?? [])]) fn(); },
  };
}

// --- Pausieren: „Gespeichert“ erst nach bestätigtem Sichern -----------------------------------------------------------

test("Pauser: Fehlerantworten gelten nicht als gesichert, werden wiederholt; 409 sperrt", async () => {
  const g = globalThis as unknown as Record<string, unknown>;
  const savedFetch = g.fetch;
  const savedWindow = g.window;
  const savedStorage = g.sessionStorage;
  g.sessionStorage = { setItem() {}, removeItem() {}, getItem: () => null };
  g.window = fakeWindow(() => 1);
  const answers: number[] = [500, 503, 200];
  const calls: number[] = [];
  g.fetch = async () => { const status = answers.shift() ?? 200; calls.push(status); return new Response("{}", { status }); };
  try {
    // Pfad über Variable: der Server-Typcheck hat keine DOM-Typen und soll die Oberfläche nicht einlesen
    const modulePath = "@schule/kern/src/ui/player/pause.tsx";
    const { Pauser } = (await import(modulePath)) as { Pauser: new (source: string) => { save(p: unknown): void; isSaved(): boolean; onStale(l: () => void): () => void } };
    const pauser = new Pauser("block:a");
    const payload = { href: "#/x", title: "T", count: 3, done: 1, pos: { index: 0, stepIdx: 0 }, state: { v: 1 as const, kind: "block" as const, session: {}, player: {} as never, logs: [] } };
    assert.equal(pauser.isSaved(), true);
    pauser.save(payload);
    assert.equal(pauser.isSaved(), false, "sofort nach save noch nicht bestätigt");
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.deepEqual(calls, [500, 503, 200]);
    assert.equal(pauser.isSaved(), true, "erst nach dem 200 bestätigt");
    // 409: anderes Fenster ist weiter
    answers.push(409);
    let stale = false;
    pauser.onStale(() => { stale = true; });
    pauser.save(payload);
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(stale, true);
    assert.equal(pauser.isSaved(), false);
  } finally {
    g.fetch = savedFetch; g.window = savedWindow; g.sessionStorage = savedStorage;
  }
});

test("Pauser: Verwerfen ohne Netz hängt nicht (begrenztes Warten, alter Stand wird nicht wieder eingereiht)", async () => {
  const g = globalThis as unknown as Record<string, unknown>;
  const savedFetch = g.fetch;
  const savedWindow = g.window;
  const savedStorage = g.sessionStorage;
  g.sessionStorage = { setItem() {}, removeItem() {}, getItem: () => null };
  g.window = fakeWindow((ms) => Math.min(ms, 20));
  const calls: string[] = [];
  g.fetch = async (_url: string, init?: { method?: string }) => { calls.push(init?.method ?? "GET"); throw new TypeError("offline"); };
  try {
    const modulePath = "@schule/kern/src/ui/player/pause.tsx";
    const { Pauser } = (await import(modulePath)) as { Pauser: new (source: string) => { save(p: unknown): void; discard(): Promise<void> } };
    const pauser = new Pauser("block:b");
    const payload = { href: "#/x", title: "T", count: 3, done: 1, pos: { index: 0, stepIdx: 0 }, state: { v: 1 as const, kind: "block" as const, session: {}, player: {} as never, logs: [] } };
    pauser.save(payload);
    await new Promise((resolve) => setTimeout(resolve, 30));
    const done = await Promise.race([pauser.discard().then(() => "fertig"), new Promise((resolve) => setTimeout(() => resolve("hängt"), 2000))]);
    assert.equal(done, "fertig");
    const putsAfter = calls.filter((m) => m === "PUT").length;
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.equal(calls.filter((m) => m === "PUT").length, putsAfter, "nach dem Verwerfen keine weiteren Sicherungen");
    assert.ok(calls.includes("DELETE"));
  } finally {
    g.fetch = savedFetch; g.window = savedWindow; g.sessionStorage = savedStorage;
  }
});

test("Pauser: nach Abmelden/Kontowechsel (Sitzungs-Epoche) und bei 401 wird nichts mehr gesendet", async () => {
  const g = globalThis as unknown as Record<string, unknown>;
  const savedFetch = g.fetch;
  const savedWindow = g.window;
  const savedStorage = g.sessionStorage;
  g.sessionStorage = { setItem() {}, removeItem() {}, getItem: () => null };
  g.window = fakeWindow(() => 5);
  let status = 503;
  let calls = 0;
  g.fetch = async () => { calls++; return new Response("{}", { status }); };
  try {
    const pausePath = "@schule/kern/src/ui/player/pause.tsx";
    const apiPath = "../../src/api.ts";
    const { Pauser } = (await import(pausePath)) as { Pauser: new (source: string) => { save(p: unknown): void } };
    const { bumpSessionEpoch } = (await import(apiPath)) as { bumpSessionEpoch: () => void };
    const payload = { href: "#/x", title: "T", count: 3, done: 1, pos: { index: 0, stepIdx: 0 }, state: { v: 1 as const, kind: "block" as const, session: {}, player: {} as never, logs: [] } };
    const a = new Pauser("block:c");
    a.save(payload);
    await new Promise((resolve) => setTimeout(resolve, 30));
    assert.ok(calls >= 2, "5xx wird wiederholt");
    bumpSessionEpoch(); // Kind A meldet sich ab, Kind B an
    const before = calls;
    await new Promise((resolve) => setTimeout(resolve, 60));
    assert.ok(calls <= before + 1, "nach Epochenwechsel keine weiteren Sendungen");
    // 401: sofort aufhören, nicht mit dem nächsten Cookie wiederholen
    status = 401;
    const b = new Pauser("block:d");
    const start = calls;
    b.save(payload);
    await new Promise((resolve) => setTimeout(resolve, 60));
    assert.equal(calls - start, 1);
  } finally {
    g.fetch = savedFetch; g.window = savedWindow; g.sessionStorage = savedStorage;
  }
});
