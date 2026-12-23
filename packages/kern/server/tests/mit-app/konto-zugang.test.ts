// Sperre, Entzug, Abmelden und Zwei-Personen-Test der Konto-Schicht an allen Zugangsstellen der echten App (Plan 2.3, Paket 6c):
// Anmeldecode, Einladung, lokaler Admin, IServ (Testanbieter), MCP-Schlüssel, Fach-Cookie; /api/logout mit Marke und Cookie-Löschung;
// Wechsel der Person auf einem Browser mit allen Anmeldeformen (Cookie-Glas). Mit dem echten openDatabase der App.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/konto-zugang.test.ts   (in einer App; läuft in allen vieren)

import { ALLE_MIT_EIGENEM } from "./eigenes-fach.ts";
import { kontoFach } from "../../konto/db.ts";
import { test, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Hono } from "hono";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { all, get, nowIso, openDatabase, run, type Db } from "@app/server/db.ts";
import { DEMO_STUDENT_ID } from "@app/server/demo.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import { resetOidcCache } from "../../oidc.ts";
import { resetLoginCodeThrottle } from "../../login-codes.ts";
import { resetLocalAdmin, resetLocalAdminThrottle } from "../../local-admin.ts";
import { revokeInvitations } from "../../invitations.ts";
import { authenticate, createToken, grantMcpRole } from "../../mcp/access.ts";
import { HttpError } from "../../errors.ts";
import { kontoNachLogin } from "../../konto/personen.ts";
import { sperren, entsperren } from "../../konto/operationen.ts";
import { GESPERRT_HINWEIS, legeKontoSitzungAn, loescheAbgelaufeneKontoSitzungen } from "../../konto/sitzung.ts";
import { kontoAufraeumen } from "../../konto/aufraeumen.ts";
import { FACH_COOKIES, kontoCookieName } from "../../konto/schalter.ts";
import { LOGIN_MESSAGES } from "../../../src/ui/loginNotice.ts";
import { COOKIE_DUPLIKAT_HINWEIS } from "../../konto/cookie-waechter.ts";
import { startMockOidc, type MockOidc } from "./mock-oidc.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [{ id: "a", title: "Übung a", coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } }] }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));

const FAECHER = ALLE_MIT_EIGENEM;
const MIT = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", FAECHER, KONTO_MCP_ABLAUF: undefined };
const SITZUNG_AUS = { ...MIT, KONTO_SITZUNG: "aus" };
const OHNE = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: undefined, KONTO_SITZUNG: undefined, FAECHER, KONTO_MCP_ABLAUF: undefined };
const KONTO = kontoCookieName(false); // die Tests laufen ohne https: mer_session

const mocks: MockOidc[] = [];
after(async () => { for (const m of mocks) await m.close(); });
beforeEach(() => { resetLoginCodeThrottle(); resetLocalAdminThrottle(); resetOidcCache(); });

