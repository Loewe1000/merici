// Manuelle Verknüpfung von Fach-Personen durch Plattform-Admins (Plan 2.6, E4, Paket 13): server/konto/verknuepfen-manuell.ts und die Routen
// /api/konto/admin/plattform/{fachpersonen, verknuepfen, verknuepfen/vorpruefung}. Geprüft wird, dass die Konto-Person erst bei der Verknüpfung
// entsteht (Code-Kinder, Einladung, lokale Konten), alles in einer Transaktion (kein Rest bei einem Fehler), dieselben Regeln wie beim
// Zusammenführen (Rollen, Lehrkraft mit Zweitbestätigung, Sperrliste, Kennungen), dass Fach-Tabellen unberührt bleiben und dass nur
// Plattform-Admins mit frischer Anmeldung verknüpfen. Dazu: Passwort-Zurücksetzen eines lokalen Admins beendet auch die Konto-Sitzung einer
// manuell verknüpften Person.
// npx tsx --test packages/kern/server/tests/konto-verknuepfen-manuell.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Hono } from "hono";
import { HttpError } from "../errors.ts";
import { kontoAdminRouten } from "../konto/admin-routes.ts";
import { kontoNachLogin, personDerFachPerson, type KontoLogin } from "../konto/personen.ts";
import { legeKontoSitzungAn, entzieheKontoSitzungen } from "../konto/sitzung.ts";
import { trennen } from "../konto/operationen.ts";
import { probeVerknuepfen, pruefeVerknuepfen, verknuepfeFachPersonen } from "../konto/verknuepfen-manuell.ts";
import type { FachDatabase } from "../fach-db/fach-database.ts";
import { liesFachSuche, liesFreigaben, liesVerknuepfenVorpruefung, liesZusammenErgebnis } from "../../src/shared/konto-admin-types.ts";
import { fachSuchText, freigabeArtText, freigabeFachPersonenText, neuePersonenText } from "../../src/ui/konto-admin-text.ts";
import { KONTO_AN, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon, zahl, zeilen } from "./konto-hilfe.ts";

const T0 = Date.parse("2026-12-10T08:00:00.000Z");
const MIN = 60_000;
const ADMIN_A = "aaaaaaaa-1111-2222-3333-444444444444";
const ADMIN_B = "bbbbbbbb-1111-2222-3333-444444444444";
const ENV2 = { ...KONTO_AN, KONTO_SITZUNG: "an", KONTO_ADMIN_UUIDS: `${ADMIN_A}, ${ADMIN_B}` };
const ENV1 = { ...KONTO_AN, KONTO_SITZUNG: "an", KONTO_ADMIN_UUIDS: ADMIN_A };
const nowIso = new Date(T0).toISOString();

function welt(env: Record<string, string> = ENV2) {
  const datei = neueGesamtdatei("verknuepfen");
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  const roh = rohVon(mathe);
  // Spalten, die die echten Fach-Tabellen haben und der kleine Aufbau der Tests nicht (origin, iserv_uuid)
  for (const f of ["mathe", "physik"]) {
    rohVon(f === "mathe" ? mathe : physik).exec(`ALTER TABLE "${f}__users" ADD COLUMN origin TEXT; ALTER TABLE "${f}__users" ADD COLUMN iserv_uuid TEXT`);
  }
  const login = (db: FachDatabase, userId: string, l: Partial<KontoLogin> & { rolle?: "teacher" | "student"; name?: string }) => {
    const rolle = l.rolle ?? "student";
    legeFachPersonAn(db, userId, l.name ?? `Name ${userId}`, rolle);
    kontoNachLogin(db, { userId, rolle, sub: l.sub ?? `s-${userId}`, uuid: l.uuid ?? null }, { env: KONTO_AN, jetzt: nowIso });
    return personDerFachPerson(rohVon(db), db.fach, userId)!;
  };
  /** Fach-Person ohne Anmeldung über den Umgebungs-IServ: kein Login-Schritt, also keine Konto-Person */
  const ohneKonto = (db: FachDatabase, userId: string, name: string, o: { rolle?: "teacher" | "student"; origin?: string | null; sub?: string | null; uuid?: string | null } = {}) => {
    legeFachPersonAn(db, userId, name, o.rolle ?? "student");
    rohVon(db).prepare(`UPDATE "${db.fach}__users" SET origin = ?, sub = ?, iserv_uuid = ? WHERE id = ?`).run(o.origin ?? null, o.sub ?? null, o.uuid ?? null, userId);
  };
  const t1 = login(mathe, "t1", { rolle: "teacher", uuid: ADMIN_A });
  const t2 = login(mathe, "t2", { rolle: "teacher", uuid: ADMIN_B });
  const app = new Hono();
  app.onError((e, c) => (e instanceof HttpError ? c.json({ error: e.message, ...e.extra }, e.status) : c.json({ error: String(e) }, 500)));
  const zeit = { ms: T0 };
  app.post("/anmelden", async (c) => {
    const b = await c.req.json();
    return c.json({ ok: legeKontoSitzungAn(mathe, c, b.person, { secure: false, uuid: b.uuid ?? null, env, jetzt: b.jetzt ?? zeit.ms }) });
  });
  app.route("/api/konto/admin", kontoAdminRouten({
    db: mathe, secure: false, env, jetzt: () => zeit.ms,
    fachUser: (c) => {
      const id = c.req.header("x-user");
      const u = id ? (mathe.prepare("SELECT id, role FROM users WHERE id = ?").get(id) as { id: string; role: string } | undefined) : undefined;
      return u ?? null;
    },
    istFachAdmin: (c) => c.req.header("x-fach-admin") === "1",
    fachCookie: (c) => c.req.header("x-fach-cookie"),
  }));
  const sitzung = async (person: string, uuid: string | null, angelegt = zeit.ms) => {
    const r = await app.request("/anmelden", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ person, uuid, jetzt: angelegt }) });
    assert.equal((await r.json()).ok, true);
    return r.headers.get("set-cookie")!.split(";")[0];
  };
  const aufruf = (methode: string, pfad: string, o: { cookie?: string; user?: string; fachAdmin?: boolean; body?: unknown } = {}) =>
    app.request(`/api/konto/admin${pfad}`, {
      method: methode,
      headers: { "content-type": "application/json", ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.user ? { "x-user": o.user } : {}), ...(o.fachAdmin ? { "x-fach-admin": "1" } : {}) },
      body: o.body === undefined ? undefined : JSON.stringify(o.body),
    });
  /** Inhalt aller Fach-Tabellen der kleinen Aufbauten (zum Vergleich vorher und nachher) */
  const fachStand = () => JSON.stringify(["mathe__users", "physik__users", "mathe__sessions", "physik__sessions", "mathe__memberships", "physik__memberships"].map((t) => zeilen(roh, `SELECT * FROM ${t} ORDER BY 1, 2`)));
  return { datei, mathe, physik, roh, login, ohneKonto, t1, t2, app, zeit, sitzung, aufruf, fachStand };
}

