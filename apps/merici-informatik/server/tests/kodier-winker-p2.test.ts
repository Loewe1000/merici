// Winkeralphabet Welle 3 (P2): Welche Figur zeigt das?, Wo hat sich Nutrotto verwinkt?, Zwei Wörter winken, Die Bergzeichen
// npx tsx --test server/tests/kodier-winker-p2.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import type { Aufgabe, AufgabeF, AufgabeS, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { kodierAbschnitt } from "../../src/content/kodier/defs.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { WINKER, winkerBuchstabe } from "../../src/content/kodier/codes.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { WINKER_SAETZE } from "../../src/content/kodier/winkerGeneratoren3.ts";

const SEEDS = Array.from({ length: 120 }, (_, i) => i * 7 + 1);
const IDS = ["zc1-winker-figur-waehlen", "zc2-winker-fehler", "zc2-winker-satz", "zc2-winker-bergzeichen"];
const gen = (id: string, seed: number): Aufgabe => KATALOG.find((e) => e.id === id)!.generator(seed);

function ohneUndefined(wert: unknown, pfad: string): void {
  if (wert === undefined) assert.fail(`undefined bei ${pfad}`);
  if (wert && typeof wert === "object") for (const [k, v] of Object.entries(wert)) ohneUndefined(v, `${pfad}.${k}`);
}

const NOMEN = new Set(["Hilfe", "Wasser", "Essen", "Gefahr"]);
const klein = (w: string): string => (NOMEN.has(w) ? w : w.charAt(0).toLowerCase() + w.slice(1));

test("Alle vier stehen im Unterkapitel Winkeralphabet, mit Format und Kompetenz aus dem Plan", () => {
  const soll: Record<string, [string, string]> = {
    "zc1-winker-figur-waehlen": ["S", "ZC1"],
    "zc2-winker-fehler": ["F", "ZC2"],
    "zc2-winker-satz": ["T", "ZC2"],
    "zc2-winker-bergzeichen": ["S", "ZC2"],
  };
  for (const id of IDS) {
    const e = KATALOG.find((x) => x.id === id)!;
    assert.deepEqual([e.format, e.kompetenz], soll[id], id);
    assert.equal(kodierAbschnitt(e), "Winkeralphabet", id);
  }
});

test("Texte ohne Gedankenstriche, Tipps verschieden, keine undefined-Felder", () => {
  for (const id of IDS)
    for (const seed of SEEDS) {
      const a = gen(id, seed);
      ohneUndefined(a, id);
      assert.equal(new Set(a.tipps).size, 3, id);
      assert.ok(!/—| – /.test(JSON.stringify(a)), `${id}: Gedankenstrich`);
      assert.ok(!/geheim|verschlüssel/i.test(JSON.stringify(a)), `${id}: Wortwahl`);
    }
});

test("zc1-winker-figur-waehlen: vier verschiedene Figuren, genau eine zeigt den Buchstaben, Ablenker haben ihren Code", () => {
  const codes = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("zc1-winker-figur-waehlen", seed) as AufgabeS;
    assert.equal(a.optionen.length, 4);
    assert.equal(new Set(a.optionen.map((o) => o.id)).size, 4);
    assert.equal(new Set(a.optionen.map((o) => o.text)).size, 4);
    const buchstabe = a.reiz.art === "text" ? a.reiz.text : "";
    const treffer = a.optionen.filter((o) => o.anzeige.art === "winker" && o.anzeige.folge[0][0] === WINKER[buchstabe][0] && o.anzeige.folge[0][1] === WINKER[buchstabe][1]);
    assert.equal(treffer.length, 1, `${seed}`);
    assert.equal(treffer[0].id, a.richtig);
    assert.ok(a.auftrag.includes(buchstabe));
    for (const o of a.optionen) {
      if (o.id === a.richtig) {
        assert.equal(pruefeAufgabe(a, { wahl: o.id }).richtig, true);
        continue;
      }
      const p = pruefeAufgabe(a, { wahl: o.id });
      assert.equal(p.richtig, false);
      assert.ok(["winker-gespiegelt", "winker-anderer-buchstabe", "winker-kein-buchstabe"].includes(p.fehlercode ?? ""), p.fehlercode ?? "");
      assert.ok(fehlerArt(a, p) && fehlerArt(a, p)!.tag !== "Antwort falsch", `Stichwort für ${p.fehlercode}`);
      codes.add(p.fehlercode!);
      if (p.fehlercode === "winker-anderer-buchstabe") {
        const f = o.anzeige.art === "winker" ? o.anzeige.folge[0] : [0, 0];
        assert.ok(p.hinweis?.includes(`Buchstaben ${winkerBuchstabe(f[0], f[1])}`));
      }
    }
  }
  assert.ok(codes.has("winker-gespiegelt") && codes.has("winker-anderer-buchstabe") && codes.has("winker-kein-buchstabe"), [...codes].join());
});

