// Treibgut: Laufzeit wie die Kurs-Engine, Baum, Welt, freier Fluss mit Testbecken, Bibliothek und Spielstand. Aufträge: course-treibgut-auftraege.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { fromCode } from "../../src/course/code.ts";
import { runProgram, type Program, type Value } from "../../src/course/engine.ts";
import { fuehreProgramm } from "../../src/treibgut/laufzeit.ts";
import { ALLE_WELTBEFEHLE, ANFANG, ausbau, BAUM, bausteine, SCHIFFE, START_BAUSTEINE, schaltetFrei, verbindung } from "../../src/treibgut/baum.ts";
import { Betrieb, messe, pannenZahl, pruefungOffen, type Flotte, type Messung } from "../../src/treibgut/betrieb.ts";
import { fass, fassOrt, flossZiel, kanalNetz, kisteZahl, netzVon, neueWerft, REZEPTE, treibgutBei, zettelLang, zettelText } from "../../src/treibgut/welt.ts";
import { aendere, besteFassung, legeAn, MAX_FASSUNGEN, MAX_PROGRAMME, passtHinein, trageEin, type Programm } from "../../src/treibgut/programme.ts";
import { uebersetze } from "../../src/treibgut/sprachen.ts";
import { geschafft, neuerStand, pruefeStand } from "../../src/treibgut/stand.ts";
import { neueWimpel, WIMPEL } from "../../src/treibgut/wimpel.ts";
import { FREIE_AUFGABE } from "../../src/treibgut/aufgabe.ts";
import { lies } from "../../src/treibgut/muster.ts";
import { ALLES, FLOSS, LOESUNGEN, OBEN, WERKBANK } from "../../src/treibgut/loesungen.ts";
import { AUFTRAEGE } from "../../src/treibgut/auftraege.ts";

const mit = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, 0]));
const BIS_JOLLE = ["schienen", "kescher", "schleife", "zaehler", "auge", "weiche", "fernrohr", "merker", "befehle", "jolle"];
const NACH_JOLLE = [...BIS_JOLLE, "uhr", "haken", "steg2", "werkbank", "zettel", "saege", "floss"];
const JOLLE = lies(LOESUNGEN["jolle-1"]);
const FLOTTE: Flotte = { steg: lies(ALLES(true)), steg2: lies(OBEN), werkbank: lies(WERKBANK), floss: lies(FLOSS) };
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
  const w = neueWerft(mit(...BIS_JOLLE));
  const b = new Betrieb(w);
  b.starte("steg", lies("while True:\n    x = 1"));
  b.takt();
  assert.equal(b.motoren.steg!.stand, "fehler");
  assert.match(b.motoren.steg!.fehler!.text, /keine Zeit/);
  b.starte("steg", JOLLE);
  for (let i = 0; i < 5000; i++) b.takt();
  assert.equal(b.motoren.steg!.stand, "laeuft");
  w.bahn.steg = 0;
  b.starte("steg", JOLLE);
  assert.equal(w.bahn.steg, 2, "jeder Start beginnt in der Mitte");
  assert.ok(w.lager.holz >= 500);
  assert.ok(w.weg.length < 80, "gefangene Stücke werden vergessen");
});

test("Baum: Vorgänger, Texte und Bausteine stimmen", () => {
  const ids = new Set(BAUM.map((a) => a.id));
  const schon = new Set<string>();
  for (const a of BAUM) {
    for (const v of a.von) assert.ok(ids.has(v) && BAUM.findIndex((x) => x.id === v) < BAUM.indexOf(a), `${a.id} nach ${v}`);
    for (const text of [a.kurz, a.idee, a.name]) assert.doesNotMatch(text, / – |—|"\w+ \w+"/, a.id);
    if (a.beispiel) lies(a.beispiel);
    a.bausteine.forEach((b) => schon.add(b));
  }
  assert.ok(ALLE_WELTBEFEHLE.every((b) => schon.has(b) || (START_BAUSTEINE as readonly string[]).includes(b)), "jeder Befehl wird irgendwo freigeschaltet");
  // Bis zum ersten Schiff ein gerader Weg ohne Preise: Man kommt nur mit den Aufträgen weiter, nie durch Warten.
  const weg = BAUM.slice(0, BIS_JOLLE.length);
  assert.deepEqual(weg.map((a) => a.id), BIS_JOLLE);
  weg.forEach((a, i) => assert.deepEqual([a.von, a.preis], [i ? [BIS_JOLLE[i - 1]] : [], {}], a.id));
  assert.equal(schaltetFrei("scoop")!.id, "kescher");
  assert.deepEqual(bausteine({}, "steg"), [...START_BAUSTEINE]);
  assert.ok(!bausteine(mit(...NACH_JOLLE), "werkbank").includes("grasp"));
});

