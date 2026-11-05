import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";
import { fromCode } from "../../src/course/code.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import { archivTasks } from "../../src/course/universes/archivTasks.ts";
import { archivDatabase } from "../../src/course/universes/archivData.ts";
import { archiv } from "../../src/course/universes/archiv.ts";
import { automatTasks, automatReferences as R } from "../../src/course/universes/automatTasks.ts";
import { runSql } from "../../src/course/sql/index.ts";

/** Kritikrunde 3: Messungen, die fest in die Tests gehören. */

const seeds = (n: number) => Array.from({ length: n }, (_, i) => (i * 2654435761 + 12345) >>> 0);
const archivTask = (id: string) => archivTasks.find((t) => t.id === id)!;
const automatTask = (id: string) => automatTasks.find((t) => t.id === id)!;

/** How many of `n` graded rounds the program passes (the server grades the visible world plus hidden ones). */
function passes(t: Task, source: (round: Task) => string, language: "sql" | "automaton" | "python", n: number): number {
  let pass = 0;
  for (const seed of seeds(n)) {
    const round = gradedRound(t, seed);
    if (evaluateProgram(round, fromCode(source(round), language, round)).status === "success") pass++;
  }
  return pass;
}
const fixed = (text: string) => () => text;
const list = (values: unknown[]) => values.map((v) => (typeof v === "number" ? v : `'${String(v).replace(/'/g, "''")}'`)).join(", ");

test("runde 3 archiv: fest verdrahtete Antworten scheitern über 60 Runden", () => {
  // Pro Aufgabe: eine Abfrage, die die sichtbare Welt trifft, aber nur ihre Zeilen kennt.
  const hardcode: Record<string, (rows: unknown[][]) => string> = {
    "db-filter": (rows) => `SELECT name, geburtsjahr FROM tiere WHERE name IN (${list(rows.map((r) => r[0]))})`,
    "db-muster": (rows) => `SELECT name, art, gewicht FROM tiere WHERE name IN (${list(rows.map((r) => r[0]))})`,
    "db-sortieren": (rows) =>
      `SELECT name, art, gewicht FROM tiere WHERE name IN (${list(rows.map((r) => r[0]))}) ORDER BY gewicht DESC`,
    "db-having": (rows) =>
      `SELECT gehege_id, COUNT(*) AS anzahl FROM tiere WHERE gehege_id IN (${list(rows.map((r) => r[0]))}) GROUP BY gehege_id`,
    "db-anomalie": (rows) =>
      `SELECT pate, COUNT(DISTINCT adresse) AS adressen FROM patenschaften WHERE pate IN (${list(rows.map((r) => r[0]))}) GROUP BY pate`,
    "db-detektiv": (rows) =>
      `SELECT p.name AS pfleger, t.name AS tier, f.datum, f.futter FROM fuetterungen AS f JOIN tiere AS t ON f.tier_id = t.id JOIN pfleger AS p ON f.pfleger_id = p.id WHERE p.name = '${rows[0][0]}' AND t.name = '${rows[0][1]}' AND f.datum = '${rows[0][2]}' AND f.futter = '${rows[0][3]}'`,
  };
  for (const [id, build] of Object.entries(hardcode)) {
    const t = archivTask(id);
    assert.equal(t.requirements?.extraRounds, 2, id);
    assert.ok(t.cases!.every((c) => (c.universeSetup as { random?: boolean }).random), `${id}: alle Runden zufällig`);
    let visibleOnly = 0;
    let graded = 0;
    for (const seed of seeds(60)) {
      const round = instantiateWorld(t, seed);
      const setup = round.universeSetup as { seed: number; reference: string };
      const query = build(runSql(archivDatabase(setup.seed), setup.reference).rows);
      // Die sichtbare Welt allein ließe sich so lösen ...
      const single = { ...round, cases: undefined };
      if (evaluateProgram(single, fromCode(query, "sql", single)).status === "success") visibleOnly++;
      // ... die bewertete Runde mit versteckten Zufallswelten nicht.
      const full = gradedRound(t, seed);
      if (evaluateProgram(full, fromCode(query, "sql", full)).status === "success") graded++;
    }
    assert.equal(visibleOnly, 60, `${id}: Verdrahtung trifft die sichtbare Welt`);
    // Bei den Aufgaben mit wenigen möglichen Antworten (6 Gehege, 6 Paten) kann Raten treffen.
    const limit = id === "db-having" || id === "db-anomalie" ? 8 : 0;
    assert.ok(graded <= limit, `${id}: ${graded}/60 verdrahtete Antworten bestehen`);
  }
});