const verknuepfe = (a: [string, string], b: [string, string], extra: Record<string, unknown> = {}) => ({ a: { fach: a[0], userId: a[1] }, b: { fach: b[0], userId: b[1] }, ...extra });

test("Code-Kinder ohne Konto-Person: Verknüpfung von Hand, die Konto-Person entsteht dabei, Fach-Tabellen unverändert, Audit nur mit Zahlen", async () => {
  const w = welt(ENV1);
  w.ohneKonto(w.mathe, "c1", "Anna Code", {});
  w.ohneKonto(w.physik, "c2", "Anna Code", { origin: "local" });
  assert.equal(personDerFachPerson(w.roh, "mathe", "c1"), null);
  const personenVorher = zahl(w.roh, "konto__person");
  const stand = w.fachStand();
  const cookie = await w.sitzung(w.t1, ADMIN_A);
  const r = await w.aufruf("POST", "/plattform/verknuepfen", { cookie, user: "t1", body: verknuepfe(["mathe", "c1"], ["physik", "c2"]) });
  assert.equal(r.status, 200, await r.clone().text());
  const antwort = await r.json();
  assert.equal(antwort.ok, true);
  assert.equal(antwort.neuAngelegt, 2);
  assert.equal(antwort.zuordnungen, 1, "die zweite Zuordnung ging auf die Zielperson über");
  const p = personDerFachPerson(w.roh, "mathe", "c1");
  assert.ok(p);
  assert.equal(p, personDerFachPerson(w.roh, "physik", "c2"), "jetzt eine Person");
  // zwei Personen sind entstanden, eine davon ist aufgegangen
  assert.equal(zahl(w.roh, "konto__person") - personenVorher, 2);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__person WHERE merged_into IS NOT NULL")[0].n, 1);
  assert.deepEqual(zeilen(w.roh, "SELECT fach, quelle, rolle, created_by FROM konto__zuordnung WHERE fach IN ('mathe', 'physik') AND user_id IN ('c1', 'c2') ORDER BY fach"), [
    { fach: "mathe", quelle: "manuell", rolle: "student", created_by: w.t1 },
    { fach: "physik", quelle: "manuell", rolle: "student", created_by: w.t1 },
  ]);
  // ohne Kennung keine Identitätszeile
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__identitaet WHERE user_id IN ('c1', 'c2')")[0].n, 0);
  // Audit: Ereignis und Zahl, keine Namen, keine users.id
  assert.deepEqual(zeilen(w.roh, "SELECT art, zahl FROM konto__audit WHERE art IN ('manuell-verknuepft', 'zusammengefuehrt') ORDER BY id"), [{ art: "zusammengefuehrt", zahl: 1 }, { art: "manuell-verknuepft", zahl: 2 }]);
  assert.ok(!JSON.stringify(zeilen(w.roh, "SELECT * FROM konto__audit")).includes("Anna"));
  // Fach-Tabellen unberührt
  assert.equal(w.fachStand(), stand);
  // die Personenliste zeigt beide Fach-Personen als eine Person, die Zuordnung als „manuell“
  const liste = await (await w.aufruf("GET", "/plattform/personen?mehrere=1", { cookie, user: "t1" })).json();
  const eintrag = liste.personen.find((x: { id: string }) => x.id === p);
  assert.deepEqual(eintrag.zuordnungen.map((z: { fach: string; name: string; quelle: string }) => [z.fach, z.name, z.quelle]), [["mathe", "Anna Code", "manuell"], ["physik", "Anna Code", "manuell"]]);
});

