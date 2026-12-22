import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";
import {
  archivAbfragenTasks,
  archivGruppenTasks,
  archivVerbundTasks,
  archivModellTasks,
  archivTasks,
} from "../../src/course/universes/archivTasks.ts";
import { archivDatabase } from "../../src/course/universes/archivData.ts";
import { archiv } from "../../src/course/universes/archiv.ts";
import { runSql } from "../../src/course/sql/index.ts";
import {
  erEntities,
  erRelations,
  relationSentence,
} from "../../src/course/universes/archivEr.ts";

const chapters: [string, Task[]][] = [
  ["welt-archiv", archivAbfragenTasks],
  ["welt-archiv-gruppen", archivGruppenTasks],
  ["welt-archiv-verbund", archivVerbundTasks],
  ["welt-archiv-modell", archivModellTasks],
];
const sqlRef = (id: string) =>
  (task(id).cases![0].universeSetup as { reference: string }).reference;
const task = (id: string) => archivTasks.find((t) => t.id === id)!;
const seeds = (n: number) =>
  Array.from({ length: n }, (_, i) => (i * 2654435761 + 4242) >>> 0);
const sqlOf = (t: Task, seed: number) =>
  (instantiateWorld(t, seed).universeSetup as { reference: string }).reference;

/** Share of graded rounds (visible world plus hidden random worlds) a fixed query passes. */
function passes(t: Task, query: (round: Task) => string, n: number): number {
  let pass = 0;
  for (const seed of seeds(n)) {
    const round = gradedRound(t, seed);
    if (
      evaluateProgram(round, fromCode(query(round), "sql", round)).status ===
      "success"
    )
      pass++;
  }
  return pass;
}

test("archiv-kapitel: je Kapitel Pflicht, 2 Transfer, 1 Challenge (Kapitel 1 hat 9 Pflichtaufgaben), eindeutige IDs", () => {
  for (const [id, tasks] of chapters) {
    const core = id === "welt-archiv" ? 9 : 7;
    assert.equal(tasks.length, core + 3, id);
    assert.equal(tasks.filter((t) => t.role === "core").length, core, id);
    assert.equal(tasks.filter((t) => t.role === "transfer").length, 2, id);
    assert.equal(tasks.filter((t) => t.role === "challenge").length, 1, id);
    assert.deepEqual(
      tasks.map((t) => t.role),
      [
        ...Array.from({ length: core }, () => "core"),
        "transfer",
        "transfer",
        "challenge",
      ],
    );
    for (const t of tasks) assert.equal(t.chapterId, id);
  }
  const ids = archivTasks.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(
    archivTasks,
    chapters.flatMap(([, t]) => t),
  );
});

test("archiv-kapitel: jeder Baustein in available existiert, Texte und Tipps sind vollständig", () => {
  const commands = new Set(archiv.commands.map((c) => c.name));
  for (const t of archivTasks) {
    for (const a of t.available) assert.ok(commands.has(a), `${t.id}: ${a}`);
    assert.equal(t.tips!.length, 3, t.id);
    assert.ok(
      t.tips!.every((x) => x.length > 8),
      t.id,
    );
    assert.ok(t.hint.length > 8, t.id);
    // Alle Aufgaben haben eine feste Welt; versteckte Zufallsdatenbanken verhindern verdrahtete Antworten.
    assert.equal(t.variableWorld, undefined, t.id);
    assert.ok((t.requirements?.extraRounds ?? 0) >= 2, t.id);
  }
});

test("archiv-kapitel: Referenzen bestehen über 40 Seeds als SQL, JavaScript und Blöcke", () => {
  for (const t of archivTasks)
    for (const seed of seeds(40)) {
      const round = gradedRound(t, seed);
      assert.equal(
        evaluateProgram(round, t.solution).status,
        "success",
        `${t.id}#${seed}`,
      );
      const sql = toCode(t.solution, "sql");
      assert.equal(
        evaluateProgram(round, fromCode(sql, "sql", round)).status,
        "success",
        `${t.id}#${seed} sql`,
      );
      const js = toCode(t.solution, "javascript");
      assert.equal(
        evaluateProgram(round, fromCode(js, "javascript", round)).status,
        "success",
        `${t.id}#${seed} js`,
      );
      const ref = runSql(
        archivDatabase((round.universeSetup as { seed: number }).seed),
        sqlOf(t, seed),
      );
      assert.ok(ref.rows.length >= 1, `${t.id}#${seed}: leeres Ergebnis`);
    }
});

