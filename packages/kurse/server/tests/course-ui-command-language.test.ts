import test from "node:test";
import assert from "node:assert/strict";
import Blockly from "../../src/course/blockly.ts";
import type * as BlocklyTypes from "blockly/core";
import {
  COMMAND_LANGUAGES,
  NAME_ENTRIES,
  codeName,
  getCommandLanguage,
  localizeText,
  normalizeSource,
  readCommandLanguage,
  setCommandLanguage,
  snake,
  subscribeCommandLanguage,
  translateNames,
  writeCommandLanguage,
  type CommandLanguage,
} from "../../src/course/commandNames.ts";
import { fromCode, toCode, type Language } from "../../src/course/code.ts";
import { UNIVERSES } from "../../src/course/universes/index.ts";
import { archivedTasks, getTask, hiddenTasks, tasks } from "../../src/course/tasks.ts";
import type { Program, Task } from "../../src/course/engine.ts";
import { validateProgram } from "../../src/course/engine.ts";
import { lessonCompletions } from "../../src/course/editorSupport.ts";
import { sensorMenus } from "../../src/course/sensorMenus.ts";
import { migrateWorkspace } from "../../src/course/variables.ts";
import { programFromWorkspace, workspaceForProgram } from "../../src/course/blockProgram.ts";
import { setSensorMenus } from "../../src/ui/course/blockDefinitions.ts";
import { nutriaLevel, nutriaTasks } from "../../src/course/nutriaWerkstatt.ts";
import { taskZuLevel } from "../../src/course/levelFormat/index.ts";
import { EditorState } from "@codemirror/state";
import { CompletionContext } from "@codemirror/autocomplete";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";

const strip = (value: unknown): unknown =>
  JSON.parse(
    JSON.stringify(value, (key, item) =>
      key === "id" || (key === "negate" && item === false) ? undefined : item,
    ),
  );
const KEYWORDS = new Set([
  "if", "else", "while", "for", "def", "return", "in", "range", "and", "or", "not", "pass", "let", "const", "var",
  "function", "true", "false", "null", "print", "input", "len", "str", "int", "float", "abs", "min", "max", "sum",
]);
const ENGLISH: CommandLanguage = "en";
const GERMAN: CommandLanguage = "de";

test("Namenstabelle: jeder Befehl und Sensor jeder Welt hat einen deutschen Namen", () => {
  const table = new Map(NAME_ENTRIES.map((entry) => [entry.en, entry]));
  for (const universe of UNIVERSES) {
    for (const spec of [...universe.commands, ...universe.queries]) {
      // SQL und Automatendokument bleiben, was sie sind.
      if (["runQuery", "runAutomaton"].includes(spec.name)) continue;
      const entry = table.get(spec.name);
      assert.ok(entry, `${universe.id}: ${spec.name} fehlt in der Namenstabelle`);
      assert.equal(entry!.world, universe.id, spec.name);
    }
    const own = NAME_ENTRIES.filter((entry) => entry.world === universe.id).map((entry) => entry.en);
    const known = new Set([...universe.commands, ...universe.queries].map((spec) => spec.name));
    for (const name of own) assert.ok(known.has(name), `${universe.id}: ${name} gibt es in der Welt nicht`);
  }
});

test("Namenstabelle: deutsche Namen sind ASCII, eindeutig und kollidieren nicht mit englischen oder Schlüsselwörtern", () => {
  const german = new Map<string, string>();
  const english = new Set(NAME_ENTRIES.map((entry) => entry.en));
  for (const entry of NAME_ENTRIES) {
    assert.match(entry.de, /^[a-z][A-Za-z0-9]*$/, `${entry.en}: ${entry.de} ist kein ASCII-camelCase`);
    assert.ok(!/[äöüß]/.test(entry.de));
    assert.ok(!KEYWORDS.has(entry.de) && !KEYWORDS.has(snake(entry.de)), entry.de);
    if (entry.de !== entry.en) {
      assert.ok(!english.has(entry.de), `${entry.de} ist schon ein englischer Name`);
      // Eindeutig je Welt: „markiere“ und „spalte“ bedeuten in der Kitzrettung etwas anderes als anderswo.
      for (const welt of entry.world === "sprache" ? ["sprache"] : ["sprache", entry.world])
        assert.equal(german.get(`${welt}:${entry.de}`), undefined, `${entry.de} kommt doppelt vor`);
      german.set(`${entry.world}:${entry.de}`, entry.en);
    }
  }
});

