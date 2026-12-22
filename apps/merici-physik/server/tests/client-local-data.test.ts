// Tests der Browser-Seite ohne Browser (window/localStorage/fetch simuliert): clearPersonalLocalData, flushPendingResults und
// roundIdFromKey (Epoche, X-MM-User, 409/429), homeworkAfterRound, Pauser (Aufwecken, keepalive-Budget)
// – npx tsx --test server/tests/client-local-data.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";

type G = Record<string, unknown>;
const g = globalThis as unknown as G;

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    get length() { return map.size; },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => { map.set(k, String(v)); },
    removeItem: (k: string) => { map.delete(k); },
  };
}

/** Browser-Umgebung für die Dauer eines Tests */
async function withBrowser<T>(run: (env: { local: ReturnType<typeof memoryStorage>; session: ReturnType<typeof memoryStorage> }) => Promise<T>): Promise<T> {
  const saved = { fetch: g.fetch, window: g.window, localStorage: g.localStorage, sessionStorage: g.sessionStorage };
  const local = memoryStorage();
  const session = memoryStorage();
  const listeners = new Map<string, Set<() => void>>();
  g.localStorage = local; g.sessionStorage = session;
  g.window = {
    setTimeout: (fn: () => void, ms = 0) => setTimeout(fn, Math.min(ms, 30)),
    clearTimeout: (id: ReturnType<typeof setTimeout>) => clearTimeout(id),
    addEventListener: (name: string, fn: () => void) => { (listeners.get(name) ?? listeners.set(name, new Set()).get(name)!).add(fn); },
    removeEventListener: (name: string, fn: () => void) => { listeners.get(name)?.delete(fn); },
    dispatch: (name: string) => { for (const fn of [...(listeners.get(name) ?? [])]) fn(); },
  };
  try { return await run({ local, session }); } finally { Object.assign(g, saved); }
}

const apiPath = "../../src/api.ts";
const localPath = "../../src/ui/localData.ts";
const startsPath = "@schule/kern/src/ui/starts.ts";
const pausePath = "@schule/kern/src/ui/player/pause.tsx";
const result = (blockId = "a") => ({ kind: "block", blockId, level: 1, items: [{ level: 1, outcome: "first" }] });

test("roundIdFromKey: gültige Schlüssel bleiben, ungültige werden zu einem stabilen Kurzschlüssel (6–80 Zeichen)", async () => {
  const { roundIdFromKey } = (await import(apiPath)) as { roundIdFromKey: (key: string) => string };
  assert.equal(roundIdFromKey("abc_DEF-123"), "abc_DEF-123");
  const odd = roundIdFromKey("ä ö ü!");
  assert.match(odd, /^[A-Za-z0-9_-]{6,80}$/);
  assert.equal(roundIdFromKey("ä ö ü!"), odd);
  assert.match(roundIdFromKey("x".repeat(200)), /^[A-Za-z0-9_-]{6,80}$/);
});

test("clearPersonalLocalData: Entwürfe und Chats weg, ausstehende Ergebnisse bleiben (ohne Protokoll), Adressverlauf weg", async () => {
  await withBrowser(async ({ local, session }) => {
    const { clearPersonalLocalData } = (await import(localPath)) as { clearPersonalLocalData: () => void };
    local.setItem("ae-ws-draft:u1:b", "{}"); local.setItem("ae-ws-chat:u1:b", "[]"); local.setItem("ae-editor-u1-plan-x", "{}"); local.setItem("andere", "bleibt");
    local.setItem("angelektron.pendingResults.u1", JSON.stringify([{ key: "k", blockId: "a", items: [], log: [{ task: 1 }] }]));
    session.setItem("angelektron.nav", "x");
    clearPersonalLocalData();
    assert.deepEqual([local.getItem("ae-ws-draft:u1:b"), local.getItem("ae-ws-chat:u1:b"), local.getItem("ae-editor-u1-plan-x")], [null, null, null]);
    assert.equal(local.getItem("andere"), "bleibt");
    const pending = JSON.parse(local.getItem("angelektron.pendingResults.u1")!) as Record<string, unknown>[];
    assert.equal(pending.length, 1);
    assert.equal("log" in pending[0], false);
    assert.equal(session.getItem("angelektron.nav"), null);
  });
});

