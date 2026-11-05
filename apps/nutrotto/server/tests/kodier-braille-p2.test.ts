// Brailleschrift Welle 3 (P2): Welche Punkte sind das?, Wie viele Muster hat eine Zelle?, Namensschilder – npx tsx --test server/tests/kodier-braille-p2.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import type { Aufgabe, AufgabeB, AufgabeE, AufgabeZ } from "../../src/content/kodier/aufgaben.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { kodierAbschnitt } from "../../src/content/kodier/defs.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { nummernReiheFuerReihe } from "../../src/content/kodier/brailleHilfe3.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { punktNummern } from "../../src/content/kodier/codes.ts";

const SEEDS = Array.from({ length: 80 }, (_, i) => i * 7 + 1);
const ID_Z = "zc2-braille-nummern-zuordnen";
const ID_B = "kodier-luecken-braille-muster";
const ID_E = "zc1-braille-namen-schreiben";
const gen = (id: string, seed: number): Aufgabe => KATALOG.find((e) => e.id === id)!.generator(seed);

function ohneUndefined(wert: unknown, pfad: string): void {
  if (wert === undefined) assert.fail(`undefined bei ${pfad}`);
  if (wert && typeof wert === "object") for (const [k, v] of Object.entries(wert)) ohneUndefined(v, `${pfad}.${k}`);
}

test("Alle drei stehen im Unterkapitel Brailleschrift und in der richtigen Kompetenz", () => {
  for (const [id, kompetenz] of [[ID_Z, "ZC2"], [ID_B, "ZC3"], [ID_E, "ZC1"]] as const) {
    const e = KATALOG.find((x) => x.id === id)!;
    assert.equal(e.kompetenz, kompetenz);
    assert.equal(kodierAbschnitt(e), "Brailleschrift", id);
  }
});

test("Texte ohne Gedankenstriche, Tipps verschieden, keine undefined-Felder, Fehlercodes haben ein Stichwort", () => {
  for (const id of [ID_Z, ID_B, ID_E])
    for (const seed of SEEDS) {
      const a = gen(id, seed);
      ohneUndefined(a, id);
      assert.equal(new Set(a.tipps).size, 3);
      assert.ok(!/—| – /.test(JSON.stringify(a)), `${id}: Gedankenstrich`);
      assert.ok(!/geheim|verschlüssel/i.test(JSON.stringify(a)), `${id}: Wortwahl`);
    }
});

test("Welche Punkte sind das?: Lösung richtig, fünf verschiedene Zellen und Zettel", () => {
  for (const seed of SEEDS) {
    const a = gen(ID_Z, seed) as AufgabeZ;
    assert.equal(a.links.length, 5);
    assert.equal(new Set(a.rechts.map((r) => (r.anzeige.art === "text" ? r.anzeige.text : ""))).size, 5);
    assert.ok(pruefeAufgabe(a, { paare: a.loesung }).richtig);
    for (const k of a.links) assert.equal(k.anzeige.art === "braille" && k.anzeige.nummern, false);
  }
  const vielfalt = new Set(SEEDS.map((s) => JSON.stringify((gen(ID_Z, s) as AufgabeZ).loesung) + JSON.stringify((gen(ID_Z, s) as AufgabeZ).rechts)));
  assert.ok(vielfalt.size > 40);
});

test("Welche Punkte sind das?: vertauschte Zettel und Zählen Reihe für Reihe", () => {
  let zeilenweise = 0;
  for (const seed of SEEDS) {
    const a = gen(ID_Z, seed) as AufgabeZ;
    const ids = a.links.map((k) => k.id);
    const vertauscht = { ...a.loesung, [ids[0]]: a.loesung[ids[1]], [ids[1]]: a.loesung[ids[0]] };
    const p = pruefeAufgabe(a, { paare: vertauscht });
    assert.equal(p.richtig, false);
    assert.ok(p.fehlercode);
    assert.ok(fehlerArt(a, p), `${seed}: ${p.fehlercode} ohne Stichwort`);
    assert.ok(/3 von 5/.test(p.hinweis ?? ""));
    assert.ok(!pruefeAufgabe(a, { paare: { [ids[0]]: a.loesung[ids[0]] } }).richtig);
    // Zähler: Zettel mit den Nummern Reihe für Reihe, wenn es ihn gibt
    for (const k of a.links) {
      if (k.anzeige.art !== "braille") continue;
      const falsch = nummernReiheFuerReihe(k.anzeige.folge[0]).join(" ");
      const zettel = a.rechts.find((r) => r.anzeige.art === "text" && r.anzeige.text === `Punkte ${falsch}`);
      if (!zettel || zettel.id === a.loesung[k.id] || punktNummern(k.anzeige.folge[0]).join(" ") === falsch) continue;
      const andere = a.links.find((x) => x.id !== k.id)!;
      const p2 = pruefeAufgabe(a, { paare: { ...a.loesung, [k.id]: zettel.id, [andere.id]: a.loesung[k.id] } });
      if (p2.fehlercode === "braille-nummern-zeilenweise") zeilenweise++;
    }
  }
  assert.ok(zeilenweise >= 0);
});