test("die Namen aus der Vorgabe: Garten", () => {
  const expected: Record<string, [string, string]> = {
    move: ["vorwaerts", "vorwaerts"],
    left: ["links", "links"],
    right: ["rechts", "rechts"],
    collect: ["sammeln", "sammeln"],
    putDown: ["ablegen", "ablegen"],
    build: ["bauen", "bauen"],
    frontClear: ["wegFreiVorne", "weg_frei_vorne"],
    waterAhead: ["wasserVorne", "wasser_vorne"],
    iceAhead: ["eisVorne", "eis_vorne"],
    rockAhead: ["felsVorne", "fels_vorne"],
    gateClosedAhead: ["torZuVorne", "tor_zu_vorne"],
    edgeAhead: ["kanteVorne", "kante_vorne"],
    wallAhead: ["wandVorne", "wand_vorne"],
    carrotHere: ["karotteHier", "karotte_hier"],
    turnipHere: ["ruebeHier", "ruebe_hier"],
    babyHere: ["jungtierHier", "jungtier_hier"],
    nestHere: ["nestHier", "nest_hier"],
    burrowHere: ["bauHier", "bau_hier"],
    atGoal: ["amZiel", "am_ziel"],
    babyNumber: ["jungtierNummer", "jungtier_nummer"],
    backCount: ["rueckenAnzahl", "ruecken_anzahl"],
  };
  for (const [name, [js, py]] of Object.entries(expected)) {
    assert.equal(codeName(name, "javascript", GERMAN), js, name);
    assert.equal(codeName(name, "python", GERMAN), py, name);
    assert.equal(codeName(name, "javascript", ENGLISH), name);
    assert.equal(codeName(name, "python", ENGLISH), snake(name));
  }
});

/** Jede Aufgabe: Musterlösung und Startprogramm überstehen den Weg Programm → Text → Programm in jeder Kombination. */
for (const names of COMMAND_LANGUAGES)
  for (const language of ["python", "javascript"] as const)
    test(`Rundreise ${language}/${names}: alle Musterlösungen und Startprogramme aller Aufgaben`, () => {
      let checked = 0;
      for (const task of [...tasks, ...hiddenTasks] as Task[]) {
        if (task.languages && !task.languages.includes(language)) continue;
        if (["archiv", "automat"].includes(task.universe ?? "")) continue;
        for (const [label, program] of [
          ["Lösung", task.solution],
          ["Start", task.starter],
        ] as [string, Program][]) {
          if (!program?.length) continue;
          const text = toCode(program, language, names);
          const parsed = fromCode(text, language, { ...task, maxBlocks: undefined });
          assert.deepEqual(strip(parsed), strip(program), `${task.id} ${label}`);
          // Der Anzeigewechsel verliert nichts: in die andere Sprache und zurück ist derselbe Text.
          const other: CommandLanguage = names === GERMAN ? ENGLISH : GERMAN;
          assert.equal(
            translateNames(translateNames(text, language, other, task.universe ?? "garten"), language, names, task.universe ?? "garten"),
            text,
            `${task.id} ${label} Anzeigewechsel`,
          );
          checked++;
        }
      }
      assert.ok(checked > 400, `nur ${checked} Programme geprüft`);
    });

test("der Parser akzeptiert beide Sprachen, auch gemischt", () => {
  const garden = getTask("karotten-picknick") ?? (tasks[0] as Task);
  const german = "vorwaerts()\nlinks()\nsammeln()";
  const english = "move()\nleft()\ncollect()";
  const mixed = "vorwaerts()\nleft()\nsammeln()";
  const want = strip(fromCode(english, "python"));
  assert.deepEqual(strip(fromCode(german, "python")), want);
  assert.deepEqual(strip(fromCode(mixed, "python")), want);
  assert.deepEqual(strip(fromCode(german.replaceAll("()", "();"), "javascript")), want);
  assert.ok(garden);
  // Sensoren und Bedingungen: snake_case in Python, camelCase in JavaScript.
  assert.deepEqual(
    strip(fromCode("while not am_ziel():\n    vorwaerts()", "python")),
    strip(fromCode("while not at_goal():\n    move()", "python")),
  );
  assert.deepEqual(
    strip(fromCode("while (!amZiel()) {\n  vorwaerts();\n}", "javascript")),
    strip(fromCode("while (!atGoal()) {\n  move();\n}", "javascript")),
  );
  assert.deepEqual(
    strip(fromCode("if weg_frei_vorne():\n    vorwaerts()\nelse:\n    links()", "python")),
    strip(fromCode("if front_clear():\n    move()\nelse:\n    left()", "python")),
  );
});

