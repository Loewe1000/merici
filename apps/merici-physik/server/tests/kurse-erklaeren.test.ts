// Tests: Erklär-Level im Server-Katalog der Simulations-Kurse (kind „erklaeren“, erste Frage als Prüffrage, keine Tipps) – npx tsx --test server/tests/kurse-erklaeren.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../course-catalog.app.ts";
import { KURSE, alleKursSchritte } from "../../src/sim/kurse.ts";
import { istErklaer } from "../../src/sim/kern/kurs.ts";

test("Katalog: Erklär-Level tragen kind „erklaeren“, die erste Frage als Prüffrage und keine Tipps", () => {
  const erklaer = KURSE.flatMap((k) => alleKursSchritte(k)).filter(istErklaer);
  assert.ok(erklaer.length >= 4, "Pilot Beugung hat vier Erklär-Level");
  for (const e of erklaer) {
    const l = catalog.levels.find((x) => x.id === e.id);
    assert.ok(l, `${e.id} fehlt im Katalog`);
    assert.equal(l.kind, "erklaeren");
    assert.deepEqual(l.tips, []);
    assert.equal(l.title, e.titel);
    assert.equal(l.check?.prompt, e.fragen[0]!.frage);
    assert.equal(l.check?.correct, String(e.fragen[0]!.richtig));
    assert.equal(l.check?.options.length, e.fragen[0]!.optionen.length);
    assert.equal(catalog.isPflicht(l), !e.zusatz);
  }
});

test("Katalog: Simulations-Level tragen kein kind, jedes Level des Registers steht im Katalog (auch Erklär-Level)", () => {
  const alle = KURSE.flatMap((k) => alleKursSchritte(k));
  assert.equal(catalog.levels.length, alle.length);
  for (const l of alle.filter((x) => !istErklaer(x))) assert.equal(catalog.levels.find((x) => x.id === l.id)?.kind, undefined);
  // Reihenfolge: Erklär-Level stehen im Kapitel an der Stelle der Daten
  const beugung = KURSE.find((k) => k.id === "beugung")!;
  assert.equal(beugung.kapitel[0]!.level[2]!.id, "beugung-e-optik");
  assert.equal(beugung.kapitel[1]!.level[0]!.id, "beugung-e-welle");
  assert.ok(beugung.kapitel[1]!.level.some((l) => l.id === "beugung-e-nonius"));
});
