import { test } from "node:test";
import assert from "node:assert/strict";
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { aussicht, moegliche, tipp } from "./tipps.js";
import { wuerfel } from "../../spielwerk/zufall.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall);
const nimmMitte = (einheit) => (k) => {
  const [v, b] = R.TIERE[einheit][k.tier];
  return Math.round((v + b) / 100) * 50;
};
/** Anteil der Fahrten nach Neigung, die das Ziel erreichen */
function neigung(lage, n = 200) {
  let da = 0;
  for (let i = 0; i < n; i++)
    for (const art of ["einzeln", "paare"]) {
      const e = R.nachNeigung(lage, i * 13 + 1, { art });
      if (!e.gekippt && e.n >= lage.ziel) da++;
    }
  return da / (2 * n);
}

test("Zettel lesen und schreiben", () => {
  for (const [t, e, m] of [
    ["1 t 50 kg", "t", 1050],
    ["1,05 t", "t", 1050],
    ["1,5 t", "t", 1500],
    ["0,05 t", "t", 50],
    ["900 kg", "t", 900],
    ["2 t", "t", 2000],
    ["1 kg 50 g", "kg", 1050],
    ["0,45 kg", "kg", 450],
    ["300 g", "kg", 300],
  ])
    assert.equal(R.lies(t, e), m, t);
  assert.throws(() => R.lies("5 g", "t"));
  for (const [m, f, t] of [
    [1050, "gemischt", "1 t 50 kg"],
    [1050, "komma", "1,05 t"],
    [2000, "gemischt", "2 t"],
    [50, "komma", "0,05 t"],
    [850, "klein", "850 kg"],
    [1000, "komma", "1 t"],
  ])
    assert.equal(R.zettel(m, f, "t"), t);
});

test("Regeln im Einzelnen", () => {
  const lage = {
    einheit: "t",
    ziel: 3,
    grenzen: [
      [0, 400],
      [3, 200],
    ],
    kisten: [
      ["kamel", "800 kg"],
      ["zebra", "0,4 t"],
      ["loewe", "200 kg"],
      ["affe", "50 kg"],
      ["giraffe", "1 t"],
    ].map((k) => R.kiste(k, "t")),
  };
  const a = R.beginn(lage);
  assert.deepEqual([a.steg, a.naechste], [[0, 1], 2]);
  assert.equal(R.verboten(lage, a, {}), "leer");
  assert.equal(R.verboten(lage, a, { links: 0, rechts: 0 }), "leer");
  const zuviel = R.einsteigen(lage, a, { links: 0 });
  assert.ok(zuviel.gekippt && zuviel.schwerer === "links" && zuviel.unterschied === 800);
  // genau an der Grenze hält die Fähre
  const beide = R.einsteigen(lage, a, { links: 0, rechts: 1 });
  assert.ok(!beide.gekippt && beide.unterschied === 400);
  assert.deepEqual(a.steg, [0, 1], "alter Stand bleibt");
  assert.deepEqual([beide.stand.steg, beide.stand.naechste], [[2, 3], 4]);
  assert.deepEqual(
    beide.rechnung.plus.map((x) => x.text),
    ["800 kg"],
  );
  assert.deepEqual(
    beide.rechnung.minus.map((x) => x.text),
    ["0,4 t"],
  );
  // ab dem 3. Tier gilt die kleinere Grenze schon für diesen Zug
  const drei = R.einsteigen(lage, beide.stand, { rechts: 0 });
  assert.ok(!drei.gekippt && drei.unterschied === 200 && drei.grenze === 200);
  assert.deepEqual(drei.rechnung, { plus: [{ text: "400 kg", m: 400, alt: true }], minus: [{ text: "200 kg", m: 200 }], unterschied: 200 });
  // gleich schwer: Die 0 von vorher steht mit in der Rechnung
  const gleich = { ...beide.stand, links: [0], rechts: [0] };
  assert.deepEqual(R.einsteigen(lage, gleich, { links: 0 }).rechnung, {
    plus: [
      { text: "0 kg", m: 0, alt: true },
      { text: "200 kg", m: 200 },
    ],
    minus: [],
    unterschied: 200,
  });
  assert.ok(R.einsteigen(lage, beide.stand, { rechts: 1 }).gekippt, "350 kg sind mehr als 200 kg");
  // letzte Kiste: der Steg wird leer
  assert.deepEqual(drei.stand.steg, [4, 3]);
  const voll = { ...a, links: [0, 0, 0, 0, 0, 0] };
  assert.equal(R.verboten(lage, voll, { links: 0 }), "voll");
});

