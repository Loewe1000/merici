import assert from "node:assert/strict";
import test from "node:test";
import { KAPITEL } from "./level.js";
import {
  ARTEN,
  KINDER,
  N,
  abstand,
  bestwert,
  bewerte,
  einFalzReicht,
  erzeuge,
  falte,
  falteAlle,
  falteBlatt,
  flach,
  grund,
  kaestchen,
  kannZurueck,
  lagen,
  linien,
  loche,
  neuePartie,
  nr,
  pack,
  seite,
  spiegle,
  zurueck,
} from "./regeln.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall);
/** Spielt den berechneten Plan über dieselben Züge wie das Kind */
function spiele(lage) {
  const b = bestwert(lage),
    pa = neuePartie(lage);
  for (let s = 0; s <= b.falze.length; s++) {
    if (s) assert.ok(falteBlatt(pa, b.falze[s - 1]));
    for (const d of b.plan.filter((x) => x.stufe === s)) assert.ok(loche(pa, d.q));
  }
  return { b, pa };
}

test("Texte und Aufbau der Level", () => {
  assert.equal(KAPITEL.length, 3);
  assert.ok(LEVEL.length >= 7 && LEVEL.length <= 10);
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  assert.ok(LEVEL.at(-1).zufall);
  for (const l of LEVEL) {
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp]) {
      assert.ok(t.length <= 112, `${l.id}: ${t.length}`);
      assert.doesNotMatch(t, /[–—*!]/);
    }
    const zahlen = l.lage && [l.text.match(/alle (\d+) Kleckse/)?.[1], l.text.match(/(\d+) Druck/)?.[1]];
    if (zahlen) assert.deepEqual(zahlen.map(Number), [l.lage.kleckse.length, l.lage.drucke], l.id);
  }
});

test("Jedes feste Level ist schaffbar, der Bestwert stimmt", () => {
  for (const l of FEST) {
    const alle = [...l.lage.kleckse, ...l.lage.sterne].map(nr);
    assert.equal(new Set(alle).size, alle.length, l.id);
    const { b, pa } = spiele(l.lage);
    assert.equal(b.drucke, l.lage.best, l.id);
    assert.ok(b.drucke <= l.lage.drucke, l.id);
    assert.ok(bewerte(pa).geschafft, l.id);
  }
});

test("Ohne die Mathematik klappt kein festes Level, mit Rechnen schon", () => {
  for (const { id, lage } of FEST) {
    for (const k of ["einzeln", "mitte", "schiebt", "verzaehlt"]) assert.equal(KINDER[k](lage), 0, `${id} ${k}`);
    assert.ok(KINDER.raet(lage) < 0.15, id);
    assert.ok(KINDER.rechnet(lage) >= 0.5, id);
    if (lage.falze > 1) assert.ok(!einFalzReicht(lage), `${id}: ein Falz reicht`);
  }
});

test("Zufallsblätter sind schaffbar und nicht geschenkt", () => {
  LEVEL.at(-1).wuerfel.forEach((v, i) => {
    for (let s = 0; s < 40; s++) {
      const lage = erzeuge(1000 * i + s, v),
        { pa } = spiele(lage);
      assert.ok(bewerte(pa).geschafft);
      assert.ok(pa.drucke.length < lage.drucke);
      assert.ok(!einFalzReicht(lage), `Vorgabe ${i}, Saat ${s}: ein Falz reicht`);
      assert.equal(KINDER.einzeln(lage) + KINDER.mitte(lage) + KINDER.schiebt(lage), 0);
    }
  });
  assert.deepEqual(erzeuge(5, LEVEL.at(-1).wuerfel[1]), erzeuge(5, LEVEL.at(-1).wuerfel[1]));
});

test("Die Erklärung nach einem Fehlversuch stimmt immer", () => {
  const gleich = (p, q) => p[0] === q[0] && p[1] === q[1],
    arten = {};
  for (const { lage } of FEST)
    for (const f of linien(flach(), lage.arten)) {
      const zweite = lage.falze > 1 ? linien(falteAlle([f]), lage.arten).filter((_, i) => i % 3 === 0) : [null];
      for (const g of zweite)
        for (const vorab of [null, ...lage.kleckse.slice(0, 3)]) {
          const pa = neuePartie(lage);
          if (vorab) loche(pa, vorab);
          falteBlatt(pa, f);
          if (g) falteBlatt(pa, g);
          for (const k of lage.kleckse.slice(-3)) loche(pa, pack(pa).wo[nr(k)]);
          if (bewerte(pa).geschafft) continue;
          const { art, k, m, q, a, b, falz, stern, klecks, druck } = grund(pa),
            wo = pack(pa).wo;
          arten[art] = (arten[art] ?? 0) + 1;
          if (art === "getroffen") {
            assert.ok(druck.durch.includes(nr(stern)));
            if (klecks) assert.ok(druck.durch.includes(nr(klecks)));
            continue;
          }
          assert.ok(!pa.loecher.has(nr(k)));
          if (q) assert.deepEqual(wo[nr(k)], q);
          if (art === "abstand") {
            const s = pack(pa).falze[falz];
            assert.notEqual(a, b);
            assert.deepEqual([abstand(s, k), abstand(s, m)], [a, b]);
            assert.ok(seite(s, k) * seite(s, m) < 0);
            assert.ok(!gleich(pa.packs[falz + 1].wo[nr(k)], pa.packs[falz + 1].wo[nr(m)]));
          }
          const hier = pa.drucke.filter((d) => q && gleich(d.q, q));
          if (art === "frueh") assert.ok(hier.length && hier.every((d) => !gleich(pa.packs[d.stufe].wo[nr(k)], q)));
          if (art === "verdeckt") assert.deepEqual(wo[nr(stern)], q);
          if (art === "verdeckt" || art === "offen") assert.equal(hier.length, 0);
        }
    }
  assert.deepEqual(Object.keys(arten).sort(), ["abstand", "frueh", "getroffen", "offen", "verdeckt"]);
});

