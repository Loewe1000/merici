// BI4, zweite Gruppe: Zahlenbereich, Was passt nicht mehr, Liste mit Fehler, Plus eins – npx tsx --test server/tests/kodier-bi4-p2.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import type { Aufgabe, AufgabeB, AufgabeE, AufgabeF, AufgabeS } from "../../src/content/kodier/aufgaben.ts";
import { KATALOG, eintraegeFuer } from "../../src/content/kodier/katalog.ts";
import { kodierAbschnitt } from "../../src/content/kodier/defs.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";

const SEEDS = Array.from({ length: 120 }, (_, i) => i * 7 + 1);
const IDS = ["bi4-zahlenbereich", "bi4-passt-nicht", "bi4-liste-fehler", "bi4-plus-eins"];
const gen = (id: string, seed: number): Aufgabe => KATALOG.find((e) => e.id === id)!.generator(seed);

function ohneUndefined(wert: unknown, pfad: string): void {
  if (wert === undefined) assert.fail(`undefined bei ${pfad}`);
  if (wert && typeof wert === "object") for (const [k, v] of Object.entries(wert)) ohneUndefined(v, `${pfad}.${k}`);
}

test("Reihenfolge in BI4: verdoppeln, zählen, Liste, passt nicht, Zahlenbereich, Schalter nötig, plus eins", () => {
  const ids = eintraegeFuer("Schalterreihe", "BI4").map((e) => e.id);
  assert.deepEqual(ids, ["bi4-verdoppeln-luecken", "bi4-muster-zaehlen", "bi4-liste-fehler", "bi4-passt-nicht", "bi4-zahlenbereich", "bi4-schalter-noetig", "bi4-plus-eins"]);
  for (const id of IDS) assert.equal(kodierAbschnitt(KATALOG.find((e) => e.id === id)!), "Binärkodierung");
});

test("Lösung wird erkannt, keine Gedankenstriche, Tipps verschieden, keine undefined-Felder", () => {
  for (const id of IDS)
    for (const seed of SEEDS) {
      const a = gen(id, seed);
      ohneUndefined(a, id);
      assert.equal(new Set(a.tipps).size, 3, `${id} ${seed}`);
      assert.ok(!/—| – /.test(JSON.stringify(a)), `${id}: Gedankenstrich`);
      assert.ok(!/geheim|verschlüssel/i.test(JSON.stringify(a)));
      assert.ok(pruefeAufgabe(a, richtigeAntwort(a)).richtig, `${id} ${seed}`);
    }
});

test("bi4-zahlenbereich: Zahlen stimmen, typische Fehler bekommen ihren Code", () => {
  const rahmen = new Set<number>();
  for (const seed of SEEDS) {
    const a = gen("bi4-zahlenbereich", seed) as AufgabeB;
    const [null0, groesste, anzahl, wort] = a.loesung;
    assert.equal(null0, "0");
    assert.equal(Number(anzahl), Number(groesste) + 1);
    assert.equal(wort, "eins kleiner");
    assert.ok(Number.isInteger(Math.log2(Number(anzahl))));
    assert.equal(new Set(a.wortliste).size, a.wortliste.length);
    rahmen.add(Number(anzahl));
    const mit = (i: number, v: string) => a.loesung.map((x, k) => (k === i ? v : x));
    assert.equal(pruefeAufgabe(a, { luecken: mit(0, "1") }).fehlercode, "bei-eins-angefangen");
    const gl = pruefeAufgabe(a, { luecken: mit(1, anzahl) });
    assert.equal(gl.fehlercode, "groesste-gleich-anzahl");
    assert.ok(!gl.hinweis!.includes(groesste));
    assert.equal(pruefeAufgabe(a, { luecken: mit(2, groesste) }).fehlercode, "anzahl-gleich-groesste");
    assert.equal(pruefeAufgabe(a, { luecken: mit(3, "gleich groß") }).fehlercode, "abstand-falsch");
    assert.ok(fehlerArt(a, pruefeAufgabe(a, { luecken: mit(0, "1") }))!.tag.length >= 3);
    assert.ok(fehlerArt(a, pruefeAufgabe(a, { luecken: mit(0, "1") }))!.tag !== "Antwort falsch");
  }
  assert.ok(rahmen.has(16) && rahmen.has(256) && rahmen.size >= 5, `Anzahlen: ${[...rahmen].join(",")}`);
});

test("bi4-passt-nicht: genau eine Option passt nicht, Hinweise für die anderen", () => {
  const ns = new Set<number>();
  let grenze = 0;
  const lagen = new Set<number>();
  for (const seed of SEEDS) {
    const a = gen("bi4-passt-nicht", seed) as AufgabeS;
    const n = (a.reiz as unknown as { bits: number[] }).bits.length;
    ns.add(n);
    const grosse = a.optionen.filter((o) => Number(o.text) > 2 ** n - 1);
    assert.equal(grosse.length, 1);
    assert.equal(a.richtig, grosse[0].id);
    assert.equal(a.optionen.length, 4);
    lagen.add(a.optionen.findIndex((o) => o.id === a.richtig));
    for (const o of a.optionen.filter((x) => x.id !== a.richtig)) {
      const p = pruefeAufgabe(a, { wahl: o.id });
      assert.ok(!p.richtig);
      if (Number(o.text) === 2 ** n - 1) {
        grenze++;
        assert.equal(p.fehlercode, "passt-grenze");
      } else assert.equal(p.fehlercode, "passt-doch");
      assert.ok(fehlerArt(a, p)!.tag !== "Antwort falsch");
    }
  }
  assert.ok(ns.size >= 5 && ns.has(8));
  assert.ok(grenze > 10);
  assert.equal(lagen.size, 4, "die richtige Option steht an wechselnden Plätzen");
});

