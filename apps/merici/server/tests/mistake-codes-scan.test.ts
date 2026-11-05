// Test: alle statischen `code: "…"`-Zeichenketten im Quelltext der Generatoren stehen in server/mistake-codes.ts
// (sonst bekäme eine neue Fehlerart im MCP unbemerkt die Marke „vom Gerät“; Abhilfe: npx tsx scripts/gen-mistake-codes.ts)
// – npx tsx --test server/tests/mistake-codes-scan.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { MISTAKE_CODES } from "../mistake-codes.ts";

const root = path.resolve(import.meta.dirname, "../..");

/** derselbe Scan wie in scripts/gen-mistake-codes.ts */
function scan(dir: string, found: Map<string, string>) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) { scan(file, found); continue; }
    if (!/\.ts$/.test(entry.name) || /selftest|\.test\./.test(entry.name)) continue;
    for (const m of fs.readFileSync(file, "utf8").matchAll(/\bcode:\s*"([^"\\$]{1,60})"/g)) found.set(m[1], path.relative(root, file));
  }
}

test("Fehlerarten im Quelltext (code: \"…\") sind in server/mistake-codes.ts erfasst", () => {
  const found = new Map<string, string>();
  scan(path.join(root, "src/content"), found);
  assert.ok(found.size > 50, "der Scan findet Fehlerarten");
  const missing = [...found].filter(([code]) => !MISTAKE_CODES.has(code)).map(([code, file]) => `${code} (${file})`);
  assert.deepEqual(missing, [], "Fehlende Fehlerarten – bitte `npx tsx scripts/gen-mistake-codes.ts` ausführen und die Datei einchecken");
});
