// Eine gemeinsame Redirect-URI (OIDC_GEMEINSAMER_CALLBACK, Paket 1C) im echten Anmeldeweg der App (oidc.ts, sso-providers.ts) gegen den Testanbieter:
//   - mit Schalter: redirect_uri ohne Fach (<Wurzel>/auth/iserv/callback) bei Authorize und Token-Tausch, state „<fach>.<zufall>“, Flow-Cookie am Wurzelpfad
//     mit Fach im Namen, ein state mit fremdem oder fehlendem Präfix endet im Fach mit „abgelaufen“ und lässt die laufende Anmeldung unberührt
//   - Redirect-URIs der Anbieter (.env, Verwaltung) und Vorderteil für neue Anbieter zeigen die gemeinsame URI
//   - ohne Schalter, im Einzel-Container (PUBLIC_URL ohne Fach, kein MERICI_FACH): alles wie vorher (Regression)
//   npx tsx --test ../../packages/kern/server/tests/mit-app/oidc-gemeinsamer-callback.test.ts   (in einer App; läuft in allen vieren)
// Der Weg über den echten Verteiler mit mehreren Workern steht in kern/server/tests/konto-verteiler.test.ts.

import { test, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config } from "@app/server/config.ts";
import { get, openDatabase, all } from "@app/server/db.ts";
import { resetOidcCache } from "../../oidc.ts";
import { serverProfil } from "../../profil.ts";
import { ENV_PROVIDER_ID, envProvider, redirectBasisFuer, redirectUriFuer, runtimeFromRow, type ProviderRow } from "../../sso-providers.ts";
import { startMockOidc, type MockOidc } from "./mock-oidc.ts";

const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [{ id: "a", title: "Übung a", coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } }] }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));

const FACH = "mathe";
const WURZEL = "http://localhost:5173";
const AN = { OIDC_GEMEINSAMER_CALLBACK: "an", MERICI_FACH: FACH };
const AUS = { OIDC_GEMEINSAMER_CALLBACK: undefined, MERICI_FACH: FACH };
const EINZEL = { OIDC_GEMEINSAMER_CALLBACK: "an", MERICI_FACH: undefined };
const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
const KIND = { sub: "k1", "iserv:uuid": "uuid-k1", name: "Kind k1", preferred_username: "k1", groups: g5a };

const mocks: MockOidc[] = [];
after(async () => { for (const m of mocks) await m.close(); });
beforeEach(() => resetOidcCache());

