import type { AutomatonDef, AutomatonKind, AutomatonRun } from "./automatTypes.ts";
import { AUTOMATON_COMMAND } from "./automatTypes.ts";
import {
  LANGUAGES,
  checkAutomaton,
  findDifference,
  minimalStates,
  parseAutomaton,
  quote,
  runWord,
  sampleMember,
  simulate,
  wordsUpTo,
  type AutomatonContext,
  type LanguageName,
} from "./automatSim.ts";
import {
  checkDerivation,
  findDerivation,
  parseGrammar,
  safeGenerates,
  show,
  type Grammar,
} from "./automatGrammar.ts";
import { gruppe, UniverseError, type Universe } from "./types.ts";

/**
 * Automatenwerkstatt: a machine with an input tape. The learner builds its
 * automaton (DEA, Mealy or deterministic pushdown automaton) in the graph editor;
 * the JSON text reaches the world as the single command runAutomaton. Program
 * tasks instead read the tape with nextSymbol/symbol/hasSymbol and decide with
 * accept/reject (DEA) or emit (Mealy).
 *
 * Goal (graph mode): all test words and random words are judged correctly, and
 * - DEA/Mealy with a reference automaton: the product automaton search finds no
 *   difference at all; feedback names the shortest counterexample,
 * - otherwise (pushdown, or `exhaustive`): all words up to a length are checked,
 * - `maxStates` limits the number of states.
 */
/**
 * Grammar tasks (document kind "grammatik" instead of an automaton):
 * - entwerfen: the learner writes rules; they must generate exactly the language
 *   of `language`/`reference` (all words up to a length, the word lists, random words),
 * - ableiten: the learner derives every word of `targets` step by step with the
 *   given grammar,
 * - erzeugt: the learner decides for every word of `words` whether the given grammar
 *   generates it (fixed words, so use exactly one round).
 */
export interface GrammarSetup {
  aufgabe: "entwerfen" | "ableiten" | "erzeugt";
  /** Start symbol (default "S"). */
  start?: string;
  /** Rules of the given grammar (ableiten, erzeugt), in the same text form learners write. */
  given?: string;
  /** entwerfen: only right-linear (regular) rules are accepted. */
  regular?: boolean;
  /** entwerfen: at most this many rules (every alternative counts). */
  maxRules?: number;
  /** ableiten: the words to derive. */
  targets?: string[];
  /** ableiten: leftmost derivations are required. */
  leftmost?: boolean;
}

export interface AutomatSetup {
  /** The machine: `name` picks the picture (z. B. „drehkreuz“), `context` is one line of story. */
  machine: { name: string; context: string };
  kind: AutomatonKind;
  /** Input symbols, single characters. */
  alphabet: string[];
  /** Mealy: possible outputs (tokens; the output word joins them with ","). */
  outputs?: string[];
  /** Keller: stack symbols besides the start symbol. */
  stackAlphabet?: string[];
  /** Keller: symbol at the bottom of the stack (default "#"). */
  startStack?: string;
  /** Deterministic test words (program mode: `words[0]` is the tape). */
  words: string[];
  /** Random words per round, drawn by `vary`; `extra` words only show but do not count. */
  random?: {
    count: number;
    maxLength: number;
    minLength?: number;
    extra?: boolean;
  };
  /** Fixed extra words: simulated and shown, but not part of the goal. */
  probe?: string[];
  /** Check all words up to this length (default for Keller: as long as it stays below ~20000 words). */
  exhaustive?: number;
  /** Reference automaton: DEA and Mealy are compared completely with it. */
  reference?: AutomatonDef;
  /** Named language as the oracle instead of (or besides) a reference automaton. */
  language?: { name: LanguageName };
  mode: "graph" | "program";
  /** Given automaton for analysis and repair tasks; it is also the starter in the editor. */
  given?: AutomatonDef;
  /** Meaning of symbols and outputs in plain words, e.g. { m: "Münze" }. */
  machineLabels?: Record<string, string>;
  /** At most this many states. */
  maxStates?: number;
  /** DEA: every state needs exactly one arrow for every symbol (no stuck runs allowed). */
  complete?: boolean;
  /** Grammar task: the document is a grammar, not an automaton. */
  grammar?: GrammarSetup;
}

