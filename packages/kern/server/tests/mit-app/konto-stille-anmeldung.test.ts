// Stille Anmeldung („Fach öffnen“, Plan 2.4, Paket 7a) im echten Anmeldeweg der App (oidc.ts → konto/stille-anmeldung.ts) gegen den Testanbieter,
// mit dem echten openDatabase der App und dem echten Client-Aufruf starteStilleAnmeldung (fetch auf die App umgeleitet):
//   - der Weg: Konto-Sitzung ohne Zuordnung, Klick, prompt=none, Rückkehr, Fach-Sitzung derselben Person, Konto-Sitzung unberührt
//   - kein 415, keine Weiterleitung (die CSP form-action 'self' bliebe unverletzt), fremde Seite 403, Formular 415
//   - login_required: zurück zur Anmeldeseite mit Hinweis, kein Fach-Cookie, keine Schleife (Schleifenbremse), der normale Weg danach frei
//   - fremde Person im IServ-Browser: nichts wird verknüpft, die Person aus den Claims meldet sich normal an
//   - Personenwechsel zwischen Start und Rückkehr: keine Fach-Sitzung für die erste Person, die zweite bleibt angemeldet
//   - Rücksprung nie in ein anderes Fach oder auf einen freien Pfad
//   - ohne Schalter: verhaltensgleich (kein stiller Weg)
//   npx tsx --test ../../packages/kern/server/tests/mit-app/konto-stille-anmeldung.test.ts   (in einer App; läuft in allen vieren)

import { ALLE_MIT_EIGENEM } from "./eigenes-fach.ts";
import { test, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config } from "@app/server/config.ts";
import { all, get, openDatabase } from "@app/server/db.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import { resetOidcCache } from "../../oidc.ts";
import { kontoFach } from "../../konto/db.ts";
import { STILLE_ROUTE } from "../../konto/stille-anmeldung.ts";
import { kontoCookieName } from "../../konto/schalter.ts";
import { STILLE_ANMELDUNG_PFAD, starteStilleAnmeldung } from "../../../src/api-basis.ts";
import { LOGIN_MESSAGES } from "../../../src/ui/loginNotice.ts";
import { startMockOidc, type MockOidc } from "./mock-oidc.ts";

const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [{ id: "a", title: "Übung a", coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } }] }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));

const FAECHER = ALLE_MIT_EIGENEM;
const MIT = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", FAECHER };
const SITZUNG_AUS = { ...MIT, KONTO_SITZUNG: "aus" };
const OHNE = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: undefined, KONTO_SITZUNG: undefined, FAECHER };
const KONTO = kontoCookieName(false); // die Tests laufen ohne https: mer_session
const ALT = "2020-01-01T00:00:00.000Z";

const mocks: MockOidc[] = [];
after(async () => { for (const m of mocks) await m.close(); });
beforeEach(() => resetOidcCache());

async function mitUmgebung<T>(env: Record<string, string | undefined>, f: () => Promise<T>): Promise<T> {
  const alt: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) { alt[k] = process.env[k]; if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  try { return await f(); } finally { for (const k of Object.keys(alt)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
}

/** Ein Browser mit Pfaden (Max-Age=0 löscht genau den Eintrag mit Name und Pfad) */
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
      if (weg) this.eintraege.delete(`${name} ${pfad}`); else this.eintraege.set(`${name} ${pfad}`, { name, wert, pfad });
    }
    return r;
  }
  kopf(pfad = "/api/me"): string {
    return [...this.eintraege.values()].filter((e) => pfad.startsWith(e.pfad === "/" ? "/" : e.pfad)).map((e) => `${e.name}=${e.wert}`).join("; ");
  }
  wert(name: string): string | undefined { return [...this.eintraege.values()].find((e) => e.name === name)?.wert; }
  entferne(name: string) { for (const [k, e] of this.eintraege) if (e.name === name) this.eintraege.delete(k); }
}

