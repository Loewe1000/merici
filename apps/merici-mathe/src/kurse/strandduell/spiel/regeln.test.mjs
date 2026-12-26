// npx tsx --test src/kurse/strandduell/spiel/regeln.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { KAPITEL } from "./level.js";
import { spieleSatz } from "./kinder.js";
import {
  FELD, FORMEN, PLAETZE, WEITEN, amNetz, antwort, antworten, aufschlag, baueLage, bester, flachstes, flugzeit, formVon, freie, glatt, hoehe,
  klammern, krabbenball, neueLagen, reichweite, scheitel, schlage, spielbar, taugt, zahlen,
} from "./regeln.js";
import { KARTEN, bilanz, landung, rueckblick, term, tippLage, tippZug, urteil } from "./worte.js";
import { wuerfel } from "../../spielwerk/zufall.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall),
  ZUFALL = LEVEL.at(-1);

test("Ball: Höhe am Netz, Scheitel und Flugzeit", () => {
  const b = { a: -0.06, von: -4, nach: 8 };
  assert.equal(amNetz(b), 1.92);
  assert.deepEqual(scheitel(b), { x: 2, y: 2.16 });
  assert.equal(hoehe(b, -4) + hoehe(b, 8), 0);
  assert.equal(flugzeit({ a: -0.5, von: -4, nach: 2 }), 1.9); // Scheitel 4,5 m
  // Die Flugzeit wächst mit der Höhe des Scheitels
  for (let a = 2; a < 100; a++) assert.ok(flugzeit({ a: -a / 100, von: -5, nach: 4 }) >= flugzeit({ a: -(a - 1) / 100, von: -5, nach: 4 }));
});

test("Grenzfälle am Netz und bei den Krabben", () => {
  const lage = { von: -4, netz: 2, krabben: [{ x: 1, v: 1.8 }] };
  assert.equal(schlage(lage, -0.1, 5).art, "frei"); // genau 2 m zählt als drüber
  assert.equal(schlage(lage, -0.09, 5).art, "netz");
  assert.equal(schlage(lage, -0.99, 5).art, "da");
  assert.equal(flachstes(-4, 5, 2), -0.1);
  assert.equal(flachstes(-1, 1, 2), null); // dafür reicht a nicht
  const e = schlage({ ...lage, krabben: [{ x: 5, v: 1.8 }] }, -0.07, 8);
  assert.equal(e.art, "hecht");
  assert.deepEqual([e.weiten[0].lauf, e.weiten[0].ganz, e.weiten[0].weg], [Math.round(1.8 * e.zeit * 100) / 100,
    Math.round((1.8 * e.zeit + 1) * 100) / 100, 3]);
});

test("Leveldaten sind vollständig", () => {
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  assert.equal(KAPITEL.length, 3);
  assert.ok(ZUFALL.zufall && LEVEL.filter((l) => l.zufall).length === 1);
  for (const l of LEVEL) {
    assert.ok(l.name.length <= 16, l.name);
    assert.ok(l.text.length <= 110 && l.tipp.length <= 110, l.id);
    if (l.neu) assert.ok(KARTEN[l.neu], l.neu);
  }
});

test("Jede feste Lage ist zu gewinnen, der Aufschlag passt über das Netz", () => {
  for (const l of FEST)
    for (let nr = 0; nr < l.lagen.length * (Array.isArray(l.netz) ? l.netz.length : 1); nr++) {
      const lage = baueLage(l, nr),
        wo = `${l.id} Ball ${nr}`,
        { ball } = aufschlag(lage, nr, l.form);
      assert.ok(bester(lage, 2, l.klug).wert > 0.9, wo);
      assert.ok(amNetz(ball) >= lage.netz - 1e-9, wo + " Aufschlag");
      assert.equal(ball.nach, lage.von);
      if (l.form) assert.ok(glatt(ball, l.form), wo + " Term");
      assert.ok(freie(lage).length <= (l.id === "strand-4" || l.form ? 5 : lage.krabben.length > 1 ? 3 : 8), wo + " zu leicht");
    }
});

test("Umsichtiges Spiel gewinnt immer, planloses fast nie", () => {
  const quote = (l, wer, n = 60) => Array.from({ length: n }, (_, i) => spieleSatz(l.zufall ? { ...l, lagen: neueLagen(i + 1, l) } : l, wer,
    i + 1, { ab: i }).sieg).filter(Boolean).length / n;
  for (const l of LEVEL) {
    assert.equal(quote(l, "plant", 40), 1, l.id);
    assert.ok(quote(l, "raet") <= 0.1, l.id + " raten");
    assert.ok(quote(l, "irgendwo") <= 0.45, l.id + " Platz egal");
    assert.ok(quote(l, "zaehlt") >= 0.9, l.id + " Faustregel");
    for (const fest of ["fest08", "fest12", "fest20"]) assert.ok(quote(l, fest) <= 0.35, `${l.id} ${fest}`);
  }
});

