// Läuft mit: npx tsx --test src/spiele/waage.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { erzeugeWaage, geloest, gleichungsText, meisterWeg, zugAnwenden, type WaageStand } from "./waage";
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
      const r = erzeugeWaage(stufe, zufall(n));
      assert.ok(!geloest(r.start));
      // die Gleichung stimmt für x
      assert.equal(r.start.kl * r.x + r.start.gl, r.start.kr * r.x + r.start.gr);
      let s = r.start;
      for (const z of r.weg) { const t = zugAnwenden(s, z); assert.ok(typeof t !== "string", String(t)); s = t as WaageStand; }
      assert.ok(geloest(s));
      assert.ok(r.par >= (stufe === 3 ? 2 : 1) && r.par <= 4, `par ${r.par}`);
      const k = s.kl === 1 ? s.gr : s.gl;
      assert.equal(k, r.x);
      if (stufe >= 2) assert.ok(r.weg.some((z) => z.art === "teilen"), "Teilen nötig");
      assert.deepEqual(meisterWeg(r.start), r.weg);
    }
  });
}
