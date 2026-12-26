import { test } from "node:test";
import assert from "node:assert/strict";
import { KAPITEL, THEMEN } from "./level.js";
import * as R from "./regeln.js";
import { tipp, weg } from "./tipps.js";
import { wuerfel } from "../../spielwerk/zufall.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall);
const spiele = (lage, folge) => {
  const p = R.neuePartie(lage);
  for (const z of folge) R.ziehZug(p, z);
  return p;
};
/** Partie mit eigener Karte zum Prüfen einzelner Regeln */
const klein = (karte, mehr = {}) =>
  R.neuePartie({ karte, werte: { A: ["1/2"], B: ["1/3"], C: ["3/4"] }, kanone: [12], reihen: 6, saat: 1, schuesse: 9, ...mehr });

test("jedes feste Level ist mit Luft schaffbar", () => {
  for (const l of FEST) {
    const f = R.loese(R.neuePartie(l), { strahl: 12 });
    assert.ok(f, l.id);
    const p = spiele(l, f);
    assert.equal(R.vorbei(p), "geraeumt", l.id);
    assert.ok(f.length + 2 <= l.schuesse, `${l.id}: ${f.length} von ${l.schuesse}`);
  }
});

test("jeder Zug des Lösers ist wirklich zu schießen", () => {
  for (const l of FEST) {
    const p = R.neuePartie(l);
    for (const z of R.loese(p, { strahl: 6 })) {
      assert.equal(R.bahn(p.feld, p.reihen, z.winkel).platz, z.platz, l.id);
      R.ziehZug(p, z);
    }
  }
});

/** Anteil gewonnener Partien. art: denkt (erweitert richtig, größter Treffer), halb (jeder zweite Zähler geraten), zufall,
 *  irgend (erweitert richtig, nimmt aber irgendeinen Treffer), ohneTausch, ohneBande */
function quote(lage, art, n) {
  let gut = 0;
  for (let i = 1; i <= n; i++) {
    const p = R.neuePartie(lage),
      w = wuerfel(i * 77);
    while (!R.vorbei(p)) {
      const erlaubt = { ohneTausch: (q) => !q.tausch, ohneBande: (q) => R.bahn(p.feld, p.reihen, q.winkel).punkte.length === 2 }[art];
      let z = art === "zufall" ? null : R.gierig(p, w, { erlaubt, irgend: art === "irgend" });
      const rate = !z || (art === "halb" && w.zahl() < 0.5);
      if (!z) {
        const [platz] = w.wahl([...R.ziele(p.feld, p.reihen, 60)]);
        z = { platz };
      }
      if (rate) z = { ...z, z: w.ganz(1, R.hoechstens(z.tausch ? p.danach : p.jetzt, p.bis)) };
      R.ziehZug(p, z);
    }
    gut += R.vorbei(p) === "geraeumt";
  }
  return gut / n;
}
test("Erweitern trägt, Raten nicht", () => {
  for (const l of FEST) {
    assert.ok(quote(l, "denkt", 12) >= 0.9, l.id + " denkt");
    assert.ok(quote(l, "zufall", 20) <= 0.15, l.id + " zufall");
    if (l !== FEST[0]) assert.ok(quote(l, "halb", 30) <= 0.4, l.id + " halb");
  }
});
test("Es gibt etwas zu wählen", () => {
  const level = (nr) => FEST[nr - 1];
  // Level 6 und 8 leben von der Bande und von drei Schreibweisen: Dort darf auch ein kleiner Treffer genügen, solange jeder stimmt
  for (const l of FEST.slice(2)) if (l !== level(6) && l !== level(8)) assert.ok(quote(l, "irgend", 30) <= 0.85, l.id + " irgend");
  assert.ok(quote(level(5), "ohneTausch", 30) <= 0.3, "Level 5 ohne Tauschen");
  assert.ok(quote(level(6), "ohneBande", 30) <= 0.4, "Level 6 ohne Bande");
});
test("Erster Schuss: Wer auf eine Halbe zielt, trifft eine Halbe", () => {
  const p = R.neuePartie(FEST[0]),
    halb = p.feld.flatMap((b, q) => (b?.form === "1/2" ? [q] : []));
  for (const q of halb)
    for (const dx of [-0.3, 0, 0.3]) {
      const o = R.ort(q),
        b = R.bahn(p.feld, p.reihen, Math.atan2(o.x + dx, o.y - R.kanoneY(p.reihen)));
      assert.ok(
        R.nachbarn(b.platz).some((n) => p.feld[n]?.form === "1/2"),
        `Platz ${q}, ${dx}`,
      );
    }
});

