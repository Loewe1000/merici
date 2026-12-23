// Treibgut: Laufzeit wie die Kurs-Engine, Musterprogramme je Ausbau, Abkürzungen, Testbecken und Prüfungen.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fromCode, toCode } from "../../src/course/code.ts";
import { runProgram, type Program, type Value } from "../../src/course/engine.ts";
import { fuehreProgramm } from "../../src/treibgut/laufzeit.ts";
import { ausbau, BAUM, bausteine, SCHIFFE, schaltetFrei, verbindung } from "../../src/treibgut/baum.ts";
import { Betrieb, messe, pannenZahl, pruefungOffen, type Flotte, type Messung } from "../../src/treibgut/betrieb.ts";
import { fass, fassOrt, flossZiel, kanalNetz, kisteZahl, netzVon, neueWerft, REZEPTE, treibgutBei, zettelLang, zettelText } from "../../src/treibgut/welt.ts";
import { aendere, besteFassung, legeAn, MAX_FASSUNGEN, MAX_PROGRAMME, passtHinein, trageEin, type Programm } from "../../src/treibgut/programme.ts";
import { gleichesProgramm, uebersetze } from "../../src/treibgut/sprachen.ts";
import { geschafft, neuerStand, pruefeStand } from "../../src/treibgut/stand.ts";
import { neueWimpel, WIMPEL } from "../../src/treibgut/wimpel.ts";
import { FREIE_AUFGABE, spielAufgabe } from "../../src/treibgut/aufgabe.ts";
import { lies, MUSTER, type MusterName } from "../../src/treibgut/muster.ts";

const mit = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, 0]));
const BIS_JOLLE = ["schleife", "kescher", "schienen", "fernrohr", "haken"];
const NACH_JOLLE = [...BIS_JOLLE, "jolle", "steg2", "werkbank", "zettel", "saege", "floss"];
const p = (name: MusterName) => lies(MUSTER[name].code);
const zeige = (name: string, m: Messung) =>
  console.log(name.padEnd(26), Object.entries(m.gut).filter(([, n]) => n).map(([g, n]) => `${g} ${n}`).join("  "), "| Pannen", pannenZahl(m.pannen), JSON.stringify(m.fehler) === "{}" ? "" : JSON.stringify(m.fehler));
const probe = (name: string, flotte: Flotte, ab: Record<string, number>) => { const m = messe(flotte, ab); zeige(name, m); assert.deepEqual(m.fehler, {}, name); return m; };

test("Laufzeit rechnet wie die Kurs-Engine", () => {
  const programme = [
    "x = 3\nfor i in range(1, 6, 2):\n    x += i\nausgeben(x)",
    "def f(n):\n    if n < 2:\n        return 1\n    return n * f(n - 1)\nausgeben(f(6))\nausgeben(-7 % 3)",
    "l = [1, 2]\nl.append(5)\nl[0] = 9\nm = l\nm[1] = 0\nausgeben(l)\nausgeben(m)\nausgeben(laenge_von(l))",
    "def g(a):\n    a[0] = 7\n    ausgeben(a)\nl = [1]\ng(l)\nausgeben(l)",
    "i = 0\nwhile not i == 4:\n    i += 1\n    if i % 2 == 0 and i > 2:\n        ausgeben(i)\n    else:\n        ausgeben(\"n\")",
    "t = \"3H2N\"\nausgeben(teiltext(t, 0, 1))\nausgeben(zahl_aus_text(teiltext(t, 2, 3)) * 2)\nausgeben(\"a\" + \"b\" == \"ab\")",
    "x = 1\ndef h():\n    x = 5\n    return x\nausgeben(h() + x)",
  ];
  for (const code of programme) {
    const program = fromCode(code, "python", FREIE_AUFGABE);
    const engine = runProgram(FREIE_AUFGABE, program).output;
    assert.ok(engine?.length, code);
    const meine: Value[] = [];
    const g = fuehreProgramm(program, { frage: () => 0, sofort: () => false, ausgabe: (w) => meine.push(w) });
    while (!g.next().done);
    assert.deepEqual(meine, engine, code);
  }
});

test("Endlosschleife ohne Zeit wird angehalten, mit Zeit läuft sie weiter", () => {
  const w = neueWerft(mit("schleife"));
  const b = new Betrieb(w);
  b.starte("steg", lies("while True:\n    x = 1"));
  b.takt();
  assert.equal(b.motoren.steg!.stand, "fehler");
  assert.match(b.motoren.steg!.fehler!.text, /keine Zeit/);
  b.starte("steg", p("holz"));
  for (let i = 0; i < 5000; i++) b.takt();
  assert.equal(b.motoren.steg!.stand, "laeuft");
  assert.ok(w.lager.holz >= 4999);
  assert.ok(w.weg.length < 80, "gefangene Stücke werden vergessen");
});