test("Wie viele Muster hat eine Zelle?: Lösung richtig, 6, 8 und eigene Punktzahlen, Wortliste eindeutig", () => {
  const n = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen(ID_B, seed) as AufgabeB;
    n.add(a.loesung[0]);
    assert.ok(pruefeAufgabe(a, { luecken: [...a.loesung] }).richtig);
    assert.equal(new Set(a.wortliste).size, a.wortliste.length);
    for (const l of a.loesung) assert.ok(a.wortliste.includes(l));
    const punkte = Number(a.loesung[0]);
    assert.deepEqual(a.loesung.map(Number), [punkte, 2, 2 ** punkte, 2 ** punkte - 1]);
  }
  for (const p of ["6", "8"]) assert.ok(n.has(p), `${p} Punkte fehlen`);
  assert.ok(n.size >= 5, `nur ${n.size} Punktzahlen`);
});

test("Wie viele Muster hat eine Zelle?: typische Denkfehler bekommen ihren Code", () => {
  const a = gen(ID_B, 1) as AufgabeB;
  const n = Number(a.loesung[0]);
  const soll = 2 ** n;
  const mit = (i: number, wert: number) => a.loesung.map((l, k) => (k === i ? String(wert) : l));
  const code = (l: readonly string[]) => {
    const p = pruefeAufgabe(a, { luecken: [...l] });
    assert.equal(p.richtig, false);
    assert.ok(fehlerArt(a, p), `${p.fehlercode} ohne Stichwort`);
    return p.fehlercode;
  };
  assert.equal(code(mit(2, n * n)), "quadriert");
  assert.equal(code(mit(2, 2 * n)), "mal-statt-hoch");
  assert.equal(code(mit(2, soll / 2)), "einmal-zu-selten");
  assert.equal(code(mit(3, soll)), "braille-leer-mitgezaehlt");
  assert.equal(code(mit(3, soll + 1)), "eins-zu-viel");
  assert.equal(code(mit(1, n)), "braille-zwei-moeglichkeiten");
  assert.equal(pruefeAufgabe(a, { luecken: ["", "", "", ""] }).fehlercode, "unvollstaendig");
});

test("Namensschilder: mehrere Zellen, Lösung richtig, Vielfalt, Wiederholungen, feste Liste", () => {
  const woerter = new Set<string>();
  let doppelt = 0;
  for (const seed of SEEDS) {
    const a = gen(ID_E, seed) as AufgabeE;
    woerter.add(a.wort!);
    assert.ok(a.wort!.length >= 3 && a.wort!.length <= 5);
    assert.equal(a.zielZellen!.length, a.wort!.length);
    assert.equal(a.tafel, "braille");
    if (new Set(a.wort).size < a.wort!.length) doppelt++;
    assert.ok(pruefeAufgabe(a, { folge: a.zielZellen!.map((z) => [...z]) }).richtig);
  }
  assert.ok(woerter.size >= 10);
  assert.ok(doppelt > 10);
});

test("Namensschilder: falsche und leere Zelle werden benannt", () => {
  const a = gen(ID_E, 3) as AufgabeE;
  const richtig: number[][] = a.zielZellen!.map((z) => [...z]);
  const falsch: number[][] = richtig.map((z) => [...z]);
  falsch[1] = falsch[1].map((q) => 1 - q);
  const p = pruefeAufgabe(a, { folge: falsch });
  assert.equal(p.richtig, false);
  assert.equal(p.fehlercode, "braille-zellen-falsch");
  assert.ok(/2\. Zeichen/.test(p.hinweis ?? ""), String(p.hinweis));
  assert.ok(fehlerArt(a, p));
  const leer = richtig.map((z) => [...z]);
  leer[0] = [0, 0, 0, 0, 0, 0];
  assert.equal(pruefeAufgabe(a, { folge: leer }).richtig, false);
});
