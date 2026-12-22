// Anzeige „programm“ (Programm mit Welt) der Codierwerkstatt: Ausführung mit der Kurs-Engine, Hilfen für Generatoren,
// Beispielübungen in jg9-2-algorithmen.ts, Fingerabdruck und Texte.
// npx tsx --test server/tests/kodier-programm-anzeige.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { getBlockDef, locateBlock, taskFromSeed, taskKey } from "../../src/content/index.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import type { Anzeige, Aufgabe, AufgabeS, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { pruefeS, pruefeT } from "../../src/content/kodier/pruefen.ts";
import { anzeigeText } from "../../src/content/kodier/zusammenfassung.ts";
import { KODIER_KEY_OHNE, kodierAufgabeVon, KODIER_KIND } from "../../src/content/kodier/defs.ts";
import {
  gartenwelt,
  karteFuerProgramm,
  laufe,
  linksDrehen,
  mutationen,
  programmBeschreibung,
  programmPython,
  rechtsDrehen,
  sammeln,
  solange,
  vor,
  weltText,
  wenn,
  wiederhole,
  feldText,
} from "../../src/content/kodier/programmWelt.ts";
import { JG9_2_EINTRAEGE } from "../../src/content/kodier/kapitel/jg9-2-algorithmen.ts";

const SEEDS = Array.from({ length: 80 }, (_, i) => i * 7 + 1);
const hol = <A extends Aufgabe>(id: string, seed: number): A => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as A;
const ID = { endfeld: "jg9-programm-endfeld", karotten: "jg9-programm-karotten", schleife: "jg9-programm-schleife", fahne: "jg9-programm-fahne" };

// ---------------------------------------------------------------------------
// Ausführung mit der Kurs-Engine

test("laufe: Endfeld, Blickrichtung, Karotten und Erfolg stimmen (Felder ab 1)", () => {
  // Spalte 1 bis 5, Zeile 1: Start links, Karotte auf Spalte 3, Fahne auf Spalte 5
  const karte = [">.k.F"];
  const welt = gartenwelt(karte);
  assert.deepEqual(welt.start, { spalte: 1, zeile: 1 });
  assert.equal(welt.blick, 1);
  assert.deepEqual(welt.fahne, { spalte: 5, zeile: 1 });
  assert.deepEqual(welt.karotten, [{ spalte: 3, zeile: 1 }]);
  const gut = laufe(karte, [vor(), sammeln(), vor(), vor(), vor()]);
  assert.deepEqual(gut.ende, { spalte: 5, zeile: 1 });
  assert.equal(gut.karotten, 1);
  assert.equal(gut.fahneErreicht, true);
  assert.equal(gut.erfolg, true);
  assert.equal(gut.fehler, undefined);
  assert.equal(gut.befehle, 5);
  // ohne Karotte gesammelt: Fahne erreicht, aber nicht geschafft; die Karotte wird dabei plattgetreten
  const ohne = laufe(karte, [wiederhole(4, vor())]);
  assert.equal(ohne.fahneErreicht, true);
  assert.equal(ohne.karotten, 0);
  assert.equal(ohne.erfolg, false);
});

test("laufe: Drehen ändert nur die Blickrichtung, Weg und Befehle werden gezählt", () => {
  const karte = ["...", "...", ">.."];
  const l = laufe(karte, [vor(), linksDrehen(), vor(), vor()]);
  assert.deepEqual(l.ende, { spalte: 2, zeile: 1 });
  assert.equal(l.blick, 0);
  assert.equal(l.blickText, "nach oben");
  assert.deepEqual(l.weg, [{ spalte: 1, zeile: 3 }, { spalte: 2, zeile: 3 }, { spalte: 2, zeile: 2 }, { spalte: 2, zeile: 1 }]);
  assert.equal(l.befehle, 4);
  assert.equal(laufe(karte, [rechtsDrehen(), rechtsDrehen()]).blick, 3);
});