test("runde 3 archiv: die SQL-Mutanten aus M4 scheitern, richtige Varianten bestehen", () => {
  const und = (cond: string) => `SELECT name, art, tagesration FROM tiere WHERE ${cond}`;
  const good = "geburtsjahr >= 2020 AND (tagesration > 600 OR art = 'Uhu') AND art <> 'Pinguin'";
  const must = (id: string, sql: string, expected: number, label: string) =>
    assert.equal(passes(archivTask(id), fixed(sql), "sql", 60), expected, `${id} ${label}`);
  must("db-und-oder", und(good), 60, "richtig");
  must("db-und-oder", und("geburtsjahr > 2020 AND (tagesration > 600 OR art = 'Uhu') AND art <> 'Pinguin'"), 0, "> 2020");
  must("db-und-oder", und("geburtsjahr >= 2020 AND (tagesration >= 600 OR art = 'Uhu') AND art <> 'Pinguin'"), 0, ">= 600");
  must("db-und-oder", und("geburtsjahr >= 2020 AND (tagesration > 600 OR art = 'Uhu') AND art = 'Uhu'"), 0, "AND art = Uhu");
  must("db-und-oder", und("geburtsjahr >= 2020 AND tagesration > 600 OR art = 'Uhu' AND art <> 'Pinguin'"), 0, "ohne Klammern");
  must("db-und-oder", und("geburtsjahr >= 2020 AND (tagesration > 600 OR art = 'Uhu')"), 0, "ohne NOT");
  const having = (cmp: string) => `SELECT gehege_id, COUNT(*) AS anzahl FROM tiere GROUP BY gehege_id HAVING COUNT(*) ${cmp}`;
  must("db-having", having(">= 5"), 60, "richtig");
  must("db-having", having("> 4"), 60, "> 4 ist gleichwertig");
  must("db-having", having("> 5"), 0, "> 5");
  const agg = (avg: string) => `SELECT SUM(tagesration), ${avg}, MIN(tagesration), MAX(tagesration) FROM tiere`;
  must("db-aggregate", agg("AVG(tagesration)"), 60, "AVG");
  must("db-aggregate", agg("SUM(tagesration) / COUNT(*)"), 0, "Ganzzahldivision");
  must("db-aggregate", agg("SUM(tagesration) * 1.0 / COUNT(*)"), 60, "Division als Kommazahl");
  // Ein Gehege mit zwei Arten: GROUP BY art zählt nicht dasselbe wie GROUP BY gehege_id.
  must("db-zaehlen", "SELECT gehege_id, COUNT(*) FROM tiere GROUP BY art", 0, "GROUP BY art");
  assert.ok(
    passes(archivTask("db-having"), fixed("SELECT gehege_id, COUNT(*) FROM tiere GROUP BY art HAVING COUNT(*) >= 5"), "sql", 60) <= 3,
    "GROUP BY art + HAVING",
  );
});

