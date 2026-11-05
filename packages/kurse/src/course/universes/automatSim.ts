import type {
  AutomatonDef,
  AutomatonKind,
  AutomatonRun,
  AutomatonTransition,
} from "./automatTypes.ts";

/**
 * Simulation and analysis of the three automaton kinds of the Automatenwerkstatt:
 * DEA, Mealy automaton and deterministic pushdown automaton (Keller).
 * Pure functions on JSON-friendly data; the world and the tests share them.
 *
 * Semantics in short:
 *  - DEA: a missing transition makes the machine stick (= rejection, stuck: true).
 *  - Mealy: every transition writes one output; the output word joins them with ",".
 *  - Keller: the stack starts with the start symbol (default "#") and is written
 *    with the top on the left, exactly like `push`. A transition with a pop symbol
 *    needs that symbol on top and removes it; pop "" takes nothing and always fits.
 *    A transition that reads a symbol is preferred; an ε-transition (read "") is only
 *    taken when no reading transition fits or when the word is over. After the last
 *    symbol the machine accepts as soon as it is in an accepting state, taking
 *    ε-transitions on the way. At most STEP_LIMIT steps per word.
 */
export const STEP_LIMIT = 200;
export const STACK_LIMIT = 100;

export interface AutomatonContext {
  kind: AutomatonKind;
  alphabet: string[];
  outputs?: string[];
  stackAlphabet?: string[];
  startStack?: string;
}

/** Quotes a word for feedback: „ab“, or the empty word in words. */
export const quote = (word: string): string =>
  word === "" ? "das leere Wort" : `„${word}“`;

/* ---------- parsing and validation ---------- */

/** Parses the JSON text of the editor; the message of a thrown Error is shown to the learner. */
export function parseAutomaton(text: unknown): AutomatonDef {
  if (typeof text !== "string")
    throw new Error("Der Automat muss als Text (JSON) übergeben werden.");
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error(
      "Der Automat ist unvollständig gespeichert. Lege einen Zustand an.",
    );
  }
  if (!raw || typeof raw !== "object")
    throw new Error("Der Automat ist leer. Lege einen Zustand an.");
  const value = raw as Record<string, unknown>;
  if (value.kind !== "dea" && value.kind !== "mealy" && value.kind !== "keller")
    throw new Error("Die Art des Automaten fehlt (DEA, Mealy oder Keller).");
  if (!Array.isArray(value.states))
    throw new Error("Der Automat braucht mindestens einen Zustand.");
  const str = (v: unknown, fallback = "") =>
    typeof v === "string" ? v : fallback;
  const num = (v: unknown, fallback: number) =>
    typeof v === "number" && Number.isFinite(v) ? v : fallback;
  const states = value.states.map((s, i) => {
    const o = (s ?? {}) as Record<string, unknown>;
    const id = str(o.id, `z${i}`);
    return {
      id,
      name: str(o.name, id),
      x: num(o.x, 100 + 120 * i),
      y: num(o.y, 300),
      ...(o.accepting ? { accepting: true } : {}),
    };
  });
  const transitions = (
    Array.isArray(value.transitions) ? value.transitions : []
  ).map((t) => {
    const o = (t ?? {}) as Record<string, unknown>;
    return {
      from: str(o.from),
      to: str(o.to),
      read: str(o.read),
      ...(typeof o.output === "string" ? { output: o.output } : {}),
      ...(typeof o.pop === "string" ? { pop: o.pop } : {}),
      ...(typeof o.push === "string" ? { push: o.push } : {}),
    } as AutomatonTransition;
  });
  return { kind: value.kind, states, start: str(value.start), transitions };
}

/** Readable form of a transition for messages: z0 –a→ z1 / K. */
export function describeTransition(
  def: AutomatonDef,
  t: AutomatonTransition,
): string {
  const name = (id: string) => def.states.find((s) => s.id === id)?.name ?? id;
  let label = t.read === "" ? "ε" : t.read;
  if (def.kind === "mealy") label += ` / ${t.output ?? "?"}`;
  if (def.kind === "keller") label += `, ${t.pop || "–"} / ${t.push || "–"}`;
  return `${name(t.from)} –${label}→ ${name(t.to)}`;
}

const popsOverlap = (a: string | undefined, b: string | undefined) =>
  !a || !b || a === b;

