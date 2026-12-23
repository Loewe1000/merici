import {
  ProgramValidationError,
  type BinaryOperator,
  type Builtin,
  type Condition,
  type Expression,
  type Instruction,
  type Program,
} from "./engine.ts";
import { UNIVERSES, type UniverseCommandSpec } from "./universes/index.ts";
import {
  declareVariables,
  programVariables,
  variableId,
  type DeclaredVariable,
} from "./variables.ts";

/** Blockly type of a world command or sensor; names are unique across worlds. */
export const worldBlockType = (name: string) => `u_${name}`;
const worldSpecs = new Map<string, { spec: UniverseCommandSpec; query: boolean }>(
  UNIVERSES.flatMap((universe) => [
    ...universe.commands.map(
      (spec) => [worldBlockType(spec.name), { spec, query: false }] as const,
    ),
    ...universe.queries.map(
      (spec) => [worldBlockType(spec.name), { spec, query: true }] as const,
    ),
  ]),
);
function worldArgsBlock(
  block: SerializedBlock,
  spec: UniverseCommandSpec,
  args: Expression[],
) {
  (spec.params ?? []).forEach((param, i) => {
    if (param.options && typeof args[i] === "string")
      (block.fields ??= {})[`ARG${i}`] = args[i] as string;
    else (block.inputs ??= {})[`ARG${i}`] = { block: expressionBlock(args[i]) };
  });
}

export type SerializedBlock = {
  type: string;
  id?: string;
  x?: number;
  y?: number;
  deletable?: boolean;
  fields?: Record<string, string | number | boolean | { id: string }>;
  inputs?: Record<
    string,
    { block?: SerializedBlock; shadow?: SerializedBlock }
  >;
  next?: { block: SerializedBlock };
  extraState?: { count: number };
};
export type BlockWorkspace = {
  /** Deklarierte Variablen; Blöcke verweisen über `{ id }` darauf. */
  variables?: DeclaredVariable[];
  blocks: { languageVersion: number; blocks: SerializedBlock[] };
};
const builtins: Record<Builtin, { type: string; inputs: string[] }> = {
  read: { type: "nut_read", inputs: [] },
  length: { type: "nut_length", inputs: ["VALUE"] },
  item: { type: "nut_item", inputs: ["LIST", "INDEX"] },
  number: { type: "nut_numberFromText", inputs: ["VALUE"] },
  textPart: { type: "nut_textPart", inputs: ["TEXT", "START", "END"] },
  collected: { type: "nut_collected", inputs: [] },
  babyNumber: { type: "nut_babyNumber", inputs: [] },
  backCount: { type: "nut_backCount", inputs: [] },
};
const builtinNames = Object.keys(builtins) as Builtin[];
const actions = [
  "move",
  "left",
  "right",
  "collect",
  "build",
  "interact",
  "putDown",
];
const sensors: Condition[] = [
  "path",
  "carrot",
  "goal",
  "water",
  "switch",
  "station",
  "ice",
  "rock",
  "gateShut",
  "edge",
  "wall",
  "carrotHere",
  "turnipHere",
  "babyHere",
  "nestHere",
  "burrowHere",
];
/** Das Menü „vorne ist …?“: Wert im Block ↔ Sensor. */
export const AHEAD_OPTIONS: Partial<Record<string, Condition>> = {
  path: "path",
  carrot: "carrot",
  water: "water",
  switch: "switch",
  station: "station",
  ice: "ice",
  rock: "rock",
  gateShut: "gateShut",
  edge: "edge",
  wall: "wall",
};
/** Das Menü „hier ist …?“. */
export const HERE_OPTIONS: Partial<Record<string, Condition>> = {
  carrotHere: "carrotHere",
  turnipHere: "turnipHere",
  babyHere: "babyHere",
  nestHere: "nestHere",
  burrowHere: "burrowHere",
  goal: "goal",
};
/** Alle Sensoren sind Einträge eines der beiden Menüs; die alten Einzelblöcke werden nur noch gelesen. */
const sensorBlock = (sensor: Condition): SerializedBlock =>
  Object.hasOwn(HERE_OPTIONS, sensor)
    ? { type: "nut_senseHere", fields: { HERE: sensor } }
    : { type: "nut_senseAhead", fields: { AHEAD: sensor } };

/** Feld, das auf eine deklarierte Variable zeigt. */
const variableField = (name: string) => ({ id: variableId(name) });

