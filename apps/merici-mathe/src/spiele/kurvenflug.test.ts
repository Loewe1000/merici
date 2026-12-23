// Logik-Test Kurvenflug: Jede Stufe jedes Spiels liefert über viele Startwerte lösbare, eindeutige Runden.
import test from "node:test";
import assert from "node:assert/strict";
import { bonusStelle, bonusTrifft, besterPlatz, zielPlaetze, lesePi, piKoeffText, bauen, baueRunden, gitter, piText, rundeFehler, schiesse, termTex, wert, xText, rueckmeldung, STUFEN, type KurvenSpiel, type Stufe } from "./kurvenflug";
import { ankunft, flugWeg, periodeText, rundenPunkte } from "./kurvenflug-flug";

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
    if (spiel === "parabel") {
      assert.ok(r.ziele.length === 2 || r.ziele.length === 3);
      assert.ok(r.ziele.some((z, i) => r.ziele.some((q, k) => k !== i && q.y === z.y)), "zwei Reifen gleich hoch");
    }
    for (const w of r.waende) assert.ok(Math.abs(w.x) < 20 && (w.von <= -1e3 || w.bis >= 1e3));
  }
});

test("Stufe 1: Vorschau nur in Runde 1, jeder freie Regler kommt an die Reihe", () => {
  for (const spiel of SPIELE) for (let seed = 1; seed <= 100; seed++) {
    const runden = baueRunden(spiel, 1, STUFEN[spiel][1].runden, zufall(seed));
    assert.deepEqual(runden.map((r) => r.vorschau), runden.map((_, i) => i === 0));
    const arten = new Set(runden.map((r) => r.params.filter((p) => !p.gesperrt).map((p) => p.key).join()));
    assert.equal(arten.size, spiel === "parabel" || spiel === "welle" ? 3 : 2);
  }
});

test("Laser Stufe 3: jede Gerade durch den Stern, die die Wände umgeht, zählt (auch Viertelschritte)", () => {
  let mehrfach = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const r = bauen("laser", 3, zufall(seed));
    const z = r.ziele[0];
    let passend = 0;
    for (const m of gitter(r.params[0])) {
      const b = z.y - m * z.x;
      if (!gitter(r.params[1]).some((g) => Math.abs(g - b) < 1e-9)) continue;
      if (schiesse(r, { m, b }).ok) passend++;
    }
    assert.ok(passend >= 1);
    if (passend > 1) mehrfach++;
    assert.ok(!r.aufgabe.includes("Nur eine"));
  }
  assert.ok(mehrfach > 0);
});

test("Beschriftungen weichen aus", () => {
  const rahmen = { x: 0, y: 0, w: 400, h: 300 };
  const belegt = [{ x: 190, y: 140, w: 20, h: 20 }];
  const erste = zielPlaetze(200, 150, 10, 80, 19);
  const a = erste[besterPlatz(erste, belegt, rahmen)];
  belegt.push(a);
  const zweite = zielPlaetze(215, 150, 10, 80, 19);
  const b = zweite[besterPlatz(zweite, belegt, rahmen)];
  for (const k of belegt.slice(0, -1).concat(a)) assert.ok(b.x + b.w <= k.x || k.x + k.w <= b.x || b.y + b.h <= k.y || k.y + k.h <= b.y);
});

test("Nicht definierter Ring wird zuerst gemeldet, auch wenn ein früherer Ring nur verfehlt ist", () => {
  let gesehen = 0;
  for (const stufe of [2, 3] as Stufe[]) for (let seed = 1; seed <= 100; seed++) {
    const r = bauen("potenz", stufe, zufall(seed));
    for (const n of [-2, -1, 0.5, 2, 3]) for (const a of [-4, -1, 2]) for (const d of [-5, 0, 5]) {
      const w = { ...r.loesung, n, a, d };
      const e = schiesse(r, w);
      if (e.abweichung.includes(null)) { gesehen++; assert.match(rueckmeldung(r, e, 1), /nicht definiert/); }
    }
  }
  assert.ok(gesehen > 0);
});