const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
const KIND = (n: string, extra: Record<string, unknown> = {}) => ({ sub: n, "iserv:uuid": `uuid-${n}`, name: `Kind ${n}`, preferred_username: n, groups: g5a, ...extra });
const gesetzt = (r: Response, name: string) => r.headers.getSetCookie().some((z) => z.startsWith(`${name}=`) && !/Max-Age=0/i.test(z) && !z.startsWith(`${name}=;`));
const gesetztWert = (r: Response, name: string) => r.headers.getSetCookie().find((z) => z.startsWith(`${name}=`))?.split(";")[0].split("=")[1];

async function welt() {
  const mock = await startMockOidc();
  mocks.push(mock);
  resetOidcCache();
  const db = openDatabase(":memory:");
  const cfg = {
    ...config, demoMode: false, demoModeExplicit: false, logRequests: false,
    sso: { ...config.sso, enabled: true, iservUrl: undefined, issuer: mock.issuer, clientId: mock.clientId, clientSecret: mock.clientSecret, label: "Mit IServ anmelden", redirectUri: `${config.publicUrl}/auth/iserv/callback` },
  };
  const app = createApp({ db, config: cfg, secret: "geheim", catalog });
  const roh = () => (db as unknown as { roh(): { prepare(s: string): { all(...p: unknown[]): Record<string, unknown>[]; get(...p: unknown[]): Record<string, unknown> | undefined; run(...p: unknown[]): unknown } } }).roh();

  const json = (method: string, pfad: string, glas: Glas | null, body?: unknown, kopf: Record<string, string> = {}) => {
    const text = body === undefined ? undefined : JSON.stringify(body);
    return app.request(pfad, {
      method,
      headers: { "Content-Type": "application/json", Origin: config.publicUrl, "X-Forwarded-For": "10.0.0.1", ...(text ? { "Content-Length": String(Buffer.byteLength(text)) } : {}), ...(glas ? { Cookie: glas.kopf(pfad) } : {}), ...kopf },
      body: text,
    }).then((r) => { glas?.nimm(r); return r; });
  };

  /** normale IServ-Anmeldung im Browser `glas` mit diesen Claims */
  const iserv = async (glas: Glas, claims: Record<string, unknown>) => {
    mock.user = claims;
    const start = glas.nimm(await app.request("/auth/iserv/login", { headers: { Cookie: glas.kopf("/auth/iserv/login") } }));
    assert.equal(start.status, 302);
    const atProvider = await fetch(start.headers.get("location")!, { redirect: "manual" });
    const back = new URL(atProvider.headers.get("location")!);
    return glas.nimm(await app.request(back.pathname + back.search, { headers: { Cookie: glas.kopf(back.pathname) } }));
  };

  /** Klick „Fach öffnen“: POST, danach der Besuch bei IServ (liefert die Rücksprung-Adresse mit Code oder Fehler). Der Callback wird extra aufgerufen. */
  const klick = async (glas: Glas, body: unknown = {}) => {
    const start = await json("POST", `/auth/iserv${STILLE_ROUTE}`, glas, body);
    return start;
  };
  const beiIserv = async (url: string) => {
    const atProvider = await fetch(url, { redirect: "manual" });
    return new URL(atProvider.headers.get("location")!);
  };
  const rueckkehr = (glas: Glas, back: URL, zusatzCookie = "") =>
    app.request(back.pathname + back.search, { headers: { Cookie: [glas.kopf(back.pathname), zusatzCookie].filter(Boolean).join("; ") } }).then((r) => glas.nimm(r));

  const wer = async (glas: Glas) => {
    const r = await json("GET", "/api/me", glas);
    return r.status === 200 ? ((await r.json()) as { id: string }).id : null;
  };
  const userId = (sub: string) => get<{ id: string }>(db, "SELECT id FROM users WHERE sub = ?", sub)?.id ?? null;
  const fachZeilen = (uid: string) => all<{ id_hash: string }>(db, "SELECT id_hash FROM sessions WHERE user_id = ?", uid).length;

  /** Kind meldet sich per IServ an, danach ist es wie nach einem Fachwechsel: Konto-Cookie da, kein Fach-Cookie, Zuordnung veraltet (no-assignment) */
  const kindAmFachwechsel = async (n: string) => {
    const glas = new Glas();
    const r = await iserv(glas, KIND(n));
    assert.equal(r.headers.get("location"), "/", `Anmeldung ${n}`);
    const uid = userId(n)!;
    assert.ok(glas.wert(KONTO), "Konto-Cookie ausgestellt");
    glas.entferne(SESSION_COOKIE);
    roh().prepare("UPDATE konto__zuordnung SET claims_stand = ? WHERE user_id = ?").run(ALT, uid);
    const me = await json("GET", "/api/me", glas);
    assert.equal(me.status, 401);
    assert.equal(((await me.json()) as { code?: string }).code, "no-assignment", "Zustand vor dem Klick");
    return { glas, uid };
  };
  return { mock, db, app, cfg, roh, json, iserv, klick, beiIserv, rueckkehr, wer, userId, fachZeilen, kindAmFachwechsel };
}

