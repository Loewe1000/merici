// Wächter für die Löschkette der Konto-Schicht (konto/loeschkette.ts): Jeder Weg im Code, der Fach-Personen (Tabelle users) löscht, muss die
// Kette mitnehmen, sonst blieben Zuordnung, Identität, Codes, Push-Abos und Sitzungen der Person in den Konto-Tabellen stehen. Heute gibt es
// genau einen solchen Weg (class-members.ts, Kind aus der Klasse löschen) und das Aufräumen der Demo-Personen (origin = 'demo', nie
// zugeordnet). Ein neuer Löschweg lässt diesen Test scheitern: dann kontoLoeschkette aufrufen und die Datei hier eintragen.
// Grenze: Erkannt wird nur wörtliches SQL „DELETE FROM users“ im Quelltext. Ein Löschweg mit dem Tabellennamen aus einer Variable, aus
// zusammengesetztem Text oder über ein ORM bliebe unbemerkt; wer so etwas baut, nimmt die Kette selbst mit und erweitert diesen Wächter.
// npx tsx --test packages/kern/server/tests/konto-loeschwege-waechter.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const OHNE = new Set(["node_modules", "dist", ".git", ".git-intern", ".claude", "data", "backups"]);

function dateien(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (OHNE.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) dateien(p, out);
    else if (/\.(ts|mts|mjs|tsx)$/.test(e.name)) out.push(p);
  }
  return out;
}
const rel = (p: string) => path.relative(ROOT, p).split(path.sep).join("/");
const quellen = [...dateien(path.join(ROOT, "packages")), ...dateien(path.join(ROOT, "apps")), ...dateien(path.join(ROOT, "scripts"))]
  .filter((p) => !rel(p).includes("/tests/") && !rel(p).endsWith(".test.ts") && !rel(p).endsWith(".tmp.ts"));

/** DELETE auf users (auch mit Anführungszeichen um den Tabellennamen); user_identities, users_x usw. zählen nicht */
const LOESCHT_USERS = /DELETE\s+FROM\s+["'`]?users["'`]?(?![\w])/i;
/** Demo-Aufräumen: nur Zeilen mit origin = 'demo' (Demo-Personen bekommen nie eine Zuordnung, konto/deckel.ts zuordnungMoeglich) */
const NUR_DEMO = /DELETE\s+FROM\s+["'`]?users["'`]?\s+WHERE\s+origin\s*=\s*'demo'/i;

/** Dateien, die Fach-Personen löschen dürfen, weil sie die Löschkette in derselben Transaktion aufrufen */
const MIT_KETTE = new Set(["packages/kern/server/class-members.ts"]);

test("jeder Löschweg für Fach-Personen nimmt die Löschkette mit (sonst Datei mit kontoLoeschkette hier eintragen)", () => {
  const fremd: string[] = [];
  for (const datei of quellen) {
    const text = fs.readFileSync(datei, "utf8");
    if (!LOESCHT_USERS.test(text)) continue;
    const r = rel(datei);
    if (MIT_KETTE.has(r)) {
      assert.match(text, /kontoLoeschkette\(/, `${r} löscht users, ruft aber kontoLoeschkette nicht auf`);
      continue;
    }
    // nur Demo-Aufräumen: jede Löschstelle der Datei muss auf origin = 'demo' beschränkt sein
    const stellen = text.match(new RegExp(LOESCHT_USERS.source + "[^\"`\\n]*", "gi")) ?? [];
    if (stellen.length && stellen.every((s) => NUR_DEMO.test(s))) continue;
    fremd.push(r);
  }
  assert.deepEqual(fremd, [], "neuer Löschweg für users ohne Löschkette");
});

test("der Wächter erkennt einen Löschweg (Selbstprobe)", () => {
  assert.ok(LOESCHT_USERS.test(`run(db, "DELETE FROM users WHERE id = ?", id)`));
  assert.ok(LOESCHT_USERS.test("DELETE FROM `users` WHERE 1"));
  assert.ok(!LOESCHT_USERS.test(`run(db, "DELETE FROM user_identities WHERE user_id = ?", id)`));
  assert.ok(NUR_DEMO.test(`DELETE FROM users WHERE origin = 'demo'`));
  assert.ok(!NUR_DEMO.test(`DELETE FROM users WHERE role = 'student'`));
});
