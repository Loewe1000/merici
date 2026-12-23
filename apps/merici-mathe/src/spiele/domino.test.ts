// Logik-Test der Domino-Spiele: jede Stufe erzeugt über 200 Startwerte saubere, eindeutige Runden
// (jede Hälfte passt zu genau einer anderen, Ablenker passen nirgends, der Kreis schließt, Lösung findbar).
import test from "node:test";
import assert from "node:assert/strict";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import { DUELL, appWahl, darf, duellSpez, legeImDuell, passende, teileAus, ziehe, erzeugeRunde, kette, lege, neuerStand, pruefeRunde, vorratRest, zurueck, type DominoSpiel } from "./domino";
import { EINHEITEN_DOMINO, ziffernbild } from "./einheitenDomino";
import { TERM_DOMINO } from "./termDomino";
import { WURZEL_DOMINO } from "./wurzelDomino";
import { zufall } from "./zufall";

const SPIELE: DominoSpiel[] = [EINHEITEN_DOMINO, TERM_DOMINO, WURZEL_DOMINO];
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
    const falsch = vorratRest(r, stand).find((s) => s.id !== r.loesung[0] && s.id !== r.loesung[r.loesung.length - 1]);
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
    const r = erzeugeRunde(EINHEITEN_DOMINO, 2, zufall(seed));
    for (const s of r.vorrat.filter((x) => x.ablenker && x.links.grund)) {
      const res = lege(r, neuerStand(), s.id);
      // der Grund erscheint nur, wenn die zugehörige Hälfte an einem der beiden Enden liegt
      const offen = [r.start.rechts.text, r.start.links.text].some((t) => s.links.grundBei!.includes(t));
      assert.ok(!res.ok && res.hinweis.includes(s.links.grund!) === offen);
      if (offen) gefunden++;
    }
  }
  assert.ok(gefunden > 20);
});

test("Ring: an beiden Enden anlegen", () => {
  for (const spiel of SPIELE) for (let seed = 1; seed <= 100; seed++) {
    const r = erzeugeRunde(spiel, 2, zufall(seed));
    let stand = neuerStand();
    let fertig = false;
    // abwechselnd von links (Ende der Lösung) und von rechts (Anfang der Lösung)
    const rest = [...r.loesung];
    for (let i = 0; rest.length; i++) {
      const id = i % 2 === 0 ? rest.pop()! : rest.shift()!;
      const res = lege(r, stand, id);
      assert.ok(res.ok, `${spiel.id} Seed ${seed}`);
      if (res.ok) { assert.equal(res.seite, rest.length === 0 ? res.seite : i % 2 === 0 ? "links" : "rechts"); stand = res.stand; fertig = res.fertig; }
    }
    assert.ok(fertig);
    const k = kette(r, stand);
    for (let i = 0; i < k.length; i++) assert.equal(k[i].rechts.wert, k[(i + 1) % k.length].links.wert);
  }
});

test("Fangsteine mit Grund: die zugehörige Hälfte liegt einmal offen am Kettenende", () => {
  for (const spiel of SPIELE) for (const stufe of STUFEN) for (let seed = 1; seed <= 500; seed++) {
    const r = erzeugeRunde(spiel, stufe, zufall(seed));
    let stand = neuerStand();
    const enden = new Set<string>();
    for (const id of r.loesung) {
      const k = kette(r, stand);
      enden.add(k[k.length - 1].rechts.text);
      enden.add(k[0].links.text);
      stand = { ids: [...stand.ids, id] };
    }
    for (const s of r.vorrat.filter((x) => x.ablenker && x.links.grund)) assert.ok(s.links.grundBei!.some((t) => enden.has(t)), `${spiel.id} Stufe ${stufe} Seed ${seed}: ${s.links.text}`);
  }
});

