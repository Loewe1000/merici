// Tests des Rechenaufzugs: Rechenreihenfolge, Fahrten, jedes Level geht, ohne die Regeln geht es meist nicht.
// npx tsx --test src/kurse/rechenaufzug/spiel/regeln.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { wuerfel } from "../../spielwerk/zufall.js";
import { KAPITEL, PROBE } from "./level.js";
import {
  alleFahrten,
  bericht,
  bestwert,
  fahrt,
  lies,
  luecke,
  neuAb,
  rechne,
  sackgasse,
  schreibe,
  seiten,
  vorhersage,
  zufallslage,
} from "./regeln.js";
import { guteFahrt, tipp } from "./tipps.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall);
const werte = (text, etagen) => rechne(lies(text), etagen).schritte.map((s) => s.wert);

test("Haltepunkte kommen in Rechenreihenfolge", () => {
  assert.deepEqual(werte("(3+4)·2−5"), [7, 14, 9]);
  assert.deepEqual(werte("3+4·2−5"), [8, 11, 6]);
  assert.deepEqual(werte("4·5+3"), [20, 23]);
  assert.deepEqual(werte("2·3+4·5"), [6, 20, 26]);
  assert.deepEqual(werte("12:3·2"), [4, 8]);
  assert.deepEqual(werte("9−4−2"), [5, 3]);
  assert.deepEqual(werte("9−(4−2)"), [2, 7]);
  assert.deepEqual(werte("((2+3)·4−6):7"), [5, 20, 14, 2]);
  assert.deepEqual(werte("(5)+(3)"), [8]);
  assert.deepEqual(
    rechne(lies("(3+4)·2−5")).schritte.map((s) => schreibe(s.term)),
    ["(3 + 4) · 2 − 5", "7 · 2 − 5", "14 − 5"],
  );
});

test("Rechnungen, die nicht gehen", () => {
  assert.equal(rechne(lies("7:2")).fehler, "rest");
  assert.equal(rechne(lies("2−5+4")).fehler, "keller");
  assert.equal(rechne(lies("6:(5−3−2)")).fehler, "null");
  assert.equal(rechne(lies("5·6−8"), 24).fehler, "dach");
  assert.equal(rechne(lies("4·6"), 24).fehler, null);
  assert.equal(rechne(lies("5−3−2")).ergebnis, 0);
});

test("unvollständige Terme werden erklärt, vollständige nicht", () => {
  for (const t of ["", "3", "(3)", "+3", "3+", "3+·4", "3 4", "3(4+2)", "(3+4)2", "(3+4", "3+4)", "()", "3+()", "(+3)", "(3+)"])
    assert.ok(luecke(lies(t)), t);
  for (const t of ["3+4", "(3+4)·2", "2·(3+4)", "((3+4))·2", "(3)+4", "9:(1+2)"]) assert.equal(luecke(lies(t)), null, t);
});

test("Gespenst und Fehler: niemand kommt mit", () => {
  const lage = { etagen: 24, gaeste: [7, 9, 14], geister: [11] };
  assert.deepEqual(fahrt(lage, lies("(3+4)·2−5")).gaeste, [7, 9, 14]);
  assert.deepEqual(fahrt(lage, lies("3+4+4")), { ...fahrt(lage, lies("3+4+4")), geist: 11, gaeste: [] });
  assert.deepEqual(fahrt(lage, lies("(3+4):2")).gaeste, []);
  assert.match(bericht(lage, fahrt(lage, lies("(3+4):2"))), /7 : 2 geht nicht auf.*Alle steigen wieder aus/);
  assert.match(bericht(lage, fahrt(lage, lies("6·5"))), /30, aber das Haus hat nur 24 Etagen. Niemand/);
  assert.match(bericht({ ...lage, geister: [] }, fahrt({ ...lage, geister: [] }, lies("3+4·2"))), /Punkt vor Strich, also zuerst 4 · 2/);
  // von links gelesen dasselbe: dann ist die Vorfahrt nicht der Grund
  assert.doesNotMatch(bericht(lage, fahrt(lage, lies("4·2+5"))), /Punkt vor Strich/);
});

