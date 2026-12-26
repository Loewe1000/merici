import assert from "node:assert/strict";
import test from "node:test";
import { wuerfel } from "../../spielwerk/zufall.js";
import { KAPITEL } from "./level.js";
import { quote } from "./kinder.js";
import {
  ARTEN,
  KINDER,
  N,
  abstand,
  ausweg,
  bestwert,
  bewerte,
  drucke,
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
  naechster,
  neuePartie,
  nr,
  pack,
  seite,
  spiegle,
  zurueck,
} from "./regeln.js";
import { tipp } from "./tipps.js";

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
  const mit = (falze) => {
    const packs = falze.map((_, i) => falteAlle(falze.slice(0, i + 1)));
    return drucke(lage, [flach(), ...packs]).length;
  };
  const [w, d] = [
    { art: "w", c: 3 },
    { art: "d", c: -1 },
  ];
  assert.equal(mit([w, d]), 4);
  assert.ok(mit([d, w]) > lage.drucke);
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

test("Leuchttisch: Öffnen kostet Vorrat, ohne Leuchttisch ist es frei", () => {
  const lage = FEST.find((l) => l.id === "falz-4").lage,
    pa = neuePartie(lage);
  for (let i = 0; i < lage.zurueck; i++) assert.ok(falteBlatt(pa, { art: "s", c: 3 }) && zurueck(pa));
  assert.ok(falteBlatt(pa, { art: "s", c: 3 }));
  assert.ok(!kannZurueck(pa) && !zurueck(pa));
  const frei = neuePartie(FEST[1].lage);
  for (let i = 0; i < 9; i++) assert.ok(falteBlatt(frei, { art: "s", c: 3 }) && zurueck(frei));
  assert.deepEqual(
    FEST.map((l) => l.lage.zurueck !== undefined),
    FEST.map((_, i) => i > 2),
  );
});

/** Macht, was der Tipp der Stufe 3 sagt. Gibt false zurück, wenn es nichts mehr zu tun gibt */
function folge(pa) {
  const z = tipp(pa, 3).schritt;
  if (z.art === "falz") assert.ok(falteBlatt(pa, z.f));
  else if (z.art === "druck") assert.ok(loche(pa, z.q));
  else if (z.art === "zurueck") assert.ok(zurueck(pa));
  return z.art === "falz" || z.art === "druck" || z.art === "zurueck";
}
test("Tipps: Stufe 3 führt von jedem gewinnbaren Stand zu einem gewinnbaren Stand und bis zum Sieg", () => {
  const w = wuerfel(11),
    lagenListe = [...FEST.map((l) => l.lage), ...LEVEL.at(-1).wuerfel.flatMap((v, i) => [1, 2, 3].map((s) => erzeuge(70 * i + s, v)))],
    arten = {};
  for (const lage of lagenListe)
    for (let versuch = 0; versuch < 14; versuch++) {
      const pa = neuePartie(lage);
      // ein paar zufällige Züge, dann den Tipps folgen
      for (let i = 0; i < versuch % 5; i++) {
        const was = w.zahl();
        if (was < 0.45) falteBlatt(pa, w.wahl(linien(pack(pa), lage.arten)) ?? { art: "s", c: 4 });
        else if (was < 0.7) zurueck(pa);
        else loche(pa, pack(pa).wo[nr(w.wahl(lage.kleckse))]);
      }
      if (!ausweg(pa)) {
        assert.equal(naechster(pa).art, "verloren");
        for (const n of [2, 3]) assert.match(tipp(pa, n).text, /Von vorn/);
        arten.verloren = (arten.verloren ?? 0) + 1;
        continue;
      }
      for (let i = 0; ; i++) {
        assert.ok(i < 12);
        const zwei = tipp(pa, 2),
          drei = tipp(pa, 3);
        arten[drei.schritt.art] = (arten[drei.schritt.art] ?? 0) + 1;
        for (const t of [zwei, drei]) {
          const nackt = t.text.replace(/<[^>]*>/g, "");
          assert.ok(nackt.length < 150, nackt);
          assert.doesNotMatch(nackt, /[–—*!]|undefined|null|NaN/);
        }
        assert.ok(!zwei.falz && !/Spalte|Zeile/.test(zwei.text), "Stufe 2 nennt keine Linie");
        if (drei.schritt.nummer) assert.ok(!drei.falz && !/Spalte|Zeile/.test(drei.text), "der zweite Falz bleibt offen");
        if (zwei.schritt.paar) {
          const [a, b] = zwei.schritt.paar;
          for (const q of [a, b]) assert.ok(lage.kleckse.some((k) => String(pack(pa).wo[nr(k)]) === String(q)));
        }
        if (!folge(pa)) break;
        assert.ok(ausweg(pa), "nach dem Tipp noch gewinnbar");
      }
      assert.ok(bewerte(pa).geschafft);
    }
  assert.deepEqual(Object.keys(arten).sort(), ["auf", "druck", "falz", "verloren", "zurueck"]);
});

