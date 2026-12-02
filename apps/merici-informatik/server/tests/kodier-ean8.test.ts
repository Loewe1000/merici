// EAN-8 als Strichcode (Ergänzung zu codier-1-13): codier-ean8-block, codier-ean8-dekodieren, codier-ean8-tippfehler,
// dazu die Rückmeldung bei codier-ean8-berechnen. Alles wird hier unabhängig nachgerechnet (eigene Tabellen, eigene Prüfziffer).
// npx tsx --test server/tests/kodier-ean8.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { kodierKopf } from "../../src/content/kodier/defs.ts";
import type { Aufgabe, AufgabeS, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { TAFEL_TITEL } from "../../src/content/kodier/tafeln.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { ean8Module, ean8Lesen, ean8Pruefziffer } from "../../src/content/kodier/kapitel/codier-1-ean8.ts";
import { books } from "../../src/content/catalog.ts";

const SEEDS = Array.from({ length: 400 }, (_, i) => i * 13 + 5);
const IDS = ["codier-ean8-block", "codier-ean8-dekodieren", "codier-ean8-tippfehler"];
const ein = (id: string) => KATALOG.find((e) => e.id === id)!;
const gen = (id: string, seed: number) => ein(id).generator(seed) as Aufgabe;

// Unabhängige Tabellen (Unterrichtsvorlage ean-bausteine.typ)
const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const R = L.map((c) => c.replace(/[01]/g, (b) => (b === "0" ? "1" : "0")));
const pz = (d: readonly number[]) => (10 - (d.slice(0, 7).reduce((s, x, i) => s + x * (i % 2 === 0 ? 3 : 1), 0) % 10)) % 10;
const gueltig = (n: readonly number[]) => n.length === 8 && n.reduce((s, x, i) => s + x * (i % 2 === 0 ? 3 : 1), 0) % 10 === 0;
const ziffern = (t: string) => (t.match(/\d/g) ?? []).map(Number);

test("Fachliche Grundlage: Beispiel aus dem Unterricht, Aufbau mit 67 Modulen, Parität der Tabellen", () => {
  assert.equal(pz([9, 6, 3, 8, 5, 0, 7]), 4);
  assert.equal(ean8Pruefziffer([9, 6, 3, 8, 5, 0, 7]), 4);
  assert.equal(ean8Pruefziffer([2, 1, 0, 5, 6, 3, 4]), 5);
  const m = ean8Module([9, 6, 3, 8, 5, 0, 7, 4]);
  assert.equal(m.length, 3 + 28 + 5 + 28 + 3);
  assert.equal(m, "101" + [9, 6, 3, 8].map((x) => L[x]).join("") + "01010" + [5, 0, 7, 4].map((x) => R[x]).join("") + "101");
  assert.deepEqual(ean8Lesen(m), [9, 6, 3, 8, 5, 0, 7, 4]);
  for (const c of L) assert.equal([...c].filter((b) => b === "1").length % 2, 1);
  for (const c of R) assert.equal([...c].filter((b) => b === "1").length % 2, 0);
  // Prüfziffer 0, wenn die Summe schon ein Vielfaches von 10 ist
  assert.equal(ean8Pruefziffer([0, 0, 0, 0, 0, 0, 0]), 0);
  assert.equal(TAFEL_TITEL.ean8, "EAN-8-Kodierungstabelle");
});

test("Einträge: in 1.13 „Strichcodes und QR-Codes“ (Entwurf), hinter den bisherigen EAN-Übungen", () => {
  assert.deepEqual(IDS.map((id) => ein(id).format), ["S", "T", "S"]);
  for (const id of IDS) {
    assert.equal(ein(id).ort, "codier-1-13");
    assert.equal(kodierKopf(ein(id)).unterkapitel, "Strichcodes und QR-Codes");
  }
  const kapitel = books.find((b) => b.id === "codier")!.chapters.find((c) => c.id === "codier-1")!;
  const abschnitt = kapitel.sections.find((s) => s.number === "1.13")!;
  const ids = abschnitt.blocks.map((b) => b.id);
  assert.ok(ids.indexOf("codier-ean8-muster") < ids.indexOf("codier-ean8-block"));
  for (const id of IDS) assert.equal(abschnitt.blocks.find((b) => b.id === id)?.entwurf, true, `${id} ist Entwurf`);
});

test("Alle Aufgaben: Lösung richtig, wiederholbar, Auftrag kurz, Hausregeln im Text", () => {
  for (const id of IDS)
    for (const seed of SEEDS) {
      const a = gen(id, seed);
      assert.deepEqual(a, gen(id, seed));
      if (a.format === "T") assert.equal(pruefeAufgabe(a, { text: a.erwartet[0] }).richtig, true, `${id} ${seed}`);
      if (a.format === "S") {
        assert.equal(pruefeAufgabe(a, { wahl: a.richtig }).richtig, true, `${id} ${seed}`);
        assert.equal(new Set(a.optionen.map((o) => o.text)).size, 4, `${id} ${seed}: vier verschiedene Optionen`);
        assert.equal(a.optionen.filter((o) => o.id === a.richtig).length, 1);
        for (const o of a.optionen.filter((o) => o.id !== a.richtig)) {
          assert.ok(o.hinweis && o.fehlercode, `${id} ${seed}: falsche Option ohne Denkfehler`);
          assert.notEqual(fehlerArt(a, { richtig: false, fehlercode: o.fehlercode })?.tag, "Antwort falsch", o.fehlercode);
          assert.equal(pruefeAufgabe(a, { wahl: o.id }).richtig, false);
        }
      }
      assert.equal(new Set(a.tipps).size, 3);
      assert.ok(a.auftrag.length <= 160, `${id} ${seed}: Auftrag zu lang`);
      for (const [k, v] of Object.entries(a)) assert.notEqual(v, undefined, k);
      const alles = [a.titel, a.auftrag, ...(a.regel?.schritte ?? []), ...a.tipps, a.erklaerung, "hinweis" in a ? (a.hinweis ?? "") : "", ...(a.format === "S" ? a.optionen.flatMap((o) => [o.text, o.hinweis ?? ""]) : [])].join(" ");
      assert.ok(!/[—–]| – /.test(alles), `Gedankenstrich ${id}`);
      assert.ok(!/geheim|verschlüssel|Chiffre/i.test(alles), `Verschlüsselung ${id}`);
      assert.ok(!/\bFalsch\b|\bSie\b|\bIhr\b/.test(alles), `„Falsch“ oder Sie-Form ${id}`);
      assert.ok(!/[Cc]odier|[Cc]odierung/.test(alles), `„Kodieren“ mit K ${id}`);
    }
});

test("codier-ean8-block: Block passt zur Seite, richtige Antwort eindeutig, L/R-Verwechslung als Denkfehler", () => {
  let lesen = 0;
  let schreiben = 0;
  const seiten = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("codier-ean8-block", seed) as AufgabeS;
    const links = a.auftrag.includes("linken");
    seiten.add(links ? "l" : "r");
    const tab = links ? L : R;
    if (a.reiz.art === "strichcode") {
      lesen++;
      const x = tab.indexOf(a.reiz.module);
      assert.ok(x >= 0, `${seed}: Block steht nicht in der Tabelle der Seite`);
      const richtig = a.optionen.find((o) => o.id === a.richtig)!;
      assert.equal(richtig.text, String(x));
      // keine andere Option ist dieselbe Ziffer
      assert.equal(a.optionen.filter((o) => o.text === String(x)).length, 1);
    } else {
      schreiben++;
      const x = ziffern(a.auftrag)[0];
      const richtig = a.optionen.find((o) => o.id === a.richtig)!;
      assert.equal(richtig.text, tab[x]);
      assert.equal(richtig.anzeige.art, "strichcode");
      const andere = a.optionen.find((o) => o.text === (links ? R : L)[x]);
      assert.ok(andere && andere.id !== a.richtig, `${seed}: L/R-Verwechslung fehlt`);
      assert.match(andere.fehlercode ?? "", /^ean-(l-statt-r|r-statt-l)$/);
      for (const o of a.optionen) assert.ok(o.id === a.richtig || o.text !== tab[x]);
    }
  }
  assert.ok(lesen > 100 && schreiben > 80 && seiten.size === 2, `${lesen} ${schreiben}`);
});