test("zc2-winker-fehler: genau eine Figur falsch, Hinweis für richtige Figuren, Fehlerarten gemischt", () => {
  const arten = new Set<string>();
  const woerter = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("zc2-winker-fehler", seed) as AufgabeF;
    assert.equal(a.art, "sequenz");
    const wort = a.richtig!.join("");
    woerter.add(wort);
    assert.ok(a.auftrag.includes(wort));
    assert.equal(a.winker!.length, wort.length);
    assert.equal(a.tokens!.length, wort.length);
    const abweichend = a.winker!.map((p, i) => (p[0] === WINKER[wort[i]][0] && p[1] === WINKER[wort[i]][1] ? -1 : i)).filter((i) => i >= 0);
    assert.deepEqual(abweichend, [a.fehlerIndex], `${seed}`);
    arten.add(a.fehlerCode);
    assert.ok(a.fehlerCode === "winker-arm-versetzt" || a.fehlerCode === "winker-arme-vertauscht");
    if (a.fehlerCode === "winker-arme-vertauscht") {
      const soll = WINKER[wort[a.fehlerIndex]];
      assert.deepEqual([...a.winker![a.fehlerIndex]], [soll[1], soll[0]]);
    }
    assert.equal(pruefeAufgabe(a, { zeile: a.fehlerIndex }).richtig, true);
    for (let i = 0; i < wort.length; i++) {
      if (i === a.fehlerIndex) continue;
      const p = pruefeAufgabe(a, { zeile: i });
      assert.equal(p.richtig, false);
      assert.equal(p.fehlercode, `uebersehen-${a.fehlerCode}`);
      assert.ok(p.hinweis?.includes(`Figur ${i + 1} zeigt ein ${wort[i]}`), p.hinweis ?? "");
      assert.ok(!p.hinweis?.includes(`Figur ${a.fehlerIndex + 1} `), "nennt die falsche Figur nicht");
      assert.ok(fehlerArt(a, p)!.tag.startsWith("Übersehen: "));
    }
  }
  assert.equal(arten.size, 2);
  assert.ok(woerter.size >= 15, `${woerter.size} Wörter`);
});

test("zc2-winker-satz: Pause in der Mitte, beide Schreibweisen richtig, ein Wort allein bekommt seinen Hinweis", () => {
  const saetze = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("zc2-winker-satz", seed) as AufgabeT;
    const reiz = a.reiz[0];
    assert.equal(reiz.art, "winker");
    const folge = reiz.art === "winker" ? reiz.folge : [];
    const pausen = folge.map((p, i) => (p[0] === 0 && p[1] === 0 ? i : -1)).filter((i) => i >= 0);
    assert.equal(pausen.length, 1);
    assert.ok(pausen[0] >= 1 && pausen[0] < folge.length - 1);
    const lesen = (teil: readonly (readonly [number, number])[]) => teil.map((p) => winkerBuchstabe(p[0], p[1])).join("");
    const w1 = lesen(folge.slice(0, pausen[0]));
    const w2 = lesen(folge.slice(pausen[0] + 1));
    saetze.add(`${w1} ${w2}`);
    assert.deepEqual([...a.erwartet], [w1 + w2]);
    assert.equal(pruefeAufgabe(a, { text: `${w1} ${w2}` }).richtig, true);
    assert.equal(pruefeAufgabe(a, { text: `${w1}${w2}` }).richtig, true);
    assert.equal(pruefeAufgabe(a, { text: `${w1.toLowerCase()} ${w2.toLowerCase()}` }).richtig, true);
    for (const einzeln of [w1, w2]) {
      const p = pruefeAufgabe(a, { text: einzeln });
      assert.equal(p.fehlercode, "winker-wort-fehlt", einzeln);
      assert.ok(fehlerArt(a, p)!.tag === "Pause nicht beachtet");
    }
    // zwei Buchstaben verändert: der Hinweis nennt die Stellen ohne Pause
    const alle = (w1 + w2).split("");
    alle[0] = alle[0] === "Q" ? "R" : "Q";
    const p = pruefeAufgabe(a, { text: alle.join("") });
    assert.equal(p.richtig, false);
    assert.ok(/1\. Buchstabe/.test(p.hinweis ?? ""), p.hinweis ?? "");
  }
  assert.ok(saetze.size >= 12, `${saetze.size} Sätze`);
});