const nackt = (pa, n) => tipp(pa, n).text.replace(/<[^>]*>/g, "");
test("Tipps: Ein richtiger Falz ohne den nötigen Druck davor wird nicht verworfen", () => {
  const drei = neuePartie(FEST[2].lage);
  falteBlatt(drei, { art: "s", c: 5 });
  assert.equal(nackt(drei, 2), "Der Falz passt, aber bei (4|5) liegt ein Klecks auf einem Stern. Geh zurück und loche diesen Klecks vorher.");
  assert.equal(nackt(drei, 3), "Der Falz passt, aber davor fehlt ein Druck. Geh zurück und loche zuerst bei (7|5).");
  const zahl = { richtig: 0, falsch: 0, zwei: 0 };
  for (const { lage } of FEST)
    for (const f of linien(flach(), lage.arten))
      for (const g of [null, ...(lage.falze > 1 ? linien(falteAlle([f]), lage.arten).filter((_, i) => i % 9 === 4) : [])]) {
        const pa = neuePartie(lage),
          falze = g ? [f, g] : [f];
        falze.forEach((x) => assert.ok(falteBlatt(pa, x)));
        const z = naechster(pa);
        if (z.art !== "zurueck") continue;
        // Reicht es mit denselben Falzen, wenn vorher gelocht wird? Unabhängig nachgerechnet
        const packs = pa.packs.slice(),
          mitDenselben = [packs, ...(packs.length <= lage.falze ? linien(packs.at(-1), lage.arten).map((h) => [...packs, falte(packs.at(-1), h)]) : [])].some(
            (p) => drucke(lage, p, { ab: packs.length - 1 - z.anzahl }).length <= lage.drucke,
          );
        assert.equal(!!z.davor, mitDenselben);
        assert.equal(/geht es nicht auf/.test(nackt(pa, 3)), !mitDenselben);
        if (!z.davor) {
          zahl.falsch++;
          continue;
        }
        zahl[z.anzahl > 1 ? "zwei" : "richtig"]++;
        const k = lage.kleckse.find((p) => String(pack(pa).wo[nr(p)]) === String(z.davor.jetzt));
        assert.ok(k && lage.sterne.some((p) => String(pack(pa).wo[nr(p)]) === String(z.davor.jetzt)), "dort liegen Klecks und Stern");
        // Dem Tipp folgen, dann gehen dieselben Falze noch auf
        for (let i = 0; i < z.anzahl; i++) assert.ok(zurueck(pa));
        assert.ok(loche(pa, z.davor.q));
        assert.ok(ausweg(pa));
        // Vielleicht fehlt davor noch ein zweiter Druck
        falze.slice(-z.anzahl).forEach((x) => assert.ok(falteBlatt(pa, x)));
        assert.ok(ausweg({ ...pa, zurueck: Infinity }));
      }
  assert.ok(zahl.richtig >= 5 && zahl.falsch > 50, JSON.stringify(zahl));
});

test("Tipps: Ist das Blatt verloren, stimmt der genannte Grund", () => {
  const lage = FEST.find((l) => l.id === "falz-6").lage,
    mit = (zurueckNoch, ...falze) => {
      const pa = { ...neuePartie(lage), zurueck: zurueckNoch };
      falze.forEach((f) => assert.ok(falteBlatt(pa, f)));
      return pa;
    };
  const vier = mit(0, { art: "s", c: 4 });
  for (const n of [2, 3]) assert.match(nackt(vier, n), /^Dieser Falz passt nicht und lässt sich nicht mehr öffnen\. Fange mit „Von vorn“/);
  assert.match(nackt(mit(1, { art: "s", c: 4 }, { art: "w", c: 2 }), 3), /für beide reicht „Zurück“ nicht mehr/);
  const leer = neuePartie(lage);
  for (const q of [[1, 3], [2, 3], [5, 3]]) loche(leer, q);
  assert.match(nackt(leer, 3), /^So reichen die Drucke nicht mehr/);
  const stern = neuePartie(lage);
  loche(stern, lage.sterne[0]);
  assert.match(nackt(stern, 3), /^Ein Stern hat schon ein Loch/);
  const drei = { ...neuePartie(FEST[4].lage), zurueck: 0 };
  falteBlatt(drei, { art: "w", c: 3 });
  assert.match(nackt(drei, 3), /^Vor dem Falten fehlte ein Druck/);
});

test("Lernkurve ab Level 4: Rechnen reicht, Durchprobieren nicht, kein Sprung", () => {
  const wer = ["probiert", "mitte", "verzaehlt", "vergleicht"],
    licht = FEST.slice(3).map((l) => ({ id: l.id, ...Object.fromEntries(wer.map((k) => [k, quote(l.lage, k)])) }));
  licht.forEach((q, i) => {
    assert.ok(q.probiert <= 0.12, `${q.id} probiert ${q.probiert}`);
    assert.ok(q.mitte >= 0.6 && q.vergleicht >= 0.9 && q.verzaehlt >= 0.55, `${q.id} ${JSON.stringify(q)}`);
    if (i) for (const k of ["mitte", "verzaehlt", "vergleicht"]) assert.ok(Math.abs(q[k] - licht[i - 1][k]) <= 0.16, `${q.id} ${k}: Sprung`);
  });
});
