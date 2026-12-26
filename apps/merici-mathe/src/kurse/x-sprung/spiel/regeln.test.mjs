// npx tsx --test src/kurse/x-sprung/spiel/regeln.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { wuerfel } from "../../spielwerk/zufall.js";
import { KINDER, amAnfang, fallen, misst, partie, wege } from "./kinder.js";
import { ARTEN, KAPITEL } from "./level.js";
import { aussage, rechnungHtml } from "./rechnung.js";
import * as R from "./regeln.js";
import { folgt, genannt, plane, rat, zuege } from "./tipps.js";

const alle = KAPITEL.flatMap((k) => k.level),
  fest = alle.filter((l) => !l.zufall),
  VIER = { l: { k: "?", n: "?" }, r: { k: "?", n: "?" } },
  KLAMMER = { l: { k: "?", n: "?", klammer: true }, r: { k: "?", n: "?" } },
  gl = (a, b, c, d, form = VIER) => R.fuelle(form, [a, b, c, d]);
const lage = (mehr) => ({ form: VIER, steine: 10, start: 5, drache: 0, edel: [1, 8, 9], ziel: 3, spruenge: 6,
  karten: [5, 3, 2, 9, 5, 3, 1, 1, 1, 1], ...mehr });
const zug = (l, plaetze, wahl) => R.springe(l, R.beginne(l), plaetze, wahl);

test("Gleichungen lösen", () => {
  assert.deepEqual(R.loese(gl(5, 3, 2, 9)), { art: "zahl", z: 2, n: 1 });
  assert.deepEqual(R.loese(gl(5, 9, 2, 3)), { art: "zahl", z: -2, n: 1 });
  assert.deepEqual(R.loese(gl(9, 2, 3, 5)), { art: "zahl", z: 1, n: 2 });
  assert.deepEqual(R.loese(gl(2, 5, 5, 4)), { art: "zahl", z: 1, n: 3 });
  assert.deepEqual(R.loese(gl(4, 7, 2, 7)), { art: "zahl", z: 0, n: 1 });
  assert.deepEqual(R.loese(gl(4, 3, 4, 7)), { art: "keine" });
  assert.deepEqual(R.loese(gl(4, 3, 4, 3)), { art: "alle" });
  assert.deepEqual(R.loese(gl(3, 2, 1, 10, KLAMMER)), { art: "zahl", z: 2, n: 1 });
  assert.deepEqual(R.loese(gl(-2, -3, 1, 6)), { art: "zahl", z: -3, n: 1 });
});

test("jede Umformungszeile hat dieselbe Lösung, der Befehl führt zur nächsten Zeile", () => {
  const w = [-6, -3, -1, 1, 2, 3, 5, 8];
  for (const form of [VIER, KLAMMER])
    for (const a of w) for (const b of w) for (const c of w) for (const d of w) {
      const g = gl(a, b, c, d, form), x = R.loese(g), z = R.zeilen(g);
      assert.ok(z.length <= 5);
      assert.deepEqual(z.at(-1).ende, x);
      for (const [i, q] of z.slice(0, -1).entries()) {
        const [k, n] = R.seite(q.l), [m, p] = R.seite(q.r);
        assert.deepEqual(R.loese({ l: { k, n }, r: { k: m, n: p } }), x);
        if (!q.um) continue;
        const neu = z[i + 1];
        const nach = q.um.art === ":" ? [k / q.um.n, n / q.um.n, m / q.um.n, p / q.um.n] : [k + q.um.k, n + q.um.n, m + q.um.k, p + q.um.n];
        if (neu.r.bruch) assert.ok(Math.abs(nach[3] - neu.r.bruch[0] / neu.r.bruch[1]) < 1e-9 && nach[0] === 1 && !nach[1] && !nach[2]);
        else assert.deepEqual(nach.map((t) => t + 0), [...R.seite(neu.l), ...R.seite(neu.r)].map((t) => t + 0));
      }
    }
});

