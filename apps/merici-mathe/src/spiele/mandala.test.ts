// Logik-Test Mandala-Maler: Jede Stufe erzeugt über 200 Vorbilder, die genau mit der besten Symmetrie und den erlaubten Tipps
// nachbaubar sind, mit keiner gröberen Symmetrie in der Tippzahl.
// Läuft mit: npx tsx --import ../../packages/luecken/src/logic/css-stub.mjs --test src/spiele/mandala.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { ALLE_MODI, bahn, bahnenZahl, besteSymmetrie, gleichZellen, LEER, mandalaRunde, probeModus, tippe, unterschied, zug, type Modus, type Stand } from "./mandala";
import { zufall } from "./zufall";

test("Bilder: Achsen, Punkt, Drehung im 6×6-Feld", () => {
  assert.deepEqual(bahn("V", 6, 0), [0, 5]);
  assert.deepEqual(bahn("H", 6, 0), [0, 30]);
  assert.deepEqual(bahn("VH", 6, 1).sort((a, b) => a - b), [1, 4, 31, 34]);
  assert.deepEqual(bahn("P", 6, 1).sort((a, b) => a - b), [1, 34]);
  assert.equal(bahn("R4", 8, 1).length, 4);
  assert.deepEqual(bahn("D", 8, 1).sort((a, b) => a - b), [1, 8]);
  assert.deepEqual(bahn("D", 8, 9), [9]);
});

test("Tippen färbt die ganze Bahn, Löschen ist frei", () => {
  const a = tippe("V", 6, new Set(), 7);
  assert.equal(a.zaehlt, true);
  assert.deepEqual([...a.zellen].sort((x, y) => x - y), [7, 10]);
  const b = tippe("V", 6, a.zellen, 10);
  assert.equal(b.zaehlt, false);
  assert.equal(b.zellen.size, 0);
});

test("Vertipper: Der letzte Tipp lässt sich zurücknehmen, die Runde bleibt gewinnbar", () => {
  for (let s = 1; s <= 600; s++) {
    const r = mandalaRunde(((s % 3) + 1) as 1 | 2 | 3, zufall(s * 97));
    const falsch = [...Array(r.n * r.n).keys()].find((i) => !r.zellen.has(i))!;
    let b: Stand = LEER;
    const tipp = (i: number) => { const t = zug(r.modus, r.n, r.tipps, b, i); b = t; return t.art; };
    assert.equal(tipp(falsch), "gefaerbt");
    assert.equal(tipp(falsch), "zurueck");
    assert.equal(b.tipps, 0);
    // auch als letzter Tipp: alle bis auf einen richtig, dann daneben, zurück, richtig
    for (const i of r.zellen) if (b.tipps < r.tipps - 1 && !b.zellen.has(i)) tipp(i);
    assert.equal(tipp(falsch), "gefaerbt");
    const offen = [...r.zellen].find((i) => !b.zellen.has(i))!;
    assert.equal(tipp(offen), "voll");
    assert.equal(tipp(falsch), "zurueck");
    tipp(offen);
    assert.equal(unterschied(b.zellen, r.zellen), 0);
    assert.equal(b.tipps, r.tipps);
  }
});

test("Zurück gibt es nur für den letzten Tipp", () => {
  let b: Stand = zug("V", 6, 3, LEER, 0);
  b = zug("V", 6, 3, b, 7);
  const c = zug("V", 6, 3, b, 0); // älterer Tipp: wird gelöscht, zählt weiter
  assert.equal(c.tipps, 2);
  assert.equal(c.letzter, null);
  assert.equal(zug("V", 6, 3, c, 7).tipps, 2); // danach ist auch der letzte fest
});

for (const stufe of [1, 2, 3] as const) {
  test(`Stufe ${stufe}: Vorbilder nachbaubar`, () => {
    const gesehen = new Set<Modus>();
    for (let s = 1; s <= 220; s++) {
      const r = mandalaRunde(stufe, zufall(s * 31337 + stufe));
      gesehen.add(r.modus);
      assert.ok(r.tipps >= 2 && r.tipps <= 5, `Tipps ${r.tipps}`);
      assert.ok(r.zellen.size >= 6 && r.zellen.size <= r.n * r.n * 0.6);
      // mit der besten Symmetrie: genau r.tipps Tipps
      let stand: ReadonlySet<number> = new Set();
      let tipps = 0;
      for (const i of r.zellen) {
        if (stand.has(i)) continue;
        const t = tippe(r.modus, r.n, stand, i);
        stand = t.zellen; if (t.zaehlt) tipps++;
      }
      assert.ok(gleichZellen(stand, r.zellen));
      assert.equal(tipps, r.tipps);
      // jede andere Symmetrie, die das Vorbild trifft, braucht mehr Tipps (sonst wäre die Aufgabe nicht eindeutig)
      for (const m of ALLE_MODI) {
        if (m === r.modus) continue;
        const k = bahnenZahl(m, r.n, r.zellen);
        if (k !== null) assert.ok(k >= r.tipps, `${m} braucht ${k} < ${r.tipps}`);
      }
      assert.equal(besteSymmetrie(r.n, r.zellen, r.modus).bausteine, r.tipps);
    }
    if (stufe === 3) assert.ok(gesehen.has("D") && gesehen.has("R4"));
    if (stufe === 1) assert.ok(gesehen.size >= 3);
  });
}

test("Probe nennt nie eine Symmetrie, die das Vorbild nicht hat (Wahl zwischen den Tipps gewechselt)", () => {
  for (const stufe of [1, 2, 3] as const) for (let seed = 1; seed <= 100; seed++) {
    const r = mandalaRunde(stufe, zufall(seed * 31));
    for (const wahl of r.waehlbar) assert.notEqual(bahnenZahl(probeModus(wahl, r.n, r.zellen, r.modus), r.n, r.zellen), null);
  }
});