async function mitUmgebung<T>(env: Record<string, string | undefined>, f: () => Promise<T>): Promise<T> {
  const alt: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) { alt[k] = process.env[k]; if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  try { return await f(); } finally { for (const k of Object.keys(alt)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Cookie-Glas: ein Browser mit Pfaden (Max-Age=0 löscht genau den Eintrag mit Name und Pfad)

class Glas {
  private readonly eintraege = new Map<string, { name: string; wert: string; pfad: string }>();
  nimm(r: Response) {
    for (const zeile of r.headers.getSetCookie()) {
      const [paar, ...attribute] = zeile.split(";");
      const gleich = paar.indexOf("=");
      const name = paar.slice(0, gleich).trim();
      const wert = paar.slice(gleich + 1).trim();
      const pfad = attribute.map((a) => /^\s*path=(.*)$/i.exec(a)?.[1]).find(Boolean) ?? "/";
      const weg = attribute.some((a) => /^\s*max-age=0\s*$/i.test(a)) || wert === "";
      const schluessel = `${name} ${pfad}`;
      if (weg) this.eintraege.delete(schluessel); else this.eintraege.set(schluessel, { name, wert, pfad });
    }
    return r;
  }
  kopf(pfad = "/api/me"): string {
    return [...this.eintraege.values()].filter((e) => pfad.startsWith(e.pfad === "/" ? "/" : e.pfad)).map((e) => `${e.name}=${e.wert}`).join("; ");
  }
  wert(name: string): string | undefined { return [...this.eintraege.values()].find((e) => e.name === name)?.wert; }
  setze(name: string, wert: string, pfad = "/") { this.eintraege.set(`${name} ${pfad}`, { name, wert, pfad }); }
  kopie(): Glas { const g = new Glas(); for (const [k, v] of this.eintraege) g.eintraege.set(k, { ...v }); return g; }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Welt: eine App mit IServ-Testanbieter, Einladungen, MCP; Lehrkraft t (5a), Kinder kid (OIDC), kidc (Code), kidb (OIDC), Admin

const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };

async function welt(opt: { demo?: boolean } = {}) {
  const mock = await startMockOidc();
  mocks.push(mock);
  resetOidcCache();
  const db = openDatabase(":memory:");
  const cfg = {
    ...config, demoMode: !!opt.demo, demoModeExplicit: !!opt.demo, logRequests: false, invitations: true, mcpEnabled: true, adminAccounts: ["admin"],
    sso: { ...config.sso, enabled: true, iservUrl: undefined, issuer: mock.issuer, clientId: mock.clientId, clientSecret: mock.clientSecret, label: "Mit IServ anmelden", redirectUri: `${config.publicUrl}/auth/iserv/callback` },
  };
  const app = createApp({ db, config: cfg, secret: "geheim", catalog });
  const mk = (sub: string, name: string, teacher: boolean) =>
    provisionUser(db, { sub, name, preferred_username: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user.id;
  const ids = { t: mk("t", "Lena Lehrer", true), admin: mk("admin", "Ada Admin", true), kid: mk("kid", "Anna Eins", false), kidc: mk("kidc", "Ben Code", false), kidb: mk("kidb", "Cem Zwei", false) };
  run(db, "UPDATE classes SET owner_id = ? WHERE name = ?", ids.t, "Klasse 5a");
  // Demo-Kind (wie die Demo-Daten der App es anlegen, nur ohne den Rest): die Demo-Anmeldung braucht die Zeile
  if (opt.demo) run(db, "INSERT INTO users (id, sub, name, role, origin, created_at) VALUES (?, NULL, 'Demo Kind', 'student', 'demo', ?)", DEMO_STUDENT_ID, nowIso());
  const klasse = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", "Klasse 5a")!.id;

  const json = (method: string, pfad: string, glas: Glas | null, body?: unknown, kopf: Record<string, string> = {}) =>
    app.request(pfad, {
      method,
      headers: { "Content-Type": "application/json", Origin: config.publicUrl, "X-Forwarded-For": "10.0.0.1", ...(glas ? { Cookie: glas.kopf(pfad) } : {}), ...kopf },
      body: body === undefined ? undefined : JSON.stringify(body),
    }).then((r) => { glas?.nimm(r); return r; });

  /** IServ-Anmeldung als Person mit diesen Claims, im Browser `glas` (alle Cookies gehen mit, die Antworten werden aufgenommen) */
  const iserv = async (glas: Glas, claims: Record<string, unknown>) => {
    mock.user = { groups: g5a, ...claims };
    const start = glas.nimm(await app.request("/auth/iserv/login", { headers: { Cookie: glas.kopf("/auth/iserv/login") } }));
    assert.equal(start.status, 302);
    const atProvider = await fetch(start.headers.get("location")!, { redirect: "manual" });
    const back = new URL(atProvider.headers.get("location")!);
    return glas.nimm(await app.request(back.pathname + back.search, { headers: { Cookie: glas.kopf(back.pathname) } }));
  };
  /** Anbieter aus der Verwaltung (Admin legt ihn an) und Anmeldung darüber; gibt die users.id der angelegten Person zurück */
  let anbieterId: string | null = null;
  const verwaltungsAnbieter = async (glas: Glas, name: string) => {
    if (!anbieterId) {
      const eingabe = {
        template: "keycloak", kind: "oidc", label: "Mit Schulkonto anmelden", issuer: mock.issuer, clientId: mock.clientId, clientSecret: mock.clientSecret,
        scopes: "openid profile email", pkce: true, groupsClaim: "groups", rolesClaim: "realm_access.roles", enabled: true,
        mapping: { teacherRoles: ["lehrkraft"], teacherGroups: [], teacherEmailDomains: [], teacherEmails: [], classSource: "groups", classPattern: null, classAllowlist: [], adminGroups: [] },
      };
      const angelegt = await json("POST", "/api/admin/sso/providers", lehrerGlas(ids.admin), eingabe);
      assert.equal(angelegt.status, 201, await angelegt.clone().text());
      anbieterId = ((await angelegt.json()) as { id: string }).id;
    }
    mock.user = { sub: name, name: `Kind ${name}`, preferred_username: name, groups: [] };
    const start = glas.nimm(await app.request(`/auth/sso/${anbieterId}/login`, { headers: { Cookie: glas.kopf(`/auth/sso/${anbieterId}/login`) } }));
    assert.equal(start.status, 302);
    const atProvider = await fetch(start.headers.get("location")!, { redirect: "manual" });
    const back = new URL(atProvider.headers.get("location")!);
    const done = glas.nimm(await app.request(back.pathname + back.search, { headers: { Cookie: glas.kopf(back.pathname) } }));
    assert.equal(done.headers.get("location"), "/", "Anmeldung über den Anbieter aus der Verwaltung");
    return get<{ id: string }>(db, "SELECT id FROM users WHERE sub = ?", `sso:${anbieterId}:${name}`)!.id;
  };
  const lehrerGlas = (userId: string) => { const g = new Glas(); g.setze(SESSION_COOKIE, sessionFuer(db, userId)); return g; };
  const codeFuer = async (userId: string) => {
    const res = await json("POST", `/api/login-codes/classes/${klasse}`, lehrerGlas(ids.t), { studentIds: [userId] });
    assert.equal(res.status, 201, await res.clone().text());
    return ((await res.json()) as { codes: { code: string }[] }).codes[0]!.code;
  };
  const einladung = async () => {
    const res = await json("POST", "/api/invitations", lehrerGlas(ids.admin), { role: "teacher", label: "Fachgruppe", until: bisTag(30) });
    assert.equal(res.status, 201, await res.clone().text());
    return ((await res.json()) as { codes: { code: string }[] }).codes[0]!.code;
  };
  const wer = async (glas: Glas) => {
    const r = await json("GET", "/api/me", glas);
    return r.status === 200 ? ((await r.json()) as { id: string }).id : null;
  };
  const roh = () => (db as unknown as { roh(): { prepare(s: string): { all(...p: unknown[]): Record<string, unknown>[]; get(...p: unknown[]): Record<string, unknown> | undefined } } }).roh();
  const person = (userId: string) => (roh().prepare("SELECT person_id FROM konto__zuordnung WHERE user_id = ?").get(userId) as { person_id: string } | undefined)?.person_id ?? null;
  const zahl = (tabelle: string) => (roh().prepare(`SELECT count(*) AS n FROM ${tabelle}`).get() as { n: number }).n;
  const fachZeilen = (userId: string) => all<{ id_hash: string }>(db, "SELECT id_hash FROM sessions WHERE user_id = ?", userId).length;
  return { mock, db, app, ids, klasse, json, iserv, verwaltungsAnbieter, lehrerGlas, codeFuer, einladung, wer, roh, person, zahl, fachZeilen, cfg };
}

function sessionFuer(db: Db, userId: string, angelegt = nowIso()): string {
  const id = crypto.randomBytes(32).toString("base64url");
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, angelegt, "2999-01-01T00:00:00.000Z", angelegt);
  return id;
}

const bisTag = (tage: number) => {
  const d = new Date(Date.now() + tage * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const KIND = (n = "kid") => ({ sub: n, "iserv:uuid": `uuid-${n}`, name: `Kind ${n}`, preferred_username: n });
const setCookies = (r: Response) => r.headers.getSetCookie();
const loescht = (r: Response, name: string) => setCookies(r).some((z) => z.startsWith(`${name}=`) && /Max-Age=0/i.test(z));
const setzt = (r: Response, name: string) => setCookies(r).some((z) => z.startsWith(`${name}=`) && !/Max-Age=0/i.test(z) && !z.startsWith(`${name}=;`));

/** Person über die echte IServ-Anmeldung anlegen und wieder abmelden lassen: danach gibt es Konto-Person und Zuordnung */
async function kontoPersonDurchLogin(w: Awaited<ReturnType<typeof welt>>, n = "kid", extra: Record<string, unknown> = {}) {
  const g = new Glas();
  const r = await w.iserv(g, { ...KIND(n), ...extra });
  assert.equal(r.headers.get("location"), "/", `Anmeldung ${n}`);
  const userId = get<{ id: string }>(w.db, "SELECT id FROM users WHERE sub = ?", n)!.id;
  const person = w.person(userId);
  assert.ok(person, "Konto-Person angelegt");
  return { glas: g, userId, person: person! };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Sperre an allen Zugangsstellen

test("Sperre: Anmeldecode eines gesperrten Kindes wird mit 403 abgewiesen, ohne Sitzung (ältere Codes zieht die Sperre zurück); entsperrt geht es wieder", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await kontoPersonDurchLogin(w, "kid");
    const davor = await w.codeFuer(k.userId);
    sperren(w.roh(), k.person);
    // die Sperre zieht offene Codes je Fach zugeordneter Kinder mit zurück (Paket 15); ein danach ausgestellter Code zeigt den Sperr-Hinweis
    assert.equal((await w.json("POST", "/api/login-code", new Glas(), { code: davor })).status, 400, "Code von vor der Sperre zurückgezogen");
    const code = await w.codeFuer(k.userId);
    const vorher = w.fachZeilen(k.userId);
    const glas = new Glas();
    const zu = await w.json("POST", "/api/login-code", glas, { code });
    assert.equal(zu.status, 403);
    assert.equal(((await zu.json()) as { error: string }).error, GESPERRT_HINWEIS);
    assert.equal(setCookies(zu).length, 0, "kein Cookie");
    assert.equal(w.fachZeilen(k.userId), vorher, "keine neue Fach-Sitzung");
    // der Code ist einmalig: entsperren, neuen Code ausstellen, dann geht die Anmeldung
    entsperren(w.roh(), k.person);
    const neu = await w.codeFuer(k.userId);
    assert.equal((await w.json("POST", "/api/login-code", glas, { code: neu })).status, 200);
    assert.equal(await w.wer(glas), k.userId);
  });
});

test("Sperre wirkt bei KONTO_SITZUNG=aus im Fach genauso; ohne Konto-Schicht prüft nichts (verhaltensgleich)", async () => {
  const w = await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await kontoPersonDurchLogin(w, "kid");
    sperren(w.roh(), k.person);
    const code = await w.codeFuer(k.userId);
    return { w, k, code };
  });
  await mitUmgebung(SITZUNG_AUS, async () => {
    assert.equal((await w.w.json("POST", "/api/login-code", new Glas(), { code: w.code })).status, 403, "Schalter aus hebt die Sperre nicht auf");
  });
  await mitUmgebung(OHNE, async () => {
    // ohne Schicht kennt der Code-Login die Sperre nicht: wie vor dem Konto (der Code der abgewiesenen Anmeldung ist verbraucht, ein neuer geht)
    assert.equal((await w.w.json("POST", "/api/login-code", new Glas(), { code: await w.w.codeFuer(w.k.userId) })).status, 200);
  });
});

test("Sperre: Einladung einer gesperrten Person wird abgewiesen (Person mit Zuordnung), eine ohne Zuordnung nie berührt", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const code = await w.einladung();
    const glas = new Glas();
    assert.equal((await w.json("POST", "/api/invitation", glas, { code, name: "Frau Muster" })).status, 200);
    const userId = (await (await w.json("GET", "/api/me", glas)).json() as { id: string }).id;
    assert.equal(w.person(userId), null, "Einladungspersonen haben nie eine Konto-Person");
    // künstlich: dieselbe Person bekommt eine Zuordnung (z. B. nachträglich verknüpft) und wird gesperrt
    kontoNachLogin(w.db, { userId, rolle: "teacher", sub: "inv-sub", uuid: "uuid-inv" });
    const person = w.person(userId)!;
    assert.ok(person);
    sperren(w.roh(), person);
    const zu = await w.json("POST", "/api/invitation", new Glas(), { code, name: "egal" });
    assert.equal(zu.status, 403);
    assert.equal(setCookies(zu).length, 0);
    entsperren(w.roh(), person);
    assert.equal((await w.json("POST", "/api/invitation", new Glas(), { code })).status, 200);
  });
});

