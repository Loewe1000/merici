import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProgram, runProgram, type Task } from "../../src/course/engine.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { programFromWorkspace, workspaceForProgram } from "../../src/course/blockProgram.ts";
import { instantiateWorld, } from "../../src/course/worldVariants.ts";
import { gradedRound } from "../../src/course/worldRounds.ts";
import { kiTasks } from "../../src/course/universes/kiTasks.ts";
import {
  answerOf,
  lineText,
  perceptronTrain,
  nearest,
  type KiSetup,
} from "../../src/course/universes/ki.ts";

const chapter = (id: string) => kiTasks.filter((item) => item.chapterId === id);
const task = (id: string) => kiTasks.find((item) => item.id === id)!;
const python = (t: Task, source: string) => evaluateProgram(t, fromCode(source, "python", t));

test("ki: drei Kapitel mit 8 bis 13 Leveln, erste Level erklären, Rollen gemischt", () => {
  for (const id of ["welt-ki-daten", "welt-ki-regeln", "welt-ki-perzeptron"]) {
    const list = chapter(id);
    assert.ok(list.length >= 8 && list.length <= 13, `${id}: ${list.length} Level`);
    assert.ok(list.some((t) => t.role === "core"), id);
    assert.ok(list.some((t) => t.role === "transfer" || t.role === "challenge"), id);
    assert.ok(list[0].description.length > 60, `${id}: Erklärung im ersten Level`);
  }
  assert.equal(new Set(kiTasks.map((t) => t.id)).size, kiTasks.length, "Level-IDs eindeutig");
});

test("ki: Texte ohne Gedankenstriche, drei Tipps, Prüffrage mit drei Antworten", () => {
  for (const t of kiTasks) {
    const texts = [
      t.title,
      t.subtitle,
      t.description,
      t.hint,
      ...(t.tips ?? []),
      t.check!.prompt,
      t.check!.explanation,
      ...t.check!.options.map((option) => option.label),
    ];
    for (const text of texts) {
      assert.ok(!/—| – /.test(text), `${t.id}: Gedankenstrich in „${text}“`);
    }
    assert.equal(t.tips!.length, 3, t.id);
    assert.equal(t.check!.options.length, 3, t.id);
  }
});

test("ki: Musterlösung schafft alle Runden, in allen Darstellungen und in 12 Zufallswelten", () => {
  for (const t of kiTasks) {
    const programs = [
      t.solution,
      fromCode(toCode(t.solution, "python"), "python", t),
      fromCode(toCode(t.solution, "javascript"), "javascript", t),
      programFromWorkspace(JSON.parse(JSON.stringify(workspaceForProgram(t.solution)))),
    ];
    for (const seed of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
      const round = gradedRound(t, seed);
      for (const program of seed === 0 ? programs : [t.solution]) {
        const result = evaluateProgram(round, program);
        assert.equal(result.status, "success", `${t.id}#${seed}: ${result.message}`);
      }
    }
  }
});

test("ki: der Starter erfüllt das Ziel nicht", () => {
  for (const t of kiTasks) {
    assert.ok(t.starter.length > 0 || t.id === "ki-perz-and", `${t.id}: Starter fehlt`);
    const result = evaluateProgram(gradedRound(t, 0), t.starter);
    assert.notEqual(result.status, "success", `${t.id}: Starter löst das Level schon`);
  }
});

test("ki: neue Runden sind echte Zufallsrunden und mit festem Seed reproduzierbar", () => {
  const random = kiTasks.filter(
    (t) => (t.universeSetup as KiSetup).random && !["ki-perz-and"].includes(t.id),
  );
  assert.ok(random.length >= 28);
  for (const t of random) {
    const same = JSON.stringify(instantiateWorld(t, 5, { testRound: true }).universeSetup);
    assert.equal(same, JSON.stringify(instantiateWorld(t, 5, { testRound: true }).universeSetup), t.id);
    const rounds = new Set(
      [1, 2, 3, 4, 5, 6].map((seed) =>
        JSON.stringify(instantiateWorld(t, seed, { testRound: true }).universeSetup),
      ),
    );
    assert.ok(rounds.size > 1, `${t.id}: Zufallsrunden gleichen sich`);
  }
});

test("ki: Zufallsrunden sind gültig (Kennzahlen, Datenstruktur, trennbar)", () => {
  for (let seed = 0; seed < 40; seed++) {
    const t = instantiateWorld(task("ki-perz-punkte"), seed, { testRound: true });
    const setup = t.universeSetup as KiSetup;
    const trained = perceptronTrain(setup.rows, setup.classes!, [0, 0, 0], 1);
    assert.ok(trained.converged && trained.epochs >= 2, `punkte#${seed}`);
    const nn = instantiateWorld(task("ki-regel-nachbar2"), seed, { testRound: true });
    const s = nn.universeSetup as KiSetup;
    for (const [i, x] of s.test!.entries()) {
      const near = nearest(s.rows, x);
      assert.ok(near.unique, `nachbar2#${seed}`);
      assert.equal(s.classes![near.index], s.testClasses![i], `nachbar2#${seed}`);
    }
    const bias = instantiateWorld(task("ki-regel-verzerrt"), seed, { testRound: true });
    const [overall, recall] = answerOf(bias.universeSetup as KiSetup)!;
    assert.ok(overall >= 70 && overall - recall >= 20, `verzerrt#${seed}`);
  }
});

