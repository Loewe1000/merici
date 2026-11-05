// Farbkodierung Welle 3 (P2): rg1-wie-viele-farben (T), rg1-drei-bit-pixel (Z), rg3-grau-als-hex (T) – npx tsx --test server/tests/kodier-farbe-p2.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import type { AufgabeT, AufgabeZ } from "../../src/content/kodier/aufgaben.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { falscheAntwort, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";

const SEEDS = Array.from({ length: 150 }, (_, i) => i * 7 + 1);
const eintrag = (id: string) => KATALOG.find((e) => e.id === id)!;
const farben = eintrag("rg1-wie-viele-farben");
const pixel = eintrag("rg1-drei-bit-pixel");
const grau = eintrag("rg3-grau-als-hex");
const text = (a: AufgabeT, t: string) => pruefeAufgabe(a, { text: t });
const sauber = (a: { auftrag: string; tipps: readonly string[]; erklaerung: string }) => {
  assert.ok(!/[—–]/.test([a.auftrag, ...a.tipps, a.erklaerung].join(" ")), "keine Gedankenstriche");
  assert.equal(new Set(a.tipps).size, 3);
  for (const [k, v] of Object.entries(a)) assert.notEqual(v, undefined, k);
};

test("Einträge: Formate, Kompetenzen, Reihenfolge", () => {
  assert.deepEqual([farben.format, farben.kompetenz], ["T", "RG1"]);
  assert.deepEqual([pixel.format, pixel.kompetenz], ["Z", "RG1"]);
  assert.deepEqual([grau.format, grau.kompetenz], ["T", "RG3"]);
  assert.equal(pixel.reihenfolge, -1);
});

test("Wie viele Farben: Lösung richtig (auch mit Leerzeichen und Punkten), Vielfalt, 16 777 216 kommt vor", () => {
  const antworten = new Set<string>();
  for (const seed of SEEDS) {
    const a = farben.generator(seed) as AufgabeT;
    sauber(a);
    antworten.add(a.erwartet[0]);
    const n = Math.round(Math.log2(Number(a.erwartet[0])));
    assert.equal(n % 3, 0);
    assert.ok(pruefeAufgabe(a, richtigeAntwort(a)).richtig);
    assert.ok(!pruefeAufgabe(a, falscheAntwort(a)).richtig);
  }
  for (const z of ["8", "64", "512", "4096", "16777216"]) assert.ok(antworten.has(z), `${z} fehlt`);
  assert.ok(antworten.size >= 7, `nur ${antworten.size} Antworten`);
  const gross = SEEDS.map((s) => farben.generator(s) as AufgabeT).find((a) => a.erwartet[0] === "16777216")!;
  assert.ok(text(gross, "16 777 216").richtig);
  assert.ok(text(gross, "16.777.216").richtig);
  assert.match(gross.auftrag, /Taschenrechner/);
});

test("Wie viele Farben: Denkfehler bekommen ihren Fehlercode", () => {
  const gross = SEEDS.map((s) => farben.generator(s) as AufgabeT).find((a) => a.erwartet[0] === "16777216")!;
  const faelle: Array<[string, string]> = [
    ["768", "farben-addiert"],
    ["256", "nur-eine-lampe"],
    ["65536", "nur-zwei-lampen"],
    ["255", "stufe-null-vergessen"],
    ["16581375", "stufe-null-vergessen"],
    ["24", "schalter-gezaehlt"],
  ];
  for (const [eingabe, code] of faelle) {
    const p = text(gross, eingabe);
    assert.equal(p.fehlercode, code, eingabe);
    assert.ok(p.hinweis && !/[—–]/.test(p.hinweis));
    assert.notEqual(fehlerArt(gross, p)!.tag, "Antwort falsch");
  }
  const acht = SEEDS.map((s) => farben.generator(s) as AufgabeT).find((a) => a.erwartet[0] === "64")!;
  assert.equal(text(acht, "12").fehlercode, "farben-addiert");
  assert.equal(text(acht, "4").fehlercode, "nur-eine-lampe");
});

test("Drei Bit für ein Pixel: vier Paare, Mischfarbe dabei, höchstens zwei Extreme, beide Richtungen, Lösung richtig", () => {
  const richtungen = new Set<string>();
  const sehen = new Set<string>();
  for (const seed of SEEDS) {
    const a = pixel.generator(seed) as AufgabeZ;
    sauber(a);
    assert.equal(a.links.length, 4);
    assert.equal(a.rechts.length, 4);
    const farbLinks = a.links[0].anzeige.art === "farbe";
    richtungen.add(farbLinks ? "farbe-links" : "bits-links");
    const bitsKarten = (farbLinks ? a.rechts : a.links).map((k) => (k.anzeige.art === "text" ? k.anzeige.text : ""));
    assert.equal(new Set(bitsKarten).size, 4);
    assert.ok(bitsKarten.some((b) => ["110", "011", "101"].includes(b)));
    assert.ok(bitsKarten.filter((b) => b === "000" || b === "111").length <= 2);
    for (const k of farbLinks ? a.links : a.rechts) {
      assert.equal(k.anzeige.art, "farbe");
      if (k.anzeige.art === "farbe") {
        assert.equal(k.anzeige.zeigeZahlen, false);
        assert.ok(k.anzeige.name);
        assert.ok(k.anzeige.rgb.every((w) => w === 0 || w === 255));
      }
    }
    // Schwarz ist 0 und Weiß 255 (in RGB), also 000 Schwarz und 111 Weiß
    for (const k of farbLinks ? a.links : a.rechts) {
      if (k.anzeige.art === "farbe") {
        const bits = k.anzeige.rgb.map((w) => (w ? 1 : 0)).join("");
        if (bits === "000") assert.equal(k.anzeige.name, "Schwarz");
        if (bits === "111") assert.equal(k.anzeige.name, "Weiß");
        sehen.add(bits);
      }
    }
    assert.ok(pruefeAufgabe(a, richtigeAntwort(a)).richtig);
    assert.ok(!pruefeAufgabe(a, falscheAntwort(a)).richtig);
  }
  assert.equal(richtungen.size, 2);
  assert.equal(sehen.size, 8);
});

