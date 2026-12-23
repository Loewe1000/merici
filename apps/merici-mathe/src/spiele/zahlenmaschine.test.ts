// Logik-Test Zahlenmaschine: Kommaverschiebung stimmt, jede Stufe erzeugt über 200 lösbare Runden ohne entartete Fälle.
// Läuft mit: npx tsx --import ../../packages/luecken/src/logic/css-stub.mjs --test src/spiele/zahlenmaschine.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { BAUSTEINE, dez, dezText, laufe, leseDez, loesbar, maschinenRueckmeldung, maschinenRunde, dezGleich, wirksam, KLEMM_AUFTRAG } from "./zahlenmaschine";
import { zufall } from "./zufall";

test("Eingabe lesen", () => {
  assert.deepEqual(leseDez("0,036"), dez(36, -3));
  assert.deepEqual(leseDez("4.5"), dez(45, -1));
  assert.deepEqual(leseDez("360"), dez(36, 1));
  assert.equal(leseDez("abc"), null);
});

test("Texte und Verschiebung", () => {
  assert.equal(dezText(dez(45, -1)), "4,5");
  assert.equal(dezText(dez(45, -3)), "0,045");
  assert.equal(dezText(dez(36, 3)), "36 000");
  assert.equal(dezText(dez(5, -2)), "0,05");
  const w = laufe(dez(45, -1), [BAUSTEINE.durch100]);
  assert.equal(dezText(w[1]), "0,045");
  assert.equal(dezText(laufe(dez(36, -3), [BAUSTEINE.durch01])[1]), "0,36");
  assert.equal(dezText(laufe(dez(7, 0), [BAUSTEINE.mal10, BAUSTEINE.mal100])[2]), "7000");
});

for (const stufe of [1, 2, 3] as const) {
  test(`Stufe ${stufe}: Runden lösbar`, () => {
    for (let s = 1; s <= 250; s++) {
      const r = maschinenRunde(stufe, zufall(s * 104729 + stufe), s);
      assert.ok(loesbar(r), `Stufe ${stufe} Seed ${s} nicht lösbar`);
      assert.notDeepEqual(r.eingang, r.ziel);
      assert.ok(dezText(r.ziel).length < 12);
      if (stufe === 3 && !r.rueckwaerts) { assert.equal(r.plaetze.filter((p) => !p).length, 2); assert.equal(r.plaetze.length, 4); }
      if (stufe === 3 && r.rueckwaerts) { assert.ok(r.plaetze.every(Boolean)); assert.deepEqual(laufe(r.eingang, wirksam(r.plaetze, r.klemmt)).slice(-1)[0], r.ziel); }
      if (stufe === 1) assert.ok(Math.abs(r.ziel.e - r.eingang.e) >= 2);
      const t = maschinenRueckmeldung(r, [BAUSTEINE.mal10]);
      assert.ok(!/—| – |NaN|undefined/.test(t), t);
    }
  });
}

test("Im vierten Auftrag klemmt eine Station und rechnet zweimal; er bleibt lösbar", () => {
  for (const stufe of [1, 2, 3] as const) for (let seed = 1; seed <= 100; seed++) {
    const r = maschinenRunde(stufe, zufall(seed * 41), KLEMM_AUFTRAG);
    assert.notEqual(r.klemmt, undefined);
    assert.ok(loesbar(r));
    if (r.rueckwaerts) assert.ok(dezGleich(laufe(r.eingang, wirksam(r.plaetze, r.klemmt)).at(-1)!, r.ziel));
    assert.equal(maschinenRunde(stufe, zufall(seed), 0).klemmt, undefined);
  }
});