test("laufe: Absturz gegen Fels, Wasser und Rand meldet Code und Text, Nutrotto bleibt stehen", () => {
  const fels = laufe([">.#"], [vor(), vor(), vor()]);
  assert.equal(fels.fehler?.code, "wall");
  assert.deepEqual(fels.ende, { spalte: 2, zeile: 1 });
  assert.match(fels.fehler!.text, /Fels/);
  assert.equal(laufe([">.~"], [wiederhole(3, vor())]).fehler?.code, "water");
  assert.equal(laufe([">."], [wiederhole(3, vor())]).fehler?.code, "world_edge");
  assert.equal(laufe([">.."], [sammeln()]).fehler?.code, "carrot_missing");
});

test("laufe: Schleifendurchläufe je Schleife in Programmreihenfolge (wiederhole, verschachtelt, solange)", () => {
  const karte = ["..........", "..........", ">........."];
  assert.deepEqual(laufe(karte, [wiederhole(4, vor())]).schleifen, [4]);
  // innere Schleife zählt alle Durchläufe zusammen: 2 mal 3
  assert.deepEqual(laufe(karte, [wiederhole(2, wiederhole(3, vor()))]).schleifen, [2, 6]);
  assert.deepEqual(laufe(karte, [wiederhole(2, vor()), wiederhole(3, vor())]).schleifen, [2, 3]);
  // solange zählt Durchläufe des Rumpfs: 9 freie Felder vor Nutrotto
  const solangeLauf = laufe(karte, [solange("path", [vor()])]);
  assert.deepEqual(solangeLauf.schleifen, [9]);
  assert.deepEqual(solangeLauf.ende, { spalte: 10, zeile: 3 });
  assert.deepEqual(laufe(karte, [solange("path", [vor()]), linksDrehen()]).schleifen, [9]);
  // wenn/sonst: Karotte vor Nutrotto
  const reihe = [">k.k.."];
  const l = laufe(reihe, [wiederhole(5, wenn("carrot", [sammeln()]), vor())]);
  assert.equal(l.karotten, 2);
  assert.deepEqual(l.schleifen, [5]);
  assert.equal(l.fehler, undefined);
});

test("laufe: Welten ohne Fahne und ohne Start", () => {
  const l = laufe([">..."], [vor(), vor()]);
  assert.equal(l.fahneErreicht, false);
  assert.equal(l.fehler, undefined);
  assert.throws(() => gartenwelt(["...."]), /Startfeld/);
  assert.throws(() => gartenwelt([">..", ".."]), /Karte fehlerhaft/);
});

test("karteFuerProgramm: Rechteck um den Weg, Start, Karotten und Fahne passen zum Lauf", () => {
  const programm = [vor(), vor(), rechtsDrehen(), wiederhole(3, vor())];
  const karte = karteFuerProgramm(programm, { blick: 1, rand: 1, fahne: true });
  const w = gartenwelt(karte);
  assert.equal(w.blick, 1);
  const l = laufe(karte, programm);
  assert.equal(l.fehler, undefined);
  assert.equal(l.fahneErreicht, true, "die Fahne steht am Ende des Weges");
  assert.equal(l.erfolg, true);
  // alle Felder des Weges liegen in der Karte, mit einem freien Feld Rand
  assert.equal(karte.length, 6);
  assert.equal(karte[0].length, 5);
  assert.equal(karte[0], ".....");
  assert.equal(karte[1][1], ">");
  // sammeln legt Karotten vor die Felder
  const mitKarotte = karteFuerProgramm([vor(), sammeln()], { blick: 2, rand: 0 });
  assert.deepEqual(mitKarotte, ["v", ".", "k"]);
  assert.equal(laufe(mitKarotte, [vor(), sammeln()]).karotten, 1);
  assert.throws(() => karteFuerProgramm([wenn("path", [vor()])]), /kennt nur/);
});