test("Weltbefehle in allen Welten: deutsche Namen werden gelesen und erzeugt", () => {
  const checks: [string, string, string][] = [
    ["lager", "arm_rechts()\ngreifen()\nabsetzen()", "arm_right()\ngrab()\ndrop()"],
    ["rakete", "fliegen()\nlinks_lenken()", "fly()\nsteer_left()"],
    ["turtle", "gehe(50)\ndrehe_links(90)\nstift_heben()", "forward(50)\nturn_left(90)\npen_up()"],
    ["pixel", "nach_oben()\nmalen(\"rot\")\nzum_naechsten_feld()", "go_up()\npaint(\"rot\")\nnext_field()"],
  ];
  for (const [welt, german, english] of checks) {
    const task = [...tasks, ...archivedTasks].find((t) => t.universe === welt && t.available.length) as Task;
    assert.ok(task, welt);
    const a = fromCode(german, "python");
    const b = fromCode(english, "python");
    assert.deepEqual(strip(a), strip(b), welt);
    assert.equal(toCode(b, "python", GERMAN), german, welt);
    assert.equal(toCode(a, "python", ENGLISH), english, welt);
  }
});

test("Texte, Kommentare und Namen hinter einem Punkt bleiben unberührt", () => {
  assert.equal(
    normalizeSource('# vorwaerts() ist gut\nausgeben("links()")', "python"),
    '# vorwaerts() ist gut\nwrite("links()")',
  );
  assert.equal(normalizeSource("// sammeln()\nvorwaerts();", "javascript"), "// sammeln()\nmove();");
  assert.equal(normalizeSource("liste.vorwaerts(1)", "python"), "liste.vorwaerts(1)");
});

test("einzelne deutsche Wörter sind weiter gewöhnliche Variablennamen", () => {
  // „links“ und „rechts“ sind nur mit Klammer ein Befehl.
  const program = fromCode("links = 3\nrechts = links + 1\nausgeben(rechts)\nlinks()", "python");
  assert.ok(program.some((node) => node.type === "left"));
  assert.ok(program.some((node) => node.type === "set"));
  // Wer eine Funktion so nennt, meint die eigene.
  const own = fromCode("def sammeln():\n    vorwaerts()\nsammeln()", "python");
  assert.equal(own[0].type, "define");
  assert.equal(own[1].type, "call");
});

test("Befehlssprache der Anzeige: Voreinstellung Deutsch, Wechsel wirkt sofort", () => {
  const program: Program = [{ type: "move" }, { type: "collect" }, { type: "putDown" }];
  setCommandLanguage("de");
  assert.equal(getCommandLanguage(), "de");
  assert.equal(toCode(program, "python"), "vorwaerts()\nsammeln()\nablegen()");
  assert.equal(toCode(program, "javascript"), "vorwaerts();\nsammeln();\nablegen();");
  let notified = 0;
  const stop = subscribeCommandLanguage(() => notified++);
  setCommandLanguage("en");
  assert.equal(toCode(program, "python"), "move()\ncollect()\nput_down()");
  assert.equal(toCode(program, "javascript"), "move();\ncollect();\nputDown();");
  assert.equal(notified, 1);
  setCommandLanguage("en");
  assert.equal(notified, 1);
  stop();
  setCommandLanguage("de");
});

test("die Wahl wird je Konto gemerkt; ohne Eintrag gilt Deutsch", () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  };
  assert.equal(readCommandLanguage("u1", storage), "de");
  writeCommandLanguage("u1", "en", storage);
  assert.equal(readCommandLanguage("u1", storage), "en");
  assert.equal(readCommandLanguage("u2", storage), "de");
  assert.equal(readCommandLanguage(undefined, storage), "de");
  store.set("nutrotto:u3:commandLanguage", "klingonisch");
  assert.equal(readCommandLanguage("u3", storage), "de");
});