test("WINKER_SAETZE: höchstens 8 Buchstaben, ein Buchstabe von H bis Z, nur Buchstaben der Tafel", () => {
  for (const [a, b] of WINKER_SAETZE) {
    assert.ok((a + b).length <= 8, `${a} ${b}`);
    assert.ok(/[H-Z]/.test(a + b), `${a} ${b}`);
    for (const z of a + b) assert.ok(WINKER[z], z);
  }
});

test("zc2-winker-bergzeichen: neue Tafel je Seed, Meldung eindeutig, Ablenker mit ihrem Hinweis", () => {
  const tafeln = new Set<string>();
  const codes = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("zc2-winker-bergzeichen", seed) as AufgabeS;
    const tabelle = a.tabelle!;
    assert.equal(tabelle.length, 6);
    assert.equal(new Set(tabelle.map((t) => t.text)).size, 6);
    const paare = tabelle.map((t) => (t.anzeige.art === "winker" ? t.anzeige.folge[0] : [9, 9]));
    assert.equal(new Set(paare.map((p) => p.join())).size, 6);
    for (const p of paare) assert.equal(winkerBuchstabe(p[0], p[1]), undefined, "kein Buchstabe der Tafel");
    for (const p of paare) assert.notDeepEqual([...p], [0, 0]);
    tafeln.add(tabelle.map((t) => `${t.text}${t.anzeige.art === "winker" ? t.anzeige.folge[0].join("") : ""}`).sort().join("|"));
    // gelesene Meldung aus Reiz und Tafel
    assert.equal(a.reiz.art, "winker");
    const folge = a.reiz.art === "winker" ? a.reiz.folge : [];
    assert.equal(folge.length, 2);
    const worte = folge.map((f) => tabelle.find((t) => t.anzeige.art === "winker" && t.anzeige.folge[0].join() === f.join())!.text);
    const meldung = `${worte[0]}, ${klein(worte[1])}`;
    assert.equal(a.optionen.find((o) => o.id === a.richtig)!.text, meldung);
    assert.equal(a.optionen.length, 4);
    assert.equal(new Set(a.optionen.map((o) => o.text)).size, 4);
    for (const o of a.optionen) {
      const p = pruefeAufgabe(a, { wahl: o.id });
      if (o.id === a.richtig) assert.equal(p.richtig, true);
      else {
        assert.equal(p.richtig, false);
        assert.ok(p.fehlercode === "bergzeichen-reihenfolge" || p.fehlercode === "bergzeichen-zeichen", p.fehlercode ?? "");
        assert.ok(fehlerArt(a, p)!.tag !== "Antwort falsch");
        codes.add(p.fehlercode!);
        if (p.fehlercode === "bergzeichen-reihenfolge") assert.equal(o.text, `${worte[1]}, ${klein(worte[0])}`);
      }
    }
  }
  assert.ok(tafeln.size >= 100, `nur ${tafeln.size} verschiedene Tafeln`);
  assert.deepEqual([...codes].sort(), ["bergzeichen-reihenfolge", "bergzeichen-zeichen"]);
});
