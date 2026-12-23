// Einstellungen der Personen für alle Fächer (Paket 17.5) über die HTTP-Routen der echten App (createApp): GET/PUT /api/konto/einstellungen
// (404 ohne KONTO_VERWALTUNG, 403 für ein fremdes Fach), Vorrang der Konto-Ebene vor user_prefs in GET /api/me/prefs und GET /api/me (toApiUser,
// prefsGlobal und prefsKennung), PUT /api/me/prefs schreibt beide Ebenen, calcMethods (Mathe, Physik) bleiben je Fach, PUT /api/me/tours-seen
// vereinigt die Touren für alle Fächer.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/person-einstellung-app.test.ts   (in einer App; läuft in allen vieren)

import { ALLE_MIT_EIGENEM } from "./eigenes-fach.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config } from "@app/server/config.ts";
import { nowIso, openDatabase, run, type Db } from "@app/server/db.ts";
import { kontoNachLogin } from "../../konto/personen.ts";
import { legeKontoSitzungAn } from "../../konto/sitzung.ts";
import { vergissErstbefuellung } from "../../konto/person-einstellung.ts";

const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [{ id: "a", title: "Übung a", coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } }] }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));
const FAECHER = ALLE_MIT_EIGENEM;
const BASIS = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", KONTO_SITZUNG_FAECHER: FAECHER, FAECHER, KONTO_VERWALTUNG: "an", FACH_PORTS: undefined, KONTO_INTERN: undefined };

