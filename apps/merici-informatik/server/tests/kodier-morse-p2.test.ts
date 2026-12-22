// Welle 3, Morse (P2): zc2-morse-ziffer-muster (S), zc3-morse-dauer (T), zc3-morse-ohne-pausen (S)
// npx tsx --test server/tests/kodier-morse-p2.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { books, getBlockDef, taskFromSeed } from "../../src/content/index.ts";
import type { AufgabeS, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { MORSE } from "../../src/content/kodier/codes.ts";
import { DAUER_REGELN, dauerVon } from "../../src/content/kodier/morseDauerHilfe.ts";
import { DAUER_BUCHSTABEN, DAUER_KURZ, DAUER_LANG, DOPPELGAENGER, WOERTER_POOL } from "../../src/content/kodier/morseGeneratoren3.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const holS = (id: string, seed: number) => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as AufgabeS;
const holT = (seed: number) => kodierAufgabeVon(taskFromSeed(getBlockDef("zc3-morse-dauer")!, 1, seed)) as AufgabeT;
const S = (a: AufgabeS, wahl: string) => pruefeAufgabe(a, { wahl });
const T = (a: AufgabeT, text: string) => pruefeAufgabe(a, { text });
const tag = (a: AufgabeS | AufgabeT, fehlercode: string | undefined) => fehlerArt(a, { richtig: false, fehlercode })?.tag;
const SEEDS = Array.from({ length: 400 }, (_, i) => i + 1);
const ohnePausen = (w: string) => [...w].map((b) => MORSE[b]).join("");
const mitPausen = (w: string) => [...w].map((b) => MORSE[b]).join(" ");
const keinDash = (a: AufgabeS | AufgabeT) => assert.ok(!/ – |—/.test(a.auftrag + a.erklaerung + a.tipps.join(" ")), `${a.id}: Gedankenstrich`);

test("Alle drei Übungen liegen im Morse-Unterkapitel an der geplanten Stelle", () => {
  const ids = books.find((b) => b.id === "codier")!.chapters[0].sections.find((s) => s.title === "Morsecode")!.blocks.map((b) => b.id);
  for (const id of ["zc2-morse-ziffer-muster", "zc3-morse-dauer", "zc3-morse-ohne-pausen"]) assert.ok(ids.includes(id), id);
  assert.ok(ids.indexOf("zc2-morse-wort-waehlen") < ids.indexOf("zc2-morse-ziffer-muster"));
  assert.ok(ids.indexOf("zc2-morse-ziffer-muster") < ids.indexOf("zc2-morse-lesefehler"));
  assert.ok(ids.indexOf("zc3-morse-dauer") < ids.indexOf("zc3-morse-ohne-pausen"));
});

test("Zerrissene Tafel: genau eine Option passt, Optionen und Hinweise stimmen, alle Ziffern kommen vor", () => {
  const ziele = new Set<string>();
  const haelften = new Set<string>();
  for (const seed of SEEDS) {
    const a = holS("zc2-morse-ziffer-muster", seed);
    keinDash(a);
    assert.equal(a.reiz.art, "morse");
    if (a.reiz.art !== "morse") continue;
    const gruppen = a.reiz.code.split(" ");
    const kopf = a.reiz.kopf!;
    assert.equal(gruppen.length, 4);
    assert.equal(kopf.length, 4);
    gruppen.forEach((g, i) => assert.equal(g, MORSE[kopf[i]]));
    const fehlend = "1234567890".split("").filter((d) => d !== "0" || true).find((d) => {
      const erste = "12345".includes(d) === "12345".includes(kopf[0]);
      return erste && !kopf.includes(d);
    })!;
    ziele.add(fehlend);
    haelften.add("12345".includes(fehlend) ? "erste" : "zweite");
    assert.equal(a.optionen.length, 4);
    const korrekt = a.optionen.filter((o) => o.text === MORSE[fehlend]);
    assert.equal(korrekt.length, 1);
    assert.equal(a.richtig, korrekt[0].id);
    assert.equal(new Set(a.optionen.map((o) => o.text)).size, 4);
    // Genau eine Option hat fünf Zeichen und das Muster der Hälfte
    const muster = (code: string) => (("12345".includes(fehlend) ? /^\.+-*$/ : /^-+\.*$/).test(code) && code.length === 5);
    assert.equal(a.optionen.filter((o) => muster(o.text)).length, 1, `${seed}: Muster eindeutig`);
    assert.ok(S(a, a.richtig).richtig);
    for (const o of a.optionen.filter((x) => x.id !== a.richtig)) {
      const p = S(a, o.id);
      assert.ok(!p.richtig);
      assert.ok(p.hinweis && !/Falsch/.test(p.hinweis), `${seed}: Hinweis`);
      assert.ok(o.fehlercode === "muster-laenge" || o.fehlercode === "muster-gespiegelt");
      assert.equal(p.fehlercode, o.fehlercode);
      assert.ok(tag(a, p.fehlercode));
      if (o.fehlercode === "muster-laenge") assert.ok(o.text.length !== 5 && p.hinweis!.includes(`${o.text.length} Zeichen`));
      else assert.ok(o.text.length === 5 && p.hinweis!.includes("Das ist die Folge für die"));
    }
    assert.ok(!a.tipps.some((t) => t.includes(MORSE[fehlend])), "Tipps verraten die Folge nicht");
    // Keine Felder mit undefined
    for (const o of a.optionen) for (const wert of Object.values(o)) assert.notEqual(wert, undefined);
  }
  assert.equal(ziele.size, 10);
  assert.equal(haelften.size, 2);
});

test("Dauer: Formel stimmt mit dem Beispiel TOR, Lösung gilt, Stufen und Rechnung in der Erklärung", () => {
  assert.equal(dauerVon("- --- .-."), 27);
  assert.equal(dauerVon("-"), 3);
  assert.equal(dauerVon("---"), 11);
  assert.deepEqual(DAUER_REGELN, { punkt: 1, strich: 3, innen: 1, zwischen: 3 });
  assert.ok(DAUER_BUCHSTABEN.every((b) => MORSE[b].length >= 2));
  assert.ok(DAUER_KURZ.length >= 15 && DAUER_LANG.length >= 15);
  const laengen = new Set<number>();
  for (const seed of SEEDS) {
    const a = holT(seed);
    keinDash(a);
    const reiz = a.reiz[0];
    assert.equal(reiz.art, "morse");
    if (reiz.art !== "morse") continue;
    const ergebnis = dauerVon(reiz.code);
    assert.deepEqual(a.erwartet, [String(ergebnis)]);
    assert.ok(ergebnis <= 45, `${seed}: ${ergebnis}`);
    assert.ok(T(a, String(ergebnis)).richtig);
    assert.ok(T(a, ` ${ergebnis}. `).richtig);
    assert.equal(a.eingabe.art, "zahl");
    assert.equal(a.tafel, "morse");
    laengen.add(reiz.code.split(" ").length);
    assert.ok(a.erklaerung.includes(`= ${ergebnis} Einheit`), a.erklaerung);
    assert.ok(a.erklaerung.includes(String(ergebnis)));
    assert.ok(!T(a, String(ergebnis + 1)).richtig);
    assert.equal(new Set(a.tipps).size, 3);
    // Die Tipps nennen nie das Ergebnis des ganzen Wortes
    if (reiz.code.includes(" ")) assert.ok(!a.tipps.some((t) => new RegExp(`\\b${ergebnis}\\b`).test(t)), `${seed}: Tipp nennt Ergebnis`);
  }
  assert.deepEqual([...laengen].sort(), [1, 2, 3, 4]);
});

test("Dauer: Beispiel TOR, typische Fehler bekommen ihren Fehlercode, die Lösung wird nie genannt", () => {
  // TOR: Signale 3 + 9 + 5 = 17, mit Pausen im Buchstaben 21, mit Buchstabenpausen ohne innere 23 (3 + 9 + 5 + 6)
  const a = holT(1);
  const tor: AufgabeT = {
    ...a,
    reiz: [{ art: "morse", code: "- --- .-." }],
    erwartet: ["27"],
  };
  const pruef = (text: string) => T(tor, text);
  assert.equal(pruef("27").richtig, true);
  assert.equal(pruef("17").fehlercode, "dauer-pausen-vergessen");
  assert.equal(pruef("21").fehlercode, "dauer-buchstabenpause");
  assert.equal(pruef("23").fehlercode, "dauer-pausen-vergessen");
  // alle Pausen 1: 3 + 11 + 7 + 2 = 23 gleich wie oben (feste Reihenfolge); Strich als 2: 2 + 7 + 5 + 6 + ... prüfen
  const strichZwei = dauerVon("- --- .-.", { ...DAUER_REGELN, strich: 2 });
  assert.equal(pruef(String(strichZwei)).fehlercode, "dauer-strich");
  for (const text of ["17", "21", "23", String(strichZwei), "99", "5"]) {
    const p = pruef(text);
    assert.ok(p.hinweis && !/\b27\b/.test(p.hinweis), `${text}: ${p.hinweis}`);
    assert.ok(tag(tor, p.fehlercode), `${text}: Stichwort`);
  }
  assert.match(pruef("99").hinweis!, /zu groß/);
  assert.match(pruef("5").hinweis!, /zu klein/);
  assert.ok(tag(tor, "dauer-pausen-vergessen") && tag(tor, "dauer-buchstabenpause") && tag(tor, "dauer-strich"));
});

test("Dauer: über alle Seeds bekommt jede erkannte Fehlrechnung einen Hinweis ohne die Lösung", () => {
  for (const seed of SEEDS) {
    const a = holT(seed);
    const reiz = a.reiz[0];
    if (reiz.art !== "morse") continue;
    const soll = Number(a.erwartet[0]);
    const falsche = [
      dauerVon(reiz.code, { ...DAUER_REGELN, innen: 0, zwischen: 0 }),
      dauerVon(reiz.code, { ...DAUER_REGELN, zwischen: 0 }),
      dauerVon(reiz.code, { ...DAUER_REGELN, strich: 2 }),
      soll + 1,
      soll - 1,
    ].filter((n) => n !== soll && n > 0);
    for (const n of falsche) {
      const p = T(a, String(n));
      assert.ok(!p.richtig, `${seed}: ${n}`);
      assert.ok(p.fehlercode && tag(a, p.fehlercode), `${seed}: ${n} ohne Stichwort`);
      assert.ok(p.hinweis && !new RegExp(`\\b${soll}\\b`).test(p.hinweis), `${seed}: Hinweis nennt Lösung`);
    }
  }
});

test("Doppelgänger-Gruppen: gleiche Folge ohne Pausen, vollständig im Wortvorrat, mindestens zwölf", () => {
  assert.ok(DOPPELGAENGER.length >= 12);
  const alle = DOPPELGAENGER.flat();
  assert.equal(new Set(alle).size, alle.length, "kein Wort in zwei Gruppen");
  for (const g of DOPPELGAENGER) {
    assert.ok(g.length >= 2);
    const folge = ohnePausen(g[0]);
    for (const w of g) {
      assert.match(w, /^[A-Z]+$/);
      assert.equal(ohnePausen(w), folge, `${g.join("/")}: ${w}`);
    }
    // Im ganzen Wortvorrat gibt es kein weiteres Wort mit dieser Folge
    for (const w of WOERTER_POOL) if (ohnePausen(w) === folge) assert.ok(g.includes(w), `${w} fehlt in ${g.join("/")}`);
    assert.ok(folge.length <= 11);
    // mit Pausen unterscheiden sich die Wörter
    assert.equal(new Set(g.map(mitPausen)).size, g.length);
  }
});

test("Ohne Pausen: genau eine Option passt zur Folge, Ablenker und Hinweise stimmen, Vielfalt über Seeds", () => {
  const gruppen = new Set<string>();
  const rahmen = new Set<string>();
  let gleichLangMitAbweichung = 0;
  for (const seed of SEEDS) {
    const a = holS("zc3-morse-ohne-pausen", seed);
    keinDash(a);
    assert.equal(a.reiz.art, "morse");
    if (a.reiz.art !== "morse") continue;
    const folge = a.reiz.code;
    assert.ok(!folge.includes(" "), "ohne Pausen: eine Gruppe");
    assert.equal(a.optionen.length, 4);
    const woerter = a.optionen.map((o) => o.text);
    assert.equal(new Set(woerter).size, 4);
    // Eindeutig: genau eine Option ergibt ohne Pausen die Folge
    const passend = a.optionen.filter((o) => ohnePausen(o.text) === folge);
    assert.equal(passend.length, 1, `${seed}: ${woerter.join(", ")}`);
    assert.equal(a.richtig, passend[0].id);
    // Das Wort im Auftrag ist keine Option, hat aber dieselbe Folge
    const gruppe = DOPPELGAENGER.find((g) => g.includes(passend[0].text))!;
    const imAuftrag = gruppe.filter((w) => w !== passend[0].text && new RegExp(`\\b${w}\\b`).test(a.auftrag));
    assert.equal(imAuftrag.length, 1, `${seed}: genau ein Wort aus der Gruppe im Auftrag`);
    for (const w of woerter) assert.ok(w !== imAuftrag[0], `${seed}: ${w} steht im Auftrag und bei den Optionen`);
    assert.ok(a.auftrag.includes(`${folge.length} Zeichen`));
    assert.ok(S(a, a.richtig).richtig);
    for (const o of a.optionen.filter((x) => x.id !== a.richtig)) {
      assert.ok(!gruppe.includes(o.text), `${seed}: Ablenker aus der Gruppe`);
      const p = S(a, o.id);
      assert.ok(!p.richtig);
      assert.ok(p.hinweis && !p.hinweis.includes(passend[0].text), `${seed}: Hinweis nennt die Lösung`);
      assert.ok(tag(a, p.fehlercode));
      const f = ohnePausen(o.text);
      if (f.length === folge.length) {
        assert.equal(p.fehlercode, "pausen-zeichen");
        assert.match(p.hinweis!, /Zeichen für Zeichen/);
        gleichLangMitAbweichung++;
      } else {
        assert.equal(p.fehlercode, "pausen-zeichenzahl");
        assert.ok(p.hinweis!.includes(`${f.length} Zeichen`) && p.hinweis!.includes(`hat ${folge.length}`));
        assert.ok(Math.abs(f.length - folge.length) <= 2);
      }
    }
    assert.equal(new Set(a.tipps).size, 3);
    assert.ok(!a.tipps.some((t) => t.includes(passend[0].text)), "Tipps nennen die Lösung nicht");
    assert.ok(a.erklaerung.includes("Pause"));
    gruppen.add(gruppe.join("/"));
    rahmen.add(a.auftrag.split(" ")[0] + a.auftrag.split(" ")[1]);
    for (const o of a.optionen) for (const wert of Object.values(o)) assert.notEqual(wert, undefined);
  }
  assert.equal(gruppen.size, DOPPELGAENGER.length, "alle Gruppen kommen vor");
  assert.ok(gleichLangMitAbweichung > 200, "Ablenker mit gleicher Zeichenzahl sind häufig");
  assert.ok(rahmen.size >= 2);
});
