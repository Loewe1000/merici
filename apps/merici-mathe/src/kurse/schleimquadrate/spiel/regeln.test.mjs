// Prüft Regeln, feste Level und Zufallslagen: npx tsx --test src/kurse/schleimquadrate/spiel/regeln.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { KAPITEL } from "./level.js";
import { levellabor, PUFFER, zufallslabor } from "./lage.js";
import { anfang, DRAUSSEN, drueckt, festgefahren, hinUndHer, laenge, loese, nachbarn, offen, passt, quadrat, spiele, zuege, zug } from "./regeln.js";
import { quote, seitenPlan } from "./kinder.js";
import { erreichbar, wandFrei } from "./erzeuge.js";
import { ergibt, sackgasse, tipp } from "./tipps.js";
import * as W from "./worte.js";
import { wuerfel } from "../../spielwerk/zufall.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall),
  SAETZE = FEST.flatMap((L) => L.zahlen.map((_, satz) => ({ L, satz, lab: levellabor(L, satz) })));
const stufen = (lab) => [...lab.spalten, lab.aus].map((x) => x.breite);

test("Quadrate stimmen genau", () => {
  assert.equal(quadrat(5.2), 27.04);
  assert.equal(quadrat(7), 49);
  assert.equal(quadrat([2, 5]), 20);
  assert.ok(Math.abs(laenge([2, 5]) - 2 * Math.sqrt(5)) < 1e-12);
});
test("Grenzfälle: gleich lang passt und drückt, ein Hundertstel mehr nicht", () => {
  assert.ok(passt(25, 5) && drueckt(25, 5));
  assert.ok(passt(20, [2, 5]) && drueckt(20, [2, 5]));
  assert.ok(passt(27, 5.2) && !passt(28, 5.2));
  assert.ok(!drueckt(27, 5.2) && drueckt(28, 5.2));
});

