import assert from "node:assert/strict";
import { test } from "node:test";
import { ARTEN, KAPITEL } from "./level.js";
import * as R from "./regeln.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall),
  weiten = (text) => text.split(" ").map((t) => ({ z: Number(t.split("/")[0]), n: Number(t.split("/")[1]) })),
  saaten = Array.from({ length: 60 }, (_, i) => i * 977 + 3);
/** Anteil der Kinder, die in höchstens `bis` Versuchen gewinnen */
const quote = (lage, kind, bis, n = 200) => Array.from({ length: n }, (_, i) => R.versucheBis(lage, kind, i + 1,
  bis)).filter((x) => x <= bis).length / n;

test("Zahlen lesen und schreiben", () => {
  for (const [f, w] of [["3/4", 90], ["1 1/4", 150], ["2", 240], ["0,75", 90], ["150%", 180], ["2,(6)", 320], ["0,(3)", 40], ["0,8(3)",
    100], ["1,875", 225]]) assert.equal(R.wertVon(f), w, f);
  assert.throws(() => R.wertVon("1/7"));
  for (const w of [90, 150, 240, 320, 100]) assert.equal(R.wertVon(R.form(w)), w);
  for (const w of [40, 90, 120, 150, 225, 320]) for (const f of R.schreibweisen(w, "begdpu")) assert.equal(R.wertVon(f), w, f);
});

test("Sprungfolgen behalten den eingestellten Nenner", () => {
  assert.deepEqual(R.folge(3, { z: 3, n: 4 }).map((s) => s.z + "/" + s.n), ["3/4", "6/4", "9/4", "12/4"]);
  assert.deepEqual(R.folge(3, { z: 4, n: 5 }, "rechts").map((s) => s.z + "/" + s.n), ["11/5", "7/5", "3/5"]);
  assert.equal(R.folge(3, { z: 1, n: 12 }).length, 36);
  assert.equal(R.folge(1, { z: 3, n: 2 }).length, 0);
});

test("Gründe: Netz, müde, daneben, zu viele Sprünge, zu lange Weite", () => {
  const l = LEVEL.find((x) => x.id === "floh-7");
  assert.equal(R.versuche(l, weiten("3/4 5/8")).sieg, true);
  const netz = R.versuche(l, weiten("3/8 5/8"));
  assert.deepEqual([netz.grund.art, netz.grund.floh, netz.floehe[0].sprung.length], ["netz", 0, 1]);
  const zuviel = R.versuche(LEVEL.find((x) => x.id === "floh-6"), weiten("3/4 2/5"));
  assert.deepEqual([zuviel.grund.art, zuviel.grund.spruenge], ["zuviel", 11]);
  const eins = { ende: 2, fliegen: ["1 1/4"], spruenge: 9 },
    g = R.versuche(eins, weiten("6/5")).grund;
  assert.deepEqual([g.art, g.abstand, g.zuweit, g.nr], ["daneben", 6, false, 0]);
  assert.equal(R.versuche(eins, weiten("4/3")).grund.zuweit, true);
  const rechts = { ende: 3, floehe: ["rechts"], fliegen: ["2"], spruenge: 9 };
  assert.equal(R.versuche(rechts, weiten("6/5")).grund.zuweit, true); // von rechts liegt „zu weit“ links von der Fliege
  // müde nur, wer nicht ankommt: mit 1/8 träfe der Floh die Fliege bei 15/8, die Sprünge sind aber verbraucht
  const lang = LEVEL.find((x) => x.id === "floh-3"),
    muede = R.versuche(lang, weiten("1/8"));
  assert.deepEqual([muede.grund.art, muede.floehe[0].sprung.length, muede.floehe[0].muede], ["muede", 8, true]);
  assert.equal(R.versuche(lang, weiten("3/8")).floehe[0].muede, false);
  assert.equal(R.versuche({ ende: 1, fliegen: ["1/2"], spruenge: 9 }, weiten("3/2")).grund.art, "keiner");
});

