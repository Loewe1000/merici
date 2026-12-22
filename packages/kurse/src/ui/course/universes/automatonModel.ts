import type {
  AutomatonDef,
  AutomatonKind,
  AutomatonState,
  AutomatonTransition,
} from "../../../course/universes/automatTypes";

/**
 * Pure data helpers of the automaton editor (no React, no DOM). Every function
 * returns a new definition and never mutates its input.
 */

export const CANVAS_W = 1000;
export const CANVAS_H = 600;
export const STATE_R = 34;

/** What the editor needs from `task.universeSetup` (read defensively). */
export interface EditorSetup {
  kind: AutomatonKind;
  alphabet: string[];
  outputs: string[];
  stackAlphabet: string[];
  /** Keller: symbol at the bottom of the stack at the start (default "#"). */
  startStack: string;
  /** At most this many states (task limit). */
  maxStates?: number;
  /** DEA task: every state needs an arrow for every symbol. */
  complete?: boolean;
  /** Meaning of symbols and outputs, e.g. { m: "Münze" }. */
  labels: Record<string, string>;
  given?: AutomatonDef;
  /** Set for grammar tasks: the editor shows a grammar form instead of the graph. */
  grammar?: GrammarInfo;
}

/** Grammar task (document kind "grammatik"): what the editor needs from `universeSetup.grammar`. */
export interface GrammarInfo {
  aufgabe: "entwerfen" | "ableiten" | "erzeugt";
  start: string;
  /** Rules of the given grammar (ableiten, erzeugt). */
  given?: string;
  regular: boolean;
  maxRules?: number;
  leftmost: boolean;
  /** ableiten: words to derive; erzeugt: words to judge. */
  words: string[];
}

const KINDS: AutomatonKind[] = ["dea", "mealy", "keller"];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/** Accepts "ab", ["a","b"] or "a b" style lists. */
export function toSymbols(value: unknown, fallback: string[]): string[] {
  let list: string[] = [];
  if (Array.isArray(value)) list = value.map((item) => String(item));
  else if (typeof value === "string")
    list =
      value.includes(" ") || value.includes(",")
        ? value.split(/[\s,]+/)
        : [...value];
  list = list.filter((item) => item !== "");
  const unique = [...new Set(list)];
  return unique.length ? unique : fallback;
}

export function readSetup(raw: unknown): EditorSetup {
  const data = isRecord(raw) ? raw : {};
  const kind = KINDS.includes(data.kind as AutomatonKind)
    ? (data.kind as AutomatonKind)
    : "dea";
  const setup: EditorSetup = {
    kind,
    alphabet: toSymbols(data.alphabet, ["a", "b"]),
    outputs: toSymbols(data.outputs, ["0", "1"]),
    stackAlphabet: toSymbols(data.stackAlphabet, ["A"]),
    startStack:
      typeof data.startStack === "string" && data.startStack
        ? data.startStack
        : "#",
    labels: {},
  };
  if (typeof data.maxStates === "number" && data.maxStates >= 1)
    setup.maxStates = Math.floor(data.maxStates);
  if (data.complete === true) setup.complete = true;
  if (isRecord(data.machineLabels))
    for (const [key, text] of Object.entries(data.machineLabels))
      if (typeof text === "string") setup.labels[key] = text;
  const given = normalizeDef(data.given, kind);
  if (given && isRecord(data.given)) setup.given = given;
  const grammar = readGrammar(data);
  if (grammar) setup.grammar = grammar;
  return setup;
}

const stringList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];

/** The grammar part of a task setup, or undefined for automaton tasks. */
export function readGrammar(
  data: Record<string, unknown>,
): GrammarInfo | undefined {
  const raw = data.grammar;
  if (!isRecord(raw)) return undefined;
  const aufgabe = raw.aufgabe;
  if (
    aufgabe !== "entwerfen" &&
    aufgabe !== "ableiten" &&
    aufgabe !== "erzeugt"
  )
    return undefined;
  return {
    aufgabe,
    start: typeof raw.start === "string" && raw.start ? raw.start : "S",
    ...(typeof raw.given === "string" ? { given: raw.given } : {}),
    regular: raw.regular === true,
    ...(typeof raw.maxRules === "number" && raw.maxRules >= 1
      ? { maxRules: Math.floor(raw.maxRules) }
      : {}),
    leftmost: raw.leftmost === true,
    words:
      aufgabe === "ableiten"
        ? stringList(raw.targets).length
          ? stringList(raw.targets)
          : stringList(data.words)
        : stringList(data.words),
  };
}

