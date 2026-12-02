// Logik-Test Bauplan-Baumeister: Volumen und Oberfläche, Minimum-Tabelle gegen die Berechnung, Aufträge lösbar.
import test from "node:test";
import assert from "node:assert/strict";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import { MAX_HOEHE, MIN_OBERFLAECHE, aendere, auftragText, berechneMinimum, beurteile, erzeugeBauRunden, neuerPlan, oberflaeche, volumen, zufallsBau, type Plan } from "./bauplan";
import { zufall } from "./zufall";

const turm = (...zeilen: number[][]): Plan => { const p = neuerPlan(); zeilen.forEach((z, y) => z.forEach((h, x) => { p[y][x] = h; })); return p; };

test("Volumen und Oberfläche bekannter Körper", () => {
  assert.equal(oberflaeche(turm([1])), 6);
  assert.equal(oberflaeche(turm([1, 1])), 10);
  assert.equal(oberflaeche(turm([2, 2], [2, 2])), 24);
  assert.equal(volumen(turm([2, 2], [2, 2])), 8);
  assert.equal(oberflaeche(turm([3, 3], [3, 3])), 32);
  assert.equal(oberflaeche(turm([4, 4, 4], [4, 4, 4])), 52);
  // L-Form aus 3 Würfeln: 14, Mulde zählt mit: Ring aus 8 Würfeln
  assert.equal(oberflaeche(turm([1, 1], [1, 0])), 14);
  assert.equal(oberflaeche(turm([1, 1, 1], [1, 0, 1], [1, 1, 1])), 8 * 2 + 12 + 4);
  // Turm 1 mal 1 mal 5
  assert.equal(oberflaeche(turm([5])), 22);
});

test("Würfel setzen und wegnehmen mit Grenzen", () => {
  let p = neuerPlan();
  p = aendere(p, 1, 2, 1);
  assert.equal(p[2][1], 1);
  assert.equal(aendere(p, 0, 0, -1), p, "unter 0 geht nicht");
  for (let i = 0; i < 10; i++) p = aendere(p, 1, 2, 1);
  assert.equal(p[2][1], MAX_HOEHE);
});

test("Minimum-Tabelle stimmt mit der Berechnung überein", () => {
  const t = berechneMinimum(24);
  assert.deepEqual([...MIN_OBERFLAECHE], t);
});

test("Zufallsbau passt zum Minimum", () => {
  const rnd = zufall(4);
  for (let v = 1; v <= 24; v++) for (let i = 0; i < 20; i++) {
    const p = zufallsBau(rnd, v);
    assert.equal(volumen(p), v);
    assert.ok(oberflaeche(p) >= MIN_OBERFLAECHE[v]);
  }
});

for (const stufe of [1, 2, 3] as GegnerStufe[]) {
  test(`Bauplan Stufe ${stufe}: Aufträge sauber, falsche Bauten bekommen Hinweise ohne Gedankenstriche`, () => {
    for (let seed = 1; seed <= 100; seed++) {
      const runden = erzeugeBauRunden(stufe, zufall(seed * 31));
      const schon = new Set<string>();
      for (const r of runden) {
        assert.ok(!/—| – /.test(auftragText(r)));
        const key = JSON.stringify(r.auftrag);
        assert.ok(!schon.has(key)); schon.add(key);
        assert.equal(r.zeigeOberflaeche, stufe !== 3);
        const a = r.auftrag;
        if (a.art === "genau") assert.ok(a.o >= MIN_OBERFLAECHE[a.v] + 2, "Auftrag nicht minimal");
        // ein Bau mit falschem Volumen und einer mit richtigem Volumen, aber falscher Oberfläche
        const leer = beurteile(r, neuerPlan());
        assert.equal(leer.ok, false);
        const rnd = zufall(seed);
        for (let k = 0; k < 20; k++) {
          const p = zufallsBau(rnd, a.v);
          const u = beurteile(r, p);
          const soll = a.art === "genau" ? oberflaeche(p) === a.o : oberflaeche(p) === a.min;
          assert.equal(u.ok, soll);
          const text = u.ok ? u.text : u.hinweis;
          assert.ok(text.length > 20 && !/—| – /.test(text), text);
        }
      }
    }
  });
}

test("Stufe 2: Minimum ist erreichbar (Quader)", () => {
  assert.equal(oberflaeche(turm([3, 3], [3, 3])), MIN_OBERFLAECHE[12]);
  assert.equal(oberflaeche(turm([2, 2, 2], [2, 2, 2], [2, 2, 2])) - 0, 2 * 9 + 24);
});