test("Meldungen nennen die Befehle in der eingestellten Sprache", () => {
  const message = (source: string, language: Language) => {
    try {
      fromCode(source, language, tasks[0] as Task);
    } catch (error) {
      return (error as Error).message;
    }
    return "";
  };
  setCommandLanguage("de");
  assert.match(message("vorwaerts\n", "python"), /vorwaerts\(\)/);
  assert.match(message("while not atgoal():\n    vorwaerts()", "python"), /Meinst du am_ziel\(\)/);
  assert.match(message("wite(1)", "python"), /Meinst du ausgeben\(\)/);
  assert.match(message("vorwaertz();", "javascript"), /Meinst du vorwaerts\(\)/);
  setCommandLanguage("en");
  assert.match(message("move\n", "python"), /move\(\)/);
  assert.match(message("while not atgoal():\n    move()", "python"), /Meinst du at_goal\(\)/);
  assert.match(message("wite(1)", "python"), /Meinst du write\(\)/);
  setCommandLanguage("de");
  // Fließtext mit Namen in Klammern wird übersetzt, andere Wörter bleiben.
  assert.equal(
    localizeText("Nutze front_clear() und move(); links (rechts) bleibt.", "de"),
    "Nutze weg_frei_vorne() und vorwaerts(); links (rechts) bleibt.",
  );
  assert.equal(localizeText("Nutze wegFreiVorne() oder vorwaerts()", "en"), "Nutze frontClear() oder move()");
});

for (const language of ["python", "javascript"] as const)
  test(`Editor schlägt Namen in der Befehlssprache vor (${language})`, async () => {
    const task = getTask("expedition-wechselufer") as Task;
    const labels = async (names: CommandLanguage, doc: string) => {
      const state = EditorState.create({
        doc,
        extensions: [language === "python" ? python() : javascript()],
      });
      const result = await lessonCompletions(task, language, names)(new CompletionContext(state, doc.length, true));
      return result?.options.map((option) => option.label) ?? [];
    };
    const german = language === "python" ? ["vorwaerts", "bauen", "benutzen"] : ["vorwaerts", "bauen", "benutzen"];
    for (const name of german) assert.ok((await labels("de", "")).includes(name), name);
    assert.ok(!(await labels("de", "")).includes("move"));
    assert.ok((await labels("en", "")).includes("move"));
    const sensors = language === "python" ? ["wasser_vorne", "schalter_vorne", "weg_frei_vorne"] : ["wasserVorne", "schalterVorne", "wegFreiVorne"];
    for (const name of sensors) assert.ok((await labels("de", language === "python" ? "if " : "if (")).includes(name), name);
    assert.ok(!(await labels("de", language === "python" ? "if " : "if (")).includes(language === "python" ? "water_ahead" : "waterAhead"));
  });

test("Sensor-Menüs wachsen mit dem Kurs und werden nie kleiner", () => {
  const menu = (shown: string[], extra = {}) => sensorMenus(shown, extra);
  assert.deepEqual([...menu(["move", "if"]).ahead], ["path", "carrot"]);
  assert.deepEqual([...menu(["move", "if"]).here], ["goal"]);
  assert.ok(menu(["move", "if", "build"]).ahead.has("water"));
  assert.ok(!menu(["move", "if"]).ahead.has("water"));
  assert.ok(menu(["move", "if", "interact"]).ahead.has("switch"));
  assert.ok(!menu(["move", "if", "interact"]).ahead.has("station"));
  assert.ok(menu(["move", "if", "interact"], { stations: [{}] }).ahead.has("station"));
  // Ein Menü ohne einzelne Einträge zeigt alle seine Einträge, mit einzelnen nur diese.
  assert.ok(menu(["if", "senseAhead"]).ahead.has("rock"));
  const some = menu(["if", "senseAhead", "ice", "senseHere", "nestHere"]);
  assert.ok(some.ahead.has("ice") && !some.ahead.has("rock") && !some.ahead.has("gateShut"));
  assert.ok(some.here.has("nestHere") && !some.here.has("babyHere"));
  // Wächst der Vorrat, wächst das Menü (nur ergänzen).
  const order = [
    ["if"],
    ["if", "build"],
    ["if", "build", "interact"],
    ["if", "build", "interact", "senseAhead", "ice"],
    ["if", "build", "interact", "senseAhead", "ice", "rock", "senseHere", "nestHere"],
  ];
  let before = new Set<string>();
  for (const shown of order) {
    const now = new Set([...menu(shown).ahead, ...menu(shown).here]);
    for (const entry of before) assert.ok(now.has(entry), `${entry} verschwindet bei ${shown.join(",")}`);
    before = now;
  }
});

