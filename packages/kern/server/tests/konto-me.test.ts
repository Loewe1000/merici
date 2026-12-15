// GET /api/konto/me, „Abmelden überall“, 401 no-assignment, Konfigurationszusätze (server/konto/routen.ts) und die Konto-Sitzung des
// Browsers (kontoSitzungDesBrowsers: liefert, räumt ungültige auf, verlängert gleitend).
// npx tsx --test packages/kern/server/tests/konto-me.test.ts

import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { HttpError } from "../errors.ts";
import { kontoNachLogin } from "../konto/personen.ts";
import { kontoRouten, konfigZusaetze, kontoMe, vornameAus, werfeKeineZuordnung } from "../konto/routen.ts";
import { kontoKontext, kontoSitzungDesBrowsers, legeKontoSitzungAn } from "../konto/sitzung.ts";
import { KONTO_AN, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon, zahl, zeilen } from "./konto-hilfe.ts";
import type { FachDatabase } from "../fach-db/fach-database.ts";

const ENV = { ...KONTO_AN, KONTO_SITZUNG: "an" };
const T0 = "2026-12-01T08:00:00.000Z";
const gespeichert = { ...process.env };
afterEach(() => {
  for (const k of Object.keys(process.env)) if (!(k in gespeichert)) delete process.env[k];
  Object.assign(process.env, gespeichert);
});
const setzeEnv = (env: Record<string, string>) => Object.assign(process.env, env);

/** zwei Fächer, Person s1 in beiden (mit uuid), Konto-Sitzung nur über die Hilfs-Route „/anmelden“ */
function aufbau() {
  const datei = neueGesamtdatei();
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  legeFachPersonAn(mathe, "s1", "Sara Beispiel");
  legeFachPersonAn(physik, "s1", "Sara Physik");
  kontoNachLogin(mathe, { userId: "s1", rolle: "student", sub: "sub-s", uuid: "uuid-s" }, { env: KONTO_AN, jetzt: T0 });
  kontoNachLogin(physik, { userId: "s1", rolle: "student", sub: "sub-s", uuid: "uuid-s" }, { env: KONTO_AN, jetzt: T0 });
  return { mathe, physik, roh: rohVon(mathe) };
}

const personVon = (db: FachDatabase) => (rohVon(db).prepare("SELECT person_id FROM konto__zuordnung WHERE user_id = 's1' AND fach = ?").get(db.fach) as { person_id: string }).person_id;

function mitCookie(setCookie: string | null): string {
  assert.ok(setCookie, "ein Cookie wurde gesetzt");
  return setCookie!.split(";")[0];
}

function app(db: FachDatabase, eingeloggt: { value: string | null } = { value: null }) {
  const a = new Hono();
  const beendet: string[] = [];
  a.post("/anmelden", (c) => c.json({ ok: legeKontoSitzungAn(db, c, personVon(db), { secure: false, env: ENV }) }));
  a.route("/api/konto", kontoRouten({ db, secure: false, userId: () => eingeloggt.value, beendeSitzung: () => { beendet.push("ja"); } }));
  a.get("/api/ohne-zuordnung", (c) => {
    try { werfeKeineZuordnung(db, c, false); return c.json({ ok: true }); } catch (e) { const h = e as HttpError; return c.json({ status: h.status, ...h.extra }, h.status === 401 ? 200 : 500); }
  });
  return { a, beendet };
}

test("ohne Schalter: /konto/me meldet schicht=false und nichts über Fächer, kein no-assignment", async () => {
  const { mathe } = aufbau();
  const { a } = app(mathe);
  const me = await (await a.request("/api/konto/me")).json();
  assert.deepEqual(me, { schicht: false, sitzungAn: false, angemeldet: false, faecher: [] });
  assert.deepEqual(await (await a.request("/api/ohne-zuordnung")).json(), { ok: true });
});

test("mit Schicht, ohne Konto-Sitzung: nicht angemeldet, leere Liste; Cache-Control no-store", async () => {
  setzeEnv(ENV);
  const { mathe } = aufbau();
  const { a } = app(mathe);
  const r = await a.request("/api/konto/me");
  assert.equal(r.headers.get("cache-control"), "no-store");
  assert.deepEqual(await r.json(), { schicht: true, sitzungAn: true, angemeldet: false, faecher: [], laufend: ["mathe", "physik", "informatik", "musik"] });
});

