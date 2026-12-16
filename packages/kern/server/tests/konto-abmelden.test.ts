// Abmelden im Fach (server/konto/abmelden.ts), Sperre und Entzug (server/konto/sitzung.ts) ohne @app: Reihenfolge Marke vor Beenden,
// Cookie-Löschung auf Unterpfaden, mit Domain-Varianten und für die anderen Fächer, Code-Kinder unberührt, Schicht aus = nur `beende`,
// fail-closed bei gestörter Prüfung.
//   npx tsx --test packages/kern/server/tests/konto-abmelden.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Hono } from "hono";
import { HttpError } from "../errors.ts";
import { meldeAb } from "../konto/abmelden.ts";
import { aboAnmeldungBeendet, merkeAboAnmeldung } from "../konto/leerlauf.ts";
import { kontoNachLogin } from "../konto/personen.ts";
import { sperren } from "../konto/operationen.ts";
import { FACH_COOKIES, kontoCookieName } from "../konto/schalter.ts";
import {
  GESPERRT_HINWEIS, entzieheKontoSitzungen, fachPersonGesperrt, kontoKontext, kontoPruefung, legeKontoSitzungAn, loescheAbgelaufeneKontoSitzungen, weigereGesperrte,
} from "../konto/sitzung.ts";
import { KONTO_AN, fachMitKonto, fachVerbindung, legeFachPersonAn, neueGesamtdatei, rohVon, zahl, zeilen } from "./konto-hilfe.ts";
import type { FachDatabase } from "../fach-db/fach-database.ts";

const SITZUNG_AN = { ...KONTO_AN, KONTO_SITZUNG: "an" };
const SITZUNG_AUS = { ...KONTO_AN, KONTO_SITZUNG: "aus" };
const T0 = "2026-12-01T08:00:00.000Z";
const FACH_COOKIE = "mm_session";
const URL_MIT_DOMAIN = "https://lernen.example.org/mathe";

function welt() {
  const datei = neueGesamtdatei();
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  for (const id of ["a", "code"]) legeFachPersonAn(mathe, id);
  legeFachPersonAn(physik, "a");
  for (const db of [mathe, physik]) kontoNachLogin(db, { userId: "a", rolle: "student", sub: "sub-a", uuid: "uuid-a" }, { env: KONTO_AN, jetzt: T0 });
  const roh = rohVon(mathe);
  const personA = (roh.prepare("SELECT person_id FROM konto__zuordnung WHERE fach = 'mathe' AND user_id = 'a'").get() as { person_id: string }).person_id;
  return { datei, mathe, physik, roh, personA };
}

/** Konto-Sitzung ausstellen und das Cookie liefern */
async function konto(db: FachDatabase, personId: string, env: Record<string, string>, secure = false): Promise<string> {
  const a = new Hono();
  a.post("/", (c) => { legeKontoSitzungAn(db, c, personId, { secure, env }); return c.text("x"); });
  return (await a.request("/", { method: "POST" })).headers.get("set-cookie")!.split(";")[0];
}

interface Aufruf { userId: string | null; env: Record<string, string>; secure?: boolean; publicUrl?: string; fachCookie?: string | undefined; cookie?: string; ueberall?: boolean }