test("flushPendingResults: sendet mit X-MM-User und roundId, 409 wird verworfen und gezählt, 429 bleibt liegen, Epochenwechsel stoppt", async () => {
  await withBrowser(async ({ local }) => {
    const api = (await import(apiPath)) as {
      rememberPendingResult: (u: string, k: string, r: unknown) => void; flushPendingResults: (u: string, report?: { dropped: number; deferred: number }) => Promise<number>;
      roundIdFromKey: (k: string) => string; bumpSessionEpoch: () => void;
    };
    const seen: { user: string | null; roundId: string }[] = [];
    let status = 200;
    g.fetch = async (_url: string, init: { headers: Record<string, string>; body: string }) => {
      seen.push({ user: init.headers["X-MM-User"] ?? null, roundId: (JSON.parse(init.body) as { roundId: string }).roundId });
      return new Response(status === 200 ? "{}" : JSON.stringify({ error: "nein" }), { status, headers: { "content-type": "application/json" } });
    };
    const key = "runde-eins-xyz";
    api.rememberPendingResult("u1", key, result());
    assert.equal(await api.flushPendingResults("u1"), 1);
    assert.deepEqual(seen[0], { user: "u1", roundId: api.roundIdFromKey(key) });
    assert.equal(local.getItem("angelektron.pendingResults.u1"), null);
    // 409: verwerfen, aber zählen
    status = 409;
    api.rememberPendingResult("u1", "runde-zwei-xyz", result());
    const report = { dropped: 0, deferred: 0 };
    const warn = console.warn; console.warn = () => {};
    try { assert.equal(await api.flushPendingResults("u1", report), 0); } finally { console.warn = warn; }
    assert.deepEqual(report, { dropped: 1, deferred: 0 });
    assert.equal(local.getItem("angelektron.pendingResults.u1"), null);
    // 429: behalten
    status = 429;
    api.rememberPendingResult("u1", "runde-drei-xyz", result());
    const report2 = { dropped: 0, deferred: 0 };
    assert.equal(await api.flushPendingResults("u1", report2), 0);
    assert.deepEqual(report2, { dropped: 0, deferred: 1 });
    assert.equal((JSON.parse(local.getItem("angelektron.pendingResults.u1")!) as unknown[]).length, 1);
    // Epoche gewechselt (Abmelden): nichts senden
    status = 200;
    // zwei wartende Ergebnisse; die Epoche wechselt, sobald das erste unterwegs ist → das zweite wird nicht mehr gesendet
    api.rememberPendingResult("u1", "runde-vier-xyz", result());
    const before = seen.length;
    const pending = api.flushPendingResults("u1");
    api.bumpSessionEpoch();
    await pending;
    assert.equal(seen.length, before + 1, "nach dem Epochenwechsel nichts mehr gesendet");
  });
});

test("homeworkAfterRound: Hausaufgabe erledigt → „done“ ohne nächsten Teil; gelöschte Hausaufgabe → undefined", async () => {
  await withBrowser(async () => {
    const { homeworkAfterRound } = (await import(startsPath)) as { homeworkAfterRound: (id: string, tasks: number) => Promise<unknown> };
    const reply = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
    g.fetch = async () => reply({ state: "deleted" });
    assert.equal(await homeworkAfterRound("h1", 3), undefined);
    g.fetch = async () => reply({ state: "active", assignment: { id: "h1", count: 3, countBy: undefined, rounds: 1, done: true } });
    assert.deepEqual(await homeworkAfterRound("h1", 3), { done: true, next: null });
    // schon vor dieser Runde erledigt („Nochmal“): keine Hausaufgaben-Regel
    g.fetch = async () => reply({ state: "active", assignment: { id: "h1", count: 3, rounds: 2, done: true } });
    assert.equal(await homeworkAfterRound("h1", 3), undefined);
  });
});

test("Pauser: ein neues save() weckt die Wartezeit auf, „online“ ebenfalls; keepalive teilt sich 64 KB", async () => {
  await withBrowser(async () => {
    const calls: { path: string; keepalive: boolean }[] = [];
    let fail = true;
    g.fetch = async (path: string, init: { keepalive?: boolean }) => { calls.push({ path, keepalive: !!init.keepalive }); return fail ? new Response("{}", { status: 503 }) : new Response("{}", { status: 200 }); };
    const { Pauser } = (await import(pausePath)) as { Pauser: new (s: string) => { save(p: unknown): void; draft(i: unknown[], pos: unknown, leaving?: boolean): void; isSaved(): boolean } };
    const win = g.window as { setTimeout: unknown; dispatch: (n: string) => void };
    // Wartezeit künstlich lang: der Test-Timer kappt auf 30 ms – daher mit längerem Timer prüfen, dass online sofort sendet
    win.setTimeout = (fn: () => void, ms = 0) => setTimeout(fn, ms);
    const pauser = new Pauser("block:wake");
    const payload = { href: "#/x", title: "T", count: 3, done: 1, pos: { index: 0, stepIdx: 0 }, state: { v: 1, kind: "block", session: {}, player: {}, logs: [] } };
    pauser.save(payload);
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(calls.length, 1, "erster Versuch gescheitert, Wartezeit läuft (4 s)");
    fail = false;
    win.dispatch("online");
    await new Promise((r) => setTimeout(r, 50));
    assert.equal(calls.length, 2, "„online“ weckt auf");
    assert.equal(pauser.isSaved(), true);
    // keepalive: großer Stand + große Eingaben passen nicht zusammen – die Eingaben bleiben weg
    const big = { ...payload, state: { ...payload.state, logs: [{ pad: "x".repeat(40_000) }] } };
    fail = true;
    calls.length = 0;
    const p2 = new Pauser("block:keep");
    p2.save(big);
    await new Promise((r) => setTimeout(r, 30));
    calls.length = 0;
    p2.save(big);
    p2.draft([{ kind: "number", text: "x".repeat(30_000) }] as never, { index: 0 }, true);
    const kept = calls.filter((c) => c.keepalive).map((c) => c.path);
    assert.ok(kept.includes("/api/paused"));
    assert.ok(!kept.includes("/api/paused/draft"), "Eingaben passen nicht mehr ins Kontingent");
    // aufräumen: keine Wartezeit über das Testende hinaus
    (p2 as unknown as { finished(): void }).finished();
    win.dispatch("online");
    await new Promise((r) => setTimeout(r, 30));
  });
});
