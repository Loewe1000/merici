// Konto-Sitzung (server/konto/sitzung.ts, Plan 2.3, Paket 6b): Cookie-Attribute, Tabelle 2.3 Nr. 1a (Konto-Sitzung gegen Fach-Cookie),
// Frische der Zuordnung, Vorrang des Fach-Cookies, Sperre und Abmelde-Marke, Schalter aus = verhaltensgleich.
// Temporäre Gesamtdatei mit zwei Fach-Verbindungen, ohne @app.
//   npx tsx --test packages/kern/server/tests/konto-sitzung.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { kontoNachLogin } from "../konto/personen.ts";
import { abmeldeMarke, sperren } from "../konto/operationen.ts";
import { kontoCookieName } from "../konto/schalter.ts";
import {
  FRISCHE_TAGE, FRISCHE_TAGE_LEHRKRAFT, entscheideZugang, kontoKontext, kontoSchichtLaeuft, kontoSitzungStartHinweis, legeKontoSitzungAn,
  loescheKontoSitzungDesBrowsers, type FachZeileInfo, type KontoKontext, type Zugang,
} from "../konto/sitzung.ts";
import { KONTO_AN, fachMitKonto, fachVerbindung, legeFachPersonAn, neueGesamtdatei, rohVon, zahl, zeilen } from "./konto-hilfe.ts";
import type { FachDatabase } from "../fach-db/fach-database.ts";

const SITZUNG_AN = { ...KONTO_AN, KONTO_SITZUNG: "an" };
const SITZUNG_AUS = { ...KONTO_AN, KONTO_SITZUNG: "aus" };
const T0 = "2026-12-01T08:00:00.000Z";
const T0_MS = Date.parse(T0);
const TAG = 24 * 60 * 60 * 1000;

/**
 * Zwei Fächer. Person A (Kind „a“): in Mathe und Physik mit uuid. Person B (Kind „b“): nur in Mathe. „code“: Mathe-Kind ohne Konto-Person
 * (Code, Einladung, Demo oder lokaler Admin). „lehr“: Lehrkraft in Mathe mit Konto-Person.
 */
function welt() {
  const datei = neueGesamtdatei();
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  for (const id of ["a", "b", "code"]) legeFachPersonAn(mathe, id);
  legeFachPersonAn(mathe, "lehr", "Lehrkraft", "teacher");
  legeFachPersonAn(physik, "a");
  const login = (db: FachDatabase, userId: string, sub: string, uuid: string, rolle: "student" | "teacher" = "student") =>
    kontoNachLogin(db, { userId, rolle, sub, uuid }, { env: KONTO_AN, jetzt: T0 });
  login(mathe, "a", "sub-a", "uuid-a");
  login(physik, "a", "sub-a", "uuid-a");
  login(mathe, "b", "sub-b", "uuid-b");
  login(mathe, "lehr", "sub-l", "uuid-l", "teacher");
  const person = (db: FachDatabase, userId: string) => (rohVon(db).prepare("SELECT person_id FROM konto__zuordnung WHERE fach = ? AND user_id = ?").get(db.fach, userId) as { person_id: string }).person_id;
  return { datei, mathe, physik, roh: rohVon(mathe), personA: person(mathe, "a"), personB: person(mathe, "b"), personL: person(mathe, "lehr") };
}

/** Eine Hono-Anwendung, die entscheideZugang für eine vorgegebene Fach-Zeile und Zeit aufruft (das Cookie kommt aus dem Header) */
function entscheider(db: FachDatabase, env: Record<string, string>, secure = false) {
  const a = new Hono();
  const zustand: { zeile: FachZeileInfo | null; jetzt: number } = { zeile: null, jetzt: T0_MS };
  let k: KontoKontext | null = null;
  a.get("/z", (c) => {
    k = kontoKontext(db, secure, env);
    assert.ok(k, "Konto-Schicht läuft");
    const z = entscheideZugang(k, c, zustand.zeile, zustand.jetzt);
    // `sitzung` (Schlüssel der Konto-Sitzung) ist hier zufällig, konto-leerlauf.test.ts prüft die Verknüpfung
    return c.json({ ...z, sitzung: undefined });
  });
  const frage = async (cookie?: string): Promise<Zugang> => (await (await a.request("/z", { headers: cookie ? { cookie } : {} })).json()) as Zugang;
  return { frage, zustand };
}