/** Value of a grammar task. `states: []` keeps the document valid for the automaton language. */
export interface GrammarDoc {
  regeln: string;
  ableitungen: Record<string, string>;
  urteile: Record<string, boolean>;
}

export const emptyGrammarDoc = (): GrammarDoc => ({
  regeln: "",
  ableitungen: {},
  urteile: {},
});

export function parseGrammarDoc(value: string): GrammarDoc {
  const doc = emptyGrammarDoc();
  try {
    const raw: unknown = JSON.parse(value);
    if (!isRecord(raw) || raw.kind !== "grammatik") return doc;
    if (typeof raw.regeln === "string") doc.regeln = raw.regeln;
    if (isRecord(raw.ableitungen))
      for (const [word, text] of Object.entries(raw.ableitungen))
        if (typeof text === "string") doc.ableitungen[word] = text;
    if (isRecord(raw.urteile))
      for (const [word, verdict] of Object.entries(raw.urteile))
        if (typeof verdict === "boolean") doc.urteile[word] = verdict;
  } catch {
    /* empty document */
  }
  return doc;
}

export function serializeGrammarDoc(
  doc: GrammarDoc,
  aufgabe: GrammarInfo["aufgabe"],
): string {
  return JSON.stringify({
    kind: "grammatik",
    states: [],
    ...(aufgabe === "entwerfen"
      ? { regeln: doc.regeln }
      : aufgabe === "ableiten"
        ? { ableitungen: doc.ableitungen }
        : { urteile: doc.urteile }),
  });
}

export function initialDef(kind: AutomatonKind): AutomatonDef {
  return {
    kind,
    states: [{ id: "z0", name: "z0", x: 200, y: 300 }],
    start: "z0",
    transitions: [],
  };
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));
const finite = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

/** Cleans arbitrary parsed data into a consistent definition, or null if unusable. */
export function normalizeDef(
  raw: unknown,
  kind: AutomatonKind,
): AutomatonDef | null {
  if (!isRecord(raw) || !Array.isArray(raw.states)) return null;
  const states: AutomatonState[] = [];
  const seen = new Set<string>();
  raw.states.forEach((item, index) => {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      !item.id ||
      seen.has(item.id)
    )
      return;
    seen.add(item.id);
    const state: AutomatonState = {
      id: item.id,
      name: typeof item.name === "string" && item.name ? item.name : item.id,
      x: clamp(
        finite(item.x, 140 + (index % 5) * 170),
        STATE_R,
        CANVAS_W - STATE_R,
      ),
      y: clamp(
        finite(item.y, 160 + Math.floor(index / 5) * 160),
        STATE_R,
        CANVAS_H - STATE_R,
      ),
    };
    if (item.accepting === true) state.accepting = true;
    states.push(state);
  });
  if (!states.length) return null;
  const start =
    typeof raw.start === "string" && seen.has(raw.start)
      ? raw.start
      : states[0].id;
  const transitions: AutomatonTransition[] = [];
  if (Array.isArray(raw.transitions))
    for (const item of raw.transitions) {
      if (
        !isRecord(item) ||
        typeof item.from !== "string" ||
        typeof item.to !== "string"
      )
        continue;
      if (!seen.has(item.from) || !seen.has(item.to)) continue;
      const read = typeof item.read === "string" ? item.read : "";
      if (read === "" && kind !== "keller") continue;
      const transition: AutomatonTransition = {
        from: item.from,
        to: item.to,
        read,
      };
      if (kind === "mealy")
        transition.output = typeof item.output === "string" ? item.output : "";
      if (kind === "keller") {
        transition.pop = typeof item.pop === "string" ? item.pop : "";
        transition.push = typeof item.push === "string" ? item.push : "";
      }
      // DEA and Mealy are deterministic: the first transition per (state, symbol) wins.
      if (
        kind !== "keller" &&
        transitions.some(
          (other) =>
            other.from === transition.from && other.read === transition.read,
        )
      )
        continue;
      transitions.push(transition);
    }
  if (kind === "dea" || kind === "keller") {
    /* accepting stays as given */
  } else for (const state of states) delete state.accepting;
  return { kind, states, start, transitions };
}

