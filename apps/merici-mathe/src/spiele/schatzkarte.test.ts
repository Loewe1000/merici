// Läuft mit: npx tsx --test src/spiele/schatzkarte.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { erzeugeSchatzRunde, jederNoetig, rundenArten, liegtAuf, ortAus, pruefeBau, pruefeGrabung, pruefeZusatz, schnittpunkte, schnittpunkteAufKarte, fahnenMuenzen, fruehTreffer, type Bau, type Ort, type ObjektId } from "./schatzkarte";
import { zufall } from "./zufall";

test("Schnittpunkte von Gerade, Kreis und Strahl", () => {
  const g1: Ort = { typ: "gerade", p: [0, 0], d: [1, 1] };
  const g2: Ort = { typ: "gerade", p: [0, 4], d: [1, -1] };
  assert.deepEqual(schnittpunkte(g1, g2).map((p) => p.map((x) => Math.round(x * 1e6) / 1e6)), [[2, 2]]);
  const k: Ort = { typ: "kreis", m: [0, 0], r: 5 };
  const waag: Ort = { typ: "gerade", p: [0, 3], d: [1, 0] };
  assert.equal(schnittpunkte(k, waag).length, 2);
  const strahl: Ort = { typ: "gerade", p: [0, 3], d: [1, 0], halb: true };
  assert.equal(schnittpunkte(k, strahl).length, 1);
  assert.ok(liegtAuf(k, [3, 4]));
});

const IDS: ObjektId[] = ["eiche", "brunnen", "huette"];

for (const stufe of [1, 2, 3] as const) {
  test(`Stufe ${stufe}: 200 Schatzkarten sind eindeutig lösbar`, () => {
    for (let s = 1; s <= 200; s++) {
      const muster = rundenArten(stufe, zufall(s))[s % 3];
      const r = erzeugeSchatzRunde(stufe, zufall(s), muster);
      if (stufe === 3) assert.ok(jederNoetig(r.hinweise.map((h) => ortAus(r, h.loesung)), r.schatz), "jeder Hinweis wird gebraucht");
      if (muster.every((x) => x === "kreis")) assert.ok(r.zusatz, "zwei Stellen, Flaschenpost");
      assert.equal(r.hinweise.length, stufe === 3 ? 3 : 2);
      assert.equal(r.objekte.length, 3);
      assert.equal(!!r.wege, stufe >= 2);
      for (const [i, h] of r.hinweise.entries()) {
        assert.ok(!/—| – /.test(h.text));
        assert.ok(pruefeBau(r, i, h.loesung).ok);
        // jedes andere Werkzeug wird abgelehnt
        const falsch: Bau[] = [{ werkzeug: "gerade", a: IDS[0], b: IDS[1] }];
        if (h.art !== "kreis") falsch.push({ werkzeug: "kreis", m: IDS[0], r: 3 });
        for (const f of falsch) assert.ok(!pruefeBau(r, i, f).ok);
      }
      const richtig = r.hinweise.map((h) => ortAus(r, h.loesung));
      assert.ok(pruefeGrabung(richtig, r.schatz), "Schatz wird erkannt");
      assert.ok(pruefeZusatz(r, r.schatz));
      assert.ok(!pruefeGrabung(richtig, [r.schatz[0] + 2, r.schatz[1] + 2]), "daneben wird nicht erkannt");
      assert.equal(schnittpunkteAufKarte(richtig).filter((c) => pruefeZusatz(r, c)).length, 1, "genau ein Schatzplatz");
    }
  });
}

test("Fahne: je näher, desto mehr Münzen; früh graben trifft nur ganz nah", () => {
  assert.deepEqual([0, 0.7, 1, 1.5, 2.5, 3, 3.1].map(fahnenMuenzen), [30, 30, 20, 20, 10, 10, 0]);
  const r = erzeugeSchatzRunde(1, zufall(3));
  assert.ok(fruehTreffer(r, r.schatz));
  assert.ok(!fruehTreffer(r, [r.schatz[0] + 1, r.schatz[1]]));
});
