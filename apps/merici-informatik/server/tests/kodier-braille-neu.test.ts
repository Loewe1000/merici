// Welle 2, Brailleschrift: zc1-braille-nummern-einstellen, zc3-braille-bitfolge-einstellen, zc3-braille-bild-zuordnen
// npx tsx --test server/tests/kodier-braille-neu.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { books, getBlockDef, taskFromSeed } from "../../src/content/index.ts";
import type { Anzeige, Aufgabe, AufgabeE, AufgabeZ } from "../../src/content/kodier/aufgaben.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { BRAILLE, BUCHSTABEN, punktNummern } from "../../src/content/kodier/codes.ts";
import { bitsSpaltenweise, nummernZeilenweise, spaltenFolge, zeilenFolge } from "../../src/content/kodier/brailleHilfe.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt, kodierSummary } from "../../src/content/kodier/zusammenfassung.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const hol = <T extends Aufgabe>(id: string, seed: number) => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as T;
const SEEDS = Array.from({ length: 400 }, (_, i) => i + 1);
const E = (a: AufgabeE, punkte: readonly number[]) => pruefeAufgabe(a, { punkte: [...punkte] });
const tag = (a: Aufgabe, fehlercode: string) => fehlerArt(a, { richtig: false, fehlercode })?.tag;
const ohneUndefined = (wert: unknown, pfad: string) => {
  if (wert === undefined) assert.fail(`undefined bei ${pfad}`);
  if (wert && typeof wert === "object") for (const [k, v] of Object.entries(wert)) ohneUndefined(v, `${pfad}.${k}`);
};
const zelleVon = (k: { anzeige: Anzeige }) => (k.anzeige.art === "braille" ? k.anzeige.folge[0] : BRAILLE.A);
const keineStriche = (a: Aufgabe) => assert.ok(!/ – |—/.test(a.auftrag + a.erklaerung + a.tipps.join(" ")), `${a.id}: Gedankenstrich`);

test("Alle drei liegen im Unterkapitel Brailleschrift, in der geplanten Reihenfolge", () => {
  const ids = books.find((b) => b.id === "codier")!.chapters[0].sections.find((s) => s.title === "Brailleschrift")!.blocks.map((b) => b.id);
  for (const id of ["zc1-braille-nummern-einstellen", "zc3-braille-bitfolge-einstellen", "zc3-braille-bild-zuordnen"]) assert.ok(ids.includes(id), id);
  assert.ok(ids.indexOf("zc1-braille-nummern-einstellen") < ids.indexOf("zc1-braille-einstellen"));
  assert.ok(ids.indexOf("zc2-braille-fehler") < ids.indexOf("zc3-braille-bitfolge-einstellen"));
  assert.ok(ids.indexOf("zc3-braille-bitfolge-einstellen") < ids.indexOf("zc3-braille-bild-zuordnen"));
});

test("Lesarten: Zeile für Zeile gleich den Daten, Spalte für Spalte nach Punktnummern", () => {
  assert.equal(zeilenFolge(BRAILLE.D), "110100");
  assert.equal(spaltenFolge(BRAILLE.C), "100100");
  assert.equal(zeilenFolge(BRAILLE.E), "100100");
  assert.equal(spaltenFolge(BRAILLE.D), "100110");
  for (const b of BUCHSTABEN) assert.equal(bitsSpaltenweise(BRAILLE[b]).length, 6);
});

test("Punkte nach Nummern: Lösung gilt, Nummern stehen im Auftrag, Ziel hat Punkte rechts", () => {
  const buchstaben = new Set<string>();
  const rahmen = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeE>("zc1-braille-nummern-einstellen", seed);
    assert.equal(a.geraet, "braille");
    assert.equal(a.ohneNummern, true);
    assert.equal(a.tafel, undefined, "keine Tafel (sie zeigt Nummern)");
    const nummern = punktNummern(a.zielPunkte!);
    assert.equal(a.zielText, nummern.join(" "));
    assert.ok(a.auftrag.includes(`${nummern.slice(0, -1).join(", ")} und ${nummern[nummern.length - 1]}`), `${seed}: Nummern im Auftrag`);
    assert.ok(nummern.some((n) => n >= 4), "mindestens ein Punkt rechts");
    assert.ok(!a.auftrag.includes(a.buchstabe!) || a.buchstabe!.length !== 1 || !new RegExp(`Buchstaben ${a.buchstabe}\\b`).test(a.auftrag));
    assert.ok(E(a, a.zielPunkte!).richtig, `${seed}: Lösung`);
    assert.ok(pruefeEingaben(a, richtigeAntwort(a)).richtig);
    assert.ok(!pruefeEingaben(a, falscheAntwort(a, seed)).richtig);
    assert.ok(!E(a, [0, 0, 0, 0, 0, 0]).richtig);
    ohneUndefined(a, a.id);
    keineStriche(a);
    buchstaben.add(a.buchstabe!);
    rahmen.add(a.auftrag.slice(0, 18));
  }
  assert.ok(buchstaben.size >= 18, `Vielfalt: ${buchstaben.size}`);
  assert.equal(rahmen.size, 3);
});

