/** A bounded, deterministic teaching language shared by browser and server. */
import { localizeText } from "./commandNames.ts";
import { flagTarget } from "./flag.ts";
import { MENU_ONLY_ENTRIES } from "./sensorMenus.ts";
import {
  hasHeights,
  heightAt,
  heightStep,
  rampDirection,
  rampStep,
  type RampStep,
} from "./heights.ts";
import { usesNutriaLook } from "./nutriaCell.ts";
import {
  getUniverse,
  UNIVERSES,
  universeCommand,
  universeQuery,
  UniverseError,
  type UniverseId,
} from "./universes/index.ts";
export type Direction = 0 | 1 | 2 | 3;
export type Condition =
  | "path"
  | "carrot"
  | "goal"
  | "water"
  | "switch"
  | "station"
  /** Nutria-Sensoren „vorne ist …?“: Eis, Fels, Tor zu (Schalter-Tor oder Steintor). */
  | "ice"
  | "rock"
  | "gateShut"
  /** Höhen-Sensoren „vorne ist …?“: Kante (genau eine Stufe tiefer, begehbar) und Wand (höher, nicht über eine Rampe erreichbar). */
  | "edge"
  | "wall"
  /** Nutria-Sensoren „hier ist …?“: das eigene Feld. */
  | "carrotHere"
  | "turnipHere"
  | "babyHere"
  | "nestHere"
  | "burrowHere";
export type Value = number | string | boolean | Value[];
export type BinaryOperator =
  | "+"
  | "-"
  | "*"
  | "/"
  | "%"
  | "=="
  | "!="
  | "<"
  | "<="
  | ">"
  | ">="
  | "and"
  | "or";
export type Builtin =
  | "read"
  | "length"
  | "item"
  | "number"
  | "textPart"
  | "collected"
  /** Nummer des Jungtiers auf dem eigenen Feld (0, wenn dort keins sitzt). */
  | "babyNumber"
  /** Zahl der Jungtiere auf dem Rücken. */
  | "backCount";
export type Expression =
  | number
  | string
  | boolean
  | Expression[]
  | { kind: "var"; name: string }
  | { kind: "binary"; op: BinaryOperator; left: Expression; right: Expression }
  | { kind: "not"; value: Expression }
  | { kind: "sensor"; sensor: Condition }
  | { kind: "builtin"; name: Builtin; args: Expression[] }
  /** A sensor of the task's universe, e.g. crateValue(). */
  | { kind: "query"; name: string; args: Expression[] }
  /** Call of an own function that returns a value, e.g. quadrat(3). */
  | { kind: "call"; name: string; args: Expression[] };
export type Instruction =
  | {
      type:
        | "move"
        | "left"
        | "right"
        | "collect"
        | "build"
        | "interact"
        /** Jungtiere vom Rücken ins Nest setzen („ablegen“). */
        | "putDown";
      id?: string;
    }
  | { type: "repeat"; count: Expression; body: Program; id?: string }
  | {
      type: "if";
      condition: Condition | Expression;
      then: Program;
      otherwise: Program;
      id?: string;
    }
  | {
      type: "while";
      condition: Condition | Expression;
      negate?: boolean;
      body: Program;
      id?: string;
    }
  | { type: "set" | "change"; name: string; value: Expression; id?: string }
  | {
      type: "for";
      name: string;
      start: Expression;
      end: Expression;
      step?: Expression;
      body: Program;
      id?: string;
    }
  | {
      type: "define";
      name: string;
      params: string[];
      body: Program;
      id?: string;
    }
  | { type: "call"; name: string; args: Expression[]; id?: string }
  /** A command of the task's universe, e.g. grab() or forward(50). */
  | { type: "do"; name: string; args: Expression[]; id?: string }
  /** Leave the current function, optionally with a result. */
  | { type: "return"; value?: Expression; id?: string }
  | { type: "write"; value: Expression; id?: string }
  | { type: "append"; name: string; value: Expression; id?: string }
  | {
      type: "setItem";
      name: string;
      index: Expression;
      value: Expression;
      id?: string;
    };
export type Program = Instruction[];
export interface Point {
  x: number;
  z: number;
}
export interface WorldSwitch {
  id: string;
  position: Point;
  gates: Point[];
}
export interface WorldStation {
  id: string;
  position: Point;
  kind: "beacon" | "garden" | "pickup" | "delivery";
  quantity?: number;
}
/** Jungtier (Nutria-Mechaniken): sitzt auf einem Wegfeld und hat eine Nummer. */
export interface WorldBaby {
  position: Point;
  number: number;
}
/**
 * Eingang eines Baus; zwei Einträge mit gleicher `id` sind ein Paar. `direction` ist die Richtung, in die sich der Eingang
 * öffnet (0 Norden, 1 Osten, 2 Süden, 3 Westen, wie bei Nutrottos Blick): Wer an diesem Eingang herauskommt, schaut dorthin.
 * Hinein geht man von jeder Seite. Ohne `direction` (alte Daten) behält Nutrotto seine Blickrichtung.
 */
export interface WorldBurrow {
  id: string;
  position: Point;
  direction?: Direction;
}
/** Riegelrübe: wer sie frisst, lässt das Steintor auf `gate` umkippen. */
export interface WorldTurnip {
  id: string;
  position: Point;
  gate: Point;
}
export interface GoalSpec {
  position?: Point | "start" | false;
  direction?: Direction;
  collected?: number | "all";
  collectedPoints?: Point[];
  variables?: Record<string, Value>;
  output?: Value[];
  visited?: Point[];
  built?: Point[] | "all";
  activated?: string[] | "all";
  serviced?: string[] | "all";
  cargo?: number;
  /** Jungtiere im Nest: alle oder eine Zahl. */
  babiesInNest?: number | "all";
  /** „ascending“: die Jungtiere müssen in aufsteigender Nummer ins Nest gekommen sein. */
  nestOrder?: "ascending";
}
export interface WorldCase {
  id: string;
  name: string;
  world: string[];
  start: Point & { direction: Direction };
  goal: Point;
  carrots: Point[];
  bridges?: Point[];
  switches?: WorldSwitch[];
  /**
   * Stationen und Schalter stehen auf ihrem Feld und sperren es wie ein Fels (Nutrotto benutzt sie von davor).
   * Ohne diese Angabe sind sie Wegfelder, die Nutrotto nach dem Benutzen betritt (so bauen alle bisherigen Level).
   */
  objectsBlock?: boolean;
  stations?: WorldStation[];
  babies?: WorldBaby[];
  nest?: Point;
  burrows?: WorldBurrow[];
  turnips?: WorldTurnip[];
  /** Höhenstufe je Feld (0 bis 3, [z][x]); fehlt sie, ist alles Höhe 0. Siehe docs/HOEHEN_KONZEPT.md und src/lib/heights.ts. */
  heights?: number[][];
  inputs?: Value[];
  initialVariables?: Record<string, Value>;
  expected?: GoalSpec;
  universeSetup?: unknown;
  /** Musterlösung genau dieser Welt, wenn der Weg von der Welt abhängt. */
  solution?: Program;
}
export type TragendMerkmal = "while" | "for" | "if" | "change" | "variable" | "return";
export interface Requirements {
  types?: string[];
  maxBlocks?: number;
  maxActions?: number;
  commands?: Record<string, number>;
  editLimit?: number;
  minFunctions?: number;
  /** Eine eigene Funktion muss beim Lauf so oft aufgerufen werden und dabei etwas tun. */
  minCalls?: number;
  parameter?: boolean;
  nested?: boolean;
  /** A function must call itself while running (recursion lessons). With `minCalls`,
   *  only calls of such a function count, within one outermost call of it. */
  recursive?: boolean;
  /** The starter's calls outside of functions must still run with the same arguments. */
  startCalls?: boolean;
  /**
   * Opt-in: Diese Merkmale müssen die Arbeit tragen, nicht nur ausgeführt werden
   * (Entfernungsprobe; Schleifen mindestens zweimal, Zählvariable gebraucht).
   */
  tragend?: TragendMerkmal[];
  /**
   * Hidden random rounds graded besides the visible one (single-answer tasks),
   * so that guessing a constant answer fails.
   */
  extraRounds?: number;
  /**
   * Also grade the task's authored cases (edge cases such as a tie or an empty
   * input) besides the random round; each case should carry a telling name.
   */
  authoredCases?: boolean;
  outputAfterCollection?: boolean;
  inputFlow?: boolean;
}
export interface ConceptCheck {
  id: string;
  prompt: string;
  options: { id: string; label: string }[];
  correct: string;
  explanation: string;
  misconception: string;
}
export interface Task {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  concept: string;
  difficulty: number;
  world: string[];
  start: Point & { direction: Direction };
  goal: Point;
  carrots: Point[];
  bridges?: Point[];
  switches?: WorldSwitch[];
  /** Siehe `WorldCase.objectsBlock`. */
  objectsBlock?: boolean;
  stations?: WorldStation[];
  /** Nutria-Mechaniken: Jungtiere, Nest, Bau-Paare, Riegelrüben mit Steintor. Eis steht als `i` in `world`. */
  babies?: WorldBaby[];
  nest?: Point;
  burrows?: WorldBurrow[];
  turnips?: WorldTurnip[];
  heights?: number[][];
  available: string[];
  /**
   * Blöcke aus `available`, die bewusst als Ablenker angeboten werden (höchstens zwei).
   * Alle übrigen Blöcke des Vorrats muss die Musterlösung brauchen (siehe docs/INHALTS_AUDIT.md, K3).
   */
  distractors?: string[];
  /**
   * Angezeigter Blockvorrat: Blöcke der Musterlösung plus Ablenker plus alles, was frühere Level der Welt eingeführt haben. Fehlt er, zeigt der
   * Editor `available`. Erlaubt (Bewertung, Text-Editor) bleibt immer `available`.
   */
  toolbox?: string[];
  /**
   * Blöcke, die frühere Level derselben Welt eingeführt haben und die darum hier mit
   * angezeigt werden (Blöcke werden innerhalb einer Welt nie weniger; siehe `accumulateToolboxes`).
   */
  toolboxCarried?: string[];
  /**
   * Variable Welten nur, wo das Reagieren auf eine unbekannte Welt das Lernziel ist
   * (unbekannte Länge, Anzahl, Eingaben). Sonst hat das Level genau eine feste Welt:
   * eindeutig, für alle gleich, Lösungen vergleichbar.
   */
  variableWorld?: boolean;
  /**
   * „Im Dunkeln“: Die Welt zeigt nur Nutrottos Sicht (Ich-Perspektive). Es gibt keine Übersicht, keinen Kamerawechsel
   * und keine Karte als Text, bis das Level geschafft ist (docs/NUTRIA_MECHANIKEN.md, „Nutrottos Sicht“).
   * Solche Level haben mehrere Runden, damit das Programm auf die Welt reagieren muss.
   */
  eyeOnly?: boolean;
  hint: string;
  starter: Program;
  solution: Program;
  optimalSteps: number;
  /** Program steps before a run stops; default 1000 in the garden, 3000 in the worlds. */
  stepLimit?: number;
  maxBlocks?: number;
  chapterId?: string;
  role?: "core" | "transfer" | "challenge";
  /**
   * Nur Anwenden-Aufgaben (Rakete, Schildkröte, Malroboter): das früheste Gartenkapitel (1 bis 11),
   * nach dem die Aufgabe lösbar ist. Gesetzt aus `anwendenMapping.ts`; sie ist frei, sobald alle
   * Pflichtaufgaben dieses Gartenkapitels gelöst sind, und zeigt die Blöcke des Gartens bis dahin.
   */
  anwendenNach?: number;
  /**
   * Knobelaufgabe (Stern): freiwillig, nie Voraussetzung, eigener Zähler, zählt nicht für „sicher“.
   * Unabhängig von `role`. Noch an keiner Aufgabe gesetzt (die Kür wird gesondert gekürzt).
   */
  knobel?: boolean;
  /**
   * Kurzer Vergleich nach dem Lösen („Zwei Wege …“), wenn die Aufgabe zwei sinnvolle Lösungen hat. Das Kind sieht ihn
   * im Erfolgsfeld. Die zweite Lösung steht beim Inhalt der Welt und wird dort geprüft.
   */
  vergleich?: string;
  version?: number;
  tips?: string[];
  cases?: WorldCase[];
  requirements?: Requirements;
  check?: ConceptCheck;
  rubric?: string[];
  inputs?: Value[];
  initialVariables?: Record<string, Value>;
  expected?: GoalSpec;
  /** Absent or "garten" for Nutrotto's garden; otherwise a world from universes/. */
  universe?: UniverseId;
  /** JSON configuration of the universe (layout, goals, random rounds). */
  universeSetup?: unknown;
  /** Editor tabs offered for this task (default blocks, Python, JavaScript). */
  languages?: ("blocks" | "python" | "javascript" | "sql" | "automaton")[];
}
/** Art eines Schrittes (siehe `WorldState.trailKinds`). */
export type StepKind = "walk" | "hop" | "ramp" | "burrow";
export interface Diagnostic {
  code: string;
  message: string;
  nodeId?: string;
  line?: number;
}
export interface WorldState {
  x: number;
  z: number;
  direction: Direction;
  collected: string[];
  /** Optional for compatibility with saved snapshots from earlier versions. */
  crushed?: string[];
  /** Brücken, die gerade stehen. Schilfbrücken sinken, sobald Nutrotto ihr Feld verlässt. */
  built?: string[];
  /** Jeder Bau einer Brücke in der Reihenfolge, auch gesunkene (für das Ziel „Brücke gebaut“ und die Darstellung). */
  builds?: string[];
  activated?: string[];
  serviced?: string[];
  cargo?: number;
  /** Nummern der Jungtiere auf dem Rücken (höchstens `BACK_CAPACITY`), in der Reihenfolge des Aufnehmens. */
  back?: number[];
  /** Nummern der Jungtiere im Nest, in der Reihenfolge, in der sie hineinkamen. */
  inNest?: number[];
  /** Ids der gefressenen Riegelrüben (ihre Steintore sind umgekippt). */
  eaten?: string[];
  /** Felder, die Nutrotto im letzten Befehl durchlaufen hat (Rutschen, Bau); für die Darstellung. */
  trail?: Point[];
  /**
   * Wie jeder Schritt des letzten Befehls ging: `trailKinds[i]` beschreibt den Schritt von `trail[i]` nach `trail[i + 1]`
   * (also eines weniger als `trail`). "walk" gleich hoch, "hop" eine Stufe hinunter (Hüpfer), "ramp" über die gekippte
   * Rampe (hinauf oder hinunter, siehe Höhen der beiden Felder), "burrow" durch den Bau (Höhen können verschieden sein).
   */
  trailKinds?: StepKind[];
  steps: number;
  status: "ready" | "running" | "success" | "error";
  message: string;
  activeId?: string;
  variables: Record<string, Value>;
  output: Value[];
  inputIndex: number;
  visited: Point[];
  ticks: number;
  error?: Diagnostic;
  /** JSON state of a non-garden universe. */
  universe?: unknown;
  /** Listen aus eigenen Funktionen beim Verlassen (nur Welten): Das Weltziel darf auch lokal gezählte Tabellen anerkennen. */
  localLists?: Value[];
}
export interface Evaluation {
  status: "success" | "error";
  passed: number;
  total: number;
  results: {
    id: string;
    name: string;
    result: WorldState;
    trace: WorldState[];
  }[];
  message: string;
  requirements: string[];
}

/** Learner-facing names of language features, matching the block labels. */
const featureLabels: Record<string, string> = {
  repeat: "die Wiederholung („wiederhole … mal“)",
  while: "die Solange-Schleife („solange …“)",
  if: "die Bedingung („wenn … dann …“)",
  for: "die Zählschleife („für … von … bis vor …“)",
  set: "eine Variable („setze … auf …“)",
  change: "„ändere … um …“",
  define: "eine eigene Funktion („definiere …“)",
  call: "den Aufruf einer eigenen Funktion",
  return: "„gib zurück“",
  write: "die Ausgabe („gib … aus“)",
  read: "die Eingabe („nächste Eingabe“)",
  append: "„hänge … an … an“",
  setItem: "„setze in … Index … auf …“",
  math: "Rechenblöcke (+ − × ÷)",
  logic: "Vergleiche und Verknüpfungen (=, <, und, oder, nicht)",
  and: "„und“",
  or: "„oder“",
  lists: "Listen",
  item: "„in … Index …“ (liste[i])",
  length: "„Länge von …“",
  number: "„Zahl aus …“",
  textPart: "„in … von … bis vor …“ (text_part())",
  collected: "„gesammelte Karotten“",
  move: "„vorwärts“",
  left: "„links drehen“",
  right: "„rechts drehen“",
  collect: "„sammeln“",
  build: "„Brücke bauen“",
  interact: "„Station benutzen“",
  putDown: "„ablegen“",
  babyNumber: "„Nummer des Jungtiers hier“",
  backCount: "„Jungtiere auf dem Rücken“",
  senseAhead: "„vorne ist …?“",
  senseHere: "„hier ist …?“",
};
/** Block label of a feature or world command/sensor, e.g. „Breite der Leinwand“. */
export const featureLabel = (feature: string) => {
  if (featureLabels[feature]) return featureLabels[feature];
  const spec = UNIVERSES.flatMap((universe) => [
    ...universe.commands,
    ...universe.queries,
  ]).find((item) => item.name === feature);
  return spec
    ? `„${spec.block.replace(/%\d/g, "…").replace(/\s+/g, " ").trim()}“`
    : `„${feature}“`;
};

export const EXECUTION_LIMIT = 1000;
/** Worlds compute more per task (texts, sorting, recursion) than the garden. */
export const WORLD_EXECUTION_LIMIT = 3000;
export const stepLimitOf = (task: { stepLimit?: number; universe?: string }) =>
  task.stepLimit ?? (task.universe ? WORLD_EXECUTION_LIMIT : EXECUTION_LIMIT);