export interface AutomatState {
  mode: "graph" | "program";
  kind: AutomatonKind;
  /** Graph mode: the automaton that ran last. */
  definition?: AutomatonDef;
  /** Graph mode: one run per test, random and probe word. */
  runs: AutomatonRun[];
  /** The tape (program mode: the word to judge; graph mode: the first test word for display). */
  tape: string;
  /** Program mode: position of the reading head (index of the current symbol). */
  head: number;
  /** Program mode: verdict of accept()/reject(). */
  verdict?: "accept" | "reject";
  /** Program mode: outputs given with emit(). */
  emitted: string[];
  /** Grammar task "entwerfen": the learner's grammar that ran last. */
  grammarDef?: Grammar;
  /** Grammar tasks "ableiten" and "erzeugt": what is still wrong. */
  grammarErrors?: string[];
}

/** What the editor and the view need to know about the machine of a round. */
export interface MachineInfo {
  name: string;
  context: string;
  kind: AutomatonKind;
  mode: "graph" | "program";
  alphabet: string[];
  outputs: string[];
  stackAlphabet: string[];
  startStack: string;
  labels: Record<string, string>;
  maxStates?: number;
  complete?: boolean;
  given?: AutomatonDef;
  /** Test words that count for the goal / extra probes that only show. */
  words: string[];
  probe: string[];
}

export function machineInfo(setup: AutomatSetup): MachineInfo {
  return {
    name: setup.machine.name,
    context: setup.machine.context,
    kind: setup.kind,
    mode: setup.mode,
    alphabet: [...setup.alphabet],
    outputs: [...(setup.outputs ?? [])],
    stackAlphabet: [...(setup.stackAlphabet ?? [])],
    startStack: setup.startStack ?? "#",
    labels: { ...(setup.machineLabels ?? {}) },
    ...(setup.maxStates !== undefined ? { maxStates: setup.maxStates } : {}),
    ...(setup.complete ? { complete: true } : {}),
    ...(setup.given ? { given: structuredClone(setup.given) } : {}),
    words: [...setup.words],
    probe: [...(setup.probe ?? [])],
  };
}

const context = (setup: AutomatSetup): AutomatonContext => ({
  kind: setup.kind,
  alphabet: setup.alphabet,
  outputs: setup.outputs,
  stackAlphabet: setup.stackAlphabet,
  startStack: setup.startStack,
});

/* ---------- expectations ---------- */

interface Expectation {
  accepted?: boolean;
  output?: string;
}

/** What the machine should do with a word. */
export function expectation(setup: AutomatSetup, word: string): Expectation {
  const startStack = setup.startStack ?? "#";
  if (setup.kind === "mealy")
    return setup.reference
      ? {
          output:
            simulate(setup.reference, word, { record: false }).output ?? "",
        }
      : {};
  if (setup.language) return { accepted: LANGUAGES[setup.language.name](word) };
  if (setup.reference)
    return {
      accepted:
        simulate(setup.reference, word, { record: false, startStack })
          .accepted === true,
    };
  return {};
}

const matches = (setup: AutomatSetup, run: AutomatonRun, want: Expectation) =>
  setup.kind === "mealy"
    ? !run.stuck && run.output === want.output
    : (run.accepted === true) === want.accepted;

/** Exhaustive checking length: given, or for pushdown tasks as long as the word count stays small. */
function exhaustiveLength(setup: AutomatSetup): number {
  if (setup.exhaustive !== undefined) return setup.exhaustive;
  if (setup.kind !== "keller") return 0;
  let length = 8;
  while (length > 4 && setup.alphabet.length ** length > 20000) length--;
  return length;
}

/* ---------- random words ---------- */

/** Distance (in symbols) from every state of an automaton to an accepting state. */
function distances(def: AutomatonDef): Map<string, number> {
  const dist = new Map<string, number>();
  for (const s of def.states) if (s.accepting) dist.set(s.id, 0);
  for (let changed = true; changed;) {
    changed = false;
    for (const t of def.transitions) {
      const d = dist.get(t.to);
      if (d !== undefined && d + 1 < (dist.get(t.from) ?? Infinity)) {
        dist.set(t.from, d + 1);
        changed = true;
      }
    }
  }
  return dist;
}

/** A random member of the language, found by a guided walk on the reference DEA. */
function walkMember(
  def: AutomatonDef,
  random: () => number,
  min: number,
  max: number,
): string | undefined {
  const dist = distances(def);
  for (let attempt = 0; attempt < 12; attempt++) {
    let state = def.start;
    let word = "";
    if (!dist.has(state)) return undefined;
    for (;;) {
      const here = def.states.find((s) => s.id === state)!;
      const moves = def.transitions.filter(
        (t) =>
          t.from === state &&
          word.length + 1 + (dist.get(t.to) ?? Infinity) <= max,
      );
      if (
        here.accepting &&
        word.length >= min &&
        (random() < 0.4 || !moves.length)
      )
        return word;
      if (!moves.length) break;
      const t = moves[Math.floor(random() * moves.length)];
      word += t.read;
      state = t.to;
    }
  }
  return undefined;
}

