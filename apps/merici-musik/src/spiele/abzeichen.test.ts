// Tests: Abzeichen und Sammlung (lokal, je Person und Spiel).
import test from "node:test";
import assert from "node:assert/strict";
import { abzeichenSchluessel, abzeichenSetzen, abzeichenStufen, type AbzeichenSpeicher } from "./abzeichen";
import { freischaltungen, freischaltungenAus, istFrei, neueFreischaltungen, registriereSammlung } from "./sammlung";

function speicher(): AbzeichenSpeicher & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v) };
}

test("Schlüssel enthält Person, Spiel und Stufe", () => {
  assert.equal(abzeichenSchluessel("u1", "notenfang", 2), "spiel-abzeichen:u1:notenfang:2");
});

test("Abzeichen: neu nur einmal, je Person getrennt", () => {
  const s = speicher();
  assert.equal(abzeichenSetzen("u1", "notenfang", 1, s), true);
  assert.equal(abzeichenSetzen("u1", "notenfang", 1, s), false, "zweites Mal nicht neu");
  assert.deepEqual(abzeichenStufen("u1", "notenfang", s), [1]);
  assert.deepEqual(abzeichenStufen("u2", "notenfang", s), [], "ein anderes Kind am selben Gerät sieht nichts Fremdes");
  assert.deepEqual(abzeichenStufen("u1", "andere", s), []);
  abzeichenSetzen("u1", "notenfang", 3, s);
  assert.deepEqual(abzeichenStufen("u1", "notenfang", s), [1, 3]);
});

test("Ohne Person oder mit ungültiger Stufe wird nichts gespeichert", () => {
  const s = speicher();
  assert.equal(abzeichenSetzen(null, "notenfang", 1, s), false);
  assert.equal(abzeichenSetzen("u1", "notenfang", 4, s), false);
  assert.equal(abzeichenSetzen("u1", "notenfang", 0, s), false);
  assert.equal(abzeichenSetzen("u1", "", 1, s), false);
  assert.equal(s.map.size, 0);
  assert.deepEqual(abzeichenStufen(null, "notenfang", s), []);
});

test("Fehlender oder kaputter Speicher stürzt nicht ab", () => {
  assert.equal(abzeichenSetzen("u1", "x", 1, null), false);
  assert.deepEqual(abzeichenStufen("u1", "x", null), []);
  const kaputt: AbzeichenSpeicher = { getItem: () => { throw new Error("gesperrt"); }, setItem: () => { throw new Error("gesperrt"); } };
  assert.equal(abzeichenSetzen("u1", "x", 1, kaputt), false);
  assert.deepEqual(abzeichenStufen("u1", "x", kaputt), []);
});

test("Sammlung: Freischaltung je Abzeichen, Namen aus der Anmeldung", () => {
  registriereSammlung("test-spiel", ["Abendhimmel", "Sternschnuppe", "Mondnacht"]);
  const s = speicher();
  assert.deepEqual(freischaltungen("u1", "test-spiel", s), []);
  const vorher = freischaltungen("u1", "test-spiel", s);
  abzeichenSetzen("u1", "test-spiel", 2, s);
  const nachher = freischaltungen("u1", "test-spiel", s);
  assert.deepEqual(nachher.map((f) => [f.stufe, f.name, f.id]), [[2, "Sternschnuppe", "test-spiel:2"]]);
  assert.deepEqual(neueFreischaltungen(vorher, nachher).map((f) => f.name), ["Sternschnuppe"]);
  assert.deepEqual(neueFreischaltungen(nachher, nachher), []);
  assert.equal(istFrei(nachher, 2), true);
  assert.equal(istFrei(nachher, 1), false);
  assert.deepEqual(freischaltungen("u2", "test-spiel", s), [], "anderes Kind: nichts");
});

test("Sammlung: Spiel ohne angemeldete Namen gibt nichts zurück", () => {
  assert.deepEqual(freischaltungenAus("unbekannt", [1, 2, 3]), []);
});
