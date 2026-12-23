import { test } from "node:test";
import assert from "node:assert/strict";
import { flotteFehler, zufallsFlotte, type Pt } from "@schule/kern/src/spiele/schiffe";
import { ergebnisText, fehltippText, gedreht, gitterpunkt, konflikte, lage, schiffAn, serie, versetzt, weg } from "./flottenradar";

test("drehen und versetzen bleiben im Meer", () => {
  const s: Pt[] = [[3, 3], [3, 2], [3, 1]];
  for (const schraeg of [false, true]) {
    let t = s;
    for (let i = 0; i < 8; i++) {
      t = gedreht(t, schraeg, 3);
      assert.equal(t.length, 3);
      assert.ok(t.every(([x, y]) => Math.abs(x) <= 3 && Math.abs(y) <= 3));
      assert.equal(flotteFehler({ g: 3, laengen: [3], schraeg }, [t]), null);
    }
  }
  assert.deepEqual(versetzt([[0, 0], [1, 0]], [3, -3], 3), [[2, -3], [3, -3]]);
});

test("Berührungen und Schiffssuche", () => {
  assert.deepEqual([...konflikte([[[0, 0], [1, 0]], [[2, 1], [2, 2]]])], [0, 1]);
  assert.equal(konflikte([[[0, 0], [1, 0]], [[3, 1], [3, 2]]]).size, 0);
  assert.equal(schiffAn([[[0, 0], [1, 0]], [[3, 1], [3, 2]]], [3, 2]), 1);
  const f = zufallsFlotte({ g: 5, laengen: [3, 3, 2], schraeg: false }, Math.random);
  assert.equal(konflikte(f).size, 0);
});

test("Gitterpunkt und Texte", () => {
  assert.deepEqual(gitterpunkt(-2.3, 0.6, 3), [-2, 1]);
  assert.equal(gitterpunkt(3.7, 0, 3), null);
  assert.ok(!Object.is(gitterpunkt(-0.2, 0, 3)![0], -0));
  assert.equal(weg([-3, 1]), "Geh vom Ursprung erst 3 nach links, dann 1 nach oben.");
  assert.equal(weg([0, -2]), "Geh vom Ursprung 2 nach unten.");
  assert.equal(lage(-1, -1), "im 3. Quadranten");
  assert.equal(lage(0, 2), "auf der y-Achse");
  assert.equal(ergebnisText({ x: -1, y: 2, treffer: true, versenkt: false }), "Treffer bei (−1 | 2) im 2. Quadranten!");
  assert.match(fehltippText([1, 1], [-1, 1], 1), /Gesucht ist \(−1 \| 1\)\. Achte auf das Vorzeichen der ersten/);
  assert.match(fehltippText([2, -3], [-3, 2], 1), /vertauscht/);
  assert.doesNotMatch(fehltippText([0, 0], [-3, 2], 1), /Geh vom/);
  assert.match(fehltippText([0, 0], [-3, 2], 2), /3 nach links/);
  assert.match(fehltippText([0, 0], [-3, 2], 3), /eingezeichnet/);
  assert.equal(serie([{ treffer: true }, { treffer: false }, { treffer: true }, { treffer: true }]), 2);
});
