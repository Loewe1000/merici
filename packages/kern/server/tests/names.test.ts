// Tests: Kurznamen der Klasse („Vorname N.“, bei Gleichstand mehr Buchstaben, sonst Ziffer) – npx tsx --test server/tests/names.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { shortNames } from "../../src/shared/names.ts";

const short = (names: string[]) => {
  const map = shortNames(names.map((name, i) => ({ id: String(i), name })));
  return names.map((_, i) => map.get(String(i)));
};

test("Vorname und Initial des Nachnamens", () => {
  assert.deepEqual(short(["Ben Albers", "Lea Kraus", "Mia Berg"]), ["Ben A.", "Lea K.", "Mia B."]);
});

test("gleicher Vorname und Anfangsbuchstabe: so wenige weitere Buchstaben wie nötig", () => {
  assert.deepEqual(short(["Lea Kolb", "Lea Kraus", "Ben Albers"]), ["Lea Ko.", "Lea Kr.", "Ben A."]);
  assert.deepEqual(short(["Lea Kramer", "Lea Krause", "Lea Kolb"]), ["Lea Kram.", "Lea Krau.", "Lea Ko."]);
});

test("gleicher Vorname, verschiedene Initialen bleiben bei einem Buchstaben", () => {
  assert.deepEqual(short(["Lea Berg", "Lea Kolb", "Lea Koch"]), ["Lea B.", "Lea Kol.", "Lea Koc."]);
});

test("ganz gleicher Name wird mit Ziffer eindeutig", () => {
  assert.deepEqual(short(["Lea Kolb", "Lea Kolb", "Ben A."]), ["Lea Kolb. 1", "Lea Kolb. 2", "Ben A."]);
});

test("Umlaute, Groß-/Kleinschreibung und Doppelnamen", () => {
  assert.deepEqual(short(["Jonas Östlund", "jonas Ökmen", "Anna-Malou Müller-Wolf", "Anna-Malou Meier"]), ["Jonas Ös.", "jonas Ök.", "Anna-Malou Mü.", "Anna-Malou Me."]);
});

test("Nachnamen mit „von“ zählen ab dem eigentlichen Nachnamen", () => {
  assert.deepEqual(short(["Max von Berg", "Max Bauer"]), ["Max Be.", "Max Ba."]);
  assert.deepEqual(short(["Max von der Heide", "Ben Albers"]), ["Max H.", "Ben A."]);
});

test("schon gekürzte Namen und Namen ohne Nachnamen", () => {
  assert.deepEqual(short(["Lina K.", "Lina Koch", "Cem"]), ["Lina K.", "Lina Ko.", "Cem"]);
  assert.deepEqual(short(["Cem", "Cem"]), ["Cem 1", "Cem 2"]);
});
