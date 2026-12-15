// Verwaltung des Kontos, Server (Paket 8a): konto/admin-routes.ts, plattform-admin.ts, freigabe.ts. Geprüft wird auch, was NICHT passieren darf:
// ein Fach-Admin erfährt nichts über andere Fächer (kein Orakel), ein Plattform-Admin ohne Konto-Sitzung, mit fremder uuid, als Nicht-Lehrkraft
// oder bei ausgeschalteter Konto-Sitzung hat kein Recht, heikle Operationen verlangen frische Anmeldung und (bei zwei Admins) eine zweite Person,
// ein Löschprotokoll, das nicht schreibbar ist, verhindert die Sperre. Alles auf temporären Gesamtdateien mit mehreren Fach-Verbindungen.
// npx tsx --test packages/kern/server/tests/konto-admin.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Hono } from "hono";
import { HttpError } from "../errors.ts";
import { kontoAdminRouten } from "../konto/admin-routes.ts";
import { legeVorschlagAn, istGesperrtesPaar } from "../konto/vorschlaege.ts";
import { kontoNachLogin, personDerFachPerson, type KontoLogin } from "../konto/personen.ts";
import { PROTOKOLL_DATEI, liesProtokoll, wirksamerStand } from "../konto/loeschprotokoll.ts";
import { istPlattformAdminUuid, zweitbestaetigungAktiv } from "../konto/plattform-admin.ts";
import { plattformAdminUuids } from "../konto/schalter.ts";
import { legeKontoSitzungAn } from "../konto/sitzung.ts";
import type { FachDatabase } from "../fach-db/fach-database.ts";
import { liesStatus } from "../../src/shared/konto-admin-types.ts";
import { KONTO_AN, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon, zahl, zeilen } from "./konto-hilfe.ts";

const T0 = Date.parse("2026-12-10T08:00:00.000Z");
const MIN = 60_000;
const ADMIN_A = "AAAAAAAA-1111-2222-3333-444444444444"; // Großbuchstaben in der Liste, klein in der Sitzung (und umgekehrt)
const ADMIN_B = "bbbbbbbb-1111-2222-3333-444444444444";
const ENV2 = { ...KONTO_AN, KONTO_SITZUNG: "an", KONTO_ADMIN_UUIDS: `${ADMIN_A.toLowerCase()}, ${ADMIN_B.toUpperCase()}` };
const ENV1 = { ...KONTO_AN, KONTO_SITZUNG: "an", KONTO_ADMIN_UUIDS: ADMIN_A };
const iso = (ms: number) => new Date(ms).toISOString();
const nowIso = iso(T0);

function welt(env: Record<string, string> = ENV2) {
  const datei = neueGesamtdatei("admin");
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  const roh = rohVon(mathe);
  const login = (db: FachDatabase, userId: string, l: Partial<KontoLogin> & { rolle?: "teacher" | "student"; name?: string }) => {
    const rolle = l.rolle ?? "student";
    legeFachPersonAn(db, userId, l.name ?? `Name ${userId}`, rolle);
    kontoNachLogin(db, { userId, rolle, sub: l.sub ?? `s-${userId}`, uuid: l.uuid ?? null }, { env: KONTO_AN, jetzt: nowIso });
    return personDerFachPerson(rohVon(db), db.fach, userId)!;
  };
  const p = {
    t1: login(mathe, "t1", { rolle: "teacher", uuid: ADMIN_A.toLowerCase() }),
    t2: login(mathe, "t2", { rolle: "teacher", uuid: ADMIN_B }),
    t3: login(mathe, "t3", { rolle: "teacher" }),
    t3p: login(physik, "t3p", { rolle: "teacher" }),
    k1: login(mathe, "k1", { uuid: "u-k1" }),
    k1p: login(physik, "k1p", { uuid: "u-k1" }),
    k2: login(mathe, "k2", {}),
    k2p: login(physik, "k2p", {}),
  };
  assert.equal(p.k1, p.k1p, "k1 und k1p sind über die iserv_uuid verknüpft");
  assert.notEqual(p.k2, p.k2p);
  const zeit = { ms: T0 };
  const app = new Hono();
  app.onError((e, c) => (e instanceof HttpError ? c.json({ error: e.message, ...e.extra }, e.status) : c.json({ error: String(e) }, 500)));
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
  const ordner = path.dirname(datei);
  /** Konto-Sitzung (Cookie) für eine Person; `angelegt` = Zeitpunkt der „Anmeldung“ */
  const sitzung = async (person: string, uuid: string | null, angelegt = zeit.ms) => {
    const r = await app.request("/anmelden", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ person, uuid, jetzt: angelegt }) });
    assert.equal((await r.json()).ok, true);
    return r.headers.get("set-cookie")!.split(";")[0];
  };
  const aufruf = (methode: string, pfad: string, o: { cookie?: string; user?: string; fachAdmin?: boolean; fachCookie?: string; body?: unknown } = {}) =>
    app.request(`/api/konto/admin${pfad}`, {
      method: methode,
      headers: {
        "content-type": "application/json",
        ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.user ? { "x-user": o.user } : {}), ...(o.fachAdmin ? { "x-fach-admin": "1" } : {}), ...(o.fachCookie ? { "x-fach-cookie": o.fachCookie } : {}),
      },
      body: o.body === undefined ? undefined : JSON.stringify(o.body),
    });
  /** Fach-Sitzung in mathe__sessions, Cookie-Wert frei gewählt */
  const fachSitzung = (wert: string, userId: string, angelegt: number) => {
    const h = crypto.createHash("sha256").update(wert).digest("hex");
    mathe.prepare("INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)").run(h, userId, iso(angelegt), iso(angelegt + 30 * 24 * 60 * MIN), iso(angelegt));
  };
  return { datei, ordner, mathe, physik, roh, p, zeit, app, sitzung, aufruf, fachSitzung, login };
}