test("alle Fahrten des Lösers stimmen mit dem Rechnen überein", () => {
  for (const l of FEST)
    for (const f of alleFahrten(l)) {
      const e = rechne(lies(f.text), l.etagen);
      assert.equal(luecke(lies(f.text)), null);
      assert.equal(e.fehler, null, f.text);
      assert.equal(
        e.schritte.reduce((m, s) => m | (1 << s.wert), 0),
        f.maske,
        f.text,
      );
    }
});

test("jedes feste Level geht, und die Balkone haben Platz", () => {
  for (const l of [PROBE, ...FEST]) {
    const b = bestwert(l);
    assert.ok(b && b.n <= l.fahrten, l.id);
    let rest = l.gaeste;
    for (const t of b.terme) rest = rest.filter((g) => !fahrt({ ...l, gaeste: rest }, lies(t)).gaeste.includes(g));
    assert.deepEqual(rest, [], l.id);
    assert.ok(seiten(l), l.id);
    assert.equal(new Set(l.karten).size, l.karten.length);
  }
});

// Spielweisen ohne Plan
function zufallsterm(w, l) {
  const n = w.ganz(2, l.karten.length),
    k = w.mische(l.karten).slice(0, n),
    t = [k[0]];
  for (let i = 1; i < n; i++) t.push(w.wahl(l.zeichen), k[i]);
  if (l.klammern && n > 2 && w.zahl() < 0.6) {
    const a = w.ganz(0, n - 2),
      b = w.ganz(a + 1, n - 1);
    if (a || b < n - 1) (t.splice(2 * b + 1, 0, ")"), t.splice(2 * a, 0, "("));
  }
  return t;
}
function raten(l, spiele) {
  const w = wuerfel(1);
  let gut = 0;
  for (let i = 0; i < spiele; i++) {
    let rest = l.gaeste;
    for (let f = 0; f < l.fahrten; f++) {
      const m = fahrt({ ...l, gaeste: rest }, zufallsterm(w, l)).gaeste;
      rest = rest.filter((g) => !m.includes(g));
    }
    if (!rest.length) gut++;
  }
  return gut / spiele;
}
/** holt einen Gast nach dem anderen mit dem kürzesten Term, ohne auf Zwischenhalte zu achten */
function einzeln(l, spiele) {
  const w = wuerfel(3),
    X = l.geister.reduce((m, e) => m | (1 << e), 0),
    alle = alleFahrten(l).filter((f) => !(f.maske & X));
  let gut = 0;
  for (let i = 0; i < spiele; i++) {
    let rest = l.gaeste;
    for (let f = 0; f < l.fahrten && rest.length; f++) {
      const z = w.wahl(rest),
        k = alle.filter((a) => a.maske & (1 << z)),
        m = Math.min(...k.map((a) => a.zahlen)),
        t = w.wahl(k.filter((a) => a.zahlen === m));
      rest = rest.filter((g) => !(t.maske & (1 << g)));
    }
    if (!rest.length) gut++;
  }
  return gut / spiele;
}
test("Raten und einzeln Abholen reichen nicht", () => {
  for (const l of FEST) {
    const a = raten(l, 1500),
      b = einzeln(l, 200);
    if (process.env.ZAHLEN)
      console.log(
        l.id,
        "Bestwert",
        bestwert(l).n,
        "von",
        l.fahrten,
        "| raten",
        (a * 100).toFixed(1) + " %",
        "| einzeln",
        (b * 100).toFixed(0) + " %",
      );
    assert.ok(a < 0.06, `${l.id}: Raten klappt in ${a}`);
    assert.ok(b < 0.35, `${l.id}: einzeln klappt in ${b}`);
  }
});

test("Erfolg steht vor der Belehrung", () => {
  const l = LEVEL.find((x) => x.id === "aufzug-5"),
    sag = (t) => bericht(l, fahrt(l, lies(t)));
  assert.equal(sag("4+2·3−5"), "Halt auf 6, 10 und 5. Zwei Gäste fahren mit.");
  assert.match(sag("5+4·2−2"), /mit\.$|Punkt vor Strich, also zuerst 4 · 2\.$|niemand\.$/);
});