test("Eine Seite hat schon eine Konto-Person: nur die andere entsteht, die Zusammenführung folgt den bekannten Regeln", async () => {
  const w = welt(ENV1);
  const kind = w.login(w.mathe, "k1", { uuid: "u-k1" });
  w.ohneKonto(w.physik, "c2", "Zweitcode", {});
  const cookie = await w.sitzung(w.t1, ADMIN_A);
  w.zeit.ms = T0 + MIN; // die neue Person ist jünger als die vorhandene (bei gleichem Zeitpunkt entschiede die ID)
  const r = await w.aufruf("POST", "/plattform/verknuepfen", { cookie, user: "t1", body: verknuepfe(["mathe", "k1"], ["physik", "c2"]) });
  assert.equal(r.status, 200, await r.clone().text());
  assert.equal((await r.json()).neuAngelegt, 1);
  assert.equal(personDerFachPerson(w.roh, "physik", "c2"), kind, "die ältere Person bleibt Ziel");
  assert.equal(zeilen(w.roh, "SELECT quelle FROM konto__zuordnung WHERE fach = 'mathe' AND user_id = 'k1'")[0].quelle, "auto", "die vorhandene Zuordnung bleibt unverändert");
});

test("Vorprüfung schreibt nichts und meldet neue Personen, Namen, „auch in“ und harte Hindernisse", async () => {
  const w = welt(ENV1);
  w.login(w.mathe, "k1", { uuid: "u-k1" });
  w.login(w.physik, "k1p", { uuid: "u-k1" });
  w.ohneKonto(w.mathe, "c1", "Code Eins", {});
  w.ohneKonto(w.physik, "c2", "Code Zwei", {});
  const cookie = await w.sitzung(w.t1, ADMIN_A);
  const vorher = zahl(w.roh, "konto__person") + zahl(w.roh, "konto__zuordnung") + zahl(w.roh, "konto__audit");
  const v = await (await w.aufruf("POST", "/plattform/verknuepfen/vorpruefung", { cookie, user: "t1", body: verknuepfe(["mathe", "c1"], ["physik", "c2"]) })).json();
  assert.equal(v.hindernis, null);
  assert.equal(v.neuePersonen, 2);
  assert.deepEqual(v.seiten.map((s: { fach: string; name: string; neu: boolean; auchIn: string[] }) => [s.fach, s.name, s.neu, s.auchIn]), [["mathe", "Code Eins", true, []], ["physik", "Code Zwei", true, []]]);
  assert.equal(v.lehrkraft, false);
  // mit einer Seite, die schon in zwei Fächern steht: „auch in“
  const v2 = await (await w.aufruf("POST", "/plattform/verknuepfen/vorpruefung", { cookie, user: "t1", body: verknuepfe(["mathe", "k1"], ["physik", "c2"]) })).json();
  assert.equal(v2.hindernis?.code, "kollision", "k1 hat schon eine Fach-Person in Physik");
  // Hindernisse: gleiches Fach, Demo, dieselbe Person
  assert.equal((await (await w.aufruf("POST", "/plattform/verknuepfen/vorpruefung", { cookie, user: "t1", body: verknuepfe(["mathe", "c1"], ["mathe", "k1"]) })).json()).hindernis.code, "kollision");
  w.ohneKonto(w.physik, "d1", "Demo Kind", { origin: "demo" });
  assert.equal((await (await w.aufruf("POST", "/plattform/verknuepfen/vorpruefung", { cookie, user: "t1", body: verknuepfe(["mathe", "c1"], ["physik", "d1"]) })).json()).hindernis.code, "demo");
  assert.equal((await (await w.aufruf("POST", "/plattform/verknuepfen/vorpruefung", { cookie, user: "t1", body: verknuepfe(["mathe", "k1"], ["physik", "k1p"]) })).json()).hindernis.code, "gleiche-person");
  // unbekannte Person oder Fach: 404, ungültige Form: 400
  assert.equal((await w.aufruf("POST", "/plattform/verknuepfen/vorpruefung", { cookie, user: "t1", body: verknuepfe(["mathe", "gibt-es-nicht"], ["physik", "c2"]) })).status, 404);
  assert.equal((await w.aufruf("POST", "/plattform/verknuepfen/vorpruefung", { cookie, user: "t1", body: verknuepfe(["chemie", "x"], ["physik", "c2"]) })).status, 404, "Fach nicht in FAECHER");
  assert.equal((await w.aufruf("POST", "/plattform/verknuepfen/vorpruefung", { cookie, user: "t1", body: { a: "mathe:c1", b: "physik:c2" } })).status, 400);
  assert.equal(zahl(w.roh, "konto__person") + zahl(w.roh, "konto__zuordnung") + zahl(w.roh, "konto__audit"), vorher, "die Vorprüfung hat nichts geschrieben");
});

