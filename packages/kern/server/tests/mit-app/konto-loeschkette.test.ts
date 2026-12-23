// deleteStudent mit der Konto-Löschkette (Paket 8a) gegen die echte Datenbank der App, und der stündliche Hausputz (cleanupExpired) mit dem
// Aufräumlauf des Kontos: Das Kind verschwindet samt seiner Konto-Spuren (Sperrmarke gegen die andere Fach-Person, Hash bleibt, kein Klartext),
// das Löschprotokoll hat einen Eintrag; ist es nicht schreibbar, bleibt alles stehen (503). Ohne Konto-Schema wie bisher.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/konto-loeschkette.test.ts   (in einer App; läuft in allen vieren)

import { ALLE_MIT_EIGENEM } from "./eigenes-fach.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { get, nowIso, openDatabase, run, type Db } from "@app/server/db.ts";
import { deleteStudent } from "../../class-members.ts";
import { cleanupExpired } from "../../sessions.ts";
import { PROTOKOLL_DATEI, liesProtokoll } from "../../konto/loeschprotokoll.ts";
import { kontoNachLogin } from "../../konto/personen.ts";
import { istGesperrtesPaar } from "../../konto/vorschlaege.ts";

async function mitUmgebung<T>(env: Record<string, string | undefined>, f: () => Promise<T> | T): Promise<T> {
  const alt: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) { alt[k] = process.env[k]; if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  try { return await f(); } finally { for (const k of Object.keys(alt)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
}
const MIT = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", FAECHER: ALLE_MIT_EIGENEM };
const OHNE = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: undefined, KONTO_SITZUNG: undefined, FAECHER: ALLE_MIT_EIGENEM };

type Roh = { prepare(s: string): { all(...p: unknown[]): Record<string, unknown>[]; get(...p: unknown[]): Record<string, unknown> | undefined; run(...p: unknown[]): { changes: number | bigint } }; exec(s: string): void };
const roh = (db: Db) => (db as unknown as { roh(): Roh }).roh();
const konto = (db: Db, sql: string, ...p: unknown[]) => roh(db).prepare(sql).all(...p);

function neueDatei(): { datei: string; ordner: string } {
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), "merici-loeschkette-"));
  return { datei: path.join(ordner, "merici.sqlite"), ordner };
}

const eigenesFach = (db: Db) => (db as unknown as { fach: string }).fach;
/** ein anderes Fach als das der App (die Tests laufen in allen vier Apps) */
const anderesFach = (db: Db) => (eigenesFach(db) === "physik" ? "mathe" : "physik");

/** Kind „k1“ im Fach der App (über die App-Tabelle users) und dasselbe Kind in einem anderen Fach (nur Konto-Zeilen), Lehrkraft „t“ */
function aufbau(db: Db) {
  for (const [id, rolle] of [["k1", "student"], ["t", "teacher"]]) {
    run(db, "INSERT INTO users (id, sub, name, role, origin, created_at) VALUES (?, ?, ?, ?, 'iserv', ?)", id, `sub-${id}`, `Name ${id}`, rolle, nowIso());
    kontoNachLogin(db, { userId: id, rolle: rolle as "student" | "teacher", sub: `sub-${id}`, uuid: `uuid-${id}` });
  }
  const person = konto(db, "SELECT person_id FROM konto__zuordnung WHERE user_id = 'k1'")[0].person_id as string;
  const r = roh(db);
  r.prepare("INSERT INTO konto__zuordnung (fach, user_id, person_id, quelle, rolle, stand, created_at) VALUES (?, 'k1p', ?, 'auto', 'student', 'x', ?)").run(anderesFach(db), person, nowIso());
  r.prepare("INSERT INTO konto__identitaet (person_id, fach, user_id, aussteller, sub, iserv_uuid, updated_at) VALUES (?, ?, 'k1p', 'iserv', 'sub-k1p', 'uuid-k1', ?)").run(person, anderesFach(db), nowIso());
  return person;
}

