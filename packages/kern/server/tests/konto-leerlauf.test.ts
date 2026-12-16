// Abmelden nach Inaktivität, „Abmelden“ ohne Marke und Push-Abo je Gerät (server/konto/leerlauf.ts, aktivitaet.ts, sitzung.ts, abmelden.ts; Paket 19)
// ohne @app, mit zwei Fächern in einer Datei und einer gestellten Uhr: Ablauf trotz Hintergrund-Abfragen, zwei Tabs und zwei Fächer, Haken, installierte
// App, Code, laufende Sitzungen beim Einschalten, Schalter aus, Einzel-Container, Migration eines älteren Schemas.
//   npx tsx --test packages/kern/server/tests/konto-leerlauf.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { Hono } from "hono";
import { getCookie } from "hono/cookie";
import type { FachDatabase } from "../fach-db/fach-database.ts";
import type { AktivitaetStand } from "../../src/shared/konto-types.ts";
import { meldeAb } from "../konto/abmelden.ts";
import { aktivitaet, merkeAboDerAnfrage } from "../konto/aktivitaet.ts";
import { aboAnmeldungBeendet, endeteDurchLeerlauf, leerlaufInDieserAnfrage, verknuepfeFachSitzung } from "../konto/leerlauf.ts";
import { pruefePushAbos } from "../konto/push-pruefung.ts";
import { kontoNachLogin } from "../konto/personen.ts";
import { kontoLeerlaufMinuten, kontoLeerlaufUngueltig } from "../konto/schalter.ts";
import { ensureKontoSchema, KONTO_SCHEMA_VERSION } from "../konto/schema.ts";
import { entscheideZugang, kontoKontext, kontoSitzungDesBrowsers, legeKontoSitzungAn, loescheAbgelaufeneKontoSitzungen, loescheKontoSitzungDesBrowsers, merkeFachAnmeldung } from "../konto/sitzung.ts";
import { KONTO_AN, fachMitKonto, fachVerbindung, legeFachPersonAn, neueGesamtdatei, rohVon, zahl, zeilen } from "./konto-hilfe.ts";

const AN = { ...KONTO_AN, KONTO_SITZUNG: "an", KONTO_LEERLAUF_MINUTEN: "45" };
const OHNE_FRIST = { ...KONTO_AN, KONTO_SITZUNG: "an" };
const COOKIE: Record<string, string> = { mathe: "mm_session", physik: "ae_session" };
const MIN = 60_000;
const TAG = 24 * 60 * MIN;
const T0 = Date.now();
const iso = (ms: number) => new Date(ms).toISOString();
const hash = (id: string) => crypto.createHash("sha256").update(id).digest("hex");