// ---------------------------------------------------------------------------------------------------------------------------------

test("plattformAdminUuids: Komma, Semikolon, Leerraum, Kleinschreibung, Dubletten, leer", () => {
  assert.deepEqual(plattformAdminUuids({ KONTO_ADMIN_UUIDS: " AAA-1 ,bbb-2;\nCCC-3  aaa-1 ,, " }), ["aaa-1", "bbb-2", "ccc-3"]);
  assert.deepEqual(plattformAdminUuids({ KONTO_ADMIN_UUIDS: "" }), []);
  assert.deepEqual(plattformAdminUuids({}), []);
  assert.equal(istPlattformAdminUuid("AAA-1", { KONTO_ADMIN_UUIDS: "aaa-1" }), true, "Sitzung groß, Liste klein");
  assert.equal(istPlattformAdminUuid("aaa-1", { KONTO_ADMIN_UUIDS: "AAA-1" }), true, "Sitzung klein, Liste groß");
  assert.equal(istPlattformAdminUuid(" aaa-1 ", { KONTO_ADMIN_UUIDS: "AAA-1" }), true);
  assert.equal(istPlattformAdminUuid("aaa-2", { KONTO_ADMIN_UUIDS: "AAA-1" }), false);
  assert.equal(istPlattformAdminUuid("", { KONTO_ADMIN_UUIDS: "AAA-1" }), false);
  assert.equal(istPlattformAdminUuid(null, { KONTO_ADMIN_UUIDS: "" }), false, "leere Liste: nie ein Recht, auch nicht für eine leere uuid");
  assert.equal(zweitbestaetigungAktiv({ KONTO_ADMIN_UUIDS: "a" }), false);
  assert.equal(zweitbestaetigungAktiv({ KONTO_ADMIN_UUIDS: "a, A" }), false, "Dubletten zählen einmal");
  assert.equal(zweitbestaetigungAktiv({ KONTO_ADMIN_UUIDS: "a, b" }), true);
});

test("Plattform-Admin: ohne Konto-Sitzung, mit fremder uuid, als Nicht-Lehrkraft, bei KONTO_SITZUNG=aus oder mit fremdem Fach-Nutzer kein Recht", async () => {
  const w = welt();
  const verboten = async (r: Response) => { assert.equal(r.status, 403); assert.equal((await r.json()).code, "kein-plattform-admin"); };
  // Fach-Person t1 steht in der Liste (uuid), aber ohne Konto-Sitzung: kein Recht
  await verboten(await w.aufruf("GET", "/plattform/personen", { user: "t1" }));
  assert.deepEqual(await (await w.aufruf("GET", "/status", { user: "t1" })).json(), { schicht: true, fachAdmin: false, plattformAdmin: false, frisch: false, zweitbestaetigung: false });
  // Konto-Sitzung einer Lehrkraft, die NICHT in der Liste steht (gleiche Rolle, anderer uuid)
  const c3 = await w.sitzung(w.p.t3, "u-t3");
  await verboten(await w.aufruf("GET", "/plattform/personen", { cookie: c3, user: "t3" }));
  // Konto-Sitzung ohne uuid (z. B. ältere Sitzung)
  await verboten(await w.aufruf("GET", "/plattform/personen", { cookie: await w.sitzung(w.p.t3, null), user: "t3" }));
  // Sitzung von t1 mit uuid der Liste, aber im Browser steckt der Fach-Nutzer t2 (andere Person): kein Recht
  const c1 = await w.sitzung(w.p.t1, ADMIN_A.toLowerCase());
  await verboten(await w.aufruf("GET", "/plattform/personen", { cookie: c1, user: "t2" }));
  // dieselbe Sitzung, aber der Fach-Nutzer ist ein Kind: Rolle teacher fehlt
  await verboten(await w.aufruf("GET", "/plattform/personen", { cookie: c1, user: "k1" }));
  // ohne Fach-Nutzer überhaupt
  await verboten(await w.aufruf("GET", "/plattform/personen", { cookie: c1 }));
  // mit allem richtig: Recht
  assert.equal((await w.aufruf("GET", "/plattform/personen", { cookie: c1, user: "t1" })).status, 200);
  // KONTO_SITZUNG=aus in diesem Fach: die Konto-Sitzung wird nie angenommen, auch nicht für Plattform-Rechte
  const aus = welt({ ...ENV2, KONTO_SITZUNG: "aus" });
  const ausR = await aus.app.request("/anmelden", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ person: aus.p.t1, uuid: ADMIN_A }) });
  assert.equal((await ausR.json()).ok, false, "ohne KONTO_SITZUNG stellt dieses Fach gar keine aus");
  await verboten(await aus.aufruf("GET", "/plattform/personen", { user: "t1" }));
  // leere Liste: es gibt keine Plattform-Admins
  const leer = welt({ ...ENV2, KONTO_ADMIN_UUIDS: "" });
  const cl = await leer.sitzung(leer.p.t1, ADMIN_A);
  await verboten(await leer.aufruf("GET", "/plattform/personen", { cookie: cl, user: "t1" }));
});

