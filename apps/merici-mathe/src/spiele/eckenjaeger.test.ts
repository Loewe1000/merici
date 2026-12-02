// Logik-Test Eckenjäger: Figuren erkennen, Runden lösbar, Lösungsmengen passend, Hinweise nennen nie die Lösung.
import test from "node:test";
import assert from "node:assert/strict";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import { aufgabeText, erzeugeEckenRunden, nenne, pruefeEcke, viereck, type Pt } from "./eckenjaeger";
import { zufall } from "./zufall";

const art = (ps: Pt[]) => { const q = viereck(ps); return q ? nenne(q) : null; };

test("Figuren erkennen", () => {
  assert.equal(art([[0, 0], [4, 0], [4, 3], [0, 3]]), "Rechteck");
  assert.equal(art([[0, 0], [3, 0], [3, 3], [0, 3]]), "Quadrat");
  assert.equal(art([[0, 0], [4, 0], [5, 2], [1, 2]]), "Parallelogramm");
  assert.equal(art([[0, 0], [3, 1], [4, 4], [1, 3]]), "Raute");
  assert.equal(art([[0, 2], [2, 0], [5, 2], [2, 4]]), "Drachen");
  assert.equal(art([[0, 0], [4, 0], [3, 2], [1, 2]]), "Trapez");
  assert.equal(art([[0, 0], [5, 0], [4, 3], [1, 2]]), "Viereck");
  assert.equal(art([[0, 0], [2, 2], [4, 4], [1, 5]]), null);
  assert.equal(art([[0, 0], [4, 0], [2, 1], [2, 3]]), null);
});

for (const stufe of [1, 2, 3] as GegnerStufe[]) {
  test(`Eckenjäger Stufe ${stufe}: 120 Spiele mit lösbaren Runden`, () => {
    for (let seed = 1; seed <= 120; seed++) {
      const runden = erzeugeEckenRunden(stufe, zufall(seed * 7919));
      assert.equal(runden.length, 4);
      for (const r of runden) {
        assert.ok(r.loesungen.length >= 1 && r.loesungen.length <= 3, `Seed ${seed}: ${r.loesungen.length} Lösungen`);
        assert.ok(r.verlangt >= 1 && r.verlangt <= r.loesungen.length);
        for (const d of r.loesungen) assert.equal(pruefeEcke(r, d).ok, true);
        assert.ok(aufgabeText(r).length > 20 && !/—| – /.test(aufgabeText(r)));
        // jeder andere Gitterpunkt: kein Treffer, Hinweis ohne Gedankenstrich und ohne Koordinaten der Lösung
        for (let x = 0; x <= r.n; x++) for (let y = 0; y <= r.n; y++) {
          const p = pruefeEcke(r, [x, y]);
          const istLoesung = r.loesungen.some((l) => l[0] === x && l[1] === y);
          assert.equal(p.ok, istLoesung);
          if (!p.ok) {
            assert.ok(p.hinweis.length > 15 && !/—| – /.test(p.hinweis), p.hinweis);
            for (const l of r.loesungen) assert.ok(!p.hinweis.includes(`${l[0]}|${l[1]}`));
          }
        }
      }
    }
  });
}

test("Stufe 1: Seiten parallel zu den Achsen; Stufe 3: Parallelogramm hat drei Möglichkeiten", () => {
  const r1 = erzeugeEckenRunden(1, zufall(3));
  for (const r of r1) assert.equal(r.loesungen.length, 1);
  const r3 = erzeugeEckenRunden(3, zufall(9));
  assert.equal(r3[3].figur, "Parallelogramm");
  assert.equal(r3[3].verlangt, 3);
});