/** Parses the editor value; empty or invalid text yields the given/initial automaton. */
export function parseValue(
  value: string,
  setup: EditorSetup,
): { def: AutomatonDef; valid: boolean } {
  try {
    const def = normalizeDef(JSON.parse(value), setup.kind);
    if (def) return { def, valid: true };
  } catch {
    /* fall through to the default */
  }
  return {
    def: setup.given ? structuredClone(setup.given) : initialDef(setup.kind),
    valid: false,
  };
}

export const serialize = (def: AutomatonDef) => JSON.stringify(def);

export const stateName = (def: AutomatonDef, id: string) =>
  def.states.find((state) => state.id === id)?.name ?? id;

/** First free position on a loose grid, for states added by button. */
export function freePosition(def: AutomatonDef): { x: number; y: number } {
  const candidates: { x: number; y: number }[] = [];
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 6; col++)
      candidates.push({
        x: 120 + col * 150 + (row % 2) * 60,
        y: 110 + row * 130,
      });
  for (const point of candidates)
    if (
      def.states.every(
        (state) => Math.hypot(state.x - point.x, state.y - point.y) > 100,
      )
    )
      return point;
  return {
    x: 100 + ((def.states.length * 53) % 800),
    y: 100 + ((def.states.length * 71) % 400),
  };
}

export function nextName(def: AutomatonDef): string {
  for (let n = 0; n < 1000; n++) {
    const name = `z${n}`;
    if (!def.states.some((state) => state.name === name || state.id === name))
      return name;
  }
  return `z${def.states.length}`;
}

export function addState(
  def: AutomatonDef,
  at?: { x: number; y: number },
): { def: AutomatonDef; id: string } {
  const name = nextName(def);
  const position = at ?? freePosition(def);
  const state: AutomatonState = {
    id: name,
    name,
    x: clamp(Math.round(position.x), STATE_R, CANVAS_W - STATE_R),
    y: clamp(Math.round(position.y), STATE_R, CANVAS_H - STATE_R),
  };
  return { def: { ...def, states: [...def.states, state] }, id: name };
}

export function moveState(
  def: AutomatonDef,
  id: string,
  x: number,
  y: number,
): AutomatonDef {
  return {
    ...def,
    states: def.states.map((state) =>
      state.id === id
        ? {
            ...state,
            x: clamp(Math.round(x), STATE_R, CANVAS_W - STATE_R),
            y: clamp(Math.round(y), STATE_R, CANVAS_H - STATE_R),
          }
        : state,
    ),
  };
}

/** Returns null when the name is empty or already used by another state. */
export function renameState(
  def: AutomatonDef,
  id: string,
  name: string,
): AutomatonDef | null {
  const clean = name.trim().slice(0, 12);
  if (
    !clean ||
    def.states.some((state) => state.id !== id && state.name === clean)
  )
    return null;
  return {
    ...def,
    states: def.states.map((state) =>
      state.id === id ? { ...state, name: clean } : state,
    ),
  };
}

/** The last remaining state cannot be removed (an automaton needs a start state). */
export function removeState(def: AutomatonDef, id: string): AutomatonDef {
  if (def.states.length <= 1) return def;
  const states = def.states.filter((state) => state.id !== id);
  return {
    ...def,
    states,
    start: def.start === id ? states[0].id : def.start,
    transitions: def.transitions.filter((t) => t.from !== id && t.to !== id),
  };
}

export function setStart(def: AutomatonDef, id: string): AutomatonDef {
  return def.states.some((state) => state.id === id)
    ? { ...def, start: id }
    : def;
}

export function toggleAccepting(def: AutomatonDef, id: string): AutomatonDef {
  if (def.kind === "mealy") return def;
  return {
    ...def,
    states: def.states.map((state) => {
      if (state.id !== id) return state;
      const next = { ...state };
      if (state.accepting) delete next.accepting;
      else next.accepting = true;
      return next;
    }),
  };
}

const same = (a: AutomatonTransition, b: AutomatonTransition) =>
  a.from === b.from &&
  a.to === b.to &&
  a.read === b.read &&
  (a.output ?? "") === (b.output ?? "") &&
  (a.pop ?? "") === (b.pop ?? "") &&
  (a.push ?? "") === (b.push ?? "");