const versuche = (w: Awaited<ReturnType<typeof welt>>) => w.roh().prepare("SELECT stille_versuche FROM konto__sitzung").all().map((z) => z.stille_versuche as string | null);

// ---------------------------------------------------------------------------------------------------------------------------------

test("der Weg: Klick, prompt=none, Rückkehr; dieselbe Person bekommt eine Fach-Sitzung, die Konto-Sitzung bleibt unberührt, der Zähler entfällt", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await w.kindAmFachwechsel("kid");
    const kontoVorher = k.glas.wert(KONTO);
    const zeilenVorher = w.fachZeilen(k.uid);
    const start = await w.klick(k.glas);
    assert.equal(start.status, 200);
    assert.match(start.headers.get("content-type") ?? "", /^application\/json/);
    assert.equal(start.headers.get("location"), null, "keine Weiterleitung (form-action der CSP, 302 nach IServ)");
    assert.match(start.headers.get("cache-control") ?? "", /no-store/);
    assert.ok(start.headers.getSetCookie().some((z) => /HttpOnly/i.test(z) && /Path=\/auth\/iserv/i.test(z)), "Flow-Cookie gesetzt (HttpOnly, nur für den Anbieter-Pfad)");
    const { url } = (await start.json()) as { url: string };
    assert.deepEqual(versuche(w).map((v) => !!v), [true], "Versuch notiert, bevor der Browser weggeht");
    const zeile = get<{ stille: number; ruecksprung_fach: string; ruecksprung_pfad: string; erwartete_person: string }>(w.db, "SELECT stille, ruecksprung_fach, ruecksprung_pfad, erwartete_person FROM oidc_flows")!;
    assert.deepEqual([zeile.stille, zeile.ruecksprung_fach, zeile.ruecksprung_pfad], [1, kontoFach(w.db), "/"]);
    assert.equal(zeile.erwartete_person, w.roh().prepare("SELECT person_id FROM konto__zuordnung WHERE user_id = ?").get(k.uid)!.person_id);

    const back = await w.beiIserv(url);
    const aut = w.mock.autorisierungen.at(-1)!;
    assert.equal(aut.get("prompt"), "none", "IServ zeigt nie ein Formular");
    assert.equal(aut.get("redirect_uri"), w.cfg.sso.redirectUri);
    assert.equal(aut.get("ruecksprung"), null, "kein Rücksprung-Parameter, der Pfad ist fest");

    const fertig = await w.rueckkehr(k.glas, back);
    assert.equal(fertig.status, 302);
    assert.equal(fertig.headers.get("location"), "/");
    assert.ok(gesetzt(fertig, SESSION_COOKIE), "Fach-Cookie ausgestellt");
    assert.ok(!gesetzt(fertig, KONTO) || gesetztWert(fertig, KONTO) === kontoVorher, "keine neue Konto-Sitzung");
    assert.equal(k.glas.wert(KONTO), kontoVorher);
    assert.equal(await w.wer(k.glas), k.uid, "dieselbe Person im Fach");
    assert.equal(w.fachZeilen(k.uid), zeilenVorher + 1);
    assert.deepEqual(versuche(w), [null], "gelungen: Zähler weg");
    assert.equal(get(w.db, "SELECT 1 FROM oidc_flows"), undefined, "Einmal-Token verbraucht");
    // die Zuordnung ist wieder frisch
    assert.notEqual(w.roh().prepare("SELECT claims_stand FROM konto__zuordnung WHERE user_id = ?").get(k.uid)!.claims_stand, ALT);
  });
});