test("Fehler hinterlassen nichts: Rollen verschieden ohne Ausnahme, Demo, gleiches Fach ändern keine Zeile, auch keine neue Konto-Person", async () => {
  const w = welt(ENV1);
  w.ohneKonto(w.mathe, "c1", "Schüler Code", {});
  w.ohneKonto(w.physik, "tl", "Lehrerin Lokal", { rolle: "teacher", origin: "local" });
  w.ohneKonto(w.physik, "d1", "Demo Kind", { origin: "demo" });
  const cookie = await w.sitzung(w.t1, ADMIN_A);
  const vorher = [zahl(w.roh, "konto__person"), zahl(w.roh, "konto__zuordnung"), zahl(w.roh, "konto__audit")];
  const rollen = await w.aufruf("POST", "/plattform/verknuepfen", { cookie, user: "t1", body: verknuepfe(["mathe", "c1"], ["physik", "tl"]) });
  assert.equal(rollen.status, 409);
  assert.equal((await rollen.json()).code, "rollen");
  const demo = await w.aufruf("POST", "/plattform/verknuepfen", { cookie, user: "t1", body: verknuepfe(["mathe", "c1"], ["physik", "d1"]) });
  assert.equal(demo.status, 409);
  assert.equal((await demo.json()).code, "demo");
  assert.equal((await w.aufruf("POST", "/plattform/verknuepfen", { cookie, user: "t1", body: verknuepfe(["mathe", "c1"], ["mathe", "t2"]) })).status, 409);
  assert.deepEqual([zahl(w.roh, "konto__person"), zahl(w.roh, "konto__zuordnung"), zahl(w.roh, "konto__audit")], vorher);
  // mit der ausdrücklichen Rollen-Ausnahme und nur einer Plattform-Admin-Person läuft es (Zweitbestätigung entfällt mit Audit)
  const ok = await w.aufruf("POST", "/plattform/verknuepfen", { cookie, user: "t1", body: verknuepfe(["mathe", "c1"], ["physik", "tl"], { rollenAusnahme: true }) });
  assert.equal(ok.status, 200, await ok.clone().text());
  assert.equal(personDerFachPerson(w.roh, "mathe", "c1"), personDerFachPerson(w.roh, "physik", "tl"));
  assert.deepEqual(zeilen(w.roh, "SELECT art FROM konto__audit WHERE art IN ('zusammengefuehrt-rollenausnahme', 'zweitbestaetigung-entfallen') ORDER BY id").map((z) => z.art), ["zusammengefuehrt-rollenausnahme", "zweitbestaetigung-entfallen"]);
});

test("Zwei Plattform-Admins: Verknüpfen mit Lehrkraft wartet auf die zweite Person, bis dahin entsteht nichts, die zweite führt genau einmal aus", async () => {
  const w = welt(ENV2);
  w.ohneKonto(w.mathe, "tl", "Lehrerin Lokal", { rolle: "teacher", origin: "local" });
  w.ohneKonto(w.physik, "tl2", "Lehrerin Lokal", { rolle: "teacher", origin: "local" });
  const c1 = await w.sitzung(w.t1, ADMIN_A);
  const c2 = await w.sitzung(w.t2, ADMIN_B);
  const vorher = [zahl(w.roh, "konto__person"), zahl(w.roh, "konto__zuordnung")];
  const antrag = await w.aufruf("POST", "/plattform/verknuepfen", { cookie: c1, user: "t1", body: verknuepfe(["mathe", "tl"], ["physik", "tl2"]) });
  assert.equal(antrag.status, 202, await antrag.clone().text());
  const wartet = await antrag.json();
  assert.equal(wartet.wartet, true);
  assert.equal(wartet.freigabe.art, "verknuepfen");
  assert.deepEqual(wartet.freigabe.fachPersonen, [{ rolle: "a", fach: "mathe", name: "Lehrerin Lokal" }, { rolle: "b", fach: "physik", name: "Lehrerin Lokal" }]);
  assert.deepEqual([zahl(w.roh, "konto__person"), zahl(w.roh, "konto__zuordnung")], vorher, "nichts entstanden, solange die zweite Person nicht bestätigt hat");
  // die Freigabe trägt Griffe, keine Namen
  assert.ok(!zeilen(w.roh, "SELECT parameter FROM konto__freigabe")[0].parameter!.toString().includes("Lehrerin"));
  // dieselbe Anfrage noch einmal: keine zweite Zeile
  await w.aufruf("POST", "/plattform/verknuepfen", { cookie: c1, user: "t1", body: verknuepfe(["mathe", "tl"], ["physik", "tl2"]) });
  assert.equal(zahl(w.roh, "konto__freigabe"), 1);
  // die anfragende Person bestätigt nie selbst
  assert.equal((await w.aufruf("POST", `/plattform/freigaben/${wartet.freigabe.id}/bestaetigen`, { cookie: c1, user: "t1" })).status, 403);
  // die Freigabe erscheint mit Namen aus den Fach-Zeilen in der Liste
  const liste = await (await w.aufruf("GET", "/plattform/freigaben", { cookie: c2, user: "t2" })).json();
  assert.equal(liste.freigaben.length, 1);
  assert.equal(liste.freigaben[0].fachPersonen.length, 2);
  const ok = await w.aufruf("POST", `/plattform/freigaben/${wartet.freigabe.id}/bestaetigen`, { cookie: c2, user: "t2" });
  assert.equal(ok.status, 200, await ok.clone().text());
  assert.equal((await ok.json()).neuAngelegt, 2);
  assert.equal(personDerFachPerson(w.roh, "mathe", "tl"), personDerFachPerson(w.roh, "physik", "tl2"));
  assert.deepEqual(zeilen(w.roh, "SELECT status FROM konto__freigabe"), [{ status: "ausgefuehrt" }]);
  assert.equal((await w.aufruf("POST", `/plattform/freigaben/${wartet.freigabe.id}/bestaetigen`, { cookie: c2, user: "t2" })).status, 404, "kein zweites Ausführen");
  // ohne die Ausnahme-Angabe bei verschiedenen Rollen meldet schon die Anfrage den Verstoß, nicht erst das Bestätigen
  w.ohneKonto(w.mathe, "c1", "Schüler Code", {});
  w.ohneKonto(w.physik, "tl3", "Lehrerin Drei", { rolle: "teacher", origin: "local" });
  const verstoss = await w.aufruf("POST", "/plattform/verknuepfen", { cookie: c1, user: "t1", body: verknuepfe(["mathe", "c1"], ["physik", "tl3"]) });
  assert.equal(verstoss.status, 409);
  assert.equal((await verstoss.json()).code, "rollen");
  assert.equal(zahl(w.roh, "konto__freigabe"), 1, "keine weitere Freigabe");
});

