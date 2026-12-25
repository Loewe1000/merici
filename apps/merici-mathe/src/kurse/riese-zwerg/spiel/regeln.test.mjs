// Tests zu „Riese, Zwerg, Riese“: Brüche, Läufe, jeder Garten ist schaffbar, ohne Rechnen klappt es meist nicht.
// npx tsx --test src/kurse/riese-zwerg/spiel/regeln.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { KAPITEL } from "./level.js";
import {
  alleGroessen,
  bogen,
  bruch,
  hindert,
  KINDER,
  laufe,
  lies,
  loesungen,
  messe,
  sackgassen,
  stellen,
  ueberEins,
  vergleiche,
  wert,
  wirke,
  wuerfleGarten,
} from "./regeln.js";
import { auchHtml, bogenHtml, grenzeHtml, grundHtml, meter, zahlHtml } from "./text.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall),
  ZUFALL = LEVEL.find((l) => l.zufall),
  mittel = (gaerten, kind, was = "in3") => gaerten.reduce((a, g) => a + messe(g, kind, 1500)[was], 0) / gaerten.length;

test("Zahlen lesen und Bögen anwenden, alles genau", () => {
  assert.deepEqual(lies("1 1/2"), [3, 2]);
  assert.deepEqual(lies("0.25"), [1, 4]);
  assert.deepEqual(lies("12"), [12, 1]);
  assert.deepEqual(wirke(lies("1.5"), ":0.1"), [15, 1]);
  assert.deepEqual(wirke(lies("15"), "*0.01"), [3, 20]);
  assert.deepEqual(wirke(lies("2"), ":1/4"), [8, 1]);
  assert.deepEqual(wirke(lies("4"), "*3/4"), [3, 1]);
  assert.equal(vergleiche(wirke(wirke(lies("0.3"), "*0.1"), ":0.1"), lies("0.3")), 0);
  assert.equal(stellen(bruch(3, 8)), 3);
  assert.equal(stellen(bruch(1, 3)), null);
  assert.ok(bogen(":0.4").waechst && !bogen("*0.4").waechst && bogen("*2.5").waechst);
});

test("Grenzen gelten einschließlich, die Kirsche nur genau", () => {
  assert.equal(hindert(["mauer", "5"], [5, 1]), null);
  assert.equal(hindert(["mauer", "5"], lies("4.99")), "klein");
  assert.equal(hindert(["loch", "0.2"], lies("0.2")), null);
  assert.equal(hindert(["loch", "0.2"], lies("0.21")), "gross");
  assert.equal(hindert(["teich", "0.25", "0.4"], lies("0.4")), null);
  assert.equal(hindert(["teich", "0.25", "0.4"], lies("0.2")), "klein");
  assert.equal(hindert(["teich", "0.25", "0.4"], lies("0.5")), "gross");
  assert.equal(hindert(["kirsche", "8"], lies("8")), null);
  assert.equal(hindert(["kirsche", "8"], lies("8.1")), "gross");
});

test("Läufe: Hindernis hält an, verpasste Kirsche nicht, zwei Wichtel müssen beide durch", () => {
  const g = {
    start: ["2"],
    stationen: [
      ["kirsche", "4"],
      ["loch", "1"],
    ],
    boegen: ["*3", ":6", "*2"],
  };
  const e = laufe(g, ["*3", ":6"]);
  assert.deepEqual([e.ziel, e.halt, e.verpasst, e.schritte.length], [false, null, 0, 2]);
  assert.equal(laufe(g, ["*2", "*3"]).halt, 1);
  assert.equal(laufe(g, ["*2", ":6"]).ziel, true);
  assert.equal(laufe(g, ["*2", null]).ziel, false);
  const z = laufe({ start: ["2", "1"], stationen: [["mauer", "4"]], boegen: ["*3"] }, ["*3"]);
  assert.deepEqual([z.halt, z.schritte[0].wer, z.schritte[0].grund], [0, 1, "klein"]);
});

test("jeder feste Garten ist schaffbar, ab Seerosen führt ein passender Anfang in die Sackgasse", () => {
  for (const l of FEST) {
    assert.equal(l.gaerten.length, 3, l.id);
    l.gaerten.forEach((g, i) => {
      const s = loesungen(g);
      assert.ok(s.length >= 1 && s.length <= 2, `${l.id} Garten ${i}: ${s.length}`);
      assert.ok(s.every((f) => laufe(g, f).ziel));
      if (!["riese-1", "riese-2"].includes(l.id)) assert.ok(sackgassen(g).length, `${l.id} Garten ${i} ohne Sackgasse`);
      assert.equal(new Set(g.boegen.map((b) => bogen(b).mal.join())).size, g.boegen.length, "gleich wirkende Bögen");
      for (const h of alleGroessen(g)) {
        if (l.bruch) assert.ok(h[1] <= 36, `${l.id}: ${h}`);
        else assert.ok(stellen(h) !== null && stellen(h) <= 5, `${l.id}: ${h}`);
      }
    });
  }
});

