// npx tsx --test src/kurse/turmsabotage/spiel/regeln.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { wuerfel } from "../../spielwerk/zufall.js";
import { KAPITEL } from "./level.js";
import { GRUND, HOCH, istBruch, istMinus, potenz, vergleiche, zahlVon } from "./potenz.js";
import { DU, KAESTEN, MARDER, bewerte, darf, fertig, groessterFehler, kasten, lagen, marderZug, musterspiel,
  neueLage, neuesSpiel, nochMoeglich, paarStand, passt,
  spieleAus, stand, teilVon, turm, werVon, ziehe, zuegeVon } from "./regeln.js";
import { NEU, guterZug, nenntKasten, rechnung, rueckblickHtml, tippLage, tippZug } from "./worte.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall),
  ZUFALL = LEVEL.at(-1);
const sieg = (s) => stand(s.felder).du > stand(s.felder).marder;
const quote = (n, tu) => Array.from({ length: n }, (_, i) => +tu(i)).reduce((a, b) => a + b, 0) / n;

test("Potenzen: Werte und Vorzeichen", () => {
  const w = (g, h) => potenz(g, h).w;
  assert.equal(w("2", "5"), 32);
  assert.equal(w("5", "-2"), 1 / 25);
  assert.equal(w("-2", "5"), -32);
  assert.equal(w("-2", "4"), 16);
  assert.equal(w("-2", "-3"), -1 / 8);
  assert.equal(w("1/2", "-3"), 8);
  assert.equal(w("4", "1/2"), 2);
  assert.equal(potenz("5", "1/2").ungefaehr, true);
  assert.equal(w("6", "0"), 1);
  assert.equal(w("-3", "0"), 1);
  assert.equal(potenz("0", "0"), null);
  assert.equal(potenz("0", "-2"), null);
  assert.equal(potenz("-4", "1/2"), null);
  assert.equal(vergleiche(potenz("2", "4"), potenz("4", "2")), 0);
  assert.equal(vergleiche(potenz("4", "1/2"), potenz("2", "1")), 0);
  assert.equal(vergleiche(potenz("-2", "3"), potenz("5", "-3")), -1);
});

test("Nicht festgelegte Potenzen können in keinem Level entstehen, Werte sind klar verschieden oder gleich", () => {
  for (const o of [...FEST.map((l) => l.lage), ...ZUFALL.arten]) {
    const alle = [];
    for (const g of new Set(o.karten)) for (const h of new Set(o.karten)) {
      if (!passt(o, g, GRUND) || !passt(o, h, HOCH)) continue;
      const p = potenz(g, h);
      assert.ok(p && Number.isFinite(p.w), `${g} hoch ${h}`);
      assert.ok(rechnung(g, h).length > 5 && !/undefined|NaN|null/.test(rechnung(g, h)));
      alle.push(p);
    }
    for (const a of alle) for (const b of alle) if (vergleiche(a, b)) assert.ok(Math.abs(a.w - b.w) > 1e-6 * Math.max(Math.abs(a.w), Math.abs(b.w)));
    // auch gerundet sieht man, wer größer ist
    const rund = (p) => (p.ungefaehr ? Math.round(p.w * 100) / 100 : p.w);
    for (const a of alle) for (const b of alle) if (vergleiche(a, b) > 0) assert.ok(rund(a) > rund(b), `${a.w} gegen ${b.w}`);
  }
});

test("Züge: immer möglich, abwechselnd, Karten ohne Platz werden getauscht", () => {
  for (const l of FEST) for (let i = 0; i < 60; i++) {
    const w = wuerfel(i);
    let s = neuesSpiel({ ...l.lage, saat: i });
    while (!fertig(s)) {
      const z = zuegeVon(s);
      assert.ok(z.length > 0);
      for (const c of s.offen) assert.ok(s.felder.some((f, k) => f === null && passt(s.o, c, teilVon(k))), "jede offene Karte hat einen Platz");
      const vorher = s,
        x = w.wahl(z);
      assert.equal(ziehe(s, x.platz, vorher.felder.findIndex((f) => f !== null)), null);
      s = ziehe(s, x.platz, x.k);
      assert.equal(s.dran, 1 - vorher.dran);
    }
    assert.equal(s.zuege.length, KAESTEN);
    assert.ok(paarStand(s.felder).every((x) => x !== null));
  }
  assert.equal(darf(neuesSpiel({ karten: ["0"], saat: 1 }), 0, kasten(0, DU, GRUND)), false);
});

test("Der Marder zieht in derselben Lage immer gleich und kennt nur die offenen Karten", () => {
  const s = ziehe(neuesSpiel(FEST[4].lage), 0, 1),
    a = marderZug(s, FEST[4].klug);
  assert.deepEqual(marderZug(s, FEST[4].klug), a);
  const anders = { ...s, stapel: () => "6" };
  assert.deepEqual(marderZug(anders, { patzer: 0 }).k, marderZug(s, { patzer: 0 }).k);
});

