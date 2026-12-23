// Läuft mit: npx tsx --test src/spiele/waage.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { erzeugeWaage, geloest, gleichungsText, kippt, meisterWeg, muenzenFuer, neigung, sterne, umformung, NICHTS, stapel, zugAnwenden, type WaageStand } from "./waage";
import { zufall } from "./zufall";

test("Züge erhalten das Gleichgewicht und lehnen Unmögliches ab", () => {
  const s: WaageStand = { kl: 3, gl: 4, kr: 1, gr: 10 };
  assert.deepEqual(zugAnwenden(s, { art: "gewichte", n: -4 }), { kl: 3, gl: 0, kr: 1, gr: 6 });
  assert.equal(typeof zugAnwenden(s, { art: "gewichte", n: -5 }), "string");
  assert.equal(typeof zugAnwenden(s, { art: "teilen", n: 2 }), "string");
  assert.deepEqual(zugAnwenden({ kl: 2, gl: 0, kr: 0, gr: 8 }, { art: "teilen", n: 2 }), { kl: 1, gl: 0, kr: 0, gr: 4 });
  assert.equal(gleichungsText(s), "3x + 4 = x + 10");
  assert.equal(gleichungsText({ kl: 1, gl: 0, kr: 0, gr: 4 }), "x = 4");
});

for (const stufe of [1, 2, 3] as const) {
  test(`Stufe ${stufe}: 200 Waagen sind lösbar, Meisterweg stimmt`, () => {
    for (let n = 1; n <= 200; n++) {
      const r = erzeugeWaage(stufe, zufall(n), n % 4);
      assert.ok(!geloest(r.start));
      // die Gleichung stimmt für x
      assert.equal(r.start.kl * r.x + r.start.gl, r.start.kr * r.x + r.start.gr);
      let s = r.start;
      for (const z of r.weg) { const t = zugAnwenden(s, z); assert.ok(typeof t !== "string", String(t)); s = t as WaageStand; }
      assert.ok(geloest(s));
      assert.ok(r.par >= (stufe === 3 ? 2 : 1) && r.par <= 4, `par ${r.par}`);
      const k = s.kl === 1 ? s.gr : s.gl;
      assert.equal(k, r.x);
      if (stufe >= 2 || n % 4 > 0) assert.ok(r.weg.some((z) => z.art === "teilen"), "Teilen nötig");
      assert.ok(Math.max(r.start.gl, r.start.gr) <= 30, "passt auf die Waage");
      assert.deepEqual(meisterWeg(r.start), r.weg);
    }
  });
}

test("Waage neigt sich zur schwereren Seite und steht nur bei gleichem Wegnehmen im Lot", () => {
  assert.equal(neigung(NICHTS, 4), 0);
  assert.ok(neigung({ ...NICHTS, gr: 3 }, 4) > 0, "rechts fehlt etwas: links unten");
  assert.ok(neigung({ ...NICHTS, kl: 1 }, 4) < 0);
  for (let x = 2; x <= 9; x++) for (let k = 1; k <= 4; k++) for (let g = 1; g <= 30; g++) assert.ok(neigung({ kl: k, gl: 0, kr: 0, gr: g }, x) !== 0);
  assert.equal(neigung({ kl: 1, gl: 2, kr: 1, gr: 2 }, 5), 0);
  for (let g = 0; g <= 30; g++) { const s = stapel(g); assert.equal(s.fuenfer * 5 + s.einer, g); assert.ok(s.einer <= 9); }
});

test("Umformungen, Kippen und Münzen", () => {
  const s: WaageStand = { kl: 3, gl: 4, kr: 1, gr: 10 };
  assert.equal(umformung({ art: "gewichte", n: -4 }), "− 4");
  assert.equal(umformung({ art: "kisten", n: -1 }), "− x");
  assert.equal(umformung({ art: "teilen", n: 2 }), ": 2");
  assert.deepEqual(kippt(s, { art: "gewichte", n: -7 }), { kl: 0, gl: 4, kr: 0, gr: 7 });
  assert.equal(kippt(s, { art: "gewichte", n: -4 }), null);
  assert.equal(muenzenFuer(2, 2, 0, 0), 30);
  assert.equal(muenzenFuer(2, 4, 1, 0), 10);
  assert.equal(muenzenFuer(2, 4, 2, 3), 5);
  assert.equal(sterne(2, 2, 0, 0), 3);
  assert.equal(sterne(2, 3, 0, 1), 1);
});