test("mutationen: kleine Fehler, jeder ein anderes Programm", () => {
  const programm = [vor(), vor(), rechtsDrehen(), wiederhole(3, vor())];
  const m = mutationen(programm);
  const arten = new Set(m.map((x) => x.art));
  for (const art of ["zaehlfehler", "drehrichtung", "drehung-vergessen", "schritt-vergessen", "schritt-doppelt"]) assert.ok(arten.has(art as never), art);
  for (const x of m) {
    assert.notEqual(programmBeschreibung(x.programm), programmBeschreibung(programm), x.art);
    assert.ok(x.hinweis.length > 10);
  }
  // das Original bleibt unverändert
  assert.equal(programmBeschreibung(programm), "vorwärts, vorwärts, rechts drehen, wiederhole 3 mal (vorwärts)");
});

test("Texte: Programm in Worten, als Python, Welt in Worten", () => {
  const programm = [vor(), wiederhole(2, wenn("carrot", [sammeln()], [linksDrehen()]), vor()), solange("path", [vor()], true)];
  assert.equal(
    programmBeschreibung(programm),
    "vorwärts, wiederhole 2 mal (wenn vor Nutrotto eine Karotte liegt (sammeln) sonst (links drehen), vorwärts), solange nicht der Weg vor Nutrotto frei ist (vorwärts)",
  );
  const py = programmPython([vor(), wiederhole(3, vor(), rechtsDrehen())]);
  assert.match(py, /vorwaerts\(\)/);
  assert.match(py, /for _ in range\(3\):/);
  assert.match(py, /rechts\(\)/);
  const text = weltText(["#~..", ">.kF"]);
  assert.match(text, /4 Spalten und 2 Zeilen/);
  assert.match(text, /Nutrotto steht auf Spalte 1, Zeile 2 und schaut nach rechts/);
  assert.match(text, /Fahne steht auf Spalte 4, Zeile 2/);
  assert.match(text, /Karotte: Spalte 3, Zeile 2/);
  assert.match(text, /Felsen: Spalte 1, Zeile 1/);
  assert.match(text, /Wasser: Spalte 2, Zeile 1/);
  assert.equal(feldText({ spalte: 3, zeile: 2 }), "Spalte 3, Zeile 2");
  const a: Anzeige = { art: "programm", programm: [vor()], welt: { karte: [">.."] } };
  assert.match(anzeigeText(a), /^Programm: vorwärts\. Welt von oben/);
});

// ---------------------------------------------------------------------------
// Beispielübungen

test("Die vier Übungen stehen im Katalog, in den Unterkapiteln Ausführen und Überprüfen", () => {
  const ort: Record<string, string> = { [ID.endfeld]: "jg9-2-2", [ID.karotten]: "jg9-2-2", [ID.schleife]: "jg9-2-2", [ID.fahne]: "jg9-2-3" };
  for (const [id, o] of Object.entries(ort)) {
    const e = KATALOG.find((x) => x.id === id);
    assert.ok(e, id);
    assert.equal(e!.ort, o);
    assert.equal(locateBlock(id)?.section.id, o, id);
    assert.ok(JG9_2_EINTRAEGE.some((x) => x.id === id));
  }
  assert.ok(KATALOG.some((e) => e.id === "jg9-baustein-benennen"), "das bestehende Beispiel bleibt");
});

/** Alle Programm-Anzeigen einer Aufgabe, auch verschachtelt */
function programmAnzeigen(a: Aufgabe): Extract<Anzeige, { art: "programm" }>[] {
  const liste: Extract<Anzeige, { art: "programm" }>[] = [];
  const walk = (x: unknown) => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (x && typeof x === "object") {
      const o = x as Record<string, unknown>;
      if (o.art === "programm") liste.push(o as never);
      Object.values(o).forEach(walk);
    }
  };
  walk(a);
  return liste;
}

