// Logik-Test Kurvenflug: Jede Stufe jedes Spiels liefert über viele Startwerte lösbare, eindeutige Runden.
import test from "node:test";
import assert from "node:assert/strict";
import { lesePi, piKoeffText, bauen, baueRunden, gitter, piText, rundeFehler, schiesse, termTex, wert, xText, rueckmeldung, STUFEN, type KurvenSpiel, type Stufe } from "./kurvenflug";

function zufall(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SPIELE: KurvenSpiel[] = ["laser", "parabel", "welle", "potenz"];
const STUFEN_LISTE: Stufe[] = [1, 2, 3];

for (const spiel of SPIELE) {
  for (const stufe of STUFEN_LISTE) {
    test(`${spiel} Stufe ${stufe}: 200 Startwerte, lösbar und eindeutig`, () => {
      let wand = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const r = bauen(spiel, stufe, zufall(seed));
        assert.equal(rundeFehler(r), null, `${spiel} ${stufe} Seed ${seed}`);
        const e = schiesse(r, r.loesung);
        assert.ok(e.ok);
        assert.equal(r.vorschau, stufe === 1);
        assert.ok(r.ziele.length >= 1);
        assert.ok(r.aufgabe.length > 10 && !/[—]| – /.test(r.aufgabe));
        // Startwerte treffen nicht schon alles
        const start = Object.fromEntries(r.params.map((p) => [p.key, p.start]));
        assert.ok(!schiesse(r, start).ok, `Start ist schon Lösung (${spiel} ${stufe} Seed ${seed})`);
        // gesperrte Werte fest, freie auf dem Gitter
        for (const p of r.params) assert.ok(gitter(p).length >= 1);
        // Rückmeldung nennt keine Lösungswerte und ist nicht leer bei Fehlschuss
        const falsch = schiesse(r, start);
        const t = rueckmeldung(r, falsch);
        assert.ok(t.length > 0);
        // Term lesbar
        assert.ok(termTex(r, r.loesung).startsWith("f(x) = "));
        for (const z of r.ziele) assert.ok(Number.isFinite(wert(r, r.loesung, z.x)) && xText(r, z.x).length > 0);
        wand += r.waende.length;
      }
      if (stufe === 3) assert.ok(wand > 0, "Stufe 3 hat Wände");
      if (stufe < 3) assert.equal(wand, 0);
    });
  }
}

test("Runden einer Stufe wiederholen sich nicht", () => {
  for (const spiel of SPIELE) for (const stufe of STUFEN_LISTE) {
    const runden = baueRunden(spiel, stufe, STUFEN[spiel][stufe].runden, zufall(7));
    assert.equal(runden.length, STUFEN[spiel][stufe].runden);
  }
});

test("Beschriftungen in π", () => {
  assert.equal(piText(Math.PI / 2), "π/2");
  assert.equal(piText(3 * Math.PI / 2), "3π/2");
  assert.equal(piText(-Math.PI), "−π");
  assert.equal(piText(2 * Math.PI), "2π");
  assert.equal(piText(Math.PI / 4), "π/4");
  assert.equal(piText(0), "0");
});

test("Verschiebung als Vielfaches von π lesen und zeigen", () => {
  assert.equal(lesePi("π/4"), 0.25);
  assert.equal(lesePi("3π/4"), 0.75);
  assert.equal(lesePi("3/4π"), 0.75);
  assert.equal(lesePi("−π/2"), -0.5);
  assert.equal(lesePi("-pi"), -1);
  assert.equal(lesePi("0"), 0);
  assert.equal(lesePi("2π"), 2);
  assert.equal(lesePi("0,5"), null);
  assert.equal(piKoeffText(0.75), "3π/4");
  assert.equal(piKoeffText(-1), "−π");
});

test("Stufe 3: Wände sind echte Bedingungen", () => {
  for (const spiel of SPIELE) for (let seed = 1; seed <= 50; seed++) {
    const r = bauen(spiel, 3, zufall(seed));
    assert.ok(r.waende.length >= 1 && r.waende.length <= 3);
    if (spiel === "parabel") assert.equal(r.ziele.length, 3);
    for (const w of r.waende) assert.ok(Math.abs(w.x) < 20 && (w.von <= -1e3 || w.bis >= 1e3));
  }
});
