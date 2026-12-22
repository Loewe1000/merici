// Bildkodierung (Pixelwand): Bilder, Prüfung, Fehlerarten, Vielfalt – npx tsx --test server/tests/kodier-bild-neu.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { getBlockDef, locateBlock, taskFromSeed } from "../../src/content/index.ts";
import { KATALOG, KATALOG_THEMEN } from "../../src/content/kodier/katalog.ts";
import type { Aufgabe, AufgabeB, AufgabeE, AufgabeS, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { MOTIVE, motivRaster, unterscheidbar, zufallsbild } from "../../src/content/kodier/pixelbilder.ts";
import {
  bitsZuRaster,
  invertieren,
  nichtWeiss,
  rasterZeilen,
  rasterZuBits,
  spaltenweiseBits,
  spaltenweiseGemalt,
  spiegeln,
  type Raster,
} from "../../src/content/kodier/raster.ts";
import { anzeigeText, antwortText, fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { zufall } from "../../src/content/kodier/zufall.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 5 + 1);
const IDS = ["bk1-bild-ausmalen", "bk1-bitfolge-schreiben", "bk1-breite-waehlen", "bk2-graustufen-ausmalen", "bk3-bildgroesse-luecken"] as const;

const aufgabe = (id: string, seed: number): Aufgabe => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as Aufgabe;
const ohneSeed = (a: Aufgabe): string => JSON.stringify({ ...a, seed: 0 });

/** Findet jedes Feld mit dem Wert undefined (Aufgaben-Daten müssen JSON-tauglich und vollständig sein) */
function undefinierte(wert: unknown, pfad = ""): string[] {
  if (wert === undefined) return [pfad];
  if (Array.isArray(wert)) return wert.flatMap((w, i) => undefinierte(w, `${pfad}[${i}]`));
  if (wert && typeof wert === "object") return Object.entries(wert).flatMap(([k, v]) => undefinierte(v, `${pfad}.${k}`));
  return [];
}

test("Bildkodierung: Katalog, Kompetenzen und Unterkapitel", () => {
  const thema = KATALOG_THEMEN.find((t) => t.id === "pixelwand");
  assert.deepEqual(thema?.kompetenzen.map((k) => k.id), ["BK1", "BK2", "BK3"]);
  for (const id of IDS) {
    const e = KATALOG.find((x) => x.id === id);
    assert.ok(e, id);
    assert.equal(e.station, "Pixelwand");
    assert.equal(locateBlock(id)?.section.title, "Bildkodierung", id);
  }
  assert.equal(locateBlock("bk1-bild-ausmalen")?.section.number, "1.10", "Bildkodierung steht als 1.10 ganz am Ende");
});

test("Raster: Rundlauf, Spiegeln, Invertieren, spaltenweise", () => {
  for (const m of MOTIVE) {
    const r = motivRaster(m);
    assert.equal(r.breite, 8);
    assert.equal(r.hoehe, 6);
    assert.ok(m.zeilen.every((z) => z.length === 8), m.id);
    assert.deepEqual(bitsZuRaster(rasterZuBits(r), 8, 1), r, m.id);
    assert.deepEqual(rasterZeilen(r).join(""), rasterZuBits(r));
    assert.deepEqual(spiegeln(spiegeln(r)), r);
    assert.deepEqual(invertieren(invertieren(r)), r);
    assert.ok(unterscheidbar(r), `${m.id}: zeilen- und spaltenweise Folge müssen verschieden sein`);
    assert.notEqual(spaltenweiseBits(r), rasterZuBits(r));
  }
  assert.equal(bitsZuRaster("0101", 3, 1), null, "Länge geht nicht auf");
  assert.equal(bitsZuRaster("01x1", 2, 1), null);
  const grau = bitsZuRaster("0001101100011011", 2, 2)!;
  assert.deepEqual(grau.pixel, [0, 1, 2, 3, 0, 1, 2, 3]);
  assert.equal(grau.hoehe, 4);
  assert.deepEqual(invertieren(grau).pixel, [3, 2, 1, 0, 3, 2, 1, 0]);
});

test("Zufallsbild: Regeln für Schwarzweiß und vier Stufen", () => {
  for (let seed = 1; seed <= 80; seed++) {
    const z = zufall(seed);
    for (const [b, h] of [[4, 4], [5, 4], [6, 5], [8, 6]] as const) {
      const r = zufallsbild(z, b, h, 1);
      assert.ok(unterscheidbar(r), `${b}x${h} seed ${seed}`);
      const schwarz = nichtWeiss(r.pixel);
      assert.ok(schwarz >= 0.35 * b * h && schwarz <= 0.65 * b * h, `${b}x${h} seed ${seed}: Schwarzanteil`);
    }
    for (const [b, h] of [[3, 3], [4, 3], [5, 4], [5, 6]] as const) {
      const r = zufallsbild(z, b, h, 2);
      for (const stufe of [0, 1, 2, 3]) assert.ok(r.pixel.includes(stufe), `${b}x${h} seed ${seed}: Stufe ${stufe} fehlt`);
    }
  }
});

test("Alle Bild-Übungen: Daten ohne undefined, keine Gedankenstriche, Zählweise im Auftrag, Tipps verschieden", () => {
  for (const id of IDS) {
    for (const seed of SEEDS) {
      const a = aufgabe(id, seed);
      assert.deepEqual(undefinierte(a), [], `${id} seed ${seed}`);
      assert.equal(new Set(a.tipps).size, 3, `${id} seed ${seed}: Tipps gleich`);
      const text = JSON.stringify([a.titel, a.auftrag, a.tipps, a.erklaerung]);
      assert.ok(!/—| – |Falsch|geheim|verschlüssel|Kilobyte/i.test(text), `${id}: ${text}`);
      if (id !== "bk3-bildgroesse-luecken") assert.match(`${a.auftrag} ${a.regel?.schritte.join(" ") ?? ""}`, /Weiß ist 0, schwarz ist 1|0 heißt weiß, 1 heißt schwarz|00 weiß, 01 hellgrau, 10 dunkelgrau, 11 schwarz/, id);
      assert.deepEqual(JSON.parse(JSON.stringify(a)), a, `${id}: JSON-Roundtrip`);
    }
  }
});

test("Alle Bild-Übungen: Lösung richtig, falsche Antwort mit Fehlerart und Stichwort", () => {
  for (const id of IDS) {
    for (const seed of SEEDS) {
      const a = aufgabe(id, seed);
      assert.ok(pruefeEingaben(a, richtigeAntwort(a)).richtig, `${id} seed ${seed}`);
      for (const variante of [0, 1, 2]) {
        const p = pruefeEingaben(a, falscheAntwort(a, variante));
        assert.equal(p.richtig, false);
        const art = fehlerArt(a, p);
        assert.ok(art && art.tag !== "Antwort falsch", `${id} seed ${seed}: Fehlerart ${p.fehlercode}`);
      }
    }
  }
});

test("Vielfalt: viele verschiedene Aufgaben je Übung", () => {
  for (const id of IDS) {
    const inhalte = new Set(SEEDS.map((s) => ohneSeed(aufgabe(id, s))));
    assert.ok(inhalte.size >= 40, `${id}: nur ${inhalte.size} verschiedene Aufgaben in ${SEEDS.length} Seeds`);
  }
  const formen = new Set(SEEDS.map((s) => (aufgabe("bk1-bild-ausmalen", s) as AufgabeE).raster!.breite));
  assert.ok(formen.size >= 3, "mehrere Breiten");
  const motive = new Set(SEEDS.map((s) => (aufgabe("bk1-breite-waehlen", s) as AufgabeS).auftrag.split(" gespeichert")[0]));
  assert.ok(motive.size >= 5, "mehrere Motive");
});

test("bk1-bild-ausmalen: Zielbild nie leer, Start ist nie die Lösung, Bitfolge passt, Breite im Auftrag", () => {
  for (const seed of SEEDS) {
    const a = aufgabe("bk1-bild-ausmalen", seed) as AufgabeE;
    const r = a.raster!;
    assert.ok(nichtWeiss(r.pixel) >= 3, `seed ${seed}: Zielbild zu leer`);
    assert.equal(a.bitfolge, rasterZuBits(r));
    assert.match(a.auftrag, new RegExp(`${r.breite} Pixel breit`));
    assert.equal(pruefeEingaben(a, { pixel: new Array(r.pixel.length).fill(0) }).richtig, false, "leeres Bild ist nie die Lösung");
    assert.equal(a.rasterStart, undefined);
  }
});

test("bk1-bild-ausmalen: Vertauschung, spaltenweise und Versatz werden erkannt", () => {
  for (const seed of SEEDS) {
    const a = aufgabe("bk1-bild-ausmalen", seed) as AufgabeE;
    const r = a.raster!;
    assert.equal(pruefeEingaben(a, { pixel: [...invertieren(r).pixel] }).fehlercode, "raster-vertauscht", `seed ${seed}`);
    assert.equal(pruefeEingaben(a, { pixel: [...spaltenweiseGemalt(r).pixel] }).fehlercode, "raster-spaltenweise", `seed ${seed}`);
    // ein Pixel übersprungen: alles danach rückt eins nach vorn
    const n = r.pixel.length;
    const erste = r.pixel.findIndex((w, i) => i < n - 3 && w !== r.pixel[i + 1]);
    if (erste >= 0 && erste < n - 4) {
      const versetzt = [...r.pixel.slice(0, erste), ...r.pixel.slice(erste + 1), 0];
      const p = pruefeEingaben(a, { pixel: versetzt });
      assert.ok(["raster-versatz", "bild-falsch", "raster-vertauscht", "raster-spaltenweise"].includes(p.fehlercode ?? ""), `seed ${seed}: ${p.fehlercode}`);
    }
    // ein Pixel falsch: Zeile wird genannt, kein Pixelort
    const falsch = [...r.pixel];
    falsch[0] = 1 - falsch[0];
    const p = pruefeEingaben(a, { pixel: falsch });
    assert.equal(p.richtig, false);
    assert.match(p.hinweis ?? "", /Zeile 1 stimmt noch nicht/);
    assert.ok(!/Spalte|Pixel \d/.test(p.hinweis ?? ""), "kein Pixelort");
  }
});

test("bk1-bitfolge-schreiben: richtig mit und ohne Zeilentrennung, Vertauschung, spaltenweise, Länge, Zeile", () => {
  for (const seed of SEEDS) {
    const a = aufgabe("bk1-bitfolge-schreiben", seed) as AufgabeT;
    const reiz = a.reiz[0];
    assert.equal(reiz.art, "raster");
    if (reiz.art !== "raster") continue;
    const r: Raster = reiz.raster;
    const bits = rasterZuBits(r);
    assert.deepEqual(a.erwartet, [bits]);
    assert.equal(a.eingabe.art, "bitzeilen");
    assert.notEqual(spaltenweiseBits(r), bits, "Zeilen- und Spaltenfolge verschieden");
    assert.ok(nichtWeiss(r.pixel) >= 3);
    const mitZeilen = rasterZeilen(r).join(" ");
    assert.ok(pruefeEingaben(a, { text: mitZeilen }).richtig, "mit Zeilentrennung");
    assert.ok(pruefeEingaben(a, { text: bits }).richtig, "ohne Trennung");
    assert.equal(pruefeEingaben(a, { text: rasterZuBits(invertieren(r)) }).fehlercode, "raster-vertauscht");
    assert.equal(pruefeEingaben(a, { text: spaltenweiseBits(r) }).fehlercode, "raster-spaltenweise");
    // eine Zeile zu kurz
    const zeilen = rasterZeilen(r);
    const kurz = [zeilen[0].slice(1), ...zeilen.slice(1)].join(" ");
    const kurzP = pruefeEingaben(a, { text: kurz });
    assert.equal(kurzP.fehlercode, "laenge-falsch");
    assert.match(kurzP.hinweis ?? "", new RegExp(`Zeile 1 hat ${r.breite - 1} Ziffern, es müssen ${r.breite} sein`));
    // ein Bit in Zeile 2 gekippt
    const gekippt = [...zeilen];
    gekippt[1] = (gekippt[1][0] === "0" ? "1" : "0") + gekippt[1].slice(1);
    const zeileP = pruefeEingaben(a, { text: gekippt.join(" ") });
    assert.equal(zeileP.fehlercode, "zeile-falsch");
    assert.match(zeileP.hinweis ?? "", /Zeile 2 stimmt noch nicht/);
    assert.equal(pruefeEingaben(a, { text: bits.replace(/0/g, "x") }).fehlercode, "bit-zeichen");
  }
});

test("bk1-breite-waehlen: genau eine Breite ergibt das genannte Bild, Ablenker haben Hinweis und Fehlercode", () => {
  for (const seed of SEEDS) {
    const a = aufgabe("bk1-breite-waehlen", seed) as AufgabeS;
    assert.equal(a.optionen.length, 4);
    assert.equal(a.reiz.art, "bitstrom");
    if (a.reiz.art !== "bitstrom") continue;
    const bits = a.reiz.bits;
    const breiten = a.optionen.map((o) => (o.anzeige.art === "raster" ? o.anzeige.raster.breite : -1));
    assert.equal(new Set(breiten).size, 4, "vier verschiedene Breiten");
    assert.ok(breiten.every((b) => bits.length % b === 0), "jede Breite geht auf");
    const richtig = a.optionen.find((o) => o.id === a.richtig)!;
    assert.ok(richtig.anzeige.art === "raster");
    const motiv = MOTIVE.map(motivRaster).find((m) => rasterZuBits(m) === bits);
    assert.ok(motiv, "die Folge ist ein Motiv der Bibliothek");
    if (richtig.anzeige.art === "raster") assert.deepEqual(richtig.anzeige.raster, motiv);
    for (const o of a.optionen) {
      if (o.id === a.richtig) continue;
      assert.equal(o.fehlercode, "breite-falsch");
      assert.ok(o.hinweis && o.hinweis.length > 20);
      if (o.anzeige.art === "raster") {
        assert.equal(rasterZuBits(o.anzeige.raster), bits, "dieselben Ziffern");
        assert.notEqual(o.anzeige.raster.breite, motiv!.breite);
      }
      const p = pruefeEingaben(a, { wahl: o.id });
      assert.equal(p.fehlercode, "breite-falsch");
      assert.equal(p.hinweis, o.hinweis);
    }
  }
});

test("bk2-graustufen-ausmalen: Zweierblöcke, vier Stufen, Vertauschung und verrutschte Blöcke werden erkannt", () => {
  for (const seed of SEEDS) {
    const a = aufgabe("bk2-graustufen-ausmalen", seed) as AufgabeE;
    const r = a.raster!;
    assert.equal(r.bitProPixel, 2);
    assert.equal(a.bitfolge, rasterZuBits(r));
    assert.equal(a.bitfolge!.length, r.breite * r.hoehe * 2);
    for (const stufe of [0, 1, 2, 3]) assert.ok(r.pixel.includes(stufe), `Stufe ${stufe}`);
    assert.equal(pruefeEingaben(a, { pixel: [...invertieren(r).pixel] }).fehlercode, "raster-vertauscht");
    assert.equal(pruefeEingaben(a, { pixel: [...spaltenweiseGemalt(r).pixel] }).fehlercode, "raster-spaltenweise");
    // um ein Bit verschoben gelesen
    const bits = a.bitfolge!;
    const verrutscht = Array.from({ length: r.pixel.length }, (_, i) => parseInt((bits.slice(2 * i + 1, 2 * i + 3) + "0").slice(0, 2), 2));
    if (verrutscht.slice(0, -1).some((w, i) => w !== r.pixel[i])) {
      assert.equal(pruefeEingaben(a, { pixel: verrutscht }).fehlercode, "zweierblock-verrutscht", `seed ${seed}`);
    }
    const falsch = [...r.pixel];
    falsch[0] = (falsch[0] + 1) % 4;
    assert.equal(pruefeEingaben(a, { pixel: falsch }).fehlercode, "stufe-falsch");
    assert.match(a.regel!.schritte.join(" "), /00 weiß, 01 hellgrau, 10 dunkelgrau, 11 schwarz/);
    // der dritte Tipp nennt zwei Blöcke, aber nie das ganze Bild
    assert.ok(!a.tipps[2].includes(bits));
  }
});

test("bk3-bildgroesse-luecken: Rechnung stimmt, typische Denkfehler bekommen ihren Fehlercode", () => {
  const gesehen = new Set<string>();
  for (const seed of SEEDS) {
    const a = aufgabe("bk3-bildgroesse-luecken", seed) as AufgabeB;
    const zahl = (s: string) => Number(s.replace(/\s| /g, ""));
    const [b, h, pixel, bit] = a.loesung.map(zahl);
    assert.equal(pixel, b * h);
    const bpp = /Jedes Pixel braucht 2 Bit/.test(a.teile.join("")) ? 2 : 1;
    assert.equal(bit, pixel * bpp);
    assert.equal(new Set(a.wortliste).size, a.wortliste.length, "keine doppelten Wörter");
    for (const w of a.loesung) assert.ok(a.wortliste.includes(w), `Wort ${w} fehlt in der Liste`);
    const mitByte = a.loesung.length > 4;
    if (mitByte) assert.equal(zahl(a.loesung[4]), bit / 8);
    assert.ok(!/Kilobyte|KB/.test(JSON.stringify(a)));
    // Summe statt Produkt
    const summe = String(b + h);
    if (a.wortliste.includes(summe) && b + h !== pixel) {
      const p = pruefeEingaben(a, { luecken: [a.loesung[0], a.loesung[1], summe, a.loesung[3], ...a.loesung.slice(4)] });
      assert.equal(p.fehlercode, "summe-statt-produkt");
      assert.match(p.hinweis ?? "", /multipliziert/);
      gesehen.add(p.fehlercode!);
    }
    // Bit je Pixel vergessen
    if (bpp === 2) {
      const p = pruefeEingaben(a, { luecken: [a.loesung[0], a.loesung[1], a.loesung[2], a.loesung[2], ...a.loesung.slice(4)] });
      assert.equal(p.fehlercode, "bit-pro-pixel-vergessen");
      gesehen.add(p.fehlercode!);
    }
    // Byte statt Bit
    if (mitByte) {
      const p = pruefeEingaben(a, { luecken: [a.loesung[0], a.loesung[1], a.loesung[2], a.loesung[3], a.loesung[3]] });
      assert.equal(p.fehlercode, "byte-statt-bit");
      gesehen.add(p.fehlercode!);
    }
    const bild = a.buehne;
    if (bild.art === "raster") {
      assert.equal(bild.raster.breite, b);
      assert.equal(bild.raster.hoehe, h);
    } else {
      assert.equal(b, 1920);
      assert.equal(zahl(a.loesung[3]), 2073600);
      assert.ok(a.wortliste.some((w) => zahl(w) === 207360) && a.wortliste.some((w) => zahl(w) === 20736000));
    }
  }
  assert.deepEqual([...gesehen].sort(), ["bit-pro-pixel-vergessen", "byte-statt-bit", "summe-statt-produkt"]);
});

test("Anzeigetexte und Zusammenfassung der Bild-Übungen", () => {
  const a = aufgabe("bk1-bild-ausmalen", 3) as AufgabeE;
  const antwort = richtigeAntwort(a);
  assert.equal(antwortText(a, antwort), `Bild ${a.bitfolge}`);
  assert.match(anzeigeText({ art: "raster", raster: a.raster! }), /^Bild \d+ mal \d+, 1 Bit je Pixel: [01]+$/);
  assert.equal(anzeigeText({ art: "bitstrom", bits: "0101" }), "0101");
});