/** meldeAb („Überall abmelden“, mit ueberall: false „Abmelden“) in einer Mini-App; `beende` löscht die Fach-Zeile wie destroySession und merkt sich, ob die Marke schon stand */
async function melde(db: FachDatabase, o: Aufruf) {
  const reihenfolge: string[] = [];
  const a = new Hono();
  a.post("/logout", (c) => {
    const personen = meldeAb(db, c, {
      userId: o.userId, secure: o.secure ?? false, env: o.env, ueberall: o.ueberall ?? true, publicUrl: o.publicUrl, fachCookie: "fachCookie" in o ? o.fachCookie : FACH_COOKIE,
      beende: () => {
        const schema = rohVon(db).prepare("SELECT 1 AS x FROM sqlite_master WHERE name = 'konto__abmeldung'").get();
        if (!schema) reihenfolge.push("ohne-konto");
        else reihenfolge.push(`marke:${zahl(rohVon(db), "konto__abmeldung")}`, `konto-sitzungen:${zahl(rohVon(db), "konto__sitzung")}`);
        db.prepare("DELETE FROM sessions").run();
      },
    });
    return c.json({ personen });
  });
  const r = await a.request("/logout", { method: "POST", headers: o.cookie ? { cookie: o.cookie } : {} });
  return { r, reihenfolge, personen: (await r.json()) as { personen: string[] }, cookies: r.headers.getSetCookie() };
}

const loeschZeilen = (cookies: string[], name: string) => cookies.filter((z) => z.startsWith(`${name}=;`) && /Max-Age=0/i.test(z));
const pfadeVon = (zeilen_: string[]) => zeilen_.map((z) => /Path=([^;]+)/i.exec(z)?.[1]);
const domainVon = (zeilen_: string[]) => zeilen_.map((z) => /Domain=([^;]+)/i.exec(z)?.[1] ?? null);

test("Abmelden: die Marke steht, bevor die Fach-Sitzung beendet wird, und die Konto-Sitzungen sind dann schon weg", async () => {
  const w = welt();
  const cookie = await konto(w.mathe, w.personA, SITZUNG_AN);
  assert.equal(zahl(w.roh, "konto__sitzung"), 1);
  const e = await melde(w.mathe, { userId: "a", env: SITZUNG_AN, cookie });
  assert.deepEqual(e.reihenfolge, ["marke:1", "konto-sitzungen:0"], "Marke und Konto-Sitzungen zuerst, dann beende");
  assert.deepEqual(e.personen.personen, [w.personA]);
  assert.equal(zahl(w.roh, "konto__abmeldung"), 1);
});

test("Abmelden: die Person kommt aus der Konto-Sitzung dieses Browsers auch ohne Fach-Person der Anfrage (abgelaufenes Fach-Cookie)", async () => {
  const w = welt();
  const cookie = await konto(w.mathe, w.personA, SITZUNG_AN);
  const e = await melde(w.mathe, { userId: null, env: SITZUNG_AN, cookie });
  assert.deepEqual(e.personen.personen, [w.personA]);
  assert.equal(zahl(w.roh, "konto__sitzung"), 0);
});

test("Abmelden: Fach-Cookie auf Wurzel-Varianten, dem Basispfad und den bekannten Unterpfaden, mit Domain-Varianten, plus die Fach-Cookies der anderen Fächer", async () => {
  const w = welt();
  const cookie = await konto(w.mathe, w.personA, SITZUNG_AN, true);
  const e = await melde(w.mathe, { userId: "a", env: SITZUNG_AN, secure: true, publicUrl: URL_MIT_DOMAIN, cookie });
  const eigen = loeschZeilen(e.cookies, FACH_COOKIE);
  const pfade = new Set(pfadeVon(eigen));
  for (const p of ["/mathe", "/mathe/", "/mathe/api", "/mathe/auth", "/mathe/auth/iserv", "/mathe/api/auth"]) assert.ok(pfade.has(p), `Pfad ${p}`);
  assert.ok(!pfade.has("/") || domainVon(eigen.filter((z) => /Path=\/(;|$)/.test(z))).every((d) => d !== null), "Path=/ ohne Domain löscht destroySession, nicht meldeAb");
  const domains = new Set(domainVon(eigen));
  assert.ok(domains.has("lernen.example.org") && domains.has("example.org") && domains.has(null), "Host, Elterndomain und ohne Domain");
  for (const zeile of eigen) assert.match(zeile, /;\s*Secure/, "mit Secure wie das Cookie");
  // die anderen Fächer: Path=/, ohne und mit Domain-Varianten
  for (const fremd of FACH_COOKIES.filter((n) => n !== FACH_COOKIE)) {
    const z = loeschZeilen(e.cookies, fremd);
    assert.ok(z.length >= 3, `${fremd} gelöscht (ohne Domain, Host, Elterndomain)`);
    assert.ok(pfadeVon(z).every((p) => p === "/"));
  }
  assert.equal(loeschZeilen(e.cookies, FACH_COOKIE).length, eigen.length);
});

