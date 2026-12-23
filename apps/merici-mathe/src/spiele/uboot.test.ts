import { test } from "node:test";
import assert from "node:assert/strict";
import { MEER, VORRAT, V_GRENZEN, abstandGeraden, echoText, lot, neueRunde, peile, pruefeBergung, pruefeGerade, pruefeRichtung, fussText, kreisgleichung, probeText, neuerSchatz, punkteFuer, rang, type Stufe, type V } from "./uboot";

const zufall = (a = 1) => () => ((a = (a * 48271) % 2147483647), a / 2147483647);

test("Abstand Punkt Gerade", () => {
  const l = lot([3, 4, 1], [0, 0, 6], [0, 0, -1]);
  assert.equal(l.d, 5);
  assert.deepEqual(l.d2, [25, 1]);
  assert.deepEqual(l.F, [0, 0, 1]);
  assert.equal(lot([2, 2, 4], [0, 0, 6], [1, 1, -1]).d, 0);
});

test("Abstand zweier Geraden, auch parallel", () => {
  assert.equal(abstandGeraden([0, 0, 0], [1, 0, 0], [0, 0, 2], [0, 1, 0]), 2);
  assert.equal(abstandGeraden([0, 0, 0], [1, 0, 0], [0, 3, 0], [2, 0, 0]), 3);
});

test("Runden liegen im Meer und sind lösbar", () => {
  const rnd = zufall(7);
  for (let i = 0; i < 900; i++) {
    const stufe = ((i % 3) + 1) as Stufe, nr = Math.floor(i / 3) % 3;
    const r = neueRunde(stufe, nr, rnd);
    r.ziel.forEach((x, k) => assert.ok(Number.isInteger(x) && x > 0 && x < MEER[k]));
    if (r.bahn) {
      const { a, w, s, b } = r.bahn;
      assert.deepEqual(r.ziel, a.map((x, k) => x + s * w[k]));
      assert.deepEqual(b, a.map((x, k) => x + 2 * w[k]));
      assert.equal(r.art, ["minute", "ort", "torpedo"][nr]);
    }
    if (r.frage) assert.equal(r.bahn!.a[r.frage.achse] + r.bahn!.s * r.bahn!.w[r.frage.achse], r.frage.wert);
    if (r.art === "ort") assert.notEqual(r.bahn!.w[r.frage!.achse], 0);
    const teiler = r.art === "torpedo" ? r.bahn!.s : 1;
    const v = r.ziel.map((x, k) => (x - r.p[k]) / teiler) as V;
    assert.ok(v.every(Number.isInteger));
    v.forEach((x, k) => assert.ok(x >= V_GRENZEN[k][0] && x <= V_GRENZEN[k][1]));
    assert.equal(pruefeGerade(r.p, v), null);
    const e = peile(r, r.p, v, r.ziel);
    assert.equal(e.d2[0] === 0 || r.art === "torpedo", true);
    assert.equal(e.treffer, stufe !== 2);
  }
});

test("Stufe 1: v muss zum vermuteten Punkt passen", () => {
  assert.equal(pruefeRichtung([4, 4, 6], [6, 5, 3], [2, 1, -3]), null);
  assert.equal(pruefeRichtung([4, 4, 6], [6, 6, 2], [1, 1, -2]), null);
  assert.ok(pruefeRichtung([4, 4, 6], [6, 5, 3], [2, 1, -2]));
  assert.ok(pruefeRichtung([4, 4, 6], [3, 4, 5], [1, 0, 1]));
});

test("Stufe 1: das Echo nennt F und d², damit lässt sich weiterrechnen", () => {
  const r = { stufe: 1 as const, art: "suche" as const, p: [4, 4, 6] as V, ziel: [6, 5, 2] as V };
  const e = peile(r, r.p, [0, 0, -3], [4, 4, 3]);
  assert.deepEqual(e.F, [4, 4, 2]);
  assert.ok(!e.treffer);
  assert.match(echoText(r, e), /F\(4 \| 4 \| 2\).*d² = 5/);
  assert.equal(fussText(e).replace(/\u00a0/g, " ").replace(/\u2060/g, ""), "F = P + 4/3 · v = (4 | 4 | 2)");
  assert.equal(kreisgleichung(e), "(x₁ − 4)² + (x₂ − 4)² = 5");
  assert.match(probeText(r.ziel, e).replace(/\u2060/g, ""), /\(2\s\|\s1\s\|\s0\) · \(0\s\|\s0\s\|\s−3\) = 0/);
});