/** All problems that keep the automaton from running, friendly and concrete, most important first. */
export function checkAutomaton(
  def: AutomatonDef,
  ctx: AutomatonContext,
): string[] {
  const problems: string[] = [];
  const kindName = {
    dea: "ein DEA",
    mealy: "ein Mealy-Automat",
    keller: "ein Kellerautomat",
  };
  if (def.kind !== ctx.kind)
    problems.push(
      `Hier ist ${kindName[ctx.kind]} gefragt, dein Automat ist aber ${kindName[def.kind]}.`,
    );
  if (!def.states.length) {
    problems.push(
      "Der Automat hat noch keinen Zustand. Lege mindestens einen Zustand an.",
    );
    return problems;
  }
  const ids = new Set<string>();
  for (const s of def.states) {
    if (ids.has(s.id))
      problems.push(`Zwei Zustände haben dieselbe Kennung „${s.id}“.`);
    ids.add(s.id);
  }
  const name = (id: string) => def.states.find((s) => s.id === id)?.name ?? id;
  if (!def.start || !ids.has(def.start))
    problems.push(
      "Es fehlt der Startzustand. Markiere einen Zustand als Start.",
    );
  const list = (items: string[]) => items.map((i) => `„${i}“`).join(", ");
  const startStack = ctx.startStack ?? "#";
  const stackSymbols = new Set([...(ctx.stackAlphabet ?? []), startStack]);
  for (const t of def.transitions) {
    if (!ids.has(t.from) || !ids.has(t.to)) {
      problems.push("Ein Übergang führt zu einem Zustand, den es nicht gibt.");
      continue;
    }
    const where = `Der Übergang ${name(t.from)} → ${name(t.to)}`;
    if (t.read === "") {
      if (def.kind !== "keller")
        problems.push(
          `${where} liest kein Zeichen. Trage ein Zeichen ein (${list(ctx.alphabet)}).`,
        );
    } else if (!ctx.alphabet.includes(t.read))
      problems.push(
        `${where} liest „${t.read}“, das gibt es hier nicht. Erlaubt sind ${list(ctx.alphabet)}.`,
      );
    if (def.kind === "mealy") {
      if (!t.output)
        problems.push(
          `${where} mit „${t.read}“ hat keine Ausgabe. Schreibe Eingabe / Ausgabe.`,
        );
      else if (ctx.outputs && !ctx.outputs.includes(t.output))
        problems.push(
          `${where} gibt „${t.output}“ aus, das ist keine Ausgabe dieser Maschine. Erlaubt sind ${list(ctx.outputs)}.`,
        );
    }
    if (def.kind === "keller") {
      if ((t.pop ?? "").length > 1)
        problems.push(
          `${where} nimmt mehrere Zeichen vom Keller. Es ist immer nur das oberste Zeichen möglich.`,
        );
      else if (t.pop && !stackSymbols.has(t.pop))
        problems.push(
          `${where} nimmt „${t.pop}“ vom Keller, dieses Kellersymbol gibt es nicht. Erlaubt sind ${list([...stackSymbols])}.`,
        );
      for (const symbol of t.push ?? "")
        if (!stackSymbols.has(symbol))
          problems.push(
            `${where} legt „${symbol}“ auf den Keller, dieses Kellersymbol gibt es nicht. Erlaubt sind ${list([...stackSymbols])}.`,
          );
    }
  }
  // Determinism: at most one way to continue.
  const seen: AutomatonTransition[] = [];
  for (const t of def.transitions) {
    if (!ids.has(t.from)) continue;
    for (const u of seen) {
      if (u.from !== t.from || u.read !== t.read) continue;
      if (def.kind === "keller") {
        if (!popsOverlap(u.pop, t.pop)) continue;
        problems.push(
          `Von ${name(t.from)} gibt es zwei Übergänge, die beide passen können (${describeTransition(def, u)} und ${describeTransition(def, t)}). Ein deterministischer Keller darf nur einen Weg haben.`,
        );
      } else
        problems.push(
          `Von ${name(t.from)} gibt es zwei Übergänge mit ${t.read === "" ? "ε" : t.read}. Ein deterministischer Automat darf pro Zeichen nur einen Weg haben.`,
        );
    }
    seen.push(t);
  }
  return problems;
}

/* ---------- simulation ---------- */

export interface Outcome {
  /** DEA/Keller: verdict; undefined when stuck. */
  accepted?: boolean;
  /** Mealy: output so far. */
  output?: string;
  stuck: boolean;
  /** Reason when the machine was aborted (loop, stack overflow). */
  note?: string;
  /** Index of the first symbol that could not be read (stuck), or word length. */
  position: number;
  /** State where the machine stopped. */
  state: string;
  steps: AutomatonRun["steps"];
}

