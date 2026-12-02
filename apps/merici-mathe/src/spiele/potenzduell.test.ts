import test from "node:test";
import assert from "node:assert/strict";
import { seedRnd as zufall } from "./zufallslabor";
import { besterPlan, haetteKleinereGereicht, klugerZug, neuesDuell, SIEGE, type Stufe } from "./potenzduell";

const STUFEN: Stufe[] = [1, 2, 3];

test("Potenz-Duell: sieben gegen sieben, alle Werte verschieden, Plan mit mindestens 5 Siegen", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 200; seed++) {
    const d = neuesDuell(s, zufall(seed));
    assert.equal(d.kind.length, 7);
    assert.equal(d.app.length, 7);
    const alle = [...d.kind, ...d.app];
    assert.equal(new Set(alle.map((k) => k.text + "|" + k.wert.toFixed(4))).size, 14);
    assert.equal(new Set(alle.map((k) => k.wert.toFixed(4))).size, 14);
    assert.deepEqual([...d.reihenfolge].sort(), [0, 1, 2, 3, 4, 5, 6]);
    assert.equal(besterPlan(d.kind, d.app), SIEGE + 1);
    assert.ok(alle.every((k) => k.tex.length > 0 && !k.text.includes("—")));
  }
});

test("Potenz-Duell: der kluge Zug holt die geplanten Siege, die Karten sind nach Wert sortierbar", () => {
  const d = neuesDuell(3, zufall(11));
  const rest = [...d.kind];
  let siege = 0;
  for (const i of d.reihenfolge) {
    const z = klugerZug(rest, d.app[i]);
    if (rest[z].wert > d.app[i].wert) siege++;
    rest.splice(z, 1);
  }
  assert.equal(siege, besterPlan(d.kind, d.app));
  assert.ok(haetteKleinereGereicht(
    [{ tex: "a", wert: 5, text: "5" }, { tex: "b", wert: 9, text: "9" }],
    { tex: "b", wert: 9, text: "9" }, { tex: "c", wert: 2, text: "2" },
  ));
});
