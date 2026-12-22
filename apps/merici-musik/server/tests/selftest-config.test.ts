// Zuordnung des Schnell-Modus (src/content/selftest-config.ts): Welche Übungen löst welche geänderte Datei aus?
// npx tsx --test server/tests/selftest-config.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { KATALOG } from "../../src/content/musik/katalog.ts";
import { changeScope } from "../../src/content/selftest-config.ts";

const appDir = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const blocks = KATALOG.map((e) => ({ id: e.id, format: e.format }));
const alleIds = blocks.map((b) => b.id).sort();
const scope = (...files: string[]) => changeScope({ appDir, blocks, files });
const ids = (...files: string[]) => [...scope(...files).ids].sort();
const M = "apps/merici-musik/src/content/musik/";
const RHYTHMUS = alleIds.filter((id) => KATALOG.find((e) => e.id === id)!.ort.startsWith("jg5-1-"));
const TONHOEHE = alleIds.filter((id) => KATALOG.find((e) => e.id === id)!.ort.startsWith("jg5-2-"));
const NOTATION6 = alleIds.filter((id) => KATALOG.find((e) => e.id === id)!.ort.startsWith("jg6-1-"));
const TONLEITER6 = alleIds.filter((id) => KATALOG.find((e) => e.id === id)!.ort.startsWith("jg6-2-"));
const KAPITELDATEIEN = ["kapitel/jg5-1-rhythmus.ts", "kapitel/jg5-2-tonhoehe.ts", "kapitel/jg6-1-notation.ts", "kapitel/jg6-2-tonleiter.ts", "kapitel/jg5-3-ausdruck.ts", "kapitel/jg6-3-intervalle.ts", "kapitel/jg6-4-moll.ts", "kapitel/jg6-5-rhythmus-vertiefen.ts", "kapitel/jg7-1-intervalle.ts", "kapitel/jg7-2-quintenzirkel.ts", "kapitel/jg7-3-dreiklaenge.ts", "kapitel/jg7-4-kadenz.ts", "kapitel/jg7-5-synkope.ts"].map((d) => M + d);

test("keine geänderte Datei: nichts zu prüfen", () => {
  const s = scope();
  assert.equal(s.ids.size, 0);
  assert.equal(s.all, false);
});

test("Kapiteldatei: genau ihre Übungen", () => {
  assert.deepEqual(ids(M + "kapitel/jg5-1-rhythmus.ts"), RHYTHMUS);
  assert.deepEqual(ids(M + "kapitel/jg5-2-tonhoehe.ts"), TONHOEHE);
  assert.deepEqual(ids(M + "kapitel/jg6-1-notation.ts"), NOTATION6);
  assert.deepEqual(ids(M + "kapitel/jg6-2-tonleiter.ts"), TONLEITER6);
  assert.ok(RHYTHMUS.length > 0 && TONHOEHE.length > 0);
});

test("Prüflogik und Sammel-/Registry-Dateien: alle Übungen", () => {
  for (const datei of ["pruefen", "antworten", "aufgaben", "zusammenfassung", "defs", "katalog", "luecken"]) {
    const s = scope(M + datei + ".ts");
    assert.equal(s.all, true, datei);
    assert.deepEqual([...s.ids].sort(), alleIds, datei);
  }
  for (const datei of ["registry", "blocks/index", "index", "selftest", "selftest-config"]) {
    assert.equal(scope(`apps/merici-musik/src/content/${datei}.ts`).all, true, datei);
  }
});

test("Hilfsdatei der Prüflogik ohne Übungs-id (tonhoehe.ts): alle Übungen", () => {
  assert.equal(scope("packages/noten/src/tonhoehe.ts").all, true);
  assert.equal(scope("packages/kern/src/content/exerciseRegistry.ts").all, true);
});

test("Rhythmus-Daten (rhythmus.ts): nur die Übungen, die sie importieren", () => {
  const betroffen = ids("packages/noten/src/rhythmus.ts");
  // zusammenfassung.ts importiert rhythmus.ts: dann zählt sie zur Prüflogik und betrifft alle
  assert.ok(betroffen.length >= RHYTHMUS.length);
});

test("Oberfläche, Server und unbekannte Dateien: keine Übung", () => {
  const s = scope(
    "apps/merici-musik/src/ui/Dashboard.tsx",
    "apps/merici-musik/server/index.ts",
    "packages/kern/src/ui/Foo.tsx",
    "packages/noten/src/NoteSetzen.tsx",
    "apps/merici-musik/src/content/session.ts",
    M + "gibt-es-nicht.ts",
  );
  assert.equal(s.ids.size, 0);
  assert.equal(s.all, false);
  assert.equal(s.gruende.length, 0);
  assert.equal(s.ignoriert.length, 6);
});

test("mehrere Dateien: die Übungen werden vereinigt, \"alle\" gewinnt", () => {
  assert.deepEqual(ids(...KAPITELDATEIEN), alleIds);
  assert.deepEqual(ids(M + "kapitel/jg5-1-rhythmus.ts", M + "pruefen.ts"), alleIds);
});
