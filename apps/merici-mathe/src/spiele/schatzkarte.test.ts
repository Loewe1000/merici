// Läuft mit: npx tsx --test src/spiele/schatzkarte.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { erzeugeSchatzRunde, liegtAuf, pruefeGrabung, schnittpunkte, SCHATZ_SPEZ, type Ort } from "./schatzkarte";
import { zufall } from "./zufall";

test("Schnittpunkte von Gerade, Kreis und Strahl", () => {
  const g1: Ort = { typ: "gerade", p: [0, 0], d: [1, 1] };
  const g2: Ort = { typ: "gerade", p: [0, 4], d: [1, -1] };
  assert.deepEqual(schnittpunkte(g1, g2).map((p) => p.map((x) => Math.round(x * 1e6) / 1e6)), [[2, 2]]);
  const k: Ort = { typ: "kreis", m: [0, 0], r: 5 };
  const waag: Ort = { typ: "gerade", p: [0, 3], d: [1, 0] };
  assert.equal(schnittpunkte(k, waag).length, 2);
  const strahl: Ort = { typ: "gerade", p: [0, 3], d: [1, 0], halb: true };
  assert.equal(schnittpunkte(k, strahl).length, 1);
  assert.ok(liegtAuf(k, [3, 4]));
});

for (const stufe of [1, 2, 3] as const) {
  test(`Stufe ${stufe}: 200 Schatzkarten sind eindeutig lösbar`, () => {
    for (let s = 1; s <= 200; s++) {
      const r = erzeugeSchatzRunde(stufe, zufall(s));
      assert.equal(r.hinweise.length, stufe === 3 ? 3 : 2);
      assert.equal(r.objekte.length, 3);
      assert.ok(r.schatz[0] >= 3 && r.schatz[1] >= 3);
      for (const h of r.hinweise) {
        assert.equal(h.optionen.length, 4);
        assert.equal(h.optionen.filter((o) => o.richtig).length, 1);
        assert.equal(new Set(h.optionen.map((o) => o.text)).size, 4, "Optionen verschieden");
        assert.ok(!/—| – /.test(h.text));
      }
      const richtig = r.hinweise.map((h) => h.optionen.find((o) => o.richtig)!.ort);
      assert.ok(pruefeGrabung(richtig, r.schatz), "Schatz wird erkannt");
      assert.ok(!pruefeGrabung(richtig, [r.schatz[0] + 2, r.schatz[1] + 2]), "daneben wird nicht erkannt");
      assert.ok(SCHATZ_SPEZ[stufe].runden > 0);
      if (r.hinweise.some((h) => h.art === "winkelhalbierende")) assert.ok(r.wege);
    }
  });
}
