// Klassenleitung im Konto (Paket 9, Plan 8.1): Schalter, Uhr, Antrag, Bestätigung, Grenze von drei Lehrkräften, Verlängerung am 1.8., Ende am 30.9.,
// zweite Lehrkraft nur als Kette, Einzelkind, Rechte, Aufräumen, Löschkette und die Routen. Alles auf temporären Gesamtdateien mit mehreren Fach-Verbindungen.
// npx tsx --test packages/kern/server/tests/konto-klassenleitung.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { HttpError } from "../errors.ts";
import { bereinigeKonto } from "../konto/bereinigen.ts";
import { kontoAdminRouten } from "../konto/admin-routes.ts";
import { belegeZurKlasse, klassenlehrkraftRouten, leseListe, namensSchluessel } from "../konto/klassenlehrkraft-routes.ts";
import {
  aktiveEinzelkinder, aktiveKlassen, AUFBEWAHRUNG_TAGE, bereinigeKlassenleitung, beantrageEinzelkind, beantrageKlasse, bestaetigeEinzelkind, bestaetigeKlasse, beendeEigene,
  beendeEinzelkind, hatOffenenAntrag, KlassenFehler, lehneKlasseAb, MAX_AKTIVE_JE_KLASSE, trageKlasseEin, verlaengerungen, widerrufeKlasse, zeilenDerLehrkraft, zuBestaetigenVon,
} from "../konto/klassenlehrkraft.ts";
import { loescheKontoSpuren } from "../konto/loeschkette.ts";
import { ueberUmgebungsanbieter } from "../konto/klassen-mitglieder.ts";
import { kontoNachLogin, personDerFachPerson, type KontoLogin } from "../konto/personen.ts";
import { aktiveRechte, vergibRecht, widerrufeRecht } from "../konto/recht.ts";
import { klassenlehrkraftBestaetigung, kontoUebersichtAn, KLASSENGRUPPEN_STANDARD, istKlassengruppe } from "../konto/schalter.ts";
import { legeKontoSitzungAn } from "../konto/sitzung.ts";
import { gueltigBisFuer, kontoJetzt, schuljahrVon, testDatum, verlaengerungAb } from "../konto/uhr.ts";
import { bereinigeZugriffe, protokolliereZugriff, protokolliereZugriffOffen } from "../konto/zugriff.ts";
import type { FachDatabase } from "../fach-db/fach-database.ts";
import { KONTO_AN, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon, zahl, zeilen } from "./konto-hilfe.ts";

const T0 = Date.parse("2026-12-10T08:00:00.000Z");
const MIN = 60_000;
const TAG = 24 * 60 * MIN;
const ADMIN_A = "aaaaaaaa-1111-2222-3333-444444444444";
const ADMIN_B = "bbbbbbbb-1111-2222-3333-444444444444";
const ENV = { ...KONTO_AN, KONTO_SITZUNG: "an", KONTO_UEBERSICHT: "an", KONTO_ADMIN_UUIDS: `${ADMIN_A}, ${ADMIN_B}` };
const iso = (ms: number) => new Date(ms).toISOString();
const KL7B = "uuid:k7b";
const KL7C = "uuid:k7c";

/** Welt: zwei Fächer, Lehrkräfte, Kinder, Klassen. Die Zeit läuft über `zeit.ms`. */
function welt(env: Record<string, string> = ENV) {
  const datei = neueGesamtdatei("klassenleitung");
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  const roh = rohVon(mathe);
  const zeit = { ms: T0 };
  mathe.exec(`CREATE TABLE IF NOT EXISTS class_removals (class_id TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY (class_id, user_id))`);
  physik.exec(`CREATE TABLE IF NOT EXISTS class_removals (class_id TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY (class_id, user_id))`);
  mathe.exec(`INSERT INTO classes (id, name, grade, iserv_key) VALUES ('c7b', '7b', 7, '${KL7B}'), ('c7c', '7c', 7, '${KL7C}'), ('ckurs', 'Mathe Kurs', 7, 'uuid:kurs'), ('c11', 'Klasse11a', 11, 'act:klasse11a'), ('cname', '8a', 8, NULL)`);
  const login = (db: FachDatabase, userId: string, l: Partial<KontoLogin> & { rolle?: "teacher" | "student"; name?: string }) => {
    const rolle = l.rolle ?? "student";
    legeFachPersonAn(db, userId, l.name ?? `Name ${userId}`, rolle);
    kontoNachLogin(db, { userId, rolle, sub: l.sub ?? `s-${userId}`, uuid: l.uuid ?? null }, { env: KONTO_AN, jetzt: iso(zeit.ms) });
    return personDerFachPerson(rohVon(db), db.fach, userId)!;
  };
  const mitglied = (db: FachDatabase, klasse: string, userId: string, rolle: "teacher" | "student", quelle = "iserv") =>
    db.prepare("INSERT OR REPLACE INTO memberships (class_id, user_id, role, source) VALUES (?, ?, ?, ?)").run(klasse, userId, rolle, quelle);
  const p = {
    ta: login(mathe, "ta", { rolle: "teacher", uuid: ADMIN_A, name: "Anna Admin" }),
    tb: login(mathe, "tb", { rolle: "teacher", uuid: ADMIN_B, name: "Bernd Admin" }),
    l1: login(mathe, "l1", { rolle: "teacher", uuid: "u-l1", name: "Lena Lehrer" }),
    l2: login(mathe, "l2", { rolle: "teacher", uuid: "u-l2", name: "Lars Lehrer" }),
    l3: login(mathe, "l3", { rolle: "teacher", uuid: "u-l3", name: "Lotte Lehrer" }),
    l4: login(mathe, "l4", { rolle: "teacher", uuid: "u-l4", name: "Lukas Lehrer" }),
    l5: login(mathe, "l5", { rolle: "teacher", uuid: "u-l5", name: "Lilo Lehrer" }),
    k1: login(mathe, "k1", { uuid: "u-k1", name: "Kim Kind" }),
    k2: login(mathe, "k2", { uuid: "u-k2", name: "Kai Kind" }),
    k3: login(mathe, "k3", { uuid: "u-k3", name: "Kira Kind" }),
  };
  // l1 ist auch in Physik Lehrkraft (dieselbe Person), k1 auch (verknüpft über die uuid)
  login(physik, "l1p", { rolle: "teacher", uuid: "u-l1", name: "Lena Lehrer" });
  login(physik, "k1p", { uuid: "u-k1", name: "Kim Kind" });
  assert.equal(personDerFachPerson(rohVon(physik), "physik", "l1p"), p.l1);
  assert.equal(personDerFachPerson(rohVon(physik), "physik", "k1p"), p.k1);
  for (const l of ["l1", "l2", "l3", "l4"]) mitglied(mathe, "c7b", l, "teacher");
  mitglied(mathe, "c7c", "l5", "teacher");
  mitglied(mathe, "c11", "l1", "teacher");
  mitglied(mathe, "ckurs", "l1", "teacher");
  mitglied(mathe, "c7b", "k1", "student");
  mitglied(mathe, "c7c", "k2", "student");
  mitglied(mathe, "c7b", "k3", "student", "csv");
  // die Klassen aus den Fach-Tabellen ins Konto: Lehrkraft-Logins schreiben konto__klasse (hier nach den Mitgliedschaften noch einmal)
  for (const l of ["l1", "l2", "l3", "l4", "l5"]) kontoNachLogin(mathe, { userId: l, rolle: "teacher", sub: `s-${l}`, uuid: `u-${l}` }, { env: KONTO_AN, jetzt: iso(zeit.ms) });

  const app = new Hono();
  app.onError((e, c) => (e instanceof HttpError ? c.json({ error: e.message, ...e.extra }, e.status) : c.json({ error: String(e) }, 500)));
  app.post("/anmelden", async (c) => {
    const b = await c.req.json();
    return c.json({ ok: legeKontoSitzungAn(mathe, c, b.person, { secure: false, uuid: b.uuid ?? null, env, jetzt: b.jetzt ?? zeit.ms }) });
  });
  const fachUser = (c: import("hono").Context) => {
    const id = c.req.header("x-user");
    const u = id ? (mathe.prepare("SELECT id, role FROM users WHERE id = ?").get(id) as { id: string; role: string } | undefined) : undefined;
    return u ?? null;
  };
  app.route("/api/konto/klassenlehrkraft", klassenlehrkraftRouten({ db: mathe, secure: false, env, jetzt: () => zeit.ms, fachUser, fachAdmins: () => ["ta", "tb", "l1"] }));
  app.route("/api/konto/admin", kontoAdminRouten({ db: mathe, secure: false, env, jetzt: () => zeit.ms, fachUser, istFachAdmin: () => false, fachCookie: () => undefined }));
  /** Rechteprüfung als Route, damit der Hono-Kontext echt ist */
  app.get("/recht/:art", async (c) => {
    const { pruefeAnsichtRecht } = await import("../konto/ansicht-recht.ts");
    const art = c.req.param("art");
    const gegenstand = art === "klasse" ? { art: "klasse" as const, gruppenKey: c.req.query("g") ?? "" } : art === "kind" ? { art: "kind" as const, personId: c.req.query("p") ?? "" } : { art: art as "klassen" | "schule" | "irgendeine" };
    return c.json(pruefeAnsichtRecht(mathe, c, gegenstand, { secure: false, env, jetzt: zeit.ms }));
  });
  const sitzung = async (person: string, uuid: string | null, angelegt = zeit.ms) => {
    const r = await app.request("/anmelden", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ person, uuid, jetzt: angelegt }) });
    assert.equal((await r.json()).ok, true);
    return r.headers.get("set-cookie")!.split(";")[0];
  };
  const aufruf = (methode: string, pfad: string, o: { cookie?: string; user?: string; body?: unknown } = {}) =>
    app.request(pfad, {
      method: methode,
      headers: { "content-type": "application/json", ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.user ? { "x-user": o.user } : {}) },
      body: o.body === undefined ? undefined : JSON.stringify(o.body),
    });
  const kl = (m: string, pfad: string, o: Parameters<typeof aufruf>[2] = {}) => aufruf(m, `/api/konto/klassenlehrkraft${pfad}`, o);
  const recht = (art: string, cookie: string | undefined, q = "") => aufruf("GET", `/recht/${art}${q}`, { cookie });
  return { datei, mathe, physik, roh, p, zeit, app, sitzung, aufruf, kl, recht, login, mitglied };
}