test("Kinder ohne Besonderheit brauchen auch bei zwei Plattform-Admins keine Zweitbestätigung", async () => {
  const w = welt(ENV2);
  w.ohneKonto(w.mathe, "c1", "Kind Eins", {});
  w.ohneKonto(w.physik, "c2", "Kind Eins", {});
  const c1 = await w.sitzung(w.t1, ADMIN_A);
  const r = await w.aufruf("POST", "/plattform/verknuepfen", { cookie: c1, user: "t1", body: verknuepfe(["mathe", "c1"], ["physik", "c2"]) });
  assert.equal(r.status, 200, await r.clone().text());
  assert.equal(zahl(w.roh, "konto__freigabe"), 0);
  assert.deepEqual(zeilen(w.roh, "SELECT art FROM konto__audit WHERE art = 'zweitbestaetigung-entfallen'"), []);
});

test("Berechtigung: nur Plattform-Admins mit frischer Anmeldung; Fach-Admins, Lehrkräfte und fremde uuid haben kein Recht", async () => {
  const w = welt(ENV1);
  w.ohneKonto(w.mathe, "c1", "Kind Eins", {});
  w.ohneKonto(w.physik, "c2", "Kind Eins", {});
  const body = verknuepfe(["mathe", "c1"], ["physik", "c2"]);
  const t3 = w.login(w.mathe, "t3", { rolle: "teacher", uuid: "uuid-t3" });
  // ohne Konto-Sitzung, auch als Fach-Admin
  assert.equal((await w.aufruf("POST", "/plattform/verknuepfen", { user: "t1", fachAdmin: true, body })).status, 403);
  assert.equal((await w.aufruf("GET", "/plattform/fachpersonen?fach=mathe&suche=Kind", { user: "t1", fachAdmin: true })).status, 403);
  assert.equal((await w.aufruf("POST", "/plattform/verknuepfen/vorpruefung", { user: "t1", fachAdmin: true, body })).status, 403);
  // Lehrkraft mit Konto-Sitzung, aber nicht in der Betreiberliste
  const cookie3 = await w.sitzung(t3, "uuid-t3");
  assert.equal((await w.aufruf("POST", "/plattform/verknuepfen", { cookie: cookie3, user: "t3", fachAdmin: true, body })).status, 403);
  // Plattform-Admin, aber Anmeldung älter als 15 Minuten: Lesen geht, Verknüpfen nicht
  const alt = await w.sitzung(w.t1, ADMIN_A, T0 - 20 * MIN);
  assert.equal((await w.aufruf("POST", "/plattform/verknuepfen/vorpruefung", { cookie: alt, user: "t1", body })).status, 200);
  assert.equal((await w.aufruf("GET", "/plattform/fachpersonen?fach=mathe&suche=Kind", { cookie: alt, user: "t1" })).status, 200);
  const frisch = await w.aufruf("POST", "/plattform/verknuepfen", { cookie: alt, user: "t1", body });
  assert.equal(frisch.status, 403);
  assert.equal((await frisch.json()).code, "konto-frisch");
  assert.equal(personDerFachPerson(w.roh, "mathe", "c1"), null);
  // die Antwort der Lehrkraft-Route /antrag verknüpft weiterhin nichts
  w.mathe.prepare("INSERT INTO classes (id, name, owner_id) VALUES ('kl', '7a', 't3')").run();
  w.mathe.prepare("INSERT INTO memberships (class_id, user_id, role, source) VALUES ('kl', 'c1', 'student', 'manual')").run();
  const antrag = await w.aufruf("POST", "/antrag", { cookie: cookie3, user: "t3", body: { kindUserId: "c1", zielFach: "physik", text: "auch Physik" } });
  assert.equal(antrag.status, 200);
  assert.equal(personDerFachPerson(w.roh, "mathe", "c1"), null, "ein Antrag verknüpft nichts");
});

