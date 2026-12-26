import assert from "node:assert/strict";
import test from "node:test";
import { quote } from "./kinder.js";
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { tipp } from "./tipps.js";
import { LAGEN } from "./zufall-lagen.js";
import { wuerfel } from "../../spielwerk/zufall.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall);

test("jedes feste Level gelingt mit guter Rechnung in mindestens neun von zehn Fällen", () => {
  for (const l of FEST) {
    const q = quote(l, "plant", 120, 1);
    assert.ok(q >= 90, `${l.id}: ${q}`);
  }
});
test("blindes Probieren scheitert meistens", () => {
  for (const l of FEST) {
    const q = quote(l, "raet", 120);
    assert.ok(q <= 20, `${l.id}: ${q}`);
  }
});
test("Rechnen ohne großen Plan reicht, ab Level 4 genügt kein festes Vielfaches des Hungers", () => {
  const ENDLOS = LEVEL.find((l) => l.zufall),
    lagen = Array.from({ length: 60 }, (_, i) => R.zufallslage(i * 7919 + 1));
  for (const l of [...FEST, ENDLOS]) {
    const woher = l.zufall ? (i) => lagen[i % 60] : l,
      q = quote(woher, "rechnet", 120);
    assert.ok(q >= 75, `${l.id} rechnet: ${q}`);
    if (LEVEL.indexOf(l) < 3) continue;
    for (const k of [...Object.keys(R.FAUST), "gleich"]) {
      const f = quote(woher, k, 120);
      assert.ok(f <= 45, `${l.id} ${k}: ${f}`); // im Mittel unter 40, bei 120 Spielen schwankt es
    }
  }
});
test("alle Endlos-Lagen lassen sich lesen, auch gespiegelt", () => {
  assert.ok(LAGEN.length >= 60);
  for (const t of LAGEN) {
    const vorrat = +t.split(" ")[1];
    assert.ok(vorrat >= 150 && vorrat <= 330 && t.split(" | ").length === 4, t);
  }
  for (let s = 0; s < 400; s++) {
    const l = R.zufallslage(s),
      F = R.NETZE[l.netz].faecher.length;
    for (const b of l.bretter) {
      assert.ok(b.gaeste.every((g) => g.fach >= 0 && g.fach < F && (g.braucht > 0 || g.hoechstens > 0)));
      assert.ok(b.weichen.flat().every((x) => x > 0) && R.stellungen(l, b).length > 1);
    }
  }
});
test("Tipps nennen je Brett höchstens eine Weiche, auch wenn man immer wieder fragt", () => {
  for (const l0 of FEST.slice(1)) {
    const l = { ...l0, bretter: l0.bretter.map((b) => ({ ...b, gaeste: b.gaeste.map((g) => ({ art: g.braucht ? "flamingo" : "kauz", ...g })) })) },
      p = R.neuePartie(l),
      b = R.brettVon(l, p);
    let verraten = null;
    const genannt = new Set();
    // leeres Brett, dann der Reihe nach viele verschiedene Aufstellungen
    for (const s of [R.leer(l, b), ...R.stellungen(l, b).slice(0, 30).map((x) => x.stellung)]) {
      const t = tipp(l, p, s, 3, verraten);
      if (t.verrat) genannt.add(JSON.stringify(t.verrat));
      verraten = t.verrat ?? verraten;
    }
    assert.ok(genannt.size <= 1, `${l.id}: ${[...genannt]}`);
  }
});
test("Nachlegen: einmal im Level, danach entscheidet der erste Regen", () => {
  const l = FEST.find((x) => x.id === "weiche-4"),
    p = R.neuePartie(l),
    voll = R.stellungen(l, R.brettVon(l, p))[0].stellung;
  assert.equal(p.nach, 1);
  R.oeffne(l, p, voll, 10);
  assert.equal(p.nach, 1);
  p.da = p.da.map(() => 0);
  R.oeffne(l, p, voll, 10);
  assert.equal(p.nach, 0);
  p.da = p.da.map(() => 0);
  assert.equal(R.stand(l, p), "zu");
  assert.equal(R.oeffne(l, p, voll, 10), null);
});
test("50 Zufallslagen sind schaffbar und haben genug Vorrat", () => {
  let gut = 0;
  for (let s = 1; s <= 50; s++) {
    const l = R.zufallslage(s * 7919);
    assert.equal(l.bretter.length, 3);
    const p = R.neuePartie(l),
      plan = R.plane(l, R.brettVon(l, p), p.da, p.vorrat);
    assert.ok(plan.chance > 0.85, `Saat ${s}: ${plan.chance}`);
    gut += quote(l, "plant", 6, 1);
  }
  assert.ok(gut / 50 >= 90, `Quote ${gut / 50}`);
});
test("Anteile ergeben zusammen 1, umgedrehte Weichen tauschen die Seiten", () => {
  for (const l of FEST)
    for (const b of l.bretter)
      for (const { stellung } of R.stellungen(l, b).slice(0, 12)) {
        const summe = R.anteile(l, b, stellung).reduce((a, x) => a + R.wert(x), 0);
        assert.ok(Math.abs(summe - 1) < 1e-9);
      }
  const l = FEST.find((x) => x.drehen),
    b = l.bretter[0],
    s = R.stellungen(l, b)[0].stellung.map((x) => x && { ...x });
  const k = s.findIndex(Boolean),
    alt = R.ast(b, s, k, 0).join("/");
  s[k].um = !s[k].um;
  assert.equal(R.ast(b, s, k, 1).join("/"), alt);
});
test("der Regen zählt richtig und trifft im Mittel die Anteile", () => {
  const l = FEST.find((x) => x.netz === "raute"),
    b = l.bretter[0],
    s = R.stellungen(l, b)[3].stellung,
    zufall = wuerfel(5).zahl,
    n = 20000,
    e = R.lasse(l, b, s, n, zufall);
  assert.equal(
    e.faecher.reduce((a, x) => a + x, 0),
    n,
  );
  assert.equal(e.zahl[0][0] + e.zahl[0][1], n);
  R.anteile(l, b, s).forEach((a, f) => assert.ok(Math.abs(e.faecher[f] / n - R.wert(a)) < 0.02));
});
test("ungültige Öffnungen ändern nichts, nochmal stellt den Brettbeginn her", () => {
  const l = FEST.find((x) => x.vorrat),
    p = R.neuePartie(l),
    b = R.brettVon(l, p),
    leer = R.leer(l, b),
    voll = R.stellungen(l, b)[0].stellung,
    vor = JSON.stringify(p);
  assert.equal(R.oeffne(l, p, leer, 30), null);
  assert.equal(R.oeffne(l, p, voll, 0), null);
  assert.equal(R.oeffne(l, p, voll, p.vorrat + 10), null);
  assert.equal(JSON.stringify(p), vor);
  assert.ok(R.oeffne(l, p, voll, 30));
  assert.equal(p.vorrat, l.vorrat - 30);
  R.nochmal(l, p);
  assert.equal(p.vorrat, l.vorrat);
  assert.equal(p.nach, l.nachlegen);
  assert.ok(p.da.every((x) => x === 0));
});
test("Tipps gibt es für jeden Stand und jede Stufe", () => {
  for (const l0 of [...FEST, R.zufallslage(77)]) {
    const l = { ...l0, bretter: l0.bretter.map((b) => ({ ...b, gaeste: b.gaeste.map((g) => ({ art: g.braucht ? "flamingo" : "kauz", ...g })) })) };
    for (let nr = 0; nr < l.bretter.length; nr++) {
      const p = R.neuePartie(l);
      if (nr) R.beginneBrett(l, p, nr);
      const b = R.brettVon(l, p),
        alle = R.stellungen(l, b);
      for (const s of [R.leer(l, b), alle[0].stellung, alle.at(-1).stellung, R.plane(l, b, p.da, R.maxKugeln(l, p)).stellung])
        for (const stufe of [2, 3]) {
          const t = tipp(l, p, s, stufe);
          assert.ok(t.text.length > 20 && !/undefined|NaN|Infinity/.test(t.text), `${l.id} ${nr} ${stufe}: ${t.text}`);
        }
    }
  }
});
test("Leveltexte: kurz, ohne Gedankenstriche und Sternchen", () => {
  for (const l of LEVEL) {
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp]) assert.ok(t.length <= 112, `${t.length}: ${t}`);
    for (const t of [l.name, l.text, l.tipp, l.neu ?? ""]) assert.ok(!/[–—*]/.test(t), t);
  }
});