/**
 * Sets a transition. DEA/Mealy: replaces any transition with the same source
 * and symbol (deterministic). Keller: adds it unless an identical one exists.
 */
export function setTransition(
  def: AutomatonDef,
  transition: AutomatonTransition,
): AutomatonDef {
  const entry: AutomatonTransition = {
    from: transition.from,
    to: transition.to,
    read: transition.read,
  };
  if (def.kind === "mealy") entry.output = transition.output ?? "";
  if (def.kind === "keller") {
    entry.pop = transition.pop ?? "";
    entry.push = transition.push ?? "";
  }
  if (def.kind === "keller") {
    if (def.transitions.some((other) => same(other, entry))) return def;
    return { ...def, transitions: [...def.transitions, entry] };
  }
  const index = def.transitions.findIndex(
    (other) => other.from === entry.from && other.read === entry.read,
  );
  const transitions = def.transitions.slice();
  if (index >= 0) transitions[index] = entry;
  else transitions.push(entry);
  return { ...def, transitions };
}

export function removeTransition(
  def: AutomatonDef,
  transition: AutomatonTransition,
): AutomatonDef {
  const index = def.transitions.findIndex((other) => same(other, transition));
  if (index < 0) return def;
  return { ...def, transitions: def.transitions.filter((_, i) => i !== index) };
}

/** Removes the DEA/Mealy transition leaving `from` on `read`. */
export function clearCell(
  def: AutomatonDef,
  from: string,
  read: string,
): AutomatonDef {
  return {
    ...def,
    transitions: def.transitions.filter(
      (t) => !(t.from === from && t.read === read),
    ),
  };
}

export function removeEdge(
  def: AutomatonDef,
  from: string,
  to: string,
): AutomatonDef {
  return {
    ...def,
    transitions: def.transitions.filter(
      (t) => !(t.from === from && t.to === to),
    ),
  };
}

export function findCell(
  def: AutomatonDef,
  from: string,
  read: string,
): AutomatonTransition | undefined {
  return def.transitions.find((t) => t.from === from && t.read === read);
}

/** Changes one field of the table cell (target and/or output); an empty target clears it. */
export function setCell(
  def: AutomatonDef,
  from: string,
  read: string,
  patch: { to?: string; output?: string },
  defaultOutput = "",
): AutomatonDef {
  const current = findCell(def, from, read);
  const to = patch.to ?? current?.to ?? "";
  if (!to) return clearCell(def, from, read);
  return setTransition(def, {
    from,
    to,
    read,
    output: patch.output ?? current?.output ?? defaultOutput,
  });
}

/** Text of one transition on an edge label. */
export function transitionLabel(
  def: AutomatonDef,
  t: AutomatonTransition,
): string {
  if (def.kind === "dea") return t.read;
  if (def.kind === "mealy") return `${t.read}/${t.output ?? ""}`;
  return `${t.read || "ε"}, ${t.pop || "ε"} → ${t.push || "ε"}`;
}

export interface Edge {
  from: string;
  to: string;
  transitions: AutomatonTransition[];
  /** Label lines; DEA symbols are joined into one line ("a, b"). */
  lines: string[];
}

/** Groups transitions by (from, to) so that several symbols share one arrow. */
export function groupEdges(def: AutomatonDef): Edge[] {
  const map = new Map<string, Edge>();
  for (const t of def.transitions) {
    const key = `${t.from}\u0000${t.to}`;
    let edge = map.get(key);
    if (!edge) {
      edge = { from: t.from, to: t.to, transitions: [], lines: [] };
      map.set(key, edge);
    }
    edge.transitions.push(t);
  }
  const edges = [...map.values()];
  for (const edge of edges) {
    const labels = edge.transitions.map((t) => transitionLabel(def, t));
    edge.lines = def.kind === "keller" ? labels : [labels.join(", ")];
  }
  return edges;
}

export interface EdgeGeometry {
  /** SVG path. */
  d: string;
  /** Label anchor: x and the baseline of the first of `lines` lines (22 apart). */
  labelX: number;
  labelY: number;
  anchor: "start" | "middle" | "end";
  /** Middle of the arc (for fitting the view). */
  apex: { x: number; y: number };
  /** Unit vectors in which the arrow leaves its source and target state. */
  ports?: [Point, Point];
}

export type LoopSide = "top" | "bottom" | "right" | "left";