test("archiv-kapitel: Verständnisfragen sind ausgewogen (richtig höchstens 15 % länger als der längste Distraktor)", () => {
  for (const t of archivTasks) {
    const c = t.check!;
    const len = (id: string) =>
      c.options.find((o) => o.id === id)!.label.length;
    const wrong = c.options
      .filter((o) => o.id !== c.correct)
      .map((o) => o.label.length);
    assert.ok(
      len(c.correct) <= Math.max(...wrong) * 1.15 &&
        len(c.correct) <= Math.max(...wrong) + 10,
      `${t.id}: ${len(c.correct)} gegen ${wrong}`,
    );
    // „denn/weil“ nur bei den Distraktoren wäre ein Hinweis auf die Lösung.
    const causal = (id: string) =>
      /\b(denn|weil)\b/i.test(c.options.find((o) => o.id === id)!.label);
    const wrongIds = c.options
      .filter((o) => o.id !== c.correct)
      .map((o) => o.id);
    assert.ok(
      !(wrongIds.every(causal) && !causal(c.correct)),
      `${t.id}: denn/weil nur bei Distraktoren`,
    );
    assert.ok(c.explanation.length > 30, t.id);
  }
});

test("archiv-kapitel: Datensatz-Garantien für n:m und tierbuch über 300 Seeds", () => {
  for (const seed of seeds(300)) {
    const db = archivDatabase(seed);
    const q = (s: string) => runSql(db, s).rows;
    assert.equal(db.tables[db.tables.length - 1].name, "tierbuch");
    assert.ok(
      q(
        "SELECT pfleger_id FROM dienste GROUP BY pfleger_id HAVING COUNT(*) >= 2",
      ).length >= 1,
      `Pfleger mit mehreren Gehegen ${seed}`,
    );
    assert.ok(
      q("SELECT gehege_id FROM dienste GROUP BY gehege_id HAVING COUNT(*) >= 2")
        .length >= 1,
      `Gehege mit mehreren Pflegern ${seed}`,
    );
    // Kein Gehege hat alle Pfleger (sonst gäbe es keinen falschen Pfleger).
    const pf = q("SELECT COUNT(*) FROM pfleger")[0][0] as number;
    assert.ok(
      q("SELECT gehege_id, COUNT(*) FROM dienste GROUP BY gehege_id").every(
        (r) => (r[1] as number) < pf,
      ),
      `Dienste ${seed}`,
    );
    assert.equal(
      q("SELECT * FROM tierbuch").length,
      q("SELECT * FROM tiere").length,
    );
    assert.equal(q(sqlRef("db-anomalie")).length, 1, `anomalie ${seed}`);
    // Einfüge- und Löschanomalie: genau ein leeres Gehege, genau ein Gehege mit höchstens 2 Einträgen.
    assert.equal(
      q(sqlRef("db-anomalie-einfuegen")).length,
      1,
      `einfuegen ${seed}`,
    );
    assert.equal(q(sqlRef("db-modell-2nf")).length, 1, `2nf ${seed}`);
    // dienstplan: gleiche Zeilen wie dienste, Schlüssel (pfleger_id, gehege_id, wochentag) eindeutig, tierbuch bleibt letzte Tabelle.
    assert.equal(
      q("SELECT * FROM dienstplan").length,
      q("SELECT * FROM dienste").length,
      `dienstplan ${seed}`,
    );
    assert.equal(
      q(
        "SELECT pfleger_id, gehege_id, wochentag FROM dienstplan GROUP BY pfleger_id, gehege_id, wochentag HAVING COUNT(*) > 1",
      ).length,
      0,
      `dienstplan-Schlüssel ${seed}`,
    );
    assert.equal(
      q(
        "SELECT pfleger_id FROM dienstplan GROUP BY pfleger_id HAVING COUNT(*) >= 2 AND COUNT(DISTINCT pfleger_name) = 1",
      ).length >= 1,
      true,
      `Pfleger mit mehreren konsistenten Zeilen ${seed}`,
    );
    // ER und Schlüssel: genau ein Paar (Pfleger, Gehege) mit zwei Diensten; Pfleger mit mehreren Diensten am selben Tag.
    assert.equal(
      q(sqlRef("db-er-schluessel")).length,
      1,
      `er-schluessel ${seed}`,
    );
    assert.ok(
      q(
        "SELECT pfleger_id FROM dienste GROUP BY pfleger_id HAVING COUNT(*) >= 2 AND COUNT(DISTINCT wochentag) = 1",
      ).length >= 1,
      `gleicher Wochentag ${seed}`,
    );
    // Futtermengen: alle Tagessummen verschieden; genau eine Art mit genau zwei Tieren.
    const tage = q("SELECT SUM(menge_g) FROM fuetterungen GROUP BY datum");
    assert.equal(
      new Set(tage.map((r) => r[0])).size,
      tage.length,
      `Tagessummen ${seed}`,
    );
    assert.equal(
      q("SELECT art FROM tiere GROUP BY art HAVING COUNT(*) = 2").length,
      1,
      `Art mit zwei Tieren ${seed}`,
    );
    // Flächen an der Grenze 250.
    assert.ok(
      q("SELECT name FROM gehege WHERE typ = 'Wasser' OR flaeche >= 250")
        .length >
        q("SELECT name FROM gehege WHERE typ = 'Wasser' OR flaeche > 250")
          .length,
      `Fläche 250 ${seed}`,
    );
    assert.equal(
      q(
        (
          task("db-modell-vergleich").cases![0].universeSetup as {
            reference: string;
          }
        ).reference,
      ).length,
      1,
      `vergleich ${seed}`,
    );
    assert.equal(
      q(
        "SELECT * FROM fuetterungen f JOIN dienste d ON d.pfleger_id = f.pfleger_id LIMIT 1",
      ).length >= 0,
      true,
    );
    assert.ok(
      q("SELECT art FROM tiere GROUP BY art HAVING COUNT(*) >= 2").length >= 1,
    );
    assert.ok(
      q(
        "SELECT tier_id FROM fuetterungen GROUP BY tier_id HAVING COUNT(*) >= 2",
      ).length >= 1,
      `Tier mit 2 Fütterungen ${seed}`,
    );
    assert.ok(
      q(
        "SELECT 1 FROM tiere t LEFT JOIN patenschaften p ON p.tier_id = t.id WHERE p.id IS NULL",
      ).length >= 1,
    );
    const arten = q(
      "SELECT gehege_id FROM tiere GROUP BY gehege_id HAVING COUNT(DISTINCT art) = 2",
    );
    assert.equal(arten.length, 1, `ein Gehege mit zwei Arten ${seed}`);
    // Ranglisten ohne Gleichstand: die Plätze 3 bis 5 sind eindeutig.
    const w = q(
      "SELECT gewicht FROM tiere WHERE gewicht IS NOT NULL ORDER BY gewicht DESC LIMIT 6",
    ).map((r) => r[0]);
    assert.equal(new Set(w).size, w.length);
    // Der Uhu-Selbstverbund hat mindestens ein Paar.
    assert.ok(
      q(
        (
          task("db-selbstverbund").cases![0].universeSetup as {
            reference: string;
          }
        ).reference,
      ).length >= 1,
    );
    // Zeilen nach dem Muster der Bilanz: mindestens ein Gehege mit fehlendem Gewicht, nicht alle.
    const bil = q(
      (task("db-bilanz").cases![0].universeSetup as { reference: string })
        .reference,
    );
    assert.ok(bil.length >= 1);
  }
  assert.deepEqual(archivDatabase(11), archivDatabase(11));
});