/** Zwei Fächer, ein Kind a (in beiden), ein Code-Kind ohne Konto (Mathe), eine gestellte Uhr; jedes Fach antwortet wie loadSession */
function welt(env: Record<string, string> = AN) {
  const datei = neueGesamtdatei();
  const dbs: Record<string, FachDatabase> = { mathe: fachMitKonto(datei, "mathe"), physik: fachMitKonto(datei, "physik") };
  const uhr = { jetzt: T0, env };
  for (const [fach, db] of Object.entries(dbs)) {
    legeFachPersonAn(db, "a");
    kontoNachLogin(db, { userId: "a", rolle: "student", sub: "sub-a", uuid: "uuid-a" }, { env: KONTO_AN, jetzt: iso(T0 - 1000) });
    if (fach === "mathe") legeFachPersonAn(db, "code");
  }
  const roh = rohVon(dbs.mathe!);
  const person = (zeilen(roh, "SELECT person_id FROM konto__zuordnung WHERE fach = 'mathe'")[0] as { person_id: string }).person_id;

  const neueFachSitzung = (fach: string, userId: string) => {
    const id = crypto.randomBytes(16).toString("hex");
    dbs[fach]!.prepare("INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)").run(hash(id), userId, iso(uhr.jetzt), iso(uhr.jetzt + 30 * TAG), iso(uhr.jetzt));
    return id;
  };
  const apps = Object.fromEntries(Object.entries(dbs).map(([fach, db]) => {
    const cookie = COOKIE[fach]!;
    const app = new Hono<{ Variables: { wer: string | null } }>();
    app.use("*", async (c, next) => {
      const id = getCookie(c, cookie);
      const zeile = id ? db.prepare("SELECT user_id, created_at FROM sessions WHERE id_hash = ?").get(hash(id)) as { user_id: string; created_at: string } | undefined : undefined;
      const k = kontoKontext(db, false, uhr.env);
      let wer = zeile?.user_id ?? null;
      if (k) {
        const z = entscheideZugang(k, c, zeile ? { userId: zeile.user_id, angelegt: zeile.created_at, idHash: hash(id!) } : null, uhr.jetzt);
        if (z.verwende !== "fach") {
          if (id && z.verwirfFach) db.prepare("DELETE FROM sessions WHERE id_hash = ?").run(hash(id));
          wer = null;
        }
        if (z.verwende === "konto") {
          const neu = neueFachSitzung(fach, z.userId);
          verknuepfeFachSitzung(k, hash(neu), z.sitzung);
          c.header("Set-Cookie", `${cookie}=${neu}; Path=/`, { append: true });
          wer = z.userId;
        }
      }
      c.set("wer", wer);
      await next();
    });
    app.get("/ich", (c) => c.json({ wer: c.get("wer"), leerlauf: leerlaufInDieserAnfrage(c), hinweis: endeteDurchLeerlauf(c) }));
    app.post("/anmelden", async (c) => {
      const b = (await c.req.json()) as { userId: string; geraet?: "bleiben" | "app"; code?: { codeId: string | null; bis?: string } };
      loescheKontoSitzungDesBrowsers(db, c, false, uhr.env);
      const id = neueFachSitzung(fach, b.userId);
      c.header("Set-Cookie", `${cookie}=${id}; Path=/`, { append: true });
      if (b.userId === "a") legeKontoSitzungAn(db, c, person, { secure: false, env: uhr.env, jetzt: uhr.jetzt, geraet: b.geraet, fachSitzung: hash(id), code: b.code });
      else merkeFachAnmeldung(db, hash(id), b.geraet ?? null, uhr.env);
      return c.json({});
    });
    app.post("/aktiv", async (c) => c.json(aktivitaet(db, c, { userId: c.get("wer"), secure: false, fachCookie: cookie, env: uhr.env, jetzt: uhr.jetzt, melde: { eingabe: false, app: false, ...(await c.req.json() as object) } })));
    app.post("/abo", async (c) => { merkeAboDerAnfrage(db, c, ((await c.req.json()) as { endpoint: string }).endpoint, { userId: c.get("wer"), secure: false, fachCookie: cookie, env: uhr.env }); return c.json({}); });
    app.post("/abmelden", async (c) => {
      const { ueberall } = (await c.req.json()) as { ueberall?: boolean };
      const personen = meldeAb(db, c, { userId: c.get("wer"), secure: false, env: uhr.env, fachCookie: cookie, ueberall, beende: () => {
        loescheKontoSitzungDesBrowsers(db, c, false, uhr.env);
        const id = getCookie(c, cookie);
        if (id) db.prepare("DELETE FROM sessions WHERE id_hash = ?").run(hash(id));
        c.header("Set-Cookie", `${cookie}=; Max-Age=0; Path=/`, { append: true });
      } });
      return c.json({ personen });
    });
    return [fach, app];
  }));

  class Browser {
    cookies = new Map<string, string>();
    async ruf<T = Record<string, unknown>>(fach: string, pfad: string, body?: unknown): Promise<T> {
      const r = await apps[fach]!.request(pfad, {
        method: body === undefined ? "GET" : "POST",
        headers: { "Content-Type": "application/json", cookie: [...this.cookies].map(([n, w]) => `${n}=${w}`).join("; ") },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      for (const z of r.headers.getSetCookie()) {
        const [paar, ...rest] = z.split(";");
        if (rest.some((t) => /^\s*domain=/i.test(t)) || !rest.some((t) => /^\s*path=\/\s*$/i.test(t))) continue;
        const [name, wert] = [paar!.slice(0, paar!.indexOf("=")), paar!.slice(paar!.indexOf("=") + 1)];
        if (!wert || rest.some((t) => /max-age=0\b/i.test(t))) this.cookies.delete(name); else this.cookies.set(name, wert);
      }
      assert.equal(r.status, 200, await r.clone().text());
      return (await r.json()) as T;
    }
    wer = async (fach: string) => (await this.ruf<{ wer: string | null }>(fach, "/ich")).wer;
    aktiv = (fach: string, melde: { eingabe?: boolean; app?: boolean } = {}) => this.ruf<AktivitaetStand>(fach, "/aktiv", melde) as Promise<Extract<AktivitaetStand, { an: true }>>;
  }
  return { datei, dbs, roh, person, uhr, neu: () => new Browser(), weiter: (ms: number) => { uhr.jetzt += ms; } };
}

test("Schalter: ganze Minuten von 1 bis 1440, sonst aus; Ungültiges wird gemeldet", () => {
  for (const [wert, soll, ungueltig] of [["", 0, false], ["0", 0, false], ["45", 45, false], [" 30 ", 30, false], ["1440", 1440, false], ["1441", 0, true], ["-5", 0, true], ["4.5", 0, true], ["an", 0, true]] as const) {
    assert.equal(kontoLeerlaufMinuten({ KONTO_LEERLAUF_MINUTEN: wert }), soll, wert);
    assert.equal(kontoLeerlaufUngueltig({ KONTO_LEERLAUF_MINUTEN: wert }), ungueltig, wert);
  }
  assert.equal(kontoLeerlaufMinuten({}), 0);
  const { dbs } = welt();
  assert.equal(kontoKontext(dbs.mathe!, false, { ...AN, KONTO_SITZUNG: "aus" })?.leerlaufMs, 0, "nur mit KONTO_SITZUNG=an");
  assert.equal(kontoKontext(dbs.mathe!, false, AN)?.leerlaufMs, 45 * MIN);
});

test("Browser ohne Haken: Ende nach 45 Minuten trotz Hintergrund-Abfragen, in allen Fächern, ohne Marke; danach nichts von selbst", async () => {
  const w = welt();
  const b = w.neu();
  await b.ruf("mathe", "/anmelden", { userId: "a" });
  for (let i = 0; i < 44; i++) { w.weiter(MIN); assert.equal(await b.wer(i % 2 ? "mathe" : "physik"), "a", `Minute ${i + 1}`); }
  assert.equal((await b.aktiv("mathe")).restSekunden, 60, "Nachfragen verlängert nicht");
  w.weiter(MIN);
  const ende = await b.ruf("physik", "/ich");
  assert.deepEqual(ende, { wer: null, leerlauf: true, hinweis: true });
  assert.deepEqual([...b.cookies.keys()], ["mer_leerlauf"], "Konto-Cookie und alle Fach-Cookies weg");
  assert.equal(zahl(w.roh, "konto__sitzung"), 0);
  assert.equal(zahl(w.roh, "konto__abmeldung"), 0, "nie eine Marke");
  assert.deepEqual(await b.ruf("mathe", "/ich"), { wer: null, leerlauf: false, hinweis: true }, "der Hinweis bleibt, niemand ist angemeldet");
  assert.equal((await b.aktiv("mathe", { eingabe: true })).abgelaufen, true, "eine Eingabe weckt die Sitzung nicht wieder auf");
  await b.ruf("mathe", "/anmelden", { userId: "a" });
  assert.deepEqual(await b.ruf("mathe", "/ich"), { wer: "a", leerlauf: false, hinweis: false }, "nach der Anmeldung kein Hinweis mehr");
});

test("ein altes Fach-Cookie allein (Konto-Cookie verloren) umgeht die Frist nicht, auch nicht nach dem Ende in einem anderen Fach", async () => {
  const w = welt();
  const b = w.neu();
  await b.ruf("mathe", "/anmelden", { userId: "a" });
  await b.wer("physik");
  const nur = (name: string) => { const n = w.neu(); n.cookies.set(name, b.cookies.get(name)!); return n; };
  const mathe = nur(COOKIE.mathe!), physik = nur(COOKIE.physik!);
  w.weiter(44 * MIN);
  assert.equal(await mathe.wer("mathe"), "a");
  w.weiter(2 * MIN);
  assert.equal(await mathe.wer("mathe"), null);
  assert.equal(await physik.wer("physik"), null, "die Konto-Sitzung gibt es nicht mehr");
});

test("zwei Tabs und zwei Fächer: eine Eingabe irgendwo hält alles wach, geschrieben wird gedrosselt", async () => {
  const w = welt();
  const b = w.neu();
  await b.ruf("mathe", "/anmelden", { userId: "a" });
  for (let i = 0; i < 5; i++) { w.weiter(30 * MIN); assert.equal((await b.aktiv(i % 2 ? "mathe" : "physik", { eingabe: true })).restSekunden, 45 * 60); }
  const stand = () => zeilen(w.roh, "SELECT aktiv_am FROM konto__sitzung")[0]!.aktiv_am;
  const vorher = stand();
  w.weiter(10_000);
  assert.equal((await b.aktiv("mathe", { eingabe: true })).restSekunden, 45 * 60 - 10, "innerhalb des Abstands nicht geschrieben");
  assert.equal(stand(), vorher);
  w.weiter(10_000);
  assert.equal((await b.aktiv("mathe", { eingabe: true })).restSekunden, 45 * 60);
  w.weiter(44 * MIN);
  assert.equal(await b.wer("mathe"), "a");
  assert.equal(await b.wer("physik"), "a");
});

test("Haken und installierte App: 30 Tage gleitend, keine Frist; die App meldet sich auch nachträglich, das zählt nicht als Eingabe", async () => {
  for (const geraet of ["bleiben", "app"] as const) {
    const w = welt();
    const b = w.neu();
    await b.ruf("mathe", "/anmelden", { userId: "a", geraet });
    for (let i = 0; i < 3; i++) { w.weiter(20 * TAG); assert.equal(await b.wer("mathe"), "a", `${geraet}, Tag ${20 * (i + 1)}`); }
    const s = await b.aktiv("mathe");
    assert.deepEqual([s.restSekunden, s.geraet], [null, geraet]);
    w.weiter(31 * TAG);
    assert.equal(await b.wer("mathe"), null, "nach 30 Tagen ohne Besuch wie bisher");
    assert.equal(zahl(w.roh, "konto__abmeldung"), 0);
  }
  const w = welt();
  const b = w.neu();
  await b.ruf("mathe", "/anmelden", { userId: "a" });
  w.weiter(40 * MIN);
  assert.equal((await b.aktiv("physik", { app: true })).geraet, "app");
  w.weiter(60 * MIN);
  assert.equal(await b.wer("mathe"), "a");
});

test("Einschalten bei laufender Sitzung: volle Frist ab der nächsten Anfrage; nach Aus und wieder An ebenso", async () => {
  const w = welt(OHNE_FRIST);
  const b = w.neu();
  await b.ruf("mathe", "/anmelden", { userId: "a", geraet: "bleiben" });
  assert.deepEqual(await b.ruf("mathe", "/aktiv", { eingabe: true }), { an: false });
  assert.deepEqual(zeilen(w.roh, "SELECT aktiv_am, geraet FROM konto__sitzung"), [{ aktiv_am: null, geraet: null }], "ohne Schalter nichts vermerkt");
  w.weiter(3 * TAG);
  assert.equal(await b.wer("mathe"), "a");
  w.uhr.env = AN;
  assert.equal(await b.wer("mathe"), "a");
  w.weiter(44 * MIN);
  assert.equal(await b.wer("physik"), "a");
  w.uhr.env = OHNE_FRIST;
  loescheAbgelaufeneKontoSitzungen(w.dbs.mathe!, new Date(w.uhr.jetzt), OHNE_FRIST);
  w.weiter(TAG);
  assert.equal(await b.wer("mathe"), "a", "Schalter aus: keine Frist");
  w.uhr.env = AN;
  assert.equal(await b.wer("mathe"), "a", "alte Zeitpunkte sind vergessen");
  w.weiter(45 * MIN);
  assert.equal(await b.wer("mathe"), null);
});

test("Anmeldung ohne Konto-Person (Code nur für ein Fach): eigene Frist im Fach, mit Haken keine; andere Fach-Sitzungen unberührt", async () => {
  const w = welt();
  const b = w.neu(), mitHaken = w.neu(), kind = w.neu();
  await b.ruf("mathe", "/anmelden", { userId: "code" });
  await mitHaken.ruf("mathe", "/anmelden", { userId: "code", geraet: "bleiben" });
  await kind.ruf("mathe", "/anmelden", { userId: "a" });
  w.weiter(30 * MIN);
  assert.equal((await b.aktiv("mathe", { eingabe: true })).restSekunden, 45 * 60);
  assert.equal((await kind.aktiv("mathe")).restSekunden, 15 * 60, "die Eingabe des einen Browsers zählt nur für ihn");
  w.weiter(44 * MIN);
  assert.equal(await b.wer("mathe"), "code");
  w.weiter(MIN);
  assert.equal(await b.wer("mathe"), null);
  assert.equal(await mitHaken.wer("mathe"), "code");
});

test("Code-Anmeldung mit Konto: 12 Stunden fest; mit Haken so lange wie der Code gilt, ohne Schalter bleibt es bei 12 Stunden", async () => {
  const dauer = async (env: Record<string, string>, geraet: "bleiben" | undefined, bisTage: number) => {
    const w = welt(env);
    await w.neu().ruf("mathe", "/anmelden", { userId: "a", geraet, code: { codeId: null, bis: iso(T0 + bisTage * TAG) } });
    return (Date.parse(zeilen(w.roh, "SELECT expires_at FROM konto__sitzung")[0]!.expires_at as string) - T0) / (60 * MIN);
  };
  assert.equal(await dauer(AN, undefined, 100), 12);
  assert.equal(await dauer(AN, "bleiben", 100), 30 * 24);
  assert.equal(await dauer(AN, "bleiben", 5), 5 * 24);
  assert.equal(await dauer(OHNE_FRIST, "bleiben", 100), 12);
});

test("Code für alle Fächer mit Haken: gleitend, nie länger als der Code; Zurückziehen beendet die Sitzung in allen Fächern", async () => {
  const w = welt();
  const bis = iso(T0 + 40 * TAG);
  w.roh.prepare("INSERT INTO konto__login_code (id, code_hash, person_id, ausgestellt_fach, ausgestellt_von, ausgestellt_am, laeuft_ab) VALUES ('c1', 'h1', ?, 'mathe', 't', ?, ?)").run(w.person, iso(T0), bis);
  const b = w.neu();
  await b.ruf("mathe", "/anmelden", { userId: "a", geraet: "app", code: { codeId: "c1", bis } });
  const ablauf = () => zeilen(w.roh, "SELECT expires_at FROM konto__sitzung")[0]!.expires_at;
  assert.equal(ablauf(), iso(T0 + 30 * TAG));
  w.weiter(20 * TAG);
  assert.equal(await b.wer("physik"), "a");
  assert.equal(ablauf(), bis, "verlängert, aber nur bis zum Ablauf des Codes");
  w.roh.prepare("UPDATE konto__login_code SET zurueckgezogen_am = ? WHERE id = 'c1'").run(iso(w.uhr.jetzt));
  assert.equal(await b.wer("physik"), null);
  assert.equal(await b.wer("mathe"), null);
});

test("Abmelden: dieser Browser in allen Fächern, das zweite Gerät bleibt; „Überall abmelden“ beendet beide", async () => {
  for (const env of [AN, OHNE_FRIST]) {
    const w = welt(env);
    const schule = w.neu(), tablet = w.neu();
    for (const b of [schule, tablet]) { await b.ruf("mathe", "/anmelden", { userId: "a" }); await b.wer("physik"); }
    const physikCookie = schule.cookies.get(COOKIE.physik!)!;
    assert.deepEqual((await schule.ruf("mathe", "/abmelden", {})).personen, [w.person]);
    assert.equal(schule.cookies.size, 0);
    const rest = w.neu(); rest.cookies.set(COOKIE.physik!, physikCookie);
    assert.equal(await rest.wer("physik"), null, "auch ein zurückgebliebenes Physik-Cookie dieses Browsers gilt nicht mehr");
    assert.equal(zahl(w.roh, "konto__abmeldung"), 0);
    assert.equal(await tablet.wer("mathe"), "a");
    assert.equal(await tablet.wer("physik"), "a");
    await schule.ruf("mathe", "/anmelden", { userId: "a" });
    w.weiter(1000);
    const spaeter = Date.now; Date.now = () => w.uhr.jetzt; // die Marke nimmt die Uhr des Servers
    try {
      const echt = Date; globalThis.Date = class extends echt { constructor(...a: []) { if (a.length) super(...a); else super(w.uhr.jetzt); } } as DateConstructor;
      try { await schule.ruf("mathe", "/abmelden", { ueberall: true }); } finally { globalThis.Date = echt; }
    } finally { Date.now = spaeter; }
    assert.equal(zahl(w.roh, "konto__abmeldung"), 1);
    assert.equal(await tablet.wer("mathe"), null);
    assert.equal(await tablet.wer("physik"), null);
  }
});

test("Push-Abos enden mit ihrer Anmeldung: nur dieses Gerät, in allen Fächern; auch nach Leerlauf, den keine Anfrage bemerkt hat", async () => {
  const w = welt();
  const schule = w.neu(), tablet = w.neu();
  const abo = async (b: ReturnType<typeof w.neu>, fach: string, endpoint: string) => {
    w.dbs[fach]!.prepare("INSERT OR REPLACE INTO push_subscriptions (id, user_id, endpoint, created_at) VALUES (?, 'a', ?, ?)").run(endpoint, endpoint, iso(w.uhr.jetzt));
    await b.ruf(fach, "/abo", { endpoint });
  };
  const abos = (fach: string) => { pruefePushAbos(w.dbs[fach]!, "a", AN); return (w.dbs[fach]!.prepare("SELECT endpoint FROM push_subscriptions ORDER BY endpoint").all() as { endpoint: string }[]).map((z) => z.endpoint); };
  await schule.ruf("mathe", "/anmelden", { userId: "a" });
  await tablet.ruf("mathe", "/anmelden", { userId: "a", geraet: "app" });
  for (const fach of ["mathe", "physik"]) { await abo(schule, fach, `schule-${fach}`); await abo(tablet, fach, `tablet-${fach}`); }
  w.dbs.mathe!.prepare("INSERT INTO push_subscriptions (id, user_id, endpoint, created_at) VALUES ('alt', 'a', 'alt', ?)").run(iso(T0));
  assert.deepEqual(abos("physik"), ["schule-physik", "tablet-physik"]);
  // dieselbe Person meldet sich im selben Browser neu an: die Abos gehen mit
  await schule.ruf("mathe", "/anmelden", { userId: "a" });
  assert.deepEqual(abos("physik"), ["schule-physik", "tablet-physik"]);
  await schule.ruf("mathe", "/abmelden", {});
  assert.deepEqual(abos("physik"), ["tablet-physik"]);
  assert.deepEqual(abos("mathe"), ["alt", "tablet-mathe"], "ein Abo ohne Vermerk bleibt wie bisher");
  // neu angemeldet, Abo aufgefrischt, dann Laptop zugeklappt
  await schule.ruf("mathe", "/anmelden", { userId: "a" });
  await abo(schule, "physik", "schule-physik");
  assert.deepEqual(abos("physik"), ["schule-physik", "tablet-physik"]);
  const jetzt = Date.now; Date.now = () => T0 + 46 * MIN;
  try { assert.deepEqual(abos("physik"), ["tablet-physik"]); } finally { Date.now = jetzt; }
});

test("Aufräumen: Abos verstrichener Anmeldungen bleiben vermerkt, Verknüpfungen verschwundener Fach-Sitzungen gehen (nur im eigenen Fach)", async () => {
  const w = welt();
  const b = w.neu();
  await b.ruf("mathe", "/anmelden", { userId: "a" });
  await b.wer("physik");
  await b.ruf("mathe", "/abo", { endpoint: "e1" });
  w.weiter(31 * TAG); // Leerlauf und Ablauf zugleich, ohne eine einzige Anfrage
  for (const db of Object.values(w.dbs)) db.prepare("DELETE FROM sessions").run();
  loescheAbgelaufeneKontoSitzungen(w.dbs.mathe!, new Date(w.uhr.jetzt), AN);
  assert.equal(zahl(w.roh, "konto__sitzung"), 0);
  assert.equal(aboAnmeldungBeendet(kontoKontext(w.dbs.mathe!, false, AN)!, "mathe", "e1", w.uhr.jetzt), true);
  assert.deepEqual(zeilen(w.roh, "SELECT fach FROM konto__fach_sitzung"), [{ fach: "physik" }]);
});

test("Schalter aus: KONTO_SITZUNG=aus, ohne Konto-Schicht und im Einzel-Container gibt es keine Frist und keine Zeile", async () => {
  const w = welt({ ...AN, KONTO_SITZUNG: "aus" });
  const b = w.neu();
  await b.ruf("mathe", "/anmelden", { userId: "a" });
  assert.deepEqual(await b.ruf("mathe", "/aktiv", { eingabe: true }), { an: false });
  w.weiter(TAG);
  assert.equal(await b.wer("mathe"), "a");
  for (const t of ["konto__sitzung", "konto__fach_sitzung", "konto__abo_anmeldung"]) assert.equal(zahl(w.roh, t), 0, t);

  const einzeln = new DatabaseSync(":memory:");
  einzeln.exec("CREATE TABLE users (id TEXT PRIMARY KEY); CREATE TABLE sessions (id_hash TEXT PRIMARY KEY, user_id TEXT)");
  const app = new Hono();
  app.get("/", (c) => c.json(aktivitaet(einzeln, c, { userId: "a", secure: false, fachCookie: "mm_session", env: AN, melde: { eingabe: true, app: true } })));
  assert.deepEqual(await (await app.request("/")).json(), { an: false });
  assert.deepEqual(einzeln.prepare("SELECT name FROM sqlite_master WHERE name LIKE 'konto%'").all(), []);
});

test("Migration: ein Schema ohne die neuen Spalten und Tabellen bekommt sie ohne Datenverlust, die Sitzung gilt weiter; älterer Code kann weiter schreiben", async () => {
  const w = welt(OHNE_FRIST);
  const b = w.neu();
  await b.ruf("mathe", "/anmelden", { userId: "a" });
  w.roh.exec("ALTER TABLE konto__sitzung DROP COLUMN aktiv_am; ALTER TABLE konto__sitzung DROP COLUMN geraet; DROP TABLE konto__fach_sitzung; DROP TABLE konto__abo_anmeldung");
  const alt = zeilen(w.roh, "SELECT * FROM konto__sitzung");
  assert.equal(alt.length, 1);
  const neu = fachVerbindung(w.datei, "mathe");
  assert.equal(ensureKontoSchema(neu, AN), true);
  assert.deepEqual(zeilen(rohVon(neu), "SELECT * FROM konto__sitzung"), [{ ...alt[0], aktiv_am: null, geraet: null }]);
  assert.deepEqual(zeilen(w.roh, "SELECT value FROM konto__meta WHERE key = 'schema_version'").map((z) => Number(z.value)), [KONTO_SCHEMA_VERSION]);
  w.uhr.env = AN;
  assert.equal(await b.wer("mathe"), "a", "die Fach-Sitzung ohne Verknüpfung gilt und gehört jetzt zur Konto-Sitzung");
  assert.equal(zahl(w.roh, "konto__fach_sitzung"), 1);
  // Einfügen wie der Stand davor (nennt seine Spalten)
  w.roh.prepare("INSERT INTO konto__sitzung (id_hash, person_id, created_at, expires_at, renewed_at, sliding) VALUES ('x', ?, ?, ?, ?, 1)").run(w.person, iso(T0), iso(T0 + TAG), iso(T0));
  neu.close();
});

test("gleitende Verlängerung und stille Abfragen schieben die Frist nicht: kontoSitzungDesBrowsers beendet vor dem Verlängern", async () => {
  const w = welt({ ...AN, KONTO_LEERLAUF_MINUTEN: "120" });
  const b = w.neu();
  await b.ruf("mathe", "/anmelden", { userId: "a" });
  w.weiter(90 * MIN);
  await b.wer("mathe"); // verlängert den Ablauf (stündlich)
  assert.ok(Date.parse(zeilen(w.roh, "SELECT renewed_at FROM konto__sitzung")[0]!.renewed_at as string) > T0);
  w.weiter(30 * MIN);
  const app = new Hono();
  app.get("/", (c) => c.json({ da: kontoSitzungDesBrowsers(kontoKontext(w.dbs.physik!, false, w.uhr.env)!, c, w.uhr.jetzt) !== null }));
  const r = await app.request("/", { headers: { cookie: [...b.cookies].map(([n, v]) => `${n}=${v}`).join("; ") } });
  assert.deepEqual(await r.json(), { da: false });
});