test("Kurs: die Menüs der Garten-Pflichtaufgaben werden von Aufgabe zu Aufgabe nie kleiner", () => {
  // „Im Dunkeln“ (Vertiefen) hat einen eigenen Vorrat und gehört nicht zur Folge der Gartenkapitel.
  const garden = tasks.filter(
    (task) => !task.universe && task.chapterId !== "welt-garten-dunkel" && task.role === "core" && task.available.includes("if"),
  );
  assert.ok(garden.length > 20);
  let before = new Set<string>();
  const growth: string[] = [];
  for (const task of garden) {
    const menus = sensorMenus(task.toolbox ?? task.available, task);
    const now = new Set([...menus.ahead, ...menus.here]);
    for (const entry of before) assert.ok(now.has(entry), `${task.id}: „${entry}“ verschwindet wieder aus dem Menü`);
    if (now.size > before.size) growth.push(`${task.id}:+${[...now].filter((entry) => !before.has(entry)).join("+")}`);
    before = now;
    // Jeder Eintrag, den die Musterlösung braucht, ist im Menü der Aufgabe.
    const used = JSON.stringify(task.solution);
    for (const sensor of ["water", "switch", "station", "ice", "rock", "gateShut"])
      if (new RegExp(`"(?:sensor|condition)":"${sensor}"`).test(used))
        assert.ok(menus.ahead.has(sensor), `${task.id}: ${sensor} fehlt im Menü`);
  }
  // Das Menü wächst wirklich (nicht schon in der ersten Aufgabe vollständig).
  assert.ok(growth.length >= 2, growth.join(" "));
});

test("Sensor-Dropdown im Blockly-Block zeigt nur eingeführte Einträge, der gesetzte Wert bleibt gültig", async () => {
  await import("../../src/ui/course/blockDefinitions.ts");
  const workspace = new Blockly.Workspace();
  try {
    const block = workspace.newBlock("nut_senseAhead");
    const field = block.getField("AHEAD") as BlocklyTypes.FieldDropdown;
    const values = (shown: boolean) => field.getOptions(shown ? false : true).map((option) => String(option[1]));
    // Ohne Aufgabe: alles.
    assert.ok(values(true).includes("rock"));
    setSensorMenus(workspace, { ahead: new Set(["path", "carrot"]), here: new Set(["goal"]) });
    assert.deepEqual(values(true), ["path", "carrot"]);
    // Der Wert, der gerade im Block steht, bleibt wählbar und gültig.
    block.setFieldValue("rock", "AHEAD");
    assert.equal(block.getFieldValue("AHEAD"), "rock");
    assert.ok(values(true).includes("rock"));
    // Alle Einträge kann das Laden setzen, auch wenn das Menü sie (noch) nicht anbietet.
    assert.ok(values(false).includes("gateShut"));
    const here = workspace.newBlock("nut_senseHere");
    here.setFieldValue("goal", "HERE");
    const hereField = here.getField("HERE") as BlocklyTypes.FieldDropdown;
    assert.deepEqual(hereField.getOptions(false).map((o) => String(o[1])), ["goal"]);
  } finally {
    workspace.dispose();
  }
});