export const PROGRAM_NODE_LIMIT = 512;
export const PROGRAM_DEPTH_LIMIT = 16;
export const VALUE_SIZE_LIMIT = 1000;
export const CALL_DEPTH_LIMIT = 16;
/** Recursive world tasks (trees, fractals, Hanoi) nest deeper than the garden. */
export const WORLD_CALL_DEPTH_LIMIT = 64;
const vectors = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;
const conditions: Condition[] = [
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
/** Sensoren, die das Menü „vorne ist …?“ bzw. „hier ist …?“ zusätzlich zu den alten Sensoren anbietet. */
const AHEAD_MENU = new Set<Condition>(["ice", "rock", "gateShut", "edge", "wall"]);
const HERE_MENU = new Set<Condition>([
  "carrotHere",
  "turnipHere",
  "babyHere",
  "nestHere",
  "burrowHere",
]);
const SENSOR_ENTRY_LABEL: Partial<Record<Condition, string>> = {
  ice: "„Eis“",
  rock: "„Fels“",
  gateShut: "„Tor zu“",
  edge: "„Kante“",
  wall: "„Wand“",
  carrotHere: "„Karotte“ (hier)",
  turnipHere: "„Rübe“",
  babyHere: "„Jungtier“",
  nestHere: "„Nest“",
  burrowHere: "„Bau“",
};
/** So viele Jungtiere trägt Nutrotto höchstens auf dem Rücken. */
export const BACK_CAPACITY = 3;
const actions = [
  "move",
  "left",
  "right",
  "collect",
  "build",
  "interact",
  "putDown",
];
const instructionTypes = [
  ...actions,
  "repeat",
  "if",
  "while",
  "set",
  "change",
  "for",
  "define",
  "call",
  "do",
  "return",
  "write",
  "append",
  "setItem",
];
const operators: BinaryOperator[] = [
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
];
const builtinArity: Record<Builtin, number> = {
  read: 0,
  length: 1,
  item: 2,
  number: 1,
  textPart: 3,
  collected: 0,
  babyNumber: 0,
  backCount: 0,
};
const forbiddenNames = new Set([
  "__proto__",
  "prototype",
  "constructor",
  "eval",
  "exec",
  "Function",
  "window",
  "globalThis",
  "process",
  "fetch",
  "import",
  "toString",
  "hasOwnProperty",
  ...instructionTypes,
  ...Object.keys(builtinArity),
  "frontClear",
  "carrotAhead",
  "onCarrot",
  "atGoal",
  "waterAhead",
  "switchAhead",
  "stationAhead",
  "front_clear",
  "carrot_ahead",
  "on_carrot",
  "at_goal",
  "water_ahead",
  "switch_ahead",
  "station_ahead",
  "put_down",
  "ice_ahead",
  "rock_ahead",
  "gate_closed_ahead",
  "edge_ahead",
  "wall_ahead",
  "carrot_here",
  "turnip_here",
  "baby_here",
  "nest_here",
  "burrow_here",
  "baby_number",
  "back_count",
  "iceAhead",
  "rockAhead",
  "gateClosedAhead",
  "edgeAhead",
  "wallAhead",
  "carrotHere",
  "turnipHere",
  "babyHere",
  "nestHere",
  "burrowHere",
  "babyNumber",
  "backCount",
  "text_part",
  "range",
  "let",
  "const",
  "var",
  "function",
  "return",
  "else",
  "if",
  "while",
  "for",
  "def",
  "pass",
  "True",
  "False",
  "true",
  "false",
  "and",
  "or",
  "not",
]);
export function validName(name: unknown): name is string {
  return (
    typeof name === "string" &&
    name !== "_" &&
    /^[A-Za-z_ÄÖÜäöüß][A-Za-z_0-9ÄÖÜäöüß]{0,63}$/.test(name) &&
    !forbiddenNames.has(name)
  );
}
export class ProgramValidationError extends Error {
  code: string;
  nodeId?: string;
  line?: number;
  constructor(message: string, code = "validation", nodeId?: string) {
    super(
      localizeText(
        nodeId?.startsWith("line:")
          ? `Zeile ${nodeId.slice(5)}: ${message}`
          : message,
      ),
    );
    this.name = "ProgramValidationError";
    this.code = code;
    this.nodeId = nodeId;
    const match = nodeId?.match(/^line:(\d+)$/);
    if (match) this.line = Number(match[1]);
  }
}
function cloneValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Validate every branch, including code which the selected world never reaches. */
/** Hints for names learners bring from Python or other languages. */
const foreignNames: Record<string, string> = {
  print: "Zum Ausgeben nimmst du „gib … aus“ (write()).",
  input: "Eingaben liest du mit „nächste Eingabe“ (read()).",
  len: "Die Länge liefert „Länge von …“ (length()).",
  int: "Aus Text wird eine Zahl mit „Zahl aus Text“ (number()).",
  float: "Aus Text wird eine Zahl mit „Zahl aus Text“ (number()).",
  str: "Zahlen und Text verbindest du hier nicht automatisch.",
  range: "range gibt es nur im Kopf einer Zählschleife: for i in range(…).",
  Number: "Aus Text wird eine Zahl mit „Zahl aus Text“ (number()).",
  sum: "Die Summe bildest du selbst: mit einer Schleife und +=.",
  max: "Das Maximum suchst du selbst: mit einer Schleife und einem Vergleich.",
  min: "Das Minimum suchst du selbst: mit einer Schleife und einem Vergleich.",
  abs: "Den Betrag bildest du mit einer Bedingung: Ist x < 0, rechne 0 - x.",
  round: "Runden gibt es hier nicht. Ganze Zahlen bekommst du mit % und /.",
  sorted: "Sortieren baust du hier selbst, zum Beispiel durch Tauschen.",
  append:
    "Anhängen schreibst du als liste.append(wert) (JavaScript: liste.push(wert)).",
  setItem: "Ein Listenfeld setzt du mit liste[i] = wert.",
  alert: "Zum Ausgeben nimmst du „gib … aus“ (write()).",
  parseInt: "Aus Text wird eine Zahl mit „Zahl aus Text“ (number()).",
  String: "Zahlen und Text verbindest du hier nicht automatisch.",
};
function unknownName(name: string, task?: Task): string {
  const hint = foreignNames[name];
  if (hint) return `„${name}“ kenne ich nicht. ${hint}`;
  const universe = getUniverse(task?.universe);
  const commands = (task?.available ?? []).filter(
    (item) =>
      ["move", "left", "right", "collect", "build", "interact", "putDown"].includes(
        item,
      ) || !!universeCommand(universe, item),
  );
  return commands.length &&
    !task?.available.some((item) => ["lists", "read", "length"].includes(item))
    ? `„${name}“ kenne ich nicht. Befehle dieser Aufgabe: ${commands.slice(0, 6).map(featureLabel).join(", ")}. Eigene Befehle musst du zuerst definieren.`
    : `„${name}“ kenne ich nicht. Eigene Befehle musst du zuerst definieren.`;
}

/** What to use instead of a feature the lesson has not unlocked yet. */
function lockedHint(feature: string, task: Task): string {
  if (feature === "for" && task.available.includes("repeat"))
    return " Für eine einfache Wiederholung reicht „wiederhole … mal“ (Python: for _ in range(4):, JavaScript: for (let i = 0; i < 4; i++)).";
  if (feature === "read" && Object.keys(task.initialVariables ?? {}).length)
    return ` Die Werte stehen schon bereit: ${Object.keys(task.initialVariables!).join(", ")}.`;
  return "";
}
export function validateProgram(
  program: unknown,
  task?: Task,
): asserts program is Program {
  let nodes = 0,
    expressionNodes = 0;
  const valueCalls: { name: string; args: number; id?: string }[] = [];
  const definedNames = new Set(
    (Array.isArray(program) ? program : [])
      .filter(
        (node): node is { type: "define"; name: string } =>
          !!node && typeof node === "object" && node.type === "define",
      )
      .map((node) => node.name),
  );
  const bound = new Set<unknown>();
  const collect = (list: unknown, depth: number): void => {
    if (!Array.isArray(list) || depth > 40) return;
    for (const node of list as (Record<string, unknown> | null)[]) {
      if (!node || typeof node !== "object") continue;
      if (node.type === "for") bound.add(node.name);
      if (node.type === "define" && Array.isArray(node.params)) node.params.slice(0, 8).forEach((param) => bound.add(param));
      for (const inner of [node.body, node.then, node.otherwise]) collect(inner, depth + 1);
    }
  };
  collect(program, 1);
  const universe = getUniverse(task?.universe);
  // Without a task only the shape is checked; world names are unique across worlds.
  const worlds = task ? (universe ? [universe] : []) : UNIVERSES;
  const commandSpec = (name: unknown) =>
    typeof name === "string"
      ? worlds.map((item) => universeCommand(item, name)).find(Boolean)
      : undefined;
  const querySpec = (name: unknown) =>
    typeof name === "string"
      ? worlds.map((item) => universeQuery(item, name)).find(Boolean)
      : undefined;
  const fail = (message: string, nodeId?: string): never => {
    throw new ProgramValidationError(message, "validation", nodeId);
  };
  const worldArgs = (
    spec: { name: string; params?: { type: string }[] } | undefined,
    args: unknown,
    id?: string,
  ) => {
    if (!Array.isArray(args) || args.length !== (spec?.params?.length ?? 0))
      fail(
        `${featureLabel(spec?.name ?? "")} braucht ${spec?.params?.length ?? 0} ${(spec?.params?.length ?? 0) === 1 ? "Wert" : "Werte"}.`,
        id,
      );
    (args as unknown[]).forEach((arg, i) => {
      // A whole SQL query or automaton document is one long text argument.
      const document =
        (spec?.name === "runQuery" || spec?.name === "runAutomaton") &&
        typeof arg === "string" &&
        arg.length <= 20000;
      if (!document) expression(arg, 1, id);
      const type = infer(arg, id);
      if (type !== "unknown" && type !== spec?.params?.[i].type)
        fail(
          `${featureLabel(spec?.name ?? "")} braucht an Stelle ${i + 1} ${spec?.params?.[i].type === "number" ? "eine Zahl" : "einen Text"}.`,
          id,
        );
    });
  };
  const exact = (
    object: Record<string, unknown>,
    keys: string[],
    id?: string,
  ) => {
    if (Object.keys(object).some((key) => !keys.includes(key)))
      fail("Ein Block enthält nicht unterstützte Angaben.", id);
  };
  const name = (value: unknown, id?: string) => {
    if (!validName(value))
      fail(
        "Nutze einen eigenen Namen aus Buchstaben, Ziffern und Unterstrichen, der mit einem Buchstaben beginnt.",
        id,
      );
  };
  const enabled = (feature: string, id?: string) => {
    if (task && !task.available.includes(feature))
      fail(
        `${featureLabel(feature).replace(/^./, (c) => c.toUpperCase())} gibt es in dieser Aufgabe noch nicht.${lockedHint(feature, task)}`,
        id,
      );
  };
  /**
   * Menüeinträge wachsen mit dem Kurs: Nennt der Vorrat einzelne Einträge, gelten nur diese; sonst gilt das ganze Menü.
   */
  const menuEntry = (
    block: string,
    sensor: Condition,
    entries: readonly string[],
    id?: string,
  ) => {
    enabled(block, id);
    if (
      task &&
      entries.some((entry) => task.available.includes(entry)) &&
      !task.available.includes(sensor)
    )
      fail(
        `${SENSOR_ENTRY_LABEL[sensor] ?? sensor} gibt es in dieser Aufgabe noch nicht im Menü ${featureLabel(block)}.`,
        id,
      );
  };
  /** Welche Aufgabe welchen Sensor anbietet: Wasser mit „bauen“, Schalter mit „benutzen“, die Menüs mit eigenen Namen. */
  const sensorEnabled = (sensor: Condition, id?: string) => {
    if (sensor === "water") enabled("build", id);
    if (sensor === "switch" || sensor === "station") enabled("interact", id);
    if (AHEAD_MENU.has(sensor)) menuEntry("senseAhead", sensor, MENU_ONLY_ENTRIES.ahead, id);
    if (HERE_MENU.has(sensor)) menuEntry("senseHere", sensor, MENU_ONLY_ENTRIES.here, id);
  };
  const expression = (value: unknown, depth: number, id?: string): void => {
    if (
      ++expressionNodes > PROGRAM_NODE_LIMIT * 8 ||
      depth > PROGRAM_DEPTH_LIMIT
    )
      fail("Dein Ausdruck ist zu groß oder zu tief verschachtelt.", id);
    if (typeof value === "number") {
      if (!Number.isFinite(value)) fail("Eine Zahl muss endlich sein.", id);
      return;
    }
    if (typeof value === "string") {
      if (value.length > VALUE_SIZE_LIMIT)
        fail("Ein Text darf höchstens 1000 Zeichen haben.", id);
      return;
    }
    if (typeof value === "boolean") return;
    if (Array.isArray(value)) {
      enabled("lists", id);
      if (value.length > VALUE_SIZE_LIMIT)
        fail("Eine Liste darf höchstens 1000 Elemente haben.", id);
      value.forEach((item) => expression(item, depth + 1, id));
      return;
    }
    if (!value || typeof value !== "object")
      fail("Dieser Ausdruck ist ungültig.", id);
    const node = value as Record<string, unknown>;
    switch (node.kind) {
      case "var":
        exact(node, ["kind", "name"], id);
        name(node.name, id);
        // Zählvariablen und Eingaben eigener Befehle gehören zu ihrem Baustein, nicht zu „setze“.
        if (!bound.has(node.name as string)) enabled("set", id);
        break;
      case "binary":
        exact(node, ["kind", "op", "left", "right"], id);
        if (!operators.includes(node.op as BinaryOperator))
          fail(
            "Diese Rechen- oder Vergleichsoperation wird nicht unterstützt.",
            id,
          );
        // Unknown names inside are the more helpful message.
        expression(node.left, depth + 1, id);
        expression(node.right, depth + 1, id);
        enabled(
          ["+", "-", "*", "/", "%"].includes(node.op as string)
            ? "math"
            : "logic",
          id,
        );
        break;
      case "not": {
        exact(node, ["kind", "value"], id);
        expression(node.value, depth + 1, id);
        // „nicht“ vor einem Sensor oder einer Frage der Welt kennt jedes Level mit „solange“ (dort als „solange nicht“).
        const inner = node.value as { kind?: unknown } | null;
        if (!((inner?.kind === "sensor" || inner?.kind === "query") && task?.available.includes("while")))
          enabled("logic", id);
        break;
      }
      case "sensor":
        if (
          task &&
          !task.available.includes("if") &&
          !task.available.includes("while")
        )
          fail("Sensoren sind in dieser Aufgabe noch nicht verfügbar.", id);
        exact(node, ["kind", "sensor"], id);
        if (!conditions.includes(node.sensor as Condition))
          fail("Diese Bedingung wird nicht unterstützt.", id);
        sensorEnabled(node.sensor as Condition, id);
        break;
      case "call": {
        exact(node, ["kind", "name", "args"], id);
        if (!validName(node.name))
          fail(
            "In Ausdrücken sind nur read(), length(), item(), number(), textPart(), collected(), Sensoren wie frontClear() und eigene Funktionen mit return erlaubt.",
            id,
          );
        if (!definedNames.has(node.name as string))
          fail(unknownName(node.name as string, task), id);
        enabled("return", id);
        if (!Array.isArray(node.args) || node.args.length > 8)
          fail("Ein Funktionsaufruf darf höchstens acht Argumente haben.", id);
        (node.args as unknown[]).forEach((arg) =>
          expression(arg, depth + 1, id),
        );
        valueCalls.push({
          name: node.name as string,
          args: (node.args as unknown[]).length,
          id,
        });
        break;
      }
      case "query": {
        exact(node, ["kind", "name", "args"], id);
        const spec = querySpec(node.name);
        if (!spec)
          fail(
            universe
              ? `Den Sensor „${String(node.name)}“ gibt es in dieser Welt nicht.`
              : "In Ausdrücken sind nur read(), length(), item(), number(), textPart(), collected() und Sensoren wie frontClear() erlaubt.",
            id,
          );
        enabled(spec!.name, id);
        worldArgs(spec, node.args, id);
        break;
      }
      case "builtin": {
        exact(node, ["kind", "name", "args"], id);
        if (
          typeof node.name !== "string" ||
          !Object.hasOwn(builtinArity, node.name)
        )
          fail("Diese Funktion wird nicht unterstützt.", id);
        if (
          !Array.isArray(node.args) ||
          node.args.length !== builtinArity[node.name as Builtin]
        )
          fail(
            `Die Funktion „${node.name}“ hat eine falsche Anzahl Argumente.`,
            id,
          );
        if (!(
          task?.available.includes("lists") &&
          ["length", "item"].includes(node.name as string)
        ))
          enabled(node.name as string, id);
        (node.args as unknown[]).forEach((arg) =>
          expression(arg, depth + 1, id),
        );
        break;
      }
      default:
        fail("Dieser Ausdruck wird nicht unterstützt.", id);
    }
  };
  type KnownType = "number" | "string" | "boolean" | "list" | "unknown";
  const infer = (value: unknown, id?: string): KnownType => {
    if (Array.isArray(value)) return "list";
    if (
      typeof value === "number" ||
      typeof value === "string" ||
      typeof value === "boolean"
    )
      return typeof value as KnownType;
    const node = value as Record<string, unknown>;
    if (node.kind === "var") return "unknown";
    if (node.kind === "sensor") return "boolean";
    if (node.kind === "query")
      return querySpec(node.name)?.returns ?? "unknown";
    const assertType = (
      actual: KnownType,
      types: KnownType[],
      message: string,
    ) => {
      if (actual !== "unknown" && !types.includes(actual)) fail(message, id);
    };
    if (node.kind === "not") {
      assertType(
        infer(node.value, id),
        ["boolean"],
        "Eine Verneinung braucht wahr oder falsch.",
      );
      return "boolean";
    }
    if (node.kind === "binary") {
      const left = infer(node.left, id),
        right = infer(node.right, id);
      if (node.op === "and" || node.op === "or") {
        assertType(left, ["boolean"], "and/or braucht zwei Wahrheitswerte.");
        assertType(right, ["boolean"], "and/or braucht zwei Wahrheitswerte.");
        return "boolean";
      }
      if (node.op === "==" || node.op === "!=") return "boolean";
      if (node.op === "+" && left === "string" && right === "string")
        return "string";
      if (node.op === "+" && (left === "unknown" || right === "unknown")) {
        assertType(
          left,
          ["number", "string"],
          "Die Addition braucht Zahlen oder zwei Texte.",
        );
        assertType(
          right,
          ["number", "string"],
          "Die Addition braucht Zahlen oder zwei Texte.",
        );
        return "unknown";
      }
      assertType(
        left,
        ["number"],
        "Die Rechnung oder der Vergleich braucht Zahlen; eine automatische Umwandlung findet nicht statt.",
      );
      assertType(
        right,
        ["number"],
        "Die Rechnung oder der Vergleich braucht Zahlen; eine automatische Umwandlung findet nicht statt.",
      );
      return ["<", "<=", ">", ">="].includes(node.op as string)
        ? "boolean"
        : "number";
    }
    const args = (node.args as unknown[]).map((arg) => infer(arg, id));
    switch (node.name) {
      case "length":
        assertType(
          args[0],
          ["list", "string"],
          "„Länge von …“ braucht eine Liste oder einen Text.",
        );
        return "number";
      case "item":
        assertType(
          args[0],
          ["list"],
          "„in … Index …“ braucht eine Liste. Einzelne Zeichen eines Textes holst du mit „in … von … bis vor …“ (text_part()).",
        );
        assertType(args[1], ["number"], "Ein Listenindex braucht eine Zahl.");
        return "unknown";
      case "number":
        assertType(
          args[0],
          ["number", "string"],
          "„Zahl aus …“ braucht eine Zahl oder einen Text.",
        );
        return "number";
      case "textPart":
        assertType(
          args[0],
          ["string"],
          "„in … von … bis vor …“ braucht einen Text.",
        );
        assertType(args[1], ["number"], "Ein Textbereich braucht Zahlen.");
        assertType(args[2], ["number"], "Ein Textbereich braucht Zahlen.");
        return "string";
      case "collected":
      case "babyNumber":
      case "backCount":
        return "number";
      default:
        return "unknown";
    }
  };
  const condition = (value: unknown, id?: string) => {
    if (typeof value === "string" && conditions.includes(value as Condition)) {
      sensorEnabled(value as Condition, id);
      return;
    }
    expression(value, 0, id);
    const type = infer(value, id);
    if (type !== "boolean" && type !== "unknown")
      fail("Eine Bedingung muss wahr oder falsch ergeben.", id);
  };
  function visit(
    sequence: unknown,
    depth: number,
    insideFunction = false,
  ): void {
    if (!Array.isArray(sequence))
      fail("Eine Befehlsfolge muss eine Liste von Blöcken sein.");
    if (depth > PROGRAM_DEPTH_LIMIT)
      fail(
        `Dein Programm ist zu tief verschachtelt. Höchstens ${PROGRAM_DEPTH_LIMIT} Ebenen sind erlaubt.`,
      );
    for (const item of sequence as unknown[]) {
      if (++nodes > PROGRAM_NODE_LIMIT)
        fail(
          `Dein Programm ist zu groß. Höchstens ${PROGRAM_NODE_LIMIT} Blöcke sind erlaubt.`,
        );
      if (!item || typeof item !== "object" || Array.isArray(item))
        fail("Ein Block hat ein ungültiges Format.");
      const node = item as Record<string, unknown>;
      const type = node.type;
      if (typeof type !== "string" || !instructionTypes.includes(type))
        fail("Dein Programm enthält einen unbekannten Befehl.");
      if (
        node.id !== undefined &&
        (typeof node.id !== "string" || node.id.length > 128)
      )
        fail("Die Kennung eines Blocks ist ungültig.");
      const id = node.id as string | undefined;
      if (
        type === "call" &&
        typeof node.name === "string" &&
        !definedNames.has(node.name)
      )
        fail(unknownName(node.name, task), id);
      if (type !== "do") enabled(type as string, id);
      const keys: Record<string, string[]> = {
        repeat: ["count", "body"],
        if: ["condition", "then", "otherwise"],
        while: ["condition", "negate", "body"],
        set: ["name", "value"],
        change: ["name", "value"],
        for: ["name", "start", "end", "step", "body"],
        define: ["name", "params", "body"],
        call: ["name", "args"],
        do: ["name", "args"],
        return: ["value"],
        write: ["value"],
        append: ["name", "value"],
        setItem: ["name", "index", "value"],
      };
      exact(node, ["type", "id", ...(keys[type as string] ?? [])], id);
      if (type === "repeat") {
        if (
          typeof node.count === "number" &&
          (!Number.isInteger(node.count) || node.count < 0 || node.count > 100)
        )
          fail(
            "Eine Wiederholung braucht eine ganze Zahl zwischen 0 und 100.",
            id,
          );
        expression(node.count, 0, id);
        const countType = infer(node.count, id);
        if (countType !== "number" && countType !== "unknown")
          fail(
            "Eine Wiederholung braucht eine ganze Zahl zwischen 0 und 100.",
            id,
          );
        visit(node.body, depth + 1, insideFunction);
      } else if (type === "if") {
        condition(node.condition, id);
        visit(node.then, depth + 1, insideFunction);
        visit(node.otherwise, depth + 1, insideFunction);
      } else if (type === "while") {
        condition(node.condition, id);
        if (node.negate !== undefined && typeof node.negate !== "boolean")
          fail(
            "Die Verneinung einer Bedingung muss wahr oder falsch sein.",
            id,
          );
        visit(node.body, depth + 1, insideFunction);
      } else if (
        ["set", "change", "append", "setItem"].includes(type as string)
      ) {
        name(node.name, id);
        expression(node.value, 0, id);
        infer(node.value, id);
        if (type === "setItem") expression(node.index, 0, id);
      } else if (type === "for") {
        name(node.name, id);
        expression(node.start, 0, id);
        expression(node.end, 0, id);
        for (const bound of [node.start, node.end, node.step ?? 1]) {
          if (node.step !== undefined) expression(node.step, 0, id);
          const boundType = infer(bound, id);
          if (boundType !== "number" && boundType !== "unknown")
            fail(
              "Die Grenzen und Schrittweite einer Zählschleife brauchen ganze Zahlen.",
              id,
            );
        }
        if (node.step !== undefined) expression(node.step, 0, id);
        visit(node.body, depth + 1, insideFunction);
      } else if (type === "define") {
        name(node.name, id);
        if (depth !== 1 || insideFunction)
          fail(
            "Definiere Funktionen auf der obersten Ebene, außerhalb von Schleifen und Funktionen.",
            id,
          );
        if (!Array.isArray(node.params) || node.params.length > 8)
          fail("Eine Funktion darf höchstens acht Parameter haben.", id);
        for (const param of node.params as unknown[]) name(param, id);
        if (
          new Set(node.params as string[]).size !==
          (node.params as string[]).length
        )
          fail("Jeder Parameter braucht einen eigenen Namen.", id);
        visit(node.body, depth + 1, true);
      } else if (type === "call") {
        name(node.name, id);
        if (!Array.isArray(node.args) || node.args.length > 8)
          fail("Ein Funktionsaufruf darf höchstens acht Argumente haben.", id);
        (node.args as unknown[]).forEach((arg) => expression(arg, 0, id));
      } else if (type === "return") {
        if (!insideFunction)
          fail("return steht nur innerhalb einer eigenen Funktion.", id);
        if (node.value !== undefined) {
          expression(node.value, 0, id);
          infer(node.value, id);
        }
      } else if (type === "do") {
        const spec = commandSpec(node.name);
        if (!spec)
          fail(
            `Den Befehl „${String(node.name)}“ gibt es in dieser Welt nicht.`,
            id,
          );
        enabled(spec!.name, id);
        worldArgs(spec, node.args, id);
      } else if (type === "write") {
        expression(node.value, 0, id);
        infer(node.value, id);
      }
      if (
        universe &&
        ["define", "set", "change", "for", "append", "setItem"].includes(
          type as string,
        ) &&
        (universeCommand(universe, node.name as string) ||
          universeQuery(universe, node.name as string))
      )
        fail(
          `„${String(node.name)}“ ist schon ein Befehl dieser Welt. Wähle einen anderen Namen.`,
          id,
        );
    }
  }
  visit(program, 1);
  const definitions = new Map<
    string,
    Extract<Instruction, { type: "define" }>
  >();
  for (const node of program as Program)
    if (node.type === "define") {
      if (definitions.has(node.name))
        fail(`Die Funktion „${node.name}“ wurde schon definiert.`, node.id);
      definitions.set(node.name, node);
    }
  for (const node of allNodes(program as Program))
    if (node.type === "call") {
      const definition = definitions.get(node.name);
      if (!definition)
        fail(
          `Unbekannter Befehl „${node.name}“. Definiere eine eigene Funktion vor ihrem Aufruf.`,
          node.id,
        );
      if (node.args.length !== definition!.params.length)
        fail(
          `Die Funktion „${node.name}“ braucht ${definition!.params.length === 1 ? "1 Argument" : `${definition!.params.length} Argumente`}.`,
          node.id,
        );
    }
  for (const call of valueCalls) {
    const definition = definitions.get(call.name);
    if (!definition)
      fail(
        `Die Funktion „${call.name}“ ist nicht definiert. In Ausdrücken sind nur eingebaute Funktionen, Sensoren und eigene Funktionen mit return erlaubt.`,
        call.id,
      );
    if (call.args !== definition!.params.length)
      fail(
        `Die Funktion „${call.name}“ braucht ${definition!.params.length === 1 ? "1 Argument" : `${definition!.params.length} Argumente`}.`,
        call.id,
      );
    if (
      !allNodes(definition!.body).some(
        (item) => item.type === "return" && item.value !== undefined,
      )
    )
      fail(
        `„${call.name}“ liefert kein Ergebnis. Eine Funktion im Ausdruck braucht „return wert“.`,
        call.id,
      );
  }
  const max = task?.requirements?.maxBlocks ?? task?.maxBlocks;
  if (max !== undefined && nodes > max)
    fail(
      `Du verwendest ${nodes} Blöcke, höchstens ${max} sind erlaubt. Fasse Gleiches zusammen (${task?.available.includes("define") ? "Wiederholung oder eigene Funktion" : "Wiederholung"}).`,
    );
}

export function countBlocks(program: Program): number {
  return program.reduce(
    (total, node) =>
      total +
      1 +
      ("body" in node
        ? countBlocks(node.body)
        : node.type === "if"
          ? countBlocks(node.then) + countBlocks(node.otherwise)
          : 0),
    0,
  );
}
export function createState(task: Task): WorldState {
  return {
    ...task.start,
    collected: [],
    crushed: [],
    built: [],
    builds: [],
    activated: [],
    serviced: [],
    cargo: 0,
    back: [],
    inNest: [],
    eaten: [],
    steps: 0,
    status: "ready",
    message: "Bereit! Verbinde deine Blöcke und starte Nutrotto.",
    variables: cloneValue(task.initialVariables ?? {}),
    output: [],
    inputIndex: 0,
    visited: [{ x: task.start.x, z: task.start.z }],
    ticks: 0,
    ...(getUniverse(task.universe)
      ? {
          universe: getUniverse(task.universe)!.create(
            cloneValue(task.universeSetup),
          ),
          message: "Bereit! Verbinde deine Blöcke und starte das Programm.",
        }
      : {}),
  };
}
function copy(state: WorldState): WorldState {
  return {
    ...state,
    collected: [...state.collected],
    crushed: [...(state.crushed ?? [])],
    built: [...(state.built ?? [])],
    builds: [...(state.builds ?? [])],
    activated: [...(state.activated ?? [])],
    serviced: [...(state.serviced ?? [])],
    back: [...(state.back ?? [])],
    inNest: [...(state.inNest ?? [])],
    eaten: [...(state.eaten ?? [])],
    ...(state.trail ? { trail: state.trail.map((point) => ({ ...point })) } : {}),
    ...(state.trailKinds ? { trailKinds: [...state.trailKinds] } : {}),
    variables: cloneValue(state.variables),
    output: cloneValue(state.output),
    visited: state.visited.map((point) => ({ ...point })),
    ...(state.error ? { error: { ...state.error } } : {}),
    ...(state.universe !== undefined
      ? { universe: cloneValue(state.universe) }
      : {}),
  };
}
export function frontPosition(
  state: Pick<WorldState, "x" | "z" | "direction">,
): Point {
  const [dx, dz] = vectors[state.direction];
  return { x: state.x + dx, z: state.z + dz };
}
const pointKey = (point: Point): string => `${point.x},${point.z}`;
const samePoint = (a: Point, b: Point): boolean => a.x === b.x && a.z === b.z;
/** A gate stays closed until one of its linked switches is on. */
export function gateClosed(
  task: Task,
  state: WorldState,
  point: Point,
): boolean {
  const linked = (task.switches ?? []).filter((control) =>
    control.gates.some((gate) => samePoint(gate, point)),
  );
  return (
    linked.length > 0 &&
    !linked.some((control) => (state.activated ?? []).includes(control.id))
  );
}
/** Stationen (Laterne, Beet, Pakete) und Schalter stehen auf ihrem Feld: Nutrotto benutzt sie von davor, betreten kann er sie nicht. */
export function objectAt(task: Task, point: Point) {
  const station = (task.stations ?? []).find((item) =>
    samePoint(item.position, point),
  );
  if (station) return { kind: station.kind } as const;
  if ((task.switches ?? []).some((item) => samePoint(item.position, point)))
    return { kind: "switch" } as const;
  return undefined;
}
const OBJECT_NAMES = {
  beacon: "eine Laterne",
  garden: "ein Blumenbeet",
  pickup: "eine Paketabholung",
  delivery: "ein Briefkasten für die Lieferung",
  switch: "ein Schalter",
} as const;
export function objectBlockMessage(kind: keyof typeof OBJECT_NAMES): string {
  return `Auf diesem Feld steht ${OBJECT_NAMES[kind]}. Nutrotto kann nicht darauf laufen. Stell dich davor und benutze sie.`;
}
/** Jungtier auf dem Boden an diesem Feld (nicht auf dem Rücken, nicht im Nest). */
export function babyOnGround(task: Task, state: WorldState, point: Point) {
  const baby = (task.babies ?? []).find((item) =>
    samePoint(item.position, point),
  );
  return baby &&
    !(state.back ?? []).includes(baby.number) &&
    !(state.inNest ?? []).includes(baby.number)
    ? baby
    : undefined;
}
/** Riegelrübe an diesem Feld, die noch nicht gefressen ist. */
export function turnipAt(task: Task, state: WorldState, point: Point) {
  return (task.turnips ?? []).find(
    (item) =>
      samePoint(item.position, point) && !(state.eaten ?? []).includes(item.id),
  );
}
/** Das Steintor, das an diesem Feld noch steht (seine Rübe ist nicht gefressen). */
export function standingGate(task: Task, state: WorldState, point: Point) {
  return (task.turnips ?? []).find(
    (item) =>
      samePoint(item.gate, point) && !(state.eaten ?? []).includes(item.id),
  );
}
/** Ein umgekipptes Steintor ist ein Weg; über Wasser ist es eine Brücke. */
export function fallenGate(task: Task, state: WorldState, point: Point) {
  return (task.turnips ?? []).find(
    (item) =>
      samePoint(item.gate, point) && (state.eaten ?? []).includes(item.id),
  );
}
export const nestAt = (task: Task, point: Point) =>
  !!task.nest && samePoint(task.nest, point);
export const burrowAt = (task: Task, point: Point) =>
  (task.burrows ?? []).find((item) => samePoint(item.position, point));
/** Der andere Eingang desselben Baus. */
export const burrowPartner = (task: Task, point: Point) => {
  const entrance = burrowAt(task, point);
  return entrance
    ? (task.burrows ?? []).find(
        (item) => item.id === entrance.id && item !== entrance,
      )
    : undefined;
};
/** Schilfbrücken (Nutria-Look) tragen nur einmal; Holzstege der archivierten Aufgaben bleiben für immer. */
const reedBridgesSink = (task: Task): boolean => usesNutriaLook(task);
/** Wasserfeld, über das man gehen kann: gebaute Brücke oder umgekipptes Steintor. */
const bridged = (task: Task, state: WorldState, point: Point): boolean =>
  (state.built ?? []).includes(pointKey(point)) ||
  !!fallenGate(task, state, point);
export function walkable(task: Task, state: WorldState, point: Point): boolean {
  const tile = task.world[point.z]?.[point.x];
  return (
    (tile === "." ||
      tile === "i" ||
      (tile === "~" && bridged(task, state, point))) &&
    !gateClosed(task, state, point) &&
    !standingGate(task, state, point) &&
    !(task.objectsBlock && objectAt(task, point))
  );
}
/**
 * Wie ein Schritt das gekippte Rampenfeld eines gefressenen Steintors berührt (siehe `rampStep`): Das Rampenfeld betritt
 * und verlässt man nur in Rampenrichtung, vom Fuß her oder von oben herab; von der Seite geht es nicht.
 */
function rampTouch(
  task: Task,
  state: WorldState,
  from: Point,
  to: Point,
): { step: RampStep; entering: boolean } | undefined {
  for (const turnip of task.turnips ?? []) {
    if (!(state.eaten ?? []).includes(turnip.id)) continue;
    const direction = rampDirection(task, turnip.gate);
    if (direction === undefined) continue;
    const step = rampStep(from, to, turnip.gate, direction);
    if (step) return { step, entering: samePoint(to, turnip.gate) };
  }
  return undefined;
}
export type Passage =
  | { ok: true; kind: StepKind }
  | { ok: false; code: "too_deep" | "height_wall" | "ramp_side"; message: string };
export const TOO_DEEP_MESSAGE =
  "Zu tief, da springt Nutrotto nicht hinunter.";
export const HEIGHT_WALL_MESSAGE =
  "Die Kante ist zu hoch. Nach oben geht es nur durch einen Bau oder über eine Rampe.";
export const RAMP_SIDE_MESSAGE =
  "Auf die Rampe kommt Nutrotto nur von vorne, von der Seite ist sie zu schräg.";
export const RAMP_SIDE_LEAVE_MESSAGE =
  "Von der Rampe geht Nutrotto nur nach vorne oder hinten weg, zur Seite ist sie zu schräg.";
/**
 * Höhenregel eines Schrittes zwischen Nachbarfeldern (docs/HOEHEN_KONZEPT.md): gleich hoch = Gehen, genau eine Stufe
 * tiefer = Hüpfer, zwei oder mehr tiefer = zu tief, höher = Wand. Das gekippte Rampenfeld eines gefressenen Steintors
 * betritt und verlässt man nur in Rampenrichtung (vom Fuß her oder von oben herab, über die Rampe geht es hinauf und
 * hinunter); von der Seite ist es zu schräg. Der Bau umgeht die Höhen (er teleportiert) und wird hier nicht geprüft.
 */
export function heightPassage(
  task: Task,
  state: WorldState,
  from: Point,
  to: Point,
): Passage {
  if (!hasHeights(task)) return { ok: true, kind: "walk" };
  const touch = rampTouch(task, state, from, to);
  if (touch?.step === "ramp") return { ok: true, kind: "ramp" };
  if (touch?.step === "side")
    return {
      ok: false,
      code: "ramp_side",
      message: touch.entering ? RAMP_SIDE_MESSAGE : RAMP_SIDE_LEAVE_MESSAGE,
    };
  const step = heightStep(task, from, to);
  if (step === "flat") return { ok: true, kind: "walk" };
  if (step === "hop") return { ok: true, kind: "hop" };
  if (step === "tooDeep")
    return { ok: false, code: "too_deep", message: TOO_DEEP_MESSAGE };
  return { ok: false, code: "height_wall", message: HEIGHT_WALL_MESSAGE };
}
/** „Weg frei“: begehbar und ohne Höhenhindernis (eine Stufe hinunter zählt als frei). */
function pathClear(task: Task, state: WorldState, to: Point): boolean {
  return (
    walkable(task, state, to) &&
    heightPassage(task, state, { x: state.x, z: state.z }, to).ok
  );
}
function carrotAt(task: Task, state: WorldState, point: Point): boolean {
  return (
    task.carrots.some((carrot) => samePoint(carrot, point)) &&
    !state.collected.includes(pointKey(point)) &&
    !(state.crushed ?? []).includes(pointKey(point))
  );
}
function testCondition(
  task: Task,
  state: WorldState,
  condition: Condition,
): boolean {
  if (condition === "goal")
    return state.x === task.goal.x && state.z === task.goal.z;
  const here = { x: state.x, z: state.z };
  if (condition === "carrotHere") return carrotAt(task, state, here);
  if (condition === "turnipHere") return !!turnipAt(task, state, here);
  if (condition === "babyHere") return !!babyOnGround(task, state, here);
  if (condition === "nestHere") return nestAt(task, here);
  if (condition === "burrowHere") return !!burrowAt(task, here);
  const { x, z } = frontPosition(state);
  if (condition === "ice") return task.world[z]?.[x] === "i";
  if (condition === "rock") return task.world[z]?.[x] === "#";
  if (condition === "gateShut")
    return (
      gateClosed(task, state, { x, z }) || !!standingGate(task, state, { x, z })
    );
  if (condition === "edge" || condition === "wall") {
    // Nur begehbare Felder: Fels, Wasser und Tore bleiben „Fels“, „Wasser“ und „Tor zu“.
    if (!walkable(task, state, { x, z })) return false;
    const passage = heightPassage(task, state, here, { x, z });
    // Die Rampe von der Seite ist wie eine Wand: nicht frei.
    if (condition === "wall") return !passage.ok && (passage.code === "height_wall" || passage.code === "ramp_side");
    return passage.ok && heightStep(task, here, { x, z }) === "hop";
  }
  if (condition === "water")
    return (
      task.world[z]?.[x] === "~" &&
      !bridged(task, state, { x, z }) &&
      !standingGate(task, state, { x, z })
    );
  if (condition === "switch")
    return (task.switches ?? []).some((control) =>
      samePoint(control.position, { x, z }),
    );
  if (condition === "station")
    return (task.stations ?? []).some(
      (station) =>
        samePoint(station.position, { x, z }) &&
        !(state.serviced ?? []).includes(station.id),
    );
  if (condition === "carrot")
    return walkable(task, state, { x, z }) && carrotAt(task, state, { x, z });
  return pathClear(task, state, { x, z });
}
const equal = (left: Value, right: Value): boolean =>
  typeof left === typeof right &&
  (Array.isArray(left)
    ? Array.isArray(right) &&
      left.length === right.length &&
      left.every((value, index) => equal(value, right[index]))
    : left === right);

/** Select an independent test world while preserving course metadata and source program. */
export function taskForCase(task: Task, index: number): Task {
  if (!Number.isInteger(index) || index < 0)
    throw new ProgramValidationError("Diese Testwelt gibt es nicht.", "case");
  if (!task.cases?.length) {
    if (index !== 0)
      throw new ProgramValidationError("Diese Testwelt gibt es nicht.", "case");
    return { ...task };
  }
  const selected = task.cases[index];
  if (!selected)
    throw new ProgramValidationError("Diese Testwelt gibt es nicht.", "case");
  return {
    ...task,
    world: [...selected.world],
    start: { ...selected.start },
    goal: { ...selected.goal },
    carrots: selected.carrots.map((point) => ({ ...point })),
    bridges: cloneValue(selected.bridges ?? []),
    switches: cloneValue(selected.switches ?? []),
    stations: cloneValue(selected.stations ?? []),
    babies: cloneValue(selected.babies ?? []),
    nest: selected.nest ? { ...selected.nest } : undefined,
    burrows: cloneValue(selected.burrows ?? []),
    turnips: cloneValue(selected.turnips ?? []),
    heights: selected.heights ? cloneValue(selected.heights) : undefined,
    inputs: cloneValue(
      selected.inputs ??
        (selected.universeSetup as { inputs?: Value[] } | undefined)?.inputs ??
        [],
    ),
    initialVariables: cloneValue(
      selected.initialVariables ?? task.initialVariables ?? {},
    ),
    expected: cloneValue(selected.expected ?? task.expected ?? {}),
    ...(selected.solution ? { solution: cloneValue(selected.solution) } : {}),
    ...(selected.universeSetup !== undefined || task.universeSetup !== undefined
      ? {
          universeSetup: cloneValue(
            selected.universeSetup ?? task.universeSetup,
          ),
        }
      : {}),
  };
}

interface CallRecord {
  node: Extract<Instruction, { type: "call" }>;
  definition: Instruction;
  args: Value[];
  effects: string[];
  task: Task;
  occurrence: number;
  context: string;
  /** Outermost running call of the same function (itself if there is none). */
  root?: CallRecord;
}
interface RuntimeEvidence {
  executed: Set<Instruction>;
  inactive: Set<Instruction>;
  effectfulControls: Set<Instruction>;
  controlBindings: Map<
    Instruction,
    { name: string; before: ControlProof; after: ControlProof }[]
  >;
  writtenProofs: ControlProof[];
  proofUnavailable: boolean;
  functions: Set<Instruction>;
  calls: Set<Instruction>;
  parameterFunctions: Set<Instruction>;
  effectiveFunctions: Set<Instruction>;
  callRecords: CallRecord[];
  nested: boolean;
  nestedOuters: Set<Instruction>;
  /** Höchste Zahl der Durchläufe je Schleifenknoten (nur gesetzt, wenn `requirements.tragend` geprüft wird). */
  maxIterations?: Map<Instruction, number>;
  /** A function called itself (directly or indirectly) during the run. */
  recursive?: boolean;
  recursiveDefinitions?: Set<Instruction>;
}
type ControlProof =
  | { kind: "constant"; value: Value }
  | { kind: "origin"; id: string; value: Value }
  | {
      kind: "operation";
      op: BinaryOperator | Builtin | "not" | "list" | "append" | "setItem";
      args: ControlProof[];
    };
interface ProofBudget {
  probes: number;
  operations: number;
}
const CONTROL_PROBE_LIMIT = 512;
const CONTROL_OPERATION_LIMIT = 100000;

/** Pure, bounded expression analysis. It never executes a program or another world. */
function proofValue(
  term: ControlProof,
  changes = new Map<string, Value>(),
  budget?: ProofBudget,
): Value {
  const memo = new Map<ControlProof, Value>();
  const number = (value: Value) => {
    if (typeof value !== "number" || !Number.isFinite(value))
      throw new Error("type");
    return value;
  };
  const boolean = (value: Value) => {
    if (typeof value !== "boolean") throw new Error("type");
    return value;
  };
  const visit = (node: ControlProof, depth = 0): Value => {
    if (memo.has(node)) return memo.get(node)!;
    if (budget && ++budget.operations > CONTROL_OPERATION_LIMIT)
      throw new Error("limit");
    if (depth > 128 || memo.size > PROGRAM_NODE_LIMIT * 4)
      throw new Error("limit");
    if (node.kind === "constant") return node.value;
    if (node.kind === "origin")
      return changes.has(node.id) ? changes.get(node.id)! : node.value;
    if (node.op === "list" && !node.args.length) return [];
    const left = visit(node.args[0], depth + 1);
    let result: Value;
    if (node.op === "and")
      result = boolean(left) && boolean(visit(node.args[1], depth + 1));
    else if (node.op === "or")
      result = boolean(left) || boolean(visit(node.args[1], depth + 1));
    else if (node.op === "not") result = !boolean(left);
    else {
      const args = [
        left,
        ...node.args.slice(1).map((arg) => visit(arg, depth + 1)),
      ];
      switch (node.op) {
        case "list":
          result = args;
          break;
        case "append":
          if (!Array.isArray(left)) throw new Error("type");
          result = [...left, args[1]];
          break;
        case "setItem": {
          const index = number(args[1]);
          if (
            !Array.isArray(left) ||
            !Number.isInteger(index) ||
            index < 0 ||
            index >= left.length
          )
            throw new Error("index");
          result = [...left];
          result[index] = args[2];
          break;
        }
        case "length":
          if (typeof left !== "string" && !Array.isArray(left))
            throw new Error("type");
          result = left.length;
          break;
        case "item": {
          const index = number(args[1]);
          if (
            !Array.isArray(left) ||
            !Number.isInteger(index) ||
            index < 0 ||
            index >= left.length
          )
            throw new Error("index");
          result = left[index];
          break;
        }
        case "number":
          if (
            typeof left !== "number" &&
            (typeof left !== "string" ||
              !/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(
                left.trim(),
              ))
          )
            throw new Error("type");
          result = number(typeof left === "number" ? left : Number(left));
          break;
        case "textPart": {
          const start = number(args[1]),
            end = number(args[2]);
          if (
            typeof left !== "string" ||
            !Number.isInteger(start) ||
            !Number.isInteger(end) ||
            start < 0 ||
            end < start ||
            end > left.length
          )
            throw new Error("index");
          result = left.slice(start, end);
          break;
        }
        case "+":
          result =
            typeof left === "string" && typeof args[1] === "string"
              ? left + args[1]
              : number(left) + number(args[1]);
          break;
        case "-":
          result = number(left) - number(args[1]);
          break;
        case "*":
          result = number(left) * number(args[1]);
          break;
        case "/":
        case "%":
          if (number(args[1]) === 0) throw new Error("arithmetic");
          result =
            node.op === "/"
              ? number(left) / number(args[1])
              : ((number(left) % number(args[1])) + number(args[1])) %
                number(args[1]);
          break;
        case "==":
          result = equal(left, args[1]);
          break;
        case "!=":
          result = !equal(left, args[1]);
          break;
        case "<":
          result =
            typeof left === "string" && typeof args[1] === "string"
              ? left < args[1]
              : number(left) < number(args[1]);
          break;
        case "<=":
          result =
            typeof left === "string" && typeof args[1] === "string"
              ? left <= args[1]
              : number(left) <= number(args[1]);
          break;
        case ">":
          result =
            typeof left === "string" && typeof args[1] === "string"
              ? left > args[1]
              : number(left) > number(args[1]);
          break;
        case ">=":
          result =
            typeof left === "string" && typeof args[1] === "string"
              ? left >= args[1]
              : number(left) >= number(args[1]);
          break;
        default:
          throw new Error("unsupported");
      }
    }
    if (typeof result === "number" && !Number.isFinite(result))
      throw new Error("arithmetic");
    if (
      (Array.isArray(result) || typeof result === "string") &&
      result.length > VALUE_SIZE_LIMIT
    )
      throw new Error("limit");
    memo.set(node, result);
    return result;
  };
  if (term.kind === "operation" && term.op === "list" && !term.args.length)
    return [];
  return visit(term);
}
function proofAlternatives(value: Value, depth = 0): Value[] {
  if (typeof value === "number")
    return [0, 1, 2, value + 1, ...(value < 0 ? [-1, value - 1] : [])];
  if (typeof value === "boolean") return [!value];
  if (typeof value === "string")
    return [
      "",
      "0",
      "1",
      value ? `${value[0] === "a" ? "b" : "a"}${value.slice(1)}` : "a",
      `${value}a`,
    ];
  const alternatives: Value[] = [
    [],
    [0],
    [1],
    [0, 1],
    [1, 0],
    [2, 0],
    [[]],
    [[0]],
  ];
  if (depth >= 4) return alternatives;
  // Preserve the shape while varying every slot: an observed maximum or
  // aggregate can depend on an entry beyond the individually sampled prefix.
  const vary = (item: Value, at: number): Value =>
    Array.isArray(item)
      ? at < 4
        ? item.map((child) => vary(child, at + 1))
        : item
      : typeof item === "number"
        ? item + 1
        : typeof item === "boolean"
          ? !item
          : `${item}a`;
  alternatives.push(value.map((item) => vary(item, depth + 1)));
  for (let index = 0; index < Math.min(value.length, 4); index++)
    for (const replacement of proofAlternatives(value[index], depth + 1).slice(
      0,
      4,
    )) {
      const next = [...value];
      next[index] = replacement;
      alternatives.push(next);
    }
  return alternatives;
}
function proofCan(
  term: ControlProof,
  accepts: (value: Value) => boolean,
  budget: ProofBudget,
  acceptsOrigin: (id: string) => boolean = () => true,
): boolean {
  const origins = new Map<string, Value>(),
    seen = new Set<ControlProof>();
  const visit = (node: ControlProof) => {
    if (seen.has(node) || seen.size >= PROGRAM_NODE_LIMIT * 4) return;
    if (++budget.operations > CONTROL_OPERATION_LIMIT) return;
    seen.add(node);
    if (node.kind === "origin" && acceptsOrigin(node.id))
      origins.set(node.id, node.value);
    else if (node.kind === "operation") node.args.forEach(visit);
  };
  visit(term);
  const validAlternative = (value: Value): boolean => {
    let parts = 0;
    const check = (item: Value, depth: number): boolean =>
      ++parts <= VALUE_SIZE_LIMIT &&
      depth <= PROGRAM_DEPTH_LIMIT &&
      (typeof item === "number"
        ? Number.isFinite(item)
        : typeof item === "string"
          ? item.length <= VALUE_SIZE_LIMIT
          : Array.isArray(item)
            ? item.length <= VALUE_SIZE_LIMIT &&
              item.every((child) => check(child, depth + 1))
            : typeof item === "boolean");
    return check(value, 0);
  };
  for (const [id, value] of origins)
    for (const alternative of proofAlternatives(value)) {
      if (equal(value, alternative) || !validAlternative(alternative)) continue;
      if (
        ++budget.probes > CONTROL_PROBE_LIMIT ||
        budget.operations >= CONTROL_OPERATION_LIMIT
      )
        return false;
      try {
        if (accepts(proofValue(term, new Map([[id, alternative]]), budget)))
          return true;
      } catch {
        /* Invalid type, index or arithmetic probes are never useful evidence. */
      }
    }
  return false;
}
function proofVariesWithInput(
  term: ControlProof,
  budget: ProofBudget,
): boolean {
  let known = false,
    baseline: Value = 0;
  try {
    baseline = proofValue(term, new Map(), budget);
    known = true;
  } catch {
    /* A dormant index can be unavailable on empty data. */
  }
  return proofCan(
    term,
    (value) => {
      if (!known) {
        baseline = value;
        known = true;
        return false;
      }
      return !equal(value, baseline);
    },
    budget,
    (id) => id.startsWith("input:") || id.startsWith("variable:"),
  );
}
/** Thrown by `return` and caught at the function call that is being left. */
class ReturnSignal {
  constructor(readonly value: Value | undefined) {}
}
const pureEffect =
  "Eine Funktion, deren Ergebnis in einem Ausdruck benutzt wird, darf nur rechnen und Sensoren lesen. Rufe Befehle mit Wirkung als eigene Anweisung auf.";
function* execution(
  task: Task,
  program: Program,
  evidence: RuntimeEvidence,
): Generator<WorldState, WorldState, void> {
  let state = createState(task);
  let scope: Record<string, Value> = state.variables;
  const universe = getUniverse(task.universe);
  let callProofs = 0;
  /** > 0 while a function runs inside an expression: no world effects allowed. */
  let pureDepth = 0;
  const worldQuery = (
    name: string,
    args: Value[],
    world = state.universe,
  ): Value => {
    if (!universe)
      throw new ProgramValidationError(
        "Diese Welt hat keine Sensoren.",
        "universe",
      );
    return universe.ask(world, name, args, task.universeSetup);
  };
  let symbols = new Map<string, ControlProof>(
    Object.entries(task.initialVariables ?? {}).map(([name, value]) => [
      name,
      { kind: "origin", id: `variable:${name}`, value: cloneValue(value) },
    ]),
  );
  const globalSymbols = symbols;
  let latentSymbols = new Map<string, ControlProof[]>();
  const proofBudget: ProofBudget = { probes: 0, operations: 0 };
  let effects = 0;
  let callDepth = 0;
  let activeDefinition: Extract<Instruction, { type: "define" }> | undefined;
  const activeCalls: CallRecord[] = [];
  /** Definitions currently running, statement and expression calls alike. */
  const callStack: Instruction[] = [];
  const noteRecursion = (definition: Instruction) => {
    const first = callStack.indexOf(definition);
    if (first < 0) return;
    evidence.recursive = true;
    evidence.recursiveDefinitions ??= new Set();
    for (const entry of callStack.slice(first))
      evidence.recursiveDefinitions.add(entry);
  };
  const stepLimit = stepLimitOf(task);
  const callDepthLimit = task.universe
    ? WORLD_CALL_DEPTH_LIMIT
    : CALL_DEPTH_LIMIT;
  const depthMessage = `Mehr als ${callDepthLimit} Funktionsaufrufe sind gleichzeitig offen. Prüfe, ob deine Rekursion einen Basisfall erreicht und jeder Aufruf kleiner wird.`;
  const loops: { node: Instruction; iteration: number }[] = [];
  const countIteration = (node: Instruction, iteration: number) => {
    const counts = evidence.maxIterations;
    if (counts && iteration > (counts.get(node) ?? 0)) counts.set(node, iteration);
  };
  const proof = (
    value: Expression,
    cursor = { input: state.inputIndex },
    bindings?: Map<string, ControlProof>,
  ): ControlProof => {
    if (++proofBudget.operations > CONTROL_OPERATION_LIMIT) {
      evidence.proofUnavailable = true;
      return { kind: "constant", value: 0 };
    }
    if (Array.isArray(value))
      return {
        kind: "operation",
        op: "list",
        args: value.map((item) => proof(item, cursor, bindings)),
      };
    if (!value || typeof value !== "object") return { kind: "constant", value };
    if (value.kind === "var")
      return (
        bindings?.get(value.name) ??
        (Object.hasOwn(scope, value.name)
          ? symbols.get(value.name)
          : globalSymbols.get(value.name)) ?? {
          kind: "constant",
          value:
            (Object.hasOwn(scope, value.name)
              ? scope[value.name]
              : globals[value.name]) ?? 0,
        }
      );
    if (value.kind === "sensor")
      return {
        kind: "origin",
        id: `sensor:${value.sensor}:${state.x},${state.z},${state.direction}:${JSON.stringify([state.collected, state.crushed, state.built, state.activated, state.serviced, state.cargo, state.back, state.inNest, state.eaten])}`,
        value: testCondition(task, state, value.sensor),
      };
    if (value.kind === "not")
      return {
        kind: "operation",
        op: "not",
        args: [proof(value.value, cursor, bindings)],
      };
    if (value.kind === "binary")
      return {
        kind: "operation",
        op: value.op,
        args: [
          proof(value.left, cursor, bindings),
          proof(value.right, cursor, bindings),
        ],
      };
    if (value.kind === "query")
      return {
        kind: "origin",
        id: `query:${value.name}:${JSON.stringify(state.universe)}:${JSON.stringify(value.args)}`,
        value: (() => {
          try {
            // A proof only reads: it runs on a copy, so that looks are not counted
            // for operands which the program itself never evaluates.
            return worldQuery(
              value.name,
              value.args.map((item) =>
                proofValue(proof(item, cursor, bindings)),
              ),
              structuredClone(state.universe),
            );
          } catch {
            return 0;
          }
        })(),
      };
    if (value.name === "read") {
      const index = cursor.input++;
      if (index >= (task.inputs?.length ?? 0))
        return { kind: "constant", value: 0 };
      return {
        kind: "origin",
        id: `input:${index}`,
        value: cloneValue(task.inputs?.[index] ?? 0),
      };
    }
    if (value.name === "collected")
      return {
        kind: "origin",
        id: `collected:${JSON.stringify(state.collected)}`,
        value: state.collected.length,
      };
    if (value.name === "babyNumber" || value.name === "backCount")
      return {
        kind: "origin",
        id: `${value.name}:${state.x},${state.z}:${JSON.stringify([state.back, state.inNest])}`,
        value:
          value.name === "backCount"
            ? (state.back ?? []).length
            : (babyOnGround(task, state, { x: state.x, z: state.z })?.number ?? 0),
      };
    // Results of own functions are not analysed symbolically.
    if (value.kind === "call")
      return {
        kind: "origin",
        id: `call:${value.name}:${++callProofs}`,
        value: 0,
      };
    return {
      kind: "operation",
      op: value.name,
      args: value.args.map((item) => proof(item, cursor, bindings)),
    };
  };
  const conditionProof = (value: Condition | Expression): ControlProof =>
    proof(
      typeof value === "string" && conditions.includes(value as Condition)
        ? { kind: "sensor", sensor: value as Condition }
        : value,
    );
  const proofVariants = (value: Expression): ControlProof[] => {
    if (!task.requirements?.inputFlow) return [];
    const names = new Set<string>();
    const visit = (item: unknown) => {
      if (!item || typeof item !== "object") return;
      if ("kind" in item && item.kind === "var" && "name" in item)
        names.add(String(item.name));
      else Object.values(item).forEach(visit);
    };
    visit(value);
    const alternatives: ControlProof[] = [];
    for (const name of names)
      for (const alternative of latentSymbols.get(name) ?? []) {
        alternatives.push(
          proof(
            value,
            { input: state.inputIndex },
            new Map([[name, alternative]]),
          ),
        );
        if (alternatives.length >= 4) return alternatives;
      }
    return alternatives;
  };
  const can = (
    term: ControlProof,
    accepts: (value: Value) => boolean,
  ): boolean =>
    !task.cases?.length &&
    !!task.requirements?.types?.length &&
    proofCan(term, accepts, proofBudget);
  const inactiveBranch = (
    node: Instruction,
    branch: Program,
    depends: boolean,
  ) => {
    if (!task.cases?.length && depends && branch.length) {
      evidence.inactive.add(node);
      for (const child of allNodes(branch))
        if (child.type !== "define" && child.type !== "call")
          evidence.inactive.add(child);
      if (task.requirements?.inputFlow) {
        const bindings = new Map(symbols),
          changed = new Set<string>();
        if (node.type === "for") bindings.set(node.name, proof(node.start));
        const possible = (
          term: ControlProof,
          accepts: (value: Value) => boolean,
        ): boolean => {
          try {
            if (accepts(proofValue(term, new Map(), proofBudget))) return true;
          } catch {
            /* A future nonempty list may provide the index. */
          }
          return can(term, accepts);
        };
        const walk = (sequence: Program) => {
          for (const child of sequence) {
            if (child.type === "if" || child.type === "while") {
              const source =
                typeof child.condition === "string" &&
                conditions.includes(child.condition as Condition)
                  ? {
                      kind: "sensor" as const,
                      sensor: child.condition as Condition,
                    }
                  : child.condition;
              const term = proof(source, { input: state.inputIndex }, bindings);
              if (child.type === "if") {
                if (possible(term, (value) => value === true)) walk(child.then);
                if (possible(term, (value) => value === false))
                  walk(child.otherwise);
              } else if (possible(term, (value) => value === !child.negate))
                walk(child.body);
            } else if (child.type === "repeat") {
              if (
                possible(
                  proof(child.count, { input: state.inputIndex }, bindings),
                  (value) =>
                    typeof value === "number" &&
                    Number.isInteger(value) &&
                    value > 0 &&
                    value <= 100,
                )
              )
                walk(child.body);
            } else if (child.type === "for") {
              const start = proof(
                  child.start,
                  { input: state.inputIndex },
                  bindings,
                ),
                end = proof(child.end, { input: state.inputIndex }, bindings),
                step = proof(
                  child.step ?? 1,
                  { input: state.inputIndex },
                  bindings,
                );
              if (
                possible(
                  { kind: "operation", op: "list", args: [start, end, step] },
                  (value) =>
                    Array.isArray(value) &&
                    value.every(
                      (bound) =>
                        typeof bound === "number" && Number.isInteger(bound),
                    ) &&
                    ((value[2] as number) > 0
                      ? (value[0] as number) < (value[1] as number)
                      : (value[2] as number) < 0 &&
                        (value[0] as number) > (value[1] as number)),
                )
              ) {
                bindings.set(child.name, start);
                walk(child.body);
              }
            } else if (
              "value" in child &&
              child.type !== "return" &&
              child.value !== undefined
            ) {
              const term = proof(
                child.value,
                { input: state.inputIndex },
                bindings,
              );
              if (child.type === "write") evidence.writtenProofs.push(term);
              else {
                const previous = bindings.get(child.name) ?? {
                  kind: "constant" as const,
                  value: 0,
                };
                bindings.set(
                  child.name,
                  child.type === "set"
                    ? term
                    : {
                        kind: "operation",
                        op: child.type === "change" ? "+" : child.type,
                        args: [
                          previous,
                          ...(child.type === "setItem"
                            ? [
                                proof(
                                  child.index,
                                  { input: state.inputIndex },
                                  bindings,
                                ),
                              ]
                            : []),
                          term,
                        ],
                      },
                );
                changed.add(child.name);
              }
            }
          }
        };
        walk(branch);
        for (const name of changed)
          latentSymbols.set(
            name,
            [...(latentSymbols.get(name) ?? []), bindings.get(name)!].slice(-4),
          );
      }
    }
  };
  const observable = (action: string, value?: Value) => {
    const signature = JSON.stringify({
      action,
      universe: state.universe,
      x: state.x,
      z: state.z,
      direction: state.direction,
      collected: state.collected,
      crushed: state.crushed,
      built: state.built,
      activated: state.activated,
      serviced: state.serviced,
      cargo: state.cargo,
      back: state.back,
      inNest: state.inNest,
      eaten: state.eaten,
      ...(value === undefined ? {} : { value }),
    });
    for (const call of activeCalls) {
      call.effects.push(signature);
      evidence.effectiveFunctions.add(call.definition);
    }
    const repeated = loops.filter((loop) => loop.iteration >= 2);
    if (
      repeated.length >= 2 &&
      (["move", "collect", "build", "interact", "putDown", "write"].includes(action) ||
        action.startsWith("do:"))
    ) {
      evidence.nested = true;
      for (const loop of repeated.slice(0, -1))
        evidence.nestedOuters.add(loop.node);
    }
  };
  const definitions = new Map<
    string,
    Extract<Instruction, { type: "define" }>
  >();
  /** Welten mit `errorAt`: Welcher Befehl hat wie viel zur Welt beigetragen (für die Markierung der falschen Zeile). */
  const doTrail: { id: string; progress: number }[] = [];
  /** Der Befehl, mit dem eine benötigte Karotte plattgetreten wurde. */
  let crushedBy: string | undefined;
  const fail = (message: string, code: string, node?: Instruction): never => {
    throw new ProgramValidationError(message, code, node?.id ?? state.activeId);
  };
  const checkpoint = (node: Instruction, message: string) => {
    state = {
      ...state,
      activeId: node.id,
      status: "running",
      message,
      ticks: state.ticks + 1,
    };
    if (state.ticks > stepLimit)
      fail(
        new Set(callStack).size < callStack.length
          ? `Nach ${stepLimit} Programmschritten wurde angehalten. Deine Funktion ruft sich sehr oft selbst auf. Prüfe den Basisfall und ob jeder Aufruf kleiner wird.`
          : `Nach ${stepLimit} Programmschritten wurde angehalten. Deine Schleife endet möglicherweise nicht. Prüfe ihre Bedingung und ob sich darin etwas ändert.`,
        "execution_limit",
        node,
      );
    evidence.executed.add(node);
    state.variables = cloneValue({ ...globals, ...scope });
  };
  const number = (value: Value, description = "Dieser Ausdruck") => {
    if (Array.isArray(value))
      fail(
        `${description} braucht eine Zahl, bekommt aber eine Liste. Einen Eintrag holst du mit „in … Index …“ (liste[i]).`,
        "type",
      );
    if (typeof value === "string")
      fail(
        `${description} braucht eine Zahl, bekommt aber den Text „${value.length > 20 ? value.slice(0, 20) + "…" : value}“. Aus Text wird eine Zahl mit „Zahl aus …“ (number()).`,
        "type",
      );
    if (typeof value !== "number" || !Number.isFinite(value))
      fail(`${description} braucht eine endliche Zahl.`, "type");
    return value as number;
  };
  const integer = (value: Value, description: string) => {
    const result = number(value, description);
    if (!Number.isInteger(result))
      fail(`${description} braucht eine ganze Zahl.`, "type");
    return result;
  };
  const bool = (value: Value) => {
    if (typeof value !== "boolean")
      fail(
        "Eine Bedingung muss wahr oder falsch ergeben. Vergleiche einen Wert, statt ihn als Bedingung zu benutzen.",
        "type",
      );
    return value as boolean;
  };
  const lookup = (name: string): Value => {
    if (Object.hasOwn(scope, name)) return scope[name];
    if (Object.hasOwn(globals, name)) return globals[name];
    if (name === "None" || name === "null" || name === "undefined")
      return fail(
        `${name} gibt es hier nicht. Ein leerer Text ist "", eine leere Liste ist [].`,
        "undefined_variable",
      );
    return fail(
      `Die Variable „${name}“ hat noch keinen Wert. Weise ihr vor dem Lesen einen Wert zu.`,
      "undefined_variable",
    );
  };
  const globals = scope;
  const keepLocalLists = () => {
    if (state.universe === undefined) return;
    const lists = Object.values(scope).filter(Array.isArray);
    if (lists.length)
      state.localLists = [...(state.localLists ?? []), ...cloneValue(lists as Value[])].slice(-20);
  };
  const checked = (value: Value): Value => {
    if (typeof value === "number" && !Number.isFinite(value))
      fail(
        "Die Rechnung ergibt keine endliche Zahl. Prüfe beispielsweise einen Divisor von 0.",
        "arithmetic",
      );
    if (
      (typeof value === "string" && value.length > VALUE_SIZE_LIMIT) ||
      (Array.isArray(value) && value.length > VALUE_SIZE_LIMIT)
    )
      fail(
        "Ein Text oder eine Liste darf höchstens 1000 Elemente haben.",
        "value_limit",
      );
    let parts = 0;
    const visitValue = (item: Value, depth: number): void => {
      if (++parts > VALUE_SIZE_LIMIT || depth > PROGRAM_DEPTH_LIMIT)
        fail(
          "Der Wert enthält zu viele Elemente oder ist zu tief verschachtelt.",
          "value_limit",
        );
      if (Array.isArray(item))
        item.forEach((child) => visitValue(child, depth + 1));
    };
    visitValue(value, 0);
    return value;
  };
  const list = (value: Value): Value[] => {
    if (!Array.isArray(value))
      fail("Dieser Befehl braucht eine Liste.", "type");
    return value as Value[];
  };
  const index = (value: Value, values: Value[]) => {
    const result = integer(value, "Ein Listenindex");
    if (result < 0 || result >= values.length)
      fail(
        `Der Index ${result} liegt außerhalb der Liste. Erlaubt sind 0 bis ${values.length - 1}; die Länge ${values.length} ist kein Index.`,
        "index",
      );
    return result;
  };
  const expr = (expression: Expression): Value => {
    if (typeof expression !== "object") return expression;
    if (Array.isArray(expression)) return expression.map(expr);
    if (expression.kind === "var") {
      if (
        activeDefinition?.params.includes(expression.name) &&
        Object.hasOwn(scope, expression.name)
      )
        evidence.parameterFunctions.add(activeDefinition);
      return cloneValue(lookup(expression.name));
    }
    if (expression.kind === "sensor")
      return testCondition(task, state, expression.sensor);
    if (expression.kind === "query") {
      const args = expression.args.map(expr);
      try {
        return cloneValue(worldQuery(expression.name, args));
      } catch (error) {
        if (error instanceof UniverseError) fail(error.message, error.code);
        throw error;
      }
    }
    if (expression.kind === "not") return !bool(expr(expression.value));
    if (expression.kind === "binary") {
      const a = expr(expression.left);
      if (expression.op === "and")
        return bool(a) && bool(expr(expression.right));
      if (expression.op === "or")
        return bool(a) || bool(expr(expression.right));
      const b = expr(expression.right);
      if (expression.op === "==") return equal(a, b);
      if (expression.op === "!=") return !equal(a, b);
      if (["<", "<=", ">", ">="].includes(expression.op)) {
        const left = number(a, "Der Vergleich"),
          right = number(b, "Der Vergleich");
        return expression.op === "<"
          ? left < right
          : expression.op === "<="
            ? left <= right
            : expression.op === ">"
              ? left > right
              : left >= right;
      }
      if (
        expression.op === "+" &&
        typeof a === "string" &&
        typeof b === "string"
      )
        return checked(a + b);
      const left = number(a, "Die Rechnung"),
        right = number(b, "Die Rechnung");
      if ((expression.op === "/" || expression.op === "%") && right === 0)
        fail("Durch 0 kann nicht geteilt werden.", "division_zero");
      return checked(
        expression.op === "+"
          ? left + right
          : expression.op === "-"
            ? left - right
            : expression.op === "*"
              ? left * right
              : expression.op === "/"
                ? left / right
                : ((left % right) + right) % right,
      );
    }
    const args = expression.args.map(expr);
    if (expression.kind === "call") return callValue(expression.name, args);
    switch (expression.name) {
      case "read": {
        const inputs = task.inputs ?? [];
        if (state.inputIndex >= inputs.length)
          fail(
            "Es gibt keine weitere Eingabe. Prüfe, wie oft „nächste Eingabe“ vorkommt.",
            "input_exhausted",
          );
        const value = cloneValue(inputs[state.inputIndex]);
        state.inputIndex++;
        return value;
      }
      case "collected":
        return state.collected.length;
      case "babyNumber":
        return (
          babyOnGround(task, state, { x: state.x, z: state.z })?.number ?? 0
        );
      case "backCount":
        return (state.back ?? []).length;
      case "length":
        if (typeof args[0] !== "string" && !Array.isArray(args[0]))
          fail("„Länge von …“ braucht eine Liste oder einen Text.", "type");
        return (args[0] as Value[] | string).length;
      case "item": {
        const values = list(args[0]);
        return cloneValue(values[index(args[1], values)]);
      }
      case "number":
        if (typeof args[0] === "number") return number(args[0]);
        if (
          typeof args[0] !== "string" ||
          !/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(
            args[0].trim(),
          )
        )
          fail(
            "„Zahl aus …“ kann diesen Text nicht in eine Zahl umwandeln.",
            "number_conversion",
          );
        return number(Number(args[0]));
      case "textPart": {
        if (typeof args[0] !== "string")
          fail("„in … von … bis vor …“ braucht einen Text.", "type");
        const start = integer(args[1], "Der Anfang"),
          end = integer(args[2], "Das Ende");
        const textLength = (args[0] as string).length;
        if (start < 0)
          fail(
            `Die Stelle ${start} liegt vor dem Anfang des Textes; gezählt wird ab 0. Soll es nach dem Anfang am Ende weitergehen (wie beim Alphabet), rechne mit Rest (% Länge).`,
            "index",
          );
        if (end > textLength)
          fail(
            `Die Stelle ${end - 1} liegt hinter dem Ende des Textes (Länge ${textLength}, letzte Stelle ${textLength - 1}).`,
            "index",
          );
        if (end < start)
          fail(
            "Das Ende des Textbereichs liegt vor dem Anfang; das Ende wird nicht mitgenommen.",
            "index",
          );
        return (args[0] as string).slice(start, end);
      }
    }
  };
  /** Run an own function synchronously inside an expression and return its result. */
  const callValue = (name: string, values: Value[]): Value => {
    const definition = definitions.get(name);
    if (!definition)
      return fail(
        `Die Funktion „${name}“ ist noch nicht definiert. Definiere sie vor dem Aufruf.`,
        "undefined_function",
      );
    if (++callDepth > callDepthLimit) fail(depthMessage, "recursion_limit");
    const previous = scope,
      previousSymbols = symbols,
      previousLatentSymbols = latentSymbols,
      previousDefinition = activeDefinition;
    activeDefinition = definition;
    scope = Object.fromEntries(
      definition.params.map((param, i) => [param, cloneValue(values[i])]),
    );
    symbols = new Map();
    latentSymbols = new Map();
    evidence.functions.add(definition);
    noteRecursion(definition);
    callStack.push(definition);
    pureDepth++;
    let result: Value | undefined;
    try {
      const run = execute(definition.body);
      while (!run.next().done);
    } catch (signal) {
      if (!(signal instanceof ReturnSignal)) throw signal;
      result = signal.value;
    } finally {
      pureDepth--;
      callStack.pop();
      keepLocalLists();
      scope = previous;
      symbols = previousSymbols;
      latentSymbols = previousLatentSymbols;
      activeDefinition = previousDefinition;
      callDepth--;
    }
    // A returned result is the function's contribution, like a world effect.
    if (result !== undefined) evidence.effectiveFunctions.add(definition);
    if (result === undefined)
      fail(
        `„${name}“ hat kein Ergebnis zurückgegeben. Prüfe, ob jeder Weg durch die Funktion bei „return wert“ ankommt.`,
        "no_result",
      );
    return result!;
  };
  const condition = (value: Condition | Expression) =>
    typeof value === "string" && conditions.includes(value as Condition)
      ? testCondition(task, state, value as Condition)
      : bool(expr(value));
  function* execute(sequence: Program): Generator<WorldState, void, void> {
    for (const node of sequence) {
      const previousEffects = effects;
      const previousSymbols = ["repeat", "for", "while", "if"].includes(
        node.type,
      )
        ? new Map(symbols)
        : undefined;
      state.activeId = node.id;
      if (node.type === "repeat") {
        const countProof = proof(node.count);
        const count = integer(expr(node.count), "Eine Wiederholung");
        if (count < 0 || count > 100)
          fail(
            "Eine Wiederholung braucht eine ganze Zahl zwischen 0 und 100.",
            "repeat_count",
            node,
          );
        if (!count) {
          inactiveBranch(
            node,
            node.body,
            can(
              countProof,
              (value) =>
                typeof value === "number" &&
                Number.isInteger(value) &&
                value > 0 &&
                value <= 100,
            ),
          );
          checkpoint(
            node,
            "Diese Wiederholung hat 0 Durchläufe. Ihr Inhalt wird übersprungen.",
          );
          yield copy(state);
        }
        for (let iteration = 0; iteration < count; iteration++) {
          checkpoint(
            node,
            `Wiederholung: Durchlauf ${iteration + 1} von ${count}.`,
          );
          yield copy(state);
          loops.push({ node, iteration: iteration + 1 });
          yield* execute(node.body);
          loops.pop();
        }
      } else if (node.type === "if") {
        const testProof = conditionProof(node.condition);
        const result = condition(node.condition);
        inactiveBranch(
          node,
          result ? node.otherwise : node.then,
          can(testProof, (value) => value === !result),
        );
        checkpoint(
          node,
          result
            ? "Die Bedingung ist wahr: Dann-Zweig."
            : "Die Bedingung ist falsch: Sonst-Zweig.",
        );
        yield copy(state);
        yield* execute(result ? node.then : node.otherwise);
      } else if (node.type === "while") {
        let iteration = 0;
        while (true) {
          // Ein Fehler in der Bedingung gehört zur Schleife, nicht zum letzten Befehl ihres Rumpfs.
          state.activeId = node.id;
          const testProof = conditionProof(node.condition);
          const result = node.negate
            ? !condition(node.condition)
            : condition(node.condition);
          checkpoint(
            node,
            result ? "Die Schleife läuft weiter." : "Die Schleife ist beendet.",
          );
          yield copy(state);
          if (!result) {
            if (!iteration)
              inactiveBranch(
                node,
                node.body,
                can(testProof, (value) => value === !node.negate),
              );
            break;
          }
          loops.push({ node, iteration: ++iteration });
          countIteration(node, iteration);
          yield* execute(node.body);
          loops.pop();
        }
      } else if (node.type === "for") {
        const startProof = proof(node.start);
        const start = integer(expr(node.start), "Der Schleifenanfang");
        const endProof = proof(node.end);
        const end = integer(expr(node.end), "Das Schleifenende");
        const stepProof = proof(node.step ?? 1);
        const step = integer(expr(node.step ?? 1), "Die Schrittweite");
        if (step === 0)
          fail(
            "Die Schrittweite muss eine ganze Zahl ungleich 0 sein.",
            "for_step",
            node,
          );
        if (step > 0 ? start >= end : start <= end) {
          inactiveBranch(
            node,
            node.body,
            can(
              {
                kind: "operation",
                op: "list",
                args: [startProof, endProof, stepProof],
              },
              (value) =>
                Array.isArray(value) &&
                value.every(
                  (bound) =>
                    typeof bound === "number" &&
                    Number.isFinite(bound) &&
                    Number.isInteger(bound),
                ) &&
                ((value[2] as number) > 0
                  ? (value[0] as number) < (value[1] as number)
                  : (value[2] as number) < 0 &&
                    (value[0] as number) > (value[1] as number)),
            ),
          );
          checkpoint(node, "Die Zählschleife hat 0 Durchläufe.");
          yield copy(state);
        }
        let iteration = 0;
        for (
          let value = start;
          step > 0 ? value < end : value > end;
          value += step
        ) {
          scope[node.name] = value;
          symbols.set(node.name, { kind: "constant", value });
          checkpoint(
            node,
            `${node.name} = ${value}. Das Ende ${end} wird nicht mitgenommen.`,
          );
          yield copy(state);
          loops.push({ node, iteration: ++iteration });
          countIteration(node, iteration);
          yield* execute(node.body);
          loops.pop();
        }
      } else if (node.type === "define") {
        if (definitions.has(node.name))
          fail(
            `Die Funktion „${node.name}“ wurde schon definiert.`,
            "duplicate_function",
            node,
          );
        definitions.set(node.name, node);
        checkpoint(
          node,
          `Die Funktion „${node.name}“ ist definiert. Ihr Rumpf läuft erst beim Aufruf.`,
        );
        yield copy(state);
      } else if (node.type === "call") {
        const definition = definitions.get(node.name);
        if (!definition)
          return fail(
            `Die Funktion „${node.name}“ ist noch nicht definiert. Definiere sie vor dem Aufruf.`,
            "undefined_function",
            node,
          );
        if (node.args.length !== definition.params.length)
          fail(
            `Die Funktion „${node.name}“ braucht ${definition.params.length === 1 ? "1 Argument" : `${definition.params.length} Argumente`}.`,
            "argument_count",
            node,
          );
        if (++callDepth > callDepthLimit)
          fail(depthMessage, "recursion_limit", node);
        const proofCursor = { input: state.inputIndex };
        const argumentProofs = node.args.map((arg) => proof(arg, proofCursor));
        const values = node.args.map(expr),
          previous = scope,
          previousSymbols = symbols,
          previousLatentSymbols = latentSymbols,
          previousDefinition = activeDefinition;
        activeDefinition = definition;
        scope = Object.fromEntries(
          definition.params.map((param, i) => [param, cloneValue(values[i])]),
        );
        symbols = new Map(
          definition.params.map((param, index) => [
            param,
            argumentProofs[index],
          ]),
        );
        latentSymbols = new Map();
        checkpoint(node, `Funktion „${node.name}“ wird aufgerufen.`);
        evidence.functions.add(definition);
        evidence.calls.add(node);
        const record: CallRecord = {
          node,
          definition,
          args: cloneValue(values),
          effects: [],
          task,
          occurrence: evidence.callRecords.filter(
            (call) => call.node === node && call.task === task,
          ).length,
          context: JSON.stringify({
            x: state.x,
            z: state.z,
            direction: state.direction,
            collected: state.collected,
            crushed: state.crushed,
            built: state.built,
            activated: state.activated,
            serviced: state.serviced,
            cargo: state.cargo,
            back: state.back,
            inNest: state.inNest,
            eaten: state.eaten,
            globals,
          }),
        };
        record.root =
          activeCalls.find((call) => call.definition === definition) ?? record;
        evidence.callRecords.push(record);
        noteRecursion(definition);
        callStack.push(definition);
        activeCalls.push(record);
        yield copy(state);
        try {
          yield* execute(definition.body);
        } catch (signal) {
          if (!(signal instanceof ReturnSignal)) throw signal;
        }
        activeCalls.pop();
        callStack.pop();
        keepLocalLists();
        scope = previous;
        symbols = previousSymbols;
        latentSymbols = previousLatentSymbols;
        activeDefinition = previousDefinition;
        callDepth--;
        state.variables = cloneValue({ ...globals, ...scope });
      } else if (
        ["set", "change", "append", "setItem", "write"].includes(node.type)
      ) {
        let assignedProof: ControlProof | undefined;
        let assignedAlternatives: ControlProof[] = [];
        if (
          "value" in node &&
          node.type !== "write" &&
          node.type !== "return"
        ) {
          const cursor = { input: state.inputIndex },
            previousProof = proof({ kind: "var", name: node.name });
          const indexProof =
            node.type === "setItem" ? proof(node.index, cursor) : undefined;
          const valueProof = proof(node.value, cursor);
          assignedProof =
            node.type === "set"
              ? valueProof
              : {
                  kind: "operation",
                  op: node.type === "change" ? "+" : node.type,
                  args: [
                    previousProof,
                    ...(indexProof ? [indexProof] : []),
                    valueProof,
                  ],
                };
          assignedAlternatives = proofVariants(node.value).map((alternative) =>
            node.type === "set"
              ? alternative
              : {
                  kind: "operation",
                  op: node.type === "change" ? "+" : node.type,
                  args: [
                    previousProof,
                    ...(indexProof ? [indexProof] : []),
                    alternative,
                  ],
                },
          );
          if (node.type !== "set")
            for (const previous of latentSymbols.get(node.name) ?? [])
              assignedAlternatives.push({
                kind: "operation",
                op: node.type === "change" ? "+" : node.type,
                args: [
                  previous,
                  ...(indexProof ? [indexProof] : []),
                  valueProof,
                ],
              });
        }
        if (node.type === "set")
          scope[node.name] = cloneValue(checked(expr(node.value)));
        else if (node.type === "change")
          scope[node.name] = checked(
            number(lookup(node.name), "Die Variable") +
              number(expr(node.value), "Die Änderung"),
          );
        else if (node.type === "append") {
          const values = cloneValue(list(lookup(node.name)));
          if (values.length >= VALUE_SIZE_LIMIT)
            fail(
              "Die Liste darf höchstens 1000 Elemente haben.",
              "value_limit",
              node,
            );
          values.push(cloneValue(expr(node.value)));
          scope[node.name] = checked(values);
        } else if (node.type === "setItem") {
          const values = cloneValue(list(lookup(node.name))),
            at = index(expr(node.index), values);
          values[at] = cloneValue(expr(node.value));
          scope[node.name] = checked(values);
        } else if (node.type === "write") {
          if (task.requirements?.inputFlow)
            evidence.writtenProofs.push(
              proof(node.value),
              ...proofVariants(node.value),
            );
          if (
            task.requirements?.outputAfterCollection &&
            state.collected.length !== task.carrots.length
          )
            fail(
              "Gib die Fertigmeldung erst aus, nachdem alle Karotten eingesammelt wurden.",
              "output_timing",
              node,
            );
          if (state.output.length >= VALUE_SIZE_LIMIT)
            fail("Höchstens 1000 Ausgaben sind erlaubt.", "output_limit", node);
          if (pureDepth) fail(pureEffect, "pure_effect", node);
          const output = cloneValue(expr(node.value));
          state.output = [...state.output, output];
          // In worlds, outputs are checked by the world goal, so they count as effects.
          if (task.expected?.output !== undefined || universe)
            observable("write", output);
        }
        if (assignedProof && "name" in node) {
          symbols.set(node.name, assignedProof);
          if (assignedAlternatives.length)
            latentSymbols.set(node.name, assignedAlternatives.slice(0, 4));
          else latentSymbols.delete(node.name);
        }
        effects++;
        checkpoint(
          node,
          node.type === "write"
            ? "Ein Wert wurde ausgegeben."
            : "Ein Wert wurde gespeichert.",
        );
        yield copy(state);
      } else if (node.type === "return") {
        const value =
          node.value === undefined ? undefined : cloneValue(expr(node.value));
        checkpoint(
          node,
          value === undefined
            ? "Die Funktion endet hier."
            : "Die Funktion gibt ihr Ergebnis zurück.",
        );
        throw new ReturnSignal(value);
      } else if (node.type === "do") {
        if (pureDepth) fail(pureEffect, "pure_effect", node);
        const args = node.args.map(expr);
        checkpoint(node, "Der Befehl wird ausgeführt.");
        effects++;
        state.steps++;
        try {
          state.message = universe!.run(
            state.universe,
            node.name,
            args,
            task.universeSetup,
          );
        } catch (error) {
          if (error instanceof UniverseError) {
            // SQL queries and automata are documents, not lines of code:
            // their messages carry their own position, no „Zeile 1:“.
            if (["runQuery", "runAutomaton"].includes(node.name))
              throw new ProgramValidationError(error.message, error.code);
            fail(error.message, error.code, node);
          }
          throw error;
        }
        if (universe!.progress)
          doTrail.push({ id: node.id ?? "", progress: universe!.progress(state.universe) });
        observable(`do:${node.name}`, args);
        yield copy(state);
      } else {
        if (pureDepth) fail(pureEffect, "pure_effect", node);
        checkpoint(node, "Nutrotto führt deinen Befehl aus.");
        effects++;
        state.steps++;
        if (node.type === "move") {
          const { x, z } = frontPosition(state),
            tile = task.world[z]?.[x];
          if (tile === "#")
            fail(
              "Vor Nutrotto liegt ein Fels. Nutrotto kann nicht darüber gehen. Drehe {ihn} und suche einen Weg außen herum.",
              "wall",
              node,
            );
          const blocking = task.objectsBlock && objectAt(task, { x, z });
          if (blocking)
            fail(objectBlockMessage(blocking.kind), "object_blocked", node);
          if (gateClosed(task, state, { x, z }))
            fail(
              "Das Tor vor Nutrotto ist geschlossen. Bediene zuerst den verbundenen Schalter.",
              "gate_closed",
              node,
            );
          if (standingGate(task, state, { x, z }))
            fail(
              "Das Steintor versperrt den Weg. Iss die Riegelrübe, dann kippt es um.",
              "stone_gate",
              node,
            );
          if (tile === "~" && !bridged(task, state, { x, z }))
            fail(
              task.available.includes("build") && task.bridges?.length
                ? "Hier beginnt das Wasser. Baue zuerst eine Brücke („Brücke bauen“) oder lenke Nutrotto um."
                : "Hier beginnt das Wasser. Nutrotto bleibt am Ufer. Prüfe {sein}e Blickrichtung und den nächsten Schritt.",
              "water",
              node,
            );
          if (
            tile !== "." &&
            tile !== "i" &&
            !(tile === "~" && bridged(task, state, { x, z }))
          )
            fail(
              "Hier endet die Welt. Nutrotto kann dieses Feld nicht betreten. Drehe {ihn} zurück zum Weg.",
              "world_edge",
              node,
            );
          // Höhen: eine Stufe hinunter ist ein Hüpfer, zwei zu tief, höher eine Wand (außer über die Rampe).
          const from = { x: state.x, z: state.z };
          const firstPassage = heightPassage(task, state, from, { x, z });
          if (!firstPassage.ok) fail(firstPassage.message, firstPassage.code, node);
          const firstKind: StepKind = firstPassage.ok ? firstPassage.kind : "walk";
          // Ein Befehl, ein Schritt: Rutschen auf Eis und der Weg durch einen Bau gehören zu diesem einen Befehl.
          state.trail = [{ ...from }];
          state.trailKinds = [];
          const stepOnto = (point: Point, kind: StepKind): boolean => {
            state.x = point.x;
            state.z = point.z;
            state.visited.push({ ...point });
            state.trail!.push({ ...point });
            state.trailKinds!.push(kind);
            if (carrotAt(task, state, point)) {
              (state.crushed ??= []).push(pointKey(point));
              state.message = "Nutrotto tritt eine Karotte platt.";
              if (!crushedBy && requiredCarrotLost(task, state))
                crushedBy = node.id;
            }
            // Ein Bau führt zum Partnerloch; Nutrotto schaut dort in die Richtung, in die sich dieser Eingang öffnet.
            if (burrowAt(task, point)) {
              const partner = burrowPartner(task, point);
              if (!partner)
                fail(
                  "Dieser Bau führt nirgendwohin: Sein zweiter Eingang fehlt.",
                  "burrow_broken",
                  node,
                );
              state.x = partner!.position.x;
              state.z = partner!.position.z;
              state.visited.push({ ...partner!.position });
              state.trail!.push({ ...partner!.position });
              state.trailKinds!.push("burrow");
              if (partner!.direction !== undefined) state.direction = partner!.direction;
              state.message = `Nutrotto schlüpft in den Bau und kommt am anderen Eingang wieder heraus${
                partner!.direction === undefined
                  ? "."
                  : ` und schaut ${["nach oben", "nach rechts", "nach unten", "nach links"][partner!.direction]}.`
              }`;
              return true;
            }
            return false;
          };
          const startMessage =
            firstKind === "hop"
              ? "Nutrotto hüpft eine Stufe hinunter."
              : firstKind === "ramp"
                ? heightAt(task, { x, z }) > heightAt(task, from)
                  ? "Nutrotto klettert über die Rampe hinauf."
                  : "Nutrotto geht über die Rampe hinunter."
                : "Nutrotto geht ein Feld vorwärts.";
          state.message = startMessage;
          let arrived = stepOnto({ x, z }, firstKind);
          // Eis: Nutrotto rutscht in seiner Blickrichtung weiter, bis das nächste Feld nicht begehbar
          // oder kein Eis mehr ist (dann steht er auf diesem ersten Feld ohne Eis).
          // Am Rand einer Ebene hüpft er eine Stufe hinunter (und rutscht auf Eis weiter); vor einer Wand oder einer
          // zu tiefen Kante bleibt er stehen wie vor einem Fels.
          let slid = false;
          let slidHop = false;
          while (!arrived && task.world[state.z]?.[state.x] === "i") {
            const next = frontPosition(state);
            if (!walkable(task, state, next)) break;
            const passage = heightPassage(
              task,
              state,
              { x: state.x, z: state.z },
              next,
            );
            if (!passage.ok) break;
            slid = true;
            if (passage.kind === "hop") slidHop = true;
            arrived = stepOnto(next, passage.kind);
          }
          if (slid && !arrived) {
            if (slidHop) state.message = "Nutrotto rutscht über das Eis und hüpft eine Stufe hinunter.";
            else if (state.message === startMessage && firstKind === "walk")
              state.message = "Nutrotto rutscht über das Eis.";
            else state.message = `${startMessage.replace(/\.$/, "")} und rutscht weiter.`;
          }
          // Die Schilfbrücke trägt nur einmal: Sobald Nutrotto ihr Feld verlässt, sinkt sie.
          if (reedBridgesSink(task) && (state.built ?? []).includes(pointKey(from))) {
            state.built = state.built!.filter((key) => key !== pointKey(from));
            state.message += " Hinter Nutrotto sinkt die Schilfbrücke ins Wasser.";
          }
        } else if (node.type === "left" || node.type === "right") {
          state.direction = ((state.direction +
            (node.type === "left" ? 3 : 1)) %
            4) as Direction;
          state.message =
            node.type === "left"
              ? "Nutrotto dreht sich nach links."
              : "Nutrotto dreht sich nach rechts.";
        } else if (node.type === "collect") {
          const here = { x: state.x, z: state.z };
          const ahead = frontPosition(state);
          const baby = babyOnGround(task, state, here);
          const turnip = turnipAt(task, state, here);
          if (baby) {
            if ((state.back ?? []).length >= BACK_CAPACITY)
              fail(
                "Auf deinem Rücken ist kein Platz mehr. Bring erst welche ins Nest.",
                "back_full",
                node,
              );
            (state.back ??= []).push(baby.number);
            state.message = `Jungtier ${baby.number} klettert auf Nutrottos Rücken. Auf dem Rücken: ${state.back!.length} von ${BACK_CAPACITY}.`;
          } else if (turnip) {
            (state.eaten ??= []).push(turnip.id);
            const overWater = task.world[turnip.gate.z]?.[turnip.gate.x] === "~";
            state.message = overWater
              ? "Nutrotto frisst die Riegelrübe. Die Ranke reißt und das Steintor kippt als Brücke über das Wasser."
              : "Nutrotto frisst die Riegelrübe. Die Ranke reißt und das Steintor kippt um, der Weg ist frei.";
          } else {
            if (!carrotAt(task, state, ahead))
              fail(
                task.babies?.length || task.turnips?.length
                  ? "Vor Nutrotto liegt keine Karotte (mehr). Karotten sammelt Nutrotto von vorne; Jungtiere und Riegelrüben vom eigenen Feld."
                  : "Vor Nutrotto liegt keine Karotte (mehr). Stelle dich vor die Karotte und sammle sie dann.",
                "carrot_missing",
                node,
              );
            state.collected.push(pointKey(ahead));
            state.message = `Karotte eingesammelt! ${state.collected.length} von ${task.carrots.length}.`;
          }
        } else if (node.type === "putDown") {
          if (!nestAt(task, { x: state.x, z: state.z }))
            fail(
              "Hier ist kein Nest. Jungtiere lässt Nutrotto nur im Nest vom Rücken.",
              "no_nest",
              node,
            );
          if (!(state.back ?? []).length)
            fail(
              "Auf Nutrottos Rücken sitzt kein Jungtier, das {er} ablegen könnte.",
              "back_empty",
              node,
            );
          const count = state.back!.length;
          (state.inNest ??= []).push(...state.back!);
          state.back = [];
          state.message =
            count === 1
              ? "Nutrotto setzt das Jungtier ins Nest."
              : `Nutrotto setzt ${count} Jungtiere ins Nest.`;
        } else if (node.type === "build") {
          const point = frontPosition(state),
            key = pointKey(point);
          if (bridged(task, state, point))
            fail(
              "Vor Nutrotto liegt bereits eine Brücke. Gehe jetzt darüber.",
              "bridge_exists",
              node,
            );
          if (
            task.world[point.z]?.[point.x] !== "~" ||
            !(task.bridges ?? []).some((site) => samePoint(site, point))
          )
            fail(
              task.world[point.z]?.[point.x] === "~" &&
                !standingGate(task, state, point) &&
                !fallenGate(task, state, point)
                ? "Hier wächst kein Schilf, du kannst hier keine Brücke bauen."
                : "Hier kann keine Brücke gebaut werden. Stelle Nutrotto direkt vor eine markierte Wasserstelle.",
              "bridge_site",
              node,
            );
          if (heightAt(task, point) !== heightAt(task, { x: state.x, z: state.z }))
            fail(
              "Das Wasser liegt auf einer anderen Höhe als Nutrotto. Eine Brücke baut {er} nur auf gleicher Höhe.",
              "bridge_height",
              node,
            );
          (state.built ??= []).push(key);
          (state.builds ??= []).push(key);
          state.message =
            "Brücke gebaut! Das Wasserfeld vor Nutrotto ist jetzt begehbar.";
        } else if (node.type === "interact") {
          const point = frontPosition(state),
            control = (task.switches ?? []).find((item) =>
              samePoint(item.position, point),
            );
          const station = (task.stations ?? []).find((item) =>
            samePoint(item.position, point),
          );
          if (station) {
            if ((state.serviced ?? []).includes(station.id))
              fail(
                "Diese Station ist bereits erledigt. Gehe zur nächsten.",
                "station_done",
                node,
              );
            const quantity = station.quantity ?? 1;
            if (station.kind === "delivery" && (state.cargo ?? 0) < quantity) {
              const cargo = state.cargo ?? 0;
              const missing = quantity - cargo;
              fail(
                `Für diese Lieferung ${missing === 1 ? "fehlt noch ein Paket" : `fehlen noch ${missing} Pakete`} (${cargo} von ${quantity} dabei). Hole zuerst den Rest ab.`,
                "cargo_missing",
                node,
              );
            }
            if (station.kind === "pickup")
              state.cargo = (state.cargo ?? 0) + quantity;
            if (station.kind === "delivery")
              state.cargo = (state.cargo ?? 0) - quantity;
            (state.serviced ??= []).push(station.id);
            state.message = {
              beacon: "Laterne eingeschaltet.",
              garden: "Beet gegossen. Die Blumen blühen!",
              pickup: "Pakete abgeholt.",
              delivery: "Pakete geliefert.",
            }[station.kind];
          } else {
            if (!control)
              fail(
                task.switches?.length
                  ? "Vor Nutrotto ist keine benutzbare Station und kein Schalter. Stelle {ihn} direkt davor und schaue dorthin."
                  : "Vor Nutrotto ist keine Station. Stelle {ihn} direkt davor und schaue dorthin.",
                "switch_missing",
                node,
              );
            const active = (state.activated ??= []);
            const index = active.indexOf(control!.id);
            if (index < 0) active.push(control!.id);
            else active.splice(index, 1);
            state.message =
              index < 0
                ? "Schalter eingeschaltet. Das verbundene Tor öffnet sich."
                : "Schalter ausgeschaltet. Das verbundene Tor schließt sich.";
          }
        }
        observable(node.type);
        yield copy(state);
      }
      if (
        ["repeat", "for", "while", "if"].includes(node.type) &&
        effects > previousEffects
      )
        evidence.effectfulControls.add(node);
      if (previousSymbols) {
        const bindings = evidence.controlBindings.get(node) ?? [];
        for (const [name, after] of symbols) {
          const before = previousSymbols.get(name);
          if (before && before !== after)
            bindings.push({ name, before, after });
        }
        evidence.controlBindings.set(node, bindings);
      }
    }
  }
  try {
    validateProgram(program, task);
    yield* execute(program);
    const errors = goalErrors(
      task,
      state,
      allNodes(program).some((node) => node.type === "while"),
    );
    // Eine Welt kann „[[Zeile]]“ in ihre Meldung schreiben: Mit Textcode steht dort „Zeile 3: “, mit Blöcken nichts.
    const crushedLine = Number(crushedBy?.match(/^line:(\d+)$/)?.[1]) || undefined;
    const place = !errors.length
      ? {}
      : crushedBy
        ? { nodeId: crushedBy, ...(crushedLine ? { line: crushedLine } : {}) }
        : goalNode(task, state, doTrail);
    const joined = errors
      .join(" ")
      .replace(
        "[[Zertreten]]",
        crushedLine
          ? `Zeile ${crushedLine}: Hier hat Nutrotto eine benötigte Karotte plattgetreten.`
          : "Der markierte Block hat eine benötigte Karotte plattgetreten.",
      )
      .replace("[[Zeile]]", place.line ? `Zeile ${place.line}: ` : "")
      .replace("[[Dein Block]]", place.line ? "Deine Zeile" : "Dein Block");
    state = {
      ...state,
      status: errors.length ? "error" : "success",
      activeId: undefined,
      variables: cloneValue(globals),
      message: errors.length
        ? joined
        : `Geschafft! Dein Programm hat ${state.steps} Befehle ausgeführt.`,
      ...(errors.length
        ? {
            error: {
              code: requiredCarrotLost(task, state) ? "carrot_crushed" : "goal",
              message: joined,
              ...place,
            },
          }
        : {}),
    };
  } catch (error) {
    const diagnostic =
      error instanceof ProgramValidationError
        ? {
            code: error.code,
            message: error.message,
            nodeId: error.nodeId,
            line: error.line,
          }
        : {
            code: "runtime",
            message:
              error instanceof Error
                ? localizeText(error.message)
                : "Das Programm konnte nicht ausgeführt werden.",
          };
    state = {
      ...state,
      status: "error",
      message: diagnostic.message,
      error: diagnostic,
    };
  }
  yield copy(state);
  return copy(state);
}
function requiredCarrotLost(task: Task, state: WorldState): boolean {
  const crushed = state.crushed ?? [],
    expected = task.expected ?? {};
  if (
    expected.collectedPoints?.some((point) => crushed.includes(pointKey(point)))
  )
    return true;
  const target = expected.collected ?? "all";
  return target === "all"
    ? crushed.length > 0
    : task.carrots.length - crushed.length < target;
}
/**
 * Concrete output feedback without revealing the expected values: what was
 * written, how many values are wanted and where the first difference is.
 */
/** Name einer Testwelt, wie ihn Kinder verstehen; „Startrunde“ und „Runde 2“ sind nur Zählnamen. */
function worldLabel(name: string): string {
  if (name === "Startrunde") return "Testwelt 1";
  const round = /^Runde (\d+)$/.exec(name);
  if (round) return `Testwelt ${round[1]}`;
  return /^Zufallswelt \d+$/.test(name) ? name : `die Welt „${name}“`;
}
/**
 * The visible world is solved, a further graded case is not: the cause of that
 * world comes first, the last sentence names it and counts (the card shows it
 * as a small line). Suspect a fixed answer only when the output did not change.
 */
function hiddenFailure(results: Evaluation["results"], passed: number): string {
  const failed = results.find((result) => result.result.status !== "success")!;
  const fixedAnswer =
    !failed.id.startsWith("fall-") &&
    failed.result.output.length > 0 &&
    JSON.stringify(failed.result.output) ===
      JSON.stringify(results[0].result.output);
  // Markiert wird nur in der sichtbaren Welt; hier gibt es keine Markierung, auf die der Satz zeigen könnte.
  const cause = failed.result.message.replace("Der markierte Block hat eine", "Nutrotto hat eine");
  return `${cause} ${
    fixedAnswer
      ? "Dein Programm gibt dort dasselbe aus wie in deiner Welt. Hast du ein Ergebnis fest eingetragen, statt es zu berechnen?"
      : "Prüfe auch Fälle, die in deiner Welt nicht vorkamen."
  } Deine Welt klappt, ${worldLabel(failed.name)} noch nicht (${passed} von ${results.length} Welten gelöst).`;
}
/** A counted loop whose count is literally 1: the classic way around a loop requirement. */
function onePassLoop(node: Instruction): boolean {
  if (node.type === "repeat") return node.count === 1;
  if (node.type === "for")
    return (
      typeof node.start === "number" &&
      typeof node.end === "number" &&
      (node.step === undefined || node.step === 1) &&
      node.end - node.start === 1
    );
  return false;
}
function outputMismatch(actual: Value[], expected: Value[]): string {
  const shown = (values: Value[]) =>
    values.length
      ? values
          .slice(0, 8)
          .map((value) => JSON.stringify(value))
          .join(", ") + (values.length > 8 ? ", …" : "")
      : "nichts";
  if (actual.length !== expected.length)
    return `Ausgegeben: ${shown(actual)}. Erwartet ${expected.length === 1 ? "wird genau ein Wert" : `werden ${expected.length} Werte`}. Prüfe, wie oft und an welcher Stelle „gib … aus“ läuft.`;
  const first = actual.findIndex((value, i) => !equal(value, expected[i]));
  return `Der ${first + 1}. ausgegebene Wert stimmt noch nicht. Ausgegeben: ${shown(actual)}. Prüfe, wie dieser Wert berechnet wird.`;
}
/**
 * Warum steht Nutrotto nicht am Ziel? Der wahrscheinlichste Grund zuerst: zu weit gelaufen,
 * zu früh aufgehört oder anders abgebogen. Von Drehungen ist nur die Rede, wo sie der Grund sein können.
 */
function positionHint(
  state: WorldState,
  position: Point,
  directionMatters: boolean,
  flag: boolean,
  loop: boolean,
): string {
  const dx = position.x - state.x,
    dz = position.z - state.z;
  const distance = Math.abs(dx) + Math.abs(dz);
  const away = distance === 1 ? "ein Feld" : `${distance} Felder`;
  const passed = state.visited.some(
    (visited) => visited.x === position.x && visited.z === position.z,
  );
  const [fx, fz] = vectors[state.direction];
  const towards =
    (dx === 0 || dz === 0) && Math.sign(dx) === fx && Math.sign(dz) === fz;
  const goal = flag ? "von der Fahne" : "vom Ziel";
  if (passed)
    return `Nutrotto ist zu weit gelaufen und steht jetzt ${away} ${goal} entfernt. ${loop ? "Prüfe, wann deine Schleife enden soll." : "Prüfe die Anzahl der Schritte."}`;
  if (towards)
    return `Das Programm endet zu früh: Nutrotto steht noch ${away} ${goal} entfernt und schaut schon in die richtige Richtung. ${loop ? "Prüfe, wann deine Schleife enden soll." : "Es fehlen Schritte."}`;
  return `Nutrotto steht noch ${away} ${goal} entfernt. Prüfe die Schritte und die Drehungen${directionMatters ? ", auch die letzte" : ""}.`;
}
/** Die Zeile (oder der Block), die den ersten Fehler einer Welt erzeugt hat, falls die Welt sie benennen kann. */
function goalNode(
  task: Task,
  state: WorldState,
  trail: { id: string; progress: number }[],
): { nodeId?: string; line?: number } {
  const universe = getUniverse(task.universe);
  const index = universe?.errorAt?.(state.universe, task.universeSetup);
  if (index === undefined) return {};
  const entry = trail.find((item) => item.progress > index);
  if (!entry) return {};
  const match = entry.id.match(/^line:(\d+)$/);
  return { nodeId: entry.id, ...(match ? { line: Number(match[1]) } : {}) };
}
function goalErrors(
  task: Task,
  state: WorldState,
  /** Enthält das Programm eine Solange-Schleife? Dann passt „Anzahl der Schritte“ nicht. */
  loop = false,
): string[] {
  const universe = getUniverse(task.universe);
  if (universe) {
    const errors = universe.goal(state.universe, task.universeSetup, {
      output: state.output,
      variables: state.variables,
      localLists: state.localLists,
      steps: state.steps,
    });
    const expected = task.expected ?? {};
    for (const [name, value] of Object.entries(expected.variables ?? {}))
      if (
        !Object.hasOwn(state.variables, name) ||
        !equal(state.variables[name], value)
      )
        errors.push(
          `Die Variable „${name}“ stimmt noch nicht. Prüfe ihre Berechnung und die Zuweisungen.`,
        );
    if (expected.output && !equal(state.output, expected.output))
      errors.push(outputMismatch(state.output, expected.output));
    if (
      task.requirements?.maxActions !== undefined &&
      state.steps > task.requirements.maxActions
    )
      errors.push(
        `Dein Programm hat ${state.steps} Schritte ausgeführt. Höchstens ${task.requirements.maxActions} sind erlaubt.`,
      );
    return errors;
  }
  const expected = task.expected ?? {};
  const position =
    expected.position === undefined
      ? task.goal
      : expected.position === "start"
        ? task.start
        : expected.position;
  const errors: string[] = [];
  if (requiredCarrotLost(task, state))
    return [
      "[[Zertreten]] Sammle sie, bevor Nutrotto auf ihr Feld geht.",
    ];
  const offGoal =
    !!position && (state.x !== position.x || state.z !== position.z);
  if (position && offGoal)
    errors.push(
      positionHint(
        state,
        position,
        expected.direction !== undefined,
        !!flagTarget(task),
        loop,
      ),
    );
  const collected = expected.collected ?? "all";
  const target = collected === "all" ? task.carrots.length : collected;
  if (state.collected.length !== target) {
    const remaining = target - state.collected.length;
    errors.push(
      remaining > 0
        ? `Es ${remaining === 1 ? "fehlt noch eine Karotte" : `fehlen noch ${remaining} Karotten`}.${offGoal ? "" : " Nutrotto erntet Karotten von dem Feld aus, vor dem sie liegen."}`
        : `Es wurden ${state.collected.length} Karotten gesammelt; verlangt sind ${target}.`,
    );
  }
  if (
    expected.direction !== undefined &&
    state.direction !== expected.direction
  )
    errors.push(
      "Nutrotto schaut in die falsche Richtung. Prüfe die letzte Drehung.",
    );
  for (const [name, value] of Object.entries(expected.variables ?? {}))
    if (
      !Object.hasOwn(state.variables, name) ||
      !equal(state.variables[name], value)
    )
      errors.push(
        `Die Variable „${name}“ stimmt noch nicht. Prüfe ihre Berechnung und die Zuweisungen.`,
      );
  if (expected.output && !equal(state.output, expected.output))
    errors.push(outputMismatch(state.output, expected.output));
  if (
    expected.collectedPoints &&
    !equal(
      [...state.collected].sort(),
      expected.collectedPoints.map((point) => `${point.x},${point.z}`).sort(),
    )
  )
    errors.push(
      "Du hast noch nicht die richtigen Karotten gesammelt. Lies in der Aufgabe nach, welche verlangt sind.",
    );
  for (const point of expected.visited ?? [])
    if (
      !state.visited.some(
        (visited) => visited.x === point.x && visited.z === point.z,
      )
    )
      errors.push(
        `Das Feld (${point.x}, ${point.z}) wurde noch nicht besucht.`,
      );
  const requiredBridges =
    expected.built === "all" ? (task.bridges ?? []) : (expected.built ?? []);
  for (const point of requiredBridges)
    if (
      !(state.built ?? []).includes(pointKey(point)) &&
      !(state.builds ?? []).includes(pointKey(point))
    )
      errors.push(
        `Baue noch die Brücke auf dem Feld (${point.x}, ${point.z}).`,
      );
  const requiredSwitches =
    expected.activated === "all"
      ? (task.switches ?? []).map((control) => control.id)
      : expected.activated;
  if (
    requiredSwitches &&
    !equal([...(state.activated ?? [])].sort(), [...requiredSwitches].sort())
  )
    errors.push(
      "Die Schalter stehen noch nicht wie verlangt. Prüfe, welche eingeschaltet bleiben sollen.",
    );
  const requiredStations =
    expected.serviced === "all"
      ? (task.stations ?? []).map((station) => station.id)
      : expected.serviced;
  if (
    requiredStations &&
    !equal([...(state.serviced ?? [])].sort(), [...requiredStations].sort())
  )
    errors.push(stationGoalError(task, state, requiredStations, offGoal));
  if (expected.cargo !== undefined && (state.cargo ?? 0) !== expected.cargo)
    errors.push(
      `Nutrotto trägt noch ${state.cargo ?? 0} ${(state.cargo ?? 0) === 1 ? "Paket" : "Pakete"}. Verlangt sind ${expected.cargo}.`,
    );
  errors.push(...babyGoalErrors(task, state, expected));
  if (
    task.requirements?.maxActions !== undefined &&
    state.steps > task.requirements.maxActions
  )
    errors.push(
      `Dein Programm hat ${state.steps} Schritte ausgeführt. Höchstens ${task.requirements.maxActions} sind erlaubt.`,
    );
  return errors;
}

/** Ziel „Jungtiere im Nest“, optional in Nummernreihenfolge. */
function babyGoalErrors(
  task: Task,
  state: WorldState,
  expected: GoalSpec,
): string[] {
  const errors: string[] = [];
  const inNest = state.inNest ?? [];
  if (expected.babiesInNest !== undefined) {
    const target =
      expected.babiesInNest === "all"
        ? (task.babies ?? []).length
        : expected.babiesInNest;
    if (inNest.length < target) {
      const onBack = (state.back ?? []).length;
      const outside = (task.babies ?? []).length - inNest.length - onBack;
      errors.push(
        `Im Nest sitzen erst ${inNest.length} von ${target} Jungtieren.${
          onBack
            ? " Auf Nutrottos Rücken sitzen noch Jungtiere: Im Nest lässt {er} sie mit „ablegen“ vom Rücken."
            : outside > 0
              ? " Draußen wartet noch ein Jungtier: Nutrotto sammelt es auf {sein}em Feld ein."
              : ""
        }`,
      );
    } else if (inNest.length > target)
      errors.push(
        `Im Nest sitzen ${inNest.length} Jungtiere; verlangt sind ${target}.`,
      );
  }
  if (
    expected.nestOrder === "ascending" &&
    inNest.some((number, i) => i > 0 && number < inNest[i - 1])
  )
    errors.push(
      `Die Jungtiere kamen in der Reihenfolge ${inNest.join(", ")} ins Nest. Sie sollen in Nummernreihenfolge hineinkommen, das kleinste zuerst.`,
    );
  return errors;
}

function stationGoalError(
  task: Task,
  state: WorldState,
  required: string[],
  /** Steht Nutrotto noch nicht am Ziel, ist das schon der wahrscheinlichere Grund: kein weiterer Rat. */
  stoppedShort = false,
): string {
  const messages: string[] = [];
  const serviced = new Set(state.serviced ?? []);
  const wanted = new Set(required);
  let hasMissing = false;
  let hasExtra = false;
  for (const kind of ["beacon", "garden", "pickup", "delivery"] as const) {
    const stations = (task.stations ?? []).filter((item) => item.kind === kind);
    const missing = stations.filter(
      (item) => wanted.has(item.id) && !serviced.has(item.id),
    ).length;
    const extra = stations.filter(
      (item) => !wanted.has(item.id) && serviced.has(item.id),
    ).length;
    if (missing) {
      hasMissing = true;
      messages.push(
        {
          beacon:
            missing === 1
              ? "Eine Laterne ist noch aus."
              : `${missing} Laternen sind noch aus.`,
          garden:
            missing === 1
              ? "Ein Beet ist noch nicht gegossen."
              : `${missing} Beete sind noch nicht gegossen.`,
          pickup:
            missing === 1
              ? "Eine Abholung fehlt noch."
              : `${missing} Abholungen fehlen noch.`,
          delivery:
            missing === 1
              ? "Eine Lieferung fehlt noch."
              : `${missing} Lieferungen fehlen noch.`,
        }[kind],
      );
    }
    if (extra) {
      hasExtra = true;
      messages.push(
        {
          beacon:
            extra === 1
              ? "Eine Laterne sollte aus bleiben."
              : `${extra} Laternen sollten aus bleiben.`,
          garden:
            extra === 1
              ? "Ein Beet wurde zusätzlich gegossen."
              : `${extra} Beete wurden zusätzlich gegossen.`,
          pickup:
            extra === 1
              ? "Eine Abholung war nicht verlangt."
              : `${extra} Abholungen waren nicht verlangt.`,
          delivery:
            extra === 1
              ? "Eine Lieferung war nicht verlangt."
              : `${extra} Lieferungen waren nicht verlangt.`,
        }[kind],
      );
    }
  }
  if (!messages.length)
    return "Die benutzten Stationen entsprechen noch nicht dem Auftrag. Prüfe die Aufgabenstellung.";
  if (hasExtra)
    messages.push(
      "Setze die Welt zurück und benutze nur die verlangten Stationen.",
    );
  else if (hasMissing && !stoppedShort)
    messages.push("Benutzt wird die Station direkt vor Nutrotto.");
  return messages.join(" ");
}
export function createExecution(
  task: Task,
  program: Program,
): Generator<WorldState, WorldState, void> {
  return execution(task, program, {
    executed: new Set(),
    inactive: new Set(),
    effectfulControls: new Set(),
    controlBindings: new Map(),
    writtenProofs: [],
    proofUnavailable: false,
    functions: new Set(),
    calls: new Set(),
    parameterFunctions: new Set(),
    effectiveFunctions: new Set(),
    callRecords: [],
    nested: false,
    nestedOuters: new Set(),
  });
}
export function runProgram(task: Task, program: Program): WorldState {
  const iterator = createExecution(task, program);
  let next = iterator.next();
  while (!next.done) next = iterator.next();
  return next.value;
}
function allNodes(program: Program): Instruction[] {
  return program.flatMap((node) => [
    node,
    ...("body" in node
      ? allNodes(node.body)
      : node.type === "if"
        ? [...allNodes(node.then), ...allNodes(node.otherwise)]
        : []),
  ]);
}
export function containsVariable(value: unknown, name: string): boolean {
  if (!value || typeof value !== "object") return false;
  if (
    !Array.isArray(value) &&
    "kind" in value &&
    (value as { kind: unknown }).kind === "var" &&
    "name" in value &&
    (value as { name: unknown }).name === name
  )
    return true;
  return Object.values(value).some((child) => containsVariable(child, name));
}
function withoutIds(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutIds);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => key !== "id")
        .map(([key, v]) => [key, withoutIds(v)]),
    );
  return value;
}
/** Structural source edit distance: changed fields, inserted/deleted commands each cost one. */
function editDistance(a: unknown, b: unknown): number {
  if (JSON.stringify(a) === JSON.stringify(b)) return 0;
  if (Array.isArray(a) && Array.isArray(b)) {
    const rows = Array.from(
      { length: a.length + 1 },
      () => Array(b.length + 1).fill(0) as number[],
    );
    for (let i = 0; i <= a.length; i++) rows[i][0] = i;
    for (let j = 0; j <= b.length; j++) rows[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        rows[i][j] = Math.min(
          rows[i - 1][j] + 1,
          rows[i][j - 1] + 1,
          rows[i - 1][j - 1] + editDistance(a[i - 1], b[j - 1]),
        );
    return rows[a.length][b.length];
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    const aa = a as Record<string, unknown>,
      bb = b as Record<string, unknown>;
    if (aa.type !== bb.type) return 1;
    return [...new Set([...Object.keys(aa), ...Object.keys(bb)])].reduce(
      (sum, key) => sum + editDistance(aa[key], bb[key]),
      0,
    );
  }
  return 1;
}
/** Counterfactual parameter checks compare a called function's observable actions/output,
 * ignoring unused locals, timing and control-only checkpoints. Each probe uses the same
 * bounded interpreter; no foreign language is executed. */
/** Die Funktion dreht nur hin und wieder zurück (links, rechts): Sie bewirkt nichts. */
function onlyTurnsBack(
  definition: Instruction,
  evidence: RuntimeEvidence,
): boolean {
  const calls = evidence.callRecords.filter(
    (record) => record.definition === definition,
  );
  return (
    calls.length > 0 &&
    calls.every((record) => {
      const turns = record.effects.map((effect) => {
        const action = (JSON.parse(effect) as { action: string }).action;
        return action === "right" ? 1 : action === "left" ? 3 : 0;
      });
      return (
        turns.length > 0 &&
        turns.every(Boolean) &&
        turns.reduce<number>((sum, turn) => sum + turn, 0) % 4 === 0
      );
    })
  );
}

/** Die Funktion reicht nur unverändert einen ihrer Parameter zurück. */
function returnsParameterOnly(
  definition: Instruction,
  executed: ReadonlySet<Instruction>,
): boolean {
  if (definition.type !== "define") return false;
  const nodes = allNodes(definition.body).filter((node) => executed.has(node));
  return (
    nodes.length > 0 &&
    nodes.every(
      (node) =>
        node.type === "return" &&
        typeof node.value === "object" &&
        !Array.isArray(node.value) &&
        node.value.kind === "var" &&
        definition.params.includes(node.value.name),
    )
  );
}

function parameterChangesEffects(
  program: Program,
  evidence: RuntimeEvidence,
): boolean {
  // A pure function counts when an executed return computes its value from a parameter,
  // directly or through variables set from it in the body.
  const uses = (value: unknown, names: ReadonlySet<string>) => {
    const text = JSON.stringify(value ?? null);
    return [...names].some((name) =>
      text.includes(`{"kind":"var","name":${JSON.stringify(name)}}`),
    );
  };
  for (const definition of evidence.parameterFunctions) {
    if (
      definition.type !== "define" ||
      returnsParameterOnly(definition, evidence.executed)
    )
      continue;
    const nodes = allNodes(definition.body).filter((node) =>
      evidence.executed.has(node),
    );
    const derived = new Set(definition.params);
    for (let size = 0; size !== derived.size; ) {
      size = derived.size;
      for (const node of nodes)
        if (
          (node.type === "set" || node.type === "change") &&
          uses(node.value, derived)
        )
          derived.add(node.name);
    }
    if (nodes.some((node) => node.type === "return" && uses(node.value, derived)))
      return true;
  }
  const alter = (value: Value): Value =>
    typeof value === "number"
      ? value === 0
        ? 1
        : 0
      : typeof value === "boolean"
        ? !value
        : typeof value === "string"
          ? value
            ? `${value[0] === "a" ? "b" : "a"}${value.slice(1)}`
            : "a"
          : value.length
            ? [alter(value[0]), ...value.slice(1)]
            : [0];
  const candidates = evidence.callRecords.filter(
    (record) =>
      record.effects.length > 0 &&
      evidence.parameterFunctions.has(record.definition),
  );
  const seen = new Map<Task, Set<string>>();
  for (const record of candidates) {
    const contexts = seen.get(record.task) ?? new Set<string>();
    seen.set(record.task, contexts);
    const key = JSON.stringify([
      record.definition.type === "define" ? record.definition.name : "",
      record.args,
      record.context,
    ]);
    if (contexts.has(key)) continue;
    contexts.add(key);
    for (let index = 0; index < record.args.length; index++) {
      const original = record.args[index];
      const alternatives: Value[] =
        typeof original === "number"
          ? [original === 0 ? 1 : 0, original === 1 ? 2 : 1]
          : typeof original === "boolean"
            ? [!original]
            : typeof original === "string"
              ? [original ? "" : "a", alter(original)]
              : [original.length ? [] : [0], alter(original)];
      for (const alternative of alternatives) {
        const args: Expression[] = cloneValue(record.args);
        args[index] = alternative;
        const replacement: Extract<Instruction, { type: "call" }> = {
          ...record.node,
          args,
        };
        const replace = (sequence: Program): Program =>
          sequence.map((node) =>
            node === record.node
              ? replacement
              : "body" in node
                ? { ...node, body: replace(node.body) }
                : node.type === "if"
                  ? {
                      ...node,
                      then: replace(node.then),
                      otherwise: replace(node.otherwise),
                    }
                  : node,
          );
        const probe: RuntimeEvidence = {
          executed: new Set(),
          inactive: new Set(),
          effectfulControls: new Set(),
          controlBindings: new Map(),
          writtenProofs: [],
          proofUnavailable: false,
          functions: new Set(),
          calls: new Set(),
          parameterFunctions: new Set(),
          effectiveFunctions: new Set(),
          callRecords: [],
          nested: false,
          nestedOuters: new Set(),
        };
        // Der veränderte Listenwert steht als Listenliteral im Probelauf, auch wenn das Level keine Listen anbietet.
        const probeTask = {
          ...record.task,
          available: [...record.task.available, "lists"],
        };
        const iterator = execution(probeTask, replace(program), probe);
        let next = iterator.next();
        while (!next.done) next = iterator.next();
        // A perturbed argument causing an unrelated type/index/size fault is not
        // evidence that a parameter controls the function's useful behavior.
        // World faults (wall, water, empty seed store …) do show that the parameter
        // changes what happens; only language faults are skipped.
        if (
          next.value.error &&
          [
            "type",
            "index",
            "undefined_variable",
            "division_zero",
            "output_limit",
            "pure_effect",
            "execution_limit",
            "recursion_limit",
            "validation",
          ].includes(next.value.error.code)
        )
          continue;
        const changed = probe.callRecords.find(
          (call) =>
            call.node === replacement && call.occurrence === record.occurrence,
        );
        if (
          changed &&
          JSON.stringify(changed.effects) !== JSON.stringify(record.effects)
        )
          return true;
      }
    }
  }
  return false;
}
/** A repeated nested section must contribute to the specified world/data goal.
 * Removing a closed dance before a complete flat solution leaves every goal
 * unchanged and therefore does not demonstrate the required decomposition. */
function nestedContributes(
  task: Task,
  program: Program,
  evidence: RuntimeEvidence,
): boolean {
  for (const outer of evidence.nestedOuters) {
    const remove = (sequence: Program): Program =>
      sequence
        .filter((node) => node !== outer)
        .map((node) =>
          "body" in node
            ? { ...node, body: remove(node.body) }
            : node.type === "if"
              ? {
                  ...node,
                  then: remove(node.then),
                  otherwise: remove(node.otherwise),
                }
              : node,
        );
    const alternative = remove(program),
      total = task.cases?.length ?? 1;
    for (let index = 0; index < total; index++)
      if (
        runProgram(taskForCase(task, index), alternative).status !== "success"
      )
        return true;
  }
  return false;
}
function withoutInstruction(program: Program, excluded: Instruction): Program {
  return program
    .filter((node) => node !== excluded)
    .map((node) =>
      "body" in node
        ? { ...node, body: withoutInstruction(node.body, excluded) }
        : node.type === "if"
          ? {
              ...node,
              then: withoutInstruction(node.then, excluded),
              otherwise: withoutInstruction(node.otherwise, excluded),
            }
          : node,
    );
}
const TRAGEND_KANDIDATEN = 8;
const TRAGEND_MELDUNG: Record<TragendMerkmal, string> = {
  while:
    "Die Aufgabe verlangt eine „solange“-Schleife, die die Arbeit trägt und mindestens zweimal durchläuft.",
  for: "Die Aufgabe verlangt einen „für“-Block, dessen Zählvariable gebraucht wird und mindestens zweimal durchläuft.",
  if: "Die Aufgabe verlangt ein „wenn“, ohne das das Bild nicht entsteht.",
  change:
    "Die Aufgabe verlangt, dass eine Variable verändert wird („ändere … um …“ oder „setze … auf … + …“) und die Änderung gebraucht wird.",
  variable:
    "Die Aufgabe verlangt eine Variable („setze … auf …“), die später gebraucht wird.",
  return:
    "Die Aufgabe verlangt „gib zurück“, und der zurückgegebene Wert muss in der Rechnung gebraucht werden.",
};
const TRAGEND_EINMAL: Partial<Record<TragendMerkmal, string>> = {
  while: "Dein „solange“ läuft nur einmal. Lass es wirklich arbeiten.",
  for: "Dein „für“-Block läuft nur einmal. Lass ihn wirklich mehrmals arbeiten.",
};
/** Liest der Ausdruck (oder die Bedingung) die Variable? */
function readsVariable(value: unknown, name: string): boolean {
  if (!value || typeof value !== "object") return false;
  if (
    !Array.isArray(value) &&
    (value as { kind?: unknown }).kind === "var" &&
    (value as { name?: unknown }).name === name
  )
    return true;
  return Object.values(value).some((item) => readsVariable(item, name));
}
/** Liest ein anderer Knoten des Programms die Variable in einem eigenen Ausdruck? */
function readByOther(nodes: Instruction[], self: Instruction, name: string): boolean {
  return nodes.some((node) => {
    if (node === self) return false;
    return Object.entries(node).some(
      ([key, value]) =>
        !["name", "body", "then", "otherwise"].includes(key) &&
        readsVariable(value, name),
    );
  });
}
/** Ersetzt einen Knoten (Identität) im Baum, alle anderen bleiben. */
function mapInstruction(
  program: Program,
  target: Instruction,
  change: (node: Instruction) => Instruction,
): Program {
  return program.map((node) =>
    node === target
      ? change(node)
      : "body" in node
        ? { ...node, body: mapInstruction(node.body, target, change) }
        : node.type === "if"
          ? {
              ...node,
              then: mapInstruction(node.then, target, change),
              otherwise: mapInstruction(node.otherwise, target, change),
            }
          : node,
  );
}
function replaceReads(value: unknown, name: string): unknown {
  if (!value || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((item) => replaceReads(item, name));
  if (
    (value as { kind?: unknown }).kind === "var" &&
    (value as { name?: unknown }).name === name
  )
    return 0;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, replaceReads(item, name)]),
  );
}
/** Das Programm ohne Selbstaufrufe: Anweisungen entfallen, Aufrufe in Ausdrücken werden 0. */
function withoutSelfCalls(program: Program): { program: Program; found: boolean } {
  let found = false;
  const strip = (value: unknown, own: ReadonlySet<string>): unknown => {
    if (!value || typeof value !== "object") return value;
    if (Array.isArray(value))
      return value
        .filter((item) => {
          const self = item?.type === "call" && own.has(item.name);
          if (self) found = true;
          return !self;
        })
        .map((item) => strip(item, own));
    const node = value as { kind?: unknown; type?: unknown; name?: unknown };
    if (node.kind === "call" && own.has(node.name as string)) {
      found = true;
      return 0;
    }
    const inner =
      node.type === "define" ? new Set([...own, node.name as string]) : own;
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, strip(item, inner)]),
    );
  };
  return { program: strip(program, new Set()) as Program, found };
}
/**
 * Die Rekursion trägt die Arbeit, wenn das Programm ohne seine Selbstaufrufe scheitert. Eine wirkungslose
 * Scheinfunktion neben einer Schleife genügt nicht. Rekursion über mehrere Funktionen gilt immer.
 */
