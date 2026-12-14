// Klassenschlüssel und konto__klasse (server/konto/klasse.ts, Plan 2.2 und 8.1)
// npx tsx --test packages/kern/server/tests/konto-klasse.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { alleKlassen, istAnkreuzbar, klassenDerLehrkraft, klassenSchluessel, schreibeKlassen } from "../konto/klasse.ts";
import { kontoNachLogin } from "../konto/personen.ts";
import { KONTO_AN, einfach, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon, zahl, zeilen } from "./konto-hilfe.ts";

const T0 = "2026-12-01T08:00:00.000Z";

test("Schlüssel: uuid und act gelten, sonst nur nackte Klassennamen als Rückfall", () => {
  assert.deepEqual(klassenSchluessel("uuid:abc", "7b"), { key: "uuid:abc", art: "uuid" });
  assert.deepEqual(klassenSchluessel("act:klasse7b", "7b"), { key: "act:klasse7b", art: "act" });
  assert.deepEqual(klassenSchluessel(null, "7b"), { key: "name:7b", art: "name" });
  assert.deepEqual(klassenSchluessel("id:123", "Klasse 7B"), { key: "name:7b", art: "name" });
  assert.equal(klassenSchluessel(null, "Mathe Kurs 7b"), null, "ein Kurs ist keine Klasse");
  assert.equal(klassenSchluessel("name:x", "Wahlgruppe Schach"), null);
  assert.equal(klassenSchluessel("uuid:", "7b")?.art, "name", "leerer uuid-Schlüssel zählt nicht");
});

test("ankreuzbar sind nur globale Schlüssel, nie der Rückfall", () => {
  assert.equal(istAnkreuzbar("uuid:abc"), true);
  assert.equal(istAnkreuzbar("act:x"), true);
  assert.equal(istAnkreuzbar("name:7b"), false);
});

test("Upsert: Einfügen, unveränderte Zeile bleibt, Änderung und Alter lösen Schreiben aus", () => {
  const datei = neueGesamtdatei();
  const roh = rohVon(fachMitKonto(datei, "mathe"));
  assert.equal(schreibeKlassen(roh, [{ key: "uuid:a", name: "7b", jahrgang: 7 }], T0), 1);
  assert.equal(schreibeKlassen(roh, [{ key: "uuid:a", name: "7b", jahrgang: 7 }], "2026-12-01T10:00:00.000Z"), 0, "unverändert und frisch: nicht schreiben");
  assert.equal(schreibeKlassen(roh, [{ key: "uuid:a", name: "Klasse 7b", jahrgang: 7 }], "2026-12-01T11:00:00.000Z"), 0, "7b und Klasse 7b sind dieselbe Klasse: kein Überschreiben");
  assert.equal(zeilen(roh, "SELECT name FROM konto__klasse")[0].name, "7b");
  assert.equal(schreibeKlassen(roh, [{ key: "uuid:a", name: "7b", jahrgang: 8 }], "2026-12-01T12:00:00.000Z"), 1, "neuer Jahrgang");
  assert.equal(schreibeKlassen(roh, [{ key: "uuid:a", name: "7b", jahrgang: 8 }], "2026-12-03T12:00:00.000Z"), 1, "älter als ein Tag");
  assert.equal(schreibeKlassen(roh, [{ key: "uuid:a", name: "7b", jahrgang: null }], "2026-12-03T12:30:00.000Z"), 0);
  assert.deepEqual(einfach(alleKlassen(roh)), [{ gruppen_key: "uuid:a", name: "7b", jahrgang: 8 }]);
});