const fehlerCode = (f: () => unknown): string | null => {
  try { f(); return null; } catch (e) { return e instanceof KlassenFehler ? e.code : `anders: ${(e as Error).message}`; }
};

// ---------------------------------------------------------------------------------------------------------------------------------
// Schalter und Uhr

test("Schalter: KONTO_UEBERSICHT Standard aus; KLASSENLEHRKRAFT_BESTAETIGUNG kennt nur an und zweite-lehrkraft, ein Wert aus gilt als an", () => {
  assert.equal(kontoUebersichtAn({}), false);
  assert.equal(kontoUebersichtAn({ KONTO_UEBERSICHT: "an" }), true);
  assert.equal(kontoUebersichtAn({ KONTO_UEBERSICHT: "irgendwas" }), false);
  assert.equal(klassenlehrkraftBestaetigung({}), "an", "Standard an");
  assert.equal(klassenlehrkraftBestaetigung({ KLASSENLEHRKRAFT_BESTAETIGUNG: "aus" }), "an", "aus gibt es nicht");
  assert.equal(klassenlehrkraftBestaetigung({ KLASSENLEHRKRAFT_BESTAETIGUNG: "nein" }), "an");
  assert.equal(klassenlehrkraftBestaetigung({ KLASSENLEHRKRAFT_BESTAETIGUNG: " Zweite-Lehrkraft " }), "zweite-lehrkraft");
});

test("Klassengruppen: neutraler Standard (nackte Klassen, Oberstufe „Klasse11a“), nicht Kurs- und Wahlgruppen; eigenes Muster aus der Umgebung", () => {
  for (const name of ["7b", "Klasse 7b", "Klasse11a", "klasse12a", "10", "5A"]) assert.equal(istKlassengruppe([name], {}), true, name);
  for (const name of ["Mathe 11 GK", "Förderkurs 7", "Abitur2027", "Eltern 5a", "Klasse 11 Mathe", ""]) assert.equal(istKlassengruppe([name], {}), false, name);
  assert.equal(istKlassengruppe([null, "klasse9c"], {}), true, "es genügt ein passender Text (Anzeigename oder Gruppenkonto)");
  assert.equal(istKlassengruppe(["Stufe 11 a"], { KONTO_KLASSENGRUPPEN: "^stufe \\d{1,2} [a-z]$" }), true, "Muster aus der Umgebung");
  assert.equal(istKlassengruppe(["7b"], { KONTO_KLASSENGRUPPEN: "^stufe" }), false, "das eigene Muster ersetzt den Standard");
  assert.ok(KLASSENGRUPPEN_STANDARD.length > 0);
});

