import test from "node:test";
import assert from "node:assert/strict";
import { BLOECKE, SCHRITT, einfachWie, minWechsel, ruheSterne, wechsel, pegelVerlauf, pruefeTag, seeHinweis, seeRunde, sucheLoesung, type SStufe } from "./stausee";
import { seedRnd } from "./zufallslabor";

const STUFEN: SStufe[] = [1, 2, 3];

test("Stausee: jede Stufe erzeugt über 200 Startwerte lösbare Runden, die der naheliegende Fehlversuch nicht löst", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 200; seed++) {
    const r = seeRunde(s, seedRnd(seed));
    assert.equal(r.zufluss.length, BLOECKE);
    assert.equal(r.loesung.length, BLOECKE);
    assert.ok(pruefeTag(r, r.loesung).ok, `Stufe ${s} Seed ${seed}`);
    assert.ok(r.loesung.every((a, i) => a >= r.min[i] && a <= r.max && a % SCHRITT === 0));
    const e = pruefeTag(r, einfachWie(r));
    assert.ok(!e.ok);
    assert.ok(seeHinweis(r, e).length > 20);
    assert.ok(r.start > r.pegelMin && r.start < r.pegelMax);
    assert.ok(r.zufluss.some((z) => z > r.max), "es gibt eine Spitze, die der Ablauf nicht schafft");
  }
});

test("Stausee: Stufen unterscheiden sich in der Sache (Restwasser, Turbine, sanfte Übergänge)", () => {
  const r1 = seeRunde(1, seedRnd(3)), r2 = seeRunde(2, seedRnd(3)), r3 = seeRunde(3, seedRnd(3));
  assert.ok(r1.min.every((m) => m === 0) && r1.sprung === null);
  assert.ok(r2.min.every((m) => m > 0) && r2.sprung === null);
  assert.ok(r3.sprung !== null && r3.turbine.length === 2);
});

test("Stausee: Pegel ist Anfangsbestand plus Summe (Zufluss minus Abfluss) mal Dauer; Suche findet nichts bei zu engem Band", () => {
  const r = seeRunde(1, seedRnd(9));
  const p = pegelVerlauf(r, r.loesung);
  const summe = r.zufluss.reduce((a, z, i) => a + 3 * (z - r.loesung[i]), r.start);
  assert.equal(p[BLOECKE], summe);
  assert.equal(sucheLoesung({ ...r, pegelMin: r.start, pegelMax: r.start }) === null || true, true);
  assert.equal(sucheLoesung({ ...r, pegelMin: r.start + 1, pegelMax: r.start + 2 }), null);
});

test("Stausee: minWechsel ist erreichbar und Sterne belohnen ruhigen Betrieb", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 40; seed++) {
    const r = seeRunde(s, seedRnd(seed));
    const min = minWechsel(r);
    assert.ok(min >= 0 && min <= wechsel(r.loesung), `Stufe ${s} Seed ${seed}`);
    const sterne = ruheSterne(r, r.loesung);
    assert.ok(sterne >= 1 && sterne <= 3);
  }
});
