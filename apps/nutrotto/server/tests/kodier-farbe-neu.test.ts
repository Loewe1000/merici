// Farbkodierung Welle 2: rg1-lampen-labor (E, Gerät Lampen) und rg3-grautreppe (Z) – npx tsx --test server/tests/kodier-farbe-neu.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { KATALOG, eintraegeFuer } from "../../src/content/kodier/katalog.ts";
import type { AufgabeE, AufgabeZ } from "../../src/content/kodier/aufgaben.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { falscheAntwort, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { antwortText, fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { lampenName } from "../../src/content/kodier/lampenHilfe.ts";

const SEEDS = Array.from({ length: 120 }, (_, i) => i * 7 + 1);
const labor = KATALOG.find((e) => e.id === "rg1-lampen-labor")!;
const treppe = KATALOG.find((e) => e.id === "rg3-grautreppe")!;
const keinGedankenstrich = (a: { auftrag: string; tipps: readonly string[]; erklaerung: string }) =>
  assert.ok(!/[—–]/.test([a.auftrag, ...a.tipps, a.erklaerung].join(" ")), "keine Gedankenstriche");
const ohneUndefined = (a: object) => {
  for (const [k, v] of Object.entries(a)) assert.notEqual(v, undefined, k);
};

test("Einträge: Lampen-Labor (RG1, E) vor allen RG1-Übungen, Grautreppe (RG3, Z) vor allen RG3-Übungen", () => {
  assert.equal(labor.format, "E");
  assert.equal(labor.kompetenz, "RG1");
  assert.equal(treppe.format, "Z");
  assert.equal(treppe.kompetenz, "RG3");
  assert.equal(eintraegeFuer("Farbmischer", "RG1")[0].id, "rg1-lampen-labor");
  assert.ok(eintraegeFuer("Farbmischer", "RG3").slice(0, 2).some((e) => e.id === "rg3-grautreppe"));
});

test("Lampen-Labor: alle acht Ziele, Start nie schon die Lösung, Lösung richtig, Daten ohne undefined", () => {
  const namen = new Set<string>();
  for (const seed of SEEDS) {
    const a = labor.generator(seed) as AufgabeE;
    assert.equal(a.geraet, "lampen");
    ohneUndefined(a);
    keinGedankenstrich(a);
    assert.equal(new Set(a.tipps).size, 3);
    assert.ok(a.zielRgb!.every((w) => w === 0 || w === 255));
    assert.equal(a.start!.length, 3);
    assert.ok(a.start!.every((x) => x === 0 || x === 1));
    const soll: number[] = a.zielRgb!.map((w) => (w > 0 ? 1 : 0));
    assert.notDeepEqual([...a.start!], soll, `${seed}: Start ist schon die Lösung`);
    namen.add(a.zielName!);
    assert.equal(a.zielName, lampenName(soll));
    assert.ok(pruefeAufgabe(a, richtigeAntwort(a)).richtig);
    assert.deepEqual(richtigeAntwort(a).lampen, soll);
    assert.ok(!pruefeAufgabe(a, falscheAntwort(a)).richtig);
    assert.ok(a.auftrag.length > 0 && a.erklaerung.length > 0);
  }
  assert.equal(namen.size, 8);
});

test("Lampen-Labor: jede der acht Stellungen wird nur vom passenden Ziel akzeptiert (eindeutig)", () => {
  const gesehen = new Map<string, string>();
  for (const seed of SEEDS) {
    const a = labor.generator(seed) as AufgabeE;
    const soll: number[] = a.zielRgb!.map((w) => (w > 0 ? 1 : 0));
    gesehen.set(a.zielName!, soll.join(""));
    for (let m = 0; m < 8; m++) {
      const stellung = [(m >> 2) & 1, (m >> 1) & 1, m & 1];
      assert.equal(pruefeAufgabe(a, { lampen: stellung }).richtig, stellung.join("") === soll.join(""));
    }
  }
  assert.equal(new Set(gesehen.values()).size, 8);
});

test("Lampen-Labor: Hinweise nach Anzahl der Lampen, Schwarz hat seinen Satz", () => {
  const codes = new Set<string>();
  for (const seed of SEEDS) {
    const a = labor.generator(seed) as AufgabeE;
    const soll: number[] = a.zielRgb!.map((w) => (w > 0 ? 1 : 0));
    const anzahl = soll.reduce((s, x) => s + x, 0);
    for (let m = 0; m < 8; m++) {
      const stellung = [(m >> 2) & 1, (m >> 1) & 1, m & 1];
      const p = pruefeAufgabe(a, { lampen: stellung });
      if (p.richtig) continue;
      const ist = stellung.reduce((s, x) => s + x, 0);
      codes.add(p.fehlercode!);
      assert.ok(p.hinweis && !/[—–]/.test(p.hinweis));
      if (anzahl === 0) {
        assert.equal(p.fehlercode, "lampen-schwarz");
        assert.match(p.hinweis!, /Schwarz ist kein Licht/);
      } else if (ist > anzahl) assert.equal(p.fehlercode, "lampen-zu-viel");
      else if (ist < anzahl) assert.equal(p.fehlercode, "lampen-zu-wenig");
      else {
        assert.equal(p.fehlercode, "lampen-falsche-auswahl");
        assert.match(p.hinweis!, /Anzahl der Lampen stimmt/);
      }
      assert.notEqual(fehlerArt(a, p)!.tag, "Antwort falsch");
    }
  }
  assert.deepEqual([...codes].sort(), ["lampen-falsche-auswahl", "lampen-schwarz", "lampen-zu-viel", "lampen-zu-wenig"]);
});