test("Status mit KONTO_VERWALTUNG: kontoSitzung nur für die Lehrkraft, deren eigene Konto-Sitzung im Browser steckt (danach entfallen „Konten“ und „Version“ im Fach)", async () => {
  const w = welt({ ...ENV2, KONTO_VERWALTUNG: "an" });
  const status = async (o: { cookie?: string; user?: string }) => liesStatus(await (await w.aufruf("GET", "/status", { ...o, fachAdmin: true })).json()).kontoSitzung;
  const c = await w.sitzung(w.p.t3, "u-t3");
  assert.equal(await status({ cookie: c, user: "t3" }), true, "Fach-Admin ohne Plattform-Recht");
  assert.equal(await status({ user: "t3" }), false, "nur im Fach angemeldet (Notfallzugang)");
  assert.equal(await status({ cookie: c, user: "t2" }), false, "Konto-Sitzung einer anderen Person");
  assert.equal(await status({ cookie: await w.sitzung(w.p.k1, "u-k1"), user: "k1" }), false, "Kind");
  const ohne = welt();
  const r = await (await ohne.aufruf("GET", "/status", { cookie: await ohne.sitzung(ohne.p.t3, "u-t3"), user: "t3" })).json();
  assert.equal("kontoSitzung" in r, false, "ohne KONTO_VERWALTUNG bleibt die Antwort wie vorher");
});

test("Plattform-Admin: Groß- und Kleinschreibung der uuid ist in beide Richtungen gleichgültig", async () => {
  const w = welt();
  // t1: Liste klein (ADMIN_A.toLowerCase()), Sitzung GROSS
  assert.equal((await w.aufruf("GET", "/plattform/personen", { cookie: await w.sitzung(w.p.t1, ADMIN_A.toUpperCase()), user: "t1" })).status, 200);
  // t2: Liste GROSS (ADMIN_B.toUpperCase()), Sitzung klein
  assert.equal((await w.aufruf("GET", "/plattform/personen", { cookie: await w.sitzung(w.p.t2, ADMIN_B.toLowerCase()), user: "t2" })).status, 200);
});

test("Frische Anmeldung: unter 15 Minuten gilt, danach 403 mit Code konto-frisch; Lesen braucht sie nicht", async () => {
  const w = welt();
  const c = await w.sitzung(w.p.t1, ADMIN_A, T0);
  w.zeit.ms = T0 + 14 * MIN;
  const frisch = await w.aufruf("POST", "/plattform/trennen", { cookie: c, user: "t1", body: { fach: "mathe", userId: "k1" } });
  assert.equal(frisch.status, 200, await frisch.clone().text());
  w.zeit.ms = T0 + 16 * MIN;
  assert.equal((await w.aufruf("GET", "/plattform/personen", { cookie: c, user: "t1" })).status, 200, "Lesen ohne frische Anmeldung");
  assert.equal((await (await w.aufruf("GET", "/status", { cookie: c, user: "t1" })).json()).frisch, false);
  for (const [pfad, body] of [
    ["/plattform/trennen", { fach: "mathe", userId: "k2" }],
    ["/plattform/zusammenfuehren", { a: w.p.k2, b: w.p.k2p }],
    ["/plattform/sperren", { person: w.p.k2 }],
    ["/plattform/entsperren", { person: w.p.k2 }],
    // Paket 15: alle Codes einer Person zurückziehen (AdminKonten „Codes zurückziehen“)
    ["/plattform/codes-zurueckziehen", { person: w.p.k2 }],
  ] as const) {
    const r = await w.aufruf("POST", pfad, { cookie: c, user: "t1", body });
    assert.equal(r.status, 403, pfad);
    assert.equal((await r.json()).code, "konto-frisch", pfad);
  }
  assert.equal(zahl(w.roh, "konto__person") >= 8, true);
  assert.equal(zeilen(w.roh, "SELECT state FROM konto__person WHERE id = ?", w.p.k2)[0].state, "aktiv", "nichts geändert");
});

