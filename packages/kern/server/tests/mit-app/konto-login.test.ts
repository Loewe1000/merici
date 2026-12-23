// Login-Schritt des Kontos im echten Anmeldeweg (oidc.ts → konto/personen.ts) gegen den Testanbieter, mit dem echten openDatabase der App:
// ohne Schalter nichts, mit Schalter Person, Zuordnung und Identität; Anbieter aus der Verwaltung bekommen nie eine Konto-Identität;
// ein Fehler im Konto-Schritt bricht die Anmeldung einer Person mit Zuordnung nicht ab, eine ohne Zuordnung (Sperre nicht prüfbar) schon.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/konto-login.test.ts   (in einer App; läuft in allen vieren)

import { ALLE_MIT_EIGENEM } from "./eigenes-fach.ts";
import { test, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { all, get, openDatabase, run, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import { resetOidcCache } from "../../oidc.ts";
import { startMockOidc, type MockOidc } from "./mock-oidc.ts";

const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [{ id: "a", title: "Übung a", coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } }] }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));

const mocks: MockOidc[] = [];
after(async () => { for (const m of mocks) await m.close(); });

/** Umgebung setzen, einen Block laufen lassen, danach zurücksetzen (openDatabase und der Login lesen die Schalter zur Laufzeit) */
async function mitUmgebung<T>(env: Record<string, string | undefined>, f: () => Promise<T>): Promise<T> {
  const alt: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) { alt[k] = process.env[k]; if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  try { return await f(); } finally { for (const k of Object.keys(alt)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
}

const MIT = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: "an", FAECHER: ALLE_MIT_EIGENEM };
const OHNE = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: undefined, FAECHER: ALLE_MIT_EIGENEM };

async function welt(mock: MockOidc, db: Db) {
  resetOidcCache();
  const cfg = {
    ...config,
    demoMode: false,
    demoModeExplicit: false,
    logRequests: false,
    sso: { ...config.sso, enabled: true, iservUrl: undefined, issuer: mock.issuer, clientId: mock.clientId, clientSecret: mock.clientSecret, label: "Mit IServ anmelden", redirectUri: `${config.publicUrl}/auth/iserv/callback` },
  };
  const app = createApp({ db, config: cfg, secret: "server-geheimnis", catalog });
  return async (claims: Record<string, unknown>) => {
    mock.user = claims;
    const first = await app.request("/auth/iserv/login");
    assert.equal(first.status, 302);
    const flowCookie = first.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    const atProvider = await fetch(first.headers.get("location")!, { redirect: "manual" });
    const back = new URL(atProvider.headers.get("location")!);
    return app.request(back.pathname + back.search, { headers: { Cookie: flowCookie } });
  };
}

const konto = (db: Db, sql: string) => (db as unknown as { roh(): { prepare(s: string): { all(): Record<string, unknown>[] } } }).roh().prepare(sql).all();

test("ohne Schalter: Anmeldung wie bisher, keine Konto-Tabellen", async () => {
  const mock = await startMockOidc(); mocks.push(mock);
  await mitUmgebung(OHNE, async () => {
    const db = openDatabase(":memory:");
    const login = await welt(mock, db);
    const done = await login({ sub: "iserv-1", name: "Anna", preferred_username: "anna" });
    assert.equal(done.status, 302);
    assert.equal(done.headers.get("location"), "/");
    assert.equal(konto(db, "SELECT name FROM sqlite_master WHERE name LIKE 'konto\\_\\_%' ESCAPE '\\'").length, 0);
  });
});