test("Vorhersage: jede Abweichung wird genannt, richtige bleibt still", () => {
  const l = LEVEL.find((x) => x.id === "aufzug-5"),
    f = fahrt(l, lies("5·2+3"));
  assert.equal(vorhersage([13, 10], f), "");
  assert.equal(vorhersage([], f), "");
  assert.equal(vorhersage([10, 12], f), "12 war vorhergesagt, der Aufzug hielt auf 13.");
  assert.equal(vorhersage([10], f), "In der Vorhersage fehlte 13.");
  assert.equal(vorhersage([10, 13, 18, 15], f), "Vorhergesagt waren auch 15 und 18, dort hielt er nicht.");
});

test("Sackgassen werden erkannt, und der Rückweg führt zu einer lösbaren Lage", () => {
  const l2 = LEVEL.find((l) => l.id === "aufzug-2");
  assert.equal(sackgasse(l2, [14, 9], 1), "9 und 14 passen nicht in eine Fahrt.");
  assert.equal(sackgasse(l2, l2.gaeste, 2), "");
  assert.equal(neuAb(l2, [[7], [14]]), 0);
  assert.equal(neuAb(l2, [[7, 9], []]), 1);
  const w = wuerfel(8);
  for (const l of [...FEST, ...Array.from({ length: 10 }, (_, i) => zufallslage(i * 77))]) {
    const X = l.geister.reduce((m, e) => m | (1 << e), 0),
      alle = alleFahrten(l).filter((f) => !(f.maske & X));
    for (let i = 0; i < 60; i++) {
      const mit = [];
      let rest = l.gaeste;
      while (mit.length < l.fahrten) {
        const f = w.wahl(alle).maske;
        mit.push(rest.filter((g) => f & (1 << g)));
        rest = rest.filter((g) => !(f & (1 << g)));
      }
      const k = neuAb(l, mit),
        offen = l.gaeste.filter((g) => !mit.slice(0, k).flat().includes(g));
      assert.equal(sackgasse(l, offen, l.fahrten - k), "", l.id);
      if (k < l.fahrten - 1)
        assert.ok(
          sackgasse(
            l,
            l.gaeste.filter(
              (g) =>
                !mit
                  .slice(0, k + 1)
                  .flat()
                  .includes(g),
            ),
            l.fahrten - k - 1,
          ),
        );
    }
  }
});

const tippstaende = [...FEST, ...Array.from({ length: 25 }, (_, i) => zufallslage(i * 131 + 5))];
const nurText = (h) => h.replace(/<[^>]+>/g, "");
const pruefeText = (t) => {
  assert.doesNotMatch(nurText(t), /[*—–!]|undefined|NaN/, t);
  assert.ok(nurText(t).length < 150, t);
};
test("Tipps führen ans Ziel, ohne den ganzen Term zu nennen", () => {
  for (const l of tippstaende) {
    const fahrten = [];
    while (fahrten.flat().length < l.gaeste.length) {
      const offen = l.gaeste.filter((g) => !fahrten.flat().includes(g)),
        uebrig = l.fahrten - fahrten.length,
        gut = guteFahrt(l, offen, uebrig),
        f = fahrt({ ...l, gaeste: offen }, gut.term),
        [a, b] = [tipp(l, fahrten, 2), tipp(l, fahrten, 3)];
      [a, b].forEach((t) => pruefeText(t.text));
      // die Fahrt nimmt genau die genannten Gäste mit, und der Rest geht danach in den übrigen Fahrten
      assert.deepEqual([...f.gaeste].sort((x, y) => x - y), gut.gaeste);
      assert.deepEqual(a.gaeste, gut.gaeste);
      assert.equal(sackgasse(l, offen.filter((g) => !f.gaeste.includes(g)), uebrig - 1), "");
      assert.equal(gut.danach + 1, bestwert({ ...l, gaeste: offen }).n);
      // Stufe 3: der erste Halt stimmt, höchstens die Hälfte der Rechenschritte steht da
      assert.equal(b.halt, f.halte[0]);
      if (f.schritte.length > 1) assert.ok(nurText(b.text).includes(`${f.schritte[0].a}${f.schritte[0].z}${f.schritte[0].b}`));
      assert.ok(!nurText(b.text).replaceAll(" ", "").includes(gut.term.join("")), b.text);
      fahrten.push(f.gaeste);
    }
  }
});
test("Tipps nach Fehlern: Sackgasse wird genannt, und ab der genannten Fahrt geht es wieder", () => {
  const w = wuerfel(4);
  let zu = 0;
  for (const l of tippstaende)
    for (let i = 0; i < 25; i++) {
      const fahrten = [];
      let offen = l.gaeste;
      for (let k = w.ganz(1, l.fahrten); k; k--) {
        const mit = w.zahl() < 0.3 ? [] : [w.wahl(offen)].filter(Boolean);
        fahrten.push(mit);
        offen = offen.filter((g) => !mit.includes(g));
        if (!offen.length) break;
      }
      if (!offen.length) continue;
      const t = tipp(l, fahrten, 3),
        geht = !sackgasse(l, offen, l.fahrten - fahrten.length) && fahrten.length < l.fahrten;
      pruefeText(t.text);
      assert.equal(t.art === "vorbei", !geht, t.text);
      if (geht) continue;
      zu++;
      const rest = l.gaeste.filter((g) => !fahrten.slice(0, t.neu).flat().includes(g));
      assert.equal(sackgasse(l, rest, l.fahrten - t.neu), "");
    }
  assert.ok(zu > 100);
});
test("Tipp sieht den Term, der schon dasteht", () => {
  const l = LEVEL.find((x) => x.id === "aufzug-3");
  assert.equal(tipp(l, [], 3, lies("3+4+5+2")).art, "passt");
  assert.equal(tipp(l, [], 3, lies("3+4")).art, "anfang"); // Stufe 2 hat drei Gäste versprochen, also noch nicht losfahren
  // eigener Weg, nach dem ebenso wenige Fahrten fehlen wie nach dem geplanten
  assert.equal(tipp(LEVEL.find((x) => x.id === "aufzug-4"), [], 3, lies("3+5+4+2")).art, "passt");
  assert.equal(tipp(l, [], 3, lies("3+")).art, "zug");
  assert.equal(tipp(LEVEL[0], [], 3, lies("5+3")).art, "anfang");
  assert.equal(tipp(LEVEL[0], [], 3, lies("5+4")).art, "zug");
});