function recursionCarries(task: Task, program: Program): boolean {
  const { program: flat, found } = withoutSelfCalls(program);
  if (!found) return true;
  const total = task.cases?.length ?? 1;
  for (let index = 0; index < total; index++)
    if (runProgram(taskForCase(task, index), flat).status !== "success") return true;
  return false;
}
/**
 * `requirements.tragend`: Je Merkmal muss ein Kandidat die Arbeit tragen.
 * Entfernungsprobe (ohne den Knoten löst das Programm nicht mehr alle Welten),
 * Schleifen mit mindestens zwei Durchläufen, Zählvariable im Rumpf gebraucht.
 * Mehr als 8 Kandidaten je Merkmal: Das Merkmal gilt als erfüllt (Deckel gegen lange Läufe,
 * lehnt nie ein Programm ab).
 */
function tragendProblems(
  task: Task,
  program: Program,
  features: TragendMerkmal[],
  evidence: RuntimeEvidence,
): string[] {
  const nodes = allNodes(program);
  const total = task.cases?.length ?? 1;
  const solves = (alternative: Program) => {
    for (let index = 0; index < total; index++)
      if (runProgram(taskForCase(task, index), alternative).status !== "success")
        return false;
    return true;
  };
  const carries = (node: Instruction): boolean => {
    if (solves(withoutInstruction(program, node))) return false;
    // A returned value must matter, not merely exist: a dummy `x = f(1)` breaks
    // without its return, but not when the returned number changes.
    if (node.type === "return" && node.value !== undefined) {
      const shifted = mapInstruction(program, node, (back) =>
        back.type === "return" && back.value !== undefined
          ? {
              ...back,
              value: { kind: "binary", op: "+", left: back.value, right: 1 },
            }
          : back,
      );
      if (solves(shifted)) return false;
    }
    if (node.type === "for" && node.name && node.name !== "_") {
      const blind = mapInstruction(program, node, (loop) =>
        loop.type === "for"
          ? { ...loop, body: replaceReads(loop.body, loop.name) as Program }
          : loop,
      );
      if (solves(blind)) return false;
    }
    return true;
  };
  const problems: string[] = [];
  for (const feature of new Set(features)) {
    const candidates = nodes.filter((node) =>
      feature === "change"
        ? node.type === "change" ||
          (node.type === "set" && readsVariable(node.value, node.name))
        : feature === "variable"
          ? node.type === "set" && readByOther(nodes, node, node.name)
          : node.type === feature,
    );
    if (candidates.length > TRAGEND_KANDIDATEN) continue;
    let single = false;
    let ok = false;
    for (const node of candidates) {
      if (!carries(node)) continue;
      if (
        (feature === "while" || feature === "for") &&
        (evidence.maxIterations?.get(node) ?? 0) < 2
      ) {
        single = true;
        continue;
      }
      ok = true;
      break;
    }
    if (!ok)
      problems.push((single && TRAGEND_EINMAL[feature]) || TRAGEND_MELDUNG[feature]);
  }
  return problems;
}
/** Inactive work must affect a stated goal, not merely turn in a data exercise. */
function goalVariables(
  task: Task,
  program: Program,
  evidence: RuntimeEvidence,
): Set<string> {
  const nodes = allNodes(program),
    needed = new Set(Object.keys(task.expected?.variables ?? {}));
  const variables = (value: unknown): string[] => {
    if (!value || typeof value !== "object") return [];
    if ("kind" in value && value.kind === "var" && "name" in value)
      return [String(value.name)];
    return Object.values(value).flatMap(variables);
  };
  if (task.expected?.output !== undefined)
    for (const source of nodes)
      if (
        source.type === "write" &&
        (evidence.executed.has(source) || evidence.inactive.has(source))
      )
        variables(source.value).forEach((name) => needed.add(name));
  for (let pass = 0; pass < nodes.length; pass++) {
    const before = needed.size;
    for (const source of nodes)
      if (
        "name" in source &&
        "value" in source &&
        needed.has(source.name) &&
        (evidence.executed.has(source) || evidence.inactive.has(source))
      )
        variables(source.value).forEach((name) => needed.add(name));
    if (needed.size === before) break;
  }
  return needed;
}
function inactiveGoalRelevant(
  task: Task,
  program: Program,
  node: Instruction,
  evidence: RuntimeEvidence,
): boolean {
  const nodes = allNodes(program),
    needed = goalVariables(task, program, evidence);
  const positionGoal = task.expected?.position !== false;
  const hasMoves = nodes.some(
    (source) =>
      source.type === "move" &&
      (evidence.executed.has(source) || evidence.inactive.has(source)),
  );
  const body =
    "body" in node
      ? node.body
      : node.type === "if"
        ? [...node.then, ...node.otherwise]
        : [node];
  return allNodes(body).some((source) =>
    source.type === "write"
      ? task.expected?.output !== undefined
      : "name" in source && "value" in source
        ? needed.has(source.name)
        : source.type === "move"
          ? positionGoal || !!task.expected?.visited?.length
          : source.type === "left" || source.type === "right"
            ? task.expected?.direction !== undefined ||
              (positionGoal && hasMoves)
            : source.type === "collect"
              ? (task.expected?.collected ?? "all") !== 0 ||
                !!task.expected?.collectedPoints?.length ||
                !!task.babies?.length ||
                !!task.turnips?.length
              : source.type === "putDown"
                ? task.expected?.babiesInNest !== undefined
                : source.type === "build"
                ? positionGoal || !!task.expected?.built
                : source.type === "interact"
                  ? positionGoal ||
                    !!task.expected?.activated ||
                    !!task.expected?.serviced
                  : false,
  );
}
/** Bounded dependency fallback for branching/counting outputs. Probes reuse the assigned
 * geometry and never become extra learner test worlds or contribute to the score. */