/** Kleines Labor: drei Kammern in einer Reihe, Platte und Gerät in der mittleren */
const reihe = (geraet, seite = 5) => ({
  gitter: [4, 1],
  ort: [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  spalten: [
    { a: 0, b: 1, breite: 4 },
    { a: 1, b: 2, breite: 6 },
  ],
  aus: { k: 2, ort: [3, 0], breite: 5.5 },
  platten: [{ k: 1, seite }],
  geraete: geraet ? [{ k: 1, art: geraet }] : [],
  schleime: [
    { k: 0, a: 16 },
    { k: 2, a: 14 },
  ],
  robo: [3, 0],
});
test("Verschmelzen addiert Flächen, die Platte bleibt eingerastet, das Tor geht auf", () => {
  const lab = reihe(null);
  let st = anfang(lab);
  assert.equal(zug(lab, st, 2, DRAUSSEN).art, "zu");
  assert.equal(zug(lab, st, 0, 2).art, "nichts");
  assert.equal(zug(lab, st, 1, 2).art, "nichts");
  let e = zug(lab, st, 0, 1);
  assert.equal(e.nurFast, 0); // 16 < 25
  assert.equal(offen(lab, e.st), false);
  e = zug(lab, e.st, 2, 1);
  assert.deepEqual([e.dazu, e.danach, e.platte], [16, 30, 0]);
  assert.deepEqual(st, anfang(lab)); // der alte Stand bleibt heil
  e = zug(lab, e.st, 1, 2);
  assert.ok(offen(lab, e.st));
  assert.equal(zug(lab, e.st, 2, 1).art, "zug");
  assert.equal(zug(lab, e.st, 2, DRAUSSEN).art, "zug"); // 30 ≤ 30,25
});
test("Pumpe und Messer wirken einmal, nach dem Verschmelzen und vor der Platte", () => {
  const p = reihe("pumpe", 8);
  let e = zug(p, anfang(p), 0, 1);
  assert.deepEqual([e.danach, e.geraet, e.platte], [64, 0, 0]);
  assert.equal(zug(p, e.st, 1, 2).art, "steckt");
  const m = reihe("messer", 3);
  e = zug(m, anfang(m), 0, 1);
  assert.deepEqual([e.danach, e.platte], [8, null]);
  e = zug(m, e.st, 2, 1);
  assert.deepEqual([e.danach, e.geraet, e.platte], [22, null, 0]);
});
test("Festgefahren heißt: Kein Zug geht", () => {
  const lab = reihe(null),
    st = { ...anfang(lab), f: [0, 40, 0] };
  assert.ok(festgefahren(lab, st));
  assert.ok(!festgefahren(lab, anfang(lab)));
});

test("Jeder Zahlensatz ist in den erlaubten Zügen schaffbar, ohne sinnloses Hin und Her", () => {
  for (const { L, satz, lab } of SAETZE) {
    const weg = loese(lab, anfang(lab), { grenze: L.zuege });
    assert.ok(weg, `${L.id}/${satz}`);
    assert.ok(spiele(lab, weg).at(-1).st.raus > 0);
    assert.ok(weg.length >= 4 && L.zuege - weg.length <= 5, `${L.id}/${satz}: ${weg.length} von ${L.zuege}`);
    assert.ok(!hinUndHer(lab, weg), `${L.id}/${satz}: hin und her`);
  }
});
test("Aufbau: Schleime passen in die Kammer, keine Seite ist genau so lang wie ein Spalt, Schilder haben Platz", () => {
  for (const { L, satz, lab } of SAETZE) {
    const a = erreichbar(lab);
    assert.ok(Math.max(...a) <= 64, `${L.id}/${satz}: ${Math.max(...a)}`);
    for (const b of stufen(lab)) assert.ok(!a.some((x) => Math.abs(x - quadrat(b)) < 1e-6), `${L.id}/${satz}: gleich ${b}`);
    for (const x of [...lab.platten, ...lab.geraete]) assert.ok(wandFrei(lab, x.k), `${L.id}: Wand bei ${x.k}`);
    assert.equal(lab.spalten.length, L.zahlen[satz][2].length);
  }
});
test("Ohne Mathematik klappt es selten, mit Rechnen meist", () => {
  const w = wuerfel(5);
  for (const { L, satz, lab } of SAETZE) {
    const id = `${L.id}/${satz}`;
    // Level 1 ist zum Kennenlernen da: Dort reichen Augenmaß und Drauflosschieben
    if (L.id !== "schleim-1") assert.equal(quote(lab, "drauflos", w, L.zuege, 1), 0, id);
    assert.ok(quote(lab, "raet", w, L.zuege, 40) <= 45, id);
    // 80 Partien streuen um 11 Punkte: Was dabei auffällt, wird mit 500 genauer gemessen
    if (L.id !== "schleim-1" && quote(lab, "augenmass", w, L.zuege, 80) > 44)
      assert.ok(quote(lab, "augenmass", w, L.zuege, 500) <= 50, id);
    assert.ok(quote(lab, "rechnet", w, L.zuege, 40) >= 30, id);
  }
});
test("Wer Seiten statt Flächen addiert, kommt in mindestens zwei Fünfteln der Sätze nicht durch", () => {
  let daneben = 0;
  for (const { L, lab } of SAETZE) {
    const weg = seitenPlan(lab, L.zuege);
    if (!weg || !spiele(lab, weg).at(-1).st?.raus) daneben++;
  }
  assert.ok(daneben >= SAETZE.length * 0.4, `${daneben} von ${SAETZE.length}`);
});
test("80 Zufallslagen sind schaffbar, eindeutig in der Größe und verschieden", () => {
  const da = new Set();
  for (let saat = 1; saat <= 80; saat++) {
    const { lab, zuege } = zufallslabor(saat * 7919),
      weg = loese(lab, anfang(lab), { grenze: zuege });
    assert.ok(weg && weg.length === zuege - PUFFER, `Saat ${saat}`);
    assert.ok(!hinUndHer(lab, weg), `Saat ${saat}: hin und her`);
    const a = erreichbar(lab);
    assert.ok(Math.max(...a) <= 64);
    for (const b of stufen(lab)) assert.ok(!a.some((x) => Math.abs(x - quadrat(b)) < 1e-6), `Saat ${saat}`);
    da.add(JSON.stringify(lab));
  }
  assert.ok(da.size > 50, `${da.size} verschiedene`);
});
test("Tipps führen aus jedem Stand ans Ziel oder sagen, wie weit zurück", () => {
  for (const { L, satz, lab } of SAETZE) {
    let st = anfang(lab);
    const verlauf = [];
    for (let i = 0; i < L.zuege && !st.raus; i++) {
      const drei = tipp(lab, st, verlauf, L.zuege, 3),
        zwei = tipp(lab, st, verlauf, L.zuege, 2),
        weg = loese(lab, st);
      assert.equal(drei.ort.art, "spalt");
      assert.ok(zwei.text.length > 20 && zwei.ort, `${L.id}/${satz}`);
      assert.equal(drei.wahl, weg[0][0]);
      verlauf.push(st);
      st = zug(lab, st, ...weg[0]).st;
    }
    assert.ok(st.raus);
  }
  // alle Züge vertan: zurücknehmen
  const lab = levellabor(FEST[0], 0),
    v = [];
  let st = anfang(lab);
  for (let i = 0; i < 7; i++) {
    v.push(st);
    st = zug(lab, st, i % 2 ? 2 : 0, i % 2 ? 0 : 2).st;
  }
  assert.match(tipp(lab, st, v, 8, 3).text, /Nimm \d Züge zurück/);
});
test("Tipp 2: Die genannten Flächen reichen mit dem genannten Gerät für die Platte, sonst schafft es einer allein", () => {
  const faelle = SAETZE.map(({ L, lab }) => [lab, L.zuege]);
  for (let saat = 1; saat <= 60; saat++) {
    const z = zufallslabor(saat * 104729);
    faelle.push([z.lab, z.zuege]);
  }
  for (const [lab, N] of faelle) {
    let st = anfang(lab);
    const verlauf = [];
    while (!st.raus) {
      const t = tipp(lab, st, verlauf, N, 2),
        p = lab.platten.find((x) => t.ort.art === "platte" && x.k === t.ort.k),
        roh = t.text.replace(/<[^>]+>/g, "");
      if (t.allein) assert.ok(st.f.some((a) => a && drueckt(a, p.seite)), roh);
      else {
        for (const a of [...t.teile.vor, ...t.teile.nach]) assert.ok(st.f.includes(a) && roh.includes(String(a).replace(".", ",")), roh);
        if (p) assert.ok(drueckt(ergibt(t.teile), p.seite), `${roh} Platte ${p.seite}`);
        if (t.teile.geraet) assert.match(roh, t.teile.geraet === "pumpe" ? /Pumpe/ : /Messer/);
      }
      verlauf.push(st);
      st = zug(lab, st, ...loese(lab, st)[0]).st;
    }
  }
});
test("Sackgasse: genau dann gemeldet, wenn nichts mehr geht, und der genannte Grund stimmt", () => {
  const w = wuerfel(8);
  let n = 0;
  for (const { L, lab } of SAETZE)
    for (let runde = 0; runde < 6; runde++) {
      let st = anfang(lab);
      const verlauf = [];
      while (verlauf.length < L.zuege && !st.raus) {
        const l = zuege(lab, st)
          .map(([v, x]) => zug(lab, st, v, x))
          .filter((e) => e.art === "zug");
        if (!l.length) break;
        const e = w.wahl(l);
        verlauf.push({ e, vor: st });
        st = e.st;
        const s = sackgasse(lab, st, verlauf);
        assert.equal(!s, !!st.raus || !!loese(lab, st, { grenze: 99 }));
        if (!s) continue;
        n++;
        assert.ok(s.e.dazu || s.e.geraet !== null, "nur Verschmelzen oder ein Gerät verdirbt etwas");
        assert.ok(loese(lab, verlauf[verlauf.length - 1 - s.seit].vor, { grenze: 99 }));
        const durch = nachbarn(lab, s.e.nach).filter((x) => passt(s.e.danach, x.breite));
        assert.equal(s.art === "eng", !durch.length);
        assert.doesNotMatch(W.sackgasse(s), /undefined/);
      }
    }
  assert.ok(n > 100, `${n} Lagen`);
});
test("Leveltexte: kurz, ohne Gedankenstriche, Sternchen und Emojis", () => {
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  for (const l of LEVEL) {
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp]) {
      assert.ok(t.length <= 112, `${l.id}: ${t.length}`);
      assert.doesNotMatch(t, /[–—*]|\p{Extended_Pictographic}/u);
    }
  }
});