/** Random words for one round; about half are in the language (DEA, Keller). */
export function randomWords(
  setup: AutomatSetup,
  random: () => number,
  count: number,
  min: number,
  max: number,
  avoid: string[] = [],
): string[] {
  const alphabet = setup.alphabet;
  const int = (lo: number, hi: number) =>
    lo + Math.floor(random() * (hi - lo + 1));
  const uniform = () =>
    Array.from(
      { length: int(min, max) },
      () => alphabet[int(0, alphabet.length - 1)],
    ).join("");
  const member = (): string | undefined => {
    if (setup.language) return sampleMember(setup.language.name, random, max);
    if (setup.reference && setup.kind === "dea")
      return walkMember(setup.reference, random, min, max);
    return undefined;
  };
  const nearMiss = (): string => {
    const base = member() ?? uniform();
    if (!base) return uniform();
    const at = int(0, base.length - 1);
    const symbol = alphabet[int(0, alphabet.length - 1)];
    const kind = int(0, 2);
    return kind === 0
      ? base.slice(0, at) + symbol + base.slice(at + 1)
      : kind === 1
        ? base.slice(0, at) + base.slice(at + 1)
        : base.slice(0, at) + symbol + base.slice(at);
  };
  const used = new Set(avoid);
  const out: string[] = [];
  const fits = (w: string) =>
    w.length >= min - 1 && w.length <= max && !used.has(w);
  const take = (w: string | undefined, want?: boolean) => {
    if (w === undefined || !fits(w)) return false;
    if (
      want !== undefined &&
      setup.kind !== "mealy" &&
      expectation(setup, w).accepted !== want
    )
      return false;
    used.add(w);
    out.push(w);
    return true;
  };
  const positives = setup.kind === "mealy" ? 0 : Math.ceil(count / 2);
  for (let tries = 0; out.length < positives && tries < 80; tries++)
    take(member(), true);
  for (let tries = 0; out.length < count && tries < 200; tries++)
    take(
      random() < 0.5 ? nearMiss() : uniform(),
      setup.kind === "mealy" ? undefined : false,
    );
  for (let tries = 0; out.length < count && tries < 200; tries++)
    take(uniform());
  for (let i = out.length - 1; i > 0; i--) {
    const j = int(0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/* ---------- messages ---------- */

const name = (def: AutomatonDef, id: string) =>
  def.states.find((s) => s.id === id)?.name ?? id;
const atWord = (word: string) => (word ? `Bei „${word}“` : "Beim leeren Wort");

/** Feedback for one word the automaton judges wrongly. */
export function describeMismatch(
  setup: AutomatSetup,
  def: AutomatonDef,
  word: string,
): string {
  const want = expectation(setup, word);
  const o = simulate(def, word, { startStack: setup.startStack });
  const last = o.steps[o.steps.length - 1];
  const next = word[o.position];
  if (setup.kind === "mealy") {
    const got = o.output ?? "";
    if (o.stuck)
      return `${atWord(word)} fehlt ein Übergang: In „${name(def, o.state)}“ gibt es keinen für „${next}“. Bis dahin kam ${got ? `„${got}“` : "nichts"} heraus, erwartet ist „${want.output}“.`;
    return `${atWord(word)} gibt er „${got}“ aus, erwartet ist „${want.output}“.`;
  }
  const who = setup.kind === "keller" ? "Dein Kellerautomat" : "Dein Automat";
  if (o.accepted === true) {
    const rest =
      setup.kind === "keller" &&
      [...(last?.stack ?? "")].some((c) => c !== (setup.startStack ?? "#"));
    return `${who} akzeptiert ${quote(word)}, das soll er nicht.${rest ? " Er ist im Endzustand, obwohl noch Zeichen im Keller liegen." : ""}`;
  }
  let why = "";
  if (o.note) why = ` ${o.note}`;
  else if (o.stuck)
    why =
      setup.kind === "keller"
        ? ` Er bleibt in „${name(def, o.state)}“ bei „${next}“ stecken (oben im Keller liegt „${last?.stack?.[0] ?? "nichts"}“), dort passt kein Übergang.`
        : ` Er bleibt in „${name(def, o.state)}“ bei „${next}“ stecken, denn dort beginnt kein Übergang mit „${next}“.`;
  else
    why = ` Am Ende steht er in „${name(def, o.state)}“, das ist kein Endzustand.`;
  return `${who} lehnt ${quote(word)} ab, das soll er akzeptieren.${why}`;
}

/* ---------- grammar tasks ---------- */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/** Derivation forms as the steps of a run: S ⇒ aSb ⇒ ab. */
const formSteps = (forms: string[]): AutomatonRun["steps"] =>
  forms.map((form, i) => ({ state: show(form), symbol: i ? "⇒" : "" }));

const grammarStart = (spec: GrammarSetup) => spec.start ?? "S";

/** Checking length for "entwerfen": as long as the number of words stays around a thousand. */
function grammarLength(setup: AutomatSetup): number {
  if (setup.exhaustive !== undefined) return setup.exhaustive;
  let length = 10;
  const total = (n: number) => {
    let sum = 0;
    for (let i = 0; i <= n; i++) sum += setup.alphabet.length ** i;
    return sum;
  };
  while (length > 4 && total(length) > 1300) length--;
  return length;
}

/** The given grammar of a task (authoring error if it does not parse). */
function givenGrammar(setup: AutomatSetup): Grammar {
  const spec = setup.grammar!;
  const parsed = parseGrammar(spec.given, {
    alphabet: setup.alphabet,
    start: grammarStart(spec),
  });
  if (!parsed.grammar)
    throw new UniverseError(
      `Die vorgegebene Grammatik ist fehlerhaft: ${parsed.errors[0]}`,
      "grammatik",
    );
  return parsed.grammar;
}

function runGrammar(
  state: AutomatState,
  setup: AutomatSetup,
  text: unknown,
): string {
  const spec = setup.grammar!;
  let doc: unknown;
  try {
    doc = typeof text === "string" ? JSON.parse(text) : undefined;
  } catch {
    doc = undefined;
  }
  if (!isRecord(doc) || doc.kind !== "grammatik")
    throw new UniverseError(
      "Hier schreibst du keinen Automaten, sondern eine Grammatik. Der Editor zeigt dir das passende Formular.",
      "grammatik",
    );
  state.grammarDef = undefined;
  state.grammarErrors = undefined;
  const probe = (setup.probe ?? []).map((w) => ({ word: w, extra: true }));
  const rows = [
    ...setup.words.map((word) => ({ word, extra: false })),
    ...probe,
  ];

  if (spec.aufgabe === "entwerfen") {
    const parsed = parseGrammar(doc.regeln, {
      alphabet: setup.alphabet,
      start: grammarStart(spec),
      ...(spec.regular ? { regular: true } : {}),
      ...(spec.maxRules !== undefined ? { maxRules: spec.maxRules } : {}),
    });
    if (!parsed.grammar) throw new UniverseError(parsed.errors[0], "grammatik");
    const grammar = parsed.grammar;
    state.grammarDef = grammar;
    state.runs = rows.map(({ word, extra }) => {
      const want = expectation(setup, word).accepted === true;
      const got = safeGenerates(grammar, word);
      const derivation = got ? findDerivation(grammar, word) : undefined;
      const run: AutomatonRun = {
        word,
        steps: formSteps(derivation ?? [grammar.start]),
        accepted: got,
        expectedAccepted: want,
        ok: got === want,
      };
      if (extra) run.extra = true;
      return run;
    });
  } else if (spec.aufgabe === "erzeugt") {
    const grammar = givenGrammar(setup);
    const verdicts = isRecord(doc.urteile) ? doc.urteile : {};
    const open = setup.words.filter((w) => typeof verdicts[w] !== "boolean");
    if (open.length)
      throw new UniverseError(
        `Du hast noch nicht über alle Wörter entschieden (${open.length === 1 ? "es fehlt" : `es fehlen ${open.length}`}: ${open
          .slice(0, 3)
          .map((w) => quote(w))
          .join(
            ", ",
          )}${open.length > 3 ? ", …" : ""}). Markiere bei jedem Wort „erzeugt“ oder „nicht erzeugt“.`,
        "grammatik",
      );
    const wrong: string[] = [];
    state.runs = setup.words.map((word) => {
      const got = verdicts[word] === true;
      const want = safeGenerates(grammar, word);
      if (got !== want) wrong.push(word);
      return { word, steps: formSteps([grammar.start]), accepted: got };
    });
    state.grammarErrors = wrongVerdicts(setup, grammar, wrong, verdicts);
  } else {
    const grammar = givenGrammar(setup);
    const derivations = isRecord(doc.ableitungen) ? doc.ableitungen : {};
    const targets = spec.targets ?? setup.words;
    const errors: string[] = [];
    state.runs = targets.map((word) => {
      const check = checkDerivation(grammar, derivations[word], word, {
        ...(spec.leftmost ? { leftmost: true } : {}),
      });
      if (!check.ok && check.message)
        errors.push(`Ableitung von ${quote(word)}: ${check.message}`);
      return {
        word,
        steps: formSteps(check.forms.length ? check.forms : [grammar.start]),
        accepted: check.ok,
        expectedAccepted: true,
        ok: check.ok,
        ...(!check.ok && check.message ? { note: check.message } : {}),
      };
    });
    state.grammarErrors = errors.length
      ? [
          errors[0],
          ...(errors.length > 1
            ? [
                `${errors.length} von ${targets.length} Ableitungen stimmen noch nicht.`,
              ]
            : []),
        ]
      : [];
  }
  const counted = state.runs.filter((r) => !r.extra);
  if (spec.aufgabe === "erzeugt") return `${counted.length} Urteile abgegeben.`;
  return `${counted.filter((r) => r.ok).length} von ${counted.length} Wörtern richtig.`;
}

/** Feedback for "erzeugt": the number of wrong verdicts and one example, not the whole answer. */
function wrongVerdicts(
  setup: AutomatSetup,
  grammar: Grammar,
  wrong: string[],
  verdicts: Record<string, unknown>,
): string[] {
  if (!wrong.length) return [];
  const first = [...wrong].sort((a, b) => a.length - b.length)[0];
  const said = verdicts[first] === true;
  return [
    said
      ? `Du hast ${quote(first)} als erzeugt markiert, die Grammatik erzeugt es aber nicht. Versuche, es von ${grammar.start} aus abzuleiten: Wo bleibst du stecken?`
      : `Du hast ${quote(first)} als nicht erzeugt markiert, die Grammatik erzeugt es aber. Versuche, es von ${grammar.start} aus abzuleiten.`,
    ...(wrong.length > 1
      ? [
          `${wrong.length} von ${setup.words.length} Urteilen stimmen noch nicht.`,
        ]
      : []),
  ];
}

function grammarGoal(state: AutomatState, setup: AutomatSetup): string[] {
  const spec = setup.grammar!;
  if (!state.runs.length)
    return [
      "Die Grammatik wurde noch nicht geprüft. Schreibe sie im Editor und lasse sie laufen.",
    ];
  if (spec.aufgabe !== "entwerfen") return state.grammarErrors ?? [];
  const grammar = state.grammarDef;
  if (!grammar) return ["Die Grammatik wurde noch nicht geprüft."];
  const counted = state.runs.filter((r) => !r.extra);
  const failing = counted.filter((r) => !r.ok).map((r) => r.word);
  let shortest: string | undefined;
  const consider = (word: string) => {
    if (shortest === undefined || word.length < shortest.length)
      shortest = word;
  };
  for (const word of wordsUpTo(setup.alphabet, grammarLength(setup))) {
    if (shortest !== undefined && word.length >= shortest.length) break;
    if (
      safeGenerates(grammar, word) !==
      (expectation(setup, word).accepted === true)
    ) {
      consider(word);
      break;
    }
  }
  for (const word of failing) consider(word);
  if (shortest === undefined) return [];
  const word: string = shortest;
  const errors: string[] = [];
  if (expectation(setup, word).accepted === true)
    errors.push(
      `Deine Grammatik erzeugt ${quote(word)} nicht, das Wort gehört aber zur Sprache. Versuche, es von ${grammar.start} aus abzuleiten: An welcher Stelle fehlt dir eine Regel?`,
    );
  else {
    const path = findDerivation(grammar, word);
    errors.push(
      `Deine Grammatik erzeugt ${quote(word)}, das Wort gehört aber nicht zur Sprache.${
        path ? ` So entsteht es: ${path.map(show).join(" ⇒ ")}.` : ""
      } Welche Regel erlaubt das, obwohl sie es nicht dürfte?`,
    );
  }
  if (failing.length > 1 || (failing.length === 1 && failing[0] !== word))
    errors.push(
      `${failing.length} von ${counted.length} Testwörtern stimmen noch nicht.`,
    );
  return errors;
}

/* ---------- the world ---------- */

const symbolOf = (state: AutomatState) =>
  state.head < state.tape.length ? state.tape[state.head] : "";

export const automat: Universe<AutomatState, AutomatSetup> = {
  id: "automat",
  title: "Automatenwerkstatt",
  tagline:
    "Baue Automaten für Drehkreuz, Codeschloss, Ampel und Getränkeautomat: vom Zustandsgraphen bis zum Programm.",
  colour: "#c06a2b",
  gruppen: [
    gruppe("Lesen", "motion", "runAutomaton", "nextSymbol"),
    gruppe("Antworten", "action", "accept", "reject", "emit"),
  ],
  commands: [
    {
      name: AUTOMATON_COMMAND,
      block: "Automaten starten %1",
      params: [{ label: "Automat (JSON)", type: "string", default: "" }],
      tooltip: "Lässt den im Editor gebauten Automaten alle Testwörter lesen.",
    },
    {
      name: "nextSymbol",
      block: "Band ein Zeichen weiter",
      tooltip:
        "Schiebt das Eingabeband um ein Zeichen weiter. Danach liegt das nächste Zeichen unter dem Lesekopf.",
    },
    {
      name: "accept",
      block: "Wort akzeptieren",
      tooltip:
        "Der Automat meldet: Das Wort gehört dazu. Das Urteil gilt nur einmal.",
    },
    {
      name: "reject",
      block: "Wort ablehnen",
      tooltip:
        "Der Automat meldet: Das Wort gehört nicht dazu. Das Urteil gilt nur einmal.",
    },
    {
      name: "emit",
      block: "Ausgabe %1",
      params: [{ label: "Ausgabe", type: "string", default: "-" }],
      tooltip:
        "Gibt ein Zeichen oder Wort aus (Mealy-Automat). Alle Ausgaben ergeben die Ausgabefolge.",
    },
  ],
  queries: [
    {
      name: "symbol",
      block: "Zeichen unter dem Lesekopf",
      returns: "string",
      tooltip:
        "Das aktuelle Zeichen des Eingabebands, am Ende des Bands der leere Text.",
    },
    {
      name: "hasSymbol",
      block: "Band hat noch ein Zeichen",
      returns: "boolean",
      tooltip: "Wahr, solange unter dem Lesekopf noch ein Zeichen liegt.",
    },
  ],
  create: (setup) => ({
    mode: setup.mode,
    kind: setup.kind,
    runs: [],
    tape: setup.words[0] ?? "",
    head: 0,
    emitted: [],
  }),
  run(state, command, args, setup) {
    if (command === AUTOMATON_COMMAND) {
      if (setup.mode === "program")
        throw new UniverseError(
          "In dieser Aufgabe baust du keinen Graphen, sondern schreibst ein Programm für den Automaten.",
          "mode",
        );
      if (setup.grammar) return runGrammar(state, setup, args[0]);
      if (
        typeof args[0] === "string" &&
        /"kind"\s*:\s*"grammatik"/.test(args[0])
      )
        throw new UniverseError(
          "Hier baust du einen Automaten, keine Grammatik. Der Editor zeigt dir das passende Formular.",
          "automaton",
        );
      const def = (() => {
        try {
          return parseAutomaton(args[0]);
        } catch (error) {
          throw new UniverseError((error as Error).message, "automaton");
        }
      })();
      const problems = checkAutomaton(def, context(setup));
      if (problems.length)
        throw new UniverseError(
          problems[0] +
            (problems.length > 1
              ? ` (Außerdem: ${problems.length === 2 ? "1 weiterer Hinweis" : `${problems.length - 1} weitere Hinweise`}.)`
              : ""),
          "automaton",
        );
      state.definition = def;
      const startStack = setup.startStack ?? "#";
      const row = (word: string, extra: boolean): AutomatonRun => {
        const want = expectation(setup, word);
        const run: AutomatonRun = {
          ...runWord(def, word, startStack),
          ...(want.accepted !== undefined
            ? { expectedAccepted: want.accepted }
            : {}),
          ...(want.output !== undefined ? { expectedOutput: want.output } : {}),
        };
        run.ok = matches(setup, run, want);
        if (extra) run.extra = true;
        return run;
      };
      state.runs = [
        ...setup.words.map((w) => row(w, false)),
        ...(setup.probe ?? []).map((w) => row(w, true)),
      ];
      const counted = state.runs.filter((r) => !r.extra);
      return `${counted.filter((r) => r.ok).length} von ${counted.length} Wörtern richtig.`;
    }
    if (setup.mode !== "program")
      throw new UniverseError(
        "Diesen Befehl gibt es nur beim Automaten als Programm. Hier baust du den Automaten im Editor.",
        "mode",
      );
    if (command === "nextSymbol") {
      if (state.head >= state.tape.length)
        throw new UniverseError(
          "Das Band ist zu Ende, es gibt kein nächstes Zeichen. Frage vorher ab, ob noch ein Zeichen kommt.",
          "tape_end",
        );
      state.head++;
      return state.head < state.tape.length
        ? `Der Lesekopf steht auf „${state.tape[state.head]}“.`
        : "Das Band ist zu Ende.";
    }
    if (command === "accept" || command === "reject") {
      if (setup.kind === "mealy")
        throw new UniverseError(
          "Dieser Automat urteilt nicht, er gibt Zeichen aus. Nutze „Ausgabe“.",
          "kind",
        );
      if (!state.verdict && state.head < state.tape.length)
        throw new UniverseError(
          "Urteile erst nach dem letzten Zeichen.",
          "verdict",
        );
      if (state.verdict)
        throw new UniverseError(
          `Das Urteil steht schon fest: Das Wort wurde ${state.verdict === "accept" ? "akzeptiert" : "abgelehnt"}. Urteile erst nach dem letzten Zeichen, genau einmal.`,
          "verdict",
        );
      state.verdict = command;
      return command === "accept"
        ? "Das Wort wird akzeptiert."
        : "Das Wort wird abgelehnt.";
    }
    if (command === "emit") {
      if (setup.kind !== "mealy")
        throw new UniverseError(
          "Dieser Automat gibt nichts aus, er urteilt mit „Wort akzeptieren“ oder „Wort ablehnen“.",
          "kind",
        );
      const text = args[0];
      if (
        typeof text !== "string" ||
        (setup.outputs && !setup.outputs.includes(text))
      )
        throw new UniverseError(
          `„${String(text)}“ ist keine Ausgabe dieser Maschine. Erlaubt sind ${(setup.outputs ?? []).map((o) => `„${o}“`).join(", ")}.`,
          "output",
        );
      state.emitted.push(text);
      return `Ausgabe: ${text}`;
    }
    throw new UniverseError("Diesen Automatenbefehl gibt es nicht.");
  },
  ask(state, query, _args, setup) {
    if (setup.mode !== "program")
      throw new UniverseError(
        "Das Eingabeband liest hier der Automat selbst. Baue ihn im Editor.",
        "mode",
      );
    if (query === "symbol") return symbolOf(state);
    if (query === "hasSymbol") return state.head < state.tape.length;
    throw new UniverseError("Diesen Automatensensor gibt es nicht.");
  },
  goal(state, setup) {
    if (setup.mode === "program") return programGoal(state, setup);
    if (setup.grammar) return grammarGoal(state, setup);
    const def = state.definition;
    if (!def)
      return [
        "Der Automat wurde noch nicht gestartet. Baue ihn im Editor und lasse ihn laufen.",
      ];
    const errors: string[] = [];
    if (setup.maxStates !== undefined && def.states.length > setup.maxStates)
      errors.push(
        setup.kind === "keller"
          ? `Dein Automat hat ${def.states.length} Zustände, erlaubt sind höchstens ${setup.maxStates}. Ein Kellerautomat braucht keinen Zustand je Zählerstand: Das Zählen übernimmt der Keller, die Zustände unterscheiden nur die Phasen.`
          : `Dein Automat hat ${def.states.length} Zustände, erlaubt sind höchstens ${setup.maxStates}. Prüfe, welche Zustände sich gleich verhalten, und fasse sie zusammen. Zustände, die nie erreicht werden, kannst du löschen.`,
      );
    if (setup.complete && setup.kind === "dea") {
      for (const s of def.states) {
        const missing = setup.alphabet.filter(
          (symbol) =>
            !def.transitions.some((t) => t.from === s.id && t.read === symbol),
        );
        if (missing.length) {
          errors.push(
            `Dein Automat ist nicht vollständig: In „${s.name}“ fehlt ein Pfeil für ${missing.map((m) => `„${m}“`).join(" und ")}. Jeder Zustand braucht für jedes Zeichen genau einen Pfeil.`,
          );
          break;
        }
      }
    }
    const counted = state.runs.filter((r) => !r.extra);
    const failing = counted.filter((r) => !r.ok).map((r) => r.word);
    // Shortest counterexample from all sources.
    let shortest: string | undefined;
    const consider = (word: string | undefined) => {
      if (word === undefined) return;
      if (shortest === undefined || word.length < shortest.length)
        shortest = word;
    };
    if (setup.reference && setup.kind !== "keller")
      consider(findDifference(def, setup.reference, setup.alphabet));
    const length = exhaustiveLength(setup);
    if (length > 0 && shortest !== "") {
      for (const word of wordsUpTo(setup.alphabet, length)) {
        if (shortest !== undefined && word.length >= shortest.length) break;
        const run = runWordFast(setup, def, word);
        if (!matches(setup, run, expectation(setup, word))) {
          consider(word);
          break;
        }
      }
    }
    for (const word of failing) consider(word);
    if (shortest !== undefined) {
      errors.push(describeMismatch(setup, def, shortest));
      if (
        failing.length > 1 ||
        (failing.length === 1 && failing[0] !== shortest)
      )
        errors.push(
          `${failing.length} von ${counted.length} Testwörtern stimmen noch nicht.`,
        );
    }
    return errors;
  },
  vary(setup, random) {
    if (!setup.random) return setup;
    const {
      count,
      maxLength,
      minLength = setup.mode === "program" ? 0 : 1,
      extra,
    } = setup.random;
    const { random: _drawn, ...rest } = setup;
    if (setup.mode === "program") {
      const [word] = randomWords(
        setup,
        random,
        Math.max(count, 1),
        minLength,
        maxLength,
      );
      return { ...rest, words: [word ?? setup.words[0] ?? ""] };
    }
    const drawn = randomWords(setup, random, count, minLength, maxLength, [
      ...setup.words,
      ...(setup.probe ?? []),
    ]);
    return extra
      ? { ...rest, probe: [...(setup.probe ?? []), ...drawn] }
      : { ...rest, words: [...setup.words, ...drawn] };
  },
  stats(state, setup) {
    if (setup.mode === "program") {
      return [
        { label: "Band", value: state.tape ? `„${state.tape}“` : "leer" },
        { label: "Gelesen", value: `${state.head} von ${state.tape.length}` },
        {
          label: setup.kind === "mealy" ? "Ausgabe" : "Urteil",
          value:
            setup.kind === "mealy"
              ? state.emitted.join(",") || "–"
              : state.verdict === "accept"
                ? "akzeptiert"
                : state.verdict === "reject"
                  ? "abgelehnt"
                  : "offen",
        },
      ];
    }
    const counted = state.runs.filter((r) => !r.extra);
    if (setup.grammar)
      return [
        {
          label: "Regeln",
          value: String(state.grammarDef?.rules.length ?? "–"),
        },
        {
          label: setup.grammar.aufgabe === "erzeugt" ? "Urteile" : "Richtig",
          value: state.runs.length
            ? setup.grammar.aufgabe === "erzeugt"
              ? `${counted.length} abgegeben`
              : `${counted.filter((r) => r.ok).length} von ${counted.length} Wörtern`
            : "–",
        },
      ];
    return [
      {
        label: "Zustände",
        value: String(state.definition?.states.length ?? "–"),
      },
      {
        label: "Übergänge",
        value: String(state.definition?.transitions.length ?? "–"),
      },
      {
        label: "Richtig",
        value: state.definition
          ? `${counted.filter((r) => r.ok).length} von ${counted.length} Wörtern`
          : "–",
      },
    ];
  },
};

function runWordFast(
  setup: AutomatSetup,
  def: AutomatonDef,
  word: string,
): AutomatonRun {
  const o = simulate(def, word, {
    record: false,
    startStack: setup.startStack,
  });
  return {
    word,
    steps: [],
    ...(o.accepted !== undefined ? { accepted: o.accepted } : {}),
    ...(def.kind === "mealy" ? { output: o.output } : {}),
    ...(o.stuck ? { stuck: true } : {}),
  };
}

function programGoal(state: AutomatState, setup: AutomatSetup): string[] {
  const tape = state.tape;
  const errors: string[] = [];
  const want = expectation(setup, tape);
  if (setup.kind === "mealy") {
    if (!state.emitted.length && tape)
      return [
        "Dein Programm hat noch nichts ausgegeben. Gib zu jedem Zeichen die passende Ausgabe aus.",
      ];
  } else if (!state.verdict)
    return [
      "Dein Programm hat noch kein Urteil gefällt. Lies das Band und rufe am Ende „Wort akzeptieren“ oder „Wort ablehnen“ auf.",
    ];
  if (state.head < tape.length)
    errors.push(
      `Das Band wurde nicht ganz gelesen: Der Lesekopf steht bei ${state.head} von ${tape.length} Zeichen. Ein Automat liest jedes Zeichen, bevor er urteilt.`,
    );
  if (setup.kind === "mealy") {
    const got = state.emitted.join(",");
    if (got !== want.output)
      errors.push(
        `Zum Band ${quote(tape)} hat dein Programm „${got}“ ausgegeben, erwartet ist „${want.output}“.`,
      );
  } else if ((state.verdict === "accept") !== want.accepted)
    errors.push(
      want.accepted
        ? `Das Band ${quote(tape)} soll akzeptiert werden, dein Programm hat es abgelehnt.`
        : `Das Band ${quote(tape)} soll abgelehnt werden, dein Programm hat es akzeptiert.`,
    );
  return errors;
}

/** Smallest number of states of an automaton equivalent to `def` (see minimalStates). */
export const minimalSize = (def: AutomatonDef, setup: AutomatSetup): number =>
  minimalStates(def, setup.alphabet);