test("der echte Client-Aufruf starteStilleAnmeldung trifft die Route (Pfad, JSON, kein 415) und liefert die IServ-Adresse", async () => {
  assert.equal(STILLE_ANMELDUNG_PFAD, `/auth/iserv${STILLE_ROUTE}`, "Client und Server meinen dieselbe Adresse");
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await w.kindAmFachwechsel("kid");
    const echtesFetch = globalThis.fetch;
    const aufrufe: { pfad: string; methode: string; inhaltstyp: string | null }[] = [];
    globalThis.fetch = (async (eingabe: string, init?: RequestInit) => {
      const pfad = String(eingabe);
      if (!pfad.startsWith("/")) return echtesFetch(eingabe, init);
      const kopf = new Headers(init?.headers);
      aufrufe.push({ pfad, methode: init?.method ?? "GET", inhaltstyp: kopf.get("content-type") });
      const text = init?.body as string | undefined;
      return w.app.request(pfad, {
        method: init?.method, body: text,
        headers: { ...Object.fromEntries(kopf), Origin: config.publicUrl, "Sec-Fetch-Site": "same-origin", ...(text ? { "Content-Length": String(Buffer.byteLength(text)) } : {}), Cookie: k.glas.kopf(pfad) },
      }).then((r) => k.glas.nimm(r));
    }) as typeof fetch;
    try {
      const url = await starteStilleAnmeldung();
      assert.ok(url, "kein 415, kein Fehler: der Client bekommt die Adresse");
      assert.equal(new URL(url!).origin, new URL(w.mock.issuer).origin);
      assert.deepEqual(aufrufe, [{ pfad: STILLE_ANMELDUNG_PFAD, methode: "POST", inhaltstyp: "application/json" }]);
      // zweiter Klick in der Stunde: der Server sagt nein, der Client fällt auf den normalen Weg zurück (null)
      assert.equal(await starteStilleAnmeldung(), null);
    } finally { globalThis.fetch = echtesFetch; }
  });
});

test("Anfrage des Klicks: fremde Seite 403, Formular-POST 415 (kein Weg über ein HTML-Formular), kein Konto-Cookie 409, alles ohne Wirkung", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await w.kindAmFachwechsel("kid");
    const pfad = `/auth/iserv${STILLE_ROUTE}`;
    const fremd = await w.json("POST", pfad, k.glas, {}, { Origin: "https://fremd.example.net" });
    assert.equal(fremd.status, 403);
    const siteFremd = await w.json("POST", pfad, k.glas, {}, { "Sec-Fetch-Site": "cross-site" });
    assert.equal(siteFremd.status, 403);
    const formular = await w.app.request(pfad, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "Content-Length": "3", Origin: config.publicUrl, Cookie: k.glas.kopf(pfad) }, body: "a=1" });
    assert.equal(formular.status, 415);
    assert.equal(get(w.db, "SELECT 1 FROM oidc_flows"), undefined, "nichts angelegt");
    assert.deepEqual(versuche(w), [null], "kein Versuch gezählt");
    const ohne = await w.json("POST", pfad, null, {});
    assert.equal(ohne.status, 409);
    const nein = (await ohne.json()) as { code: string; grund: string };
    assert.deepEqual([nein.code, nein.grund], ["stille-nein", "keine-sitzung"]);
    // ein GET gibt es nicht (keine Auslösung durch Verlinkung oder Top-Level-Navigation)
    assert.notEqual((await w.app.request(pfad, { headers: { Cookie: k.glas.kopf(pfad) } })).status, 200);
    assert.equal(get(w.db, "SELECT 1 FROM oidc_flows"), undefined);
  });
});