test("Zufall: 60 Saaten geben gute Lagen", () => {
  for (let s = 1; s <= 60; s++) {
    const lagen = neueLagen(s, ZUFALL);
    assert.equal(lagen.length, 10, "Saat " + s);
    lagen.forEach((_, nr) => {
      const lage = baueLage({ ...ZUFALL, lagen }, nr),
        form = formVon(ZUFALL, nr);
      assert.ok(taugt(lage, nr % 2 === 1));
      assert.ok(bester(lage, 2, true).wert > 0.9);
      assert.ok(glatt(aufschlag(lage, nr, form).ball, form));
    });
  }
});

test("Faustregel der Karten: 4 m weg von der kleinen, 2 m weg von der großen Krabbe", () => {
  for (const zeit of [1.4, 1.5, 1.6]) {
    assert.ok(reichweite({ v: 1.8 }, zeit).ganz < 4 && reichweite({ v: 0.6 }, zeit).ganz < 2);
    assert.ok(reichweite({ v: 1.8 }, zeit).ganz > 3.5 && reichweite({ v: 0.6 }, zeit).ganz > 1.8); // „knapp“
  }
  for (const l of FEST.filter((x) => ["strand-1", "strand-2", "strand-4", "strand-5"].includes(x.id)))
    for (const nr of l.lagen.keys()) {
      const lage = baueLage(l, nr);
      assert.deepEqual(freie(lage), WEITEN.filter((q) => flachstes(lage.von, q, lage.netz) !== null
        && lage.krabben.every((k) => Math.abs(k.x - q) >= (k.v > 1 ? 4 : 2))), `${l.id} Ball ${nr}`);
    }
});

/** Alle Lagen, die es geben kann */
const alleLagen = () => [2, 2.4, 3].flatMap((netz) => PLAETZE.flatMap((von) => WEITEN.flatMap((x) => [{ von, netz, krabben: [{ x, v: 1.8 }] },
  ...WEITEN.filter((y) => y !== x).map((y) => ({ von, netz, krabben: [{ x, v: 0.6 }, { x: y, v: 1.8 }] }))])));

test("Kein Hechtsprung führt in eine Lage, in der jeder Schlag verliert", () => {
  let n = 0;
  for (const lage of alleLagen().filter(spielbar))
    for (const q of WEITEN) {
      const a = flachstes(lage.von, q, lage.netz),
        s = a && schlage(lage, a, q);
      if (!s || s.art !== "hecht") continue;
      n++;
      assert.ok(antworten(lage, s).length, JSON.stringify(lage) + q);
      for (const klug of [false, true]) assert.ok(spielbar(antwort(lage, s, wuerfel(n), klug).lage));
    }
  assert.ok(n > 1000);
});

test("Zweiter Tipp: Der beste Platz liegt nie in der Farbe, gelobt wird nur, was hilft", () => {
  for (const lage of alleLagen().filter(spielbar)) {
    const frei = freie(lage),
      { zeigt } = tippLage({ phase: "zielen", lage, nach: null }),
      drin = (q) => lage.krabben.some((k, i) => Math.abs(k.x - q) <= zeigt.weiten[i].ganz);
    if (frei.length) assert.ok(frei.some((q) => !drin(q)), JSON.stringify(lage));
    for (const nach of WEITEN) {
      const t = tippLage({ phase: "zielen", lage, nach }).text;
      if (t.includes("guter Platz")) assert.ok(frei.includes(nach));
      if (t.includes("Es gibt einen Platz")) assert.ok(frei.length && !frei.includes(nach));
    }
  }
});

test("Zwei Klammern: Wer nur die Zahl hinter dem Plus abliest, steht meist falsch", () => {
  const l = LEVEL.find((x) => x.form === "faktor"),
    treffer = l.lagen.map((_, nr) => {
      const { ball } = aufschlag(baueLage(l, nr), nr, l.form),
        t = term(ball, "faktor", nr ? 1 + (nr % 2) : 0).replace(/<[^>]+>/g, "").replace(/\s/g, "");
      return -t.match(/x\+(\d+)/)[1] === ball.nach;
    });
  assert.deepEqual(treffer, l.lagen.map((_, nr) => nr === 0));
  for (const lage of alleLagen().filter((x) => x.krabben.length === 1))
    for (const art of [0, 1, 2]) {
      const b = krabbenball(lage.krabben[0].x, lage.von, lage.netz);
      if (!b) continue;
      const t = klammern(b, art);
      for (const x of [-5, 0, 1.5]) {
        const y = t.klammern.reduce((p, q) => p * (q.um ? q.x - x : q.k * (x - q.x)), t.vor);
        assert.ok(Math.abs(y - hoehe(b, x)) < 1e-6, JSON.stringify([b, art]));
      }
      assert.ok(Math.abs(t.vor * 100 - Math.round(t.vor * 100)) < 1e-9);
    }
});

