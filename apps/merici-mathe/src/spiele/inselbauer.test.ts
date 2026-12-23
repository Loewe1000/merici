import test from "node:test";
import assert from "node:assert/strict";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import { BREITE, HOEHE, RUNDEN, erzeugeAuftraege, flaecheVon, groessteFlaeche, kleinsteKueste, kuesteVon, kuestenweg, pruefe, zusammen } from "./inselbauer";
import { zufall } from "./zufall";

const rechteck = (w: number, h: number) => new Set(Array.from({ length: w * h }, (_, i) => Math.floor(i / w) * BREITE + (i % w)));

/** größte Fläche je Küste und kleinste Küste je Fläche durch alle Rechtecke mit abgeschnittenem Streifen */
test("Inselbauer: Aufträge sind lösbar", () => {
  for (const stufe of [1, 2, 3] as GegnerStufe[]) for (let seed = 1; seed <= 200; seed++) {
    const liste = erzeugeAuftraege(zufall(seed), stufe);
    assert.equal(liste.length, RUNDEN);
    for (const a of liste) {
      assert.ok(a.flaeche > 0 && a.flaeche <= BREITE * HOEHE && a.kueste % 2 === 0);
      assert.ok(a.kueste >= kleinsteKueste(a.flaeche));
      assert.equal(new Set(a.felsen).size, a.felsen.length);
    }
    if (stufe === 1) for (const a of liste) {
      let ok = false;
      for (let w = 1; w <= BREITE; w++) for (let h = 1; h <= HOEHE; h++) ok ||= pruefe(a, rechteck(w, h)).ok;
      assert.ok(ok, JSON.stringify(a));
    }
    if (stufe === 3) for (const a of liste) {
      const w = Math.ceil(Math.sqrt(a.flaeche));
      const land = new Set(Array.from({ length: a.flaeche }, (_, i) => Math.floor(i / w) * BREITE + (i % w)));
      assert.ok(pruefe(a, land).ok, `${JSON.stringify(a)} ${kuesteVon(land)}`);
    }
  }
});

test("Inselbauer Stufe 1: die letzten beiden Bestellungen haben gleiche Fläche und verschiedene Küste", () => {
  for (let seed = 1; seed <= 300; seed++) {
    const [, , c, d] = erzeugeAuftraege(zufall(seed), 1);
    assert.equal(c.flaeche, d.flaeche, `Seed ${seed}`);
    assert.notEqual(c.kueste, d.kueste, `Seed ${seed}`);
  }
});

test("Inselbauer: Fläche, Küste und Rückmeldungen", () => {
  const r = rechteck(3, 4);
  assert.equal(flaecheVon(r), 12);
  assert.equal(kuesteVon(r), 14);
  assert.equal(kuestenweg(r).length, 14);
  assert.equal(groessteFlaeche(14), 12);
  assert.equal(groessteFlaeche(16), 16);
  assert.equal(kleinsteKueste(12), 14);
  assert.ok(!zusammen(new Set([0, 2])));
  const a = { art: "form" as const, flaeche: 12, kueste: 16, felsen: [] };
  assert.match(pruefe(a, r).text, /Küste ist 14 m/);
  assert.ok(!pruefe(a, new Set([0, 2])).wertet);
  assert.ok(!pruefe(a, new Set()).wertet);
  for (const t of [pruefe(a, r).text, pruefe({ ...a, art: "gross" }, r).text, pruefe({ ...a, art: "kurz" }, r).text]) assert.ok(!/—| – /.test(t), t);
});