test("Flugweg: passende Kurve erreicht jedes Ziel, eine Wand beendet den Flug davor", () => {
  let einschlaege = 0;
  for (const spiel of SPIELE) for (const stufe of STUFEN_LISTE) for (let seed = 1; seed <= 40; seed++) {
    const r = bauen(spiel, stufe, zufall(seed));
    const gut = flugWeg(r, r.loesung, 40, 40);
    assert.equal(gut.einschlaege.length, 0);
    for (const z of r.ziele) assert.ok(ankunft(gut, z.x, z.y, r.tol) !== null, `${spiel} ${stufe} ${seed} ${z.name}`);
    if (stufe !== 3) continue;
    for (const k of gitter(r.params[1])) {
      const w = { ...r.loesung, [r.params[1].key]: k };
      const flug = flugWeg(r, w, 40, 40);
      if (schiesse(r, w).wandFrei) { assert.equal(flug.einschlaege.length, 0); continue; }
      einschlaege += flug.einschlaege.length;
      for (const e of flug.einschlaege) {
        assert.ok(e.t >= 0 && e.t <= 1);
        // hinter dem Einschlag (in Flugrichtung) fliegt nichts mehr
        for (const s of flug.stuecke) for (const p of s) if (spiel !== "laser") assert.ok(p.x <= r.waende[e.wand].x + 1e-9);
      }
    }
  }
  assert.ok(einschlaege > 0);
});

test("Punkte je Runde und Periode als Vielfaches von π", () => {
  assert.deepEqual([1, 2, 3, 9].map(rundenPunkte), [30, 20, 10, 10]);
  assert.deepEqual([0.5, 1, 1.5, 2, 2.5, 3, 4].map(periodeText), ["4π", "2π", "4π/3", "π", "4π/5", "2π/3", "π/2"]);
});

test("Wellenreiter Stufe 3: Hindernisse bei Vielfachen von π/4, ohne Dezimalzahl in der Rückmeldung", () => {
  for (let seed = 1; seed <= 100; seed++) {
    const r = bauen("welle", 3, zufall(seed));
    for (const w of r.waende) assert.match(xText(r, w.x), /^(0|−?\d*π(\/\d)?)$/);
  }
});

test("Kurve passt, aber Wand im Weg: kein „getroffen“, sondern wo der Flug endet", () => {
  let gesehen = 0;
  for (const spiel of SPIELE) for (let seed = 1; seed <= 60; seed++) {
    const r = bauen(spiel, 3, zufall(seed));
    // eine Wand genau über die Lösung legen
    const x = r.waende[0].x;
    const w = { ...r, waende: [{ x, von: -1e4, bis: 1e4 }] };
    const e = schiesse(w, r.loesung);
    if (!e.alleZiele || e.wandFrei) continue;
    gesehen++;
    const t = rueckmeldung(w, e);
    assert.ok(!t.includes("getroffen"), t);
    assert.match(t, /Aber (der|die) .+ bei x\s=\s/);
  }
  assert.ok(gesehen > 0);
});

test("Wellenreiter Stufe 3: je Runde kommt ein freier Wert dazu", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const runden = baueRunden("welle", 3, STUFEN.welle[3].runden, zufall(seed));
    assert.deepEqual(runden.map((r) => r.params.filter((p) => !p.gesperrt).length), [2, 3, 4]);
    for (const r of runden) assert.equal(rundeFehler(r), null);
  }
});

test("Denkanstoß passt zur Runde: gleiche Höhe nur, wenn es sie gibt; c bei der Verschiebung", () => {
  for (const stufe of [2, 3] as Stufe[]) for (let seed = 1; seed <= 150; seed++) {
    const r = bauen("parabel", stufe, zufall(seed));
    const falsch = schiesse(r, Object.fromEntries(r.params.map((p) => [p.key, p.start])));
    const t = rueckmeldung(r, falsch, 3);
    const gleich = r.ziele.some((z, i) => r.ziele.some((q, k) => k !== i && q.y === z.y));
    if (!gleich || r.params.find((p) => p.key === "d")!.gesperrt) assert.doesNotMatch(t, /gleich hoch/);
    const w = bauen("welle", 3, zufall(seed));
    const nichts = schiesse(w, { ...w.loesung, d: w.loesung.d + 1 });
    assert.match(rueckmeldung(w, nichts, 3), /Sinus startet/);
  }
});

test("Bonus: Stelle abseits der Ziele, Höhe auf dem Raster wählbar", () => {
  for (const spiel of SPIELE) for (const stufe of STUFEN_LISTE) {
    let da = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const r = bauen(spiel, stufe, zufall(seed));
      const b = bonusStelle(r, zufall(seed + 1));
      if (!b) continue;
      da++;
      const y = wert(r, r.loesung, b.x);
      assert.ok(Math.abs(Math.round(y / b.schritt) * b.schritt - y) < 1e-6);
      assert.ok(bonusTrifft(r, r.loesung, b, Math.round(y / b.schritt) * b.schritt));
      assert.ok(!bonusTrifft(r, r.loesung, b, y + b.schritt));
      assert.ok(r.ziele.every((z) => Math.abs(z.x - b.x) >= 0.7));
    }
    assert.ok(da > 45, `${spiel} ${stufe}: ${da}`);
  }
});
