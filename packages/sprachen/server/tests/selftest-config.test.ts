// Zuordnung des Schnell-Modus (src/content/selftest-config.ts): Welche Übungen löst welche geänderte Datei aus?
// Die Kapitel kommen aus der Prüf-App server/tests/support/fach-app, nicht aus den Apps.
// npx tsx --test server/tests/selftest-config.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { changeScope } from "../../src/content/selftest-config.ts";

const tests = dirname(fileURLToPath(import.meta.url));
const appDir = resolve(tests, "support/fach-app");
const blocks = [{ id: "pruef-eins" }, { id: "pruef-zwei" }];
const alleIds = blocks.map((b) => b.id).sort();
const scope = (...files: string[]) => changeScope({ appDir, blocks, files });
const ids = async (...files: string[]) => [...(await scope(...files)).ids].sort();
const P = "packages/sprachen/";
const K = `${P}server/tests/support/fach-app/src/kapitel/`;

test("keine geänderte Datei: nichts zu prüfen", async () => {
  const s = await scope();
  assert.equal(s.ids.size, 0);
  assert.equal(s.all, false);
});

test("Kapiteldatei und ihre Daten: genau ihre Übungen", async () => {
  assert.deepEqual(await ids(`${K}eins.ts`), ["pruef-eins"]);
  assert.deepEqual(await ids(`${K}eins-daten.ts`), ["pruef-eins"]);
  assert.deepEqual(await ids(`${K}zwei.ts`), ["pruef-zwei"]);
});

test("Prüflogik, Sammeldatei der Kapitel und nicht zuordenbare Kapiteldatei: alle Übungen", async () => {
  for (const datei of [`${P}src/content/sprache/pruefen.ts`, `${P}src/content/registry.ts`, `${P}src/content/selftest.ts`, `${K}index.ts`, `${K}ohne-uebung.ts`]) {
    const s = await scope(datei);
    assert.equal(s.all, true, datei);
    assert.deepEqual([...s.ids].sort(), alleIds, datei);
  }
});

test("Oberfläche, Server und andere Apps: keine Übung", async () => {
  const s = await scope(`${P}src/ui/Dashboard.tsx`, `${P}server/index.ts`, "packages/kern/src/ui/Foo.tsx", "apps/merici-latein/src/kapitel/index.ts");
  assert.equal(s.ids.size, 0);
  assert.equal(s.all, false);
  assert.equal(s.gruende.length, 0);
  assert.equal(s.ignoriert.length, 4);
});

test('mehrere Dateien: die Übungen werden vereinigt, "alle" gewinnt', async () => {
  assert.deepEqual(await ids(`${K}eins.ts`, `${K}zwei.ts`), alleIds);
  assert.deepEqual(await ids(`${K}eins.ts`, `${P}src/content/sprache/pruefen.ts`), alleIds);
});
