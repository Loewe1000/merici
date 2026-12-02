import test from "node:test";
import assert from "node:assert/strict";
import { seedRnd as zufall } from "./zufallslabor";
import { neuerFall, pruefeTafel, pruefeTaeter, summe, zaehleLoesungen, type GruppenNr, type Stufe } from "./vierfeldfall";

const STUFEN: Stufe[] = [1, 2, 3];

test("Kommissar Vierfeld: jeder Fall hat genau eine Tafel und genau einen Täter", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 200; seed++) {
    const f = neuerFall(s, zufall(seed), seed);
    assert.equal(summe(f.loesung), f.n);
    assert.equal(f.hinweise.length, s === 3 ? 4 : 3);
    if (s === 2) assert.ok(!f.hinweise.some((h) => h.text.includes("aller Personen")));
    assert.equal(zaehleLoesungen(f.n, f.hinweise), 1);
    assert.ok(f.hinweise.every((h) => h.ok(f.loesung)));
    if (s >= 2) assert.ok(f.hinweise.some((h) => h.prozent));
    if (s === 1) assert.ok(f.hinweise.every((h) => !h.prozent));
    if (s === 3) assert.ok(f.hinweise.filter((h) => h.prozent).length >= 2);
    assert.deepEqual(pruefeTafel(f, f.loesung), { ok: true });
    const gruppen: GruppenNr[] = [0, 1, 2, 3];
    const richtige = gruppen.filter((g) => f.zeugeOk(g, f.loesung));
    assert.deepEqual(richtige, [f.taeter]);
    assert.deepEqual(pruefeTaeter(f, f.taeter), { ok: true });
    assert.ok(gruppen.filter((g) => g !== f.taeter).every((g) => !pruefeTaeter(f, g).ok));
    // alle Texte ohne Gedankenstrich
    assert.ok(f.hinweise.every((h) => !h.text.includes("—") && !h.text.includes(" – ")));
  }
});

test("Kommissar Vierfeld: falsche Tafeln bekommen eine Rückmeldung ohne die Lösung", () => {
  const f = neuerFall(2, zufall(5), 0);
  const l = f.loesung;
  const u1 = pruefeTafel(f, { ...l, a: l.a + 1 });
  assert.ok(!u1.ok && u1.hinweis.includes(String(f.n)));
  const u2 = pruefeTafel(f, { a: l.a + 1, b: l.b - 1, c: l.c, d: l.d });
  assert.ok(!u2.ok);
  const u3 = pruefeTafel(f, { a: null, b: 1, c: 2, d: 3 });
  assert.ok(!u3.ok);
});
