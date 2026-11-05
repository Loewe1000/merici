// Winkeralphabet Welle 2: zc2-winker-reihen (Z) und zc2-winker-waehlen (S) – npx tsx --test server/tests/kodier-winker-neu.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import type { AufgabeS, AufgabeZ } from "../../src/content/kodier/aufgaben.ts";
import { ARM_NAMEN, WINKER, winkerBuchstabe } from "../../src/content/kodier/codes.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { falscheAntwort, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";

const SEEDS = Array.from({ length: 120 }, (_, i) => i * 7 + 1);
const reihen = KATALOG.find((e) => e.id === "zc2-winker-reihen")!;
const waehlen = KATALOG.find((e) => e.id === "zc2-winker-waehlen")!;
const keinGedankenstrich = (a: { auftrag: string; tipps: readonly string[]; erklaerung: string }) =>
  assert.ok(!/[—–]/.test([a.auftrag, ...a.tipps, a.erklaerung].join(" ")), "keine Gedankenstriche");

test("Einträge: ZC2, im Winker-Unterkapitel, Formate Z und S", () => {
  assert.equal(reihen.format, "Z");
  assert.equal(waehlen.format, "S");
  for (const e of [reihen, waehlen]) {
    assert.equal(e.kompetenz, "ZC2");
    assert.ok(e.id.includes("winker"));
  }
});

test("Reihen: jede Figur trifft genau einen Satz, jeder Satz genau eine Figur, Lösung stimmt", () => {
  const woerter = new Set<string>();
  for (const seed of SEEDS) {
    const a = reihen.generator(seed) as AufgabeZ;
    assert.equal(a.links.length, 4);
    assert.equal(a.rechts.length, 4);
    assert.equal(a.tafel, "winker");
    assert.equal(a.tafelOffen, true);
    keinGedankenstrich(a);
    assert.equal(new Set(a.tipps).size, 3);
    for (const [k, v] of Object.entries(a)) assert.notEqual(v, undefined, k);
    const saetze = a.rechts.map((r) => (r.anzeige.art === "text" ? r.anzeige.text : ""));
    assert.equal(new Set(saetze).size, 4);
    const trifft = a.links.map((l) => {
      assert.equal(l.anzeige.art, "winker");
      const [paar] = l.anzeige.art === "winker" ? l.anzeige.folge : [];
      const buchstabe = winkerBuchstabe(paar[0], paar[1])!;
      woerter.add(buchstabe);
      return saetze.map((s, i) => {
        const seite = s.includes("links") ? 0 : 1;
        const stellung = ARM_NAMEN.findIndex((n) => s.endsWith(`zeigt ${n}.`));
        return paar[seite] === stellung ? i : -1;
      }).filter((i) => i >= 0);
    });
    for (const t of trifft) assert.equal(t.length, 1, `${seed}: ${JSON.stringify(trifft)}`);
    assert.equal(new Set(trifft.map((t) => t[0])).size, 4);
    // Lösung: Karte f → der Satz, den sie trifft
    a.links.forEach((l, i) => assert.equal(saetze.findIndex((_, j) => a.rechts[j].id === a.loesung[l.id]), trifft[i][0]));
    assert.ok(pruefeAufgabe(a, { paare: a.loesung }).richtig);
  }
  assert.ok(woerter.size >= 15, `Vielfalt der Buchstaben: ${woerter.size}`);
});

test("Reihen: falsche Zuordnung bekommt paar-falsch mit Armhinweis", () => {
  const a = reihen.generator(5) as AufgabeZ;
  const [k0, k1] = a.links;
  const paare = { ...a.loesung, [k0.id]: a.loesung[k1.id], [k1.id]: a.loesung[k0.id] };
  const p = pruefeAufgabe(a, { paare });
  assert.equal(p.richtig, false);
  assert.equal(p.fehlercode, "paar-falsch");
  assert.ok(p.hinweis?.includes("Arm links im Bild"));
  assert.ok(!pruefeAufgabe(a, { paare: {} }).richtig);
});