test("Grenze für den nächsten Zug: es zählen die Tiere nach dem Einsteigen", () => {
  const lage = R.baueLage(LEVEL.find((l) => l.id === "faehre-4")); // ab 5 Tieren 300 statt 400
  let st = R.beginn(lage);
  assert.deepEqual(R.grenzeDanach(lage, st), { n: 1, wert: 400, sinkt: false });
  for (const l of [...FEST.map((x) => R.baueLage(x)), R.zufallslage(5), R.zufallslage(6)]) {
    st = R.beginn(l);
    for (const z of R.besteFahrt(l).folge) {
      for (const x of R.zuege(l, st)) {
        const e = R.einsteigen(l, st, x),
          d = R.grenzeDanach(l, st, Object.keys(x).length);
        assert.equal(e.gekippt, e.unterschied > d.wert, "angezeigte Grenze entscheidet");
        assert.equal(d.n, R.anBord(e.stand));
      }
      st = R.einsteigen(l, st, z).stand;
    }
  }
});

test("Festgefahren: Grund und letzte Gelegenheit stimmen", () => {
  for (const l of FEST) {
    const lage = R.baueLage(l),
      w = wuerfel(3);
    let gefunden = 0;
    for (let i = 0; i < 60; i++) {
      const verlauf = [R.beginn(lage)];
      while (R.anBord(verlauf.at(-1)) < lage.ziel && !R.festgefahren(lage, verlauf.at(-1))) {
        const st = verlauf.at(-1);
        verlauf.push(w.wahl(R.zuege(lage, st).map((z) => R.einsteigen(lage, st, z)).filter((e) => !e.gekippt)).stand);
      }
      const st = verlauf.at(-1);
      if (!R.festgefahren(lage, st)) continue;
      gefunden++;
      const e = R.knappsterZug(lage, st),
        n = R.letzteGelegenheit(lage, verlauf);
      assert.ok(e.gekippt && e.unterschied > e.grenze);
      for (const z of R.zuege(lage, st)) {
        const x = R.einsteigen(lage, st, z);
        assert.ok(x.unterschied - x.grenze >= e.unterschied - e.grenze);
      }
      const da = verlauf.find((s) => R.anBord(s) === n);
      assert.ok(n < R.anBord(st) && R.besteFahrt(lage, da).n >= lage.ziel);
    }
    assert.equal(gefunden > 0, l.id !== "faehre-1", l.id);
  }
});

test("Rechnung stimmt immer und kommt nie unter null", () => {
  for (let s = 1; s <= 30; s++) {
    const lage = R.zufallslage(s);
    let st = R.beginn(lage);
    for (const z of R.besteFahrt(lage).folge) {
      const e = R.einsteigen(lage, st, z),
        sum = (l) => l.reduce((x, t) => x + t.m, 0);
      assert.equal(sum(e.rechnung.plus) - sum(e.rechnung.minus), e.unterschied);
      assert.ok(e.rechnung.plus.length > 0);
      for (const t of [...e.rechnung.plus, ...e.rechnung.minus]) assert.equal(R.lies(t.text, lage.einheit), t.m);
      st = e.stand;
    }
  }
});