test("Fluss: Es treibt so wenig, dass man entscheiden kann, und jedes Stück liegt lange genug im Blick", () => {
  const w = neueWerft(mit(...BIS_JOLLE));
  const zahl: Record<string, number> = {};
  for (let a = 200; a < 700; a++) for (let b = 0; b < 5; b++) { const t = treibgutBei(w, b, a, 0); if (t) zahl[t.ding] = (zahl[t.ding] ?? 0) + 1; }
  const jeTakt = Object.values(zahl).reduce((x, y) => x + y, 0) / 500;
  assert.ok(jeTakt > 0.4 && jeTakt < 1, `Stücke je Takt auf allen Bahnen: ${jeTakt}`);
  assert.ok(zahl.Holz > zahl.Flasche && zahl.Flasche > 0);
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
    assert.ok(z >= 1 && z <= (k % 2 ? 1023 : 63));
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

test("Freier Fluss: Kluge Programme holen mehr, Geduld allein reicht nicht", () => {
  const ab = mit(...BIS_JOLLE);
  const stur = probe("nur Zange", { steg: lies("while True:\n    greife()") }, ab);
  const mitte = probe("nur Mitte", { steg: lies("while True:\n    if ist_da(\"Holz\"):\n        greife()\n    else:\n        if ist_da(\"Flasche\"):\n            fische()\n        else:\n            warte(1)") }, ab);
  const klug = probe("mit Fernrohr", { steg: JOLLE }, ab);
  assert.ok(mitte.gut.holz > stur.gut.holz && klug.gut.holz + klug.gut.flasche > mitte.gut.holz + mitte.gut.flasche);
  assert.equal(pannenZahl(klug.pannen), 0);
  const alles = probe("Fässer dazu", { steg: lies(ALLES(false)) }, mit(...BIS_JOLLE, "uhr", "haken"));
  assert.ok(alles.gut.fass >= 5);
});

test("Kutter und Dreimaster: die ganze Flotte besteht, ein Greifer allein nicht", () => {
  const kutter = probe("Flotte Kutter", FLOTTE, mit(...NACH_JOLLE));
  assert.deepEqual(pruefungOffen(ausbau("kutter")!.pruefung!, kutter), []);
  const drei = probe("Flotte Dreimaster", FLOTTE, mit(...NACH_JOLLE, "doppel", "tresor", "seekarte", "kutter"));
  assert.deepEqual(pruefungOffen(ausbau("dreimaster")!.pruefung!, drei), []);
  assert.ok(pruefungOffen(ausbau("kutter")!.pruefung!, messe({ steg: FLOTTE.steg }, mit(...NACH_JOLLE))).length > 0);
  // Jeder Ausbau zählt: Alles, was es nach der Jolle gibt, führt zum Dreimaster, nur das schnelle Tempo ist Zugabe.
  const noetig = (id: string): string[] => [id, ...ausbau(id)!.von.filter((v) => v !== "start").flatMap(noetig)];
  assert.deepEqual(BAUM.map((x) => x.id).filter((id) => !noetig("dreimaster").includes(id)), ["zeitraffer"]);
  const ohne = (weg: string) => mit(...[...NACH_JOLLE, "doppel", "tresor", "seekarte", "kutter"].filter((x) => x !== weg));
  for (const weg of ["doppel", "tresor"]) assert.ok(pruefungOffen(ausbau("dreimaster")!.pruefung!, probe(`ohne ${weg}`, FLOTTE, ohne(weg))).length > 0, weg);
  assert.equal(SCHIFFE.length, 3);
});

test("Preise nach der Jolle: Mit den Programmen der Aufträge ist jeder Ausbau in kurzer Zeit bezahlt", () => {
  const w = neueWerft(mit(...BIS_JOLLE));
  const flotte = (): Flotte => ({
    steg: w.ab.haken !== undefined ? lies(ALLES(w.ab.werkbank !== undefined)) : JOLLE,
    ...(w.ab.steg2 !== undefined ? { steg2: FLOTTE.steg2 } : {}), ...(w.ab.werkbank !== undefined ? { werkbank: FLOTTE.werkbank } : {}), ...(w.ab.floss !== undefined ? { floss: FLOTTE.floss } : {}),
  });
  const dauer: string[] = [];
  for (const id of ["uhr", "haken", "werkbank", "steg2", "zettel", "saege", "floss", "doppel", "tresor", "seekarte", "kutter", "dreimaster"]) {
    const a = ausbau(id)!;
    const b = new Betrieb(w);
    for (const [r, prog] of Object.entries(flotte())) b.starte(r as never, prog as Program);
    const start = w.uhr;
    while (!Object.entries(a.preis).every(([g, n]) => w.lager[g as never] >= n!)) {
      b.takt();
      // Die Werkbank frisst Holz: Sind genug Teile da, macht sie Pause.
      if (w.lager.baugruppe >= (a.preis.baugruppe ?? 0) && w.lager.messing >= (a.preis.messing ?? 0) && w.lager.plan >= (a.preis.plan ?? 0)) b.halte("werkbank");
      if (w.uhr - start > 1500) assert.fail(`${id} ist nicht zu bezahlen: ${JSON.stringify(w.lager)}`);
    }
    for (const [g, n] of Object.entries(a.preis)) (w.lager as Record<string, number>)[g] -= n!;
    w.ab[id] = w.uhr;
    dauer.push(`${id} ${w.uhr - start}`);
  }
  console.log("Takte je Ausbau:", dauer.join(", "));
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
  BIS_JOLLE.forEach((id, i) => { s.werft.ab[id] = i; });
  s.programme = legeAn([], { art: "greifer", sprache: "python", code: LOESUNGEN["jolle-1"] }, 5)!.liste;
  s.zuteilung.steg = "p1";
  Object.assign(s, { geschafft: ["start-1", "start-2"], loesung: { "start-1": "p1" }, auftrag: "schienen-1", frei: true });
  const b = new Betrieb(s.werft);
  b.starte("steg", JOLLE);
  for (let i = 0; i < 100; i++) b.takt();
  const zurueck = pruefeStand(JSON.parse(JSON.stringify(s)))!;
  assert.deepEqual(zurueck, JSON.parse(JSON.stringify(s)));
  assert.ok(geschafft(zurueck));
  assert.equal(pruefeStand({ v: 3 }), null);
  const krumm = pruefeStand({ v: 2, werft: { uhr: -5, ab: { dreimaster: 3, schienen: 1, quatsch: 2 }, lager: { holz: "viel", fass: 1e99 }, weg: ["<b>"] }, programme: [{ id: "x" }, 7], zuteilung: { steg: "p9" }, geschafft: ["x", 3, "start-1"], auftrag: "floss-1", loesung: { "start-1": "p9" }, frei: true })!;
  assert.deepEqual([krumm.werft.ab, krumm.werft.lager.holz, krumm.werft.lager.fass, krumm.programme, krumm.zuteilung], [{ schienen: 1 }, 0, 0, [], {}]);
  assert.deepEqual([krumm.geschafft, krumm.auftrag, krumm.loesung, krumm.frei], [["start-1"], "start-2", {}, false], "ein gesperrter Auftrag springt zum nächsten offenen");
  assert.ok(!geschafft(krumm));
});

test("Alter Spielstand: Der Baum beginnt neu, die Programme bleiben und laufen weiter", () => {
  const alt = { v: 1, werft: { uhr: 900, ab: { schleife: 1, kescher: 2 }, lager: { holz: 50 } }, programme: [{ id: "p1", name: "Meins", art: "greifer", sprache: "python", code: "while True:\n    kescher()\n    warte()", logbuch: [], notiz: "", geaendert: 3 }], zuteilung: { steg: "p1" } };
  const neu = pruefeStand(alt)!;
  assert.deepEqual([neu.v, neu.werft.ab, neu.werft.lager.holz, neu.auftrag], [2, {}, 0, AUFTRAEGE[0].id]);
  assert.equal(neu.programme[0].code, "while True:\n    fische()\n    warte(1)");
  assert.doesNotThrow(() => lies(neu.programme[0].code));
});

test("Wimpel: jeder ist erreichbar, ein einziger Griff holt keinen", () => {
  const s = neuerStand();
  s.programme = Array.from({ length: 8 }).reduce<Programm[]>((l) => legeAn(l, { art: "greifer", sprache: "blocks" }, 1)!.liste, []);
  const geholt = new Set<string>();
  const kurz = lies("while True:\n    if ist_da(\"Holz\"):\n        greife()\n    else:\n        if ist_da(\"Flasche\"):\n            fische()\n        else:\n            warte(1)");
  for (const [f, ab] of [[FLOTTE, mit(...NACH_JOLLE, "tresor", "seekarte")], [FLOTTE, mit(...NACH_JOLLE, "doppel", "tresor", "seekarte", "kutter")], [{ steg: JOLLE }, mit(...BIS_JOLLE)], [{ steg: kurz }, mit(...BIS_JOLLE)], [{ steg: lies(ALLES(false)) }, mit(...BIS_JOLLE, "uhr", "haken")]] as [Flotte, Record<string, number>][])
    for (const id of neueWimpel(s, f, messe(f, ab))) geholt.add(id);
  assert.deepEqual(WIMPEL.filter((w) => !geholt.has(w.id)).map((w) => w.id), []);
  assert.deepEqual(neueWimpel(neuerStand(), { steg: lies("greife()") }, messe({ steg: lies("greife()") }, {})), []);
});

test("Ausbaubaum: keine Verbindung läuft durch einen fremden Ausbau oder dessen Namen", () => {
  assert.equal(new Set([ANFANG, ...BAUM].map((a) => a.ort.join())).size, BAUM.length + 1, "zwei Ausbauten am selben Platz");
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

test("JavaScript: Das Logbuch zählt die Übersetzung nicht als neue Fassung", () => {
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
