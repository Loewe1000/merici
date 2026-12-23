import { parse } from "acorn";
import {
  validateProgram,
  ProgramValidationError,
  validName,
  type Program,
  type Instruction,
  type Expression,
  type Condition,
  type BinaryOperator,
  type Task,
} from "./engine.ts";
import {
  getUniverse,
  UNIVERSES,
  universeVocabulary,
} from "./universes/index.ts";
import {
  codeName,
  getCommandLanguage,
  knownNames,
  localizeText,
  normalizeSource,
  type CommandLanguage,
} from "./commandNames.ts";

export type Language = "javascript" | "python";
/** Every editor language besides blocks; SQL and automata belong to their worlds. */
export type TextLanguage = Language | "sql" | "automaton";
/** An SQL task program is a single world command carrying the query text. */
export const SQL_COMMAND = "runQuery";
/** An automaton task program is a single world command carrying the automaton as JSON. */
export const AUTOMATON_COMMAND = "runAutomaton";
/** Document languages whose whole source is the argument of one world command. */
const documentCommands: Partial<Record<TextLanguage, string>> = {
  sql: SQL_COMMAND,
  automaton: AUTOMATON_COMMAND,
};
const sensors = {
  javascript: {
    path: "frontClear",
    carrot: "carrotAhead",
    goal: "atGoal",
    water: "waterAhead",
    switch: "switchAhead",
    station: "stationAhead",
    ice: "iceAhead",
    rock: "rockAhead",
    gateShut: "gateClosedAhead",
    edge: "edgeAhead",
    wall: "wallAhead",
    carrotHere: "carrotHere",
    turnipHere: "turnipHere",
    babyHere: "babyHere",
    nestHere: "nestHere",
    burrowHere: "burrowHere",
  },
  python: {
    path: "front_clear",
    carrot: "carrot_ahead",
    goal: "at_goal",
    water: "water_ahead",
    switch: "switch_ahead",
    station: "station_ahead",
    ice: "ice_ahead",
    rock: "rock_ahead",
    gateShut: "gate_closed_ahead",
    edge: "edge_ahead",
    wall: "wall_ahead",
    carrotHere: "carrot_here",
    turnipHere: "turnip_here",
    babyHere: "baby_here",
    nestHere: "nest_here",
    burrowHere: "burrow_here",
  },
};
/** Name eines Gartensensors in Code-Sprache und Befehlssprache. */
const sensorName = (
  sensor: Condition,
  language: Language,
  names: CommandLanguage,
) => codeName(sensors.javascript[sensor], language, names);
export function expressionCode(
  value: Expression,
  language: Language,
  names: CommandLanguage = getCommandLanguage(),
): string {
  const recurse = (inner: Expression) => expressionCode(inner, language, names);
  if (Array.isArray(value)) return `[${value.map(recurse).join(", ")}]`;
  if (typeof value !== "object")
    return typeof value === "boolean"
      ? language === "python"
        ? value
          ? "True"
          : "False"
        : String(value)
      : JSON.stringify(value);
  if (value.kind === "var") return value.name;
  if (value.kind === "sensor")
    return `${sensorName(value.sensor, language, names)}()`;
  if (value.kind === "query")
    return `${codeName(value.name, language, names)}(${value.args.map(recurse).join(", ")})`;
  if (value.kind === "call")
    return `${value.name}(${value.args.map(recurse).join(", ")})`;
  if (value.kind === "not")
    return `${language === "python" ? "not " : "!"}(${recurse(value.value)})`;
  if (value.kind === "binary") {
    const op =
      language === "javascript"
        ? ({ and: "&&", or: "||", "==": "===", "!=": "!==" }[
            value.op as "and"
          ] ?? value.op)
        : value.op;
    return `(${recurse(value.left)} ${op} ${recurse(value.right)})`;
  }
  return `${codeName(value.name, language, names)}(${value.args.map(recurse).join(", ")})`;
}
const conditionCode = (
  value: Condition | Expression,
  language: Language,
  names: CommandLanguage,
) =>
  typeof value === "string" && Object.hasOwn(sensors.python, value)
    ? `${sensorName(value as Condition, language, names)}()`
    : expressionCode(value, language, names);