test("bi4-liste-fehler: genau ein Muster weicht ab, die obere Zeile passt zur richtigen Folge", () => {
  const arten = new Set<string>();
  const laengen = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("bi4-liste-fehler", seed) as AufgabeF;
    assert.equal(a.art, "sequenz");
    const abweichend = a.tokens!.flatMap((t, i) => (t !== a.richtig![i] ? [i] : []));
    assert.deepEqual(abweichend, [a.fehlerIndex]);
    a.richtig!.forEach((t, i) => assert.equal(parseInt(t, 2), Number(a.oben![i])));
    a.richtig!.forEach((t, i) => i > 0 && assert.equal(parseInt(t, 2), parseInt(a.richtig![i - 1], 2) + 1));
    arten.add(a.fehlerCode);
    laengen.add(`${a.tokens!.length}x${a.tokens![0].length}`);
    // falsche Stelle: Rückmeldung nennt Muster und Zahl, verrät die Fehlstelle nicht
    const andere = a.tokens!.findIndex((_, i) => i !== a.fehlerIndex);
    const p = pruefeAufgabe(a, { zeile: andere });
    assert.ok(!p.richtig);
    assert.equal(p.fehlercode, `uebersehen-${a.fehlerCode}`);
    assert.ok(p.hinweis!.includes(`darüber steht ${a.oben![andere]}. Das passt`), String(p.hinweis));
    assert.ok(fehlerArt(a, p)!.tag.startsWith("Übersehen: "));
  }
  assert.deepEqual([...arten].sort(), ["bit", "doppelt", "vertauscht"]);
  assert.ok(laengen.has("8x3") && laengen.has("4x2") && laengen.has("8x4"), [...laengen].join(","));
});

test("bi4-plus-eins: Ziel ist Start plus eins (Überlauf: 0), Ziel wird nicht gezeigt, Fehler bekommen Codes", () => {
  let ueberlauf = 0;
  const einsen = new Set<number>();
  const codes = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("bi4-plus-eins", seed) as AufgabeE;
    assert.equal(a.geraet, "schalter");
    assert.equal(a.zielNichtZeigen, true);
    const n = a.stellen!;
    const startWert = a.start!.reduce((s, b) => s * 2 + b, 0);
    assert.equal(a.ziel, (startWert + 1) % 2 ** n);
    assert.notEqual(a.ziel, startWert);
    assert.ok(a.auftrag.includes(a.start!.join("")), "Startzahl steht im Auftrag");
    if (a.ziel === 0) ueberlauf++;
    let c = 0;
    while (c < n && a.start![n - 1 - c] === 1) c++;
    einsen.add(c);
    const soll = pruefeAufgabe(a, richtigeAntwort(a)).richtig;
    assert.ok(soll);
    const start = [...a.start!];
    // nichts geändert
    assert.equal(pruefeAufgabe(a, { bits: start }).fehlercode, "nicht-weitergezaehlt");
    // nur die rechte Stelle gekippt
    const nurRechts = start.map((b, i) => (i === n - 1 ? 1 - b : b));
    const p1 = pruefeAufgabe(a, { bits: nurRechts });
    if (c > 0) {
      assert.equal(p1.fehlercode, "uebertrag-vergessen");
      codes.add(p1.fehlercode!);
      assert.ok(fehlerArt(a, p1)!.tag === "Übertrag vergessen");
    }
    // alles an (nur wenn nicht schon der Start)
    if (a.ziel !== 2 ** n - 1 && start.some((b) => b === 0)) assert.equal(pruefeAufgabe(a, { bits: start.map(() => 1) }).fehlercode, "alles-an");
    // Übertrag zu kurz oder zu weit
    const kippe = (k: number) => start.map((b, i) => (i >= n - k ? 1 - b : b));
    if (c >= 2 && c + 1 < n + 1) {
      const kurz = pruefeAufgabe(a, { bits: kippe(2) });
      if (c + 1 > 2) {
        assert.equal(kurz.fehlercode, "uebertrag-bricht-ab");
        codes.add(kurz.fehlercode!);
      }
    }
    if (c + 1 < n) {
      const weit = pruefeAufgabe(a, { bits: kippe(c + 2) });
      if (c + 2 <= n && !weit.richtig && weit.fehlercode !== "alles-an") {
        assert.equal(weit.fehlercode, "uebertrag-zu-weit");
        codes.add(weit.fehlercode!);
      }
    }
  }
  assert.ok(ueberlauf >= 5, `Überlauf ${ueberlauf}`);
  assert.ok(einsen.size >= 4, [...einsen].join(","));
  for (const c of ["uebertrag-vergessen", "uebertrag-bricht-ab", "uebertrag-zu-weit"]) assert.ok(codes.has(c), c);
});

test("Vielfalt über Seeds", () => {
  for (const id of IDS) {
    const auftraege = new Set(SEEDS.map((s) => gen(id, s).auftrag));
    assert.ok(auftraege.size >= (id === "bi4-liste-fehler" ? 4 : 8), `${id}: ${auftraege.size}`);
  }
});