test("mit Schalter: Anmeldung legt Person, Zuordnung und Identität an, jeder weitere Login ändert nichts", async () => {
  const mock = await startMockOidc(); mocks.push(mock);
  await mitUmgebung(MIT, async () => {
    const db = openDatabase(":memory:");
    const login = await welt(mock, db);
    const claims = { sub: "iserv-1", iserv_uuid: "uuid-1", name: "Anna", preferred_username: "anna" };
    assert.equal((await login(claims)).status, 302);
    const user = get<{ id: string; iserv_uuid: string | null }>(db, "SELECT id, iserv_uuid FROM users WHERE sub = ?", "iserv-1")!;
    assert.ok(user);
    const z = konto(db, "SELECT fach, user_id, rolle, quelle FROM konto__zuordnung");
    assert.equal(z.length, 1);
    assert.equal(z[0].user_id, user.id);
    assert.equal(z[0].rolle, "student");
    assert.equal(konto(db, "SELECT * FROM konto__person").length, 1);
    const i = konto(db, "SELECT sub, aussteller FROM konto__identitaet");
    assert.deepEqual([i[0].sub, i[0].aussteller], ["iserv-1", "iserv"]);
    // zweiter Login
    assert.equal((await login(claims)).status, 302);
    assert.equal(konto(db, "SELECT * FROM konto__person").length, 1);
    assert.equal(konto(db, "SELECT * FROM konto__zuordnung").length, 1);
    assert.equal(konto(db, "SELECT * FROM konto__audit").length, 0);
  });
});

test("Lehrkraft-Login schreibt die Klassen in konto__klasse, Kind-Login nicht", async () => {
  const mock = await startMockOidc(); mocks.push(mock);
  await mitUmgebung(MIT, async () => {
    const db = openDatabase(":memory:");
    const login = await welt(mock, db);
    const gruppen = { "1": { id: 1, uuid: "u7b", act: "klasse.7b", name: "Klasse 7b" } };
    await login({ sub: "k1", name: "Kind", preferred_username: "kind", groups: gruppen });
    assert.equal(konto(db, "SELECT * FROM konto__klasse").length, 0, "Kind-Login schreibt keine Klassen");
    await login({ sub: "l1", name: "Lena", preferred_username: "lena", roles: ["Lehrer"], groups: gruppen });
    const lena = get<{ id: string }>(db, "SELECT id FROM users WHERE sub = ?", "l1")!;
    const person = konto(db, "SELECT user_id, rolle FROM konto__zuordnung").find((z) => z.user_id === lena.id)!;
    assert.equal(person.rolle, "teacher");
    assert.deepEqual(konto(db, "SELECT gruppen_key FROM konto__klasse").map((z) => z.gruppen_key), ["uuid:u7b"], "Klasse mit gemeinsamem Schlüssel steht im Konto");
  });
});

test("Anbieter aus der Verwaltung bekommt nie eine Konto-Identität (nur der Umgebungs-IServ zählt)", async () => {
  const mock = await startMockOidc(); mocks.push(mock);
  await mitUmgebung(MIT, async () => {
    resetOidcCache();
    const db = openDatabase(":memory:");
    const options: ProvisioningOptions = { teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s" };
    const cfg = { ...config, demoMode: false, demoModeExplicit: false, logRequests: false, adminAccounts: ["admin"], sso: { ...config.sso, enabled: false, issuer: undefined, clientId: undefined, clientSecret: undefined } };
    const app = createApp({ db, config: cfg, secret: "server-geheimnis", catalog });
    const admin = provisionUser(db, { sub: "a1", name: "admin", preferred_username: "admin", roles: ["Lehrer"] }, options).user.id;
    const id = crypto.randomBytes(32).toString("base64url");
    const now = new Date().toISOString();
    run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), admin, now, "2999-01-01T00:00:00.000Z", now);
    const adminCookie = `${SESSION_COOKIE}=${id}`;
    const eingabe = {
      template: "keycloak", kind: "oidc", label: "Mit Schulkonto anmelden", issuer: mock.issuer, clientId: mock.clientId, clientSecret: mock.clientSecret,
      scopes: "openid profile email", pkce: true, groupsClaim: "groups", rolesClaim: "realm_access.roles", enabled: true,
      mapping: { teacherRoles: ["lehrkraft"], teacherGroups: [], teacherEmailDomains: [], teacherEmails: [], classSource: "groups", classPattern: null, classAllowlist: [], adminGroups: [] },
    };
    const angelegt = await app.request("/api/admin/sso/providers", { method: "POST", headers: { "Content-Type": "application/json", Cookie: adminCookie }, body: JSON.stringify(eingabe) });
    assert.equal(angelegt.status, 201, await angelegt.clone().text());
    const providerId = ((await angelegt.json()) as { id: string }).id;
    mock.user = { sub: "kc-1", name: "Kim", preferred_username: "kim", email: "kim@schule.test", groups: [] };
    const first = await app.request(`/auth/sso/${providerId}/login`);
    assert.equal(first.status, 302);
    const flowCookie = first.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    const atProvider = await fetch(first.headers.get("location")!, { redirect: "manual" });
    const back = new URL(atProvider.headers.get("location")!);
    const done = await app.request(back.pathname + back.search, { headers: { Cookie: flowCookie } });
    assert.equal(done.status, 302);
    assert.equal(done.headers.get("location"), "/");
    assert.ok(get(db, "SELECT id FROM users WHERE sub = ?", `sso:${providerId}:kc-1`), "Person über den Datenbank-Anbieter angelegt");
    assert.equal(konto(db, "SELECT * FROM konto__person").length, 0, "keine Konto-Person");
    assert.equal(konto(db, "SELECT * FROM konto__identitaet").length, 0, "keine Konto-Identität");
  });
});