test("Punkte nach Nummern: Reihe für Reihe gezählte Nummern bekommen ihren Code", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeE>("zc1-braille-nummern-einstellen", seed);
    const falsch = nummernZeilenweise(a.zielPunkte!);
    assert.notDeepEqual([...falsch], [...a.zielPunkte!]);
    const p = E(a, falsch);
    assert.equal(p.fehlercode, "braille-nummern-zeilenweise", `${seed}`);
    assert.match(p.hinweis!, /linke Spalte/);
    assert.match(p.hinweis!, /von 6 Punkten stimmen/);
    assert.equal(tag(a, p.fehlercode!), "Nummern Reihe für Reihe gezählt");
    // ein einzelner Fehler bleibt beim allgemeinen Code
    const eins = a.zielPunkte!.map((p2, i) => (i === 0 ? 1 - p2 : p2));
    assert.match(E(a, eins).fehlercode!, /^braille-(zu-viele|zu-wenige|gemischt)$/);
  }
});

test("Bitfolge einstellen: Lösung gilt, Folge und Breite im Auftrag, Spaltenlesart ist verschieden", () => {
  const buchstaben = new Set<string>();
  const zeilen = new Set<number>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeE>("zc3-braille-bitfolge-einstellen", seed);
    const folge = zeilenFolge(a.zielPunkte!);
    assert.equal(a.bitfolge, folge);
    assert.equal(a.zielText, folge);
    assert.equal(a.ohneNummern, true);
    assert.ok(a.auftrag.includes(`Bitfolge ${folge} `));
    assert.ok(a.regel!.schritte.join(" ").includes("2 Pixel breit"));
    assert.notEqual(spaltenFolge(a.zielPunkte!), folge);
    assert.ok(E(a, a.zielPunkte!).richtig, `${seed}: Lösung`);
    assert.ok(pruefeEingaben(a, richtigeAntwort(a)).richtig);
    assert.ok(!pruefeEingaben(a, falscheAntwort(a, seed)).richtig);
    ohneUndefined(a, a.id);
    keineStriche(a);
    buchstaben.add(a.buchstabe!);
    if (a.zielPunkte![4] || a.zielPunkte![5]) zeilen.add(3);
    if (a.zielPunkte![2] || a.zielPunkte![3]) zeilen.add(2);
    if (a.zielPunkte![0] || a.zielPunkte![1]) zeilen.add(1);
  }
  assert.ok(buchstaben.size >= 18);
  assert.deepEqual([...zeilen].sort(), [1, 2, 3]);
});

test("Bitfolge einstellen: spaltenweise gelesene Folge bekommt ihren Code", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeE>("zc3-braille-bitfolge-einstellen", seed);
    const falsch = bitsSpaltenweise(a.zielPunkte!);
    assert.notDeepEqual([...falsch], [...a.zielPunkte!]);
    // die falsche Zelle ist genau die, die man bekommt, wenn man die Folge in der Reihenfolge der Punktnummern einstellt
    assert.equal(spaltenFolge(falsch), zeilenFolge(a.zielPunkte!));
    const p = E(a, falsch);
    assert.equal(p.fehlercode, "braille-bits-spaltenweise", `${seed}`);
    assert.match(p.hinweis!, /Zeile für Zeile/);
    assert.equal(tag(a, p.fehlercode!), "Bitfolge spaltenweise gelesen");
  }
});

