import test from "node:test";
import assert from "node:assert/strict";
import Blockly from "../../src/course/blockly.ts";
import "../../src/ui/course/blockDefinitions.ts";
import {
  programFromWorkspace,
  workspaceForProgram,
} from "../../src/course/blockProgram.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import {
  createState,
  evaluateProgram,
  runProgram,
  taskForCase,
  stepLimitOf,
  type Task,
} from "../../src/course/engine.ts";
import { chapters } from "../../src/course/course.ts";
import { getTask, tasks } from "../../src/course/tasks.ts";
import {
  raketeAusweichenTasks,
  raketeFlugTasks,
  raketeFunkTasks,
  raketeKryptoTasks,
  raketeTasks,
} from "../../src/course/universes/raketeTasks.ts";
import {
  ALPHABET,
  caesarShift,
  fenceEncrypt,
  FUNK_POOL,
  VIGENERE_KEYS,
  funkExpected,
  funkInputs,
  funkSetup,
  mostFrequent,
  rakete,
  type FunkKind,
  type FunkSetup,
  type RaketeSetup,
} from "../../src/course/universes/rakete.ts";
import { instantiateWorld } from "../../src/course/worldVariants.ts";

/** Beide Funk-Kapitel: Der Funkraum und Geheime Funksprüche. */
const funkAll = [...raketeFunkTasks, ...raketeKryptoTasks];
const byId = (id: string): Task => funkAll.find((task) => task.id === id)!;
const funkOf = (task: Task) => (task.universeSetup as RaketeSetup).funk!;
/** Bewertet ein Programm nur nach dem Ergebnis; Pflichtbausteine sind hier nicht gefragt. */
const verdict = (task: Task, source: string) =>
  evaluateProgram(
    { ...task, requirements: undefined },
    fromCode(source, "python", task),
  );

test("das Funk-Kapitel hat dreizehn, das Krypto-Kapitel zehn Aufgaben in der Reihenfolge des Lehrplans", () => {
  assert.deepEqual(
    raketeFunkTasks.map((task) => [task.id, task.role, task.difficulty]),
    [
      ["funk-erstes-zeichen", "core", 1],
      ["funk-erstes-letztes", "core", 1],
      ["funk-buchstaben-zaehlen", "core", 2],
      ["funk-vokale", "core", 2],
      ["funk-jedes-zweite", "core", 3],
      ["funk-umkehren", "core", 3],
      ["funk-buchstabe-suchen", "core", 3],
      ["funk-funkspruch-bestaetigen", "core", 3],
      ["funk-zeichen-an-stelle", "core", 3],
      ["funk-position-im-alphabet", "core", 4],
      ["funk-erstes-wort", "transfer", 4],
      ["funk-palindrom", "transfer", 4],
      ["funk-gartenzaun", "challenge", 5],
    ],
  );
  assert.deepEqual(
    raketeKryptoTasks.map((task) => [task.id, task.role, task.difficulty]),
    [
      ["krypto-buchstabe-verschieben", "core", 1],
      ["krypto-caesar-verschluesseln", "core", 2],
      ["funk-caesar-entschluesseln", "core", 3],
      ["krypto-brute-force", "core", 4],
      ["funk-caesar-knacken", "core", 4],
      ["krypto-vigenere-verschluesseln", "core", 5],
      ["krypto-schluesselraum", "core", 5],
      ["krypto-vigenere-entschluesseln", "transfer", 5],
      ["krypto-bekannter-klartext", "transfer", 4],
      ["krypto-vollstaendiger-angriff", "challenge", 5],
    ],
  );
  for (const id of ["welt-rakete-funk", "welt-rakete-krypto"]) {
    const chapter = chapters.find((item) => item.id === id)!;
    assert.equal(chapter.universe, "rakete");
  }
  for (const task of funkAll) {
    assert.ok(
      ["welt-rakete-funk", "welt-rakete-krypto"].includes(task.chapterId!),
      task.id,
    );
    assert.equal(task.universe, "rakete");
    assert.equal(new Set(task.tips).size, 3, task.id);
    assert.ok(
      task.description.length >= 16 && task.description.length <= 700,
      task.id,
    );
    const cases = task.cases?.length ?? 0;
    assert.ok(cases >= 2 && cases <= 8, task.id);
    assert.equal(
      new Set(task.check!.options.map((option) => option.label)).size,
      3,
      task.id,
    );
    assert.ok(getTask(task.id), `${task.id} ist im Katalog`);
  }
  // Flug- und Funkaufgaben bleiben getrennt, der Katalog enthält alle vier Kapitel.
  assert.equal(raketeFlugTasks.length, 10);
  assert.equal(raketeAusweichenTasks.length, 10);
  assert.equal(raketeTasks.length, 57); // 43 + 14 aus „Sparsam und sicher funken“
  assert.equal(new Set(tasks.map((task) => task.id)).size, tasks.length);
});