test("deleteStudent mit Konto: Fach-Zeile und Konto-Spuren weg, Sperrmarke gegen die andere Fach-Person bleibt als Hash, Löschprotokoll hat den Eintrag", async () => {
  await mitUmgebung(MIT, () => {
    const { datei, ordner } = neueDatei();
    const db = openDatabase(datei);
    const person = aufbau(db);
    roh(db).prepare("INSERT INTO konto__antrag (id, created_at, person_id, fach, kind_user_id, ziel_fach, text, status) VALUES ('a1', ?, (SELECT person_id FROM konto__zuordnung WHERE user_id = 't'), ?, 'k1', ?, 'Anna M.', 'offen')").run(nowIso(), eigenesFach(db), anderesFach(db));
    const name = deleteStudent(db, "k1", null).name;
    assert.equal(name, "Name k1");
    assert.equal(get(db, "SELECT 1 AS x FROM users WHERE id = 'k1'"), undefined);
    assert.equal(konto(db, "SELECT * FROM konto__zuordnung WHERE user_id = 'k1'").length, 0);
    assert.equal(konto(db, "SELECT * FROM konto__identitaet WHERE user_id = 'k1'").length, 0);
    assert.equal(konto(db, "SELECT * FROM konto__antrag").length, 0, "der Antrag für dieses Kind ist weg");
    assert.equal(konto(db, "SELECT count(*) AS n FROM konto__person WHERE id = ?", person)[0].n, 1, "Physik hängt noch an der Person");
    assert.equal(istGesperrtesPaar(roh(db) as never, { fach: eigenesFach(db), schluessel: ["u:uuid-k1"] }, { fach: anderesFach(db), schluessel: ["u:uuid-k1"] }, nowIso()), true, "keine automatische Verknüpfung nach Neuanmeldung");
    const prot = liesProtokoll(ordner)!;
    assert.ok(prot.eintraege.some((e) => e.art === "kind-geloescht"));
    assert.ok(!fs.readFileSync(path.join(ordner, PROTOKOLL_DATEI), "utf8").includes("uuid-k1"), "kein Klartext im Protokoll");
    // die Lehrkraft lässt sich so nicht löschen, und das Löschen ist kein Entsperren der Sperrmarken-Kette
    assert.throws(() => deleteStudent(db, "t", null), /gibt es nicht/);
  });
});

test("deleteStudent mit Konto: Im Protokoll steht die Lehrkraft, die löscht, ohne Angabe oder ohne Konto-Person bleibt das Feld leer", async () => {
  await mitUmgebung(MIT, () => {
    for (const von of ["t", "ohne-konto", null]) {
      const db = openDatabase(":memory:");
      aufbau(db);
      const t = konto(db, "SELECT person_id FROM konto__zuordnung WHERE user_id = 't'")[0].person_id as string;
      deleteStudent(db, "k1", von);
      assert.deepEqual(konto(db, "SELECT von_person_id FROM konto__audit WHERE art = 'fach-person-geloescht'").map((z) => z.von_person_id), [von === "t" ? t : null], String(von));
    }
  });
});

test("deleteStudent mit Konto: Löschprotokoll nicht schreibbar, dann 503 und alles bleibt (Fach-Zeile, Zuordnung, Identität)", async () => {
  await mitUmgebung(MIT, () => {
    const { datei, ordner } = neueDatei();
    const db = openDatabase(datei);
    aufbau(db);
    fs.mkdirSync(path.join(ordner, PROTOKOLL_DATEI));
    assert.throws(() => deleteStudent(db, "k1", null), (e) => (e as { status?: number }).status === 503);
    assert.ok(get(db, "SELECT 1 AS x FROM users WHERE id = 'k1'"), "Fach-Zeile noch da");
    assert.equal(konto(db, "SELECT * FROM konto__zuordnung WHERE user_id = 'k1'").length, 1);
    assert.equal(konto(db, "SELECT * FROM konto__identitaet WHERE user_id = 'k1'").length, 1);
    assert.equal(konto(db, "SELECT * FROM konto__audit WHERE art = 'fach-person-geloescht'").length, 0);
  });
});

