import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, runProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { archivTasks } from "../../src/course/universes/archivTasks.ts";
import { archivDatabase } from "../../src/course/universes/archivData.ts";
import { runSql } from "../../src/course/sql/index.ts";
import { archiv } from "../../src/course/universes/archiv.ts";

export function assertSimilarLengths(t: Task) {
  const lengths = t.check!.options.map((o) => o.label.length);
  const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  for (const l of lengths)
    assert.ok(
      Math.abs(l - mean) <= 0.25 * mean,
      `${t.id}: ${lengths.join("/")}`,
    );
}

const task = (id: string) => archivTasks.find((t) => t.id === id)!;
const sql = (t: Task, source: string) =>
  evaluateProgram(t, fromCode(source, "sql", t));

test("archiv: 42 tasks in four chapters, the 14 old ids kept", () => {
  assert.equal(archivTasks.length, 42);
  const ids = new Set(archivTasks.map((t) => t.id));
  for (const old of [
    "db-erste-abfrage",
    "db-spalten",
    "db-filter",
    "db-sortieren",
    "db-und-oder",
    "db-muster",
    "db-zaehlen",
    "db-aggregate",
    "db-having",
    "db-schluessel",
    "db-verbund",
    "db-verbund-drei",
    "db-anomalie",
    "db-detektiv",
  ])
    assert.ok(ids.has(old), old);
  archivTasks.forEach((t) => {
    assert.deepEqual(t.available, ["runQuery"]);
    assert.ok(
      t.cases!.length >= 2 &&
        t.cases![0].universeSetup &&
        (t.cases![0].universeSetup as any).random,
    );
    assert.equal(t.tips!.length, 3);
    assert.ok(t.description.length >= 16 && t.description.length <= 600, t.id);
  });
});

test("archiv: references solve every case and SQL round-trips through the program", () => {
  for (const t of archivTasks) {
    const result = evaluateProgram(t, t.solution);
    assert.equal(result.status, "success", `${t.id}: ${result.message}`);
    assert.equal(result.passed, t.cases!.length);
    const text = toCode(t.solution, "sql");
    assert.equal(
      evaluateProgram(t, fromCode(text, "sql", t)).status,
      "success",
    );
  }
});

test("archiv: references succeed on 40 random rounds with meaningful results", () => {
  for (const t of archivTasks)
    for (let seed = 0; seed < 40; seed++) {
      const round = instantiateWorld(t, seed);
      const result = evaluateProgram(round, t.solution);
      assert.equal(
        result.status,
        "success",
        `${t.id}#${seed}: ${result.message}`,
      );
      const setup = round.universeSetup as { seed: number; reference: string };
      const ref = runSql(archivDatabase(setup.seed), setup.reference);
      assert.ok(ref.rows.length >= 1, `${t.id}#${seed}: leeres Ergebnis`);
    }
});

test("archiv: data set respects its guarantees over many seeds", () => {
  for (let seed = 0; seed < 100; seed++) {
    const db = archivDatabase(seed);
    const rows = (n: string) => db.tables.find((t) => t.name === n)!.rows;
    // 4–6 Gehege mit Tieren plus ein leeres Gehege (Einfügeanomalie im tierbuch)
    assert.ok(rows("gehege").length >= 5 && rows("gehege").length <= 7);
    assert.ok(rows("tiere").length >= 15 && rows("tiere").length <= 25);
    assert.ok(rows("pfleger").length >= 5 && rows("pfleger").length <= 7);
    assert.ok(rows("tiere").filter((r) => r[5] === null).length >= 2);
    assert.ok(
      rows("tiere").filter((r) => String(r[1]).startsWith("P")).length >= 2,
    );
    const counts = runSql(
      db,
      "SELECT COUNT(*) FROM tiere GROUP BY gehege_id",
    ).rows.map((r) => r[0] as number);
    assert.ok(
      Math.max(...counts) >= 5 && Math.min(...counts) <= 4,
      `seed ${seed}`,
    );
    assert.equal(
      runSql(
        db,
        task("db-detektiv").cases![0].universeSetup &&
          (task("db-detektiv").cases![0].universeSetup as any).reference,
      ).rows.length,
      1,
    );
    assert.equal(
      runSql(db, (task("db-anomalie").cases![0].universeSetup as any).reference)
        .rows.length,
      1,
    );
  }
  assert.deepEqual(archivDatabase(7), archivDatabase(7));
});