test("jede Referenzlösung löst alle Runden: Blöcke, Python, JavaScript, Blockly", () => {
  for (const task of funkAll) {
    const check = (program: typeof task.solution, how: string) => {
      const evaluation = evaluateProgram(task, program);
      assert.equal(
        evaluation.status,
        "success",
        `${task.id} ${how}: ${evaluation.message}`,
      );
      assert.equal(evaluation.passed, evaluation.total, `${task.id} ${how}`);
    };
    check(task.solution, "Blöcke");
    for (const language of ["python", "javascript"] as const)
      check(
        fromCode(toCode(task.solution, language), language, task),
        language,
      );
    const workspace = new Blockly.Workspace();
    try {
      Blockly.serialization.workspaces.load(
        workspaceForProgram(task.solution),
        workspace,
      );
      check(
        programFromWorkspace(
          JSON.parse(
            JSON.stringify(Blockly.serialization.workspaces.save(workspace)),
          ),
        ),
        "Blockly",
      );
      check(
        programFromWorkspace(
          JSON.parse(JSON.stringify(workspaceForProgram(task.solution))),
        ),
        "Serialisierung",
      );
    } finally {
      workspace.dispose();
    }
  }
});

test("die Starter sind gültige Programme der jeweiligen Aufgabe", () => {
  for (const task of funkAll) {
    assert.ok(task.starter.length > 0, task.id);
    assert.doesNotThrow(() => runProgram(task, task.starter), task.id);
  }
});

test("über 40 Seeds bleibt die Referenzlösung erfolgreich und unter dem Schrittlimit", () => {
  for (const task of funkAll)
    for (let seed = 0; seed < 40; seed++) {
      const round = instantiateWorld(task, seed * 7919 + 13);
      const evaluation = evaluateProgram(round, task.solution);
      assert.equal(
        evaluation.status,
        "success",
        `${task.id} Seed ${seed}: ${evaluation.message}`,
      );
      assert.ok(
        runProgram(round, task.solution).ticks < stepLimitOf(task) * 0.75,
        `${task.id} Seed ${seed}`,
      );
    }
});

test("Schlimmster Fall: jeder Spruch mit jedem Schlüssel bleibt deutlich unter dem Schrittlimit der Aufgabe", () => {
  const keyed: FunkKind[] = [
    "caesar",
    "crack",
    "encrypt",
    "shiftLetter",
    "brute",
    "known",
    "crackFull",
  ];
  for (const task of funkAll) {
    const kind = funkOf(task).kind;
    const keys = keyed.includes(kind)
      ? Array.from({ length: 13 }, (_, i) => 2 * i + 1)
      : [undefined];
    let worst = 0;
    for (const message of FUNK_POOL[kind])
      for (const key of keys) {
        const words =
          kind === "find"
            ? [...new Set([...message].filter((c) => c !== " ")), "Q"]
            : kind === "vigenere" || kind === "vigenereDecrypt"
              ? VIGENERE_KEYS
              : [undefined];
        for (const word of words) {
          const setup = funkSetup(kind, message, key, false, word);
          const round: Task = {
            ...task,
            universeSetup: setup,
            inputs: setup.inputs,
            cases: undefined,
          };
          const state = runProgram(round, task.solution);
          assert.equal(
            state.status,
            "success",
            `${task.id} ${message} ${key} ${word}: ${state.message}`,
          );
          assert.deepEqual(
            state.output,
            funkExpected(setup.funk!),
            `${task.id} ${message} ${key} ${word}`,
          );
          worst = Math.max(worst, state.ticks);
        }
      }
    assert.ok(worst <= stepLimitOf(task) * 0.9, `${task.id}: ${worst}`);
  }
});

