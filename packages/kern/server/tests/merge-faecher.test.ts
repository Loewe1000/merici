// Die Fächerliste des Werkzeugs merici-daten (kern/server/merge/faecher.ts) und des Containers (apps/merici-alle/faecher.mjs) stimmen überein,
// ebenso die KI-Salze mit den Profilen der Apps und die Fachschlüssel mit fach-database.ts.
// npx tsx --test packages/kern/server/tests/merge-faecher.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FAECHER, fachEnv } from "../merge/faecher.ts";
import { fachAusAppKey } from "../fach-db/fach-database.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");

test("merge/faecher.ts entspricht apps/merici-alle/faecher.mjs", async () => {
  const { ALLE } = (await import(path.join(ROOT, "apps/merici-alle/faecher.mjs"))) as { ALLE: Record<string, { app: string; db: string }> };
  assert.deepEqual(Object.keys(ALLE).sort(), FAECHER.map((f) => f.fach).sort());
  for (const f of FAECHER) {
    assert.equal(ALLE[f.fach].app, f.app, f.fach);
    assert.equal(ALLE[f.fach].db, f.datei, f.fach);
  }
});

test("KI-Salze und Fachschlüssel passen zu den Profilen der Apps", () => {
  for (const f of FAECHER) {
    const profil = fs.readFileSync(path.join(ROOT, "apps", f.app, "server/profil.app.ts"), "utf8");
    assert.match(profil, new RegExp(`aiKeys:\\s*"${f.aiSalz}"`), `${f.fach}: aiKeys`);
    assert.equal(fachAusAppKey(f.datei.replace(/\.sqlite$/, "")), f.fach, `${f.fach}: Datei-Name = App-Schlüssel`);
  }
});

test("fachEnv: FACH__ überschreibt, andere Fächer fallen weg", () => {
  const env = fachEnv("physik", { SESSION_SECRET: "a", PHYSIK__SESSION_SECRET: "b", MATHE__SESSION_SECRET: "c", X: "1" });
  assert.equal(env.SESSION_SECRET, "b");
  assert.equal(env.X, "1");
  assert.ok(!("MATHE__SESSION_SECRET" in env) && !("PHYSIK__SESSION_SECRET" in env));
});