test("Sperre: lokaler Admin mit Zuordnung wird abgewiesen, ohne Zuordnung nie berührt", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const { userId } = await resetLocalAdmin(w.db, { login: "betrieb", password: "richtig-langes-passwort", name: "Betrieb" });
    const glas = new Glas();
    assert.equal((await w.json("POST", "/api/admin-login", glas, { login: "betrieb", password: "richtig-langes-passwort" })).status, 200);
    assert.equal(await w.wer(glas), userId);
    kontoNachLogin(w.db, { userId, rolle: "teacher", sub: "adm-sub", uuid: "uuid-adm" });
    sperren(w.roh(), w.person(userId)!);
    const zu = await w.json("POST", "/api/admin-login", new Glas(), { login: "betrieb", password: "richtig-langes-passwort" });
    assert.equal(zu.status, 403);
    assert.equal(((await zu.json()) as { error: string }).error, GESPERRT_HINWEIS);
    assert.equal(setCookies(zu).length, 0);
  });
});

test("Sperre: IServ-Anmeldung einer gesperrten Person führt mit ?anmeldung=gesperrt zurück, ohne Sitzung und ohne Konto-Sitzung", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await kontoPersonDurchLogin(w, "kid");
    sperren(w.roh(), k.person);
    assert.equal(w.zahl("konto__sitzung"), 0);
    const vorher = w.fachZeilen(k.userId);
    const glas = new Glas();
    const r = await w.iserv(glas, KIND("kid"));
    assert.equal(r.status, 302);
    assert.equal(r.headers.get("location"), "/?anmeldung=gesperrt");
    assert.ok(!setzt(r, SESSION_COOKIE) && !setzt(r, KONTO), "weder Fach- noch Konto-Cookie");
    assert.equal(w.fachZeilen(k.userId), vorher, "keine neue Fach-Sitzung");
    assert.equal(w.zahl("konto__sitzung"), 0);
    assert.match(LOGIN_MESSAGES.gesperrt, /gesperrt/);
    assert.doesNotMatch(LOGIN_MESSAGES.gesperrt, /—| – /);
  });
});

test("fail-closed: Ist die Sperrprüfung beim IServ-Login gestört (Zuordnungstabelle weg), kommt niemand hinein: ?anmeldung=fehler, keine Sitzung", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await kontoPersonDurchLogin(w, "kid");
    const vorher = w.fachZeilen(k.userId);
    (w.db as unknown as { roh(): { exec(s: string): void } }).roh().exec("PRAGMA foreign_keys = OFF; DROP TABLE konto__zuordnung");
    const warn = console.warn; console.warn = () => {};
    try {
      const r = await w.iserv(new Glas(), KIND("kid"));
      assert.equal(r.headers.get("location"), "/?anmeldung=fehler");
      assert.ok(!setzt(r, SESSION_COOKIE) && !setzt(r, KONTO));
      assert.equal(w.fachZeilen(k.userId), vorher);
    } finally { console.warn = warn; }
  });
});