test("Zufallshöhlen sind räumbar und jede Kugel passt zu etwas", () => {
  for (let saat = 1; saat <= 60; saat++) {
    const lage = R.erzeuge(saat * 4711, THEMEN),
      p = R.neuePartie(lage),
      f = R.loese(p, { strahl: 8 });
    assert.ok(f && f.length + 2 <= lage.schuesse, "Saat " + saat);
    assert.deepEqual(R.erzeuge(saat * 4711, THEMEN), lage);
    for (const z of f) {
      assert.ok(
        p.feld.some((b) => b && R.passend(p.jetzt, b.wert, p.bis) !== null),
        "Kugel ohne Ziel, Saat " + saat,
      );
      R.ziehZug(p, z);
    }
    assert.equal(R.haengend(p), 0);
  }
});

test("Tipps in Stufen: Wer Stufe 3 folgt, räumt die Höhle, auch nach Fehlschüssen", () => {
  const w = wuerfel(3);
  let hoffnungslos = 0;
  for (const lage of [...FEST, ...Array.from({ length: 12 }, (_, i) => R.erzeuge(i * 97 + 5, THEMEN))])
    for (const fehler of [0, 1, 2]) {
      const p = R.neuePartie(lage);
      for (let i = 0; i < fehler; i++) R.schiesse(p, w.ganz(1, R.hoechstens(p.jetzt, p.bis)), w.wahl([...R.ziele(p.feld, p.reihen, 60).keys()]));
      const offen = !!weg(p);
      if (!offen) hoffnungslos++;
      for (let i = 0; !R.vorbei(p); i++) {
        const zwei = tipp(p, 2),
          drei = tipp(p, 3);
        for (const t of [zwei, drei]) {
          const text = t.text.replace(/<[^>]+>/g, "");
          assert.ok(text.length <= 130 && !/[—–*!]|undefined| {2}/.test(text), text);
        }
        assert.equal(zwei.art, drei.art);
        if (!offen) {
          assert.equal(drei.art, "vorbei");
          break;
        }
        assert.notEqual(drei.art, "vorbei", "der Tipp führt in eine Sackgasse");
        assert.ok(drei.plaetze.length && drei.plaetze.every((q) => p.feld[q].wert === drei.zug.wert));
        // die ganze Eingabe verrät er nie: der Zähler bleibt frei, außer er steht schon in einer der Blasen
        const form = R.formVon(drei.zug.tausch ? p.danach : p.jetzt, drei.zug.z);
        if (!drei.plaetze.some((q) => p.feld[q].form === form)) assert.ok(!drei.text.replace(/<[^>]+>/g, "|").replace(/\|+/g, "/").includes(`/${form}/`), form);
        assert.match(drei.text, /class="leer"/);
        R.ziehZug(p, drei.zug);
      }
      if (offen) assert.equal(R.vorbei(p), "geraeumt");
    }
  assert.ok(hoffnungslos < 20);
});

