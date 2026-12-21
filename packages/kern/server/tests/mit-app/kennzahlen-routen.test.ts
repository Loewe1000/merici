// Interne Kennzahlen-Routen eines Fachs in der echten App (Paket 10c, kennzahlen/routen.ts): /api/konto/kennzahlen/…
// Tür (Geheimnis, Schalter, 404), Rechteprüfung aus Paket 9 (Kind-Sitzung 403, fremder Gegenstand 404), Anker-Runde, Beleg, Liste, Schule,
// Drosselung, 503 statt Rückfall, keine Fach-Sitzung, Teilaufrufe leeren den Zwischenspeicher nicht.
// npx tsx --test ../../packages/kern/server/tests/mit-app/kennzahlen-routen.test.ts   (in einer App; läuft in allen vieren)
import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config } from "@app/server/config.ts";
import { get, openDatabase, run, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import "@app/server/kennzahlen.app.ts"; // trägt den Rechner im Haupt-Thread ein (kein Worker bei :memory:)
import { buildSchoolOverview } from "../../admin-school.ts";
import { ALL_TAG, tagVersion } from "../../cache.ts";
import { classComputeOf } from "../../class-compute.ts";
import { FachDatabase, fachSchluessel } from "../../fach-db/fach-database.ts";
import { schreibeKlassen } from "../../konto/klasse.ts";
import { trageKlasseEin } from "../../konto/klassenlehrkraft.ts";
import { kontoNachLogin } from "../../konto/personen.ts";
import { vergibRecht } from "../../konto/recht.ts";
import { legeKontoSitzungAn } from "../../konto/sitzung.ts";
import { bildeBeleg } from "../../kennzahlen/intern.ts";
import { profil } from "../../../src/shared/profil.ts";
import { MIN_ZELLE } from "../../../src/shared/kennzahlen.ts";
import { mitTypst } from "../typst-attrappe.ts";

const GEHEIM = "geheimnis-fuer-den-test-0123456789abcdef";
const ADMIN_UUID = "aaaaaaaa-1111-2222-3333-444444444444";
const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b", "c"].map(block) }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));
const G = (n: number, name: string) => ({ id: n, uuid: `u${name.replace(/\W/g, "")}`, act: `klasse.${name.replace(/\W/g, "")}`, name });
const G5A = G(1, "Klasse 5a");
const G5B = G(2, "Klasse 5b");
const G6A = G(3, "Klasse 6a");

const EIGENES = fachSchluessel(profil.key);
const FAECHER = [EIGENES, ...["mathe", "physik", "informatik", "musik"].filter((f) => f !== EIGENES)].join(",");
const FAECHER_ANDERS = [...FAECHER.split(",").slice(1), EIGENES].join(",");
const BASIS_ENV: Record<string, string | undefined> = {
  MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", KONTO_UEBERSICHT: "an", KONTO_INTERN: GEHEIM, KONTO_ADMIN_UUIDS: ADMIN_UUID, FAECHER,
  KONTO_TEST_DATUM: undefined,
};

async function mitUmgebung<T>(env: Record<string, string | undefined>, f: () => Promise<T>): Promise<T> {
  const alle = { ...BASIS_ENV, ...env };
  const alt: Record<string, string | undefined> = {};
  for (const k of Object.keys(alle)) { alt[k] = process.env[k]; if (alle[k] === undefined) delete process.env[k]; else process.env[k] = alle[k]; }
  try { return await f(); } finally { for (const k of Object.keys(alt)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
}

type Welt = Awaited<ReturnType<typeof welt>>;

async function welt() {
  const db: Db = openDatabase(":memory:");
  const roh = (db as FachDatabase).roh();
  const kind = (sub: string, groups: Record<string, typeof G5A>, mitKonto = true) => {
    const id = provisionUser(db, { sub, name: sub, uuid: `uuid-${sub}`, groups }, options).user.id;
    if (mitKonto) kontoNachLogin(db, { userId: id, rolle: "student", sub, uuid: `uuid-${sub}` });
    return id;
  };
  const lehrkraft = (sub: string, groups: Record<string, typeof G5A>, uuid = `uuid-${sub}`) => {
    const id = provisionUser(db, { sub, name: sub, uuid, roles: ["Lehrer"], groups }, options).user.id;
    kontoNachLogin(db, { userId: id, rolle: "teacher", sub, uuid });
    return id;
  };
  const person = (userId: string) => (roh.prepare("SELECT person_id FROM konto__zuordnung WHERE user_id = ?").get(userId) as { person_id: string } | undefined)?.person_id ?? null;
  const k = {
    anna: kind("anna", { "1": G5A }), ben: kind("ben", { "1": G5A }), cleo: kind("cleo", { "1": G5A }), ulf: kind("ulf", { "1": G5A }, false),
    dora: kind("dora", { "2": G5B }), emil: kind("emil", { "2": G5B }), udo: kind("udo", { "2": G5B }, false),
    csv: kind("csvkind", { "2": G5B }, false),
    f1: kind("f1", { "3": G6A }), f2: kind("f2", { "3": G6A }), f3: kind("f3", { "3": G6A }), f4: kind("f4", { "3": G6A }), f5: kind("f5", { "3": G6A }),
  };
  const t = {
    lena: lehrkraft("lena", { "1": G5A }), lars: lehrkraft("lars", { "2": G5B }), ada: lehrkraft("ada", { "1": G5A }, ADMIN_UUID), sven: lehrkraft("sven", {}),
  };
  const p = Object.fromEntries([...Object.entries(k), ...Object.entries(t)].map(([n, id]) => [n, person(id)])) as Record<keyof typeof k | keyof typeof t, string | null>;
  const klasseId = (name: string) => get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", name)!.id;
  const schluessel = (name: string) => get<{ iserv_key: string }>(db, "SELECT iserv_key FROM classes WHERE name = ?", name)!.iserv_key;
  const KEY = { a5: schluessel("Klasse 5a"), b5: schluessel("Klasse 5b"), a6: schluessel("Klasse 6a") };
  // per CSV in 5b geschoben: kein Recht, nur eine Zahl
  run(db, "UPDATE memberships SET source = 'csv' WHERE user_id = ?", k.csv);
  // Konto-Klassen und Klassenleitungen: lena für 5a, lars für 5b (eingetragen durch ada), sven ohne Klasse; schulzahlen für sven
  const jetzt = new Date().toISOString();
  schreibeKlassen(roh, [{ key: KEY.a5, name: "Klasse 5a", jahrgang: 5 }, { key: KEY.b5, name: "Klasse 5b", jahrgang: 5 }, { key: KEY.a6, name: "Klasse 6a", jahrgang: 6 }], jetzt);
  trageKlasseEin(roh, { personId: p.lena!, gruppenKey: KEY.a5, von: p.ada!, jetzt: Date.now() });
  trageKlasseEin(roh, { personId: p.lars!, gruppenKey: KEY.b5, von: p.ada!, jetzt: Date.now() });
  vergibRecht(roh, { personId: p.sven!, recht: "schulzahlen", von: p.ada!, jetzt });
  // Runden, damit es etwas zu rechnen gibt
  run(db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'block', 'a', 2, 5, 6, 80, ?, '[]')", k.anna, new Date().toISOString());
  run(db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'block', 'b', 2, 4, 6, 70, ?, '[]')", k.f1, new Date().toISOString());

  const app = createApp({ db, config: { ...config, logRequests: false, publicUrl: "http://localhost:3000" }, secret: "geheimnis", catalog });
  const compute = classComputeOf(db)!;
  compute.kennzahlenImHauptThread = true; // ohne Datei-Datenbank kein Worker: im Haupt-Thread rechnen, nur im Test
  const anmelden = async (personId: string, uuid: string | null = null): Promise<string> => {
    const h = new Hono();
    h.get("/", (c) => c.json({ ok: legeKontoSitzungAn(db, c, personId, { secure: config.cookieSecure, uuid }) }));
    const r = await h.request("/");
    assert.equal(((await r.json()) as { ok: boolean }).ok, true);
    return r.headers.getSetCookie().map((s) => s.split(";")[0]).join("; ");
  };
  const ruf = (pfad: string, o: { methode?: string; cookie?: string; geheim?: string | null; body?: unknown } = {}) =>
    app.request(`/api/konto/kennzahlen${pfad}`, {
      method: o.methode ?? "GET",
      headers: { ...(o.geheim === null ? {} : { "x-konto-intern": o.geheim ?? GEHEIM }), ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.body !== undefined ? { "content-type": "application/json" } : {}) },
      body: o.body !== undefined ? JSON.stringify(o.body) : undefined,
    });
  const cookie = {
    lena: await anmelden(p.lena!, "uuid-lena"), lars: await anmelden(p.lars!, "uuid-lars"), ada: await anmelden(p.ada!, ADMIN_UUID), sven: await anmelden(p.sven!, "uuid-sven"),
    anna: await anmelden(p.anna!, "uuid-anna"),
  };
  return { db, roh, k, t, p, KEY, klasseId, app, compute, ruf, cookie, close: () => db.close() };
}

const json = async (r: Response) => (await r.json()) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const fachCookies = (r: Response) => r.headers.getSetCookie().filter((z) => /(mm|ae|nutrotto|mu)_session=/.test(z));

test("Tür: ohne Geheimnis, mit falschem, ohne Schalter oder ohne gesetzte Variable antworten alle Routen mit 404 (Standard geschlossen)", async () => {
  await mitUmgebung({}, async () => {
    const w = await welt();
    try {
      const routen: [string, string][] = [
        ["GET", `/mitglieder/${encodeURIComponent(w.KEY.a5)}`], ["GET", `/kind/${w.p.anna}`], ["GET", `/kind-fach/${w.k.ulf}`], ["GET", `/klasse/${encodeURIComponent(w.KEY.a5)}`],
        ["POST", "/personen"], ["GET", "/schule"], ["POST", "/drossel"], ["GET", "/gibt-es-nicht"],
      ];
      for (const [methode, pfad] of routen) {
        const body = methode === "POST" ? {} : undefined;
        for (const geheim of [null, "", "falsch", `${GEHEIM}x`, GEHEIM.slice(1)]) {
          const r = await w.ruf(pfad, { methode, cookie: w.cookie.ada, geheim, body });
          assert.equal(r.status, 404, `${methode} ${pfad} mit Geheimnis ${JSON.stringify(geheim)}`);
          const antwort = await json(r);
          assert.equal(antwort.code, "nicht-gefunden");
          assert.equal(typeof antwort.error, "string", "JSON { error, code }, damit die Oberfläche kein Offline-Banner zeigt");
        }
      }
      // mit richtigem Geheimnis, aber ohne Schalter KONTO_UEBERSICHT: 404
      await mitUmgebung({ KONTO_UEBERSICHT: undefined }, async () => {
        const r = await w.ruf(`/klasse/${encodeURIComponent(w.KEY.a5)}`, { cookie: w.cookie.ada });
        assert.equal(r.status, 404);
      });
      // ohne gesetzte Variable KONTO_INTERN (Einzelstart, Entwicklung) öffnet kein Header etwas, auch nicht der leere oder ein erratener Wert
      await mitUmgebung({ KONTO_INTERN: undefined }, async () => {
        for (const geheim of ["", GEHEIM, "undefined"]) assert.equal((await w.ruf("/schule", { cookie: w.cookie.ada, geheim })).status, 404);
      });
      // ein zu kurzes Geheimnis gilt als nicht gesetzt
      await mitUmgebung({ KONTO_INTERN: "kurz" }, async () => assert.equal((await w.ruf("/schule", { cookie: w.cookie.ada, geheim: "kurz" })).status, 404));
    } finally { w.close(); }
  });
});

test("Rechte: Kind-Sitzung bekommt auf jeder Route 403, auch mit gültiger Konto-Sitzung; ohne Konto-Sitzung 403 konto-anmeldung (nie 401), ein Fach-Cookie genügt nie", async () => {
  await mitUmgebung({}, async () => {
    const w = await welt();
    try {
      const alle: [string, string, unknown?][] = [
        ["GET", `/mitglieder/${encodeURIComponent(w.KEY.a5)}`], ["GET", `/kind/${w.p.anna}`], ["GET", `/kind-fach/${w.k.ulf}`], ["GET", `/klasse/${encodeURIComponent(w.KEY.a5)}`],
        ["POST", "/personen", { gruppe: w.KEY.a5, koordinator: EIGENES, personen: [w.p.anna] }], ["GET", "/schule"],
      ];
      for (const [methode, pfad, body] of alle) {
        const kind = await w.ruf(pfad, { methode, cookie: w.cookie.anna, body });
        assert.equal(kind.status, 403, `Kind: ${methode} ${pfad}`);
        assert.equal((await json(kind)).code, "keine-berechtigung");
        const ohne = await w.ruf(pfad, { methode, body });
        assert.equal(ohne.status, 403, `ohne Sitzung: ${methode} ${pfad}`);
        assert.equal((await json(ohne)).code, "konto-anmeldung");
        const fach = await w.ruf(pfad, { methode, cookie: "mm_session=abc; ae_session=abc; nutrotto_session=abc; mu_session=abc", body });
        assert.equal(fach.status, 403, `nur Fach-Cookies: ${methode} ${pfad}`);
        assert.equal((await json(fach)).code, "konto-anmeldung");
      }
      // eine Lehrkraft ohne Klassenrecht (sven hat nur schulzahlen) sieht keine Klasse und kein Kind: 404, nicht 403 (kein Orakel)
      assert.equal((await w.ruf(`/klasse/${encodeURIComponent(w.KEY.a5)}`, { cookie: w.cookie.sven })).status, 404);
      assert.equal((await w.ruf(`/kind/${w.p.anna}`, { cookie: w.cookie.sven })).status, 404);
    } finally { w.close(); }
  });
});

test("Runde 1 und Klasse: die Klassenlehrkraft sieht ihre Klasse (IServ-Mitglieder, ohne CSV-Kinder), fremde Klassen sind 404 mit gleichem Text wie „nicht vorhanden“", async () => {
  await mitUmgebung({}, async () => {
    const w = await welt();
    try {
      const g5a = encodeURIComponent(w.KEY.a5);
      const m = await json(await w.ruf(`/mitglieder/${g5a}`, { cookie: w.cookie.lena }));
      assert.equal(m.status, "ok");
      assert.equal(m.fach, EIGENES);
      assert.deepEqual(m.mitglieder.filter((x: { person: string | null }) => x.person).map((x: { person: string }) => x.person).sort(), [w.p.anna, w.p.ben, w.p.cleo].sort());
      const ohneKonto = m.mitglieder.filter((x: { person: string | null }) => !x.person);
      assert.equal(ohneKonto.length, 1, "ulf hat keine Zuordnung");
      assert.match(ohneKonto[0].kuerzel, /^k[0-9a-f]{15}$/);
      assert.ok(!JSON.stringify(m).includes(w.k.ulf), "nie die users.id");
      assert.deepEqual(m.lehrkraftIn, [w.KEY.a5], "Dauerprüfung: lena ist in diesem Fach noch Lehrkraft der Klasse");
      assert.equal(m.nichtUeberIserv, 0);
      assert.equal(fachCookies(await w.ruf(`/mitglieder/${g5a}`, { cookie: w.cookie.lena })).length, 0, "nie eine Fach-Sitzung");

      // fremde Klasse: 404, derselbe Text wie für eine Klasse, die es nicht gibt
      const fremd = await w.ruf(`/mitglieder/${encodeURIComponent(w.KEY.b5)}`, { cookie: w.cookie.lena });
      const gibtsNicht = await w.ruf(`/mitglieder/${encodeURIComponent("uuid:gibt-es-nicht")}`, { cookie: w.cookie.lena });
      assert.equal(fremd.status, 404);
      assert.equal(gibtsNicht.status, 404);
      assert.deepEqual(await json(fremd), await json(gibtsNicht));
      assert.equal((await w.ruf(`/klasse/${encodeURIComponent(w.KEY.b5)}`, { cookie: w.cookie.lena })).status, 404);
      assert.equal((await w.ruf(`/klasse/${encodeURIComponent("name:5a")}`, { cookie: w.cookie.lena })).status, 404, "der Rückfallschlüssel ist nie Gegenstand");
      // lars sieht 5b: das CSV-Kind steht nur als Zahl da
      const mb = await json(await w.ruf(`/mitglieder/${encodeURIComponent(w.KEY.b5)}`, { cookie: w.cookie.lars }));
      assert.equal(mb.nichtUeberIserv, 1);
      assert.equal(mb.mitglieder.length, 3, "dora, emil, udo");

      // die Klasse mit Kennzahlen
      const kl = await json(await w.ruf(`/klasse/${g5a}`, { cookie: w.cookie.lena }));
      assert.equal(kl.status, "ok");
      assert.equal(kl.klasse.gruppenKey, w.KEY.a5);
      assert.equal(kl.klasse.kinder.length, 4);
      assert.deepEqual(kl.klasse.kinder.map((x: { name: string }) => x.name).sort(), ["anna", "ben", "cleo", "ulf"]);
      const anna = kl.klasse.kinder.find((x: { name: string }) => x.name === "anna");
      assert.equal(anna.personId, w.p.anna);
      assert.equal(anna.kennzahlen.runden, 1);
      assert.equal(anna.kennzahlen.aufgaben.zugewiesen, 0);
      assert.equal(kl.klasse.kinder.find((x: { name: string }) => x.name === "ulf").personId, null);
      assert.equal(kl.klasse.verknuepfungsgrad, 3 / 4);
      assert.equal(typeof kl.stand, "number");
      assert.deepEqual(kl.lehrkraftIn, [w.KEY.a5]);
      // keine Rang-, Zeit- oder Challenge-Felder in der Antwort
      assert.doesNotMatch(JSON.stringify(kl), /"(rang|rank|platz|dauer|uebungszeit|minuten|challenge|punkte)[A-Za-z]*":/i);
      // der Admin darf jede Klasse
      assert.equal((await w.ruf(`/klasse/${encodeURIComponent(w.KEY.b5)}`, { cookie: w.cookie.ada })).status, 200);
      assert.equal((await json(await w.ruf(`/mitglieder/${g5a}`, { cookie: w.cookie.ada }))).lehrkraftIn, null, "Admins brauchen keine Dauerprüfung");
    } finally { w.close(); }
  });
});

test("Kind: Anker-Runde (ja, nein, keine-daten), Klassenweg nur mit eigener Zugehörigkeit oder Beleg, Kind aus 7c-Art Klasse bleibt 404, auch über (Fach, users.id)", async () => {
  await mitUmgebung({}, async () => {
    const w = await welt();
    try {
      const anker = async (person: string, cookie: string) => json(await w.ruf(`/kind/${person}?modus=anker`, { cookie }));
      assert.equal((await anker(w.p.anna!, w.cookie.lena)).anker, "ja");
      assert.equal((await anker(w.p.dora!, w.cookie.lena)).anker, "nein", "dora steht in 5b");
      assert.deepEqual((await anker(w.p.anna!, w.cookie.lena)).lehrkraftIn, [w.KEY.a5]);
      assert.equal((await anker(w.p.sven!, w.cookie.ada)).anker, "keine-daten", "eine Lehrkraft ist kein Kind in diesem Fach");
      assert.equal((await w.ruf(`/kind/gibt-es-nicht?modus=anker`, { cookie: w.cookie.lena })).status, 404);

      // Kennzahlen eigenes Kind: ok
      const anna = await json(await w.ruf(`/kind/${w.p.anna}`, { cookie: w.cookie.lena }));
      assert.equal(anna.status, "ok");
      assert.equal(anna.kinder.length, 1);
      assert.equal(anna.kinder[0].personId, w.p.anna);
      assert.equal(anna.kinder[0].kennzahlen.runden, 1);
      // ein Kind aus der fremden Klasse: 404 ohne Beleg (Klassenlehrkraft von 5a ruft ein Kind aus 5b auf)
      const dora = await w.ruf(`/kind/${w.p.dora}`, { cookie: w.cookie.lena });
      assert.equal(dora.status, 404);
      assert.equal((await json(dora)).code, "nicht-gefunden");
      // mit dem Beleg „Anker: Fach X“ (ein anderes Fach hat „ja“ gesagt) liefert dieses Fach die Zahlen, aber nur für genau diese Person und Klassen
      const inhalt = { art: "anker" as const, koordinator: "physik", gruppen: [w.KEY.a5], personen: [w.p.dora!], anker: "informatik" };
      const kopf = (beleg: string | null, koordinator = "physik", fremdAnker = "informatik") => ({ "x-konto-intern": GEHEIM, cookie: w.cookie.lena, ...(beleg ? { "x-konto-beleg": beleg } : {}), "x-konto-koordinator": koordinator, "x-konto-anker": fremdAnker });
      const mitBeleg = (beleg: string | null, o?: Parameters<typeof kopf>[1]) => w.app.request(`/api/konto/kennzahlen/kind/${w.p.dora}`, { headers: kopf(beleg, o) });
      const gut = bildeBeleg(inhalt, process.env)!;
      assert.equal((await mitBeleg(gut)).status, 200);
      assert.equal((await mitBeleg(gut, "musik")).status, 404, "anderer Koordinator");
      assert.equal((await w.app.request(`/api/konto/kennzahlen/kind/${w.p.dora}`, { headers: kopf(gut, "physik", "mathe") })).status, 404, "anderes Anker-Fach");
      assert.equal((await mitBeleg(bildeBeleg(inhalt, process.env, Date.now() - 120_000))).status, 404, "abgelaufen");
      assert.equal((await mitBeleg(bildeBeleg({ ...inhalt, personen: [w.p.emil!] }, process.env))).status, 404, "Beleg einer anderen Person");
      assert.equal((await mitBeleg(null)).status, 404);
      // über (Fach, users.id): nur Mitglieder der eigenen Klasse (IServ), nie ein Kind aus 5b, nie ein CSV-Kind
      const ulf = await json(await w.ruf(`/kind-fach/${w.k.ulf}`, { cookie: w.cookie.lena }));
      assert.equal(ulf.status, "ok");
      assert.equal(ulf.kinder[0].personId, null, "nicht verknüpft");
      assert.equal(ulf.kinder[0].name, "ulf");
      assert.equal((await w.ruf(`/kind-fach/${w.k.udo}`, { cookie: w.cookie.lena })).status, 404, "udo steht in 5b");
      assert.equal((await w.ruf(`/kind-fach/${w.k.dora}`, { cookie: w.cookie.lena })).status, 404);
      assert.equal((await w.ruf(`/kind-fach/${w.k.csv}`, { cookie: w.cookie.lars })).status, 404, "ein CSV-Kind öffnet kein Recht, auch nicht in der eigenen Klasse");
      assert.equal((await w.ruf(`/kind-fach/${w.t.lena}`, { cookie: w.cookie.ada })).status, 404, "eine Lehrkraft ist kein Kind");
      assert.equal((await w.ruf(`/kind-fach/gibt-es-nicht`, { cookie: w.cookie.ada })).status, 404);
      assert.equal((await w.ruf(`/kind-fach/${w.k.udo}`, { cookie: w.cookie.ada })).status, 200, "Plattform-Admins dürfen");
      assert.equal((await w.ruf(`/kind-fach/${w.k.udo}`, { cookie: w.cookie.lars })).status, 200, "lars ist Klassenlehrkraft von 5b");
      // Plattform-Admin: jedes Kind ohne Anker-Runde
      assert.equal((await json(await w.ruf(`/kind/${w.p.dora}`, { cookie: w.cookie.ada }))).kinder[0].personId, w.p.dora);
    } finally { w.close(); }
  });
});

test("Runde 3: Liste mit Beleg, ohne Beleg nur eigene Mitglieder (keine-berechtigung), Obergrenze 60, Koordinator geprüft, Zeitraum, Protokollzeile ohne IDs", async () => {
  await mitUmgebung({}, async () => {
    const w = await welt();
    try {
      const zeilen: string[] = [];
      // eigene Route mit eigenem Protokoll (die App-Instanz schreibt auf die Konsole)
      const { kennzahlenRouten } = await import("../../kennzahlen/routen.ts");
      const eigene = new Hono();
      eigene.onError((e, c) => c.json({ error: (e as Error).message, ...((e as { extra?: object }).extra ?? {}) }, (e as { status?: 400 }).status ?? 500));
      eigene.route("/api/konto/kennzahlen", kennzahlenRouten({ db: w.db, secure: config.cookieSecure, log: (z) => zeilen.push(z) }));
      const post = (body: unknown, cookie = w.cookie.lena) => eigene.request("/api/konto/kennzahlen/personen", { method: "POST", headers: { "x-konto-intern": GEHEIM, cookie, "content-type": "application/json" }, body: JSON.stringify(body) });
      const m = await json(await w.ruf(`/mitglieder/${encodeURIComponent(w.KEY.a5)}`, { cookie: w.cookie.lena }));
      const kuerzel = m.mitglieder.find((x: { person: string | null }) => !x.person).kuerzel as string;
      const eigeneListe = [w.p.anna!, w.p.ben!];
      const ok = await json(await post({ gruppe: w.KEY.a5, koordinator: "physik", personen: eigeneListe, kuerzel: [kuerzel] }));
      assert.equal(ok.status, "ok");
      assert.deepEqual(ok.kinder.map((k: { name: string }) => k.name).sort(), ["anna", "ben", "ulf"]);
      assert.deepEqual(ok.lehrkraftIn, [w.KEY.a5]);
      // eine Person aus 5b (Kurs- oder Wahlgruppe: steht hier in keiner Fach-Klasse mit Schlüssel G) braucht den Beleg
      const fremdListe = [w.p.anna!, w.p.dora!];
      const ohne = await json(await post({ gruppe: w.KEY.a5, koordinator: "physik", personen: fremdListe }));
      assert.equal(ohne.status, "keine-berechtigung");
      assert.deepEqual(ohne.kinder, []);
      const beleg = (personen: string[], jetzt?: number) => bildeBeleg({ art: "liste", koordinator: "physik", gruppen: [w.KEY.a5], personen }, process.env, jetzt)!;
      const mit = await json(await post({ gruppe: w.KEY.a5, koordinator: "physik", personen: fremdListe, beleg: beleg(fremdListe) }));
      assert.equal(mit.status, "ok");
      assert.deepEqual(mit.kinder.map((k: { name: string }) => k.name).sort(), ["anna", "dora"]);
      // abgelaufen, andere Liste, anderer Koordinator, anderes G: keine-berechtigung
      for (const [name, body] of [
        ["abgelaufen", { gruppe: w.KEY.a5, koordinator: "physik", personen: fremdListe, beleg: beleg(fremdListe, Date.now() - 120_000) }],
        ["andere Liste", { gruppe: w.KEY.a5, koordinator: "physik", personen: [w.p.anna!, w.p.dora!, w.p.emil!], beleg: beleg(fremdListe) }],
        ["anderer Koordinator", { gruppe: w.KEY.a5, koordinator: "musik", personen: fremdListe, beleg: beleg(fremdListe) }],
        ["kein Beleg-Text", { gruppe: w.KEY.a5, koordinator: "physik", personen: fremdListe, beleg: 42 }],
      ] as const) assert.equal((await json(await post(body))).status, "keine-berechtigung", name);
      // fremdes G (nicht das der Lehrkraft): 404, auch mit gültigem Beleg
      const fremdesG = bildeBeleg({ art: "liste", koordinator: "physik", gruppen: [w.KEY.b5], personen: fremdListe }, process.env)!;
      assert.equal((await post({ gruppe: w.KEY.b5, koordinator: "physik", personen: fremdListe, beleg: fremdesG })).status, 404);
      // Obergrenze 60, ungültige Angaben
      const viele = Array.from({ length: 61 }, (_, i) => `p${i}`);
      const zuLang = await post({ gruppe: w.KEY.a5, koordinator: "physik", personen: viele });
      assert.equal(zuLang.status, 400);
      assert.equal((await json(zuLang)).code, "liste-zu-lang");
      assert.equal((await post({ gruppe: w.KEY.a5, koordinator: "physik", personen: Array.from({ length: 60 }, (_, i) => `p${i}`) })).status, 200, "genau 60 gehen");
      assert.equal((await post({ gruppe: w.KEY.a5, koordinator: "a b", personen: [] })).status, 400);
      assert.equal((await post({ koordinator: "physik", personen: [] })).status, 400);
      assert.equal((await post({ gruppe: w.KEY.a5, koordinator: "physik", personen: "anna" })).status, 400);
      assert.equal((await post({ gruppe: w.KEY.a5, koordinator: "physik", personen: [1] })).status, 400);
      // eine Person ohne Zuordnung in diesem Fach fehlt einfach (keine-daten)
      assert.equal((await json(await post({ gruppe: w.KEY.a5, koordinator: "physik", personen: [w.p.sven!], beleg: beleg([w.p.sven!]) }))).status, "keine-daten");
      // Plattform-Admin braucht keinen Beleg
      assert.equal((await json(await post({ gruppe: w.KEY.a5, koordinator: "physik", personen: fremdListe }, w.cookie.ada))).status, "ok");
      // eine Protokollzeile je Liste: Zahl, Kürzel von G, Koordinator; keine IDs, keine Namen
      assert.ok(zeilen.length >= 3);
      for (const z of zeilen) { assert.match(z, /^\[kennzahlen\] Liste von [a-z]+ für Gruppe [0-9a-f]{8}: \d+ Personen$/); assert.ok(!z.includes(w.KEY.a5) && !z.includes(w.p.anna!)); }
      // Zeitraum: andere Fenster rechnen für sich
      const woche = await json(await post({ gruppe: w.KEY.a5, koordinator: "physik", personen: eigeneListe, zeitraum: "woche" }));
      assert.equal(woche.status, "ok");
      assert.equal(woche.kinder[0].kennzahlen.zeitraum.bis, new Date().toLocaleDateString("sv-SE"));
    } finally { w.close(); }
  });
});

test("Fach im Einsatz für eine Klasse: Ein Kind in einer fremden Lerngruppe zählt nicht, ab 5 Kindern der Klasse zählt sie, auch bei einer Auswahl; einzelne Kinder wie bisher", async () => {
  await mitUmgebung({}, async () => {
    const w = await welt();
    try {
      // eine AG mit einer Zuweisung; in 6a hat das Fach selbst nichts zugewiesen und nur ein Kind war aktiv
      run(w.db, "INSERT INTO classes (id, name, grade, source, created_at) VALUES ('ag', 'AG', 6, 'manual', ?)", new Date().toISOString());
      run(w.db, "INSERT INTO assignments (id, class_id, block_id, level, count, created_by, created_at) VALUES ('ag1', 'ag', 'a', 1, 6, ?, ?)", w.t.ada, new Date().toISOString());
      const inAg = (id: string) => run(w.db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES ('ag', ?, 'student', 'iserv', ?)", id, new Date().toISOString());
      const alle = [w.p.f1!, w.p.f2!, w.p.f3!, w.p.f4!, w.p.f5!];
      const genutzt = async (personen: string[]) => (await json(await w.ruf("/personen", { methode: "POST", cookie: w.cookie.ada, body: { gruppe: w.KEY.a6, koordinator: EIGENES, personen, klasse: alle } }))).genutzt.genutzt as boolean;
      inAg(w.k.f1);
      assert.equal(await genutzt(alle), false, "ein Kind der Klasse in der AG");
      assert.equal((await json(await w.ruf(`/kind/${w.p.f1}`, { cookie: w.cookie.ada }))).genutzt.genutzt, true, "für das Kind selbst zählt die AG");
      for (const id of [w.k.f2, w.k.f3, w.k.f4]) inAg(id);
      assert.equal(await genutzt(alle), false, "vier Kinder");
      inAg(w.k.f5);
      assert.equal(await genutzt(alle), true, "fünf Kinder");
      assert.equal(await genutzt([w.p.f1!]), true, "die Auswahl eines Kindes ändert daran nichts");
    } finally { w.close(); }
  });
});

test("Schule: nur Plattform-Admin und schulzahlen, Zellen unter 5 Kindern zusammengefasst, Mengen nur mit opaken Schlüsseln, zweite Abfrage aus der Speicherschicht", async () => {
  await mitUmgebung({}, async () => {
    const w = await welt();
    try {
      assert.equal((await w.ruf("/schule", { cookie: w.cookie.lena })).status, 404, "Klassenlehrkraft hat keine Schulübersicht");
      const s = await json(await w.ruf("/schule", { cookie: w.cookie.ada }));
      assert.equal(s.status, "ok");
      assert.equal(s.schule.fach, EIGENES);
      // 6a hat 5 Kinder (bleibt einzeln), 5a (4) und 5b (3 über IServ, ohne CSV) werden nach Jahrgang zusammengefasst
      assert.equal(s.schule.klassen.length, 2);
      const einzel = s.schule.klassen.find((x: { zusammengefasst: boolean }) => !x.zusammengefasst);
      const pool = s.schule.klassen.find((x: { zusammengefasst: boolean }) => x.zusammengefasst);
      assert.equal(einzel.iservKey, w.KEY.a6);
      assert.ok(einzel.jahrgang === 6 || einzel.jahrgang === null, "Jahrgang je nach App aus dem Klassennamen");
      assert.equal(einzel.kinder, 5);
      assert.ok(einzel.kinder >= MIN_ZELLE);
      assert.equal(pool.iservKey, null, "die Zusammenfassung nennt keine Klasse");
      assert.ok(pool.jahrgang === 5 || pool.jahrgang === null);
      assert.equal(pool.kinder, 4 + 4, "5a: anna, ben, cleo, ulf; 5b: dora, emil, udo und das CSV-Kind");
      // die Wochenmaske trägt opake Schlüssel, nie die users.id
      const text = JSON.stringify(s);
      for (const id of Object.values(w.k)) assert.ok(!text.includes(id), "keine users.id in der Schulübersicht");
      assert.ok(Object.keys(einzel.wochenmaske).length === 5);
      assert.doesNotMatch(text, /"(name|teacher|lehrkraft)":/i, "keine Namen, keine Lehrkräfte");
      // schulzahlen: ja; Kind: 403; zweite Abfrage aus der Speicherschicht (gleicher Stand)
      const sven = await json(await w.ruf("/schule", { cookie: w.cookie.sven }));
      assert.equal(sven.status, "ok");
      assert.equal(sven.stand, s.stand, "aus der Speicherschicht");
      assert.equal((await w.ruf("/schule", { cookie: w.cookie.anna })).status, 403);
      // eine neue Runde in 6a macht den Eintrag ungültig (Tag der Klasse), die Schulzahlen werden neu gerechnet
      const alt = s.stand as number;
      await new Promise((r) => setTimeout(r, 5));
      const { invalidate, classTag } = await import("../../cache.ts");
      invalidate(w.db, classTag(w.klasseId("Klasse 6a")));
      const neu = await json(await w.ruf("/schule", { cookie: w.cookie.ada }));
      assert.ok(neu.status === "ok" && (neu.stand > alt || neu.veraltet === true), "neu gerechnet oder letzter Stand mit Kennzeichen");
    } finally { w.close(); }
  });
});

test("503 statt Inline-Rückfall: ohne Rechen-Thread antwortet das Fach mit 503, Retry-After und JSON { error, code }", async () => {
  await mitUmgebung({}, async () => {
    const w = await welt();
    try {
      w.compute.kennzahlenImHauptThread = false; // wie ein Fach ohne Worker (Rechenhaus aus)
      for (const [pfad, cookie] of [[`/klasse/${encodeURIComponent(w.KEY.a5)}`, w.cookie.lena], [`/kind/${w.p.anna}`, w.cookie.lena], ["/schule", w.cookie.ada]] as const) {
        const r = await w.ruf(pfad, { cookie });
        assert.equal(r.status, 503, pfad);
        assert.ok(Number(r.headers.get("retry-after")) >= 1, "Retry-After");
        const antwort = await json(r);
        assert.equal(antwort.code, "ueberlastet");
        assert.equal(typeof antwort.error, "string");
      }
      // die Routen ohne Berechnung (Runde 1, Anker-Runde) antworten weiter
      assert.equal((await w.ruf(`/mitglieder/${encodeURIComponent(w.KEY.a5)}`, { cookie: w.cookie.lena })).status, 200);
      assert.equal((await w.ruf(`/kind/${w.p.anna}?modus=anker`, { cookie: w.cookie.lena })).status, 200);
    } finally { w.close(); }
  });
});

test("Teilaufrufe: 100 Aufrufe stellen keine Fach-Sitzung aus (gleiche Zeilenzahl in sessions) und leeren den Zwischenspeicher nicht (version() von ALL_TAG gleich)", async () => {
  await mitUmgebung({}, async () => {
    const w = await welt();
    try {
      const zahl = () => get<{ n: number }>(w.db, "SELECT count(*) AS n FROM sessions")!.n;
      const vorher = zahl();
      const version = tagVersion(w.db, ALL_TAG);
      const body = { gruppe: w.KEY.a5, koordinator: "physik", personen: [w.p.anna!, w.p.ben!] };
      for (let i = 0; i < 100; i++) {
        const r = await w.ruf("/personen", { methode: "POST", cookie: w.cookie.lena, body });
        assert.equal(r.status, 200);
        assert.equal(fachCookies(r).length, 0, "kein Fach-Cookie");
      }
      assert.equal(zahl(), vorher, "keine Zeile in sessions");
      assert.equal(tagVersion(w.db, ALL_TAG), version, "ALL_TAG unverändert: ein Teilaufruf leert nichts");
      // auch bei einem Fehler (Recht fehlt) bleiben beide gleich und bei „stiller Anmeldung“ wird nicht umgeleitet
      const abgewiesen = await w.ruf("/personen", { methode: "POST", body });
      assert.equal(abgewiesen.status, 403);
      assert.equal(abgewiesen.headers.get("location"), null);
      assert.equal(zahl(), vorher);
      assert.equal(tagVersion(w.db, ALL_TAG), version);
    } finally { w.close(); }
  });
});

test("Drossel: nur im ersten Fach aus FAECHER, Ansichten 20 je Minute, Nachfragen zählen nicht, 429 mit Retry-After; in jedem anderen Fach 404", async () => {
  await mitUmgebung({}, async () => {
    const w = await welt();
    try {
      const drossel = (body: unknown) => w.ruf("/drossel", { methode: "POST", body });
      for (let i = 0; i < 20; i++) assert.equal((await drossel({ person: "lena", art: "ansicht" })).status, 200, `Aufruf ${i + 1}`);
      const gesperrt = await drossel({ person: "lena", art: "ansicht" });
      assert.equal(gesperrt.status, 429);
      assert.ok(Number(gesperrt.headers.get("retry-after")) >= 1);
      assert.equal((await json(gesperrt)).code, "gedrosselt");
      assert.equal((await drossel({ person: "lena", art: "ansicht", nachfrage: true })).status, 200, "Nachfragen zählen nicht");
      assert.equal((await drossel({ person: "lars", art: "ansicht" })).status, 200, "eigener Zähler je Person");
      assert.equal((await drossel({ person: "lena", art: "export" })).status, 200, "eigener Zähler je Art");
      assert.equal((await drossel({ person: "lena", art: "schule" })).status, 400);
      assert.equal((await drossel({ art: "ansicht" })).status, 400);
      // die Drossel braucht kein Recht, aber das Geheimnis
      assert.equal((await w.ruf("/drossel", { methode: "POST", geheim: null, body: { person: "x", art: "ansicht" } })).status, 404);
      // ein anderes Fach hat keinen Zähler
      await mitUmgebung({ FAECHER: FAECHER_ANDERS }, async () => {
        const r = await w.ruf("/drossel", { methode: "POST", body: { person: "x", art: "ansicht" } });
        assert.equal(r.status, 404);
        assert.equal((await json(r)).code, "kein-zaehler");
      });
    } finally { w.close(); }
  });
});

test("Fach-Schulübersicht: Antwortform unverändert (Snapshot der Felder, SchoolClassRow.teacher bleibt im Fach)", async () => {
  await mitUmgebung({}, async () => {
    const w = await welt();
    try {
      const uebersicht = buildSchoolOverview(w.db, catalog, []);
      assert.deepEqual(Object.keys(uebersicht).sort(), ["inhalte", "klassen", "lastWeekFrom", "rekorde", "today", "verlauf", "weekFrom", "yearFrom", "zahlen"], "keine neuen Felder");
      const zeile = uebersicht.klassen[0]!;
      assert.deepEqual(Object.keys(zeile).sort(), ["active", "classId", "lastActive", "name", "openHomework", "quietDays", "students", "tasksPerKid", "teacher"]);
    } finally { w.close(); }
  });
});

test("Paket 11: /ferien und /namen der internen Routen, `genutzt` in den Kind-Antworten, Testhaken KONTO_TEST_AUSFALL nur im Testsystem", async () => {
  await mitUmgebung({}, async () => {
    const w = await welt();
    try {
      // /ferien: nur mit Geheimnis, Liste von [erster, letzter Tag]
      assert.equal((await w.ruf("/ferien", { cookie: w.cookie.ada, geheim: null })).status, 404);
      const ferien = await json(await w.ruf("/ferien", { cookie: w.cookie.lena }));
      assert.equal(ferien.fach, EIGENES);
      assert.ok(Array.isArray(ferien.ferien) && ferien.ferien.every((p: unknown) => Array.isArray(p) && p.length === 2));
      // /namen: Namen nur für Kinder mit Einzelkind- oder Admin-Recht (ohne Anker); die Klassenlehrkraft bekommt keine Namen über diesen Weg
      const ohneRecht = await json(await w.ruf("/namen", { methode: "POST", cookie: w.cookie.lena, body: { personen: [w.p.anna] } }));
      assert.deepEqual(ohneRecht.namen, {});
      const admin = await json(await w.ruf("/namen", { methode: "POST", cookie: w.cookie.ada, body: { personen: [w.p.anna, "gibt-es-nicht"] } }));
      assert.deepEqual(Object.keys(admin.namen), [w.p.anna!]);
      assert.equal((await w.ruf("/namen", { methode: "POST", cookie: w.cookie.anna, body: { personen: [w.p.anna] } })).status, 403, "Kind-Sitzung");
      // genutzt in der Kind-Antwort (Fach im Einsatz?), nur Zähler
      const kind = await json(await w.ruf(`/kind/${w.p.anna}`, { cookie: w.cookie.ada }));
      assert.equal(typeof kind.genutzt?.genutzt, "boolean");
      // Testhaken: ohne TESTSYSTEM_HINWEIS wirkungslos, mit ihm antwortet das Fach auf jede interne Route mit 503
      await mitUmgebung({ KONTO_TEST_AUSFALL: EIGENES }, async () => {
        assert.equal((await w.ruf("/ferien", { cookie: w.cookie.lena })).status, 200, "ohne Testsystem ignoriert");
      });
      await mitUmgebung({ KONTO_TEST_AUSFALL: EIGENES, TESTSYSTEM_HINWEIS: "Testsystem" }, async () => {
        const r = await w.ruf("/ferien", { cookie: w.cookie.lena });
        assert.equal(r.status, 503);
        assert.equal((await json(r)).code, "ausgefallen");
        assert.ok(Number(r.headers.get("retry-after")) >= 1);
      });
      await mitUmgebung({ KONTO_TEST_AUSFALL: "nicht-dieses", TESTSYSTEM_HINWEIS: "Testsystem" }, async () => {
        assert.equal((await w.ruf("/ferien", { cookie: w.cookie.lena })).status, 200, "anderes Fach");
      });
    } finally { w.close(); }
  });
});

test("Paket 11: Übersichts-Routen im Einzelprozess (nur das eigene Fach erreichbar): Teilstatus, Rechte, Schalter, kein Fach-Cookie", async () => {
  await mitUmgebung({}, async () => {
    const w = await welt();
    const uebersicht = (pfad: string, cookie?: string, o: { methode?: string; body?: unknown } = {}) =>
      w.app.request(`/api/konto/uebersicht${pfad}`, {
        method: o.methode ?? "GET",
        headers: { ...(cookie ? { cookie } : {}), ...(o.body !== undefined ? { "content-type": "application/json", origin: "http://localhost:3000" } : {}) },
        body: o.body !== undefined ? JSON.stringify(o.body) : undefined,
      });
    try {
      const key = encodeURIComponent(w.KEY.a5);
      // ohne Konto-Cookie 403 mit Code, Kind-Sitzung 403
      const ohne = await uebersicht(`/klasse/${key}`);
      assert.equal(ohne.status, 403);
      assert.equal((await json(ohne)).code, "konto-anmeldung");
      assert.equal((await uebersicht("/meine", w.cookie.anna)).status, 403);
      // meine: Klasse und alle Fächer aus FAECHER
      const meine = await json(await uebersicht("/meine", w.cookie.lena));
      assert.deepEqual(meine.klassen.map((k: { name: string }) => k.name), ["Klasse 5a"]);
      assert.equal(meine.faecher.join(","), FAECHER);
      // Klasse: das eigene Fach antwortet, die anderen sind in diesem Prozess nicht erreichbar (kein Port): Teilstatus, der Rest bleibt
      const r = await uebersicht(`/klasse/${key}`, w.cookie.lena);
      assert.equal(r.status, 200, JSON.stringify(await r.clone().json()));
      const k = await json(r);
      assert.equal(k.faecher.find((f: { fach: string }) => f.fach === EIGENES).status, "ok");
      assert.ok(k.faecher.filter((f: { fach: string }) => f.fach !== EIGENES).every((f: { status: string }) => f.status === "nicht-erreichbar"));
      assert.ok(k.zeilen.length + k.ohneKonto.length >= 3, "Anna, Ben, Cleo, Ulf");
      assert.equal(fachCookies(r).length, 0, "nie eine Fach-Sitzung");
      // fremde Klasse 404, Admin darf
      assert.equal((await uebersicht(`/klasse/${encodeURIComponent(w.KEY.b5)}`, w.cookie.lena)).status, 404);
      assert.equal((await uebersicht(`/klasse/${encodeURIComponent(w.KEY.b5)}`, w.cookie.ada)).status, 200);
      // Kind: eigene Klasse ja, fremde nein; Kind ohne Konto-Zuordnung (Ulf) über (Fach, users.id)
      assert.equal((await uebersicht(`/kind/${w.p.anna}`, w.cookie.lena)).status, 200);
      assert.equal((await uebersicht(`/kind/${w.p.dora}`, w.cookie.lena)).status, 404);
      assert.equal((await uebersicht(`/kind-fach/${EIGENES}/${w.k.ulf}`, w.cookie.lena)).status, 200);
      { const rr = await uebersicht(`/kind-fach/${EIGENES}/${w.k.udo}`, w.cookie.lena); assert.equal(rr.status, 404, JSON.stringify(await rr.json())); }
      assert.equal((await uebersicht(`/kind-fach/Mathe%2F../${w.k.ulf}`, w.cookie.lena)).status, 404);
      // ohne Schalter KONTO_UEBERSICHT geschlossen (404), ohne Geheimnis nicht eingerichtet (503 mit Code)
      await mitUmgebung({ KONTO_UEBERSICHT: undefined }, async () => assert.equal((await uebersicht(`/klasse/${key}`, w.cookie.lena)).status, 404));
      await mitUmgebung({ KONTO_INTERN: undefined }, async () => {
        const zu = await uebersicht(`/klasse/${key}`, w.cookie.lena);
        assert.equal(zu.status, 503);
        assert.equal((await json(zu)).code, "intern-fehlt");
      });
    } finally { w.close(); }
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------
// Paket 12: Schulübersicht, Export, Zugriffsprotokoll

/** Eine Welt, in der die Klasse 6a das Fach nutzt: fünf Kinder üben heute, eine Zuweisung mit Frist liegt vor */
async function weltMitEinsatz() {
  const w = await welt();
  const heute = new Date().toISOString();
  run(w.db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, due_date, created_by, created_at) VALUES ('p12', ?, 'block', 'a', 1, 6, ?, ?, ?)", w.klasseId("Klasse 6a"), new Date(Date.now() + 5 * 86_400_000).toLocaleDateString("sv-SE"), w.t.lena, heute);
  for (const id of [w.k.f1, w.k.f2, w.k.f3, w.k.f4, w.k.f5]) run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'block', 'a', 2, 5, 6, 80, ?, '[]')", id, heute);
  const uebersicht = (pfad: string, cookie?: string, o: { methode?: string; body?: unknown } = {}) =>
    w.app.request(`/api/konto/uebersicht${pfad}`, {
      method: o.methode ?? "GET",
      headers: { ...(cookie ? { cookie } : {}), ...(o.body !== undefined ? { "content-type": "application/json", origin: "http://localhost:3000" } : {}) },
      body: o.body !== undefined ? JSON.stringify(o.body) : undefined,
    });
  const zaehler = (person: string | null, art: string, gegenstand: string): number =>
    (w.roh.prepare("SELECT zaehler FROM konto__zugriff WHERE person_id = ? AND art = ? AND gegenstand = ?").get(person, art, gegenstand) as { zaehler: number } | undefined)?.zaehler ?? 0;
  return { ...w, uebersicht, zaehler };
}

test("Paket 12: Stufe 1 der Fach-Schulzahlen schreibt verknüpfte Kinder auf die Konto-Person um (p:), nicht verknüpfte behalten den opaken Schlüssel; Stufe 2 bleibt wie bisher", async () => {
  await mitUmgebung({}, async () => {
    const w = await weltMitEinsatz();
    try {
      const eins = await json(await w.ruf("/schule?stufe=1", { cookie: w.cookie.ada }));
      assert.equal(eins.status, "ok");
      assert.equal(eins.schule.stufe, 1);
      const sechs = eins.schule.klassen.find((x: { iservKey: string | null }) => x.iservKey === w.KEY.a6);
      assert.ok(sechs, "6a hat 5 Kinder und bleibt einzeln");
      assert.equal(sechs.imEinsatz, true);
      assert.deepEqual([...sechs.alle].sort(), [w.p.f1, w.p.f2, w.p.f3, w.p.f4, w.p.f5].map((p) => `p:${p}`).sort(), "verknüpfte Kinder: Schlüssel der Konto-Person");
      assert.equal(sechs.aktiv28.length, 5);
      assert.equal(eins.schule.woche.diese.aktive.length, 5);
      const text = JSON.stringify(eins);
      for (const id of Object.values(w.k)) assert.ok(!text.includes(id), "keine users.id");
      // nicht verknüpfte Kinder (ulf, udo, das CSV-Kind): opake Schlüssel in der Zusammenfassung der Klassen im Einsatz, nie eine Konto-Person
      // Klassennamen stehen seit dem Klassennamen-Rückfall an den Klassen (keine Personendaten), sonst kein Name und keine userId
      const ohneKlassenNamen = JSON.stringify({ ...eins, schule: { ...eins.schule, klassen: eins.schule.klassen.map(({ name: _name, ...k }: { name?: string }) => k) } });
      assert.doesNotMatch(ohneKlassenNamen, /"(name|userId)":/);
      // Stufe 2 (ohne Parameter): wie bisher, mit Hausaufgaben und mitZuweisung
      const zwei = await json(await w.ruf("/schule", { cookie: w.cookie.ada }));
      assert.equal(zwei.schule.stufe, 2);
      const z6 = zwei.schule.klassen.find((x: { iservKey: string | null }) => x.iservKey === w.KEY.a6);
      assert.equal(z6.mitZuweisung.length, 5, "alle fünf Kinder haben die Zuweisung");
      assert.ok(z6.mitZuweisung.every((k: string) => k.startsWith("p:")));
      // falsche Werte fallen auf Stufe 2 zurück, eine Vergleichswoche nur als Montag in den Daten
      assert.equal((await json(await w.ruf("/schule?stufe=7", { cookie: w.cookie.ada }))).schule.stufe, 2);
      const mitVergleich = await json(await w.ruf("/schule?stufe=1&vergleich=2026-12-09", { cookie: w.cookie.ada }));
      assert.equal(mitVergleich.schule.woche.vorher, null, "ein Mittwoch ist keine Vergleichswoche");
    } finally { w.close(); }
  });
});

test("Paket 12: Schulübersicht am Koordinator: Rechte (Klassenleitung 404, Kind 403, schulzahlen und Admin 200), nie Namen, schulzahlen ohne Heatmap, Klassen und Stufe 2", async () => {
  await mitUmgebung({}, async () => {
    const w = await weltMitEinsatz();
    try {
      const ohne = await w.uebersicht("/schule");
      assert.equal(ohne.status, 403);
      assert.equal((await json(ohne)).code, "konto-anmeldung");
      assert.equal((await w.uebersicht("/schule", w.cookie.anna)).status, 403, "Kind-Sitzung");
      assert.equal((await w.uebersicht("/schule", w.cookie.lena)).status, 404, "Klassenleitung ohne schulzahlen: nichts zu sehen");

      const sven = await json(await w.uebersicht("/schule", w.cookie.sven));
      assert.equal(sven.admin, false);
      assert.equal(sven.heatmap, null);
      assert.equal(sven.klassen, null);
      assert.equal(sven.v4, null);
      assert.equal(sven.v3?.klassen ?? null, null);
      assert.equal(sven.v7?.lehrkraefteMitZuweisung ?? null, null);
      assert.equal(sven.woche?.lehrkraefteMitZuweisung ?? null, null);
      assert.deepEqual(sven.faecherZeilen, [], "schulzahlen: aus dem Fächervergleich nur Verlauf und Reichweite (Plan 8.3 C, Nr. 14), keine Tabelle „Fächer im Einsatz“");
      assert.ok(sven.verlauf.faecher.length > 0, "der Verlauf je Fach bleibt");
      const eigenes = sven.faecher.find((f: { fach: string }) => f.fach === EIGENES);
      assert.equal(eigenes.status, "ok");
      assert.equal(eigenes.stufe2, "keine-berechtigung", "für schulzahlen wird die Stufe 2 nicht einmal gerechnet");
      assert.ok(sven.faecher.filter((f: { fach: string }) => f.fach !== EIGENES).every((f: { status: string }) => f.status === "nicht-erreichbar"), "die anderen Fächer laufen in diesem Prozess nicht");
      assert.equal(sven.reichweite.kinder, 5);
      assert.deepEqual(sven.reichweite.nachFaechern, [0, 1 - 1 + 0, 0, 0].map((x, i) => (i === 1 ? 5 : x)), "fünf Kinder, alle in einem Fach aktiv");
      assert.equal(sven.woche.aktiveKinder.diese, 5);

      const ada = await json(await w.uebersicht("/schule", w.cookie.ada));
      assert.equal(ada.admin, true);
      assert.ok(Array.isArray(ada.heatmap) && Array.isArray(ada.klassen) && Array.isArray(ada.v4));
      assert.equal(ada.klassen[0].name, "Klasse 6a", "Klassennamen nur für Plattform-Admins");
      assert.ok(ada.faecherZeilen.length > 0, "Plattform-Admins sehen die Tabelle „Fächer im Einsatz“");

      // nie Namen von Kindern oder Lehrkräften, nie users.id oder Konto-Personen: weder für schulzahlen noch für Admins
      for (const antwort of [sven, ada]) {
        const text = JSON.stringify(antwort);
        for (const id of [...Object.values(w.k), ...Object.values(w.t), ...Object.values(w.p).filter((p): p is string => !!p)]) assert.ok(!text.includes(id), `keine ID in der Antwort (${id.slice(0, 8)})`);
        assert.doesNotMatch(text, /"p:/);
        for (const name of ["anna", "ben", "cleo", "dora", "lena", "lars", "ada", "sven", "f1", "f2"]) assert.ok(!text.includes(`"${name}"`), `kein Name ${name}`);
      }
      assert.doesNotMatch(JSON.stringify(sven), /Klasse 6a|Klasse 5a/, "schulzahlen sieht keine Klassennamen");
    } finally { w.close(); }
  });
});

test("Paket 12: Zugriffsprotokoll am Koordinator: eine Zeile je Lehrkraft, Art, Gegenstand und Tag mit Zähler; Ansicht, Export und Druck getrennt, ohne Inhalte", async () => {
  await mitUmgebung({}, async () => {
    const w = await weltMitEinsatz();
    try {
      assert.equal((await w.uebersicht("/schule", w.cookie.sven)).status, 200);
      assert.equal((await w.uebersicht("/schule", w.cookie.sven)).status, 200);
      assert.equal(w.zaehler(w.p.sven, "schule", "schule"), 2, "zwei Aufrufe am selben Tag sind eine Zeile mit Zähler 2");
      assert.equal((await w.uebersicht("/schule/export?format=csv", w.cookie.sven)).status, 200);
      assert.equal(w.zaehler(w.p.sven, "export", "schule"), 1);
      // Druck: ein PDF zählt einmal, Art „druck“; ohne das Recht nichts, auch kein Lauf von Typst
      await mitTypst("attrappe", async (typst) => {
        const druck = (was: string, cookie: string | undefined, body: Record<string, unknown>) => w.uebersicht(`/druck/${was}`, cookie, { methode: "POST", body });
        const r = await druck("schule", w.cookie.sven, {});
        assert.deepEqual([r.status, r.headers.get("content-type"), r.headers.get("cache-control"), r.headers.get("content-disposition")], [200, "application/pdf", "no-store", 'inline; filename="Schuluebersicht.pdf"']);
        assert.equal(w.zaehler(w.p.sven, "druck", "schule"), 1);
        assert.equal((await druck("schule", w.cookie.lena, {})).status, 404);
        assert.equal(w.zaehler(w.p.lena, "druck", "schule"), 0);
        const key = encodeURIComponent(w.KEY.a5);
        assert.equal((await druck("klasse", w.cookie.lena, { gruppenKey: w.KEY.a5, ansicht: "matrix" })).status, 200);
        assert.equal(w.zaehler(w.p.lena, "druck", `klasse:${w.KEY.a5}`), 1);
        assert.equal((await druck("klasse", w.cookie.lena, { gruppenKey: w.KEY.b5 })).status, 404, "fremde Klasse");
        assert.equal((await w.uebersicht(`/klasse/${key}/export?format=csv`, w.cookie.lena)).status, 200);
        assert.equal(w.zaehler(w.p.lena, "export", `klasse:${w.KEY.a5}`), 1);
        // ein Kind (Konto-Person): Gegenstand `kind:<Person>`, dasselbe Recht wie die Ansicht
        const druckKind = (cookie: string | undefined, personId: string | null) => druck("kind", cookie, { personId });
        const kind = await druckKind(w.cookie.lena, w.p.anna);
        assert.deepEqual([kind.status, kind.headers.get("content-disposition")], [200, 'inline; filename="Kind-alle-Faecher.pdf"'], "nie der Name des Kindes");
        assert.equal(w.zaehler(w.p.lena, "druck", `kind:${w.p.anna}`), 1);
        assert.equal((await druckKind(w.cookie.lena, w.p.anna)).status, 200);
        assert.equal(w.zaehler(w.p.lena, "druck", `kind:${w.p.anna}`), 2, "zwei Drucke am selben Tag sind eine Zeile mit Zähler 2");
        const laeufe = typst.laeufe();
        assert.equal((await druckKind(w.cookie.lena, w.p.dora)).status, 404, "Kind einer fremden Klasse");
        assert.equal(w.zaehler(w.p.lena, "druck", `kind:${w.p.dora}`), 0);
        assert.equal((await druckKind(w.cookie.sven, w.p.anna)).status, 404, "schulzahlen allein öffnet kein Kind");
        assert.equal(w.zaehler(w.p.sven, "druck", `kind:${w.p.anna}`), 0);
        assert.equal((await druckKind(w.cookie.anna, w.p.anna)).status, 403, "Kind-Sitzung");
        assert.equal((await druckKind(undefined, w.p.anna)).status, 403, "ohne Konto-Sitzung");
        assert.equal((await druckKind(w.cookie.lena, "gibt-es-nicht")).status, 404);
        assert.equal((await druckKind(w.cookie.lena, null)).status, 400, "ohne Kind");
        assert.equal(typst.laeufe(), laeufe, "Abgelehntes setzt kein PDF");
        assert.equal((await druckKind(w.cookie.ada, w.p.dora)).status, 200, "Plattform-Admins dürfen");
        assert.equal(w.zaehler(w.p.ada, "druck", `kind:${w.p.dora}`), 1);
        // Kind ohne Konto-Zuordnung (nur ein Fach): dasselbe Recht wie die Ansicht, Gegenstand wie beim Öffnen
        const druckEinFach = (cookie: string | undefined, userId: string) => druck("kind", cookie, { fach: EIGENES, userId });
        assert.equal((await druckEinFach(w.cookie.lena, w.k.ulf)).status, 200);
        assert.equal(w.zaehler(w.p.lena, "druck", `kind-fach:${EIGENES}:${w.k.ulf}`), 1);
        assert.equal((await druckEinFach(w.cookie.anna, w.k.ulf)).status, 403, "Kind-Sitzung");
        assert.equal((await druckEinFach(w.cookie.sven, w.k.ulf)).status, 404, "schulzahlen allein");
        assert.deepEqual(typst.reste(), []);
      });
      // ohne Inhalte: die Tabelle kennt nur Person, Art, Gegenstand, Tag und Zähler
      const spalten = (w.roh.prepare("PRAGMA table_info(konto__zugriff)").all() as { name: string }[]).map((c) => c.name).sort();
      assert.deepEqual(spalten, ["art", "gegenstand", "person_id", "tag", "zaehler"]);
      const zeilen = w.roh.prepare("SELECT gegenstand FROM konto__zugriff").all() as { gegenstand: string }[];
      for (const z of zeilen) assert.match(z.gegenstand, /^(schule|klasse:.+|kind:.+|kind-fach:.+)$/);
    } finally { w.close(); }
  });
});

test("Paket 12: Export: CSV und XLSX, mit pseudo ohne Namen, Header mit Zeitraum und „vertraulich“, nie zwischengespeichert; Recht wie die Ansicht", async () => {
  await mitUmgebung({}, async () => {
    const w = await weltMitEinsatz();
    try {
      const key = encodeURIComponent(w.KEY.a5);
      assert.equal((await w.uebersicht(`/klasse/${key}/export?format=csv`)).status, 403, "ohne Konto-Sitzung");
      assert.equal((await w.uebersicht(`/klasse/${key}/export?format=csv`, w.cookie.anna)).status, 403, "Kind-Sitzung");
      assert.equal((await w.uebersicht(`/klasse/${encodeURIComponent(w.KEY.b5)}/export?format=csv`, w.cookie.lena)).status, 404, "fremde Klasse");
      assert.equal((await w.uebersicht("/schule/export?format=csv", w.cookie.lena)).status, 404, "die Schulübersicht braucht schulzahlen");
      assert.equal((await w.uebersicht(`/klasse/${key}/export?format=pdf`, w.cookie.lena)).status, 400);

      const offen = await w.uebersicht(`/klasse/${key}/export?format=csv`, w.cookie.lena);
      assert.equal(offen.status, 200);
      assert.match(offen.headers.get("content-type") ?? "", /^text\/csv/);
      assert.equal(offen.headers.get("cache-control"), "no-store");
      assert.match(offen.headers.get("content-disposition") ?? "", /^attachment; filename="[^"]+\.csv"/);
      const csv = await offen.text();
      assert.match(csv, /Vertraulich/);
      assert.match(csv, /Zeitraum: Schuljahr bis \d+\.\d+\.\d{4}/);
      assert.match(csv, /anna/, "ohne pseudo stehen die Namen der eigenen Klasse");

      const pseudo = await (await w.uebersicht(`/klasse/${key}/export?format=csv&pseudo=1`, w.cookie.lena)).text();
      assert.doesNotMatch(pseudo, /anna|\bben\b|cleo|ulf/i, pseudo);
      assert.match(pseudo, /Kind 01/);
      assert.match(pseudo, /Nummern statt Namen/);
      assert.match(pseudo, /Vertraulich/);

      const xlsx = await w.uebersicht(`/klasse/${key}/export?format=xlsx&pseudo=1`, w.cookie.lena);
      assert.equal(xlsx.status, 200);
      assert.match(xlsx.headers.get("content-type") ?? "", /spreadsheetml/);
      assert.equal(Buffer.from(await xlsx.arrayBuffer()).subarray(0, 2).toString(), "PK", "eine ZIP-Datei (XLSX)");

      for (const format of ["csv", "xlsx"]) {
        const schule = await w.uebersicht(`/schule/export?format=${format}&pseudo=1`, w.cookie.ada);
        assert.equal(schule.status, 200);
        if (format === "csv") {
          const t = await schule.text();
          assert.match(t, /Schulübersicht/);
          assert.match(t, /Vertraulich/);
          assert.doesNotMatch(t, /Klasse 6a|anna|lena/);
        }
      }
    } finally { w.close(); }
  });
});

test("Paket 12: Export gedrosselt auf 30 je Stunde und Lehrkraft (429 mit Retry-After), eine Ansicht zählt dort nicht; ohne Protokoll keine Datei (503)", async () => {
  await mitUmgebung({}, async () => {
    const w = await weltMitEinsatz();
    try {
      for (let i = 0; i < 30; i++) assert.equal((await w.uebersicht("/schule/export?format=csv", w.cookie.sven)).status, 200, `Export ${i + 1}`);
      const zu = await w.uebersicht("/schule/export?format=csv", w.cookie.sven);
      assert.equal(zu.status, 429);
      assert.ok(Number(zu.headers.get("retry-after")) >= 1);
      const b = await json(zu);
      assert.equal(b.code, "gedrosselt");
      assert.equal(w.zaehler(w.p.sven, "export", "schule"), 30, "der abgelehnte Export steht nicht im Protokoll");
      // eine andere Lehrkraft hat ihre eigene Grenze, und die Ansicht der gesperrten Person läuft weiter (eigene Art)
      assert.equal((await w.uebersicht("/schule/export?format=csv", w.cookie.ada)).status, 200);
      assert.equal((await w.uebersicht("/schule", w.cookie.sven)).status, 200);
      // Protokoll nicht schreibbar: kein Export, aber die Ansicht läuft (fail-open)
      const mitLog = await weltMitEinsatz();
      try {
        mitLog.roh.exec("ALTER TABLE konto__zugriff RENAME TO konto__zugriff_weg");
        const fehler = console.error;
        console.error = () => {};
        try {
          const kein = await mitLog.uebersicht("/schule/export?format=csv", mitLog.cookie.sven);
          assert.equal(kein.status, 503);
          assert.doesNotMatch(kein.headers.get("content-type") ?? "", /csv/);
          assert.equal((await mitLog.uebersicht("/schule", mitLog.cookie.sven)).status, 200);
        } finally { console.error = fehler; }
      } finally { mitLog.close(); }
    } finally { w.close(); }
  });
});

test("Paket 18: Gesprächsbogen in der echten App: CSRF-Schutz, Fach-Admin allein 403, nicht verknüpftes Kind, nur gewählte Kinder, der Zwischenspeicher bleibt", async () => {
  await mitUmgebung({ KONTO_VERWALTUNG: "an" }, async () => {
    const w = await weltMitEinsatz();
    const bogen = (cookie: string, body: unknown, kopf: Record<string, string> = { origin: "http://localhost:3000" }, pfad = "bogen") =>
      w.app.request(`/api/verwaltung/uebersicht/${pfad}`, { method: "POST", headers: { "content-type": "application/json", cookie, ...kopf }, body: JSON.stringify(body) });
    try {
      const body = { gruppenKey: w.KEY.a5, kinder: [w.p.anna, `${EIGENES}:${w.k.ulf}`] };
      // fremde Herkunft: abgelehnt, bevor die Route etwas tut
      const fremd = await bogen(w.cookie.lena, body, { origin: "https://fremd.example", "sec-fetch-site": "cross-site" });
      assert.equal(fremd.status, 403);
      assert.match((await json(fremd)).error, /fremden Seite/);
      await mitTypst("attrappe", async (typst) => {
        for (const was of ["bogen", "elternabend", "klasse", "kind", "schule"]) assert.equal((await bogen(w.cookie.lena, body, { origin: "https://fremd.example", "sec-fetch-site": "cross-site" }, `druck/${was}`)).status, 403, was);
        assert.equal(typst.laeufe(), 0);
      });
      assert.equal(w.zaehler(w.p.lena, "bogen", `kind:${w.p.anna}`), 0);

      const version = tagVersion(w.db, ALL_TAG);
      const r = await bogen(w.cookie.lena, body);
      const b = await json(r);
      assert.equal(r.status, 200, JSON.stringify(b));
      assert.equal(tagVersion(w.db, ALL_TAG), version, "ein Bogen leert den Zwischenspeicher der Lehrkräfte nicht");
      assert.equal(fachCookies(r).length, 0, "nie eine Fach-Sitzung");
      assert.deepEqual(b.boegen.map((x: { name: string; nurFach: string | null }) => [x.name, x.nurFach]), [["anna", null], ["ulf", EIGENES]]);
      assert.doesNotMatch(JSON.stringify(b), /"(ben|cleo)"/);
      assert.equal(w.zaehler(w.p.lena, "bogen", `kind:${w.p.anna}`), 1);
      assert.equal(w.zaehler(w.p.lena, "bogen", `kind-fach:${EIGENES}:${w.k.ulf}`), 1);
      // ein Kind der Parallelklasse (nicht verknüpft): nicht 200; die anderen Fächer laufen hier nicht, das eigene kennt es nicht in dieser Klasse
      assert.equal((await bogen(w.cookie.lena, { gruppenKey: w.KEY.a5, kinder: [`${EIGENES}:${w.k.udo}`] })).status, 404);
      assert.equal((await bogen(w.cookie.sven, body)).status, 404, "nur schulzahlen");
      assert.equal((await bogen(w.cookie.anna, {})).status, 403, "Kind-Sitzung");
      // Fach-Admin ohne Klassenleitung: das Recht im Fach zählt auf Konto-Ebene nicht
      w.roh.prepare("DELETE FROM konto__klassenlehrkraft WHERE person_id = ?").run(w.p.lars);
      const konten = config.adminAccounts as string[];
      konten.push("lars");
      try { assert.equal((await bogen(w.cookie.lars, body)).status, 403); } finally { konten.pop(); }
      await mitUmgebung({ KONTO_VERWALTUNG: undefined }, async () => assert.equal((await bogen(w.cookie.lena, body)).status, 404));
    } finally { w.close(); }
  });
});