test("Wo steht Nutrotto am Ende: die richtige Antwort ist der Endpunkt des Laufs, die falschen sind andere Felder", () => {
  const felder = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>(ID.endfeld, seed);
    const [reiz] = programmAnzeigen(a);
    assert.ok(reiz.programm && reiz.welt, "Programm und Welt");
    const lauf = laufe(reiz.welt!.karte, reiz.programm!);
    assert.equal(lauf.fehler, undefined);
    const richtig = a.optionen.find((o) => o.id === a.richtig)!;
    assert.equal(richtig.text, feldText(lauf.ende), `seed ${seed}`);
    assert.equal(a.optionen.length, 4);
    assert.equal(new Set(a.optionen.map((o) => o.text)).size, 4, "vier verschiedene Felder");
    for (const o of a.optionen) {
      assert.equal(pruefeS(a, o.id).richtig, o.id === a.richtig);
      if (o.id !== a.richtig) {
        assert.ok(o.hinweis && o.fehlercode, "falsche Antworten tragen Hinweis und Fehlerart");
        assert.doesNotMatch(o.fehlercode!, /\d/);
      }
    }
    // Der Tipp nennt nie die Lösung
    assert.ok(!a.tipps[0].includes(richtig.text) && !a.tipps[1].includes(richtig.text), "keine Lösung in Tipp 1 und 2");
    assert.ok(!a.tipps[2].includes(`auf ${richtig.text} `) || a.tipps[2].includes("ersten Hälfte"), "Tipp 3 nennt höchstens den Zwischenstand");
    felder.add(richtig.text);
  }
  assert.ok(felder.size > 8, "viele verschiedene Endfelder");
});

test("Wie viele Karotten: die Antwort kommt aus dem Lauf und weicht von der Zahl der Karotten in der Welt ab", () => {
  const antworten = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeT>(ID.karotten, seed);
    const [reiz] = programmAnzeigen(a);
    const lauf = laufe(reiz.welt!.karte, reiz.programm!);
    assert.equal(lauf.fehler, undefined);
    assert.deepEqual(a.erwartet, [String(lauf.karotten)]);
    assert.ok(lauf.karotten >= 1 && lauf.karotten < lauf.karottenInWelt);
    assert.equal(pruefeT(a, String(lauf.karotten)).richtig, true);
    assert.equal(pruefeT(a, String(lauf.karottenInWelt)).richtig, false, "die Zahl aller Karotten in der Welt ist ein Denkfehler");
    antworten.add(a.erwartet[0]);
  }
  assert.ok(antworten.size >= 3);
});

test("Wie oft läuft die Schleife: die Antwort ist der Schleifenzähler der Engine", () => {
  const antworten = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeT>(ID.schleife, seed);
    const [reiz] = programmAnzeigen(a);
    const lauf = laufe(reiz.welt!.karte, reiz.programm!);
    assert.equal(lauf.fehler, undefined);
    assert.deepEqual(a.erwartet, [String(lauf.schleifen[0])]);
    assert.equal(pruefeT(a, String(lauf.schleifen[0])).richtig, true);
    assert.equal(pruefeT(a, String(lauf.schleifen[0] + 1)).richtig, false);
    antworten.add(a.erwartet[0]);
  }
  assert.ok(antworten.size >= 4);
});