test("die Spruchpools sind gültig: Großbuchstaben, kurz, E eindeutig häufigster Buchstabe beim Knacken", () => {
  for (const [kind, pool] of Object.entries(FUNK_POOL) as [
    FunkKind,
    string[],
  ][]) {
    assert.ok(pool.length >= 6, kind);
    assert.equal(new Set(pool).size, pool.length, kind);
    for (const message of pool) {
      assert.match(message, /^[A-Z ]+$/, `${kind}: ${message}`);
      assert.ok(
        message.length >= (kind === "shiftLetter" || kind === "keyspace" ? 1 : 4) &&
          message.length <= 30,
        `${kind}: ${message}`,
      );
      assert.ok(
        !message.startsWith(" ") &&
          !message.endsWith(" ") &&
          !message.includes("  "),
        message,
      );
      if (
        [
          "crack",
          "fence",
          "palindrome",
          "brute",
          "keyspace",
          "vigenere",
          "vigenereDecrypt",
          "crackFull",
        ].includes(kind)
      )
        assert.ok(!message.includes(" "), `${kind}: ${message}`);
      if (kind === "crackFull") {
        assert.equal(mostFrequent(message), "E", message);
        assert.ok(message.length <= 8, message);
      }
      if (kind === "brute") assert.ok(message.length <= 5, message);
      if (kind === "vigenere" || kind === "vigenereDecrypt")
        assert.ok(message.length <= 6, message);
      if (kind === "encrypt" || kind === "known")
        assert.ok(message.length <= 16, message);
      if (kind === "ends") assert.notEqual(message[0], message.at(-1), message);
      if (kind === "find")
        assert.ok(
          [...message].some((c) => c !== " " && message.split(c).length > 2),
          message,
        );
      if (kind === "crack") assert.equal(mostFrequent(message), "E", message);
      if (kind === "crack") assert.ok(message.length <= 14, message);
      if (kind === "caesar") assert.ok(message.length <= 16, message);
    }
  }
  assert.ok(FUNK_POOL.crackFull.filter((m) => m.startsWith("E")).length <= 1);
  assert.ok(
    FUNK_POOL.palindrome.some(
      (m) => funkExpected(funkSetup("palindrome", m).funk!)[0] === "JA",
    ) &&
      FUNK_POOL.palindrome.some(
        (m) => funkExpected(funkSetup("palindrome", m).funk!)[0] === "NEIN",
      ),
  );
  assert.ok(FUNK_POOL.fence.some((m) => m.length % 2 === 1));
  assert.ok(FUNK_POOL.fence.some((m) => m.length % 2 === 0));
});

