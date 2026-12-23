import { test } from "node:test";
import assert from "node:assert/strict";
import {
  alleWuerfelNetze, felderVon, netzAusFeldern, zusammen, doppelte, gebaut, ueberdeckungen, wuerfelForm, gegenueber, getroffen, mitte, netzEcken, neueAufgabe, neuesNetz, neuesNichtNetz, plan, randKanten, schliesst, urteil, RUNDEN,
  type Koerper, type Netz,
} from "./faltwerkstatt";

function rng(seed: number) {
  let a = seed;
  return () => { a = (a * 48271) % 2147483647; return a / 2147483647; };
}
const KOERPER: Koerper[] = ["wuerfel", "quader", "pyramide", "prisma"];

/** Form eines Würfelnetzes unabhängig von Lage, Drehung, Spiegelung */
function form(n: Netz) {
  const z = n.flaechen.map((f) => mitte(f.pts).map((x) => Math.round(x / 1.4 * 2)));
  const alle = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
    const t = z.map(([x, y]) => { let p = [x, y]; for (let i = 0; i < k % 4; i++) p = [-p[1], p[0]]; return k > 3 ? [-p[0], p[1]] : p; });
    const x0 = Math.min(...t.map((p) => p[0])), y0 = Math.min(...t.map((p) => p[1]));
    return t.map((p) => `${p[0] - x0}:${p[1] - y0}`).sort().join(" ");
  });
  return alle.sort()[0];
}

test("es entstehen genau die 11 Würfelnetze", () => {
  const rnd = rng(7);
  const formen = new Set<string>();
  for (let i = 0; i < 1500; i++) formen.add(form(neuesNetz("wuerfel", rnd)));
  assert.equal(formen.size, 11);
});

test("Netze schließen sich, Gegenfiguren nicht", () => {
  const rnd = rng(11);
  for (const k of KOERPER) {
    for (let i = 0; i < 80; i++) {
      const n = neuesNetz(k, rnd);
      assert.ok(schliesst(n), k);
      assert.equal(doppelte(n).length, 0, k);
      const f = neuesNichtNetz(k, rnd);
      assert.ok(!schliesst(f), k);
      assert.equal(f.flaechen.length, n.flaechen.length);
    }
  }
});

test("teilweise Überdeckung wird erkannt", () => {
  // Quader: zwei verschieden große Flächen in einer Ebene, Mittelpunkte verschieden
  const rnd = rng(21);
  let teilweise = 0;
  for (let i = 0; i < 300; i++) {
    const n = neuesNichtNetz("quader", rnd);
    if (ueberdeckungen(n).length) teilweise++;
    assert.ok(n.loch);
    // an der richtigen Stelle eingehängt geht der Körper zu
    assert.ok(schliesst({ koerper: "quader", flaechen: [...n.flaechen.slice(0, -1), n.loch!] }));
  }
  assert.ok(teilweise > 150, String(teilweise));
});

test("Bauen und Reparieren: richtige Plätze schließen, falsche nicht", () => {
  const rnd = rng(31);
  for (const k of KOERPER) {
    for (const art of ["bauen", "repariere"] as const) {
      for (let i = 0; i < 60; i++) {
        const a = neueAufgabe({ art, koerper: k }, rnd);
        assert.ok(a.richtig.length > 0 && a.richtig.length < a.plaetze!.length, `${k} ${art}`);
        a.plaetze!.forEach((p, nr) => {
          assert.equal(schliesst(gebaut(a, nr)), a.richtig.includes(nr));
          assert.equal(getroffen(a, mitte(p.pts)), nr);
          assert.equal(urteil(a, nr).gut, a.richtig.includes(nr));
        });
        if (art === "repariere") assert.ok(!schliesst(a.netz));
      }
    }
  }
});

test("Sammelheft: 11 Würfelnetze, jedes Netz findet seinen Platz", () => {
  const alle = alleWuerfelNetze();
  assert.equal(alle.length, 11);
  const rnd = rng(41);
  for (let i = 0; i < 100; i++) assert.ok(alle.includes(wuerfelForm(neuesNetz("wuerfel", rnd))));
});

test("Gegenflächen, Ecken und Kanten", () => {
  const rnd = rng(5);
  const n = neuesNetz("quader", rnd);
  for (let i = 0; i < 6; i++) assert.equal(gegenueber(n, gegenueber(n, i)), i);
  assert.equal(randKanten(n).length, 14);
  assert.equal(netzEcken(n).length, 14);
  // 8 Körperecken, 7 Klebekanten
  assert.equal(new Set(randKanten(n).map((k) => k.ort)).size, 7);
});

test("jede Stufe liefert lösbare Aufgaben, richtige Antworten werden angenommen", () => {
  const rnd = rng(3);
  for (const stufe of [1, 2, 3] as const) {
    for (let lauf = 0; lauf < 40; lauf++) {
      const p = plan(stufe, rnd);
      assert.equal(p.length, RUNDEN);
      for (const v of p) {
        const a = neueAufgabe(v, rnd);
        if (a.art === "netz") {
          assert.equal(schliesst(a.netz), a.istNetz);
          assert.ok(urteil(a, a.istNetz).gut);
          assert.ok(!urteil(a, !a.istNetz).gut);
          continue;
        }
        if (a.plaetze || a.art === "frei") continue;
        assert.ok(a.richtig.length > 0);
        assert.ok(!a.richtig.includes(a.marke));
        for (const r of a.richtig) {
          assert.ok(urteil(a, r).gut);
          const ziel: [number, number] = a.art === "flaeche" ? mitte(a.netz.flaechen[r].pts)
            : a.art === "ecke" ? netzEcken(a.netz)[r].p
            : mitte([randKanten(a.netz)[r].a, randKanten(a.netz)[r].b]);
          assert.equal(getroffen(a, ziel), r);
        }
      }
    }
  }
});

test("Texte ohne Gedankenstriche", () => {
  const rnd = rng(9);
  for (const v of plan(2, rnd)) {
    const a = neueAufgabe(v, rnd);
    assert.doesNotMatch(urteil(a, a.art === "netz" ? true : 0).text, /—| – /);
  }
});

test("freies Bauen: alle 11 Netze schließen, andere Figuren zeigen Überdeckung und offene Seite", () => {
  for (const form of alleWuerfelNetze()) {
    const n = netzAusFeldern(felderVon(form))!;
    assert.ok(schliesst(n), form);
    assert.equal(n.loch, undefined);
    assert.equal(wuerfelForm(n), form);
  }
  for (const felder of ["0:0 1:0 2:0 0:1 1:1 2:1", "0:0 1:0 2:0 3:0 4:0 5:0", "0:0 1:0 2:0 3:0 0:1 1:1"]) {
    const n = netzAusFeldern(felderVon(felder))!;
    assert.ok(!schliesst(n), felder);
    assert.ok(doppelte(n).length, felder);
    assert.ok(n.loch, felder);
  }
  assert.equal(netzAusFeldern(felderVon("0:0 1:0 2:0")), null);
  assert.equal(netzAusFeldern(felderVon("0:0 1:0 2:0 3:0 4:0 0:2")), null);
  assert.ok(!zusammen([[0, 0], [1, 1]]));
});

test("Ecken: ein Partner heißt Einzahl", () => {
  const a = neueAufgabe({ art: "ecke", koerper: "pyramide" }, rng(13));
  const falsch = netzEcken(a.netz).findIndex((_, i) => i !== a.marke && !a.richtig.includes(i));
  assert.equal(a.richtig.length, 1);
  assert.match(urteil(a, falsch).text, /Der grüne Punkt trifft den roten/);
});
