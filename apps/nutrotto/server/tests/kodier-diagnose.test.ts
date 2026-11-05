// Themenspezifische Rückmeldungen an einer Stelle (content/kodier/diagnose.ts): Oberfläche und Server prüfen gleich,
// Fehlerarten haben Stichworte, Ablenker kennen ihren Denkfehler – npx tsx --test server/tests/kodier-diagnose.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import type { Aufgabe, AufgabeE, AufgabeF, AufgabeS, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { KATALOG, eintraegeFuer } from "../../src/content/kodier/katalog.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { pruefeF, pruefeS, pruefeT } from "../../src/content/kodier/pruefen.ts";
import { ergebnisWort, fehlerArt, kodierSummary } from "../../src/content/kodier/zusammenfassung.ts";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 5 + 1);
const gen = (id: string, seed: number): Aufgabe => KATALOG.find((e) => e.id === id)!.generator(seed);

test("Jeder Fehlercode, den eine falsche Antwort liefert, hat ein Stichwort (nicht nur „Antwort falsch“)", () => {
  const ohneStichwort = new Set<string>();
  for (const e of KATALOG) {
    for (const seed of SEEDS.slice(0, 25)) {
      const a = e.generator(seed);
      for (const variante of [0, 1, 2, 3, 4, 5]) {
        const p = pruefeEingaben(a, falscheAntwort(a, variante));
        const art = fehlerArt(a, p);
        if (art && art.tag === "Antwort falsch" && p.fehlercode !== "antwort-falsch") ohneStichwort.add(`${e.id}: ${p.fehlercode}`);
        if (art) assert.ok(art.tag.length >= 3 && art.tag.length <= 40, `${e.id}: Stichwort „${art.tag}“`);
      }
    }
  }
  assert.deepEqual([...ohneStichwort], []);
});

test("pruefeEingaben und pruefeAufgabe sind dieselbe Prüfung mit denselben Rückmeldungen", () => {
  for (const e of KATALOG.filter((x) => x.format !== "P")) {
    const a = e.generator(7);
    const falsch = falscheAntwort(a);
    assert.deepEqual(pruefeEingaben(a, falsch), pruefeAufgabe(a, falsch), e.id);
    assert.ok(pruefeAufgabe(a, richtigeAntwort(a)).richtig, e.id);
  }
});

test("Braille E: Die Rückmeldung nennt die Punkte (zu viel oder fehlt), auch ohne Oberfläche", () => {
  const eintrag = KATALOG.find((e) => e.format === "E" && e.id.includes("braille"))!;
  let geprueft = 0;
  for (const seed of SEEDS) {
    const a = eintrag.generator(seed) as AufgabeE;
    const soll = a.zielPunkte!;
    const aus = soll.findIndex((p) => p === 1);
    const weniger = soll.map((p, i) => (i === aus ? 0 : p));
    const p = pruefeEingaben(a, { punkte: weniger });
    assert.equal(p.richtig, false);
    assert.match(p.fehlercode ?? "", /^braille-/);
    assert.match(p.hinweis ?? "", /von 6 Punkten stimmen|Noch ist kein Punkt/);
    geprueft++;
  }
  assert.equal(geprueft, SEEDS.length);
});

test("Hex: Reste als Dezimalzahlen nebeneinander erkennt der Server genauso wie die Oberfläche", () => {
  let gefunden = 0;
  for (const seed of SEEDS.concat(SEEDS.map((s) => s + 1000))) {
    const a = gen("hx2-hex-schreiben", seed) as AufgabeT;
    const zahl = Number(a.reiz[0].art === "text" ? a.reiz[0].text : NaN);
    const [q, r] = [Math.floor(zahl / 16), zahl % 16];
    if (q < 10 && r < 10) continue;
    const p = pruefeEingaben(a, { text: `${q}${r}` });
    assert.equal(p.fehlercode, "reste-als-zahl", `Seed ${seed}`);
    gefunden++;
  }
  assert.ok(gefunden > 10);
});

test("Farbe E: Die Rückmeldung nennt die Kanäle, die schon stimmen", () => {
  const a = gen("rg1-farbe-einstellen", 3) as AufgabeE;
  const [r, g, b] = a.zielRgb!;
  const p = pruefeEingaben(a, { farbe: [r, g, (b + 128) % 256] });
  assert.equal(p.richtig, false);
  assert.match(p.hinweis ?? "", /Rot|Grün|Blau/);
});