test("Tipps: Was über die umrandeten Blasen gesagt wird, stimmt für jeden Treffer", () => {
  const arten = new Set();
  for (const lage of [...FEST, ...Array.from({ length: 12 }, (_, i) => R.erzeuge(i * 61 + 11, THEMEN))]) {
    const p = R.neuePartie(lage);
    while (!R.vorbei(p)) {
      const { zug, plaetze, luecke, art, text } = tipp(p, 2);
      if (!zug) break;
      arten.add(art);
      const e = R.ziehZug(R.kopie(p), zug),
        faellt = e.geplatzt.length + e.gestuerzt.length,
        orte = [...R.ziele(p.feld, p.reihen).keys()].filter((q) => R.nachbarn(q).some((n) => plaetze.includes(n)));
      assert.equal(art === "luecke", luecke !== null);
      if (art === "luecke") {
        assert.ok(!p.feld[luecke] && !/Treffer genügt|stürz/.test(text), text);
        assert.match(tipp(p, 3).text, /die Lücke zwischen den /);
      }
      if (art === "treffer")
        for (const platz of orte) {
          const z = R.ziehZug(R.kopie(p), { ...zug, platz });
          assert.ok(z.geplatzt.length + z.gestuerzt.length >= faellt, `${text} Platz ${platz}`);
          assert.ok(plaetze.every((q) => z.weg[q]));
        }
      R.ziehZug(p, zug);
    }
  }
  assert.ok(arten.has("luecke") && arten.has("treffer"));
});
test("Tipps: Nach dem verlangten Tausch bleibt derselbe Zug gemeint", () => {
  let n = 0;
  for (const lage of [...FEST, ...[1, 2, 3, 4].map((i) => R.erzeuge(i * 311, THEMEN))]) {
    const p = R.neuePartie(lage);
    while (!R.vorbei(p)) {
      const drei = tipp(p, 3),
        { zug } = drei;
      if (zug.tausch) {
        const q = R.kopie(p);
        R.tausche(q);
        const danach = tipp(q, 3, undefined, { ...zug, tausch: false });
        assert.deepEqual(danach.plaetze, drei.plaetze);
        assert.ok(!/Tausche/.test(danach.text) && /Tausche zuerst/.test(drei.text));
        n++;
      }
      R.ziehZug(p, zug);
    }
  }
  assert.ok(n > 3);
});
test("Zahlen", () => {
  assert.equal(R.wertVon("1/2"), R.wertVon("0,5"));
  assert.equal(R.wertVon("75%"), R.wertVon("0,75"));
  assert.equal(R.wertVon("4/4"), R.wertVon("1"));
  assert.equal(R.gekuerzt(R.wertVon("8/12")), "2/3");
  assert.equal(R.gekuerzt(R.wertVon("12/12")), "1");
  assert.equal(R.gekuerzt(R.wertVon("6/4")), "3/2");
  assert.equal(R.passend(8, R.wertVon("1/3")), null);
  assert.equal(R.passend(12, R.wertVon("1/3")), 4);
  assert.equal(R.passend("z", R.wertVon("1/4")), null);
  assert.equal(R.passend("h", R.wertVon("1/4")), 25);
  assert.equal(R.passend("p", R.wertVon("1")), null);
  assert.equal(R.passend("d", R.wertVon("5/2")), 25);
  assert.equal(R.passend(4, R.wertVon("5/4")), null);
  assert.equal(R.passend(4, R.wertVon("5/4"), 2), 5);
  assert.deepEqual(
    [R.formVon(12, 6), R.formVon("z", 5), R.formVon("h", 5), R.formVon("p", 75), R.formVon("d", 15)],
    ["6/12", "0,5", "0,05", "75%", "1,5"],
  );
  for (const f of LEVEL.flatMap((l) => Object.values(l.werte ?? {})).concat(THEMEN.flatMap((t) => Object.values(t.werte)))) {
    assert.equal(new Set(f.map(R.wertVon)).size, 1, f.join());
    assert.ok(Number.isInteger(R.wertVon(f[0])));
  }
});

