// Löschfrist der Testkopie (merge/ablauf.mjs): Regeln, und dass der Verteiler des Containers bei abgelaufener Frist nicht startet.
// npx tsx --test packages/kern/server/tests/ablauf.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ABLAUF_DATEI, darfLaufen, leseZeitpunkt, pruefeAblauf } from "../merge/ablauf.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "merici-ablauf-"));
const mit = (inhalt: string, mode = 0o644) => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, ABLAUF_DATEI), inhalt, { mode });
  fs.chmodSync(path.join(dir, ABLAUF_DATEI), mode);
  return dir;
};
const JETZT = new Date("2026-12-14T12:00:00Z");
/** uid = -1: Eigner-Prüfung aus (die Testdatei gehört dem Testprozess) */
const pruefe = (dir: string) => pruefeAblauf(dir, { jetzt: JETZT, uid: -1 });

test("Zeitpunkt: Datum gilt bis Ende des Tages (UTC), ISO-Zeitpunkt genau, alles andere ist kein Datum", () => {
  assert.equal(leseZeitpunkt("2026-12-14\n")?.toISOString(), "2026-12-14T23:59:59.000Z");
  assert.equal(leseZeitpunkt("2026-12-14T10:00:00Z")?.toISOString(), "2026-12-14T10:00:00.000Z");
  for (const x of ["", "morgen", "14.12.2026", "2026-13-45", "2026-12-14 10:00", "2026-12-14; rm -rf /"]) assert.equal(leseZeitpunkt(x), null, x);
});

test("pruefeAblauf: keine Datei, gültig, abgelaufen, unlesbar", () => {
  assert.deepEqual(pruefeAblauf(tmp(), { jetzt: JETZT }), { art: "keine" });
  assert.equal(pruefe(mit("2026-12-14")).art, "gueltig", "heute gilt bis Tagesende");
  assert.equal(pruefe(mit("2027-01-01")).art, "gueltig");
  assert.equal(pruefe(mit("2026-12-13")).art, "abgelaufen");
  assert.equal(pruefe(mit("2026-12-14T11:59:59Z")).art, "abgelaufen");
  assert.equal(pruefe(mit("irgendwann")).art, "unlesbar");
  assert.equal(pruefe(mit("")).art, "unlesbar");
  const verzeichnis = tmp();
  fs.mkdirSync(path.join(verzeichnis, ABLAUF_DATEI));
  assert.equal(pruefe(verzeichnis).art, "unlesbar");
  assert.equal(darfLaufen({ art: "keine" }), true);
  assert.equal(darfLaufen({ art: "gueltig", bis: "x" }), true);
  for (const art of ["abgelaufen", "unlesbar", "manipulierbar"] as const) assert.equal(darfLaufen({ art, bis: "x", grund: "x" } as never), false, art);
});

test("pruefeAblauf: Datei des Containernutzers oder für alle beschreibbar gilt als manipulierbar", { skip: process.getuid?.() === 0 || process.getuid === undefined }, () => {
  const uid = process.getuid!();
  assert.equal(pruefeAblauf(mit("2027-01-01"), { jetzt: JETZT, uid }).art, "manipulierbar", "Eigner ist der Prozess");
  assert.equal(pruefeAblauf(mit("2027-01-01"), { jetzt: JETZT, uid: uid + 1000 }).art, "gueltig", "fremder Eigner (Host)");
  assert.equal(pruefeAblauf(mit("2027-01-01", 0o666), { jetzt: JETZT, uid: uid + 1000 }).art, "manipulierbar", "für alle beschreibbar");
});

const verteiler = (dir: string, extra: Record<string, string> = {}) =>
  spawnSync(process.execPath, [path.join(ROOT, "apps/merici-alle/verteiler.mjs")], {
    encoding: "utf8",
    timeout: 20_000,
    env: { PATH: process.env.PATH, HOME: os.tmpdir(), DATA_DIR: dir, FAECHER: "mathe", PORT: "0", PUBLIC_URL: "http://localhost:0", ...extra },
  });

test("Verteiler startet bei abgelaufener Frist nicht und verändert nichts im Datenordner", () => {
  for (const inhalt of ["2020-01-01", "kaputt"]) {
    const dir = mit(inhalt);
    const vorher = fs.readdirSync(dir).sort();
    const r = verteiler(dir);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stderr, /Löschfrist der Testkopie/);
    assert.match(r.stderr, /Start verweigert/);
    assert.deepEqual(fs.readdirSync(dir).sort(), vorher, "keine Datei angelegt (auch keine merici.sqlite)");
  }
});

test("fach.mjs führt bei abgelaufener Frist kein Skript aus", () => {
  const dir = mit("2020-01-01");
  const r = spawnSync(process.execPath, [path.join(ROOT, "apps/merici-alle/fach.mjs"), "mathe", "vapid-keys"], { encoding: "utf8", timeout: 20_000, env: { PATH: process.env.PATH, DATA_DIR: dir } });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Löschfrist der Testkopie/);
});
