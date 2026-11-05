import test from "node:test";
import assert from "node:assert/strict";
import { archivDatabase } from "../../src/course/universes/archivData.ts";
import { runSql } from "../../src/course/sql/index.ts";
import { compareResults } from "../../src/course/universes/archiv.ts";

/** Kritikrunde 5: Garantien des Datengenerators für Problem-Seeds und Zufallsseeds. */

const problem = [157030138, 1456852414, 2287730956, 426982633];
const random = Array.from(
  { length: 2000 },
  (_, i) => (i * 2654435761 + 98765) >>> 0,
);

const DETEKTIV =
  "SELECT p.name AS pfleger, t.name AS tier, f.datum, f.futter FROM fuetterungen AS f JOIN tiere AS t ON f.tier_id = t.id JOIN pfleger AS p ON f.pfleger_id = p.id LEFT JOIN dienste AS d ON d.pfleger_id = f.pfleger_id AND d.gehege_id = t.gehege_id WHERE d.id IS NULL";

test("Datengenerator: Detektiv-Fall hat genau eine Zeile, AVG ist nie ganzzahlig", () => {
  for (const seed of [...problem, ...random]) {
    const db = archivDatabase(seed);
    assert.equal(runSql(db, DETEKTIV).rows.length, 1, `Seed ${seed}`);
    const tiere = db.tables.find((t) => t.name === "tiere")!;
    const at = tiere.columns.indexOf("tagesration");
    const sum = tiere.rows.reduce((a, r) => a + Number(r[at]), 0);
    assert.notEqual(sum % tiere.rows.length, 0, `Seed ${seed}`);
    assert.ok(tiere.rows.length >= 17 && tiere.rows.length <= 25);
  }
});

test("Archiv-Rückmeldungen: LEFT-JOIN-Hinweis nur ohne LEFT JOIN, Ganzzahldivision erklärt", () => {
  const ref =
    "SELECT a FROM t JOIN u ON t.id = u.id LEFT JOIN v ON v.id = t.id WHERE v.id IS NULL";
  const got = { columns: ["a"], rows: [[1]] };
  const want = { columns: ["a"], rows: [[1], [2]] };
  const join = "SELECT a FROM t JOIN v ON v.id = t.id";
  const left =
    "SELECT a FROM t LEFT JOIN v ON v.id = t.id WHERE v.id IS NOT NULL";
  assert.match(
    compareResults(got, want, false, ref, join).join(" "),
    /Vielleicht fehlt ein LEFT JOIN/,
  );
  assert.doesNotMatch(
    compareResults(got, want, false, ref, left).join(" "),
    /Vielleicht fehlt ein LEFT JOIN/,
  );
  const avg = compareResults(
    { columns: ["s"], rows: [[714]] },
    { columns: ["s"], rows: [[714.8]] },
    false,
    "SELECT AVG(x) FROM t",
    "SELECT SUM(x) / COUNT(*) FROM t",
  );
  assert.match(avg.join(" "), /ganzzahlig/);
  const other = compareResults(
    { columns: ["s"], rows: [[700]] },
    { columns: ["s"], rows: [[714.8]] },
    false,
  );
  assert.doesNotMatch(other.join(" "), /ganzzahlig/);
});