/** Emit readable teaching code; no generated source is executed. */
export function toCode(
  program: Program,
  language: TextLanguage,
  names: CommandLanguage = getCommandLanguage(),
): string {
  const documentCommand = documentCommands[language];
  if (language === "sql" || language === "automaton") {
    const query = program.find(
      (node): node is Extract<Instruction, { type: "do" }> =>
        node.type === "do" && node.name === documentCommand,
    );
    return typeof query?.args[0] === "string" ? query.args[0] : "";
  }
  const lines: string[] = [];
  const js = language === "javascript";
  const expr = (value: Expression) => expressionCode(value, language, names);
  const emit = (nodes: Program, depth: number, declared: Set<string>) => {
    const pad = "    ".repeat(depth),
      suffix = js ? ";" : "";
    const block = (header: string, body: Program, locals = declared) => {
      lines.push(`${pad}${header}${js ? " {" : ":"}`);
      if (!body.length && !js) lines.push(`${pad}    pass`);
      else emit(body, depth + 1, locals);
      if (js) lines.push(`${pad}}`);
    };
    for (const node of nodes) {
      if (
        node.type === "move" ||
        node.type === "left" ||
        node.type === "right" ||
        node.type === "collect" ||
        node.type === "build" ||
        node.type === "interact" ||
        node.type === "putDown"
      )
        lines.push(
          `${pad}${codeName(node.type, language, names)}()${suffix}`,
        );
      else if (node.type === "repeat")
        block(
          js
            ? `for (let _repeat${depth} = 0; _repeat${depth} < ${expr(node.count)}; _repeat${depth}++)`
            : `for _ in range(${expr(node.count)})`,
          node.body,
        );
      else if (node.type === "if") {
        block(
          js
            ? `if (${conditionCode(node.condition, language, names)})`
            : `if ${conditionCode(node.condition, language, names)}`,
          node.then,
        );
        if (node.otherwise.length) block("else", node.otherwise);
      } else if (node.type === "while") {
        const value = conditionCode(node.condition, language, names),
          condition = node.negate
            ? js
              ? `!(${value})`
              : `not (${value})`
            : value;
        block(js ? `while (${condition})` : `while ${condition}`, node.body);
      } else if (node.type === "for") {
        const step = node.step ?? 1;
        const comparison =
          typeof step === "number"
            ? `${node.name} ${step < 0 ? ">" : "<"} ${expr(node.end)}`
            : `${expr(step)} > 0 ? ${node.name} < ${expr(node.end)} : ${node.name} > ${expr(node.end)}`;
        block(
          js
            ? `for (let ${node.name} = ${expr(node.start)}; ${comparison}; ${node.name} += ${expr(step)})`
            : `for ${node.name} in range(${expr(node.start)}, ${expr(node.end)}${node.step === undefined ? "" : `, ${expr(step)}`})`,
          node.body,
        );
        declared.add(node.name);
      } else if (node.type === "define")
        block(
          js
            ? `function ${node.name}(${node.params.join(", ")})`
            : `def ${node.name}(${node.params.join(", ")})`,
          node.body,
          new Set(node.params),
        );
      else if (node.type === "call")
        lines.push(
          `${pad}${node.name}(${node.args.map(expr).join(", ")})${suffix}`,
        );
      else if (node.type === "return")
        lines.push(
          `${pad}return${node.value === undefined ? "" : ` ${expr(node.value)}`}${suffix}`,
        );
      else if (node.type === "do")
        lines.push(
          `${pad}${codeName(node.name, language, names)}(${node.args.map(expr).join(", ")})${suffix}`,
        );
      else if (node.type === "set") {
        lines.push(
          `${pad}${js && !declared.has(node.name) ? "let " : ""}${node.name} = ${expr(node.value)}${suffix}`,
        );
        declared.add(node.name);
      } else if (node.type === "change")
        lines.push(`${pad}${node.name} += ${expr(node.value)}${suffix}`);
      else if (node.type === "write")
        lines.push(
          `${pad}${codeName("write", language, names)}(${expr(node.value)})${suffix}`,
        );
      else if (node.type === "append")
        lines.push(
          `${pad}${node.name}.${js ? "push" : "append"}(${expr(node.value)})${suffix}`,
        );
      else if (node.type === "setItem") {
        const value = node.value as any;
        // liste[i] = liste[i] + x reads back as liste[i] += x.
        const inPlace =
          value?.kind === "binary" &&
          (value.op === "+" || value.op === "-") &&
          value.left?.kind === "builtin" &&
          value.left.name === "item" &&
          value.left.args?.[0]?.kind === "var" &&
          value.left.args[0].name === node.name &&
          JSON.stringify(value.left.args[1]) === JSON.stringify(node.index);
        lines.push(
          inPlace
            ? `${pad}${node.name}[${expr(node.index)}] ${value.op}= ${expr(value.right)}${suffix}`
            : `${pad}${node.name}[${expr(node.index)}] = ${expr(node.value)}${suffix}`,
        );
      }
    }
  };
  emit(program, 0, new Set());
  return lines.join("\n");
}
export class CodeError extends Error {
  readonly code = "syntax";
  readonly line: number;
  /** Documents (SQL, automata) have no lines worth naming. */
  constructor(message: string, line: number, numbered = true) {
    super(numbered ? `Zeile ${line}: ${message}` : message);
    this.name = "CodeError";
    this.line = line;
  }
}
/** Validate a one-command document; its errors name no line. */
function validateDocument(program: Program, task?: Task) {
  try {
    validateProgram(program, task);
  } catch (error) {
    if (error instanceof ProgramValidationError)
      throw new ProgramValidationError(
        error.message.replace(/^Zeile \d+: /, ""),
        error.code,
      );
    throw error;
  }
}
export function fromCode(
  source: string,
  language: TextLanguage,
  task?: Task,
): Program {
  if (language === "sql") {
    if (typeof source !== "string" || source.length > 4000)
      throw new CodeError(
        "Die Abfrage ist zu lang (höchstens 4000 Zeichen).",
        1,
        false,
      );
    if (!source.trim())
      throw new CodeError(
        "Schreibe eine Abfrage, z. B. SELECT * FROM tiere.",
        1,
        false,
      );
    const program: Program = [
      { type: "do", name: SQL_COMMAND, args: [source.trim()], id: "line:1" },
    ];
    validateDocument(program, task);
    return program;
  }
  if (language === "automaton") {
    if (typeof source !== "string" || source.length > 20000)
      throw new CodeError("Der Automat ist zu groß.", 1, false);
    let parsed: unknown;
    try {
      parsed = JSON.parse(source);
    } catch {
      throw new CodeError(
        "Der Automat ist unvollständig gespeichert. Lege einen Zustand an.",
        1,
        false,
      );
    }
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !Array.isArray((parsed as { states?: unknown }).states)
    )
      throw new CodeError(
        "Der Automat braucht mindestens einen Zustand.",
        1,
        false,
      );
    const program: Program = [
      { type: "do", name: AUTOMATON_COMMAND, args: [source], id: "line:1" },
    ];
    validateDocument(program, task);
    return program;
  }
  if (typeof source !== "string" || source.length > 50000)
    throw new CodeError(
      "Das Programm ist zu lang (höchstens 50.000 Zeichen).",
      1,
    );
  // Without a task (tests, previews) every world name is known; names are unique.
  vocabulary = universeVocabulary(
    task ? [getUniverse(task.universe)] : UNIVERSES,
  );
  plainRepeatOnly =
    !!task?.available.includes("repeat") && !task.available.includes("for");
  spelling = {
    language,
    garden: !task?.universe || task.universe === "garten",
    universe: task ? (task.universe ?? "garten") : undefined,
  };
  try {
    // Deutsche und englische Namen sind gleichwertig; geparst wird die kanonische Schreibweise.
    const program =
      language === "javascript"
        ? parseJS(normalizeSource(source, language, spelling.universe))
        : parsePython(normalizeSource(source, language, spelling.universe));
    checkSpelling(program);
    validateProgram(program, task);
    return program;
  } catch (error) {
    // Meldungen nennen Befehle in der Befehlssprache des Kindes.
    if (error instanceof Error)
      error.message = localizeText(error.message, getCommandLanguage(), spelling.universe);
    throw error;
  } finally {
    vocabulary = universeVocabulary([]);
    plainRepeatOnly = false;
  }
}
/** World names of the task being parsed; set only during a synchronous parse. */
let vocabulary = universeVocabulary([]);
/** Language and world of the current parse, for spelling suggestions. */
let spelling: { language: Language; garden: boolean; universe?: string } = {
  language: "python",
  garden: true,
};
/** Edit distance where swapping two neighbouring letters counts once. */
function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)),
  );
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}
/** The known name a misspelt one most likely means, in the current language. */
function spellingSuggestion(
  name: string,
  own: string[] = [],
): string | undefined {
  const { language, universe } = spelling;
  // Beide Sprachen sind erlaubt; vorgeschlagen wird der Name in der eingestellten Befehlssprache.
  const known = [
    ...own.map((item) => ({ name: item, show: item })),
    ...knownNames(universe)
      .filter((item) => item.code === language)
      .map((item) => ({
        name: item.name,
        show: codeName(item.canonical, language, getCommandLanguage()),
      })),
  ];
  const plain = (text: string) => text.toLowerCase().replaceAll("_", "");
  let best: string | undefined;
  let distance = Infinity;
  for (const candidate of known) {
    if (candidate.name === name) return undefined;
    let d = editDistance(plain(name), plain(candidate.name));
    // Different first letters are rarely a typo (alert is not left).
    if (d > 1 && plain(name)[0] !== plain(candidate.name)[0]) d = Infinity;
    if (d < distance) [best, distance] = [candidate.show, d];
  }
  return distance <= (name.length < 5 ? 1 : 2) ? best : undefined;
}
const unknownHint = (name: unknown, own: string[] = []) => {
  if (typeof name !== "string") return undefined;
  const match = spellingSuggestion(name, own);
  return match ? `„${name}“ kenne ich nicht. Meinst du ${match}()?` : undefined;
};
/** Calls of names that are neither defined nor known, checked before the lesson rules. */
function checkSpelling(program: Program) {
  const defined = new Set<string>();
  const calls: [string, string][] = [];
  const walk = (value: unknown, id: string) => {
    if (!value || typeof value !== "object") return;
    const node = value as Record<string, unknown>;
    const here = typeof node.id === "string" ? node.id : id;
    if (node.type === "define" && typeof node.name === "string")
      defined.add(node.name);
    if (
      (node.type === "call" || node.kind === "call") &&
      typeof node.name === "string"
    )
      calls.push([node.name, here]);
    for (const child of Object.values(node)) walk(child, here);
  };
  walk(program, "line:1");
  for (const [name, id] of calls) {
    const hint = !defined.has(name) && unknownHint(name, [...defined]);
    if (hint) throw new CodeError(hint, Number(id.match(/\d+/)?.[0] ?? 1));
  }
}
/**
 * A counting loop whose counter is never used is a plain repetition in lessons
 * that offer „wiederhole“ but not yet the counting loop (any counter name).
 */
