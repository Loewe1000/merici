// Schreibkonflikt zweier Verbindungen auf derselben Datei (gemeinsamer Container: alle Fächer in einer Datei) wird als „besetzt“ erkannt.
// npx tsx --test packages/kern/server/tests/db-besetzt.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { istDatenbankBesetzt } from "../db-besetzt.ts";

test("SQLITE_BUSY einer zweiten Verbindung wird erkannt, andere Fehler nicht", () => {
  const datei = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "merici-besetzt-")), "x.sqlite");
  const a = new DatabaseSync(datei);
  a.exec("PRAGMA journal_mode = WAL; CREATE TABLE t(x)");
  const b = new DatabaseSync(datei);
  b.exec("PRAGMA busy_timeout = 0");
  a.exec("BEGIN IMMEDIATE; INSERT INTO t VALUES (1)");
  let fehler: unknown;
  try {
    b.exec("INSERT INTO t VALUES (2)");
  } catch (e) {
    fehler = e;
  }
  assert.ok(fehler, "zweite Verbindung muss warten bzw. scheitern");
  assert.equal(istDatenbankBesetzt(fehler), true);
  a.exec("COMMIT");
  b.exec("INSERT INTO t VALUES (2)");
  let anderer: unknown;
  try {
    b.exec("INSERT INTO gibtsnicht VALUES (1)");
  } catch (e) {
    anderer = e;
  }
  assert.equal(istDatenbankBesetzt(anderer), false);
  assert.equal(istDatenbankBesetzt(new Error("x")), false);
  assert.equal(istDatenbankBesetzt(null), false);
  a.close();
  b.close();
});
