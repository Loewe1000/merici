// BI4 „Wie viele Muster passen in n Bit?“ und der n-Bit-Generator mit Kontext – npx tsx --test server/tests/kodier-bi4-neu.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import type { Aufgabe, AufgabeB, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { kodierAbschnitt } from "../../src/content/kodier/defs.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { pruefeB, pruefeT } from "../../src/content/kodier/pruefen.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { musterZaehlenGenerator, schalterNoetigGenerator, verdoppelnGenerator } from "../../src/content/kodier/anzahlGeneratoren.ts";
import { mindestSchalter } from "../../src/content/kodier/anzahlHilfe.ts";

const SEEDS = Array.from({ length: 80 }, (_, i) => i * 7 + 1);
const gen = (id: string, seed: number): Aufgabe => KATALOG.find((e) => e.id === id)!.generator(seed);
const t = (id: string, seed: number) => gen(id, seed) as AufgabeT;
const b = (id: string, seed: number) => gen(id, seed) as AufgabeB;
const tippe = (a: AufgabeT, text: string) => pruefeAufgabe(a, { text });

function ohneUndefined(wert: unknown, pfad: string): void {
  if (wert === undefined) assert.fail(`undefined bei ${pfad}`);
  if (wert && typeof wert === "object") for (const [k, v] of Object.entries(wert)) ohneUndefined(v, `${pfad}.${k}`);
}

test("BI4 steht im Unterkapitel Binärkodierung, in der Reihenfolge verdoppeln, zählen, brauchen", () => {
  const ids = ["bi4-verdoppeln-luecken", "bi4-muster-zaehlen", "bi4-schalter-noetig"];
  for (const id of ids) {
    const e = KATALOG.find((x) => x.id === id)!;
    assert.equal(e.kompetenz, "BI4");
    assert.equal(kodierAbschnitt(e), "Binärkodierung");
  }
});

test("Die Lösung wird erkannt, Texte ohne Gedankenstriche, Tipps verschieden, keine undefined-Felder", () => {
  for (const id of ["bi4-verdoppeln-luecken", "bi4-muster-zaehlen", "bi4-schalter-noetig"]) {
    for (const seed of SEEDS) {
      const a = gen(id, seed);
      ohneUndefined(a, id);
      assert.equal(new Set(a.tipps).size, 3);
      assert.ok(!/—| – /.test(JSON.stringify(a)), `${id}: Gedankenstrich`);
      if (a.format === "T") assert.ok(pruefeAufgabe(a, { text: a.erwartet[0] }).richtig, id);
      else assert.ok(pruefeAufgabe(a, { luecken: [...(a as AufgabeB).loesung] }).richtig, id);
    }
  }
});

test("Vielfalt über Seeds: n, Rahmen und Anzahlen wechseln", () => {
  const muster = new Set(SEEDS.map((s) => t("bi4-muster-zaehlen", s).erwartet[0]));
  assert.ok(muster.size >= 6, `${muster.size} verschiedene Lösungen`);
  assert.ok(SEEDS.some((s) => Number(t("bi4-muster-zaehlen", s).erwartet[0]) >= 512), "Tastenfeld mit 9 oder 10 Schaltern kommt vor");
  assert.ok(new Set(SEEDS.map((s) => t("bi4-muster-zaehlen", s).auftrag.slice(0, 20))).size >= 3, "mehrere Rahmen");
  const ks = new Set(SEEDS.map((s) => t("bi4-schalter-noetig", s).erwartet[0]));
  assert.ok(ks.size >= 5, `${ks.size} verschiedene Schalterzahlen`);
  assert.ok(new Set(SEEDS.map((s) => t("bi4-schalter-noetig", s).auftrag.slice(0, 20))).size >= 3, "mehrere Rahmen");
  assert.ok(new Set(SEEDS.map((s) => b("bi4-verdoppeln-luecken", s).loesung[0])).size >= 3);
});

test("bi4-schalter-noetig: genau k Schalter, Randfälle 2 hoch k und 2 hoch k-1 plus 1 kommen vor", () => {
  let genau = 0;
  let knapp = 0;
  for (const seed of SEEDS.concat(Array.from({ length: 200 }, (_, i) => 1000 + i))) {
    const a = t("bi4-schalter-noetig", seed);
    const k = Number(a.erwartet[0]);
    const m = Number((a.reiz[0] as { text: string }).text.replace(/\D/g, ""));
    assert.equal(mindestSchalter(m), k, `${a.auftrag}`);
    if (m === 2 ** k) genau++;
    if (m === 2 ** (k - 1) + 1) knapp++;
  }
  assert.ok(genau > 10 && knapp > 10, `${genau} / ${knapp}`);
});