/** Alle Terme, die gelegt mit einer weiteren Karte bis zu dieser Etage fortsetzen */
const fortsetzungen = (l, gelegt, etage, nur) => {
  const aus = [],
    in_ = (z, vorn) => (l.klammern && gelegt.length > 1 ? ["(", ...gelegt, ")"] : z === "·" && gelegt.includes("+") ? null : vorn ? gelegt : null);
  for (const k of l.karten.filter((x) => !gelegt.includes(x) && (!nur || x === nur)))
    for (const z of l.zeichen)
      for (const vorn of [true, false]) {
        const t = in_(z, vorn);
        if (!t) continue;
        const term = vorn ? [...t, z, k] : [k, z, ...t],
          f = fahrt(l, term);
        if (!f.fehler && f.geist === null && f.halte.at(-1) === etage && f.halte.length === (gelegt.length > 1 ? rechne(gelegt).schritte.length + 1 : 1)) aus.push(term);
      }
  return aus;
};
test("Schritt für Schritt: Wer Stufe 3 folgt und jedes Mal neu fragt, bekommt die ganze Gruppe aus Stufe 2 mit, egal wie er rechnet", () => {
  let mitKarte = 0,
    ketten = 0;
  for (const l of tippstaende) {
    const fahrten = [];
    while (fahrten.flat().length < l.gaeste.length) {
      const offen = l.gaeste.filter((g) => !fahrten.flat().includes(g)),
        gruppe = tipp(l, fahrten, 2).gaeste,
        s = fahrt(l, guteFahrt(l, offen, l.fahrten - fahrten.length).term).schritte,
        erst = nurText(tipp(l, fahrten, 3).text);
      if (s.length > 1 && !/zwei andere Karten/.test(erst)) {
        ketten++;
        let terme = [[s[0].a, s[0].z, s[0].b]];
        // auch die Ansage „danach auf …“ des ersten Tipps muss für jede Rechnung dorthin stimmen
        const danach = erst.match(/danach (?:mit der (\d+) )?auf (\d+)/);
        if (danach) {
          const zweite = fortsetzungen(l, terme[0], Number(danach[2]), Number(danach[1]) || 0);
          assert.ok(zweite.length, erst);
          terme.push(...zweite);
        }
        for (let runde = 0; terme.length; runde++) {
          assert.ok(runde < 6);
          terme = terme.flatMap((term) => {
            const t = tipp(l, fahrten, 3, term),
              text = nurText(t.text);
            pruefeText(t.text);
            const mit = fahrt({ ...l, gaeste: offen }, term).gaeste;
            if (t.art === "passt") return assert.ok(mit.length >= gruppe.length, `${l.id}: ${schreibe(term)} nimmt ${mit} statt ${gruppe}`), [];
            assert.equal(t.art, "anfang", `${l.id ?? "Zufall"}: ${schreibe(term)} → ${text}`);
            const karte = Number(text.match(/mit der (\d+)/)?.[1]) || 0;
            if (karte) mitKarte++;
            const mehr = fortsetzungen(l, term, t.halt, karte);
            assert.ok(mehr.length, `${schreibe(term)} → ${text}`);
            return mehr;
          });
        }
      }
      fahrten.push(gruppe);
    }
  }
  assert.ok(ketten > 40 && mitKarte > 0, `${ketten} ${mitKarte}`);
});
test("„Lass den Aufzug fahren“ steht nur da, wenn danach nicht mehr Fahrten fehlen als nach der geplanten", () => {
  const w = wuerfel(9);
  let n = 0;
  for (const l of tippstaende) {
    const alle = alleFahrten(l);
    for (let i = 0; i < 60; i++) {
      const term = lies(w.wahl(alle).text),
        t = tipp(l, [], 3, term);
      pruefeText(t.text);
      if (t.art !== "passt") continue;
      n++;
      const mit = fahrt(l, term).gaeste,
        rest = l.gaeste.filter((g) => !mit.includes(g));
      assert.ok(mit.length && bestwert({ ...l, gaeste: rest }).n <= guteFahrt(l, l.gaeste, l.fahrten).danach);
    }
  }
  assert.ok(n > 20);
});