test("archiv: typical wrong queries fail with concrete feedback", () => {
  const msg = (id: string, q: string) => {
    const r = sql(task(id), q);
    assert.equal(r.status, "error", `${id}: ${q}`);
    return r.message;
  };
  assert.match(
    msg("db-spalten", "SELECT name FROM tiere"),
    /1 Spalte.*2 Spalten/,
  );
  assert.match(
    msg("db-filter", "SELECT name, geburtsjahr FROM tiere"),
    /zu viel/,
  );
  assert.match(
    msg("db-filter", "SELECT name, geburtsjahr FROM tiere WHERE art = 'Nixe'"),
    /keine Zeilen/,
  );
  assert.match(
    msg(
      "db-filter",
      "SELECT geburtsjahr, name FROM tiere WHERE art = 'Pinguin'",
    ),
    /Spalte|zu viel/,
  );
  assert.match(
    msg(
      "db-sortieren",
      "SELECT name, art, gewicht FROM tiere ORDER BY gewicht LIMIT 3",
    ),
    /Zeile|Reihenfolge/,
  );
  assert.match(
    msg(
      "db-sortieren",
      "SELECT name, art, gewicht FROM tiere ORDER BY gewicht DESC LIMIT 5",
    ),
    /zu viel/,
  );
  assert.match(
    msg(
      "db-muster",
      "SELECT name, art, gewicht FROM tiere WHERE name LIKE 'P%'",
    ),
    /fehlen/,
  );
  assert.match(
    msg("db-zaehlen", "SELECT gehege_id, COUNT(*) FROM tiere"),
    /Zeile|Spalte/,
  );
  assert.match(
    msg("db-aggregate", "SELECT SUM(tagesration) FROM tiere"),
    /Spalte/,
  );
  assert.match(
    msg(
      "db-having",
      "SELECT gehege_id, COUNT(*) FROM tiere WHERE COUNT(*) >= 5 GROUP BY gehege_id",
    ),
    /HAVING/,
  );
  assert.match(msg("db-filter", "SELECT name FORM tiere"), /FROM/);
  assert.match(
    msg("db-filter", "SELECT geburtsjar FROM tiere"),
    /Meintest du „geburtsjahr“/,
  );
  assert.match(msg("db-filter", "DELETE FROM tiere"), /nur lesen/);
  assert.equal(
    sql(task("db-erste-abfrage"), "select   *  from TIERE ;").status,
    "success",
  );
  // Column names are free, values and order of columns count.
  assert.equal(
    sql(
      task("db-zaehlen"),
      "SELECT gehege_id, COUNT(*) AS wie_viele FROM tiere GROUP BY gehege_id",
    ).status,
    "success",
  );
  assert.equal(
    sql(task("db-spalten"), "SELECT art, name FROM tiere").status,
    "error",
  );
});

test("archiv: errors keep the failed query in the state, stats and vary work", () => {
  const t = task("db-erste-abfrage");
  const run = runProgram(t, fromCode("SELECT * FROM tier", "sql", t));
  assert.equal(run.status, "error");
  const ok = runProgram(t, t.solution);
  const state = ok.universe as any;
  assert.equal(state.result.rows.length, state.database.tables[0].rows.length);
  assert.equal(state.stages[0].clause, "FROM");
  assert.ok(state.target);
  // Feste Welt: alle Kinder sehen dieselbe Datenbank, nur die versteckten Testrunden wechseln.
  const a = instantiateWorld(t, 1).universeSetup as any;
  const b = instantiateWorld(t, 2).universeSetup as any;
  assert.equal(a.seed, b.seed);
  assert.equal(t.variableWorld, undefined);
  const graded = gradedRound(t, 1).cases!;
  const hidden = graded.slice(1).map((c) => (c.universeSetup as any).seed);
  assert.equal(hidden.length, 2);
  assert.ok(hidden.every((seed) => seed !== a.seed));
  assert.notEqual(hidden[0], hidden[1]);
  assert.equal((graded[0].universeSetup as any).seed, a.seed);
  const again = gradedRound(t, 1).cases!;
  assert.deepEqual(
    again.map((c) => c.universeSetup),
    graded.map((c) => c.universeSetup),
  );
});