test("Abmelden: ohne publicUrl bleibt es bei Path=/ für die anderen Fächer und den bekannten Pfaden des eigenen", async () => {
  const w = welt();
  const cookie = await konto(w.mathe, w.personA, SITZUNG_AN);
  const e = await melde(w.mathe, { userId: "a", env: SITZUNG_AN, cookie });
  for (const fremd of FACH_COOKIES.filter((n) => n !== FACH_COOKIE)) assert.equal(loeschZeilen(e.cookies, fremd).length, 1);
});

test("Abmelden eines Code-Kindes ohne Konto-Person: keine Marke, keine fremden Cookies, nur `beende`", async () => {
  const w = welt();
  const e = await melde(w.mathe, { userId: "code", env: SITZUNG_AN, publicUrl: URL_MIT_DOMAIN });
  assert.deepEqual(e.personen.personen, []);
  assert.equal(zahl(w.roh, "konto__abmeldung"), 0);
  assert.deepEqual(e.cookies, []);
  assert.deepEqual(e.reihenfolge, ["marke:0", "konto-sitzungen:0"]);
});

test("„Überall abmelden“ ohne Konto-Person beendet die Push-Abos dieses Geräts wie „Abmelden“", async () => {
  for (const ueberall of [true, false]) {
    const w = welt();
    const k = kontoKontext(w.mathe, false, SITZUNG_AN)!;
    const abo = (wert: string) => `https://push.example/${wert}`;
    for (const wert of ["hier", "anderes"]) merkeAboAnmeldung(k, "mathe", abo(wert), { sitzung: null, fachSitzung: crypto.createHash("sha256").update(wert).digest("hex") });
    await melde(w.mathe, { userId: "code", env: SITZUNG_AN, cookie: `${FACH_COOKIE}=hier`, ueberall });
    assert.deepEqual([aboAnmeldungBeendet(k, "mathe", abo("hier")), aboAnmeldungBeendet(k, "mathe", abo("anderes"))], [true, false], `ueberall: ${ueberall}`);
    assert.equal(zahl(w.roh, "konto__abmeldung"), 0);
  }
});

test("Abmelden mit KONTO_SITZUNG=aus: keine Marke (nur dieser Browser wie vorher), Cookies der anderen Fächer nein", async () => {
  const w = welt();
  const e = await melde(w.mathe, { userId: "a", env: SITZUNG_AUS, publicUrl: URL_MIT_DOMAIN });
  assert.deepEqual(e.personen.personen, []);
  assert.equal(zahl(w.roh, "konto__abmeldung"), 0, "Stufe „Schicht an“: Abmelden erreicht weder andere Geräte noch andere Fächer");
  assert.deepEqual(e.reihenfolge, ["marke:0", "konto-sitzungen:0"]);
  assert.deepEqual(e.cookies, []);
});

test("Abmelden mit KONTO_SITZUNG=aus: die Fach-Sitzung desselben Kindes in Physik (anderes Gerät) gilt weiter, eine alte Marke dagegen wirkt", async () => {
  const w = welt();
  const { entscheideZugang, kontoKontext } = await import("../konto/sitzung.ts");
  const { abmeldeMarke } = await import("../konto/operationen.ts");
  await melde(w.mathe, { userId: "a", env: SITZUNG_AUS });
  const k = kontoKontext(w.physik, false, SITZUNG_AUS)!;
  const a = new Hono();
  let urteil = "";
  a.get("/", (c) => { urteil = entscheideZugang(k, c, { userId: "a", angelegt: T0 }).verwende; return c.text("x"); });
  await a.request("/");
  assert.equal(urteil, "fach");
  // eine Marke aus der Zeit mit KONTO_SITZUNG=an bleibt wirksam (Ausschalten hebt keine Abmeldung auf)
  abmeldeMarke(w.roh, w.personA, "2026-12-02T08:00:00.000Z");
  await a.request("/");
  assert.equal(urteil, "keinen");
});

