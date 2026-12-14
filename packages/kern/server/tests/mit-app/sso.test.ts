// Anmeldeanbieter aus der Verwaltung (kern/server/sso-*.ts, oidc.ts) gegen einen kleinen OIDC-Testanbieter (mock-oidc.ts):
// Vorrang der .env, /api/config unverändert für alte Server, Anmeldung und Provisionierung je Anbieter, Testanmeldung ohne
// Anlegen, Leeren des Discovery-Zwischenspeichers, nur Admins, keine Geheimnisse in Antworten, Protokoll ohne Werte.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/sso.test.ts   (in einer App; läuft in allen dreien)

import { test, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { all, get, openDatabase, run, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import { discoveryCacheKeys, resetOidcCache, TEST_RETURN } from "../../oidc.ts";
import { authState } from "../../sso-providers.ts";
import { isSsoGroupAdmin, ssoAdminsConfigured } from "../../sso-admins.ts";
import { audit as localAudit, listAudit } from "../../local-admin.ts";
import { checkIssuer } from "../../sso-admin-routes.ts";
import { startMockOidc, type MockOidc } from "./mock-oidc.ts";
import type { SsoAdminState, SsoAuditEntry, SsoProviderView, SsoTestResult } from "../../../src/shared/sso-types.ts";

const SECRET = "S3cr3t-Wert-nur-fuer-Tests";
const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [{ id: "a", title: "Übung a", coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } }] }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));

const mocks: MockOidc[] = [];
after(async () => { for (const mock of mocks) await mock.close(); });
beforeEach(() => resetOidcCache());

async function mockOidc() {
  const mock = await startMockOidc();
  mocks.push(mock);
  return mock;
}

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
}