test("feste Level: richtig rechnen reicht, Schätzen nicht", () => {
  for (const l of FEST) {
    const lage = R.baueLage(l),
      best = R.besteFahrt(lage),
      kind = R.gutesKind(lage);
    // Zugfolge des Lösers nachspielen
    let st = R.beginn(lage);
    for (const z of best.folge) {
      assert.equal(R.verboten(lage, st, z), null);
      const e = R.einsteigen(lage, st, z);
      assert.ok(!e.gekippt);
      st = e.stand;
    }
    assert.equal(R.anBord(st), best.n);
    assert.ok(best.n > l.ziel, `${l.id}: Bestwert ${best.n}`);
    assert.ok(kind.n > l.ziel && !kind.gekippt, `${l.id}: gutes Kind ${kind.n}`);
    const a = neigung(lage),
      tier = R.gutesKind(lage, { liest: nimmMitte(lage.einheit) }),
      falsch = R.gutesKind(lage, { liest: (k) => R.falschGelesen(k, lage.einheit) }),
      ohneNull = R.gutesKind(lage, { liest: (k) => R.ohneNull(k, lage.einheit) }),
      irgend = R.irgendwie(lage, R.ohneNull),
      tueckisch = lage.kisten.slice(0, l.ziel).some((k) => R.ohneNull(k, lage.einheit) !== k.m),
      kurz = R.gutesKind(lage, { voraus: false });
    assert.ok(a < 0.05, `${l.id}: nach Neigung ${a}`);
    assert.ok(tier.n < l.ziel, `${l.id}: nach Tierart ${tier.n}`);
    if (lage.kisten.some((k) => k.text.includes(","))) assert.ok(falsch.gekippt && falsch.n < l.ziel, `${l.id}: Lesefehler ${falsch.n}`);
    if (tueckisch) {
      assert.ok(ohneNull.gekippt && ohneNull.n < l.ziel, `${l.id}: Null weggelassen ${ohneNull.n}`);
      assert.ok(irgend.ziel < 0.1 && irgend.gekippt > 0.5, `${l.id}: Null weggelassen, irgendein Zug: ${JSON.stringify(irgend)}`);
    }
    assert.equal(tueckisch, ["faehre-5", "faehre-6", "faehre-7", "faehre-8"].includes(l.id), l.id);
    if (process.env.ZAHLEN)
      console.log(l.id, {
        ohneNull: ohneNull.n,
        ziel: l.ziel,
        best: best.n,
        rechnet: kind.n,
        ohneVorausschau: kurz.n,
        lesefehler: falsch.n,
        tierart: tier.n,
        neigung: (a * 100).toFixed(1) + " %",
      });
  }
});

test("Zufallslagen sind schaffbar", () => {
  let a = 0,
    ein = new Set();
  for (let s = 1; s <= 60; s++) {
    const lage = R.zufallslage(s * 977),
      kind = R.gutesKind(lage);
    ein.add(lage.einheit);
    assert.ok(!kind.gekippt && kind.n > lage.ziel, `Saat ${s}: ${kind.n}`);
    assert.deepEqual(R.zufallslage(s * 977), lage, "gleiche Saat, gleiche Lage");
    for (const k of lage.kisten) {
      assert.equal(R.lies(k.text, lage.einheit), k.m);
      const [v, b] = R.TIERE[lage.einheit][k.tier];
      assert.ok(k.m >= v && k.m <= b);
    }
    a += neigung(lage, 40);
  }
  assert.equal(ein.size, 2);
  assert.ok(a / 60 < 0.04, `nach Neigung ${a / 60}`);
  if (process.env.ZAHLEN) console.log("Zufall: nach Neigung", ((a / 60) * 100).toFixed(2) + " %");
});

