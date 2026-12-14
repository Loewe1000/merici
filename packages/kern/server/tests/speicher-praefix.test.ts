// Speicherschlüssel des gemeinsamen Codes tragen das Fachpräfix (Plan 3.5): Unter einer Domain mit Pfaden sehen alle Fächer denselben
// localStorage, ein Schlüssel ohne Präfix würde zwischen den Fächern geteilt.
// npx tsx --test packages/kern/server/tests/speicher-praefix.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../src");
const lies = (rel: string) => fs.readFileSync(path.join(SRC, rel), "utf8");

function quellen(dir: string, aus: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) quellen(p, aus);
    else if (/\.(ts|tsx)$/.test(e.name) && !/\.test\./.test(e.name)) aus.push(p);
  }
  return aus;
}

test("die drei früher unpräfixierten Schlüssel stehen mit profil.storage.dot", () => {
  assert.match(lies("ui/challenge/homeCards.ts"), /export const SHAPE_KEY = `\$\{profil\.storage\.dot\}\.homeCards\.shape\.`/);
  assert.match(lies("ui/spiele/SpielRahmen.tsx"), /export const gesehenKey = \(spiel: string\) => `\$\{profil\.storage\.dot\}\.spiel-anleitung:\$\{spiel\}`/);
  assert.match(lies("ui/ErrorBoundary.tsx"), /export const reloadKey = `\$\{profil\.storage\.dot\}\.chunk-reload`/);
});

test("kein Lesen oder Schreiben im Browser-Speicher mit festem Schlüssel ohne Fachpräfix im gemeinsamen Code", () => {
  const verstoesse: string[] = [];
  for (const datei of quellen(SRC)) {
    const text = fs.readFileSync(datei, "utf8");
    for (const m of text.matchAll(/(?:local|session)Storage\.(?:get|set)Item\(\s*(["'`])([^"'`]*)\1/g)) {
      if (m[2].startsWith("${profil.storage.")) continue;
      verstoesse.push(`${path.relative(SRC, datei)}: ${m[2]}`);
    }
  }
  assert.deepEqual(verstoesse, [], "diese Schlüssel brauchen das Fachpräfix (`${profil.storage.dot}.…`)");
});
