import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";
import { fromCode } from "../../src/course/code.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { archivTasks } from "../../src/course/universes/archivTasks.ts";
import { archivDatabase } from "../../src/course/universes/archivData.ts";
import {
  automatTasks,
  automatReferences as R,
} from "../../src/course/universes/automatTasks.ts";
import { runSql } from "../../src/course/sql/index.ts";
import { SqlError } from "../../src/course/sql/types.ts";

/** Kritikrunde 4 (Archiv und Automat): Messungen, die fest in die Tests gehören. */

const seeds = (n: number) =>
  Array.from({ length: n }, (_, i) => (i * 2654435761 + 12345) >>> 0);
const archivTask = (id: string) => archivTasks.find((t) => t.id === id)!;
const automatTask = (id: string) => automatTasks.find((t) => t.id === id)!;

function passes(
  t: Task,
  source: string,
  language: "sql" | "automaton",
  n: number,
): number {
  let pass = 0;
  for (const seed of seeds(n)) {
    const round = gradedRound(t, seed);
    if (
      evaluateProgram(round, fromCode(source, language, round)).status ===
      "success"
    )
      pass++;
  }
  return pass;
}
const sqlMessage = (id: string, sql: string) => {
  const t = archivTask(id);
  const r = evaluateProgram(instantiateWorld(t, 3), fromCode(sql, "sql", t));
  assert.equal(r.status, "error", sql);
  return r.message;
};

test("runde 4 datensatz: je ein Gehege mit 4, 5 und mindestens 6 Tieren", () => {
  for (const seed of seeds(400)) {
    const db = archivDatabase(seed);
    const counts = new Map<number, number>();
    for (const row of db.tables.find((t) => t.name === "tiere")!.rows)
      counts.set(row[3] as number, (counts.get(row[3] as number) ?? 0) + 1);
    const sizes = [...counts.values()];
    assert.ok(sizes.includes(4), `seed ${seed}: kein Gehege mit 4`);
    assert.ok(sizes.includes(5), `seed ${seed}: kein Gehege mit 5`);
    assert.ok(
      sizes.some((c) => c >= 6),
      `seed ${seed}: kein Gehege mit 6+`,
    );
    assert.ok(sizes.length >= 4 && sizes.length <= 6);
    const arten = new Set(
      db.tables.find((t) => t.name === "gehege")!.rows.map((r) => r[1]),
    );
    assert.ok(arten.has("Pelikanteich") && arten.has("Pinguinfelsen"));
  }
});

test("runde 4 db-having: = 5 und BETWEEN 5 AND 6 bestehen kaum, >= 4 nie", () => {
  const having = (cmp: string) =>
    `SELECT gehege_id, COUNT(*) AS anzahl FROM tiere GROUP BY gehege_id HAVING COUNT(*) ${cmp}`;
  const t = archivTask("db-having");
  assert.equal(passes(t, having(">= 5"), "sql", 60), 60);
  assert.equal(passes(t, having("= 5"), "sql", 60), 0);
  assert.equal(passes(t, having(">= 4"), "sql", 60), 0);
  assert.ok(passes(t, having("BETWEEN 5 AND 6"), "sql", 60) <= 12);
});

test("runde 4 db-filter: LIKE 'P%' liefert immer zu viele Zeilen", () => {
  const t = archivTask("db-filter");
  const q = (cond: string) =>
    `SELECT name, geburtsjahr FROM tiere WHERE ${cond}`;
  assert.equal(passes(t, q("art = 'Pinguin'"), "sql", 60), 60);
  assert.equal(passes(t, q("art LIKE 'P%'"), "sql", 60), 0);
  assert.equal(passes(t, q("art LIKE 'Pi%'"), "sql", 60), 60);
});