test("runde 3 archiv: Datumsmuster mit Bindestrich und der Komma-Verbund über drei Tabellen", () => {
  const t = archivTask("db-verbund-drei");
  const head = "SELECT f.datum, t.name, p.name, f.futter FROM fuetterungen f";
  const joins = "JOIN tiere t ON f.tier_id = t.id JOIN pfleger p ON f.pfleger_id = p.id";
  assert.equal(passes(t, fixed(`${head} ${joins} WHERE f.datum LIKE '2025-05-14'`), "sql", 60), 60);
  assert.equal(passes(t, fixed(`${head} ${joins} WHERE f.datum LIKE '%-14'`), "sql", 60), 60);
  // Bisher in etwa der Hälfte der Runden abgelehnt (mehr als 5000 Zwischenzeilen).
  const comma = `${head}, tiere t, pfleger p WHERE f.tier_id = t.id AND f.pfleger_id = p.id AND f.datum = '2025-05-14'`;
  assert.equal(passes(t, fixed(comma), "sql", 60), 60);
  // Eine Abfrage mit Sonderzeichen stürzt nicht ab, sondern bekommt eine Meldung.
  const round = instantiateWorld(t, 1);
  const bad = evaluateProgram(round, fromCode("SELECT * FROM tiere WHERE name LIKE 'a-b\\'", "sql", round));
  assert.equal(bad.status, "error");
  assert.doesNotMatch(bad.message, /Invalid regular expression/);
});

test("runde 3 archiv: große Zwischentabellen werden für die Ansicht gekürzt", () => {
  const db = archivDatabase(7);
  const all = runSql(db, "SELECT * FROM fuetterungen, tiere, pfleger");
  const full = db.tables.find((x) => x.name === "fuetterungen")!.rows.length * db.tables.find((x) => x.name === "tiere")!.rows.length * db.tables.find((x) => x.name === "pfleger")!.rows.length;
  assert.equal(all.rows.length, full);
  const join = all.stages.filter((s) => s.clause === "JOIN" && s.total !== undefined).pop();
  assert.ok(join, "Zwischenstufe gekürzt");
  assert.equal(join.rows.length, 500);
  assert.equal(join.origins.length, 500);
  assert.equal(join.total, full);
  assert.match(join.description, /ersten 500 Zeilen/);
  // Kleine Stufen bleiben vollständig.
  const small = runSql(db, "SELECT * FROM tiere");
  assert.ok(small.stages.every((s) => s.total === undefined));
  // Eine fehlende Verbindungsbedingung bei sehr großen Verbünden wird benannt.
  assert.throws(() => runSql(db, "SELECT * FROM fuetterungen, fuetterungen f2, fuetterungen f3"), /Verbindungsbedingung/);
});

test("runde 3 archiv: Meldungen zu ORDER BY, Klammern und fehlenden Kommas", () => {
  const sortieren = evaluateProgram(
    instantiateWorld(archivTask("db-sortieren"), 3),
    fromCode("SELECT name, art, gewicht FROM tiere ORDER BY gewicht ASC LIMIT 3", "sql", archivTask("db-sortieren")),
  );
  assert.equal(sortieren.status, "error");
  assert.match(sortieren.message, /Prüfe ORDER BY: richtige Spalte, aufsteigend \(ASC\) oder absteigend \(DESC\)\?/);
  assert.doesNotMatch(sortieren.message, /Prüfe LIMIT\./);
  const klammern = evaluateProgram(
    instantiateWorld(archivTask("db-und-oder"), 3),
    fromCode("SELECT name, art, tagesration FROM tiere WHERE geburtsjahr >= 2020 AND tagesration > 600 OR art = 'Uhu' AND art <> 'Pinguin'", "sql", archivTask("db-und-oder")),
  );
  assert.equal(klammern.status, "error");
  assert.match(klammern.message, /Vergleichszeichen \(> oder >=\), AND\/OR und Klammern/);
  const comma = evaluateProgram(
    instantiateWorld(archivTask("db-filter"), 3),
    fromCode("SELECT name geburtsjahr FROM tiere WHERE art = 'Pinguin'", "sql", archivTask("db-filter")),
  );
  assert.equal(comma.status, "error");
  assert.match(comma.message, /„geburtsjahr“ steht ohne Komma hinter „name“ und würde als neuer Name von „name“ gelesen\. Fehlt ein Komma\?/);
  // Ein Alias, der keine Spalte ist, bleibt erlaubt.
  assert.equal(runSql(archivDatabase(1), "SELECT name tier FROM tiere").columns[0], "tier");
  // Fremde Fehler aus dem Interpreter werden zur Meldung, nicht zum Absturz.
  const state = archiv.create({ seed: 1, reference: "SELECT * FROM tiere" });
  assert.throws(() => archiv.run(state, "runQuery", [42], { seed: 1, reference: "SELECT 1" }), /Text/);
});