test("Winker E: Die Rückmeldung nennt den Arm, der schon stimmt", () => {
  const eintrag = KATALOG.find((e) => e.format === "E" && e.id.includes("winker"))!;
  const a = eintrag.generator(4) as AufgabeE;
  const [l, r] = a.zielPaar!;
  const p = pruefeEingaben(a, { paar: [l, (r + 3) % 8] });
  assert.equal(p.richtig, false);
  assert.match(p.hinweis ?? "", /Arm links im Bild stimmt schon|Arme zeigen den Buchstaben/);
});

test("S: Jeder falsche Ablenker bei Binär, Morse und Unbekannten Kodierungen kennt seinen Denkfehler", () => {
  for (const id of ["bi1-bitreihe-auswaehlen", "zc1-morse-waehlen", "zc2-morse-wort-waehlen", "ck1-codebuch-waehlen", "ck2-zahlen-waehlen"]) {
    let mitHinweis = 0;
    let falsche = 0;
    const hinweise = new Set<string>();
    for (const seed of SEEDS) {
      const a = gen(id, seed) as AufgabeS;
      for (const o of a.optionen.filter((x) => x.id !== a.richtig)) {
        falsche++;
        const p = pruefeS(a, o.id);
        assert.equal(p.richtig, false);
        if (o.hinweis) {
          mitHinweis++;
          assert.equal(p.hinweis, o.hinweis);
          assert.ok(o.fehlercode, `${id}: Fehlercode fehlt`);
          assert.equal(p.fehlercode, o.fehlercode);
          hinweise.add(o.hinweis);
        }
        assert.ok(!/—| – /.test(p.hinweis ?? ""), `${id}: Gedankenstrich`);
      }
      // die richtige Antwort hat nie einen Hinweis
      assert.equal(a.optionen.find((x) => x.id === a.richtig)!.hinweis, undefined);
    }
    // Jeder falsche Ablenker hat einen Hinweis
    assert.ok(mitHinweis >= falsche * 0.99, `${id}: ${mitHinweis} von ${falsche}`);
    assert.ok(hinweise.size >= 3, id);
  }
});

test("S Binär: Die drei Denkfehler (gespiegelt, Nullen gezählt, ein Stellenwert daneben) werden unterschieden", () => {
  const codes = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("bi1-bitreihe-auswaehlen", seed) as AufgabeS;
    for (const o of a.optionen) if (o.fehlercode) codes.add(o.fehlercode);
  }
  assert.deepEqual([...codes].sort(), ["bitreihe-gespiegelt", "nullen-gezaehlt", "stellenwert-verrutscht"]);
});

test("T: Die Rückmeldung nennt die erste Stelle, die nicht stimmt", () => {
  let geprueft = 0;
  for (const e of KATALOG.filter((x) => x.format === "T")) {
    for (const seed of SEEDS.slice(0, 12)) {
      const a = e.generator(seed) as AufgabeT;
      if (a.eingabe.art === "zahl" || a.eingabe.art === "rgb") continue;
      const soll = a.erwartet[0];
      if (!/^[A-Z0-9]{3,}$/.test(soll)) continue;
      // die letzte Stelle ändern: Länge bleibt gleich
      const falsch = soll.slice(0, -1) + (soll.endsWith("Q") ? "R" : "Q");
      const p = pruefeT(a, falsch);
      if (p.richtig || p.fehlercode !== "zeichen-falsch") continue;
      assert.match(p.hinweis ?? "", new RegExp(`(Der ${soll.length}\\. Buchstabe|Die ${soll.length}\\. (Stelle|Ziffer)) stimmt noch nicht\\.`), `${e.id}: ${p.hinweis}`);
      geprueft++;
    }
  }
  assert.ok(geprueft > 10);
  // zwei falsche Stellen, die erste vorn: „der erste Fehler“
  const a = gen("zc2-winker-lesen", 5) as AufgabeT;
  const soll = [...a.erwartet[0]];
  const andere = (b: string) => (b === "Q" ? "R" : "Q");
  const falsch = soll.map((b, i) => (i === 0 || i === soll.length - 1 ? andere(b) : b)).join("");
  assert.match(pruefeT(a, falsch).hinweis ?? "", /Der erste Fehler steht beim 1\. Buchstaben\./);
});

test("T Morse: Die Rückmeldung nennt den ersten falschen Buchstaben", () => {
  const a = gen("zc1-morse-schreiben", 9) as AufgabeT;
  const gruppen = a.erwartet[0].split(" ");
  const kaputt = [...gruppen];
  kaputt[kaputt.length - 1] = kaputt[kaputt.length - 1] === "." ? "-" : ".";
  const p = pruefeT(a, kaputt.join(" "));
  assert.equal(p.richtig, false);
  assert.match(p.hinweis ?? "", new RegExp(`Der ${gruppen.length}\\. Buchstabe stimmt noch nicht`));
});

