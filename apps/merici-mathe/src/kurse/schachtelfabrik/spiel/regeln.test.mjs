import assert from "node:assert/strict";
import { test } from "node:test";
import { wuerfel } from "../../spielwerk/zufall.js";
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { rat, tippStelle, tippTeil, wo } from "./tipps.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  fest = LEVEL.filter((l) => !l.zufall);
/** Wer nur weiß, dass es sechs zusammenhängende Kästchen sein müssen */
function rate(level, w) {
  const p = R.neuePartie(level);
  for (;;) {
    const s = R.stuecke(p.bogen, p.frei).filter((t) => t.length > 5);
    if (!s.length) return p.punkte;
    const st = w.wahl(s),
      f = new Set([w.wahl(st)]);
    while (f.size < 6) f.add(w.wahl(st.filter((i) => !f.has(i) && R.angrenzend(p.bogen, i, f))));
    R.schneide(p, [...f]);
  }
}
const ratenAnteil = (level, n) => Array.from({ length: n }, (_, i) => rate(level, wuerfel(i))).filter((x) => x >= level.ziel).length / n;
const gruppen = (e) => e.doppelt.map((g) => [...g].sort().join("")).sort();
const spieleplan = (level) => {
  const p = R.neuePartie(level);
  for (const z of R.bestwert(p.bogen, p.frei, { verschieden: level.verschieden }).plan) assert.ok(R.schneide(p, z.felder));
  return p;
};

test("35 Formen aus sechs Quadraten, genau 11 davon sind Würfelnetze", () => {
  let formen = new Map([["0,0", [[0, 0]]]]);
  for (let k = 1; k < 6; k++) {
    const neu = new Map();
    for (const f of formen.values())
      for (const [x, y] of f)
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
          if (!f.some((q) => q[0] === x + a && q[1] === y + b)) neu.set(R.kennung([...f, [x + a, y + b]]), [...f, [x + a, y + b]]);
    formen = neu;
  }
  assert.equal(formen.size, 35);
  const netze = [...formen.values()].filter((f) => R.pruefe(f).netz);
  assert.equal(netze.length, 11);
  assert.deepEqual(netze.map(R.kennung).sort(), R.NETZE.map(R.kennung).sort());
  for (const f of formen.values()) {
    const e = R.pruefe(f);
    // egal, welches Quadrat liegen bleibt; für jede offene Seite liegt ein Quadrat zu viel irgendwo
    for (let w = 1; w < 6; w++) assert.equal(R.pruefe(f, w).netz, e.netz);
    assert.equal(e.doppelt.reduce((n, g) => n + g.length - 1, 0), e.offen.length);
    assert.equal(R.netzNummer(f) >= 0, e.netz);
    if (e.netz) assert.equal(e.paare.length, 3);
    const plan = R.faltplan(f);
    assert.equal(plan.winkel.filter((a) => a < 90).length, plan.offen.length);
    assert.equal(plan.offen.length === 0, e.netz);
    assert.ok(plan.teile.every((t, i) => (i === plan.wurzel) === (t.von < 0)));
    // vier im Quadrat: nie ein Netz, und beim Falten reißt eine Linie. Ohne Block ist die Rückmeldung vom Boden unabhängig
    const vier = R.block(f);
    assert.equal(plan.riss.length > 0, vier.length > 0);
    if (vier.length) assert.ok(!e.netz && plan.riss.flat().every((i) => vier.includes(i)));
    else for (let w = 1; w < 6; w++) assert.deepEqual(gruppen(R.pruefe(f, w)), gruppen(e));
  }
  assert.equal([...formen.values()].filter((f) => R.block(f).length).length, 8);
});

test("Gegenüber liegt, wer zwei Schritte in dieselbe Richtung geht", () => {
  const paare = (z) => R.pruefe(z).paare.map((p) => p.join("")).join();
  assert.equal(paare([[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]]), "05,13,24");
  assert.ok(R.pruefe([[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]]).paare.some(([a, b]) => a === 0 && b === 3));
});

