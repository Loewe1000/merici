// Läuft mit: npx tsx --test src/spiele/piraten.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { allgemeinText, erzeugePiratenRunde, faelle, liegtAuf, loese, q, steigungsText } from "./piraten";
import { zufall } from "./zufall";

test("Texte der Gleichungen", () => {
  assert.equal(steigungsText(q(2), q(-1)), "y = 2x - 1");
  assert.equal(steigungsText(q(1, 2), q(3)), "y = \\frac{1}{2}x + 3");
  assert.equal(steigungsText(q(-1), q(4)), "y = -x + 4");
  assert.equal(allgemeinText(3, 1, 9), "3x + y = 9");
  assert.equal(allgemeinText(-1, 2, 12), "-x + 2y = 12");
  assert.equal(allgemeinText(4, -2, 6), "4x - 2y = 6");
});

for (const stufe of [1, 2, 3] as const) {
  test(`Stufe ${stufe}: 200 Karten stimmen`, () => {
    for (let s = 1; s <= 200; s++) {
      const rnd = zufall(s);
      for (const fall of faelle(stufe, rnd)) {
        const r = erzeugePiratenRunde(stufe, rnd, fall);
        const [h1, h2] = r.hinweise;
        const l = loese(h1.gerade, h2.gerade);
        if (fall === "eindeutig") {
          assert.ok(Array.isArray(l), "eindeutig");
          assert.deepEqual(l, r.schatz);
          assert.ok(l[0] >= 1 && l[0] <= 9 && l[1] >= 1 && l[1] <= 9);
          assert.ok(liegtAuf(h1.gerade, l[0], l[1]) && liegtAuf(h2.gerade, l[0], l[1]));
          assert.ok(Number.isInteger(l[0]) && Number.isInteger(l[1]));
        } else assert.equal(l, fall);
        assert.ok(!/NaN|undefined|—/.test(h1.text + h2.text));
      }
    }
  });
}
