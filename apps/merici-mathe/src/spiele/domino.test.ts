// Logik-Test der Domino-Spiele: jede Stufe erzeugt über 200 Startwerte saubere, eindeutige Runden
// (jede Hälfte passt zu genau einer anderen, Ablenker passen nirgends, der Kreis schließt, Lösung findbar).
import test from "node:test";
import assert from "node:assert/strict";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import { erzeugeRunde, kette, lege, neuerStand, pruefeRunde, vorratRest, zurueck, type DominoSpiel } from "./domino";
import { EINHEITEN_DOMINO } from "./einheitenDomino";
import { DEZIMAL_DOMINO } from "./dezimalDomino";
import { TERM_DOMINO } from "./termDomino";
import { WURZEL_DOMINO } from "./wurzelDomino";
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
  for (let seed = 1; seed <= 100; seed++) {
    const r = erzeugeRunde(DEZIMAL_DOMINO, 2, zufall(seed));
    for (const s of r.vorrat.filter((x) => x.ablenker && x.links.grund)) {
      const res = lege(r, neuerStand(), s.id);
      assert.ok(!res.ok && res.hinweis.includes(s.links.grund!));
      gefunden++;
    }
  }
  assert.ok(gefunden > 20);
});

test("Einheiten: keine Zahl mit mehr als sechs Ziffern", () => {
  for (const stufe of STUFEN) for (let seed = 1; seed <= 200; seed++) {
    const r = erzeugeRunde(EINHEITEN_DOMINO, stufe, zufall(seed));
    for (const s of [r.start, ...r.vorrat]) for (const h of [s.links, s.rechts]) for (const z of h.text.match(/\d+(?: \d{3})*/g) ?? []) assert.ok(z.replace(/\D/g, "").length <= 6, h.text);
  }
});