// ---------- Gedachte Kinder: (Stand, Würfel) → Zug ----------
/** Merksatz ohne Rechnen: große Karte zu mir, kleine zum Marder. m: Was ist groß? ho, hm: Vorliebe für die Hochzahl bei mir und beim Marder */
const merksatz = (m, ho, hm, voll) => (s, w) => {
  const l = zuegeVon(s).map((x) => {
      const c = zahlVon(s.offen[x.platz]),
        er = werVon(x.k) === MARDER;
      return { x, p: (er ? m - c : c - m) + (teilVon(x.k) === HOCH ? (er ? hm : ho) : 0) + (s.felder[x.k ^ 1] === null ? 0 : voll) };
    }),
    hoch = Math.max(...l.map((a) => a.p));
  return w.wahl(l.filter((a) => a.p > hoch - 1e-9)).x;
};
const MERKSAETZE = [
  [3.5, 2, 3, 1], [3, 1, 3, 1], [3, 2, 3, 1], [3, 1, 3, 0], [2.5, 1, 1.5, 1],
  [2, 0, 3, 0], [1.5, 2, 3, 0], [3, 0, 0, 2], [3, 1, 1.5, 0],
].map((a) =>
  merksatz(...a));
const stufe = (x) => (x < 0 ? -1 - Math.log10(1 - x) : Math.log10(1 + x));
/** Rechnet fertige Türme aus und vergleicht sie, schätzt halbe grob ab und denkt nicht voraus */
function schaetzt(s, w) {
  let best = null;
  for (const x of zuegeVon(s)) {
    const f = [...s.felder];
    f[x.k] = s.offen[x.platz];
    let a = (w.zahl() - 0.5) * 0.24;
    paarStand(f).forEach((x, p) => {
      const [A, B] = [0, 2].map((i) => stufe(potenz(f[p * 4 + i] ?? "3", f[p * 4 + i + 1] ?? "2").w));
      a += x ?? (A - B) / (Math.abs(A - B) + 0.6);
    });
    if (!best || a > best.a) best = { ...x, a };
  }
  return best;
}
const raet = (s, w) => w.wahl(zuegeVon(s)),
  rechnet = (s) => bewerte(s, 1)[0],
  liestFalsch = (f) => (s) => bewerte(s, 1, f)[0];
const produkt = liestFalsch((a, b) => zahlVon(a) * zahlVon(b)),
  minusfehler = liestFalsch((a, b) => (zahlVon(b) < 0 ? -Math.abs(zahlVon(a) ** -zahlVon(b)) : potenz(a, b).w)),
  immerMinus = liestFalsch((a, b) => (zahlVon(a) < 0 ? -Math.abs(potenz(a, b).w) : potenz(a, b).w)),
  nieMinus = liestFalsch((a, b) => Math.abs(potenz(a, b).w));
/** Anteil der Siege über alle Lagen des Levels */
const siege = (l, art, n) =>
  lagen(l).reduce((sum, lage) => sum + quote(n, (i) => {
    const w = wuerfel(i * 31 + 7);
    return sieg(spieleAus(neuesSpiel(lage), l.klug, (s) => art(s, w)));
  }), 0) / lagen(l).length;

test("Feste Level: jede Lage ist schaffbar, wer richtig rechnet, gewinnt sie, Fehlvorstellungen verlieren", () => {
  for (const l of FEST) {
    assert.equal(new Set(lagen(l).map((x) => x.saat)).size, 5, l.id);
    for (const lage of lagen(l)) assert.ok(musterspiel(neuesSpiel(lage), l.klug), l.id);
    assert.equal(siege(l, rechnet, 1), 1, l.id);
    if (l.id !== "potenz-1") assert.equal(siege(l, produkt, 1), 0, l.id + " Potenz als Produkt gelesen");
    if (l.lage.karten.includes("-2")) assert.equal(siege(l, minusfehler, 1), 0, l.id + " negative Hochzahl als negativer Wert");
    if (["potenz-5", "potenz-6"].includes(l.id)) for (const f of [immerMinus, nieMinus]) assert.equal(siege(l, f, 1), 0, l.id + " Vorzeichen");
  }
});

test("Feste Level: Rechnen und grobes Schätzen trägt, Raten und Merksätze nicht, die Kurve fällt sanft", () => {
  const kurve = FEST.map((l) => siege(l, schaetzt, 12));
  FEST.forEach((l, i) => {
    const kapitel = KAPITEL.findIndex((k) => k.level.includes(l));
    assert.ok(kurve[i] >= [0.7, 0.62, 0.45][kapitel], `${l.id} schätzt ${kurve[i]}`);
    if (i) assert.ok(kurve[i - 1] - kurve[i] < 0.2, `${l.id} Sprung ${kurve[i - 1]} auf ${kurve[i]}`);
    assert.ok(siege(l, raet, 16) <= 0.2, l.id + " rät");
    const beste = Math.max(...MERKSAETZE.map((m) => siege(l, m, 6)));
    assert.ok(beste <= [0.75, 0.5, 0.3][kapitel] && beste < kurve[i], `${l.id} Merksatz ${beste}`);
  });
});

