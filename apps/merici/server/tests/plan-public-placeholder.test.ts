// Test: öffentliche Plan-Ansicht zeigt nicht freigegebene Serien nur als inhaltslosen Platzhalter – npx tsx --test server/tests/plan-public-placeholder.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, type TaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level, Task } from "../../src/content/types.ts";
import type { AssignResult, PracticeSheet } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y" } });
const book = {
  grade: 5,
  chapters: [
    { number: "1", title: "Natürliche Zahlen", sections: [
      { number: "1.1", title: "Daten", blocks: [block("a"), block("b")] },
      { number: "1.2", title: "Runden", blocks: [block("c"), block("nicht-fertig")] },
    ] },
    { number: "2", title: "Rechnen", sections: [{ number: "2.1", title: "Viele", blocks: Array.from({ length: 35 }, (_, i) => block(`v${i}`)) }] },
  ],
};
const catalog = buildCatalog(book, (id) => (id === "nicht-fertig" ? undefined : { levels: [1, 2] as Level[] }));
const makeTask: TaskFactory = (blockId, level) => ({
  blockId, level, key: `${blockId}-${level}`,
  steps: [{ instruction: "Rechne.", hint: "", explanation: "", content: [{ t: "text", parts: ["1 + 1 = ", { gap: "number", answer: 2 }] }] }],
} as unknown as Task);

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const cfg = { ...config, demoMode: false, logRequests: false };
  const app = createApp({ db, config: cfg, secret: "s", catalog, makeTask });
  const g = {
    "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" },
    "2": { id: 2, uuid: "u6b", act: "klasse.6b", name: "Klasse 6b" },
  };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true, g), other: mk("o", "Andere", true, { "1": g["1"] }), s: mk("s", "Kind", false, { "1": g["1"] }), s6: mk("s6", "Kind 6b", false, { "2": g["2"] }) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: keyof typeof ids, method: string, p: string, body?: unknown) => (await (await req(who, method, p, body)).json()) as T;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const k6b = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 6b'")!.id;
  return { db, req, json, ids, k5a, k6b };
}

test("Öffentlicher Plan: Serien-Eintrag nur als Platzhalter ohne Text, Hinweis und ID (Stelle bleibt)", async () => {
  const { req, json } = world();
  const made = await json<AssignResult>("t", "POST", "/api/assign", { kind: "worksheet", classIds: [], blockIds: ["c"], title: "Geheime Serie Klausur", perBlock: 2, mode: "fixed", level: 1, dueDate: null });
  const worksheetId = made.worksheetId!;
  const plan = { slug: "pub1", title: "Pub", published: true, sections: [
    { title: "Daten", items: [{ text: "Daten lesen", blockIds: ["a"], count: 4 }, { text: "Serie zur Klassenarbeit am Freitag", blockIds: [], worksheetId, note: "Lösungen bei Frau X" }] } ] };
  await json<PracticeSheet>("t", "POST", "/api/sheets", plan);
  const r = await req("s", "GET", "/api/sheets/public/pub1");
  assert.equal(r.status, 200);
  const body = await r.text();
  assert.ok(!body.includes("Serie zur Klassenarbeit") && !body.includes("Frau X") && !body.includes(worksheetId), body);
  const view = JSON.parse(body) as PracticeSheet;
  assert.equal(view.sections[0].items.length, 2, "Stelle bleibt");
  assert.equal(view.sections[0].items[1].unavailable, true);
});