let plainRepeatOnly = false;
const jsSensors: Record<string, Condition> = {
  frontClear: "path",
  carrotAhead: "carrot",
  onCarrot: "carrot",
  atGoal: "goal",
  waterAhead: "water",
  switchAhead: "switch",
  stationAhead: "station",
  iceAhead: "ice",
  rockAhead: "rock",
  gateClosedAhead: "gateShut",
  edgeAhead: "edge",
  wallAhead: "wall",
  carrotHere: "carrotHere",
  turnipHere: "turnipHere",
  babyHere: "babyHere",
  nestHere: "nestHere",
  burrowHere: "burrowHere",
};
const jsBuiltins = new Set([
  "read",
  "length",
  "item",
  "number",
  "textPart",
  "collected",
  "babyNumber",
  "backCount",
]);
const actions = new Set([
  "move",
  "left",
  "right",
  "collect",
  "build",
  "interact",
  "putDown",
]);
/** The amount for „ändere … um“ when a program counts down with -=. */
const negated = (value: Expression): Expression =>
  typeof value === "number"
    ? -value
    : { kind: "binary", op: "-", left: 0, right: value };
function containsName(value: unknown, name: string): boolean {
  if (!value || typeof value !== "object") return false;
  if (
    "kind" in value &&
    value.kind === "var" &&
    "name" in value &&
    value.name === name
  )
    return true;
  return Object.values(value).some((child) => containsName(child, name));
}
function sensorCondition(expression: Expression): Condition | Expression {
  return typeof expression === "object" &&
    !Array.isArray(expression) &&
    expression.kind === "sensor"
    ? expression.sensor
    : expression;
}
/** Open minus closed curly braces outside strings and comments. */
function braceBalance(source: string): number {
  const code = source.replace(
    /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\/\/.*$/gm,
    "",
  );
  return (code.match(/\{/g)?.length ?? 0) - (code.match(/\}/g)?.length ?? 0);
}
/** Line of the last „{“ that is never closed. */
function unclosedBrace(lines: string[]): number {
  const open: number[] = [];
  lines.forEach((text, index) => {
    for (const char of text.replace(
      /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\/\/.*$/g,
      "",
    ))
      if (char === "{") open.push(index + 1);
      else if (char === "}") open.pop();
  });
  return open.at(-1) ?? lines.length;
}
/** A targeted message for frequent JavaScript slips, else the general one. */
function jsSyntaxHint(
  line: string,
  unclosedAtEnd: boolean,
  error?: any,
): string {
  const declared = String(error?.message ?? "").match(
    /Identifier '([\wÄÖÜäöüß]+)' has already been declared/,
  );
  if (declared)
    return `„${declared[1]}“ ist schon mit let angelegt. Ändere den Wert ohne let: ${declared[1]} = …;`;
  const hints: [RegExp, string][] = [
    [/^\s*#/, "Kommentare beginnen in JavaScript mit //."],
    [/(?<![\wÄÖÜäöüß])and(?![\wÄÖÜäöüß])/, "In JavaScript heißt UND: &&."],
    [/(?<![\wÄÖÜäöüß])or(?![\wÄÖÜäöüß])/, "In JavaScript heißt ODER: ||."],
    [/(?<![\wÄÖÜäöüß])not(?![\wÄÖÜäöüß])/, "In JavaScript steht ! statt not."],
    [
      /^\s*(?:if|while)\s*[^\s(]/,
      "Nach if und while steht die Bedingung in runden Klammern.",
    ],
    [
      /^\s*(?:If|While|For|Function|Let|Return|Else)(?![\wÄÖÜäöüß])/,
      "Schlüsselwörter wie if, while, for und function schreibst du klein.",
    ],
    [
      /function\s+[A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*\s*\{/,
      "Nach dem Namen stehen runde Klammern: function name() {",
    ],
    [
      /:\s*$/,
      "In JavaScript steht nach if, while und function kein Doppelpunkt, sondern ein Block { … }.",
    ],
  ];
  for (const [pattern, message] of hints)
    if (pattern.test(line)) return message;
  if (unclosedAtEnd) return "Es fehlt eine schließende Klammer }.";
  if (/^\s*}/.test(line) && /Unexpected token/.test(error?.message ?? ""))
    return "Hier steht eine } zu viel.";
  return "Prüfe Klammern, Semikolons und die Schreibweise der Befehle.";
}
/** A targeted message for a Python line no statement form matches. */
function pythonLineHint(text: string): string {
  const name = text.match(/^([A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*)/)?.[1] ?? "";
  const hints: [RegExp, string][] = [
    [/;\s*$/, "In Python steht am Zeilenende kein Semikolon."],
    [
      /^[A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß\[\] ]*(?:\*|\/|%|\*\*|\/\/)=/,
      "Nutze = zum Zuweisen, += oder -= zum Ändern. Sonst rechnest du aus und weist zu, z. B. x = x * 2 oder x = x % 2.",
    ],
    [/^[A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*\s*[+-]=\s*$/, "Hinter += oder -= fehlt der Wert."],
    [
      /^[A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*\.(?!append\()[\wÄÖÜäöüß]+\(/,
      "Punkt-Befehle wie liste.sort() gibt es hier nicht; nur liste.append(…).",
    ],
    [
      /^(?:break|continue)$/,
      `„${name}“ gibt es hier nicht. Beende eine Schleife über ihre Bedingung.`,
    ],
    [/^(?:True|False|None)$/, `„${name}“ allein ist kein Befehl.`],
    [
      /^(?:if|while|for|def|else)(?![\wÄÖÜäöüß]).*\{\s*$/,
      "In Python gibt es keine geschweiften Klammern. Die Zeile endet mit einem Doppelpunkt, der Rumpf ist eingerückt.",
    ],
    [
      /^(?:If|While|For|Def|Else|Elif|Return)(?![\wÄÖÜäöüß])/,
      `„${name}“ schreibst du klein: ${name.toLowerCase()}.`,
    ],
    [/^[A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*\s*--$/, `Zum Verringern schreibst du ${name} += -1.`],
    [/^[A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*\s*\+\+$/, `Zum Erhöhen schreibst du ${name} += 1.`],
    [/^[A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*\.push\(/, `In Python heißt es ${name}.append(…).`],
    [/^\/\//, "Kommentare beginnen in Python mit #."],
    [
      /^(?:import|from)(?![\wÄÖÜäöüß])/,
      "Importe gibt es hier nicht; alle Befehle sind schon da.",
    ],
    [
      /^(?:let|var|const)(?![\wÄÖÜäöüß])/,
      "In Python schreibst du Variablen ohne let: punkte = 0.",
    ],
    [/^function(?![\wÄÖÜäöüß])/, "In Python beginnt eine Funktion mit def name():."],
    [/^[A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*\([^)]*$/, "Die Klammer wurde nicht geschlossen."],
    [
      /^[A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*$/,
      `„${name}“ steht allein. Ein Befehl braucht Klammern: ${name}(). Eine Variable nutzt du z. B. in write(${name}).`,
    ],
    [
      /^[^=]*[-+*\/%][^=]*$/,
      "Das ist nur eine Rechnung. Gib sie mit write(…) aus oder speichere sie in einer Variablen.",
    ],
  ];
  for (const [pattern, message] of hints)
    if (pattern.test(text)) return message;
  return "Unbekannter Befehl. Nutze die begrenzte Nutrotto-Lernsprache.";
}
function parseJS(source: string): Program {
  let ast: any;
  try {
    ast = parse(source, { ecmaVersion: 2022, locations: true });
  } catch (error: any) {
    const lines = source.split("\n");
    const line = Math.min(error.loc?.line ?? 1, lines.length);
    const atEnd = (error.pos ?? 0) >= source.trimEnd().length;
    const message = jsSyntaxHint(
      lines[line - 1] ?? "",
      atEnd && braceBalance(source) > 0,
      error,
    );
    throw new CodeError(
      message,
      message.includes("schließende Klammer") ? unclosedBrace(lines) : line,
    );
  }
  const fail = (node: any, message: string): never => {
    throw new CodeError(message, node?.loc?.start.line ?? 1);
  };
  const identifier = (node: any): string => {
    if (node?.type !== "Identifier" || !validName(node.name))
      return fail(
        node,
        node?.type === "Identifier" &&
          (jsSensors[node.name] ||
            actions.has(node.name) ||
            vocabulary.queries.has(node.name) ||
            vocabulary.commands.has(node.name))
          ? `„${node.name}“ braucht Klammern: ${node.name}().`
          : "Nutze einen gültigen eigenen Namen; eingebaute Befehle dürfen nicht überschrieben werden.",
      );
    return node.name;
  };
  const expr = (node: any, depth = 0): Expression => {
    if (depth > 16) fail(node, "Der Ausdruck ist zu tief verschachtelt.");
    if (node.type === "Literal") {
      if (
        node.regex ||
        !["number", "string", "boolean"].includes(typeof node.value)
      )
        return fail(
          node,
          "Nutze Zahlen, Texte oder wahr/falsch; null und reguläre Ausdrücke gehören nicht zur Lernsprache.",
        );
      return node.value;
    }
    if (node.type === "Identifier")
      return { kind: "var", name: identifier(node) };
    if (node.type === "ArrayExpression") {
      if (
        node.elements.some(
          (item: any) => !item || item.type === "SpreadElement",
        )
      )
        fail(
          node,
          "Listen brauchen einzelne Werte, keine Lücken oder ...-Ausdrücke.",
        );
      return node.elements.map((item: any) => expr(item, depth + 1));
    }
    if (node.type === "UnaryExpression") {
      if (node.operator === "!")
        return { kind: "not", value: expr(node.argument, depth + 1) };
      if (
        (node.operator === "-" || node.operator === "+") &&
        node.argument.type === "Literal" &&
        typeof node.argument.value === "number"
      )
        return node.operator === "-"
          ? -node.argument.value
          : node.argument.value;
      if (node.operator === "-")
        return {
          kind: "binary",
          op: "-",
          left: 0,
          right: expr(node.argument, depth + 1),
        };
      if (node.operator === "+") return expr(node.argument, depth + 1);
      return fail(node, "Nutze ! zum Verneinen oder eine negative Zahl.");
    }
    if (node.type === "BinaryExpression" || node.type === "LogicalExpression") {
      const op =
        (
          { "===": "==", "!==": "!=", "&&": "and", "||": "or" } as Record<
            string,
            string
          >
        )[node.operator] ?? node.operator;
      if (
        ![
          "+",
          "-",
          "*",
          "/",
          "%",
          "==",
          "!=",
          "<",
          "<=",
          ">",
          ">=",
          "and",
          "or",
        ].includes(op)
      )
        fail(node, "Diese Operation wird nicht unterstützt.");
      return {
        kind: "binary",
        op: op as BinaryOperator,
        left: expr(node.left, depth + 1),
        right: expr(node.right, depth + 1),
      };
    }
    if (node.type === "MemberExpression" && node.computed && !node.optional)
      return {
        kind: "builtin",
        name: "item",
        args: [expr(node.object, depth + 1), expr(node.property, depth + 1)],
      };
    if (
      node.type === "CallExpression" &&
      node.callee.type === "Identifier" &&
      !node.optional
    ) {
      const name = node.callee.name;
      if (Object.hasOwn(jsSensors, name)) {
        if (node.arguments.length)
          fail(node, "Sensoren wie frontClear() brauchen keine Argumente.");
        return { kind: "sensor", sensor: jsSensors[name] };
      }
      if (jsBuiltins.has(name)) {
        return {
          kind: "builtin",
          name,
          args: node.arguments.map((arg: any) => expr(arg, depth + 1)),
        } as Expression;
      }
      if (vocabulary.queries.has(name))
        return {
          kind: "query",
          name: vocabulary.queries.get(name)!,
          args: node.arguments.map((arg: any) => expr(arg, depth + 1)),
        };
      if (validName(name))
        return {
          kind: "call",
          name,
          args: node.arguments.map((arg: any) => expr(arg, depth + 1)),
        };
      return fail(
        node,
        unknownHint(node.callee?.name) ??
          "In Ausdrücken sind nur read(), length(), item(), number(), textPart(), collected(), Sensoren wie frontClear() und eigene Funktionen mit return erlaubt.",
      );
    }
    return fail(
      node,
      node.type === "MemberExpression" && node.property?.name === "length"
        ? "Die Länge liefert length(…) („Länge von …“)."
        : node.type === "CallExpression" &&
            node.callee?.type === "MemberExpression"
          ? node.callee.object?.name === "Math"
            ? "Math.… gibt es hier nicht. Rechne selbst mit +, -, *, / und %."
            : "Punkt-Schreibweise wie .charAt() oder .at() gibt es hier nicht. Ein Listenfeld holst du mit liste[i], ein Zeichen mit textPart(text, i, i + 1)."
          : "Dieser Ausdruck gehört nicht zur begrenzten Lernsprache.",
    );
  };
  const body = (node: any, depth: number): Program => {
    if (node?.type === "IfStatement")
      return fail(
        node,
        "„else if“ gibt es hier nicht: Schreibe else { … } und setze darin ein neues if (…) { … }.",
      );
    if (node?.type !== "BlockStatement")
      return fail(
        node,
        "Setze den Schleifen- oder Bedingungsrumpf in { geschweifte Klammern }.",
      );
    return visit(node.body, depth);
  };
  const visit = (nodes: any[], depth: number): Program => {
    if (depth > 16)
      fail(
        nodes[0],
        "Dein Programm ist zu tief verschachtelt. Nutze höchstens 16 Ebenen.",
      );
    const result: Program = [];
    for (const node of nodes) {
      const id = `line:${node.loc.start.line}`;
      if (node.type === "EmptyStatement") continue;
      if (node.type === "VariableDeclaration") {
        if (
          node.kind !== "let" ||
          node.declarations.length !== 1 ||
          !node.declarations[0].init
        )
          fail(
            node,
            /Function/.test(node.declarations[0]?.init?.type ?? "")
              ? "Funktionen schreibst du mit function name() { … }."
              : node.kind === "const"
                ? "const gibt es hier nicht, schreibe let."
                : "Nutze eine Zuweisung wie let punkte = 0;.",
          );
        const declaration = node.declarations[0];
        result.push({
          type: "set",
          name: identifier(declaration.id),
          value: expr(declaration.init),
          id,
        });
      } else if (node.type === "ExpressionStatement") {
        const value = node.expression;
        if (value.type === "AssignmentExpression") {
          const down = value.operator === "-=";
          if (value.operator !== "=" && value.operator !== "+=" && !down)
            fail(value, "Nutze = zum Zuweisen, += oder -= zum Ändern.");
          if (value.left.type === "Identifier")
            result.push({
              type: value.operator === "=" ? "set" : "change",
              name: identifier(value.left),
              value: down ? negated(expr(value.right)) : expr(value.right),
              id,
            });
          else if (
            value.left.type === "MemberExpression" &&
            value.left.computed &&
            ["=", "+=", "-="].includes(value.operator)
          )
            result.push({
              type: "setItem",
              name: identifier(value.left.object),
              index: expr(value.left.property),
              value:
                value.operator === "="
                  ? expr(value.right)
                  : {
                      kind: "binary",
                      op: value.operator[0] as BinaryOperator,
                      left: expr(value.left),
                      right: expr(value.right),
                    },
              id,
            });
          else
            fail(
              value,
              "Links muss eine Variable oder ein Listenfeld wie liste[i] stehen.",
            );
        } else if (value.type === "CallExpression" && !value.optional) {
          if (value.callee.type === "Identifier") {
            const name = value.callee.name;
            if (actions.has(name)) {
              if (value.arguments.length)
                fail(value, `${name}() braucht keine Argumente.`);
              result.push({ type: name, id } as Instruction);
            } else if (vocabulary.commands.has(name)) {
              result.push({
                type: "do",
                name: vocabulary.commands.get(name)!,
                args: value.arguments.map((arg: any) => expr(arg)),
                id,
              });
            } else if (name === "write") {
              if (value.arguments.length !== 1)
                fail(value, "write() braucht genau einen Wert.");
              result.push({
                type: "write",
                value: expr(value.arguments[0]),
                id,
              });
            } else
              result.push({
                type: "call",
                name: identifier(value.callee),
                args: value.arguments.map((arg: any) => expr(arg)),
                id,
              });
          } else if (
            value.callee.type === "MemberExpression" &&
            !value.callee.computed &&
            value.callee.property.name === "push" &&
            value.arguments.length === 1
          )
            result.push({
              type: "append",
              name: identifier(value.callee.object),
              value: expr(value.arguments[0]),
              id,
            });
          else
            fail(
              value,
              value.callee.type === "MemberExpression" &&
                value.callee.object?.name === "console"
                ? "Zum Ausgeben nimmst du write(…) („gib … aus“)."
                : "Nur ein eigener Funktionsaufruf oder liste.push(wert) ist erlaubt.",
            );
        } else
          fail(
            node,
            value.type === "UpdateExpression"
              ? `Ändere den Zähler mit „${value.argument?.name ?? "anzahl"} += ${value.operator === "--" ? "-1" : "1"};“.`
              : value.type === "Identifier"
                ? `„${value.name}“ steht allein. Ein Befehl oder Sensor braucht Klammern: ${value.name}();`
                : "Nutze Befehle, Zuweisungen oder Funktionsaufrufe als Anweisungen.",
          );
      } else if (node.type === "ReturnStatement") {
        result.push({
          type: "return",
          ...(node.argument ? { value: expr(node.argument) } : {}),
          id,
        });
      } else if (node.type === "FunctionDeclaration") {
        if (node.async || node.generator)
          fail(node, "Nutze einfache Funktionen ohne async oder *. ");
        result.push({
          type: "define",
          name: identifier(node.id),
          params: node.params.map(identifier),
          body: body(node.body, depth + 1),
          id,
        });
      } else if (node.type === "IfStatement") {
        result.push({
          type: "if",
          condition: (() => {
            const value = expr(node.test);
            if (typeof value === "string")
              return fail(
                node,
                "Eine Bedingung braucht wahr oder falsch, keinen Text.",
              );
            return sensorCondition(value);
          })(),
          then: body(node.consequent, depth + 1),
          otherwise: node.alternate ? body(node.alternate, depth + 1) : [],
          id,
        });
      } else if (node.type === "WhileStatement") {
        let value = expr(node.test),
          negate = false;
        if (typeof value === "string")
          return fail(
            node,
            "Eine Bedingung braucht wahr oder falsch, keinen Text.",
          );
        if (
          typeof value === "object" &&
          !Array.isArray(value) &&
          value.kind === "not" &&
          typeof value.value === "object" &&
          !Array.isArray(value.value) &&
          value.value.kind === "sensor"
        ) {
          negate = true;
          value = value.value;
        }
        result.push({
          type: "while",
          condition: sensorCondition(value),
          negate,
          body: body(node.body, depth + 1),
          id,
        });
      } else if (node.type === "ForStatement") {
        const init = node.init,
          test = node.test,
          update = node.update;
        if (
          init?.type !== "VariableDeclaration" ||
          init.kind !== "let" ||
          init.declarations.length !== 1 ||
          !init.declarations[0].init ||
          !(
            (test?.type === "BinaryExpression" &&
              ["<", ">"].includes(test.operator)) ||
            test?.type === "ConditionalExpression"
          )
        )
          fail(
            node,
            "Nutze for (let i = anfang; i < ende; i++) { ... }. Das Ende wird nicht mitgenommen.",
          );
        const name = identifier(init.declarations[0].id);
        const bound =
          test.type === "ConditionalExpression" ? test.consequent : test;
        if (bound.left?.type !== "Identifier" || bound.left.name !== name)
          fail(
            node,
            "Vergleiche in der Schleife dieselbe Zählvariable wie im Anfang.",
          );
        const step =
          update?.type === "UpdateExpression" &&
          ["++", "--"].includes(update.operator) &&
          update.argument?.name === name
            ? update.operator === "++"
              ? 1
              : -1
            : update?.type === "AssignmentExpression" &&
                ["+=", "-="].includes(update.operator) &&
                update.left?.name === name
              ? update.operator === "-="
                ? negated(expr(update.right))
                : expr(update.right)
              : fail(
                  node,
                  "Ändere dieselbe Zählvariable mit ++, -- oder += schrittweite.",
                );
        if (test.type === "ConditionalExpression") {
          if (
            test.test?.type !== "BinaryExpression" ||
            test.test.operator !== ">" ||
            test.test.right?.type !== "Literal" ||
            test.test.right.value !== 0 ||
            JSON.stringify(expr(test.test.left)) !== JSON.stringify(step) ||
            bound.type !== "BinaryExpression" ||
            bound.operator !== "<" ||
            test.alternate?.type !== "BinaryExpression" ||
            test.alternate.operator !== ">" ||
            test.alternate.left?.type !== "Identifier" ||
            test.alternate.left.name !== name ||
            JSON.stringify(expr(bound.right)) !==
              JSON.stringify(expr(test.alternate.right))
          )
            fail(
              node,
              "Prüfe die Richtung mit schritt > 0 ? i < ende : i > ende.",
            );
        } else if (
          (test.operator === ">" && !(typeof step === "number" && step < 0)) ||
          (test.operator === "<" && typeof step === "number" && step < 0)
        )
          fail(node, "Nutze < für positive und > für negative Schrittweiten.");
        const start = expr(init.declarations[0].init),
          end = expr(bound.right),
          sequence = body(node.body, depth + 1);
        if (
          start === 0 &&
          step === 1 &&
          update?.type === "UpdateExpression" &&
          !containsName(sequence, name) &&
          (plainRepeatOnly || /^(?:i\d*|_repeat\d+)$/.test(name))
        )
          result.push({ type: "repeat", count: end, body: sequence, id });
        else
          result.push({
            type: "for",
            name,
            start,
            end,
            ...(step === 1 ? {} : { step }),
            body: sequence,
            id,
          });
      } else
        fail(
          node,
          "Dieser Sprachbaustein wird nicht unterstützt. Nutze die begrenzte Nutrotto-Lernsprache.",
        );
    }
    return result;
  };
  return visit(ast.body, 0);
}

interface Token {
  text: string;
  kind: "number" | "string" | "name" | "symbol";
  value?: number | string;
}
/** A small Pratt parser, rather than translating Python into executable JavaScript. */
function pythonExpression(source: string, line: number): Expression {
  const tokens: Token[] = [];
  let cursor = 0;
  const error = (message: string): never => {
    throw new CodeError(message, line);
  };
  // Common Python habits outside the teaching language get a precise hint.
  const code = source.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
  if (code.includes("//"))
    error(
      "„//“ gibt es hier nicht. Ganzzahlig teilen geht mit (a - a % b) / b.",
    );
  if (/\blen\s*\(/.test(code))
    error("„len“ gibt es hier nicht: Nutze length(liste).");
  if (/(^|[^=!<>])=($|[^=])/.test(code))
    error(
      "In einer Bedingung oder Rechnung vergleichst du mit ==. Ein einzelnes = setzt eine Variable.",
    );
  if (/[A-Za-z_ÄÖÜäöüß\])"]\s*\.\s*[A-Za-z_ÄÖÜäöüß]/.test(code))
    error(
      "Punkt-Schreibweise wie .upper() gibt es hier nicht. Nutze die Blöcke bzw. Funktionen der Aufgabe, z. B. text_part.",
    );
  if (/\[[^\]]*:[^\]]*\]/.test(code))
    error(
      "Ausschnitte wie [1:3] oder [::-1] gibt es hier nicht. Nutze text_part und eine Schleife.",
    );
  while (cursor < source.length) {
    const remaining = source.slice(cursor);
    if (/^\s/.test(remaining)) {
      cursor++;
      continue;
    }
    const ch = remaining[0];
    if (ch === '"' || ch === "'") {
      let end = cursor + 1,
        escaped = false;
      for (; end < source.length; end++) {
        if (!escaped && source[end] === ch) break;
        if (!escaped && source[end] === "\\") escaped = true;
        else escaped = false;
      }
      if (end >= source.length)
        error("Dieser Text hat kein schließendes Anführungszeichen.");
      const raw = source.slice(cursor, end + 1);
      let text = "";
      for (let i = 1; i < raw.length - 1; i++) {
        if (raw[i] === "\\") {
          const next = raw[++i];
          if (
            !Object.hasOwn(
              { n: 1, r: 1, t: 1, b: 1, f: 1, u: 1, '"': 1, "'": 1, "\\": 1 },
              next,
            )
          )
            error("Diese Text-Escape-Sequenz wird nicht unterstützt.");
          text +=
            (
              { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f" } as Record<
                string,
                string
              >
            )[next] ?? next;
        } else text += raw[i];
      }
      tokens.push({ text: raw, kind: "string", value: text });
      cursor = end + 1;
      continue;
    }
    const number = remaining.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
    if (number) {
      if (/^0\d/.test(number[0]))
        error("Eine Zahl darf keine führenden Nullen haben.");
      tokens.push({
        text: number[0],
        kind: "number",
        value: Number(number[0]),
      });
      cursor += number[0].length;
      continue;
    }
    const name = remaining.match(/^[A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*/);
    if (name) {
      tokens.push({ text: name[0], kind: "name" });
      cursor += name[0].length;
      continue;
    }
    if (remaining.startsWith("**"))
      error("Potenzen gibt es hier nicht. Schreibe z. B. 3 * 3.");
    if (remaining.startsWith("<>")) error("Ungleich schreibst du !=.");
    if (remaining.startsWith("//"))
      error("Ganzzahlig teilen geht hier nicht mit //. Nutze / und %.");
    const symbol = remaining.match(/^(?:==|!=|<=|>=|[+\-*\/%<>()\[\],])/);
    if (!symbol)
      error(
        remaining.startsWith("&&")
          ? "In Python heißt UND: and."
          : remaining.startsWith("||")
            ? "In Python heißt ODER: or."
            : remaining.startsWith("!")
              ? "In Python heißt die Verneinung: not."
              : remaining.startsWith("=")
                ? "Ein einzelnes = setzt eine Variable. Zum Vergleichen schreibst du ==."
                : "Dieser Ausdruck enthält ein unbekanntes Zeichen.",
      );
    tokens.push({ text: symbol![0], kind: "symbol" });
    cursor += symbol![0].length;
  }
  let at = 0;
  const peek = () => tokens[at]?.text;
  const take = (text: string) => {
    if (peek() !== text)
      error(
        tokens[at] && tokens[at].kind !== "symbol"
          ? "Zwischen zwei Werten fehlt ein Komma oder ein Rechenzeichen."
          : `Im Ausdruck fehlt „${text}“.`,
      );
    at++;
  };
  const precedence: Record<string, number> = {
    or: 1,
    and: 2,
    "==": 3,
    "!=": 3,
    "<": 3,
    "<=": 3,
    ">": 3,
    ">=": 3,
    "+": 4,
    "-": 4,
    "*": 5,
    "/": 5,
    "%": 5,
  };
  const parseExpr = (minimum = 0, depth = 0): Expression => {
    if (depth > 16) error("Der Ausdruck ist zu tief verschachtelt.");
    const token = tokens[at++];
    if (!token) error("Im Ausdruck fehlt ein Wert.");
    let left: Expression;
    if (token.kind === "number" || token.kind === "string") left = token.value!;
    else if (token.text === "True" || token.text === "False")
      left = token.text === "True";
    else if (token.text === "not")
      left = { kind: "not", value: parseExpr(3, depth + 1) };
    else if (token.text === "-" || token.text === "+") {
      const value = parseExpr(6, depth + 1);
      if (typeof value === "number") left = token.text === "-" ? -value : value;
      else
        left =
          token.text === "-"
            ? { kind: "binary", op: "-", left: 0, right: value }
            : value;
    } else if (token.text === "(") {
      left = parseExpr(0, depth + 1);
      take(")");
    } else if (token.text === "[") {
      const items: Expression[] = [];
      while (peek() !== "]") {
        items.push(parseExpr(0, depth + 1));
        if (peek() !== ",") break;
        at++;
        if (peek() === "]") break;
      }
      take("]");
      left = items;
    } else if (token.kind === "name") {
      if (peek() === "(") {
        at++;
        const args: Expression[] = [];
        while (peek() !== ")") {
          args.push(parseExpr(0, depth + 1));
          if (peek() !== ",") break;
          at++;
        }
        take(")");
        const pySensors: Record<string, Condition> = {
          front_clear: "path",
          carrot_ahead: "carrot",
          on_carrot: "carrot",
          at_goal: "goal",
          water_ahead: "water",
          switch_ahead: "switch",
          station_ahead: "station",
          ice_ahead: "ice",
          rock_ahead: "rock",
          gate_closed_ahead: "gateShut",
          edge_ahead: "edge",
          wall_ahead: "wall",
          carrot_here: "carrotHere",
          turnip_here: "turnipHere",
          baby_here: "babyHere",
          nest_here: "nestHere",
          burrow_here: "burrowHere",
        };
        if (Object.hasOwn(pySensors, token.text)) {
          if (args.length)
            error("Sensoren wie front_clear() brauchen keine Argumente.");
          left = { kind: "sensor", sensor: pySensors[token.text] };
        } else if (vocabulary.queries.has(token.text)) {
          left = {
            kind: "query",
            name: vocabulary.queries.get(token.text)!,
            args,
          };
        } else {
          const name =
            token.text === "text_part"
              ? "textPart"
              : token.text === "baby_number"
                ? "babyNumber"
                : token.text === "back_count"
                  ? "backCount"
                  : token.text;
          if (jsBuiltins.has(name))
            left = { kind: "builtin", name, args } as Expression;
          else if (validName(token.text))
            left = { kind: "call", name: token.text, args };
          else
            left = error(
              unknownHint(token.text) ??
                "In Ausdrücken sind nur read(), length(), item(), number(), text_part(), collected(), Sensoren und eigene Funktionen mit return erlaubt.",
            );
        }
      } else {
        if (!validName(token.text))
          error(
            /^(front_clear|carrot_ahead|on_carrot|at_goal|water_ahead|switch_ahead|station_ahead|ice_ahead|rock_ahead|gate_closed_ahead|edge_ahead|wall_ahead|carrot_here|turnip_here|baby_here|nest_here|burrow_here|baby_number|back_count|read|collected)$/.test(
              token.text,
            ) || vocabulary.queries.has(token.text)
              ? `„${token.text}“ braucht Klammern: ${token.text}().`
              : "Dieser Variablenname ist nicht erlaubt.",
          );
        if (vocabulary.queries.has(token.text))
          error(`„${token.text}“ braucht Klammern: ${token.text}().`);
        left = { kind: "var", name: token.text };
      }
    } else return error("Im Ausdruck fehlt ein gültiger Wert.");
    while (true) {
      if (peek() === "[") {
        at++;
        const index = parseExpr(0, depth + 1);
        take("]");
        left = { kind: "builtin", name: "item", args: [left, index] };
        continue;
      }
      const op = peek(),
        level = precedence[op];
      if (level === undefined || level < minimum) break;
      at++;
      const right = parseExpr(level + 1, depth + 1);
      left = { kind: "binary", op: op as BinaryOperator, left, right };
      if (level === 3 && precedence[peek()] === 3)
        error(
          "Schreibe mehrere Vergleiche mit and statt einer Vergleichskette.",
        );
    }
    return left;
  };
  const result = parseExpr();
  if (at !== tokens.length)
    error(
      /^(?:And|Or|Not|AND|OR|NOT)$/.test(tokens[at].text)
        ? `${tokens[at].text} schreibst du klein: ${tokens[at].text.toLowerCase()}.`
        : "Hinter dem Ausdruck steht zusätzlicher Text.",
    );
  return result;
}
function stripPythonComment(raw: string): string {
  let quote = "",
    escaped = false;
  for (let index = 0; index < raw.length; index++) {
    const char = raw[index];
    if (quote) {
      if (!escaped && char === quote) quote = "";
      if (!escaped && char === "\\") escaped = true;
      else escaped = false;
    } else if (char === '"' || char === "'") quote = char;
    else if (char === "#") return raw.slice(0, index);
  }
  return raw;
}
/** Joins lines while a (, [ is open, like Python itself; keeps the first line number. */
function joinBracketLines(source: string): { raw: string; index: number }[] {
  const result: { raw: string; index: number }[] = [];
  let depth = 0;
  source.split("\n").forEach((raw, index) => {
    if (depth > 0)
      result[result.length - 1].raw =
        `${stripPythonComment(result[result.length - 1].raw).trimEnd()} ${stripPythonComment(raw).trim()}`;
    else result.push({ raw, index });
    const code = stripPythonComment(raw).replace(
      /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,
      "",
    );
    for (const char of code)
      depth = Math.max(
        0,
        depth + ("([".includes(char) ? 1 : ")]".includes(char) ? -1 : 0),
      );
  });
  return result;
}
function parsePython(source: string): Program {
  const lines = joinBracketLines(source)
    .map(({ raw, index }) => {
      if (raw.includes("\t"))
        throw new CodeError(
          "Nutze vier Leerzeichen statt eines Tabulators.",
          index + 1,
        );
      const text = stripPythonComment(raw).trimEnd(),
        indent = text.match(/^ */)![0].length;
      if (text.trim() && indent % 4)
        throw new CodeError(
          "Rücke jeden Rumpf um genau vier Leerzeichen ein.",
          index + 1,
        );
      return { text: text.trim(), indent, line: index + 1 };
    })
    .filter((line) => line.text);
  let cursor = 0;
  const block = (indent: number): Program => {
    if (indent > 64)
      throw new CodeError(
        "Dein Programm ist zu tief verschachtelt. Nutze höchstens 16 Ebenen.",
        lines[cursor]?.line ?? 1,
      );
    const nodes: Program = [];
    while (cursor < lines.length && lines[cursor].indent >= indent) {
      const line = lines[cursor];
      if (line.indent !== indent)
        throw new CodeError("Diese Zeile ist zu weit eingerückt.", line.line);
      if (line.text === "else:") break;
      cursor++;
      const id = `line:${line.line}`,
        expr = (text: string) => pythonExpression(text, line.line);
      const child = (header = line.line) => {
        if (!lines[cursor] || lines[cursor].indent !== indent + 4)
          throw new CodeError(
            "Nach dem Doppelpunkt fehlt ein um vier Leerzeichen eingerückter Rumpf.",
            header,
          );
        return block(indent + 4);
      };
      let match = line.text.match(
        /^(move|left|right|collect|build|interact|put_down)\(\)$/,
      );
      if (/^else\s+if(?![\wÄÖÜäöüß])/.test(line.text))
        throw new CodeError(
          "„else if“ gibt es hier nicht: Schreibe else: und darunter ein neues if.",
          line.line,
        );
      if (
        /^(if|while|for|def|else)(?![\wÄÖÜäöüß])/.test(line.text) &&
        !line.text.endsWith(":")
      )
        throw new CodeError(
          line.text.endsWith("{")
            ? "In Python gibt es keine geschweiften Klammern. Die Zeile endet mit einem Doppelpunkt, der Rumpf ist eingerückt."
            : "Nach if, else, for, while und def steht ein Doppelpunkt.",
          line.line,
        );
      if (/^elif(?![\wÄÖÜäöüß])/.test(line.text))
        throw new CodeError(
          "„elif“ gibt es hier nicht: Schreibe else: und darunter ein neues if.",
          line.line,
        );
      if (/^for [\wÄÖÜäöüß]+ in (?!range\()/.test(line.text))
        throw new CodeError(
          "Eine Schleife direkt über eine Liste gibt es hier nicht: Nutze for i in range(length(liste)) und liste[i], bei einem Text text_part(text, i, i + 1).",
          line.line,
        );
      if (match)
        nodes.push({
          type: match[1] === "put_down" ? "putDown" : match[1],
          id,
        } as Instruction);
      else if ((match = line.text.match(/^return(?:\s+(.+))?$/)))
        nodes.push({
          type: "return",
          ...(match[1] ? { value: expr(match[1]) } : {}),
          id,
        });
      else if (line.text === "pass") {
        if (indent === 0)
          throw new CodeError(
            "pass steht nur in einem leeren Schleifen- oder Bedingungsrumpf.",
            line.line,
          );
      } else if (
        (match = line.text.match(/^for ([A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*) in range\((.*)\):$/))
      ) {
        const args = expr(`[${match[2]}]`);
        if (!Array.isArray(args) || args.length < 1 || args.length > 3)
          throw new CodeError(
            "range() braucht Ende oder Anfang, Ende und optional Schrittweite.",
            line.line,
          );
        const name = match[1],
          body = child();
        if (
          args.length === 1 &&
          (name === "_" || (plainRepeatOnly && !containsName(body, name)))
        )
          nodes.push({ type: "repeat", count: args[0], body, id });
        else {
          if (!validName(name) || name === "_")
            throw new CodeError(
              "Eine Zählschleife braucht einen eigenen Zählvariablennamen.",
              line.line,
            );
          nodes.push({
            type: "for",
            name,
            start: args.length === 1 ? 0 : args[0],
            end: args.length === 1 ? args[0] : args[1],
            ...(args.length === 3 ? { step: args[2] } : {}),
            body,
            id,
          });
        }
      } else if ((match = line.text.match(/^if (.+):$/))) {
        const value = expr(match[1]);
        if (typeof value === "string")
          throw new CodeError(
            "Eine Bedingung braucht wahr oder falsch, keinen Text.",
            line.line,
          );
        const condition = sensorCondition(value),
          then = child();
        let otherwise: Program = [];
        if (
          lines[cursor]?.indent === indent &&
          lines[cursor].text === "else:"
        ) {
          const header = lines[cursor++].line;
          otherwise = child(header);
        }
        nodes.push({ type: "if", condition, then, otherwise, id });
      } else if ((match = line.text.match(/^while (.+):$/))) {
        let condition = expr(match[1]),
          negate = false;
        if (typeof condition === "string")
          throw new CodeError(
            "Eine Bedingung braucht wahr oder falsch, keinen Text.",
            line.line,
          );
        if (
          typeof condition === "object" &&
          !Array.isArray(condition) &&
          condition.kind === "not" &&
          typeof condition.value === "object" &&
          !Array.isArray(condition.value) &&
          condition.value.kind === "sensor"
        ) {
          negate = true;
          condition = condition.value;
        }
        nodes.push({
          type: "while",
          condition: sensorCondition(condition),
          negate,
          body: child(),
          id,
        });
      } else if (
        (match = line.text.match(/^def ([A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*)\(([^()]*)\):$/))
      ) {
        const params = match[2].trim()
          ? match[2].split(",").map((item) => item.trim())
          : [];
        nodes.push({
          type: "define",
          name: match[1],
          params,
          body: child(),
          id,
        });
      } else if (
        (match = line.text.match(
          /^([A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*)\[(.+)\]\s*([+-]?)=(?!=)\s*(.+)$/,
        ))
      )
        nodes.push({
          type: "setItem",
          name: match[1],
          index: expr(match[2]),
          value: match[3]
            ? {
                kind: "binary",
                op: match[3] as BinaryOperator,
                left: expr(`${match[1]}[${match[2]}]`),
                right: expr(match[4]),
              }
            : expr(match[4]),
          id,
        });
      else if (
        (match = line.text.match(/^([A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*)\s*(\+=|-=|=(?!=))\s*(.+)$/))
      ) {
        const plain = match[3].replace(
          /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,
          "",
        );
        if (/;/.test(plain))
          throw new CodeError(
            /^[^;]*;\s*$/.test(plain)
              ? "In Python steht am Zeilenende kein Semikolon."
              : "Pro Zeile steht ein Befehl.",
            line.line,
          );
        nodes.push({
          type: match[2] === "=" ? "set" : "change",
          name: match[1],
          value: match[2] === "-=" ? negated(expr(match[3])) : expr(match[3]),
          id,
        });
      } else if ((match = line.text.match(/^([A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*)\.append\((.+)\)$/)))
        nodes.push({
          type: "append",
          name: match[1],
          value: expr(match[2]),
          id,
        });
      else if ((match = line.text.match(/^([A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*)\((.*)\)$/))) {
        if (
          /\)\s+(?!(?:and|or|not|in|if|else)(?![\wÄÖÜäöüß]))[A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*\s*\(/.test(match[2])
        )
          throw new CodeError("Pro Zeile steht ein Befehl.", line.line);
        const inner = match[2].replace(
          /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,
          "",
        );
        let depth = 0;
        for (const char of inner) {
          depth += char === "(" ? 1 : char === ")" ? -1 : 0;
          if (depth < 0) break;
        }
        if (depth !== 0)
          throw new CodeError(
            "Die Klammern passen nicht zusammen: Zu jeder ( gehört genau eine ).",
            line.line,
          );
        if (actions.has(match[1]) || match[1] === "put_down")
          throw new CodeError(
            "Bewegungsbefehle brauchen keine Argumente.",
            line.line,
          );
        const args = expr(`[${match[2]}]`) as Expression[];
        if (match[1] === "write") {
          if (args.length !== 1)
            throw new CodeError("write() braucht genau einen Wert.", line.line);
          nodes.push({ type: "write", value: args[0], id });
        } else if (vocabulary.commands.has(match[1]))
          nodes.push({
            type: "do",
            name: vocabulary.commands.get(match[1])!,
            args,
            id,
          });
        else nodes.push({ type: "call", name: match[1], args, id });
      } else throw new CodeError(pythonLineHint(line.text), line.line);
    }
    return nodes;
  };
  const program = block(0);
  if (cursor !== lines.length)
    throw new CodeError(
      "else gehört direkt zu einem if auf derselben Einrückungsebene.",
      lines[cursor].line,
    );
  return program;
}