/** Server mit Admin (Account „admin“), Lehrkraft ohne Admin-Recht und Kind; env: .env-Anbieter auf diesen Testanbieter */
function world({ env, db = openDatabase(":memory:"), demo = false }: { env?: MockOidc; db?: Db; demo?: boolean } = {}) {
  const cfg = {
    ...config,
    demoMode: demo,
    demoModeExplicit: false,
    logRequests: false,
    adminAccounts: ["admin"],
    sso: env
      ? { ...config.sso, enabled: true, iservUrl: undefined, issuer: env.issuer, clientId: env.clientId, clientSecret: env.clientSecret, label: "Mit IServ anmelden", redirectUri: `${config.publicUrl}/auth/iserv/callback` }
      : { ...config.sso, enabled: false, issuer: undefined, clientId: undefined, clientSecret: undefined },
  };
  const app = createApp({ db, config: cfg, secret: "server-geheimnis", catalog });
  const mk = (sub: string, account: string, teacher: boolean) =>
    provisionUser(db, { sub, name: account, preferred_username: account, ...(teacher ? { roles: ["Lehrer"] } : {}) }, options).user.id;
  const ids = { admin: mk("a1", "admin", true), teacher: mk("t1", "lena", true), kid: mk("k1", "kind", false) };
  const cookie = { admin: sessionFor(db, ids.admin), teacher: sessionFor(db, ids.teacher), kid: sessionFor(db, ids.kid) };
  const req = (method: string, path: string, who: string | null, body?: unknown) =>
    app.request(path, { method, headers: { "Content-Type": "application/json", ...(who ? { Cookie: who } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  /** Anmeldung durchspielen: Start → Testanbieter → Rücksprung; liefert die letzte Antwort */
  const flow = async (start: string, who: string | null = null) => {
    const first = await app.request(start, { headers: who ? { Cookie: who } : {} });
    assert.equal(first.status, 302, `${start} → ${first.status} ${await first.clone().text()}`);
    const flowCookie = first.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    const atProvider = await fetch(first.headers.get("location")!, { redirect: "manual" });
    assert.equal(atProvider.status, 302);
    const back = new URL(atProvider.headers.get("location")!);
    return app.request(back.pathname + back.search, { headers: { Cookie: [flowCookie, who].filter(Boolean).join("; ") } });
  };
  return { db, app, cfg, ids, cookie, req, flow };
}

function providerInput(mock: MockOidc, extra: Record<string, unknown> = {}) {
  return {
    template: "keycloak", kind: "oidc", label: "Mit Schulkonto anmelden", issuer: mock.issuer, clientId: mock.clientId, clientSecret: mock.clientSecret,
    scopes: "openid profile email", pkce: true, groupsClaim: "groups", rolesClaim: "realm_access.roles", enabled: true,
    mapping: { teacherRoles: ["lehrkraft"], teacherGroups: [], teacherEmailDomains: ["lehrer.schule.test"], teacherEmails: [], classSource: "groups", classPattern: null, classAllowlist: [], adminGroups: ["schul-admins"] },
    ...extra,
  };
}

test("alte Datenbank mit .env: /api/config wie bisher (plus publicUrl), Anmeldung unter /auth/iserv mit unveränderter users.sub", async () => {
  const mock = await mockOidc();
  const db = openDatabase(":memory:");
  // „alter“ Stand: Person schon über IServ angelegt
  const old = provisionUser(db, { sub: "iserv-sub-1", name: "Anna Alt", preferred_username: "anna.alt" }, options).user.id;
  const w = world({ env: mock, db });
  const body = await (await w.req("GET", "/api/config", null)).json();
  assert.deepEqual(body, {
    sso: { enabled: true, label: "Mit IServ anmelden" },
    demo: false,
    schoolName: config.schoolName,
    manualClasses: false,
    mcp: config.mcpEnabled,
    publicUrl: config.publicUrl,
  });
  mock.user = { sub: "iserv-sub-1", name: "Anna Alt", preferred_username: "anna.alt", groups: { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } } };
  const done = await w.flow("/auth/iserv/login");
  assert.equal(done.status, 302);
  assert.equal(done.headers.get("location"), "/");
  assert.equal(get<{ id: string }>(db, "SELECT id FROM users WHERE sub = ?", "iserv-sub-1")?.id, old, "gleiche Person");
  assert.equal(all(db, "SELECT * FROM user_identities").length, 0, ".env-Anmeldung schreibt keine Identitäten");
});

test("Vorrang .env: übernommener Anbieter bleibt im Hintergrund, Geheimnis nie in Antworten", async () => {
  const envMock = await mockOidc();
  const w = world({ env: envMock });
  const adopted = await w.req("POST", "/api/admin/sso/adopt-env", w.cookie.admin);
  assert.equal(adopted.status, 201);
  const text = await adopted.text();
  assert.ok(!text.includes(envMock.clientSecret), "Geheimnis in der Antwort");
  const view = JSON.parse(text) as SsoProviderView;
  assert.equal(view.legacy, true);
  assert.equal(view.secretSet, true);
  assert.equal(view.redirectUri, `${config.publicUrl}/auth/iserv/callback`, "gleiche Redirect-URI");
  assert.equal((await w.req("POST", "/api/admin/sso/adopt-env", w.cookie.admin)).status, 409);
  const row = get<{ secret_enc: string }>(w.db, "SELECT secret_enc FROM sso_providers WHERE id = ?", view.id)!;
  assert.ok(!row.secret_enc.includes(envMock.clientSecret));

  const state = await (await w.req("GET", "/api/admin/sso", w.cookie.admin)).json() as SsoAdminState;
  assert.equal(state.env?.adopted, true);
  assert.ok(!JSON.stringify(state).includes(envMock.clientSecret));
  // /auth/iserv/login führt weiter zum .env-Anbieter, /api/config bleibt wie bisher
  const start = await w.app.request("/auth/iserv/login");
  assert.ok(start.headers.get("location")!.startsWith(envMock.issuer));
  const cfg = await (await w.req("GET", "/api/config", null)).json() as { sso: Record<string, unknown> };
  assert.deepEqual(cfg.sso, { enabled: true, label: "Mit IServ anmelden" });
});

test("ohne .env: übernommener IServ-Anbieter übernimmt /auth/iserv; sonst führt /auth/iserv/login zum ersten Anbieter", async () => {
  const mock = await mockOidc();
  const w = world();
  assert.equal((await w.app.request("/auth/iserv/login")).status, 404);
  const created = await (await w.req("POST", "/api/admin/sso/providers", w.cookie.admin, providerInput(mock))).json() as SsoProviderView;
  const jump = await w.app.request("/auth/iserv/login");
  assert.equal(jump.status, 302);
  assert.equal(jump.headers.get("location"), `/auth/sso/${created.id}/login`);
  const cfg = await (await w.req("GET", "/api/config", null)).json() as { sso: { enabled: boolean; label: string; providers?: unknown[] }; setupUrl?: string };
  assert.equal(cfg.sso.enabled, true);
  assert.equal(cfg.sso.label, "Mit Schulkonto anmelden");
  assert.deepEqual(cfg.sso.providers, [{ id: created.id, label: "Mit Schulkonto anmelden", href: `/auth/sso/${created.id}/login` }]);
  assert.equal(cfg.setupUrl, undefined);
});

test("Anmeldung über Anbieter aus der Datenbank: eigenes Subject, Identität, Klasse aus Gruppe, Lehrkraft per E-Mail, Admin-Gruppe", async () => {
  const mock = await mockOidc();
  const w = world();
  const created = await (await w.req("POST", "/api/admin/sso/providers", w.cookie.admin, providerInput(mock))).json() as SsoProviderView;
  mock.user = { sub: "kc-1", name: "Kim Kurs", preferred_username: "kim", email: "kim@schule.test", groups: ["/Schule/Klasse 6b"] };
  const kid = await w.flow(`/auth/sso/${created.id}/login`);
  assert.equal(kid.status, 302);
  assert.equal(kid.headers.get("location"), "/");
  assert.ok(kid.headers.getSetCookie().some((c) => c.startsWith(SESSION_COOKIE + "=")), "Sitzung");
  const user = get<{ id: string; sub: string; role: string }>(w.db, "SELECT id, sub, role FROM users WHERE sub = ?", `sso:${created.id}:kc-1`)!;
  assert.equal(user.role, "student");
  assert.equal(get<{ user_id: string }>(w.db, "SELECT user_id FROM user_identities WHERE provider_id = ? AND sub = ?", created.id, "kc-1")?.user_id, user.id);
  assert.deepEqual(all<{ name: string }>(w.db, "SELECT c.name FROM memberships m JOIN classes c ON c.id = m.class_id WHERE m.user_id = ?", user.id).map((r) => r.name), ["Klasse 6b"], "Gruppenpfad: letzter Teil");

  mock.user = { sub: "kc-2", name: "Lea Lehrer", email: "lea@LEHRER.schule.test", groups: ["schul-admins"] };
  await w.flow(`/auth/sso/${created.id}/login`);
  const lea = get<{ id: string; role: string }>(w.db, "SELECT id, role FROM users WHERE sub = ?", `sso:${created.id}:kc-2`)!;
  assert.equal(lea.role, "teacher", "Lehrkraft per E-Mail-Domain");
  assert.equal(isSsoGroupAdmin(w.db, { id: lea.id, role: "teacher" }), true, "Admin-Gruppe");
  assert.equal(isSsoGroupAdmin(w.db, { id: user.id, role: "student" }), false);
  // wirkt im gemeinsamen isAdmin (registerAdminCheck): /api/me, Verwaltung, Rollenübersicht
  const leaCookie = sessionFor(w.db, lea.id);
  assert.equal((await (await w.req("GET", "/api/me", leaCookie)).json() as { isAdmin?: boolean }).isAdmin, true, "Admin über Gruppe in /api/me");
  assert.equal((await w.req("GET", "/api/admin/sso", leaCookie)).status, 200, "Verwaltung für Gruppen-Admin");
  assert.equal(ssoAdminsConfigured(w.db), true, "Admin-Gruppe eingerichtet: Einrichtungsassistent bleibt aus");
  // ausgeschaltet: keine Anmeldung, kein Admin mehr über die Gruppe
  await w.req("PUT", `/api/admin/sso/providers/${created.id}`, w.cookie.admin, { enabled: false });
  assert.equal((await w.app.request(`/auth/sso/${created.id}/login`)).status, 404);
  assert.equal(isSsoGroupAdmin(w.db, { id: lea.id, role: "teacher" }), false);
  assert.equal((await (await w.req("GET", "/api/me", leaCookie)).json() as { isAdmin?: boolean }).isAdmin, undefined, "ausgeschaltet: kein Admin mehr");
  assert.equal((await w.req("GET", "/api/admin/sso", leaCookie)).status, 403);
  assert.equal(ssoAdminsConfigured(w.db), false);
  // gemeinsames Protokoll auth_audit (beide Schemas, eine Tabelle): jeder Reiter zeigt nur seine Einträge
  localAudit(w.db, w.ids.admin, "local-login", "Anmeldename x");
  const ssoAudit = await (await w.req("GET", "/api/admin/sso/audit", w.cookie.admin)).json() as { action: string }[];
  assert.ok(ssoAudit.length > 0 && ssoAudit.every((entry) => entry.action.startsWith("provider.")), "Reiter „Anmeldung“: nur Anbieter");
  assert.deepEqual(listAudit(w.db).map((entry) => entry.action), ["local-login"], "Reiter „Notfallzugang“: nur lokaler Zugang");
});

test("Testanmeldung: legt niemanden an, zeigt Claims und Vorschau; Gruppe markieren ändert die Vorschau", async () => {
  const mock = await mockOidc();
  const w = world();
  const created = await (await w.req("POST", "/api/admin/sso/providers", w.cookie.admin, providerInput(mock, { enabled: false }))).json() as SsoProviderView;
  const users = all(w.db, "SELECT id FROM users").length;
  mock.user = { sub: "kc-9", name: "Tara Test", email: "tara@schule.test", groups: ["kollegium", "Klasse 7c"], realm_access: { roles: ["offline_access"] } };
  const back = await w.flow(`/auth/sso/${created.id}/test`, w.cookie.admin);
  assert.equal(back.status, 302);
  assert.equal(back.headers.get("location"), TEST_RETURN);
  assert.ok(!back.headers.getSetCookie().some((c) => c.startsWith(SESSION_COOKIE + "=")), "keine neue Sitzung");
  assert.equal(all(w.db, "SELECT id FROM users").length, users, "niemand angelegt");
  assert.equal(all(w.db, "SELECT * FROM user_identities").length, 0);

  let result = await (await w.req("GET", "/api/admin/sso/test-result", w.cookie.admin)).json() as SsoTestResult;
  assert.equal(result.error, undefined);
  assert.equal(result.claims.name, "Tara Test");
  assert.deepEqual(result.roles, ["offline_access"]);
  assert.equal(result.preview.role, "student");
  assert.deepEqual(result.preview.classes, ["Klasse 7c"]);
  assert.deepEqual(result.groups!.map((g) => [g.name, g.klass]), [["kollegium", false], ["Klasse 7c", true]]);

  const mapping = { ...providerInput(mock).mapping, teacherGroups: ["kollegium"] };
  assert.equal((await w.req("PUT", `/api/admin/sso/providers/${created.id}`, w.cookie.admin, { mapping })).status, 200);
  result = await (await w.req("GET", "/api/admin/sso/test-result", w.cookie.admin)).json() as SsoTestResult;
  assert.equal(result.preview.role, "teacher");
  assert.equal(result.groups![0]!.teacher, true);
  // andere Admins sehen das Ergebnis nicht; Kinder dürfen keine Testanmeldung starten
  assert.equal((await w.app.request(`/auth/sso/${created.id}/test`, { headers: { Cookie: w.cookie.kid } })).status, 403);
  assert.equal((await w.app.request(`/auth/sso/${created.id}/test`, { headers: { Cookie: w.cookie.teacher } })).status, 403);
  await w.req("DELETE", "/api/admin/sso/test-result", w.cookie.admin);
  assert.equal(await (await w.req("GET", "/api/admin/sso/test-result", w.cookie.admin)).json(), null);
});

test("Discovery-Zwischenspeicher: beim Speichern geleert", async () => {
  const mock = await mockOidc();
  const w = world();
  const created = await (await w.req("POST", "/api/admin/sso/providers", w.cookie.admin, providerInput(mock))).json() as SsoProviderView;
  mock.user = { sub: "kc-3", name: "Paul" };
  await w.flow(`/auth/sso/${created.id}/login`);
  await w.flow(`/auth/sso/${created.id}/login`);
  assert.equal(mock.discoveryHits, 1, "einmal geladen");
  assert.deepEqual(discoveryCacheKeys(), [`${created.id}|${created.updatedAt}`]);
  const changed = await (await w.req("PUT", `/api/admin/sso/providers/${created.id}`, w.cookie.admin, { label: "Neu" })).json() as SsoProviderView;
  assert.notEqual(changed.updatedAt, created.updatedAt);
  assert.deepEqual(discoveryCacheKeys(), [], "geleert");
  await w.flow(`/auth/sso/${created.id}/login`);
  assert.equal(mock.discoveryHits, 2);
});

test("nur Admins; Geheimnisse nie in Antworten; Protokoll ohne Werte", async () => {
  const mock = await mockOidc();
  const w = world();
  for (const who of [w.cookie.teacher, w.cookie.kid]) {
    assert.equal((await w.req("GET", "/api/admin/sso", who)).status, 403);
    assert.equal((await w.req("POST", "/api/admin/sso/providers", who, providerInput(mock))).status, 403);
    assert.equal((await w.req("POST", "/api/admin/sso/check", who, { issuer: mock.issuer })).status, 403);
    assert.equal((await w.req("GET", "/api/admin/sso/test-result", who)).status, 403);
  }
  assert.equal((await w.req("GET", "/api/admin/sso", null)).status, 401);
  // fremde Seite: csrfGuard
  const foreign = await w.app.request("/api/admin/sso/providers", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://boese.example", Cookie: w.cookie.admin }, body: JSON.stringify(providerInput(mock)) });
  assert.equal(foreign.status, 403);

  const input = providerInput(mock, { clientSecret: SECRET });
  const created = await w.req("POST", "/api/admin/sso/providers", w.cookie.admin, input);
  const createdText = await created.text();
  assert.ok(!createdText.includes(SECRET));
  const id = (JSON.parse(createdText) as SsoProviderView).id;
  const updated = await (await w.req("PUT", `/api/admin/sso/providers/${id}`, w.cookie.admin, { clientSecret: SECRET + "2", label: "Anders" })).text();
  assert.ok(!updated.includes(SECRET));
  const state = await (await w.req("GET", "/api/admin/sso", w.cookie.admin)).text();
  assert.ok(!state.includes(SECRET));
  assert.ok(!JSON.stringify(all(w.db, "SELECT * FROM sso_providers")).includes(SECRET), "nur verschlüsselt gespeichert");
  // ohne Geheimnis lässt sich nicht einschalten
  assert.equal((await w.req("POST", "/api/admin/sso/providers", w.cookie.admin, providerInput(mock, { clientSecret: "" }))).status, 400);

  const log = await (await w.req("GET", "/api/admin/sso/audit", w.cookie.admin)).json() as SsoAuditEntry[];
  assert.deepEqual(log.map((e) => e.action), ["provider.update", "provider.create"]);
  assert.deepEqual(log[0]!.fields.sort(), ["clientSecret", "label"]);
  assert.equal(log[0]!.actor, "admin");
  assert.ok(!JSON.stringify(all(w.db, "SELECT * FROM auth_audit")).includes(SECRET));
  assert.ok(!JSON.stringify(all(w.db, "SELECT * FROM auth_audit")).includes("Anders"), "keine Werte im Protokoll");

  assert.equal((await w.req("DELETE", `/api/admin/sso/providers/${id}`, w.cookie.admin)).status, 200);
  assert.equal(all(w.db, "SELECT * FROM sso_providers WHERE id = ?", id).length, 0);
});

test("Anbieter mit Anmeldungen: mit der Konto-Schicht nicht löschbar (409, provider-in-use), Ausschalten geht; ohne Schicht wie bisher", async () => {
  const mock = await mockOidc();
  const w = world();
  const anlegen = async () => (JSON.parse(await (await w.req("POST", "/api/admin/sso/providers", w.cookie.admin, providerInput(mock))).text()) as SsoProviderView).id;
  const alt = process.env.KONTO_SCHICHT;
  try {
    const mitAnmeldung = await anlegen();
    run(w.db, "INSERT INTO user_identities (provider_id, sub, user_id, is_admin, created_at) VALUES (?, 'sub-x', ?, 0, ?)", mitAnmeldung, w.ids.kid, new Date().toISOString());
    const ohneAnmeldung = await anlegen();
    process.env.KONTO_SCHICHT = "an";
    const abgelehnt = await w.req("DELETE", `/api/admin/sso/providers/${mitAnmeldung}`, w.cookie.admin);
    assert.equal(abgelehnt.status, 409);
    assert.equal(((await abgelehnt.json()) as { code?: string }).code, "provider-in-use");
    assert.equal(all(w.db, "SELECT * FROM sso_providers WHERE id = ?", mitAnmeldung).length, 1, "Anbieter bleibt");
    assert.equal(all(w.db, "SELECT * FROM user_identities WHERE provider_id = ?", mitAnmeldung).length, 1, "und seine Anmeldungen (sie sind die einzige Spur gegen automatisches Verknüpfen)");
    assert.equal((await w.req("PUT", `/api/admin/sso/providers/${mitAnmeldung}`, w.cookie.admin, { enabled: false })).status, 200, "Ausschalten bleibt möglich");
    // ohne Anmeldungen darf er gelöscht werden, auch mit Schicht
    assert.equal((await w.req("DELETE", `/api/admin/sso/providers/${ohneAnmeldung}`, w.cookie.admin)).status, 200);
    // ohne Schicht: Verhalten wie bisher
    delete process.env.KONTO_SCHICHT;
    assert.equal((await w.req("DELETE", `/api/admin/sso/providers/${mitAnmeldung}`, w.cookie.admin)).status, 200);
    assert.equal(all(w.db, "SELECT * FROM user_identities WHERE provider_id = ?", mitAnmeldung).length, 0);
  } finally {
    if (alt === undefined) delete process.env.KONTO_SCHICHT; else process.env.KONTO_SCHICHT = alt;
  }
});

test("Verbindung prüfen: Discovery und Schlüssel; Issuer in Produktion nur mit https", async () => {
  const mock = await mockOidc();
  const w = world();
  const ok = await (await w.req("POST", "/api/admin/sso/check", w.cookie.admin, { issuer: mock.issuer, kind: "oidc" })).json() as { ok: boolean; steps: { ok: boolean }[] };
  assert.equal(ok.ok, true);
  assert.equal(ok.steps.length, 3);
  const bad = await (await w.req("POST", "/api/admin/sso/check", w.cookie.admin, { issuer: mock.issuer + "/gibtsnicht", kind: "oidc" })).json() as { ok: boolean };
  assert.equal(bad.ok, false);
  assert.throws(() => checkIssuer("http://idp.example", true), /https/);
  assert.doesNotThrow(() => checkIssuer("https://idp.example", true));
  assert.throws(() => checkIssuer("https://idp.example/?x=1", false));
  // ungültige Eingaben
  assert.equal((await w.req("POST", "/api/admin/sso/providers", w.cookie.admin, providerInput(mock, { scopes: "profile" }))).status, 400);
  assert.equal((await w.req("POST", "/api/admin/sso/providers", w.cookie.admin, providerInput(mock, { mapping: { ...providerInput(mock).mapping, classPattern: "(" } }))).status, 400);
});

test("authState: Hinweis ohne Anbieter, Demo nur ohne Anbieter, Klassen von Hand ohne Gruppen-Anbieter", async () => {
  const mock = await mockOidc();
  const plain = world();
  let cfg = await (await plain.req("GET", "/api/config", null)).json() as { sso: { enabled: boolean }; demo: boolean; manualClasses: boolean; setupUrl?: string };
  assert.equal(cfg.sso.enabled, false);
  assert.equal(cfg.demo, false);
  // ADMIN_ACCOUNTS gesetzt: Einrichtung nicht mehr nötig, der Hinweis führt zum lokalen Admin-Zugang
  assert.equal(cfg.setupUrl, "/verwaltung/anmelden");
  assert.equal(cfg.manualClasses, true);
  // ganz frischer Server ohne Admin: Hinweis führt zur Einrichtung
  const fresh = createApp({ db: openDatabase(":memory:"), config: { ...plain.cfg, adminAccounts: [] }, secret: "server-geheimnis", catalog });
  const freshCfg = await (await fresh.request("/api/config")).json() as { setupUrl?: string };
  assert.equal(freshCfg.setupUrl, "/einrichtung");

  const w = world({ demo: true });
  assert.equal(authState(w.db, w.cfg).demo, true, "Entwicklung ohne Anbieter: Demo wie bisher");
  await w.req("POST", "/api/admin/sso/providers", w.cookie.admin, providerInput(mock, { template: "google", groupsClaim: "", rolesClaim: "", mapping: { ...providerInput(mock).mapping, classSource: "manual" } }));
  const state = authState(w.db, w.cfg);
  assert.equal(state.demo, false, "Anbieter eingerichtet: Demo aus (DEMO_MODE nicht ausdrücklich gesetzt)");
  assert.equal(state.manualClasses, true, "Google ohne Gruppen: Klassen von Hand");
  assert.equal((await w.req("POST", "/api/demo-login", null, { role: "teacher" })).status, 404);
  assert.equal(authState(w.db, { ...w.cfg, demoModeExplicit: true }).demo, true, "DEMO_MODE=true gilt immer");
  await w.req("POST", "/api/admin/sso/providers", w.cookie.admin, providerInput(mock));
  assert.equal(authState(w.db, w.cfg).manualClasses, false, "Anbieter mit Klassen aus Gruppen");
  assert.equal((await w.req("POST", "/api/classes", w.cookie.teacher, { name: "Neu", grade: 5 })).status, 403);
});