test("jedes feste Level: Bestwert stimmt, Ziel ist erreichbar", () => {
  for (const l of fest) {
    const p = spieleplan(l);
    assert.equal(p.punkte, l.best, l.id);
    assert.ok(l.ziel <= l.best, l.id);
    assert.equal(R.stuecke(p.bogen, p.bogen.pappe).length, 1, l.id);
    assert.ok(l.griffe ? p.bogen.griffe.size > 1 : !p.bogen.griffe.size, l.id);
  }
});

const prozent = (x) => Math.round(x * 100) + " %";
test("Raten und planloses Legen reichen meist nicht", () => {
  for (const l of fest) {
    const bogen = R.leseBogen(l.bogen),
      wie = (o) => ({ verschieden: l.verschieden, ...o }),
      raten = ratenAnteil(l, 300),
      netze = R.blindAnteil(bogen, l.ziel, 300, wie()),
      kreuz = R.blindAnteil(bogen, l.ziel, 150, wie({ nur: [0] })),
      sparsam = R.blindAnteil(bogen, l.ziel, 60, wie({ ordentlich: true }));
    console.log(`${l.id}: raten ${prozent(raten)}, nur Kreuze ${prozent(kreuz)}, Netze planlos ${prozent(netze)}, wenig Abfall ${prozent(sparsam)}`);
    assert.ok(raten <= 0.03, l.id);
    if (l.id !== "schachtel-1") assert.ok(netze <= 0.5 && kreuz <= 0.25, l.id);
    assert.ok(sparsam >= 0.2, l.id);
  }
});

test("ab Level 3 reicht ein einziges Netz nie bis zum Ziel", () => {
  for (const l of fest.slice(2)) {
    const p = R.neuePartie(l);
    for (let nr = 0; nr < 11; nr++) {
      const { wert } = R.bestwert(p.bogen, p.frei, { nur: [nr], verschieden: l.verschieden });
      assert.ok(wert < l.ziel, `${l.id}, Netz ${nr}`);
    }
  }
});

test("Löser: jedes Netz höchstens einmal, nie besser als ohne diese Regel, vergebene Netze zählen nicht", () => {
  for (const l of fest.filter((x) => x.verschieden)) {
    const { bogen } = R.neuePartie(l),
      e = R.bestwert(bogen, bogen.pappe, { verschieden: true }),
      nr = e.plan.map((z) => z.nr);
    assert.equal(new Set(nr).size, nr.length);
    assert.equal(e.plan.reduce((a, z) => a + z.wert, 0), e.wert);
    assert.equal(new Set(e.plan.flatMap((z) => z.felder)).size, 6 * nr.length);
    assert.ok(e.wert <= R.bestwert(bogen).wert);
    assert.ok(!R.bestwert(bogen, bogen.pappe, { verschieden: true, schon: [nr[0]] }).plan.some((z) => z.nr === nr[0]));
  }
});

test("Zufallsbögen: schaffbar, nicht mit einem Netz, planlos selten, mit Umsicht meist", () => {
  let summe = 0;
  for (let saat = 0; saat < 40; saat++) {
    const l = { ...LEVEL.at(-1), ...R.zufallsBogen(saat) },
      p = spieleplan(l),
      blind = R.blindAnteil(p.bogen, l.ziel, 100, { verschieden: true });
    assert.equal(p.punkte, l.best);
    assert.ok(l.ziel >= 4 && l.ziel < l.best && l.best - l.ziel <= 3);
    if (saat < 5) assert.deepEqual(R.zufallsBogen(saat).bogen, l.bogen);
    assert.ok(blind <= 0.35, `Saat ${saat}: ${blind}`);
    summe += blind;
  }
  console.log(`Zufall: Netze planlos ${prozent(summe / 40)}`);
  assert.ok(summe / 40 < 0.25);
});

// ---- Tippstufen ----
const bogenZufall = (saat) => ({ ...LEVEL.at(-1), ...R.zufallsBogen(saat) }),
  passend = (p, teil) => {
    const schon = p.level.verschieden ? R.schonNetze(p) : [];
    return R.stellen(p.bogen, p.frei).filter((z) => !schon.includes(z.nr) && teil.every((i) => z.felder.includes(i)));
  };
