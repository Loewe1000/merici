// Welle 3, Hexadezimal P2: hx1-byte-schalter (E, Viererblöcke) und hx3-rechenfehler (F, Fehler in der Hex-nach-dezimal-
// Rechnung) – npx tsx --test server/tests/kodier-hex-p2.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import type { Aufgabe, AufgabeE, AufgabeF } from "../../src/content/kodier/aufgaben.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { falscheAntwort, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { kodierBook, kodierKeyOf } from "../../src/content/kodier/defs.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7 + 1);
const gen = <A extends Aufgabe>(id: string, seed: number): A => KATALOG.find((e) => e.id === id)!.generator(seed) as A;
const hexVon = (zahl: number) => zahl.toString(16).toUpperCase().padStart(2, "0");
const bitsVon = (zahl: number) => zahl.toString(2).padStart(8, "0").split("").map(Number);

test("Katalog: beide Übungen mit Format, Kompetenz und Platz im Unterkapitel", () => {
  const e1 = KATALOG.find((e) => e.id === "hx1-byte-schalter")!;
  const e2 = KATALOG.find((e) => e.id === "hx3-rechenfehler")!;
  assert.deepEqual([e1.format, e1.kompetenz], ["E", "HX1"]);
  assert.deepEqual([e2.format, e2.kompetenz], ["F", "HX3"]);
  const ids = kodierBook.chapters[0].sections.find((s) => s.title === "Hexadezimalkodierung")!.blocks.map((b) => b.id);
  const pos = (id: string) => ids.indexOf(id);
  assert.ok(pos("kodier-luecken-hex-zwei-stellen") < pos("hx1-byte-schalter"), "hinter dem Lückentext");
  assert.ok(pos("hx1-byte-schalter") < pos("hx1-hex-zuordnen"), "vor dem Zuordnen");
  assert.ok(pos("hx3-hex-nach-dezimal") < pos("hx3-rechenfehler"), "Fehler suchen am Ende von HX3");
});

test("Beide: lösbar, wiederholbar, keine undefined-Felder, keine Gedankenstriche, kein ASCII, falsche Antwort fällt durch", () => {
  for (const id of ["hx1-byte-schalter", "hx3-rechenfehler"]) {
    for (const seed of SEEDS) {
      const a = gen(id, seed);
      assert.deepEqual(a, gen(id, seed));
      assert.deepEqual(kodierKeyOf(a), kodierKeyOf(gen(id, seed)));
      for (const [k, v] of Object.entries(a)) assert.notEqual(v, undefined, `${id}.${k}`);
      assert.equal(new Set(a.tipps).size, 3, `${id}: Tipps verschieden`);
      assert.equal(pruefeAufgabe(a, richtigeAntwort(a)).richtig, true, `${id} seed ${seed}`);
      assert.equal(pruefeAufgabe(a, falscheAntwort(a, seed)).richtig, false, `${id} seed ${seed}`);
      const texte = [a.auftrag, a.erklaerung, ...a.tipps].join(" ");
      assert.ok(!/[—–]/.test(texte), `${id}: Gedankenstrich`);
      assert.ok(!/ascii|geheim|verschl/i.test(texte), `${id}: Wortwahl`);
      // nach einem Doppelpunkt steht keine Rechnung in derselben Zeile
      assert.ok(!/:\s*\d+\s*[·+*]/.test(texte), `${id}: Doppelpunkt vor Rechnung`);
    }
  }
});

test("hx1-byte-schalter: Byte 17 bis 254, Start alles aus, Anzeige Viererblöcke, Ziel nur als Hex-Text", () => {
  let mitBuchstabe = 0;
  const bytes = new Set<number>();
  for (const seed of SEEDS) {
    const a = gen<AufgabeE>("hx1-byte-schalter", seed);
    assert.equal(a.geraet, "schalter");
    assert.equal(a.anzeige, "viererbloecke");
    assert.equal(a.stellen, 8);
    assert.ok(a.ziel! >= 17 && a.ziel! <= 254);
    assert.equal(a.zielText, hexVon(a.ziel!));
    assert.equal(a.zielBits, undefined, "zielBits würde das Ziel verraten");
    assert.deepEqual(a.start, new Array(8).fill(0));
    assert.ok(a.auftrag.includes(a.zielText!));
    // Tipp 2 nennt nur den Wert einer Ziffer, keine Bitfolge
    assert.ok(!/[01]{4}/.test(a.tipps.join(" ")), "keine Bitfolge in den Tipps");
    // die Erklärung wiederholt das Ergebnis nicht (das Lösungsbild zeigt es), sagt aber etwas zu den Viererblöcken
    assert.match(a.erklaerung, /Viererblock/);
    if (/[A-F]/.test(a.zielText!)) mitBuchstabe++;
    bytes.add(a.ziel!);
  }
  assert.ok(mitBuchstabe / SEEDS.length > 0.6 && mitBuchstabe / SEEDS.length < 0.9, `Buchstabenanteil ${mitBuchstabe}`);
  assert.ok(bytes.size >= 80, `Vielfalt ${bytes.size}`);
});