test("Fach-Admin: sieht nur Zuordnungen dieses Fachs, Trennen antwortet immer gleich, kein Orakel über andere Fächer", async () => {
  const w = welt();
  const liste = await (await w.aufruf("GET", "/fach/zuordnungen", { user: "t1", fachAdmin: true })).json();
  const text = JSON.stringify(liste);
  assert.deepEqual(liste.personen.map((x: { userId: string }) => x.userId).sort(), ["k1", "k2", "t1", "t2", "t3"]);
  for (const fremd of ["physik", "k1p", "k2p", "t3p"]) assert.ok(!text.includes(fremd), `kein ${fremd} in der Liste`);
  assert.ok(liste.personen.every((x: Record<string, unknown>) => !("auchIn" in x) && !("faecher" in x)), "kein „auch in“ für Fach-Admins");
  // kein Fach-Admin: 403; kein Konto: 404 gibt es nur ohne Schicht
  assert.equal((await w.aufruf("GET", "/fach/zuordnungen", { user: "t3" })).status, 403);
  assert.equal((await w.aufruf("GET", "/fach/zuordnungen", { user: "k1", fachAdmin: true })).status, 403, "ein Kind ist nie Fach-Admin");
  assert.equal((await w.aufruf("GET", "/fach/zuordnungen", { fachAdmin: true })).status, 401);
  // frische Fach-Sitzung nötig
  const alt = "alter-cookie";
  w.fachSitzung(alt, "t1", T0 - 60 * MIN);
  const zuAlt = await w.aufruf("POST", "/fach/trennen", { user: "t1", fachAdmin: true, fachCookie: alt, body: { userId: "k1" } });
  assert.equal(zuAlt.status, 403);
  assert.equal((await zuAlt.json()).code, "fach-frisch");
  assert.equal((await w.aufruf("POST", "/fach/trennen", { user: "t1", fachAdmin: true, body: { userId: "k1" } })).status, 403, "ohne Fach-Cookie ebenso");
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__zuordnung WHERE person_id = ?", w.p.k1)[0].n, 2, "noch verknüpft");
  const neu = "neuer-cookie";
  w.fachSitzung(neu, "t1", T0 - 5 * MIN);
  // verknüpftes Kind (k1, auch in Physik) und unverknüpftes Kind (k2): dieselbe Antwort
  const personenVorher = zahl(w.roh, "konto__person");
  const r1 = await w.aufruf("POST", "/fach/trennen", { user: "t1", fachAdmin: true, fachCookie: neu, body: { userId: "k1" } });
  const r2 = await w.aufruf("POST", "/fach/trennen", { user: "t1", fachAdmin: true, fachCookie: neu, body: { userId: "k2" } });
  assert.equal(r1.status, 200); assert.equal(r2.status, 200);
  assert.equal(await r1.text(), await r2.text(), "gleiche Antwort, ob es eine weitere Fach-Person gibt oder nicht");
  assert.equal(zahl(w.roh, "konto__person"), personenVorher + 1, "nur k1 hatte etwas zu trennen");
  assert.notEqual(personDerFachPerson(w.roh, "mathe", "k1"), personDerFachPerson(w.roh, "physik", "k1p"));
  assert.equal(personDerFachPerson(w.roh, "mathe", "k2"), w.p.k2, "k2 unverändert");
  // eine Fach-Person eines anderen Fachs oder eine erfundene: dieselbe 404-Antwort
  const fremd = await w.aufruf("POST", "/fach/trennen", { user: "t1", fachAdmin: true, fachCookie: neu, body: { userId: "k1p" } });
  const erfunden = await w.aufruf("POST", "/fach/trennen", { user: "t1", fachAdmin: true, fachCookie: neu, body: { userId: "gibt-es-nicht" } });
  assert.equal(fremd.status, 404); assert.equal(await fremd.text(), await erfunden.text());
  // Löschprotokoll: die Abmelde-Marken des Trennens stehen drin
  assert.ok(liesProtokoll(w.ordner)!.eintraege.some((e) => e.art === "abmeldung"));
});

