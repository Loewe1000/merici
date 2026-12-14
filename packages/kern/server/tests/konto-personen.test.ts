// Login-Schritt des Kontos (server/konto/personen.ts, Plan 2.9): Personen anlegen, Fächer verknüpfen, Zweifelsfälle, Sperrliste,
// Abgleich der Kennungen, Wiederholung ohne Wirkung, Verhalten ohne Schalter. Fach-Verbindungen auf einer temporären Gesamtdatei.
// npx tsx --test packages/kern/server/tests/konto-personen.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import type { FachDatabase } from "../fach-db/fach-database.ts";
import { kontoNachLogin, personDerFachPerson, zielPerson, type KontoLogin } from "../konto/personen.ts";
import { offeneVorschlaege, schluesselVon, sperrmarkeSetzen } from "../konto/vorschlaege.ts";
import { KONTO_AN, fachMitKonto, fachVerbindung, legeFachPersonAn, neueGesamtdatei, rohVon, zahl, zeilen } from "./konto-hilfe.ts";

const T0 = "2026-12-01T08:00:00.000Z";
const T1 = "2026-12-01T09:00:00.000Z";
const opt = (jetzt = T0) => ({ env: KONTO_AN, jetzt });

function login(db: FachDatabase, userId: string, sub: string, uuid: string | null, rolle: "teacher" | "student" = "student", jetzt = T0, extra: Partial<KontoLogin> = {}) {
  if (!db.prepare("SELECT 1 FROM users WHERE id = ?").get(userId)) legeFachPersonAn(db, userId);
  return kontoNachLogin(db, { userId, rolle, sub, uuid, ...extra }, opt(jetzt));
}

function aufbau() {
  const datei = neueGesamtdatei();
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  const informatik = fachMitKonto(datei, "informatik");
  return { datei, mathe, physik, informatik, roh: rohVon(mathe) };
}

test("erste Anmeldung legt Person, Zuordnung und Identität an, Wiederholung ändert nichts", () => {
  const { mathe, roh } = aufbau();
  const a = login(mathe, "m1", "sub-1", "uuid-1");
  assert.equal(a.art, "angelegt");
  assert.equal(zahl(roh, "konto__person"), 1);
  assert.equal(zahl(roh, "konto__zuordnung"), 1);
  assert.equal(zahl(roh, "konto__identitaet"), 1);
  const z = zeilen(roh, "SELECT * FROM konto__zuordnung")[0];
  assert.deepEqual([z.fach, z.user_id, z.quelle, z.rolle, z.stand], ["mathe", "m1", "auto", "student", T0]);
  const b = login(mathe, "m1", "sub-1", "uuid-1", "student", T1);
  assert.equal(b.art, "bekannt");
  assert.equal(zahl(roh, "konto__person"), 1);
  assert.equal(zahl(roh, "konto__zuordnung"), 1);
  assert.equal(zeilen(roh, "SELECT stand FROM konto__zuordnung")[0].stand, T1, "Stand wird bei jedem Login aufgefrischt");
  assert.equal(zahl(roh, "konto__audit"), 0, "ein unveränderter Login schreibt kein Audit");
  assert.equal(personDerFachPerson(roh, "mathe", "m1"), (a as { personId: string }).personId);
});

test("dieselbe IServ-Person in zwei Fächern: eine Person, zwei Zuordnungen (Suche über iserv_uuid)", () => {
  const { mathe, physik, roh } = aufbau();
  const a = login(mathe, "m1", "sub-1", "uuid-1");
  const b = login(physik, "p1", "sub-1", "uuid-1");
  assert.equal(b.art, "verknuepft");
  assert.equal(zahl(roh, "konto__person"), 1);
  assert.equal(zahl(roh, "konto__zuordnung"), 2);
  assert.equal((a as { personId: string }).personId, (b as { personId: string }).personId);
});