test("Drei Bit für ein Pixel: Rot und Blau vertauscht bekommt den Reihenfolge-Hinweis", () => {
  let getroffen = 0;
  for (const seed of SEEDS) {
    const a = pixel.generator(seed) as AufgabeZ;
    const bits = (k: AufgabeZ["links"][number]): string =>
      k.anzeige.art === "text" ? k.anzeige.text : k.anzeige.art === "farbe" ? k.anzeige.rgb.map((w) => (w ? 1 : 0)).join("") : "";
    const rechtsNachBits = new Map(a.rechts.map((k) => [bits(k), k.id]));
    const paare: Record<string, string> = {};
    let alleDa = true;
    for (const l of a.links) {
      const gedreht = [...bits(l)].reverse().join("");
      const ziel = rechtsNachBits.get(gedreht);
      if (!ziel) alleDa = false;
      else paare[l.id] = ziel;
    }
    if (!alleDa) continue;
    const verschieden = a.links.some((l) => bits(l) !== [...bits(l)].reverse().join(""));
    const p = pruefeAufgabe(a, { paare });
    if (!verschieden) continue;
    getroffen++;
    assert.equal(p.fehlercode, "bits-rueckwaerts");
    assert.match(p.hinweis!, /Rot steht links/);
  }
  assert.ok(getroffen >= 3, `nur ${getroffen} Fälle`);
  const a = pixel.generator(1) as AufgabeZ;
  const unvollstaendig = pruefeAufgabe(a, { paare: {} });
  assert.equal(unvollstaendig.fehlercode, "unvollstaendig");
});

test("Grau als Hex-Code: Lösung richtig (mit und ohne Raute, klein), leichte und schwere Fälle, 00 und FF kommen vor", () => {
  let leicht = 0, schwer = 0, schwarz = 0, weiss = 0;
  for (const seed of SEEDS) {
    const a = grau.generator(seed) as AufgabeT;
    sauber(a);
    assert.equal(a.eingabe.art, "hex");
    assert.match(a.erwartet[0], /^#([0-9A-F]{2})\1\1$/);
    const reiz = a.reiz[0];
    assert.equal(reiz.art, "farbe");
    const w = reiz.art === "farbe" ? reiz.rgb[0] : -1;
    assert.equal(parseInt(a.erwartet[0].slice(1, 3), 16), w);
    assert.match(a.auftrag, new RegExp(`${w}, ${w}, ${w}`));
    if (w === 0) schwarz++;
    else if (w === 255) weiss++;
    else if (w % 17 === 0) leicht++;
    else schwer++;
    assert.ok(pruefeAufgabe(a, richtigeAntwort(a)).richtig);
    assert.ok(text(a, a.erwartet[0].slice(1)).richtig);
    assert.ok(text(a, a.erwartet[0].toLowerCase()).richtig);
    assert.ok(!pruefeAufgabe(a, falscheAntwort(a)).richtig);
  }
  assert.ok(leicht > schwer && schwer > 5 && schwarz > 0 && weiss > 0, `${leicht} ${schwer} ${schwarz} ${weiss}`);
});

test("Grau als Hex-Code: Denkfehler bekommen ihren Fehlercode", () => {
  const codes = new Set<string>();
  for (const seed of SEEDS) {
    const a = grau.generator(seed) as AufgabeT;
    const block = a.erwartet[0].slice(1, 3);
    const w = parseInt(block, 16);
    const nur = text(a, block);
    assert.equal(nur.fehlercode, "block-nur-einmal");
    assert.equal(text(a, block + block).fehlercode, "block-nur-einmal");
    codes.add("block-nur-einmal");
    if (w >= 10) {
      assert.equal(text(a, String(w).repeat(3)).fehlercode, "block-dezimal");
      codes.add("block-dezimal");
    }
    if (block[0] !== block[1]) {
      const p = text(a, (block[1] + block[0]).repeat(3));
      assert.equal(p.fehlercode, "ziffern-vertauscht");
      assert.match(p.hinweis!, /16-mal/);
      codes.add("ziffern-vertauscht");
    }
    const ungleich = text(a, block + block + "00");
    if (block !== "00") {
      assert.equal(ungleich.fehlercode, "grau-bloecke-ungleich");
      codes.add("grau-bloecke-ungleich");
    }
    const falschBlock = text(a, ((w + 3) % 256).toString(16).padStart(2, "0").repeat(3));
    assert.equal(falschBlock.fehlercode, "block-falsch");
    codes.add("block-falsch");
    for (const p of [nur, falschBlock]) {
      assert.ok(p.hinweis && !/[—–]/.test(p.hinweis));
      assert.notEqual(fehlerArt(a, p)!.tag, "Antwort falsch");
    }
  }
  assert.deepEqual([...codes].sort(), ["block-dezimal", "block-falsch", "block-nur-einmal", "grau-bloecke-ungleich", "ziffern-vertauscht"]);
});