test("Eingaben und erwartete Antwort folgen aus dem Setup", () => {
  const sample = (kind: FunkKind, message: string, key?: number): FunkSetup =>
    funkSetup(kind, message, key).funk!;
  assert.deepEqual(funkInputs(sample("count", "AB CD")), ["AB CD"]);
  assert.deepEqual(funkExpected(sample("count", "AB CD")), [4]);
  assert.deepEqual(funkInputs(sample("reverse", "ABC DE")), ["ED CBA"]);
  assert.deepEqual(funkExpected(sample("reverse", "ABC DE")), ["ABC DE"]);
  assert.deepEqual(funkExpected(sample("position", "AZMY")), [0, 25, 12, 24]);
  assert.deepEqual(funkInputs(sample("caesar", "XYZ A", 3)), [3, "ABC D"]);
  assert.deepEqual(funkExpected(sample("caesar", "XYZ A", 3)), ["XYZ A"]);
  assert.deepEqual(funkInputs(sample("crack", "ENDE", 4)), ["IRHI"]);
  assert.deepEqual(funkExpected(sample("crack", "ENDE", 4)), [4]);
  assert.deepEqual(funkInputs(sample("fence", "HALLO")), ["HLOAL"]);
  assert.deepEqual(funkExpected(sample("fence", "HALLO")), ["HALLO"]);
  assert.equal(fenceEncrypt("HALLO"), "HLOAL");
  // Neue Funkarten der Kapitel „Der Funkraum“ und „Geheime Funksprüche“.
  const made = (
    kind: FunkKind,
    message: string,
    key?: number,
    word?: string,
  ): FunkSetup => funkSetup(kind, message, key, false, word).funk!;
  assert.deepEqual(funkExpected(made("ends", "MOND VORAUS")), ["M", "S"]);
  assert.deepEqual(funkExpected(made("vowels", "AUS DEM MOND")), [4]);
  assert.deepEqual(funkExpected(made("second", "LANDUNG")), ["LNUG"]);
  assert.deepEqual(funkInputs(made("find", "ANNA", undefined, "N")), [
    "N",
    "ANNA",
  ]);
  assert.deepEqual(funkExpected(made("find", "ANNA", undefined, "N")), [1]);
  assert.deepEqual(funkExpected(made("find", "ANNA", undefined, "X")), [-1]);
  assert.deepEqual(funkExpected(made("palindrome", "ANNA")), ["JA"]);
  assert.deepEqual(funkExpected(made("palindrome", "ERDE")), ["NEIN"]);
  assert.deepEqual(funkExpected(made("firstWord", "MOND VORAUS")), ["MOND"]);
  assert.deepEqual(funkExpected(made("firstWord", "MOND")), ["MOND"]);
  assert.deepEqual(funkInputs(made("shiftLetter", "X", 5)), [5, "X"]);
  assert.deepEqual(funkExpected(made("shiftLetter", "X", 5)), ["C"]);
  assert.deepEqual(funkInputs(made("encrypt", "AB Z", 1)), [1, "AB Z"]);
  assert.deepEqual(funkExpected(made("encrypt", "AB Z", 1)), ["BC A"]);
  assert.deepEqual(funkInputs(made("brute", "MOND", 3)), ["PRQG"]);
  const brute = funkExpected(made("brute", "MOND", 3));
  assert.equal(brute.length, 25);
  assert.equal(brute[2], "MOND");
  assert.equal(brute[0], "OQPF");
  assert.deepEqual(funkExpected(made("keyspace", "MOND")), [456976]);
  assert.deepEqual(funkInputs(made("vigenere", "AAAA", undefined, "BC")), [
    "BC",
    "AAAA",
  ]);
  assert.deepEqual(funkExpected(made("vigenere", "AAAA", undefined, "BC")), [
    "BCBC",
  ]);
  assert.deepEqual(
    funkInputs(made("vigenereDecrypt", "RAKETE", undefined, "SOL")),
    ["SOL", "JOVWHP"],
  );
  assert.deepEqual(
    funkExpected(made("vigenereDecrypt", "RAKETE", undefined, "SOL")),
    ["RAKETE"],
  );
  assert.deepEqual(funkInputs(made("known", "MOND", 3)), ["MOND", "PRQG"]);
  assert.deepEqual(funkExpected(made("known", "MOND", 3)), [3]);
  assert.deepEqual(funkInputs(made("crackFull", "ERDE", 24)), ["CPBC"]);
  assert.deepEqual(funkExpected(made("crackFull", "ERDE", 24)), ["ERDE"]);
  assert.equal(fenceEncrypt("ABCDEF"), "ACEBDF");
  assert.equal(caesarShift("ABC", -1), "ZAB");
  assert.equal(caesarShift("Z", 1), "A");
  // Die Eingaben stehen auch im Test-Task, damit read() sie liefert.
  for (const task of funkAll)
    task.cases!.forEach((item, i) => {
      const setup = item.universeSetup as RaketeSetup;
      assert.deepEqual(
        taskForCase(task, i).inputs,
        setup.inputs,
        `${task.id} Runde ${i + 1}`,
      );
      assert.deepEqual(
        setup.inputs,
        funkInputs(setup.funk!),
        `${task.id} Runde ${i + 1}`,
      );
    });
});

test("Zufallsrunden wechseln Spruch und Schlüssel und bleiben gültig", () => {
  for (const task of funkAll) {
    const seen = new Set<string>();
    const keys = new Set<number>();
    for (let seed = 0; seed < 60; seed++) {
      const setup = instantiateWorld(task, seed).universeSetup as RaketeSetup;
      seen.add(setup.funk!.message);
      if (setup.funk!.key !== undefined) keys.add(setup.funk!.key);
      assert.deepEqual(setup.inputs, funkInputs(setup.funk!));
      assert.deepEqual(
        instantiateWorld(task, seed).inputs,
        setup.inputs,
        "read() liefert die Rundeneingaben",
      );
    }
    assert.ok(seen.size >= 4, `${task.id}: ${seen.size} Sprüche`);
    if (funkOf(task).kind === "caesar" || funkOf(task).kind === "crack") {
      assert.ok(keys.size >= 8, task.id);
      assert.ok([...keys].every((key) => key >= 1 && key <= 25));
    }
  }
  // Auch ein Spruch mit Schlüssel, der über das Z hinaus verschiebt, kommt vor.
  const wraps = Array.from({ length: 60 }, (_, seed) =>
    instantiateWorld(byId("funk-caesar-entschluesseln"), seed),
  ).filter((round) => /[A-C]/.test(round.inputs![1] as string));
  assert.ok(wraps.length > 10);
});

