// Zuordnung des Schnell-Modus (src/content/selftest-config.ts): Welche Übungen löst welche geänderte Datei aus?
// npx tsx --test server/tests/selftest-config.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { changeScope } from "../../src/content/selftest-config.ts";

const appDir = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const blocks = KATALOG.map((e) => ({ id: e.id, format: e.format }));
const alleIds = blocks.map((b) => b.id).sort();
const pIds = blocks.filter((b) => b.format === "P").map((b) => b.id).sort();
const scope = (...files: string[]) => changeScope({ appDir, blocks, files });
const ids = (...files: string[]) => [...scope(...files).ids].sort();
const K = "apps/merici-informatik/src/content/kodier/";

test("keine geänderte Datei: nichts zu prüfen", () => {
  const s = scope();
  assert.equal(s.ids.size, 0);
  assert.equal(s.all, false);
});

test("Generator-Datei mit einer Übungs-id: genau diese Übung", () => {
  assert.deepEqual(ids(K + "pruefzifferGeneratoren.ts"), ["ck4-pruefziffer-waehlen"]);
  const s = scope(K + "pruefzifferGeneratoren.ts");
  assert.equal(s.gruende.length, 1);
  assert.deepEqual(s.gruende[0].ids, ["ck4-pruefziffer-waehlen"]);
});

test("Sammeldatei mit vielen ids: ihre Übungen und die, die sie importieren, aber nicht alle", () => {
  const betroffen = ids(K + "weitereGeneratoren.ts");
  assert.ok(betroffen.length > 20 && betroffen.length < alleIds.length, `${betroffen.length} Übungen`);
  assert.ok(betroffen.includes("bi1-bitreihe-lesen") && !betroffen.includes("ck4-pruefziffer-waehlen"));
});

test("Prüflogik und Sammel-/Registry-Dateien: alle Übungen", () => {
  for (const datei of ["pruefen", "diagnose", "antworten", "aufgaben", "zusammenfassung", "defs", "katalog", "luecken"]) {
    const s = scope(K + datei + ".ts");
    assert.equal(s.all, true, datei);
    assert.deepEqual([...s.ids].sort(), alleIds, datei);
  }
  for (const datei of ["registry", "blocks/index", "index", "selftest", "selftest-config"]) {
    assert.equal(scope(`apps/merici-informatik/src/content/${datei}.ts`).all, true, datei);
  }
});

test("Hilfsdatei der Prüflogik ohne Übungs-id (zahlen.ts, codes.ts): alle Übungen", () => {
  assert.equal(scope(K + "zahlen.ts").all, true);
  assert.equal(scope(K + "codes.ts").all, true);
  assert.equal(scope("packages/kern/src/content/exerciseRegistry.ts").all, true);
});

test("Kurs-Engine (packages/kurse/src) und programm.ts: nur die Programmier-Übungen (Format P)", () => {
  assert.ok(pIds.length >= 4);
  assert.deepEqual(ids("packages/kurse/src/course/engine.ts"), pIds);
  assert.deepEqual(ids(K + "programm.ts"), pIds);
  assert.equal(scope("packages/kurse/src/course/engine.ts").all, false);
});

test("Oberfläche, Server, Doku, fremde Oberfläche und unbekannte Dateien: keine Übung", () => {
  const s = scope(
    "apps/merici-informatik/src/ui/Dashboard.tsx",
    "apps/merici-informatik/server/index.ts",
    "apps/merici-informatik/docs/KODIERWELT.md",
    "packages/kern/src/ui/Foo.tsx",
    "apps/merici-informatik/src/content/session.ts",
    K + "gibt-es-nicht.ts",
  );
  assert.equal(s.ids.size, 0);
  assert.equal(s.all, false);
  assert.equal(s.gruende.length, 0);
  assert.equal(s.ignoriert.length, 6);
});

test("mehrere Dateien: die Übungen werden vereinigt, \"alle\" gewinnt", () => {
  const a = ids(K + "pruefzifferGeneratoren.ts", "packages/kurse/src/course/engine.ts");
  assert.deepEqual(a, ["ck4-pruefziffer-waehlen", ...pIds].sort());
  assert.deepEqual(ids(K + "pruefzifferGeneratoren.ts", K + "diagnose.ts"), alleIds);
});
