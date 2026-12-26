import assert from "node:assert/strict";
import { test } from "node:test";
import { KAPITEL } from "./level.js";
import {
  abstand, anfang, bestwert, einRadiusReicht, einwand, FELD, fenster, FREI, giesse, loese, messe, musterzug, reicht, richtung, rund, summe,
    versatz, wann, warumTrocken, zufallslage,
} from "./regeln.js";
import { wuerfel } from "../../spielwerk/zufall.js";
import "./tipps.test.mjs";

const level = KAPITEL.flatMap((k) => k.level), feste = level.filter((l) => l.lage);

test("Winkel laufen gegen den Uhrzeigersinn", () => {
  assert.equal(richtung([0, 0], [1, 0]), 0);
  assert.equal(richtung([0, 0], [0, 1]), 90);
  assert.equal(richtung([1, 1], [0, 1]), 180);
  assert.equal(richtung([0, 0], [0, -1]), 270);
  assert.equal(rund(-30), 330);
  assert.equal(versatz(350, 10), -20);
});

test("Nass wird, was das Wasser berührt", () => {
  const lage = { anschluesse: [[0, 0]], blumen: [[0, 3]], katzen: [], ziel: 1 };
  const nass = (start, winkel, r) => giesse(lage, [{ an: 0, start, winkel, r }]).blumen.length;
  assert.equal(nass(0, 85, 3), 1); // das Beet ragt 6° weit herein
  assert.equal(nass(0, 80, 3), 0);
  assert.equal(nass(0, 90, 2.5), 0); // 2,68 m bis zum Beetrand
  assert.equal(nass(95, 5, 3), 1); // Start noch im Beet
  assert.equal(nass(100, 5, 3), 0);
  assert.equal(nass(100, 350, 3), 1); // fast einmal herum
  assert.equal(nass(200, 360, 3), 1);
});

test("Mauern halten das Wasser auf", () => {
  const mauern = [[-1, 1, 1, 1]];
  assert.equal(reicht(mauern, [0, 0], 90, 4), 1);
  assert.equal(reicht(mauern, [0, 0], 20, 4), 4);
  assert.equal(reicht(mauern, [0, 0], 270, 4), 4);
  assert.equal(fenster(mauern, [0, 0], [0, 3], 0.32, 4), null);
  assert.ok(fenster(mauern, [0, 0], [0, 0.6], 0.32, 4));
  const f = fenster([[0, 1, 2, 1]], [0, 0], [0, 3], 0.32, 4); // halb verdeckt: nur der linke Rand
  assert.ok(f.von > -1.5 && f.bis > 5);
});

test("wann: Rand, Umlauf und Startlage", () => {
  const f = { mitte: 90, von: -5, bis: 5 };
  assert.equal(wann(f, 0, 85), 85);
  assert.equal(wann(f, 0, 84), null);
  assert.equal(wann(f, 88, 5), 0);
  assert.equal(wann(f, 100, 340), null);
  assert.equal(wann(f, 100, 345), 345);
  assert.equal(wann(null, 0, 360), null);
});

test("Begründung nennt den wahren Grund", () => {
  const lage = { anschluesse: [[0, 0]], blumen: [[0, 4], [3, 0]], katzen: [], mauern: [[2, -1, 2, 1]] };
  assert.equal(warumTrocken(lage, [{ an: 0, start: 45, winkel: 90, r: 3 }], 0).was, "weit");
  assert.equal(warumTrocken(lage, [{ an: 0, start: 0, winkel: 60, r: 5 }], 0).was, "neben");
  assert.equal(Math.round(warumTrocken(lage, [{ an: 0, start: 0, winkel: 60, r: 5 }], 0).grad), 25); // bis zum Rand des Beets
  assert.equal(warumTrocken(lage, [{ an: 0, start: 0, winkel: 60, r: 3 }], 0).was, "beides");
  // Rand im Winkel, Mitte daneben, aber zu weit weg: nur der Radius fehlt
  assert.equal(warumTrocken(lage, [{ an: 0, start: 0, winkel: 87, r: 3 }], 0).was, "weit");
  assert.equal(warumTrocken(lage, [{ an: 0, start: 350, winkel: 60, r: 5 }], 1).was, "mauer");
});

