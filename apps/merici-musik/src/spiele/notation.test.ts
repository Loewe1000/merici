// Tests: Notation der Spiele (Geometrie, Kopfversatz, Lagetext).
import test from "node:test";
import assert from "node:assert/strict";
import { BREITE_KARTE, BREITE_NOTENFANG, KOPF_BREITE, kopfVersatz, lageText, SPIEL_ABSTAND, spielGeometrie } from "./notation";

test("Violin und Bass haben dieselbe Gesamthöhe und dieselbe Lage der Linien", () => {
  for (const breite of [BREITE_KARTE, BREITE_NOTENFANG]) {
    const violin = spielGeometrie("violin", breite);
    const bass = spielGeometrie("bass", breite);
    assert.equal(violin.hoehe, bass.hoehe);
    assert.equal(violin.basisY, bass.basisY);
    assert.equal(violin.breite, bass.breite);
  }
});

test("Notenfang ist breiter als eine Karte, Standardbreite ist die Kartenbreite", () => {
  const karte = spielGeometrie("violin");
  const fang = spielGeometrie("violin", BREITE_NOTENFANG);
  assert.equal(karte.breite, BREITE_KARTE * SPIEL_ABSTAND);
  assert.equal(fang.breite, BREITE_NOTENFANG * SPIEL_ABSTAND);
  assert.ok(fang.breite > karte.breite);
});

test("Der ganze Bereich liegt im Bild: zweite Hilfslinie unten und oben", () => {
  for (const schluessel of ["violin", "bass"] as const) {
    const g = spielGeometrie(schluessel);
    for (const pos of [-4, -2, 0, 4, 8, 10, 12]) {
      const y = g.yVon(pos);
      assert.ok(y >= 0 && y <= g.hoehe, `${schluessel} Position ${pos}: y ${y} in 0 bis ${g.hoehe}`);
    }
    assert.equal(g.posVon(g.yVon(5)), 5);
  }
});

test("Kopfversatz: Prime und Sekunde nebeneinander, sonst keiner", () => {
  assert.deepEqual(kopfVersatz(3, 3), [0, KOPF_BREITE]);
  assert.deepEqual(kopfVersatz(4, 3), [KOPF_BREITE, 0], "der obere Kopf rechts");
  assert.deepEqual(kopfVersatz(3, 4), [0, KOPF_BREITE]);
  assert.deepEqual(kopfVersatz(3, 5), [0, 0]);
  assert.deepEqual(kopfVersatz(0, 8), [0, 0]);
});

test("Lagetext nennt die Lage, nie einen Notennamen", () => {
  assert.equal(lageText(0), "auf der 1. Linie");
  assert.equal(lageText(1), "im 1. Zwischenraum");
  assert.equal(lageText(8), "auf der 5. Linie");
  assert.equal(lageText(-2), "auf der 1. Hilfslinie unter dem System");
  assert.equal(lageText(10), "auf der 1. Hilfslinie über dem System");
  for (let pos = -6; pos <= 14; pos++) {
    const text = lageText(pos);
    assert.ok(text.length > 0 && !/undefined|NaN|—| – /.test(text), `Position ${pos}: ${text}`);
    assert.ok(!/\b[cdefgah]\b|′|″/.test(text.replace(/auf der|im|über|unter|dem|System|Zwischenraum|Linie|Hilfslinie/g, "")), `kein Notenname: ${text}`);
  }
});