const STELLE =
  "def stelle(buchstabe):\n    for i in range(26):\n        if text_part(alphabet(), i, i + 1) == buchstabe:\n            return i\n";
/** Caesar-Entschlüsselung mit austauschbarer Rechnung und Leerzeichen-Zweig. */
const caesar = (calc: string, space = 'klar = klar + " "') =>
  `${STELLE}schluessel = read()\ngeheim = read()\nklar = ""\nfor i in range(length(geheim)):\n    zeichen = text_part(geheim, i, i + 1)\n    if zeichen == " ":\n        ${space}\n    else:\n        neu = ${calc}\n        klar = klar + text_part(alphabet(), neu, neu + 1)\nwrite(klar)\n`;
const knacken = (rechnung: string, bedingung = "anzahl > bester") =>
  `${STELLE}geheim = read()\nhaeufigster = ""\nbester = 0\nfor i in range(length(geheim)):\n    anzahl = 0\n    for j in range(length(geheim)):\n        if text_part(geheim, j, j + 1) == text_part(geheim, i, i + 1):\n            anzahl = anzahl + 1\n    if ${bedingung}:\n        bester = anzahl\n        haeufigster = text_part(geheim, i, i + 1)\nwrite(${rechnung})\n`;
const zaun = (haelfte: string, bedingung = "haelfte + i < n") =>
  `geheim = read()\nn = length(geheim)\nhaelfte = ${haelfte}\nklar = ""\nfor i in range(haelfte):\n    klar = klar + text_part(geheim, i, i + 1)\n    if ${bedingung}:\n        klar = klar + text_part(geheim, haelfte + i, haelfte + i + 1)\nwrite(klar)\n`;
const rufzeichen = (rueckgabe: string, bis = "26") =>
  `def stelle(buchstabe):\n    for i in range(${bis}):\n        if text_part(alphabet(), i, i + 1) == buchstabe:\n            return ${rueckgabe}\nrufzeichen = read()\nfor k in range(length(rufzeichen)):\n    write(stelle(text_part(rufzeichen, k, k + 1)))\n`;