test("Sperre: eine neue Fach-Person einer gesperrten Person (gleiche iserv_uuid, anderes Fach) kommt nicht hinein, auch wenn sie erst beim Login zugeordnet wird", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    // Person P gibt es schon im Konto, nur mit Physik, und ist gesperrt
    const jetzt = new Date().toISOString();
    w.roh().prepare("INSERT INTO konto__person (id, created_at, state) VALUES ('p-alt', ?, 'gesperrt')").run(jetzt);
    w.roh().prepare("INSERT INTO konto__zuordnung (fach, user_id, person_id, rolle, stand, created_at, claims_stand) VALUES ('physik', 'phys-1', 'p-alt', 'student', ?, ?, ?)").run(jetzt, jetzt, jetzt);
    w.roh().prepare("INSERT INTO konto__identitaet (person_id, fach, user_id, aussteller, sub, iserv_uuid, updated_at) VALUES ('p-alt', 'physik', 'phys-1', 'iserv', 'sub-phys', 'uuid-neu6', ?)").run(jetzt);
    // dasselbe Kind meldet sich jetzt in diesem Fach zum ersten Mal an: der Konto-Schritt verknüpft es mit P, und P ist gesperrt
    const g = new Glas();
    const r = await w.iserv(g, { sub: "kind-neu", "iserv:uuid": "uuid-neu6", name: "Neu", preferred_username: "kind-neu" });
    assert.equal(r.headers.get("location"), "/?anmeldung=gesperrt");
    assert.equal(g.wert(SESSION_COOKIE), undefined);
    const neu = get<{ id: string }>(w.db, "SELECT id FROM users WHERE sub = 'kind-neu'")!.id;
    assert.equal(w.person(neu), "p-alt", "die Zuordnung ist entstanden");
    assert.equal(w.fachZeilen(neu), 0, "aber keine Sitzung");
  });
});

test("Sperre: ein vorhandenes Fach-Cookie der gesperrten Person gilt nicht mehr, die Fach-Zeile wird gelöscht (auch bei KONTO_SITZUNG=aus)", async () => {
  for (const env of [MIT, SITZUNG_AUS]) {
    await mitUmgebung(env, async () => {
      const w = await welt();
      const k = await kontoPersonDurchLogin(w, "kid");
      assert.equal(await w.wer(k.glas), k.userId);
      // wie ein Zugang, der vor dem Sperren entstand und nicht gelöscht wurde (andere Verbindung, Wiederherstellung)
      const cookie = sessionFuer(w.db, k.userId);
      const fremd = new Glas();
      fremd.setze(SESSION_COOKIE, cookie);
      const hash = crypto.createHash("sha256").update(cookie).digest("hex");
      assert.equal(await w.wer(fremd), k.userId, "vor dem Sperren gültig");
      sperren(w.roh(), k.person);
      assert.equal(await w.wer(fremd), null);
      assert.equal(get(w.db, "SELECT 1 AS x FROM sessions WHERE id_hash = ?", hash), undefined, "die Zeile ist gelöscht");
      assert.equal(await w.wer(k.glas), null, "auch die Sitzung der Anmeldung gilt nicht mehr");
    });
  }
});

test("Sperre: MCP-Schlüssel einer gesperrten Person gilt nicht (nur über die Zuordnung), fail-closed bei gestörter Prüfung", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const lehr = await kontoPersonDurchLogin(w, "t", { roles: ["Lehrer"] });
    const user = get<{ id: string }>(w.db, "SELECT * FROM users WHERE id = ?", lehr.userId)!;
    grantMcpRole(w.db, user as never, user as never);
    const { token } = createToken(w.db, user as never, "Test", ["lesen"]);
    assert.ok(authenticate(w.db, `Bearer ${token}`), "vorher gültig");
    sperren(w.roh(), lehr.person);
    assert.equal(authenticate(w.db, `Bearer ${token}`), null, "gesperrt: abgelehnt");
    // über die Route: 401, nicht 200
    const r = await w.app.request("/mcp", { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) });
    assert.equal(r.status, 401);
    entsperren(w.roh(), lehr.person);
    assert.ok(authenticate(w.db, `Bearer ${token}`), "entsperrt: wieder gültig");
    // Prüfung gestört (Tabelle weg, Schema war schon bekannt): kein stilles Durchlassen
    (w.db as unknown as { roh(): { exec(s: string): void } }).roh().exec("PRAGMA foreign_keys = OFF; ALTER TABLE konto__person RENAME TO konto__person_kaputt");
    assert.throws(() => authenticate(w.db, `Bearer ${token}`), (e) => e instanceof HttpError && e.status === 503);
    const r2 = await w.app.request("/mcp", { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) });
    assert.equal(r2.status, 503);
  });
});

test("MCP-Schlüssel ohne Konto-Schicht oder ohne Zuordnung: unverändert gültig", async () => {
  const w = await mitUmgebung(MIT, async () => {
    const w = await welt();
    const lehr = get<{ id: string }>(w.db, "SELECT * FROM users WHERE sub = 't'")!;
    grantMcpRole(w.db, lehr as never, lehr as never);
    const { token } = createToken(w.db, lehr as never, "Test", ["lesen"]);
    assert.ok(authenticate(w.db, `Bearer ${token}`), "Person ohne Zuordnung: nie von einer Konto-Sperre erreicht");
    return { w, token, lehr };
  });
  await mitUmgebung(OHNE, async () => assert.ok(authenticate(w.w.db, `Bearer ${w.token}`)));
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Entzug und Aufräumen

test("Entzug: Einladung zurückziehen beendet auch die Konto-Sitzung der Person; ohne Zuordnung ohne Wirkung", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const code = await w.einladung();
    const glas = new Glas();
    await w.json("POST", "/api/invitation", glas, { code, name: "Frau Muster" });
    const userId = (await (await w.json("GET", "/api/me", glas)).json() as { id: string }).id;
    const einladungId = get<{ id: string }>(w.db, "SELECT id FROM invitations WHERE user_id = ?", userId)!.id;
    // eine Zuordnung mit Konto-Sitzung (künstlich, wie nach einer Verknüpfung)
    kontoNachLogin(w.db, { userId, rolle: "teacher", sub: "inv-sub", uuid: "uuid-inv" });
    const person = w.person(userId)!;
    const mini = new Hono();
    mini.post("/", (c) => c.json({ ok: legeKontoSitzungAn(w.db, c, person, { secure: false }) }));
    await mini.request("/", { method: "POST" });
    assert.equal(w.zahl("konto__sitzung"), 1);
    assert.equal(revokeInvitations(w.db, null, [einladungId]), 1);
    assert.equal(w.zahl("konto__sitzung"), 0, "Konto-Sitzung weg");
    assert.equal(w.fachZeilen(userId), 0, "Fach-Sitzung weg");
    assert.equal(await w.wer(glas), null);
  });
});

test("Entzug: Passwort-Zurücksetzen eines lokalen Admins beendet auch seine Konto-Sitzungen", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const { userId } = await resetLocalAdmin(w.db, { login: "betrieb", password: "richtig-langes-passwort", name: "Betrieb" });
    kontoNachLogin(w.db, { userId, rolle: "teacher", sub: "adm-sub", uuid: "uuid-adm" });
    const mini = new Hono();
    mini.post("/", (c) => c.json({ ok: legeKontoSitzungAn(w.db, c, w.person(userId)!, { secure: false }) }));
    await mini.request("/", { method: "POST" });
    assert.equal(w.zahl("konto__sitzung"), 1);
    await resetLocalAdmin(w.db, { login: "betrieb", password: "ein-anderes-langes-passwort" });
    assert.equal(w.zahl("konto__sitzung"), 0);
  });
});