test("Tipps: Stufe 3 zeigt 3 bis 5 Kästchen eines Netzes, mit dem das Ziel erreichbar bleibt, bis zum Sieg", () => {
  for (const l of [...fest, ...Array.from({ length: 12 }, (_, i) => bogenZufall(i))]) {
    const p = R.neuePartie(l);
    let schnitte = 0;
    for (; p.punkte < l.ziel; schnitte++) {
      const t = rat(p);
      assert.equal(t.art, "netz", l.id);
      assert.ok(t.teil.length >= 3 && t.teil.length <= 5 && new Set(t.teil).size === t.teil.length, l.id);
      assert.ok(t.teil.every((i) => t.felder.includes(i)) && R.stuecke(p.bogen, new Set(t.teil)).length === 1);
      assert.ok(t.teil.includes(t.eng) && t.arten === passend(p, [t.eng]).length);
      if (t.griffe) assert.ok(t.griffe.every((i) => p.bogen.griffe.has(i) && t.felder.includes(i)));
      if (t.form === "griffe") assert.ok(t.griffe.every((i) => t.teil.includes(i)));
      if (t.form === "reihe" && t.teil.length === 4) // „Auf jeder Längsseite fehlt noch ein Kästchen“
        for (const z of passend(p, t.teil)) {
          const quer = t.teil[1] - t.teil[0] === 1 ? 1 : 0,
            q = R.ort(p.bogen, t.teil[0])[quer];
          assert.deepEqual(z.felder.map((i) => R.ort(p.bogen, i)[quer] - q).filter(Boolean).sort((a, b) => a - b), [-1, 1]);
        }
      if (/weniger Netze/.test(tippStelle(p, t))) {
        const je = [...p.frei].map((i) => passend(p, [i]).length);
        assert.ok(je.filter((n) => n > t.arten).length >= je.length / 2, `${l.id}: an den meisten anderen Stellen passt mehr`);
      }
      for (const text of [tippStelle(p, t), tippTeil(p, t)]) assert.ok(text.length <= 145 && !/[—–*]|undefined/.test(text), text);
      R.schneide(p, t.felder);
    }
    assert.ok(schnitte > 1, l.id);
    assert.equal(rat(p).art, "fertig");
  }
});
test("Tipps: Wer Stufe 3 folgt und das Netz beliebig ergänzt, kommt nie in eine Sackgasse", () => {
  // der Reihe nach alle Ergänzungen: Nach jeder ist das Ziel noch erreichbar. Weiter geht es mit einer beliebigen davon
  const schwer = Array.from({ length: 6 }, (_, i) => bogenZufall(i));
  let staende = 0;
  for (const l of [...fest, ...schwer])
    for (let i = 1; i <= 8; i++) {
      const p = R.neuePartie(l),
        w = wuerfel(i);
      for (let t = rat(p); t.art !== "fertig"; t = rat(p)) {
        assert.ok(t.sicher, `${l.id}, Partie ${i}`);
        const wahl = passend(p, t.teil);
        for (const z of wahl) {
          const q = { ...p, frei: new Set(p.frei), schnitte: [...p.schnitte] };
          R.schneide(q, z.felder);
          assert.ok(q.punkte + R.nochMoeglich(q, Infinity) >= l.ziel, `${l.id}, Partie ${i}: ${z.felder}`);
        }
        staende++;
        R.schneide(p, w.wahl(wahl).felder);
      }
      assert.ok(p.punkte >= l.ziel);
    }
  assert.ok(staende > 250);
});
test("Tipps: nach Fehlern vom jetzigen Rest aus, und ohne Aussicht sagen sie es", () => {
  let verloren = 0;
  for (const l of fest)
    for (let i = 1; i <= 12; i++) {
      const p = R.neuePartie(l),
        w = wuerfel(i);
      while (p.punkte < l.ziel) {
        const t = rat(p),
          best = R.nochMoeglich(p, Infinity);
        assert.equal(t.art === "verloren", p.punkte + best < l.ziel);
        if (t.art === "verloren") {
          assert.match(tippStelle(p, t) + tippTeil(p, t), /Von vorn.*Von vorn/);
          verloren++;
          break;
        }
        assert.ok(t.felder.every((k) => p.frei.has(k)));
        if (!t.sicher) assert.match(tippTeil(p, t), /Prüfe, was danach übrig bleibt/);
        R.schneide(p, w.wahl(passend(p, [])).felder);
      }
    }
  assert.ok(verloren > 20);
});
test("Ortsangaben", () => {
  const { bogen } = R.neuePartie({ bogen: Array(6).fill("......") });
  assert.deepEqual([[0], [5], [30], [35], [2], [14, 15, 20, 21], [12], [23]].map((f) => wo(bogen, f)),
    ["oben links", "oben rechts", "unten links", "unten rechts", "oben in der Mitte", "in der Mitte", "links in der Mitte", "rechts in der Mitte"]);
});

