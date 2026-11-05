import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { runSql, SqlError, type SqlDatabase, type SqlValue } from "../../src/course/sql/index.ts";
import { archivDatabase } from "../../src/course/universes/archivData.ts";

const db = archivDatabase(5);
const fail = (sql: string, pattern: RegExp, d: SqlDatabase = db) =>
  assert.throws(() => runSql(d, sql), (e: unknown) => e instanceof SqlError && pattern.test(e.message), sql);

test("sql: friendly errors with positions", () => {
  fail("SELECT name, gewcht FROM tiere", /Die Spalte „gewcht“ gibt es nicht\. Meintest du „gewicht“\?/);
  fail("SELECT name FROM tiere JOIN pfleger ON 1 = 1", /„name“ ist mehrdeutig: tiere\.name oder pfleger\.name/);
  fail("SELECT * FROM tiere WHERE", /Hinter WHERE fehlt eine Bedingung\./);
  fail("SELECT * FROM tiere WHERE COUNT(*) > 1", /nicht in WHERE – nutze HAVING/);
  fail("SELECT * FROM tier", /Meintest du „tiere“/);
  fail("SELECT * FROM tiere WHERE art = \"Uhu\"", /einfachen Anführungszeichen/);
  fail("SELECT * FROM tiere WHERE art = 'Uhu", /nicht geschlossen/);
  fail("SELECT name tiere", /FROM/);
  fail("SELECT name, FROM tiere", /Komma zu viel/);
  fail("SELECT * FROM tiere WHERE (art = 'Uhu'", /Klammer/);
  fail("SELECT * FROM tiere ORDER BY 9", /passt nicht/);
  fail("SELECT * FROM tiere WHERE art = 'Uhu' AND", /Hinter AND/);
  fail("SELECT FOO(1) FROM tiere", /Funktion/);
  fail("SELECT * FROM tiere JOIN gehege", /ON/);
  fail("SELECT * FROM tiere JOIN tiere ON 1=1", /zweimal/);
  fail("SELECT * FROM tiere HAVING 1", /HAVING braucht/);
  fail("SELECT SUM(COUNT(*)) FROM tiere", /verschachteln/);
  for (const bad of [
    "DELETE FROM tiere", "INSERT INTO tiere VALUES (1)", "UPDATE tiere SET name = 'x'", "DROP TABLE tiere",
    "PRAGMA table_info(tiere)", "ATTACH 'x' AS y", "SELECT 1; SELECT 2", "SELECT * FROM (SELECT * FROM tiere)",
    "SELECT * FROM tiere WHERE id IN (SELECT id FROM tiere)", "SELECT 1 UNION SELECT 2", "",
  ])
    assert.throws(() => runSql(db, bad), SqlError, bad);
  try {
    runSql(db, "SELECT name, gewcht FROM tiere");
  } catch (e) {
    assert.equal((e as SqlError).position, 13);
  }
  assert.throws(() => runSql(db, "SELECT * FROM tiere", { maxLength: 5 }), /zu lang/);
  assert.throws(() => runSql(db, "SELECT * FROM fuetterungen, fuetterungen AS b, fuetterungen AS c", { maxRows: 100 }), /zu groß/);
  assert.equal(runSql(db, "SELECT 1 + 1;").rows[0][0], 2);
});

test("sql: stages follow clause order and stay consistent", () => {
  const r = runSql(
    db,
    "SELECT g.name, COUNT(*) AS n FROM tiere t JOIN gehege g ON t.gehege_id = g.id WHERE t.gewicht IS NOT NULL GROUP BY g.name HAVING COUNT(*) > 1 ORDER BY n DESC LIMIT 2",
  );
  assert.deepEqual(
    r.stages.map((s) => s.clause),
    ["FROM", "JOIN", "WHERE", "GROUP BY", "HAVING", "SELECT", "ORDER BY", "LIMIT"],
  );
  for (const s of r.stages) {
    assert.equal(s.rows.length, s.origins.length);
    for (const row of s.rows) assert.equal(row.length, s.columns.length);
    if (s.groups) assert.deepEqual(s.groups.flat().sort((a, b) => a - b), s.rows.map((_, i) => i));
  }
  assert.ok(r.ordered);
  const last = r.stages[r.stages.length - 1];
  assert.deepEqual(last.rows, r.rows);
});