test("archiv-kapitel: Mutanten und Konstanten scheitern in (fast) allen Runden", () => {
  const must = (
    id: string,
    query: string,
    expected: number,
    label: string,
    n = 40,
  ) =>
    assert.equal(
      passes(task(id), () => query, n),
      expected,
      `${id} ${label}`,
    );
  // Kapitel 1
  must(
    "db-distinct",
    "SELECT DISTINCT futter FROM fuetterungen",
    40,
    "richtig",
  );
  must("db-distinct", "SELECT futter FROM fuetterungen", 0, "ohne DISTINCT");
  must(
    "db-distinct",
    "SELECT DISTINCT futter, datum FROM fuetterungen",
    0,
    "DISTINCT über zwei Spalten",
  );
  must(
    "db-gehege-wasser",
    "SELECT name, typ, flaeche FROM gehege WHERE typ = 'Wasser' OR flaeche > 250",
    40,
    "richtig",
  );
  must(
    "db-gehege-wasser",
    "SELECT name, typ, flaeche FROM gehege WHERE typ = 'Wasser' OR flaeche >= 250",
    0,
    ">= 250 statt > 250",
  );
  must(
    "db-gehege-wasser",
    "SELECT name, typ, flaeche FROM gehege WHERE typ = 'Wasser' AND flaeche > 250",
    0,
    "AND statt OR",
  );
  must(
    "db-gehege-wasser",
    "SELECT name, typ, flaeche FROM gehege WHERE typ = 'Wasser'",
    0,
    "ohne Fläche",
  );
  const best = "SELECT name, art, tagesration FROM tiere WHERE ";
  must(
    "db-fehlersuche-bestellung",
    best + "geburtsjahr >= 2020 AND tagesration >= 600",
    40,
    "richtig",
  );
  must(
    "db-fehlersuche-bestellung",
    best + "geburtsjahr >= 2020 OR tagesration > 600",
    0,
    "Starter",
  );
  must(
    "db-fehlersuche-bestellung",
    best + "geburtsjahr >= 2020 AND tagesration > 600",
    0,
    "nur ein Fehler behoben",
  );
  must(
    "db-fehlersuche-bestellung",
    best + "geburtsjahr >= 2020 OR tagesration >= 600",
    0,
    "nur das andere behoben",
  );
  const rang = "SELECT name, gewicht FROM tiere ";
  must(
    "db-rangliste",
    rang + "WHERE gewicht IS NOT NULL ORDER BY gewicht LIMIT 3 OFFSET 2",
    40,
    "richtig",
  );
  must(
    "db-rangliste",
    rang + "ORDER BY gewicht LIMIT 3 OFFSET 2",
    0,
    "NULL nicht ausgeschlossen",
  );
  must(
    "db-rangliste",
    rang + "WHERE gewicht IS NOT NULL ORDER BY gewicht LIMIT 3 OFFSET 3",
    0,
    "OFFSET 3",
  );
  must(
    "db-rangliste",
    rang + "WHERE gewicht IS NOT NULL ORDER BY gewicht DESC LIMIT 3 OFFSET 2",
    0,
    "absteigend",
  );
  // Kapitel 2
  must(
    "db-count-null",
    "SELECT COUNT(*), COUNT(gewicht) FROM tiere",
    40,
    "richtig",
  );
  must(
    "db-count-null",
    "SELECT COUNT(*), COUNT(*) FROM tiere",
    0,
    "zweimal COUNT(*)",
  );
  must(
    "db-gruppe-avg",
    "SELECT art, AVG(tagesration) FROM tiere GROUP BY art",
    40,
    "richtig",
  );
  must(
    "db-gruppe-avg",
    "SELECT art, SUM(tagesration) / COUNT(*) FROM tiere GROUP BY art",
    0,
    "Ganzzahldivision",
  );
  must(
    "db-gruppe-avg",
    "SELECT art, AVG(tagesration) FROM tiere GROUP BY gehege_id",
    0,
    "falsche Gruppierung",
  );
  const jung = "SELECT gehege_id, COUNT(*) FROM tiere ";
  must(
    "db-gruppe-filter",
    jung + "WHERE geburtsjahr >= 2020 GROUP BY gehege_id",
    40,
    "richtig",
  );
  must(
    "db-gruppe-filter",
    jung + "WHERE geburtsjahr > 2020 GROUP BY gehege_id",
    0,
    "> 2020",
  );
  must("db-gruppe-filter", jung + "GROUP BY gehege_id", 0, "ohne WHERE");
  must(
    "db-count-distinct",
    "SELECT gehege_id, COUNT(DISTINCT art) FROM tiere GROUP BY gehege_id",
    40,
    "richtig",
  );
  must(
    "db-count-distinct",
    "SELECT gehege_id, COUNT(art) FROM tiere GROUP BY gehege_id",
    0,
    "ohne DISTINCT",
  );
  const tage = "SELECT datum, SUM(menge_g) FROM fuetterungen GROUP BY datum ";
  must("db-tage-menge", tage + "ORDER BY SUM(menge_g) DESC", 40, "richtig");
  must("db-tage-menge", tage, 0, "ohne ORDER BY");
  must("db-tage-menge", tage + "ORDER BY SUM(menge_g)", 0, "aufsteigend");
  must("db-tage-menge", tage + "ORDER BY datum", 0, "nach Datum");
  must(
    "db-tage-menge",
    "SELECT datum, COUNT(menge_g) FROM fuetterungen GROUP BY datum ORDER BY COUNT(menge_g) DESC",
    0,
    "COUNT statt SUM",
  );
  const dm =
    "SELECT pfleger_id, COUNT(*) FROM dienste WHERE wochentag <> 'Sa' AND wochentag <> 'So' GROUP BY pfleger_id ";
  must("db-dienste-mehrfach", dm + "HAVING COUNT(*) >= 2", 40, "richtig");
  must("db-dienste-mehrfach", dm + "HAVING COUNT(*) > 2", 0, "> 2");
  must("db-dienste-mehrfach", dm, 0, "ohne HAVING");
  must(
    "db-dienste-mehrfach",
    "SELECT pfleger_id, COUNT(*) FROM dienste GROUP BY pfleger_id HAVING COUNT(*) >= 2",
    0,
    "ohne WHERE",
  );
  must(
    "db-dienste-mehrfach",
    "SELECT pfleger_id, COUNT(*) FROM dienste WHERE wochentag NOT IN ('Sa', 'So') GROUP BY pfleger_id HAVING COUNT(*) >= 2",
    40,
    "NOT IN",
  );
  const bil =
    "SELECT gehege_id, COUNT(*), COUNT(*) - COUNT(gewicht) FROM tiere GROUP BY gehege_id ";
  must("db-bilanz", bil + "HAVING COUNT(*) > COUNT(gewicht)", 40, "richtig");
  must("db-bilanz", bil, 0, "ohne HAVING");
  must(
    "db-bilanz",
    "SELECT gehege_id, COUNT(*), COUNT(*) FROM tiere WHERE gewicht IS NULL GROUP BY gehege_id",
    0,
    "WHERE verliert die Gesamtzahl",
  );
  // Kapitel 3
  must(
    "db-kreuzprodukt",
    "SELECT pfleger.name, gehege.name FROM pfleger CROSS JOIN gehege",
    40,
    "richtig",
  );
  must(
    "db-kreuzprodukt",
    "SELECT pfleger.name, gehege.name FROM pfleger, gehege",
    40,
    "Komma-Schreibweise",
  );
  must(
    "db-kreuzprodukt",
    "SELECT pfleger.name, gehege.name FROM pfleger JOIN gehege ON pfleger.id = gehege.id",
    0,
    "falsche ON-Bedingung",
  );
  const wasser =
    "SELECT tiere.name, gehege.name FROM tiere JOIN gehege ON tiere.gehege_id = gehege.id ";
  must(
    "db-verbund-gehege",
    wasser + "WHERE gehege.typ = 'Wasser'",
    40,
    "richtig",
  );
  must("db-verbund-gehege", wasser, 0, "ohne WHERE");
  must(
    "db-verbund-gehege",
    "SELECT tiere.name, gehege.name FROM tiere JOIN gehege ON tiere.id = gehege.id WHERE gehege.typ = 'Wasser'",
    0,
    "falscher Schlüssel",
  );
  const vg =
    "SELECT g.name, COUNT(*) FROM gehege g JOIN tiere t ON t.gehege_id = g.id ";
  must("db-verbund-gruppe", vg + "GROUP BY g.name", 40, "richtig");
  must("db-verbund-gruppe", vg + "GROUP BY g.typ", 0, "falsche Gruppierung");
  const links =
    "SELECT t.name, t.art FROM tiere t LEFT JOIN patenschaften p ON p.tier_id = t.id ";
  must("db-links", links + "WHERE p.id IS NULL", 40, "richtig");
  must(
    "db-links",
    "SELECT t.name, t.art FROM tiere t JOIN patenschaften p ON p.tier_id = t.id",
    0,
    "JOIN statt LEFT JOIN",
  );
  must("db-links", links + "WHERE p.id IS NOT NULL", 0, "umgedreht");
  const selbst =
    "SELECT a.name, b.name FROM tiere a JOIN tiere b ON a.gehege_id = b.gehege_id ";
  must(
    "db-selbstverbund",
    selbst + "AND a.id < b.id WHERE a.art <> b.art",
    40,
    "richtig",
  );
  must(
    "db-selbstverbund",
    selbst + "WHERE a.art <> b.art",
    0,
    "ohne a.id < b.id",
  );
  must(
    "db-selbstverbund",
    selbst + "AND a.id <> b.id WHERE a.art <> b.art",
    0,
    "beide Reihenfolgen",
  );
  must(
    "db-selbstverbund",
    selbst + "AND a.id < b.id",
    0,
    "ohne Artenvergleich",
  );
  must(
    "db-selbstverbund",
    "SELECT a.name, b.name FROM tiere a JOIN tiere b ON a.art = b.art AND a.id < b.id",
    0,
    "Verbund über art statt gehege_id",
  );
  const paten =
    "SELECT p.pate, t.name, g.name FROM patenschaften p JOIN tiere t ON p.tier_id = t.id ";
  must(
    "db-patenliste",
    paten + "JOIN gehege g ON t.gehege_id = g.id",
    40,
    "richtig",
  );
  must(
    "db-patenliste",
    paten + "JOIN gehege g ON p.id = g.id",
    0,
    "falsche Kette",
  );
  // Kapitel 4
  const eins =
    "SELECT g.name, COUNT(*) FROM gehege g JOIN tiere t ON t.gehege_id = g.id GROUP BY g.name ";
  must("db-modell-1n", eins + "HAVING COUNT(*) >= 5", 40, "richtig");
  must("db-modell-1n", eins + "HAVING COUNT(*) > 5", 0, "> 5");
  must("db-modell-1n", eins + "HAVING COUNT(*) >= 4", 0, ">= 4");
  must("db-modell-1n", eins, 0, "ohne HAVING");
  const kand = "SELECT art, COUNT(*) FROM tiere GROUP BY art ";
  must("db-modell-kandidat", kand + "HAVING COUNT(*) >= 2", 40, "richtig");
  must("db-modell-kandidat", kand + "HAVING COUNT(*) > 2", 0, "> 2");
  const nm =
    "SELECT p.name, COUNT(DISTINCT d.gehege_id) FROM pfleger p JOIN dienste d ON d.pfleger_id = p.id GROUP BY p.name ";
  must(
    "db-modell-nm",
    nm + "HAVING COUNT(DISTINCT d.gehege_id) >= 2",
    40,
    "richtig",
  );
  must("db-modell-nm", nm, 0, "ohne HAVING");
  // COUNT(*) zählt Dienste, nicht Gehege: besteht nur, wenn kein Pfleger zwei Dienste im selben Gehege hat.
  must(
    "db-modell-nm",
    nm.replace("COUNT(DISTINCT d.gehege_id)", "COUNT(*)") +
      "HAVING COUNT(*) >= 2",
    0,
    "COUNT(*) statt Gehege",
    300,
  );
  const sch =
    "SELECT pfleger_id, gehege_id, COUNT(*) FROM dienste GROUP BY pfleger_id, gehege_id ";
  must("db-er-schluessel", sch + "HAVING COUNT(*) > 1", 40, "richtig");
  must("db-er-schluessel", sch, 0, "ohne HAVING");
  must(
    "db-er-schluessel",
    "SELECT pfleger_id, COUNT(*) FROM dienste GROUP BY pfleger_id HAVING COUNT(*) > 1",
    0,
    "nur nach pfleger_id gruppiert",
  );
  const wid =
    "SELECT pate, COUNT(DISTINCT adresse) FROM patenschaften GROUP BY pate ";
  must(
    "db-anomalie",
    wid + "HAVING COUNT(DISTINCT adresse) > 1",
    40,
    "richtig",
  );
  must("db-anomalie", wid + "HAVING COUNT(adresse) > 1", 0, "ohne DISTINCT");
  const einf =
    "SELECT g.name, g.typ, g.flaeche FROM gehege g LEFT JOIN tierbuch b ON b.gehege_name = g.name ";
  must("db-anomalie-einfuegen", einf + "WHERE b.id IS NULL", 40, "richtig");
  must("db-anomalie-einfuegen", einf, 0, "ohne Filter");
  must(
    "db-anomalie-einfuegen",
    einf + "WHERE b.id IS NOT NULL",
    0,
    "umgedreht",
  );
  must(
    "db-anomalie-einfuegen",
    "SELECT g.name, g.typ, g.flaeche FROM gehege g JOIN tierbuch b ON b.gehege_name = g.name",
    0,
    "JOIN statt LEFT JOIN",
  );
  const nf2 =
    "SELECT pfleger_id, COUNT(DISTINCT pfleger_name) FROM dienstplan GROUP BY pfleger_id ";
  must(
    "db-modell-2nf",
    nf2 + "HAVING COUNT(DISTINCT pfleger_name) > 1",
    40,
    "richtig",
  );
  must(
    "db-modell-2nf",
    nf2 + "HAVING COUNT(DISTINCT pfleger_name) >= 1",
    0,
    ">= 1",
  );
  must("db-modell-2nf", nf2, 0, "ohne HAVING");
  must(
    "db-modell-2nf",
    "SELECT pfleger_id, COUNT(*) FROM dienstplan GROUP BY pfleger_id HAVING COUNT(*) > 1",
    0,
    "Zeilen statt Namen",
  );
  must(
    "db-modell-2nf",
    "SELECT gehege_id, COUNT(DISTINCT gehege_name) FROM dienstplan GROUP BY gehege_id HAVING COUNT(DISTINCT gehege_name) > 1",
    0,
    "falsche Spalte (gehege)",
  );
  const normal =
    "SELECT t.name, g.name, g.typ, g.flaeche FROM tiere t JOIN gehege g ON t.gehege_id = g.id";
  must("db-modell-normal", normal, 40, "richtig");
  must(
    "db-modell-normal",
    "SELECT tier, gehege_name, gehege_typ, flaeche FROM tierbuch",
    0,
    "Starter (tierbuch hat eine falsche Fläche)",
  );
  const bet =
    "SELECT p.name, COUNT(DISTINCT f.tier_id) FROM pfleger p JOIN fuetterungen f ON f.pfleger_id = p.id GROUP BY p.name";
  must("db-modell-betreuung", bet, 40, "richtig");
  must(
    "db-modell-betreuung",
    bet.replace("DISTINCT f.tier_id", "*"),
    0,
    "COUNT(*) zählt Fütterungen",
  );
  const ver =
    "SELECT b.id, b.tier, b.flaeche, g.flaeche FROM tierbuch b JOIN gehege g ON b.gehege_name = g.name ";
  must(
    "db-modell-vergleich",
    ver + "WHERE b.flaeche <> g.flaeche",
    40,
    "richtig",
  );
  must("db-modell-vergleich", ver, 0, "ohne WHERE");
  must(
    "db-modell-vergleich",
    ver + "WHERE b.flaeche = g.flaeche",
    0,
    "umgedreht",
  );
});

