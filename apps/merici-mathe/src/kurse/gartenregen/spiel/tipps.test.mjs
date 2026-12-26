import assert from "node:assert/strict";
import { test } from "node:test";
import { KAPITEL } from "./level.js";
import { anfang, giesse, loese, R_MAX, R_MIN, richtung, rund, summe, zufallslage } from "./regeln.js";
import { engster, lagewort, rat, schwenk, vergleiche, winkelart, winkelDazu } from "./tipps.js";
import { wuerfel } from "../../spielwerk/zufall.js";

const feste = KAPITEL.flatMap((k) => k.level).filter((l) => l.lage), alle = [...feste.map((l) => [l.id, l.lage]),
  ...Array.from({ length: 60 }, (_, i) => ["Zufall " + i, zufallslage(i)])];
const wild = (w, lage) => w.mische(lage.anschluesse.map((_, i) => i)).slice(0, lage.sprenger).map((an) =>
  ({ an, start: w.ganz(0, 359), winkel: 5 * w.ganz(1, 50), r: lage.radius ?? w.ganz(2, 2 * R_MAX) / 2 }));
const rein = (html) => html.replace(/<[^>]+>/g, "");

test("schwenk: kleinster Winkel, Katze im Weg, zu kurz", () => {
  const lage = { anschluesse: [[0, 0]], blumen: [[3, 0], [0, 3]], katzen: [[-3, 0], [0, -3]], ziel: 2 };
  assert.deepEqual(schwenk(lage, { an: 0, start: 0, r: 3 }, 3), { winkel: 85, bis: 170, letzte: 1 });
  assert.deepEqual(schwenk(lage, { an: 0, start: 90, r: 3 }, 3), { katze: 0 });
  assert.ok(schwenk(lage, { an: 0, start: 0, r: 2 }, 3).zuKurz);
});

test("Worte für Ort und Winkelart", () => {
  assert.equal(lagewort([-3, 2]), "oben links");
  assert.equal(lagewort([0, 0]), "in der Mitte");
  assert.equal(lagewort([0.5, -3]), "unten in der Mitte");
  assert.deepEqual([40, 90, 130, 180, 250].map(winkelart), ["einen spitzen Winkel", "etwa einen rechten Winkel", "einen stumpfen Winkel",
    "etwa einen gestreckten Winkel", "einen überstumpfen Winkel"]);
});

test("Tipp 3 führt aus jedem Stand Schritt für Schritt zu einem Sieg und gibt nie alles vor", () => {
  const w = wuerfel(3);
  for (const [id, lage] of alle) for (let k = 0; k < 25; k++) {
    let zug = wild(w, lage), schritte = 0;
    for (;;) {
      const { hilft, marken } = rat(lage, zug, 3, k % lage.sprenger), { sprenger, ...neu } = hilft;
      assert.ok(marken.length, id);
      assert.ok(Object.keys(neu).length <= 1, "höchstens eine Angabe");
      if (!Object.keys(neu).length) break;
      zug = zug.map((z, i) => (i === sprenger ? { ...z, ...neu } : z));
      assert.equal(new Set(zug.map((z) => z.an)).size, lage.sprenger, `${id}: zwei Sprenger an einem Hahn`);
      // mit dem, was der Tipp vorgibt, und den Hähnen des Plans ist der Garten zu gewinnen
      const { plan } = vergleiche(lage, zug);
      assert.ok(giesse(lage, plan.zug).geschafft && summe(plan.zug) <= (lage.summe ?? 360));
      if ("an" in neu) assert.ok(plan.teile.some((s) => s.an === neu.an));
      assert.ok(++schritte <= 2 * lage.sprenger, `${id}: Tipps enden nicht`);
    }
    // Den Rest macht das Kind: Strahlen, die noch nicht passen, und alle Winkel
    const v = vergleiche(lage, zug), krumm = v.teile.some((t) => !t.start);
    if (lage.sprenger === 1) assert.ok(!krumm);
    if (krumm) for (const t of v.teile) zug[t.i] = { ...zug[t.i], start: t.s.start, r: t.s.r };
    const fertig = vergleiche(lage, zug);
    assert.ok(fertig.teile.every((t) => t.da && t.start && t.r), id);
    winkelDazu(lage, fertig.teile).forEach((winkel, j) => (zug[fertig.teile[j].i] = { ...zug[fertig.teile[j].i], winkel }));
    const dran = zug.filter((_, i) => fertig.teile.some((t) => t.i === i));
    assert.ok(giesse(lage, dran).geschafft && summe(dran) <= (lage.summe ?? 360), id);
  }
});