test("Abmelden ohne Konto-Schicht: genau `beende`, keine Zeile, kein Cookie", async () => {
  const datei = neueGesamtdatei();
  const db = fachVerbindung(datei, "mathe");
  legeFachPersonAn(db, "a");
  const e = await melde(db, { userId: "a", env: {}, publicUrl: URL_MIT_DOMAIN });
  assert.deepEqual(e.personen.personen, []);
  assert.deepEqual(e.cookies, []);
  assert.deepEqual(e.reihenfolge, ["ohne-konto"]);
  const tabellen = rohVon(db).prepare("SELECT name FROM sqlite_master WHERE name LIKE 'konto\\_\\_%' ESCAPE '\\'").all();
  assert.equal(tabellen.length, 0);
});

test("Abmelden ohne Namen des Fach-Cookies: Marke und `beende`, kein Löschen auf Unterpfaden", async () => {
  const w = welt();
  const e = await melde(w.mathe, { userId: "a", env: SITZUNG_AN, fachCookie: undefined, publicUrl: URL_MIT_DOMAIN });
  assert.deepEqual(e.personen.personen, [w.personA]);
  assert.deepEqual(e.cookies, []);
});

test("Abmelden: eine gestörte Prüfung gibt 503, ohne `beende` (fail-closed) und ohne halbe Marke", async () => {
  const w = welt();
  const cookie = await konto(w.mathe, w.personA, SITZUNG_AN);
  // die Tabelle der Marken verschwindet (nach dem ersten Zugriff ist das Schema der Verbindung bekannt)
  await melde(w.mathe, { userId: "a", env: SITZUNG_AN, cookie });
  w.roh.exec("PRAGMA foreign_keys = OFF; DROP TABLE konto__abmeldung");
  const a = new Hono();
  let beendet = false;
  a.post("/logout", (c) => { meldeAb(w.mathe, c, { userId: "a", secure: false, ueberall: true, env: SITZUNG_AN, beende: () => { beendet = true; } }); return c.text("x"); });
  a.onError((e, c) => c instanceof Object && e instanceof HttpError ? c.json({ error: e.message }, e.status) : c.json({ error: "?" }, 500));
  const r = await a.request("/logout", { method: "POST" });
  assert.equal(r.status, 503);
  assert.equal(beendet, false);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Sperre, Entzug, Aufräumen

test("fachPersonGesperrt und weigereGesperrte: nur mit Schicht und Zuordnung, 403 mit dem Hinweistext", () => {
  const w = welt();
  assert.equal(fachPersonGesperrt(w.mathe, "a", SITZUNG_AN), false);
  sperren(w.roh, w.personA);
  assert.equal(fachPersonGesperrt(w.mathe, "a", SITZUNG_AN), true);
  assert.equal(fachPersonGesperrt(w.mathe, "a", SITZUNG_AUS), true, "KONTO_SITZUNG aus hebt nichts auf");
  assert.equal(fachPersonGesperrt(w.mathe, "a", {}), false, "ohne Schicht keine Prüfung (verhaltensgleich)");
  assert.equal(fachPersonGesperrt(w.mathe, "code", SITZUNG_AN), false, "ohne Zuordnung erreicht keine Konto-Sperre");
  assert.equal(fachPersonGesperrt(w.mathe, "gibt-es-nicht", SITZUNG_AN), false);
  process.env.KONTO_SCHICHT = "an"; process.env.FAECHER = KONTO_AN.FAECHER;
  try {
    assert.throws(() => weigereGesperrte(w.mathe, "a"), (e) => e instanceof HttpError && e.status === 403 && e.message === GESPERRT_HINWEIS);
    assert.doesNotThrow(() => weigereGesperrte(w.mathe, "code"));
  } finally { delete process.env.KONTO_SCHICHT; delete process.env.FAECHER; }
  assert.doesNotMatch(GESPERRT_HINWEIS, /—| – /);
});

test("fail-closed: Scheitert die Prüfung selbst, kommt ein 503 und nie ein stilles Durchlassen; HttpError und Datenbank-besetzt gehen durch", () => {
  const w = welt();
  fachPersonGesperrt(w.mathe, "a", SITZUNG_AN); // Schema der Verbindung bekannt
  w.roh.exec("PRAGMA foreign_keys = OFF; ALTER TABLE konto__person RENAME TO konto__person_weg");
  assert.throws(() => fachPersonGesperrt(w.mathe, "a", SITZUNG_AN), (e) => e instanceof HttpError && e.status === 503);
  assert.throws(() => kontoPruefung(() => { throw new HttpError(403, "x"); }), (e) => e instanceof HttpError && e.status === 403);
  const besetzt = Object.assign(new Error("database is locked"), { code: "ERR_SQLITE_ERROR", errcode: 5 });
  assert.throws(() => kontoPruefung(() => { throw besetzt; }), (e) => e === besetzt || (e as Error).message === "database is locked");
});

test("Entzug: löscht die Konto-Sitzungen der Konto-Person dieser Fach-Person, nur dieser; ohne Zuordnung oder Schicht ohne Wirkung", async () => {
  const w = welt();
  legeFachPersonAn(w.mathe, "b");
  kontoNachLogin(w.mathe, { userId: "b", rolle: "student", sub: "sub-b", uuid: "uuid-b" }, { env: KONTO_AN, jetzt: T0 });
  const personB = (w.roh.prepare("SELECT person_id FROM konto__zuordnung WHERE user_id = 'b'").get() as { person_id: string }).person_id;
  await konto(w.mathe, w.personA, SITZUNG_AN);
  await konto(w.mathe, w.personA, SITZUNG_AN);
  await konto(w.mathe, personB, SITZUNG_AN);
  assert.equal(zahl(w.roh, "konto__sitzung"), 3);
  assert.equal(entzieheKontoSitzungen(w.mathe, "code", SITZUNG_AN), 0);
  assert.equal(entzieheKontoSitzungen(w.mathe, "a", {}), 0, "ohne Schicht nichts");
  assert.equal(zahl(w.roh, "konto__sitzung"), 3);
  assert.equal(entzieheKontoSitzungen(w.mathe, "a", SITZUNG_AUS), 2, "auch bei KONTO_SITZUNG=aus (Entzug läuft immer)");
  assert.deepEqual(zeilen(w.roh, "SELECT person_id FROM konto__sitzung").map((z) => z.person_id), [personB]);
});

test("Aufräumen: nur abgelaufene Konto-Sitzungen, ohne Schicht nichts", async () => {
  const w = welt();
  await konto(w.mathe, w.personA, SITZUNG_AN);
  await konto(w.mathe, w.personA, SITZUNG_AN);
  w.roh.prepare("UPDATE konto__sitzung SET expires_at = ? WHERE rowid = (SELECT min(rowid) FROM konto__sitzung)").run("2020-01-01T00:00:00.000Z");
  assert.equal(loescheAbgelaufeneKontoSitzungen(w.mathe, new Date(), {}), 0);
  assert.equal(loescheAbgelaufeneKontoSitzungen(w.mathe, new Date(), SITZUNG_AN), 1);
  assert.equal(zahl(w.roh, "konto__sitzung"), 1);
  assert.equal(kontoCookieName(false), "mer_session");
});