async function mitUmgebung<T>(env: Record<string, string | undefined>, f: () => Promise<T> | T): Promise<T> {
  const alt: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) { alt[k] = process.env[k]; if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  try { return await f(); } finally { for (const k of Object.keys(alt)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
}

/** Browser mit Pfaden */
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
  kopf(adresse: string): string {
    const pfad = adresse.split("?")[0];
    return [...this.eintraege.values()].filter((e) => e.pfad === "/" || pfad === e.pfad || pfad.startsWith(e.pfad.endsWith("/") ? e.pfad : `${e.pfad}/`)).map((e) => `${e.name}=${e.wert}`).join("; ");
  }
  hat(name: string) { return [...this.eintraege.values()].some((e) => e.name === name); }
}

async function welt(publicUrl: string) {
  const mock = await startMockOidc();
  mocks.push(mock);
  resetOidcCache();
  const db = openDatabase(":memory:");
  const cfg = {
    ...config, publicUrl, demoMode: false, demoModeExplicit: false, logRequests: false,
    sso: { ...config.sso, enabled: true, iservUrl: undefined, issuer: mock.issuer, clientId: mock.clientId, clientSecret: mock.clientSecret, label: "Mit IServ anmelden", redirectUri: `${publicUrl}/auth/iserv/callback` },
  };
  const app = createApp({ db, config: cfg, secret: "geheim", catalog });
  /** `vorne`: der Pfad des Fachs, den der Verteiler abnimmt (der Browser schickt Cookies nach dem Pfad davor) */
  const anfrage = (glas: Glas, pfad: string, vorne = "") => app.request(pfad, { headers: { Cookie: glas.kopf(vorne + pfad) } }).then((r) => glas.nimm(r));
  const flows = () => all<{ id: string }>(db, "SELECT id FROM oidc_flows").length;
  const nutzer = () => get<{ n: number }>(db, "SELECT count(*) AS n FROM users")!.n;
  /** Klick „Anmelden“ bis zur Rückkehr-Adresse beim Anbieter */
  const bisRueckkehr = async (glas: Glas, vorne = "") => {
    mock.user = KIND;
    const start = await anfrage(glas, "/auth/iserv/login", vorne);
    assert.equal(start.status, 302);
    const beiAnbieter = await fetch(start.headers.get("location")!, { redirect: "manual" });
    return { start, rueck: new URL(beiAnbieter.headers.get("location")!) };
  };
  return { mock, cfg, db, app, anfrage, flows, nutzer, bisRueckkehr };
}

test("mit Schalter: redirect_uri ohne Fach bei Authorize und Token-Tausch, state mit Präfix, Flow-Cookie am Wurzelpfad", async () => {
  await mitUmgebung(AN, async () => {
    const w = await welt(`${WURZEL}/${FACH}`);
    const glas = new Glas();
    const { start, rueck } = await w.bisRueckkehr(glas);
    const EINE = `${WURZEL}/auth/iserv/callback`;
    const a = w.mock.autorisierungen.at(-1)!;
    assert.equal(a.get("redirect_uri"), EINE);
    assert.match(a.get("state")!, new RegExp(`^${FACH}\\.[A-Za-z0-9_-]+$`));
    assert.equal(rueck.origin + rueck.pathname, EINE);
    const cookieName = `${serverProfil.cookies.oidc}_${FACH}`;
    assert.ok(start.headers.getSetCookie().some((z) => z.startsWith(`${cookieName}=`) && /Path=\/auth\/iserv(;|$)/i.test(z)), start.headers.getSetCookie().join(" | "));
    assert.ok(!start.headers.getSetCookie().some((z) => z.startsWith(`${serverProfil.cookies.oidc}=`)), "der alte Name wird in diesem Betrieb nicht gesetzt");

    const ok = await w.anfrage(glas, rueck.pathname + rueck.search);
    assert.equal(ok.status, 302);
    assert.equal(ok.headers.get("location"), `/${FACH}/`);
    assert.equal(w.nutzer(), 1);
    assert.equal(glas.hat(cookieName), false, "Flow-Cookie am selben Pfad gelöscht");
    assert.equal(w.mock.tokenAnfragen.length, 1);
    assert.equal(w.mock.tokenAnfragen[0].get("redirect_uri"), EINE, "Token-Tausch mit derselben redirect_uri");
  });
});

test("mit Schalter: state eines anderen Fachs, ohne Präfix oder ohne state endet im Fach mit abgelaufen, die laufende Anmeldung bleibt", async () => {
  await mitUmgebung(AN, async () => {
    const w = await welt(`${WURZEL}/${FACH}`);
    const glas = new Glas();
    const { rueck } = await w.bisRueckkehr(glas);
    const echterState = rueck.searchParams.get("state")!;
    const code = rueck.searchParams.get("code")!;
    assert.equal(w.flows(), 1);
    const abgelaufen = new RegExp(`^/${FACH}/\\?anmeldung=abgelaufen`);
    for (const suche of [
      `?code=${code}&state=physik.${echterState.slice(FACH.length + 1)}`, // anderes Fach
      `?code=${code}&state=${echterState.slice(FACH.length + 1)}`, // Präfix abgeschnitten
      `?code=${code}`, // kein state
      `?code=${code}&state=`, // leer
      `?error=access_denied`, // Fehlerantwort ohne state
    ]) {
      const r = await w.anfrage(glas, `/auth/iserv/callback${suche}`);
      assert.equal(r.status, 302, suche);
      assert.match(r.headers.get("location")!, abgelaufen, suche);
      assert.equal(w.nutzer(), 0, `${suche}: niemand angelegt`);
      assert.equal(w.flows(), 1, `${suche}: die laufende Anmeldung bleibt`);
    }
    assert.equal(w.mock.tokenAnfragen.length, 0, "kein Token-Tausch für einen fremden state");
    // fremder state mit Cookie und Flow des Fachs: auch hier endet es vor dem Token-Tausch
    const w2 = await welt(`${WURZEL}/${FACH}`);
    const g2 = new Glas();
    const { rueck: r2 } = await w2.bisRueckkehr(g2);
    const fremd = await w2.anfrage(g2, `/auth/iserv/callback?code=${r2.searchParams.get("code")}&state=physik.${r2.searchParams.get("state")!.slice(FACH.length + 1)}`);
    assert.match(fremd.headers.get("location")!, abgelaufen);
    assert.equal(w2.flows(), 1, "Flow-Zeile unberührt");
    assert.equal(w2.mock.tokenAnfragen.length, 0, "kein Token-Tausch für einen fremden state");
    // die echte Rückkehr klappt danach noch
    const echt = await w2.anfrage(g2, r2.pathname + r2.search);
    assert.equal(echt.headers.get("location"), `/${FACH}/`);
    assert.equal(w2.nutzer(), 1);
  });
});

test("mit Schalter: Redirect-URIs der Anbieter und Vorderteil für neue Anbieter zeigen die gemeinsame URI", async () => {
  await mitUmgebung(AN, async () => {
    const w = await welt(`${WURZEL}/${FACH}`);
    assert.equal(envProvider(w.cfg)!.redirectUri, `${WURZEL}/auth/iserv/callback`);
    assert.equal(redirectUriFuer(w.cfg, "/auth/sso/abc"), `${WURZEL}/auth/sso/abc/callback`);
    assert.equal(redirectBasisFuer(w.cfg), `${WURZEL}/auth/sso`);
    const zeile = { id: "abc", kind: "oidc", template: "oidc", label: "X", issuer: "https://idp.example", client_id: "c", secret_enc: null, scopes: "openid", pkce: 1, groups_claim: null, roles_claim: null, mapping_json: "{}", legacy: 0, enabled: 1, sort: 0, created_at: "", updated_at: "u" } as ProviderRow;
    assert.equal(runtimeFromRow(zeile, w.cfg, "geheim").redirectUri, `${WURZEL}/auth/sso/abc/callback`, "Anbieter aus der Verwaltung: eine URI je Anbieter, ohne Fach");
    assert.equal(runtimeFromRow({ ...zeile, legacy: 1 }, w.cfg, "geheim").redirectUri, `${WURZEL}/auth/iserv/callback`, "übernommener IServ-Anbieter: die IServ-URI");
    assert.equal(envProvider(w.cfg)!.id, ENV_PROVIDER_ID);
  });
});

test("ohne Schalter oder im Einzel-Container: alles wie vorher (Pfad-URI des Fachs, state ohne Präfix, altes Cookie)", async () => {
  for (const [name, env, url] of [
    ["Schalter aus", AUS, `${WURZEL}/${FACH}`],
    ["Schalter an, aber kein MERICI_FACH (Einzel-Container)", EINZEL, WURZEL],
    ["Schalter an, aber PUBLIC_URL ohne Fach", AN, WURZEL],
  ] as const) {
    await mitUmgebung(env, async () => {
      const w = await welt(url);
      const glas = new Glas();
      const pfad = new URL(url).pathname.replace(/\/+$/, "");
      const { start, rueck } = await w.bisRueckkehr(glas, pfad);
      const bisher = `${url}/auth/iserv/callback`;
      const a = w.mock.autorisierungen.at(-1)!;
      assert.equal(a.get("redirect_uri"), bisher, name);
      assert.ok(!a.get("state")!.includes("."), `${name}: state ohne Präfix`);
      assert.ok(start.headers.getSetCookie().some((z) => z.startsWith(`${serverProfil.cookies.oidc}=`) && z.includes(`Path=${pfad}/auth/iserv`)), `${name}: ${start.headers.getSetCookie().join(" | ")}`);
      assert.equal(envProvider(w.cfg)!.redirectUri, w.cfg.sso.redirectUri, `${name}: die URI aus der Konfiguration, unverändert`);
      assert.equal(redirectBasisFuer(w.cfg), `${url}/auth/sso`);
      // der Verteiler nimmt den Fach-Pfad ab, die App sieht /auth/iserv/callback
      const ok = await w.anfrage(glas, rueck.pathname.slice(pfad.length) + rueck.search, pfad);
      assert.equal(ok.status, 302, name);
      assert.equal(w.nutzer(), 1, name);
      assert.equal(w.mock.tokenAnfragen[0].get("redirect_uri"), bisher, name);
    });
  }
});