test("CSP: die Seite erlaubt fetch an die eigene Adresse (connect-src 'self') und Formulare nur zur eigenen (form-action 'self'): der Weg über fetch und JSON bleibt unverletzt", async () => {
  const verzeichnis = fs.mkdtempSync(path.join(os.tmpdir(), "merici-csp-"));
  fs.writeFileSync(path.join(verzeichnis, "index.html"), "<!doctype html><title>x</title>");
  const app = createApp({ db: openDatabase(":memory:"), config: { ...config, isProduction: true, staticDir: verzeichnis, logRequests: false }, secret: "geheim", catalog });
  const seite = await app.request("/");
  assert.equal(seite.status, 200);
  const csp = seite.headers.get("content-security-policy") ?? "";
  assert.match(csp, /connect-src 'self'/);
  assert.match(csp, /form-action 'self'/, "ein Formular-POST mit 302 nach IServ wäre durch form-action blockiert: deshalb fetch");
  assert.match(csp, /script-src 'self'/);
});

test("login_required: zurück zur Anmeldeseite mit Hinweis, kein Fach-Cookie, Konto-Sitzung bleibt; ein zweiter Klick geht nicht noch einmal still (keine Schleife), der normale Weg ist frei", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await w.kindAmFachwechsel("kid");
    const kontoVorher = k.glas.wert(KONTO);
    const zeilenVorher = w.fachZeilen(k.uid);
    const besucheVorher = w.mock.autorisierungen.length;
    w.mock.keineSitzung = true;
    const start = await w.klick(k.glas);
    assert.equal(start.status, 200);
    const back = await w.beiIserv(((await start.json()) as { url: string }).url);
    assert.equal(back.searchParams.get("error"), "login_required");
    const fertig = await w.rueckkehr(k.glas, back);
    assert.equal(fertig.status, 302);
    assert.equal(fertig.headers.get("location"), "/?anmeldung=stille-nein");
    assert.match(LOGIN_MESSAGES["stille-nein"], /Mit IServ anmelden/);
    assert.ok(!gesetzt(fertig, SESSION_COOKIE), "kein Fach-Cookie");
    assert.equal(k.glas.wert(KONTO), kontoVorher, "Konto-Sitzung bleibt stehen (kein Widerspruch)");
    assert.equal(w.fachZeilen(k.uid), zeilenVorher, "keine neue Fach-Sitzung");
    assert.equal(await w.wer(k.glas), null);
    // Schleifenbremse: kein zweiter stiller Versuch, und genau ein Besuch bei IServ
    const nochmal = await w.klick(k.glas);
    assert.equal(nochmal.status, 409);
    assert.equal(((await nochmal.json()) as { grund: string }).grund, "pause");
    assert.equal(w.mock.autorisierungen.length, besucheVorher + 1, "nur der eine stille Versuch führte zu IServ (kein zweiter Besuch)");
    assert.equal(get(w.db, "SELECT 1 FROM oidc_flows"), undefined);
    // der normale Weg (Klick auf „Mit IServ anmelden“) geht, meldet an und stellt eine neue Konto-Sitzung aus: der Zähler beginnt neu
    w.mock.keineSitzung = false;
    const normal = await w.iserv(k.glas, KIND("kid"));
    assert.equal(normal.headers.get("location"), "/");
    assert.equal(await w.wer(k.glas), k.uid);
    assert.equal(w.mock.autorisierungen.at(-1)!.get("prompt"), null, "der normale Weg sendet kein prompt");
    assert.deepEqual(versuche(w), [null]);
  });
});

