// Abmelden nach Inaktivität, der Haken und „Abmelden“ an den echten Routen der App (Paket 19), mit dem echten openDatabase: Wahl des Geräts über den Umweg
// beim Anbieter und bei Anmeldecodes, Aktivitätsroute (Rechte, Herkunft, JSON), Hinweis in /api/me und /api/konto/me, keine stille Wiederanmeldung,
// zweites Gerät, Merkmal für die neue Anmeldung, Schalter aus und Einzel-Container. Die Zeit vergeht, indem die Zeitpunkte in der Datenbank zurückwandern.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/konto-leerlauf.test.ts   (in einer App; läuft in allen vieren)

import { ALLE_MIT_EIGENEM } from "./eigenes-fach.ts";
import { test, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { get, nowIso, openDatabase, run, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import { resetOidcCache } from "../../oidc.ts";
import { resetLoginCodeThrottle } from "../../login-codes.ts";
import { LEERLAUF_TEXT } from "../../konto/routen.ts";
import { kontoCookieName } from "../../konto/schalter.ts";
import type { AktivitaetStand, KontoMe } from "../../../src/shared/konto-types.ts";
import { startMockOidc, type MockOidc } from "./mock-oidc.ts";

const options: ProvisioningOptions = { teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s" };
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [{ id: "a", title: "Übung a", coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } }] }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));
const MIT = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", FAECHER: ALLE_MIT_EIGENEM, KONTO_LEERLAUF_MINUTEN: "45", OIDC_NACH_ABMELDEN: "login" };
const KONTO = kontoCookieName(false);

const mocks: MockOidc[] = [];
after(async () => { for (const m of mocks) await m.close(); });
beforeEach(() => { resetLoginCodeThrottle(); resetOidcCache(); });

async function mitUmgebung<T>(env: Record<string, string | undefined>, f: () => Promise<T>): Promise<T> {
  const alt: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) { alt[k] = process.env[k]; if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  try { return await f(); } finally { for (const k of Object.keys(alt)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
}

const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };

async function welt() {
  const mock = await startMockOidc();
  mocks.push(mock);
  const db: Db = openDatabase(":memory:");
  const cfg = {
    ...config, demoMode: false, demoModeExplicit: false, logRequests: false,
    sso: { ...config.sso, enabled: true, iservUrl: undefined, issuer: mock.issuer, clientId: mock.clientId, clientSecret: mock.clientSecret, label: "Mit IServ anmelden", redirectUri: `${config.publicUrl}/auth/iserv/callback` },
  };
  const app = createApp({ db, config: cfg, secret: "geheim", catalog });
  const t = provisionUser(db, { sub: "t", name: "Lena Lehrer", preferred_username: "t", roles: ["Lehrer"], groups: g5a }, options).user.id;
  const kidc = provisionUser(db, { sub: "kidc", name: "Ben Code", preferred_username: "kidc", groups: g5a }, options).user.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE name = ?", t, "Klasse 5a");
  const klasse = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", "Klasse 5a")!.id;
  const roh = (db as unknown as { roh(): { prepare(s: string): { all(...p: unknown[]): Record<string, unknown>[]; run(...p: unknown[]): unknown } } }).roh();

  class Browser {
    cookies = new Map<string, string>();
    nimm(r: Response) {
      for (const z of r.headers.getSetCookie()) {
        const [paar, ...rest] = z.split(";");
        if (rest.some((x) => /^\s*domain=/i.test(x)) || (/^(mm|ae|nutrotto|mu)_session=/.test(z) && !rest.some((x) => /^\s*path=\/\s*$/i.test(x)))) continue;
        const name = paar!.slice(0, paar!.indexOf("=")), wert = paar!.slice(paar!.indexOf("=") + 1);
        if (!wert || rest.some((x) => /max-age=0\b/i.test(x))) this.cookies.delete(name); else this.cookies.set(name, wert);
      }
      return r;
    }
    kopf = () => [...this.cookies].map(([n, w]) => `${n}=${w}`).join("; ");
    async ruf(method: string, pfad: string, body?: unknown, kopf: Record<string, string> = {}) {
      return this.nimm(await app.request(pfad, { method, headers: { "Content-Type": "application/json", Origin: config.publicUrl, "X-Forwarded-For": "10.0.0.1", Cookie: this.kopf(), ...kopf }, body: body === undefined ? undefined : JSON.stringify(body) }));
    }
    /** IServ-Anmeldung; liefert die Adresse beim Anbieter */
    async iserv(sub: string, zusatz = ""): Promise<URL> {
      mock.user = { sub, "iserv:uuid": `uuid-${sub}`, name: `Kind ${sub}`, preferred_username: sub, groups: g5a };
      const start = this.nimm(await app.request(`/auth/iserv/login${zusatz}`, { headers: { Cookie: this.kopf() } }));
      assert.equal(start.status, 302);
      const ziel = new URL(start.headers.get("location")!);
      const back = new URL((await fetch(ziel, { redirect: "manual" })).headers.get("location")!);
      const fertig = this.nimm(await app.request(back.pathname + back.search, { headers: { Cookie: this.kopf() } }));
      assert.equal(fertig.headers.get("location"), "/", "angemeldet");
      return ziel;
    }
    wer = async () => { const r = await this.ruf("GET", "/api/me"); return r.status === 200 ? ((await r.json()) as { name: string }).name : null; };
    aktiv = async (body?: unknown) => (await (await this.ruf(body ? "POST" : "GET", "/api/konto/aktivitaet", body)).json()) as Extract<AktivitaetStand, { an: true }>;
  }
  const lehrer = new Browser();
  const id = crypto.randomBytes(32).toString("base64url");
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), t, nowIso(), "2999-01-01T00:00:00.000Z", nowIso());
  lehrer.cookies.set(SESSION_COOKIE, id);
  const codeFuer = async (kind: string, bis?: string) => {
    const r = await lehrer.ruf("POST", `/api/login-codes/classes/${klasse}`, { studentIds: [kind], ...(bis ? { until: bis } : {}) });
    assert.equal(r.status, 201, await r.clone().text());
    return ((await r.json()) as { codes: { code: string }[] }).codes[0]!.code;
  };
  /** Zeit vergeht: alle Zeitpunkte der letzten Eingabe wandern zurück */
  const vergeht = (minuten: number) => {
    for (const tabelle of ["konto__sitzung", "konto__fach_sitzung"]) {
      for (const z of roh.prepare(`SELECT id_hash, aktiv_am FROM ${tabelle} WHERE aktiv_am IS NOT NULL`).all()) {
        roh.prepare(`UPDATE ${tabelle} SET aktiv_am = ? WHERE id_hash = ?`).run(new Date(Date.parse(z.aktiv_am as string) - minuten * 60_000).toISOString(), z.id_hash);
      }
    }
  };
  const zahl = (tabelle: string) => roh.prepare(`SELECT count(*) AS n FROM ${tabelle}`).all()[0]!.n;
  return { db, roh, app, kidc, neu: () => new Browser(), lehrer, codeFuer, vergeht, zahl };
}