test("Uhr: KONTO_TEST_DATUM wirkt nur mit TESTSYSTEM_HINWEIS, ohne bleibt es die echte Zeit; Schuljahr ab 1.8., gültig bis 30.9. des Folgejahres", () => {
  assert.equal(testDatum({ KONTO_TEST_DATUM: "2027-08-01" }), null, "ohne Testsystem-Hinweis ignoriert");
  assert.equal(testDatum({ TESTSYSTEM_HINWEIS: "Testsystem", KONTO_TEST_DATUM: "2027-08-01" }), Date.parse("2027-08-01T00:00:00Z"));
  assert.equal(testDatum({ TESTSYSTEM_HINWEIS: "Testsystem", KONTO_TEST_DATUM: "kein Datum" }), null);
  const echt = Date.now();
  assert.ok(Math.abs(kontoJetzt({ KONTO_TEST_DATUM: "2030-01-01" }) - echt) < 5000, "Produktion: der Haken wirkt nicht");
  const test1 = kontoJetzt({ TESTSYSTEM_HINWEIS: "T", KONTO_TEST_DATUM: "2031-08-01" });
  assert.ok(Math.abs(test1 - Date.parse("2031-08-01T00:00:00Z")) < 5000, "Testsystem: die Uhr steht auf dem Testdatum");
  assert.equal(schuljahrVon(Date.parse("2026-07-31T12:00:00Z")), 2025);
  assert.equal(schuljahrVon(Date.parse("2026-08-01T00:00:00Z")), 2026);
  assert.equal(schuljahrVon(Date.parse("2027-01-15T00:00:00Z")), 2026);
  assert.equal(gueltigBisFuer(2026), "2027-09-30T23:59:59.000Z");
  assert.equal(verlaengerungAb(2027), "2027-08-01T00:00:00.000Z");
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Antrag, Bestätigung, Grenze

test("Antrag: immer beantragt, mit Namen bis zur Entscheidung; Bestätigung macht aktiv bis 30.9. des Folgejahres und leert die Namen", () => {
  const w = welt();
  const a = beantrageKlasse(w.roh, { personId: w.p.l1, gruppenKey: KL7B, antragstellerName: "Lena Lehrer", jetzt: w.zeit.ms });
  assert.equal(a.status, "beantragt");
  assert.equal(a.antragstellerName, "Lena Lehrer");
  assert.equal(a.klasseName, "7b");
  assert.equal(a.schuljahr, 2026);
  assert.deepEqual(aktiveKlassen(w.roh, w.p.l1, iso(w.zeit.ms)), [], "ein Antrag gibt noch nichts frei");
  const b = bestaetigeKlasse(w.roh, a.id, { von: w.p.ta, istPlattformAdmin: true, modus: "an", jetzt: w.zeit.ms });
  assert.equal(b.zeile.status, "aktiv");
  assert.equal(b.zeile.gueltigBis, "2027-09-30T23:59:59.000Z");
  assert.equal(b.zeile.antragstellerName, null);
  assert.equal(b.zeile.klasseName, null);
  assert.equal(b.kette, false);
  assert.deepEqual(aktiveKlassen(w.roh, w.p.l1, iso(w.zeit.ms)), [KL7B]);
  assert.equal(zeilen(w.roh, "SELECT art FROM konto__audit WHERE art LIKE 'klassenlehrkraft-%'").length, 1);
  // Ablehnung leert die Namen ebenfalls
  const c = beantrageKlasse(w.roh, { personId: w.p.l2, gruppenKey: KL7B, antragstellerName: "Lars Lehrer", jetzt: w.zeit.ms });
  const abgelehnt = lehneKlasseAb(w.roh, c.id, w.zeit.ms, w.p.l1);
  assert.equal(abgelehnt.status, "abgelehnt");
  assert.equal(abgelehnt.antragstellerName, null);
  // Rücknahme ebenfalls
  const d = beantrageKlasse(w.roh, { personId: w.p.l2, gruppenKey: KL7B, antragstellerName: "Lars Lehrer", jetzt: w.zeit.ms });
  const zurueck = beendeEigene(w.roh, d.id, w.p.l2, w.zeit.ms);
  assert.equal(zurueck.status, "beendet");
  assert.equal(zurueck.antragstellerName, null);
  assert.equal(zahl(w.roh, "konto__klassenlehrkraft"), 3);
  assert.equal(zeilen(w.roh, "SELECT id FROM konto__klassenlehrkraft WHERE antragsteller_name IS NOT NULL OR klasse_name IS NOT NULL").length, 0, "nach den Entscheidungen steht kein Name mehr in konto__*");
});

test("Antrag: nur ankreuzbare, bekannte Klassen; kein Doppelantrag; fremde Zeilen sehen aus wie fehlende", () => {
  const w = welt();
  w.roh.prepare("INSERT INTO konto__klasse (gruppen_key, name, jahrgang, zuletzt_gesehen) VALUES ('name:7b', '7b', 7, ?)").run(iso(w.zeit.ms));
  assert.equal(fehlerCode(() => beantrageKlasse(w.roh, { personId: w.p.l1, gruppenKey: "name:7b", jetzt: w.zeit.ms })), "nicht-verknuepfbar", "der Rückfallschlüssel ist nie ankreuzbar");
  assert.equal(fehlerCode(() => beantrageKlasse(w.roh, { personId: w.p.l1, gruppenKey: "uuid:gibt-es-nicht", jetzt: w.zeit.ms })), "klasse-unbekannt");
  const a = beantrageKlasse(w.roh, { personId: w.p.l1, gruppenKey: KL7B, jetzt: w.zeit.ms });
  assert.equal(fehlerCode(() => beantrageKlasse(w.roh, { personId: w.p.l1, gruppenKey: KL7B, jetzt: w.zeit.ms })), "schon-beantragt");
  bestaetigeKlasse(w.roh, a.id, { von: w.p.ta, istPlattformAdmin: true, modus: "an", jetzt: w.zeit.ms });
  assert.equal(fehlerCode(() => beantrageKlasse(w.roh, { personId: w.p.l1, gruppenKey: KL7B, jetzt: w.zeit.ms })), "schon-aktiv");
  // eine fremde Zeile lässt sich nicht beenden und sieht aus wie eine fehlende
  assert.equal(fehlerCode(() => beendeEigene(w.roh, a.id, w.p.l2, w.zeit.ms)), "unbekannt");
  assert.equal(fehlerCode(() => beendeEigene(w.roh, "gibt-es-nicht", w.p.l2, w.zeit.ms)), "unbekannt");
  // keine Namen mit mehr als der Höchstlänge
  const lang = beantrageKlasse(w.roh, { personId: w.p.l2, gruppenKey: KL7C, antragstellerName: "x".repeat(500), jetzt: w.zeit.ms });
  assert.equal(lang.antragstellerName!.length, 120);
});

test("Grenze: höchstens drei aktive Lehrkräfte je Klasse; offene Anträge zählen nicht; die vierte bekommt den Hinweis", () => {
  const w = welt();
  const antraege = ["l1", "l2", "l3", "l4"].map((l) => beantrageKlasse(w.roh, { personId: w.p[l as "l1"], gruppenKey: KL7B, jetzt: w.zeit.ms }));
  assert.equal(antraege.length, 4, "vier offene Anträge sind möglich: sie blockieren keine Plätze");
  for (const a of antraege.slice(0, MAX_AKTIVE_JE_KLASSE)) bestaetigeKlasse(w.roh, a.id, { von: w.p.ta, istPlattformAdmin: true, modus: "an", jetzt: w.zeit.ms });
  assert.equal(fehlerCode(() => bestaetigeKlasse(w.roh, antraege[3].id, { von: w.p.ta, istPlattformAdmin: true, modus: "an", jetzt: w.zeit.ms })), "klasse-voll");
  assert.equal(fehlerCode(() => trageKlasseEin(w.roh, { personId: w.p.l4, gruppenKey: KL7B, von: w.p.ta, jetzt: w.zeit.ms })), "klasse-voll", "auch das direkte Eintragen");
  const l5 = (() => { try { beantrageKlasse(w.roh, { personId: w.p.l5, gruppenKey: KL7B, jetzt: w.zeit.ms }); return null; } catch (e) { return (e as KlassenFehler); } })();
  assert.equal(l5?.code, "klasse-voll");
  assert.match(l5!.message, /Bitte bei den Administratoren melden/);
  // nach dem Widerruf einer aktiven Zeile wird ein Platz frei
  widerrufeKlasse(w.roh, antraege[0].id, w.zeit.ms, w.p.l1);
  bestaetigeKlasse(w.roh, antraege[3].id, { von: w.p.ta, istPlattformAdmin: true, modus: "an", jetzt: w.zeit.ms });
  assert.deepEqual(aktiveKlassen(w.roh, w.p.l1, iso(w.zeit.ms)), [], "der Widerruf wirkt sofort");
  assert.deepEqual(aktiveKlassen(w.roh, w.p.l4, iso(w.zeit.ms)), [KL7B]);
});

test("Direkt eintragen (Plattform-Admins): sofort aktiv, erledigt einen offenen Antrag; nur Lehrkräfte, nie Schüler", () => {
  const w = welt();
  const offen = beantrageKlasse(w.roh, { personId: w.p.l1, gruppenKey: KL7B, antragstellerName: "Lena Lehrer", jetzt: w.zeit.ms });
  const z = trageKlasseEin(w.roh, { personId: w.p.l1, gruppenKey: KL7B, von: w.p.ta, quelle: "liste", jetzt: w.zeit.ms });
  assert.equal(z.id, offen.id, "der offene Antrag wird erledigt, es entsteht keine zweite Zeile");
  assert.equal(z.status, "aktiv");
  assert.equal(z.quelle, "liste");
  assert.equal(z.antragstellerName, null);
  assert.equal(fehlerCode(() => trageKlasseEin(w.roh, { personId: w.p.k1, gruppenKey: KL7B, von: w.p.ta, jetzt: w.zeit.ms })), "schueler");
  assert.equal(fehlerCode(() => trageKlasseEin(w.roh, { personId: w.p.l2, gruppenKey: "name:7b", von: w.p.ta, jetzt: w.zeit.ms })), "klasse-unbekannt");
  assert.equal(trageKlasseEin(w.roh, { personId: w.p.l2, gruppenKey: KL7B, von: w.p.ta, jetzt: w.zeit.ms }).quelle, "admin");
});

// ---------------------------------------------------------------------------------------------------------------------------------
// zweite Lehrkraft

test("zweite-lehrkraft: bestätigen darf nur eine bereits bestätigte Lehrkraft derselben Klasse, nie sich selbst, nie eine Verlängerung; Modus an lässt es nicht zu", () => {
  const w = welt();
  const erste = trageKlasseEin(w.roh, { personId: w.p.l1, gruppenKey: KL7B, von: w.p.ta, jetzt: w.zeit.ms });
  const a2 = beantrageKlasse(w.roh, { personId: w.p.l2, gruppenKey: KL7B, jetzt: w.zeit.ms });
  const a5 = beantrageKlasse(w.roh, { personId: w.p.l5, gruppenKey: KL7C, jetzt: w.zeit.ms });
  const mit = (von: string, modus: "an" | "zweite-lehrkraft" = "zweite-lehrkraft") => ({ von, istPlattformAdmin: false, modus, jetzt: w.zeit.ms });
  assert.equal(fehlerCode(() => bestaetigeKlasse(w.roh, a2.id, mit(w.p.l1, "an"))), "keine-berechtigung", "im Modus an gibt es das nicht");
  assert.equal(fehlerCode(() => bestaetigeKlasse(w.roh, a2.id, mit(w.p.l2))), "gleiche-person", "nie sich selbst");
  assert.equal(fehlerCode(() => bestaetigeKlasse(w.roh, a2.id, mit(w.p.l3))), "keine-berechtigung", "eine bloße Fachlehrkraft der Gruppe genügt nicht");
  assert.equal(fehlerCode(() => bestaetigeKlasse(w.roh, a5.id, mit(w.p.l1))), "keine-berechtigung", "die bestätigte Lehrkraft einer ANDEREN Klasse genügt nicht");
  assert.deepEqual(zuBestaetigenVon(w.roh, w.p.l1, w.zeit.ms).map((z) => z.id), [a2.id], "die Oberfläche zeigt nur, was die Lehrkraft bestätigen dürfte");
  const r = bestaetigeKlasse(w.roh, a2.id, mit(w.p.l1));
  assert.equal(r.kette, true);
  assert.equal(r.zeile.bestaetigtVon, w.p.l1);
  assert.equal(zeilen(w.roh, "SELECT art FROM konto__audit WHERE art = 'klassenlehrkraft-kette'").length, 1, "die Kette steht im Audit");
  assert.equal(erste.status, "aktiv");
  // Verlängerung: neues Schuljahr, die Kette bestätigt sie nie
  const spaeter = Date.parse("2027-08-15T08:00:00Z");
  const neu = beantrageKlasse(w.roh, { personId: w.p.l2, gruppenKey: KL7B, jetzt: spaeter });
  assert.equal(neu.schuljahr, 2027);
  assert.equal(fehlerCode(() => bestaetigeKlasse(w.roh, neu.id, { ...mit(w.p.l1), jetzt: spaeter })), "keine-berechtigung", "Verlängerungen bestätigen die Plattform-Admins");
  assert.deepEqual(zuBestaetigenVon(w.roh, w.p.l1, spaeter), [], "und sie erscheinen auch nicht als bestätigbar");
  assert.equal(bestaetigeKlasse(w.roh, neu.id, { von: w.p.ta, istPlattformAdmin: true, modus: "zweite-lehrkraft", jetzt: spaeter }).zeile.status, "aktiv");
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Schuljahr: Verlängerung am 1.8., Ende am 30.9.

test("Schuljahreswechsel: Verlängerung ist ein neuer Antrag, das alte Recht gilt bis 30.9., danach nicht mehr; Aufräumen beendet die Zeile", () => {
  const w = welt();
  const a = beantrageKlasse(w.roh, { personId: w.p.l1, gruppenKey: KL7B, jetzt: w.zeit.ms });
  bestaetigeKlasse(w.roh, a.id, { von: w.p.ta, istPlattformAdmin: true, modus: "an", jetzt: w.zeit.ms });
  const juli = Date.parse("2027-07-15T08:00:00Z");
  const aug = Date.parse("2027-08-02T08:00:00Z");
  const okt = Date.parse("2027-10-01T08:00:00Z");
  assert.deepEqual(verlaengerungen(w.roh, w.p.l1, juli), [], "vor dem 1.8. gibt es nichts zu verlängern");
  assert.deepEqual(verlaengerungen(w.roh, w.p.l1, aug).map((v) => v.gruppenKey), [KL7B], "ab dem 1.8. fragt „Mein Konto“");
  assert.deepEqual(aktiveKlassen(w.roh, w.p.l1, iso(aug)), [KL7B], "bis zur Bestätigung gilt das alte Recht noch");
  assert.deepEqual(aktiveKlassen(w.roh, w.p.l1, iso(okt)), [], "nach dem 30.9. nicht mehr");
  // Ja: ein NEUER Antrag mit derselben Bestätigung (neue Zeile, quelle selbst, Status beantragt)
  const neu = beantrageKlasse(w.roh, { personId: w.p.l1, gruppenKey: KL7B, antragstellerName: "Lena Lehrer", jetzt: aug });
  assert.notEqual(neu.id, a.id);
  assert.equal(neu.status, "beantragt");
  assert.equal(neu.quelle, "selbst");
  assert.equal(neu.schuljahr, 2027);
  assert.deepEqual(verlaengerungen(w.roh, w.p.l1, aug), [], "der offene Antrag erledigt die Frage");
  assert.equal(bestaetigeKlasse(w.roh, neu.id, { von: w.p.ta, istPlattformAdmin: true, modus: "an", jetzt: aug }).zeile.gueltigBis, "2028-09-30T23:59:59.000Z");
  assert.equal(zeilenDerLehrkraft(w.roh, w.p.l1).find((z) => z.id === a.id)!.status, "beendet", "die alte Zeile ist beendet");
  assert.deepEqual(aktiveKlassen(w.roh, w.p.l1, iso(okt)), [KL7B]);
  // Nein oder keine Antwort: das Aufräumen beendet die Zeile am 30.9. (Status beendet)
  const w2 = welt();
  const b = trageKlasseEin(w2.roh, { personId: w2.p.l1, gruppenKey: KL7B, von: w2.p.ta, jetzt: w2.zeit.ms });
  assert.equal(bereinigeKlassenleitung(w2.roh, Date.parse("2027-09-30T12:00:00Z")).beendet, 0, "am 30.9. gilt es noch");
  assert.equal(bereinigeKlassenleitung(w2.roh, okt).beendet, 1);
  assert.equal(zeilenDerLehrkraft(w2.roh, w2.p.l1).find((z) => z.id === b.id)!.status, "beendet");
});

test("Aufräumen: offene Anträge nach 30 Tagen abgelehnt (Namen weg), beendete Zeilen nach 180 Tagen gelöscht; läuft im Konto-Aufräumlauf mit", () => {
  const w = welt();
  const offen = beantrageKlasse(w.roh, { personId: w.p.l1, gruppenKey: KL7B, antragstellerName: "Lena Lehrer", jetzt: w.zeit.ms });
  const k = beantrageEinzelkind(w.roh, { lehrkraftPersonId: w.p.l1, kindPersonId: w.p.k2, begruendung: "Tutorin", kindName: "Kai Kind", jetzt: w.zeit.ms });
  assert.equal(bereinigeKlassenleitung(w.roh, w.zeit.ms + 29 * TAG).verfallen, 0);
  const spaeter = w.zeit.ms + 31 * TAG;
  const b = bereinigeKlassenleitung(w.roh, spaeter);
  assert.equal(b.verfallen, 2);
  const z = zeilenDerLehrkraft(w.roh, w.p.l1).find((x) => x.id === offen.id)!;
  assert.equal(z.status, "abgelehnt");
  assert.equal(z.antragstellerName, null);
  assert.equal(zeilen(w.roh, "SELECT kind_name FROM konto__klassenlehrkraft_kind WHERE id = ?", k.id)[0].kind_name, null);
  assert.equal(bereinigeKlassenleitung(w.roh, spaeter + (AUFBEWAHRUNG_TAGE - 1) * TAG).geloescht, 0);
  assert.equal(bereinigeKlassenleitung(w.roh, spaeter + (AUFBEWAHRUNG_TAGE + 1) * TAG).geloescht, 2, "abgelehnte Zeilen gehen nach 180 Tagen");
  assert.equal(zahl(w.roh, "konto__klassenlehrkraft"), 0);
  assert.equal(zahl(w.roh, "konto__klassenlehrkraft_kind"), 0);
  // Der Konto-Aufräumlauf ruft es auf und zählt es im Bericht
  const w2 = welt();
  trageKlasseEin(w2.roh, { personId: w2.p.l1, gruppenKey: KL7B, von: w2.p.ta, jetzt: w2.zeit.ms });
  const ende = new Date(Date.parse("2027-10-02T08:00:00Z"));
  const bericht = bereinigeKonto(w2.roh, { jetzt: ende, faecher: ["mathe", "physik"], trocken: true });
  assert.equal(bericht.klassenleitungBeendet, 1);
  assert.equal(zeilen(w2.roh, "SELECT status FROM konto__klassenlehrkraft")[0].status, "aktiv", "trocken: zurückgenommen");
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Einzelkind

test("Einzelkind: immer beantragt, nur Plattform-Admins bestätigen, Name des Kindes danach weg; Recht über merged_into aufgelöst", () => {
  const w = welt();
  assert.equal(fehlerCode(() => beantrageEinzelkind(w.roh, { lehrkraftPersonId: w.p.l1, kindPersonId: w.p.k2, begruendung: "  ", jetzt: w.zeit.ms })), "begruendung");
  assert.equal(fehlerCode(() => beantrageEinzelkind(w.roh, { lehrkraftPersonId: w.p.l1, kindPersonId: w.p.l1, begruendung: "x", jetzt: w.zeit.ms })), "gleiche-person");
  assert.equal(fehlerCode(() => beantrageEinzelkind(w.roh, { lehrkraftPersonId: w.p.l1, kindPersonId: "gibt-es-nicht", begruendung: "x", jetzt: w.zeit.ms })), "kind-unbekannt");
  const a = beantrageEinzelkind(w.roh, { lehrkraftPersonId: w.p.l1, kindPersonId: w.p.k2, begruendung: "Kurs 11, ich bin Tutorin", kindName: "Kai Kind", jetzt: w.zeit.ms });
  assert.equal(a.status, "beantragt");
  assert.equal(a.kindName, "Kai Kind");
  assert.deepEqual(aktiveEinzelkinder(w.roh, w.p.l1, iso(w.zeit.ms)), []);
  assert.equal(fehlerCode(() => beantrageEinzelkind(w.roh, { lehrkraftPersonId: w.p.l1, kindPersonId: w.p.k2, begruendung: "x", jetzt: w.zeit.ms })), "schon-beantragt");
  const b = bestaetigeEinzelkind(w.roh, a.id, w.p.ta, w.zeit.ms);
  assert.equal(b.status, "aktiv");
  assert.equal(b.kindName, null);
  assert.equal(b.gueltigBis, "2027-09-30T23:59:59.000Z");
  assert.deepEqual(aktiveEinzelkinder(w.roh, w.p.l1, iso(w.zeit.ms)), [w.p.k2]);
  assert.equal(fehlerCode(() => beantrageEinzelkind(w.roh, { lehrkraftPersonId: w.p.l1, kindPersonId: w.p.k2, begruendung: "x", jetzt: w.zeit.ms })), "schon-aktiv");
  // Widerruf wirkt sofort
  beendeEinzelkind(w.roh, a.id, w.zeit.ms, w.p.l1);
  assert.deepEqual(aktiveEinzelkinder(w.roh, w.p.l1, iso(w.zeit.ms)), []);
  // eine zweite Konto-Person wird zusammengeführt: das Recht findet das Kind über merged_into
  const a2 = beantrageEinzelkind(w.roh, { lehrkraftPersonId: w.p.l1, kindPersonId: w.p.k3, begruendung: "Tutorin", jetzt: w.zeit.ms });
  bestaetigeEinzelkind(w.roh, a2.id, w.p.ta, w.zeit.ms);
  w.roh.prepare("UPDATE konto__person SET merged_into = ? WHERE id = ?").run(w.p.k2, w.p.k3);
  assert.deepEqual(aktiveEinzelkinder(w.roh, w.p.l1, iso(w.zeit.ms)), [w.p.k2], "das Recht gilt für die Zielperson");
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Rechte (konto__recht)

test("Recht ansicht-admin und schulzahlen: nur Personen ohne Schüler-Zuordnung, nicht gesperrt; Widerruf sofort", () => {
  const w = welt();
  assert.equal(fehlerCode(() => vergibRecht(w.roh, { personId: w.p.k1, recht: "schulzahlen", von: w.p.ta, jetzt: iso(w.zeit.ms) })), "schueler");
  w.roh.prepare("UPDATE konto__person SET state = 'gesperrt' WHERE id = ?").run(w.p.l2);
  assert.equal(fehlerCode(() => vergibRecht(w.roh, { personId: w.p.l2, recht: "ansicht-admin", von: w.p.ta, jetzt: iso(w.zeit.ms) })), "keine-berechtigung");
  assert.equal(vergibRecht(w.roh, { personId: w.p.l1, recht: "ansicht-admin", von: w.p.ta, jetzt: iso(w.zeit.ms) }).vergeben, true);
  assert.equal(vergibRecht(w.roh, { personId: w.p.l1, recht: "ansicht-admin", von: w.p.ta, jetzt: iso(w.zeit.ms + 1) }).vergeben, false, "zweimal vergeben legt nichts doppelt an");
  assert.deepEqual(aktiveRechte(w.roh, w.p.l1), ["ansicht-admin"]);
  assert.equal(widerrufeRecht(w.roh, w.p.l1, "ansicht-admin", iso(w.zeit.ms + 2), w.p.l1), 1);
  assert.deepEqual(aktiveRechte(w.roh, w.p.l1), []);
  assert.equal(zeilen(w.roh, "SELECT art, fach FROM konto__audit WHERE art LIKE 'recht-%' ORDER BY id").map((z) => z.art).join(), "recht-vergeben,recht-widerrufen");
  // schlägt die Vorbedingung in vorCommit fehl, bleibt nichts zurück (Zweitbestätigung schließt ihre Freigabe darin)
  assert.throws(() => vergibRecht(w.roh, { personId: w.p.l3, recht: "schulzahlen", von: w.p.ta, jetzt: iso(w.zeit.ms), vorCommit: () => { throw new Error("Freigabe nicht mehr offen"); } }));
  assert.deepEqual(aktiveRechte(w.roh, w.p.l3), []);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Rechte-Matrix (ansicht-recht.ts)

const lies = async (r: Response) => ({ status: r.status, body: await r.json() as Record<string, unknown> });

test("Rechte-Matrix: Kind, Fachlehrkraft ohne Häkchen, beantragt, aktiv, abgelaufen, Admin, gesperrt, abgemeldet, zu alte Anmeldung", async () => {
  const w = welt();
  const nichts = async (cookie?: string, art = "klassen", q = "") => lies(await w.recht(art, cookie, q));
  // ohne Konto-Sitzung (nur ein Fach-Cookie hat keine Wirkung): 403 konto-anmeldung, nicht 401
  assert.deepEqual((await nichts(undefined)).body.code, "konto-anmeldung");
  assert.equal((await nichts(undefined)).status, 403);
  // Kind: nichts davon
  const kind = await w.sitzung(w.p.k1, "u-k1");
  assert.deepEqual(await nichts(kind), { status: 403, body: { error: "Dafür fehlt die Berechtigung.", code: "keine-berechtigung" } });
  // Fachlehrkraft ohne Häkchen
  const l1 = await w.sitzung(w.p.l1, "u-l1");
  assert.equal((await nichts(l1)).body.code, "keine-berechtigung");
  // Antrag offen: noch nichts
  const a = beantrageKlasse(w.roh, { personId: w.p.l1, gruppenKey: KL7B, jetzt: w.zeit.ms });
  assert.equal((await nichts(l1)).body.code, "keine-berechtigung", "beantragt gibt nichts frei");
  // aktiv: Klassenliste und die eigene Klasse, nicht die fremde Klasse (404 mit gleichem Text wie „nicht vorhanden“)
  bestaetigeKlasse(w.roh, a.id, { von: w.p.ta, istPlattformAdmin: true, modus: "an", jetzt: w.zeit.ms });
  const ok = await nichts(l1);
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.body.klassen, [KL7B]);
  assert.equal(ok.body.admin, false);
  assert.equal((await nichts(l1, "klasse", `?g=${KL7B}`)).status, 200);
  const fremd = await nichts(l1, "klasse", `?g=${KL7C}`);
  const nirgends = await nichts(l1, "klasse", "?g=uuid:gibt-es-nicht");
  assert.equal(fremd.status, 404);
  assert.deepEqual(fremd, nirgends, "fremde und nicht vorhandene Klasse sehen gleich aus (kein Orakel)");
  assert.equal(fremd.body.error, "Dazu gibt es nichts zu sehen.");
  assert.equal((await nichts(l1, "schule")).status, 404, "keine Schulübersicht");
  // Kind über den Klassenweg: Berechtigung mit Anker-Klassen, die Fächer entscheiden
  const imKlassenweg = await nichts(l1, "kind", `?p=${w.p.k1}`);
  assert.equal(imKlassenweg.status, 200);
  assert.deepEqual(imKlassenweg.body.ankerKlassen, [KL7B]);
  assert.equal(imKlassenweg.body.ohneAnker, false);
  assert.equal((await nichts(l1, "kind", "?p=gibt-es-nicht")).status, 404);
  // Lehrkraft-Rolle in nur einem Fach genügt (l1 ist auch in Physik Lehrkraft; l2 nur in Mathe): hier zählt die Zuordnung, nicht das anfragende Fach
  // abgelaufen (gueltig_bis vorbei)
  w.roh.prepare("UPDATE konto__klassenlehrkraft SET gueltig_bis = ? WHERE id = ?").run(iso(w.zeit.ms - TAG), a.id);
  assert.equal((await nichts(l1)).body.code, "keine-berechtigung", "abgelaufen: kein Recht mehr");
  w.roh.prepare("UPDATE konto__klassenlehrkraft SET gueltig_bis = ? WHERE id = ?").run(iso(w.zeit.ms + TAG), a.id);
  assert.equal((await nichts(l1)).status, 200);
  // claims_stand zu alt: konto-frisch (403, nicht 401), Rechte der Tabelle bleiben
  w.zeit.ms += 8 * TAG;
  w.roh.prepare("UPDATE konto__klassenlehrkraft SET gueltig_bis = ? WHERE id = ?").run(iso(w.zeit.ms + 100 * TAG), a.id);
  const alt = await nichts(l1);
  assert.deepEqual(alt, { status: 403, body: { error: "Bitte erneut anmelden.", code: "konto-frisch" } });
  // eine frische Anmeldung (claims_stand neu) öffnet wieder
  w.mathe.prepare("UPDATE users SET name = name WHERE id = 'l1'").run();
  w.roh.prepare("UPDATE konto__zuordnung SET claims_stand = ? WHERE fach = 'mathe' AND user_id = 'l1'").run(iso(w.zeit.ms));
  assert.equal((await nichts(l1)).status, 200);
  // abgemeldet (Marke nach der Anmeldung) und gesperrt: Konto-Sitzung ungültig
  w.roh.prepare("INSERT INTO konto__abmeldung (person_id, zeit) VALUES (?, ?)").run(w.p.l1, iso(w.zeit.ms + MIN));
  assert.equal((await nichts(l1)).body.code, "konto-anmeldung");
  const w2 = welt();
  const b = trageKlasseEin(w2.roh, { personId: w2.p.l1, gruppenKey: KL7B, von: w2.p.ta, jetzt: w2.zeit.ms });
  const l1b = await w2.sitzung(w2.p.l1, "u-l1");
  assert.equal((await lies(await w2.recht("klassen", l1b))).status, 200);
  w2.roh.prepare("UPDATE konto__person SET state = 'gesperrt' WHERE id = ?").run(w2.p.l1);
  assert.equal((await lies(await w2.recht("klassen", l1b))).body.code, "konto-anmeldung");
  assert.ok(b.id);
});

test("Rechte-Matrix: Plattform-Admin (Liste, fremde uuid, ohne Konto-Sitzung), Recht ansicht-admin, schulzahlen, Fach-Admin allein, Widerruf wirkt sofort", async () => {
  const w = welt();
  const frage = async (cookie: string | undefined, art = "klassen", q = "") => lies(await w.recht(art, cookie, q));
  const ta = await w.sitzung(w.p.ta, ADMIN_A);
  // Admin aus der Liste: alles, auch ohne Eintrag in der Klassenleitung, Kind ohne Anker-Runde, Schulübersicht
  const klassen = await frage(ta);
  assert.equal(klassen.status, 200);
  assert.equal(klassen.body.admin, true);
  assert.equal((await frage(ta, "klasse", `?g=${KL7C}`)).status, 200);
  assert.equal((await frage(ta, "schule")).status, 200);
  const kind = await frage(ta, "kind", `?p=${w.p.k2}`);
  assert.equal(kind.body.ohneAnker, true, "Admin braucht keine Anker-Runde");
  assert.equal((await frage(ta, "kind", "?p=gibt-es-nicht")).status, 404);
  // dieselbe Lehrkraft mit anderer uuid in der Sitzung (z. B. ein Verwaltungs-Anbieter): kein Admin
  const falsch = await w.sitzung(w.p.ta, "u-fremd");
  assert.equal((await frage(falsch)).body.code, "keine-berechtigung");
  // Fach-Admin allein (ein anderer Lehrkraft-Account, nicht in der Liste, ohne Recht)
  const l3 = await w.sitzung(w.p.l3, "u-l3");
  assert.equal((await frage(l3)).body.code, "keine-berechtigung");
  // Recht ansicht-admin ohne Neustart: wirkt bei der nächsten Anfrage, der Widerruf auch
  vergibRecht(w.roh, { personId: w.p.l3, recht: "ansicht-admin", von: w.p.ta, jetzt: iso(w.zeit.ms) });
  assert.equal((await frage(l3, "klasse", `?g=${KL7C}`)).status, 200);
  widerrufeRecht(w.roh, w.p.l3, "ansicht-admin", iso(w.zeit.ms + 1), w.p.l1);
  assert.equal((await frage(l3, "klasse", `?g=${KL7C}`)).body.code, "keine-berechtigung", "der Entzug wirkt bei der nächsten Anfrage");
  // schulzahlen: nur die Schulübersicht, nie eine Klasse
  vergibRecht(w.roh, { personId: w.p.l2, recht: "schulzahlen", von: w.p.ta, jetzt: iso(w.zeit.ms) });
  const l2 = await w.sitzung(w.p.l2, "u-l2");
  assert.equal((await frage(l2, "schule")).status, 200);
  assert.equal((await frage(l2, "schule")).body.admin, false);
  assert.equal((await frage(l2, "klasse", `?g=${KL7B}`)).status, 404);
  assert.equal((await frage(l2, "klassen")).status, 404);
  // Schulzahlen ohne frische Zuordnung: konto-frisch
  w.roh.prepare("UPDATE konto__zuordnung SET claims_stand = ? WHERE person_id = ?").run(iso(w.zeit.ms - 8 * TAG), w.p.l2);
  assert.equal((await frage(l2, "schule")).body.code, "konto-frisch");
  // Admin der Liste ohne frische Lehrkraft-Zuordnung
  w.roh.prepare("UPDATE konto__zuordnung SET claims_stand = ? WHERE person_id = ?").run(iso(w.zeit.ms - 8 * TAG), w.p.ta);
  assert.equal((await frage(ta)).body.code, "konto-frisch");
});

test("Rechte-Matrix: Schalter aus, Schicht aus und gestörte Datenbank sind fail-closed", async () => {
  const w = welt();
  trageKlasseEin(w.roh, { personId: w.p.l1, gruppenKey: KL7B, von: w.p.ta, jetzt: w.zeit.ms });
  const l1 = await w.sitzung(w.p.l1, "u-l1");
  assert.equal((await lies(await w.recht("klassen", l1))).status, 200);
  // Tabelle fehlt (Datenbank gestört): 503, nie ungeprüft durchgelassen
  w.roh.exec("ALTER TABLE konto__klassenlehrkraft RENAME TO konto__klassenlehrkraft_weg");
  const fehler = console.error;
  console.error = () => {};
  try {
    assert.equal((await lies(await w.recht("klassen", l1))).status, 503);
  } finally {
    console.error = fehler;
  }
  w.roh.exec("ALTER TABLE konto__klassenlehrkraft_weg RENAME TO konto__klassenlehrkraft");
  // ohne KONTO_UEBERSICHT: 404 (verhält sich wie vorher)
  const aus = welt({ ...ENV, KONTO_UEBERSICHT: "aus" });
  const ta = await aus.sitzung(aus.p.ta, ADMIN_A);
  const r = await lies(await aus.recht("klassen", ta));
  assert.equal(r.status, 404);
  assert.equal(r.body.code, "uebersicht-aus");
  assert.equal((await aus.kl("GET", "", { cookie: ta, user: "ta" })).status, 404);
  // Schicht aus (nur ein Fach in FAECHER): 404 konto-aus
  const eins = welt({ ...ENV, FAECHER: "mathe" });
  const c = await eins.sitzung(eins.p.ta, ADMIN_A).catch(() => null);
  assert.equal(c, null, "ohne Schicht gibt es keine Konto-Sitzung");
  assert.equal((await eins.kl("GET", "", { user: "ta" })).status, 404);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Routen

test("Routen Lehrkraft: Mein Konto, Antrag, Rücknahme; ohne Konto-Sitzung 403, Fremdes 404, nicht ankreuzbar 409, Antrag nur für eigene Klassen", async () => {
  const w = welt();
  const l1 = await w.sitzung(w.p.l1, "u-l1");
  // ohne Konto-Sitzung (nur Fach-Nutzer): 403 konto-anmeldung
  assert.equal((await lies(await w.kl("GET", "", { user: "l1" }))).body.code, "konto-anmeldung");
  // Kind: keine Berechtigung
  assert.equal((await w.kl("GET", "", { cookie: await w.sitzung(w.p.k1, "u-k1"), user: "k1" })).status, 403);
  const start = await lies(await w.kl("GET", "", { cookie: l1, user: "l1" }));
  assert.equal(start.status, 200);
  const klassen = start.body.klassen as { gruppenKey: string; status: string }[];
  assert.deepEqual(klassen.map((k) => k.gruppenKey).sort(), ["act:klasse11a", KL7B], "nur Klassengruppen, nicht der Kurs; Jahrgang 11 gehört dazu");
  assert.ok(klassen.every((k) => k.status === "frei"));
  assert.equal(start.body.bestaetigung, "an");
  // eine Klasse, in der die Lehrkraft nicht Mitglied ist (7c): 404, ebenso eine unbekannte
  assert.equal((await w.kl("POST", "/antrag", { cookie: l1, user: "l1", body: { gruppenKey: KL7C } })).status, 404);
  assert.equal((await w.kl("POST", "/antrag", { cookie: l1, user: "l1", body: { gruppenKey: "uuid:kurs" } })).status, 404, "ein Kurs ist keine Klassengruppe");
  assert.equal((await w.kl("POST", "/antrag", { cookie: l1, user: "l1", body: {} })).status, 400);
  const ok = await lies(await w.kl("POST", "/antrag", { cookie: l1, user: "l1", body: { gruppenKey: KL7B } }));
  assert.equal(ok.status, 200);
  assert.equal(zeilen(w.roh, "SELECT antragsteller_name, klasse_name, status FROM konto__klassenlehrkraft")[0].antragsteller_name, "Lena Lehrer");
  assert.equal((await lies(await w.kl("POST", "/antrag", { cookie: l1, user: "l1", body: { gruppenKey: KL7B } }))).body.code, "schon-beantragt");
  assert.equal(((await lies(await w.kl("GET", "", { cookie: l1, user: "l1" }))).body.klassen as { status: string }[]).find((k) => (k as unknown as { gruppenKey: string }).gruppenKey === KL7B)!.status, "beantragt");
  // Rücknahme: nur die eigene Zeile
  const id = zeilen(w.roh, "SELECT id FROM konto__klassenlehrkraft")[0].id as string;
  const l2 = await w.sitzung(w.p.l2, "u-l2");
  assert.equal((await w.kl("POST", `/${id}/beenden`, { cookie: l2, user: "l2" })).status, 404, "fremde Zeile sieht aus wie eine fehlende");
  assert.equal((await w.kl("POST", `/${id}/beenden`, { cookie: l1, user: "l1" })).status, 200);
  assert.equal(zeilen(w.roh, "SELECT status, antragsteller_name FROM konto__klassenlehrkraft")[0].antragsteller_name, null);
  // zu alte Anmeldung: konto-frisch
  w.zeit.ms += 8 * TAG;
  assert.equal((await lies(await w.kl("POST", "/antrag", { cookie: l1, user: "l1", body: { gruppenKey: KL7B } }))).body.code, "konto-frisch");
  // zweite-lehrkraft-Bestätigung: im Modus an 403
  assert.equal((await w.kl("POST", `/${id}/bestaetigen`, { cookie: l1, user: "l1" })).status, 403);
});

test("Routen Lehrkraft: Antrag nur über den Umgebungsanbieter; Anbieter aus der Verwaltung oder verknüpfte Identität liefert eine fremde Gruppen-UUID als 7b, bekommt keinen Antrag, konto__klasse bleibt unverändert", async () => {
  const w = welt();
  // zwei Lehrkräfte mit Zugang über einen Anbieter aus der Verwaltung: „sso:“-Kennung (lx) und verknüpfte Identität (ly); beide melden sich vorher normal an,
  // damit es Person und Konto-Sitzung gibt, erst danach bekommen sie die (fremden, echten) Gruppen
  const lx = w.login(w.mathe, "lx", { rolle: "teacher", uuid: "u-lx", name: "Xaver Fremd" });
  const ly = w.login(w.mathe, "ly", { rolle: "teacher", uuid: "u-ly", name: "Yvonne Fremd" });
  w.mathe.prepare("UPDATE users SET sub = 'sso:prov1:x' WHERE id = 'lx'").run();
  w.mathe.exec("CREATE TABLE IF NOT EXISTS user_identities (provider_id TEXT NOT NULL, sub TEXT NOT NULL, user_id TEXT NOT NULL, is_admin INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, last_login_at TEXT, PRIMARY KEY (provider_id, sub))");
  w.mathe.prepare("INSERT INTO user_identities (provider_id, sub, user_id, created_at) VALUES ('prov1', 'y', 'ly', ?)").run(iso(w.zeit.ms));
  for (const u of ["lx", "ly"]) w.mitglied(w.mathe, "c7b", u, "teacher");
  assert.equal(ueberUmgebungsanbieter(w.mathe, "lx"), false);
  assert.equal(ueberUmgebungsanbieter(w.mathe, "ly"), false);
  assert.equal(ueberUmgebungsanbieter(w.mathe, "l1"), true, "Gegenprobe: Zugang über den Umgebungsanbieter");
  const klassenVorher = JSON.stringify(zeilen(w.roh, "SELECT * FROM konto__klasse ORDER BY gruppen_key"));
  for (const [u, person] of [["lx", lx], ["ly", ly]] as const) {
    const cookie = await w.sitzung(person, `u-${u}`);
    const start = await lies(await w.kl("GET", "", { cookie, user: u }));
    assert.equal(start.status, 200, u);
    assert.deepEqual(start.body.klassen, [], `${u}: keine Klasse zur Auswahl`);
    // auch die echte Klasse 7b (Zeile in konto__klasse, andere Lehrkräfte sind dort Mitglied) lässt sich nicht beantragen: 404 wie bei einer unbekannten Klasse
    const r = await lies(await w.kl("POST", "/antrag", { cookie, user: u, body: { gruppenKey: KL7B } }));
    assert.equal(r.status, 404, u);
    assert.equal(r.body.code, "klasse-unbekannt", u);
    assert.equal((await w.kl("POST", "/antrag", { cookie, user: u, body: { gruppenKey: "act:klasse11a" } })).status, 404, u);
  }
  assert.equal(zeilen(w.roh, "SELECT * FROM konto__klassenlehrkraft").length, 0, "kein Antrag angelegt");
  assert.equal(JSON.stringify(zeilen(w.roh, "SELECT * FROM konto__klasse ORDER BY gruppen_key")), klassenVorher, "konto__klasse bleibt unverändert");
  // Gegenprobe: die Lehrkraft mit Zugang über den Umgebungsanbieter kann weiter beantragen
  const l1 = await w.sitzung(w.p.l1, "u-l1");
  assert.equal((await w.kl("POST", "/antrag", { cookie: l1, user: "l1", body: { gruppenKey: KL7B } })).status, 200);
});

test("Routen Plattform-Admin: Antrag bestätigen (frisch nötig), Namen sichtbar und danach weg, Liste einlesen, Direkteintrag, Widerruf", async () => {
  const w = welt();
  const l1 = await w.sitzung(w.p.l1, "u-l1");
  await w.kl("POST", "/antrag", { cookie: l1, user: "l1", body: { gruppenKey: KL7B } });
  const antragId = zeilen(w.roh, "SELECT id FROM konto__klassenlehrkraft")[0].id as string;
  // kein Plattform-Admin
  assert.equal((await w.kl("GET", "/plattform/klassenleitung", { cookie: l1, user: "l1" })).status, 403);
  // Admin mit alter Anmeldung (älter als 15 Minuten): lesen ja, ändern nein (konto-frisch)
  const alt = await w.sitzung(w.p.ta, ADMIN_A, w.zeit.ms - 20 * MIN);
  const uebersicht = await lies(await w.kl("GET", "/plattform/klassenleitung", { cookie: alt, user: "ta" }));
  assert.equal(uebersicht.status, 200);
  const antraege = uebersicht.body.antraege as { id: string; antragstellerName: string; klasseName: string; schluesselArt: string; belege: { fach: string; kinder: number; lehrkraefte: number }[] }[];
  assert.equal(antraege.length, 1);
  assert.equal(antraege[0].antragstellerName, "Lena Lehrer", "Antrag aus Fach B ist im Reiter von Fach A mit Namen lesbar");
  assert.equal(antraege[0].klasseName, "7b");
  assert.equal(antraege[0].schluesselArt, "uuid", "die Schlüsselart steht neben dem Klassennamen");
  assert.deepEqual(antraege[0].belege, [{ fach: "mathe", kinder: 1, lehrkraefte: 4, lehrkraftDabei: true }], "Belegzahlen, die die Lehrkraft nicht fälschen kann (nur Zähler, CSV-Kind zählt nicht); die Lehrkraft steht in Mathe selbst in der Klasse");
  assert.ok(!("personId" in (uebersicht.body.antraege as Record<string, unknown>[])[0]!), "die Konto-Person der Lehrkraft geht nicht an die Oberfläche");
  assert.equal((await lies(await w.kl("POST", `/plattform/antraege/${antragId}/bestaetigen`, { cookie: alt, user: "ta" }))).body.code, "konto-frisch");
  const ta = await w.sitzung(w.p.ta, ADMIN_A);
  assert.equal((await w.kl("POST", `/plattform/antraege/${antragId}/bestaetigen`, { cookie: ta, user: "ta" })).status, 200);
  const nachher = zeilen(w.roh, "SELECT status, antragsteller_name, klasse_name, bestaetigt_von FROM konto__klassenlehrkraft")[0];
  assert.deepEqual(nachher, { status: "aktiv", antragsteller_name: null, klasse_name: null, bestaetigt_von: w.p.ta });
  // Liste einlesen: nur Vorschläge, gespeichert wird nichts
  const vor = zahl(w.roh, "konto__klassenlehrkraft");
  const liste = await lies(await w.kl("POST", "/plattform/liste", { cookie: ta, user: "ta", body: { text: "7b; Lars Lehrer\n7c, Lilo Lehrer\n7b;Unbekannt Person\nKlasse 9z; Lena Lehrer\nKlasse7b;Lehrer, Lotte" } }));
  assert.equal(liste.status, 200);
  const zeilenL = liste.body.zeilen as { eindeutig: boolean; klasse: { gruppenKey: string } | null; lehrkraft: { personId: string } | null; hinweis: string | null }[];
  assert.equal(zeilenL.length, 5);
  assert.deepEqual(zeilenL.map((z) => z.eindeutig), [true, true, false, false, true]);
  assert.equal(zeilenL[0].lehrkraft!.personId, w.p.l2);
  assert.equal(zeilenL[2].hinweis, "Lehrkraft nicht gefunden");
  assert.equal(zeilenL[3].hinweis, "Klasse nicht bekannt (noch kein Login einer Lehrkraft)");
  assert.equal(zeilenL[4].lehrkraft!.personId, w.p.l3, "„Lehrer, Lotte“ und „Lotte Lehrer“ sind derselbe Name");
  assert.equal(zahl(w.roh, "konto__klassenlehrkraft"), vor, "die Liste speichert nichts");
  assert.equal((await w.kl("POST", "/plattform/liste", { cookie: ta, user: "ta", body: { text: "" } })).status, 400);
  // Direkteintrag mit quelle liste, danach Widerruf: wirkt sofort
  const eintrag = await lies(await w.kl("POST", "/plattform/eintragen", { cookie: ta, user: "ta", body: { person: w.p.l2, gruppenKey: KL7B, quelle: "liste" } }));
  assert.equal(eintrag.status, 200);
  assert.equal((await lies(await w.kl("POST", "/plattform/eintragen", { cookie: ta, user: "ta", body: { person: w.p.k1, gruppenKey: KL7B } }))).body.code, "schueler");
  const l2 = await w.sitzung(w.p.l2, "u-l2");
  assert.equal((await lies(await w.recht("klassen", l2))).status, 200);
  assert.equal((await w.kl("POST", `/plattform/eintraege/${eintrag.body.id}/widerrufen`, { cookie: ta, user: "ta" })).status, 200);
  assert.equal((await lies(await w.recht("klassen", l2))).body.code, "keine-berechtigung", "der Widerruf wirkt bei der nächsten Anfrage");
  // Nachweis: Audit der Entscheidungen ohne Namen
  assert.ok(zeilen(w.roh, "SELECT art FROM konto__audit WHERE art LIKE 'klassenlehrkraft-%'").length >= 3);
});

test("Routen: Einzelkind-Antrag nur für Kinder eigener Klassen und mit Konto, immer mit Bestätigung der Plattform-Admins", async () => {
  const w = welt();
  const l1 = await w.sitzung(w.p.l1, "u-l1");
  const antrag = (kindUserId: string, begruendung = "Kurs 11, ich bin Tutorin") => w.kl("POST", "/kind/antrag", { cookie: l1, user: "l1", body: { kindUserId, begruendung } });
  assert.equal((await antrag("k2")).status, 404, "k2 sitzt in 7c: nicht in einer eigenen Klasse (kein Existenz-Orakel)");
  assert.equal((await antrag("gibt-es-nicht")).status, 404);
  assert.equal((await antrag("l2")).status, 404, "kein Lehrkraft-Konto");
  assert.equal((await w.kl("POST", "/kind/antrag", { cookie: l1, user: "l1", body: { kindUserId: "k1" } })).status, 400, "ohne Grund geht es nicht");
  assert.equal((await antrag("k1")).status, 200);
  assert.equal((await lies(await antrag("k1"))).body.code, "schon-beantragt");
  const kindId = zeilen(w.roh, "SELECT id FROM konto__klassenlehrkraft_kind")[0].id as string;
  assert.equal(zeilen(w.roh, "SELECT kind_name FROM konto__klassenlehrkraft_kind")[0].kind_name, "Kim Kind");
  // nur Plattform-Admins bestätigen, auch im Modus zweite-lehrkraft
  assert.equal((await w.kl("POST", `/plattform/kinder/${kindId}/bestaetigen`, { cookie: l1, user: "l1" })).status, 403);
  const ta = await w.sitzung(w.p.ta, ADMIN_A);
  assert.equal((await w.kl("POST", `/plattform/kinder/${kindId}/bestaetigen`, { cookie: ta, user: "ta" })).status, 200);
  assert.equal(zeilen(w.roh, "SELECT status, kind_name FROM konto__klassenlehrkraft_kind")[0].status, "aktiv");
  assert.equal(zeilen(w.roh, "SELECT kind_name FROM konto__klassenlehrkraft_kind")[0].kind_name, null);
  // das Recht öffnet die Kind-Ansicht ohne Anker-Runde, aber nur dieses Kind
  const r = await lies(await w.recht("kind", l1, `?p=${w.p.k1}`));
  assert.equal(r.status, 200);
  assert.equal(r.body.ohneAnker, true);
  assert.equal((await lies(await w.recht("kind", l1, `?p=${w.p.k2}`))).status, 404);
  assert.equal((await lies(await w.recht("klassen", l1))).status, 404, "ein Einzelkind-Recht gibt keine Klassenübersicht");
  // Rücktritt der Lehrkraft
  assert.equal((await w.kl("POST", `/kind/${kindId}/beenden`, { cookie: l1, user: "l1" })).status, 200);
  assert.equal((await lies(await w.recht("kind", l1, `?p=${w.p.k1}`))).body.code, "keine-berechtigung");
});

test("Routen: zweite-lehrkraft-Modus (Kette) über die Routen; Plattform-Admins bestätigen weiter", async () => {
  const w = welt({ ...ENV, KLASSENLEHRKRAFT_BESTAETIGUNG: "zweite-lehrkraft" });
  trageKlasseEin(w.roh, { personId: w.p.l1, gruppenKey: KL7B, von: w.p.ta, jetzt: w.zeit.ms });
  const l1 = await w.sitzung(w.p.l1, "u-l1");
  const l2 = await w.sitzung(w.p.l2, "u-l2");
  const l3 = await w.sitzung(w.p.l3, "u-l3");
  assert.equal((await w.kl("POST", "/antrag", { cookie: l2, user: "l2", body: { gruppenKey: KL7B } })).status, 200);
  const id = zeilen(w.roh, "SELECT id FROM konto__klassenlehrkraft WHERE status = 'beantragt'")[0].id as string;
  const start = await lies(await w.kl("GET", "", { cookie: l1, user: "l1" }));
  assert.equal(start.body.bestaetigung, "zweite-lehrkraft");
  assert.deepEqual((start.body.zuBestaetigen as { id: string; antragstellerName: string }[]).map((z) => [z.id, z.antragstellerName]), [[id, "Lars Lehrer"]]);
  assert.equal((await w.kl("POST", `/${id}/bestaetigen`, { cookie: l3, user: "l3" })).status, 403, "eine unbestätigte Lehrkraft der Gruppe genügt nicht");
  assert.equal((await w.kl("POST", `/${id}/bestaetigen`, { cookie: l2, user: "l2" })).status, 409, "nicht sich selbst");
  assert.equal((await w.kl("POST", `/${id}/bestaetigen`, { cookie: l1, user: "l1" })).status, 200);
  assert.equal((await lies(await w.recht("klassen", l2))).status, 200);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Rechte vergeben über die Routen (mit Zweitbestätigung)

test("Recht ansicht-admin: mit zwei Plattform-Admins nur über die Zweitbestätigung, mit einem sofort und mit Audit; schulzahlen sofort; Übernahme der Fach-Admins", async () => {
  const w = welt();
  const ta = await w.sitzung(w.p.ta, ADMIN_A);
  const tb = await w.sitzung(w.p.tb, ADMIN_B);
  // Schüler bekommt es nicht, schon beim Anfragen (nicht erst beim Bestätigen)
  assert.equal((await lies(await w.kl("POST", "/plattform/rechte", { cookie: ta, user: "ta", body: { person: w.p.k1, recht: "ansicht-admin" } }))).body.code, "schueler");
  assert.equal((await w.kl("POST", "/plattform/rechte", { cookie: ta, user: "ta", body: { person: w.p.l3, recht: "nix" } })).status, 400);
  const angefragt = await lies(await w.kl("POST", "/plattform/rechte", { cookie: ta, user: "ta", body: { person: w.p.l3, recht: "ansicht-admin" } }));
  assert.equal(angefragt.status, 202);
  assert.deepEqual(aktiveRechte(w.roh, w.p.l3), [], "noch nichts: eine zweite Person muss bestätigen");
  const freigabeId = (angefragt.body.freigabe as { id: string }).id;
  const liste = await lies(await w.aufruf("GET", "/api/konto/admin/plattform/freigaben", { cookie: tb, user: "tb" }));
  assert.deepEqual((liste.body.freigaben as { art: string; personen: { rolle: string; person: string }[] }[]).map((f) => [f.art, f.personen]), [["recht-vergeben", [{ rolle: "person", person: w.p.l3 }]]]);
  assert.equal((await w.aufruf("POST", `/api/konto/admin/plattform/freigaben/${freigabeId}/bestaetigen`, { cookie: ta, user: "ta" })).status, 403, "wer anfragt, bestätigt nie selbst");
  assert.equal((await w.aufruf("POST", `/api/konto/admin/plattform/freigaben/${freigabeId}/bestaetigen`, { cookie: tb, user: "tb" })).status, 200);
  assert.deepEqual(aktiveRechte(w.roh, w.p.l3), ["ansicht-admin"]);
  assert.equal(zeilen(w.roh, "SELECT status FROM konto__freigabe")[0].status, "ausgefuehrt");
  const l3 = await w.sitzung(w.p.l3, "u-l3");
  assert.equal((await lies(await w.recht("klasse", l3, `?g=${KL7C}`))).status, 200);
  // Widerruf sofort, ohne zweite Person
  assert.equal((await w.kl("POST", "/plattform/rechte/widerrufen", { cookie: ta, user: "ta", body: { person: w.p.l3, recht: "ansicht-admin" } })).status, 200);
  assert.equal((await lies(await w.recht("klasse", l3, `?g=${KL7C}`))).body.code, "keine-berechtigung");
  assert.equal((await w.kl("POST", "/plattform/rechte/widerrufen", { cookie: ta, user: "ta", body: { person: w.p.l3, recht: "ansicht-admin" } })).status, 404);
  // schulzahlen: sofort, ohne zweite Person
  assert.equal((await lies(await w.kl("POST", "/plattform/rechte", { cookie: ta, user: "ta", body: { person: w.p.l2, recht: "schulzahlen" } }))).status, 200);
  assert.deepEqual(aktiveRechte(w.roh, w.p.l2), ["schulzahlen"]);
  // Einmal-Übernahme: nur Fach-Admins dieses Fachs (hier ta, tb, l1; ta und tb stehen schon in der Umgebungsliste)
  const uebersicht = await lies(await w.kl("GET", "/plattform/klassenleitung", { cookie: ta, user: "ta" }));
  assert.deepEqual((uebersicht.body.uebernahme as { personId: string }[]).map((u) => u.personId), [w.p.l1]);
  assert.equal((await w.kl("POST", "/plattform/rechte/uebernahme", { cookie: ta, user: "ta", body: { personen: [w.p.l5] } })).status, 404, "nur Admins dieses Fachs");
  const ueb = await lies(await w.kl("POST", "/plattform/rechte/uebernahme", { cookie: ta, user: "ta", body: { personen: [w.p.l1] } }));
  assert.deepEqual([ueb.body.angefragt, ueb.body.vergeben], [1, 0], "mit zwei Plattform-Admins wartet auch die Übernahme auf die zweite Person");
  // Einzelbetrieb: eine Person in der Liste, sofort mit Audit „Zweitbestätigung entfallen“
  const w1 = welt({ ...ENV, KONTO_ADMIN_UUIDS: ADMIN_A });
  const ta1 = await w1.sitzung(w1.p.ta, ADMIN_A);
  const ein = await lies(await w1.kl("POST", "/plattform/rechte", { cookie: ta1, user: "ta", body: { person: w1.p.l3, recht: "ansicht-admin" } }));
  assert.deepEqual([ein.status, ein.body.vergeben], [200, true]);
  assert.deepEqual(zeilen(w1.roh, "SELECT art FROM konto__audit WHERE art IN ('recht-vergeben', 'zweitbestaetigung-entfallen') ORDER BY id").map((z) => z.art), ["recht-vergeben", "zweitbestaetigung-entfallen"]);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Zugriff, Löschkette

test("Zugriffszähler: eine Zeile je (Lehrkraft, Art, Gegenstand, Tag) mit Zähler, Frist 180 Tage, Ausfall fail-open, Löschkette entfernt die Zeilen des Kindes", () => {
  const w = welt();
  protokolliereZugriff(w.roh, w.p.l1, "kind", `kind:${w.p.k2}`, w.zeit.ms);
  protokolliereZugriff(w.roh, w.p.l1, "kind", `kind:${w.p.k2}`, w.zeit.ms + MIN);
  protokolliereZugriff(w.roh, w.p.l1, "kind", `kind:${w.p.k2}`, w.zeit.ms + TAG);
  protokolliereZugriff(w.roh, w.p.l1, "klasse", `klasse:${KL7B}`, w.zeit.ms);
  assert.deepEqual(zeilen(w.roh, "SELECT art, tag, zaehler FROM konto__zugriff ORDER BY art, tag"), [
    { art: "kind", tag: "2026-12-10", zaehler: 2 }, { art: "kind", tag: "2026-12-11", zaehler: 1 }, { art: "klasse", tag: "2026-12-10", zaehler: 1 },
  ]);
  assert.equal(bereinigeZugriffe(w.roh, w.zeit.ms + 179 * TAG), 0);
  assert.equal(bereinigeZugriffe(w.roh, w.zeit.ms + 182 * TAG), 3, "nach 180 Tagen weg");
  // Ausfall: die Ansicht läuft weiter (false), ein Export müsste scheitern (protokolliereZugriff wirft)
  w.roh.exec("ALTER TABLE konto__zugriff RENAME TO konto__zugriff_weg");
  const fehler = console.error;
  console.error = () => {};
  try {
    assert.equal(protokolliereZugriffOffen(w.roh, w.p.l1, "kind", "kind:x", w.zeit.ms), false);
    assert.throws(() => protokolliereZugriff(w.roh, w.p.l1, "export", "schule", w.zeit.ms));
  } finally {
    console.error = fehler;
  }
  w.roh.exec("ALTER TABLE konto__zugriff_weg RENAME TO konto__zugriff");
  // Löschkette: Das Kind verschwindet mit seiner letzten Fach-Person, mit ihm das Einzelkind-Recht und alle Zähler, die es betreffen
  const a = beantrageEinzelkind(w.roh, { lehrkraftPersonId: w.p.l1, kindPersonId: w.p.k2, begruendung: "Tutorin", kindName: "Kai Kind", jetzt: w.zeit.ms });
  bestaetigeEinzelkind(w.roh, a.id, w.p.ta, w.zeit.ms);
  protokolliereZugriff(w.roh, w.p.l1, "kind", `kind:${w.p.k2}`, w.zeit.ms);
  protokolliereZugriff(w.roh, w.p.l1, "klasse", `klasse:${KL7B}`, w.zeit.ms);
  w.mathe.exec("BEGIN");
  const e = loescheKontoSpuren(w.roh, "mathe", "k2", { jetzt: iso(w.zeit.ms) });
  w.mathe.exec("COMMIT");
  assert.equal(e.personGeloescht, true);
  assert.equal(zahl(w.roh, "konto__klassenlehrkraft_kind"), 0, "die Einzelkind-Zeilen des Kindes sind weg");
  assert.deepEqual(zeilen(w.roh, "SELECT gegenstand FROM konto__zugriff"), [{ gegenstand: `klasse:${KL7B}` }], "nur der Zähler der Klasse bleibt (ohne Inhalte und Namen)");
  // eine Lehrkraft, die wegfällt, nimmt ihre Zeilen mit
  trageKlasseEin(w.roh, { personId: w.p.l2, gruppenKey: KL7B, von: w.p.ta, jetzt: w.zeit.ms });
  w.mathe.exec("BEGIN");
  loescheKontoSpuren(w.roh, "mathe", "l2", { jetzt: iso(w.zeit.ms) });
  w.mathe.exec("COMMIT");
  assert.equal(zeilen(w.roh, "SELECT id FROM konto__klassenlehrkraft WHERE person_id = ?", w.p.l2).length, 0);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Liste

test("namensSchluessel: Reihenfolge, Satzzeichen und Schreibweise egal; leseListe begrenzt die Zeilenzahl", () => {
  assert.equal(namensSchluessel("Müller, Anna"), namensSchluessel("anna  MÜLLER"));
  assert.notEqual(namensSchluessel("Anna Müller"), namensSchluessel("Anna Müller-Lüdenscheid"));
  const w = welt();
  const viele = Array.from({ length: 450 }, (_, i) => `7b; Person ${i}`).join("\n");
  const r = leseListe(w.roh, viele);
  assert.equal(r.zeilen.length, 400);
  assert.equal(r.gesamt, 450);
  assert.equal(r.abgeschnitten, true);
  assert.equal(r.zeilen[0].hinweis, "Lehrkraft nicht gefunden");
});

test("Belege je Fach: steht die Lehrkraft des Antrags dort selbst in der Klasse? Ohne Person wie bisher nur Zähler", () => {
  const w = welt();
  assert.deepEqual(belegeZurKlasse(w.roh, KL7B), [{ fach: "mathe", kinder: 1, lehrkraefte: 4 }]);
  assert.deepEqual(belegeZurKlasse(w.roh, KL7B, w.p.l1), [{ fach: "mathe", kinder: 1, lehrkraefte: 4, lehrkraftDabei: true }]);
  assert.deepEqual(belegeZurKlasse(w.roh, KL7B, w.p.l5), [{ fach: "mathe", kinder: 1, lehrkraefte: 4, lehrkraftDabei: false }], "l5 ist Lehrkraft der 7c, nicht der 7b");
  // eine Mitgliedschaft per CSV zählt nicht als „dabei“ (nur Quelle IServ)
  w.mitglied(w.mathe, "c7b", "l5", "teacher", "csv");
  assert.equal(belegeZurKlasse(w.roh, KL7B, w.p.l5)[0]!.lehrkraftDabei, false);
});

test("Offener Antrag: nur eigene, offene und höchstens 30 Tage alte Anträge (Klasse oder Einzelkind); „Alle Fächer“ zeigt ihn ohne Recht als Hinweis", async () => {
  const w = welt();
  const { offenerAntragDerSitzung } = await import("../konto/ansicht-recht.ts");
  w.app.get("/antrag-offen", (c) => c.json({ offen: offenerAntragDerSitzung(w.mathe, c, { secure: false, env: ENV, jetzt: w.zeit.ms }) }));
  const offen = async (cookie: string) => (await (await w.aufruf("GET", "/antrag-offen", { cookie })).json()).offen as boolean;
  const l1 = await w.sitzung(w.p.l1, "u-l1");
  const l2 = await w.sitzung(w.p.l2, "u-l2");
  assert.equal(hatOffenenAntrag(w.roh, w.p.l1, w.zeit.ms), false);
  assert.equal(await offen(l1), false);
  assert.equal((await w.kl("POST", "/antrag", { cookie: l1, user: "l1", body: { gruppenKey: KL7B } })).status, 200);
  assert.equal(hatOffenenAntrag(w.roh, w.p.l1, w.zeit.ms), true);
  assert.equal(hatOffenenAntrag(w.roh, w.p.l2, w.zeit.ms), false, "nur die eigenen Anträge");
  assert.equal(await offen(l1), true);
  assert.equal(await offen(l2), false);
  assert.equal(hatOffenenAntrag(w.roh, w.p.l1, w.zeit.ms + 31 * TAG), false, "nach der Frist von 30 Tagen nicht mehr offen");
  // ohne Übersicht (Schalter aus) nie
  assert.equal(offenerAntragDerSitzung(w.mathe, { req: { header: () => undefined } } as never, { secure: false, env: { ...ENV, KONTO_UEBERSICHT: "aus" }, jetzt: w.zeit.ms }), false);
});
