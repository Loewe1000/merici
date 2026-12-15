// Wächter für den gemeinsamen Container (eine Datei, Namensraum je Fach, ein Prozess mit Fach-Workern):
// - Datenbanken werden nur über openFachConnection geöffnet (sonst sähe der Code in der Gesamtdatei keine oder fremde Tabellen),
// - kein process.chdir (im Worker gemeinsam für alle Fächer), kein VACUUM ohne INTO im Fachcode (würde die ganze Datei umbauen),
// - jede CREATE-Anweisung im Quelltext nennt einen Namen, den das Register kennt (Ausnahme: konto__* im Konto-Code und im Werkzeug),
// - roh() (SQL ohne Umschreiben) und die Zeichenfolge „konto__“ nur im Konto-Code (server/konto/) und im Werkzeug (merge/, merici-daten):
//   Fachcode soll nie rohes SQL gegen die Konto-Tabellen der gemeinsamen Datei absetzen (Plan einheitliche Anmeldung, 3.1, 5.1).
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

/**
 * Wo roh() und die Konto-Tabellen (Präfix konto__) vorkommen dürfen: die Verbindungsfabrik (roh() ist dort definiert und markiert
 * neue Gesamtdateien), der Konto-Code und das Werkzeug. Sonst nirgends.
 */
const KONTO_ERLAUBT = ["packages/kern/server/konto/", "packages/kern/server/merge/", "packages/kern/scripts/merici-daten", "packages/kern/scripts/vorschau-konto-daten"];
const darfKonto = (pfad: string) => KONTO_ERLAUBT.some((p) => pfad.startsWith(p));
const darfRoh = (pfad: string) => darfKonto(pfad) || pfad === "packages/kern/server/fach-db/fach-database.ts";
/**
 * roh() als Aufruf oder Definition ohne Argumente (andere Funktionen namens roh(text, …) sind etwas anderes).
 * Bekannte Lücken, bewusst hingenommen (der Wächter ist ein Schutz gegen Versehen, keine Sperre gegen Absicht): Schreibweisen wie
 * db["roh"](), const { roh } = db oder db.roh.call(db) erkennt er nicht; und Tests (/tests/) sind ausgenommen, Testcode darf also
 * rohes SQL gegen konto__-Tabellen enthalten.
 */
const ROH_AUFRUF = /\broh\s*\(\s*\)/;
const KONTO_NAME = /konto__/;

test("roh() und konto__ stehen nur im Konto-Code und im Werkzeug", () => {
  const roh: string[] = [];
  const konto: string[] = [];
  for (const p of quellen) {
    const pfad = rel(p);
    const text = fs.readFileSync(p, "utf8");
    if (ROH_AUFRUF.test(text) && !darfRoh(pfad)) roh.push(pfad);
    if (KONTO_NAME.test(text) && !darfKonto(pfad)) konto.push(pfad);
  }
  assert.deepEqual(roh, [], "roh() nur in kern/server/konto/, merge/ und scripts/merici-daten: Fachcode setzt kein SQL ohne Präfix-Umschreiber ab");
  assert.deepEqual(konto, [], "konto__ nur in kern/server/konto/, merge/ und scripts/merici-daten");
});

test("die Wächterregel für roh() und konto__ erkennt, was sie erkennen soll", () => {
  assert.ok(ROH_AUFRUF.test("const r = db.roh();"));
  assert.ok(ROH_AUFRUF.test("roh(): { prepare: () => void }"));
  assert.ok(ROH_AUFRUF.test("(db as FachDatabase).roh ( ).exec(sql)"));
  assert.ok(!ROH_AUFRUF.test("return roh(text, erg, einheit, [])"));
  assert.ok(!ROH_AUFRUF.test("const rohe = 1; // roher Wert"));
  assert.ok(KONTO_NAME.test("SELECT * FROM konto__person"));
  assert.ok(!KONTO_NAME.test("SELECT * FROM mathe__users"));
  assert.ok(darfKonto("packages/kern/server/konto/schema.ts"));
  assert.ok(darfKonto("packages/kern/server/merge/zusammenfuehren.ts"));
  assert.ok(darfKonto("packages/kern/scripts/merici-daten.ts"));
  assert.ok(!darfKonto("packages/kern/server/oidc.ts"));
  assert.ok(!darfKonto("apps/merici-mathe/server/db.ts"));
  assert.ok(!darfKonto("packages/kern/server/konto-fremd/x.ts"), "Ordnername genau, kein Präfix-Treffer");
  assert.ok(darfRoh("packages/kern/server/fach-db/fach-database.ts"));
  assert.ok(!darfRoh("packages/kern/server/fach-db/praefix.ts"));
});

test("jede im Quelltext angelegte Tabelle und jeder Index steht im Register (konto__* nur im Konto-Code und im Werkzeug)", () => {
  const bekannt = new Set(TABELLEN_REGISTER);
  const fehlt = new Set<string>();
  for (const p of quellen.filter((q) => /\/server\//.test(rel(q)))) {
    const text = fs.readFileSync(p, "utf8");
    for (const m of text.matchAll(/CREATE (?:UNIQUE )?(?:TABLE|INDEX|VIEW|TRIGGER) (?:IF NOT EXISTS )?["`]?([A-Za-z_][A-Za-z0-9_]*)/g)) {
      const name = m[1].toLowerCase();
      if (name === "merici_meta" || name === "merici_master") continue;
      // Konto-Tabellen stehen bewusst nicht im Register (der Umschreiber lässt sie unberührt); anlegen darf sie nur der Konto-Code
      if (name.startsWith("konto__") && darfKonto(rel(p))) continue;
      if (!bekannt.has(name)) fehlt.add(`${name} (${rel(p)})`);
    }
  }
  assert.deepEqual([...fehlt], [], "Register packages/kern/server/fach-db/register.ts ergänzen");
});