function klassenAufbau() {
  const datei = neueGesamtdatei();
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  for (const db of [mathe, physik]) {
    legeFachPersonAn(db, "l1");
    legeFachPersonAn(db, "s1");
  }
  mathe.exec(`INSERT INTO classes (id, name, grade, iserv_key) VALUES ('c1', '7b', 7, 'uuid:k7b'), ('c2', 'Mathe Kurs', 7, 'uuid:kurs'), ('c3', '8a', 8, NULL),
      ('c4', 'Klasse11a', 11, 'act:klasse11a'), ('c5', 'Mathe 11 GK', 11, 'uuid:gk11');
    INSERT INTO memberships VALUES ('c1', 'l1', 'teacher', 'iserv'), ('c2', 'l1', 'teacher', 'iserv'), ('c3', 'l1', 'teacher', 'iserv'), ('c1', 's1', 'student', 'iserv'),
      ('c4', 'l1', 'teacher', 'iserv'), ('c5', 'l1', 'teacher', 'iserv')`);
  physik.exec(`INSERT INTO classes (id, name, grade, iserv_key) VALUES ('c9', 'Klasse 7B', 7, 'uuid:k7b');
    INSERT INTO memberships VALUES ('c9', 'l1', 'teacher', 'iserv'), ('c9', 's1', 'student', 'iserv')`);
  return { mathe, physik, roh: rohVon(mathe) };
}

test("klassenDerLehrkraft liest nur IServ-Klassengruppen mit Schlüssel, in denen die Person Lehrkraft ist (nicht Kurs- und Wahlgruppen, auch Jahrgang 11 bis 13)", () => {
  const { mathe } = klassenAufbau();
  const k = klassenDerLehrkraft(mathe, "l1").map((e) => e.key).sort();
  assert.deepEqual(k, ["act:klasse11a", "uuid:k7b"], "c3 ohne iserv_key, der Kurs und die Wahlgruppe zählen nicht, die Klassengruppe der Oberstufe schon");
  assert.deepEqual(klassenDerLehrkraft(mathe, "s1"), []);
});

test("das Muster der Klassengruppen kommt aus der Umgebung (KONTO_KLASSENGRUPPEN), ein ungültiger Ausdruck fällt auf den neutralen Standard zurück", () => {
  const { mathe } = klassenAufbau();
  assert.deepEqual(klassenDerLehrkraft(mathe, "l1", { KONTO_KLASSENGRUPPEN: "kurs$" }).map((e) => e.key), ["uuid:kurs"], "eigenes Muster: nur die Gruppe, die darauf passt");
  const fehler = console.error;
  console.error = () => {};
  try {
    assert.deepEqual(klassenDerLehrkraft(mathe, "l1", { KONTO_KLASSENGRUPPEN: "([" }).map((e) => e.key).sort(), ["act:klasse11a", "uuid:k7b"]);
  } finally {
    console.error = fehler;
  }
});

test("Lehrkraft-Login schreibt die Klassen, Schüler-Login nie; zwei Fächer ergeben eine Klassenzeile", () => {
  const { mathe, physik, roh } = klassenAufbau();
  kontoNachLogin(mathe, { userId: "s1", rolle: "student", sub: "sub-s", uuid: "uuid-s" }, { env: KONTO_AN, jetzt: T0 });
  assert.equal(zahl(roh, "konto__klasse"), 0);
  kontoNachLogin(mathe, { userId: "l1", rolle: "teacher", sub: "sub-l", uuid: "uuid-l" }, { env: KONTO_AN, jetzt: T0 });
  kontoNachLogin(physik, { userId: "l1", rolle: "teacher", sub: "sub-l", uuid: "uuid-l" }, { env: KONTO_AN, jetzt: "2026-12-01T09:00:00.000Z" });
  assert.deepEqual(alleKlassen(roh).map((k) => k.gruppen_key), ["act:klasse11a", "uuid:k7b"], "nur Klassengruppen");
  assert.equal(zahl(roh, "konto__person"), 2, "Lehrkraft und Schüler");
  assert.equal(zeilen(roh, "SELECT name FROM konto__klasse WHERE gruppen_key = 'uuid:k7b'")[0].name, "7b", "Klasse 7B aus Physik überschreibt nicht");
});