test("Wer behebt, was die Begründung nennt, macht die Blume nass", () => {
  const w = wuerfel(5), gesehen = {};
  for (const lage of [...feste.map((l) => l.lage), ...Array.from({ length: 30 }, (_, i) => zufallslage(i))]) for (let k = 0; k < 150; k++) {
    const zug = w.mische(lage.anschluesse.map((_, i) => i)).slice(0, lage.sprenger).map((an) =>
      ({ an, start: w.ganz(0, 359), winkel: 5 * w.ganz(1, 50), r: lage.radius ?? w.ganz(2, 12) / 2 })), da = giesse(lage, zug).blumen;
    lage.blumen.forEach((_, i) => {
      if (da.includes(i)) return;
      const q = warumTrocken(lage, zug, i), z = zug[q.sprenger], nass = (neu) => giesse(lage, [{ ...z, ...neu }]).blumen.includes(i);
      const mehr = { start: rund(z.start - q.grad - 0.01), winkel: z.winkel + 2 * q.grad + 0.02 };
      gesehen[q.was] = (gesehen[q.was] ?? 0) + 1;
      if (q.was === "neben") assert.ok(nass(mehr) && q.grad > 0);
      if (q.was === "weit") assert.ok(nass({ r: 99 }) && q.abstand > z.r);
      if (q.was === "beides") assert.ok(nass({ ...mehr, r: 99 }) && !nass({ r: 99 }) && !nass(mehr) && q.abstand > z.r);
      if (q.was === "mauer") assert.ok(!nass({ winkel: 360, r: 99 }));
    });
  }
  assert.ok(["neben", "weit", "beides", "mauer"].every((a) => gesehen[a] > 5), JSON.stringify(gesehen));
});

test("Summe der Winkel begrenzt", () => {
  const zug = [{ winkel: 120 }, { winkel: 125 }];
  assert.equal(summe(zug), 245);
  assert.equal(einwand({ summe: 240 }, zug), "summe");
  assert.equal(einwand({ summe: 245 }, zug), null);
  assert.equal(einwand({}, zug), null);
});

for (const l of feste) {
  test(`${l.id}: schaffbar, Bestwert stimmt, Platz genug`, () => {
    const { lage } = l, z = musterzug(lage);
    assert.ok(z, "kein Musterzug");
    assert.ok(giesse(lage, z).geschafft && !einwand(lage, z));
    assert.ok(z.every((q) => q.winkel % 5 === 0 && (q.r * 2) % 1 === 0));
    assert.equal(new Set(z.map((q) => q.an)).size, lage.sprenger);
    assert.ok(bestwert(lage) >= lage.ziel && bestwert(lage) <= lage.blumen.length);
    assert.ok(!giesse(lage, anfang(lage)).geschafft, "Anfangsstellung gewinnt schon");
    const punkte = [...lage.anschluesse.map((p) => [p, 0.35]), ...lage.blumen.map((p) => [p, 0.4]), ...lage.katzen.map((p) => [p, 0.45])];
    punkte.forEach(([p, q], i) => {
      assert.ok(Math.abs(p[0]) + q <= FELD.b / 2 + 0.01 && Math.abs(p[1]) + q <= FELD.h / 2 + 0.01, `${p} ragt aus dem Garten`);
      for (const [p2, q2] of punkte.slice(i + 1)) assert.ok(abstand(p, p2) > q + q2, `${p} und ${p2} berühren sich`);
    });
  });
  test(`${l.id}: Schätzen hilft, Raten selten`, () => {
    const m = messe(l.lage, 200);
    assert.ok(m.rechnet[0] >= 85, `rechnet ${m.rechnet}`);
    assert.ok(m.raet[0] <= (l.id === "regen-1" ? 70 : 50), `rät ${m.raet}`);
    assert.ok(m.raet[1] <= 30 && m.gleich[1] <= (l.id === "regen-1" ? 10 : 5) && m.skala[1] <= 5, "am ersten Tag");
    assert.ok(m.wild[0] <= 10);
    // Level 1: „etwas mehr als 90°“ ist der Tipp
    if (l.id !== "regen-1") assert.ok(m.gleich[0] <= 35 && m.skala[0] <= 35, `gleich ${m.gleich}, skala ${m.skala}`);
  });
}