test("Aufräumen: abgelaufene Konto-Sitzungen weg, gültige bleiben; wirft nie; ohne Schicht nichts", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const a = await kontoPersonDurchLogin(w, "kid");
    const b = await kontoPersonDurchLogin(w, "kidb");
    assert.equal(w.zahl("konto__sitzung"), 2);
    w.roh().prepare("UPDATE konto__sitzung SET expires_at = ? WHERE person_id = ?").run(new Date(Date.now() - 1000).toISOString(), a.person);
    assert.equal(loescheAbgelaufeneKontoSitzungen(w.db), 1);
    assert.equal(w.zahl("konto__sitzung"), 1);
    assert.equal((w.roh().prepare("SELECT person_id FROM konto__sitzung").get() as { person_id: string }).person_id, b.person);
    // über den Hausputz des Fachs (cleanupExpired ruft kontoAufraeumen)
    w.roh().prepare("UPDATE konto__sitzung SET expires_at = ?").run(new Date(Date.now() - 1000).toISOString());
    const bericht = kontoAufraeumen(w.db);
    assert.equal(bericht.sitzungen, 1);
    assert.equal(w.zahl("konto__sitzung"), 0);
    // ein Fehler im Aufräumen bricht nicht ab
    (w.db as unknown as { roh(): { exec(s: string): void } }).roh().exec("PRAGMA foreign_keys = OFF; ALTER TABLE konto__sitzung RENAME TO konto__sitzung_weg");
    assert.deepEqual(kontoAufraeumen(w.db), { sitzungen: 0, bereinigt: null });
  });
  await mitUmgebung(OHNE, async () => {
    const w = await welt();
    assert.deepEqual(kontoAufraeumen(w.db), { sitzungen: 0, bereinigt: null });
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Abmelden

test("Abmelden: keine Marke, Konto-Sitzung weg, Fach-Cookie auf allen Pfaden, Fach-Cookies der anderen Fächer und Domain-Varianten gelöscht", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await kontoPersonDurchLogin(w, "kid");
    assert.ok(k.glas.wert(KONTO) && k.glas.wert(SESSION_COOKIE));
    const r = await w.json("POST", "/api/logout", k.glas, {});
    assert.equal(r.status, 200);
    assert.equal(w.zahl("konto__sitzung"), 0);
    assert.equal(w.zahl("konto__abmeldung"), 0, "nur dieser Browser: keine Marke");
    assert.equal(w.fachZeilen(k.userId), 0);
    assert.ok(loescht(r, SESSION_COOKIE) && loescht(r, KONTO));
    for (const fremd of FACH_COOKIES.filter((n) => n !== SESSION_COOKIE)) assert.ok(loescht(r, fremd), `${fremd} gelöscht`);
    const pfade = setCookies(r).filter((z) => z.startsWith(`${SESSION_COOKIE}=`) && /Max-Age=0/i.test(z)).map((z) => /Path=([^;]+)/i.exec(z)?.[1]);
    for (const p of ["/", "/api", "/auth", "/auth/iserv", "/api/auth"]) assert.ok(pfade.includes(p), `Pfad ${p}`);
    assert.equal(k.glas.wert(SESSION_COOKIE), undefined);
    assert.equal(k.glas.wert(KONTO), undefined);
    assert.equal(await w.wer(k.glas), null);
  });
});

test("Überall abmelden: die alte Fach-Zeile gilt nach dem Wiederanmelden nicht wieder; eine Zeile aus der Zeit davor ist durch die Marke ungültig", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await kontoPersonDurchLogin(w, "kid");
    // eine zweite, ältere Fach-Sitzung derselben Person (anderes Gerät)
    const altesCookie = sessionFuer(w.db, k.userId, new Date(Date.now() - 60_000).toISOString());
    const anderes = new Glas();
    anderes.setze(SESSION_COOKIE, altesCookie);
    assert.equal(await w.wer(anderes), k.userId, "vor dem Abmelden gültig");
    await w.json("POST", "/api/konto/abmelden-ueberall", k.glas, {});
    // „Überall abmelden“: das andere Gerät ist durch die Marke draußen, ohne dass der Worker seine Zeile löschen musste
    assert.equal(await w.wer(anderes), null);
    const wieder = await w.iserv(k.glas, KIND("kid"));
    assert.equal(wieder.headers.get("location"), "/");
    assert.equal(await w.wer(k.glas), k.userId, "neue Anmeldung nach der Marke gilt");
  });
});

test("Abmelden eines Code-Kindes ohne Konto-Person: nur die eigene Sitzung, andere Fach-Cookies bleiben im Glas", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const g = new Glas();
    await w.json("POST", "/api/login-code", g, { code: await w.codeFuer(w.ids.kidc) });
    const fremd = FACH_COOKIES.find((n) => n !== SESSION_COOKIE)!;
    g.setze(fremd, "fremdes-fach-cookie");
    const r = await w.json("POST", "/api/logout", g, {});
    assert.equal(r.status, 200);
    assert.equal(w.zahl("konto__abmeldung"), 0, "keine Marke für eine Person ohne Konto");
    assert.ok(!FACH_COOKIES.filter((n) => n !== SESSION_COOKIE).some((n) => loescht(r, n)), "fremde Fach-Cookies bleiben");
    assert.equal(g.wert(fremd), "fremdes-fach-cookie");
    assert.equal(w.fachZeilen(w.ids.kidc), 0);
  });
});

test("Abmelden ohne Konto-Schicht: wie bisher, nur das eigene Cookie, keine Konto-Tabellen", async () => {
  await mitUmgebung(OHNE, async () => {
    const w = await welt();
    const g = new Glas();
    await w.iserv(g, KIND("kid"));
    const id = get<{ id: string }>(w.db, "SELECT id FROM users WHERE sub = 'kid'")!.id;
    assert.equal(w.fachZeilen(id), 1);
    const r = await w.json("POST", "/api/logout", g, {});
    assert.equal(r.status, 200);
    assert.deepEqual(setCookies(r).map((z) => z.split("=")[0]), [SESSION_COOKIE]);
    assert.equal(w.fachZeilen(id), 0);
    const tabellen = (w.db as unknown as { roh(): { prepare(s: string): { all(): unknown[] } } }).roh().prepare("SELECT name FROM sqlite_master WHERE name LIKE 'konto\\_\\_%' ESCAPE '\\'").all();
    assert.equal(tabellen.length, 0);
  });
});

