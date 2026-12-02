// Test: jede Fehlerart der Generatoren (server/mistake-codes.ts) hat einen Klartext für die Lehrkraft-Ansicht
// (server/mistake-labels.ts), und der Text ist lesbar (keine rohe Kennung, keine Gedankenstriche).
// – npx tsx --test server/tests/mistake-labels.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { MISTAKE_CODES } from "../mistake-codes.ts";
import { MISTAKE_LABELS, readableCode } from "../mistake-labels.ts";
import { teacherTag } from "../lernstand.ts";

test("jede Fehlerart hat einen Klartext", () => {
  const missing = [...MISTAKE_CODES].filter((code) => !MISTAKE_LABELS[code]);
  assert.deepEqual(missing, [], "Klartext fehlt in server/mistake-labels.ts");
});

test("Klartexte sind lesbar", () => {
  for (const [code, text] of Object.entries(MISTAKE_LABELS)) {
    assert.ok(!/^[a-zäöüß0-9-]+\.[a-zäöüß0-9.-]+$/.test(text), `${code}: rohe Kennung als Text`);
    assert.ok(!/—| – /.test(text), `${code}: Gedankenstrich`);
    assert.ok(text.length >= 4 && /^[A-ZÄÖÜ„]/.test(text), `${code}: Text beginnt nicht mit Großbuchstaben`);
  }
});

test("teacherTag: Tabelle vor Stichwort, rohe Kennung wird lesbar", () => {
  assert.equal(teacherTag("umgebung.chemisch", "umgebung.chemisch"), "Chemisch zu viel");
  assert.equal(teacherTag("irrtum", "Irrtum"), "Begründung zu einem Irrtum gewählt");
  assert.equal(teacherTag("neu.etwas-anderes", "neu.etwas-anderes"), "Etwas anderes");
  assert.equal(teacherTag(null, "Eingabe 5 ?"), "Eingabe 5");
  assert.equal(readableCode("a.b-c"), "B c");
});
