// Test: Textkorrekturen eingebauter Übungen – Rechte, Prüfung, Werkstatt-Paket, Wirkung auf erzeugte Aufgaben, Schlüssel unverändert
//   npx tsx --test server/tests/textfix.test.ts

import "./support/test-catalog.ts"; // Prüfkatalog zuerst (der echte Katalog ist leer)
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { openDatabase, run } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { grantRight } from "../rights.ts";
import { applyTextFixesToContent } from "@schule/luecken/server/textfix.ts";
import type { Level } from "../../src/content/types.ts";
import type { TextFixInfo, WorkshopPublishedBundle } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const ID = "test-a";
const catalog = buildCatalog([{ grade: 8, chapters: [{ number: "6", title: "Zufall", sections: [{ number: "6.1", title: "Bäume", blocks: [{ id: ID, title: "Codes und Zahlen bilden", levels: { 1: "a", 2: "b", 3: "c" } }] }] }] }], () => ({ levels: [1, 2, 3] as Level[] }));

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, mcpEnabled: false, adminAccounts: ["chef.admin"] }, secret: "s", catalog });
  const g = { "1": { id: 1, uuid: "grp-8a", act: "klasse.8a", name: "Klasse 8a" } };
  const mk = (sub: string, name: string, account: string, teacher: boolean) =>
    provisionUser(db, { sub, name, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g }, options).user;
  const users = { admin: mk("a", "Chef Admin", "chef.admin", true), mod: mk("m", "Frau Moderation", "frau.mod", true), plain: mk("t", "Herr Lehrer", "herr.lehrer", true), kind: mk("k", "Lina Kranich", "lina.kranich", false) };
  grantRight(db, users.mod, "moderator", users.admin);
  const cookie = Object.fromEntries(Object.entries(users).map(([k, u]) => {
    const id = crypto.randomBytes(32).toString("base64url");
    const now = new Date().toISOString();
    run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), u.id, now, "2999-01-01T00:00:00.000Z", now);
    return [k, `ae_session=${id}`];
  })) as Record<keyof typeof users, string>;
  const req = (who: keyof typeof users | null, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(who ? { Cookie: cookie[who] } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  return { db, req };
}

test("Textkorrekturen: nur Moderation/Admin, Prüfung der Eingaben, im öffentlichen Paket ohne Namen", async () => {
  const w = world();
  const fix = { blockId: ID, find: "Rädchen", replace: "Drehscheiben" };
  assert.equal((await w.req("plain", "POST", "/api/workshop/textfixes", fix)).status, 403);
  assert.equal((await w.req("kind", "POST", "/api/workshop/textfixes", fix)).status, 403);
  assert.equal((await w.req(null, "POST", "/api/workshop/textfixes", fix)).status, 401);
  assert.equal((await w.req("mod", "POST", "/api/workshop/textfixes", { ...fix, blockId: "gibt-es-nicht" })).status, 404);
  assert.equal((await w.req("mod", "POST", "/api/workshop/textfixes", { ...fix, find: "" })).status, 400);
  assert.equal((await w.req("mod", "POST", "/api/workshop/textfixes", { ...fix, replace: "$x$" })).status, 400);
  assert.equal((await w.req("mod", "POST", "/api/workshop/textfixes", { ...fix, level: 5 })).status, 400);
  const created = await w.req("mod", "POST", "/api/workshop/textfixes", { ...fix, level: 2 });
  assert.equal(created.status, 201);
  const info = (await created.json()) as TextFixInfo;
  assert.equal(info.updatedBy, "Frau Moderation");
  const list = (await (await w.req("admin", "GET", `/api/workshop/textfixes?block=${ID}`)).json()) as TextFixInfo[];
  assert.equal(list.length, 1);
  const bundle = (await (await w.req(null, "GET", "/api/workshop/published")).json()) as WorkshopPublishedBundle;
  assert.deepEqual(bundle.textFixes?.map((f) => [f.blockId, f.level, f.find, f.replace]), [[ID, 2, "Rädchen", "Drehscheiben"]]);
  assert.equal(JSON.stringify(bundle).includes("Frau Moderation"), false, "keine Namen im öffentlichen Paket");
  const updated = (await (await w.req("admin", "PUT", `/api/workshop/textfixes/${info.id}`, { replace: "Scheiben" })).json()) as TextFixInfo;
  assert.equal(updated.replace, "Scheiben");
  assert.equal((await w.req("admin", "DELETE", `/api/workshop/textfixes/${info.id}`)).status, 200);
  assert.equal(((await (await w.req(null, "GET", "/api/workshop/published")).json()) as WorkshopPublishedBundle).textFixes, undefined);
});

test("Textkorrekturen wirken auf erzeugte Aufgaben – Aufgaben-Schlüssel bleiben gleich, Formeln und Antworten unberührt", async () => {
  const { getBlockDef, setTextFixes } = await import("../../src/content/index.ts");
  const { generateTask } = await import("../../src/content/blocks/registry.ts");
  const { createRng } = await import("../../src/content/rng.ts");
  const def = getBlockDef(ID)!;
  const sample = () => Array.from({ length: 30 }, (_, s) => generateTask(def, 2, createRng(s + 1)));
  setTextFixes([]);
  const before = sample();
  const word = "Möglichkeiten";
  assert.ok(before.some((t) => JSON.stringify(t).includes(word)), "Testwort kommt vor");
  setTextFixes([{ id: 1, blockId: ID, level: 2, find: word, replace: "Varianten" }]);
  const after = sample();
  assert.deepEqual(after.map((t) => t.key), before.map((t) => t.key), "Schlüssel unverändert");
  const visibleText = (t: unknown) => JSON.stringify(t).replace(/"(answer|tex)":"[^"]*"/g, "");
  assert.ok(after.every((t) => !visibleText(t).includes(word)));
  assert.ok(after.some((t) => JSON.stringify(t).includes("Varianten")));
  setTextFixes([]);
  // Server lädt die Regeln aus der Datenbank
  const w = world();
  await w.req("mod", "POST", "/api/workshop/textfixes", { blockId: ID, find: word, replace: "Varianten" });
  await applyTextFixesToContent(w.db);
  assert.ok(sample().some((t) => JSON.stringify(t).includes("Varianten")));
  setTextFixes([]);
});
