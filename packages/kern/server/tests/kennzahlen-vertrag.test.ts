// Vertrag FachKennzahlen (Paket 10b, src/shared/kennzahlen.ts): keine Rang- und Zeitfelder (Übungszeit), keine Challenge-Punkte
// einzelner Kinder; Kurs-Level getrennt von der Aufgabensumme. Prüft den Quelltext des Vertrags, damit kein Feld unbemerkt dazukommt.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { BOGEN_MAX_KINDER, BOGEN_THEMEN, ELTERNABEND_KAPITEL, MAX_LISTE, MIN_VERKNUEPFUNG, MIN_ZELLE, VERBOTENE_FELDER } from "../../src/shared/kennzahlen.ts";

const quelle = fs.readFileSync(path.join(import.meta.dirname, "../../src/shared/kennzahlen.ts"), "utf8");
const felder = [...quelle.matchAll(/^\s{2,}(?:readonly )?([A-Za-z_][A-Za-z0-9_]*)\??:/gm)].map((m) => m[1]!);

test("Vertrag: keine Rang-, Zeit- oder Challenge-Felder", () => {
  assert.ok(felder.length > 40, `Felder gefunden (${felder.length})`);
  const verboten = felder.filter((name) => VERBOTENE_FELDER.test(name));
  assert.deepEqual(verboten, [], `verbotene Felder im Vertrag: ${verboten.join(", ")}`);
  // die Prüfung selbst erkennt, was sie erkennen soll
  for (const name of ["rang", "rankImKurs", "uebungszeit", "dauerMinuten", "challengePunkte", "platz", "prozentrang", "punkte", "vergleichsplatz"]) assert.match(name, VERBOTENE_FELDER, name);
  for (const name of ["zeitraum", "aktiveTage", "letzteAktivitaet", "wochenziel", "kursLevel", "aufgaben"]) assert.doesNotMatch(name, VERBOTENE_FELDER, name);
});

test("Vertrag: Aufgaben getrennt nach zugewiesen und frei, Kurs-Level und Spiele eigene Felder, Lerneinheiten getrennt", () => {
  for (const name of ["aufgaben", "zugewieseneEinheiten", "ohneHilfe", "richtig", "aktiveTage", "letzteAktivitaet", "wochenziel", "themen", "kapitel", "staerken", "luecken", "hausaufgaben", "wochen", "kurse", "spiele", "lob", "anmeldung", "lerneinheiten"]) {
    assert.ok(felder.includes(name), `Feld ${name}`);
  }
  assert.match(quelle, /aufgaben: \{ zugewiesen: number; frei: number \}/);
  assert.match(quelle, /lerneinheiten: \{ aufgaben: number; kursLevel: number \}/);
  assert.match(quelle, /Kurs-Level stehen getrennt/);
});

test("Konstanten: Zellen unter 5 Kindern, Verknüpfung 80 Prozent, Liste höchstens 60", () => {
  assert.equal(MIN_ZELLE, 5);
  assert.equal(MIN_VERKNUEPFUNG, 0.8);
  assert.equal(MAX_LISTE, 60);
});

const felderVon = (name: string) => {
  const block = new RegExp(`export interface ${name} \\{\\n([\\s\\S]*?)\\n\\}`).exec(quelle)?.[1];
  assert.ok(block, name);
  return [...block.matchAll(/^ {2}([A-Za-z]+[0-9]*)\??:/gm)].map((m) => m[1]!);
};

test("Vertrag des Klassenblatts für den Elternabend: genau die vereinbarten Felder, nur Stufen statt Zahlen, Kapitel ohne Kinderzahl", () => {
  assert.deepEqual(felderVon("ElternabendFach"), ["fach", "kinder", "geuebt28", "verlauf", "kapitel"]);
  assert.deepEqual(felderVon("ElternabendAntwort"), ["klasse", "heute", "stand", "zeitraum", "faecher", "uebung"]);
  assert.match(quelle, /geuebt28: ElternabendAnteil;/);
  assert.match(quelle, /verlauf: \{ ab: string; ferien: boolean; stufe: ElternabendStufe \}\[\];\n[^\n]*\n  kapitel: string\[\];/);
  assert.equal(ELTERNABEND_KAPITEL, 5);
});

test("Vertrag des Gesprächsbogens: genau die vereinbarten Felder, keine Aufgabenzahlen, Hinweise, Quoten oder einzelnen Übungstage", () => {
  assert.deepEqual(felderVon("GespraechsbogenFach"), ["fach", "uebungstage", "hausaufgaben", "kursLevel", "klappt", "weiter"]);
  assert.deepEqual(felderVon("Gespraechsbogen"), ["schluessel", "name", "nurFach", "faecher", "verlauf", "ohneDaten"]);
  assert.deepEqual(felderVon("GespraechsbogenAntwort"), ["klasse", "heute", "stand", "zeitraum", "faecher", "boegen"]);
  assert.match(quelle, /hausaufgaben: \{ puenktlich: number; spaet: number; versaeumt: number; offen: number \}/);
  assert.equal(BOGEN_THEMEN, 3);
  assert.equal(BOGEN_MAX_KINDER, 60);
});
