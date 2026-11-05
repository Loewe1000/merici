// Tests Reparaturrunde 13: Plan-Pause bei Rückzug in Mischrunde, Zählsatz, „gerade nicht verfügbar“ – npx tsx --test server/tests/plan-pause-withdrawn.test.ts
// Positionen mit „Ähnlichen Aufgaben“, Dashboard ohne zurückgezogene Hausaufgaben – npx tsx --test server/tests/paused-changed-duplicate.test.ts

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




test("Plan-Eintrag: Rückzug in der Mischrunde – die alte Pause derselben Stelle verfällt mit dem Start der neuen", async () => {
  const w = world();
  const plan = await w.json<any>("t", "POST", "/api/sheets", { slug: "mixp2", title: "MixPlan", published: false, sections: [{ title: "A", items: [{ text: "Gemischt", blockIds: ["a", "b"], mix: true }] }] }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "release", classIds: [w.k5a] }, 201);
  const href = `#/klasse-seite/${plan.id}/e/0-0/4/l1`;
  const oldSource = `plan:${plan.id}:a,b~mix`;
  const first = await w.req("s", "PUT", "/api/paused", { ...snap(2, "k3", oldSource, 4), href });
  assert.equal(first.status, 200, await first.clone().text());
  w.withdraw("a");
  const list = await w.json<any[]>("s", "GET", "/api/paused");
  assert.equal(list[0].changed, true, "alte Pause gilt als geändert");
  const second = await w.req("s", "PUT", "/api/paused", { ...snap(1, "k9", `plan:${plan.id}:b~mix`, 4), href });
  assert.equal(second.status, 200, await second.clone().text());
  const rows = w.db.prepare("SELECT source FROM paused_rounds").all() as { source: string }[];
  assert.deepEqual(rows.map((r) => r.source), [`plan:${plan.id}:b~mix`]);
  w.restore("a");
  assert.equal((await w.json<any[]>("s", "GET", "/api/paused")).length, 1, "nach der Wieder-Freigabe taucht die alte Pause nicht wieder auf");
});

test("Hausaufgabe: ganz zurückgezogen = „gerade nicht verfügbar“; Zählsatz nennt Übungen statt Einträge", async () => {
  const w = world();
  const plan = await w.json<any>("t", "POST", "/api/sheets", { slug: "mixp3", title: "P", published: false, sections: [{ title: "A", items: [{ text: "x", blockIds: ["a", "b"], mix: true }, { text: "y", blockIds: ["a"] }, { text: "z", blockIds: ["b"] }] }] }, 201);
  await w.json("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: plan.id }, mode: "homework", classIds: [w.k5a], dueDate: "2999-01-01", count: 6 }, 201);
  const g = (await w.json<any[]>("s", "GET", "/api/groups"))[0];
  w.withdraw("a");
  const { classGroupSummaries } = await import("@schule/kern/server/groups.ts");
  const sum = classGroupSummaries(w.db, w.k5a, new Set(), w.catalog)[0];
  assert.equal(sum.withdrawnParts, 1);
  assert.equal(sum.withdrawnBlocks, 1, "eine Übung (a) – nicht zwei Einträge");
  w.withdraw("b");
  const res = await w.req("s", "GET", "/api/groups/" + g.id);
  assert.equal(res.status, 404);
  const body = await res.json() as { error: string; unavailable?: boolean };
  assert.equal(body.unavailable, true);
  assert.match(body.error, /gerade nicht verfügbar/);
  const gone = await w.req("s", "GET", "/api/groups/nix");
  assert.equal((await gone.json() as { unavailable?: boolean }).unavailable, undefined);
});
