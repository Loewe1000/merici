// Logik-Test Flächen-Domino: jede Stufe erzeugt über 250 Startwerte saubere, eindeutige Runden.
import test from "node:test";
import assert from "node:assert/strict";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import { erzeugeRunde, pruefeRunde } from "./domino";
import { FLAECHEN_DOMINO } from "./flaechenDomino";
import { zufall } from "./zufall";

for (const stufe of [1, 2, 3] as GegnerStufe[]) {
  test(`${FLAECHEN_DOMINO.id} Stufe ${stufe}: 250 saubere Runden`, () => {
    const spez = FLAECHEN_DOMINO.spez[stufe];
    for (let seed = 1; seed <= 250; seed++) {
      const r = erzeugeRunde(FLAECHEN_DOMINO, stufe, zufall(seed * 7919));
      assert.deepEqual(pruefeRunde(r, spez), [], `Seed ${seed}`);
      for (const s of [r.start, ...r.vorrat]) for (const t of [s.links.text, s.rechts.text]) assert.ok(!/—| – /.test(t), t);
      const abl = r.vorrat.find((s) => s.ablenker);
      if (abl) { const h = r.warum(r.start.rechts, abl.links); assert.ok(h.length > 10 && !/—| – /.test(h)); }
    }
  });
}

test("Hinweise unterscheiden Fläche und Umfang", () => {
  const f = { text: "24 cm²", wert: "F:24" }, u = { text: "22 cm", wert: "U:22" }, f2 = { text: "20 cm²", wert: "F:20" };
  assert.match(FLAECHEN_DOMINO.warum(f, u), /Einheit/);
  assert.match(FLAECHEN_DOMINO.warum(f, f2), /Flächen/);
  assert.match(FLAECHEN_DOMINO.warum(u, { text: "x", wert: "U:3" }), /Umfänge/);
});