const refOf = (id: string) =>
  (task(id).cases![0].universeSetup as any).reference as string;

test("archiv: swapped columns get their own message, hints follow the reference", () => {
  const swapped = sql(task("db-spalten"), "SELECT art, name FROM tiere");
  assert.equal(swapped.status, "error");
  assert.match(
    swapped.message,
    /Spalten stehen in anderer Reihenfolge: Gefragt ist zuerst name, dann art/,
  );
  // No WHERE in the reference: no hint to a condition
  const missing = sql(
    task("db-spalten"),
    "SELECT name, art FROM tiere LIMIT 2",
  );
  assert.equal(missing.status, "error");
  assert.doesNotMatch(missing.message, /Bedingung/);
  assert.match(missing.message, /SELECT/);
  const sorted = sql(
    task("db-sortieren"),
    "SELECT name, art, gewicht FROM tiere ORDER BY gewicht DESC LIMIT 5",
  );
  assert.doesNotMatch(sorted.message, /Bedingung/);
  assert.match(sorted.message, /LIMIT/);
  assert.match(
    sql(task("db-filter"), "SELECT name, geburtsjahr FROM tiere").message,
    /Bedingung hinter WHERE/,
  );
  // Ordered swapped columns are caught too
  assert.match(
    sql(
      task("db-sortieren"),
      "SELECT art, name, gewicht FROM tiere ORDER BY gewicht DESC LIMIT 3",
    ).message,
    /anderer Reihenfolge: Gefragt ist zuerst name, dann art, dann gewicht/,
  );
});

test("archiv: data separates wrong patterns and > from >=", () => {
  for (let seed = 0; seed < 60; seed++) {
    const db = archivDatabase(seed);
    const q = (text: string) => runSql(db, text).rows.length;
    assert.ok(
      q("SELECT * FROM tiere WHERE name LIKE '%P%'") >
        q("SELECT * FROM tiere WHERE name LIKE 'P%'"),
      `P ${seed}`,
    );
    assert.ok(
      q("SELECT * FROM tiere WHERE name LIKE '%p%'") >
        q("SELECT * FROM tiere WHERE name LIKE 'P%'"),
    );
    const edge = q(
      "SELECT * FROM tiere WHERE geburtsjahr >= 2020 AND tagesration = 600 AND art <> 'Uhu' AND art <> 'Pinguin'",
    );
    assert.equal(edge, 1, `600 g ${seed}`);
    const ref = refOf("db-und-oder");
    const strict = ref.replace("tagesration > 600", "tagesration >= 600");
    assert.notEqual(
      runSql(db, ref).rows.length,
      runSql(db, strict).rows.length,
      `>= ${seed}`,
    );
    assert.equal(
      new Set(runSql(db, "SELECT tagesration FROM tiere").rows.map((r) => r[0]))
        .size,
      db.tables[1].rows.length,
    );
  }
  // Mistakes on the pattern task are caught on the reference round
  assert.equal(
    sql(
      task("db-muster"),
      "SELECT name, art, gewicht FROM tiere WHERE name LIKE '%P%' OR gewicht IS NULL",
    ).status,
    "error",
  );
});

test("archiv: db-und-oder rejects missing parentheses and >= on every round", () => {
  const t = task("db-und-oder");
  const sloppy =
    "SELECT name, art, tagesration FROM tiere WHERE geburtsjahr >= 2020 AND NOT art = 'Pinguin' AND tagesration >= 600 OR art = 'Uhu'";
  assert.equal(sql(t, sloppy).status, "error");
  const ge =
    "SELECT name, art, tagesration FROM tiere WHERE geburtsjahr >= 2020 AND (tagesration >= 600 OR art = 'Uhu') AND NOT art = 'Pinguin'";
  assert.equal(sql(t, ge).status, "error");
});

