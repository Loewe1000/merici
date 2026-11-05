// Bildkodierung, Welle 3 (P2): bk1-zeile-fehler, bk2-graustufen-schreiben, bk2-stufen-und-bit, bk3-bildgroesse-bits
// npx tsx --test server/tests/kodier-bild-p2.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import type { Aufgabe, AufgabeB, AufgabeF, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { kodierAbschnitt } from "../../src/content/kodier/defs.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { bildgroessePlan, stufenLuecken } from "../../src/content/kodier/bildGeneratoren2.ts";
import { bitsZuRaster, rasterZeilen, rasterZuBits } from "../../src/content/kodier/raster.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";

const SEEDS = Array.from({ length: 80 }, (_, i) => i * 7 + 1);
const IDS = ["bk1-zeile-fehler", "bk2-graustufen-schreiben", "bk2-stufen-und-bit", "bk3-bildgroesse-bits"] as const;
const gen = (id: string, seed: number): Aufgabe => KATALOG.find((e) => e.id === id)!.generator(seed);

function ohneUndefined(wert: unknown, pfad: string): void {
  if (wert === undefined) assert.fail(`undefined bei ${pfad}`);
  if (wert && typeof wert === "object") for (const [k, v] of Object.entries(wert)) ohneUndefined(v, `${pfad}.${k}`);
}

test("Katalog: vier neue Übungen im Unterkapitel Bildkodierung, Stufen-Lückentext vor dem Ausmalen", () => {
  for (const id of IDS) {
    const e = KATALOG.find((x) => x.id === id)!;
    assert.ok(e, id);
    assert.equal(kodierAbschnitt(e), "Bildkodierung", id);
  }
  const bk2 = KATALOG.filter((e) => e.kompetenz === "BK2").map((e) => e.id);
  assert.deepEqual(bk2.sort(), ["bk2-graustufen-ausmalen", "bk2-graustufen-schreiben", "bk2-stufen-und-bit"]);
  const reihe = KATALOG.filter((e) => e.kompetenz === "BK2").map((e) => e.id);
  assert.equal(reihe.length, 3);
});

test("Alle vier: keine undefined-Felder, keine Gedankenstriche, Tipps verschieden, Zählweise im Auftrag", () => {
  for (const id of IDS) {
    for (const seed of SEEDS) {
      const a = gen(id, seed);
      ohneUndefined(a, id);
      assert.equal(new Set(a.tipps).size, 3, id);
      assert.ok(!/—| – |Kilobyte|KB|verschlüssel|geheim/i.test(JSON.stringify(a)), `${id}: verbotener Text`);
    }
  }
  for (const id of ["bk1-zeile-fehler", "bk2-graustufen-schreiben", "bk3-bildgroesse-bits"]) {
    const a = gen(id, 3);
    const text = `${a.auftrag} ${a.regel?.schritte.join(" ") ?? ""}`;
    assert.match(text, id === "bk2-graustufen-schreiben" ? /00 weiß, 01 hellgrau, 10 dunkelgrau, 11 schwarz/ : /ß|Graustufen/);
  }
});

test("bk1-zeile-fehler: genau eine Zeile weicht ab, Fehlerarten kommen vor, Rückmeldungen", () => {
  let kurz = 0;
  let gekippt = 0;
  for (const seed of SEEDS) {
    const a = gen("bk1-zeile-fehler", seed) as AufgabeF;
    assert.equal(a.art, "sequenz");
    assert.equal(a.reiz?.art, "raster");
    const r = a.reiz!.art === "raster" ? a.reiz!.raster : undefined;
    assert.deepEqual(a.richtig, rasterZeilen(r!));
    const abweichend = a.tokens!.flatMap((t, i) => (t === a.richtig![i] ? [] : [i]));
    assert.deepEqual(abweichend, [a.fehlerIndex]);
    if (a.tokens![a.fehlerIndex].length < r!.breite) kurz++;
    else gekippt++;
    assert.ok(pruefeAufgabe(a, { zeile: a.fehlerIndex }).richtig);
    const andere = (a.fehlerIndex + 1) % a.tokens!.length;
    const p = pruefeAufgabe(a, { zeile: andere });
    assert.ok(!p.richtig);
    assert.equal(p.fehlercode, "uebersehen-bildzeile-falsch");
    assert.match(p.hinweis ?? "", new RegExp(`^Zeile ${andere + 1} passt zum Bild: ${a.tokens![andere]}\\.`));
    assert.ok(!/Fehler|falsch/.test(p.hinweis ?? ""), "Hinweis verrät die Fehlerzeile nicht");
    assert.equal(fehlerArt(a, p)?.tag, "Übersehen: falsche Zeile der Bitfolge");
    assert.equal(pruefeAufgabe(a, {}).fehlercode, "keine-auswahl");
  }
  assert.ok(kurz > 5 && gekippt > 20, `Fehlerarten ${kurz}/${gekippt}`);
});