test("Satz der Zeilen", () => {
  const text = (g) => rechnungHtml(R.zeilen(g)).replace(/<[^>]+>/g, "");
  assert.equal(text(gl(5, 3, 2, 9)), "5x+3=2x+9− 2x3x+3=9− 33x=6: 3x=2");
  assert.equal(text(gl(4, -2, 1, 7)), "4x+(−2)=1x+74x−2=x+7− x3x−2=7+ 23x=9: 3x=3");
  assert.equal(text(gl(2, 3, 3, 4)), "2x+3=3x+4− 3x−x+3=4− 3−x=1: (−1)x=−1");
  assert.equal(text(gl(2, 3, 2, 4)), "2x+3=2x+4− 2x3=4falsch");
  assert.equal(aussage(R.zeilen(gl(2, 3, 2, 3)).at(-1)).replace(/<[^>]+>/g, ""), "3=3");
});

test("Sprung: Edelstein, Lava, daneben, Stelle, Drache", () => {
  let { p, e } = zug(lage({ edel: [7, 8, 9] }), [0, 1, 2, 3]); // x = 2
  assert.deepEqual([e.wo, e.edel, p.stein, p.gesammelt, p.drache, p.spruenge], ["stein", true, 7, 1, 1, 1]);
  assert.deepEqual(p.hand, [1, 1, 1, 1, 5, 3]);
  ({ p, e } = zug(lage({ karten: [9, 2, 3, 5, 1, 1, 1, 1, 1, 1], drache: 0 }), [0, 1, 2, 3])); // x = 1/2
  assert.deepEqual([e.wo, p.stein, p.drache], ["lava", 5, 2]);
  ({ p, e } = zug(lage({ karten: [2, 1, 1, 9, 1, 1, 1, 1, 1, 1] }), [0, 1, 2, 3])); // x = 8
  assert.deepEqual([e.wo, p.stein, e.drache], ["daneben", 5, 2]);
  ({ p, e } = zug(lage({ karten: [2, 4, 1, 4, 1, 1, 1, 1, 1, 1] }), [0, 1, 2, 3]));
  assert.deepEqual([e.wo, p.stein, e.drache], ["stelle", 5, 1]);
  ({ p, e } = zug(lage({ karten: [2, 6, 1, 1, 1, 1, 1, 1, 1, 1] }), [0, 1, 2, 3])); // x = −5
  assert.deepEqual([e.wo, p.ende], ["drache", { sieg: false, grund: "sprung" }]);
  ({ p, e } = zug(lage({ karten: [2, 5, 1, 1, 1, 1, 1, 1, 1, 1] }), [0, 1, 2, 3])); // x = −4: landet, dann eingeholt
  assert.deepEqual([e.wo, p.ende.grund], ["stein", "eingeholt"]);
  ({ p, e } = zug(lage({ drache: null, karten: [2, 9, 1, 1, 1, 1, 1, 1, 1, 1] }), [0, 1, 2, 3])); // schläft: hinter dem Anfang ist Lava
  assert.deepEqual([e.wo, p.drache, p.ende], ["daneben", null, null]);
  ({ p, e } = zug(lage({ drache: 1, edel: [7, 8, 9], karten: [2, 8, 1, 1, 1, 1, 1, 1, 1, 1] }), [0, 1, 2, 3])); // x = −7: über den Drachen hinweg
  assert.deepEqual([e.wo, p.stein, p.drache, p.ende], ["daneben", 5, 3, null]);
  ({ p, e } = zug(lage({ drache: 1, edel: [7, 8, 9], karten: [2, 6, 1, 1, 1, 1, 1, 1, 1, 1] }), [0, 1, 2, 3])); // x = −5: Stein 0 hat er schon
  assert.equal(e.wo, "drache");
});

