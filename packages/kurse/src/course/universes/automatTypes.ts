/**
 * Contract of the Automatenwerkstatt. A learner builds an automaton in the
 * graph/table editor; its JSON text is the "source" of the editor language
 * "automaton" and reaches the world as the single command runAutomaton(json).
 * Program tasks instead use the world's tape commands in Blockly/Python/JS.
 *
 * Grammar tasks (setup.grammar) use the same command with another document:
 * `{ "kind": "grammatik", "states": [], … }` plus `regeln` (design), `ableitungen`
 * (derive) or `urteile` (judge words). `states: []` keeps it valid for the language
 * "automaton"; see automatGrammar.ts and GrammarEditor.tsx.
 */
export type AutomatonKind = "dea" | "mealy" | "keller";

export interface AutomatonState {
  id: string;
  /** Label shown in the graph, e.g. „z0“ or „offen“. */
  name: string;
  /** Position in the editor canvas (0…1000 × 0…600). */
  x: number;
  y: number;
  /** DEA/Keller: accepting state. */
  accepting?: boolean;
}

export interface AutomatonTransition {
  from: string;
  to: string;
  /** Input symbol; Keller may use "" for a move without reading (ε). */
  read: string;
  /** Mealy: output of this transition. */
  output?: string;
  /** Keller: symbol that must be on top and is removed ("" = nothing removed). */
  pop?: string;
  /** Keller: symbols pushed, leftmost ends on top ("" = nothing). */
  push?: string;
}

export interface AutomatonDef {
  kind: AutomatonKind;
  states: AutomatonState[];
  start: string;
  transitions: AutomatonTransition[];
}

/** One simulated word: the editor/view replays it step by step. */
export interface AutomatonRun {
  word: string;
  steps: {
    state: string;
    /** Symbol read in this step ("" for the initial configuration or ε). */
    symbol: string;
    output?: string;
    stack?: string;
  }[];
  /** DEA/Keller: accepted; undefined when the machine got stuck (no transition). */
  accepted?: boolean;
  /** Mealy: produced output. */
  output?: string;
  /** Expected verdict/output from the task. */
  expectedAccepted?: boolean;
  expectedOutput?: string;
  stuck?: boolean;
  /** The run matches the expectation (set by the world). */
  ok?: boolean;
  /** Extra probe that does not count for the goal (e.g. words beyond the task's limit). */
  extra?: boolean;
  /** Keller: why the run was aborted (endless ε loop, stack overflow). */
  note?: string;
}

export const AUTOMATON_COMMAND = "runAutomaton";
