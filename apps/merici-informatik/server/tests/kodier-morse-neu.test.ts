// Welle 2, Morse-Sätze: zc2-morse-satz-lesen (T) und zc1-morse-satz-funken (E, Mehrzeichen)
// npx tsx --test server/tests/kodier-morse-neu.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { books, getBlockDef, taskFromSeed } from "../../src/content/index.ts";
import type { AufgabeE, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { MORSE } from "../../src/content/kodier/codes.ts";
import { istMehrzeichen, zeichenAnzahl, zeichenNamen } from "../../src/content/kodier/mehrzeichen.ts";
import { FUNKSPRUECHE, SATZ_PLATZHALTER, SPRUECHE_KURZ, satzCode } from "../../src/content/kodier/morseGeneratoren2.ts";
import { antwortText, fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const lesen = (seed: number) => kodierAufgabeVon(taskFromSeed(getBlockDef("zc2-morse-satz-lesen")!, 1, seed)) as AufgabeT;
const funken = (seed: number) => kodierAufgabeVon(taskFromSeed(getBlockDef("zc1-morse-satz-funken")!, 1, seed)) as AufgabeE;
const T = (a: AufgabeT, text: string) => pruefeAufgabe(a, { text });
const E = (a: AufgabeE, folge: string[]) => pruefeAufgabe(a, { folge });
const tag = (a: AufgabeT | AufgabeE, fehlercode: string) => fehlerArt(a, { richtig: false, fehlercode })?.tag;
const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

test("Beide Übungen liegen im Morse-Unterkapitel an der geplanten Stelle", () => {
  const abschnitte = books.find((b) => b.id === "codier")!.chapters[0].sections;
  const ids = abschnitte.find((s) => s.title === "Morsecode")!.blocks.map((b) => b.id);
  assert.ok(ids.indexOf("zc2-morse-wort-waehlen") < ids.indexOf("zc2-morse-satz-lesen"));
  assert.ok(ids.indexOf("zc2-morse-satz-lesen") < ids.indexOf("zc2-morse-lesefehler"));
  assert.ok(ids.indexOf("zc1-morse-schreiben") < ids.indexOf("zc1-morse-satz-funken"));
  assert.ok(ids.indexOf("zc1-morse-satz-funken") < ids.indexOf("zc1-morse-fehler"));
});

test("Spruchliste: einfache Großbuchstaben, keine Umlaute, Platzhalter ist kein Spruch", () => {
  for (const s of FUNKSPRUECHE) {
    assert.match(s, /^[A-Z]+( [A-Z]+){1,2}$/, s);
    assert.ok([...s.replace(/ /g, "")].every((b) => MORSE[b]), s);
    assert.ok(satzCode(s).length <= 50, `${s}: Folge zu lang (${satzCode(s).length})`);
  }
  assert.ok(FUNKSPRUECHE.length >= 30);
  assert.ok(!FUNKSPRUECHE.includes(SATZ_PLATZHALTER.replace(/^z\. B\. /, "")));
  for (const s of SPRUECHE_KURZ) assert.ok(s.replace(" ", "").length <= 9 && s.split(" ").length === 2, s);
});

test("Nachricht lesen: Folge mit Wortgrenzen, Lösung gilt mit und ohne Leerzeichen, Vielfalt", () => {
  const sprueche = new Set<string>();
  const wortzahlen = new Set<number>();
  for (const seed of SEEDS) {
    const a = lesen(seed);
    const spruch = a.erwartet[0];
    sprueche.add(spruch);
    const reiz = a.reiz[0];
    assert.equal(reiz.art, "morse");
    if (reiz.art !== "morse") continue;
    assert.equal(reiz.code, satzCode(spruch));
    const woerter = spruch.split(" ");
    wortzahlen.add(woerter.length);
    assert.equal(reiz.code.split(" / ").length, woerter.length);
    assert.ok(T(a, spruch).richtig, spruch);
    assert.ok(T(a, spruch.replace(" ", "")).richtig, "ohne Leerzeichen");
    assert.ok(T(a, spruch.toLowerCase()).richtig, "klein");
    assert.equal(a.tafel, "morse");
    assert.equal(a.eingabe.art, "text");
    assert.equal(new Set(a.tipps).size, 3);
    assert.ok(!a.tipps.join(" ").includes(spruch) && !a.auftrag.includes(spruch), "Tipps und Auftrag verraten nichts");
    assert.ok(!/ – |—/.test(a.auftrag + a.erklaerung + a.tipps.join(" ")), "keine Gedankenstriche");
    for (const [k, v] of Object.entries(a)) assert.notEqual(v, undefined, k);
    assert.deepEqual(a, lesen(seed));
  }
  assert.deepEqual([...wortzahlen].sort(), [2, 3]);
  assert.ok(sprueche.size >= 25, `Vielfalt: ${sprueche.size}`);
});

test("Nachricht lesen: Diagnose nennt das falsche Wort, die Wortzahl, die Länge", () => {
  let wort = 0, zahl = 0, laenge = 0;
  for (const seed of SEEDS) {
    const a = lesen(seed);
    const woerter = a.erwartet[0].split(" ");
    // ein Wort verändert (letzter Buchstabe Q), mit Leerzeichen
    for (let i = 0; i < woerter.length; i++) {
      const falsch = woerter.map((w, k) => (k === i ? w.slice(0, -1) + (w.endsWith("Q") ? "X" : "Q") : w));
      const r = T(a, falsch.join(" "));
      assert.equal(r.richtig, false);
      assert.equal(r.fehlercode, "satz-wort-falsch");
      assert.ok(r.hinweis!.includes(`Das ${i + 1}. Wort passt noch nicht`), r.hinweis ?? "");
      assert.ok(!r.hinweis!.includes(woerter[i]), "keine Lösung");
      // ohne Leerzeichen getippt: dasselbe Wort wird genannt
      const r2 = T(a, falsch.join(""));
      assert.equal(r2.fehlercode, "satz-wort-falsch");
      assert.ok(r2.hinweis!.includes(`Das ${i + 1}. Wort passt noch nicht`), r2.hinweis ?? "");
      wort++;
    }
    // falsche Wortzahl mit falschen Buchstaben
    const zuViel = T(a, `${a.erwartet[0]} Q`);
    assert.equal(zuViel.fehlercode, "wortzahl-falsch");
    assert.ok(zuViel.hinweis!.includes(`Die Nachricht hat ${woerter.length} Wörter`));
    zahl++;
    const kurz = T(a, woerter[0]);
    assert.equal(kurz.fehlercode, "laenge-falsch");
    assert.ok(!kurz.hinweis!.includes(a.erwartet[0]));
    laenge++;
    assert.equal(T(a, "").fehlercode, "leer");
  }
  assert.ok(wort > 500 && zahl > 0 && laenge > 0);
  for (const code of ["satz-wort-falsch", "wortzahl-falsch", "wortgrenze-fehlt"]) assert.ok(tag(lesen(1), code), code);
});

test("Nachricht lesen: Mehr-Buchstaben-Anfang stimmt, Rückmeldung nennt sie", () => {
  const a = lesen(5);
  const [w1, w2] = a.erwartet[0].split(" ");
  const r = T(a, `${w1} ${w2.slice(0, -1)}Q`);
  assert.equal(r.fehlercode, "satz-wort-falsch");
  assert.ok(r.hinweis!.includes("Das 2. Wort passt noch nicht"));
  assert.ok(r.hinweis!.includes("Das 1. Wort stimmt") || a.erwartet[0].split(" ").length > 2);
});

test("Funkspruch: Aufbau, Wortgrenze als eigenes Zeichen, Leiste, Ziele aus der Tafel", () => {
  const sprueche = new Set<string>();
  for (const seed of SEEDS) {
    const a = funken(seed);
    assert.equal(a.geraet, "morse");
    assert.ok(istMehrzeichen(a));
    const wort = a.wort!;
    sprueche.add(wort);
    assert.equal(wort.split(" ").length, 2);
    assert.equal(zeichenAnzahl(a), wort.length);
    assert.ok(wort.length <= 10, "Leiste höchstens 10 Knöpfe");
    assert.deepEqual(a.zielCodes, [...wort].map((b) => (b === " " ? "/" : MORSE[b])));
    const namen = zeichenNamen(a);
    assert.equal(namen[wort.indexOf(" ")], "␣");
    assert.equal(a.zielCodes!.filter((c) => c === "/").length, 1);
    for (const [k, v] of Object.entries(a)) assert.notEqual(v, undefined, k);
    assert.equal(new Set(a.tipps).size, 3);
    assert.ok(a.auftrag.includes(wort));
    assert.ok(!/ – |—/.test(a.auftrag + a.erklaerung + a.tipps.join(" ")), "keine Gedankenstriche");
    assert.deepEqual(a, funken(seed));
  }
  assert.ok(sprueche.size >= 15, `Vielfalt: ${sprueche.size}`);
});

test("Funkspruch: Lösung gilt, falsche Folgen nicht, Buchstaben und Wortgrenze getrennt gemeldet", () => {
  for (const seed of SEEDS) {
    const a = funken(seed);
    assert.equal(pruefeEingaben(a, richtigeAntwort(a)).richtig, true);
    assert.equal(pruefeEingaben(a, falscheAntwort(a, seed)).richtig, false);
    const soll = a.zielCodes!;
    assert.equal(E(a, [...soll]).richtig, true);
    const g = soll.indexOf("/");
    // Wortgrenze fehlt
    const ohneGrenze = soll.map((c, i) => (i === g ? "" : c));
    const r = E(a, ohneGrenze);
    assert.equal(r.richtig, false);
    assert.equal(r.fehlercode, "wortgrenze-fehlt");
    assert.ok(r.hinweis!.includes("Wortgrenze"));
    assert.ok(r.hinweis!.includes(`Das ${g + 1}. Zeichen`));
    // Buchstabe statt Wortgrenze oder Wortgrenze am falschen Platz
    const falschePosition = soll.map((c, i) => (i === g ? soll[0] : i === 0 ? "/" : c));
    const r2 = E(a, falschePosition);
    assert.equal(r2.fehlercode, "morse-satz-falsch");
    // Ein Buchstabe falsch: genau dieser wird genannt
    const i = g === 0 ? 1 : 0;
    const mit = soll.map((c, k) => (k === i ? (c.endsWith(".") ? c.slice(0, -1) + "-" : c.slice(0, -1) + ".") : c));
    const r3 = E(a, mit);
    assert.equal(r3.fehlercode, "morse-satz-falsch");
    assert.ok(r3.hinweis!.includes(`Das ${i + 1}. Zeichen stimmt noch nicht`), r3.hinweis ?? "");
    // Alles leer
    assert.equal(E(a, soll.map(() => "")).richtig, false);
  }
  const a = funken(3);
  assert.ok(tag(a, "morse-satz-falsch") && tag(a, "wortgrenze-fehlt"));
});

test("Funkspruch: Zusammenfassung, Antworttext und Lösungs-Anzeige", () => {
  const a = funken(7);
  const antwort = richtigeAntwort(a);
  const text = antwortText(a, antwort);
  assert.ok(text.includes("Wortgrenze: /"), text);
});
