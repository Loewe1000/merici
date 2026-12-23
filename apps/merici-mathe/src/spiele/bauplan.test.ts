// Logik-Test Würfelstadt: Volumen und Oberfläche, Minimum- und Maximum-Werte, Aufträge lösbar, Rückmeldungen.
import test from "node:test";
import assert from "node:assert/strict";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import { MAX_GROSS_N, MAX_HOEHE, MIN_OBERFLAECHE, GROSS_AUFGABEN, GROESSE, aendere, belegt, kopie, verbot, auftragText, berechneMinimum, beurteile, erzeugeBauRunden, flaechen, maxOberflaeche, neuerPlan, oberflaeche, volumen, zufallsBau, zusammen, type Plan } from "./bauplan";
import { zufall } from "./zufall";

const turm = (...zeilen: number[][]): Plan => { const p = neuerPlan(); zeilen.forEach((z, y) => z.forEach((h, x) => { p[y][x] = h; })); return p; };

test("Volumen und Oberfläche bekannter Körper", () => {
  assert.equal(oberflaeche(turm([1])), 6);
  assert.equal(oberflaeche(turm([1, 1])), 10);
  assert.equal(oberflaeche(turm([2, 2], [2, 2])), 24);
  assert.equal(volumen(turm([2, 2], [2, 2])), 8);
  assert.equal(oberflaeche(turm([3, 3], [3, 3])), 32);
  assert.equal(oberflaeche(turm([4, 4, 4], [4, 4, 4])), 52);
  assert.equal(oberflaeche(turm([1, 1], [1, 0])), 14);
  assert.equal(oberflaeche(turm([1, 1, 1], [1, 0, 1], [1, 1, 1])), 8 * 2 + 12 + 4);
  assert.equal(oberflaeche(turm([5])), 22);
  assert.deepEqual(flaechen(turm([2, 1])), { oben: 2, unten: 2, vorne: 3, hinten: 3, links: 2, rechts: 2 });
});

test("Würfel setzen und wegnehmen mit Grenzen", () => {
  let p = neuerPlan();
  p = aendere(p, 1, 2, 1);
  assert.equal(p[2][1], 1);
  assert.equal(aendere(p, 0, 0, -1), p, "unter 0 geht nicht");
  for (let i = 0; i < 10; i++) p = aendere(p, 1, 2, 1);
  assert.equal(p[2][1], MAX_HOEHE);
});

test("Zusammenhang", () => {
  assert.equal(zusammen(neuerPlan()), false);
  assert.equal(zusammen(turm([1, 1])), true);
  assert.equal(zusammen(turm([1, 0], [0, 1])), false, "nur über Eck zählt nicht");
});

test("Minimum-Tabelle stimmt mit der Berechnung überein", () => {
  assert.deepEqual([...MIN_OBERFLAECHE], berechneMinimum(24));
});

test("Größte Oberfläche 4n + 2 ist auf dem Grundstück baubar", () => {
  const weg: [number, number][] = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3]];
  let p = neuerPlan();
  for (let n = 1; n <= MAX_GROSS_N; n++) {
    p = aendere(p, weg[n - 1][0], weg[n - 1][1], 1);
    assert.ok(zusammen(p));
    assert.equal(oberflaeche(p), maxOberflaeche(n));
  }
});

test("Zufallsbau liegt zwischen Minimum und Maximum", () => {
  const rnd = zufall(4);
  for (let v = 1; v <= 24; v++) for (let i = 0; i < 20; i++) {
    const p = zufallsBau(rnd, v);
    assert.equal(volumen(p), v);
    assert.ok(zusammen(p));
    assert.ok(oberflaeche(p) >= MIN_OBERFLAECHE[v] && oberflaeche(p) <= maxOberflaeche(v));
  }
});

for (const stufe of [1, 2, 3] as GegnerStufe[]) {
  test(`Würfelstadt Stufe ${stufe}: Aufträge sauber, Urteile stimmen`, () => {
    for (let seed = 1; seed <= 100; seed++) {
      const runden = erzeugeBauRunden(stufe, zufall(seed * 31));
      for (const r of runden) {
        const a = r.auftrag;
        assert.ok(!/—| – /.test(auftragText(r)));
        assert.equal(r.zeigeOberflaeche, stufe !== 3);
        if (a.art === "genau") assert.ok(a.o >= MIN_OBERFLAECHE[a.v] + 2 && a.o < maxOberflaeche(a.v));
        if (a.art === "plan") assert.equal(beurteile(r, a.plan).ok, true);
        const leer = beurteile(r, neuerPlan());
        assert.ok(!leer.ok && !leer.kostet);
        const rnd = zufall(seed);
        for (let k = 0; k < 20; k++) {
          const p = zufallsBau(rnd, a.v);
          const o = oberflaeche(p);
          const u = beurteile(r, p, o);
          const soll = a.art === "genau" ? o === a.o : a.art === "minimal" ? o === a.min : a.art === "maximal" ? o === a.max && belegt(p) <= a.felder && p.flat().every((h) => h <= a.deckel) : JSON.stringify(p) === JSON.stringify(a.plan);
          assert.equal(u.ok, soll);
          const text = u.ok ? u.text : u.hinweis;
          assert.ok(text.length > 20 && !/—| – /.test(text), text);
          if (!r.zeigeOberflaeche) {
            const f = beurteile(r, p, o + 2);
            assert.ok(!f.ok && f.kostet && f.zaehlfehler);
            const ohne = beurteile(r, p);
            assert.ok(!ohne.ok && !ohne.kostet);
          }
        }
      }
    }
  });
}

/** alle Häuser aus v Würfeln auf höchstens k Feldern mit Türmen bis 2 */
function* haeuser(v: number, k: number, ab = 0, p: Plan = neuerPlan(), rest = v, frei = k): Generator<Plan> {
  if (rest === 0) { yield p; return; }
  if (frei === 0 || rest > 2 * frei) return;
  for (let i = ab; i < GROESSE * GROESSE; i++) for (const h of [1, 2]) {
    if (h > rest) continue;
    const q = kopie(p);
    q[Math.floor(i / GROESSE)][i % GROESSE] = h;
    yield* haeuser(v, k, i + 1, q, rest - h, frei - 1);
  }
}

test("Große Oberfläche mit Grenzen ist baubar, aber nicht mit jedem Haus", () => {
  for (const [v, k] of [...GROSS_AUFGABEN[1], ...GROSS_AUFGABEN[2]]) {
    let gut = 0, schlecht = 0;
    for (const p of haeuser(v, k)) {
      if (!zusammen(p)) continue;
      if (oberflaeche(p) === maxOberflaeche(v)) gut++; else schlecht++;
      if (gut && schlecht) break;
    }
    assert.ok(gut > 0 && schlecht > 0, `${v} Würfel, ${k} Felder`);
  }
});

test("Grenzen beim Bauen", () => {
  const r = erzeugeBauRunden(1, zufall(3)).find((x) => x.auftrag.art === "maximal")!;
  assert.equal(verbot(r, neuerPlan(), 0, 0), null);
  assert.ok(verbot(r, turm([2]), 0, 0));
  assert.ok(verbot(r, turm([1, 1, 1, 1], [1]), 2, 2));
});