test("Zelle zur Bitfolge: Lösung gilt, Karten eindeutig, Pärchen-Fehler kommt oft vor", () => {
  const buchstaben = new Set<string>();
  let mitPaerchen = 0;
  for (const seed of SEEDS) {
    const a = hol<AufgabeZ>("zc3-braille-bild-zuordnen", seed);
    assert.equal(a.links.length, 5);
    assert.equal(a.rechts.length, 5);
    assert.equal(new Set(a.links.map((k) => JSON.stringify(k.anzeige))).size, 5);
    assert.equal(new Set(a.rechts.map((k) => JSON.stringify(k.anzeige))).size, 5);
    assert.equal(new Set(Object.values(a.loesung)).size, 5);
    assert.ok(pruefeAufgabe(a, { paare: a.loesung }).richtig, `${seed}: Lösung`);
    for (const k of a.links) {
      assert.equal(k.anzeige.art, "braille");
      if (k.anzeige.art !== "braille") continue;
      assert.equal(k.anzeige.nummern, false);
      const ziel = a.rechts.find((r) => r.id === a.loesung[k.id])!.anzeige;
      assert.equal(ziel.art === "text" ? ziel.text : "", zeilenFolge(zelleVon(k)));
      const b = BUCHSTABEN.find((x) => zeilenFolge(BRAILLE[x]) === zeilenFolge(zelleVon(k)))!;
      buchstaben.add(b);
    }
    // vertauschen: nur ein Teil stimmt
    const [x, y] = a.links;
    const getauscht = { ...a.loesung, [x.id]: a.loesung[y.id], [y.id]: a.loesung[x.id] };
    const p = pruefeAufgabe(a, { paare: getauscht });
    assert.ok(!p.richtig);
    assert.match(p.hinweis!, /3 von 5 Zuordnungen stimmen/);
    assert.ok(!pruefeEingaben(a, falscheAntwort(a, seed)).richtig);
    // Spaltenlesart
    const spalte: Record<string, string> = {};
    let alleGefunden = true;
    for (const k of a.links) {
      if (k.anzeige.art !== "braille") continue;
      const ziel = a.rechts.find((r) => r.anzeige.art === "text" && r.anzeige.text === spaltenFolge(zelleVon(k)));
      if (ziel) spalte[k.id] = ziel.id;
      else alleGefunden = false;
    }
    if (Object.keys(spalte).length) mitPaerchen++;
    assert.ok(Object.keys(spalte).length > 0 || !alleGefunden);
    ohneUndefined(a, a.id);
    keineStriche(a);
  }
  assert.ok(buchstaben.size >= 18, `Vielfalt: ${buchstaben.size}`);
  assert.ok(mitPaerchen > SEEDS.length * 0.9, `Pärchen: ${mitPaerchen}`);
});

test("Zelle zur Bitfolge: vollständig spaltenweise Zuordnung bekommt den Code", () => {
  let getroffen = 0;
  for (const seed of SEEDS) {
    const a = hol<AufgabeZ>("zc3-braille-bild-zuordnen", seed);
    // wer spaltenweise liest: jede Zelle bekommt die Karte mit ihrer Spaltenfolge, sonst bleibt die richtige Karte
    const paare: Record<string, string> = { ...a.loesung };
    let abweichungen = 0;
    for (const k of a.links) {
      if (k.anzeige.art !== "braille") continue;
      const ziel = a.rechts.find((r) => r.anzeige.art === "text" && r.anzeige.text === spaltenFolge(zelleVon(k)));
      if (ziel && ziel.id !== a.loesung[k.id]) {
        paare[k.id] = ziel.id;
        abweichungen++;
      }
    }
    if (!abweichungen) continue;
    // die Zuordnung muss nicht eindeutig umkehrbar sein; nur prüfen, wenn jede falsche Karte tatsächlich ein Spaltenwert ist
    const p = pruefeAufgabe(a, { paare });
    assert.ok(!p.richtig);
    assert.equal(p.fehlercode, "braille-bits-spaltenweise", `${seed}`);
    assert.match(p.hinweis!, /Zeile für Zeile/);
    assert.match(p.hinweis!, /\d von 5 Zuordnungen stimmen/);
    assert.equal(tag(a, p.fehlercode!), "Bitfolge spaltenweise gelesen");
    getroffen++;
  }
  assert.ok(getroffen > 300, `getroffen: ${getroffen}`);
});

test("Zusammenfassung für die Lehrkraft nennt Auftrag und Ziel", () => {
  const a = hol<AufgabeE>("zc1-braille-nummern-einstellen", 3);
  assert.ok(kodierSummary(a).includes("Punkte"));
  const b = hol<AufgabeZ>("zc3-braille-bild-zuordnen", 3);
  assert.ok(kodierSummary(b).length > 20);
});
