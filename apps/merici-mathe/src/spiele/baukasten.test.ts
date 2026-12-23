import test from "node:test";
import assert from "node:assert/strict";
import { BAUKASTEN_LIMIT, BAUKASTEN_STUFEN, baukastenHinweis, baukastenRunde, baukastenRunden, gleicheFunktion, gutSichtbar, kettenTex, wertKette, type BStufe } from "./baukasten";
import { seedRnd } from "./zufallslabor";

const STUFEN: BStufe[] = [1, 2, 3];

test("Baukasten: jede Stufe erzeugt über 200 Startwerte sichtbare Ziele ohne überflüssige Bausteine", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 200; seed++) {
    const r = baukastenRunde(s, seedRnd(seed));
    assert.ok(gutSichtbar(r.geheim));
    assert.equal(r.limit, BAUKASTEN_LIMIT[s]);
    assert.ok(r.geheim.length >= 2 && r.geheim.length <= r.limit, kettenTex(r.geheim));
    for (let i = 0; i < r.geheim.length; i++) {
      assert.ok(!gleicheFunktion(r.geheim, r.geheim.filter((_, j) => j !== i)), kettenTex(r.geheim));
    }
    assert.ok(gleicheFunktion(r.geheim, [...r.geheim]));
    assert.ok(baukastenHinweis(r.geheim, r.geheim.slice(0, -1)).length > 0);
  }
});

test("Baukasten: Stufen sind verschieden lang, die vier Runden einer Stufe sind verschieden", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 30; seed++) {
    const rs = baukastenRunden(s, seedRnd(seed));
    assert.equal(rs.length, BAUKASTEN_STUFEN[s].runden);
    assert.equal(new Set(rs.map((r) => kettenTex(r.geheim))).size, rs.length);
  }
  let lang = 0;
  for (let seed = 1; seed <= 100; seed++) if (baukastenRunde(3, seedRnd(seed)).geheim.length === 4) lang++;
  assert.ok(lang > 50);
});

test("Baukasten: andere Kette mit gleichem Graphen zählt (ln(x) + ln(2) gegen ln(2x))", () => {
  const a = [{ art: "mal", a: 2 }, { art: "ln" }] as const;
  const b = [{ art: "ln" }, { art: "plus", c: Math.log(2) }] as const;
  assert.ok(gleicheFunktion([...a], [...b]));
  assert.ok(Number.isNaN(wertKette([{ art: "ln" }], -1)));
});

test("Baukasten: große Werte gelten als definiert, der Hinweis erfindet keine Lücke", () => {
  const ziel = [{ art: "exp" }, { art: "plus", c: 1 }] as const;
  const meine = [{ art: "mal", a: 3 }, { art: "exp" }] as const;
  assert.ok(!Number.isNaN(wertKette([...meine], 6)));
  assert.doesNotMatch(baukastenHinweis([...ziel], [...meine]), /definiert/);
  assert.match(baukastenHinweis([{ art: "ln" }], [{ art: "quad" }]), /definiert/);
});