test("Baum: Vorgänger, Texte und Bausteine stimmen", () => {
  const ids = new Set(BAUM.map((a) => a.id));
  for (const a of BAUM) {
    for (const v of a.von) assert.ok(ids.has(v) && BAUM.findIndex((x) => x.id === v) < BAUM.indexOf(a), `${a.id} nach ${v}`);
    for (const text of [a.kurz, a.auftrag, ...a.tipps, a.idee, a.name]) assert.doesNotMatch(text, / – |—|"\w+ \w+"/, a.id);
    if (a.beispiel) lies(a.beispiel);
    if (a.bausteine.length) assert.equal(a.tipps.length, 3, `${a.id}: drei Tipps`);
  }
  assert.equal(schaltetFrei("scoop")!.id, "kescher");
  assert.ok(!bausteine(mit("schleife"), "steg", true).includes("for") && bausteine(mit("schleife"), "steg").includes("for"));
  assert.ok(!bausteine(mit(...NACH_JOLLE), "werkbank").includes("grasp"));
});

test("Fluss: Flaschen kommen vor der Flut zu glatten Takten (Mitte 100, 105, 110)", () => {
  const w = neueWerft(mit("schleife", "kescher", "schienen"));
  const flaschen = (bahn: number) => Array.from({ length: 21 }, (_, i) => 100 + i).filter((a) => treibgutBei(w, bahn, a, 0)?.ding === "Flasche");
  assert.deepEqual(flaschen(2), [100, 105, 110, 115, 120]);
  assert.deepEqual([flaschen(0), flaschen(4)], [[104, 112, 120], [100, 108, 116]]);
});

test("Fluss: Fässer bleiben auf den Bahnen, Zettel und Schlösser sind lösbar", () => {
  for (let k = 0; k < 300; k++) {
    let vorher: number | null = null;
    for (let s = 0; s <= 11; s++) {
      const { bahn } = fassOrt(fass(k), s);
      assert.ok(bahn >= 0 && bahn < 5 && (vorher === null || Math.abs(bahn - vorher) === 1));
      vorher = bahn;
    }
    assert.match(zettelText(k), /^([1-9][HNSBR]){2,5}$/);
    assert.doesNotMatch(zettelText(k), /([HNSBR])\d\1/);
    const z = kisteZahl({ ab: mit("tresor") }, k);
    assert.ok(z >= 1 && z <= (k % 2 ? 1000 : 100));
  }
  assert.equal(zettelLang("3H2N"), "HHHNN");
  const rohstoff = (t: string): string[] => (REZEPTE[t] ? REZEPTE[t].flatMap(rohstoff) : [t]);
  for (const t of Object.keys(REZEPTE)) assert.ok(rohstoff(t).every((r) => r === "Holz" || r === "Messing"), t);
});

test("Kanäle: jede Karte hängt zusammen, das Ziel ist nie der eigene Platz", () => {
  for (const gross of [false, true])
    for (let nr = 0; nr < 80; nr++) {
      const { nachbarn } = kanalNetz(gross, nr);
      const da = new Set([0]);
      for (const x of da) for (const y of nachbarn[x]) da.add(y);
      assert.equal(da.size, nachbarn.length);
    }
  const w = neueWerft(mit("floss"));
  for (let k = 0; k < 50; k++) for (let f = 0; f < 4; f++) for (let o = 0; o < netzVon(w).nachbarn.length; o++) {
    w.floss = { ort: o, karte: k, fund: f };
    assert.notEqual(flossZiel(w), o);
  }
});

test("Musterprogramme: jeder Ausbau lohnt sich", () => {
  const holz = probe("nur Holz", { steg: p("holz") }, mit("schleife"));
  assert.equal(holz.gut.holz, 100);
  const alt = probe("nur Holz mit Flaschen", { steg: p("holz") }, mit("schleife", "kescher"));
  assert.ok(alt.gut.holz < 60 && alt.gut.flasche === 0, "das alte Programm bricht ein");
  const takt = probe("Uhr", { steg: p("uhr") }, mit("schleife", "kescher"));
  assert.ok(takt.gut.flasche >= 19 && pannenZahl(takt.pannen) === 0);
  const fern = probe("Fernrohr", { steg: p("fernrohr") }, mit("schleife", "kescher", "schienen", "fernrohr"));
  assert.ok(fern.gut.flasche > takt.gut.flasche);
  const jagd = probe("Fass hinterher", { steg: p("hinterher") }, mit(...BIS_JOLLE));
  const treff = probe("Fass Treffpunkt", { steg: p("meister") }, mit(...BIS_JOLLE));
  assert.ok(jagd.gut.fass <= 1 && treff.gut.fass >= 5);
});