test("hx1-byte-schalter: Prüfung und Fehlercodes (3C = 0011 1100)", () => {
  const a = { ...gen<AufgabeE>("hx1-byte-schalter", 1), ziel: 0x3c, zielText: "3C" };
  const f = (bits: number[]) => pruefeAufgabe(a, { bits });
  assert.equal(f(bitsVon(0x3c)).richtig, true);
  // linker Block 5 statt 3, rechter stimmt
  const links = f(bitsVon(0x5c));
  assert.equal(links.fehlercode, "linker-block-falsch");
  assert.ok((links.hinweis ?? "").includes("Dein linker Block steht für 5"), links.hinweis ?? "");
  assert.ok((links.hinweis ?? "").includes("Gesucht ist 3"), links.hinweis ?? "");
  const rechts = f(bitsVon(0x39));
  assert.equal(rechts.fehlercode, "rechter-block-falsch");
  assert.ok((rechts.hinweis ?? "").includes("Dein rechter Block steht für 9"), rechts.hinweis ?? "");
  assert.ok((rechts.hinweis ?? "").includes("Gesucht ist C"), rechts.hinweis ?? "");
  assert.equal(f(bitsVon(0x59)).fehlercode, "beide-bloecke-falsch");
  assert.equal(f(bitsVon(0xc3)).fehlercode, "bloecke-vertauscht");
  // 0011 gespiegelt = 1100: linker Block rückwärts gelesen (3 statt C bei Ziel C3)
  const b = { ...a, ziel: 0xc3, zielText: "C3" };
  assert.equal(pruefeAufgabe(b, { bits: bitsVon(0x33) }).fehlercode, "block-gespiegelt");
  assert.equal(f(new Array(8).fill(0)).richtig, false);
  // ein Hinweis nennt nie die Bitfolge des Ziels
  for (const p of [links, rechts, f(bitsVon(0x59))]) assert.ok(!/0011|1100/.test(p.hinweis ?? ""), p.hinweis ?? "");
  // jedes Stichwort ist bekannt
  for (const code of ["linker-block-falsch", "rechter-block-falsch", "beide-bloecke-falsch", "bloecke-vertauscht", "block-gespiegelt"]) {
    const tag = fehlerArt(a, { richtig: false, fehlercode: code, hinweis: "" })!.tag;
    assert.notEqual(tag, "Antwort falsch", code);
  }
});

test("hx1-byte-schalter: Einzelbit-Fehler jedes Seeds bekommen einen Blockfehler", () => {
  for (const seed of SEEDS.slice(0, 80)) {
    const a = gen<AufgabeE>("hx1-byte-schalter", seed);
    const richtig = bitsVon(a.ziel!);
    for (let i = 0; i < 8; i++) {
      const bits = richtig.map((b, k) => (k === i ? 1 - b : b));
      const p = pruefeAufgabe(a, { bits });
      assert.equal(p.richtig, false);
      assert.ok(["linker-block-falsch", "rechter-block-falsch", "block-gespiegelt"].includes(p.fehlercode!), `${a.zielText} Bit ${i}: ${p.fehlercode}`);
    }
  }
});

/** Die Regeln der Rechnung: jeder Schritt wird nur mit dem Gezeigten darüber geprüft. Liefert die Indizes der Schritte, die gegen die Regel verstoßen. */
function regelVerstoesse(a: AufgabeF): number[] {
  const t = a.tokens!;
  const hex = hexVon(a.zahl!);
  const letter = [...hex].find((c) => /[A-F]/.test(c))!;
  const links = /[A-F]/.test(hex[0]);
  const bad: number[] = [];
  // Schritt 0: Wert der Buchstabenziffer
  const m0 = /^([A-F]) ist (\d+)$/.exec(t[0])!;
  assert.equal(m0[1], letter, "Schritt 1 nennt die Buchstabenziffer");
  if (parseInt(m0[1], 16) !== Number(m0[2])) bad.push(0);
  const wertLinks = links ? Number(m0[2]) : Number(hex[0]);
  const wertRechts = links ? Number(hex[1]) : Number(m0[2]);
  const mal = (s: string) => /^(\d+) · (\d+) = (\d+)$/.exec(s)!.slice(1).map(Number);
  const [a1, g1, p1] = mal(t[1]);
  if (a1 !== wertLinks || g1 !== 16 || a1 * g1 !== p1) bad.push(1);
  const [a2, g2, p2] = mal(t[2]);
  if (a2 !== wertRechts || g2 !== 1 || a2 * g2 !== p2) bad.push(2);
  const [x, y, s] = /^(\d+) \+ (\d+) = (\d+)$/.exec(t[3])!.slice(1).map(Number);
  if (x !== p1 || y !== p2 || x + y !== s) bad.push(3);
  return bad;
}