test("typische falsche Programme scheitern mit sinnvoller Meldung", () => {
  const wrong: Record<string, [string, RegExp][]> = {
    "funk-buchstaben-zaehlen": [
      ["spruch = read()\nwrite(length(spruch))\n", /Leerzeichen/],
      ["spruch = read()\nwrite(0)\n", /Anzahl stimmt noch nicht/],
      ["spruch = read()\n", /noch nichts gesendet/],
      [
        'spruch = read()\nanzahl = 0\nfor i in range(length(spruch)):\n    if text_part(spruch, i, i + 1) != " ":\n        anzahl = anzahl + 1\n        write(anzahl)\n',
        /genau eine Antwort/,
      ],
      [
        'spruch = read()\nanzahl = 0\nfor i in range(length(spruch) - 1):\n    if text_part(spruch, i, i + 1) != " ":\n        anzahl = anzahl + 1\nwrite(anzahl)\n',
        /Anzahl stimmt noch nicht/,
      ],
    ],
    "funk-umkehren": [
      ["spruch = read()\nwrite(spruch)\n", /unverändert/],
      [
        'spruch = read()\nklar = ""\nfor i in range(length(spruch)):\n    klar = klar + text_part(spruch, i, i + 1)\nwrite(klar)\n',
        /unverändert/,
      ],
      [
        'spruch = read()\nklar = ""\nfor i in range(length(spruch) - 1):\n    klar = text_part(spruch, i, i + 1) + klar\nwrite(klar)\n',
        /Zeichen/,
      ],
      [
        'spruch = read()\nklar = ""\nfor i in range(length(spruch) + 1):\n    klar = text_part(spruch, i, i + 1) + klar\nwrite(klar)\n',
        /Textbereich|hinter dem Ende/,
      ],
    ],
    "funk-position-im-alphabet": [
      [rufzeichen("i + 1"), /ab 0/],
      [rufzeichen("i", "25"), /kein Ergebnis zurückgegeben/],
      [
        "rufzeichen = read()\nwrite(length(rufzeichen))\n",
        /Zahl pro Buchstabe/,
      ],
      [
        "def stelle(buchstabe):\n    return 0\nrufzeichen = read()\nfor k in range(length(rufzeichen)):\n    write(stelle(text_part(rufzeichen, k, k + 1)))\n",
        /Stelle von/,
      ],
    ],
    "funk-caesar-entschluesseln": [
      [caesar("(stelle(zeichen) + schluessel) % 26"), /falsche Richtung/],
      [
        caesar("stelle(zeichen) - schluessel"),
        /Textbereich|innerhalb|vor dem Anfang/,
      ],
      [caesar("(stelle(zeichen) - schluessel) % 25"), /Zeichen/],
      [caesar("stelle(zeichen)"), /unverändert/],
      [caesar("(stelle(zeichen) - schluessel) % 26", "klar = klar"), /Zeichen/],
      [caesar("(stelle(zeichen) - schluessel + 1) % 26"), /Zeichen/],
    ],
    "funk-caesar-knacken": [
      [knacken('(stelle("E") - stelle(haeufigster)) % 26'), /falsche Richtung/],
      [
        knacken('(stelle(haeufigster) - stelle("A")) % 26'),
        /Schlüssel stimmt nicht/,
      ],
      [knacken('stelle(haeufigster) - stelle("E")'), /Schlüssel|Zahl/],
      [
        knacken(
          '(stelle(haeufigster) - stelle("E")) % 26',
          "anzahl >= bester + 5",
        ),
        /kein Ergebnis zurückgegeben|Zählertabelle/,
      ],
    ],
    "funk-gartenzaun": [
      ["geheim = read()\nwrite(geheim)\n", /unverändert/],
      [zaun("n / 2"), /Zeichen|range|Zahl|Wert/],
      [
        zaun("(n + n % 2) / 2", "haelfte + i <= n"),
        /Textbereich|Zeichen|hinter dem Ende/,
      ],
      [
        zaun("(n + n % 2) / 2", "True"),
        /Textbereich|Zeichen|Wert|hinter dem Ende/,
      ],
    ],
  };
  for (const [id, programs] of Object.entries(wrong)) {
    const task = byId(id);
    for (const [source, message] of programs) {
      const evaluation = verdict(task, source);
      assert.equal(evaluation.status, "error", `${id}: ${source}`);
      assert.match(
        evaluation.message,
        message,
        `${id}: ${evaluation.message}\n${source}`,
      );
    }
  }
});

test("Funkraum-Mechanik: Alphabet, keine Flugbefehle, Zielprüfung aus dem Setup", () => {
  const setup = funkSetup("caesar", "MOND", 3);
  const state = rakete.create(setup);
  assert.equal(rakete.ask(state, "alphabet", [], setup), ALPHABET);
  assert.equal(ALPHABET.length, 26);
  for (const command of ["fly", "steerLeft", "steerRight"])
    assert.throws(() => rakete.run(state, command, [], setup), /Funkraum/);
  const run = (output: (string | number)[]) =>
    rakete.goal(state, setup, { output, variables: {}, steps: 0 });
  assert.deepEqual(run(["MOND"]), []);
  assert.match(run([])[0], /noch nichts gesendet/);
  assert.match(run(["MOND", "MOND"])[0], /genau eine Antwort/);
  assert.match(run([3])[0], /muss ein Text sein/);
  assert.match(run(["MOEN"])[0], /3\. Zeichen/);
  assert.match(run(["MON"])[0], /3 Zeichen, erwartet sind 4/);
  assert.match(run([caesarShift("MOND", 3)])[0], /unverändert/);
  assert.match(run([caesarShift("MOND", 6)])[0], /falsche Richtung/);
  assert.deepEqual(
    rakete.stats!(state, setup).map((item) => item.value),
    ["4 Zeichen"],
  );
  // Der Sensor gehört nur zum Funkraum; die Flugaufgaben bieten ihn nicht an.
  assert.ok(
    raketeFlugTasks.every((task) => !task.available.includes("alphabet")),
  );
  assert.ok(
    funkAll.filter((task) => task.available.includes("alphabet")).length >= 3,
  );
  // Der Weltzustand eines Funkraums ist ein leeres Feld ohne Flug.
  const world = createState(funkAll[0]).universe as {
    field: string[];
    docked: boolean;
  };
  assert.deepEqual(world.field, []);
});