test("Die Jolle braucht ein Programm für alles", () => {
  const ab = mit(...BIS_JOLLE);
  const soll = ausbau("jolle")!.pruefung!;
  assert.deepEqual(pruefungOffen(soll, messe({ steg: p("meister") }, ab)), []);
  for (const name of ["holz", "uhr", "fernrohr", "hinterher"] as const) assert.ok(pruefungOffen(soll, messe({ steg: p(name) }, ab)).length > 0, name);
});

test("Nach der Flut hilft die Uhr nicht mehr", () => {
  const ab = mit(...BIS_JOLLE, "jolle");
  const uhr = probe("Uhr nach der Flut", { steg: p("uhr") }, ab);
  const meister = probe("Meister nach der Flut", { steg: p("meister") }, ab);
  assert.ok(pannenZahl(uhr.pannen) > 15 && meister.gut.flasche > uhr.gut.flasche * 2);
});

test("Werkbank: Halbieren öffnet Kisten, Durchzählen nicht", () => {
  const ab = mit(...BIS_JOLLE, "jolle", "werkbank");
  const gut = probe("Halbieren", { steg: p("kisten"), werkbank: p("halbieren") }, ab);
  const zaehlen = probe("Durchzählen", { steg: p("kisten"), werkbank: p("zaehlen") }, ab);
  assert.ok(gut.gut.messing >= 6 && zaehlen.gut.messing <= 2);
  const gross = probe("Halbieren groß", { steg: p("kisten"), werkbank: p("halbieren") }, { ...ab, tresor: 0 });
  assert.ok(gross.gut.messing > gut.gut.messing * 1.4);
});

test("Flaschenpost, Werkstatt und Floß", () => {
  const ab = mit(...NACH_JOLLE);
  const post = probe("Zettel", { steg: p("kisten"), werkbank: p("vorleser") }, ab);
  assert.ok(post.gut.plan >= 5 && post.pannen.falsch === 0);
  const bau = probe("Werkstatt", { steg: p("kisten"), werkbank: p("baumeister") }, ab);
  assert.ok(bau.gut.baugruppe >= 2 && bau.pannen.fehlt === 0);
  const irr = probe("Floß irgendwie", { floss: p("herumfahren") }, ab);
  const kurz = probe("Floß kürzester Weg", { floss: p("kuerzester") }, ab);
  assert.ok(kurz.gut.bernstein > irr.gut.bernstein * 1.5 && irr.gut.bernstein > 0);
  const gross = probe("Floß große Karte", { floss: p("kuerzester") }, { ...ab, seekarte: 0 });
  assert.ok(gross.gut.bernstein > kurz.gut.bernstein);
});

test("Kutter und Dreimaster: die Musterflotte besteht, ein Roboter allein nicht", () => {
  const flotte: Flotte = { steg: p("kisten"), steg2: p("oben"), werkbank: p("allesWerkbank"), floss: p("kuerzester") };
  const kutter = probe("Flotte Kutter", flotte, { ...mit(...NACH_JOLLE), doppel: 0 });
  assert.deepEqual(pruefungOffen(ausbau("kutter")!.pruefung!, kutter), []);
  const drei = probe("Flotte Dreimaster", flotte, { ...mit(...NACH_JOLLE), doppel: 0, tresor: 0, seekarte: 0, kutter: 0 });
  assert.deepEqual(pruefungOffen(ausbau("dreimaster")!.pruefung!, drei), []);
  const ohne = messe({ steg: p("kisten"), werkbank: p("halbieren") }, { ...mit(...NACH_JOLLE), doppel: 0 });
  assert.ok(pruefungOffen(ausbau("kutter")!.pruefung!, ohne).length > 0);
  assert.equal(SCHIFFE.length, 3);
});