/** Konto-Sitzung für `personId` ausstellen (über eine kleine Route, damit das Cookie wie im Betrieb entsteht); liefert das Set-Cookie und „name=wert“ */
async function meldeAn(db: FachDatabase, personId: string, env: Record<string, string>, opt: { secure?: boolean; jetzt?: number; uuid?: string | null } = {}) {
  const a = new Hono();
  let ok = false;
  a.post("/an", (c) => { ok = legeKontoSitzungAn(db, c, personId, { secure: opt.secure ?? false, env, jetzt: opt.jetzt ?? T0_MS, uuid: opt.uuid }); return c.text("x"); });
  const r = await a.request("/an", { method: "POST" });
  const setCookie = r.headers.get("set-cookie");
  return { ok, setCookie, cookie: setCookie ? setCookie.split(";")[0] : "" };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Cookie

test("Cookie mit Secure: __Host-mer_session, Path=/, HttpOnly, SameSite=Lax, Secure, kein Domain, Dauer aus KONTO_SESSION_DAYS", async () => {
  const w = welt();
  const { ok, setCookie } = await meldeAn(w.mathe, w.personA, { ...SITZUNG_AN, KONTO_SESSION_DAYS: "7" }, { secure: true });
  assert.equal(ok, true);
  assert.match(setCookie!, /^__Host-mer_session=[A-Za-z0-9_-]{43};/);
  assert.match(setCookie!, /Path=\//);
  assert.match(setCookie!, /HttpOnly/);
  assert.match(setCookie!, /SameSite=Lax/);
  assert.match(setCookie!, /;\s*Secure/);
  assert.doesNotMatch(setCookie!, /Domain=/i, "__Host- verlangt: kein Domain");
  assert.match(setCookie!, new RegExp(`Max-Age=${7 * 24 * 3600}(;|$)`));
  assert.equal(kontoCookieName(true), "__Host-mer_session");
});

test("Cookie ohne Secure (internes HTTP): mer_session ohne Präfix und ohne Secure; Standarddauer 30 Tage", async () => {
  const w = welt();
  const { setCookie } = await meldeAn(w.mathe, w.personA, SITZUNG_AN, { secure: false });
  assert.match(setCookie!, /^mer_session=/);
  assert.doesNotMatch(setCookie!, /Secure/i);
  assert.match(setCookie!, new RegExp(`Max-Age=${30 * 24 * 3600}(;|$)`));
  assert.equal(kontoCookieName(false), "mer_session");
});

test("Start warnt bei KONTO_SITZUNG=an mit PUBLIC_URL ohne https, sonst nicht", () => {
  const w = welt();
  assert.match(kontoSitzungStartHinweis(w.mathe, false, SITZUNG_AN)!, /kein https/);
  assert.equal(kontoSitzungStartHinweis(w.mathe, true, SITZUNG_AN), null);
  assert.equal(kontoSitzungStartHinweis(w.mathe, false, SITZUNG_AUS), null, "Sitzung aus: nichts zu warnen");
  assert.equal(kontoSitzungStartHinweis(w.mathe, false, {}), null, "Schicht aus: nichts zu warnen");
});

test("jeder Login stellt eine frische ID aus; in der Datenbank steht nur der Hash", async () => {
  const w = welt();
  const eins = await meldeAn(w.mathe, w.personA, SITZUNG_AN);
  const zwei = await meldeAn(w.mathe, w.personA, SITZUNG_AN);
  const id1 = eins.cookie.split("=")[1];
  const id2 = zwei.cookie.split("=")[1];
  assert.notEqual(id1, id2);
  const hashes = zeilen(w.roh, "SELECT id_hash, person_id, sliding FROM konto__sitzung");
  assert.equal(hashes.length, 2);
  for (const h of hashes) {
    assert.match(String(h.id_hash), /^[0-9a-f]{64}$/);
    assert.notEqual(h.id_hash, id1);
    assert.notEqual(h.id_hash, id2);
    assert.equal(h.person_id, w.personA);
    assert.equal(h.sliding, 1);
  }
});

test("keine Konto-Sitzung ohne KONTO_SITZUNG=an im Fach, für gesperrte und für unbekannte Personen; die uuid der Claims wird mitgeführt", async () => {
  const w = welt();
  const aus = await meldeAn(w.mathe, w.personA, SITZUNG_AUS);
  assert.equal(aus.ok, false);
  assert.equal(aus.setCookie, null);
  const ohneSchicht = await meldeAn(w.mathe, w.personA, {});
  assert.equal(ohneSchicht.ok, false);
  const unbekannt = await meldeAn(w.mathe, "gibt-es-nicht", SITZUNG_AN);
  assert.equal(unbekannt.ok, false);
  assert.equal(zahl(w.roh, "konto__sitzung"), 0);

  const mit = await meldeAn(w.mathe, w.personA, SITZUNG_AN, { uuid: "UUID-A" });
  assert.equal(mit.ok, true);
  assert.equal((w.roh.prepare("SELECT uuid FROM konto__sitzung").get() as { uuid: string }).uuid, "UUID-A");

  sperren(w.roh, w.personA);
  const gesperrt = await meldeAn(w.mathe, w.personA, SITZUNG_AN);
  assert.equal(gesperrt.ok, false, "eine gesperrte Person bekommt keine Konto-Sitzung");
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Tabelle 2.3 Nr. 1a

test("Tabelle 1a, Zeile 1: Konto-Sitzung und Fach-Cookie derselben Konto-Person: das Fach-Cookie gilt (Vorrang)", async () => {
  const w = welt();
  const { cookie } = await meldeAn(w.mathe, w.personA, SITZUNG_AN);
  const e = entscheider(w.mathe, SITZUNG_AN);
  e.zustand.zeile = { userId: "a", angelegt: T0 };
  assert.deepEqual(await e.frage(cookie), { verwende: "fach" });
});

test("Tabelle 1a, Zeile 2: Fach-Cookie einer anderen Konto-Person: es gilt die Konto-Sitzung, das Fach-Cookie wird verworfen", async () => {
  const w = welt();
  const { cookie } = await meldeAn(w.mathe, w.personA, SITZUNG_AN);
  const e = entscheider(w.mathe, SITZUNG_AN);
  e.zustand.zeile = { userId: "b", angelegt: T0 };
  assert.deepEqual(await e.frage(cookie), { verwende: "konto", userId: "a", verwirfFach: true });
});

test("Tabelle 1a, Zeile 3 und 4: Fach-Cookie ohne Konto-Person: älter als die Konto-Sitzung wird verworfen, jünger gilt", async () => {
  const w = welt();
  const { cookie } = await meldeAn(w.mathe, w.personA, SITZUNG_AN);
  const e = entscheider(w.mathe, SITZUNG_AN);
  // Kind B hat gestern per Code ein Cookie hinterlassen, Kind A meldet sich heute per IServ an
  e.zustand.zeile = { userId: "code", angelegt: new Date(T0_MS - TAG).toISOString() };
  assert.deepEqual(await e.frage(cookie), { verwende: "konto", userId: "a", verwirfFach: true });
  // nach der Konto-Anmeldung ausgestellt (z. B. Code-Login der Person im selben Browser danach): das Fach-Cookie gilt
  e.zustand.zeile = { userId: "code", angelegt: new Date(T0_MS + 60_000).toISOString() };
  e.zustand.jetzt = T0_MS + 120_000;
  assert.deepEqual(await e.frage(cookie), { verwende: "fach" });
  // gleichzeitig (nicht älter) gilt ebenfalls das Fach-Cookie
  e.zustand.zeile = { userId: "code", angelegt: T0 };
  assert.deepEqual(await e.frage(cookie), { verwende: "fach" });
});

test("Tabelle 1a, letzte Zeile: ohne Konto-Sitzung gilt das Fach-Cookie wie heute, ohne beides niemand", async () => {
  const w = welt();
  const e = entscheider(w.mathe, SITZUNG_AN);
  e.zustand.zeile = { userId: "a", angelegt: T0 };
  assert.deepEqual(await e.frage(), { verwende: "fach" });
  e.zustand.zeile = { userId: "code", angelegt: T0 };
  assert.deepEqual(await e.frage(), { verwende: "fach" });
  e.zustand.zeile = null;
  assert.deepEqual(await e.frage(), { verwende: "keinen", verwirfFach: false });
});

test("ein unbekanntes oder abgelaufenes Konto-Cookie gilt als keine Konto-Sitzung und wird aufgeräumt", async () => {
  const w = welt();
  const e = entscheider(w.mathe, SITZUNG_AN);
  e.zustand.zeile = { userId: "a", angelegt: T0 };
  assert.deepEqual(await e.frage("mer_session=erfunden"), { verwende: "fach" });
  const { cookie } = await meldeAn(w.mathe, w.personA, SITZUNG_AN);
  e.zustand.jetzt = T0_MS + 31 * TAG; // nach den 30 Tagen der Konto-Sitzung
  e.zustand.zeile = null;
  assert.deepEqual(await e.frage(cookie), { verwende: "keinen", verwirfFach: false });
  assert.equal(zahl(w.roh, "konto__sitzung"), 0, "die abgelaufene Zeile ist gelöscht");
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Frische

test("Frische: Zugang über die Konto-Sitzung ohne Fach-Cookie nur mit frischer Zuordnung (Kind 7 Tage, Lehrkraft 1 Tag)", async () => {
  assert.equal(FRISCHE_TAGE, 7);
  assert.equal(FRISCHE_TAGE_LEHRKRAFT, 1);
  const w = welt();
  const kind = await meldeAn(w.mathe, w.personA, SITZUNG_AN);
  const lehr = await meldeAn(w.mathe, w.personL, SITZUNG_AN);
  const e = entscheider(w.mathe, SITZUNG_AN);
  e.zustand.jetzt = T0_MS + 6 * TAG;
  assert.deepEqual(await e.frage(kind.cookie), { verwende: "konto", userId: "a", verwirfFach: false }, "Kind nach 6 Tagen frisch");
  assert.deepEqual(await e.frage(lehr.cookie), { verwende: "keinen", verwirfFach: false }, "Lehrkraft nach 6 Tagen nicht mehr frisch");
  e.zustand.jetzt = T0_MS + 23 * 3600 * 1000;
  assert.deepEqual(await e.frage(lehr.cookie), { verwende: "konto", userId: "lehr", verwirfFach: false }, "Lehrkraft nach 23 Stunden frisch");
  e.zustand.jetzt = T0_MS + 8 * TAG;
  assert.deepEqual(await e.frage(kind.cookie), { verwende: "keinen", verwirfFach: false }, "Kind nach 8 Tagen nicht mehr frisch: stille Anmeldung nötig");
});

test("Frische gilt nur ohne Fach-Cookie: ein gültiges Fach-Cookie derselben Person löst nach 8 Tagen keinen Umweg aus", async () => {
  const w = welt();
  const { cookie } = await meldeAn(w.mathe, w.personA, SITZUNG_AN);
  const e = entscheider(w.mathe, SITZUNG_AN);
  e.zustand.jetzt = T0_MS + 8 * TAG;
  e.zustand.zeile = { userId: "a", angelegt: T0 };
  assert.deepEqual(await e.frage(cookie), { verwende: "fach" });
});

test("Frische: ein erneuter IServ-Login (claims_stand) macht die Zuordnung wieder frisch", async () => {
  const w = welt();
  const { cookie } = await meldeAn(w.mathe, w.personA, SITZUNG_AN);
  const e = entscheider(w.mathe, SITZUNG_AN);
  e.zustand.jetzt = T0_MS + 8 * TAG;
  assert.equal((await e.frage(cookie)).verwende, "keinen");
  kontoNachLogin(w.mathe, { userId: "a", rolle: "student", sub: "sub-a", uuid: "uuid-a" }, { env: KONTO_AN, jetzt: new Date(T0_MS + 7 * TAG + 1000).toISOString() });
  assert.deepEqual(await e.frage(cookie), { verwende: "konto", userId: "a", verwirfFach: false });
});

test("Zuordnung ohne Fach-Person (gelöscht): kein Zugang über die Konto-Sitzung", async () => {
  const w = welt();
  const { cookie } = await meldeAn(w.mathe, w.personA, SITZUNG_AN);
  w.mathe.exec("PRAGMA foreign_keys = OFF");
  w.mathe.prepare("DELETE FROM users WHERE id = 'a'").run();
  const e = entscheider(w.mathe, SITZUNG_AN);
  assert.deepEqual(await e.frage(cookie), { verwende: "keinen", verwirfFach: false });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Sperre und Abmelde-Marke

test("gesperrte Person: Fach-Cookie und Konto-Sitzung gelten nicht, die Fach-Zeile wird verworfen", async () => {
  const w = welt();
  const { cookie } = await meldeAn(w.mathe, w.personA, SITZUNG_AN);
  sperren(w.roh, w.personA);
  const e = entscheider(w.mathe, SITZUNG_AN);
  e.zustand.zeile = { userId: "a", angelegt: T0 };
  assert.deepEqual(await e.frage(cookie), { verwende: "keinen", verwirfFach: true });
  assert.equal(zahl(w.roh, "konto__sitzung"), 0, "sperren löscht die Konto-Sitzungen");
});

test("Sperre wirkt auch mit KONTO_SITZUNG=aus (ein Ausschalten hebt keine Sperre auf)", async () => {
  const w = welt();
  sperren(w.roh, w.personA);
  const e = entscheider(w.mathe, SITZUNG_AUS);
  e.zustand.zeile = { userId: "a", angelegt: T0 };
  assert.deepEqual(await e.frage(), { verwende: "keinen", verwirfFach: true });
  // eine Person ohne Zuordnung (Code) trifft keine Konto-Sperre
  e.zustand.zeile = { userId: "code", angelegt: T0 };
  assert.deepEqual(await e.frage(), { verwende: "fach" });
});

test("Abmelde-Marke: eine Fach-Zeile älter als die Marke gilt nicht, eine jüngere schon; wirkt auch mit KONTO_SITZUNG=aus", async () => {
  const w = welt();
  abmeldeMarke(w.roh, w.personA, new Date(T0_MS + 1000).toISOString());
  for (const env of [SITZUNG_AN, SITZUNG_AUS]) {
    const e = entscheider(w.mathe, env);
    e.zustand.zeile = { userId: "a", angelegt: T0 };
    assert.deepEqual(await e.frage(), { verwende: "keinen", verwirfFach: true }, JSON.stringify(env));
    e.zustand.zeile = { userId: "a", angelegt: new Date(T0_MS + 2000).toISOString() };
    assert.deepEqual(await e.frage(), { verwende: "fach" }, JSON.stringify(env));
  }
});

test("Konto-Sitzung vor der Abmelde-Marke gilt nicht und wird gelöscht", async () => {
  const w = welt();
  const { cookie } = await meldeAn(w.mathe, w.personA, SITZUNG_AN);
  abmeldeMarke(w.roh, w.personA, new Date(T0_MS + 1000).toISOString());
  const e = entscheider(w.mathe, SITZUNG_AN);
  e.zustand.jetzt = T0_MS + 5000;
  assert.deepEqual(await e.frage(cookie), { verwende: "keinen", verwirfFach: false });
  assert.equal(zahl(w.roh, "konto__sitzung"), 0);
});

test("zusammengeführte Person: die Konto-Sitzung der aufgegebenen Person gilt für die Zielperson", async () => {
  const w = welt();
  legeFachPersonAn(w.physik, "c");
  kontoNachLogin(w.physik, { userId: "c", rolle: "student", sub: "sub-c", uuid: "uuid-c" }, { env: KONTO_AN, jetzt: T0 });
  const personC = (w.roh.prepare("SELECT person_id FROM konto__zuordnung WHERE fach = 'physik' AND user_id = 'c'").get() as { person_id: string }).person_id;
  const { cookie } = await meldeAn(w.mathe, personC, SITZUNG_AN);
  // C geht in B auf (B hat nur Mathe, C nur Physik): die Zuordnung zieht um, die alte Person verweist auf die Zielperson
  w.roh.exec(`UPDATE konto__zuordnung SET person_id = '${w.personB}' WHERE person_id = '${personC}'`);
  w.roh.exec(`UPDATE konto__person SET merged_into = '${w.personB}' WHERE id = '${personC}'`);
  const e = entscheider(w.mathe, SITZUNG_AN);
  e.zustand.zeile = { userId: "b", angelegt: T0 };
  assert.deepEqual(await e.frage(cookie), { verwende: "fach" }, "die Fach-Person b gehört zur Zielperson der Sitzung");
  e.zustand.zeile = null;
  assert.deepEqual(await e.frage(cookie), { verwende: "konto", userId: "b", verwirfFach: false });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Löschen beim Login und Schalter aus = verhaltensgleich

test("Login einer anderen Anmeldeform löscht die Konto-Sitzung des Browsers (Zeile und Cookie), auch bei KONTO_SITZUNG=aus im Fach", async () => {
  const w = welt();
  const { cookie } = await meldeAn(w.mathe, w.personA, SITZUNG_AN);
  assert.equal(zahl(w.roh, "konto__sitzung"), 1);
  const a = new Hono();
  a.post("/login", (c) => { loescheKontoSitzungDesBrowsers(w.mathe, c, false, SITZUNG_AUS); return c.text("x"); });
  const r = await a.request("/login", { method: "POST", headers: { cookie } });
  assert.equal(zahl(w.roh, "konto__sitzung"), 0, "die Konto-Sitzung der Vorperson ist weg");
  assert.match(r.headers.get("set-cookie") ?? "", /mer_session=;/);
  assert.match(r.headers.get("set-cookie") ?? "", /Max-Age=0|Expires=Thu, 01 Jan 1970/);
});

test("Schalter aus = verhaltensgleich: ohne KONTO_SCHICHT oder ohne zweites Fach gibt es keinen Konto-Zusammenhang und keine Zeile, kein Cookie", async () => {
  const datei = neueGesamtdatei();
  const db = fachVerbindung(datei, "mathe");
  legeFachPersonAn(db, "a");
  assert.equal(kontoKontext(db, true, {}), null, "Schicht aus");
  assert.equal(kontoKontext(db, true, { KONTO_SCHICHT: "an", FAECHER: "mathe" }), null, "nur ein Fach");
  assert.equal(kontoKontext(db, true, { KONTO_SCHICHT: "an", FAECHER: "mathe,physik" }), null, "an, aber das Schema fehlt (nie angelegt)");
  assert.equal(kontoSchichtLaeuft(db, true, SITZUNG_AN), false);
  const a = new Hono();
  a.post("/an", (c) => c.json({ ok: legeKontoSitzungAn(db, c, "irgendwer", { secure: true, env: SITZUNG_AN }) }));
  a.post("/weg", (c) => { loescheKontoSitzungDesBrowsers(db, c, true, SITZUNG_AN); return c.text("x"); });
  const r = await a.request("/an", { method: "POST" });
  assert.deepEqual(await r.json(), { ok: false });
  assert.equal(r.headers.get("set-cookie"), null);
  const weg = await a.request("/weg", { method: "POST", headers: { cookie: "__Host-mer_session=x" } });
  assert.equal(weg.headers.get("set-cookie"), null, "ohne Schicht rührt das Löschen kein Cookie an");
  const tabellen = rohVon(db).prepare("SELECT name FROM sqlite_master WHERE name LIKE 'konto\\_\\_%' ESCAPE '\\'").all();
  assert.equal(tabellen.length, 0, "nichts angelegt");
});

test("KONTO_SITZUNG=aus mit laufender Schicht: eine vorhandene Konto-Sitzung wird nicht angenommen (Fach-Cookie wie heute)", async () => {
  const w = welt();
  const { cookie } = await meldeAn(w.mathe, w.personA, SITZUNG_AN);
  const e = entscheider(w.mathe, SITZUNG_AUS);
  e.zustand.zeile = null;
  assert.deepEqual(await e.frage(cookie), { verwende: "keinen", verwirfFach: false }, "ohne Fach-Cookie kein Zugang über das Konto");
  e.zustand.zeile = { userId: "b", angelegt: T0 };
  assert.deepEqual(await e.frage(cookie), { verwende: "fach" }, "ein fremdes Fach-Cookie wird nicht gegen die Konto-Sitzung verworfen");
  assert.equal(zahl(w.roh, "konto__sitzung"), 1, "die Zeile bleibt für die Fächer mit „an“ unberührt");
});
