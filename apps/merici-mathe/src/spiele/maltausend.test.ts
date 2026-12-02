import test from "node:test";
import assert from "node:assert/strict";
import type { Sitz } from "@schule/kern/src/spiele/types";
import { MAL_VARIANTEN, maltausend, sichereUntergrenze, sofortGrenze, verlierZahlen, type MalStand } from "./maltausend";
import { zufall } from "./zufall";

function partie(variante: string, stufe0: 1 | 2 | 3, stufe1: 1 | 2 | 3, beginnt: Sitz, seed: number) {
  const rnd = zufall(seed);
  let s: MalStand = maltausend.start(variante, rnd, beginnt);
  for (let i = 0; i < 100 && maltausend.sieger(s) === null; i++) {
    const sitz = maltausend.amZug(s) as Sitz;
    const z = maltausend.appZug(s, sitz, sitz === 0 ? stufe0 : stufe1, rnd);
    const neu = maltausend.zug(s, sitz, z);
    assert.ok(typeof neu !== "string", String(neu));
    s = neu;
  }
  return s;
}

test("Mal-Tausend: Grenzen für 1000 mit Faktoren 2 bis 9 (112, 56 bis 111, 4 bis 6)", () => {
  const v = MAL_VARIANTEN.tausend;
  assert.equal(sofortGrenze(v.ziel, v.faktoren), 112);
  assert.equal(sichereUntergrenze(v.ziel, v.faktoren), 56);
  const l = verlierZahlen(v.ziel, v.faktoren);
  for (let n = 56; n <= 111; n++) assert.ok(l[n], `${n} muss verlieren`);
  assert.ok(!l[112] && !l[999] && !l[55] && !l[7]);
  for (const n of [4, 5, 6]) assert.ok(l[n], `${n} muss verlieren`);
  assert.ok(!l[1] && !l[2] && !l[3]);
  // Der Anfänger gewinnt mit 4, 5 oder 6
  for (const f of [4, 5, 6]) assert.ok(l[1 * f]);
});

test("Mal-Tausend: perfekte App schlägt Anfänger-App und wirft nie ein ungültiges Ergebnis", () => {
  for (const variante of Object.keys(MAL_VARIANTEN)) {
    for (let seed = 1; seed <= 200; seed++) {
      const s = partie(variante, 3, 1, (seed % 2) as Sitz, seed);
      assert.ok(s.sieger !== null && s.zahl >= s.ziel);
      const v = MAL_VARIANTEN[variante];
      const startGewinnt = !verlierZahlen(v.ziel, v.faktoren)[v.start];
      // wer am Anfang eine Gewinnstellung hat und perfekt spielt, gewinnt immer
      const perfektSitz: Sitz = startGewinnt ? ((seed % 2) as Sitz) : ((1 - (seed % 2)) as Sitz);
      const s2 = partie(variante, perfektSitz === 0 ? 3 : 1, perfektSitz === 1 ? 3 : 1, (seed % 2) as Sitz, seed);
      if (startGewinnt) assert.equal(s2.sieger, perfektSitz);
    }
  }
});

test("Mal-Tausend: ungültige Züge bekommen eine Rückmeldung", () => {
  const s = maltausend.start("tausend", Math.random, 0);
  assert.match(maltausend.zug(s, 0, { mal: 1 }) as string, /Erlaubt sind 2, 3/);
  assert.match(maltausend.zug(s, 0, { mal: 10 }) as string, /Erlaubt sind/);
  assert.equal(maltausend.zug(s, 1, { mal: 2 }), "Du bist gerade nicht dran.");
  const s2 = maltausend.zug(s, 0, { mal: 5 }) as MalStand;
  assert.equal(s2.zahl, 5);
  assert.equal(s2.amZug, 1);
});