test("Einheiten: keine Zahl mit mehr als fünf Ziffern", () => {
  for (const stufe of STUFEN) for (let seed = 1; seed <= 200; seed++) {
    const r = erzeugeRunde(EINHEITEN_DOMINO, stufe, zufall(seed));
    for (const s of [r.start, ...r.vorrat]) for (const h of [s.links, s.rechts]) for (const z of h.text.match(/\d+(?: \d{3})*/g) ?? []) assert.ok(z.replace(/\D/g, "").length <= 5, h.text);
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

test("Erklärung nach dem Anlegen: Umrechnung und Teilwurzel", () => {
  const nb = "\u00a0";
  assert.equal(EINHEITEN_DOMINO.erklaere!({ text: `2${nb}h 30${nb}min`, wert: "Z:9000" }, { text: `150${nb}min`, wert: "Z:9000" }), `2${nb}h 30${nb}min = 120${nb}min + 30${nb}min = 150${nb}min`);
  assert.equal(WURZEL_DOMINO.erklaere!({ text: "$5\\sqrt{2}$", wert: "w:5/1r2" }, { text: "$\\sqrt{50}$", wert: "w:5/1r2" }), "$\\sqrt{50}=\\sqrt{25}\\cdot\\sqrt{2}=5\\sqrt{2}$");
});

test("Duell: endet immer, einer legt seine Hand ab", () => {
  for (const spiel of SPIELE) for (const stufe of STUFEN) for (let seed = 1; seed <= 100; seed++) {
    const rnd = zufall(seed * 13);
    const r = erzeugeRunde(spiel, stufe, rnd, duellSpez(stufe));
    let d = teileAus(r, DUELL[stufe].karten, rnd);
    let zuege = 0;
    for (let wer: "hand" | "app" = "hand"; d.hand.length && d.app.length; wer = wer === "hand" ? "app" : "hand") {
      assert.ok(++zuege < 60, `${spiel.id} Stufe ${stufe} Seed ${seed}: Duell hängt`);
      const id = wer === "app" ? appWahl(r, d, stufe, rnd) : passende(r, d.stand, d.hand)[0] ?? null;
      if (id === null) d = ziehe(d, wer);
      else d = legeImDuell(r, d, wer, id)!;
    }
  }
});

test("Duell: ein gesperrtes Ende darf der Gegner nicht benutzen", () => {
  let gesperrtGewirkt = 0;
  for (const spiel of SPIELE) for (let seed = 1; seed <= 100; seed++) {
    const rnd = zufall(seed);
    const r = erzeugeRunde(spiel, 3, rnd, duellSpez(3));
    const d = { ...teileAus(r, DUELL[3].karten, rnd), stapel: [] };
    for (const seite of ["links", "rechts"] as const) {
      const id = appWahl(r, d, 3, rnd, seite);
      if (id === null) { if (d.app.some((x) => darf(r, d.stand, x, null))) gesperrtGewirkt++; continue; }
      const res = lege(r, d.stand, id);
      assert.ok(res.ok && res.seite !== seite, `${spiel.id} Seed ${seed}`);
    }
  }
  assert.ok(gesperrtGewirkt > 20);
});

test("Ring: die Fehlermeldung nennt beide Enden", () => {
  for (const spiel of SPIELE) for (let seed = 1; seed <= 100; seed++) {
    const r = erzeugeRunde(spiel, 2, zufall(seed));
    const falsch = r.vorrat.find((s) => !lege(r, neuerStand(), s.id).ok)!;
    const res = lege(r, neuerStand(), falsch.id);
    assert.ok(!res.ok && res.hinweis.includes("Hinten: ") && res.hinweis.includes("Vorn: ") && !/—| – /.test(res.hinweis));
  }
});

test("Einheiten: Zeitangaben bleiben klein", () => {
  for (const stufe of STUFEN) for (let seed = 1; seed <= 400; seed++) {
    const r = erzeugeRunde(EINHEITEN_DOMINO, stufe, zufall(seed));
    for (const s of [r.start, ...r.vorrat]) for (const h of [s.links, s.rechts]) if (h.wert.startsWith("Z:")) {
      for (const z of h.text.match(/\d+(?:\u202f\d{3})*/g) ?? []) assert.ok(Number(z.replace(/\D/g, "")) <= 1300, h.text);
    }
  }
});