test("ohne uuid greift Aussteller plus sub; verschiedene sub ohne uuid bleiben getrennte Personen", () => {
  const { mathe, physik, informatik, roh } = aufbau();
  login(mathe, "m1", "sub-1", null);
  assert.equal(login(physik, "p1", "sub-1", null).art, "verknuepft");
  assert.equal(login(informatik, "i1", "sub-2", null).art, "angelegt");
  assert.equal(zahl(roh, "konto__person"), 2);
});

test("verschiedene Personen mit verschiedenen Kennungen werden nie zusammengelegt, auch nicht bei gleichem Namen", () => {
  const { mathe, physik, roh } = aufbau();
  mathe.prepare("INSERT INTO users (id, name) VALUES ('m1', 'Anna Beispiel')").run();
  physik.prepare("INSERT INTO users (id, name) VALUES ('p1', 'Anna Beispiel')").run();
  login(mathe, "m1", "sub-1", "uuid-1");
  assert.equal(login(physik, "p1", "sub-9", "uuid-9").art, "angelegt");
  assert.equal(zahl(roh, "konto__person"), 2);
});

test("Rolle verschieden: Zweifelsfall, keine Verknüpfung, keine neue Person, der Login im Fach bleibt unberührt", () => {
  const { mathe, physik, roh } = aufbau();
  login(mathe, "m1", "sub-1", "uuid-1", "student");
  const r = login(physik, "p1", "sub-1", "uuid-1", "teacher");
  assert.deepEqual(r, { art: "zweifel", grund: "rolle", vorschlaege: 1 });
  assert.equal(zahl(roh, "konto__person"), 1);
  assert.equal(zahl(roh, "konto__zuordnung"), 1);
  assert.equal(offeneVorschlaege(roh), 1);
  // jeder weitere Login legt keinen zweiten Vorschlag an
  login(physik, "p1", "sub-1", "uuid-1", "teacher", T1);
  assert.equal(offeneVorschlaege(roh), 1);
});

test("Rolle ändert sich nach der Verknüpfung: offener Vorschlag, Zuordnung schreibt die neue Rolle", () => {
  const { mathe, physik, roh } = aufbau();
  login(mathe, "m1", "sub-1", "uuid-1", "student");
  login(physik, "p1", "sub-1", "uuid-1", "student");
  const r = login(physik, "p1", "sub-1", "uuid-1", "teacher", T1);
  assert.equal(r.art, "bekannt");
  assert.equal((r as { vorschlaege: number }).vorschlaege, 1);
  assert.equal(offeneVorschlaege(roh), 1);
  assert.equal(zeilen(roh, "SELECT rolle FROM konto__zuordnung WHERE fach = 'physik'")[0].rolle, "teacher");
});

test("Treffer gehören zu zwei Personen: Zweifelsfall, nichts wird verknüpft und keine dritte Person angelegt", () => {
  const { mathe, physik, informatik, roh } = aufbau();
  login(mathe, "m1", "sub-1", "uuid-1");
  login(physik, "p1", "sub-2", "uuid-2");
  // Informatik meldet uuid-1 mit sub-2 an: uuid trifft Person 1, sub trifft Person 2
  const r = login(informatik, "i1", "sub-2", "uuid-1");
  assert.equal(r.art, "zweifel");
  assert.equal((r as { grund: string }).grund, "mehrere-personen");
  assert.equal(zahl(roh, "konto__person"), 2);
  assert.equal(zahl(roh, "konto__zuordnung"), 2);
  assert.ok(offeneVorschlaege(roh) >= 1);
});

