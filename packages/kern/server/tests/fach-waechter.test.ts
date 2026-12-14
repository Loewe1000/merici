// Wächter für den gemeinsamen Container (eine Datei, Namensraum je Fach, ein Prozess mit Fach-Workern):
// - Datenbanken werden nur über openFachConnection geöffnet (sonst sähe der Code in der Gesamtdatei keine oder fremde Tabellen),
// - kein process.chdir (im Worker gemeinsam für alle Fächer), kein VACUUM ohne INTO im Fachcode (würde die ganze Datei umbauen),
// - jede CREATE-Anweisung im Quelltext nennt einen Namen, den das Register kennt.
// npx tsx --test packages/kern/server/tests/fach-waechter.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TABELLEN_REGISTER } from "../fach-db/register.ts";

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

/** Stellen, die eine Datenbank bewusst direkt öffnen (mit Grund) */
const ROH_ERLAUBT = new Map([
  ["packages/kern/server/fach-db/fach-database.ts", "die Verbindungsfabrik selbst"],
  ["packages/kern/server/backup.ts", "nur lesend, VACUUM INTO einer Einzeldatei; Gesamtdatei wird abgelehnt"],
  ["scripts/challenge-auswertung.mjs", "läuft per stdin im Container, erkennt die Gesamtdatei selbst (FACH=)"],
  ["scripts/challenge-rekorde.mjs", "läuft per stdin im Container, erkennt die Gesamtdatei selbst (FACH=)"],
  ["apps/merici-mathe/docs/handbuch/aufnahmen/fiktive-namen.mjs", "Werkzeug für Handbuch-Aufnahmen gegen eine alte Einzeldatei"],
  ["apps/merici-alle/startentscheidung.mjs", "vor dem Start der Fächer: Marke nur lesend prüfen bzw. leere Gesamtdatei mit Marke anlegen"],
]);

test("Datenbanken werden nur über openFachConnection geöffnet", () => {
  const roh = quellen.filter((p) => /new DatabaseSync\(/.test(fs.readFileSync(p, "utf8"))).map(rel);
  const unerlaubt = roh.filter((p) => !ROH_ERLAUBT.has(p) && !p.startsWith("packages/kern/server/merge/") && !p.startsWith("packages/kern/scripts/merici-daten"));
  assert.deepEqual(unerlaubt, [], "neue direkte Datenbankverbindung: openFachConnection (kern/server/fach-db) benutzen");
});

test("kein process.chdir und kein VACUUM ohne INTO im Server-Code", () => {
  const funde: string[] = [];
  for (const p of quellen) {
    const text = fs.readFileSync(p, "utf8");
    if (/process\.chdir\(/.test(text)) funde.push(`${rel(p)}: process.chdir`);
    // Ausnahme: testkopie.ts bereinigt eine KOPIE der Gesamtdatei im Testordner (nur mit gültiger Frist-Datei) und verdichtet sie danach,
    // damit gelöschte Inhalte nicht in freien Seiten bleiben; es läuft nie in einem Fach-Prozess auf der laufenden Datei
    if (rel(p) === "packages/kern/server/merge/testkopie.ts") continue;
    for (const m of text.matchAll(/["'`]\s*VACUUM\b(?!\s+INTO)/gi)) funde.push(`${rel(p)}: ${m[0]}`);
  }
  assert.deepEqual(funde, []);
});

test("jede im Quelltext angelegte Tabelle und jeder Index steht im Register", () => {
  const bekannt = new Set(TABELLEN_REGISTER);
  const fehlt = new Set<string>();
  for (const p of quellen.filter((q) => /\/server\//.test(rel(q)))) {
    const text = fs.readFileSync(p, "utf8");
    for (const m of text.matchAll(/CREATE (?:UNIQUE )?(?:TABLE|INDEX|VIEW|TRIGGER) (?:IF NOT EXISTS )?["`]?([A-Za-z_][A-Za-z0-9_]*)/g)) {
      const name = m[1].toLowerCase();
      if (name === "merici_meta" || name === "merici_master") continue;
      if (!bekannt.has(name)) fehlt.add(`${name} (${rel(p)})`);
    }
  }
  assert.deepEqual([...fehlt], [], "Register packages/kern/server/fach-db/register.ts ergänzen");
});