export function expressionBlock(value: Expression): SerializedBlock {
  if (typeof value === "number")
    return { type: "nut_number", fields: { VALUE: value } };
  if (typeof value === "string")
    return { type: "nut_text", fields: { VALUE: value } };
  if (typeof value === "boolean")
    return { type: "nut_boolean", fields: { VALUE: String(value) } };
  if (Array.isArray(value))
    return {
      type: "nut_list",
      extraState: { count: value.length },
      inputs: Object.fromEntries(
        value.map((item, i) => [`ITEM${i}`, { block: expressionBlock(item) }]),
      ),
    };
  if (value.kind === "var")
    return { type: "nut_var", fields: { NAME: variableField(value.name) } };
  if (value.kind === "sensor") return sensorBlock(value.sensor);
  if (value.kind === "query") {
    const block: SerializedBlock = { type: worldBlockType(value.name) };
    const entry = worldSpecs.get(block.type);
    if (entry) worldArgsBlock(block, entry.spec, value.args);
    return block;
  }
  if (value.kind === "call")
    return {
      type: "nut_callValue",
      fields: { NAME: value.name },
      extraState: { count: value.args.length },
      inputs: Object.fromEntries(
        value.args.map((arg, i) => [`ARG${i}`, { block: expressionBlock(arg) }]),
      ),
    };
  if (value.kind === "not")
    return {
      type: "nut_not",
      inputs: { VALUE: { block: expressionBlock(value.value) } },
    };
  if (value.kind === "binary")
    return {
      type: ["and", "or"].includes(value.op)
        ? "nut_logic"
        : ["==", "!=", "<", "<=", ">", ">="].includes(value.op)
          ? "nut_compare"
          : "nut_math",
      fields: { OP: value.op },
      inputs: {
        LEFT: { block: expressionBlock(value.left) },
        RIGHT: { block: expressionBlock(value.right) },
      },
    };
  const entry = builtins[value.name];
  return {
    type: entry.type,
    inputs: Object.fromEntries(
      entry.inputs.map((name, i) => [
        name,
        { block: expressionBlock(value.args[i]) },
      ]),
    ),
  };
}
function conditionBlock(condition: Condition | Expression): SerializedBlock {
  return typeof condition === "string" &&
    sensors.includes(condition as Condition)
    ? sensorBlock(condition as Condition)
    : expressionBlock(condition);
}
function chain(nodes: Program): SerializedBlock | undefined {
  if (!nodes.length) return undefined;
  const [node, ...rest] = nodes;
  const block: SerializedBlock = {
    type: node.type === "do" ? worldBlockType(node.name) : `nut_${node.type}`,
  };
  if (node.id && !node.id.startsWith("line:")) block.id = node.id;
  const value = (name: string, expr: Expression) => {
    (block.inputs ??= {})[name] = { block: expressionBlock(expr) };
  };
  const body = (name: string, program: Program) => {
    (block.inputs ??= {})[name] = { block: chain(program) };
  };
  if (node.type === "repeat") {
    value("COUNT", node.count);
    body("BODY", node.body);
  }
  if (node.type === "if") {
    block.inputs = { CONDITION: { block: conditionBlock(node.condition) } };
    body("THEN", node.then);
    body("ELSE", node.otherwise);
  }
  if (node.type === "while") {
    block.fields = { NEGATE: String(!!node.negate) };
    block.inputs = { CONDITION: { block: conditionBlock(node.condition) } };
    body("BODY", node.body);
  }
  if (node.type === "set" || node.type === "change" || node.type === "append") {
    block.fields = { NAME: variableField(node.name) };
    value("VALUE", node.value);
  }
  if (node.type === "setItem") {
    block.fields = { NAME: variableField(node.name) };
    value("INDEX", node.index);
    value("VALUE", node.value);
  }
  if (node.type === "for") {
    block.fields = { NAME: variableField(node.name) };
    value("START", node.start);
    value("END", node.end);
    value("STEP", node.step ?? 1);
    body("BODY", node.body);
  }
  if (node.type === "define") {
    block.fields = { NAME: node.name };
    node.params.forEach((param, i) => {
      block.fields![`PARAM${i}`] = variableField(param);
    });
    block.extraState = { count: node.params.length };
    body("BODY", node.body);
  }
  if (node.type === "call") {
    block.fields = { NAME: node.name };
    block.extraState = { count: node.args.length };
    node.args.forEach((arg, i) => value(`ARG${i}`, arg));
  }
  if (node.type === "write") value("VALUE", node.value);
  if (node.type === "return" && node.value !== undefined)
    value("VALUE", node.value);
  if (node.type === "do") {
    const entry = worldSpecs.get(block.type);
    if (entry) worldArgsBlock(block, entry.spec, node.args);
  }
  const next = chain(rest);
  if (next) block.next = { block: next };
  return block;
}
/**
 * Arbeitsbereich zum Programm. Alle benutzten Namen (und `declare`, etwa die Variablen einer
 * Aufgabenvorlage) sind schon als Variablen angelegt.
 */