test("runde 3 archiv: die Datensatz-Garantien aus M4 und K2 gelten über 300 Seeds", () => {
  for (let i = 0; i < 300; i++) {
    const db = archivDatabase(i * 104729 + 3);
    const q = (sql: string) => runSql(db, sql).rows;
    const avg = q("SELECT AVG(tagesration) FROM tiere")[0][0] as number;
    assert.ok(!Number.isInteger(avg), `AVG ganzzahlig, Seed ${i}`);
    assert.ok(q("SELECT 1 FROM tiere GROUP BY gehege_id HAVING COUNT(*) = 5").length > 0, `kein Gehege mit 5, Seed ${i}`);
    assert.ok(q("SELECT 1 FROM tiere GROUP BY gehege_id HAVING COUNT(*) <= 4").length > 0, `kein Gehege mit höchstens 4, Seed ${i}`);
    const ref = q("SELECT name, art, tagesration, geburtsjahr FROM tiere WHERE geburtsjahr >= 2020 AND (tagesration > 600 OR art = 'Uhu') AND NOT art = 'Pinguin'");
    assert.ok(ref.some((r) => r[1] !== "Uhu"), `nur Uhus im Ergebnis, Seed ${i}`);
    assert.ok(ref.some((r) => r[1] === "Uhu"), `kein Uhu im Ergebnis, Seed ${i}`);
    assert.ok(ref.some((r) => r[3] === 2020), `kein Jahrgang 2020, Seed ${i}`);
    assert.ok(q("SELECT 1 FROM tiere WHERE geburtsjahr >= 2020 AND tagesration > 600 AND art = 'Pinguin'").length > 0, `Pinguin, Seed ${i}`);
    assert.ok(q("SELECT 1 FROM tiere WHERE geburtsjahr < 2020 AND art = 'Uhu'").length > 0, `alter Uhu, Seed ${i}`);
    assert.ok(q("SELECT 1 FROM tiere GROUP BY gehege_id HAVING COUNT(DISTINCT art) > 1").length > 0, `Gast, Seed ${i}`);
    assert.equal(q("SELECT 1 FROM tiere WHERE tagesration = 600").length, 1, `600 g, Seed ${i}`);
    assert.equal(new Set(q("SELECT tagesration FROM tiere").map((r) => r[0])).size, db.tables[1].rows.length);
  }
});

test("runde 3 automat: Programmfehler und feste Urteile bestehen nicht (M5)", () => {
  const t = automatTask("auto-als-programm");
  assert.equal(t.requirements?.extraRounds, 6);
  for (const c of t.cases!) {
    const r = (c.universeSetup as { random?: { count: number; minLength?: number; maxLength: number } }).random;
    assert.deepEqual(r, { count: 8, minLength: 5, maxLength: 10 });
  }
  const loop = (body: string) => `zustand = 0\nwhile has_symbol():\n${body}    next_symbol()\n`;
  // Falsch: nach jedem a wird der Zustand zurückgesetzt, auch nach einem schon gesehenen „bb“.
  const resets = loop(
    [
      '    if symbol() == "a":',
      "        zustand = 0",
      "    else:",
      "        if zustand == 0:",
      "            zustand = 1",
      "        else:",
      "            zustand = 2",
      "",
    ].join("\n"),
  ) + "if zustand == 2:\n    reject()\nelse:\n    accept()\n";
  const run = (source: string, n = 60) => passes(t, fixed(source), "python", n);
  assert.ok(run(resets) <= 3, `Zustand nach a zurücksetzen besteht noch: ${run(resets)}/60`);
  assert.ok(run(`${loop("")}accept()\n`) <= 1, "immer akzeptieren");
  assert.ok(run(`${loop("")}reject()\n`) <= 1, "immer ablehnen");
});