test("archiv: aliases are free and EXISTS gets a helpful message", () => {
  assert.equal(
    sql(
      task("db-having"),
      "SELECT gehege_id, COUNT(*) AS voll FROM tiere GROUP BY gehege_id HAVING COUNT(*) >= 5",
    ).status,
    "success",
  );
  const r = sql(
    task("db-detektiv"),
    "SELECT name FROM tiere WHERE EXISTS (SELECT 1 FROM dienste)",
  );
  assert.equal(r.status, "error");
  assert.match(
    r.message,
    /Unterabfragen gibt es hier noch nicht\. Nutze LEFT JOIN … IS NULL/,
  );
  assert.doesNotMatch(r.message, /kenne ich nicht/);
  assert.match(
    sql(
      task("db-detektiv"),
      "SELECT name FROM tiere WHERE NOT EXISTS (SELECT 1 FROM dienste)",
    ).message,
    /LEFT JOIN … IS NULL/,
  );
});

test("archiv: the key task needs no join and comes before the join task", () => {
  const ids = archivTasks.map((t) => t.id);
  assert.ok(ids.indexOf("db-schluessel") < ids.indexOf("db-verbund"));
  assert.ok(ids.indexOf("db-sortieren") < ids.indexOf("db-und-oder"));
  assert.doesNotMatch(refOf("db-schluessel"), /JOIN/i);
  assert.match(task("db-verbund").tips![0], /dienste\.pfleger_id/);
  const first = archivTasks
    .filter((t) => t.chapterId === "welt-archiv" && t.role === "core")
    .map((t) => t.id);
  assert.deepEqual(first.slice(0, 3), [
    "db-erste-abfrage",
    "db-spalten",
    "db-filter",
  ]);
});

test("archiv: stats labels are short, comprehension options have similar length", () => {
  const t = task("db-erste-abfrage");
  const state = (runProgram(t, t.solution) as any).universe;
  for (const s of archiv.stats!(state, t.cases![0].universeSetup as any))
    assert.ok(s.label.length <= 12, s.label);
  for (const t2 of archivTasks) assertSimilarLengths(t2);
});

test("archiv: die ersten Aufgaben spielen auf einer kleinen Tabelle, jede Runde mit eigenen Daten", () => {
  for (const id of ["db-erste-abfrage", "db-spalten", "db-filter"]) {
    const t = task(id);
    const rounds = [t.universeSetup, ...t.cases!.map((c) => c.universeSetup)];
    const names = new Set<string>();
    for (const setup of rounds) {
      const state = archiv.create(setup as any) as any;
      assert.deepEqual(
        state.database.tables.map((x: any) => x.name),
        ["tiere"],
      );
      const table = state.database.tables[0];
      assert.deepEqual(table.columns, ["id", "name", "art", "geburtsjahr"]);
      assert.equal(table.rows.length, 8);
      assert.deepEqual(
        table.rows.map((r: any[]) => r[0]),
        [1, 2, 3, 4, 5, 6, 7, 8],
      );
      assert.equal(table.rows.filter((r: any[]) => r[2] === "Pinguin").length, 2);
      assert.deepEqual(state.focus, ["tiere"]);
      names.add(table.rows.map((r: any[]) => r[1]).join());
    }
    // Hartkodierte Namen scheitern in den versteckten Runden.
    assert.ok(names.size > 1);
  }
});

test("archiv: die Ansicht erfährt die Tabellen der Aufgabe aus der Musterabfrage", () => {
  const focus = (id: string) =>
    (archiv.create(task(id).universeSetup as any) as any).focus;
  assert.deepEqual(focus("db-distinct"), ["fuetterungen"]);
  assert.deepEqual(focus("db-verbund"), ["pfleger", "dienste"]);
  assert.deepEqual(focus("db-links"), ["tiere", "patenschaften"]);
});