export function workspaceForProgram(
  program: Program,
  declare: readonly string[] = [],
  /** Ort des Start-Stapels auf der Arbeitsfläche (Standard 35, 35) */
  position: { x: number; y: number } = { x: 35, y: 35 },
): BlockWorkspace {
  return declareVariables(
    {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: "nut_start",
          id: "nut-start",
          x: position.x,
          y: position.y,
          deletable: false,
          inputs: { BODY: { block: chain(program) } },
        },
      ],
    },
    },
    [...programVariables(program), ...declare],
  );
}

/** Read serialized Blockly data without DOM, Blockly execution, or generated JavaScript. */
export interface ProgramReadOptions {
  /**
   * Freier Spielplatz (Drohnenhof): Blöcke, die nicht an „Start“ hängen, sind erlaubt und werden nicht
   * ausgeführt („Parkplatz für Ideen“). Aufgabenwelten lassen den Standard: lose Blöcke sind ein Fehler.
   */
  allowLoose?: boolean;
}

/** Anzahl der Blöcke (Stapel) auf der Arbeitsfläche, die nicht an „Start“ hängen. */
export function looseStacks(data: unknown): number {
  const roots = (data as { blocks?: { blocks?: SerializedBlock[] } } | null)?.blocks?.blocks;
  return Array.isArray(roots) ? roots.filter((b) => b?.type !== "nut_start").length : 0;
}

