// Logik-Test Kennwert-Jäger: Kennwerte rechnen richtig, jede Stufe erzeugt über 200 Runden, die ein Beispiel-Datensatz löst,
// ohne entartete Fälle (Median gleich Mittelwert, Modalwert nicht eindeutig usw.), Startwerte erfüllen noch nicht alles.
// Läuft mit: npx tsx --import ../../packages/luecken/src/logic/css-stub.mjs --test src/spiele/kennwerte.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { erfuellt, kennwertRunde, median, mittelwert, modalwert, pruefMeldung, spannweite } from "./kennwerte";
import { zufall } from "./zufall";

test("Kennwerte", () => {
  assert.equal(mittelwert([2, 4, 9]), 5);
  assert.equal(median([9, 2, 4]), 4);
  assert.equal(median([1, 2, 3, 10]), 2.5);
  assert.equal(spannweite([5, 1, 9]), 8);
  assert.equal(modalwert([1, 2, 2, 3]), 2);
  assert.equal(modalwert([1, 2, 3]), null);
  assert.equal(modalwert([1, 1, 2, 2]), null);
});

for (const stufe of [1, 2, 3] as const) {
  test(`Stufe ${stufe}: Runden lösbar`, () => {
    for (let s = 1; s <= 250; s++) {
      const r = kennwertRunde(stufe, zufall(s * 9973 + stufe));
      assert.equal(r.start.length, r.anzahl);
      assert.ok(erfuellt(r.ziele, r.beispiel).every(Boolean), "Beispiel erfüllt alle Ziele");
      assert.ok(!erfuellt(r.ziele, r.start).every(Boolean), "Start erfüllt nicht schon alles");
      assert.ok(r.beispiel.every((x) => x >= 0 && x <= r.max));
      assert.ok(r.ziele.length === (stufe === 1 ? 2 : stufe === 2 ? 3 : 4));
      if (stufe === 3) { const t = pruefMeldung(r.ziele, r.start); assert.ok(!/—| – |undefined/.test(t), t); }
    }
  });
}