test("bk2-graustufen-schreiben: Lösung richtig, Zweierblöcke, typische Fehler", () => {
  const formen = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("bk2-graustufen-schreiben", seed) as AufgabeT;
    assert.equal(a.eingabe.art, "bitzeilen");
    assert.equal(a.eingabe.bitProPixel, 2);
    const b = a.eingabe.breite!;
    const h = a.eingabe.zeilen!;
    formen.add(`${b}x${h}`);
    const bits = a.erwartet[0];
    assert.equal(bits.length, 2 * b * h);
    const r = bitsZuRaster(bits, b, 2)!;
    for (let s = 0; s <= 3; s++) assert.ok(r.pixel.includes(s), "jede Stufe kommt vor");
    const zeilen = rasterZeilen(r);
    assert.ok(pruefeAufgabe(a, { text: zeilen.join(" ") }).richtig);
    assert.ok(pruefeAufgabe(a, { text: bits }).richtig);
    // hell und dunkel vertauscht (00 <-> 11)
    const invers = [...bits].map((c) => (c === "0" ? "1" : "0")).join("");
    assert.equal(pruefeAufgabe(a, { text: invers }).fehlercode, "raster-vertauscht");
    // hellgrau und dunkelgrau vertauscht
    const grau = rasterZuBits({ ...r, pixel: r.pixel.map((w) => (w === 1 ? 2 : w === 2 ? 1 : w)) });
    const pg = pruefeAufgabe(a, { text: grau });
    assert.equal(pg.fehlercode, "grautoene-vertauscht");
    assert.equal(fehlerArt(a, pg)?.tag, "Hellgrau und dunkelgrau vertauscht");
    // ein Bit pro Pixel geschrieben
    assert.equal(pruefeAufgabe(a, { text: [...bits].filter((_, i) => i % 2 === 0).join("") }).fehlercode, "laenge-falsch");
    // eine Zeile falsch
    const kaputt = [...zeilen];
    kaputt[0] = zeilen[0].slice(0, -1) + (zeilen[0].endsWith("0") ? "1" : "0");
    const pz = pruefeAufgabe(a, { text: kaputt.join(" ") });
    assert.ok(!pz.richtig);
    assert.equal(pz.fehlercode, "stufe-falsch");
    assert.match(pz.hinweis ?? "", /^Zeile 1 stimmt noch nicht\./);
  }
  assert.ok(formen.size >= 3);
});

test("bk2-stufen-und-bit: Lösung richtig, Varianten, Rückmeldungen für Bit und Stufen verwechselt", () => {
  const varianten = new Set<string>();
  const codes = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("bk2-stufen-und-bit", seed) as AufgabeB;
    varianten.add(a.loesung.join(","));
    assert.ok(pruefeAufgabe(a, { luecken: [...a.loesung] }).richtig, `Lösung ${a.loesung}`);
    for (const w of a.loesung) assert.ok(a.wortliste.includes(w), `${w} fehlt in der Wortliste`);
    assert.equal(new Set(a.wortliste).size, a.wortliste.length);
    const luecken = stufenLuecken(seed);
    assert.equal(luecken.length, a.loesung.length);
    const stufe = luecken.findIndex((l) => l.art === "stufen" && l.bit >= 3);
    if (stufe >= 0) {
      const l = luecken[stufe] as { bit: number };
      const falsch = (wert: string) => a.loesung.map((w, i) => (i === stufe ? wert : w));
      const p1 = pruefeAufgabe(a, { luecken: falsch(String(l.bit)) });
      assert.equal(p1.fehlercode, "bit-statt-stufen");
      if (2 * l.bit !== 2 ** l.bit && !a.loesung.includes(String(2 * l.bit)) || a.wortliste.includes(String(2 * l.bit))) {
        const p2 = pruefeAufgabe(a, { luecken: falsch(String(2 * l.bit)) });
        assert.equal(p2.fehlercode, "bit-mal-zwei");
        codes.add(p2.fehlercode!);
      }
      codes.add(p1.fehlercode!);
    }
    const bit = luecken.findIndex((l) => l.art === "bit");
    if (bit >= 0) {
      const l = luecken[bit] as { stufen: number };
      const p = pruefeAufgabe(a, { luecken: a.loesung.map((w, i) => (i === bit ? String(l.stufen) : w)) });
      assert.equal(p.fehlercode, "stufen-statt-bit");
      assert.equal(fehlerArt(a, p)?.tag, "Zahl der Stufen statt der Bit");
      codes.add(p.fehlercode!);
    }
    const byte = luecken.findIndex((l) => l.art === "byte");
    if (byte >= 0) {
      const p = pruefeAufgabe(a, { luecken: a.loesung.map((w, i) => (i === byte ? "8" : w)) });
      assert.equal(p.fehlercode, "byte-statt-bit");
      codes.add(p.fehlercode!);
    }
    const wort = luecken.findIndex((l) => l.art === "wort");
    if (wort >= 0) assert.equal(pruefeAufgabe(a, { luecken: a.loesung.map((w, i) => (i === wort ? "halbiert" : w)) }).fehlercode, "verdoppeln-falsch");
    assert.equal(pruefeAufgabe(a, { luecken: [] }).fehlercode, "unvollstaendig");
  }
  assert.ok(varianten.size >= 12, `nur ${varianten.size} Varianten`);
  for (const c of ["bit-statt-stufen", "stufen-statt-bit", "byte-statt-bit"]) assert.ok(codes.has(c), c);
});