test("Ganzes Spiel: mit den Musterprogrammen bis zum Dreimaster", () => {
  const w = neueWerft();
  const kaufe = (id: string, flotte: Flotte) => {
    const a = ausbau(id)!;
    const b = new Betrieb(w);
    for (const [r, prog] of Object.entries(flotte)) b.starte(r as never, prog as Program);
    const start = w.uhr;
    while (!Object.entries(a.preis).every(([g, n]) => w.lager[g as never] >= n!)) {
      b.takt();
      if (w.uhr - start > 20000) assert.fail(`${id} ist nicht zu bezahlen: ${JSON.stringify(w.lager)}`);
    }
    for (const [g, n] of Object.entries(a.preis)) (w.lager as Record<string, number>)[g] -= n!;
    w.ab[id] = w.uhr;
    return `${id} ${w.uhr - start}`;
  };
  const plan: [string, Flotte][] = [
    ["schleife", { steg: lies("greife()\n".repeat(6)) }], ["kescher", { steg: p("holz") }], ["schienen", { steg: p("uhr") }], ["fernrohr", { steg: p("uhr") }],
    ["haken", { steg: p("fernrohr") }], ["doppel", { steg: p("meister") }], ["jolle", { steg: p("meister") }], ["werkbank", { steg: p("meister") }],
    ["zettel", { steg: p("kisten"), werkbank: p("halbieren") }], ["steg2", { steg: p("kisten"), werkbank: p("halbieren") }],
    ["saege", { steg: p("kisten"), steg2: p("oben"), werkbank: p("vorleser") }], ["floss", { steg: p("kisten"), steg2: p("oben"), werkbank: p("allesWerkbank") }],
    ["tresor", { steg: p("kisten"), steg2: p("oben"), werkbank: p("allesWerkbank"), floss: p("kuerzester") }],
    ["seekarte", { steg: p("kisten"), steg2: p("oben"), werkbank: p("allesWerkbank"), floss: p("kuerzester") }],
    ["kutter", { steg: p("kisten"), steg2: p("oben"), werkbank: p("allesWerkbank"), floss: p("kuerzester") }],
    ["dreimaster", { steg: p("kisten"), steg2: p("oben"), werkbank: p("allesWerkbank"), floss: p("kuerzester") }],
  ];
  console.log("Takte je Ausbau:", plan.map(([id, f]) => kaufe(id, f)).join(", "), "| gesamt", w.uhr);
});

test("Bibliothek: Namen, Logbuch, Papierkorb und Größengrenze", () => {
  let liste: Programm[] = [];
  for (let i = 0; i < 3; i++) liste = legeAn(liste, { art: "greifer", sprache: "blocks" }, i)!.liste;
  assert.deepEqual(liste.map((x) => x.name), ["Greifer 3", "Greifer 2", "Greifer 1"]);
  let eins = liste[0];
  for (let i = 0; i < 40; i++) eins = trageEin({ ...eins, code: `greife()\n#${i}` }, i, { holz: i === 3 ? 999 : i });
  assert.equal(eins.logbuch.length, MAX_FASSUNGEN);
  assert.equal(besteFassung(eins)!.nr, 4, "die beste Fassung bleibt");
  const gleich = trageEin(eins, 99, { holz: 5 });
  assert.equal(gleich.logbuch.length, eins.logbuch.length, "gleicher Code, keine neue Fassung");
  liste = aendere(liste, "p1", { weg: 5 });
  while (liste.length < MAX_PROGRAMME) liste = legeAn(liste, { art: "floss", sprache: "python" }, 9)!.liste;
  const voll = legeAn(liste, { art: "floss", sprache: "python" }, 9)!;
  assert.ok(!voll.liste.some((x) => x.id === "p1"), "der Papierkorb macht Platz");
  assert.equal(legeAn(voll.liste, { art: "floss", sprache: "python" }, 9), null);
  const gross = Array.from({ length: 10 }, (_, k) => { let x: Programm = { ...liste[0], id: `p${k + 1}`, logbuch: [] }; for (let i = 0; i < 20; i++) x = trageEin({ ...x, code: "x".repeat(9000) + i }, i); return x; });
  const klein = passtHinein(gross);
  assert.ok(JSON.stringify(klein).length <= 400_000 && klein.every((x) => x.logbuch.length >= 1));
});

test("Spielstand: Rundreise und Schutz vor Unsinn", () => {
  const s = neuerStand();
  Object.assign(s.werft.ab, { schleife: 6, kescher: 30 });
  s.programme = legeAn([], { art: "greifer", sprache: "python", code: MUSTER.uhr.code }, 5)!.liste;
  s.zuteilung.steg = "p1";
  const b = new Betrieb(s.werft);
  b.starte("steg", p("uhr"));
  for (let i = 0; i < 100; i++) b.takt();
  const zurueck = pruefeStand(JSON.parse(JSON.stringify(s)))!;
  assert.deepEqual(zurueck, JSON.parse(JSON.stringify(s)));
  assert.equal(pruefeStand({ v: 2 }), null);
  const krumm = pruefeStand({ v: 1, werft: { uhr: -5, ab: { dreimaster: 3, schleife: 1, quatsch: 2 }, lager: { holz: "viel", fass: 1e99 }, weg: ["<b>"] }, programme: [{ id: "x" }, 7], zuteilung: { steg: "p9" } })!;
  assert.deepEqual([krumm.werft.ab, krumm.werft.lager.holz, krumm.werft.lager.fass, krumm.programme, krumm.zuteilung], [{ schleife: 1 }, 0, 0, [], {}]);
  assert.ok(!geschafft(krumm));
});