function outputDependsOnInput(
  task: Task,
  program: Program,
  baseline: Value[],
): boolean {
  let probes = 0;
  const inputs = task.inputs ?? [];
  const literals: Value[] = [];
  const visit = (node: unknown) => {
    if (typeof node === "string" || typeof node === "number") {
      if (literals.length < 16 && !literals.includes(node)) literals.push(node);
    } else if (node && typeof node === "object")
      Object.entries(node).forEach(([key, value]) => {
        if (!["type", "kind", "id", "name", "op", "sensor"].includes(key))
          visit(value);
      });
  };
  visit(program);
  for (let index = 0; index < inputs.length; index++) {
    const value = inputs[index];
    const additional = literals
      .filter((item) => typeof item === typeof value)
      .map((item) =>
        typeof item === "string" && typeof value === "string"
          ? item + value.slice(item.length)
          : item,
      );
    for (const alternative of [
      ...additional,
      ...(typeof value === "number" ? [value - 1, -1, 10, 100] : []),
      ...proofAlternatives(value),
    ]) {
      if (++probes > 24) return false;
      if (equal(alternative, inputs[index])) continue;
      const changed = [...inputs];
      changed[index] = cloneValue(alternative);
      const result = runProgram(
        {
          ...task,
          cases: undefined,
          inputs: changed,
          requirements: undefined,
          expected: {
            ...task.expected,
            output: undefined,
            variables: undefined,
          },
        },
        program,
      );
      if (result.status === "success" && !equal(result.output, baseline))
        return true;
    }
  }
  return false;
}