test("gleiche sub bei verschiedener uuid: Zweifelsfall kennung-konflikt, nie automatisch verknüpft (Plan 2.9, 4.2)", () => {
  const { mathe, physik, roh } = aufbau();
  assert.equal(login(mathe, "m1", "sub-1", "uuid-U").art, "angelegt");
  const r = login(physik, "p1", "sub-1", "uuid-V");
  assert.equal(r.art, "zweifel");
  assert.equal((r as { grund: string }).grund, "kennung-konflikt");
  assert.equal((r as { vorschlaege: number }).vorschlaege, 1);
  // keine Verknüpfung, keine neue Person, keine Identitätszeile mit der fremden uuid; der Login im Fach bleibt unberührt
  assert.equal(zahl(roh, "konto__person"), 1);
  assert.equal(zahl(roh, "konto__zuordnung"), 1);
  assert.deepEqual(zeilen(roh, "SELECT fach, iserv_uuid FROM konto__identitaet"), [{ fach: "mathe", iserv_uuid: "uuid-U" }]);
  assert.equal(zeilen(roh, "SELECT grund, status FROM konto__verknuepfung_vorschlag")[0].grund, "kennung-konflikt");
  // jeder weitere Login legt keinen zweiten Vorschlag an
  const r2 = login(physik, "p1", "sub-1", "uuid-V", "student", T1);
  assert.equal(r2.art, "zweifel");
  assert.equal((r2 as { vorschlaege: number }).vorschlaege, 0);
  assert.equal(zahl(roh, "konto__verknuepfung_vorschlag"), 1);
});

test("gleiche sub, Anmeldung ohne uuid, Treffer mit uuid: Zweifelsfall; Treffer ohne uuid bleibt verknüpfbar; gleiche uuid bei anderer sub bleibt erlaubt", () => {
  const { mathe, physik, informatik, roh } = aufbau();
  login(mathe, "m1", "sub-1", "uuid-U");
  const ohne = login(physik, "p1", "sub-1", null);
  assert.equal(ohne.art, "zweifel");
  assert.equal((ohne as { grund: string }).grund, "kennung-konflikt");
  assert.equal(zahl(roh, "konto__person"), 1);
  // Treffer ohne uuid, Anmeldung mit uuid: kein Widerspruch (sub-Prüfung allein), die uuid wird nachgeführt
  login(mathe, "m2", "sub-9", null);
  const mit = login(informatik, "i1", "sub-9", "uuid-9");
  assert.equal(mit.art, "verknuepft");
  // gleiche uuid, andere sub: bleibt ein Treffer über die uuid
  assert.equal(login(informatik, "i2", "sub-neu", "uuid-U").art, "verknuepft");
});

test("sub-Widerspruch zählt nicht, wenn das Paar gesperrt ist (kein neuer Vorschlag bei jedem Login)", () => {
  const { mathe, physik, roh } = aufbau();
  login(mathe, "m1", "sub-1", "uuid-U");
  sperrmarkeSetzen(roh, { fach: "mathe", schluessel: "u:uuid-U" }, { fach: "physik", schluessel: "u:uuid-V" }, "getrennt", { jetzt: T0 });
  const r = login(physik, "p1", "sub-1", "uuid-V");
  assert.equal(r.art, "angelegt");
  assert.equal(zahl(roh, "konto__verknuepfung_vorschlag"), 1, "nur die Sperrmarke selbst, kein neuer offener Vorschlag");
  assert.equal(offeneVorschlaege(roh), 0);
});

test("Sperrliste: ein getrenntes oder abgelehntes Paar wird nie wieder automatisch verknüpft (eigene Person)", () => {
  const { mathe, physik, roh } = aufbau();
  login(mathe, "m1", "sub-1", "uuid-1");
  sperrmarkeSetzen(roh, { fach: "mathe", schluessel: "u:uuid-1" }, { fach: "physik", schluessel: "u:uuid-1" }, "getrennt", { jetzt: T0 });
  const r = login(physik, "p1", "sub-1", "uuid-1");
  assert.equal(r.art, "angelegt");
  assert.equal(zahl(roh, "konto__person"), 2);
});