/** Index of transitions by state for fast simulation. */
function indexOf(def: AutomatonDef) {
  const byState = new Map<string, AutomatonTransition[]>();
  for (const t of def.transitions) {
    const list = byState.get(t.from);
    if (list) list.push(t);
    else byState.set(t.from, [t]);
  }
  const accepting = new Set(
    def.states.filter((s) => s.accepting).map((s) => s.id),
  );
  return { byState, accepting };
}

const WORD_CACHE = new WeakMap<AutomatonDef, ReturnType<typeof indexOf>>();
const indexed = (def: AutomatonDef) => {
  let cached = WORD_CACHE.get(def);
  if (!cached) WORD_CACHE.set(def, (cached = indexOf(def)));
  return cached;
};

/** Runs one word. `record` keeps every configuration for the view. */
export function simulate(
  def: AutomatonDef,
  word: string,
  options: { startStack?: string; record?: boolean } = {},
): Outcome {
  const { byState, accepting } = indexed(def);
  const record = options.record ?? true;
  const keller = def.kind === "keller";
  const mealy = def.kind === "mealy";
  let state = def.start;
  let stack = keller ? (options.startStack ?? "#") : "";
  const steps: Outcome["steps"] = [];
  const outputs: string[] = [];
  const log = (symbol: string, output?: string) => {
    if (!record) return;
    steps.push({
      state,
      symbol,
      ...(output !== undefined ? { output } : {}),
      ...(keller ? { stack } : {}),
    });
  };
  log("");
  const result = (extra: Partial<Outcome>): Outcome => ({
    stuck: false,
    position,
    state,
    steps,
    ...(mealy ? { output: outputs.join(",") } : {}),
    ...extra,
  });
  let position = 0;
  const fits = (t: AutomatonTransition) => !t.pop || stack[0] === t.pop;
  const apply = (t: AutomatonTransition) => {
    stack = (t.push ?? "") + stack.slice(t.pop ? 1 : 0);
    state = t.to;
  };
  let budget = STEP_LIMIT;
  if (!keller) {
    for (; position < word.length; position++) {
      const t = byState.get(state)?.find((u) => u.read === word[position]);
      if (!t) return result({ stuck: true });
      state = t.to;
      if (mealy) outputs.push(t.output ?? "");
      log(word[position], mealy ? (t.output ?? "") : undefined);
    }
    return result(mealy ? {} : { accepted: accepting.has(state) });
  }
  for (;;) {
    if (budget-- <= 0)
      return result({
        stuck: true,
        note: "Nach 200 Schritten abgebrochen: Der Keller dreht sich im Kreis.",
      });
    const options_ = byState.get(state) ?? [];
    if (position < word.length) {
      const t = options_.find((u) => u.read === word[position] && fits(u));
      if (t) {
        apply(t);
        position++;
        log(word[position - 1]);
      } else {
        const e = options_.find((u) => u.read === "" && fits(u));
        if (!e) return result({ stuck: true });
        apply(e);
        log("");
      }
    } else {
      if (accepting.has(state)) return result({ accepted: true });
      const e = options_.find((u) => u.read === "" && fits(u));
      if (!e) return result({ accepted: false });
      apply(e);
      log("");
    }
    if (stack.length > STACK_LIMIT)
      return result({
        stuck: true,
        note: "Der Keller ist übergelaufen (mehr als 100 Zeichen).",
      });
  }
}

/** Fast verdict without recording steps; stuck counts as rejection. */
export const accepts = (
  def: AutomatonDef,
  word: string,
  startStack = "#",
): boolean =>
  simulate(def, word, { record: false, startStack }).accepted === true;

/** Fast output of a Mealy automaton; stuck outputs end early. */
export const outputOf = (def: AutomatonDef, word: string): string =>
  simulate(def, word, { record: false }).output ?? "";

/** The run record the view replays. */
export function runWord(
  def: AutomatonDef,
  word: string,
  startStack = "#",
): AutomatonRun {
  const o = simulate(def, word, { startStack });
  return {
    word,
    steps: o.steps,
    ...(o.accepted !== undefined ? { accepted: o.accepted } : {}),
    ...(def.kind === "mealy" ? { output: o.output } : {}),
    ...(o.stuck ? { stuck: true } : {}),
    ...(o.note ? { note: o.note } : {}),
  };
}

/* ---------- words ---------- */

