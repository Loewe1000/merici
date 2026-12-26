import assert from "node:assert/strict";
import { test } from "node:test";
import { auswahl, neueNacht } from "./erzeuger.js";
import { KINDER, augenmass, erfolg, quote } from "./kinder.js";
import { KAPITEL } from "./level.js";
import { FANG, FELD, KURZ, LAND, abstand, besteKette, bestes, beute, fahrt, gleich, kette, knappste, rat, warum, zuege } from "./regeln.js";

const level = KAPITEL.flatMap((k) => k.level),
  feste = level.filter((l) => !l.zufall),
  alle = (n) => Array.from({ length: n }, (_, i) => i),
  meer = (mehr) => ({ inseln: [], flaschen: [], felsen: [], fahrten: [{ art: "tuerme", tuerme: 2 }], ...mehr });

test("Beispiel aus dem Plan: zwei Türme, ein dritter teilt den Weg bei (5 | 4)", () => {
  const l = meer({ inseln: [[2, 1], [8, 1], [8, 7]], flaschen: [[5, 2], [7, 4], [4, 5], [3, 6]] }),
    f = fahrt(l, [0, 1, 2]);
  assert.ok(abstand(f.gabel.ort, [5, 4]) < 1e-9);
  assert.deepEqual(f.gabel.wahl.map((t) => t.paar), [[0, 2], [1, 2]]);
  assert.deepEqual(beute(f, 0).sort(), [0, 2, 3]);
  assert.deepEqual(beute(f, 1).sort(), [0, 1]);
});
test("Jeder Punkt des Weges ist von beiden Türmen gleich weit weg, der dritte ist nie näher", () => {
  for (const l of feste) for (const z of zuege(l, l.fahrten[0], alle(l.flaschen.length))) {
    const f = fahrt(l, z.tuerme),
      T = z.tuerme.map((i) => l.inseln[i]);
    for (const t of [...f.teile, ...(f.gabel?.wahl ?? [])]) for (let k = 0; k <= 10; k++) {
      const p = [0, 1].map((i) => t.von[i] + ((t.bis[i] - t.von[i]) * k) / 10),
        [a, b] = t.paar.map((i) => abstand(p, T[i]));
      assert.ok(Math.abs(a - b) < 1e-6);
      for (const q of T) assert.ok(abstand(p, q) > a - 1e-6);
    }
  }
});
test("Land beendet die Fahrt, Flaschen davor zählen", () => {
  const l = meer({ inseln: [[5, 1], [5, 5]], felsen: [[8, 3]], flaschen: [[2, 3], [6, 3], [10, 3]] }),
    f = fahrt(l, [0, 1]);
  assert.deepEqual(beute(f), [0, 1]);
  assert.ok(Math.abs(f.teile[0].bis[0] - (8 - LAND)) < 1e-9);
  assert.deepEqual(f.teile[0].land, [8, 3]);
});
test("Das Boot kommt von der Hafenseite, auch in anderer Reihenfolge der Türme", () => {
  const l = meer({ inseln: [[3, 1], [7, 1], [4, 4], [10, 4]] });
  for (const t of [[0, 1], [1, 0], [2, 3], [3, 2]]) {
    const f = fahrt(l, t).teile[0];
    assert.ok(f.von[1] < f.bis[1]);
  }
});
test("Knapp daneben zählt nicht, knappste nennt die Flasche mit beiden Abständen", () => {
  const l = meer({ inseln: [[8, 1], [8, 6]], flaschen: [[8, 3], [2, 3]] }),
    f = fahrt(l, [0, 1]);
  assert.deepEqual(beute(f), []);
  const k = knappste(l, [0, 1], f.teile, [0]);
  assert.deepEqual([k.i, k.a, k.b], [0, 2, 3]);
});
test("Ist Blau überall näher, gibt es keinen Weg", () => {
  assert.equal(fahrt(meer({ inseln: [[1, 0], [1, 6], [1, 3]] }), [0, 1, 2])?.teile.length ?? 0, 0);
});
test("Kette: rund, vor Land zurück, Rand, zu kurz", () => {
  const rund = kette(meer({ inseln: [[5, 3]], flaschen: [[8, 3], [5, 6], [2, 3], [5, 0], [7, 4]] }), 0, [8, 3]);
  assert.ok(rund.rund);
  assert.deepEqual(rund.fang.map((f) => f.i), [0, 1, 2, 3]);
  const l = meer({ inseln: [[5, 3], [2, 3]], flaschen: [[5, 6], [5, 0]] }),
    k = kette(l, 0, [8, 3]);
  assert.ok(!k.rund && k.links > 2.9 && k.links < Math.PI && Math.abs(k.links - k.rechts) < 1e-9);
  assert.deepEqual(k.fang.map((f) => f.i), [0, 1]);
  assert.ok(k.fang[0].w > 0 && k.fang[1].w < 0);
  assert.equal(kette(l, 0, [2, 3]), null); // Start auf Land
  assert.equal(kette(l, 0, [5, 3]), null);
  assert.ok(kette(meer({ inseln: [[10, 3]], flaschen: [] }), 0, [8, 3]).links < 2.6); // Rand
});
test("Feste Level: gültige Lage, Ziel mit Bestwert erreichbar", () => {
  assert.ok(level.length >= 7 && level.length <= 10);
  for (const l of feste) {
    const dinge = [...l.inseln, ...l.felsen, ...l.flaschen];
    dinge.forEach((q, i) => {
      assert.ok(q[0] >= 0 && q[0] <= FELD.b && q[1] >= 0 && q[1] <= FELD.h, l.id);
      assert.ok(!dinge.some((x, j) => j < i && gleich(x, q)), l.id);
    });
    l.inseln.forEach((a, i) => l.inseln.forEach((b, j) => i < j && assert.ok(abstand(a, b) >= 2, l.id)));
    const a = auswahl(l);
    assert.equal(a.best, bestes(l).wert, l.id);
    assert.equal(l.ziel, a.best - 1, l.id);
    assert.equal(a.kippe, 0, l.id + " liegt auf der Kippe");
    // Mehrere Wege zum Ziel, aber höchstens zwei zum Bestwert, und genug, die knapp scheitern
    assert.ok(a.siege >= 2 && a.siege <= 6 && a.beste <= 2 && a.knapp >= 2, `${l.id} ${a.siege} ${a.beste} ${a.knapp}`);
  }
});
test("Gefangen wird nur, was genau gleich weit weg ist", () => {
  for (const l of feste) for (const z of zuege(l, l.fahrten[0], alle(l.flaschen.length))) {
    const f = fahrt(l, z.tuerme);
    for (const t of [...f.teile, ...(f.gabel?.wahl ?? [])]) for (const x of t.fang) {
      const [a, b] = t.paar.map((k) => abstand(l.flaschen[x.i], l.inseln[z.tuerme[k]]));
      assert.ok(Math.abs(a - b) < 1e-9, l.id);
    }
  }
  const l = meer({ inseln: [[2, 3], [5, 4]], flaschen: [[4, 3]] }); // 2 und 1,41 weit
  assert.deepEqual(beute(fahrt(l, [0, 1])), []);
});
test("Warum es nicht reichte: andere Seite, Land davor oder verfehlte Flasche", () => {
  const gabel = meer({ inseln: [[2, 1], [8, 1], [8, 7]], flaschen: [[5, 2], [7, 4], [4, 5], [3, 6]] }),
    s = warum(gabel, [0, 1, 2], 1);
  assert.equal(s.art, "seite");
  assert.deepEqual([[...s.flaschen].sort(), s.mehr], [[2, 3], 1]);
  const land = (flaschen) => meer({ inseln: [[5, 1], [5, 5]], felsen: [[8, 3]], flaschen });
  assert.deepEqual(warum(land([[10, 3]]), [0, 1]).flaschen, [0]);
  const v = warum(land([[2, 3], [9, 2]]), [0, 1]); // hinter dem Felsen liegt nichts auf dem Weg
  assert.equal(v.art, "flasche");
  assert.deepEqual([v.i, v.a < v.b], [1, true]);
});
test("Kette: kein Gitterpunkt bringt mehr als besteKette", () => {
  for (const l of feste.filter((x) => x.fahrten[1]?.art === "kette")) {
    const frei = alle(l.flaschen.length),
      best = besteKette(l, frei);
    let max = 0;
    for (const i of alle(l.inseln.length)) for (let x = 0; x <= FELD.b; x++) for (let y = 0; y <= FELD.h; y++) {
      const k = kette(l, i, [x, y], frei);
      if (k) max = Math.max(max, k.fang.length), assert.ok(k.r >= KURZ);
    }
    assert.equal(best, max, l.id);
  }
});
test("Tipps: Nach der dritten Stufe ist es leichter, aber nicht verraten", () => {
  for (const l of feste) {
    const frei = alle(l.flaschen.length),
      x = rat(l, { nr: 0, frei, vorher: null, geholt: 0 }),
      passt = zuege(l, l.fahrten[0], frei).filter((z) =>
        z.tuerme[x.k] === x.insel || (x.k < 2 && !l.fahrten[0].fest && z.tuerme[1 - x.k] === x.insel)),
      siege = passt.filter((z) => z.fang.length + bestes(l, 1, frei.filter((i) => !z.fang.includes(i)), z.tuerme).wert >= l.ziel);
    assert.ok(x.flaschen.length >= 1 && x.flaschen.length <= 2, l.id);
    assert.ok(siege.length > 0 && siege.length / passt.length <= 0.5, `${l.id} ${siege.length} von ${passt.length}`);
  }
  const l = feste.find((x) => x.fahrten[1]?.umsetzen); // zweite Fahrt: ein Turm bleibt, der andere wechselt
  const z = bestes(l).zuege[0],
    frei = alle(l.flaschen.length).filter((i) => !z.fang.includes(i)),
    x = rat(l, { nr: 1, frei, vorher: z.tuerme, geholt: z.fang.length });
  assert.equal(x.k + x.bleibt, 1);
  assert.equal(rat(l, { nr: 1, frei: [], vorher: z.tuerme, geholt: 0 }), null);
});
test("Mit Mathematik geht es, ohne kaum", () => {
  for (const [n, l] of feste.entries()) {
    const e = Object.fromEntries(Object.keys(KINDER).map((k) => [k, erfolg(l, k, 200, 3)]));
    for (const k of ["raet", "verbindung", "nah", "mitte"]) assert.ok(e[k] <= 0.25, `${l.id} ${k} ${e[k]}`);
    assert.ok(e.misst >= 0.25, `${l.id} misst ${e.misst}`);
    assert.ok(e.plant >= (n < 6 ? 1 : 0.35), `${l.id} plant ${e.plant}`);
  }
});
test("Augenmaß reicht im ersten Versuch meist nicht", () => {
  for (const l of feste) assert.ok(quote(augenmass, l, 1, 200, 5) <= 0.55, `${l.id} ${quote(augenmass, l, 1, 200, 5)}`);
});
test("Zufall: 60 Nächte, alle schaffbar, dieselbe Saat gibt dieselbe Nacht", () => {
  const arten = new Set();
  for (let s = 1; s <= 60; s++) {
    const l = neueNacht(s * 65537 - 2 * s);
    assert.ok(bestes(l).wert >= l.ziel);
    assert.ok(l.ziel >= 4 && l.text.length <= 110);
    arten.add(l.text.split(".")[0].split(":")[0]);
  }
  assert.equal(arten.size, 4);
  assert.deepEqual(neueNacht(77), neueNacht(77));
  assert.ok(neueNacht(-123456789).ziel > 0);
});
test("Texte: kurz, ohne Gedankenstriche und Sternchen", () => {
  const ids = new Set();
  for (const k of KAPITEL) {
    assert.doesNotMatch(k.name + k.ziel, /[–—*]/);
    for (const l of k.level) {
      ids.add(l.id);
      assert.ok(l.name.length <= 16 && l.text.length <= 110 && l.tipp.length <= 110, l.id);
      assert.doesNotMatch([l.name, l.text, l.tipp, l.neu ?? ""].join(" "), /[–—*]/);
    }
  }
  assert.equal(ids.size, level.length);
  assert.ok(FANG < LAND);
});