test("ki: Fehlermeldungen nennen Datensatz, erwarteten und erhaltenen Wert", () => {
  const mean = task("ki-daten-mittelwert");
  const wrong = python(mean, 'summe = 0\nfor i in range(row_count()):\n    summe = summe + feature(i, "gewicht")\nwrite(summe)\n');
  assert.equal(wrong.status, "error");
  assert.match(wrong.message, /Mittelwert des Gewichts/);
  assert.match(wrong.message, /erwartet ist/);

  const mark = task("ki-daten-markieren");
  const only = python(mark, 'for i in range(row_count()):\n    if feature(i, "gewicht") > 150:\n        mark_row(i)\n');
  assert.match(only.message, /Datensatz \d+ \(gewicht \d+, laenge \d+\)/);

  const fixed = task("ki-regel-grenze");
  const lazy = python(fixed, 'for i in range(test_row_count()):\n    assign_class(i, 1)\n');
  assert.match(lazy.message, /Testobjekt \d+ \(gewicht \d+, laenge \d+\) wurde als (Apfel|Birne) zugeordnet, ist aber (Apfel|Birne)/);

  const line = task("ki-perz-and");
  const bad = python(line, "show_line(1, 1, 0)\n");
  assert.match(bad.message, /Datensatz \d \(x1 \d, x2 \d\) liegt auf der falschen Seite/);
});

test("ki: Welt verweigert Unmögliches mit klaren Meldungen", () => {
  const grenze = task("ki-regel-grenze");
  const secret = { ...grenze, available: [...grenze.available, "testClassOf", "write"] };
  assert.match(
    runProgram(secret, fromCode("write(test_class_of(0))", "python", secret)).message,
    /geheim/,
  );
  assert.match(
    runProgram(grenze, fromCode("assign_class(99, 1)", "python", grenze)).message,
    /Testobjekt 99 gibt es nicht/,
  );
  assert.match(
    runProgram(grenze, fromCode("assign_class(0, 7)", "python", grenze)).message,
    /Die Klasse 7 gibt es nicht/,
  );
  const tabelle = task("ki-daten-tabelle");
  assert.match(
    runProgram(tabelle, fromCode('write(feature(0, "farbe"))', "python", tabelle)).message,
    /Das Merkmal „farbe“ gibt es nicht. Hier gibt es: „gewicht“, „laenge“/,
  );
  assert.match(
    runProgram(tabelle, fromCode("write(feature(500, \"gewicht\"))", "python", tabelle)).message,
    /Datensatz 500 gibt es nicht/,
  );
});

test("ki: typische falsche Programme scheitern", () => {
  // Feste Antwort statt Rechnen scheitert an den versteckten Zufallsrunden.
  const sum = task("ki-daten-summe");
  const hard = (answer: number) => `write(${answer})\n`;
  const visible = (sum.universeSetup as KiSetup).answer ? answerOf(sum.universeSetup as KiSetup)![0] : 0;
  assert.equal(python(gradedRound(sum, 0), hard(visible)).status, "error");
  // Ohne Trainingsdaten (nur Testwerte) ist der nächste Nachbar nicht zu schlagen: immer Klasse 0 reicht nicht.
  const nachbar = task("ki-regel-nachbar2");
  assert.equal(
    python(
      gradedRound(nachbar, 0),
      'for i in range(test_row_count()):\n    assign_class(i, 0)\n',
    ).status,
    "error",
  );
  // XOR: Das Training endet nie fehlerfrei, die Fehlerzahl stimmt nur mit der echten Lernregel.
  const xor = task("ki-perz-xor");
  assert.equal(
    python(
      gradedRound(xor, 0),
      "epochen = read()\nw1 = read()\nw2 = read()\nb = read()\nfor r in range(epochen):\n    show_line(w1, w2, b)\nwrite(0)\n",
    ).status,
    "error",
  );
  // Zu wenige Geraden: Das Training braucht eine Gerade je Epoche.
  const train = task("ki-perz-training");
  assert.match(python(train, task("ki-perz-training").starter.length ? toCode(train.starter, "python") : "").message, /(mal gezeigt|Gerade)/);
});