export function programFromWorkspace(data: unknown, options: ProgramReadOptions = {}): Program {
  const record = (value: unknown): value is Record<string, unknown> =>
    !!value && typeof value === "object" && !Array.isArray(value);
  if (
    !record(data) ||
    !record(data.blocks) ||
    !Array.isArray(data.blocks.blocks)
  )
    throw new ProgramValidationError(
      "Die gespeicherten Blöcke sind unvollständig.",
      "blocks",
    );
  const roots = data.blocks.blocks as SerializedBlock[];
  const start = roots.find((b) => b?.type === "nut_start");
  if (!start)
    throw new ProgramValidationError(
      "Der Startblock fehlt. Setze das Programm zurück.",
      "blocks",
    );
  if (roots.length !== 1 && !options.allowLoose)
    throw new ProgramValidationError(
      "Verbinde alle Blöcke mit Start. Lose Blöcke werden nicht ausgeführt.",
      "disconnected",
      roots.find((b) => b !== start)?.id,
    );
  let count = 0;
  const seen = new Set<object>();
  function visit(block: SerializedBlock, depth: number) {
    if (!record(block) || typeof block.type !== "string")
      throw new ProgramValidationError(
        "Dieser Block ist unvollständig.",
        "blocks",
      );
    if (depth > 32 || ++count > 4096 || seen.has(block))
      throw new ProgramValidationError(
        "Die Blöcke sind zu groß oder zu tief verschachtelt.",
        "limit",
        block.id,
      );
    seen.add(block);
  }
  const field = (block: SerializedBlock, name: string) => {
    const value = block.fields?.[name];
    if (
      typeof value !== "string" &&
      typeof value !== "number" &&
      typeof value !== "boolean"
    )
      throw new ProgramValidationError(
        "Ein Feld in diesem Block fehlt.",
        "blocks",
        block.id,
      );
    return String(value);
  };
  // Variablen: Blöcke verweisen über { id } auf die Liste `variables`; alte Entwürfe tragen den Namen als Text.
  const declared = new Map<string, string>();
  if (Array.isArray(data.variables))
    for (const item of data.variables)
      if (record(item) && typeof item.id === "string" && typeof item.name === "string")
        declared.set(item.id, item.name);
  const variable = (block: SerializedBlock, name: string) => {
    const value: unknown = block.fields?.[name];
    if (typeof value === "string" && value) return value;
    const found =
      record(value) && typeof value.id === "string"
        ? (declared.get(value.id) ??
          (typeof value.name === "string" ? value.name : undefined))
        : undefined;
    if (!found)
      throw new ProgramValidationError(
        "Hier fehlt eine Variable. Lege sie unter „Variablen“ an und wähle sie im Block aus.",
        "blocks",
        block.id,
      );
    return found;
  };
  const input = (block: SerializedBlock, name: string) =>
    block.inputs?.[name]?.block ?? block.inputs?.[name]?.shadow;
  const inputExpr = (
    block: SerializedBlock,
    name: string,
    depth: number,
  ): Expression => {
    const child = input(block, name);
    if (!child)
      throw new ProgramValidationError(
        "In einem Block fehlt noch ein Wert. Fülle den leeren Steckplatz.",
        "missing_value",
        block.id,
      );
    return expr(child, depth + 1);
  };
  const itemCount = (block: SerializedBlock) => {
    const n = block.extraState?.count ?? 0;
    if (!Number.isInteger(n) || n < 0 || n > 100)
      throw new ProgramValidationError(
        "Diese Liste hat zu viele Eingabefelder.",
        "limit",
        block.id,
      );
    return n;
  };
  const worldArgs = (
    block: SerializedBlock,
    spec: UniverseCommandSpec,
    depth: number,
  ): Expression[] =>
    (spec.params ?? []).map((param, i) =>
      param.options && block.fields?.[`ARG${i}`] !== undefined
        ? field(block, `ARG${i}`)
        : inputExpr(block, `ARG${i}`, depth),
    );
  function expr(block: SerializedBlock, depth: number): Expression {
    visit(block, depth);
    const get = (name: string) => inputExpr(block, name, depth);
    const world = worldSpecs.get(block.type);
    if (world?.query)
      return {
        kind: "query",
        name: world.spec.name,
        args: worldArgs(block, world.spec, depth),
      };
    if (block.type === "nut_number") {
      const number = Number(field(block, "VALUE"));
      if (!Number.isFinite(number))
        throw new ProgramValidationError(
          "Hier wird eine endliche Zahl benötigt.",
          "type",
          block.id,
        );
      return number;
    }
    if (block.type === "nut_text") return field(block, "VALUE");
    if (block.type === "nut_boolean") return field(block, "VALUE") === "true";
    if (block.type === "nut_var")
      return { kind: "var", name: variable(block, "NAME") };
    if (
      block.type === "nut_waterSensor" ||
      block.type === "nut_switchSensor" ||
      block.type === "nut_stationSensor"
    )
      return {
        kind: "sensor",
        sensor:
          block.type === "nut_waterSensor"
            ? "water"
            : block.type === "nut_switchSensor"
              ? "switch"
              : "station",
      };
    if (block.type === "nut_sensor")
      return { kind: "sensor", sensor: field(block, "SENSOR") as Condition };
    if (block.type === "nut_senseAhead" || block.type === "nut_senseHere") {
      const value = field(block, block.type === "nut_senseAhead" ? "AHEAD" : "HERE");
      const sensor = (block.type === "nut_senseAhead" ? AHEAD_OPTIONS : HERE_OPTIONS)[
        value
      ];
      if (!sensor)
        throw new ProgramValidationError(
          "Dieser Sensor ist unbekannt. Wähle einen Eintrag aus dem Menü.",
          "blocks",
          block.id,
        );
      return { kind: "sensor", sensor };
    }
    if (block.type === "nut_not") return { kind: "not", value: get("VALUE") };
    if (block.type === "nut_callValue")
      return {
        kind: "call",
        name: field(block, "NAME"),
        args: Array.from({ length: itemCount(block) }, (_, i) => get(`ARG${i}`)),
      };
    if (["nut_math", "nut_compare", "nut_logic"].includes(block.type))
      return {
        kind: "binary",
        op: field(block, "OP") as BinaryOperator,
        left: get("LEFT"),
        right: get("RIGHT"),
      };
    if (block.type === "nut_list")
      return Array.from({ length: itemCount(block) }, (_, i) =>
        get(`ITEM${i}`),
      );
    const builtin = builtinNames.find(
      (name) => builtins[name].type === block.type,
    );
    if (builtin)
      return {
        kind: "builtin",
        name: builtin,
        args: builtins[builtin].inputs.map(get),
      };
    throw new ProgramValidationError(
      "Hier wird ein Wertblock benötigt.",
      "blocks",
      block.id,
    );
  }
  function sequence(
    first: SerializedBlock | undefined,
    depth: number,
  ): Program {
    const result: Program = [];
    for (let block = first; block; block = block.next?.block) {
      visit(block, depth);
      const type = block.type.replace(/^nut_/, "");
      const get = (name: string) => inputExpr(block, name, depth);
      const sub = (name: string) => sequence(input(block, name), depth + 1);
      const condition = () => {
        // Existing saved workspace fields remain readable after changing renderer.
        if (!input(block, "CONDITION") && block.fields?.CONDITION)
          return field(block, "CONDITION") as Condition;
        const value = get("CONDITION");
        return typeof value === "object" &&
          !Array.isArray(value) &&
          value.kind === "sensor"
          ? value.sensor
          : value;
      };
      let node: Instruction;
      const id = block.id;
      const world = worldSpecs.get(block.type);
      if (world && !world.query)
        node = {
          type: "do",
          name: world.spec.name,
          args: worldArgs(block, world.spec, depth),
          id,
        };
      else if (actions.includes(type)) node = { type, id } as Instruction;
      else if (type === "repeat")
        node = {
          type,
          count: input(block, "COUNT")
            ? get("COUNT")
            : Number(field(block, "COUNT")),
          body: sub("BODY"),
          id,
        };
      else if (type === "if")
        node = {
          type,
          condition: condition(),
          then: sub("THEN"),
          otherwise: sub("ELSE"),
          id,
        };
      else if (type === "while")
        node = {
          type,
          condition: condition(),
          negate: field(block, "NEGATE") === "true",
          body: sub("BODY"),
          id,
        };
      else if (type === "set" || type === "change" || type === "append")
        node = { type, name: variable(block, "NAME"), value: get("VALUE"), id };
      else if (type === "setItem")
        node = {
          type,
          name: variable(block, "NAME"),
          index: get("INDEX"),
          value: get("VALUE"),
          id,
        };
      else if (type === "for")
        node = {
          type,
          name: variable(block, "NAME"),
          start: get("START"),
          end: get("END"),
          step: get("STEP"),
          body: sub("BODY"),
          id,
        };
      else if (type === "define")
        node = {
          type,
          name: field(block, "NAME"),
          params:
            block.fields?.PARAMS !== undefined
              ? field(block, "PARAMS")
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean)
              : Array.from({ length: itemCount(block) }, (_, i) =>
                  variable(block, `PARAM${i}`),
                ),
          body: sub("BODY"),
          id,
        };
      else if (type === "call")
        node = {
          type,
          name: field(block, "NAME"),
          args: Array.from({ length: itemCount(block) }, (_, i) =>
            get(`ARG${i}`),
          ),
          id,
        };
      else if (type === "write") node = { type, value: get("VALUE"), id };
      else if (type === "return")
        node = input(block, "VALUE")
          ? { type, value: get("VALUE"), id }
          : { type, id };
      else
        throw new ProgramValidationError(
          "Dieser Block gehört nicht zu Nutrottos Lernsprache.",
          "blocks",
          block.id,
        );
      result.push(node);
    }
    return result;
  }
  visit(start, 0);
  return sequence(input(start, "BODY"), 1);
}

