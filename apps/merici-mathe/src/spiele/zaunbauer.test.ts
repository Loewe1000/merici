// Logik-Test Zaunbauer: Aufgaben haben eine eindeutige beste Form im Inneren der Auswahl, Hinweise sind sauber.
import test from "node:test";
import assert from "node:assert/strict";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import { auftragText, beurteile, erzeugeZaunRunden, messe } from "./zaunbauer";
import { zufall } from "./zufall";

for (const stufe of [1, 2, 3] as GegnerStufe[]) {
  test(`Zaunbauer Stufe ${stufe}: Runden sauber`, () => {
    for (let seed = 1; seed <= 50; seed++) {
      const runden = erzeugeZaunRunden(stufe, zufall(seed * 13));
      assert.equal(runden.length, 3);
      assert.equal(new Set(runden.map((r) => r.vorgabe)).size, 3);
      for (const r of runden) {
        assert.ok(r.optionen.length >= 5, `nur ${r.optionen.length} Optionen bei ${r.vorgabe}`);
        assert.ok(r.beste.length >= 1 && r.beste.length <= 2);
        // die beste Form liegt im Inneren, nicht am Rand der Schieberauswahl
        for (const i of r.beste) assert.ok(i > 0 && i < r.optionen.length - 1);
        for (const o of r.optionen) {
          if (r.modus === "umfang") assert.equal(2 * (o.a + o.b), r.vorgabe + (r.tor ?? 0));
          if (r.modus === "ecke") assert.equal(o.a + o.b, r.vorgabe);
          if (r.modus === "flaecheWand") { assert.equal(o.a * o.b, r.vorgabe); assert.equal(o.zaun, 2 * o.a + o.b); }
          if (r.modus === "hauswand") assert.equal(2 * o.a + o.b, r.vorgabe);
          if (r.modus === "flaeche") { assert.equal(o.a * o.b, r.vorgabe); assert.equal(o.zaun, 2 * (o.a + o.b)); }
        }
        assert.ok(!/—| – /.test(auftragText(r)));
        r.optionen.forEach((_, i) => {
          const u = beurteile(r, i, []);
          assert.equal(u.ok, r.beste.includes(i));
          const text = u.ok ? u.text : u.hinweis;
          assert.ok(text.length > 20 && !/—| – /.test(text), text);
          if (!u.ok) for (const b of r.beste) assert.ok(!text.includes(`${r.optionen[b].a} m mal ${r.optionen[b].b} m`));
        });
      }
    }
  });
}

test("Messen: nur neue Rechtecke zählen, höchstens so viele wie erlaubt", () => {
  let g: readonly number[] = [];
  g = messe(g, 3, 2); g = messe(g, 3, 2); g = messe(g, 5, 2); g = messe(g, 7, 2);
  assert.deepEqual(g, [3, 5]);
});

test("bekannte Werte", () => {
  const [r] = erzeugeZaunRunden(1, () => 0.3);
  assert.ok(r.optionen.length > 5);
});

test("Die Regel wird erst in der dritten Runde genannt, die dritte Runde ist eine Abwandlung", () => {
  for (const stufe of [1, 2, 3] as GegnerStufe[]) for (let seed = 1; seed <= 50; seed++) {
    const runden = erzeugeZaunRunden(stufe, zufall(seed * 7));
    runden.forEach((r, k) => {
      const u = beurteile(r, r.beste[0], []);
      assert.ok(u.ok);
      assert.equal(u.text.includes("Entdeckt"), k === 2);
    });
    assert.ok(stufe === 1 ? runden[2].tor === 2 : runden[2].modus === (stufe === 2 ? "ecke" : "flaecheWand"));
  }
});