test("codier-ean8-dekodieren: 67 Module, gültige Nummer, die Lösung ist genau die gelesene Nummer, Rückmeldung je Block", () => {
  const nummern = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("codier-ean8-dekodieren", seed) as AufgabeT;
    const reiz = a.reiz[0];
    assert.equal(reiz.art, "strichcode");
    if (reiz.art !== "strichcode") continue;
    const m = reiz.module;
    assert.equal(m.length, 67);
    // unabhängig lesen
    const gelesen = [...Array(8).keys()].map((i) => {
      const s = i < 4 ? 3 + 7 * i : 36 + 7 * (i - 4);
      return (i < 4 ? L : R).indexOf(m.slice(s, s + 7));
    });
    assert.ok(gelesen.every((x) => x >= 0));
    assert.equal(a.erwartet[0], gelesen.join(""));
    assert.ok(gueltig(gelesen), `${seed}: Prüfziffer`);
    assert.equal(a.erwartet.length, 1);
    assert.equal(a.tafel, "ean8");
    nummern.add(a.erwartet[0]);
    // Rückmeldungen
    const soll = a.erwartet[0];
    const rueck = [...soll].reverse().join("");
    if (rueck !== soll) assert.equal(pruefeAufgabe(a, { text: rueck }).fehlercode, "ean-rueckwaerts");
    assert.equal(pruefeAufgabe(a, { text: soll.slice(0, 7) }).fehlercode, "laenge-falsch");
    assert.equal(pruefeAufgabe(a, { text: `${soll.slice(0, 4)} ${soll.slice(4)}` }).richtig, true, "Leerzeichen erlaubt");
    const einer = soll.slice(0, 5) + String((Number(soll[5]) + 1) % 10) + soll.slice(6);
    const p = pruefeAufgabe(a, { text: einer });
    assert.equal(p.fehlercode, "ean-block-falsch");
    assert.match(p.hinweis ?? "", /7 von 8 Ziffern stimmen\. Sieh dir Block 6 noch einmal an\./);
    const rechtsAnders = soll.slice(0, 4) + [...soll.slice(4)].map((c) => String((Number(c) + 1) % 10)).join("");
    assert.equal(pruefeAufgabe(a, { text: rechtsAnders }).fehlercode, "ean-rechts-l-code");
  }
  assert.ok(nummern.size > 390, "Vielfalt");
});