test("bi4-muster-zaehlen: typische Fehler bekommen ihren Fehlercode", () => {
  const erwartetCode = (n: number, soll: number, ist: number, code: string, a: AufgabeT) => {
    const p = tippe(a, String(ist));
    assert.equal(p.fehlercode, code, `n=${n} soll=${soll} ist=${ist}`);
    assert.ok(!p.richtig);
  };
  let geprueft = 0;
  for (const seed of SEEDS) {
    const a = t("bi4-muster-zaehlen", seed);
    const soll = Number(a.erwartet[0]);
    const n = Math.log2(soll);
    erwartetCode(n, soll, n, "schalter-gezaehlt", a);
    erwartetCode(n, soll, 2 * n, "mal-statt-hoch", a);
    if (n * n !== soll) erwartetCode(n, soll, n * n, "quadriert", a);
    erwartetCode(n, soll, soll - 1, "null-vergessen", a);
    if (soll / 2 !== 2 * n) erwartetCode(n, soll, soll / 2, "einmal-zu-selten", a); // bei 4 Schaltern ist die Hälfte auch 2 mal 4
    erwartetCode(n, soll, soll * 2, "einmal-zu-oft", a);
    const sonst = tippe(a, String(soll + 3));
    assert.ok(!sonst.richtig && sonst.hinweis!.includes("verdopple"));
    assert.ok(!sonst.hinweis!.includes(String(soll)), "Lösung nicht verraten");
    assert.ok(fehlerArt(a, tippe(a, String(n)))!.tag.length >= 3);
    geprueft++;
  }
  assert.equal(geprueft, SEEDS.length);
});

test("bi4-schalter-noetig: zu wenig, einer zu viel, Muster mit Schaltern verwechselt", () => {
  for (const seed of SEEDS) {
    const a = t("bi4-schalter-noetig", seed);
    const k = Number(a.erwartet[0]);
    const m = Number((a.reiz[0] as { text: string }).text.replace(/\D/g, ""));
    const zuWenig = tippe(a, String(k - 1));
    assert.equal(zuWenig.fehlercode, "zu-wenig-muster");
    assert.ok(zuWenig.hinweis!.includes(String(2 ** (k - 1))) && zuWenig.hinweis!.includes(String(m)));
    assert.ok(!zuWenig.hinweis!.includes(`${k} Schalter`), "Lösung nicht verraten");
    const eins = tippe(a, String(k + 1));
    assert.equal(eins.fehlercode, "eins-zu-viel");
    assert.equal(tippe(a, String(k + 2)).fehlercode, "ein-schalter-je-ding");
    assert.equal(tippe(a, String(m)).fehlercode, k + 1 === m ? "eins-zu-viel" : "ein-schalter-je-ding");
  }
});

test("bi4-verdoppeln-luecken: Wortliste, additive Ablenker und falsche Verdopplung bekommen Rückmeldungen", () => {
  for (const seed of SEEDS) {
    const a = b("bi4-verdoppeln-luecken", seed);
    assert.equal(a.loesung.length, 4);
    assert.equal(new Set(a.wortliste).size, a.wortliste.length, "Wörter einmalig");
    for (const w of a.loesung) assert.ok(a.wortliste.includes(w));
    assert.ok(pruefeB(a, a.loesung).richtig);
    const zahlen = a.loesung.slice(0, 3).map(Number);
    assert.ok(zahlen.every((x, i) => i === 0 || x === 2 * zahlen[i - 1]) && Math.max(...zahlen) <= 256);
    // Ablenker: vorherige Zahl plus 2 in der ersten passenden Lücke, sonst eine der Ablenker-Zahlen aus der Liste
    const ablenker = a.wortliste.filter((w) => !a.loesung.includes(w) && !Number.isNaN(Number(w)));
    assert.equal(ablenker.length, 2);
    const falsch = [...a.loesung];
    falsch[0] = String(zahlen[0] / 2 + 2);
    if (a.wortliste.includes(falsch[0]) && falsch[0] !== a.loesung[0]) assert.equal(pruefeAufgabe(a, { luecken: falsch }).fehlercode, "schalter-addiert");
    const verdreifacht = [...a.loesung];
    verdreifacht[3] = "verdreifacht";
    assert.equal(pruefeAufgabe(a, { luecken: verdreifacht }).fehlercode, "verdoppeln-falsch");
    verdreifacht[3] = "halbiert";
    assert.equal(pruefeAufgabe(a, { luecken: verdreifacht }).fehlercode, "verdoppeln-falsch");
    // jeder Ablenker aus der Liste, in eine Zahllücke gesetzt, wird als falsch erkannt
    for (const x of ablenker) {
      const probe = [...a.loesung];
      probe[1] = x;
      const p = pruefeAufgabe(a, { luecken: probe });
      assert.ok(!p.richtig);
      assert.ok(["schalter-addiert", "luecke-falsch"].includes(p.fehlercode!));
    }
    const leer = pruefeAufgabe(a, { luecken: ["", "", "", ""] });
    assert.equal(leer.fehlercode, "unvollstaendig");
  }
  // mindestens ein Ablenker ist additiv zu erkennen
  const addiert = SEEDS.filter((s) => {
    const a = b("bi4-verdoppeln-luecken", s);
    return a.loesung.slice(0, 3).some((w, i) => a.wortliste.some((x) => !a.loesung.includes(x) && Number(x) === Number(w) / 2 + 2 && i >= 0));
  });
  assert.ok(addiert.length > 0);
});