test("Passen alle Strahlen und Radien, stimmt die genannte Winkelart", () => {
  for (const [id, lage] of alle) {
    const { plan } = vergleiche(lage, wild(wuerfel(1), lage)), zug = plan.zug.map((z) => ({ ...z })), t = rat(lage, zug, 3).text;
    const { teile } = vergleiche(lage, zug), art = winkelart(winkelDazu(lage, teile)[teile.findIndex((q) => q.i === 0)]);
    assert.ok(t.includes(art), `${id}: ${t}`);
    assert.match(rein(rat(lage, zug, 2).text), /Schätze/, id);
  }
});

test("Stufe 2: Auf die Frage nach dem Hahn passt nur der, den Stufe 3 nennt", () => {
  /** Kleinster Winkel vom Hahn aus, nur mit giesse gerechnet: alle Strahlen in Schritten von schritt Grad oder nur auf Blumenmitten */
  const winkel = (lage, an, wer, schritt) => {
    let best = null;
    for (let r = lage.radius ?? R_MIN; r <= (lage.radius ?? R_MAX); r += 0.5) {
      if (giesse(lage, [{ an, start: 0, winkel: 360, r }]).blumen.filter((i) => wer.includes(i)).length < wer.length) continue;
      const starts = schritt ? Array.from({ length: 360 / schritt }, (_, i) => i * schritt)
        : wer.map((i) => richtung(lage.anschluesse[an], lage.blumen[i]));
      for (const start of starts) {
        const l = giesse(lage, [{ an, start, winkel: 360, r }]).laeufe[0], w = Math.max(...l.filter((t) => t.art === "blume" && wer.includes(t.i))
          .map((t) => t.bei));
        if (!l.some((t) => t.art === "katze" && t.bei <= w)) best = Math.min(best ?? 999, w);
      }
      if (schritt) break; // ein größerer Radius bringt nur mehr Katzen
    }
    return best;
  };
  const arten = new Set();
  for (const [id, lage] of alle.filter(([, l]) => l.sprenger > 1).slice(0, 45)) {
    const zug = anfang(lage), t2 = rat(lage, zug, 2), { an } = rat(lage, zug, 3).hilft;
    if (an === undefined) continue;
    const wer = t2.marken.map((m) => m.i), frage = t2.text.split(". ")[1], andere = lage.anschluesse.map((_, i) => i)
      .filter((i) => i !== an && !(frage.includes("freien") && zug.some((z) => z.an === i)));
    assert.ok(winkel(lage, an, wer, 0) !== null, `${id}: vom gemeinten Hahn geht es`);
    arten.add(frage);
    if (/kleinsten/.test(frage)) for (const i of andere) {
      const w = winkel(lage, i, wer, 0);
      assert.ok(w === null || w > winkel(lage, an, wer, 0) + 5, `${id}: Hahn ${i} ist nicht größer`);
    } else if (/Katzen trocken|kommt das Wasser/.test(frage)) for (const i of andere)
      assert.equal(winkel(lage, i, wer, 3), null, `${id}: Hahn ${i}`);
    else assert.equal(frage, "Setze dafür einen um.", id);
    if (/kommt das Wasser/.test(frage)) assert.ok(andere.every((i) => engster(lage, i, wer.reduce((m, b) => m | 1 << b, 0)).fern), id);
  }
  assert.ok(arten.size >= 4, [...arten].join(" "));
});