test("Zweitbestätigung (zwei Plattform-Admins): Lehrkräfte zusammenführen wartet, die anfragende Person bestätigt nie selbst, die zweite führt einmal aus", async () => {
  const w = welt();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  const c2 = await w.sitzung(w.p.t2, ADMIN_B);
  const antrag = await w.aufruf("POST", "/plattform/zusammenfuehren", { cookie: c1, user: "t1", body: { a: "mathe:t3", b: "physik:t3p" } });
  assert.equal(antrag.status, 202);
  const wartet = await antrag.json();
  assert.equal(wartet.wartet, true);
  assert.equal(wartet.freigabe.eigene, true);
  assert.equal(personDerFachPerson(w.roh, "mathe", "t3") === personDerFachPerson(w.roh, "physik", "t3p"), false, "noch nicht zusammengeführt");
  assert.equal(zahl(w.roh, "konto__freigabe"), 1);
  // derselbe Antrag noch einmal: keine zweite Zeile
  await w.aufruf("POST", "/plattform/zusammenfuehren", { cookie: c1, user: "t1", body: { a: "mathe:t3", b: "physik:t3p" } });
  assert.equal(zahl(w.roh, "konto__freigabe"), 1);
  // die Freigabe trägt nur Person-IDs, keine Namen
  assert.ok(!zeilen(w.roh, "SELECT parameter FROM konto__freigabe")[0].parameter!.toString().includes("Name"));
  // t1 bestätigt selbst: nein
  const selbst = await w.aufruf("POST", `/plattform/freigaben/${wartet.freigabe.id}/bestaetigen`, { cookie: c1, user: "t1" });
  assert.equal(selbst.status, 403);
  assert.equal((await selbst.json()).code, "selbst-bestaetigen");
  // t2 sieht sie in der Liste und bestätigt
  const liste = await (await w.aufruf("GET", "/plattform/freigaben", { cookie: c2, user: "t2" })).json();
  assert.equal(liste.freigaben.length, 1);
  assert.equal(liste.freigaben[0].eigene, false);
  const ok = await w.aufruf("POST", `/plattform/freigaben/${wartet.freigabe.id}/bestaetigen`, { cookie: c2, user: "t2" });
  assert.equal(ok.status, 200, await ok.clone().text());
  assert.equal(personDerFachPerson(w.roh, "mathe", "t3"), personDerFachPerson(w.roh, "physik", "t3p"), "jetzt eine Person");
  assert.deepEqual(zeilen(w.roh, "SELECT status, entschieden_von FROM konto__freigabe"), [{ status: "ausgefuehrt", entschieden_von: w.p.t2 }]);
  assert.deepEqual(zeilen(w.roh, "SELECT art FROM konto__audit WHERE art IN ('zusammengefuehrt', 'zweitbestaetigung-entfallen') ORDER BY id"), [{ art: "zusammengefuehrt" }]);
  // zweites Bestätigen: nicht mehr offen
  assert.equal((await w.aufruf("POST", `/plattform/freigaben/${wartet.freigabe.id}/bestaetigen`, { cookie: c2, user: "t2" })).status, 404);
});

test("Zweitbestätigung: verfällt nach 24 Stunden, die anfragende Person kann zurücknehmen, jede andere ablehnen; frische Anmeldung auch für die zweite Person", async () => {
  const w = welt();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  const c2 = await w.sitzung(w.p.t2, ADMIN_B);
  const id = (await (await w.aufruf("POST", "/plattform/zusammenfuehren", { cookie: c1, user: "t1", body: { a: "mathe:t3", b: "physik:t3p" } })).json()).freigabe.id as string;
  // zweite Person mit alter Anmeldung (angelegt vor 20 Minuten): 403 konto-frisch
  w.zeit.ms = T0 + 20 * MIN;
  assert.equal((await (await w.aufruf("POST", `/plattform/freigaben/${id}/bestaetigen`, { cookie: c2, user: "t2" })).json()).code, "konto-frisch");
  // nach 25 Stunden verfallen (neue Anmeldung der zweiten Person)
  w.zeit.ms = T0 + 25 * 60 * MIN;
  const c2neu = await w.sitzung(w.p.t2, ADMIN_B);
  assert.equal((await w.aufruf("POST", `/plattform/freigaben/${id}/bestaetigen`, { cookie: c2neu, user: "t2" })).status, 404);
  assert.deepEqual(zeilen(w.roh, "SELECT status FROM konto__freigabe"), [{ status: "verfallen" }]);
  assert.equal(personDerFachPerson(w.roh, "mathe", "t3") === personDerFachPerson(w.roh, "physik", "t3p"), false, "nichts ausgeführt");
  // neue Freigabe: Zurücknehmen durch die anfragende Person, Ablehnen durch die andere
  const c1neu = await w.sitzung(w.p.t1, ADMIN_A);
  const id2 = (await (await w.aufruf("POST", "/plattform/zusammenfuehren", { cookie: c1neu, user: "t1", body: { a: "mathe:t3", b: "physik:t3p" } })).json()).freigabe.id as string;
  assert.equal((await w.aufruf("POST", `/plattform/freigaben/${id2}/ablehnen`, { cookie: c1neu, user: "t1" })).status, 200);
  const id3 = (await (await w.aufruf("POST", "/plattform/zusammenfuehren", { cookie: c1neu, user: "t1", body: { a: "mathe:t3", b: "physik:t3p" } })).json()).freigabe.id as string;
  assert.equal((await w.aufruf("POST", `/plattform/freigaben/${id3}/ablehnen`, { cookie: c2neu, user: "t2" })).status, 200);
  assert.deepEqual(zeilen(w.roh, "SELECT status FROM konto__freigabe ORDER BY angefragt_am, id").map((r) => r.status).sort(), ["abgelehnt", "verfallen", "zurueckgenommen"]);
});