test("Level 1, Falz um eins daneben: Die Erklärung nennt beide Abstände", () => {
  const pa = neuePartie(LEVEL[0].lage);
  falteBlatt(pa, { art: "s", c: 4 });
  loche(pa, [6, 3]);
  loche(pa, [5, 6]);
  assert.deepEqual(grund(pa), { art: "abstand", k: [1, 3], m: [6, 3], falz: 0, a: 3.5, b: 1.5 });
});

test("Falten: Spiegeln, kleiner Teil, alles bleibt auf der Matte", () => {
  for (const f of linien(flach()))
    for (let i = 0; i < N * N; i++) {
      const p = kaestchen(i),
        q = spiegle(f, p);
      assert.deepEqual(spiegle(f, q), p);
      assert.equal(abstand(f, p), abstand(f, q));
      assert.ok(seite(f, p) * seite(f, q) <= 0);
    }
  assert.equal(falte(flach(), { art: "s", c: 3 }).falze[0].klappt, -1);
  assert.equal(falte(flach(), { art: "s", c: 6 }).falze[0].klappt, 1);
  assert.equal(falte(flach(), { art: "d", c: 7 }), null); // nur eine halbe Ecke
  for (const f of linien(flach()))
    for (const g of linien(falteAlle([f]))) {
      const p = falteAlle([f, g]);
      assert.ok(p.wo.every(([x, y]) => x >= 1 && y >= 1 && x <= N && y <= N));
      assert.equal(new Set(p.teile.map((t) => t.bits)).size, p.stapel.length);
    }
});

test("Schräger Falz: Kästchen auf der Linie bleiben und haben eine Lage", () => {
  const p = falteAlle([{ art: "d", c: 0 }]);
  assert.deepEqual(p.wo[nr([4, 4])], [4, 4]);
  assert.equal(lagen(p, [4, 4]).length, 1);
  const [i, j] = [nr([2, 6]), nr([6, 2])];
  assert.deepEqual(p.wo[i], p.wo[j]);
});

test("Zwei Falze im rechten Winkel geben vier Lagen, die Reihenfolge zählt", () => {
  const p = falteAlle([
    { art: "s", c: 3 },
    { art: "w", c: 5 },
  ]);
  assert.deepEqual(
    new Set(lagen(p, [5, 3])),
    new Set(
      [
        [5, 3],
        [2, 3],
        [5, 8],
        [2, 8],
      ].map(nr),
    ),
  );
  const lage = LEVEL.find((l) => l.id === "falz-9").lage;
  assert.ok(KINDER.rechnet(lage) < 1);
});

test("Partie: Drucke begrenzt, Zurück nur ohne Loch danach, kein Druck ins Leere", () => {
  const lage = { arten: ARTEN, falze: 1, drucke: 2, kleckse: [[1, 1]], sterne: [[8, 1]] },
    pa = neuePartie(lage);
  assert.ok(!kannZurueck(pa));
  assert.ok(loche(pa, [3, 3]));
  assert.equal(loche(pa, [3, 3]), null);
  assert.ok(falteBlatt(pa, { art: "s", c: 4 }));
  assert.ok(!falteBlatt(pa, { art: "w", c: 4 }));
  assert.ok(zurueck(pa));
  assert.ok(!kannZurueck(pa)); // flach gibt es nichts zu öffnen
  assert.ok(falteBlatt(pa, { art: "s", c: 4 }));
  assert.equal(loche(pa, [1, 1]), null); // dort liegt kein Papier mehr
  assert.equal(loche(pa, [8, 1]).length, 2);
  assert.ok(!zurueck(pa));
  assert.equal(loche(pa, [7, 1]), null);
  const e = bewerte(pa);
  assert.ok(!e.geschafft && !e.uebrig.length && e.kaputt.length === 1);
  assert.equal(pack(pa).falze.length, 1);
});
