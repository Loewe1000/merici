// Läuft mit: npx tsx --test src/spiele/piraten.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { allgemeinText, einsetzProbe, erzeugePiratenRunde, faelle, liegtAuf, loese, nebelKarten, q, steigungsText, genugPlatz } from "./piraten";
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

test("Nebelkarte ist die letzte mit genau einem Schatz, die Probe rechnet richtig", () => {
  assert.deepEqual(nebelKarten(["eindeutig", "eindeutig", "eindeutig", "eindeutig"]), [false, true, false, true]);
  assert.deepEqual(nebelKarten(["eindeutig", "keine", "eindeutig", "unendlich"]), [false, false, true, false]);
  assert.deepEqual(einsetzProbe({ art: "steigung", m: q(2), t: q(-1) }, 3, 4), { stimmt: false, rechnung: "Rechts kommt 5 heraus, y ist 4." });
  assert.ok(einsetzProbe({ art: "allgemein", a: -1, b: 2, c: 5 }, 3, 4).stimmt);
});

test("Auf jeder Linie haben zwei Pflöcke Platz, ohne den Schatz", () => {
  for (const stufe of [1, 2, 3] as const) for (let s = 1; s <= 500; s++) {
    const rnd = zufall(s);
    for (const fall of faelle(stufe, rnd)) {
      const r = erzeugePiratenRunde(stufe, rnd, fall);
      for (const h of r.hinweise) assert.ok(genugPlatz(h.gerade, r.schatz));
    }
  }
});

test("Stufe 3: die Zahl der Schatzplätze lässt sich nicht am Aussehen ablesen", () => {
  const rnd = zufall(7);
  for (const fall of ["eindeutig", "keine", "unendlich"] as const) {
    const zahl: Record<string, number> = {};
    for (let s = 0; s < 1500; s++) {
      const [h1, h2] = erzeugePiratenRunde(3, rnd, fall).hinweise;
      assert.ok(h1.form.art === "steigung" && h2.form.art === "allgemein");
      if (h1.form.art !== "steigung" || h2.form.art !== "allgemein") continue;
      assert.ok([2, 3].includes(Math.abs(h2.form.b)));
      const key = `${h1.form.m[1] === 1 ? "ganz" : "Bruch"} ${h2.form.b < 0 ? "-" : "+"}`;
      zahl[key] = (zahl[key] ?? 0) + 1;
    }
    assert.equal(Object.keys(zahl).length, 4, fall);
    for (const [key, n] of Object.entries(zahl)) assert.ok(n > 1500 * 0.15 && n < 1500 * 0.35, `${fall} ${key}: ${n}`);
  }
});