test("Zusammenführen von Kindern ohne Besonderheit braucht keine Zweitbestätigung, mit der Rollen-Ausnahme schon", async () => {
  const w = welt();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  const r = await w.aufruf("POST", "/plattform/zusammenfuehren", { cookie: c1, user: "t1", body: { a: "mathe:k2", b: "physik:k2p" } });
  assert.equal(r.status, 200, await r.clone().text());
  assert.equal(personDerFachPerson(w.roh, "mathe", "k2"), personDerFachPerson(w.roh, "physik", "k2p"));
  assert.equal(zahl(w.roh, "konto__freigabe"), 0);
  assert.deepEqual(zeilen(w.roh, "SELECT art FROM konto__audit WHERE art = 'zweitbestaetigung-entfallen'"), [], "kein Entfall, denn eine Zweitbestätigung war nicht nötig");
  // eine gesperrte Sperrliste (abgelehnt) zusammenführen: nur mit Flag und dann mit Zweitbestätigung
  const w2 = welt();
  const cc = await w2.sitzung(w2.p.t1, ADMIN_A);
  legeVorschlagAn(w2.roh, { fach: "mathe", userId: "k2", schluessel: "s:iserv:s-k2" }, { fach: "physik", userId: "k2p", schluessel: "s:iserv:s-k2p" }, "mehrere-personen", nowIso);
  const vId = (zeilen(w2.roh, "SELECT id FROM konto__verknuepfung_vorschlag")[0].id) as string;
  assert.equal((await w2.aufruf("POST", `/plattform/vorschlaege/${vId}/ablehnen`, { cookie: cc, user: "t1" })).status, 200);
  assert.equal(istGesperrtesPaar(w2.roh, { fach: "mathe", schluessel: ["s:iserv:s-k2"] }, { fach: "physik", schluessel: ["s:iserv:s-k2p"] }, nowIso), true);
  assert.equal((await w2.aufruf("POST", "/plattform/zusammenfuehren", { cookie: cc, user: "t1", body: { a: "mathe:k2", b: "physik:k2p" } })).status, 409, "Sperrliste: ohne Flag nicht");
  assert.equal((await w2.aufruf("POST", "/plattform/zusammenfuehren", { cookie: cc, user: "t1", body: { a: "mathe:k2", b: "physik:k2p", trotzSperrliste: true } })).status, 202, "mit Flag und zwei Admins: wartet");
  assert.deepEqual(zeilen(w2.roh, "SELECT art FROM konto__audit WHERE art = 'vorschlag-abgelehnt'"), [{ art: "vorschlag-abgelehnt" }]);
});

test("Einzelbetrieb (ein Plattform-Admin): die Zweitbestätigung entfällt mit Audit-Eintrag, die Operation läuft sofort", async () => {
  const w = welt(ENV1);
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  assert.equal((await (await w.aufruf("GET", "/status", { cookie: c1, user: "t1" })).json()).zweitbestaetigung, false);
  const r = await w.aufruf("POST", "/plattform/zusammenfuehren", { cookie: c1, user: "t1", body: { a: "mathe:t3", b: "physik:t3p" } });
  assert.equal(r.status, 200, await r.clone().text());
  assert.equal(personDerFachPerson(w.roh, "mathe", "t3"), personDerFachPerson(w.roh, "physik", "t3p"));
  assert.equal(zahl(w.roh, "konto__freigabe"), 0);
  assert.deepEqual(zeilen(w.roh, "SELECT art, person_id FROM konto__audit WHERE art = 'zweitbestaetigung-entfallen'"), [{ art: "zweitbestaetigung-entfallen", person_id: personDerFachPerson(w.roh, "mathe", "t3") }]);
  // Entsperren ebenso: sofort, mit Entfall-Eintrag
  assert.equal((await w.aufruf("POST", "/plattform/sperren", { cookie: c1, user: "t1", body: { person: w.p.k2 } })).status, 200);
  assert.equal((await w.aufruf("POST", "/plattform/entsperren", { cookie: c1, user: "t1", body: { person: w.p.k2 } })).status, 200);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__audit WHERE art = 'zweitbestaetigung-entfallen'")[0].n, 2);
});

