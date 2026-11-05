// Regressionstest: die Erzeugung einer Aufgabe hängt nicht davon ab, wie oft der Block im Prozess schon erzeugt wurde.
// Früher schrieb die Nachbearbeitung (varMark, unmarkInPlace) beim ersten Aufruf gemeinsam genutzte Konstanten um
// (z. B. „x-Achse“ → „$x$-Achse“ in einer Optionsliste); der Fingerabdruck des ersten Aufrufs wich dann von allen späteren ab.
// Aufruf: npm run test:order (allein in einem frischen Prozess – der erste Aufruf ist der entscheidende)
import { test } from "node:test";
import assert from "node:assert/strict";
import { blockDefs, createRng, generateTask, taskFromSeed } from "./index";

/** Übungen, bei denen es auftrat (erste Aufrufe), und Übungen, die dieselben Konstanten nutzen */
const AFFECTED = [
  "parabel-y-nullstellen", "hyperbel-symmetrie-vorzeichen", "wurzelfkt-exponent-vergleich", "paramvar-streckung-spiegelung",
  "symm-graph-erkennen", "kurvendisk-komplett-kubik", "gauss-fehlersuche",
  "symm-exponenten", "symm-nachweis-rechnerisch", "symm-nutzen", "kurvendisk-komplett-grad4",
];

for (const id of AFFECTED) {
  test(`${id}: zweimal erzeugt gibt dieselbe Aufgabe und denselben Fingerabdruck`, () => {
    const def = blockDefs.find((item) => item.id === id);
    assert.ok(def, `Übung ${id} fehlt`);
    for (const level of def.levels) for (let s = 1; s <= 6; s++) {
      const seed = level * 1000 + s;
      const first = generateTask(def, level, createRng(seed));
      const second = generateTask(def, level, createRng(seed));
      assert.equal(second.key, first.key, `${id} L${level} #${seed}: Fingerabdruck`);
      assert.deepEqual(second, first, `${id} L${level} #${seed}: Aufgabe`);
      const seeded = taskFromSeed(def, level, seed);
      assert.equal(JSON.stringify(taskFromSeed(def, level, seed)), JSON.stringify(seeded), `${id} L${level} #${seed}: taskFromSeed`);
    }
  });
}

test("die Nachbearbeitung ändert keine gemeinsam genutzten Konstanten: Aufgabe ändert sich nicht, wenn eine andere Übung dazwischen erzeugt wird", () => {
  const def = blockDefs.find((item) => item.id === "symm-exponenten")!;
  const before = JSON.stringify(generateTask(def, 1, createRng(1001)));
  for (const id of AFFECTED) { const other = blockDefs.find((item) => item.id === id)!; for (const level of other.levels) generateTask(other, level, createRng(level * 1000 + 3)); }
  assert.equal(JSON.stringify(generateTask(def, 1, createRng(1001))), before);
});