test("Zufallslagen: über 50 Saaten zu gewinnen, bei jeder Stärke des Marders", () => {
  for (let i = 0; i < 50; i++) {
    const klug = { patzer: ZUFALL.patzer[i % 5] },
      lage = neueLage(i * 101 + 1, ZUFALL.arten, klug);
    assert.ok(musterspiel(neuesSpiel(lage), klug), `Saat ${i}`);
  }
});

test("Rückblick: nennt einen wirklich teuren Zug, der bessere führt zum Sieg, die Zahlen stimmen", () => {
  let gefunden = 0,
    verloren = 0;
  for (const l of FEST) for (let i = 0; i < 15; i++) {
    const w = wuerfel(i + 40),
      verlauf = [neuesSpiel(lagen(l)[i % 5])];
    while (!fertig(verlauf.at(-1))) {
      const s = verlauf.at(-1),
        z = s.dran === DU ? (i % 2 ? raet : schaetzt)(s, w) : marderZug(s, l.klug);
      verlauf.push(ziehe(s, z.platz, z.k));
    }
    const ende = verlauf.at(-1).felder;
    if (sieg(verlauf.at(-1))) continue;
    verloren++;
    const e = groessterFehler(verlauf, l.klug),
      html = rueckblickHtml(e, ende);
    assert.ok(!/undefined|NaN|null/.test(html), html);
    if (!e) continue;
    gefunden++;
    const s = verlauf[(e.nr - 1) * 2],
      alle = bewerte(s, 1);
    assert.equal(s.felder[e.zug.k], null);
    assert.ok(alle[0].a - alle.find((z) => z.k === e.zug.k && z.karte === e.zug.karte).a >= 0.05);
    assert.ok(musterspiel(ziehe(s, s.offen.indexOf(e.statt.karte), e.statt.k), l.klug));
    assert.ok(html.includes(`Zug ${e.nr},`));
    if (!e.grund) continue;
    assert.deepEqual(e.grund.war, ende.slice((e.grund.k >> 1) * 2, (e.grund.k >> 1) * 2 + 2));
    assert.equal(vergleiche(potenz(...e.grund.waere), potenz(...e.grund.war)), werVon(e.grund.k) === DU ? 1 : -1);
  }
  assert.ok(gefunden / verloren > 0.85, `${gefunden} von ${verloren}`);
});

test("Nicht mehr zu gewinnen: stimmt für jede mögliche Füllung", () => {
  const o = { karten: ["1", "2", "3"], saat: 1 },
    s = { ...neuesSpiel(o), felder: ["1", "1", "2", "2", "1", "2", "3", "2", null, null, null, null] };
  assert.equal(nochMoeglich(s), false);
  assert.equal(nochMoeglich({ ...s, felder: ["1", "1", "2", "2", "3", "2", "1", "2", null, null, null, null] }), true);
});

test("Tipps gehen in jeder Lage, Stufe 3 nennt Karte oder Kästchen, nie beides", () => {
  for (const l of FEST) for (const lage of lagen(l)) {
    let s = neuesSpiel(lage);
    while (!fertig(s)) {
      const z = s.dran === DU ? guterZug(s) : marderZug(s, l.klug);
      if (s.dran === DU) {
        const [a, b] = [tippLage(s, z), tippZug(s, z)];
        for (const t of [a, b]) assert.ok(!/undefined|NaN|null/.test(t) && t.replace(/<[^>]*>/g, "").length < 140, t);
        assert.ok(!b.includes("Rechne") || nenntKasten(s, z));
        if (nenntKasten(s, z)) assert.ok(!b.startsWith("Nimm") && !b.startsWith("Leg"), b);
        else assert.ok(!/Turm/.test(b), b);
      }
      s = ziehe(s, z.platz, z.k);
    }
    assert.ok(turm(s.felder, 0, DU));
  }
});

test("Texte: kurz, ohne Gedankenstriche und Sternchen", () => {
  assert.ok(LEVEL.length >= 7 && LEVEL.length <= 10 && KAPITEL.length === 3);
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  for (const l of LEVEL) {
    assert.ok(l.text.length <= 110 && l.tipp.length <= 112, l.id);
    assert.ok(l.name.length <= 16);
    for (const t of [l.name, l.text, l.tipp, NEU[l.neu] ?? ""]) assert.ok(!/[—–*]/.test(t), t);
    for (const c of l.lage?.karten ?? []) assert.ok(istMinus(c) || istBruch(c) || +c >= 0);
  }
});

test("Einführung: Nach der 6 als Hochzahl links legt der Marder die 1 darunter, und die Partie bleibt zu gewinnen", () => {
  const { lage, klug } = FEST[0],
    s = neuesSpiel(lage),
    n = ziehe(s, s.offen.indexOf("6"), kasten(0, DU, HOCH)),
    z = marderZug(n, klug);
  assert.equal(n.offen[z.platz], "1");
  assert.equal(z.k, kasten(0, DU, GRUND));
  assert.ok(sieg(spieleAus(ziehe(n, z.platz, z.k), klug, (x) => bewerte(x, 1)[0])));
});
