// MCP-Schlüssel: Ablauf nach 90 Tagen und Neuerzeugen nur nach frischer Anmeldung (Plan 2.3, Paket 6d), über die Route /api/mcp/tokens
// und authenticate. Der Schalter KONTO_MCP_ABLAUF steht im Test; ohne ihn verhält sich alles wie vorher.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/konto-mcp-ablauf.test.ts   (in einer App)

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

const { createApp } = await import("@app/server/app.ts");
const { buildCatalog } = await import("@app/server/blocks.ts");
const { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } = await import("@app/server/config.ts");
const { all, get, openDatabase, run } = await import("@app/server/db.ts");
const { provisionUser } = await import("@app/server/provisioning.ts");
const { SESSION_COOKIE } = await import("@app/server/sessions.ts");
const { authenticate, cleanupMcp, grantMcpRole } = await import("../../mcp/access.ts");

const options = { teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s" };
const catalog = buildCatalog({ grade: 5, chapters: [] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));
const TAG = 24 * 60 * 60 * 1000;
const vor = (tage: number, minuten = 0) => new Date(Date.now() - tage * TAG - minuten * 60_000).toISOString();

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, mcpEnabled: true }, secret: "geheim", catalog });
  const t = provisionUser(db, { sub: "t", name: "Lena Lehrer", preferred_username: "t", roles: ["Lehrer"], groups: {} }, options).user;
  grantMcpRole(db, t, t);
  const sitzung = (angelegt: string) => {
    const id = crypto.randomBytes(32).toString("base64url");
    run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), t.id, angelegt, "2999-01-01T00:00:00.000Z", angelegt);
    return `${SESSION_COOKIE}=${id}`;
  };
  const erzeuge = (angelegt: string) => app.request("/api/mcp/tokens", {
    method: "POST", headers: { cookie: sitzung(angelegt), "content-type": "application/json", origin: config.publicUrl, "sec-fetch-site": "same-origin" },
    body: JSON.stringify({ label: "Test", scopes: ["lesen"] }),
  });
  return { db, t, erzeuge };
}

const mitSchalter = async (an: boolean, f: () => Promise<void> | void) => {
  const alt = process.env.KONTO_MCP_ABLAUF;
  if (an) process.env.KONTO_MCP_ABLAUF = "an"; else delete process.env.KONTO_MCP_ABLAUF;
  try { await f(); } finally { if (alt === undefined) delete process.env.KONTO_MCP_ABLAUF; else process.env.KONTO_MCP_ABLAUF = alt; }
};

test("ohne Schalter: Neuerzeugen mit alter Sitzung geht, ein Schlüssel läuft nie ab (wie vorher)", async () => {
  await mitSchalter(false, async () => {
    const w = world();
    const res = await w.erzeuge(vor(20));
    assert.equal(res.status, 201);
    const { token } = await res.json() as { token: string };
    run(w.db, "UPDATE mcp_tokens SET created_at = ?, last_used_at = ?", vor(500), vor(400));
    assert.ok(authenticate(w.db, `Bearer ${token}`));
    cleanupMcp(w.db);
    assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM mcp_tokens WHERE revoked_at IS NULL")!.n, 1);
  });
});

test("mit Schalter: Neuerzeugen verlangt eine Sitzung jünger als 15 Minuten", async () => {
  await mitSchalter(true, async () => {
    const w = world();
    let res = await w.erzeuge(vor(0, 16));
    assert.equal(res.status, 403);
    assert.match(((await res.json()) as { error: string }).error, /frische Anmeldung/);
    assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM mcp_tokens")!.n, 0);
    res = await w.erzeuge(vor(0, 5));
    assert.equal(res.status, 201);
  });
});

test("mit Schalter: Schlüssel läuft 90 Tage nach der letzten Benutzung ab und wird widerrufen, nie benutzte ab Erzeugung", async () => {
  await mitSchalter(true, async () => {
    const w = world();
    const holen = async () => ((await (await w.erzeuge(vor(0, 1))).json()) as { token: string }).token;
    const benutzt = await holen();
    const nie = await holen();
    const frisch = await holen();
    const zeile = (token: string) => `token_hash = '${crypto.createHash("sha256").update(token).digest("hex")}'`;
    run(w.db, `UPDATE mcp_tokens SET created_at = ?, last_used_at = ? WHERE ${zeile(benutzt)}`, vor(300), vor(89));
    run(w.db, `UPDATE mcp_tokens SET created_at = ? WHERE ${zeile(nie)}`, vor(91));
    run(w.db, `UPDATE mcp_tokens SET created_at = ?, last_used_at = ? WHERE ${zeile(frisch)}`, vor(300), vor(5));
    assert.ok(authenticate(w.db, `Bearer ${benutzt}`), "vor 89 Tagen benutzt: gilt");
    assert.equal(authenticate(w.db, `Bearer ${nie}`), null, "nie benutzt, vor 91 Tagen erzeugt: abgelaufen");
    assert.ok(get(w.db, `SELECT 1 AS x FROM mcp_tokens WHERE ${zeile(nie)} AND revoked_at IS NOT NULL`), "abgelaufener Schlüssel ist widerrufen");
    run(w.db, `UPDATE mcp_tokens SET last_used_at = ? WHERE ${zeile(benutzt)}`, vor(91));
    assert.equal(authenticate(w.db, `Bearer ${benutzt}`), null, "vor 91 Tagen zuletzt benutzt: abgelaufen");
    assert.ok(authenticate(w.db, `Bearer ${frisch}`));
    assert.equal(authenticate(w.db, `Bearer ${nie}`), null, "bleibt abgelaufen");
  });
});

test("mit Schalter: abgelaufene Schlüssel zählen nicht gegen die Höchstzahl, der Aufräumlauf widerruft sie", async () => {
  await mitSchalter(true, async () => {
    const w = world();
    for (let i = 0; i < 10; i++) assert.equal((await w.erzeuge(vor(0, 1))).status, 201);
    assert.equal((await w.erzeuge(vor(0, 1))).status, 409, "zehn aktive: Höchstzahl");
    run(w.db, "UPDATE mcp_tokens SET created_at = ?, last_used_at = NULL", vor(100));
    cleanupMcp(w.db);
    assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM mcp_tokens WHERE revoked_at IS NULL")!.n, 0);
    assert.equal((await w.erzeuge(vor(0, 1))).status, 201);
    assert.equal(all(w.db, "SELECT id FROM mcp_tokens").length, 11, "nichts gelöscht");
  });
});