test("hx3-rechenfehler: genau ein Schritt verstößt gegen die Regel, und zwar der fehlerIndex", () => {
  const arten = new Set<string>();
  const stellen = new Set<number>();
  for (const seed of SEEDS) {
    const a = gen<AufgabeF>("hx3-rechenfehler", seed);
    assert.equal(a.art, "sequenz");
    assert.equal(a.tokens!.length, 4);
    assert.deepEqual(a.oben, ["Ziffer", "links", "rechts", "Summe"]);
    assert.deepEqual(regelVerstoesse(a), [a.fehlerIndex], `Seed ${seed}: ${a.tokens!.join(" | ")}`);
    // Byte 16 bis 255 mit genau einer Buchstabenziffer, Ziffern nie gleich
    const hex = hexVon(a.zahl!);
    assert.equal([...hex].filter((c) => /[A-F]/.test(c)).length, 1, hex);
    assert.notEqual(hex[0], hex[1]);
    assert.ok(a.auftrag.includes(hex));
    // die richtige Folge ist richtig gerechnet und endet auf dem Byte
    const l = parseInt(hex[0], 16);
    const r = parseInt(hex[1], 16);
    assert.equal(a.richtig![3], `${l * 16} + ${r} = ${a.zahl}`);
    assert.notDeepEqual(a.tokens, a.richtig);
    // jedes Glied hat höchstens 15 Zeichen (ein Glied je Zeile passt auf 375 px)
    for (const t of a.tokens!) assert.ok(t.length <= 15, t);
    assert.ok(a.erklaerung.length >= 20 && !a.erklaerung.includes("So rechnest du richtig"));
    arten.add(a.fehlerCode);
    stellen.add(a.fehlerIndex);
  }
  assert.deepEqual([...arten].sort(), ["gewicht-falsch", "malrechnung-falsch", "quersumme", "summe-falsch", "ziffernwert-falsch"]);
  assert.deepEqual([...stellen].sort(), [0, 1, 2, 3]);
});

test("hx3-rechenfehler: Fehlercodes `uebersehen-<Art>` haben ein Stichwort, ein richtiger Schritt zeigt seine Probe", () => {
  let proben = 0;
  for (const seed of SEEDS) {
    const a = gen<AufgabeF>("hx3-rechenfehler", seed);
    for (let i = 0; i < 4; i++) {
      const p = pruefeAufgabe(a, { zeile: i });
      if (i === a.fehlerIndex) {
        assert.equal(p.richtig, true);
        continue;
      }
      assert.equal(p.richtig, false);
      assert.equal(p.fehlercode, `uebersehen-${a.fehlerCode}`);
      const tag = fehlerArt(a, p)!.tag;
      assert.ok(tag.startsWith("Übersehen: "), tag);
      // die Rückmeldung zeigt die Probe genau dieses Schritts in eigener Zeile
      assert.ok((p.hinweis ?? "").includes(`Schritt ${i + 1} stimmt`), p.hinweis ?? "");
      assert.ok((p.hinweis ?? "").split("\n").includes(a.tokens![i]), p.hinweis ?? "");
      // und verrät nicht, welche Art Fehler es ist
      assert.ok(!(p.hinweis ?? "").includes(a.richtig![a.fehlerIndex]) || a.richtig![a.fehlerIndex] === a.tokens![i]);
      proben++;
    }
    assert.equal(pruefeAufgabe(a, {}).fehlercode, "keine-auswahl");
  }
  assert.equal(proben, SEEDS.length * 3);
});

test("hx3-rechenfehler: Beispiel B7 mit falschem Wert B = 12", () => {
  const base = gen<AufgabeF>("hx3-rechenfehler", 1);
  const a: AufgabeF = {
    ...base,
    zahl: 0xb7,
    tokens: ["B ist 12", "12 · 16 = 192", "7 · 1 = 7", "192 + 7 = 199"],
    richtig: ["B ist 11", "11 · 16 = 176", "7 · 1 = 7", "176 + 7 = 183"],
    fehlerIndex: 0,
    fehlerCode: "ziffernwert-falsch",
  };
  assert.equal(pruefeAufgabe(a, { zeile: 0 }).richtig, true);
  const p = pruefeAufgabe(a, { zeile: 1 });
  assert.equal(p.fehlercode, "uebersehen-ziffernwert-falsch");
  assert.equal(p.hinweis, "Schritt 2 stimmt, die Probe geht auf:\n12 · 16 = 192\nSuche weiter.");
  assert.equal(pruefeAufgabe(a, { zeile: 3 }).hinweis, "Schritt 4 stimmt, die Probe geht auf:\n192 + 7 = 199\nSuche weiter.");
  assert.ok(fehlerArt(a, p)!.code.endsWith("uebersehen-ziffernwert-falsch"));
});
