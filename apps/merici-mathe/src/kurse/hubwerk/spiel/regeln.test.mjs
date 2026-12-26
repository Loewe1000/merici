// npx tsx --test src/kurse/hubwerk/spiel/regeln.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { wuerfel } from "../../spielwerk/zufall.js";
import { getippt, miss } from "./kinder.js";
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { tipp } from "./tipps.js";
import { satz } from "./worte.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall),
  E = (a, n, c, d) => ({ a, n, c, d }),
  eine = (mehr) => R.baueLage({ schienen: [{ bis: 12 }], tuer: 3, ziel: 1, robos: 3, raeder: [], ...mehr });
/** spielt den Plan des Lösers und gibt die Partie zurück */
function spielePlan(l) {
  const p = R.neuePartie(l);
  while (p.stand === "spielt") R.zug(p, R.besterPlan(p.alle, p.da, p.uebrig).plan[0].e[0]);
  return p;
}

test("die Schwingung hat Amplitude, Periode, Mittellinie und Verschiebung aus dem Term", () => {
  const s = E(2, 6, 1, 3);
  assert.ok(Math.abs(R.hoehe(s, 1) - 3) < 1e-9);
  assert.ok(Math.abs(R.hoehe(s, 4) - 5) < 1e-9);
  assert.ok(Math.abs(R.hoehe(s, 10) - 1) < 1e-9);
  assert.ok(Math.abs(R.hoehe(s, 2) - R.hoehe(s, 2 + R.periode(s))) < 1e-9);
});
test("jedes feste Level ist schaffbar, jedes Rad hängt auf einer Fahrt durch die Tür", () => {
  for (const l of FEST) {
    assert.equal(spielePlan(l).stand, "gewonnen", l.id);
    const p = R.neuePartie(l),
      alle = p.alle.reduce((m, f) => m | f.maske, 0);
    assert.equal(alle, p.da, l.id);
    assert.ok(
      l.schienen.every((s) => !R.anschlag({ ...E(1, 6, 0, 3), ...s.start, ...s.fest })),
      l.id,
    );
  }
});
test("ein Absturz ist immer erlaubt", () => {
  for (const l of [...FEST, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((s) => R.zufallshalle(s))]) {
    const p = R.neuePartie(l);
    assert.ok(R.besterPlan(p.alle, p.da, l.robos - 1).n >= l.ziel, l.id);
  }
});
test("Löser und Fahrt sind sich einig", () => {
  for (const l of FEST)
    for (const f of R.neuePartie(l).alle.slice(0, 80)) {
      const x = R.fahre(R.baueLage(l), f.e[0]);
      assert.equal(x.ende.art, "tuer", l.id);
      assert.equal(
        x.raeder.reduce((m, nr) => m | (1 << nr), 0),
        f.maske,
        l.id,
      );
    }
});
test("ohne Mathematik klappt es fast nie, mit Rechnen meistens", () => {
  FEST.forEach((l, i) => {
    for (const kind of ["raet", "probiert"]) assert.ok(miss(l, kind, wuerfel(i + 5), 60) <= 15, `${l.id} ${kind}`);
    if (i !== 0) assert.ok(miss(l, "nurHoehen", wuerfel(i + 5), 60) <= 45, `${l.id} nurHoehen`);
    if (i !== 1) assert.ok(miss(l, "doppelt", wuerfel(i + 5), 60) <= 15, `${l.id} doppelt`);
    assert.ok(miss(l, "rechnet", wuerfel(i + 5), 60) >= [90, 85, 70][Math.floor(i / 3)], `${l.id} rechnet`);
  });
});
test("wer drei selbst gefundene Wellen je Roboter prüft, gewinnt meist, ohne Sprung von Level zu Level", () => {
  let davor = 100;
  FEST.forEach((l, i) => {
    const n = miss(l, "sucht3", wuerfel(7), 120);
    assert.ok(n >= [90, 80, 70][Math.floor(i / 3)], `${l.id}: ${n}`);
    assert.ok(davor - n <= 17, `${l.id}: von ${davor} auf ${n}`);
    davor = n;
  });
});
test("einen Wert nach jeder Fahrt weiterzutippen reicht nie, auch nicht mit den Werten aus der Einführung", () => {
  for (const l of FEST) for (const von of [{}, { a: 2, d: 3 }]) assert.ok(getippt(l, von) < l.ziel, `${l.id}: ${getippt(l, von)}`);
});
test("Level 2 und 3 brauchen verschiedene b, Level 4 verschiedene c", () => {
  for (const [l, k] of [
    [FEST[1], "n"],
    [FEST[2], "n"],
    [FEST[3], "c"],
  ]) {
    const p = R.neuePartie(l);
    for (const x of R.WAHL[k]) {
      const nur = p.alle.filter((f) => f.e.some((e) => e.at(-1)[k] === x));
      assert.ok(R.besterPlan(nur, p.da, 3).n < l.ziel, `${l.id} ${k} ${x}`);
    }
  }
});
test("beim Start liegt keine Schiene vor einem Rad", () => {
  for (const l of FEST) {
    const p = R.baueLage(l);
    for (const r of p.raeder) assert.ok(Math.abs(R.hoehe(p.schienen[R.schieneBei(p, r.t)].start, 0) - r.h) >= 0.45, `${l.id} (${r.t}|${r.h})`);
  }
});
test("Meldungen nennen das Rad mit beiden Werten, beim Hammer passt der Unterschied zur Regel", () => {
  const rein = (t) => t.replace(/<[^>]+>/g, "").replace(/\u202f|\u00a0/g, " ");
  const l = R.baueLage(FEST[3]),
    f = R.einstellungen(FEST[3].schienen[0].fest)
      .map((x) => R.fahre(l, [x]))
      .find((x) => x.ende.art === "tuer" && satz.knapp(x));
  assert.match(rein(satz.durch(f, { lage: l })), /Beim Rad \(\d+(,\d)? \| \d+(,\d)?\) war die Schiene .* zu (hoch|tief)\./);
  for (const q of FEST.filter((x) => x.haemmer)) {
    const lage = R.baueLage(q),
      i = lage.schienen.length - 1;
    for (const x of R.einstellungen(lage.schienen[i].fest)) {
      const s = R.stoss(lage.haemmer[0], (t) => R.hoehe(x, t)),
        auf = (h) => Math.round(h * 10) / 10;
      if (s) assert.ok(auf(s.dort) - auf(s.hier) < 0.5 - 1e-9, `${q.id} ${JSON.stringify(x)}`);
    }
  }
});
test("Zufallshallen sind schaffbar und ratend kaum zu gewinnen", () => {
  let geraten = 0;
  for (let s = 0; s < 45; s++) {
    const l = R.zufallshalle(s * 7919 + 3),
      p = spielePlan(l);
    assert.equal(p.stand, "gewonnen", `Saat ${s}`);
    assert.ok(
      l.schienen.every((x) => !R.anschlag({ ...E(1, 6, 0, 3), ...x.start, ...x.fest })),
      `Saat ${s}: Start`,
    );
    assert.ok(l.ziel >= 5 && l.raeder.length >= l.ziel, `Saat ${s}: ${l.ziel}`);
    geraten += miss(l, "raet", wuerfel(s + 1), 4) / 100;
  }
  assert.ok(geraten <= 3, `geraten ${geraten}`);
  for (let s = 0; s < 6; s++) for (const nicht of [0, 1, 2, 3, 4]) assert.notEqual(R.zufallshalle(s, nicht).art, nicht);
});
test("Grenzfälle: Decke, Boden, Umsteigen, Tür, Hammer", () => {
  assert.equal(R.anschlag(E(3, 6, 0, 3)), null);
  assert.deepEqual(R.anschlag(E(3, 6, 0, 3.5)), { art: "decke", h: 6.5 });
  assert.deepEqual(R.anschlag(E(3, 6, 0, 2.5)), { art: "boden", h: -0.5 });
  assert.equal(R.fahre(eine(), [E(1, 6, 0, 3)]).ende.art, "tuer");
  assert.equal(R.fahre(eine(), [E(1, 6, 0, 3.5)]).ende.art, "wand");
  const zwei = eine({ schienen: [{ bis: 6 }, { bis: 12 }] });
  assert.equal(R.fahre(zwei, [E(1, 6, 0, 2), E(1, 6, 0, 3)]).ende.art, "luecke");
  assert.equal(R.fahre(zwei, [E(1, 6, 0, 3), E(2, 6, 0, 3)]).ende.art, "tuer");
  const h = eine({ haemmer: [{ t: 6, ...E(1, 4, 0, 4) }] });
  // Unterkante bei t = 6 in 3 m Höhe: bis 2,5 m passt der Roboter durch, auch wenn die Schiene vorher höher war
  assert.equal(R.fahre(h, [E(1.5, 8, 7, 3)]).ende.art, "wand");
  assert.deepEqual(
    R.stoss(h.haemmer[0], () => 2.5),
    null,
  );
  assert.equal(R.stoss(h.haemmer[0], () => 2.6).dort, 3);
  assert.equal(R.fahre(h, [E(2, 6, 3, 3)]).ende.art, "hammer");
  assert.equal(R.fahre(h, [E(2, 6, 6, 3)]).ende.art, "hammer");
  assert.equal(R.fahre(h, [E(1, 6, 0, 2)]).ende.art, "wand");
});
test("gestürzte Roboter bringen nichts, geholte Räder zählen nur einmal", () => {
  const l = FEST[0],
    p = R.neuePartie(l),
    da = p.da;
  assert.equal(R.zug(p, [E(1, 6, 0, 4)]).ende.art, "wand");
  assert.deepEqual([p.da, p.geholt, p.uebrig], [da, 0, 2]);
  const q = R.neuePartie(l),
    e = [E(2, 6, 0, 3)];
  assert.ok(R.zug(q, e).raeder.length > 0);
  assert.equal(R.zug(q, e).raeder.length, 0);
});
test("Tipps: Stufe 2 ohne Werte, Stufe 3 nennt höchstens einen Wert je Schiene", () => {
  for (const l of [...FEST, R.zufallshalle(5), R.zufallshalle(8)]) {
    const p = R.neuePartie(l);
    while (p.stand === "spielt") {
      assert.equal(tipp(p, 2).verraten.length, 0);
      const x = tipp(p, 3);
      assert.ok(x.raeder.length && x.verraten.length >= 1 && x.verraten.length <= 2, l.id);
      R.zug(p, R.besterPlan(p.alle, p.da, p.uebrig).plan[0].e[0]);
    }
  }
});
test("Texte sind kurz und ohne Gedankenstriche", () => {
  for (const l of LEVEL) {
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp]) assert.ok(t.length <= 112, `${l.id}: ${t.length} ${t}`);
    for (const t of [l.name, l.text, l.tipp, l.neu ?? ""]) assert.doesNotMatch(t, /[—–*!]| - /, l.id);
  }
  const f = R.fahre(eine(), [E(1, 6, 0, 3.5)]),
    t = satz.sturz(f).replace(/<[^>]+>/g, "");
  assert.match(t, /3,5/);
  assert.doesNotMatch(t, /[—–!]/);
});
