// Welle 1: Morse-Ziffern und Braille-Zahlen lesen (zc2-morse-ziffern-lesen, zc2-braille-zahlen-lesen)
// npx tsx --test server/tests/kodier-ziffern-neu.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { books, getBlockDef, taskFromSeed } from "../../src/content/index.ts";
import type { Aufgabe, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { BRAILLE, MORSE } from "../../src/content/kodier/codes.ts";
import { BRAILLE_ZAHLZEICHEN, brailleZahl } from "../../src/content/kodier/tafeln.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { morseGegenstueck } from "../../src/content/kodier/zifferHilfe.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const hol = (id: string, seed: number) => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as AufgabeT;
const T = (a: AufgabeT, text: string) => pruefeAufgabe(a, { text });
const tag = (a: AufgabeT, fehlercode: string) => fehlerArt(a, { richtig: false, fehlercode })?.tag;
const SEEDS = Array.from({ length: 400 }, (_, i) => i + 1);

test("Beide Übungen liegen in ihren Unterkapiteln, in der geplanten Reihenfolge", () => {
  const abschnitte = books.find((b) => b.id === "codier")!.chapters[0].sections;
  const ids = (titel: string) => abschnitte.find((s) => s.title === titel)!.blocks.map((b) => b.id);
  const morse = ids("Morsecode");
  const braille = ids("Brailleschrift");
  assert.ok(morse.includes("zc2-morse-ziffern-lesen"));
  assert.ok(braille.includes("zc2-braille-zahlen-lesen"));
  assert.ok(morse.indexOf("zc2-morse-ziffern-lesen") < morse.indexOf("zc2-morse-lesefehler"));
  assert.ok(braille.indexOf("zc2-braille-lesen") < braille.indexOf("zc2-braille-zahlen-lesen"));
  assert.ok(braille.indexOf("zc2-braille-zahlen-lesen") < braille.indexOf("zc2-braille-fehler"));
});

test("Morse-Ziffern: Lösung gilt, Aufbau stimmt, alle Ziffern und Längen kommen vor", () => {
  const ziffern = new Set<string>();
  const laengen = new Set<number>();
  const rahmen = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol("zc2-morse-ziffern-lesen", seed);
    const zahl = a.erwartet[0];
    assert.match(zahl, /^[1-9]\d{1,3}$/);
    assert.equal(a.tafel, "morse-ziffern");
    assert.equal(a.eingabe.art, "zahl");
    const reiz = a.reiz[0];
    assert.equal(reiz.art, "morse");
    if (reiz.art !== "morse") continue;
    const gruppen = reiz.code.split(" ");
    assert.equal(gruppen.length, zahl.length);
    assert.ok(gruppen.every((g, i) => g.length === 5 && g === MORSE[zahl[i]]));
    assert.ok(T(a, zahl).richtig, `${seed}: Lösung`);
    assert.ok(T(a, " " + zahl.split("").join(" ")).richtig, `${seed}: mit Leerzeichen`);
    assert.ok(!T(a, zahl + "7").richtig);
    for (const d of zahl) ziffern.add(d);
    laengen.add(zahl.length);
    rahmen.add(a.eingabe.label);
    assert.ok(!/ – |—/.test(a.auftrag + a.erklaerung + a.tipps.join(" ")), "keine Gedankenstriche");
  }
  assert.equal(ziffern.size, 10);
  assert.deepEqual([...laengen].sort(), [2, 3, 4]);
  assert.equal(rahmen.size, 3);
});

test("Morse-Ziffern: falsche Ziffer und gespiegelte Ziffer bekommen ihren Code", () => {
  assert.equal(morseGegenstueck("3"), "8");
  assert.equal(morseGegenstueck("0"), "5");
  assert.equal(morseGegenstueck("1"), "6");
  let falsch = 0;
  let gespiegelt = 0;
  for (const seed of SEEDS) {
    const a = hol("zc2-morse-ziffern-lesen", seed);
    const zahl = a.erwartet[0];
    const i = seed % zahl.length;
    const spiegel = morseGegenstueck(zahl[i])!;
    const mitSpiegel = zahl.slice(0, i) + spiegel + zahl.slice(i + 1);
    if (!(i === 0 && spiegel === "0")) {
      const p = T(a, mitSpiegel);
      assert.equal(p.fehlercode, "ziffer-vertauscht", `${seed}`);
      assert.ok(p.hinweis?.includes(`${i + 1}. Gruppe`));
      gespiegelt++;
    }
    const andere = String((Number(zahl[i]) + 1) % 10) === spiegel ? String((Number(zahl[i]) + 2) % 10) : String((Number(zahl[i]) + 1) % 10);
    if (!(i === 0 && andere === "0")) {
      const q = T(a, zahl.slice(0, i) + andere + zahl.slice(i + 1));
      assert.equal(q.fehlercode, "ziffer-falsch", `${seed}`);
      assert.ok(q.hinweis?.includes(`${i + 1}. Ziffer`));
      assert.ok(!q.hinweis?.includes(zahl));
      falsch++;
    }
    assert.equal(T(a, zahl + "1").fehlercode, "laenge-falsch");
    assert.equal(T(a, "").fehlercode, "leer");
  }
  assert.ok(falsch > 300 && gespiegelt > 300);
  const m = hol("zc2-morse-ziffern-lesen", 1);
  assert.equal(tag(m, "ziffer-falsch"), "Morse-Ziffer falsch gelesen");
  assert.equal(tag(m, "ziffer-vertauscht"), "Morse-Ziffer gespiegelt gelesen");
});