test("ki: abgeschriebene Regeln scheitern an wechselnden Daten", () => {
  const fixed = 'for i in range(test_row_count()):\n    if test_feature(i, "gewicht") > 150:\n        assign_class(i, 1)\n    else:\n        assign_class(i, 0)\n';
  const sums = 'for i in range(test_row_count()):\n    if test_feature(i, "kelch") + test_feature(i, "blatt") > 77:\n        assign_class(i, 1)\n    else:\n        assign_class(i, 0)\n';
  for (const [id, source] of [["ki-regel-mitte", fixed], ["ki-regel-knn3", sums]] as const) {
    const passed = [1, 2, 3, 4, 5, 6, 7, 8].filter(
      (seed) => python(gradedRound(task(id), seed * 7919), source).status === "success",
    );
    assert.equal(passed.length, 0, id);
  }

  // Ohne Nachbarn geht es nicht: Die Mittelpunkte der Sorten ordnen in jeder Runde falsch zu.
  const centres = `for i in range(test_row_count()):
    ax = 0
    ay = 0
    bx = 0
    by = 0
    a = 0
    b = 0
    for j in range(row_count()):
        if class_of(j) == 0:
            ax += feature(j, "kelch")
            ay += feature(j, "blatt")
            a += 1
        else:
            bx += feature(j, "kelch")
            by += feature(j, "blatt")
            b += 1
    x = test_feature(i, "kelch")
    y = test_feature(i, "blatt")
    if (x - ax / a) * (x - ax / a) + (y - ay / a) * (y - ay / a) < (x - bx / b) * (x - bx / b) + (y - by / b) * (y - by / b):
        assign_class(i, 0)
    else:
        assign_class(i, 1)
`;
  const parity = "for i in range(test_row_count()):\n    assign_class(i, i % 2)\n";
  for (const source of [centres, parity])
    for (let seed = 1; seed <= 30; seed++)
      assert.notEqual(python(gradedRound(task("ki-regel-knn3"), seed * 7919), source).status, "success");
});

test("ki: XOR-Training ändert die Gewichte sichtbar", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const setup = instantiateWorld(task("ki-perz-xor"), seed, { testRound: true }).universeSetup as KiSetup;
    const [, ...end] = answerOf(setup)!;
    assert.notDeepEqual(end, (setup.inputs as number[]).slice(1));
  }
});

test("ki: XOR ist nicht trennbar, AND und OR sind lernbar", () => {
  const rows = [[0, 0], [0, 1], [1, 0], [1, 1]];
  assert.ok(perceptronTrain(rows, [0, 0, 0, 1], [0, 0, 0], 1).converged);
  assert.ok(perceptronTrain(rows, [0, 1, 1, 1], [0, 0, 0], 1).converged);
  assert.ok(!perceptronTrain(rows, [0, 1, 1, 0], [0, 0, 0], 1, 200).converged);
  assert.deepEqual(
    answerOf({ theme: "logik", rows, classes: [0, 1, 1, 0], answer: "bestLine" }),
    [3],
  );
});

test("ki: Lernrate: bei Start 0 gleiche Epochen und skalierte Gewichte, bei anderem Start andere Epochenzahl", () => {
  const t = task("ki-perz-lernrate");
  const setups = (t.cases ?? []).map((c) => c.universeSetup as KiSetup).filter((s) => !s.random);
  assert.equal(setups.length, 3, "feste Vergleichsrunden vorhanden");
  // Je Fall zwei Läufe: [epochen, w1, w2, b] mit Start 0, dann mit anderem Start.
  const [lr1, lr2, lr4] = setups.map((s) => answerOf(s)!);
  assert.equal(lr1[0], lr4[0]);
  assert.deepEqual(lr4.slice(1, 4), lr1.slice(1, 4).map((v) => v * 4));
  assert.notEqual(lr1[4], lr2[4]);
  const visible = answerOf(instantiateWorld(t, 0).universeSetup as KiSetup)!;
  assert.notEqual(visible[0], visible[4], "sichtbare Welt: zwei verschiedene Epochenzahlen");
  assert.match(t.check!.options.find((o) => o.id === t.check!.correct)?.label ?? "", /Epochen bleiben gleich/);
  assert.doesNotMatch(t.check!.explanation, /Springen über das Ziel/);
});

test("ki: Meldungen in Einzahl und mit Minuszeichen", () => {
  const nachbar = task("ki-regel-grenze");
  const one = python(nachbar, "assign_class(0, 1)\n");
  assert.doesNotMatch(one.message, /Zugeordnet sind 1 /);
  const tabelle = task("ki-daten-tabelle");
  const w1 = python(tabelle, "write(1)\n");
  assert.doesNotMatch(w1.message, /1 Werte/);
  assert.equal(lineText([1, 1, -2]), "1 · x1 + 1 · x2 − 2 = 0");
  assert.equal(lineText([-1, -2, 8]), "−1 · x1 − 2 · x2 + 8 = 0");
});

test("ki: Prozentwerte mit kleiner Abweichung gelten, Meldungen mit Dezimalkomma", () => {
  const t = task("ki-regel-verzerrt");
  const source = toCode(t.solution, "python");
  assert.ok(source.includes("ausgeben(((100 * erkannt) / birnen))"));
  const near = python(t, source.replace("ausgeben(((100 * erkannt) / birnen))", "ausgeben(((100 * erkannt) / birnen) + 0.03)"));
  assert.equal(near.status, "success", near.message);
  const far = python(t, source.replace("ausgeben(((100 * erkannt) / birnen))", "ausgeben(((100 * erkannt) / birnen) + 0.5)"));
  assert.equal(far.status, "error");
  assert.doesNotMatch(far.message, /\d\.\d/, far.message);
});