test("mit Konto-Sitzung: angemeldet, beide Fächer mit Pfad, hier nur für das antwortende Fach, laufende Fächer, als Name nur der Vorname", async () => {
  setzeEnv(ENV);
  const { mathe } = aufbau();
  const { a } = app(mathe);
  const cookie = mitCookie((await a.request("/anmelden", { method: "POST" })).headers.get("set-cookie"));
  const me = await (await a.request("/api/konto/me", { headers: { cookie } })).json();
  assert.deepEqual(me, {
    schicht: true, sitzungAn: true, angemeldet: true,
    faecher: [{ fach: "mathe", rolle: "student", hier: true, pfad: "/mathe/" }, { fach: "physik", rolle: "student", hier: false, pfad: "/physik/" }],
    laufend: ["mathe", "physik", "informatik", "musik"],
    vorname: "Sara",
    iservBleibt: true,
  });
  assert.ok(!JSON.stringify(me).includes("s1") && !JSON.stringify(me).includes("Beispiel") && !JSON.stringify(me).includes("Physik"), "keine Fachdaten, kein Nachname, nur der Name aus dem antwortenden Fach");
});

test("Vorname: aus der Fach-Person der Anfrage, sonst aus der Zuordnung in diesem Fach; ohne Zeile in diesem Fach keiner", () => {
  setzeEnv(ENV);
  const { mathe, physik } = aufbau();
  const anfrage = { req: { header: () => undefined } } as never;
  assert.equal(kontoMe(mathe, anfrage, "s1", false, ENV).vorname, "Sara");
  assert.equal(kontoMe(physik, anfrage, "s1", false, ENV).vorname, "Sara", "Fach-Zeile „Sara Physik“: nur das erste Wort");
  assert.equal(vornameAus("  Anna   Maria Beispiel "), "Anna");
  assert.equal(vornameAus(""), null);
  assert.equal(vornameAus(null), null);
  // ohne Anmeldung: kein Vorname
  assert.equal(kontoMe(mathe, anfrage, null, false, KONTO_AN).vorname, undefined);
});

test("Hinweis „IServ-Sitzung bleibt“: nur mit Schicht, ohne OIDC_NACH_ABMELDEN und nur nach einer Anmeldung über IServ", () => {
  setzeEnv(ENV);
  const { mathe } = aufbau();
  mathe.prepare("UPDATE users SET sub = 'sub-s' WHERE id = 's1'").run();
  const anfrage = { req: { header: () => undefined } } as never;
  assert.equal(kontoMe(mathe, anfrage, "s1", false, ENV).iservBleibt, true);
  assert.equal(kontoMe(mathe, anfrage, "s1", false, { ...ENV, OIDC_NACH_ABMELDEN: "login" }).iservBleibt, undefined);
  assert.equal(kontoMe(mathe, anfrage, "s1", false, {}).iservBleibt, undefined, "ohne Schicht kein Hinweis (wie vorher)");
  // Fach-Person ohne IServ-Kennung (Code-Kind, lokaler Admin): kein Hinweis (niemand angemeldet: Test „ohne Konto-Sitzung“ oben)
  legeFachPersonAn(mathe, "c1", "Code Kind");
  const ohneCookie = { req: { header: () => undefined, raw: new Request("http://x/") } } as never;
  assert.equal(kontoMe(mathe, ohneCookie, "c1", false, ENV).iservBleibt, undefined);
  // Anmeldung über einen Anbieter aus der Verwaltung (sub „sso:…“, etwa Microsoft): nicht IServ, kein Hinweis
  legeFachPersonAn(mathe, "m1", "Mia Beispiel");
  mathe.prepare("UPDATE users SET sub = 'sso:microsoft:abc' WHERE id = 'm1'").run();
  assert.equal(kontoMe(mathe, ohneCookie, "m1", false, ENV).iservBleibt, undefined);
});

test("angemeldete Fach-Person ohne Konto-Sitzung: angemeldet, Fächer aus der Zuordnung", () => {
  const { mathe } = aufbau();
  const me = kontoMe(mathe, { req: { header: () => undefined } } as never, "s1", false, ENV);
  assert.equal(me.angemeldet, true);
  assert.deepEqual(me.faecher.map((f) => f.fach), ["mathe", "physik"]);
});

test("no-assignment: Konto-Sitzung da, Fach ohne frische Zuordnung wirft 401 mit Fächerliste; ohne Sitzung nichts", async () => {
  setzeEnv(ENV);
  const { mathe } = aufbau();
  const { a } = app(mathe);
  assert.deepEqual(await (await a.request("/api/ohne-zuordnung")).json(), { ok: true }, "ohne Konto-Sitzung: gewohntes Verhalten");
  const cookie = mitCookie((await a.request("/anmelden", { method: "POST" })).headers.get("set-cookie"));
  const antwort = await (await a.request("/api/ohne-zuordnung", { headers: { cookie } })).json();
  assert.equal(antwort.status, 401);
  assert.equal(antwort.code, "no-assignment");
  assert.deepEqual(antwort.faecher.map((f: { fach: string }) => f.fach), ["mathe", "physik"]);
});

