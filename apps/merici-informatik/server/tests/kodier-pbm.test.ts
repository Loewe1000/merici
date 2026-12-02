// Bildkodierung P3: bk3-pbm-lesen (Die Bilddatei lesen)
// npx tsx --test server/tests/kodier-pbm.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import type { AufgabeS } from "../../src/content/kodier/aufgaben.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { kodierAbschnitt } from "../../src/content/kodier/defs.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { pbmPlan, type PbmFrage } from "../../src/content/kodier/bildGeneratoren3.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";

const SEEDS = Array.from({ length: 120 }, (_, i) => i * 7 + 1);
const eintrag = KATALOG.find((e) => e.id === "bk3-pbm-lesen")!;
const gen = (seed: number) => eintrag.generator(seed) as AufgabeS;

function ohneUndefined(wert: unknown, pfad: string): void {
  if (wert === undefined) assert.fail(`undefined bei ${pfad}`);
  if (wert && typeof wert === "object") for (const [k, v] of Object.entries(wert)) ohneUndefined(v, `${pfad}.${k}`);
}

test("Katalog: Format S, BK3, Unterkapitel Bildkodierung", () => {
  assert.ok(eintrag);
  assert.equal(eintrag.format, "S");
  assert.equal(eintrag.kompetenz, "BK3");
  assert.equal(kodierAbschnitt(eintrag), "Bildkodierung");
});

test("Alle Seeds: Dateitext, vier verschiedene Optionen, Tipps, Texte ohne verbotene Wörter", () => {
  const fragen = new Set<PbmFrage>();
  for (const seed of SEEDS) {
    const a = gen(seed);
    ohneUndefined(a, "pbm");
    fragen.add(pbmPlan(seed).frage);
    assert.equal(a.reiz.art, "text");
    const zeilen = a.reiz.art === "text" ? a.reiz.text.split("\n") : [];
    assert.equal(zeilen[0], "P1");
    assert.match(zeilen[1], /^\d+ \d+$/);
    assert.ok(zeilen.slice(2).every((z) => /^[01]+$/.test(z)));
    assert.equal(a.optionen.length, 4);
    assert.equal(new Set(a.optionen.map((o) => o.id)).size, 4, `Seed ${seed}: Options-ids`);
    assert.equal(new Set(a.optionen.map((o) => o.text)).size, 4, `Seed ${seed}: Options-Texte`);
    assert.equal(new Set(a.tipps).size, 3);
    assert.match(a.auftrag, /Weiß ist 0, schwarz ist 1/);
    assert.ok(!/—| – |Kilobyte|KB|verschlüssel|geheim/i.test(JSON.stringify(a)), "verbotener Text");
    // jede falsche Option hat eigenen Hinweis und Fehlercode
    const codes = a.optionen.filter((o) => o.id !== a.richtig).map((o) => o.fehlercode);
    assert.ok(codes.every((c) => c && c.startsWith("pbm-")), `Seed ${seed}: Fehlercodes`);
    assert.equal(new Set(codes).size, 3);
    assert.ok(a.optionen.filter((o) => o.id !== a.richtig).every((o) => o.hinweis));
    assert.ok(a.optionen.find((o) => o.id === a.richtig && !o.hinweis && !o.fehlercode));
  }
  assert.equal(fragen.size, 5, "alle fünf Fragen kommen vor");
});

test("Die richtige Option stimmt mit der Datei überein", () => {
  for (const seed of SEEDS) {
    const a = gen(seed);
    const plan = pbmPlan(seed);
    const zeilen = a.reiz.art === "text" ? a.reiz.text.split("\n") : [];
    const [b, h] = zeilen[1].split(" ").map(Number);
    assert.equal(b, plan.breite);
    assert.equal(h, plan.hoehe);
    const pixelzeilen = zeilen.slice(2);
    const ziffern = pixelzeilen.join("").length;
    if (plan.frage === "breite") assert.equal(Number(a.richtig), b);
    if (plan.frage === "zeilen") {
      assert.equal(Number(a.richtig), h);
      assert.equal(pixelzeilen.length, h);
    }
    if (plan.frage === "pixel") {
      assert.equal(Number(a.richtig), b * h);
      assert.equal(ziffern, b * h);
    }
    if (plan.frage === "bedeutung") assert.equal(a.optionen.find((o) => o.id === a.richtig)!.text, "Schwarzweißbild, 1 Bit je Pixel");
    if (plan.frage === "kopf") {
      assert.ok(ziffern !== b * h, "die Datei passt wirklich nicht zum Kopf");
      assert.ok(plan.defekt === "zeile-fehlt" ? pixelzeilen.length === h - 1 : pixelzeilen[h - 1].length === b - 1);
    } else {
      assert.ok(pixelzeilen.every((z) => z.length === b), "Pixelzeilen so breit wie der Kopf");
    }
  }
});

test("Richtige Antwort wird erkannt, jede falsche bekommt ihren Fehlercode und Hinweis", () => {
  for (const seed of SEEDS) {
    const a = gen(seed);
    assert.ok(pruefeAufgabe(a, { wahl: a.richtig }).richtig, `Seed ${seed}`);
    for (const o of a.optionen.filter((x) => x.id !== a.richtig)) {
      const p = pruefeAufgabe(a, { wahl: o.id });
      assert.equal(p.richtig, false);
      assert.equal(p.fehlercode, o.fehlercode);
      assert.equal(p.hinweis, o.hinweis);
      assert.ok(!p.hinweis?.includes("undefined"));
    }
    assert.equal(pruefeAufgabe(a, {}).richtig, false);
  }
});

test("Fehlercodes: Stichwort in TAGS (höchstens 40 Zeichen), keine Dopplung der Codes mit anderen Übungen", () => {
  const codes = new Set<string>();
  for (const seed of SEEDS) for (const o of gen(seed).optionen) if (o.fehlercode) codes.add(o.fehlercode);
  assert.equal(codes.size, 15);
  for (const c of codes) {
    const art = fehlerArt({ kompetenz: "BK3" }, { richtig: false, fehlercode: c, hinweis: "x" });
    assert.ok(art, c);
    assert.equal(art!.code, `kodier.bk3.${c}`);
    assert.ok(art!.tag.length > 0 && art!.tag.length <= 40, `${c}: ${art!.tag}`);
    assert.notEqual(art!.tag, "Antwort falsch", `${c}: Stichwort fehlt in TAGS`);
  }
  // kein Code kommt in einer anderen Übung des Katalogs vor
  for (const e of KATALOG) {
    if (e.id === "bk3-pbm-lesen" || e.format !== "S") continue;
    for (const seed of SEEDS.slice(0, 20)) {
      const a = e.generator(seed) as AufgabeS;
      for (const o of a.optionen) if (o.fehlercode && codes.has(o.fehlercode)) assert.fail(`${e.id} nutzt ${o.fehlercode}`);
    }
  }
});

test("Vielfalt: verschiedene Dateien und Größen über die Seeds", () => {
  const dateien = new Set(SEEDS.map((s) => (gen(s).reiz.art === "text" ? (gen(s).reiz as { text: string }).text : "")));
  assert.ok(dateien.size > 80, `${dateien.size} verschiedene Dateien`);
  const groessen = new Set(SEEDS.map((s) => `${pbmPlan(s).breite}x${pbmPlan(s).hoehe}`));
  assert.ok(groessen.size >= 6);
});
