import test from "node:test";
import assert from "node:assert/strict";
import { seedRnd as zufall } from "./zufallslabor";
import { BREITE, HOEHE, pruefeTipp, schattenRunde, strecke, type Stufe } from "./schattenwerfer";

const STUFEN: Stufe[] = [1, 2, 3];

test("Schattenwerfer: jede Runde ist lösbar, auf Gitterpunkten und eindeutig", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 250; seed++) {
    const r = schattenRunde(s, zufall(seed));
    const pts = [...r.dreieck, ...r.ziel, r.z];
    for (const p of pts) {
      assert.ok(Number.isInteger(p.x) && Number.isInteger(p.y));
      assert.ok(p.x >= 0 && p.x <= BREITE && p.y >= 0 && p.y <= HOEHE);
    }
    // das richtige Zentrum erzeugt genau die Zielfigur
    r.dreieck.forEach((p, i) => assert.deepEqual(strecke(p, r.z, r.n, r.d), r.ziel[i]));
    assert.ok(pruefeTipp(r, r.z, 0).richtig);
    // kein anderer Gitterpunkt erzeugt die Zielfigur
    let treffer = 0;
    for (let x = 0; x <= BREITE; x++) for (let y = 0; y <= HOEHE; y++) {
      if (pruefeTipp(r, { x, y }, 0).richtig) treffer++;
    }
    assert.equal(treffer, 1);
    assert.notEqual(r.n, r.d);
    if (s === 1) assert.ok(r.n > r.d);
    if (s === 2) assert.ok(r.n < r.d || r.n < 0);
  }
});

test("Schattenwerfer: ein falscher Tipp bekommt einen Hinweis ohne die Lösung", () => {
  const r = schattenRunde(2, zufall(7));
  const t = pruefeTipp(r, { x: r.z.x + 1 > BREITE ? r.z.x - 1 : r.z.x + 1, y: r.z.y }, 0);
  assert.ok(!t.richtig);
  assert.ok(t.hinweis.includes("zu weit"));
  assert.ok(!t.hinweis.includes(String(r.z.x) + " |"));
});
