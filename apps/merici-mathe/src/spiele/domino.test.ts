// Logik-Test der Domino-Spiele: jede Stufe erzeugt über 200 Startwerte saubere, eindeutige Runden
// (jede Hälfte passt zu genau einer anderen, Ablenker passen nirgends, der Kreis schließt, Lösung findbar).
import test from "node:test";
import assert from "node:assert/strict";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import { erzeugeRunde, kette, lege, neuerStand, pruefeRunde, vorratRest, zurueck, type DominoSpiel } from "./domino";
import { EINHEITEN_DOMINO, ziffernbild } from "./einheitenDomino";
import { DEZIMAL_DOMINO } from "./dezimalDomino";
import { TERM_DOMINO } from "./termDomino";
import { WURZEL_DOMINO } from "./wurzelDomino";
import { FLAECHEN_DOMINO } from "./flaechenDomino";
import { zufall } from "./zufall";

const SPIELE: DominoSpiel[] = [EINHEITEN_DOMINO, DEZIMAL_DOMINO, TERM_DOMINO, WURZEL_DOMINO];
const STUFEN: GegnerStufe[] = [1, 2, 3];

for (const spiel of SPIELE) {
  for (const stufe of STUFEN) {
    test(`${spiel.id} Stufe ${stufe}: 250 saubere Runden`, () => {
      const spez = spiel.spez[stufe];
      for (let seed = 1; seed <= 250; seed++) {
        const r = erzeugeRunde(spiel, stufe, zufall(seed * 7919));
        assert.deepEqual(pruefeRunde(r, spez), [], `Seed ${seed}`);
        // Hinweise nennen nie leer und sind ohne Gedankenstrich
        const abl = r.vorrat.find((s) => s.ablenker);
        if (abl) {
          const hinweis = r.warum(r.start.rechts, abl.links);
          assert.ok(hinweis.length > 10 && !/—| – /.test(hinweis), hinweis);
        }
      }
    });
  }

  test(`${spiel.id}: Spielen, falsch antippen und zurücknehmen`, () => {
    const stufe: GegnerStufe = 2;
    const r = erzeugeRunde(spiel, stufe, zufall(42));
    let stand = neuerStand();
    // ein Stein, der nicht passt: Hinweis, Stand bleibt
    const falsch = vorratRest(r, stand).find((s) => !r.loesung.slice(0, 1).includes(s.id));
    assert.ok(falsch);
    const res = lege(r, stand, falsch.id);
    assert.equal(res.ok, false);
    if (!res.ok) assert.ok(res.hinweis.length > 10);
    // richtig legen
    const erster = lege(r, stand, r.loesung[0]);
    assert.ok(erster.ok);
    if (erster.ok) stand = erster.stand;
    assert.equal(kette(r, stand).length, 2);
    stand = zurueck(stand);
    assert.equal(kette(r, stand).length, 1);
    stand = zurueck(stand);
    assert.equal(kette(r, stand).length, 1, "Startstein bleibt");
    // ganze Lösung
    let fertig = false;
    for (const id of r.loesung) {
      const x = lege(r, stand, id);
      assert.ok(x.ok);
      if (x.ok) { stand = x.stand; fertig = x.fertig; }
    }
    assert.ok(fertig);
    assert.deepEqual(vorratRest(r, stand).filter((s) => !s.ablenker), []);
  });

  test(`${spiel.id}: Stufen unterscheiden sich in der Sache (Kreis, Ablenker, Größe)`, () => {
    const [a, b, c] = STUFEN.map((s) => spiel.spez[s]);
    assert.equal(a.kreis, false);
    assert.ok(b.kreis && c.kreis);
    assert.ok(a.ablenker <= 1);
    assert.ok(b.ablenker >= 2 && c.ablenker > b.ablenker - 1);
    assert.ok(c.steine > b.steine && b.steine > a.steine);
  });
}

test("Texte ohne Gedankenstriche", () => {
  for (const spiel of SPIELE) for (const stufe of STUFEN) {
    const r = erzeugeRunde(spiel, stufe, zufall(5));
    for (const s of [r.start, ...r.vorrat]) for (const t of [s.links.text, s.rechts.text]) assert.ok(!/—| – /.test(t), t);
  }
});

test("Einheiten: eine Größenart je Kette", () => {
  for (const stufe of STUFEN) for (let seed = 1; seed <= 100; seed++) {
    const r = erzeugeRunde(EINHEITEN_DOMINO, stufe, zufall(seed));
    const arten = new Set([r.start, ...r.vorrat].filter((s) => !s.ablenker).flatMap((s) => [s.links, s.rechts]).filter((h) => !h.wert.startsWith("§")).map((h) => h.wert[0]));
    assert.equal(arten.size, 1, `Seed ${seed}`);
  }
});

test("Fangsteine mit Grund: Hinweis nennt den Grund", () => {
  let gefunden = 0;
  for (let seed = 1; seed <= 600; seed++) {
    const r = erzeugeRunde(DEZIMAL_DOMINO, 2, zufall(seed));
    for (const s of r.vorrat.filter((x) => x.ablenker && x.links.grund)) {
      const res = lege(r, neuerStand(), s.id);
      // der Grund erscheint nur, wenn die zugehörige Aufgabe am Kettenende liegt
      assert.ok(!res.ok && res.hinweis.includes(s.links.grund!) === s.links.grundBei!.includes(r.start.rechts.text));
      if (s.links.grundBei!.includes(r.start.rechts.text)) gefunden++;
    }
  }
  assert.ok(gefunden > 20);
});