test("Abmelden mit KONTO_SITZUNG=aus im Fach: keine Marke (nur dieser Browser, nur dieses Fach), Fach-Cookies der anderen Fächer nicht", async () => {
  const k = await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await kontoPersonDurchLogin(w, "kid");
    return { w, k };
  });
  await mitUmgebung(SITZUNG_AUS, async () => {
    const r = await k.w.json("POST", "/api/logout", k.k.glas, {});
    assert.equal(r.status, 200);
    assert.equal(k.w.zahl("konto__abmeldung"), 0, "ohne Konto-Sitzung im Fach keine Marke: andere Geräte und Fächer bleiben angemeldet");
    assert.ok(!FACH_COOKIES.filter((n) => n !== SESSION_COOKIE).some((n) => loescht(r, n)));
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Zwei Personen nacheinander auf einem Browser (Cookie-Glas): nie die Daten der anderen

/** Alle Anmeldeformen der App, jede meldet im Browser `g` eine Person an und liefert deren users.id; `ausserdem` sagt, ob die Form eine Konto-Sitzung ausstellt */
function anmeldeformen(w: Awaited<ReturnType<typeof welt>>, adminId: string) {
  return [
    { name: "Anmeldecode", konto: false, anmelden: async (g: Glas) => { assert.equal((await w.json("POST", "/api/login-code", g, { code: await w.codeFuer(w.ids.kidc) })).status, 200); return w.ids.kidc; } },
    { name: "Einladung", konto: false, anmelden: async (g: Glas) => { assert.equal((await w.json("POST", "/api/invitation", g, { code: await w.einladung(), name: "Frau Neu" })).status, 200); return (await (await w.json("GET", "/api/me", g)).json() as { id: string }).id; } },
    { name: "lokaler Admin", konto: false, anmelden: async (g: Glas) => { assert.equal((await w.json("POST", "/api/admin-login", g, { login: "betrieb", password: "richtig-langes-passwort" })).status, 200); return adminId; } },
    { name: "Demo", konto: false, anmelden: async (g: Glas) => { assert.equal((await w.json("POST", "/api/demo-login", g, { role: "student" })).status, 200); return DEMO_STUDENT_ID; } },
    { name: "IServ (andere Person)", konto: true, anmelden: async (g: Glas) => { await w.iserv(g, KIND("kidb")); return get<{ id: string }>(w.db, "SELECT id FROM users WHERE sub = 'kidb'")!.id; } },
    { name: "Anbieter aus der Verwaltung", konto: false, anmelden: async (g: Glas) => w.verwaltungsAnbieter(g, "kvw") },
  ];
}

test("Zwei Personen nacheinander: IServ-Kind, dann Anmeldecode, Einladung, lokaler Admin, Demo, IServ und Anbieter aus der Verwaltung; jede Anmeldeform beendet die Konto-Sitzung der Vorperson", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt({ demo: true });
    const { userId: adminId } = await resetLocalAdmin(w.db, { login: "betrieb", password: "richtig-langes-passwort", name: "Betrieb" });
    const a = get<{ id: string }>(w.db, "SELECT id FROM users WHERE sub = 'kid'")!.id;

    const formen = anmeldeformen(w, adminId);
    assert.deepEqual(formen.map((f) => f.name), ["Anmeldecode", "Einladung", "lokaler Admin", "Demo", "IServ (andere Person)", "Anbieter aus der Verwaltung"], "alle Anmeldeformen der Abnahme");
    for (const form of formen) {
      const g = new Glas();
      assert.equal((await w.iserv(g, KIND("kid"))).headers.get("location"), "/");
      assert.equal(await w.wer(g), a, `${form.name}: Person A angemeldet`);
      const altKonto = g.wert(KONTO)!;
      const altFach = g.wert(SESSION_COOKIE)!;
      assert.ok(altKonto && altFach);
      const kontoVorher = w.zahl("konto__sitzung");
      const b = await form.anmelden(g);
      assert.notEqual(b, a);
      assert.equal(await w.wer(g), b, `${form.name}: im Browser ist jetzt B, nie A`);
      // die Konto-Sitzung von A ist serverseitig weg (nicht nur das Cookie), auch ein zurückgespieltes Cookie führt nicht zu A
      const replay = new Glas();
      replay.setze(KONTO, altKonto);
      assert.equal(await w.wer(replay), null, `${form.name}: Konto-Sitzung von A ist nicht mehr gültig`);
      const replay2 = new Glas();
      replay2.setze(SESSION_COOKIE, altFach);
      assert.equal(await w.wer(replay2), null, `${form.name}: Fach-Sitzung von A ist beendet`);
      assert.equal(w.zahl("konto__sitzung"), kontoVorher - 1 + (form.konto ? 1 : 0), `${form.name}: nur die IServ-Anmeldung stellt eine neue Konto-Sitzung aus`);
      assert.equal(g.wert(KONTO) !== undefined && g.wert(KONTO) !== altKonto, form.konto, `${form.name}: Konto-Cookie im Browser`);
    }
  });
});

test("Ein altes Fach-Cookie wird nie zur Konto-Sitzung hochgestuft (Code, Einladung, lokaler Admin, Demo, Umgebungs-IServ, Verwaltungs-Anbieter)", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt({ demo: true });
    const { userId: adminId } = await resetLocalAdmin(w.db, { login: "betrieb", password: "richtig-langes-passwort", name: "Betrieb" });
    const k = await kontoPersonDurchLogin(w, "kid");
    // Zustand „vor dem Konto“: nur ein Fach-Cookie von A, die Konto-Sitzung von A gibt es nicht mehr (andere Verbindung, Ablauf, Rückbau)
    (w.db as unknown as { roh(): { exec(s: string): void } }).roh().exec("DELETE FROM konto__sitzung");
    const alt = (() => { const g = new Glas(); g.setze(SESSION_COOKIE, sessionFuer(w.db, k.userId)); return g; })();
    // 1. Benutzen des alten Cookies ist wie heute, stellt aber nie eine Konto-Sitzung aus
    const r = await w.json("GET", "/api/me", alt);
    assert.equal(r.status, 200);
    assert.equal(((await r.json()) as { id: string }).id, k.userId);
    assert.equal(setCookies(r).length, 0, "kein neues Cookie, auch kein Konto-Cookie");
    assert.equal(w.zahl("konto__sitzung"), 0, "keine Konto-Sitzung aus dem Fach-Cookie entstanden");
    assert.equal(alt.wert(KONTO), undefined);
    // 2. Jede Anmeldeform danach: der Browser bekommt nur dann ein Konto-Cookie, wenn es der Umgebungs-IServ ist, und das gehört der neuen Person
    const formen = anmeldeformen(w, adminId);
    for (const form of formen) {
      const g = alt.kopie();
      g.setze(SESSION_COOKIE, sessionFuer(w.db, k.userId));
      (w.db as unknown as { roh(): { exec(s: string): void } }).roh().exec("DELETE FROM konto__sitzung");
      const b = await form.anmelden(g);
      assert.equal(await w.wer(g), b, `${form.name}: die neue Person`);
      const zeilen = (w.roh().prepare("SELECT person_id FROM konto__sitzung").all() as { person_id: string }[]).map((z) => z.person_id);
      if (form.konto) {
        assert.equal(zeilen.length, 1, `${form.name}: eine Konto-Sitzung`);
        assert.equal(zeilen[0], w.person(b), `${form.name}: sie gehört der angemeldeten Person, nicht A`);
        assert.notEqual(zeilen[0], k.person);
      } else {
        assert.equal(zeilen.length, 0, `${form.name}: keine Konto-Sitzung`);
        assert.equal(g.wert(KONTO), undefined, `${form.name}: kein Konto-Cookie`);
      }
      // das alte Fach-Cookie von A führt nirgends mehr zu A
      const nochmal = new Glas();
      nochmal.setze(SESSION_COOKIE, alt.wert(SESSION_COOKIE)!);
      assert.notEqual(await w.wer(nochmal), b);
    }
  });
});

