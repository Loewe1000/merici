// Fach-Teil der Rechteprüfung der Klassenleitung (server/konto/klassen-mitglieder.ts, Plan 8.1 Schritt 5, Übersichten Runde 4 Nr. 1)
// npx tsx --test packages/kern/server/tests/konto-klassen-mitglieder.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { ankerAntwort, ankerErlaubt, gruppenMitLehrkraft, kinderDerKlassen, ueberUmgebungsanbieter, vereinigeDauerpruefung } from "../konto/klassen-mitglieder.ts";
import { fachMitKonto, legeFachPersonAn, neueGesamtdatei } from "./konto-hilfe.ts";

function fach() {
  const db = fachMitKonto(neueGesamtdatei("klassen-mitglieder"), "mathe");
  db.exec(`CREATE TABLE IF NOT EXISTS class_removals (class_id TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY (class_id, user_id))`);
  db.exec(`INSERT INTO classes (id, name, grade, iserv_key) VALUES ('c7b', '7b', 7, 'uuid:k7b'), ('c7c', '7c', 7, 'uuid:k7c'), ('cn', '8a', 8, 'name:8a')`);
  for (const [id, rolle] of [["l1", "teacher"], ["s1", "student"], ["s2", "student"], ["s3", "student"], ["s4", "student"], ["s5", "student"]] as const) legeFachPersonAn(db, id, `Name ${id}`, rolle);
  const m = (klasse: string, user: string, rolle: string, quelle = "iserv") => db.prepare("INSERT INTO memberships (class_id, user_id, role, source) VALUES (?, ?, ?, ?)").run(klasse, user, rolle, quelle);
  m("c7b", "l1", "teacher");
  m("c7b", "s1", "student");
  m("c7c", "s2", "student");
  m("c7b", "s3", "student", "csv");      // per CSV in 7b geschoben: kein Recht
  m("c7b", "s4", "student");             // von der Lehrkraft herausgenommen
  db.prepare("INSERT INTO class_removals (class_id, user_id) VALUES ('c7b', 's4')").run();
  m("cn", "s5", "student");
  return db;
}

test("Kinder der Klasse: nur Quelle iserv, ohne herausgenommene; CSV-Kinder nur als Zahl; der Rückfallschlüssel name: ist nie Gegenstand", () => {
  const db = fach();
  const r = kinderDerKlassen(db, ["uuid:k7b"]);
  assert.deepEqual(r.kinder.map((k) => k.userId), ["s1"]);
  assert.equal(r.nichtUeberIserv, 1, "s3 steht nur als Zahl da, ohne Namen");
  assert.deepEqual(kinderDerKlassen(db, ["name:8a"]), { kinder: [], nichtUeberIserv: 0 });
  assert.deepEqual(kinderDerKlassen(db, []), { kinder: [], nichtUeberIserv: 0 });
});

test("Anker-Runde: ja nur für IServ-Mitglieder der Klasse über den Umgebungsanbieter; CSV, Herausgenommene, fremde Klasse und Verwaltungs-Anbieter sind nein", () => {
  const db = fach();
  assert.equal(ankerAntwort(db, "s1", ["uuid:k7b"]), "ja");
  assert.equal(ankerAntwort(db, "s2", ["uuid:k7b"]), "nein", "Kind aus 7c gehört nicht zu 7b");
  assert.equal(ankerAntwort(db, "s3", ["uuid:k7b"]), "nein", "per CSV nachgetragen");
  assert.equal(ankerAntwort(db, "s4", ["uuid:k7b"]), "nein", "aus der Klasse genommen");
  assert.equal(ankerAntwort(db, "s5", ["name:8a"]), "nein");
  assert.equal(ankerAntwort(db, "l1", ["uuid:k7b"]), "nein", "eine Lehrkraft ist kein Kind");
  assert.equal(ankerAntwort(db, "gibt-es-nicht", ["uuid:k7b"]), "keine-daten");
  assert.equal(ankerAntwort(db, null, ["uuid:k7b"]), "keine-daten");
  // Anbieter aus der Verwaltung (sub mit Präfix sso:) oder Zeile in user_identities zählt nie
  db.prepare("UPDATE users SET sub = 'sso:x:abc' WHERE id = 's1'").run();
  assert.equal(ueberUmgebungsanbieter(db, "s1"), false);
  assert.equal(ankerAntwort(db, "s1", ["uuid:k7b"]), "nein");
  db.prepare("UPDATE users SET sub = 'plain' WHERE id = 's1'").run();
  db.exec("CREATE TABLE IF NOT EXISTS user_identities (user_id TEXT NOT NULL, provider TEXT)");
  db.prepare("INSERT INTO user_identities (user_id, provider) VALUES ('s1', 'x')").run();
  assert.equal(ankerAntwort(db, "s1", ["uuid:k7b"]), "nein");
  assert.equal(ankerErlaubt(["nein", "keine-daten", "ja"]), true);
  assert.equal(ankerErlaubt(["nein", "keine-daten"]), false);
});

test("Dauerprüfung: die Lehrkraft ist noch Mitglied (Rolle teacher, Quelle iserv); wer die Gruppe verlässt, verliert die Klasse; die Fächer werden vereinigt", () => {
  const db = fach();
  assert.deepEqual(gruppenMitLehrkraft(db, "l1", ["uuid:k7b", "uuid:k7c"]), ["uuid:k7b"]);
  db.prepare("UPDATE memberships SET source = 'manual' WHERE user_id = 'l1'").run();
  assert.deepEqual(gruppenMitLehrkraft(db, "l1", ["uuid:k7b"]), [], "nur IServ zählt");
  db.prepare("DELETE FROM memberships WHERE user_id = 'l1'").run();
  assert.deepEqual(gruppenMitLehrkraft(db, "l1", ["uuid:k7b"]), []);
  assert.deepEqual(gruppenMitLehrkraft(db, null, ["uuid:k7b"]), []);
  assert.deepEqual(vereinigeDauerpruefung(["uuid:k7b", "uuid:k7c"], [[], ["uuid:k7c"]]), ["uuid:k7c"], "ein Fach genügt");
  assert.deepEqual(vereinigeDauerpruefung(["uuid:k7b"], [[], []]), []);
});