test("runde 3 automat: ein Zähler in Zuständen ohne Keller besteht die tiefen Wörter nicht (S8)", () => {
  const S = (id: string, accepting = false) => ({ id, name: id, x: 1, y: 1, ...(accepting ? { accepting: true } : {}) });
  const edges: [string, string, string][] = [
    ["c0", "(", "c1"], ["c1", "(", "c2"], ["c2", "(", "c3"], ["c3", "(", "c4"],
    ["c1", ")", "c0"], ["c2", ")", "c1"], ["c3", ")", "c2"], ["c4", ")", "c3"],
  ];
  const cheat = {
    kind: "keller",
    start: "c0",
    states: [S("c0", true), S("c1"), S("c2"), S("c3"), S("c4")],
    transitions: edges.map(([from, read, to]) => ({ from, read, to, pop: "", push: "" })),
  };
  const t = automatTask("keller-klammern");
  assert.equal(passes(t, fixed(JSON.stringify(cheat)), "automaton", 40), 0, "Zähler bis 4 besteht");
  assert.equal(passes(t, fixed(JSON.stringify(R.klammern)), "automaton", 40), 40, "Referenz besteht");
  const deep: [string, object][] = [
    ["keller-anbn", R.anbn],
    ["keller-klammern2", R.klammern2],
    ["gram-kontextfrei", R.ausdruck],
  ];
  for (const [id, def] of deep) {
    for (const c of automatTask(id).cases!) {
      const words = (c.universeSetup as { words: string[] }).words;
      assert.ok(words.some((w) => w.length >= 11), `${id}: ein langes Wort in jeder Runde`);
    }
    assert.equal(passes(automatTask(id), fixed(JSON.stringify(def)), "automaton", 20), 20, id);
  }
});

test("runde 3 automat: ein vollständiger DEA mit Fehlzustand und ein Fünf-Zustände-Automat bestehen (M6, S7)", () => {
  const S = (id: string, accepting = false) => ({ id, name: id, x: 1, y: 1, ...(accepting ? { accepting: true } : {}) });
  const dea = (states: ReturnType<typeof S>[], start: string, edges: [string, string, string][]) => ({
    kind: "dea", start, states, transitions: edges.map(([from, read, to]) => ({ from, read, to })),
  });
  const total = dea(
    [S("S", true), S("T"), S("U"), S("F")],
    "S",
    [["S", "a", "S"], ["S", "b", "T"], ["T", "a", "U"], ["T", "b", "F"], ["U", "a", "S"], ["U", "b", "F"], ["F", "a", "F"], ["F", "b", "F"]],
  );
  assert.equal(automatTask("gram-regulaer").universeSetup && (automatTask("gram-regulaer").universeSetup as { maxStates?: number }).maxStates, undefined);
  assert.equal(passes(automatTask("gram-regulaer"), fixed(JSON.stringify(total)), "automaton", 40), 40);
  const five = dea(
    [S("m2"), S("m1"), S("n", true), S("p1"), S("p2")],
    "n",
    [["n", "a", "p1"], ["n", "b", "m1"], ["p1", "a", "p2"], ["p1", "b", "n"], ["m1", "a", "n"], ["m1", "b", "m2"], ["p2", "b", "p1"], ["m2", "a", "m1"]],
  );
  assert.equal(passes(automatTask("auto-grenze"), fixed(JSON.stringify(five)), "automaton", 40), 40);
});

test("runde 3: die richtige Option ist je Welt höchstens in 40 % der Fragen die längste (K4)", () => {
  for (const tasks of [archivTasks, automatTasks]) {
    const longest = tasks.filter((t) => {
      const lengths = t.check!.options.map((o) => o.label.length);
      return lengths[Number(t.check!.correct)] === Math.max(...lengths);
    }).length;
    assert.ok(longest <= 0.4 * tasks.length, `${tasks[0].id}: ${longest} von ${tasks.length}`);
  }
});
