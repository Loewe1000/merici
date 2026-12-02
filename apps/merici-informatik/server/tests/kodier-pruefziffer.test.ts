// CK4 „Welche Prüfziffer passt?“ (ck4-pruefziffer-waehlen)
// npx tsx --test server/tests/kodier-pruefziffer.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { kodierAbschnitt } from "../../src/content/kodier/defs.ts";
import type { AufgabeS } from "../../src/content/kodier/aufgaben.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";

const ID = "ck4-pruefziffer-waehlen";
const SEEDS = Array.from({ length: 600 }, (_, i) => i * 3 + 1);
const eintrag = KATALOG.find((e) => e.id === ID)!;
const gen = (seed: number) => eintrag.generator(seed) as AufgabeS;
const waehle = (a: AufgabeS, id: string) => pruefeAufgabe(a, { wahl: id });
const ziffernAusAuftrag = (a: AufgabeS) => /Nummer: ([\d ]+) \?/.exec((a.reiz as { text: string }).text)![1].split(" ").map(Number);
const regelText = (a: AufgabeS) => a.regel?.schritte.join(" ") ?? "";
const summe = (z: number[]) => z.reduce((x, y) => x + y, 0);

test("Eintrag: Format S, CK4, Unterkapitel Fehler erkennen, nach dem Wiederholungscode", () => {
  assert.equal(eintrag.format, "S");
  assert.equal(eintrag.kompetenz, "CK4");
  assert.equal(kodierAbschnitt(eintrag), "Fehler erkennen");
  assert.equal(eintrag.reihenfolge, 6);
});

test("Lösung richtig, genau eine Option richtig, vier verschiedene Optionen, wiederholbar, keine undefined-Felder", () => {
  for (const seed of SEEDS) {
    const a = gen(seed);
    assert.deepEqual(a, gen(seed));
    assert.equal(a.optionen.length, 4);
    assert.equal(new Set(a.optionen.map((o) => o.text)).size, 4, `Seed ${seed}`);
    assert.equal(new Set(a.optionen.map((o) => o.id)).size, 4);
    assert.equal(waehle(a, a.richtig).richtig, true);
    const richtigeOptionen = a.optionen.filter((o) => waehle(a, o.id).richtig);
    assert.equal(richtigeOptionen.length, 1, `Seed ${seed}`);
    assert.equal(new Set(a.tipps).size, 3);
    for (const [k, v] of Object.entries(a)) assert.notEqual(v, undefined, k);
    for (const o of a.optionen) for (const [k, v] of Object.entries(o)) assert.notEqual(v, undefined, k);
  }
});

test("Die richtige Option stimmt mit dem Verfahren im Auftrag überein", () => {
  let quersumme = 0;
  let ergaenzen = 0;
  for (const seed of SEEDS) {
    const a = gen(seed);
    const s = summe(ziffernAusAuftrag(a));
    const soll = regelText(a).includes("letzte Ziffer der Quersumme") ? (quersumme++, s % 10) : (ergaenzen++, (10 - (s % 10)) % 10);
    const richtig = a.optionen.find((o) => o.id === a.richtig)!;
    assert.equal(richtig.text, String(soll), `Seed ${seed}`);
    assert.equal(richtig.hinweis, undefined);
  }
  assert.ok(quersumme > 100 && ergaenzen > 100, `${quersumme} / ${ergaenzen}`);
});

test("Jeder Ablenker hat seinen eigenen Hinweis und Fehlercode (vier Codes, mit Stichwort)", () => {
  const codes = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen(seed);
    const falsche = a.optionen.filter((o) => o.id !== a.richtig);
    assert.equal(falsche.length, 3);
    const eigene = new Set(falsche.map((o) => o.fehlercode));
    assert.equal(eigene.size, 3, `Seed ${seed}: Fehlercodes nicht verschieden`);
    assert.equal(new Set(falsche.map((o) => o.hinweis)).size, 3);
    for (const o of falsche) {
      const p = waehle(a, o.id);
      assert.equal(p.richtig, false);
      assert.equal(p.fehlercode, o.fehlercode);
      assert.equal(p.hinweis, o.hinweis);
      assert.match(p.fehlercode ?? "", /^pz-/);
      const art = fehlerArt(a, p)!;
      assert.notEqual(art.tag, "Antwort falsch");
      assert.ok(art.tag.length >= 3 && art.tag.length <= 40, art.tag);
      codes.add(o.fehlercode!);
    }
  }
  assert.deepEqual([...codes].sort(), ["pz-ganze-quersumme", "pz-nicht-ergaenzt", "pz-rechenfehler", "pz-ziffer-vergessen"]);
});

test("Ablenker entsprechen ihrem Denkfehler", () => {
  for (const seed of SEEDS) {
    const a = gen(seed);
    const ziffern = ziffernAusAuftrag(a);
    const s = summe(ziffern);
    const quersumme = regelText(a).includes("letzte Ziffer der Quersumme");
    for (const o of a.optionen) {
      if (o.fehlercode === "pz-ganze-quersumme") {
        assert.ok(quersumme);
        assert.equal(o.text, String(s));
        assert.ok(s >= 10);
      }
      if (o.fehlercode === "pz-nicht-ergaenzt") {
        assert.ok(!quersumme);
        assert.equal(o.text, String(s % 10));
      }
      if (o.fehlercode === "pz-ziffer-vergessen") {
        const moegliche = ziffern.filter((d) => d !== 0).map((d) => (quersumme ? (s - d) % 10 : (10 - ((s - d) % 10)) % 10));
        assert.ok(moegliche.includes(Number(o.text)), `Seed ${seed}`);
      }
      if (o.fehlercode === "pz-rechenfehler") {
        const moegliche = [-3, -2, -1, 1, 2, 3].map((e) => (quersumme ? (s + e) % 10 : (10 - ((s + e) % 10)) % 10));
        assert.ok(moegliche.includes(Number(o.text)), `Seed ${seed}`);
      }
    }
  }
});

test("Vielfalt über Seeds, Texte ohne Gedankenstriche und ohne Verschlüsselung, Rechnungen nach dem Doppelpunkt in eigener Zeile", () => {
  const nummern = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen(seed);
    nummern.add(ziffernAusAuftrag(a).join(""));
    const alles = [a.auftrag, regelText(a), ...a.tipps, a.erklaerung, ...a.optionen.map((o) => o.hinweis ?? "")].join(" ");
    assert.ok(!/[—–]| – /.test(alles), `Gedankenstrich Seed ${seed}`);
    assert.ok(!/geheim|verschlüssel|Chiffre/i.test(alles), `Verschlüsselung Seed ${seed}`);
    assert.ok(!/: \d[\d +−=]*\d?(\s|$)/.test(a.erklaerung.replace(/\n/g, "\n")) || !/: \d+ [+−]/.test(a.erklaerung), `Rechnung nach Doppelpunkt Seed ${seed}`);
    assert.match(a.erklaerung, /Quersumme:\n\d/);
    assert.ok(a.reiz.art === "text" && a.reiz.text.startsWith("Nummer:"));
    // Die Tipps verraten die Lösung nicht
    for (const t of a.tipps) assert.ok(!new RegExp(`Prüfziffer ist ${a.optionen.find((o) => o.id === a.richtig)!.text}\\b`).test(t));
  }
  assert.ok(nummern.size >= 300, `${nummern.size} verschiedene Nummern`);
});