const LAGEN = [...FEST.map((l) => R.baueLage(l)), ...Array.from({ length: 30 }, (_, i) => R.zufallslage(i * 977 + 3))];
const pruefeTipp = (t) => {
  const text = t.text.replace(/<[^>]+>/g, "");
  assert.doesNotMatch(text, /[*—–!]|undefined|NaN|null/, text);
  assert.ok(text.length < 175 && text.split(/[.?] /).length <= 3, text);
};
test("Wer Stufe 3 folgt, kommt immer ans Ziel, auch von jedem Stand aus, der noch zu gewinnen ist", () => {
  const w = wuerfel(6);
  for (const lage of LAGEN)
    for (let i = 0; i < 12; i++) {
      const verlauf = [R.beginn(lage)];
      let zufaellig = i ? w.ganz(1, 5) : 0; // so viele beliebige Züge vorher
      while (R.anBord(verlauf.at(-1)) < lage.ziel) {
        const st = verlauf.at(-1),
          [a, b] = [tipp(lage, st, 2, verlauf), tipp(lage, st, 3, verlauf)],
          zu = R.besteFahrt(lage, st).n < lage.ziel;
        [a, b].forEach(pruefeTipp);
        assert.equal(b.art === "vorbei", zu, "sagt genau dann, dass es nicht mehr geht");
        assert.equal(a.art === "vorbei", zu);
        if (zu) {
          const n = b.text.match(/Mit (\d+) Tier/)?.[1];
          if (n) assert.equal(Number(n), R.letzteGelegenheit(lage, verlauf));
          break;
        }
        assert.equal(R.verboten(lage, st, b.z), null);
        const halt = R.zuege(lage, st).map((z) => R.einsteigen(lage, st, z)).filter((e) => !e.gekippt),
          e = zufaellig-- > 0 ? w.wahl(halt) : R.einsteigen(lage, st, b.z);
        assert.ok(!e.gekippt);
        if (zufaellig < 0) assert.ok(R.besteFahrt(lage, e.stand).n >= lage.ziel, "Stufe 3 führt weiter");
        verlauf.push(e.stand);
      }
    }
});
test("Stufe 2 sagt Wahres über die Züge", () => {
  for (const lage of LAGEN) {
    let st = R.beginn(lage);
    while (R.anBord(st) < lage.ziel) {
      const alle = moegliche(lage, st),
        einzeln = alle.filter((x) => Object.keys(x.z).length === 1),
        t = tipp(lage, st, 2).text;
      if (/Allein ist jede/.test(t)) assert.equal(einzeln.length, 0);
      if (/nicht jeder führt weiter/.test(t)) assert.ok(alle.some((x) => !x.p) && alle.some((x) => x.p));
      if (/jeder Zug weiter/.test(t)) assert.ok(alle.every((x) => x.p));
      if (/Beide zugleich passen gerade nicht/.test(t)) assert.equal(alle.length, einzeln.length);
      const m = t.replace(/<[^>]+>/g, "").match(/höchstens (\d+)/);
      if (m) {
        const s = /Links darf/.test(t) ? "links" : "rechts",
          l = R.lagebild(lage, st),
          d = (s === "links" ? l.l - l.r : l.r - l.l) + Number(m[1]);
        assert.equal(d, R.grenze(lage, R.anBord(st) + 1));
      }
      st = R.einsteigen(lage, st, alle[0].z).stand;
    }
  }
});
test("Beide zugleich: Kippt eine der beiden Anordnungen, nennt Stufe 2 die Seite, auf jedem Stand", () => {
  const w = wuerfel(11),
    zahl = { seite: 0, egal: 0, gleich: 0 };
  for (const lage of LAGEN)
    for (let i = 0; i < 15; i++) {
      let st = R.beginn(lage);
      while (R.anBord(st) < lage.ziel) {
        const t = tipp(lage, st, 2);
        if (/^Allein ist jede/.test(t.text)) {
          const [x, y] = st.steg.map((k) => lage.kisten[k].m),
            l = R.lagebild(lage, st),
            haelt = [[0, 1], [1, 0]].filter(([links, rechts]) => !R.einsteigen(lage, st, { links, rechts }).gekippt);
          if (/schwerere auf die leichtere Seite/.test(t.text)) {
            zahl.seite++;
            assert.equal(haelt.length, 1);
            assert.equal((haelt[0][0] ? y - x : x - y) > 0, l.l < l.r, "die schwerere steht auf der leichteren Seite");
          } else assert.equal(haelt.length, 2, t.text);
          if (/egal welche/.test(t.text)) zahl.egal++;
          if (/wie viel die eine mehr wiegt/.test(t.text)) (zahl.gleich++, assert.equal(l.l, l.r));
        }
        const halt = moegliche(lage, st);
        if (!halt.length) break;
        st = R.einsteigen(lage, st, w.wahl(halt).z).stand;
      }
    }
  assert.ok(zahl.seite > 20 && zahl.gleich > 20, JSON.stringify(zahl));
});
test("Passt gar nichts mehr, nennt der Tipp den Knopf, der wirklich weiterhilft", () => {
  const w = wuerfel(3);
  let n = 0;
  for (const lage of LAGEN)
    for (let i = 0; i < 10; i++) {
      let st = R.beginn(lage);
      for (let h; (h = moegliche(lage, st)).length && R.anBord(st) < lage.ziel; ) st = R.einsteigen(lage, st, w.wahl(h).z).stand;
      if (!R.festgefahren(lage, st)) continue;
      n++;
      const t = tipp(lage, st, 3, [st], true);
      pruefeTipp(t);
      assert.equal(t.knopf, "ablegen");
      assert.match(t.text, /„Weiter“/);
    }
  assert.ok(n > 20);
});
test("Lernkurve: Von Level zu Level sinken die Aussichten ohne Plan um höchstens 15 Punkte", () => {
  const p = FEST.map((l) => aussicht(R.baueLage(l), R.beginn(R.baueLage(l))));
  p.forEach((x, i) => i && assert.ok(p[i - 1] - x <= 0.15, `${FEST[i].id}: ${p[i - 1]} → ${x}`));
  assert.ok(p.at(-1) >= 0.45);
});

test("Texte", () => {
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  for (const l of LEVEL)
    for (const t of [l.name, l.text, l.tipp]) {
      assert.ok(t.length <= 112, `${l.id}: ${t.length} Zeichen`);
      assert.ok(!/[—*!]| – /.test(t), t);
    }
  assert.ok(LEVEL.at(-1).zufall);
  for (const l of FEST) assert.match(l.text, new RegExp(`mindestens ${l.ziel} Tiere`));
});