test("Kennung: eine Fach-Person des Umgebungs-IServ bekommt ihre Identitätszeile, der nächste Login findet die Person; eine belegte Kennung bricht ab", async () => {
  const w = welt(ENV1);
  w.ohneKonto(w.mathe, "i1", "Iris IServ", { sub: "sub-iris-m", uuid: "uuid-iris" });
  w.ohneKonto(w.physik, "c2", "Iris Code", {});
  const cookie = await w.sitzung(w.t1, ADMIN_A);
  const r = await w.aufruf("POST", "/plattform/verknuepfen", { cookie, user: "t1", body: verknuepfe(["mathe", "i1"], ["physik", "c2"]) });
  assert.equal(r.status, 200, await r.clone().text());
  assert.deepEqual(zeilen(w.roh, "SELECT fach, aussteller, sub, iserv_uuid FROM konto__identitaet WHERE user_id = 'i1'"), [{ fach: "mathe", aussteller: "iserv", sub: "sub-iris-m", iserv_uuid: "uuid-iris" }]);
  const person = personDerFachPerson(w.roh, "mathe", "i1");
  // der Login derselben Person danach hängt keine zweite Person an
  const ergebnis = kontoNachLogin(w.mathe, { userId: "i1", rolle: "student", sub: "sub-iris-m", uuid: "uuid-iris" }, { env: KONTO_AN, jetzt: nowIso });
  assert.equal(ergebnis.art, "bekannt");
  assert.equal(personDerFachPerson(w.roh, "mathe", "i1"), person);
  // und ihr Login in Physik mit derselben uuid findet die Konto-Person über die Kennung
  legeFachPersonAn(w.physik, "i2", "Iris IServ");
  assert.equal(kontoNachLogin(w.physik, { userId: "i2", rolle: "student", sub: "sub-iris-p", uuid: "uuid-iris" }, { env: KONTO_AN, jetzt: nowIso }).art, "zweifel", "Physik hat über c2 schon eine Fach-Person dieser Person: Zweifelsfall statt stiller Doppelung");

  // eine Kennung, die im Konto schon einer Person gehört: Abbruch mit Code kennung, nichts entsteht
  const w2 = welt(ENV1);
  w2.login(w2.mathe, "k1", { sub: "gleiche-sub" });
  w2.ohneKonto(w2.physik, "x1", "Doppelt Kennung", { sub: "gleiche-sub" });
  w2.ohneKonto(w2.mathe, "c9", "Kind Neun", {});
  // gleiche (aussteller, sub) in anderem Fach: UNIQUE gilt je Fach, die Prüfung aber fachübergreifend
  const c2 = await w2.sitzung(w2.t1, ADMIN_A);
  const vorher = [zahl(w2.roh, "konto__person"), zahl(w2.roh, "konto__identitaet")];
  const bruch = await w2.aufruf("POST", "/plattform/verknuepfen", { cookie: c2, user: "t1", body: verknuepfe(["physik", "x1"], ["mathe", "c9"]) });
  assert.equal(bruch.status, 409);
  assert.equal((await bruch.json()).code, "kennung");
  assert.deepEqual([zahl(w2.roh, "konto__person"), zahl(w2.roh, "konto__identitaet")], vorher);
  // Person eines Verwaltungs-Anbieters (sub mit sso:): ohne Identitätszeile, aber verknüpfbar
  w2.ohneKonto(w2.physik, "v1", "Verwaltung Kind", { sub: "sso:abc:1" });
  const ok = await w2.aufruf("POST", "/plattform/verknuepfen", { cookie: c2, user: "t1", body: verknuepfe(["physik", "v1"], ["mathe", "c9"]) });
  assert.equal(ok.status, 200, await ok.clone().text());
  assert.equal(zeilen(w2.roh, "SELECT count(*) AS n FROM konto__identitaet WHERE user_id = 'v1'")[0].n, 0);
});

test("Trennen nach manueller Verknüpfung: jede Fach-Person hat danach wieder eine eigene Person", async () => {
  const w = welt(ENV1);
  w.ohneKonto(w.mathe, "c1", "Kind Eins", {});
  w.ohneKonto(w.physik, "c2", "Kind Eins", {});
  const cookie = await w.sitzung(w.t1, ADMIN_A);
  assert.equal((await w.aufruf("POST", "/plattform/verknuepfen", { cookie, user: "t1", body: verknuepfe(["mathe", "c1"], ["physik", "c2"]) })).status, 200);
  const r = await w.aufruf("POST", "/plattform/trennen", { cookie, user: "t1", body: { fach: "physik", userId: "c2" } });
  assert.equal(r.status, 200, await r.clone().text());
  assert.notEqual(personDerFachPerson(w.roh, "mathe", "c1"), personDerFachPerson(w.roh, "physik", "c2"));
  // Erneut verknüpfen geht (Fach-Personen ohne Schlüssel stehen nicht auf der Sperrliste), die Zuordnungen bleiben manuell
  assert.equal((await w.aufruf("POST", "/plattform/verknuepfen", { cookie, user: "t1", body: verknuepfe(["mathe", "c1"], ["physik", "c2"]) })).status, 200);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__zuordnung WHERE quelle = 'manuell' AND user_id IN ('c1', 'c2')")[0].n, 2);
});