test("Grenzfälle beim Schneiden", () => {
  const l = { bogen: ["GG..G", ".....", ".#...", "....."], ziel: 2, griffe: true },
    p = R.neuePartie(l);
  assert.equal(R.hindernis(p, [0, 1, 2, 3, 4]), "anzahl");
  assert.equal(R.hindernis(p, [0, 1, 2, 3, 4, 11]), "weg");
  assert.equal(R.hindernis(p, [0, 1, 2, 3, 4, 15]), "lose");
  assert.equal(R.schneide(p, [0, 1, 2]), null);
  assert.equal(p.frei.size, 19);
  const e = R.schneide(p, [0, 1, 2, 5, 6, 7]); // zwei Reihen zu drei
  assert.equal(e.art, "schrott");
  assert.equal(e.wert, 0);
  assert.deepEqual([e.block, e.doppelt], [[0, 1, 2, 3, 4, 5], []]); // hier ist der Block der Grund, nicht eine doppelte Fläche
  assert.equal(p.frei.size, 13);
  assert.equal(R.hindernis(p, [0, 1, 2, 5, 6, 7]), "weg");
});

test("Nur Griffe genau gegenüber zählen doppelt, ein Netz zählt bei „verschieden“ nur einmal", () => {
  const kreuz = [1, 4, 5, 6, 7, 9],
    art = (bogen, mehr) => R.beurteile(R.neuePartie({ bogen, ziel: 1, ...mehr }), kreuz);
  assert.deepEqual([art([".G..", "....", ".G.."]).art, art([".G..", "....", ".G.."]).wert], ["trage", 2]);
  assert.deepEqual([art([".G..", "G...", "...."]).art, art([".G..", "G...", "...."]).wert], ["schachtel", 1]);
  assert.equal(art(["....", "G.G.", "...."]).art, "trage");
  const p = R.neuePartie({ bogen: Array(6).fill("...."), ziel: 2, verschieden: true });
  assert.equal(R.schneide(p, kreuz).art, "schachtel");
  assert.equal(R.schneide(p, kreuz.map((i) => i + 12)).art, "nochmal");
  assert.equal(p.punkte, 1);
});

test("Verschnitt und Restmöglichkeiten", () => {
  const p = R.neuePartie(fest[0]);
  assert.equal(R.nochMoeglich(p), 2);
  R.schneide(p, [1, 5, 6, 7, 8, 11]); // Kreuz der Einführung
  assert.equal(R.nochMoeglich(p), 1);
  assert.ok(R.gehtWeiter(p));
  assert.ok(R.verschnitt(p).includes(0));
});

test("Texte: kurz, ohne Gedankenstriche und Sternchen", () => {
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  const texte = KAPITEL.flatMap((k) => [k.name, k.ziel, ...k.level.flatMap((l) => [l.name, l.text, l.tipp, l.kurz ?? ""])]);
  for (const t of texte) assert.ok(t.length <= 112 && !/[—–*]/.test(t), `${t.length}: ${t}`);
});