test("ein anderer Fehler von IServ (interaction_required, access_denied) endet ebenso: stille-nein, nichts angelegt", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await w.kindAmFachwechsel("kid");
    const zeilenVorher = w.fachZeilen(k.uid);
    const start = await w.klick(k.glas);
    const back = await w.beiIserv(((await start.json()) as { url: string }).url);
    back.searchParams.delete("code");
    back.searchParams.set("error", "interaction_required");
    const fertig = await w.rueckkehr(k.glas, back);
    assert.equal(fertig.headers.get("location"), "/?anmeldung=stille-nein");
    assert.ok(!gesetzt(fertig, SESSION_COOKIE));
    assert.equal(w.fachZeilen(k.uid), zeilenVorher, "keine neue Fach-Sitzung");
  });
});

test("andere IServ-Person als die Konto-Person (Geschwister, Vorperson nicht abgemeldet): nichts wird verknüpft, die Person aus den Claims meldet sich normal an, die alte Konto-Sitzung geht", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await w.kindAmFachwechsel("kid");
    const personenVorher = w.roh().prepare("SELECT count(*) AS n FROM konto__person").get()!.n as number;
    const zeilenVorher = w.fachZeilen(k.uid);
    const start = await w.klick(k.glas);
    // im IServ-Browser ist inzwischen eine andere Person angemeldet
    w.mock.user = KIND("geschwister");
    const back = await w.beiIserv(((await start.json()) as { url: string }).url);
    const fertig = await w.rueckkehr(k.glas, back);
    assert.equal(fertig.status, 302);
    assert.equal(fertig.headers.get("location"), "/", "normale Anmeldung der Person aus den Claims");
    const geschwister = w.userId("geschwister")!;
    assert.ok(geschwister);
    assert.equal(await w.wer(k.glas), geschwister, "Fach-Sitzung gehört der Person aus den Claims, nie dem Kind");
    assert.equal(w.fachZeilen(k.uid), zeilenVorher, "für das Kind entsteht keine Fach-Sitzung");
    // das Kind ist nicht mit dem Geschwister verknüpft: eigene Person, eigene Zuordnung, die alte Konto-Sitzung ist gelöscht
    const zuordnungen = w.roh().prepare("SELECT user_id, person_id FROM konto__zuordnung").all();
    assert.equal(zuordnungen.length, 2);
    assert.notEqual(zuordnungen[0].person_id, zuordnungen[1].person_id);
    assert.equal(w.roh().prepare("SELECT count(*) AS n FROM konto__person").get()!.n, personenVorher + 1);
    const sitzungen = w.roh().prepare("SELECT person_id FROM konto__sitzung").all();
    assert.equal(sitzungen.length, 1, "nur die neue Konto-Sitzung");
    assert.equal(sitzungen[0].person_id, zuordnungen.find((z) => z.user_id === geschwister)!.person_id);
  });
});

test("Claims ohne iserv_uuid (Scope nicht freigegeben): weder stille Anmeldung noch Verknüpfung, es wird niemand angelegt, die Konto-Sitzung bleibt", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await w.kindAmFachwechsel("kid");
    const kontoVorher = k.glas.wert(KONTO);
    const zeilenVorher = w.fachZeilen(k.uid);
    const start = await w.klick(k.glas);
    w.mock.user = KIND("kid", { "iserv:uuid": undefined });
    const back = await w.beiIserv(((await start.json()) as { url: string }).url);
    const fertig = await w.rueckkehr(k.glas, back);
    assert.equal(fertig.headers.get("location"), "/?anmeldung=stille-nein");
    assert.ok(!gesetzt(fertig, SESSION_COOKIE));
    assert.equal(k.glas.wert(KONTO), kontoVorher);
    assert.equal(w.fachZeilen(k.uid), zeilenVorher);
    assert.equal(w.roh().prepare("SELECT count(*) AS n FROM konto__person").get()!.n, 1, "keine neue Person");
  });
});