type Serialized = { type: string; next?: { block: Serialized }; inputs?: Record<string, { block?: Serialized }> };
const startBlock = (data: BlockWorkspace) =>
  (data as unknown as { blocks: { blocks: Serialized[] } }).blocks.blocks.find((b) => b.type === "nut_start");

/** Eine Kopie der Arbeitsfläche, in der der Befehl am Ende des Start-Stapels hängt (lose Blöcke bleiben unberührt). */
export function appendToStart(data: BlockWorkspace, instruction: Instruction): BlockWorkspace {
  const kopie = JSON.parse(JSON.stringify(data)) as BlockWorkspace;
  const start = startBlock(kopie);
  const neu = (workspaceForProgram([instruction]) as unknown as { blocks: { blocks: Serialized[] } }).blocks.blocks[0].inputs
    ?.BODY?.block;
  if (!start || !neu) return kopie;
  let ende = start.inputs?.BODY?.block;
  if (!ende) start.inputs = { ...(start.inputs ?? {}), BODY: { block: neu } };
  else {
    while (ende.next?.block) ende = ende.next.block;
    ende.next = { block: neu };
  }
  return kopie;
}

/** Eine Kopie ohne den letzten Block des Start-Stapels; `null`, wenn der Stapel leer ist. */
export function removeLastFromStart(data: BlockWorkspace): BlockWorkspace | null {
  const kopie = JSON.parse(JSON.stringify(data)) as BlockWorkspace;
  const start = startBlock(kopie);
  const erster = start?.inputs?.BODY?.block;
  if (!start || !erster) return null;
  if (!erster.next?.block) delete start.inputs!.BODY;
  else {
    let davor = erster;
    while (davor.next?.block?.next?.block) davor = davor.next.block;
    delete davor.next;
  }
  return kopie;
}