test("Wählen: vier verschiedene Optionen, ein richtiger, Reiz ist die Figur, keine undefined-Felder", () => {
  const ziele = new Set<string>();
  for (const seed of SEEDS) {
    const a = waehlen.generator(seed) as AufgabeS;
    assert.equal(a.optionen.length, 4);
    assert.equal(new Set(a.optionen.map((o) => o.text)).size, 4);
    assert.equal(a.reiz.art, "winker");
    const paar = a.reiz.art === "winker" ? a.reiz.folge[0] : [9, 9];
    assert.equal(winkerBuchstabe(paar[0], paar[1]), a.richtig);
    ziele.add(a.richtig);
    assert.equal(a.tafel, "winker");
    assert.equal(a.tafelOffen, true);
    assert.equal(new Set(a.tipps).size, 3);
    keinGedankenstrich(a);
    for (const [k, v] of Object.entries(a)) assert.notEqual(v, undefined, k);
    for (const o of a.optionen) for (const [k, v] of Object.entries(o)) assert.notEqual(v, undefined, k);
    assert.ok(pruefeAufgabe(a, { wahl: a.richtig }).richtig);
  }
  assert.ok(ziele.size >= 22, `Vielfalt der Ziele: ${ziele.size}`);
});

test("Wählen: gespiegelter Buchstabe ist Ablenker, wenn es ihn gibt, mit eigenem Fehlercode", () => {
  let gespiegelt = 0;
  let einArm = 0;
  for (const seed of SEEDS) {
    const a = waehlen.generator(seed) as AufgabeS;
    const [l, r] = WINKER[a.richtig];
    const spiegel = l !== r ? winkerBuchstabe(r, l) : undefined;
    if (spiegel) {
      const o = a.optionen.find((x) => x.id === spiegel);
      assert.ok(o, `${a.richtig}: gespiegelt ${spiegel} fehlt`);
      const p = pruefeAufgabe(a, { wahl: spiegel });
      assert.equal(p.fehlercode, "winker-gespiegelt");
      assert.ok(p.hinweis?.includes("andersherum"));
      gespiegelt++;
    }
    for (const o of a.optionen) {
      if (o.id === a.richtig || o.id === spiegel) continue;
      const [ol, or] = WINKER[o.id];
      const p = pruefeAufgabe(a, { wahl: o.id });
      assert.equal(p.richtig, false);
      if ((ol === l) !== (or === r)) {
        assert.equal(p.fehlercode, "winker-ein-arm");
        assert.ok(p.hinweis?.includes(ol === l ? "Arm links im Bild, der Arm rechts im Bild steht anders" : "Arm rechts im Bild, der Arm links im Bild steht anders"));
        einArm++;
      } else assert.equal(p.fehlercode, "antwort-falsch");
    }
  }
  assert.ok(gespiegelt > 50 && einArm > 100, `${gespiegelt} / ${einArm}`);
});

test("Wählen: Fehlercodes haben ein Stichwort, falsche und richtige Antwort lassen sich erzeugen", () => {
  for (const seed of SEEDS.slice(0, 30)) {
    const a = waehlen.generator(seed) as AufgabeS;
    for (let v = 0; v < 3; v++) {
      const p = pruefeAufgabe(a, falscheAntwort(a, v));
      assert.equal(p.richtig, false);
      const art = fehlerArt(a, p);
      assert.ok(art && art.tag && art.tag !== p.fehlercode, `kein Stichwort für ${p.fehlercode}`);
    }
    assert.ok(pruefeAufgabe(a, richtigeAntwort(a)).richtig);
  }
  const mit = (code: string) => {
    for (const seed of SEEDS) {
      const a = waehlen.generator(seed) as AufgabeS;
      for (const o of a.optionen) {
        const p = pruefeAufgabe(a, { wahl: o.id });
        if (p.fehlercode === code) return fehlerArt(a, p);
      }
    }
  };
  assert.equal(mit("winker-gespiegelt")?.tag, "Winker gespiegelt gelesen");
  assert.equal(mit("winker-ein-arm")?.tag, "Nur ein Arm gelesen");
});