test("ab Level 2 hilft keine Faustregel: Zahlen über und unter 1 gemischt, oft beide nötig", () => {
  const spaeter = FEST.filter((l) => l.id !== "riese-1"),
    noetig = (g) => loesungen(g).every((f) => f.some(ueberEins));
  assert.ok(ueberEins(":4") && ueberEins("*5/2") && !ueberEins(":0.1") && !ueberEins("*3/4"));
  for (const l of spaeter) {
    for (const g of l.gaerten) {
      const n = g.boegen.filter(ueberEins).length;
      assert.ok(n >= 2 && n < g.boegen.length, `${l.id}: ${g.boegen}`);
    }
    assert.ok(l.gaerten.filter(noetig).length >= 2, l.id);
  }
  // Einstieg: In mindestens zwei Gärten geht es nicht ohne einen Bruch als Bogen
  const ersteBrueche = FEST[0].gaerten.filter((g) => loesungen(g).every((f) => f.some((b) => b.includes("/"))));
  assert.ok(ersteBrueche.length >= 2);
});

test("ohne Rechnen klappt es meist nicht, mit Rechnen meist", () => {
  const GRENZEN = { "riese-1": [0.9, 0.99], "riese-2": [0.45, 0.99], "riese-3": [0.4, 0.95] };
  FEST.forEach((l) => {
    const [ohne, mit] = GRENZEN[l.id] ?? [0.3, 0.7],
      misst = (kind) => mittel(l.gaerten, kind);
    assert.ok(misst("probiert") <= ohne, `${l.id} probiert ${misst("probiert")}`);
    assert.ok(misst("rechnet") >= mit, `${l.id} rechnet ${misst("rechnet")}`);
    // beide falschen Regeln bringen nicht mehr als Probieren
    if (l.id !== "riese-1")
      for (const kind of ["irrt", "umgekehrt"]) assert.ok(misst(kind) <= Math.min(0.4, misst("probiert") + 0.1), `${l.id} ${kind} ${misst(kind)}`);
  });
  // im ersten Level scheitert „Mal macht größer“ beim ersten Lauf und sieht dabei, warum
  assert.equal(mittel(FEST[0].gaerten, "irrt", "in1"), 0);
  assert.equal(Object.keys(KINDER).length, 5);
});

test("Zufallsgärten: schaffbar, lesbar, mit Sackgasse, dieselbe Saat gibt denselben Garten", () => {
  const gaerten = Array.from({ length: 120 }, (_, i) => wuerfleGarten(i * 7919 + 3, ZUFALL.erzeuge));
  for (const g of gaerten) {
    const l = loesungen(g);
    assert.ok(l.length >= 1 && l.length <= 3);
    assert.ok(sackgassen(g).length);
    assert.ok(g.boegen.filter(ueberEins).length >= 2);
    for (const [art, a] of g.stationen) if (art === "kirsche") assert.ok(a.replace(".", "").replace(/^0+|0+$/g, "").length <= 2, `Kirsche ${a}`);
    assert.ok(l.every((f) => laufe(g, f).schritte.every((x) => x.groessen.every((h) => stellen(h) <= 3 && wert(h) >= 0.02))));
  }
  assert.deepEqual(wuerfleGarten(99, ZUFALL.erzeuge), wuerfleGarten(99, ZUFALL.erzeuge));
  assert.ok(gaerten.some((g) => g.start.length === 2) && gaerten.some((g) => g.stationen.some((s) => s[0] === "kirsche")));
  for (const kind of ["probiert", "irrt", "umgekehrt"]) assert.ok(mittel(gaerten, kind) < 0.1, kind);
  assert.ok(mittel(gaerten, "rechnet") > 0.5);
});

test("Texte: Zahlen richtig gesetzt, keine Gedankenstriche und Sternchen, kurz", () => {
  assert.equal(zahlHtml([5, 2], false), "2,5");
  assert.match(zahlHtml([5, 2], true), /^2<span class="br"><span>1<\/span><span>2/);
  assert.match(bogenHtml(":0.01"), /:.*0,01/);
  assert.match(meter("0.25"), /0,25\u202fm/);
  assert.match(grenzeHtml(["teich", "0.25", "0.4"]), /0,25.*bis.*0,4/);
  assert.match(grundHtml(["loch", "0.2"], lies("0.6"), "gross", ""), /0,6.*nur bis.*0,2/);
  assert.match(grundHtml(["mauer", "0.5"], lies("0.4"), "klein", "kleine"), /Der kleine Wichtel.*Zaun/);
  assert.match(auchHtml(["teich", "0.08", "0.1"], lies("16"), "gross"), /Am Teich.*16.*zu groß/);
  for (const l of LEVEL) {
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp, l.neu ?? ""]) assert.doesNotMatch(t, /[—–*]| - /);
    assert.ok(l.text.length <= 112 && l.tipp.length <= 112, `${l.id}: ${l.text.length} ${l.tipp.length}`);
  }
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
});