test("Der erste Ball mit neuem Term liegt in jedem Level woanders", () => {
  assert.equal(new Set(FEST.filter((l) => l.form).map((l) => l.lagen[0][0])).size, 3);
});

test("Nach dem Hechtsprung bleibt es fair", () => {
  const z = wuerfel(5);
  for (const l of LEVEL)
    for (const nr of (l.lagen.length ? l.lagen : [[-7, 5, 3], [-4, 6, 3]]).keys()) {
      const lage = baueLage(l.lagen.length ? l : { ...l, lagen: [[-7, 5, 3], [-4, 6, 3]] }, nr);
      for (let q = 1; q <= FELD; q++) {
        const a = flachstes(lage.von, q, lage.netz),
          e = a && schlage(lage, a, q);
        if (!e || e.art !== "hecht") continue;
        const { lage: neu, ball } = antwort(lage, e, z, l.klug, l.form ? "faktor" : null);
        assert.equal(neu.krabben[e.wer].x, q);
        assert.ok(ball.nach < 0 && ball.nach >= -FELD && ball.von === q && amNetz(ball) >= lage.netz - 1e-9);
        assert.ok(FORMEN.some((f) => glatt(ball, f)));
      }
    }
});

test("Terme stimmen in allen drei Formen", () => {
  for (const [von, nach] of [[8, -4], [3, -7], [6, -6], [5, -2]]) {
    const b = krabbenball(von, nach, 2.4),
      { a, b: p, c, d, e } = zahlen(b);
    for (const x of [-3, 0, 1.5, 4]) {
      assert.ok(Math.abs(a * x * x + p * x + c - hoehe(b, x)) < 1e-6);
      assert.ok(Math.abs(a * (x - d) ** 2 + e - hoehe(b, x)) < 1e-6);
    }
  }
  const text = (h) => h.replace(/<sup>2<\/sup>/g, "²").replace(/<[^>]+>/g, "").replace(/\s/g, "");
  assert.equal(text(term({ a: -0.1, von: 8, nach: -4 }, "allgemein")), "y=−0,1x²+0,4x+3,2");
  assert.equal(text(term({ a: -0.1, von: 6, nach: -4 }, "scheitel")), "y=−0,1·(x−1)²+2,5");
  assert.equal(text(term({ a: -0.1, von: 6, nach: -6 }, "scheitel")), "y=−0,1·x²+3,6");
  assert.equal(text(term({ a: -0.1, von: 6, nach: -6 }, "allgemein")), "y=−0,1x²+3,6");
});

test("Texte: keine Gedankenstriche, Sternchen oder leere Werte", () => {
  const alle = [...LEVEL.flatMap((l) => [l.text, l.tipp, l.name]), ...KAPITEL.flatMap((k) => [k.name, k.ziel]), ...Object.values(KARTEN),
    bilanz({ netz: 1, da: 2, daneben: 2 }), bilanz({ netz: 5, da: 0, daneben: 1 })];
  for (const l of FEST)
    for (const nr of l.lagen.keys()) {
      const lage = baueLage(l, nr),
        { ball } = aufschlag(lage, nr, l.form);
      for (let q = 1; q <= FELD; q++)
        for (const a of [-0.03, -0.1, -0.35, -0.9]) {
          const e = schlage(lage, a, q);
          alle.push(urteil(e, lage.krabben));
          if (e.art === "netz" || e.art === "da") {
            const r = rueckblick(lage, e, l.klug);
            alle.push(r.text);
            assert.equal(r.e.art, freie(lage).length ? "frei" : "hecht", `${l.id} ${nr}: Rat hilft nicht`);
          }
        }
      for (const nach of [null, ...WEITEN]) alle.push(tippLage({ phase: "zielen", lage, ball, nach, klug: l.klug }).text);
      alle.push(tippZug({ phase: "zielen", lage, ball, form: l.form, klug: l.klug }));
      const phase = "annehmen";
      if (l.form) for (const art of [0, 1, 2]) alle.push(tippLage({ phase, lage, ball }).text, tippZug({ phase, lage, ball, form: l.form, art }),
        landung(ball, l.form, art));
    }
  for (const t of alle) {
    const rein = t.replace(/<[^>]+>/g, "");
    assert.ok(!/[–—*!]|undefined|NaN|null|\d\.\d/.test(rein), rein);
    assert.ok(rein.length < 190, rein);
  }
});
