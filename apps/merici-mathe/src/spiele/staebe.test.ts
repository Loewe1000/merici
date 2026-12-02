// Läuft mit: npx tsx --test src/spiele/staebe.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { erzeugeRunde, gruppen, STAEBE_SPEZ, urteil, dreieckEcken } from "./staebe";
import { zufall } from "./zufall";

test("Urteil nach der Dreiecksungleichung", () => {
  assert.equal(urteil(3, 4, 5), "ja");
  assert.equal(urteil(2, 4, 6), "flach");
  assert.equal(urteil(2, 3, 6), "nein");
  assert.equal(urteil(5, 5, 5), "ja");
});

for (const stufe of [1, 2, 3] as const) {
  test(`Stufe ${stufe}: 200 Runden sind lösbar und nicht blind zu erraten`, () => {
    const spez = STAEBE_SPEZ[stufe];
    for (let s = 1; s <= 200; s++) {
      const r = erzeugeRunde(stufe, zufall(s));
      assert.equal(r.staebe.length, spez.staebe);
      assert.ok(r.album.length >= spez.dreiecke[0] && r.album.length <= spez.dreiecke[1]);
      const alle = [...gruppen(r.staebe).values()];
      assert.ok(alle.filter((g) => g.urteil !== "ja").length > spez.fehler, "alles durchprobieren darf nicht gehen");
      if (spez.flach) assert.ok(alle.some((g) => g.urteil === "flach"));
      assert.equal(new Set(r.album.map((a) => a.join("-"))).size, r.album.length, "Album ohne Doppelte");
      for (const a of r.album) {
        const e = dreieckEcken(...a);
        assert.ok(e && e.C[1] > 0.1, "echtes Dreieck");
        const d = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
        assert.ok(Math.abs(d(e.A, e.C) - a[1]) < 1e-9 && Math.abs(d(e.B, e.C) - a[0]) < 1e-9);
      }
    }
  });
}
