// Engine der Codierwerkstatt: mehrere Anzeigen je Aufgabe (S und K: `zusatz`, O: `reiz`) und der Freimaurer-Code als echte Zeichen.
// npx tsx --test server/tests/kodier-anzeigen-mehrere.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { getBlockDef, taskFromSeed, taskKey, KODIER_KIND } from "../../src/content/index.ts";
import type { Anzeige, Aufgabe, AufgabeK, AufgabeO, AufgabeS } from "../../src/content/kodier/aufgaben.ts";
import { alsAnzeigeListe } from "../../src/content/kodier/anzeigen.ts";
import { anzeigeText, gegebenText, kodierSummary } from "../../src/content/kodier/zusammenfassung.ts";
import { FM_GITTER_LINIEN, FM_GRUPPEN, FM_KEILE, fmBuchstabe, fmBuchstaben, fmZeichen, freimaurerText } from "../../src/content/kodier/freimaurer.ts";
import { kodierInhaltOf, kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const schluessel = (blockId: string, daten: unknown): string => taskKey({ kind: KODIER_KIND, data: daten }, getBlockDef(blockId)!);
const hol = <A extends Aufgabe>(id: string, seed: number): A => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as A;

const BEISPIEL_S: AufgabeS = {
  id: "q1-db-sql-werte", seed: 1, format: "S", station: "s", kompetenz: "k", titel: "t", auftrag: "a", tipps: ["1", "2", "3"], erklaerung: "e",
  reiz: { art: "text", text: "Tabelle" },
  optionen: [{ id: "a", anzeige: { art: "text", text: "x" }, text: "x" }, { id: "b", anzeige: { art: "text", text: "y" }, text: "y" }],
  richtig: "a",
};

test("Fingerabdruck: zusatz (S, K) und reiz (O) sind Inhalt, Darstellungsfelder darin nicht", () => {
  const ohne = schluessel(BEISPIEL_S.id, BEISPIEL_S);
  const code = (text: string, sprache: "sql" | "python" = "sql"): Anzeige => ({ art: "code", sprache, text });
  const mit = schluessel(BEISPIEL_S.id, { ...BEISPIEL_S, zusatz: [code("SELECT 1;")] });
  assert.notEqual(mit, ohne, "eine neue Anzeige ändert den Fingerabdruck");
  assert.notEqual(schluessel(BEISPIEL_S.id, { ...BEISPIEL_S, zusatz: [code("SELECT 2;")] }), mit, "anderer Programmtext, anderer Fingerabdruck");
  assert.equal(schluessel(BEISPIEL_S.id, { ...BEISPIEL_S, zusatz: [code("SELECT 1;", "python")] }), mit, "die Sprache ist nur Einfärbung");
  assert.equal(schluessel(BEISPIEL_S.id, { ...BEISPIEL_S, zusatz: undefined }), ohne, "ein fehlendes zusatz ändert nichts");
  // Freimaurer: die Zeichen sind Inhalt, die Unterschrift nicht
  const fm = (zeichen: string, unterschrift?: string) => schluessel(BEISPIEL_S.id, { ...BEISPIEL_S, zusatz: [{ art: "freimaurer", zeichen, unterschrift }] });
  assert.notEqual(fm("ABC"), fm("ABD"));
  assert.equal(fm("ABC"), fm("ABC", "Beschriftung"));
  // O: das optionale reiz ist Inhalt
  const o: AufgabeO = { id: "q2-dea-ablauf-ordnen", seed: 1, format: "O", station: "s", kompetenz: "k", titel: "t", auftrag: "a", tipps: ["1", "2", "3"], erklaerung: "e", karten: [{ id: "k0", anzeige: { art: "text", text: "a" } }, { id: "k1", anzeige: { art: "text", text: "b" } }], loesung: ["k0", "k1"] };
  const einzeln = schluessel(o.id, { ...o, reiz: code("x") });
  assert.notEqual(einzeln, schluessel(o.id, o));
  assert.notEqual(schluessel(o.id, { ...o, reiz: code("y") }), einzeln);
  // die Wiederholungssperre (Inhalt ohne Seed und Mischreihenfolge) kennt die neuen Felder ebenfalls
  assert.notDeepEqual(kodierInhaltOf({ ...BEISPIEL_S, zusatz: [code("SELECT 1;")] }), kodierInhaltOf(BEISPIEL_S));
});

test("alsAnzeigeListe: eine Anzeige, eine Liste oder nichts", () => {
  const a: Anzeige = { art: "text", text: "x" };
  assert.deepEqual(alsAnzeigeListe(undefined), []);
  assert.deepEqual(alsAnzeigeListe(a), [a]);
  assert.deepEqual(alsAnzeigeListe([a, a]), [a, a]);
});

test("Zusammenfassung: weitere Anzeigen stehen unter „Gegeben“, ohne sie bleibt der Text wie bisher", () => {
  assert.equal(gegebenText(BEISPIEL_S), "");
  assert.ok(!/Gegeben/.test(kodierSummary(BEISPIEL_S)));
  const mit = { ...BEISPIEL_S, zusatz: [{ art: "code", sprache: "sql", text: "SELECT Name\nFROM T;" }] } as AufgabeS;
  assert.equal(gegebenText(mit), "Tabelle SELECT Name\nFROM T;");
  assert.match(kodierSummary(mit), /Gegeben: Tabelle SELECT Name/);
  for (let seed = 1; seed <= 5; seed++) {
    const w = hol<AufgabeS>("q1-db-sql-werte", seed);
    assert.match(kodierSummary(w), /Gegeben: .*SELECT /s);
    const o = hol<AufgabeO>("q2-dea-ablauf-ordnen", seed);
    assert.match(gegebenText(o), /^Graph mit den Knoten/);
    const k = hol<AufgabeK>("q1-db-aggr-gruppe", seed);
    assert.match(gegebenText(k), /GROUP BY/);
  }
});

test("Freimaurer: 26 Buchstaben, 26 verschiedene Zeichen, Zuordnung wie die übliche Tafel", () => {
  assert.deepEqual(FM_GRUPPEN.map((g) => g.buchstaben), ["ABCDEFGHI", "JKLMNOPQR", "STUV", "WXYZ"]);
  const gesehen = new Set<string>();
  for (const b of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
    const z = fmZeichen(b)!;
    assert.ok(z, b);
    assert.equal(fmBuchstabe(z.form, z.punkt, z.feld), b, `Umkehrung ${b}`);
    gesehen.add(`${z.form}-${z.punkt}-${z.feld}`);
  }
  assert.equal(gesehen.size, 26);
  assert.equal(fmZeichen("a")?.buchstabe, "A", "kleine Buchstaben gelten");
  assert.equal(fmZeichen("Ä"), undefined);
  assert.equal(fmZeichen("AB"), undefined);
  // Gitter ohne Punkt: A bis I, Linien um das Feld (o oben, r rechts, u unten, l links)
  const linien = (b: string) => [...FM_GITTER_LINIEN[fmZeichen(b)!.feld]].sort().join("");
  assert.equal(linien("A"), "ru");
  assert.equal(linien("B"), "lru");
  assert.equal(linien("C"), "lu");
  assert.equal(linien("D"), "oru");
  assert.equal(linien("E"), "loru");
  assert.equal(linien("F"), "lou");
  assert.equal(linien("G"), "or");
  assert.equal(linien("H"), "lor");
  assert.equal(linien("I"), "lo");
  assert.equal(new Set(FM_GITTER_LINIEN.map((l) => [...l].sort().join(""))).size, 9, "jedes Gitterfeld hat andere Linien");
  // Punkt: J bis R haben dieselben Linien wie A bis I
  for (let i = 0; i < 9; i++) assert.deepEqual(fmZeichen("ABCDEFGHI"[i]), { ...fmZeichen("JKLMNOPQR"[i])!, buchstabe: "ABCDEFGHI"[i], punkt: false });
  // Kreuz: Leserichtung oben, links, rechts, unten; mit Punkt W bis Z
  assert.deepEqual(FM_KEILE, ["oben", "links", "rechts", "unten"]);
  assert.deepEqual(fmBuchstaben("S t"), ["S", " ", "T"]);
  assert.equal(fmZeichen("S")!.feld, 0);
  assert.equal(fmZeichen("T")!.feld, 1);
  assert.equal(fmZeichen("U")!.feld, 2);
  assert.equal(fmZeichen("V")!.feld, 3);
  assert.equal(fmZeichen("W")!.punkt, true);
  assert.equal(fmZeichen("Z")!.feld, 3);
});

test("Freimaurer: Text für Screenreader und Lehrkraft nennt die Lage, nie die Buchstaben", () => {
  const t = freimaurerText("EK Z");
  assert.equal(t, "Freimaurer-Zeichen: Gitter ohne Punkt, Feld 5; Gitter mit Punkt, Feld 2; Wortlücke; Kreuz mit Punkt, Keil unten");
  assert.equal(anzeigeText({ art: "freimaurer", zeichen: "EK Z" }), t);
  assert.match(anzeigeText({ art: "freimaurer-tafel" }), /^Tafel des Freimaurer-Codes: Gitter ohne Punkt: A B C D E F G H I;/);
  assert.equal(freimaurerText("ä1"), "Freimaurer-Zeichen: keine");
});

test("Freimaurer-Übung: Zeichen als Anzeige, Tafel offen, Antwort ist das Wort", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const a = hol<Aufgabe>("kr-subst-freimaurer", seed);
    assert.equal(a.format, "T");
    if (a.format !== "T") continue;
    const fm = a.reiz[0] as Extract<Anzeige, { art: "freimaurer" }>;
    assert.equal(fm.art, "freimaurer");
    assert.equal(a.erwartet[0], fm.zeichen);
    assert.equal(a.tafel, "freimaurer");
  }
});