test("IServ ohne Haken: nach 45 Minuten abgemeldet trotz Abfragen, Hinweis, keine stille Anmeldung, neue Anmeldung mit Merkmal", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const b = w.neu();
    assert.equal((await b.iserv("kid")).searchParams.get("prompt"), null);
    const konfig = (await (await b.ruf("GET", "/api/config")).json()) as { leerlaufMinuten?: number };
    assert.equal(konfig.leerlaufMinuten, 45);
    w.vergeht(30);
    assert.equal(await b.wer(), "Kind kid");
    const rest = await b.aktiv();
    assert.ok(rest.restSekunden! <= 15 * 60 && rest.restSekunden! > 14 * 60, String(rest.restSekunden));
    assert.equal((await b.aktiv({ eingabe: true })).restSekunden, 45 * 60);
    w.vergeht(46);
    const me = await b.ruf("GET", "/api/me");
    assert.equal(me.status, 401);
    assert.deepEqual(await me.json(), { error: LEERLAUF_TEXT, code: "leerlauf" });
    assert.equal(b.cookies.has(SESSION_COOKIE) || b.cookies.has(KONTO), false);
    assert.equal(w.zahl("konto__abmeldung"), 0);
    const konto = (await (await b.ruf("GET", "/api/konto/me")).json()) as KontoMe;
    assert.deepEqual([konto.angemeldet, konto.abgelaufen, konto.leerlaufMinuten], [false, true, 45]);
    const still = await b.ruf("POST", "/auth/iserv/stille-anmeldung", {});
    assert.equal(still.status, 409, "keine stille Wiederanmeldung");
    assert.equal((await b.iserv("kid")).searchParams.get("prompt"), "login", "wie nach dem Abmelden von Hand");
    assert.equal(await b.wer(), "Kind kid");
    assert.equal(((await (await b.ruf("GET", "/api/konto/me")).json()) as KontoMe).abgelaufen, undefined, "Hinweis erledigt");
  });
});

test("Haken und installierte App überstehen den Umweg über IServ; Unbekanntes gilt als Browser ohne Haken; nichts davon geht an den Anbieter", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    for (const [zusatz, geraet] of [["?geraet=bleiben", "bleiben"], ["?geraet=app", "app"], ["?geraet=immer", null], ["", null]] as const) {
      const b = w.neu();
      const ziel = await b.iserv("kid", zusatz);
      assert.ok(!ziel.href.includes("geraet") && !ziel.href.includes("bleiben"), ziel.href);
      const s = await b.aktiv();
      assert.deepEqual([s.geraet, s.restSekunden === null], [geraet, geraet !== null], zusatz);
      w.vergeht(60);
      assert.equal(await b.wer(), geraet ? "Kind kid" : null, zusatz);
    }
  });
});

