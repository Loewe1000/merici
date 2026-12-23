import test from "node:test";
import assert from "node:assert/strict";
import { getroffene, kettenStelle, zweitesT, passtPunkt, SCHAREN, SCHAREN_STUFEN, extrempunkte, ortHinweis, scharRunde, scharRunden, sichtbar, zuordnungHinweis, type CStufe } from "./scharen";
import { seedRnd } from "./zufallslabor";

const STUFEN: CStufe[] = [1, 2, 3];

test("Scharen: jede Stufe erzeugt über 200 Startwerte Runden mit verschiedenen, sichtbaren Kurven", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 200; seed++) {
    const r = scharRunde(s, seedRnd(seed));
    assert.equal(r.ziele.length, SCHAREN_STUFEN[s].kurven);
    assert.equal(new Set(r.ziele).size, r.ziele.length);
    assert.equal(r.punkte.length, r.ziele.length);
    r.punkte.forEach(([x, y], i) => { assert.equal(r.schar.tWerte.filter((u) => passtPunkt(r.schar, u, x, y)).length, 1, `${r.schar.id} Punkt ${i}`); assert.ok(passtPunkt(r.schar, r.ziele[i], x, y)); });
    for (const t of r.ziele) {
      assert.ok(r.schar.tWerte.includes(t));
      assert.ok(sichtbar(r.schar, t));
    }
    // verschiedene Kurven an mindestens einer Stelle
    for (let i = 0; i < r.ziele.length; i++) for (let j = i + 1; j < r.ziele.length; j++) {
      assert.ok(zuordnungHinweis(r.schar, r.ziele[i], r.ziele[j], "A").includes("liegt bei"));
    }
  }
});

test("Scharen: Ortskurve der Extrempunkte stimmt, Ablenker verfehlen mindestens einen Punkt, Extrempunkt ist wirklich extrem", () => {
  for (const schar of SCHAREN[3]) {
    const e = schar.extrem!;
    for (const t of schar.tWerte) {
      const [x, y] = e.punkt(t);
      assert.ok(Math.abs(schar.f(t, x) - y) < 1e-9, `${schar.id} t=${t}`);
      assert.ok(Math.abs(e.ort.g(x) - y) < 1e-9, `${schar.id} Ort t=${t}`);
      for (const h of [0.01, -0.01]) {
        const d = schar.f(t, x + h) - y;
        assert.ok(e.art === "Hochpunkt" ? d < 0 : d > 0, `${schar.id} t=${t}`);
      }
    }
  }
  for (let seed = 1; seed <= 200; seed++) {
    const r = scharRunde(3, seedRnd(seed));
    assert.equal(r.orte.length, 4);
    assert.equal(new Set(r.orte.map((o) => o.tex)).size, 4);
    const pkte = extrempunkte(r, r.ziele);
    for (let k = 0; k < r.orte.length; k++) {
      const trifftAlle = pkte.every(([x, y]) => Math.abs(r.orte[k].g(x) - y) < 1e-9);
      assert.equal(trifftAlle, k === r.ortRichtig);
      if (k !== r.ortRichtig) assert.ok(ortHinweis(r, k).length > 10);
    }
  }
});

test("Scharen: drei Runden einer Stufe wechseln die Schar", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 30; seed++) {
    const rs = scharRunden(s, seedRnd(seed));
    for (let i = 1; i < rs.length; i++) assert.notEqual(rs[i].schar.id, rs[i - 1].schar.id);
  }
});

test("Scharen: der gegebene Punkt ist nie der Scheitel (t ablesen statt einsetzen)", () => {
  for (const s of STUFEN) for (let seed = 1; seed <= 300; seed++) {
    const r = scharRunde(s, seedRnd(seed));
    r.punkte.forEach(([x], i) => {
      const t = r.ziele[i];
      assert.ok(!(Math.abs(r.schar.f(t, x - 0.5) - r.schar.f(t, x + 0.5)) < 1e-9 && Math.abs(r.schar.f(t, x - 0.5) - r.schar.f(t, x)) > 1e-9), `${r.schar.id} t=${t} x=${x}`);
    });
  }
});

test("Scharen: jedes t durch den Punkt zählt, auch die zweite Lösung; ein Kettenschuss ist immer möglich", () => {
  const s = SCHAREN[1].find((x) => x.id === "(x-t)2")!;
  const r = { stufe: 1 as CStufe, schar: s, ziele: [2], orte: [], ortRichtig: -1, punkte: [[3, 1]] as [number, number][] };
  assert.deepEqual(getroffene(r, 2, [true]), [0]);
  assert.deepEqual(getroffene(r, 4, [true]), [0]);
  assert.deepEqual(getroffene(r, 3, [true]), []);
  assert.equal(zweitesT(s, 2, 3, 1), 4);
  for (const st of STUFEN) for (let seed = 1; seed <= 200; seed++) {
    const q = scharRunde(st, seedRnd(seed));
    q.ziele.forEach((t, i) => {
      const x = kettenStelle(q.schar, t, q.punkte[i][0]);
      assert.ok(x != null && x !== q.punkte[i][0], `${q.schar.id} t=${t}`);
    });
  }
});