/** Outward direction of a loop on each side, in order of preference. */
const LOOP_DIRECTIONS: Record<LoopSide, Point> = {
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
  right: { x: 1, y: 0 },
  left: { x: -1, y: 0 },
};

/**
 * The side of a state for its self loop: the first one that no arrow (`ports`)
 * and no neighbouring state is in the way of, otherwise the emptiest one.
 */
export function loopSide(at: Point, ports: Point[], others: Point[] = []): LoopSide {
  let best: LoopSide = "top";
  let bestGap = -Infinity;
  for (const side of Object.keys(LOOP_DIRECTIONS) as LoopSide[]) {
    const dir = LOOP_DIRECTIONS[side];
    const near = others.map((p) => {
      const dx = p.x - at.x,
        dy = p.y - at.y;
      const distance = Math.hypot(dx, dy) || 1;
      return distance < 170 ? { x: dx / distance, y: dy / distance } : null;
    });
    // Smallest angle between this side and anything already there.
    const gap = Math.min(
      Math.PI,
      ...[...ports, ...near].flatMap((p) =>
        p ? [Math.acos(Math.max(-1, Math.min(1, p.x * dir.x + p.y * dir.y)))] : [],
      ),
    );
    if (gap > (50 * Math.PI) / 180) return side;
    if (gap > bestGap) {
      best = side;
      bestGap = gap;
    }
  }
  return best;
}

type Point = { x: number; y: number };
export interface Obstacle extends Point {
  /** Has a self loop above the state. */
  loop?: boolean;
}

/** Position of a point relative to the segment a→b: fraction along it and signed distance. */
function locate(a: Point, b: Point, p: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const square = dx * dx + dy * dy || 1;
  return {
    t: ((p.x - a.x) * dx + (p.y - a.y) * dy) / square,
    d: ((p.y - a.y) * dx - (p.x - a.x) * dy) / Math.sqrt(square),
  };
}

/** The other states lying on the straight line between a and b. */
export const blockers = (a: Point, b: Point, others: Obstacle[], radius = STATE_R) =>
  others.filter((p) => {
    const { t, d } = locate(a, b, p);
    return t > 0.05 && t < 0.95 && Math.abs(d) < radius + 10;
  });