test("Suche nach Fach-Personen: mindestens zwei Zeichen, nur Fächer aus FAECHER, Umlaute, nie Demo, Herkunft, „auch in“, Seiten", async () => {
  const w = welt(ENV1);
  w.ohneKonto(w.mathe, "c1", "Jörg Müller", {});
  w.ohneKonto(w.mathe, "c2", "jörg Meyer", { origin: "local" });
  w.ohneKonto(w.mathe, "c3", "Jörg Demo", { origin: "demo" });
  w.ohneKonto(w.mathe, "c4", "Jörg Verwaltung", { sub: "sso:x:4" });
  w.ohneKonto(w.mathe, "c5", "Jörg Iserv", { sub: "s5", uuid: "u5" });
  w.login(w.mathe, "k1", { name: "Jörg Konto", uuid: "u-k1" });
  w.login(w.physik, "k1p", { name: "Jörg Konto", uuid: "u-k1" });
  const cookie = await w.sitzung(w.t1, ADMIN_A);
  const suche = async (q: string) => (await w.aufruf("GET", `/plattform/fachpersonen?fach=mathe&suche=${encodeURIComponent(q)}`, { cookie, user: "t1" }));
  assert.equal((await suche("J")).status, 400, "ein Zeichen genügt nicht");
  assert.equal((await w.aufruf("GET", "/plattform/fachpersonen?fach=chemie&suche=Jörg", { cookie, user: "t1" })).status, 400, "Fach nicht in FAECHER");
  assert.equal((await w.aufruf("GET", "/plattform/fachpersonen?suche=Jörg", { cookie, user: "t1" })).status, 400);
  const r = await (await suche("jörg")).json();
  assert.equal(r.gesamt, 5, "ohne Demo, auch bei anderer Schreibweise des Umlauts");
  const nach = Object.fromEntries(r.personen.map((p: { userId: string }) => [p.userId, p]));
  assert.equal(nach.c3, undefined);
  assert.equal(nach.c1.herkunft, "ohne-kennung");
  assert.equal(nach.c1.konto, false);
  assert.equal(nach.c2.herkunft, "lokal");
  assert.equal(nach.c4.herkunft, "verwaltung");
  assert.equal(nach.c5.herkunft, "umgebung");
  assert.deepEqual([nach.k1.konto, nach.k1.auchIn], [true, ["physik"]]);
  // Platzhalter von LIKE sind entwertet
  assert.equal((await (await suche("%%")).json()).gesamt, 0);
  assert.equal((await (await suche("Jörg%")).json()).gesamt, 0);
  // eine Suche liefert nie Kennungen oder andere Felder der Fach-Zeile
  assert.deepEqual(Object.keys(r.personen[0]).sort(), ["auchIn", "herkunft", "konto", "name", "rolle", "userId"]);
});

test("Probelauf und Vorprüfung: dieselben Regeln wie das Verknüpfen, keine Spur im Konto", () => {
  const w = welt(ENV1);
  w.ohneKonto(w.mathe, "c1", "Kind Eins", {});
  w.ohneKonto(w.physik, "c2", "Kind Eins", {});
  const faecher = ["mathe", "physik"];
  const a = { fach: "mathe", userId: "c1" };
  const b = { fach: "physik", userId: "c2" };
  const vorher = [zahl(w.roh, "konto__person"), zahl(w.roh, "konto__zuordnung"), zahl(w.roh, "konto__audit")];
  const probe = probeVerknuepfen(w.roh, a, b, { faecher });
  assert.equal(probe.neuAngelegt, 2);
  assert.deepEqual([zahl(w.roh, "konto__person"), zahl(w.roh, "konto__zuordnung"), zahl(w.roh, "konto__audit")], vorher);
  assert.equal(pruefeVerknuepfen(w.roh, a, b, { faecher }).neuePersonen, 2);
  assert.throws(() => verknuepfeFachPersonen(w.roh, a, { fach: "physik", userId: "gibt-es-nicht" }, { faecher }), (e: Error) => (e as { code?: string }).code === "unbekannt");
  assert.throws(() => verknuepfeFachPersonen(w.roh, a, b, { faecher: ["mathe"] }), (e: Error) => (e as { code?: string }).code === "unbekannt", "Fach außerhalb der erlaubten");
  assert.deepEqual([zahl(w.roh, "konto__person"), zahl(w.roh, "konto__zuordnung"), zahl(w.roh, "konto__audit")], vorher);
  const e = verknuepfeFachPersonen(w.roh, a, b, { faecher, von: "test", jetzt: nowIso });
  assert.equal(e.neuAngelegt, 2);
  assert.equal(personDerFachPerson(w.roh, "mathe", "c1"), personDerFachPerson(w.roh, "physik", "c2"));
  // Trennen (Betreiberweg) macht daraus wieder zwei Personen
  trennen(w.roh, { fach: "physik", userId: "c2" }, { jetzt: nowIso });
  assert.notEqual(personDerFachPerson(w.roh, "mathe", "c1"), personDerFachPerson(w.roh, "physik", "c2"));
});

test("Passwort-Zurücksetzen eines lokalen Admins beendet auch die Konto-Sitzung einer manuell verknüpften Person", async () => {
  const w = welt(ENV1);
  w.ohneKonto(w.mathe, "la", "Lokaler Admin", { rolle: "teacher", origin: "local" });
  w.ohneKonto(w.physik, "la2", "Lokaler Admin", { rolle: "teacher", origin: "local" });
  const cookie = await w.sitzung(w.t1, ADMIN_A);
  // Lehrkräfte: ohne Zweitbestätigung nur, weil nur eine Plattform-Admin-Person eingetragen ist
  const r = await w.aufruf("POST", "/plattform/verknuepfen", { cookie, user: "t1", body: verknuepfe(["mathe", "la"], ["physik", "la2"]) });
  assert.equal(r.status, 200, await r.clone().text());
  const person = personDerFachPerson(w.roh, "mathe", "la")!;
  assert.equal(personDerFachPerson(w.roh, "physik", "la2"), person);
  // eine Konto-Sitzung dieser Person (etwa aus einer früheren IServ-Anmeldung desselben Menschen)
  const app = new Hono();
  app.post("/x", (c) => c.json({ ok: legeKontoSitzungAn(w.mathe, c, person, { secure: false, uuid: null, env: ENV1, jetzt: T0 }) }));
  assert.equal((await app.request("/x", { method: "POST" })).status, 200);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__sitzung WHERE person_id = ?", person)[0].n, 1);
  // das Zurücksetzen des Passworts (resetLocalAdmin) ruft entzieheKontoSitzungen für die Fach-Person: danach ist die Sitzung weg
  assert.equal(entzieheKontoSitzungen(w.mathe, "la", ENV1), 1);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__sitzung WHERE person_id = ?", person)[0].n, 0);
});