test("F: Der Fehlercode nennt die übersehene Fehlerart der Aufgabe", () => {
  const arten = new Set<string>();
  for (const e of KATALOG.filter((x) => x.format === "F")) {
    for (const seed of SEEDS.slice(0, 10)) {
      const a = e.generator(seed) as AufgabeF;
      const daneben = a.fehlerIndex === 0 ? 1 : 0;
      const p = pruefeF(a, daneben);
      assert.equal(p.fehlercode, `uebersehen-${a.fehlerCode}`, e.id);
      const art = fehlerArt(a, p);
      assert.ok(art && art.tag.startsWith("Übersehen: "), `${e.id}: ${art?.tag}`);
      arten.add(a.fehlerCode);
    }
  }
  assert.ok(arten.size >= 8, [...arten].join());
});

test("Unbekannte Kodierungen T: Code abgeschrieben, Codebuch falsch herum, im Alphabet verzählt", () => {
  const buch = gen("ck1-codebuch-lesen", 3) as AufgabeT;
  const text = buch.reiz[0].art === "text" ? buch.reiz[0].text : "";
  const code = /Code: ([A-Z]+)$/.exec(text)![1];
  assert.equal(pruefeAufgabe(buch, { text: code }).fehlercode, "code-abgeschrieben");
  const klarZuCode = new Map(
    text
      .replace(/^Codebuch: /, "")
      .split("\n")[0]
      .split(" · ")
      .map((t) => t.split("→") as [string, string]),
  );
  const verkehrt = [...code].map((c) => klarZuCode.get(c) ?? "?").join("");
  if (verkehrt.replace(/\?/g, "").length >= 2 && verkehrt !== buch.erwartet[0]) assert.equal(pruefeAufgabe(buch, { text: verkehrt }).fehlercode, "richtung-verkehrt");

  let verzaehlt = 0;
  for (const seed of SEEDS) {
    const a = gen("ck2-alphabetzahlen", seed) as AufgabeT;
    const wort = a.erwartet[0];
    const daneben = [...wort].map((b, i) => (i === 0 ? String.fromCharCode(b === "Z" ? 89 : b.charCodeAt(0) + 1) : b)).join("");
    assert.equal(pruefeAufgabe(a, { text: daneben }).fehlercode, "verzaehlt", `Seed ${seed}`);
    verzaehlt++;
  }
  assert.ok(verzaehlt > 30);
});

test("RGB-Eingabe: drei Felder, die Eingabe ist der Text „R, G, B“", () => {
  const a = gen("rg3-hex-als-rgb", 11) as AufgabeT;
  assert.equal(a.eingabe.art, "rgb");
  assert.ok(pruefeAufgabe(a, { text: a.erwartet[0] }).richtig);
  const [r, g, b] = a.erwartet[0].split(",").map((x) => Number(x.trim()));
  assert.ok(pruefeAufgabe(a, { text: `${r}, ${g}, ${b}` }).richtig);
  const vertauscht = pruefeAufgabe(a, { text: `${b}, ${g}, ${r}` });
  if (r !== b) assert.match(vertauscht.hinweis ?? "", /Reihenfolge/);
});

test("Katalog: Binär Einstellen vor Rechenweg; Auswertungswort nennt den Versuch auch beim Programm", () => {
  assert.deepEqual(
    eintraegeFuer("Schalterreihe", "BI2").map((e) => e.format),
    ["E", "R", "T", "F", "P"],
  );
  assert.equal(ergebnisWort("first"), "im 1. Versuch richtig");
  assert.equal(ergebnisWort("second", 2), "im 2. Versuch richtig");
  assert.equal(ergebnisWort("second", 3), "im 3. Versuch richtig");
  assert.equal(ergebnisWort("failed", 3), "nicht gelöst");
  const a = gen("bi2-programm", 5);
  const log = { v: 1, ergebnis: "second", versuche: 3, tipps: 0, antwort: { programm: "x" } };
  assert.match(kodierSummary(a, log), /im 3\. Versuch richtig/);
});

test("Binär T: Die Reste von oben nach unten gelesen bekommen einen eigenen Hinweis", () => {
  let gefunden = 0;
  for (const seed of SEEDS) {
    const a = gen("bi2-binaer-schreiben", seed) as AufgabeT;
    const soll = a.erwartet[0].replace(/^0+(?=.)/, "");
    const gespiegelt = [...soll].reverse().join("");
    if (gespiegelt === soll) continue;
    const p = pruefeAufgabe(a, { text: gespiegelt });
    assert.equal(p.fehlercode, "reste-umgekehrt", `Seed ${seed}`);
    gefunden++;
  }
  assert.ok(gefunden > 30);
});