test("keine Lösung kostet einen Sprung, alle Zahlen geben einen Freisprung", () => {
  let { p, e } = zug(lage(), [0, 1, 4, 3]); // 5x + 3 = 5x + 9
  assert.deepEqual([e.wo, p.stein, p.spruenge, p.drache], ["keine", 5, 1, 1]);
  const l = lage({ edel: [7, 8, 9] });
  ({ p, e } = zug(l, [0, 1, 4, 5]));
  assert.equal(e.wo, "frei");
  assert.equal(p.spruenge, 0); // zählt erst mit der Wahl
  ({ p, e } = zug(l, [0, 1, 4, 5], 9));
  assert.deepEqual([e.wo, e.edel, p.stein], ["stein", true, 9]);
  assert.deepEqual(R.frei(l, R.beginne(l)), [1, 2, 3, 4, 6, 7, 8, 9]);
});

test("Drache frisst, zu wenig Edelsteine oder Sprünge beenden die Partie", () => {
  const { p, e } = zug(lage({ edel: [1, 8, 9], karten: [2, 1, 1, 2, 1, 1, 1, 1, 1, 1] }), [0, 1, 2, 3]);
  assert.equal(e.gefressen, 1);
  assert.deepEqual(p.ende, { sieg: false, grund: "edel", fehlt: 3 });
  const { p: q } = zug(lage({ drache: null, spruenge: 3, karten: [2, 1, 1, 2, 1, 1, 1, 1, 1, 1] }), [0, 1, 2, 3]);
  assert.deepEqual(q.ende, { sieg: false, grund: "spruenge", fehlt: 3 });
});

test("jedes feste Level ist zu schaffen, Rechnen hilft und Raten nicht", () => {
  for (const l of fest) {
    const weg = R.loeser(l);
    assert.ok(weg && weg.length <= l.spruenge - 1, l.id);
    assert.ok(l.spruenge <= 8 && l.edel.length >= l.ziel && !l.edel.includes(l.start), l.id);
    for (const k of ["raet", "gross", "zahlen", "zeichen"]) assert.ok(misst(l, k, 100) <= 8, l.id + " " + k);
    const nr = fest.indexOf(l);
    assert.ok(misst(l, "rechnet", 100) >= (nr < 3 ? 85 : 50), l.id + " rechnet");
    assert.ok(misst(l, "plant", 20) >= 95, l.id + " plant");
    // vom ersten Zug an eine Wahl, selten eine Hand ohne Edelstein, kaum ein erster Sprung zum Drachen
    assert.ok(amAnfang(l) >= (l.id === "lava-7" ? 1 : 2), l.id + " Anfang");
    const w = wege(l);
    assert.ok(w.leer <= (nr < 2 ? 0 : 0.15) * w.n, `${l.id} leer ${w.leer}/${w.n}`);
    assert.ok(fallen(l) <= 8, l.id + " Fallen");
    if (nr > 2) assert.ok(misst(l, "eins", 60) <= 45, l.id + " ohne Teilen");
    if (nr > 7) assert.ok(misst(l, "paart", 60) <= 5, l.id + " paart");
  }
  assert.ok(R.loeser(fest.at(-1), undefined, false).length > R.loeser(fest.at(-1)).length); // der Freisprung spart einen Sprung
});

test("neue Seen: schaffbar, abwechslungsreich, ohne Rechnen kaum zu gewinnen", () => {
  let raet = 0, rechnet = 0, eins = 0, paart = 0;
  for (let s = 0; s < 42; s++) {
    const l = R.erzeuge(s * 101 + 3, ARTEN[s % ARTEN.length]);
    assert.ok(R.loeser(l).length <= l.spruenge, "Saat " + s);
    assert.ok(l.edel.every((i) => i !== l.start && i > l.drache + 2 && i < l.steine));
    if (s < 6) assert.deepEqual(l, R.erzeuge(s * 101 + 3, ARTEN[s % ARTEN.length]));
    for (let i = 0; i < 2; i++) {
      raet += partie(l, KINDER.raet, wuerfel(s * 9 + i)).ende.sieg;
      rechnet += partie(l, KINDER.rechnet, wuerfel(s * 9 + i)).ende.sieg;
      eins += partie(l, KINDER.eins, wuerfel(s * 9 + i)).ende.sieg;
      paart += partie(l, KINDER.paart, wuerfel(s * 9 + i)).ende.sieg;
    }
  }
  assert.ok(raet <= 2 && rechnet >= 42 && eins <= 25 && paart <= 9, `${raet} ${rechnet} ${eins} ${paart}`); // von 84
});