test("Cookie-Wächter in der App: bei doppeltem Fach-Cookie gilt die Anfrage als abgemeldet, Anmeldungen brechen ab (Code unverbraucht), die Antwort löscht die Cookies", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt({ demo: true });
    const k = await kontoPersonDurchLogin(w, "kid");
    const gueltig = k.glas.wert(SESSION_COOKIE)!;
    const doppelt = `${SESSION_COOKIE}=${gueltig}; ${SESSION_COOKIE}=untergeschoben`;
    const mit = (pfad: string, method = "GET", body?: unknown, cookie = doppelt) =>
      w.app.request(pfad, { method, headers: { "Content-Type": "application/json", Origin: config.publicUrl, "X-Forwarded-For": "10.0.0.1", Cookie: cookie }, body: body === undefined ? undefined : JSON.stringify(body) });
    // lesen: das gültige Cookie darf nicht zählen
    const me = await mit("/api/me");
    assert.equal(me.status, 401);
    assert.ok(loescht(me, SESSION_COOKIE), "die Antwort löscht das Fach-Cookie");
    assert.equal((await mit("/api/me", "GET", undefined, `${SESSION_COOKIE}=${gueltig}`)).status, 200, "dasselbe Cookie einzeln gilt");
    // Code-Login: 409, der Code bleibt unverbraucht
    const code = await w.codeFuer(w.ids.kidc);
    const lc = await mit("/api/login-code", "POST", { code });
    assert.equal(lc.status, 409);
    assert.equal(((await lc.json()) as { error: string }).error, COOKIE_DUPLIKAT_HINWEIS);
    assert.ok(!setzt(lc, SESSION_COOKIE) && !setzt(lc, KONTO), "keine Anmeldung");
    assert.equal(w.fachZeilen(w.ids.kidc), 0);
    const spaeter = await w.json("POST", "/api/login-code", new Glas(), { code });
    assert.equal(spaeter.status, 200, "der Code war nicht verbraucht");
    // Demo-Login
    const dl = await mit("/api/demo-login", "POST", { role: "student" });
    assert.equal(dl.status, 409);
    assert.ok(!setzt(dl, SESSION_COOKIE));
    // Abmelden bei Duplikat fasst die Fach-Zeile nicht an (das Duplikat gilt als abgemeldet, die gültige Zeile bleibt für den Besitzer)
    const vorher = w.fachZeilen(k.userId);
    await mit("/api/logout", "POST");
    assert.equal(w.fachZeilen(k.userId), vorher);
    // IServ-Rückkehr mit Duplikat: Weiterleitung mit ?anmeldung=cookie-doppelt, keine Sitzung
    w.mock.user = { groups: g5a, ...KIND("kid") };
    const start = await w.app.request("/auth/iserv/login");
    const flow = start.headers.getSetCookie().map((z) => z.split(";")[0]).join("; ");
    const atProvider = await fetch(start.headers.get("location")!, { redirect: "manual" });
    const back = new URL(atProvider.headers.get("location")!);
    const cb = await w.app.request(back.pathname + back.search, { headers: { Cookie: `${flow}; ${doppelt}` } });
    assert.equal(cb.headers.get("location"), "/?anmeldung=cookie-doppelt");
    assert.ok(!setzt(cb, SESSION_COOKIE) && !setzt(cb, KONTO));
    assert.match(LOGIN_MESSAGES["cookie-doppelt"], /nur die Cookies dieser Seite/);
    assert.doesNotMatch(LOGIN_MESSAGES["cookie-doppelt"], /—| – /);
    // doppeltes Konto-Cookie (ohne Secure kann mer_session doppelt ankommen): gilt ebenfalls als Duplikat und wird gelöscht
    const doppeltKonto = `${KONTO}=${k.glas.wert(KONTO)}; ${KONTO}=fremd`;
    const lk = await mit("/api/login-code", "POST", { code: await w.codeFuer(w.ids.kidc) }, doppeltKonto);
    assert.equal(lk.status, 409);
    assert.ok(loescht(lk, KONTO));
  });
});

test("Cookie-Wächter in der App: ohne KONTO_SITZUNG=an oder ohne Schicht gilt er nicht (doppeltes Cookie wie heute, kein 409)", async () => {
  for (const env of [SITZUNG_AUS, OHNE]) {
    await mitUmgebung(env, async () => {
      const w = await welt();
      const doppelt = `${SESSION_COOKIE}=a; ${SESSION_COOKIE}=b`;
      const r = await w.app.request("/api/login-code", {
        method: "POST", headers: { "Content-Type": "application/json", Origin: config.publicUrl, "X-Forwarded-For": "10.0.0.1", Cookie: doppelt },
        body: JSON.stringify({ code: await w.codeFuer(w.ids.kidc) }),
      });
      assert.equal(r.status, 200, "die Anmeldung läuft, der Wächter ist aus");
      assert.ok(setzt(r, SESSION_COOKIE));
    });
  }
});

test("Zwei Personen nacheinander, umgekehrt: erst eine Code-Anmeldung, dann der IServ-Login einer anderen Person; das Code-Cookie führt nie zu den Daten der IServ-Person und umgekehrt", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const g = new Glas();
    await w.json("POST", "/api/login-code", g, { code: await w.codeFuer(w.ids.kidc) });
    const codeCookie = g.wert(SESSION_COOKIE)!;
    assert.equal(await w.wer(g), w.ids.kidc);
    await w.iserv(g, KIND("kid"));
    const a = get<{ id: string }>(w.db, "SELECT id FROM users WHERE sub = 'kid'")!.id;
    assert.equal(await w.wer(g), a);
    assert.equal(w.fachZeilen(w.ids.kidc), 0, "die Code-Zeile ist gelöscht");
    const alt = new Glas();
    alt.setze(SESSION_COOKIE, codeCookie);
    assert.equal(await w.wer(alt), null);
  });
});