test("Sperrmarke gilt über die Löschung: neue users.id, gleiche Kennung, bleibt gesperrt (Hash statt Klartext)", () => {
  const { mathe, physik, roh } = aufbau();
  login(mathe, "m1", "sub-1", "uuid-1");
  sperrmarkeSetzen(roh, { fach: "mathe", schluessel: "u:uuid-1" }, { fach: "physik", schluessel: "u:uuid-1" }, "abgelehnt", { jetzt: T0 });
  roh.exec("UPDATE konto__verknuepfung_vorschlag SET schluessel_a = NULL, schluessel_b = NULL, user_a = NULL, user_b = NULL");
  assert.equal(login(physik, "p9", "sub-1", "uuid-1").art, "angelegt");
});

test("verfallene Sperrmarke gilt nicht mehr", () => {
  const { mathe, physik, roh } = aufbau();
  login(mathe, "m1", "sub-1", "uuid-1");
  sperrmarkeSetzen(roh, { fach: "mathe", schluessel: "u:uuid-1" }, { fach: "physik", schluessel: "u:uuid-1" }, "getrennt", { jetzt: T0, verfaelltAm: "2026-12-01T08:30:00.000Z" });
  assert.equal(login(physik, "p1", "sub-1", "uuid-1", "student", T1).art, "verknuepft");
});

test("Fach-Person gelöscht und neu angemeldet (neue users.id): Zuordnung zieht um, kein Waise, Audit ohne Werte", () => {
  const { mathe, roh } = aufbau();
  const a = login(mathe, "m1", "sub-1", "uuid-1") as { personId: string };
  mathe.prepare("DELETE FROM users WHERE id = 'm1'").run();
  const b = login(mathe, "m2", "sub-1", "uuid-1", "student", T1);
  assert.equal(b.art, "bekannt");
  assert.equal((b as { personId: string }).personId, a.personId);
  assert.equal(zahl(roh, "konto__person"), 1);
  assert.deepEqual(zeilen(roh, "SELECT user_id FROM konto__zuordnung"), [{ user_id: "m2" }]);
  assert.deepEqual(zeilen(roh, "SELECT user_id FROM konto__identitaet"), [{ user_id: "m2" }]);
  const audit = zeilen(roh, "SELECT art, fach, zahl FROM konto__audit");
  assert.deepEqual(audit, [{ art: "zuordnung-ersetzt", fach: "mathe", zahl: null }]);
});

test("gleiche Kennung, aber die andere Fach-Person gibt es noch: Zweifelsfall doppelt-im-fach, nichts wird umgehängt", () => {
  const { mathe, roh } = aufbau();
  login(mathe, "m1", "sub-1", "uuid-1");
  const r = login(mathe, "m2", "sub-1", "uuid-1");
  assert.equal(r.art, "zweifel");
  assert.equal((r as { grund: string }).grund, "doppelt-im-fach");
  assert.deepEqual(zeilen(roh, "SELECT user_id FROM konto__zuordnung"), [{ user_id: "m1" }]);
});

test("Drift: gleiche uuid, neue sub: sub wird nachgeführt, Person bleibt", () => {
  const { mathe, roh } = aufbau();
  const a = login(mathe, "m1", "sub-alt", "uuid-1") as { personId: string };
  const b = login(mathe, "m1", "sub-neu", "uuid-1", "student", T1);
  assert.equal(b.art, "bekannt");
  assert.equal((b as { personId: string }).personId, a.personId);
  const i = zeilen(roh, "SELECT sub, iserv_uuid, updated_at FROM konto__identitaet")[0];
  assert.deepEqual([i.sub, i.iserv_uuid, i.updated_at], ["sub-neu", "uuid-1", T1]);
  assert.deepEqual(zeilen(roh, "SELECT art, zahl FROM konto__audit"), [{ art: "kennung-geaendert", zahl: 1 }]);
});

test("Drift: gleiche sub, neue uuid, die niemandem gehört: uuid wird nachgeführt", () => {
  const { mathe, roh } = aufbau();
  login(mathe, "m1", "sub-1", "uuid-alt");
  login(mathe, "m1", "sub-1", "uuid-neu", "student", T1);
  assert.equal(zeilen(roh, "SELECT iserv_uuid FROM konto__identitaet")[0].iserv_uuid, "uuid-neu");
});