test("Level: ids, Texte", () => {
  assert.equal(KAPITEL.length, 3);
  assert.equal(new Set(alle.map((l) => l.id)).size, alle.length);
  assert.ok(alle.at(-1).zufall);
  for (const l of alle) {
    assert.match(l.id, /^lava-(\d+|zufall)$/);
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp, l.neu ?? ""]) assert.ok(!/[—–*]/.test(t), t);
    for (const t of [l.text, l.tipp]) assert.ok(t.length <= 112, `${l.id} ${t.length}`);
  }
});

test("Tippstufen: Stufe 3 führt zu gewinnbaren Partien und nennt höchstens die Hälfte der Karten", () => {
  const seen = Array.from({ length: 9 }, (_, s) => R.erzeuge(s * 131 + 7, ARTEN[s % ARTEN.length]));
  let gut = 0, alleGut = 0, verloren = 0;
  for (const l of [...fest, ...seen]) {
    assert.ok(genannt(l.form).length <= R.luecken(l.form).length / 2, "höchstens die Hälfte");
    for (let s = 0; s < 6; s++) {
      const z = wuerfel(s * 17 + 3);
      for (let p = R.beginne(l); !p.ende;) {
        const plan = plane(l, p), vorher = l.id && !l.freisprung, // vor Level 9 ist der Freisprung noch unbekannt
          ohne = vorher ? R.loeser(l, p, false) : null, kurz = ohne ?? R.loeser(l, p);
        // plane kennt dazu noch Züge ohne neuen Stein
        if (kurz && (ohne || !vorher)) assert.equal(plan.n, kurz.length, `${l.id}: so kurz wie der Löser`);
        if (kurz) assert.ok(plan);
        if (ohne) assert.equal(plan.zug.wahl, null, `${l.id}: ohne Freisprung zu schaffen`);
        const [zwei, drei] = [2, 3].map((n) => rat(l, p, n));
        for (const { text } of [zwei, drei]) {
          assert.doesNotMatch(text, /[—–*!]|undefined|NaN|null/, text);
          assert.ok(text.replace(/<[^>]*>/g, "").length <= 160, text);
        }
        if (!plan) {
          verloren++;
          assert.match(zwei.text, /nicht mehr zu schaffen/);
          assert.match(drei.text, /nicht mehr\. .*beim nächsten Versuch/);
        } else if (!drei.hilft.weg) {
          assert.equal(zwei.stein, drei.stein);
          const legungen = R.auswahlen(p.hand.length, R.luecken(l.form).length).filter((x) => folgt(l, p, x, drei.hilft)),
            siege = legungen.filter((x) => plane(l, R.springe(l, p, x, plan.zug.wahl).p));
          assert.ok(siege.length, `${l.id}: ${drei.text}`);
          gut++;
          if (siege.length === legungen.length) alleGut++;
        }
        const zug = plan && z.zahl() < 0.6 ? plan.zug : z.wahl(zuege(l, p));
        ({ p } = R.springe(l, p, zug.plaetze, zug.wahl));
      }
    }
  }
  // Level 9 übt den Freisprung: Die Tipps beginnen damit und holen den weitesten Edelstein
  const neun = fest.at(-1), drei = rat(neun, R.beginne(neun), 3);
  assert.equal(neun.freisprung, true);
  assert.deepEqual([drei.hilft.art, drei.stein], ["frei", Math.max(...neun.edel)]);
  assert.ok(alleGut >= gut * 0.95 && verloren > 0, `${alleGut} von ${gut}, verloren ${verloren}`);
});