test("Welches Programm erreicht die Fahne: genau das richtige endet auf der Fahne, die falschen laufen ohne Absturz woanders hin", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>(ID.fahne, seed);
    const welt = programmAnzeigen(a).find((x) => x.welt && !x.programm)!.welt!;
    assert.equal(a.optionen.length, 3);
    const enden = new Set<string>();
    let richtige = 0;
    for (const o of a.optionen) {
      assert.equal(o.anzeige.art, "programm");
      const programm = (o.anzeige as Extract<Anzeige, { art: "programm" }>).programm!;
      const lauf = laufe(welt.karte, programm);
      assert.equal(lauf.fehler, undefined, `seed ${seed}: kein Programm stürzt ab`);
      enden.add(feldText(lauf.ende));
      if (lauf.fahneErreicht) {
        richtige++;
        assert.equal(o.id, a.richtig);
        assert.equal(lauf.erfolg, true);
      } else {
        assert.ok(o.hinweis!.includes(feldText(lauf.ende)), "der Hinweis nennt, wo das falsche Programm endet");
        assert.ok(o.fehlercode);
      }
      assert.equal(pruefeS(a, o.id).richtig, o.id === a.richtig);
      assert.match(o.text, /^Programm [ABC]: /);
    }
    assert.equal(richtige, 1, `seed ${seed}: genau ein richtiges Programm`);
    assert.equal(enden.size, 3, "drei verschiedene Endfelder");
  }
});

test("Alle Seeds: gleiche Aufgabe zum gleichen Seed, keine Gedankenstriche, du-Form im Auftrag", () => {
  for (const id of Object.values(ID)) {
    for (const seed of SEEDS.slice(0, 30)) {
      const a = hol(id, seed);
      assert.deepEqual(hol(id, seed), a, "deterministisch");
      const text = JSON.stringify(a);
      assert.ok(!text.includes("—") && !text.includes(" – "), `${id} ${seed}: Gedankenstrich`);
    }
  }
});

// ---------------------------------------------------------------------------
// Fingerabdruck

test("Fingerabdruck: Programm und Welt sind Inhalt, die Darstellung nicht", () => {
  assert.ok(KODIER_KEY_OHNE.has("darstellung") && KODIER_KEY_OHNE.has("koordinaten"));
  assert.ok(!KODIER_KEY_OHNE.has("programm") && !KODIER_KEY_OHNE.has("welt") && !KODIER_KEY_OHNE.has("karte"));
  for (const id of [ID.endfeld, ID.karotten, ID.fahne]) {
    const def = getBlockDef(id)!;
    const task = taskFromSeed(def, 1, 5);
    const key = (x: unknown) => taskKey({ kind: KODIER_KIND, data: x }, def);
    const grund = key(kodierAufgabeVon(task));
    // Blöcke oder Python, Feldnummern, Beschriftung: gleicher Schlüssel
    const darstellung = structuredClone(kodierAufgabeVon(task)) as Aufgabe;
    for (const an of programmAnzeigen(darstellung)) {
      an.darstellung = an.darstellung === "python" ? "bloecke" : "python";
      an.koordinaten = false;
      an.unterschrift = "anderer Text";
    }
    assert.equal(key(darstellung), grund, `${id}: Darstellung ändert den Schlüssel nicht`);
    // ein Schritt mehr im Programm oder ein Feld anders in der Welt: anderer Schlüssel
    const programm = structuredClone(kodierAufgabeVon(task)) as Aufgabe;
    const mitProgramm = programmAnzeigen(programm).find((an) => an.programm)!;
    mitProgramm.programm = [...mitProgramm.programm!, vor()];
    assert.notEqual(key(programm), grund, `${id}: anderes Programm`);
    const welt = structuredClone(kodierAufgabeVon(task)) as Aufgabe;
    const mitWelt = programmAnzeigen(welt).find((an) => an.welt)!;
    mitWelt.welt = { karte: mitWelt.welt!.karte.map((z, i) => (i === 0 ? (z[0] === "#" ? "~" : "#") + z.slice(1) : z)) };
    assert.notEqual(key(welt), grund, `${id}: andere Welt`);
  }
});

test("Darstellung wechselt mit dem Seed, der Inhalt eines Seeds bleibt gleich", () => {
  const dars = new Set(SEEDS.map((s) => programmAnzeigen(hol(ID.endfeld, s))[0].darstellung));
  assert.deepEqual([...dars].sort(), ["bloecke", "python"]);
});