test("runde 4 archiv: Hinweise nennen ON bei Verbünden und neutral die Vergleiche bei db-und-oder", () => {
  const verbund = sqlMessage(
    "db-verbund-drei",
    "SELECT f.datum, t.name AS tier, p.name AS pfleger, f.futter FROM fuetterungen AS f JOIN tiere AS t ON f.tier_id = t.id JOIN pfleger AS p ON f.id = p.id WHERE f.datum = '2025-05-14'",
  );
  assert.match(verbund, /Prüfe die ON-Bedingungen der Verbunde/);
  const detektiv = sqlMessage(
    "db-detektiv",
    "SELECT p.name AS pfleger, t.name AS tier, f.datum, f.futter FROM fuetterungen AS f JOIN tiere AS t ON f.tier_id = t.id JOIN pfleger AS p ON f.pfleger_id = p.id LEFT JOIN dienste AS d ON d.gehege_id = t.gehege_id WHERE d.id IS NULL",
  );
  assert.match(detektiv, /ON-Bedingungen/);
  const vergleich = sqlMessage(
    "db-und-oder",
    "SELECT name, art, tagesration FROM tiere WHERE geburtsjahr >= 2020 AND (tagesration >= 600 OR art = 'Uhu') AND NOT art = 'Pinguin'",
  );
  assert.match(vergleich, /Vergleichszeichen \(> oder >=\)/);
});

test("runde 4 sql-meldungen: SELECT WHERE, OFFSET ohne LIMIT, ORDER BY 0", () => {
  const db = archivDatabase(1);
  const message = (sql: string) => {
    try {
      runSql(db, sql);
    } catch (e) {
      assert.ok(e instanceof SqlError);
      return e.message;
    }
    assert.fail(sql);
  };
  assert.doesNotMatch(message("SELECT WHERE FROM tiere"), /Komma/);
  assert.match(message("SELECT WHERE FROM tiere"), /Hinter SELECT fehlt/);
  assert.match(
    message("SELECT name FROM tiere ORDER BY id OFFSET 2"),
    /OFFSET steht nur hinter LIMIT/,
  );
  assert.match(message("SELECT name FROM tiere ORDER BY 0"), /zählen ab 1/);
  assert.match(message("SELECT name FROM tiere ORDER BY 3"), /passt nicht/);
  assert.equal(
    runSql(db, "SELECT name FROM tiere ORDER BY id LIMIT 2 OFFSET 1").rows
      .length,
    2,
  );
});

test("runde 4 db-zaehlen und db-muster: fachlich saubere Texte", () => {
  const zaehlen = archivTask("db-zaehlen").check!;
  const right = zaehlen.options.find((o) => o.id === zaehlen.correct)!.label;
  assert.match(right, /beliebiger Wert/);
  assert.ok(
    !zaehlen.options.some((o) => /Fehlermeldung/.test(o.label)),
    "keine Fehlermeldung als Distraktor",
  );
  assert.match(zaehlen.explanation, /ganze Tabelle .* einzige Gruppe/);
  assert.match(
    archivTask("db-muster").check!.explanation,
    /unterscheidet LIKE nicht zwischen P und p/,
  );
});

test("runde 4 auto-grenze: die Musterlösung hat fünf Zustände und besteht 60/60", () => {
  const t = automatTask("auto-grenze");
  assert.equal(R.gleichAbBis4.states.length, 5);
  assert.equal(passes(t, JSON.stringify(R.gleichAbBis4), "automaton", 60), 60);
  assert.doesNotMatch(t.description, /viele Zustände/);
});

test("runde 4 gram-kontextfrei und auto-analyse: Erklärung und Frage passen", () => {
  const k = automatTask("gram-kontextfrei").check!;
  assert.match(k.explanation, /„\(“ ist mit dem Lesen schon erzeugt/);
  assert.match(k.misconception, /rechte Seite der Regel kommt auf den Keller/);
  assert.match(
    automatTask("auto-analyse").check!.prompt,
    /Im Sechser-Automaten/,
  );
});

test("runde 4: die richtige Antwort ist nicht sichtbar länger als die Distraktoren", () => {
  for (const t of [...archivTasks, ...automatTasks]) {
    const c = t.check!;
    const length = (id: string) =>
      c.options.find((o) => o.id === id)!.label.length;
    const wrong = c.options
      .filter((o) => o.id !== c.correct)
      .map((o) => o.label.length);
    assert.ok(
      length(c.correct) / Math.max(...wrong) <= 1.15,
      `${t.id}: ${length(c.correct)} gegen ${wrong.join("/")}`,
    );
  }
});
