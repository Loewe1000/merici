// RG3 „Der Hex-Detektiv“ – npx tsx --test server/tests/kodier-hexdetektiv.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import type { AufgabeS } from "../../src/content/kodier/aufgaben.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { kodierAbschnitt } from "../../src/content/kodier/defs.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";

const ID = "rg3-hex-detektiv";
const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7 + 1);
const gen = (seed: number): AufgabeS => KATALOG.find((e) => e.id === ID)!.generator(seed) as AufgabeS;

function ohneUndefined(wert: unknown, pfad: string): void {
  if (wert === undefined) assert.fail(`undefined bei ${pfad}`);
  if (wert && typeof wert === "object") for (const [k, v] of Object.entries(wert)) ohneUndefined(v, `${pfad}.${k}`);
}

const hexGueltig = (t: string) => /^#[0-9A-F]{6}$/.test(t);
const dezGueltig = (t: string) => {
  const w = t.split(",").map((x) => Number(x.trim()));
  return w.length === 3 && w.every((x) => Number.isInteger(x) && x >= 0 && x <= 255);
};
const gueltig = (t: string) => (t.startsWith("#") ? hexGueltig(t) : dezGueltig(t));

test("Der Hex-Detektiv steht in Farbkodierung (RG3, Format S)", () => {
  const e = KATALOG.find((x) => x.id === ID)!;
  assert.equal(e.format, "S");
  assert.equal(e.kompetenz, "RG3");
  assert.equal(kodierAbschnitt(e), "Farbkodierung (RGB und Hex-Farbcodes)");
});

test("Genau eine Antwort passt zur Frage, die Lösung wird erkannt", () => {
  const fehlerarten = new Set<string>();
  const modi = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen(seed);
    assert.equal(a.optionen.length, 4);
    assert.equal(new Set(a.optionen.map((o) => o.text)).size, 4, "doppelte Codes");
    const sucheGueltig = a.reiz.art === "text" && a.reiz.text.includes("ist gültig");
    modi.add(sucheGueltig ? "gueltig" : "ungueltig");
    const passend = a.optionen.filter((o) => gueltig(o.text) === sucheGueltig);
    assert.equal(passend.length, 1, `${seed}: ${a.optionen.map((o) => o.text).join(" | ")}`);
    assert.equal(passend[0].id, a.richtig);
    assert.ok(pruefeAufgabe(a, { wahl: a.richtig }).richtig);
    for (const o of a.optionen) {
      if (o.id === a.richtig) {
        assert.equal(o.hinweis, undefined);
        continue;
      }
      assert.ok(o.hinweis && o.fehlercode, `${seed}: Hinweis fehlt`);
      fehlerarten.add(o.fehlercode!);
      const p = pruefeAufgabe(a, { wahl: o.id });
      assert.ok(!p.richtig);
      assert.equal(p.fehlercode, o.fehlercode);
      assert.equal(p.hinweis, o.hinweis);
    }
  }
  assert.deepEqual([...modi].sort(), ["gueltig", "ungueltig"]);
  for (const code of ["hexcode-buchstabe-ueber-f", "hexcode-zu-kurz", "hexcode-zu-lang", "hexcode-gueltig-gewaehlt"]) {
    assert.ok(fehlerarten.has(code), `Fehlercode ${code} kommt nie vor`);
  }
});

test("Ungültige Codes verletzen die Regel, die der Hinweis nennt", () => {
  for (const seed of SEEDS) {
    const a = gen(seed);
    for (const o of a.optionen) {
      if (o.id === a.richtig || !o.text.startsWith("#") || gueltig(o.text)) continue;
      const rest = o.text.slice(1);
      if (o.fehlercode === "hexcode-zu-kurz") assert.equal(rest.length, 5);
      else if (o.fehlercode === "hexcode-zu-lang") assert.equal(rest.length, 7);
      else if (o.fehlercode === "hexcode-buchstabe-ueber-f") {
        assert.equal(rest.length, 6);
        assert.ok(/[G-Z]/.test(rest));
      } else assert.fail(`${seed}: ungültige Option ohne passenden Fehlercode ${o.fehlercode}`);
    }
  }
});

test("Die Falle mit führender Null und Doppelziffern kommt vor und ist gültig", () => {
  let nullVorn = 0;
  let doppelt = 0;
  for (const seed of SEEDS) {
    const a = gen(seed);
    for (const o of a.optionen) {
      if (!o.text.startsWith("#") || !hexGueltig(o.text) || o.id === a.richtig) continue;
      if (o.text[1] === "0") nullVorn++;
      if (/^#(.)\1(.)\2(.)\3$/.test(o.text)) doppelt++;
    }
  }
  assert.ok(nullVorn > 20);
  assert.ok(doppelt > 20);
});

test("Texte: keine Gedankenstriche, keine undefined-Felder, Tipps verschieden, Vielfalt über Seeds, Stichwörter kurz", () => {
  const auftraege = new Set<string>();
  const richtige = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen(seed);
    ohneUndefined(a, ID);
    assert.equal(new Set(a.tipps).size, 3);
    assert.ok(!/—| – /.test(JSON.stringify(a)), "Gedankenstrich");
    assert.ok(!/geheim|verschl/i.test(JSON.stringify(a)));
    auftraege.add(a.auftrag);
    richtige.add(a.optionen.find((o) => o.id === a.richtig)!.text);
    for (const o of a.optionen) {
      if (!o.fehlercode) continue;
      const art = fehlerArt(a, { richtig: false, fehlercode: o.fehlercode } as never)!;
      assert.ok(art.tag.length > 0 && art.tag.length <= 40, `${o.fehlercode}: Stichwort ${art.tag}`);
      assert.notEqual(art.tag, "Antwort falsch", `${o.fehlercode}: kein TAGS-Eintrag`);
    }
  }
  assert.ok(auftraege.size >= 4);
  assert.ok(richtige.size > 100);
});

test("Dieselbe Seed liefert dieselbe Aufgabe", () => {
  for (const seed of SEEDS.slice(0, 20)) assert.deepEqual(gen(seed), gen(seed));
});