test("Hardcoding scheitert: eine feste Antwort löst nicht alle Runden", () => {
  for (const [id, hard] of [
    ["funk-buchstaben-zaehlen", "write(14)\n"],
    ["funk-umkehren", 'write("ALLES IN ORDNUNG")\n'],
    ["funk-caesar-knacken", "write(5)\n"],
    ["funk-caesar-entschluesseln", 'write("MOND IN SICHT")\n'],
  ] as const) {
    const evaluation = verdict(byId(id), hard);
    assert.equal(evaluation.status, "error", id);
    assert.ok(evaluation.passed < evaluation.total, id);
  }
});

// ---------------------------------------------------------------------------
// Funkraum-Szene ohne Browser: Zeichenflächen und Bühne sind Attrappen.
// ---------------------------------------------------------------------------

import * as THREE from "three";
import { createExecution } from "../../src/course/engine.ts";
import {
  buildFunkraum,
  wrapText,
  type FunkView,
} from "../../src/ui/course/universes/rakete3d.ts";

function fakeBrowser() {
  const drawn = new Map<string, string[]>();
  const globals = globalThis as unknown as Record<string, unknown>;
  const saved = { document: globals.document, window: globals.window };
  globals.window = { matchMedia: () => ({ matches: true }) };
  globals.document = {
    fonts: { ready: Promise.resolve() },
    createElement() {
      const canvas = { width: 0, height: 0 } as {
        width: number;
        height: number;
        id?: string;
      };
      const calls: string[] = [];
      const key = () => `${canvas.width}x${canvas.height}`;
      const ctx = new Proxy({} as Record<string, unknown>, {
        get(target, name: string) {
          if (name === "clearRect")
            return () => drawn.set(key(), ((calls.length = 0), calls));
          if (name === "fillText")
            return (text: string) => {
              calls.push(text);
              drawn.set(key(), calls);
            };
          if (name in target) return target[name];
          return () => undefined;
        },
        set(target, name: string, value) {
          target[name] = value;
          return true;
        },
      });
      return Object.assign(canvas, { getContext: () => ctx });
    },
  };
  return {
    drawn,
    restore() {
      globals.document = saved.document;
      globals.window = saved.window;
    },
  };
}

const fakeStage = () =>
  ({
    scene: new THREE.Scene(),
    render() {},
    fit() {},
  }) as unknown as Parameters<typeof buildFunkraum>[0];

test("wrapText bricht Wörter nicht und behält die Indizes", () => {
  for (const kind of Object.keys(FUNK_POOL) as FunkKind[])
    for (const message of FUNK_POOL[kind]) {
      const rows = wrapText(message, 14);
      assert.ok(rows.length <= 3, message);
      for (const row of rows) {
        assert.ok(row.text.length <= 14, message);
        assert.equal(
          message.slice(row.start, row.start + row.text.length),
          row.text,
          message,
        );
      }
      assert.equal(
        rows
          .map((row) => row.text)
          .join("")
          .replaceAll(" ", ""),
        message.replaceAll(" ", ""),
      );
    }
  assert.deepEqual(
    wrapText("SAUERSTOFF REICHT NOCH", 14).map((row) => row.text),
    ["SAUERSTOFF", "REICHT NOCH"],
  );
});