test("alte Sensor-Blöcke werden beim Laden zu den neuen Menü-Blöcken", () => {
  const legacy = (blocks: object[]) => ({
    blocks: { languageVersion: 0, blocks: [{ type: "nut_start", inputs: { BODY: { block: chain(blocks) } } }] },
  });
  const chain = (items: object[]): object => {
    const [first, ...rest] = items as { next?: unknown }[];
    return rest.length ? { ...first, next: { block: chain(rest) } } : first;
  };
  const iff = (condition: object) => ({
    type: "nut_if",
    inputs: { CONDITION: { block: condition } },
  });
  const cases: [object, string, string, string][] = [
    [{ type: "nut_sensor", fields: { SENSOR: "path" } }, "nut_senseAhead", "AHEAD", "path"],
    [{ type: "nut_sensor", fields: { SENSOR: "carrot" } }, "nut_senseAhead", "AHEAD", "carrot"],
    [{ type: "nut_sensor", fields: { SENSOR: "goal" } }, "nut_senseHere", "HERE", "goal"],
    [{ type: "nut_waterSensor" }, "nut_senseAhead", "AHEAD", "water"],
    [{ type: "nut_switchSensor" }, "nut_senseAhead", "AHEAD", "switch"],
    [{ type: "nut_stationSensor" }, "nut_senseAhead", "AHEAD", "station"],
  ];
  for (const [old, type, field, value] of cases) {
    const migrated = migrateWorkspace(legacy([iff(old)])) as any;
    const condition = migrated.blocks.blocks[0].inputs.BODY.block.inputs.CONDITION.block;
    assert.equal(condition.type, type);
    assert.equal(condition.fields[field], value);
    // Alt und neu bedeuten dasselbe Programm.
    assert.deepEqual(
      strip(programFromWorkspace(legacy([iff(old)]) as any)),
      strip(programFromWorkspace(migrated)),
    );
  }
});

test("verlustfrei: jeder Sensor wird als Menü-Block geschrieben und wieder gelesen", () => {
  const sensors = ["path", "carrot", "goal", "water", "switch", "station", "ice", "rock", "gateShut", "edge", "wall", "carrotHere", "turnipHere", "babyHere", "nestHere", "burrowHere"] as const;
  for (const sensor of sensors) {
    const program: Program = [{ type: "if", condition: sensor, then: [{ type: "move" }], otherwise: [] }];
    const workspace = workspaceForProgram(program);
    const json = JSON.stringify(workspace);
    assert.ok(/nut_sense(Ahead|Here)/.test(json), sensor);
    assert.ok(!/nut_(sensor|waterSensor|switchSensor|stationSensor)\b/.test(json), sensor);
    assert.deepEqual(strip(programFromWorkspace(workspace)), strip(program), sensor);
    for (const names of COMMAND_LANGUAGES)
      for (const language of ["python", "javascript"] as const)
        assert.deepEqual(
          strip(fromCode(toCode(program, language, names), language)),
          strip(program),
          `${sensor} ${language} ${names}`,
        );
  }
});

test("Einträge einzelner Menüs gehören zum Vorrat: eine Aufgabe sperrt, was ihr Menü nicht kennt", () => {
  const base = getTask("expedition-wechselufer") as Task;
  const task: Task = { ...base, available: [...base.available.filter((b) => b !== "senseAhead"), "senseAhead", "ice"] };
  assert.doesNotThrow(() => validateProgram([{ type: "if", condition: "ice", then: [], otherwise: [] }], task));
  assert.throws(() => validateProgram([{ type: "if", condition: "rock", then: [], otherwise: [] }], task), /noch nicht/);
  const all: Task = { ...base, available: [...base.available.filter((b) => b !== "senseAhead"), "senseAhead"] };
  assert.doesNotThrow(() => validateProgram([{ type: "if", condition: "rock", then: [], otherwise: [] }], all));
});

test("Nutria-Werkstatt: das Startprogramm ist die Musterlösung, die Prüfungen nutzen die echte Lösung", () => {
  assert.equal(nutriaTasks.length, nutriaLevel.length);
  assert.ok(nutriaTasks.length >= 10, "Beispiele der Werkstatt, darunter „Nur Nutrottos Sicht“");
  for (const task of nutriaTasks) {
    assert.ok(task.starter.length > 0, task.id);
    assert.deepEqual(strip(task.starter), strip(task.solution), task.id);
  }
  for (const doc of nutriaLevel) assert.equal(doc.starter, doc.solution, doc.id);
});

test("Levelformat: Export deutsch, Import beider Sprachen", () => {
  for (const task of nutriaTasks) {
    const doc = taskZuLevel(task) as { solution: string; starter?: string };
    assert.ok(/vorwaerts|links|rechts|sammeln|ablegen|bauen/.test(doc.solution), task.id);
    assert.ok(!/\b(move|left|right|collect|put_down|build)\(/.test(doc.solution), task.id);
  }
  const english = nutriaLevel[0].solution;
  const parsed = fromCode(english, "python");
  const german = toCode(parsed, "python", "de");
  assert.deepEqual(strip(fromCode(german, "python")), strip(parsed));
});