// ---------------------------------------------------------------- Kreuztest

const affinity = (rows: SqlValue[][], c: number) => {
  const v = rows.map((r) => r[c]).filter((x) => x !== null);
  return v.length && v.every((x) => typeof x === "number") ? "NUMERIC" : v.length && v.every((x) => typeof x === "string") ? "TEXT" : "";
};
const lit = (v: SqlValue) => (v === null ? "NULL" : typeof v === "number" ? String(v) : `'${v.replace(/'/g, "''")}'`);
function sqlite(d: SqlDatabase): DatabaseSync {
  const s = new DatabaseSync(":memory:");
  for (const t of d.tables) {
    s.exec(`CREATE TABLE ${t.name} (${t.columns.map((c, i) => `${c} ${affinity(t.rows, i)}`).join(", ")})`);
    for (const r of t.rows) s.exec(`INSERT INTO ${t.name} VALUES (${r.map(lit).join(", ")})`);
  }
  return s;
}
const norm = (v: SqlValue) => (typeof v === "number" ? Number(v.toFixed(9)) : v);
const canon = (rows: SqlValue[][]) => rows.map((r) => JSON.stringify(r.map(norm))).sort();

/** [sql, ordered with unique keys] */
const QUERIES: [string, boolean?][] = [
  ["SELECT * FROM tiere"],
  ["SELECT * FROM gehege"],
  ["SELECT name, art FROM tiere"],
  ["SELECT t.* FROM tiere t"],
  ["SELECT DISTINCT art FROM tiere"],
  ["SELECT DISTINCT art, gehege_id FROM tiere"],
  ["SELECT name AS n, gewicht * 2 AS doppelt FROM tiere"],
  ["SELECT name FROM tiere WHERE art = 'Pinguin'"],
  ["SELECT name FROM tiere WHERE art <> 'Pinguin'"],
  ["SELECT name FROM tiere WHERE art != 'Pinguin' AND geburtsjahr >= 2015"],
  ["SELECT name FROM tiere WHERE art = 'Uhu' OR art = 'Otter'"],
  ["SELECT name FROM tiere WHERE NOT art = 'Uhu'"],
  ["SELECT name FROM tiere WHERE geburtsjahr >= 2020 AND (tagesration > 600 OR art = 'Uhu') AND NOT art = 'Pinguin'"],
  ["SELECT name FROM tiere WHERE gewicht IS NULL"],
  ["SELECT name FROM tiere WHERE gewicht IS NOT NULL"],
  ["SELECT name FROM tiere WHERE gewicht = NULL"],
  ["SELECT name FROM tiere WHERE gewicht > 5 OR gewicht IS NULL"],
  ["SELECT name FROM tiere WHERE NOT gewicht > 5"],
  ["SELECT name FROM tiere WHERE gewicht > 5 AND gewicht < 100"],
  ["SELECT name FROM tiere WHERE gewicht BETWEEN 3 AND 10"],
  ["SELECT name FROM tiere WHERE gewicht NOT BETWEEN 3 AND 10"],
  ["SELECT name FROM tiere WHERE art IN ('Uhu', 'Otter', 'Esel')"],
  ["SELECT name FROM tiere WHERE art NOT IN ('Uhu', 'Otter')"],
  ["SELECT name FROM tiere WHERE gewicht IN (3.2, 4, NULL)"],
  ["SELECT name FROM tiere WHERE gewicht NOT IN (3.2, NULL)"],
  ["SELECT name FROM tiere WHERE name LIKE 'P%'"],
  ["SELECT name FROM tiere WHERE name LIKE 'p%'"],
  ["SELECT name FROM tiere WHERE name LIKE '%a'"],
  ["SELECT name FROM tiere WHERE name LIKE '_i%'"],
  ["SELECT name FROM tiere WHERE name NOT LIKE '%e%'"],
  ["SELECT name FROM tiere WHERE art LIKE 'UHU'"],
  ["SELECT name FROM pfleger WHERE name LIKE '%L%'"],
  ["SELECT name FROM tiere WHERE geburtsjahr = '2015'"],
  ["SELECT name FROM tiere WHERE geburtsjahr > '2015'"],
  ["SELECT name FROM tiere WHERE name = 5"],
  ["SELECT name, geburtsjahr + 1, geburtsjahr - 1, geburtsjahr * 2 FROM tiere"],
  ["SELECT id, tagesration / 7, tagesration % 7, tagesration / 7.0 FROM tiere"],
  ["SELECT id, -tagesration, +tagesration, - -3 FROM tiere"],
  ["SELECT id, gewicht / 2, gewicht % 2 FROM tiere"],
  ["SELECT id, 7 / 2, -7 / 2, 7 % -3, 7.5 / 0, 1 / 0, 5 % 0 FROM tiere WHERE id < 3"],
  ["SELECT name || '-' || art FROM tiere"],
  ["SELECT name || gewicht FROM tiere"],
  ["SELECT name || id || 1.5 FROM tiere"],
  ["SELECT LOWER(name), UPPER(name), LENGTH(name) FROM tiere"],
  ["SELECT UPPER('äbc'), LOWER('ÄBC'), LENGTH('äöü'), LENGTH(12.5), LENGTH(NULL)"],
  ["SELECT ROUND(gewicht), ROUND(gewicht, 1), ROUND(gewicht / 3, 2) FROM tiere"],
  ["SELECT ROUND(2.5), ROUND(-2.5), ROUND(0.125, 2), ROUND(1.005, 2), ROUND(2.675, 2), ROUND(1.45, 1)"],
  ["SELECT ABS(-3), ABS(-3.5), ABS(NULL), ABS(gewicht - 5) FROM tiere"],
  ["SELECT COALESCE(gewicht, 0), IFNULL(gewicht, -1) FROM tiere"],
  ["SELECT 1, 'a', NULL, 2.5, 1e2"],
  ["SELECT 'it''s'"],
  ["SELECT 1 = 1, 1 < 2, 'a' < 'b', 1 < 'a', 'a' > 5, NULL = NULL, NULL IS NULL, 1 IS 1, NULL IS NOT NULL"],
  ["SELECT 1 AND NULL, 0 AND NULL, 1 OR NULL, 0 OR NULL, NOT NULL"],
  ["SELECT 2 + 3 * 4, (2 + 3) * 4, 10 - 2 - 3, 2 * 3 % 4, 'a' || 'b' || 'c'"],
  ["SELECT '12abc' + 1, 'abc' + 1, '1.5' + 1, '3' * '4'"],
  ["SELECT COUNT(*) FROM tiere"],
  ["SELECT COUNT(gewicht), COUNT(*), COUNT(DISTINCT art), COUNT(DISTINCT gewicht) FROM tiere"],
  ["SELECT SUM(tagesration), AVG(tagesration), MIN(tagesration), MAX(tagesration) FROM tiere"],
  ["SELECT SUM(gewicht), AVG(gewicht), MIN(gewicht), MAX(gewicht) FROM tiere"],
  ["SELECT MIN(name), MAX(name), MIN(art), MAX(art) FROM tiere"],
  ["SELECT SUM(DISTINCT gehege_id), AVG(DISTINCT gehege_id) FROM tiere"],
  ["SELECT COUNT(*), SUM(gewicht), AVG(gewicht), MAX(name) FROM tiere WHERE art = 'Nixe'"],
  ["SELECT SUM(tagesration) / COUNT(*), AVG(tagesration) / 2, MAX(gewicht) - MIN(gewicht) FROM tiere"],
  ["SELECT COUNT(*) + 1, SUM(tagesration) * 2 FROM tiere"],
  ["SELECT gehege_id, COUNT(*) FROM tiere GROUP BY gehege_id"],
  ["SELECT gehege_id, COUNT(*) AS n FROM tiere GROUP BY gehege_id HAVING n >= 4"],
  ["SELECT gehege_id, COUNT(*) FROM tiere GROUP BY gehege_id HAVING COUNT(*) >= 4 AND MAX(gewicht) > 1"],
  ["SELECT art, COUNT(*), AVG(gewicht), MIN(geburtsjahr) FROM tiere GROUP BY art"],
  ["SELECT art, gehege_id, COUNT(*) FROM tiere GROUP BY art, gehege_id"],
  ["SELECT art, COUNT(*) FROM tiere WHERE gewicht IS NOT NULL GROUP BY art"],
  ["SELECT geburtsjahr / 5 AS block, COUNT(*) FROM tiere GROUP BY block"],
  ["SELECT geburtsjahr / 5, COUNT(*) FROM tiere GROUP BY 1"],
  ["SELECT gewicht IS NULL, COUNT(*) FROM tiere GROUP BY gewicht IS NULL"],
  ["SELECT LENGTH(name), COUNT(*) FROM tiere GROUP BY LENGTH(name)"],
  ["SELECT COUNT(*) FROM tiere GROUP BY art HAVING COUNT(*) > 100"],
  ["SELECT gehege_id, COUNT(*) FROM tiere GROUP BY gehege_id HAVING MIN(geburtsjahr) < 2012"],
  ["SELECT pate, COUNT(DISTINCT adresse) AS adressen FROM patenschaften GROUP BY pate HAVING COUNT(DISTINCT adresse) > 1"],
  ["SELECT pate, SUM(betrag) FROM patenschaften GROUP BY pate"],
  ["SELECT id, name FROM tiere ORDER BY name", true],
  ["SELECT id, name FROM tiere ORDER BY name DESC", true],
  ["SELECT name, gewicht FROM tiere ORDER BY gewicht", true],
  ["SELECT name, gewicht FROM tiere ORDER BY gewicht DESC", true],
  ["SELECT name, gewicht FROM tiere ORDER BY gewicht DESC LIMIT 3", true],
  ["SELECT name, gewicht FROM tiere ORDER BY gewicht LIMIT 5 OFFSET 2", true],
  ["SELECT name FROM tiere ORDER BY name LIMIT 2, 4", true],
  ["SELECT name FROM tiere ORDER BY name LIMIT 0", true],
  ["SELECT name, tagesration AS r FROM tiere ORDER BY r DESC", true],
  ["SELECT name, tagesration FROM tiere ORDER BY 2, 1", true],
  ["SELECT name FROM tiere ORDER BY tagesration DESC, name", true],
  ["SELECT name FROM tiere ORDER BY LENGTH(name), name", true],
  ["SELECT name FROM tiere ORDER BY id DESC LIMIT 5", true],
  ["SELECT art, COUNT(*) AS n FROM tiere GROUP BY art ORDER BY art", true],
  ["SELECT gehege_id, COUNT(*) AS n FROM tiere GROUP BY gehege_id ORDER BY gehege_id DESC", true],
  ["SELECT art, COUNT(*) FROM tiere GROUP BY art ORDER BY COUNT(*) DESC, art", true],
  ["SELECT DISTINCT art FROM tiere ORDER BY art DESC", true],
  ["SELECT DISTINCT gehege_id FROM tiere ORDER BY gehege_id LIMIT 2", true],
  ["SELECT name FROM tiere WHERE gewicht IS NOT NULL ORDER BY gewicht * -1 LIMIT 4", true],
  ["SELECT pfleger.name, dienste.gehege_id, dienste.wochentag FROM dienste JOIN pfleger ON dienste.pfleger_id = pfleger.id"],
  ["SELECT p.name, g.name FROM dienste d INNER JOIN pfleger p ON d.pfleger_id = p.id INNER JOIN gehege g ON d.gehege_id = g.id"],
  ["SELECT t.name, g.name, g.typ FROM tiere AS t JOIN gehege AS g ON t.gehege_id = g.id WHERE g.id = 3"],
  ["SELECT f.datum, t.name, p.name, f.futter FROM fuetterungen AS f JOIN tiere AS t ON f.tier_id = t.id JOIN pfleger AS p ON f.pfleger_id = p.id WHERE f.datum = '2025-05-14'"],
  ["SELECT t.name, f.menge_g FROM tiere t LEFT JOIN fuetterungen f ON f.tier_id = t.id"],
  ["SELECT g.name, COUNT(t.id) FROM gehege g LEFT JOIN tiere t ON t.gehege_id = g.id GROUP BY g.id"],
  ["SELECT g.name, COUNT(*) FROM gehege g JOIN tiere t ON t.gehege_id = g.id GROUP BY g.name"],
  ["SELECT g.name, AVG(t.gewicht), SUM(t.tagesration) FROM gehege g JOIN tiere t ON t.gehege_id = g.id GROUP BY g.id"],
  ["SELECT p.name, COUNT(DISTINCT d.gehege_id) FROM pfleger p LEFT JOIN dienste d ON d.pfleger_id = p.id GROUP BY p.id"],
  ["SELECT p.name AS pfleger, t.name AS tier, f.datum, f.futter FROM fuetterungen AS f JOIN tiere AS t ON f.tier_id = t.id JOIN pfleger AS p ON f.pfleger_id = p.id LEFT JOIN dienste AS d ON d.pfleger_id = f.pfleger_id AND d.gehege_id = t.gehege_id WHERE d.id IS NULL"],
  ["SELECT p.name, g.name FROM pfleger p LEFT JOIN dienste d ON d.pfleger_id = p.id LEFT JOIN gehege g ON g.id = d.gehege_id WHERE g.typ = 'Wasser' OR g.id IS NULL"],
  ["SELECT t.name, g.name FROM tiere t, gehege g WHERE t.gehege_id = g.id AND g.flaeche > 300"],
  ["SELECT COUNT(*) FROM tiere t, gehege g"],
  ["SELECT COUNT(*) FROM tiere t CROSS JOIN pfleger p"],
  ["SELECT a.name, b.name FROM tiere a JOIN tiere b ON a.gehege_id = b.gehege_id AND a.id < b.id"],
  ["SELECT t.name, f.menge_g FROM tiere t JOIN fuetterungen f ON f.tier_id = t.id WHERE f.menge_g IS NULL"],
  ["SELECT t.art, SUM(f.menge_g), COUNT(f.menge_g), COUNT(*) FROM tiere t JOIN fuetterungen f ON f.tier_id = t.id GROUP BY t.art"],
  ["SELECT t.art, COUNT(*) AS n FROM tiere t JOIN fuetterungen f ON f.tier_id = t.id GROUP BY t.art HAVING n > 5 ORDER BY t.art", true],
  ["SELECT g.id, g.name, COUNT(*) FROM gehege g JOIN tiere t ON t.gehege_id = g.id GROUP BY g.id, g.name"],
  ["SELECT g.name, MAX(t.gewicht) FROM gehege g JOIN tiere t ON t.gehege_id = g.id GROUP BY g.id"],
  ["SELECT \"name\", \"ART\" FROM \"Tiere\""],
  ["select NAME from TIERE where ART = 'Uhu'"],
  ["SELECT name FROM tiere WHERE art = 'Uhu' -- Kommentar"],
  ["SELECT /* x */ name FROM tiere;"],
  ["SELECT name, (gewicht + 1) * 2 FROM tiere WHERE (art = 'Uhu' OR art = 'Otter') AND (gewicht > 2 OR gewicht IS NULL)"],
  ["SELECT TRUE, FALSE"],
  ["SELECT name FROM tiere WHERE gewicht > 2 AND NULL"],
  ["SELECT art FROM tiere WHERE tagesration > gewicht"],
  ["SELECT name FROM tiere WHERE gehege_id IN (1, 2) AND geburtsjahr IN (2010, 2015, 2020)"],
  ["SELECT name FROM tiere WHERE name IN ()"],
  ["SELECT id FROM fuetterungen WHERE datum LIKE '2025-05-14'"],
  ["SELECT id FROM fuetterungen WHERE datum LIKE '%-14'"],
  ["SELECT id FROM fuetterungen WHERE datum LIKE '2025-05-1_'"],
  ["SELECT id FROM fuetterungen WHERE datum LIKE '2025-0_-1%' AND datum NOT LIKE '%-12'"],
  ["SELECT f.datum, t.name, p.name, f.futter FROM fuetterungen f, tiere t, pfleger p WHERE f.tier_id = t.id AND f.pfleger_id = p.id AND f.datum = '2025-05-14'"],
];

test("sql: cross-check against SQLite on several seeds", () => {
  assert.ok(QUERIES.length >= 80);
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const data = archivDatabase(seed * 1009);
    const lite = sqlite(data);
    for (const [sql, ordered] of QUERIES) {
      const stmt = lite.prepare(sql);
      stmt.setReturnArrays(true);
      const want = stmt.all() as unknown as SqlValue[][];
      let got;
      try {
        got = runSql(data, sql);
      } catch (e) {
        assert.fail(`seed ${seed}: ${sql}\n${(e as Error).message}`);
      }
      if (ordered) assert.deepEqual(got.rows.map((r) => r.map(norm)), want.map((r) => r.map(norm)), `seed ${seed}: ${sql}`);
      else assert.deepEqual(canon(got.rows), canon(want), `seed ${seed}: ${sql}`);
    }
  }
});