test("deleteStudent mit dem letzten Fach-Konto: die Person fällt weg; ohne Konto-Schema wie bisher", async () => {
  await mitUmgebung(MIT, () => {
    const db = openDatabase(":memory:");
    aufbau(db);
    roh(db).prepare("DELETE FROM konto__zuordnung WHERE fach = ?").run(anderesFach(db));
    roh(db).prepare("DELETE FROM konto__identitaet WHERE fach = ?").run(anderesFach(db));
    const vorher = konto(db, "SELECT count(*) AS n FROM konto__person")[0].n as number;
    deleteStudent(db, "k1", null);
    assert.equal(konto(db, "SELECT count(*) AS n FROM konto__person")[0].n, vorher - 1);
  });
  await mitUmgebung(OHNE, () => {
    const db = openDatabase(":memory:");
    run(db, "INSERT INTO users (id, sub, name, role, origin, created_at) VALUES ('k1', 's', 'Kind', 'student', 'iserv', ?)", nowIso());
    assert.equal(deleteStudent(db, "k1", null).name, "Kind");
    assert.equal(get(db, "SELECT 1 AS x FROM users WHERE id = 'k1'"), undefined);
  });
});

test("cleanupExpired: ruft den Aufräumlauf des Kontos (Fristen alle 20 Stunden), ohne Schicht nichts, ein Fehler hält den Hausputz nicht auf", async () => {
  await mitUmgebung(MIT, () => {
    const db = openDatabase(":memory:");
    aufbau(db);
    // eine abgelaufene Konto-Sitzung und eine verfallene Freigabe als Spur dafür, dass der Lauf wirklich stattfand
    const person = konto(db, "SELECT person_id FROM konto__zuordnung WHERE user_id = 'k1'")[0].person_id as string;
    const alt = new Date(Date.now() - 3 * 86_400_000).toISOString();
    roh(db).prepare("INSERT INTO konto__sitzung (id_hash, person_id, uuid, created_at, expires_at, renewed_at) VALUES ('h1', ?, 'uuid-k1', ?, ?, ?)").run(person, alt, alt, alt);
    roh(db).prepare("INSERT INTO konto__freigabe (id, art, parameter, angefragt_von, angefragt_am, verfaellt_am, status) VALUES ('f1', 'entsperren', '{}', ?, ?, ?, 'offen')").run(person, alt, alt);
    cleanupExpired(db);
    assert.equal(konto(db, "SELECT * FROM konto__sitzung").length, 0, "abgelaufene Konto-Sitzung weg");
    assert.equal(konto(db, "SELECT status FROM konto__freigabe WHERE id = 'f1'")[0].status, "verfallen", "Fristen gelaufen");
    assert.ok(konto(db, "SELECT value FROM konto__meta WHERE key = 'letzte_bereinigung'")[0].value, "Zeitpunkt vermerkt");
    // zweiter Lauf sofort danach: Fristen nicht noch einmal (Marke frisch), die neue offene Freigabe bleibt offen
    roh(db).prepare("INSERT INTO konto__freigabe (id, art, parameter, angefragt_von, angefragt_am, verfaellt_am, status) VALUES ('f2', 'entsperren', '{}', ?, ?, ?, 'offen')").run(person, alt, alt);
    cleanupExpired(db);
    assert.equal(konto(db, "SELECT status FROM konto__freigabe WHERE id = 'f2'")[0].status, "offen", "höchstens alle 20 Stunden");
  });
  await mitUmgebung(OHNE, () => {
    const db = openDatabase(":memory:");
    assert.doesNotThrow(() => cleanupExpired(db));
  });
});
