// Test: Trainingsplan mit gelöschter Aufgabenserie lässt sich als Hausaufgabe verteilen (Eintrag bleibt als Platzhalter, kein Teil) – npx tsx --test server/tests/plan-deleted-series.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, type TaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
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
  return `ae_session=${id}`;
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

test("Plan mit gelöschter Aufgabenserie: Verteilen als Hausaufgabe klappt, die gelöschte Serie wird kein Teil", async () => {
  const { db, req, json, k5a } = world();
  const made = await json<AssignResult>("t", "POST", "/api/assign", { kind: "worksheet", classIds: [], blockIds: ["c"], title: "Runden-Serie", perBlock: 2, mode: "fixed", level: 1, dueDate: null });
  const worksheetId = made.worksheetId!;
  const plan = { slug: "ka1-5a", title: "KA", published: false, sections: [
    { title: "Daten", items: [{ text: "Daten lesen", blockIds: ["a", "b"], count: 4 }] },
    { title: "Runden", items: [{ text: "Runden-Serie", blockIds: [], worksheetId }] } ] };
  const created = await json<PracticeSheet>("t", "POST", "/api/sheets", plan);
  assert.equal((await req("t", "DELETE", `/api/worksheets/${worksheetId}`)).status, 200);
  const r = await req("t", "POST", "/api/assign/distribute", { target: { type: "plan", sheetId: created.id }, mode: "homework", classIds: [k5a], dueDate: "2030-01-10", count: 6 });
  assert.equal(r.status, 201, await r.clone().text());
  const parts = all<{ worksheet_id: string | null }>(db, "SELECT worksheet_id FROM assignments");
  assert.ok(parts.length > 0);
  assert.ok(parts.every((p) => p.worksheet_id !== worksheetId), "keine Zuweisung auf die gelöschte Serie");
});