test("Personenwechsel zwischen Start und Rückkehr: keine Fach-Sitzung für die erste Person, die zweite bleibt angemeldet, ihre Konto-Sitzung bleibt", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const a = await w.kindAmFachwechsel("kid-a");
    const start = await w.klick(a.glas);
    const flowCookie = a.glas.kopf("/auth/iserv/callback").split("; ").filter((c) => !c.startsWith(`${KONTO}=`)).join("; ");
    assert.ok(flowCookie, "Flow-Cookie der ersten Person");
    // IServ kennt noch Person A, die Claims passen also
    w.mock.user = KIND("kid-a");
    const back = await w.beiIserv(((await start.json()) as { url: string }).url);
    // Kind B setzt sich an dasselbe Gerät und meldet sich an (Konto-Sitzung und Fach-Sitzung von B, die von A sind weg)
    const b = new Glas();
    const bAn = await w.iserv(b, KIND("kid-b"));
    assert.equal(bAn.headers.get("location"), "/");
    const uidB = w.userId("kid-b")!;
    const kontoB = b.wert(KONTO);
    const zeilenA = w.fachZeilen(a.uid);
    // jetzt kommt A's Rückkehr im Browser von B (Konto-Cookie von B, Flow-Cookie von A)
    const fertig = await w.rueckkehr(b, back, flowCookie);
    assert.equal(fertig.status, 302);
    assert.equal(fertig.headers.get("location"), "/?anmeldung=stille-person");
    assert.match(LOGIN_MESSAGES["stille-person"], /jemand anderes/);
    assert.ok(!gesetzt(fertig, SESSION_COOKIE), "keine neue Fach-Sitzung");
    assert.equal(w.fachZeilen(a.uid), zeilenA, "für A entsteht keine Fach-Sitzung");
    assert.equal(b.wert(KONTO), kontoB, "die Konto-Sitzung von B bleibt unberührt");
    assert.equal(await w.wer(b), uidB, "B bleibt angemeldet");
  });
});

test("Konto-Sitzung weg zwischen Start und Rückkehr (abgemeldet, abgelaufen): stille-person, keine Fach-Sitzung", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await w.kindAmFachwechsel("kid");
    const zeilenVorher = w.fachZeilen(k.uid);
    const start = await w.klick(k.glas);
    const back = await w.beiIserv(((await start.json()) as { url: string }).url);
    w.roh().prepare("DELETE FROM konto__sitzung").run();
    const fertig = await w.rueckkehr(k.glas, back);
    assert.equal(fertig.headers.get("location"), "/?anmeldung=stille-person");
    assert.ok(!gesetzt(fertig, SESSION_COOKIE));
    assert.equal(w.fachZeilen(k.uid), zeilenVorher);
  });
});