test("Der Radius ist eine Entscheidung", () => {
  for (const l of feste.slice(2)) assert.ok(!einRadiusReicht(l.lage, [4]), l.id);
  for (const l of feste) if (l.lage.sprenger > 1) assert.ok(!einRadiusReicht(l.lage), l.id); // kein gemeinsamer Radius für alle
});

test("Stures Erhöhen um 30° trifft in Kapitel 1 nicht", () => {
  for (const { id, lage } of feste.slice(0, 3)) {
    const z = musterzug(lage)[0];
    for (let winkel = 30; winkel <= 360; winkel += 30) assert.ok(!giesse(lage, [{ ...z, winkel }]).geschafft, `${id} ${winkel}`);
    const gut = [];
    for (let winkel = 5; winkel <= 360; winkel += 5) if (giesse(lage, [{ ...z, winkel }]).geschafft) gut.push(winkel);
    assert.ok(gut.at(-1) - gut[0] >= 20, `${id} Spielraum ${gut}`);
  }
});

test("Überstumpfe Winkel erst ab Level 7", () => {
  for (const l of feste.slice(0, 6)) assert.ok(musterzug(l.lage).every((z) => z.winkel < 180), l.id);
  assert.ok(musterzug(feste[6].lage)[0].winkel > 180);
});

test("Kapitel 2 wird schwerer, ohne Sprung", () => {
  const erst = feste.slice(3, 6).map((l) => messe(l.lage, 300).rechnet[1]);
  assert.ok(erst[0] > erst[1] && erst[1] > erst[2] && erst[1] - erst[2] <= 20, String(erst));
});

test("Mit mehreren Sprengern: ein Fehler ist erlaubt, die Summe lässt Luft, die Hähne sind zu wählen", () => {
  for (const { id, lage } of feste) if (lage.sprenger > 1) {
    const { wege } = loese(lage, { ab: lage.ziel, spiel: 15, hoechstens: 4000 }), hahn = (w) => w.map((s) => s.an).sort().join();
    assert.equal(lage.ziel, lage.blumen.length - 1, id);
    assert.ok(lage.summe - Math.min(...wege.map(summe)) >= 30, `${id}: Luft bei der Summe`);
    assert.ok(!wege.some((w) => hahn(w) === hahn(anfang(lage))), `${id}: Anfang hat schon die richtigen Hähne`);
  }
});

test("Zufallsgärten: alle 300 schaffbar, Raten lohnt nicht", () => {
  let raet = 0, rechnet = 0, laengste = 0;
  for (let s = 0; s < 300; s++) {
    const t = performance.now(), lage = zufallslage(s);
    laengste = Math.max(laengste, performance.now() - t);
    assert.ok(lage, `Saat ${s}`);
    const z = musterzug(lage);
    assert.ok(z && giesse(lage, z).geschafft && !einwand(lage, z));
    assert.ok(lage.ziel < bestwert(lage) || lage.ziel < lage.blumen.length);
    assert.ok(!einRadiusReicht(lage, [3.5, 4, 4.5]), `Saat ${s}: ein Radius reicht`);
    const m = messe(lage, 20);
    raet += m.raet[0] / 300;
    rechnet += m.rechnet[0] / 300;
    if (s < 3) assert.deepEqual(zufallslage(s).blumen, lage.blumen);
  }
  assert.ok(raet < 40, `rät ${raet}`);
  assert.ok(rechnet > 85, `rechnet ${rechnet}`);
  assert.ok(laengste < 1500, `Erzeuger ${laengste} ms`);
  assert.equal(FREI.length, 3);
});

test("Texte: kurz, ohne Gedankenstriche und Sternchen", () => {
  assert.equal(level.length, 10);
  assert.equal(level.filter((l) => l.zufall).length, 1);
  assert.equal(new Set(level.map((l) => l.id)).size, level.length);
  for (const { text, lage } of feste) {
    const n = lage.blumen.length, was = lage.ziel === n ? `alle ${n} Blumen` : `mindestens ${lage.ziel} von ${n} Blumen`;
    assert.ok(text.includes(was) && (!lage.summe || text.includes(`höchstens ${lage.summe}°`)), text);
  }
  for (const l of level) {
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp, l.neu ?? ""]) {
      assert.ok(t.length <= (t === l.neu ? 130 : 112), `${l.id}: ${t.length} ${t}`);
      assert.doesNotMatch(t, /[—–*]/);
    }
  }
});