test("Anmeldecode: ohne Haken dieselbe Frist, mit Haken oder App nicht; ein Dauercode bleibt mit Haken über 12 Stunden hinaus angemeldet", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const stunden = (b: { cookies: Map<string, string> }) => (Date.parse(get<{ expires_at: string }>(w.db, "SELECT expires_at FROM sessions WHERE id_hash = ?", crypto.createHash("sha256").update(b.cookies.get(SESSION_COOKIE)!).digest("hex"))!.expires_at) - Date.now()) / 3_600_000;
    const ohne = w.neu(), mit = w.neu();
    // vorher ausstellen: Auch die Lehrkraft in diesem Test hat eine Frist
    const bis = new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10);
    const dauer = await w.codeFuer(w.kidc, bis);
    assert.equal((await ohne.ruf("POST", "/api/login-code", { code: await w.codeFuer(w.kidc) })).status, 200);
    assert.equal((await mit.ruf("POST", "/api/login-code", { code: await w.codeFuer(w.kidc), geraet: "bleiben" })).status, 200);
    assert.ok(stunden(mit) <= 12, "ein Tagescode bleibt bei 12 Stunden");
    w.vergeht(46);
    assert.equal(await ohne.wer(), null);
    assert.equal(await mit.wer(), "Ben Code");
    for (const [geraet, h] of [["app", 30 * 24], [undefined, 12]] as const) {
      const b = w.neu();
      assert.equal((await b.ruf("POST", "/api/login-code", { code: dauer, geraet })).status, 200);
      assert.ok(Math.abs(stunden(b) - h) < 0.1, `${geraet}: ${stunden(b)}`);
    }
  });
});

test("Aktivitätsroute: nur JSON, nur von der eigenen Adresse, ohne Anmeldung 200 ohne Wirkung; ein fremder Browser verlängert nichts", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const b = w.neu();
    await b.iserv("kid");
    w.vergeht(20);
    const stand = () => w.roh.prepare("SELECT aktiv_am FROM konto__sitzung").all()[0]!.aktiv_am;
    const vorher = stand();
    assert.equal((await b.ruf("POST", "/api/konto/aktivitaet", { eingabe: true }, { Origin: "https://boese.example" })).status, 403);
    const formular = await w.app.request("/api/konto/aktivitaet", { method: "POST", headers: { Origin: config.publicUrl, "Content-Type": "text/plain", Cookie: b.kopf() }, body: "{\"eingabe\":true}" });
    assert.equal(formular.status, 415);
    const fremd = await w.neu().aktiv({ eingabe: true, app: true });
    assert.deepEqual([fremd.angemeldet, fremd.restSekunden], [false, null]);
    await b.aktiv({});
    await b.aktiv({ eingabe: "ja" });
    assert.equal(stand(), vorher, "nur eingabe: true zählt");
    await b.aktiv({ eingabe: true });
    assert.notEqual(stand(), vorher);
  });
});

test("Abmelden lässt das zweite Gerät angemeldet, „Überall abmelden“ nicht", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const schule = w.neu(), tablet = w.neu();
    await schule.iserv("kid");
    await tablet.iserv("kid", "?geraet=app");
    assert.equal((await schule.ruf("POST", "/api/logout", {})).status, 200);
    assert.equal(await schule.wer(), null);
    assert.equal(((await (await schule.ruf("GET", "/api/konto/me")).json()) as KontoMe).abgelaufen, undefined, "von Hand abgemeldet: kein Hinweis auf Inaktivität");
    assert.equal(await tablet.wer(), "Kind kid");
    assert.equal(w.zahl("konto__abmeldung"), 0);
    await schule.iserv("kid");
    assert.equal((await schule.ruf("POST", "/api/konto/abmelden-ueberall", {})).status, 200);
    assert.equal(await tablet.wer(), null);
    assert.equal(w.zahl("konto__abmeldung"), 1);
  });
});

test("Schalter aus und Einzel-Container: kein Ende, kein Feld, der Haken ohne Wirkung", async () => {
  const einzeln = { ...MIT, KONTO_SCHICHT: undefined, KONTO_SITZUNG: undefined };
  for (const env of [{ ...MIT, KONTO_LEERLAUF_MINUTEN: undefined }, { ...MIT, KONTO_SITZUNG: "aus" }, einzeln]) {
    await mitUmgebung(env, async () => {
      const w = await welt();
      const b = w.neu();
      await b.iserv("kid", "?geraet=bleiben");
      assert.deepEqual(await b.aktiv({ eingabe: true, app: true }), { an: false });
      assert.deepEqual(await b.aktiv(), { an: false });
      assert.equal("leerlaufMinuten" in ((await (await b.ruf("GET", "/api/config")).json()) as object), false);
      assert.equal("leerlaufMinuten" in ((await (await b.ruf("GET", "/api/konto/me")).json()) as object), false);
      if (env !== einzeln) w.vergeht(600);
      assert.equal(await b.wer(), "Kind kid");
      await b.ruf("POST", "/api/logout", {});
      assert.deepEqual(await (await b.ruf("GET", "/api/me")).json().then((x) => (x as { code?: string }).code), undefined);
    });
  }
});