test("Stufe 3: Die Winkelart bleibt gleich, wenn nur die Strahlen auf den Plan gedreht werden, und die Winkel gehen zusammen", () => {
  const w = wuerfel(12);
  let n = 0;
  for (const [id, lage] of alle.filter(([, l]) => l.sprenger > 1)) for (let k = 0; k < 12; k++) {
    let zug = vergleiche(lage, wild(w, lage)).plan.teile
      .map((s) => ({ an: s.an, start: k ? w.ganz(0, 359) : rund(s.start + 180), winkel: 45, r: s.r }));
    if (zug.length < lage.sprenger) continue;
    const { teile } = vergleiche(lage, zug);
    if (teile.some((t) => !t.da || !t.r)) continue;
    assert.ok(winkelDazu(lage, teile).reduce((a, b) => a + b, 0) <= lage.summe, `${id}: zu viel Winkel`);
    if (teile.every((t) => t.start)) continue;
    const arten = (z) => rat(lage, z, 3).text.split(". ")[0], vorher = arten(zug);
    zug = zug.map((z, i) => { const t = teile.find((q) => q.i === i); return t.start ? z : { ...z, start: t.s.start }; });
    assert.equal(arten(zug), vorher, id);
    n++;
  }
  assert.ok(n > 150, String(n));
});

test("Gewinnt der eigene Stand des Kindes mit passenden Winkeln, schickt kein Tipp es woandershin", () => {
  // Level 6 geht auch mit den ersten beiden Hähnen, aber nur mit Strahlen neben den Blumen
  const { lage } = feste.find((l) => l.id === "regen-6");
  const eigen = [{ an: 0, start: 282, winkel: 50, r: 6 }, { an: 1, start: 342, winkel: 55, r: 5.5 }];
  assert.ok(giesse(lage, eigen).geschafft);
  assert.match(rat(lage, eigen, 2).text, /Wasserhähne, Strahlen und Radien passen/);
  assert.match(rat(lage, eigen, 3).text, /Die Strahlen passen schon/);
  assert.ok(giesse(lage, vergleiche(lage, eigen).plan.zug).geschafft);
});

test("Kein Tipp verrät, ob ein Winkel stimmt, und keiner nennt ihn", () => {
  const w = wuerfel(8);
  for (const [id, lage] of alle) for (let k = 0; k < 10; k++) {
    const zug = wild(w, lage);
    for (const stufe of [2, 3]) {
      const a = rat(lage, zug, stufe).text;
      assert.equal(a, rat(lage, zug.map((z) => ({ ...z, winkel: 5 * w.ganz(1, 50) })), stufe).text, id);
      for (const [, g] of rein(a).matchAll(/(\d+)°/g)) assert.ok([45, 90, 180, 270, 360, lage.summe].includes(+g), `${id}: ${a}`);
    }
  }
});

test("Tipptexte: höchstens zwei kurze Sätze, ohne Gedankenstriche", () => {
  const w = wuerfel(4), da = new Set();
  for (const [id, lage] of alle) for (let k = 0; k < 40; k++) for (const stufe of [2, 3]) {
    const t = rein(rat(lage, k % 4 ? wild(w, lage) : vergleiche(lage, wild(w, lage)).plan.zug, stufe).text);
    da.add(t.replace(/\d+(,\d)?|[αβγ]/g, "#"));
    assert.ok(t.length <= 150, `${id}: ${t.length} ${t}`);
    assert.ok(t.split(/[.?](?:\s|$)/).filter(Boolean).length <= 2, t);
    assert.doesNotMatch(t, /[—–*]|undefined|NaN/);
  }
  assert.ok(da.size > 20);
});

test("Ohne brauchbaren Plan sagt der Tipp es", () => {
  const lage = { ...feste[4].lage, summe: 60 };
  assert.equal(loese(lage, { ab: lage.ziel }).wege.length, 0);
  assert.match(rat(lage, wild(wuerfel(1), lage), 2).text, /Beginne von vorn/);
});

test("Tipp in unter 100 ms, auch beim ersten Öffnen", () => {
  let lang = 0;
  for (let i = 60; i < 140; i++) {
    const lage = zufallslage(i), t = performance.now();
    rat(lage, wild(wuerfel(i), lage), 3);
    lang = Math.max(lang, performance.now() - t);
  }
  assert.ok(lang < 100, `${lang} ms`);
});