test("Sperren: Fach-Sitzungen, MCP-Schlüssel und Push-Abos weg, Löschprotokoll, eigene Person nicht; Entsperren braucht bei zwei Admins die zweite Person", async () => {
  const w = welt();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  const c2 = await w.sitzung(w.p.t2, ADMIN_B);
  w.fachSitzung("sitzung-t3", "t3", T0);
  w.mathe.prepare("INSERT INTO mcp_tokens (id, user_id, label, token_hash, scopes, created_at) VALUES ('m1', 't3', 'x', 'h', 's', ?)").run(nowIso);
  w.mathe.prepare("INSERT INTO push_subscriptions (id, user_id, endpoint, created_at) VALUES ('p1', 't3', 'https://push.example/x', ?)").run(nowIso);
  w.mathe.prepare("INSERT INTO push_subscriptions (id, user_id, endpoint, created_at) VALUES ('p2', 't2', 'https://push.example/y', ?)").run(nowIso);
  // die eigene Person nicht
  assert.equal((await w.aufruf("POST", "/plattform/sperren", { cookie: c1, user: "t1", body: { person: "mathe:t1" } })).status, 409);
  const r = await w.aufruf("POST", "/plattform/sperren", { cookie: c1, user: "t1", body: { person: "mathe:t3" } });
  assert.equal(r.status, 200, await r.clone().text());
  const b = await r.json();
  assert.equal(b.geaendert, true);
  assert.deepEqual(b.faecher.find((f: { fach: string }) => f.fach === "mathe"), { fach: "mathe", sitzungen: 1, schluessel: 1, pushAbos: 1 });
  assert.equal(zeilen(w.roh, "SELECT state FROM konto__person WHERE id = ?", w.p.t3)[0].state, "gesperrt");
  assert.equal(zahl(w.roh, "mathe__sessions"), 0);
  assert.notEqual(zeilen(w.roh, "SELECT revoked_at FROM mathe__mcp_tokens WHERE id = 'm1'")[0].revoked_at, null);
  assert.deepEqual(zeilen(w.roh, "SELECT id FROM mathe__push_subscriptions"), [{ id: "p2" }], "nur die Abos der gesperrten Person");
  const stand = wirksamerStand(liesProtokoll(w.ordner)!);
  assert.ok([...stand.values()].some((s) => s.art === "gesperrt"), "Löschprotokoll hat die Sperre");
  assert.ok(!fs.readFileSync(path.join(w.ordner, PROTOKOLL_DATEI), "utf8").includes("t3"), "kein Klartext im Protokoll");
  // Entsperren: wartet auf die zweite Person
  const e = await w.aufruf("POST", "/plattform/entsperren", { cookie: c1, user: "t1", body: { person: "mathe:t3" } });
  assert.equal(e.status, 202);
  assert.equal(zeilen(w.roh, "SELECT state FROM konto__person WHERE id = ?", w.p.t3)[0].state, "gesperrt");
  const id = (await e.json()).freigabe.id as string;
  assert.equal((await w.aufruf("POST", `/plattform/freigaben/${id}/bestaetigen`, { cookie: c2, user: "t2" })).status, 200);
  assert.equal(zeilen(w.roh, "SELECT state FROM konto__person WHERE id = ?", w.p.t3)[0].state, "aktiv");
  assert.ok([...wirksamerStand(liesProtokoll(w.ordner)!).values()].every((s) => s.art !== "gesperrt"), "Entsperren steht im Protokoll");
});

test("Löschprotokoll nicht schreibbar: Sperren und Zusammenführen mit Sperrfolge scheitern ganz (fail-closed), nichts ist geändert", async () => {
  const w = welt();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  // statt der Datei liegt ein Ordner: Lesen und Anhängen scheitern
  fs.mkdirSync(path.join(w.ordner, PROTOKOLL_DATEI));
  const r = await w.aufruf("POST", "/plattform/sperren", { cookie: c1, user: "t1", body: { person: "mathe:t3" } });
  assert.equal(r.status, 503);
  assert.equal(zeilen(w.roh, "SELECT state FROM konto__person WHERE id = ?", w.p.t3)[0].state, "aktiv", "die Sperre gilt nicht");
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__audit WHERE art = 'gesperrt'")[0].n, 0);
  const t = await w.aufruf("POST", "/plattform/trennen", { cookie: c1, user: "t1", body: { fach: "mathe", userId: "k1" } });
  assert.equal(t.status, 503);
  assert.equal(personDerFachPerson(w.roh, "mathe", "k1"), personDerFachPerson(w.roh, "physik", "k1p"), "nicht getrennt");
});

test("Personenliste, Zweifelsfälle, Auskunft: Namen aus den Fach-Zeilen, „auch in“ nur für Plattform-Admins, Auskunft nur Zahlen", async () => {
  const w = welt();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  const liste = await (await w.aufruf("GET", "/plattform/personen?mehrere=1", { cookie: c1, user: "t1" })).json();
  assert.equal(liste.personen.length, 1);
  assert.deepEqual(liste.personen[0].zuordnungen.map((z: { fach: string; name: string }) => [z.fach, z.name]), [["mathe", "Name k1"], ["physik", "Name k1p"]]);
  assert.equal((await w.aufruf("GET", "/plattform/personen?fach=Mathe;DROP", { cookie: c1, user: "t1" })).status, 400);
  legeVorschlagAn(w.roh, { fach: "mathe", userId: "k2", schluessel: "s:iserv:s-k2" }, { fach: "physik", userId: "k2p", schluessel: "s:iserv:s-k2p" }, "rolle", nowIso);
  const v = await (await w.aufruf("GET", "/plattform/vorschlaege", { cookie: c1, user: "t1" })).json();
  assert.equal(v.vorschlaege.length, 1);
  assert.equal(v.vorschlaege[0].a.name, "Name k2");
  assert.equal(v.vorschlaege[0].b.name, "Name k2p");
  // Bestätigen = Zusammenführen der beiden Kinder (Grund „rolle“ ist hier ein Etikett des Beispiels, die Rollen gleich)
  const best = await w.aufruf("POST", `/plattform/vorschlaege/${v.vorschlaege[0].id}/bestaetigen`, { cookie: c1, user: "t1" });
  assert.equal(best.status, 202, "Grund „rolle“ = Rollen-Ausnahme: wartet auf die zweite Person");
  // Auskunft
  const au = await (await w.aufruf("GET", `/plattform/personen/${w.p.k1}/auskunft`, { cookie: c1, user: "t1" })).json();
  assert.equal(au.person, w.p.k1);
  assert.deepEqual(au.fachPersonen.map((f: { fach: string }) => f.fach), ["mathe", "physik"]);
  assert.equal(au.konto.identitaeten, 2);
  const auText = JSON.stringify(au);
  assert.ok(!auText.includes("u-k1") && !auText.includes("Name k1"), "weder Kennungen noch Namen in der Auskunft");
  assert.equal((await w.aufruf("GET", "/plattform/personen/gibt-es-nicht/auskunft", { cookie: c1, user: "t1" })).status, 404);
});