test("Der Generator mit Kontext: Braille (6 Punkte), Farbe (große Zahlen), Bild (Graustufen) mit eigenem Rahmen", () => {
  const punkte = { eins: "Punkt", viele: "Punkte", mitViele: "Punkten" };
  const braille = musterZaehlenGenerator({
    id: "test-braille-muster", titel: "Wie viele Zeichen?", kompetenz: "ZC3", station: "Zeichencodes", schalter: punkte, zustaende: ["flach", "erhaben"],
    szenen: [{ n: [6, 6], auftrag: (n) => `Eine Braillezelle hat ${n} Punkte. Wie viele Zeichen passen hinein? Tippe die Zahl.`, reiz: () => ({ art: "text", text: "6 Punkte" }) }],
  });
  const a = braille(3);
  assert.equal(a.erwartet[0], "64");
  assert.ok(pruefeAufgabe(a, { text: "64" }).richtig);
  assert.equal(pruefeAufgabe(a, { text: "6" }).fehlercode, "schalter-gezaehlt");
  assert.ok(pruefeAufgabe(a, { text: "6" }).hinweis!.includes("Punkte"));
  assert.equal(pruefeAufgabe(a, { text: "63" }).fehlercode, "null-vergessen");

  const farbe = musterZaehlenGenerator({
    id: "test-farbe-muster", titel: "Wie viele Farben?", kompetenz: "RG1", station: "Farbmischer", schalter: { eins: "Bit", viele: "Bit", mitViele: "Bit" },
    szenen: [{ n: [24, 24], auftrag: () => "Eine Farbe hat 3 Byte. Wie viele Farben gibt es? Tippe die Zahl." }],
  })(1);
  assert.equal(farbe.erwartet[0], "16777216");
  assert.ok(pruefeAufgabe(farbe, { text: "16 777 216" }).richtig);
  assert.ok(pruefeAufgabe(farbe, { text: "16.777.216" }).richtig);
  assert.equal(pruefeAufgabe(farbe, { text: "24" }).fehlercode, "schalter-gezaehlt");

  const grau = schalterNoetigGenerator({
    id: "test-grau-bit", titel: "Wie viele Bit?", kompetenz: "BK2", station: "Pixelwand", schalter: { eins: "Bit", viele: "Bit", mitViele: "Bit" },
    szenen: [{ k: [7, 7], dinge: "Graustufen", auftrag: (m) => `Ein Bild hat ${m} Graustufen. Wie viele Bit braucht ein Pixel mindestens? Tippe die Zahl.` }],
  });
  for (const seed of SEEDS.slice(0, 20)) {
    const g = grau(seed);
    assert.equal(g.erwartet[0], "7");
    assert.ok(pruefeT(g, "7").richtig);
    assert.equal(pruefeAufgabe(g, { text: "6" }).fehlercode, "zu-wenig-muster");
  }

  const doppelt = verdoppelnGenerator({
    id: "test-verdoppeln-braille", titel: "Punkt für Punkt", kompetenz: "ZC3", station: "Zeichencodes", schalter: punkte, zustaende: ["flach", "erhaben"],
    szenen: [{ start: [1, 1], auftrag: "Eine Zelle bekommt Punkt für Punkt dazu. Wie viele Zeichen passen hinein?" }],
  })(5);
  assert.ok(doppelt.teile.some((x) => typeof x === "string" && x.includes("flach und erhaben")));
  assert.deepEqual(doppelt.loesung, ["4", "8", "16", "verdoppelt"]);
});