test("codier-ean8-tippfehler: genau eine Fassung besteht die Prüfung, die anderen fallen auf, beide Arten von unbemerkten Fehlern", () => {
  const arten = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("codier-ean8-tippfehler", seed) as AufgabeS;
    assert.equal(a.reiz.art, "text");
    const n = ziffern(a.reiz.art === "text" ? a.reiz.text : "");
    assert.ok(gueltig(n), `${seed}: Ausgangsnummer gültig`);
    assert.ok(a.auftrag.includes(n.join("")));
    const bestehen = a.optionen.filter((o) => gueltig(ziffern(o.text)));
    assert.equal(bestehen.length, 1, `${seed}: genau eine Fassung besteht`);
    assert.equal(bestehen[0].id, a.richtig);
    for (const o of a.optionen) {
      const k = ziffern(o.text);
      assert.equal(k.length, 8);
      assert.notEqual(k.join(""), n.join(""), "jede Fassung ist vertippt");
      // gleiche Ziffern wie vorher bei Tauschfehlern
    }
    const k = ziffern(bestehen[0].text);
    const diff = [...Array(8).keys()].filter((i) => k[i] !== n[i]);
    assert.equal(diff.length, 2);
    assert.equal(k[diff[0]], n[diff[1]]);
    assert.equal(k[diff[1]], n[diff[0]]);
    const weite = diff[1] - diff[0];
    if (weite === 2) arten.add("uebersprung");
    else {
      assert.equal(weite, 1);
      assert.equal(Math.abs(n[diff[0]] - n[diff[1]]), 5);
      arten.add("nachbar5");
    }
    assert.deepEqual(new Set(a.optionen.filter((o) => o.id !== a.richtig).map((o) => o.fehlercode)), new Set(["ean-tippfehler-einzeln", "ean-tippfehler-nachbar", "ean-tippfehler-zwei"]));
  }
  assert.deepEqual(arten, new Set(["uebersprung", "nachbar5"]));
});

test("codier-ean8-berechnen: Denkfehler bei der Prüfziffer werden erkannt", () => {
  const gefunden = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("codier-ean8-berechnen", seed) as AufgabeT;
    const d = ziffern(a.reiz[0].art === "text" ? a.reiz[0].text : "");
    assert.equal(d.length, 7);
    const richtig = pz(d);
    assert.equal(a.erwartet[0], String(richtig));
    const s = d.reduce((t, x, i) => t + x * (i % 2 === 0 ? 3 : 1), 0);
    const ohne = (10 - (d.reduce((t, x) => t + x, 0) % 10)) % 10;
    const mitEins = (10 - (d.reduce((t, x, i) => t + x * (i % 2 === 0 ? 1 : 3), 0) % 10)) % 10;
    const faelle: [number, string][] = [
      [s, "ean-summe-statt-pz"],
      [s % 10, "ean-endziffer-statt-ergaenzung"],
      [ohne, "ean-ohne-gewichte"],
      [mitEins, "ean-gewichte-vertauscht"],
    ];
    if (richtig === 0) faelle.push([10, "ean-zehn-statt-null"]);
    for (const [wert] of faelle) {
      if (wert === richtig) continue;
      const p = pruefeAufgabe(a, { text: String(wert) });
      assert.equal(p.richtig, false);
      // Bei gleichen Werten gewinnt der zuerst geprüfte Denkfehler; der Code ist dann einer aus der Liste
      assert.ok(faelle.some(([w, c]) => w === wert && c === p.fehlercode), `${seed}: ${wert} → ${p.fehlercode}`);
      gefunden.add(p.fehlercode!);
    }
  }
  assert.deepEqual(gefunden, new Set(["ean-summe-statt-pz", "ean-endziffer-statt-ergaenzung", "ean-ohne-gewichte", "ean-gewichte-vertauscht", "ean-zehn-statt-null"]));
});