test("Abmelden überall: Konto-Sitzungen der Person weg, Abmelde-Marke gesetzt, Fach-Sitzung beendet; die Sitzung gilt danach nicht mehr", async () => {
  setzeEnv(ENV);
  const { mathe, roh } = aufbau();
  const { a, beendet } = app(mathe);
  const cookie = mitCookie((await a.request("/anmelden", { method: "POST" })).headers.get("set-cookie"));
  assert.equal(zahl(roh, "konto__sitzung"), 1);
  const r = await a.request("/api/konto/abmelden-ueberall", { method: "POST", headers: { cookie } });
  assert.deepEqual(await r.json(), { ok: true });
  assert.equal(zahl(roh, "konto__sitzung"), 0);
  assert.equal(zahl(roh, "konto__abmeldung"), 1);
  assert.equal(beendet.length, 1);
  const danach = await (await a.request("/api/konto/me", { headers: { cookie } })).json();
  assert.equal(danach.angemeldet, false);
});

test("Abmelden überall ohne Schicht: nur die Fach-Sitzung wird beendet", async () => {
  const { mathe } = aufbau();
  const { a, beendet } = app(mathe);
  assert.equal((await a.request("/api/konto/abmelden-ueberall", { method: "POST" })).status, 200);
  assert.equal(beendet.length, 1);
});

test("konfigZusaetze: kontoSitzung nur mit Schalter, startUrl nur bei gültiger START_URL", () => {
  const { mathe } = aufbau();
  assert.deepEqual(konfigZusaetze(mathe, true, {}), {});
  assert.deepEqual(konfigZusaetze(mathe, true, ENV), { kontoSitzung: true });
  assert.deepEqual(konfigZusaetze(mathe, true, { START_URL: "https://start.example.org/" }), { startUrl: "https://start.example.org/" });
  assert.deepEqual(konfigZusaetze(mathe, true, { START_URL: "/" }), { startUrl: "/" });
  assert.deepEqual(konfigZusaetze(mathe, true, { START_URL: "javascript:alert(1)" }), {});
  assert.deepEqual(konfigZusaetze(mathe, true, { START_URL: "//fremd.example.org" }), {});
  assert.deepEqual(konfigZusaetze(mathe, true, { START_URL: 'https://x.example.org/"><script>' }), {});
});

// ---- kontoSitzungDesBrowsers (Teil von Paket 7a/6: Rückgabe idHash, Aufräumen, gleitende Verlängerung)

test("kontoSitzungDesBrowsers: liefert Person und Schlüssel, räumt abgelaufene und unbekannte auf, verlängert höchstens stündlich", async () => {
  setzeEnv(ENV);
  const { mathe, roh } = aufbau();
  const { a } = app(mathe);
  const cookie = mitCookie((await a.request("/anmelden", { method: "POST" })).headers.get("set-cookie"));
  const k = kontoKontext(mathe, false, ENV)!;
  // über Hono lesen, damit getCookie/setCookie echte Header sehen
  const lesen = new Hono();
  const ergebnis: unknown[] = [];
  let jetzt = Date.now();
  lesen.get("/", (c) => { ergebnis.push(kontoSitzungDesBrowsers(k, c, jetzt)); return c.text("ok"); });
  const r1 = await lesen.request("/", { headers: { cookie } });
  const s1 = ergebnis[0] as { personId: string; idHash: string };
  assert.equal(s1.personId, personVon(mathe));
  assert.match(s1.idHash, /^[0-9a-f]{64}$/);
  assert.equal(r1.headers.get("set-cookie"), null, "frisch angelegt: noch keine Verlängerung");
  jetzt += 2 * 60 * 60 * 1000;
  const r2 = await lesen.request("/", { headers: { cookie } });
  assert.ok(r2.headers.get("set-cookie")?.includes("Max-Age"), "nach zwei Stunden: gleitend verlängert, Cookie neu geschrieben");
  assert.ok(Date.parse(zeilen(roh, "SELECT expires_at FROM konto__sitzung")[0].expires_at as string) > jetzt, "Ablauf in der Zukunft");
  // unbekannter Wert: kein Ergebnis, Cookie wird gelöscht
  const r3 = await lesen.request("/", { headers: { cookie: "mer_session=unbekannt" } });
  assert.equal(ergebnis[2], null);
  assert.ok(r3.headers.get("set-cookie")?.includes("Max-Age=0"), "Cookie gelöscht");
  // abgelaufen: Zeile und Cookie weg
  roh.prepare("UPDATE konto__sitzung SET expires_at = ?").run(new Date(jetzt - 1000).toISOString());
  await lesen.request("/", { headers: { cookie } });
  assert.equal(ergebnis[3], null);
  assert.equal(zahl(roh, "konto__sitzung"), 0, "abgelaufene Zeile gelöscht");
});