/** All words over the alphabet up to the length, shortest first, then in alphabet order. */
export function wordsUpTo(alphabet: string[], maxLength: number): string[] {
  const all = [""];
  let layer = [""];
  for (let length = 1; length <= maxLength; length++) {
    layer = layer.flatMap((w) => alphabet.map((a) => w + a));
    all.push(...layer);
  }
  return all;
}

/* ---------- equivalence and minimisation (DEA and Mealy) ---------- */

/**
 * Product automaton search (breadth first): the shortest word on which two DEAs
 * (accept/reject, stuck = reject) or two Mealy automata (output word, stuck ends it)
 * behave differently, the first in alphabet order among equally short ones.
 * Undefined when both behave the same on all words.
 */
export function findDifference(
  a: AutomatonDef,
  b: AutomatonDef,
  alphabet: string[],
): string | undefined {
  const ia = indexed(a);
  const ib = indexed(b);
  const mealy = a.kind === "mealy";
  const step = (
    idx: ReturnType<typeof indexOf>,
    state: string | null,
    symbol: string,
  ) =>
    state === null
      ? undefined
      : idx.byState.get(state)?.find((t) => t.read === symbol);
  const key = (p: string | null, q: string | null) =>
    `${p ?? "\0"}|${q ?? "\0"}`;
  const start: [string | null, string | null] = [a.start, b.start];
  const seen = new Set([key(...start)]);
  const queue: { p: string | null; q: string | null; word: string }[] = [
    { p: start[0], q: start[1], word: "" },
  ];
  for (let head = 0; head < queue.length; head++) {
    const { p, q, word } = queue[head];
    if (
      !mealy &&
      (p !== null && ia.accepting.has(p)) !==
        (q !== null && ib.accepting.has(q))
    )
      return word;
    for (const symbol of alphabet) {
      const ta = step(ia, p, symbol);
      const tb = step(ib, q, symbol);
      if (mealy) {
        if (!ta && !tb) continue;
        if (!ta || !tb || (ta.output ?? "") !== (tb.output ?? ""))
          return word + symbol;
      }
      const next: [string | null, string | null] = [
        ta ? ta.to : null,
        tb ? tb.to : null,
      ];
      if (!mealy && next[0] === null && next[1] === null) continue;
      const k = key(...next);
      if (seen.has(k)) continue;
      seen.add(k);
      queue.push({ p: next[0], q: next[1], word: word + symbol });
    }
  }
  return undefined;
}

/**
 * Number of states of a smallest equivalent automaton, counting only states you
 * would draw: a rejecting trap state that a partial DEA leaves out is not counted.
 * Moore partition refinement on the reachable part.
 */
export function minimalStates(def: AutomatonDef, alphabet: string[]): number {
  const { byState, accepting } = indexed(def);
  const mealy = def.kind === "mealy";
  // Reachable states plus the implicit trap state "\0" (missing transitions).
  const reach = new Set<string>([def.start]);
  const todo = [def.start];
  while (todo.length) {
    const s = todo.pop()!;
    for (const t of byState.get(s) ?? [])
      if (!reach.has(t.to)) {
        reach.add(t.to);
        todo.push(t.to);
      }
  }
  const TRAP = "\0";
  const states = [...reach, TRAP];
  const next = (s: string, symbol: string) =>
    s === TRAP ? undefined : byState.get(s)?.find((t) => t.read === symbol);
  let cls = new Map(states.map((s) => [s, !mealy && accepting.has(s) ? 1 : 0]));
  for (;;) {
    const signature = (s: string) =>
      [
        cls.get(s),
        ...alphabet.map((symbol) => {
          const t = next(s, symbol);
          return `${cls.get(t ? t.to : TRAP)}${mealy ? `:${t ? (t.output ?? "") : "∅"}` : ""}`;
        }),
      ].join("|");
    const ids = new Map<string, number>();
    const refined = new Map(
      states.map((s) => {
        const sig = signature(s);
        if (!ids.has(sig)) ids.set(sig, ids.size);
        return [s, ids.get(sig)!] as const;
      }),
    );
    if (new Set(refined.values()).size === new Set(cls.values()).size) {
      cls = refined;
      break;
    }
    cls = refined;
  }
  const classes = new Set([...reach].map((s) => cls.get(s)!));
  // The trap class is not drawn unless a real state is equivalent to it and it is
  // therefore not needed either: count only classes different from the trap.
  classes.delete(cls.get(TRAP)!);
  return Math.max(classes.size, 1);
}

/* ---------- named languages (oracles for pushdown tasks and tests) ---------- */

export type LanguageName =
  | "klammern"
  | "klammern2"
  | "anbn"
  | "wcwr"
  | "gleich-ab"
  | "ableiten"
  | "ausdruck";