test("Antrag der Lehrkraft: nur Freitext ohne Namensfelder, immer dieselbe Antwort, Name aus der Fach-Zeile, Text nach der Entscheidung weg", async () => {
  const w = welt();
  const cols = zeilen(w.roh, "SELECT name FROM pragma_table_info('konto__antrag')").map((r) => r.name as string);
  assert.ok(!cols.some((c) => /name/.test(c)), `konto__antrag trägt keine Namensfelder (${cols.join(", ")})`);
  w.mathe.prepare("INSERT INTO classes (id, name, owner_id) VALUES ('c1', '7a', 't3')").run();
  w.mathe.prepare("INSERT INTO memberships (class_id, user_id, role, source) VALUES ('c1', 't3', 'teacher', 'manual'), ('c1', 'k1', 'student', 'manual')").run();
  const antrag = (user: string, kind: string, ziel = "physik", text: string | null = "Anna M., 7a, hat auch einen Zugang") => w.aufruf("POST", "/antrag", { user, body: { kindUserId: kind, zielFach: ziel, text } });
  const r1 = await antrag("t3", "k1");
  assert.equal(r1.status, 200, await r1.clone().text());
  assert.equal(zahl(w.roh, "konto__antrag"), 1);
  await antrag("t3", "k1");
  assert.equal(zahl(w.roh, "konto__antrag"), 1, "derselbe offene Antrag zählt einmal");
  assert.equal((await antrag("t3", "k1", "informatik")).status, 200, "Gegenstück in Informatik oder nicht: dieselbe Antwort");
  assert.equal((await antrag("t3", "k1", "mathe")).status, 400, "das eigene Fach ist kein Ziel");
  assert.equal((await antrag("t3", "k1", "chemie")).status, 400, "ein Fach, das nicht zur Installation gehört");
  assert.equal((await antrag("t3", "k2")).status, 404, "ein Kind, das die Lehrkraft nicht in ihren Klassen hat");
  assert.equal((await antrag("t3", "t3")).status, 404, "nur Schüler:innen");
  assert.equal((await antrag("k1", "k1")).status, 403, "Kinder stellen keine Anträge");
  assert.equal((await w.aufruf("POST", "/antrag", { body: { kindUserId: "k1", zielFach: "physik" } })).status, 401);
  // Plattform-Admin sieht Kind und Lehrkraft mit Namen aus den Fach-Zeilen, entscheidet, der Text verschwindet
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  const liste = await (await w.aufruf("GET", "/plattform/antraege", { cookie: c1, user: "t1" })).json();
  assert.equal(liste.antraege.length, 2);
  const erster = liste.antraege.find((x: { zielFach: string }) => x.zielFach === "physik");
  assert.equal(erster.kind.name, "Name k1");
  assert.equal(erster.lehrkraft.name, "Name t3");
  assert.equal(erster.text, "Anna M., 7a, hat auch einen Zugang");
  assert.equal((await w.aufruf("POST", `/plattform/antraege/${erster.id}/erledigt`, { cookie: c1, user: "t1" })).status, 200);
  assert.deepEqual(zeilen(w.roh, "SELECT status, text FROM konto__antrag WHERE id = ?", erster.id), [{ status: "erledigt", text: null }]);
  assert.equal((await w.aufruf("POST", `/plattform/antraege/${erster.id}/erledigt`, { cookie: c1, user: "t1" })).status, 404, "nur einmal");
  // ein Fach-Admin oder eine Lehrkraft sieht die Anträge nicht
  assert.equal((await w.aufruf("GET", "/plattform/antraege", { user: "t3", fachAdmin: true })).status, 403);
});

test("ohne Konto-Schicht: alle Routen außer /status antworten 404, /status meldet schicht=false", async () => {
  const w = welt({});
  assert.deepEqual(await (await w.aufruf("GET", "/status", { user: "t1" })).json(), { schicht: false, fachAdmin: false, plattformAdmin: false, frisch: false, zweitbestaetigung: false });
  for (const [m, p] of [["GET", "/fach/zuordnungen"], ["GET", "/plattform/personen"], ["POST", "/plattform/sperren"], ["POST", "/antrag"]] as const) {
    const r = await w.aufruf(m, p, { user: "t1", fachAdmin: true, body: m === "POST" ? { person: "x", kindUserId: "k1", zielFach: "physik" } : undefined });
    assert.equal(r.status, 404, `${m} ${p}`);
  }
});
