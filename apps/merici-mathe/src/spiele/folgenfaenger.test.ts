import test from "node:test";
import assert from "node:assert/strict";
import { ANZAHL, EPS_WAHL, FF_RUNDEN, FOLGEN, G_TOLERANZ, N0, befund, eps20, folgenHinweis, folgenRunden, keinBandUrteil, pruefeBand, pruefeN, type FolgenStufe } from "./folgenfaenger";
import { zufall } from "./zufall";

test("Folgenfänger: Befund und Prüfung (a_n = (n+1)/n)", () => {
  const f = FOLGEN[0];
  assert.equal(befund(f, 1, 0.1).ab, 10);
  assert.equal(befund(f, 1, 0.05).ab, 20);
  assert.equal(befund(f, 1, 0.01).ab, 100);
  assert.equal(befund(f, 1, 0.1).drin.length, ANZAHL);
  const r = { stufe: 1 as FolgenStufe, folge: f, epsFest: 0.05, epsMax: 0.05, loesungN: null };
  assert.equal(pruefeBand(r, 1, 0.05).ok, true);
  assert.equal(pruefeBand(r, 1, 0.1).grund, "breit");
  assert.equal(pruefeBand(r, 1, 0.02).grund, "draussen");
  // g = 1,02 fängt alle ab n = 20 ein, ist aber nicht der Grenzwert
  assert.equal(pruefeBand(r, 1.02, 0.05).grund, "grenzwert");
  assert.equal(pruefeBand(r, 1.004, 0.05).ok, true);
  assert.equal(pruefeBand(r, 0.9, 0.05).ok, false);
  // Linie daneben: gemeldet wird das erste sichtbare Glied ab n = 20, nicht eines weit außerhalb des Bildes
  const daneben = pruefeBand(r, 0.5, 0.05);
  assert.equal(daneben.n, N0);
  assert.ok(folgenHinweis(r, 0.5, 0.05, daneben).includes("a_{20}"));
});

for (const stufe of [1, 2, 3] as FolgenStufe[]) {
  test(`Folgenfänger Stufe ${stufe}: 200 Starts, Lösung vorhanden, nichts verraten`, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const runden = folgenRunden(stufe, zufall(seed));
      assert.equal(runden.length, FF_RUNDEN);
      assert.equal(new Set(runden.map((r) => r.folge.id)).size, FF_RUNDEN, "Folge doppelt");
      assert.equal(runden.filter((r) => r.folge.grenz == null).length, stufe === 3 ? 2 : 0);
      for (const r of runden) {
        if (stufe === 3) assert.ok(EPS_WAHL.includes(r.epsMax));
        if (r.folge.grenz == null) {
          for (const eps of EPS_WAHL) for (let g = -2; g <= 20; g += 0.25) assert.ok(befund(r.folge, g, eps).letztDraussen >= N0, `${r.folge.id} g=${g}`);
          assert.equal(keinBandUrteil(r).ok, true);
          continue;
        }
        const L = r.folge.grenz;
        if (stufe !== 2) assert.ok(r.epsMax >= eps20(r.folge) - 1e-9);
        if (stufe !== 2) assert.equal(pruefeBand(r, L, r.epsMax).ok, true, r.folge.id);
        assert.equal(pruefeBand(r, L + 2 * r.epsMax + 0.3, r.epsMax).ok, false);
        // Linie neben dem Grenzwert, Band fängt trotzdem alles: nicht gültig
        const nahe = L + r.epsMax / 2;
        const bn = befund(r.folge, nahe, r.epsMax);
        if (bn.letztDraussen < N0 && Math.abs(nahe - L) > G_TOLERANZ) assert.equal(pruefeBand(r, nahe, r.epsMax).grund, "grenzwert");
        const breiter = EPS_WAHL.find((e) => e > r.epsMax);
        if (breiter) assert.equal(pruefeBand(r, L, breiter).grund, "breit");
        const gf = L + 2 * r.epsMax + 0.3;
        assert.ok(!/undefined|NaN|—| – /.test(folgenHinweis(r, gf, r.epsMax, pruefeBand(r, gf, r.epsMax))));
        assert.equal(keinBandUrteil(r).ok, false);
        if (stufe === 2) {
          assert.ok(r.loesungN != null && r.loesungN > 1);
          // kein Glied liegt genau auf dem Bandrand
          assert.equal(befund(r.folge, L, (r.epsFest as number) - 1e-6).ab, r.loesungN, "Randfall");
          assert.equal(pruefeN(r, L, null).gewertet, false);
          assert.equal(pruefeN(r, L + 0.5, 5).gewertet, false);
          assert.equal(pruefeN(r, L, r.loesungN as number).ok, true);
          assert.equal(pruefeN(r, L + 0.5, r.loesungN as number).ok, false);
          for (const n of [r.loesungN as number - 1, r.loesungN as number + 1, 1, 7]) {
            const u = pruefeN(r, L, n);
            if (n !== r.loesungN) { assert.equal(u.ok, false); assert.ok(!/undefined|NaN|—| – /.test(u.text), u.text); }
          }
        } else assert.equal(r.loesungN, null);
      }
    }
  });
}