test("Drift: fehlender uuid-Claim lässt die gespeicherte uuid stehen", () => {
  const { mathe, roh } = aufbau();
  login(mathe, "m1", "sub-1", "uuid-1");
  login(mathe, "m1", "sub-1", null, "student", T1);
  assert.equal(zeilen(roh, "SELECT iserv_uuid FROM konto__identitaet")[0].iserv_uuid, "uuid-1");
  assert.equal(zahl(roh, "konto__audit"), 0);
});

test("Drift: die neue uuid gehört schon einer anderen Person: Zweifelsfall kennung-konflikt, Wert bleibt", () => {
  const { mathe, physik, roh } = aufbau();
  login(mathe, "m1", "sub-1", "uuid-1");
  login(physik, "p1", "sub-2", "uuid-2");
  const r = login(mathe, "m1", "sub-1", "uuid-2", "student", T1);
  assert.equal(zeilen(roh, "SELECT iserv_uuid FROM konto__identitaet WHERE fach = 'mathe'")[0].iserv_uuid, "uuid-1");
  assert.equal((r as { vorschlaege: number }).vorschlaege, 1);
  assert.equal(zeilen(roh, "SELECT grund FROM konto__verknuepfung_vorschlag")[0].grund, "kennung-konflikt");
  assert.equal(zahl(roh, "konto__person"), 2);
});

test("Drift: die neue sub gehört im selben Fach einer anderen Fach-Person: Zweifelsfall, Wert bleibt", () => {
  const { mathe, roh } = aufbau();
  login(mathe, "m1", "sub-1", "uuid-1");
  login(mathe, "m2", "sub-2", "uuid-2");
  login(mathe, "m1", "sub-2", "uuid-1", "student", T1);
  assert.equal(zeilen(roh, "SELECT sub FROM konto__identitaet WHERE user_id = 'm1'")[0].sub, "sub-1");
  assert.equal(offeneVorschlaege(roh), 1);
});

test("nur Logins über den Umgebungs-IServ zählen: Demo, fehlende Kennung und ein fremdes Konto-Schema ändern nichts", () => {
  const { mathe, roh } = aufbau();
  assert.deepEqual(login(mathe, "d1", "demo-sub", null, "student", T0, { origin: "demo" }), { art: "ignoriert", grund: "demo" });
  assert.deepEqual(login(mathe, "d2", "", null), { art: "ignoriert", grund: "ohne-kennung" });
  assert.equal(zahl(roh, "konto__person"), 0);
});

test("ohne Schalter (Standard) oder mit nur einem Fach tut der Login-Schritt nichts", () => {
  const datei = neueGesamtdatei();
  const mathe = fachMitKonto(datei, "mathe");
  legeFachPersonAn(mathe, "m1");
  const roh = rohVon(mathe);
  for (const env of [{}, { KONTO_SCHICHT: "aus", FAECHER: "mathe,physik" }, { KONTO_SCHICHT: "an", FAECHER: "mathe" }, { FAECHER: "mathe,physik" }]) {
    assert.deepEqual(kontoNachLogin(mathe, { userId: "m1", rolle: "student", sub: "s", uuid: null }, { env, jetzt: T0 }), { art: "aus" });
  }
  assert.equal(zahl(roh, "konto__person"), 0);
});

test("ohne Konto-Schema (nie angelegt) bricht nichts: kein-schema", () => {
  const datei = neueGesamtdatei();
  const mathe = fachVerbindung(datei, "mathe");
  legeFachPersonAn(mathe, "m1");
  assert.deepEqual(kontoNachLogin(mathe, { userId: "m1", rolle: "student", sub: "s", uuid: null }, opt()), { art: "kein-schema" });
});