export function evaluateProgram(task: Task, program: Program): Evaluation {
  const evidence: RuntimeEvidence = {
    executed: new Set(),
    inactive: new Set(),
    effectfulControls: new Set(),
    controlBindings: new Map(),
    writtenProofs: [],
    proofUnavailable: false,
    functions: new Set(),
    calls: new Set(),
    parameterFunctions: new Set(),
    effectiveFunctions: new Set(),
    callRecords: [],
    nested: false,
    nestedOuters: new Set(),
    maxIterations: task.requirements?.tragend?.length ? new Map() : undefined,
  };
  const worlds = task.cases?.length
    ? task.cases
    : [{ id: task.id, name: "Welt 1" }];
  const results = worlds.map((world, index) => {
    const trace: WorldState[] = [];
    const iterator = execution(taskForCase(task, index), program, evidence);
    let next = iterator.next();
    while (!next.done) {
      if (trace.length < stepLimitOf(task) + 2) trace.push(next.value);
      next = iterator.next();
    }
    return { id: world.id, name: world.name, result: next.value, trace };
  });
  const requirements: string[] = [];
  let valid = true;
  try {
    validateProgram(program, task);
  } catch {
    valid = false;
  }
  const nodes = valid ? allNodes(program) : [];
  const rules = task.requirements;
  const neededVariables = goalVariables(task, program, evidence),
    dataProofBudget: ProofBudget = { probes: 0, operations: 0 };
  const contributions = new Map<Instruction, boolean>();
  const contributes = (node: Instruction): boolean => {
    if (contributions.has(node)) return contributions.get(node)!;
    if (
      contributions.size >= 64 ||
      !results.some((world) => world.result.status === "success")
    )
      return false;
    const alternative = withoutInstruction(program, node);
    const useful =
      results.some(
        (world, index) =>
          world.result.status === "success" &&
          runProgram(taskForCase(task, index), alternative).status !==
            "success",
      ) ||
      (evidence.controlBindings.get(node) ?? []).some(
        (binding) =>
          neededVariables.has(binding.name) &&
          proofCan(
            {
              kind: "operation",
              op: "!=",
              args: [binding.before, binding.after],
            },
            (value) => value === true,
            dataProofBudget,
          ),
      );
    contributions.set(node, useful);
    return useful;
  };
  const legitimateInactive = (node: Instruction): boolean =>
    !evidence.effectfulControls.has(node) &&
    (evidence.inactive.has(node) ||
      ("body" in node &&
        allNodes(node.body).some((child) => evidence.inactive.has(child)))) &&
    inactiveGoalRelevant(task, program, node, evidence);
  const worldTask = !!getUniverse(task.universe);
  const missingStructures: string[] = [];
  // Statement calls and calls inside expressions (functions with return).
  const functionCalled =
    nodes.some((node) => node.type === "call") ||
    JSON.stringify(program).includes('"kind":"call"');
  for (const type of rules?.types ?? []) {
    // Expression features (comparisons, and/or/not, arithmetic) count when an executed
    // instruction itself computes with them.
    // „item“ (liste[i]) ist ebenfalls ein Ausdruck: Listen müssen dann auch gelesen werden.
    // „and“ und „or“ meinen genau diese Verknüpfung (sonst genügt „nicht Weg frei“).
    if (["logic", "math", "item", "and", "or"].includes(type)) {
      const ops =
        type === "and" || type === "or"
          ? [type]
          : type === "logic"
            ? ["and", "or", "==", "!=", "<", ">", "<=", ">="]
            : type === "math"
              ? ["+", "-", "*", "/", "%"]
              : [];
      const own = (node: Instruction) =>
        JSON.stringify({
          ...node,
          body: undefined,
          then: undefined,
          otherwise: undefined,
        });
      const computes = [...evidence.executed].some((node) => {
        const text = own(node);
        return (
          ops.some((op) => text.includes(`"op":${JSON.stringify(op)}`)) ||
          (type === "logic" && text.includes('"kind":"not"')) ||
          (type === "item" && text.includes('"name":"item"'))
        );
      });
      if (!computes) {
        missingStructures.push(type);
        requirements.push(
          `Nutze hier ${featureLabel(type)} in einer Bedingung${type === "and" || type === "or" ? "" : " oder Rechnung"}, die dein Programm auch ausführt.`,
        );
      }
      continue;
    }
    const useful = [...evidence.executed, ...evidence.inactive].some(
      (node) =>
        node.type === type &&
        // A loop with a fixed count of 1 around everything is no repetition.
        !onePassLoop(node) &&
        // World goals are not garden positions: executing the structure suffices.
        (worldTask
          ? evidence.executed.has(node) &&
            (node.type !== "define" || evidence.effectiveFunctions.has(node))
          : node.type === "define"
            ? evidence.effectiveFunctions.has(node)
            : node.type === "call"
              ? evidence.callRecords.some(
                  (record) => record.node === node && record.effects.length > 0,
                )
              : evidence.inactive.has(node)
                ? ["repeat", "for", "while", "if"].includes(node.type)
                  ? legitimateInactive(node) || contributes(node)
                  : inactiveGoalRelevant(task, program, node, evidence)
                : "body" in node
                  ? node.body.some((child) => evidence.executed.has(child)) &&
                    (contributes(node) || legitimateInactive(node))
                  : node.type === "if"
                    ? [...node.then, ...node.otherwise].some((child) =>
                        evidence.executed.has(child),
                      ) &&
                      (contributes(node) || legitimateInactive(node))
                    : true),
    );
    if (!useful) {
      const present = nodes.some((node) => node.type === type);
      const ran = [...evidence.executed].some((node) => node.type === type);
      // Only a structure missing from the program is worth mentioning when the
      // world goal failed too; otherwise the world feedback says enough.
      if (!present) missingStructures.push(type);
      requirements.push(
        type === "define" && present && !functionCalled
          ? "Du hast eine Funktion definiert, aber nie aufgerufen. Rufe sie auf, erst dann läuft sie."
          : present && !ran && !["define", "call"].includes(type)
            ? `Dein Programm hört auf, bevor ${featureLabel(type)} drankommt. Prüfe, was vorher passiert.`
            : [...evidence.executed].some(
                  (node) => node.type === type && onePassLoop(node),
                )
              ? "Deine Wiederholung läuft nur einmal. Lass die Befehle, die sich wiederholen, mehrmals laufen, statt sie einzeln aufzuschreiben."
              : `Die Aufgabe verlangt ${featureLabel(type)}, und sie muss beim Lauf auch wirklich drankommen.`,
      );
    }
  }
  if (
    rules?.inputFlow &&
    (evidence.proofUnavailable ||
      (!evidence.writtenProofs.some((term) =>
        proofVariesWithInput(term, dataProofBudget),
      ) &&
        !results.some(
          (world, index) =>
            world.result.status === "success" &&
            outputDependsOnInput(
              taskForCase(task, index),
              program,
              world.result.output,
            ),
        )))
  )
    requirements.push(
      "Verarbeite die gelesenen Eingabewerte und nutze sie für dein Ergebnis oder deine Entscheidung. Eine feste Antwort oder ein ungenutzter Eingabewert genügt nicht.",
    );
  for (const [type, amount] of Object.entries(rules?.commands ?? {})) {
    const actual = nodes.filter((node) => node.type === type).length;
    if (actual !== amount)
      requirements.push(
        `Verwende genau ${amount}-mal ${featureLabel(type)}; aktuell sind es ${actual}.`,
      );
  }
  if (
    rules?.minFunctions !== undefined &&
    [...evidence.effectiveFunctions].filter(
      (definition) => !onlyTurnsBack(definition, evidence),
    ).length < rules.minFunctions
  )
    requirements.push(
      rules.minFunctions === 1
        ? "Definiere und benutze eine Funktion, die etwas bewirkt."
        : `Definiere und benutze mindestens ${rules.minFunctions} Funktionen, die etwas bewirken.`,
    );
  if (rules?.minCalls !== undefined) {
    let calls = evidence.callRecords.filter((call) => call.effects.length > 0);
    if (rules.recursive)
      calls = calls.filter((call) =>
        evidence.recursiveDefinitions?.has(call.definition),
      );
    const most = Math.max(
      0,
      ...calls.map(
        (call) =>
          calls.filter(
            (other) =>
              other.definition === call.definition &&
              other.task === call.task &&
              (!rules.recursive || other.root === call.root),
          ).length,
      ),
    );
    if (most < rules.minCalls)
      requirements.push(
        rules.recursive
          ? `Die Rekursion soll die Arbeit tragen: Deine Funktion, die sich selbst aufruft, soll nach einem Start mindestens ${rules.minCalls}-mal laufen und dabei etwas tun; bisher sind es ${most}-mal.`
          : `Deine Funktion soll mindestens ${rules.minCalls}-mal laufen; bisher läuft sie ${most}-mal. In die Funktion gehört nur der Ablauf, der sich wiederholt.`,
      );
  }
  if (rules?.startCalls)
    for (const call of task.starter) {
      if (call.type !== "call") continue;
      const args = JSON.stringify(call.args);
      if (
        !evidence.callRecords.some(
          (record) =>
            record.node.name === call.name &&
            JSON.stringify(record.args) === args,
        )
      )
        requirements.push(
          `Der Aufruf ${call.name}(${call.args.join(", ")}) soll bleiben. Ändere nur die Funktion.`,
        );
    }
  if (
    rules?.nested &&
    (!evidence.nested || !nestedContributes(task, program, evidence))
  )
    requirements.push(
      "Setze eine Schleife in eine andere. Beide müssen mehrmals laufen und beim Lösen helfen.",
    );
  if (rules?.recursive && !evidence.recursive)
    requirements.push(
      "Hier soll sich deine Funktion selbst aufrufen. Ein Verfahren nur mit Schleifen reicht nicht.",
    );
  if (rules?.parameter && !parameterChangesEffects(program, evidence))
    requirements.push(
      [...evidence.parameterFunctions].some((definition) =>
        returnsParameterOnly(definition, evidence.executed),
      )
        ? "Deine Funktion gibt nur ihren Parameter unverändert zurück. Lass sie das Ergebnis selbst ausrechnen."
        : "Nutze einen Funktionsparameter im tatsächlich ausgeführten Funktionsrumpf.",
    );
  if (
    rules?.editLimit !== undefined &&
    editDistance(withoutIds(task.starter), withoutIds(program)) >
      rules.editLimit
  )
    requirements.push(
      `Ändere höchstens ${rules.editLimit === 1 ? "eine Stelle" : `${rules.editLimit} Stellen`} des vorgegebenen Programms.`,
    );
  const passed = results.filter(
    (result) => result.result.status === "success",
  ).length;
  if (
    rules?.recursive &&
    evidence.recursive &&
    valid &&
    passed === results.length &&
    !recursionCarries(task, program)
  )
    requirements.push(
      "Deine Funktion ruft sich selbst auf, aber die Aufgabe wird auch ohne diese Aufrufe gelöst. Lass die Selbstaufrufe die Arbeit machen.",
    );
  if (rules?.tragend?.length && valid && passed === results.length)
    requirements.push(...tragendProblems(task, program, rules.tragend, evidence));
  const success = passed === results.length && requirements.length === 0;
  // Die Ursache steht immer vorn, die Zählung als letzter Satz.
  const failureMessage = (): string => {
    const several = results.length > 1;
    if (several && results[0].result.status === "success")
      return hiddenFailure(results, passed);
    const failed = results.find((result) => result.result.status !== "success")!
      .result;
    const cause = failed.message;
    const count = several
      ? ` ${passed} von ${results.length} ${results[0].id === "deine-welt" ? "Welten" : "Testwelten"} gelöst.`
      : "";
    // Eine geschriebene, aber nie aufgerufene Funktion ist nur dann die Ursache, wenn der Lauf ohne Fehler zu Ende
    // ging und bloß das Ziel fehlt. Ein Laufzeitfehler oder eine markierte Stelle bleibt der Hauptsatz.
    if (
      failed.error?.code === "goal" &&
      !failed.error.nodeId &&
      !functionCalled &&
      nodes.some((node) => node.type === "define" && node.body.length > 0)
    )
      return `Du hast eine Funktion definiert, aber nie aufgerufen. Rufe sie auf, erst dann läuft sie. ${cause}${count}`;
    const also =
      nodes.some((node) => node.type === "define") && !functionCalled
        ? " Außerdem: Du hast eine Funktion definiert, aber nie aufgerufen."
        : missingStructures.length
          ? ` Außerdem: Die Aufgabe verlangt ${featureLabel(missingStructures[0])}.`
          : "";
    return `${cause}${count}${also}`;
  };
  return {
    status: success ? "success" : "error",
    passed,
    total: results.length,
    results,
    message: success
      ? results.length === 1
        ? "Geschafft!"
        : `Geschafft! Alle ${results.length} ${results[0].id === "deine-welt" ? "Welten" : "Testwelten"} sind gelöst.`
      : !program.length
        ? "Dein Programm ist noch leer. Setze einen ersten Befehl ein."
        : passed < results.length
          ? failureMessage()
          : requirements[0],
    requirements,
  };
}