test("Lampen-Labor: Antworttext nennt die Lampen, Tipp 3 nennt nur die Anzahl", () => {
  const a = labor.generator(1) as AufgabeE;
  assert.match(antwortText(a, { lampen: [1, 1, 0] }), /Rot an, Grün an, Blau aus/);
  assert.match(a.tipps[2], /^Das Ziel braucht (keine|eine|zwei|drei) Lampen?\.$/);
  assert.ok(!a.tipps.join(" ").includes(a.zielName!.toUpperCase()));
});

test("Grautreppe: vier Grautöne, Abstand mindestens 2 Stufen, Block gleich, bijektiv, Lösung richtig", () => {
  let mitSchwarz = 0;
  let mitWeiss = 0;
  const reihenfolgen = new Set<string>();
  for (const seed of SEEDS) {
    const a = treppe.generator(seed) as AufgabeZ;
    ohneUndefined(a);
    keinGedankenstrich(a);
    assert.equal(new Set(a.tipps).size, 3);
    assert.equal(a.tafel, "hex");
    assert.equal(a.links.length, 4);
    assert.equal(a.rechts.length, 4);
    const codes = a.links.map((l) => (l.anzeige.art === "text" ? l.anzeige.text : ""));
    const werte = a.rechts.map((r) => (r.anzeige.art === "farbe" ? r.anzeige.rgb : [-1, -1, -1]));
    for (const r of a.rechts) assert.ok(r.anzeige.art === "farbe" && r.anzeige.zeigeZahlen === true);
    for (const w of werte) assert.ok(w[0] === w[1] && w[1] === w[2]);
    const hexe = codes.map((c) => {
      assert.match(c, /^#([0-9A-F]{2})\1\1$/);
      return parseInt(c.slice(1, 3), 16);
    });
    assert.equal(new Set(hexe).size, 4);
    const sortiert = [...hexe].sort((x, y) => x - y);
    sortiert.forEach((v) => assert.equal(v % 17, 0));
    sortiert.forEach((v, i) => i > 0 && assert.ok(v - sortiert[i - 1] >= 34, `${seed}: Abstand`));
    if (hexe.includes(0)) mitSchwarz++;
    if (hexe.includes(255)) mitWeiss++;
    assert.ok(!(hexe.includes(0) && hexe.includes(255)), "nie beide");
    // Zuordnung: Code und Fläche mit demselben Wert
    for (const l of a.links) {
      const code = parseInt((l.anzeige as { text: string }).text.slice(1, 3), 16);
      const flaeche = a.rechts.find((r) => r.id === a.loesung[l.id])!;
      assert.equal((flaeche.anzeige as unknown as { rgb: number[] }).rgb[0], code);
    }
    assert.equal(new Set(Object.values(a.loesung)).size, 4);
    // links ist nie von dunkel nach hell geordnet
    assert.notDeepEqual(hexe, sortiert);
    reihenfolgen.add(codes.join());
    assert.ok(pruefeAufgabe(a, richtigeAntwort(a)).richtig);
    assert.ok(!pruefeAufgabe(a, falscheAntwort(a)).richtig);
  }
  assert.ok(mitSchwarz > 0 && mitWeiss > 0, "00 und FF kommen vor");
  assert.ok(reihenfolgen.size > 60, `Vielfalt: ${reihenfolgen.size}`);
});

test("Grautreppe: hell und dunkel vertauscht bekommt seinen Hinweis, sonst der allgemeine", () => {
  let gedreht = 0;
  for (const seed of SEEDS) {
    const a = treppe.generator(seed) as AufgabeZ;
    const wertVon = (id: string) => (a.links.find((l) => l.id === id)!.anzeige as { text: string }).text;
    const nachWert = [...a.links].sort((x, y) => wertVon(x.id).localeCompare(wertVon(y.id)));
    const flaechen = a.rechts
      .map((r) => ({ id: r.id, w: (r.anzeige as unknown as { rgb: number[] }).rgb[0] }))
      .sort((x, y) => x.w - y.w);
    // dunkelster Code bekommt hellste Fläche usw.
    const paare = Object.fromEntries(nachWert.map((l, i) => [l.id, flaechen[3 - i].id]));
    const p = pruefeAufgabe(a, { paare });
    assert.equal(p.richtig, false);
    assert.equal(p.fehlercode, "grau-vertauscht");
    assert.match(p.hinweis!, /Dunkel hat kleine Zahlen/);
    assert.equal(fehlerArt(a, p)!.tag, "Hell und dunkel vertauscht");
    gedreht++;
    // nur zwei Karten getauscht: kein Dreh-Hinweis
    const ids = Object.keys(a.loesung);
    const getauscht = { ...a.loesung, [ids[0]]: a.loesung[ids[1]], [ids[1]]: a.loesung[ids[0]] };
    const q = pruefeAufgabe(a, { paare: getauscht });
    assert.equal(q.richtig, false);
    assert.notEqual(q.fehlercode, "grau-vertauscht");
    assert.match(q.hinweis!, /Vergleiche die erste Ziffer/);
  }
  assert.equal(gedreht, SEEDS.length);
});

test("Grautreppe: Erklärung hat die Rechnung (16 mal Ziffer plus Ziffer) in eigener Zeile nach dem Satz", () => {
  const a = treppe.generator(5) as AufgabeZ;
  assert.match(a.erklaerung, /Bei Grau sind alle drei Blöcke gleich/);
  assert.match(a.erklaerung, / · 16 \+ /);
  assert.ok(!/:\s*\d+ · 16/.test(a.erklaerung), "keine Rechnung direkt nach Doppelpunkt");
});