test("Kein Zufallstreffer: nur d = 0 trifft, in Stufe 2 nur das Bergen", () => {
  const nah = { stufe: 1 as const, art: "suche" as const, p: [4, 4, 6] as V, ziel: [6, 3, 3] as V };
  assert.ok(!peile(nah, nah.p, [3, -3, -5], [7, 1, 1]).treffer);
  const zwei = { ...nah, stufe: 2 as const, art: "abstand" as const, ziel: [3, 4, 2] as V };
  const e = peile(zwei, [3, 4, 6], [0, 0, -1]);
  assert.ok(!e.treffer);
  assert.match(echoText(zwei, e), /d = 0, das Boot liegt auf deiner Geraden/);
});

test("Schatzwrack liegt am Meeresgrund auf h", () => {
  const rnd = zufall(3);
  for (let i = 0; i < 300; i++) {
    const s = neuerSchatz(rnd);
    assert.equal(s.ziel[2], 0);
    const t = (s.ziel[2] - s.a[2]) / s.w[2];
    assert.deepEqual(s.ziel, s.a.map((x, k) => x + t * s.w[k]));
    s.a.forEach((x, k) => assert.ok(x >= 0 && x <= MEER[k]));
  }
});

test("Punkte und Rang", () => {
  assert.equal(punkteFuer(1, 3, 4), 380);
  assert.equal(punkteFuer(2, 1, 0), 200);
  assert.equal(rang(0).name, "Matrose");
  assert.equal(rang(700).name, "Maat");
  assert.equal(rang(9000).naechster, undefined);
});

test("Torpedo: die Gerade allein reicht nicht", () => {
  const r = { stufe: 3 as const, art: "torpedo" as const, p: [1, 1, 6] as V, ziel: [7, 4, 3] as V, bahn: { a: [1, 4, 3] as V, w: [2, 0, 0] as V, b: [5, 4, 3] as V, s: 3 } };
  assert.ok(peile(r, r.p, [2, 1, -1]).treffer);
  const e = peile(r, r.p, [6, 3, -3]);
  assert.ok(!e.treffer && e.zeitFalsch);
  assert.match(echoText(r, e), /T\(19 \| 10 \| −3\).*Geschwindigkeit/);
});

test("Stufe 2: wenige Peilungen legen die Stelle eindeutig fest", () => {
  const pings: [V, V][] = [[[0, 0, 6], [0, 0, -1]], [[8, 0, 6], [0, 0, -1]], [[0, 0, 6], [1, 1, -1]], [[0, 4, 6], [2, 0, -1]]];
  assert.ok(pings.length * 3 <= VORRAT[2]);
  const gesehen = new Set<string>();
  for (let a = 1; a <= 7; a++) for (let b = 1; b <= 7; b++) for (let c = 1; c <= 5; c++) {
    const k = pings.map(([p, v]) => lot([a, b, c], p, v).d2.join("/")).join(";");
    assert.ok(!gesehen.has(k), `doppelt bei ${a},${b},${c}`);
    gesehen.add(k);
  }
});

test("Bergen nennt die Peilung, die nicht passt", () => {
  const r = { stufe: 2 as const, art: "abstand" as const, p: [4, 4, 6] as V, ziel: [3, 4, 2] as V };
  const e = [peile(r, [0, 0, 6], [0, 0, -1])];
  assert.ok(pruefeBergung(r, [3, 4, 2], e).ok);
  assert.match(pruefeBergung(r, [1, 1, 2], e).text, /Peilung 1 passt nicht.*d² = 2, das Echo sagt d² = 25/);
  assert.match(pruefeBergung(r, [4, 3, 2], e).text, /mehrere/);
});

test("Sonar zeigt nach unten", () => {
  assert.ok(pruefeGerade([0, 0, 6], [0, 0, 0]));
  assert.ok(pruefeGerade([0, 0, 6], [1, 0, 0]));
  assert.equal(pruefeGerade([0, 0, 6], [1, 0, -2]), null);
});

test("Stufe 3: Bahn schneiden reicht nicht", () => {
  const r = { stufe: 3 as const, art: "minute" as const, p: [4, 4, 6] as V, ziel: [5, 5, 2] as V, bahn: { a: [1, 1, 2] as V, w: [1, 1, 0] as V, b: [3, 3, 2] as V, s: 4 } };
  const e = peile(r, [2, 2, 6], [0, 0, -1]);
  assert.ok(!e.treffer);
  assert.match(echoText(r, e), /schneidet die Bahn/);
});