test("Rückmeldung bei einem Floh: zwischen welchen Landungen die Fliege sitzt, ohne die Lücke zu nennen", () => {
  const nenne = (id, w) => R.versuche(LEVEL.find((x) => x.id === id), weiten(w)).grund,
    wo = (g) => [g.davor?.z ?? null, g.danach?.z ?? null];
  assert.deepEqual(wo(nenne("floh-3", "3/4")), [6, 9]);
  assert.deepEqual(wo(nenne("floh-2", "2/3")), [4, 6]);
  assert.deepEqual(wo(nenne("floh-3", "4/2")), [null, 4]);
  assert.deepEqual(wo(nenne("floh-2", "3/2")), [3, null]);
  for (const l of FEST.filter((x) => !x.floehe))
    for (const w of R.WEITEN) {
      const g = R.versuche(l, [w]).grund;
      if (g?.art !== "daneben") continue;
      const f = R.werte(l).fliegen[g.fliege];
      assert.ok(g.offen && (!g.davor || g.davor.wert < f) && (!g.danach || g.danach.wert > f));
      // wer eine genannte Zahl abschreibt, gewinnt höchstens im ersten Level
      if (l.id !== "floh-1") for (const x of R.genannt(g)) assert.ok(!R.loesungen(l).some((s) => R.weite(s.weiten[0]) === x), l.id);
    }
});

test("Der Startwert gehört in keinem Level zur Lösung und klebt mit zwei Flöhen nie sofort", () => {
  for (const l of FEST) {
    assert.ok(R.loesungen(l).every((s) => s.weiten.every((w) => R.weite(w) !== R.weite(R.START))), l.id);
    assert.ok(R.versuche(l, R.kopf(l).map(() => R.START)).floehe.every((f) => !f.klebt), l.id);
  }
});

test("Netze entscheiden: ohne sie gäbe es in allen Leveln mit Netz weitere Lösungen", () => {
  for (const l of FEST.filter((x) => x.spinnen)) assert.ok(R.loesungen({ ...l, spinnen: [] }).length > R.loesungen(l).length, l.id);
});

test("jedes feste Level ist schaffbar, das Ziel steht im Text, höchstens zwei Lösungen", () => {
  for (const l of FEST) {
    const s = R.loesungen(l);
    assert.ok(s.length >= 1 && s.length <= 2, l.id + " " + s.length);
    assert.equal(R.versuche(l, s[0].weiten).sieg, true);
    assert.ok(l.text.includes(l.spruenge + " Sprüngen") || l.text.includes(l.spruenge + " Sprünge."), l.id);
    if (l.id !== "floh-1") assert.equal(R.billig(l), false, l.id + ": Ablesen genügt");
  }
});

test("ohne Mathematik gelingt es selten, mit Rechnen fast immer", () => {
  for (const l of FEST.slice(1)) {
    assert.ok(R.versucheBis(l, "rechnet", 1, 5) <= 5, l.id);
    for (const kind of ["liestAb", "schreibtAb", "faul"]) assert.equal(R.versucheBis(l, kind, 1, 3), Infinity, `${l.id} ${kind}`);
    for (const kind of ["raet", "probiert"]) assert.ok(quote(l, kind, 5) < 0.2, `${l.id} ${kind}`);
  }
});

test("neue Leinen: schaffbar, nicht abzulesen, gut zu sehen", () => {
  for (const art of ARTEN) {
    let naiv = 0;
    for (const x of saaten) {
      const l = R.erzeuge(x, art),
        { fliegen, spinnen } = R.werte(l),
        s = R.loesungen(l);
      assert.ok(s.length >= 1);
      assert.deepEqual(l, R.erzeuge(x, art));
      assert.equal(new Set([...fliegen, ...spinnen]).size, art.fliegen + art.spinnen);
      const alle = [...fliegen, ...spinnen].sort((a, b) => a - b);
      assert.ok(alle.every((w, i) => !i || w - alle[i - 1] >= 20));
      assert.equal(R.billig(l), false);
      assert.ok(R.versucheBis(l, "rechnet", 1, 6) <= 6);
      assert.ok(s.every((q) => q.weiten.every((w) => R.weite(w) !== R.weite(R.START))));
      assert.ok(R.versuche(l, R.kopf(l).map(() => R.START)).floehe.every((f) => !f.klebt));
      naiv += quote(l, "probiert", 5, 10);
    }
    assert.ok(naiv / saaten.length < 0.1);
  }
});

test("Leveltexte", () => {
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  assert.equal(LEVEL.at(-1).zufall, true);
  for (const l of LEVEL)
    for (const t of [l.name, l.text, l.tipp, l.neu ?? ""]) {
      assert.ok(t.length <= 112, l.id + " " + t.length);
      assert.doesNotMatch(t, /[—–*]| - /);
    }
  for (const l of LEVEL) assert.ok(l.name.length <= 16);
});
