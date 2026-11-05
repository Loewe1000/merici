// Baustein „Mehrzeichen-Einstellen“ und zc1-winker-wort-senden – npx tsx --test server/tests/kodier-mehrzeichen-neu.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import type { AufgabeE } from "../../src/content/kodier/aufgaben.ts";
import { WINKER, winkerBuchstabe } from "../../src/content/kodier/codes.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { istMehrzeichen, pruefeMehrzeichen, zeichenAnzahl, zeichenStimmt } from "../../src/content/kodier/mehrzeichen.ts";
import { anzeigeText, antwortText, fehlerArt, kodierSummary } from "../../src/content/kodier/zusammenfassung.ts";

const eintrag = KATALOG.find((e) => e.id === "zc1-winker-wort-senden")!;
const SEEDS = Array.from({ length: 80 }, (_, i) => i * 7 + 1);
const erzeuge = (seed: number) => eintrag.generator(seed) as AufgabeE;

test("Eintrag: Format E, ZC1, im Winker-Unterkapitel, vor dem Zuordnen", () => {
  assert.ok(eintrag);
  assert.equal(eintrag.format, "E");
  assert.equal(eintrag.kompetenz, "ZC1");
  assert.ok(eintrag.id.includes("winker"));
  assert.equal(eintrag.reihenfolge, 2.5);
});

test("Aufgabe: 2 bis 4 Buchstaben, kein Buchstabe doppelt hintereinander, Ziele aus der Tafel, keine undefined-Felder", () => {
  const laengen = new Set<number>();
  const woerter = new Set<string>();
  for (const seed of SEEDS) {
    const a = erzeuge(seed);
    assert.equal(a.geraet, "winker");
    assert.ok(istMehrzeichen(a));
    const wort = a.wort!;
    laengen.add(wort.length);
    woerter.add(wort);
    assert.ok(wort.length >= 2 && wort.length <= 4, wort);
    assert.equal(zeichenAnzahl(a), wort.length);
    for (let i = 1; i < wort.length; i++) assert.notEqual(wort[i], wort[i - 1], wort);
    assert.deepEqual(a.zielPaare, wort.split("").map((b) => WINKER[b]));
    for (const [k, v] of Object.entries(a)) assert.notEqual(v, undefined, k);
    assert.ok(a.auftrag.includes(wort));
    assert.ok(!/[—–]/.test([a.auftrag, ...a.tipps, a.erklaerung].join(" ")), "keine Gedankenstriche");
  }
  assert.deepEqual([...laengen].sort(), [2, 3, 4]);
  assert.ok(woerter.size >= 15, `Vielfalt: ${woerter.size}`);
});

test("Richtige Antwort wird erkannt, Lösung ist wiederholbar (gleicher Seed, gleiche Aufgabe)", () => {
  for (const seed of SEEDS) {
    const a = erzeuge(seed);
    assert.deepEqual(a, erzeuge(seed));
    assert.equal(pruefeEingaben(a, richtigeAntwort(a)).richtig, true, String(a.wort));
    assert.equal(pruefeEingaben(a, falscheAntwort(a, seed)).richtig, false, String(a.wort));
  }
});

test("Ein falsches Zeichen: Rückmeldung nennt genau dieses Zeichen, Fehlercode winker-wort-falsch", () => {
  const a = erzeuge(8);
  const richtig = richtigeAntwort(a).folge!.map((z) => [...(z as number[])]);
  for (let i = 0; i < richtig.length; i++) {
    const folge = richtig.map((z) => [...z]);
    folge[i] = [(Number(folge[i][0]) + 1) % 8, folge[i][1]];
    const p = pruefeEingaben(a, { folge });
    assert.equal(p.richtig, false);
    assert.equal(p.fehlercode, "winker-wort-falsch");
    assert.ok(p.hinweis!.startsWith(`Das ${i + 1}. Zeichen stimmt noch nicht.`), String(p.hinweis));
    assert.ok(!zeichenStimmt(a, folge, i));
  }
});