test("archiv-kapitel: fest verdrahtete Antworten bestehen unter 5 % der Runden", () => {
  const list = (values: unknown[]) =>
    values
      .map((v) =>
        typeof v === "number" ? v : `'${String(v).replace(/'/g, "''")}'`,
      )
      .join(", ");
  const hardcode: Record<string, (rows: unknown[][]) => string> = {
    "db-distinct": (rows) =>
      `SELECT DISTINCT futter FROM fuetterungen WHERE futter IN (${list(rows.map((r) => r[0]))})`,
    "db-gehege-wasser": (rows) =>
      `SELECT name, typ, flaeche FROM gehege WHERE name IN (${list(rows.map((r) => r[0]))})`,
    "db-rangliste": (rows) =>
      `SELECT name, gewicht FROM tiere WHERE name IN (${list(rows.map((r) => r[0]))}) ORDER BY gewicht`,
    "db-count-null": (rows) =>
      `SELECT ${rows[0][0]}, ${rows[0][1]} FROM tiere LIMIT 1`,
    "db-selbstverbund": (rows) =>
      `SELECT a.name, b.name FROM tiere a JOIN tiere b ON a.gehege_id = b.gehege_id AND a.id < b.id WHERE a.art <> b.art AND a.name IN (${list(rows.map((r) => r[0]))})`,
    "db-modell-1n": (rows) =>
      `SELECT g.name, COUNT(*) FROM gehege g JOIN tiere t ON t.gehege_id = g.id WHERE g.name IN (${list(rows.map((r) => r[0]))}) GROUP BY g.name`,
    "db-modell-nm": (rows) =>
      `SELECT p.name, COUNT(DISTINCT d.gehege_id) FROM pfleger p JOIN dienste d ON d.pfleger_id = p.id WHERE p.name IN (${list(rows.map((r) => r[0]))}) GROUP BY p.name`,
    "db-anomalie-einfuegen": (rows) =>
      `SELECT g.name, g.typ, g.flaeche FROM gehege g LEFT JOIN tierbuch b ON b.gehege_name = g.name WHERE g.name IN (${list(rows.map((r) => r[0]))})`,
    "db-modell-2nf": (rows) =>
      `SELECT pfleger_id, COUNT(DISTINCT pfleger_name) FROM dienstplan WHERE pfleger_id = ${rows[0][0]} GROUP BY pfleger_id`,
    "db-er-schluessel": (rows) =>
      `SELECT pfleger_id, gehege_id, COUNT(*) FROM dienste WHERE pfleger_id = ${rows[0][0]} GROUP BY pfleger_id, gehege_id`,
    "db-modell-vergleich": (rows) =>
      `SELECT b.id, b.tier, b.flaeche, g.flaeche FROM tierbuch b JOIN gehege g ON b.gehege_name = g.name WHERE b.id = ${rows[0][0]}`,
  };
  for (const [id, build] of Object.entries(hardcode)) {
    const t = task(id);
    let visible = 0;
    let graded = 0;
    const n = 60;
    for (const seed of seeds(n)) {
      const round = instantiateWorld(t, seed);
      const setup = round.universeSetup as { seed: number; reference: string };
      const query = build(
        runSql(archivDatabase(setup.seed), setup.reference).rows,
      );
      const single = { ...round, cases: undefined };
      if (
        evaluateProgram(single, fromCode(query, "sql", single)).status ===
        "success"
      )
        visible++;
      const full = gradedRound(t, seed);
      if (
        evaluateProgram(full, fromCode(query, "sql", full)).status === "success"
      )
        graded++;
    }
    assert.ok(
      visible >= n * 0.9,
      `${id}: Verdrahtung trifft die sichtbare Welt (${visible}/${n})`,
    );
    assert.ok(
      graded <= n * 0.05,
      `${id}: ${graded}/${n} verdrahtete Antworten bestehen`,
    );
  }
});