/** Do the two segments cross in their inner part? */
export function segmentsCross(a: Point, b: Point, c: Point, d: Point): boolean {
  const side = (p: Point, q: Point, r: Point) =>
    Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

/**
 * Straight, curved (opposite edge exists or a state lies in the way) or looping
 * arrow between two states. `others` are all further states, `labelAt` is the
 * position of the label along the arrow, `chars` the length of its longest line.
 */
export function edgeGeometry(
  a: Obstacle,
  b: Obstacle,
  loop: boolean,
  curved: boolean,
  radius = STATE_R,
  others: Obstacle[] = [],
  labelAt = 0.5,
  lines = 1,
  chars = 1,
  loopAt: LoopSide = "top",
): EdgeGeometry {
  const stacked = (lines - 1) * 22;
  if (loop) {
    // Drawn as a loop above the state, then turned to the wanted side.
    const out = LOOP_DIRECTIONS[loopAt];
    const at = (x: number, y: number) =>
      `${a.x - out.y * x - out.x * y} ${a.y + out.x * x - out.y * y}`;
    const x = radius * 0.62,
      y = -radius * 0.78,
      top = -radius - 62;
    const reach = radius + (loopAt === "top" ? 52 : loopAt === "bottom" ? 67 : 56);
    return {
      d: `M ${at(-x, y)} C ${at(-56, top)} ${at(56, top)} ${at(x, y - 3)}`,
      labelX: a.x + out.x * reach,
      labelY:
        loopAt === "top"
          ? a.y - reach - stacked
          : loopAt === "bottom"
            ? a.y + reach
            : a.y + 7 - stacked / 2,
      anchor: loopAt === "right" ? "start" : loopAt === "left" ? "end" : "middle",
      apex: { x: a.x - out.x * top, y: a.y - out.y * top },
    };
  }
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length,
    uy = dy / length;
  const nx = -uy,
    ny = ux;
  // `bend` is the distance of the middle of the arc from the straight line, towards (nx, ny).
  let bend = curved ? Math.min(60, 26 + length * 0.1) : 0;
  const inWay = blockers(a, b, others, radius);
  if (inWay.length) {
    const loops = [a, b, ...inWay].some((p) => p.loop);
    const need = (side: number) => {
      let height = radius + 115;
      for (const p of inWay) {
        const { t, d } = locate(a, b, p);
        const at = Math.min(0.8, Math.max(0.2, t));
        height = Math.max(height, (d * side + radius + 16) / (4 * at * (1 - at)));
      }
      // High enough to pass the labels of loops and curved arrows in between.
      return height;
    };
    const cost = (side: number) => {
      const reach = need(side) + radius;
      const states = others.filter((p) => {
        const { t, d } = locate(a, b, p);
        return t > 0 && t < 1 && d * side > radius + 10 && d * side < reach;
      }).length;
      return 2 * states + (loops && ny * side < -0.3 ? 1 : 0);
    };
    // Opposite edges stay on their own side; otherwise the free side, then downwards.
    const down = ny > 0.01 ? 1 : ny < -0.01 ? -1 : nx > 0 ? 1 : -1;
    const side = curved ? 1 : cost(down) <= cost(-down) ? down : -down;
    bend = side * need(side);
  }
  const cx = (a.x + b.x) / 2 + nx * bend * 2,
    cy = (a.y + b.y) / 2 + ny * bend * 2;
  // Start and end on the circle borders along the direction towards the control point.
  const tx1 = cx - a.x,
    ty1 = cy - a.y,
    l1 = Math.hypot(tx1, ty1) || 1;
  const tx2 = cx - b.x,
    ty2 = cy - b.y,
    l2 = Math.hypot(tx2, ty2) || 1;
  const sx = a.x + (tx1 / l1) * radius,
    sy = a.y + (ty1 / l1) * radius;
  const ex = b.x + (tx2 / l2) * (radius + 3),
    ey = b.y + (ty2 / l2) * (radius + 3);
  const on = (t: number) => ({
    x: (1 - t) * (1 - t) * sx + 2 * t * (1 - t) * cx + t * t * ex,
    y: (1 - t) * (1 - t) * sy + 2 * t * (1 - t) * cy + t * t * ey,
  });
  // The label lies beside the line: outside of an arc, above a straight arrow.
  let side = Math.sign(bend);
  if (!side) side = ny < -0.01 ? 1 : ny > 0.01 ? -1 : nx > 0 ? 1 : -1;
  const ox = nx * side,
    oy = ny * side;
  const p = on(labelAt);
  const anchor = ox > 0.5 ? "start" : ox < -0.5 ? "end" : "middle";
  // A centred label next to a sloped line has to move further out to stay clear of it.
  const slope =
    anchor === "middle"
      ? Math.min(0.6, Math.abs(ox / (oy || 1))) * chars * 21 * 0.27
      : 0;
  const labelY =
    oy < -0.3
      ? p.y + oy * 10 - slope - stacked
      : oy > 0.3
        ? p.y + oy * 10 + 15 + slope
        : p.y + 7 - stacked / 2;
  return {
    d: `M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`,
    labelX: p.x + ox * 10,
    labelY,
    anchor,
    apex: on(0.5),
    ports: [
      { x: tx1 / l1, y: ty1 / l1 },
      { x: tx2 / l2, y: ty2 / l2 },
    ],
  };
}

/** A long state name in two lines, broken at a comma or a space near the middle. */
export function nameLines(name: string): string[] {
  if (name.length <= 7) return [name];
  const breaks = [...name.matchAll(/ /g)].map((match) => match.index);
  if (!breaks.length) return [name];
  const comma = breaks.filter((i) => name[i - 1] === ",");
  const cut = (comma.length ? comma : breaks).reduce((best, i) =>
    Math.abs(i - name.length / 2) < Math.abs(best - name.length / 2) ? i : best,
  );
  return [name.slice(0, cut), name.slice(cut + 1)];
}

/** Symbols used on edges of the automaton, in case the setup alphabet is missing some. */
export function usedSymbols(def: AutomatonDef): string[] {
  return [...new Set(def.transitions.map((t) => t.read).filter(Boolean))];
}

/** Bounded undo stack. */
export function pushHistory<T>(stack: T[], entry: T, limit = 100): T[] {
  const next = [...stack, entry];
  return next.length > limit ? next.slice(next.length - limit) : next;
}
