// Tests: Rollenübersicht (Verwaltung → Rollen) – nur Admins, Rollen setzen/entziehen, MCP-Entzug widerruft Schlüssel
// – npx tsx --test server/tests/roles.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { RoleOverviewEntry } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const testConfig = { ...config, demoMode: false, logRequests: false, mcpEnabled: true, adminAccounts: ["chef.admin"] };

function world() {
  const db: Db = openDatabase(":memory:");
  const cfg = { ...testConfig, adminAccounts: ["chef.admin"] as readonly string[] };
  const app = createApp({ db, config: cfg, secret: "geheim", catalog: buildCatalog({ chapters: [] } as never, () => undefined) });
  const mk = (sub: string, name: string, account: string, teacher: boolean) =>
    provisionUser(db, { sub, name, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: {} }, options).user.id;
  const ids = { admin: mk("a", "Chef Admin", "Chef.Admin", true), t: mk("t", "Lena Lehr", "lena.lehr", true), s: mk("s", "Kind", "kind", false) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  return { db, ids, req };
}

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
}

test("Rollen: nur Admins; setzen und entziehen; MCP-Entzug widerruft Schlüssel; Admin nicht setzbar", async () => {
  const w = world();
  assert.equal((await w.req("t", "GET", "/api/admin/roles")).status, 403);
  assert.equal((await w.req("t", "PUT", `/api/admin/roles/${w.ids.t}`, { role: "author", granted: true })).status, 403);
  let list = (await (await w.req("admin", "GET", "/api/admin/roles")).json()) as RoleOverviewEntry[];
  assert.equal(list.length, 2);
  assert.equal(list.find((e) => e.teacherId === w.ids.admin)!.admin, true);
  assert.equal(list.find((e) => e.teacherId === w.ids.t)!.admin, false);

  for (const role of ["review", "author", "moderator", "topics", "mcp"]) {
    const res = await w.req("admin", "PUT", `/api/admin/roles/${w.ids.t}`, { role, granted: true });
    assert.equal(res.status, 200, role);
  }
  list = (await (await w.req("admin", "GET", "/api/admin/roles")).json()) as RoleOverviewEntry[];
  const t = list.find((e) => e.teacherId === w.ids.t)!;
  assert.deepEqual([...t.roles].sort(), ["author", "moderator", "review", "topics"]);
  assert.equal(t.mcp, true);

  run(w.db, "INSERT INTO mcp_tokens (id, user_id, label, token_hash, scopes, created_at) VALUES ('x', ?, 'k', 'h', 'lesen', ?)", w.ids.t, new Date().toISOString());
  await w.req("admin", "PUT", `/api/admin/roles/${w.ids.t}`, { role: "mcp", granted: false });
  assert.ok(get<{ revoked_at: string | null }>(w.db, "SELECT revoked_at FROM mcp_tokens WHERE id = 'x'")!.revoked_at);
  await w.req("admin", "PUT", `/api/admin/roles/${w.ids.t}`, { role: "author", granted: false });
  assert.equal(all(w.db, "SELECT 1 FROM teacher_rights WHERE user_id = ? AND right_key = 'author'", w.ids.t).length, 0);

  assert.equal((await w.req("admin", "PUT", `/api/admin/roles/${w.ids.t}`, { role: "admin", granted: true })).status, 400);
  assert.equal((await w.req("admin", "PUT", `/api/admin/roles/${w.ids.t}`, { role: "xyz", granted: true })).status, 400);
  assert.equal((await w.req("admin", "PUT", `/api/admin/roles/${w.ids.s}`, { role: "author", granted: true })).status, 404);
});

test("Rollen: ungültige Eingaben (granted kein Boolean, unbekannte Rolle/Lehrkraft, Schüler als Ziel, Nicht-Objekt) werden abgelehnt", async () => {
  const w = world();
  const put = (id: string, body: unknown) => w.req("admin", "PUT", `/api/admin/roles/${id}`, body);
  for (const granted of ["true", 1, null, undefined, [true]]) assert.equal((await put(w.ids.t, { role: "author", granted })).status, 400, `granted=${String(granted)}`);
  for (const role of ["xyz", 5, null, undefined, ["author"], { x: 1 }, "__proto__"]) assert.equal((await put(w.ids.t, { role, granted: true })).status, 400, `role=${JSON.stringify(role)}`);
  assert.equal((await put("gibt-es-nicht", { role: "author", granted: true })).status, 404);
  assert.equal((await put(w.ids.s, { role: "author", granted: true })).status, 404);
  assert.equal((await put(w.ids.t, [1, 2])).status, 400);
  assert.equal((await put(w.ids.t, "text")).status, 400);
  assert.equal(all(w.db, "SELECT 1 FROM teacher_rights").length, 0, "nichts gespeichert");
});

test("Rollen: nach Entzug von author, moderator und topics sofort 403 auf der Werkstatt", async () => {
  const w = world();
  const roles = ["author", "moderator", "topics"] as const;
  for (const role of roles) {
    const grant = await w.req("admin", "PUT", `/api/admin/roles/${w.ids.t}`, { role, granted: true });
    assert.equal(grant.status, 200, role);
    assert.equal((await w.req("t", "GET", "/api/workshop/blocks")).status, 200, `mit ${role}`);
    assert.equal((await w.req("admin", "PUT", `/api/admin/roles/${w.ids.t}`, { role, granted: false })).status, 200);
    assert.equal((await w.req("t", "GET", "/api/workshop/blocks")).status, 403, `nach Entzug von ${role}`);
  }
  // Schüler hatten nie Zugriff
  assert.equal((await w.req("s", "GET", "/api/workshop/blocks")).status, 403);
});