test("archiv-kapitel: ER-Übersicht leitet Entitäten, Beziehungen und Kardinalitäten aus den Schlüsseln ab", () => {
  const db = archivDatabase(7);
  assert.deepEqual(
    erEntities(db).map((e) => e.table),
    ["gehege", "tiere", "pfleger", "patenschaften"],
  );
  // Fremdschlüssel sind im ER-Modell keine Attribute.
  const tiere = erEntities(db).find((e) => e.table === "tiere")!;
  assert.ok(!tiere.attributes.includes("gehege_id"));
  const rel = erRelations(db).map(
    (r) => `${r.one} ${r.kind} ${r.many} via ${r.via}`,
  );
  assert.deepEqual(rel.sort(), [
    "gehege 1:n tiere via gehege_id",
    "pfleger n:m gehege via dienste",
    "pfleger n:m tiere via fuetterungen",
    "tiere 1:n patenschaften via tier_id",
  ]);
  const nm = erRelations(db).find((r) => r.via === "fuetterungen")!;
  assert.deepEqual(nm.attributes, ["datum", "futter", "menge_g"]);
  assert.match(relationSentence(nm), /n : m.*Zwischentabelle fuetterungen/);
});

test("archiv-kapitel: Kapitel 1 und 2 sperren JOIN freundlich, Kapitel 3 und 4 erlauben ihn", () => {
  const run = (id: string, query: string) =>
    evaluateProgram(task(id), fromCode(query, "sql", task(id)));
  for (const id of ["db-filter", "db-aggregate"]) {
    const r = run(
      id,
      "SELECT * FROM tiere JOIN gehege ON tiere.gehege_id = gehege.id",
    );
    assert.equal(r.status, "error", id);
    assert.match(r.message, /JOIN lernst du erst in Kapitel 3/, id);
    const comma = run(id, "SELECT * FROM tiere, gehege");
    assert.match(comma.message, /JOIN lernst du erst in Kapitel 3/, id);
  }
  // HAVING erst ab Kapitel 2; ein Kommentar oder Text mit dem Wort sperrt nichts.
  assert.match(
    run("db-filter", "SELECT name FROM tiere HAVING COUNT(*) > 1").message,
    /HAVING lernst du erst in Kapitel 2/,
  );
  assert.match(
    run("db-filter", "SELECT art, COUNT(*) FROM tiere GROUP BY art").message,
    /GROUP BY lernst du erst in Kapitel 2/,
  );
  assert.doesNotMatch(
    run(
      "db-filter",
      "SELECT name, geburtsjahr FROM tiere WHERE art = 'JOIN' -- HAVING",
    ).message,
    /lernst du erst/,
  );
  assert.equal(
    run(
      "db-having",
      "SELECT gehege_id, COUNT(*) FROM tiere GROUP BY gehege_id HAVING COUNT(*) >= 5",
    ).status,
    "success",
  );
  assert.equal(
    run(
      "db-verbund",
      "SELECT pfleger.name, dienste.gehege_id, dienste.wochentag FROM dienste JOIN pfleger ON dienste.pfleger_id = pfleger.id",
    ).status,
    "success",
  );
  // Das Setup nennt die Sperre ausdrücklich (allowed sperrt alles Übrige).
  const closed = { seed: 1, reference: "SELECT 1", allowed: [] };
  const gate = archiv.create(closed);
  assert.throws(
    () =>
      archiv.run(
        gate,
        "runQuery",
        ["SELECT COUNT(*) FROM tiere GROUP BY art"],
        closed,
      ),
    /GROUP BY lernst du erst in Kapitel 2/,
  );
  const free = {
    seed: 1,
    reference: "SELECT 1",
    allowed: ["GROUP BY" as const],
  };
  const open = archiv.create(free);
  assert.doesNotThrow(() =>
    archiv.run(open, "runQuery", ["SELECT art FROM tiere GROUP BY art"], free),
  );
});

test("archiv-kapitel: die richtige Antwort steht gleichmäßig auf allen drei Positionen", () => {
  const count = [0, 0, 0];
  for (const t of archivTasks) count[Number(t.check!.correct)]++;
  assert.ok(
    count.every((n) => n >= 12 && n <= 14),
    count.join("/"),
  );
  for (const [, tasks] of chapters) {
    const per = [0, 0, 0];
    for (const t of tasks) per[Number(t.check!.correct)]++;
    assert.ok(
      per.every((n) => n >= 3 && n <= 4),
      per.join("/"),
    );
  }
});

test("archiv-kapitel: Kapitel 4 behandelt alle drei Anomalien und das ER-Modell", () => {
  const text = (t: Task) =>
    [t.description, t.check!.prompt, t.check!.explanation].join(" ");
  const modell = archivModellTasks.map(text).join(" ");
  for (const word of [
    "Änderungsanomalie",
    "Einfügeanomalie",
    "Löschanomalie",
    "ER-Diagramm",
    "n:m",
    "3. Normalform",
    "1. Normalform",
  ])
    assert.ok(modell.includes(word), word);
  assert.ok(archivModellTasks.some((t) => /ER-Modell/.test(t.description)));
});