test("Platzen, Abstürzen, Hängenbleiben", () => {
  let p = klein(["AA.....", "..B...."]); // B hängt am zweiten A
  let z = R.schiesse(p, 6, 2); // 6/12 neben A A
  assert.equal(z.geplatzt.length, 3);
  assert.deepEqual(z.gestuerzt, [9]);
  assert.ok(z.geraeumt);
  p = klein(["A.....C", "......."]);
  z = R.schiesse(p, 6, 1);
  assert.equal(z.geplatzt.length, 0);
  assert.equal(R.befund(p, z, 0).art, "paar");
  z = R.schiesse(p, 8, 5);
  assert.deepEqual(R.befund(p, z, 6), { art: "kleiner", nachbar: "3/4" });
  z = R.schiesse(p, 9, 3);
  assert.equal(R.befund(p, z, -1).art, "decke");
  z = R.schiesse(p, 4, 4); // von der Decke gestoppt, aber mit Nachbarn: dann wird verglichen
  assert.equal(R.befund(p, z, -1).art, "kleiner");
  // Zahl stimmt, Stelle falsch
  p = klein(["AA...CC"]);
  z = R.schiesse(p, 6, 4);
  assert.deepEqual(R.befund(p, z, 5), { art: "woanders", nachbar: "3/4", gleich: "1/2" });
  // die angekündigte Kugel trifft nach dem Schuss nichts mehr und wird ausgetauscht
  p = klein(["AA...BB"], { kanone: [12, 8, 9], erste: [12, 8, 9] });
  z = R.schiesse(p, 6, 2);
  assert.equal(z.ersetzt, 8);
  assert.notEqual(p.jetzt, 8);
  assert.equal(z.geplatzt.length, 3);
  // drei gleiche hängen schon: erst der Treffer lässt sie platzen
  p = klein(["AAA..CC"]);
  assert.equal(R.haengend(p), 5);
  assert.equal(R.schiesse(p, 6, 3).geplatzt.length, 4);
  // nach dem letzten Schuss ist Schluss
  p = klein(["AAA..CC"], { schuesse: 1 });
  R.schiesse(p, 1, 4);
  assert.equal(R.vorbei(p), "leer");
});

test("Flugbahn: Bande, Decke, Tiefe", () => {
  const leer = Array(42).fill(null),
    hoch = R.bahn(leer, 6, 0);
  assert.equal(hoch.platz, 3);
  assert.equal(hoch.an, -1);
  const b = R.bahn(leer, 6, 1.2);
  assert.ok(b.punkte.length > 3);
  for (const q of b.punkte) assert.ok(Math.abs(q.x) <= R.RAND + 1e-9);
  // ganz volle Höhle: tiefer als erlaubt bleibt nichts hängen
  const voll = Array.from({ length: 42 }, (_, i) => (i % 7 < R.breite(Math.floor(i / 7)) ? { form: "1/2", wert: 1800 } : null));
  assert.equal(R.bahn(voll, 6, 0).platz, null);
  const p = klein(["A......"]);
  assert.equal(R.vorbei(p), null);
  p.feld = voll;
  assert.equal(R.vorbei(p), "voll");
  for (let i = 0; i < 42; i++)
    for (const n of R.nachbarn(i)) assert.ok(Math.abs(Math.hypot(R.ort(i).x - R.ort(n).x, R.ort(i).y - R.ort(n).y) - 1) < 1e-9);
});

test("Texte und Daten", () => {
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  assert.ok(LEVEL.at(-1).zufall);
  for (const l of LEVEL) {
    for (const t of [l.text, l.tipp]) assert.ok(t.length <= 110 && !/[—–*!]/.test(t), l.id + ": " + t);
    if (l.zufall) continue;
    assert.match(l.text, new RegExp(`höchstens ${l.schuesse} Schüsse`));
    l.karte.forEach((z, r) => {
      assert.equal(z.length, R.breite(r), l.id + " Reihe " + r);
      for (const b of z) assert.ok(b === "." || l.werte[b]);
    });
  }
});