test("Fangsteine mit Grund: die zugehörige Hälfte liegt einmal offen am Kettenende", () => {
  for (const spiel of [...SPIELE, FLAECHEN_DOMINO]) for (const stufe of STUFEN) for (let seed = 1; seed <= 500; seed++) {
    const r = erzeugeRunde(spiel, stufe, zufall(seed));
    let stand = neuerStand();
    const enden = new Set<string>();
    for (const id of r.loesung) {
      const k = kette(r, stand);
      enden.add(k[k.length - 1].rechts.text);
      stand = { ids: [...stand.ids, id] };
    }
    for (const s of r.vorrat.filter((x) => x.ablenker && x.links.grund)) assert.ok(s.links.grundBei!.some((t) => enden.has(t)), `${spiel.id} Stufe ${stufe} Seed ${seed}: ${s.links.text}`);
  }
});

test("Dezimal: Fangstein Zehntel getrennt rechnet wie ein Kind", () => {
  let n = 0;
  for (let seed = 1; seed <= 1500; seed++) {
    const r = erzeugeRunde(DEZIMAL_DOMINO, 1, zufall(seed));
    for (const s of r.vorrat.filter((x) => x.ablenker && x.links.grund?.startsWith("Zehn Zehntel"))) {
      const [, a, b] = /^(\d+,\d) \+ (\d+,\d)$/.exec(s.links.grundBei![0])!;
      const [ag, az] = a.split(",").map(Number), [bg, bz] = b.split(",").map(Number);
      assert.equal(Number(s.links.text.replace(",", ".")), Number(`${ag + bg}.${az + bz}`), `${a} + ${b}`);
      n++;
    }
  }
  assert.ok(n > 50);
});

test("Einheiten: keine Zahl mit mehr als sechs Ziffern", () => {
  for (const stufe of STUFEN) for (let seed = 1; seed <= 200; seed++) {
    const r = erzeugeRunde(EINHEITEN_DOMINO, stufe, zufall(seed));
    for (const s of [r.start, ...r.vorrat]) for (const h of [s.links, s.rechts]) for (const z of h.text.match(/\d+(?: \d{3})*/g) ?? []) assert.ok(z.replace(/\D/g, "").length <= 6, h.text);
  }
});

/** Spielt nur nach dem Ziffernbild (ohne umzurechnen): bei mehreren Kandidaten wird geraten; gibt die Fehlerzahl zurück */
function zifferRater(stufe: GegnerStufe, seed: number): { fehler: number; zeit: boolean } {
  const rnd = zufall(seed), raten = zufall(seed * 31 + 7), spez = EINHEITEN_DOMINO.spez[stufe];
  let fehler = 0, zeit = false;
  for (let k = 0; k < spez.runden; k++) {
    const r = erzeugeRunde(EINHEITEN_DOMINO, stufe, rnd);
    if (r.start.rechts.wert.startsWith("Z:")) zeit = true;
    let stand = neuerStand();
    let ende = r.start.rechts;
    for (const id of r.loesung) {
      const frei = vorratRest(r, stand);
      const rang = (t: string) => (ziffernbild(t) === ziffernbild(ende.text) ? 0 : 1);
      const folge = frei.map((s) => ({ s, z: rang(s.links.text) + raten() / 2 })).sort((x, y) => x.z - y.z);
      fehler += folge.findIndex((x) => x.s.id === id);
      stand = { ids: [...stand.ids, id] };
      ende = r.vorrat.find((s) => s.id === id)!.rechts;
    }
  }
  return { fehler, zeit };
}

test("Einheiten: Stufe 1 ohne Zeit und höchstens vier Ziffern", () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = erzeugeRunde(EINHEITEN_DOMINO, 1, zufall(seed));
    assert.ok(!r.start.rechts.wert.startsWith("Z:"));
    for (const s of [r.start, ...r.vorrat]) for (const h of [s.links, s.rechts]) assert.ok(h.text.replace(/\D/g, "").length <= 4, h.text);
  }
});

test("Einheiten: über die Ziffern allein ist das Spiel kaum zu gewinnen", () => {
  for (const stufe of STUFEN) {
    let n = 0, gewonnen = 0, summe = 0;
    for (let seed = 1; seed <= 600; seed++) {
      const { fehler, zeit } = zifferRater(stufe, seed);
      if (zeit) continue; // bei Zeit haben die Schreibweisen ohnehin verschiedene Ziffern
      n++; summe += fehler;
      if (fehler <= EINHEITEN_DOMINO.spez[stufe].fehler) gewonnen++;
    }
    console.log(`Ziffern-Rater Stufe ${stufe}: ${gewonnen}/${n} gewonnen, im Mittel ${(summe / n).toFixed(1)} Fehler`);
    assert.ok(gewonnen / n < 0.4, `Stufe ${stufe}: ${gewonnen} von ${n}`);
  }
});