test("ein Fehler im Konto-Schritt bricht die Anmeldung einer Person mit Zuordnung nicht ab", async () => {
  const mock = await startMockOidc(); mocks.push(mock);
  await mitUmgebung(MIT, async () => {
    const db = openDatabase(":memory:");
    const login = await welt(mock, db);
    // erster Login gelingt, die Zuordnung steht
    assert.equal((await login({ sub: "iserv-9", name: "Bert", preferred_username: "bert" })).headers.get("location"), "/");
    run(db, "DELETE FROM sessions");
    // Tabelle der Identitäten kaputt machen: der Schritt wirft, die Sperrprüfung liest sie nicht und findet die Zuordnung
    (db as unknown as { roh(): { exec(s: string): void } }).roh().exec("DROP TABLE konto__identitaet");
    const warnungen: string[] = [];
    const warn = console.warn;
    console.warn = (...a: unknown[]) => { warnungen.push(a.join(" ")); };
    try {
      const done = await login({ sub: "iserv-9", name: "Bert", preferred_username: "bert" });
      assert.equal(done.status, 302);
      assert.equal(done.headers.get("location"), "/");
    } finally { console.warn = warn; }
    assert.ok(warnungen.some((z) => /\[konto\]/.test(z)), warnungen.join("|"));
    assert.equal(all(db, "SELECT * FROM sessions").length, 1, "Sitzung des Fachs ist angelegt");
  });
});

test("fail-closed: scheitert der Konto-Schritt beim ersten Login in diesem Fach, lässt sich die Sperre nicht prüfen: abgewiesen, ohne Sitzung", async () => {
  const mock = await startMockOidc(); mocks.push(mock);
  await mitUmgebung(MIT, async () => {
    const db = openDatabase(":memory:");
    const login = await welt(mock, db);
    (db as unknown as { roh(): { exec(s: string): void } }).roh().exec("DROP TABLE konto__identitaet");
    const warn = console.warn;
    console.warn = () => {};
    try {
      const done = await login({ sub: "iserv-9", name: "Bert", preferred_username: "bert" });
      assert.equal(done.status, 302);
      assert.equal(done.headers.get("location"), "/?anmeldung=fehler");
      assert.ok(!done.headers.getSetCookie().some((z) => z.startsWith(`${SESSION_COOKIE}=`) && !/Max-Age=0/i.test(z)), "kein Fach-Cookie");
    } finally { console.warn = warn; }
    assert.equal(all(db, "SELECT * FROM sessions").length, 0, "keine Sitzung");
  });
});