test("Funkraum-Szene: alle Aufgaben bauen auf, zeigen Eingang und Ausgabe und drehen die Scheibe", () => {
  const browser = fakeBrowser();
  try {
    for (const task of funkAll) {
      const round = instantiateWorld(task, 7);
      const setup = round.universeSetup as RaketeSetup;
      const funk = setup.funk!;
      const room = buildFunkraum(fakeStage(), {
        kind: funk.kind,
        inputs: setup.inputs!,
      });
      const message = String(setup.inputs!.at(-1));
      // Alle Zustände der Referenzlösung nacheinander überblenden.
      let shown: FunkView = { read: 0, output: [] };
      room.show(shown);
      assert.equal(room.snapshot().read, 0, task.id);
      const run = createExecution(round, round.solution);
      let steps = 0;
      for (let next = run.next(); ; next = run.next()) {
        const world = next.value as { inputIndex: number; output: unknown[] };
        const view: FunkView = {
          read: world.inputIndex,
          output: structuredClone(world.output) as FunkView["output"],
        };
        let finished = false;
        room.play(shown, view, 1, () => (finished = true));
        assert.ok(finished, "ohne Animation endet der Übergang sofort");
        shown = view;
        steps++;
        if (next.done) break;
      }
      assert.ok(steps > 3);
      const snapshot = room.snapshot();
      assert.equal(
        snapshot.read,
        message.length,
        `${task.id}: alle Zeichen gelesen`,
      );
      assert.ok(snapshot.lines.length >= 1, task.id);
      const expected = funkExpected(funk);
      const words = snapshot.lines.join(" ");
      if (
        funk.kind === "caesar" ||
        funk.kind === "reverse" ||
        funk.kind === "fence"
      )
        assert.equal(
          snapshot.lines.join(" ").replaceAll(" ", ""),
          String(expected[0]).replaceAll(" ", ""),
          task.id,
        );
      if (funk.kind === "count" || funk.kind === "crack")
        assert.equal(words, String(expected[0]), task.id);
      if (funk.kind === "position") {
        assert.equal(words, expected.join(" · "), task.id);
        assert.deepEqual(
          snapshot.marks.slice(0, expected.length),
          expected.map(String),
          task.id,
        );
      }
      if (funk.kind === "caesar")
        assert.equal(snapshot.steps, funk.key, task.id);
      if (funk.kind === "crack")
        assert.equal(snapshot.steps, funk.key, task.id);
      // Zurücksetzen zeigt wieder den leeren Zustand.
      room.show({ read: 0, output: [] });
      const reset = room.snapshot();
      assert.deepEqual(
        [reset.read, reset.lines.length, reset.steps],
        [0, 0, 0],
        task.id,
      );
    }
    // Der Funkspruch steht groß auf dem Lochstreifen: Buchstabe für Buchstabe als Text gezeichnet.
    const drawnTexts = [...browser.drawn.values()].flat();
    assert.ok(
      drawnTexts.includes("FUNKSPRUCH · EINGANG") &&
        drawnTexts.includes("ANTWORT · AUSGANG"),
    );
  } finally {
    browser.restore();
  }
});

test("alle Raketenaufgaben: Verständnisfragen ±25 % lang, keine Code-Namen in Beschreibungen, kurze Statuszeile", () => {
  for (const task of raketeTasks) {
    const lengths = task.check!.options.map((option) => option.label.length);
    const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    for (const length of lengths)
      assert.ok(
        length >= mean * 0.75 && length <= mean * 1.25,
        `${task.id}: Optionslängen ${lengths}`,
      );
    assert.doesNotMatch(
      task.description,
      /\(\)|_|[a-z]+[A-Z]/,
      `${task.id}: Beschreibung ohne Code`,
    );
    if (task.chapterId === "welt-rakete")
      for (const tip of task.tips!)
        assert.doesNotMatch(
          tip,
          /\(\)|steer_|asteroid_|station_lane/,
          `${task.id}: Tipp ohne Python`,
        );
  }
  for (const task of raketeTasks) {
    const setup = task.universeSetup as RaketeSetup;
    for (const stat of rakete.stats!(
      createState(task).universe as never,
      setup,
    ))
      assert.ok(stat.label.length <= 12, stat.label);
  }
  assert.deepEqual(byId("funk-position-im-alphabet").requirements?.types, [
    "for",
    "define",
    "return",
  ]);
  // Brückenaufgabe: Die Spur der Station darf nur einmal abgefragt werden (Weltziel statt Pflichtbaustein).
  const bridge = raketeTasks.find((task) => task.id === "rakete-spur-merken")!;
  assert.deepEqual(bridge.requirements?.types, ["while"]);
  const without = fromCode(
    "while not docked():\n    if lane() < station_lane():\n        steer_right()\n    else:\n        if lane() > station_lane():\n            steer_left()\n        else:\n            fly()\n",
    "python",
    bridge,
  );
  assert.equal(evaluateProgram(bridge, without).status, "error");
});