test("Mehrere falsche Zeichen: Nummern genannt, Details zum ersten; kein Zeichen richtig; Ruhestellung", () => {
  const a = erzeuge(3);
  const richtig = richtigeAntwort(a).folge!.map((z) => [...(z as number[])]);
  const n = richtig.length;
  const zwei = richtig.map((z, i) => (i === 0 || i === n - 1 ? [(Number(z[0]) + 2) % 8, (Number(z[1]) + 3) % 8] : z));
  const p = pruefeMehrzeichen(a, zwei);
  assert.ok(p.hinweis!.startsWith(`Das 1. und das ${n}. Zeichen stimmen noch nicht.`) || n === 2 || p.hinweis!.startsWith("Noch kein"), String(p.hinweis));
  const alle = pruefeMehrzeichen(a, richtig.map(() => [0, 0]));
  assert.equal(alle.richtig, false);
  assert.ok(alle.hinweis!.length > 0);
  // zu kurze Folge: fehlende Zeichen zählen als falsch
  assert.equal(pruefeMehrzeichen(a, [richtig[0]]).richtig, n === 1);
});

test("Gespiegeltes Zeichen bekommt den Armhinweis des Einzelbuchstabens", () => {
  // ein Wort mit einem Buchstaben, dessen Arme verschieden sind
  const a = SEEDS.map(erzeuge).find((x) => x.zielPaare!.some((p) => p[0] !== p[1]))!;
  const i = a.zielPaare!.findIndex((p) => p[0] !== p[1]);
  const folge = a.zielPaare!.map((p) => [...p]);
  folge[i] = [a.zielPaare![i][1], a.zielPaare![i][0]];
  const gezeigt = winkerBuchstabe(folge[i][0], folge[i][1]);
  const p = pruefeEingaben(a, { folge });
  assert.ok(p.hinweis!.includes("vertauscht") || (gezeigt && p.hinweis!.includes(gezeigt)), String(p.hinweis));
});

test("Protokolltexte: Antwort, Fehlerart, Zusammenfassung ohne Absturz", () => {
  const a = erzeuge(15);
  const text = antwortText(a, richtigeAntwort(a));
  assert.ok(text.includes(a.wort![0]), String(text));
  assert.equal(antwortText(a, {}), "");
  const falsch = falscheAntwort(a, 1);
  const art = fehlerArt(a, pruefeEingaben(a, falsch));
  assert.ok(art && art.tag.length > 0 && art.tag !== art.code, JSON.stringify(art));
  assert.ok(art!.tag.includes("gewinkt"));
  assert.equal(typeof anzeigeText({ art: "winker", folge: a.zielPaare! }), "string");
  assert.ok(kodierSummary);
});

test("Bestehendes Winker-Senden bleibt ein Einzelzeichen", () => {
  const e = KATALOG.find((x) => x.id === "zc1-winker-senden")!.generator(5) as AufgabeE;
  assert.equal(istMehrzeichen(e), false);
  assert.equal(e.zielPaare, undefined);
  assert.equal(pruefeEingaben(e, richtigeAntwort(e)).richtig, true);
});

test("Baustein trägt auch Braille-Zellen und Morse-Zeichen (für Welle 2)", () => {
  const basis = { id: "t", seed: 1, format: "E", station: "s", kompetenz: "ZC1", titel: "t", auftrag: "a", tipps: ["a", "b", "c"], erklaerung: "e", geraet: "braille", wort: "AB" } as const;
  const braille = { ...basis, zielZellen: [[1, 0, 0, 0, 0, 0], [1, 1, 0, 0, 0, 0]] } as unknown as AufgabeE;
  assert.equal(pruefeMehrzeichen(braille, [[1, 0, 0, 0, 0, 0], [1, 1, 0, 0, 0, 0]]).richtig, true);
  const pb = pruefeMehrzeichen(braille, [[1, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0]]);
  assert.equal(pb.fehlercode, "braille-zellen-falsch");
  assert.ok(pb.hinweis!.startsWith("Das 2. Zeichen stimmt noch nicht."), String(pb.hinweis));
  const morse = { ...basis, geraet: "morse", zielCodes: [".-", "-..."] } as unknown as AufgabeE;
  assert.equal(pruefeMehrzeichen(morse, [".-", " -... "]).richtig, true);
  const pm = pruefeMehrzeichen(morse, [".-", "-.."]);
  assert.equal(pm.fehlercode, "morse-satz-falsch");
  assert.ok(pm.hinweis!.startsWith("Das 2. Zeichen stimmt noch nicht."), String(pm.hinweis));
  assert.equal(pruefeEingaben(morse, richtigeAntwort(morse)).richtig, true);
  assert.equal(pruefeEingaben(braille, falscheAntwort(braille)).richtig, false);
});