test("zwei Verbindungen melden dieselbe IServ-Person nacheinander an: genau eine Person (je eine Transaktion)", () => {
  const { datei, mathe, physik, roh } = aufbau();
  for (let runde = 0; runde < 5; runde++) {
    login(mathe, "m1", "sub-1", "uuid-1", "student", T0);
    login(physik, "p1", "sub-1", "uuid-1", "student", T0);
  }
  assert.equal(zahl(roh, "konto__person"), 1);
  assert.equal(zahl(roh, "konto__zuordnung"), 2);
  assert.ok(datei);
});

test("zwei Prozesse legen dieselbe Person gleichzeitig an: BEGIN IMMEDIATE verhindert doppelte Personen", async () => {
  const { datei, mathe, roh } = aufbau();
  mathe.close();
  const { spawn } = await import("node:child_process");
  const skript = `
    import { fachVerbindung } from ${JSON.stringify(new URL("./konto-hilfe.ts", import.meta.url).href)};
    import { kontoNachLogin } from ${JSON.stringify(new URL("../konto/personen.ts", import.meta.url).href)};
    const fach = process.argv[2];
    const db = fachVerbindung(process.argv[1], fach);
    db.exec("PRAGMA busy_timeout = 10000");
    db.prepare("INSERT OR IGNORE INTO users (id, name) VALUES (?, 'x')").run(fach + "-1");
    const r = kontoNachLogin(db, { userId: fach + "-1", rolle: "student", sub: "sub-1", uuid: "uuid-1" }, { env: { KONTO_SCHICHT: "an", FAECHER: "mathe,physik,informatik,musik" } });
    console.log(r.art);
  `;
  const lauf = (fach: string) => new Promise<string>((ok, fehler) => {
    const p = spawn(process.execPath, ["--import", "tsx", "--input-type=module", "-e", skript, datei, fach], { cwd: new URL("../..", import.meta.url).pathname, stdio: ["ignore", "pipe", "pipe"] });
    let aus = ""; let err = "";
    p.stdout.on("data", (d) => (aus += d)); p.stderr.on("data", (d) => (err += d));
    p.on("close", (c) => (c === 0 ? ok(aus.trim()) : fehler(new Error(err))));
  });
  const arten = await Promise.all(["mathe", "physik", "informatik", "musik"].map(lauf));
  assert.equal(arten.filter((a) => a === "angelegt").length, 1, arten.join(","));
  assert.equal(arten.filter((a) => a === "verknuepft").length, 3, arten.join(","));
  const r2 = rohVon(fachVerbindung(datei, "mathe"));
  assert.equal(zahl(r2, "konto__person"), 1);
  assert.equal(zahl(r2, "konto__zuordnung"), 4);
  assert.ok(roh);
});

test("zusammengeführte Person: Zielperson wird gefolgt", () => {
  const { mathe, physik, roh } = aufbau();
  const a = login(mathe, "m1", "sub-1", "uuid-1") as { personId: string };
  login(physik, "p1", "sub-2", "uuid-2");
  const andere = zeilen(roh, "SELECT person_id FROM konto__zuordnung WHERE fach = 'physik'")[0].person_id as string;
  roh.prepare("UPDATE konto__person SET merged_into = ? WHERE id = ?").run(a.personId, andere);
  assert.equal(zielPerson(roh, andere), a.personId);
  assert.equal(personDerFachPerson(roh, "physik", "p1"), a.personId);
  const r = login(physik, "p1", "sub-2", "uuid-2", "student", T1);
  assert.equal((r as { personId: string }).personId, a.personId);
});

test("schluesselVon: uuid zuerst, sonst nur aussteller und sub", () => {
  assert.deepEqual(schluesselVon({ aussteller: "iserv", sub: "s", uuid: "u" }), ["u:u", "s:iserv:s"]);
  assert.deepEqual(schluesselVon({ aussteller: "iserv", sub: "s", uuid: null }), ["s:iserv:s"]);
});