async function mitUmgebung<T>(env: Record<string, string | undefined>, f: () => Promise<T>): Promise<T> {
  const alt: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) { alt[k] = process.env[k]; if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  try { return await f(); } finally { for (const k of Object.keys(alt)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
}
type Roh = { prepare(s: string): { get(...a: unknown[]): Record<string, unknown> | undefined; run(...a: unknown[]): unknown; all(...a: unknown[]): Record<string, unknown>[] } };
const roh = (db: Db) => (db as unknown as { roh(): Roh }).roh();

/** Fach dieser App (aus der Konto-Zuordnung nach dem Login) */
const fachVon = (db: Db) => roh(db).prepare("SELECT fach FROM konto__zuordnung LIMIT 1").get()!.fach as string;
/** ein anderes Fach, das es in dieser App nicht ist */
const anderesFach = (fach: string, mitPad = false) => (mitPad ? (fach === "mathe" ? "physik" : "mathe") : (fach === "informatik" ? "musik" : "informatik"));

async function welt(rolle: "student" | "teacher") {
  vergissErstbefuellung();
  const db = openDatabase(":memory:");
  run(db, "INSERT INTO users (id, sub, name, role, origin, created_at) VALUES ('u1', 'sub-1', 'Anna', ?, 'iserv', ?)", rolle, nowIso());
  kontoNachLogin(db, { userId: "u1", rolle, sub: "sub-1", uuid: "uuid-1" });
  const person = roh(db).prepare("SELECT id FROM konto__person").get()!.id as string;
  const fach = fachVon(db);
  // dieselbe Person auch in einem zweiten Fach (Zeile wie nach dem Login dort); erreichbar ist es hier nicht
  const zweites = anderesFach(fach, fach === "mathe" || fach === "physik");
  roh(db).prepare("INSERT INTO konto__zuordnung (fach, user_id, person_id, quelle, rolle, stand, created_at, created_by, claims_stand) VALUES (?, 'x1', ?, 'auto', ?, ?, ?, 'test', ?)")
    .run(zweites, person, rolle, nowIso(), nowIso(), nowIso());
  // die Erstbefüllung gilt als gelaufen (sonst fragte sie das zweite Fach über das Netz)
  roh(db).prepare("INSERT INTO konto__person_einstellung (person_id, schluessel, fach, wert, updated_at) VALUES (?, 'erstbefuellt', '', ?, ?)").run(person, nowIso(), nowIso());
  const hilfe = new Hono();
  hilfe.get("/", (c) => c.json({ ok: legeKontoSitzungAn(db, c, person, { secure: config.cookieSecure }) }));
  const cookie = (await hilfe.request("/")).headers.getSetCookie().map((s) => s.split(";")[0]).join("; ");
  const app = createApp({ db, config: { ...config, logRequests: false, publicUrl: "http://localhost:3000" }, secret: "geheimnis", catalog });
  const rufe = (pfad: string, init: RequestInit = {}) => app.request(pfad, { ...init, headers: { cookie, "content-type": "application/json", origin: "http://localhost:3000", ...(init.headers ?? {}) } });
  return { db, person, fach, zweites, rufe };
}

test("GET/PUT /api/konto/einstellungen: 404 ohne KONTO_VERWALTUNG, 403 für ein Fach ohne die Person, 400 für Ungültiges", async () => {
  await mitUmgebung({ ...BASIS, KONTO_VERWALTUNG: undefined }, async () => {
    const w = await welt("student");
    assert.equal((await w.rufe("/api/konto/einstellungen")).status, 404);
    assert.equal((await w.rufe("/api/konto/einstellungen", { method: "PUT", body: JSON.stringify({ schluessel: "text_font", fach: null, wert: "lexend" }) })).status, 404);
  });
  await mitUmgebung(BASIS, async () => {
    const w = await welt("student");
    const lage = await w.rufe("/api/konto/einstellungen");
    assert.equal(lage.status, 200);
    const body = await lage.json();
    assert.deepEqual(body.faecher.map((f: { fach: string }) => f.fach).sort(), [w.fach, w.zweites].sort());
    // ein Fach, in dem die Person keine Zeile hat
    const fremd = ["mathe", "physik", "informatik", "musik"].find((f) => f !== w.fach && f !== w.zweites)!;
    const r403 = await w.rufe("/api/konto/einstellungen", { method: "PUT", body: JSON.stringify({ schluessel: "text_font", fach: fremd, wert: "lexend" }) });
    assert.equal(r403.status, 403);
    const r400 = await w.rufe("/api/konto/einstellungen", { method: "PUT", body: JSON.stringify({ schluessel: "calc_methods", fach: null, wert: "{}" }) });
    assert.equal(r400.status, 400);
    const ok = await w.rufe("/api/konto/einstellungen", { method: "PUT", body: JSON.stringify({ schluessel: "text_font", fach: null, wert: "lexend" }) });
    assert.equal(ok.status, 200);
    assert.equal((await ok.json()).zeilen.find((z: { schluessel: string }) => z.schluessel === "text_font").alle, "lexend");
  });
});

test("Vorrang der Konto-Ebene in GET /api/me/prefs und GET /api/me, PUT /api/me/prefs schreibt beide Ebenen", async () => {
  await mitUmgebung(BASIS, async () => {
    const w = await welt("student");
    // im Fach steht Standard, auf der Konto-Ebene OpenDyslexic
    run(w.db, "INSERT INTO user_prefs (user_id, text_font, updated_at) VALUES ('u1', 'standard', ?)", nowIso());
    roh(w.db).prepare("INSERT INTO konto__person_einstellung (person_id, schluessel, fach, wert, updated_at) VALUES (?, 'text_font', '', 'dyslexic', ?)").run(w.person, nowIso());
    const prefs = await (await w.rufe("/api/me/prefs")).json();
    assert.equal(prefs.textFont, "dyslexic");
    assert.ok(prefs.prefsGlobal.includes("textFont"));
    const me = await (await w.rufe("/api/me")).json();
    assert.equal(me.textFont, "dyslexic");
    assert.ok(me.prefsGlobal.includes("textFont"));
    assert.match(me.prefsKennung, /^[0-9a-f]{16}$/);
    assert.notEqual(me.prefsKennung, w.person, "nur ein Hash, nie die Konto-ID");
    if (w.fach === "informatik") {
      roh(w.db).prepare("INSERT INTO konto__person_einstellung (person_id, schluessel, fach, wert, updated_at) VALUES (?, 'ton', '', 'aus', ?)").run(w.person, nowIso());
      assert.equal((await (await w.rufe("/api/me")).json()).ton, "aus");
    }
    // PUT: user_prefs und die Zeile für alle Fächer
    const put = await w.rufe("/api/me/prefs", { method: "PUT", body: JSON.stringify({ textFont: "lexend" }) });
    assert.equal(put.status, 200);
    assert.equal((await put.json()).textFont, "lexend");
    assert.equal((w.db as unknown as Roh).prepare("SELECT text_font FROM user_prefs WHERE user_id = 'u1'").get()!.text_font, "lexend");
    assert.equal(roh(w.db).prepare("SELECT wert FROM konto__person_einstellung WHERE person_id = ? AND schluessel = 'text_font' AND fach = ''").get(w.person)!.wert, "lexend");
    // ohne KONTO_VERWALTUNG: nur user_prefs wirkt, die Wahl geht trotzdem in die Konto-Zeile mit
    await mitUmgebung({ KONTO_VERWALTUNG: undefined }, async () => {
      roh(w.db).prepare("UPDATE konto__person_einstellung SET wert = 'dyslexic' WHERE person_id = ? AND schluessel = 'text_font'").run(w.person);
      const ohne = await (await w.rufe("/api/me/prefs")).json();
      assert.equal(ohne.textFont, "lexend");
      assert.equal("prefsGlobal" in ohne, false);
      const me2 = await (await w.rufe("/api/me")).json();
      assert.equal("prefsKennung" in me2, false);
      // Informatik (Ton der Musik-Welt) schickt null, damit das Gerät einen früheren Ton aus dem Konto vergisst (globalePrefs.ts)
      if (w.fach === "informatik") assert.equal(me2.ton, null);
      await w.rufe("/api/me/prefs", { method: "PUT", body: JSON.stringify({ textFont: "standard" }) });
      assert.equal(roh(w.db).prepare("SELECT wert FROM konto__person_einstellung WHERE person_id = ? AND schluessel = 'text_font' AND fach = ''").get(w.person)!.wert, "standard");
    });
  });
});

test("PUT /api/me/tours-seen: Touren ohne Fach-Kennung für alle Fächer, mit Fach-Kennung nur im Fach", async () => {
  await mitUmgebung(BASIS, async () => {
    const w = await welt("teacher");
    roh(w.db).prepare("INSERT INTO konto__person_einstellung (person_id, schluessel, fach, wert, updated_at) VALUES (?, 'tours_seen', '', ?, ?)").run(w.person, JSON.stringify(["aus-anderem-fach"]), nowIso());
    const r = await w.rufe("/api/me/tours-seen", { method: "PUT", body: JSON.stringify({ id: "willkommen" }) });
    assert.equal(r.status, 200);
    assert.deepEqual((await r.json()).toursSeen.sort(), ["aus-anderem-fach", "willkommen"]);
    const f = await w.rufe("/api/me/tours-seen", { method: "PUT", body: JSON.stringify({ id: `${w.fach}-start` }) });
    assert.ok((await f.json()).toursSeen.includes(`${w.fach}-start`));
    const konto = JSON.parse(roh(w.db).prepare("SELECT wert FROM konto__person_einstellung WHERE person_id = ? AND schluessel = 'tours_seen'").get(w.person)!.wert as string) as string[];
    assert.deepEqual(konto.sort(), ["aus-anderem-fach", "willkommen"]);
    const me = await (await w.rufe("/api/me")).json();
    assert.deepEqual([...me.toursSeen].sort(), ["aus-anderem-fach", `${w.fach}-start`, "willkommen"].sort());
  });
});

test("PUT /api/me/prefs mit calcMethods (Mathe, Physik): bleibt in user_prefs dieses Fachs, nichts auf der Konto-Ebene", async () => {
  await mitUmgebung(BASIS, async () => {
    const w = await welt("student");
    if (w.fach !== "mathe" && w.fach !== "physik") return; // Rechenwege gibt es nur in Mathe und Physik
    const vorher = roh(w.db).prepare("SELECT schluessel, fach, wert FROM konto__person_einstellung WHERE person_id = ? ORDER BY schluessel, fach").all(w.person);
    const put = await w.rufe("/api/me/prefs", { method: "PUT", body: JSON.stringify({ calcMethods: { sub: "ee" } }) });
    assert.equal(put.status, 200);
    assert.deepEqual((await (await w.rufe("/api/me/prefs")).json()).calcMethods, { sub: "ee" });
    assert.match(String((w.db as unknown as Roh).prepare("SELECT calc_methods FROM user_prefs WHERE user_id = 'u1'").get()!.calc_methods), /"sub":"ee"/);
    // die Konto-Ebene (und damit das andere Fach) bleibt unverändert
    assert.deepEqual(roh(w.db).prepare("SELECT schluessel, fach, wert FROM konto__person_einstellung WHERE person_id = ? ORDER BY schluessel, fach").all(w.person), vorher);
  });
});
