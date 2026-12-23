// Textregeln des Selbsttests (src/content/texte.selftest.ts): Satzzählung für Hinweise und interne Wörter.
// npx tsx --test server/tests/texte-selftest.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { interneWoerter, saetze } from "../../src/content/texte.selftest.ts";

test("Satzzählung: einfache Fälle", () => {
  assert.equal(saetze(""), 0);
  assert.equal(saetze("Wähle eine Antwort."), 1);
  assert.equal(saetze("Wähle eine Antwort"), 1);
  assert.equal(saetze("Das ist eine andere Taste. Zähle von c aus."), 2);
  assert.equal(saetze("Prüfe die Richtung: Erhöht oder erniedrigt das Vorzeichen den Ton? Und liegen höhere Töne links oder rechts?"), 2);
  assert.equal(saetze("Fast! Zähle noch einmal. Dann prüfe."), 3);
});

test("Satzzählung: Satzende nur vor Großbuchstabe oder Textende", () => {
  assert.equal(saetze("Das ist ein h. dann weiter"), 1);
  assert.equal(saetze("Zähle bis 4.Dann prüfe."), 1);
});

test("Satzzählung: Abkürzungen und Ordnungszahlen zählen nicht", () => {
  assert.equal(saetze("Zähle von einer Note aus, z. B. von g′ auf der 2. Linie."), 1);
  assert.equal(saetze("Zähle von einer Note aus, z.B. Von dort weiter."), 1);
  assert.equal(saetze("Die 2. Note stimmt nicht. Schau auf die 1. Linie."), 2);
  assert.equal(saetze("Halbe bzw. Viertel. Zähle nach."), 2);
  assert.equal(saetze("Das heißt, d. h. Du zählst neu."), 1);
});

test("Satzzählung: Anführungszeichen am Satzende und -anfang", () => {
  assert.equal(saetze("„Viertel“ gehört nicht zu „Halbe“. Lies beide Karten noch einmal."), 2);
  assert.equal(saetze("Du hast „forte“ gewählt. „Piano“ heißt leise. Vergleiche."), 3);
  assert.equal(saetze("Er sagt „Halt!“ Dann zählt er."), 2);
});

test("interne Wörter", () => {
  assert.deepEqual(interneWoerter("Schau dir den Reiz an."), ["Reiz"]);
  assert.deepEqual(interneWoerter("Das Wandelwort und die wandelangabe"), ["Wandelwort", "wandelangabe"]);
  assert.deepEqual(interneWoerter("Ein Ablenker mit Seed 7"), ["Ablenker", "Seed"]);
  assert.deepEqual(interneWoerter("Reize zählen auch"), ["Reiz"]);
  assert.deepEqual(interneWoerter("Bereiz, Ersatzseed und Tonleiter"), []);
});