test("Rücksprung nur im eigenen Fach und auf dem festen Pfad: Angaben im Körper des Klicks zählen nicht, eine veränderte Flow-Zeile bricht ab", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await w.kindAmFachwechsel("kid");
    // der Körper des Klicks wird nicht gelesen: weder Fach noch Pfad noch Adresse lassen sich vorgeben
    const start = await w.klick(k.glas, { fach: "fremd", ruecksprung: "https://fremd.example.net/", pfad: "/lehrkraft/verwaltung", person: "x", url: "https://fremd.example.net/" });
    assert.equal(start.status, 200);
    const zeile = get<{ ruecksprung_fach: string; ruecksprung_pfad: string }>(w.db, "SELECT ruecksprung_fach, ruecksprung_pfad FROM oidc_flows")!;
    assert.deepEqual([zeile.ruecksprung_fach, zeile.ruecksprung_pfad], [kontoFach(w.db), "/"]);
    const back = await w.beiIserv(((await start.json()) as { url: string }).url);
    // die unveränderte Zeile geht und führt auf „/“, nie anderswohin
    const fertig = await w.rueckkehr(k.glas, back);
    assert.equal(fertig.headers.get("location"), "/");
    // die Zeile wird verändert (ein anderes Fach, ein freier Pfad): Abbruch ohne Fach-Sitzung
    const anderesFach = kontoFach(w.db) === "physik" ? "mathe" : "physik";
    for (const [spalte, wert] of [["ruecksprung_fach", anderesFach], ["ruecksprung_pfad", "/lehrkraft/verwaltung"]]) {
      const w2 = await welt();
      const k2 = await w2.kindAmFachwechsel("kid");
      const s2 = await w2.klick(k2.glas);
      const b2 = await w2.beiIserv(((await s2.json()) as { url: string }).url);
      w2.db.prepare(`UPDATE oidc_flows SET ${spalte} = ?`).run(wert);
      const fertig = await w2.rueckkehr(k2.glas, b2);
      assert.equal(fertig.headers.get("location"), "/?anmeldung=stille-nein", spalte);
      assert.ok(!gesetzt(fertig, SESSION_COOKIE));
    }
  });
});

test("ein normaler Login bleibt ein normaler Login (kein prompt, neue Konto-Sitzung), auch wenn die Spalten der stillen Anmeldung vorhanden sind", async () => {
  await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await w.kindAmFachwechsel("kid");
    // die Flow-Zeile des normalen Logins hat stille leer: Konto-Sitzung wird ersetzt wie bisher
    const fertig = await w.iserv(k.glas, KIND("kid"));
    assert.equal(fertig.headers.get("location"), "/");
    assert.ok(gesetzt(fertig, KONTO), "normaler Login stellt eine neue Konto-Sitzung aus");
    assert.ok(gesetzt(fertig, SESSION_COOKIE));
  });
});

test("Schalter: KONTO_SITZUNG=aus im Fach und ohne Konto-Schicht gibt es keinen stillen Weg (409), nichts wird angelegt; der normale Login läuft wie vorher", async () => {
  const w = await mitUmgebung(MIT, async () => {
    const w = await welt();
    const k = await w.kindAmFachwechsel("kid");
    return { w, k };
  });
  await mitUmgebung(SITZUNG_AUS, async () => {
    const r = await w.w.klick(w.k.glas);
    assert.equal(r.status, 409);
    assert.equal(((await r.json()) as { grund: string }).grund, "aus");
    assert.equal(get(w.w.db, "SELECT 1 FROM oidc_flows"), undefined);
  });
  await mitUmgebung(OHNE, async () => {
    const r = await w.w.klick(w.k.glas);
    assert.equal(r.status, 409);
    assert.equal(get(w.w.db, "SELECT 1 FROM oidc_flows"), undefined);
    // Anbieter und Anmeldung wie bisher
    const g = new Glas();
    assert.equal((await w.w.iserv(g, KIND("andere"))).headers.get("location"), "/");
  });
});

test("ohne Konto-Schicht in einer frischen Datei: Route antwortet 409, es entsteht weder ein Schema noch eine Spalte", async () => {
  await mitUmgebung(OHNE, async () => {
    const w = await welt();
    const r = await w.klick(new Glas());
    assert.equal(r.status, 409);
    assert.equal(w.roh().prepare("SELECT count(*) AS n FROM sqlite_master WHERE name LIKE 'konto\\_\\_%' ESCAPE '\\'").get()!.n, 0);
    assert.ok(!(w.db.prepare("PRAGMA table_info(oidc_flows)").all() as { name: string }[]).some((s) => s.name === "stille"));
  });
});