test("Braille-Zahlen: erste Zelle ist das Zahlzeichen, danach A bis J; Null kommt oft vor", () => {
  const laengen = new Set<number>();
  const rahmen = new Set<string>();
  let mitNull = 0;
  const ziffern = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol("zc2-braille-zahlen-lesen", seed);
    const zahl = a.erwartet[0];
    assert.match(zahl, /^[1-9]\d{1,2}$/);
    assert.equal(a.tafel, "brailleZahl");
    const reiz = a.reiz[0];
    assert.equal(reiz.art, "braille");
    if (reiz.art !== "braille") continue;
    assert.equal(reiz.folge.length, zahl.length + 1);
    assert.deepEqual([...reiz.folge[0]], [...BRAILLE_ZAHLZEICHEN]);
    assert.deepEqual(reiz.folge, brailleZahl(zahl));
    // das Zahlzeichen ist kein Buchstabe der Tafel
    assert.ok(!Object.values(BRAILLE).some((p) => p.join("") === reiz.folge[0].join("")));
    assert.ok(T(a, zahl).richtig, `${seed}`);
    assert.ok(!T(a, zahl + "7").richtig);
    if (zahl.slice(1).includes("0")) mitNull++;
    for (const d of zahl) ziffern.add(d);
    laengen.add(zahl.length);
    rahmen.add(a.eingabe.label);
    assert.ok(!/ – |—/.test(a.auftrag + a.erklaerung + a.tipps.join(" ")), "keine Gedankenstriche");
    assert.ok(a.regel!.schritte.join(" ").includes("Zahlzeichen"));
  }
  assert.deepEqual([...laengen].sort(), [2, 3]);
  assert.ok(mitNull > 100 && mitNull < 300, `Nullen: ${mitNull}`);
  assert.equal(ziffern.size, 10);
  assert.equal(rahmen.size, 4);
});

test("Braille-Zahlen: Buchstaben statt Ziffern, J als 10 und gewöhnliche Fehler", () => {
  const buchstabe = "JABCDEFGHI";
  let nullen = 0;
  for (const seed of SEEDS) {
    const a = hol("zc2-braille-zahlen-lesen", seed);
    const zahl = a.erwartet[0];
    const buchstaben = [...zahl].map((d) => buchstabe[Number(d)]).join("");
    const p = T(a, buchstaben);
    assert.equal(p.fehlercode, "braille-buchstaben-statt-ziffern", `${seed}`);
    assert.ok(!p.hinweis?.includes(zahl));
    assert.equal(T(a, buchstaben.toLowerCase()).fehlercode, "braille-buchstaben-statt-ziffern");
    if (zahl.includes("0")) {
      const q = T(a, [...zahl].map((d) => (d === "0" ? "10" : d)).join(""));
      assert.equal(q.fehlercode, "braille-null-als-zehn", `${seed}`);
      nullen++;
    }
    const falsch = zahl.slice(0, -1) + String((Number(zahl.at(-1)) + 1) % 10);
    assert.equal(T(a, falsch).fehlercode, "zeichen-falsch");
  }
  assert.ok(nullen > 50);
  const b = hol("zc2-braille-zahlen-lesen", 1);
  assert.equal(tag(b, "braille-buchstaben-statt-ziffern"), "Buchstaben statt Ziffern gelesen");
  assert.equal(tag(b, "braille-null-als-zehn"), "Braille-J als 10 gelesen");
});

test("Aufgaben-Daten ohne undefined, gleicher Seed gibt gleiche Aufgabe", () => {
  const ohneUndefined = (x: unknown, pfad: string): void => {
    if (x === undefined) assert.fail(`undefined bei ${pfad}`);
    if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) ohneUndefined(v, `${pfad}.${k}`);
  };
  for (const id of ["zc2-morse-ziffern-lesen", "zc2-braille-zahlen-lesen"]) {
    for (const seed of SEEDS.slice(0, 100)) {
      const a = hol(id, seed) as Aufgabe;
      ohneUndefined(a, id);
      assert.deepEqual(a, hol(id, seed));
      assert.equal(a.tipps.length, 3);
    }
  }
});