test("Kapitel Geteilt braucht Geteilt, die Nachtschicht Geteilt oder Klammern", () => {
  const geht = (l, o) => (bestwert({ ...l, ...o })?.n ?? 9) <= l.fahrten,
    strich = { zeichen: ["+", "−"], klammern: false },
    ohneGeteilt = { zeichen: ["+", "−", "·"] };
  for (const l of KAPITEL[2].level.filter((x) => !x.zufall)) assert.ok(!geht(l, ohneGeteilt), l.id);
  for (let i = 0; i < 80; i++) {
    const l = zufallslage(i * 137 + 11);
    assert.ok(!geht(l, strich) && !(geht(l, ohneGeteilt) && geht(l, { klammern: false })), String(i));
  }
});

test("Klammern und Punkt vor Strich werden gebraucht", () => {
  const l4 = LEVEL.find((l) => l.id === "aufzug-4"),
    l2 = LEVEL.find((l) => l.id === "aufzug-2");
  assert.ok((bestwert({ ...l4, klammern: false })?.n ?? 9) > l4.fahrten);
  assert.ok((bestwert({ ...l2, zeichen: ["+"] })?.n ?? 9) > l2.fahrten);
});

test("Zufallslagen gehen und sind fest je Saat", () => {
  let summe = 0;
  for (let i = 0; i < 80; i++) {
    const l = zufallslage(i * 911 + 13),
      b = bestwert(l);
    assert.ok(b && b.n <= l.fahrten && seiten(l), String(i));
    assert.ok(l.gaeste.length >= 5 && !l.gaeste.some((g) => l.geister.includes(g)));
    assert.deepEqual(zufallslage(i * 911 + 13), l);
    if (i < 12) summe += raten(l, 300) + einzeln(l, 60);
  }
  if (process.env.ZAHLEN) console.log("Zufall, raten + einzeln im Mittel:", ((summe / 12) * 100).toFixed(1) + " %");
  assert.ok(summe / 12 < 0.15);
});

test("Texte und ids", () => {
  assert.deepEqual(
    LEVEL.map((l) => l.id),
    [...Array.from({ length: 9 }, (_, i) => `aufzug-${i + 1}`), "aufzug-zufall"],
  );
  for (const t of [...LEVEL.flatMap((l) => [l.name, l.text, l.tipp]), ...KAPITEL.flatMap((k) => [k.name, k.ziel])]) {
    assert.ok(t && t.length <= 112, `${t.length}: ${t}`);
    assert.doesNotMatch(t, /[*<>—–!]/, t);
  }
});