test("Tabelle 1a im Betrieb: ein älteres Fach-Cookie ohne Konto-Person verliert gegen die Konto-Sitzung einer anderen Person (Weg 2), ein jüngeres gewinnt", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await kontoPersonDurchLogin(w, "kid");
    // nur das Konto-Cookie von A, ohne Fach-Cookie
    const nurKonto = new Glas();
    nurKonto.setze(KONTO, k.glas.wert(KONTO)!);
    // das Code-Cookie des Kindes C ist älter als die Konto-Sitzung von A
    const alt = sessionFuer(w.db, w.ids.kidc, new Date(Date.now() - 3_600_000).toISOString());
    nurKonto.setze(SESSION_COOKIE, alt);
    assert.equal(await w.wer(nurKonto), k.userId, "A, nie das Kind mit dem alten Code-Cookie");
    assert.equal(w.fachZeilen(w.ids.kidc), 0, "das ältere Fach-Cookie wurde gelöscht");
    assert.notEqual(nurKonto.wert(SESSION_COOKIE), alt, "und durch die Fach-Sitzung von A ersetzt (Weg 2)");
    // jünger als die Konto-Sitzung: das Fach-Cookie gilt (z. B. Code-Anmeldung danach)
    const g2 = new Glas();
    g2.setze(KONTO, k.glas.wert(KONTO)!);
    g2.setze(SESSION_COOKIE, sessionFuer(w.db, w.ids.kidc, new Date(Date.now() + 60_000).toISOString()));
    assert.equal(await w.wer(g2), w.ids.kidc);
  });
});

test("Deckel im Betrieb: eine alte gleitende Fach-Sitzung ohne Zuordnung endet 30 Tage nach dem Stichtag (Zeile und Cookie weg); eine Konto-Sitzung im selben Browser greift weiter", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const tag = 86_400_000;
    // Stichtag (beim Start mit KONTO_SITZUNG=an geschrieben) 40 Tage zurück, die Fach-Sitzung von kidb (IServ-Kennung, keine Zuordnung) davor
    const fach = kontoFach(w.db);
    const geaendert = w.roh().prepare("UPDATE konto__meta SET value = ? WHERE key = ?") as unknown as { run(...p: unknown[]): { changes: number | bigint } };
    assert.equal(Number(geaendert.run(new Date(Date.now() - 40 * tag).toISOString(), `einschaltstichtag:${fach}`).changes), 1, "Stichtag beim Start geschrieben");
    assert.equal(w.person(w.ids.kidb), null, "kidb ohne Zuordnung");
    const glas = new Glas();
    glas.setze(SESSION_COOKIE, sessionFuer(w.db, w.ids.kidb, new Date(Date.now() - 60 * tag).toISOString()));
    const r = await w.json("GET", "/api/me", glas);
    assert.equal(r.status, 401, "gilt als abgemeldet");
    assert.ok(loescht(r, SESSION_COOKIE), "das Fach-Cookie wird gelöscht");
    assert.equal(w.fachZeilen(w.ids.kidb), 0, "die Fach-Zeile ist gelöscht");
    assert.equal(glas.wert(SESSION_COOKIE), undefined);
    // eine Fach-Sitzung nach dem Stichtag bleibt (der Deckel trifft nur ältere)
    const neu = new Glas();
    neu.setze(SESSION_COOKIE, sessionFuer(w.db, w.ids.kidb, new Date(Date.now() - 10 * tag).toISOString()));
    assert.equal(await w.wer(neu), w.ids.kidb);
    // derselbe Browser mit Konto-Sitzung einer Person mit Zuordnung: nach dem Deckel greift die Konto-Sitzung (Fach-Sitzung neu ausgestellt)
    const k = await kontoPersonDurchLogin(w, "kid");
    const beide = new Glas();
    beide.setze(KONTO, k.glas.wert(KONTO)!);
    beide.setze(SESSION_COOKIE, sessionFuer(w.db, w.ids.kidb, new Date(Date.now() - 60 * tag).toISOString()));
    assert.equal(await w.wer(beide), k.userId, "die Konto-Sitzung greift");
    assert.equal(w.fachZeilen(w.ids.kidb), 1, "die alte Fach-Zeile ist weg, nur die junge von oben bleibt");
    assert.ok(beide.wert(SESSION_COOKIE), "neue Fach-Sitzung der Konto-Person");
  });
});

test("Deckel: mit KONTO_SITZUNG=aus im Fach oder ohne Schicht wirkt er nicht (alte Fach-Sitzung bleibt)", async () => {
  for (const env of [SITZUNG_AUS, OHNE]) {
    await mitUmgebung(env, async () => {
      const w = await welt();
      const tag = 86_400_000;
      const glas = new Glas();
      glas.setze(SESSION_COOKIE, sessionFuer(w.db, w.ids.kidb, new Date(Date.now() - 400 * tag).toISOString()));
      assert.equal(await w.wer(glas), w.ids.kidb, JSON.stringify(env));
    });
  }
});

test("Code-Kind mit Konto-Person (Paket 15, Nr. 6): ein alter Code je Fach stellt zusätzlich eine feste Code-Sitzung des Kontos aus", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    // Kind kidc hat im Konto eine Person (IServ-Login früher), meldet sich jetzt mit einem alten Code dieses Fachs an
    await w.iserv(new Glas(), KIND("kidc"));
    const g = new Glas();
    const r = await w.json("POST", "/api/login-code", g, { code: await w.codeFuer(w.ids.kidc) });
    assert.deepEqual(await r.json(), { ok: true, faecher: [kontoFach(w.db as never)], hier: true }, "Fächer mit Zuordnung als Kind");
    assert.ok(g.wert(KONTO), "der alte Code gibt jetzt auch eine Konto-Sitzung");
    assert.equal(w.zahl("konto__sitzung"), 2, "die der früheren IServ-Anmeldung (anderer Browser) und die neue Code-Sitzung");
    const neu = w.roh().prepare("SELECT sliding, per_code, code_id, uuid, expires_at, created_at FROM konto__sitzung WHERE per_code = 1").get() as Record<string, unknown>;
    assert.equal(neu.sliding, 0, "fest");
    assert.equal(neu.code_id, null, "alter Fach-Code: kein Code der Konto-Person");
    assert.equal(neu.uuid, null, "nie Plattform-Admin über eine Code-Sitzung");
    assert.ok(Date.parse(String(neu.expires_at)) - Date.parse(String(neu.created_at)) <= 12 * 3600_000 + 1000, "höchstens 12 Stunden");
    assert.equal(await w.wer(g), w.ids.kidc);
  });
});

test("Code-Kind ohne Konto-Person: der alte Code bleibt wie bisher nur im Fach, keine Konto-Sitzung", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const g = new Glas();
    const r = await w.json("POST", "/api/login-code", g, { code: await w.codeFuer(w.ids.kidc) });
    assert.deepEqual(await r.json(), { ok: true });
    assert.equal(g.wert(KONTO), undefined);
    assert.equal(w.zahl("konto__sitzung"), 0);
    assert.equal(await w.wer(g), w.ids.kidc);
  });
});