test("Oberfläche: Prüfer und Texte lesen die echten Antworten, kaputte Zeilen fallen einzeln weg", async () => {
  const w = welt(ENV2);
  w.ohneKonto(w.mathe, "c1", "Kind Eins", {});
  w.ohneKonto(w.physik, "c2", "Kind Zwei", {});
  w.ohneKonto(w.physik, "tl", "Lehrerin Lokal", { rolle: "teacher", origin: "local" });
  const c1 = await w.sitzung(w.t1, ADMIN_A);
  const suche = liesFachSuche(await (await w.aufruf("GET", "/plattform/fachpersonen?fach=physik&suche=Kind", { cookie: c1, user: "t1" })).json());
  assert.deepEqual(suche.map((p) => p.userId), ["c2"]);
  assert.equal(fachSuchText(suche[0]), "Kind Zwei, Schüler:in, Anmeldecode oder ohne Kennung, noch ohne Konto-Person");
  assert.deepEqual(liesFachSuche({ personen: [{ userId: "x", herkunft: "unbekannt" }, { herkunft: "lokal" }, 5, { userId: "y", herkunft: "lokal", name: "Y", rolle: "teacher", konto: true, auchIn: ["mathe", 3] }] }).map((p) => [p.userId, p.auchIn]), [["y", ["mathe"]]]);
  assert.deepEqual(liesFachSuche(null), []);
  const v = liesVerknuepfenVorpruefung(await (await w.aufruf("POST", "/plattform/verknuepfen/vorpruefung", { cookie: c1, user: "t1", body: verknuepfe(["mathe", "c1"], ["physik", "c2"]) })).json());
  assert.ok(v);
  assert.equal(v.neuePersonen, 2);
  assert.equal(v.seiten.length, 2);
  assert.equal(neuePersonenText(v.neuePersonen), "Für beide Fach-Personen entsteht dabei erst eine Konto-Person.");
  assert.equal(neuePersonenText(1), "Für eine der beiden Fach-Personen entsteht dabei erst eine Konto-Person.");
  assert.equal(neuePersonenText(0), null);
  assert.equal(liesVerknuepfenVorpruefung({ hindernis: null }), null, "ohne die Felder der Vorprüfung nichts");
  // Zweitbestätigung: die Freigabe nennt die Fach-Personen mit Namen, das Ergebnis „wartet“ ist lesbar
  w.ohneKonto(w.mathe, "tl0", "Lehrerin Null", { rolle: "teacher", origin: "local" });
  const antrag = await w.aufruf("POST", "/plattform/verknuepfen", { cookie: c1, user: "t1", body: verknuepfe(["mathe", "tl0"], ["physik", "tl"]) });
  assert.equal(antrag.status, 202);
  const e = liesZusammenErgebnis(await antrag.json());
  assert.ok(e && e.wartet);
  assert.equal(freigabeArtText(e.freigabe), "Verknüpfen zweier Fach-Personen von Hand");
  assert.equal(freigabeFachPersonenText(e.freigabe), "Lehrerin Null (Mathe) und Lehrerin Lokal (Physik)");
  const liste = liesFreigaben(await (await w.aufruf("GET", "/plattform/freigaben", { cookie: c1, user: "t1" })).json());
  assert.equal(liste[0].art, "verknuepfen");
  assert.deepEqual(liste[0].personen, [], "keine Konto-Personen, nur Fach-Personen");
  // ausgeführtes Ergebnis trägt die Zahl der neu entstandenen Personen
  const c2 = await w.sitzung(w.t2, ADMIN_B);
  const ok = liesZusammenErgebnis(await (await w.aufruf("POST", `/plattform/freigaben/${e.freigabe.id}/bestaetigen`, { cookie: c2, user: "t2" })).json());
  assert.ok(ok && !ok.wartet);
  assert.equal(ok.neuAngelegt, 2);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Textregeln der neuen Datei (Meldungen gehen an Lehrkräfte der Verwaltung)

test("Textregeln: keine Gedankenstriche, kein „du“ in Meldungen, keine Schulreste in der neuen Server-Datei", () => {
  const datei = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../konto/verknuepfen-manuell.ts");
  const inhalt = fs.readFileSync(datei, "utf8");
  assert.ok(!/—|\s–\s/.test(inhalt), "keine Gedankenstriche");
  const code = inhalt.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").map((z) => z.replace(/^\s*\/\/.*$/, "").replace(/\s\/\/\s.*$/, "")).join("\n");
  assert.ok(!/\b(du|dir|dich|dein|deine|deinen|deiner|euch)\b/i.test(code), "Anrede „du“ in einer Meldung an Lehrkräfte");
  const reste = [["ang", "ela"], ["iserv", "\\."], ["mathe", "mensch"], ["87", "\\.106"], ["osna", "br"]].map((t) => t.join("")).join("|");
  assert.ok(!new RegExp(reste, "i").test(inhalt.replaceAll("IServ", "")), "Schulrest");
});