test("bk3-bildgroesse-bits: Rechnung, Wertebereich, Fragearten und Denkfehler", () => {
  const arten = new Set<string>();
  const codes = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("bk3-bildgroesse-bits", seed) as AufgabeT;
    const { breite: b, hoehe: h, bitProPixel: bpp, frage } = bildgroessePlan(seed);
    arten.add(`${frage}${bpp}`);
    assert.ok(b >= 20 && b <= 120 && h >= 10 && h <= 80, `${b}x${h}`);
    const bit = b * h * bpp;
    const soll = frage === "byte" ? bit / 8 : bit;
    assert.ok(Number.isInteger(soll) && soll <= 99999);
    assert.equal(a.erwartet[0], String(soll));
    assert.ok(a.auftrag.includes(`${b} Pixel breit`) && a.auftrag.includes(`${h} Pixel hoch`));
    assert.ok(pruefeAufgabe(a, { text: String(soll) }).richtig);
    assert.ok(pruefeAufgabe(a, { text: String(soll).replace(/\B(?=(\d{3})+(?!\d))/g, ".") }).richtig, "Tausenderpunkt");
    const code = (zahl: number) => {
      if (zahl === soll) return undefined; // zufällig die Lösung
      const p = pruefeAufgabe(a, { text: String(zahl) });
      assert.ok(!p.richtig);
      codes.add(p.fehlercode!);
      return p.fehlercode;
    };
    const summe = code(b + h);
    if (summe) assert.equal(summe, "summe-statt-produkt");
    if (frage === "byte") {
      assert.equal(code(bit), "byte-statt-bit");
      assert.equal(code(bit * 8), "mal-statt-durch-acht");
    } else if (bpp === 2) {
      assert.equal(code(b * h), "bit-pro-pixel-vergessen");
      if (Number.isInteger(bit / 8)) assert.equal(code(bit / 8), "byte-statt-bit");
    } else {
      assert.equal(code(2 * b * h), "bit-pro-pixel-falsch");
    }
    const p = pruefeAufgabe(a, { text: String(soll + 7) });
    assert.match(p.hinweis ?? "", /Rechne|Zahl|zu/);
    assert.ok(!(p.hinweis ?? "").includes(String(soll)), "Lösung nicht im Hinweis");
    assert.equal(pruefeAufgabe(a, { text: "" }).richtig, false);
  }
  assert.deepEqual([...arten].sort(), ["bit1", "bit2", "byte1"]);
  for (const c of ["summe-statt-produkt", "bit-pro-pixel-vergessen", "byte-statt-bit", "mal-statt-durch-acht", "bit-pro-pixel-falsch"]) assert.ok(codes.has(c), c);
});

test("Vielfalt: viele verschiedene Aufgaben je Übung", () => {
  for (const id of IDS) {
    const menge = new Set(SEEDS.map((s) => JSON.stringify({ ...gen(id, s), seed: 0 })));
    assert.ok(menge.size >= (id === "bk2-stufen-und-bit" ? 4 : 15), `${id}: ${menge.size}`);
  }
});