const balanced = (w: string) => {
  let depth = 0;
  for (const c of w) {
    depth += c === "(" ? 1 : c === ")" ? -1 : NaN;
    if (!(depth >= 0)) return false;
  }
  return depth === 0;
};
/** Two kinds of brackets, ( ) and [ ], each closed by its own kind. */
const balanced2 = (w: string) => {
  const open: string[] = [];
  for (const c of w) {
    if (c === "(" || c === "[") open.push(c);
    else if (c === ")" || c === "]") {
      if (open.pop() !== (c === ")" ? "(" : "[")) return false;
    } else return false;
  }
  return open.length === 0;
};
const isExpression = (w: string) => {
  // E → n | (E+E)
  const parse = (i: number): number => {
    if (w[i] === "n") return i + 1;
    if (w[i] !== "(") return -1;
    const left = parse(i + 1);
    if (left < 0 || w[left] !== "+") return -1;
    const right = parse(left + 1);
    if (right < 0 || w[right] !== ")") return -1;
    return right + 1;
  };
  return parse(0) === w.length;
};

export const LANGUAGES: Record<LanguageName, (word: string) => boolean> = {
  klammern: balanced,
  klammern2: balanced2,
  anbn: (w) => /^(a+)(b+)$/.test(w) && w.indexOf("b") * 2 === w.length,
  wcwr: (w) => {
    const mid = w.indexOf("c");
    if (mid < 0 || w.indexOf("c", mid + 1) >= 0) return false;
    const left = w.slice(0, mid);
    return (
      [...left].every((c) => c === "a" || c === "b") &&
      left === [...w.slice(mid + 1)].reverse().join("")
    );
  },
  "gleich-ab": (w) =>
    [...w].every((c) => c === "a" || c === "b") &&
    [...w].filter((c) => c === "a").length ===
      [...w].filter((c) => c === "b").length,
  ableiten: (w) =>
    /^a*cb*$/.test(w) && w.length - 1 - w.indexOf("c") === 2 * w.indexOf("c"),
  ausdruck: isExpression,
};

/** Random member of a named language with at most `max` symbols (best effort). */
export function sampleMember(
  name: LanguageName,
  random: () => number,
  max: number,
): string {
  const int = (lo: number, hi: number) =>
    lo + Math.floor(random() * (hi - lo + 1));
  switch (name) {
    case "klammern": {
      const pairs = int(0, Math.floor(max / 2));
      let open = 0,
        left = pairs,
        out = "";
      while (left > 0 || open > 0) {
        if (left > 0 && (open === 0 || random() < 0.55)) {
          out += "(";
          open++;
          left--;
        } else {
          out += ")";
          open--;
        }
      }
      return out;
    }
    case "klammern2": {
      const pairs = int(0, Math.floor(max / 2));
      const open: string[] = [];
      let left = pairs,
        out = "";
      while (left > 0 || open.length > 0) {
        if (left > 0 && (open.length === 0 || random() < 0.55)) {
          const kind = random() < 0.5 ? "(" : "[";
          out += kind;
          open.push(kind);
          left--;
        } else out += open.pop() === "(" ? ")" : "]";
      }
      return out;
    }
    case "anbn": {
      const n = int(1, Math.max(1, Math.floor(max / 2)));
      return "a".repeat(n) + "b".repeat(n);
    }
    case "wcwr": {
      const n = int(0, Math.max(0, Math.floor((max - 1) / 2)));
      const w = Array.from({ length: n }, () =>
        random() < 0.5 ? "a" : "b",
      ).join("");
      return w + "c" + [...w].reverse().join("");
    }
    case "gleich-ab": {
      const n = int(0, Math.floor(max / 2));
      const letters = [..."a".repeat(n), ..."b".repeat(n)];
      for (let i = letters.length - 1; i > 0; i--) {
        const j = int(0, i);
        [letters[i], letters[j]] = [letters[j], letters[i]];
      }
      return letters.join("");
    }
    case "ableiten": {
      const n = int(0, Math.max(0, Math.floor((max - 1) / 3)));
      return "a".repeat(n) + "c" + "b".repeat(2 * n);
    }
    case "ausdruck": {
      const build = (budget: number): string =>
        budget >= 5 && random() < 0.55
          ? (() => {
              const left = build(Math.floor((budget - 3) / 2));
              return `(${left}+${build(budget - 3 - left.length)})`;
            })()
          : "n";
      return build(max);
    }
  }
}