test("Wimpel: jeder ist mit einem Musterprogramm erreichbar, das Startprogramm holt höchstens einen", () => {
  const s = neuerStand();
  s.programme = Array.from({ length: 8 }).reduce<Programm[]>((l) => legeAn(l, { art: "greifer", sprache: "blocks" }, 1)!.liste, []);
  const alle = { ...mit(...NACH_JOLLE), doppel: 0, tresor: 0, seekarte: 0 };
  const flotte: Flotte = { steg: p("kisten"), steg2: p("oben"), werkbank: p("allesWerkbank"), floss: p("kuerzester") };
  const geholt = new Set<string>();
  for (const [f, ab] of [[flotte, alle], [{ steg: p("uhr") }, mit("schleife", "kescher")], [{ steg: p("meister") }, mit(...BIS_JOLLE)]] as [Flotte, Record<string, number>][])
    for (const id of neueWimpel(s, f, messe(f, ab))) geholt.add(id);
  assert.deepEqual(WIMPEL.filter((w) => !geholt.has(w.id)).map((w) => w.id), []);
  assert.deepEqual(neueWimpel(neuerStand(), { steg: lies("greife()") }, messe({ steg: lies("greife()") }, {})), []);
});

test("Editor-Aufgabe: Rundreise Python, Blöcke, Python für alle Muster", () => {
  for (const [name, m] of Object.entries(MUSTER)) {
    const task = spielAufgabe(m.roboter, mit(...BAUM.map((a) => a.id)));
    const eins = fromCode(m.code, "python", task);
    assert.equal(toCode(fromCode(toCode(eins, "python"), "python", task), "python"), toCode(eins, "python"), name);
  }
});

test("Ausbaubaum: keine Verbindung läuft durch einen fremden Ausbau oder dessen Namen", () => {
  assert.equal(new Set(BAUM.map((a) => a.ort.join())).size, BAUM.length, "zwei Ausbauten am selben Platz");
  for (const nach of BAUM) for (const v of nach.von) {
    const von = BAUM.find((a) => a.id === v)!;
    const ecken = verbindung(von, nach);
    for (let i = 1; i < ecken.length; i++) {
      const [[x1, y1], [x2, y2]] = [ecken[i - 1], ecken[i]];
      for (const a of BAUM) {
        if (a === von || a === nach) continue;
        const [x, y] = a.ort;
        const trifft = y1 === y2 ? y === y1 && x >= Math.min(x1, x2) && x <= Math.max(x1, x2) : x === x1 && y >= Math.min(y1, y2) - 0.5 && y <= Math.max(y1, y2);
        assert.ok(!trifft, `${v} → ${nach.id} läuft durch ${a.id}`);
      }
    }
  }
});

test("JavaScript: jedes Musterprogramm überlebt den Weg hin und zurück, und das Logbuch zählt die Übersetzung nicht als neue Fassung", () => {
  for (const [name, m] of Object.entries(MUSTER)) {
    const python = toCode(lies(m.code), "python");
    const js = uebersetze(python, "python", "javascript");
    assert.notEqual(js, python, name);
    assert.equal(uebersetze(js, "javascript", "python"), python, name);
    assert.ok(gleichesProgramm(js, "javascript", python, "python"), name);
  }
  for (const a of BAUM) if (a.beispiel) assert.ok(uebersetze(a.beispiel, "python", "javascript").trim(), a.id);
  let p = trageEin(legeAn([], { art: "greifer", sprache: "python", code: "while True:\n    greife()\n" }, 1)!.programm, 1, { holz: 80 });
  p = trageEin({ ...p, sprache: "javascript", code: uebersetze(p.code, "python", "javascript") }, 2, { holz: 80 });
  assert.equal(p.logbuch.length, 1);
  assert.equal(p.logbuch[0].js, true);
  p = trageEin({ ...p, code: "greife();\n" }, 3, { holz: 1 });
  assert.equal(p.logbuch.length, 2);
  const s = neuerStand();
  s.programme = [{ ...p, zweit: { sprache: "python", code: "# mein Kommentar\ngreife()\n" } }];
  assert.deepEqual(pruefeStand(JSON.parse(JSON.stringify(s)))!.programme, s.programme);
});