test("ohne Konto-Schicht ändert ein Konto-Schritt nichts: Anmeldung wie bisher, fail-closed betrifft nur die laufende Schicht", async () => {
  const mock = await startMockOidc(); mocks.push(mock);
  await mitUmgebung(OHNE, async () => {
    const db = openDatabase(":memory:");
    const login = await welt(mock, db);
    const done = await login({ sub: "iserv-9", name: "Bert", preferred_username: "bert" });
    assert.equal(done.headers.get("location"), "/");
    assert.equal(all(db, "SELECT * FROM sessions").length, 1);
  });
});

test("nach dem Abmelden (OIDC_NACH_ABMELDEN): Merkmal-Cookie, der nächste Start verlangt prompt=login einmal; Schalter aus und ohne Schicht wie vorher", async () => {
  const mock = await startMockOidc(); mocks.push(mock);
  const start = async (app: ReturnType<typeof createApp>, cookie?: string) => {
    const r = await app.request("/auth/iserv/login", cookie ? { headers: { Cookie: cookie } } : {});
    return { url: new URL(r.headers.get("location")!), cookies: r.headers.getSetCookie() };
  };
  const neuApp = (db: Db) => {
    resetOidcCache();
    const cfg = { ...config, demoMode: false, demoModeExplicit: false, logRequests: false, sso: { ...config.sso, enabled: true, iservUrl: undefined, issuer: mock.issuer, clientId: mock.clientId, clientSecret: mock.clientSecret, label: "Mit IServ anmelden", redirectUri: `${config.publicUrl}/auth/iserv/callback` } };
    return createApp({ db, config: cfg, secret: "server-geheimnis", catalog });
  };
  const abmelden = async (app: ReturnType<typeof createApp>) => {
    const r = await app.request("/api/logout", { method: "POST", headers: { Origin: config.publicUrl, "Content-Type": "application/json" } });
    return r.headers.getSetCookie().filter((z) => z.startsWith("mer_neu_anmelden=1"));
  };
  await mitUmgebung({ ...MIT, OIDC_NACH_ABMELDEN: "login" }, async () => {
    const app = neuApp(openDatabase(":memory:"));
    const merkmal = await abmelden(app);
    assert.equal(merkmal.length, 1, "Merkmal gesetzt");
    assert.match(merkmal[0], /HttpOnly/i);
    assert.match(merkmal[0], /Path=\//);
    const erster = await start(app, "mer_neu_anmelden=1");
    assert.equal(erster.url.searchParams.get("prompt"), "login");
    assert.ok(erster.cookies.some((z) => /^mer_neu_anmelden=;/.test(z) && /Max-Age=0/i.test(z)), "einmal: das Merkmal wird gelöscht");
    assert.equal((await start(app)).url.searchParams.get("prompt"), null, "ohne Merkmal wie vorher");
  });
  await mitUmgebung({ ...MIT, OIDC_NACH_ABMELDEN: "max_age" }, async () => {
    const app = neuApp(openDatabase(":memory:"));
    const s = await start(app, "mer_neu_anmelden=1");
    assert.equal(s.url.searchParams.get("max_age"), "0");
    assert.equal(s.url.searchParams.get("prompt"), null);
  });
  await mitUmgebung({ ...MIT, OIDC_NACH_ABMELDEN: undefined }, async () => {
    const app = neuApp(openDatabase(":memory:"));
    assert.deepEqual(await abmelden(app), [], "Schalter aus: kein Merkmal");
    assert.equal((await start(app, "mer_neu_anmelden=1")).url.searchParams.get("prompt"), null, "ein altes Merkmal wirkt ohne Schalter nicht");
  });
  await mitUmgebung({ ...OHNE, OIDC_NACH_ABMELDEN: "login" }, async () => {
    const app = neuApp(openDatabase(":memory:"));
    assert.deepEqual(await abmelden(app), [], "ohne Konto-Schicht (Einzel-Container): kein Merkmal");
  });
});
