import test from "node:test";
import assert from "node:assert/strict";
import type { Sitz } from "@schule/kern/src/spiele/types";
import { DUELL_VARIANTEN, alleBrueche, erlaubte, kuerze, seiten, ungueltig, zwischenduell, type DuellStand } from "./zwischenduell";
import { zufall } from "./zufall";

function partie(variante: string, st0: 1 | 2 | 3, st1: 1 | 2 | 3, beginnt: Sitz, seed: number) {
  const rnd = zufall(seed);
  let s: DuellStand = zwischenduell.start(variante, rnd, beginnt);
  for (let i = 0; i < 200 && zwischenduell.sieger(s) === null; i++) {
    const sitz = zwischenduell.amZug(s) as Sitz;
    const z = zwischenduell.appZug(s, sitz, sitz === 0 ? st0 : st1, rnd);
    const neu = zwischenduell.zug(s, sitz, z);
    assert.ok(typeof neu !== "string", String(neu));
    s = neu;
  }
  return s;
}

test("Zwischen-Duell: Anzahl der Brüche ist immer ungerade (11, 31, 45)", () => {
  assert.deepEqual(Object.values(DUELL_VARIANTEN).map((v) => alleBrueche(v.nenner).length), [11, 31, 45]);
  for (let n = 2; n <= 20; n++) assert.equal(alleBrueche(n).length % 2, 1);
});

test("Zwischen-Duell: perfekte Seite gewinnt immer, wenn sie anfängt; Spiele enden", () => {
  for (const v of Object.keys(DUELL_VARIANTEN)) for (let seed = 1; seed <= 200; seed++) {
    const s = partie(v, 3, 1, 0, seed);
    assert.equal(s.sieger, 0, `${v} seed ${seed}`);
    // auch Stufe 3 gegen Stufe 3: der Anfänger gewinnt
    assert.equal(partie(v, 3, 3, 0, seed).sieger, 0);
    // und wer als Zweiter perfekt spielt, gewinnt nur, wenn der Anfänger Fehler macht: das Spiel endet trotzdem immer
    assert.ok(partie(v, 1, 3, 0, seed).sieger !== null);
  }
});

test("Zwischen-Duell: Regeln, Kürzen und Rückmeldungen", () => {
  let s = zwischenduell.start("sechs", Math.random, 0);
  assert.match(zwischenduell.zug(s, 0, { p: 1, q: 7 }) as string, /höchstens 6/);
  assert.match(zwischenduell.zug(s, 0, { p: 6, q: 5 }) as string, /nicht zwischen 0 und 1/);
  assert.equal(zwischenduell.zug(s, 1, { p: 1, q: 2 }), "Du bist gerade nicht dran.");
  s = zwischenduell.zug(s, 0, { p: 2, q: 4 }) as DuellStand; // wird zu 1/2 gekürzt
  assert.deepEqual(s.genannt, [{ p: 1, q: 2 }]);
  assert.deepEqual([s.lo, s.hi], [{ p: 0, q: 1 }, { p: 1, q: 1 }]);
  assert.match(zwischenduell.zug(s, 1, { p: 3, q: 6 }) as string, /schon genannt/);
  s = zwischenduell.zug(s, 1, { p: 1, q: 3 }) as DuellStand;
  assert.deepEqual([s.lo, s.hi], [{ p: 0, q: 1 }, { p: 1, q: 2 }]);
  const w1 = zwischenduell.zug(s, 0, { p: 2, q: 3 }) as DuellStand;
  assert.match(w1.meldung?.text ?? "", /liegt nicht in der Lücke zwischen 0 und 1\/2.*verfällt/);
  assert.equal(w1.amZug, 0);
  assert.deepEqual(w1.genannt, s.genannt);
  const w2 = zwischenduell.zug(w1, 0, { p: 3, q: 4 }) as DuellStand;
  assert.equal(w2.amZug, 1);
  assert.match(w2.meldung?.text ?? "", /Dein Zug verfällt/);
  assert.equal(w2.verlauf.length, s.verlauf.length);
  assert.match(ungueltig(s, { p: 1, q: 3 }) as string, /schon genannt/);
  assert.deepEqual(kuerze({ p: 4, q: 6 }), { p: 2, q: 3 });
  assert.ok(erlaubte(s).every((b) => b.q <= 6));
  const [l, r] = seiten(s, { p: 1, q: 4 });
  assert.ok(l + r + 1 <= erlaubte(s).length);
});
