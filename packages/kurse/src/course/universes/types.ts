/**
 * A universe is a self-contained world with its own commands, sensors, state,
 * goals and view. All universes share Nutrotto's teaching language (Blockly,
 * Python, JavaScript) and the deterministic interpreter in `engine.ts`; they
 * only contribute world-specific `do` instructions and `query` expressions.
 */
import type { Value } from "../engine.ts";
import { blockColors } from "../theme.ts";

export type UniverseId =
  | "garten"
  | "lager"
  | "rakete"
  | "turtle"
  | "pixel"
  | "musik"
  | "kodier"
  | "werkstatt"
  | "archiv"
  | "automat"
  | "haus"
  | "kueche"
  | "netz"
  | "ki"
  | "treibgut"
  | "burg";

export interface UniverseParam {
  /** Short German label shown in tooltips. */
  label: string;
  type: "number" | "string";
  /** Fixed choices become a dropdown field in Blockly: [label, value]. */
  options?: [string, string][];
  /** Feld des Aufgaben-Aufbaus, dessen Schlüssel im Blockeditor zur Auswahl stehen (Namen nicht tippen müssen). */
  namenAus?: string;
  /** Default shadow value for Blockly. */
  default: number | string;
}

export interface UniverseCommandSpec {
  /** Canonical camelCase name used in JavaScript; Python uses snake_case. */
  name: string;
  /** Blockly message with %1 … placeholders for the parameters. */
  block: string;
  params?: UniverseParam[];
  tooltip: string;
}

export interface UniverseQuerySpec extends UniverseCommandSpec {
  returns: "number" | "boolean" | "string" | "list";
}

export class UniverseError extends Error {
  readonly code: string;
  constructor(message: string, code = "universe") {
    super(message);
    this.name = "UniverseError";
    this.code = code;
  }
}

/** Language-level results a world goal may inspect (e.g. computed outputs). */
export interface UniverseRun {
  output: Value[];
  variables: Record<string, Value>;
  /** Listen, die in eigenen Funktionen entstanden sind. */
  localLists?: Value[];
  steps: number;
}

export interface UniverseStat {
  label: string;
  value: string;
}

/** Kategorie einer Welt: ein Verb und die Befehle dazu. Gleicher Name heißt in jeder Welt gleiche Farbe. */
export interface Gruppe { name: string; colour: string; befehle: readonly string[] }
export const gruppe = (name: string, farbe: "motion" | "action" | "extra" | "wait", ...befehle: string[]): Gruppe => ({ name, colour: blockColors[farbe], befehle });
/** Alle Kategorien einer Welt, am Ende „Schauen“ mit allen übrigen Fragen */
export function gruppenVon(u: Pick<Universe, "gruppen" | "queries">): Gruppe[] {
  const rest = u.queries.map((q) => q.name).filter((name) => !u.gruppen.some((g) => g.befehle.includes(name)));
  return [...u.gruppen, { name: "Schauen", colour: blockColors.sensor, befehle: rest }];
}

export interface Universe<S = any, Setup = any> {
  id: UniverseId;
  /** Display name, e.g. „Greifarm-Lager“. */
  title: string;
  /** One sentence for the world picker. */
  tagline: string;
  /** Colour of the world, e.g. on its card. Blocks take the colour of their group. */
  colour: string;
  /** Kategorien im Blockvorrat nach Tätigkeit, in dieser Reihenfolge; Fragen ohne Eintrag stehen unter „Schauen“ (`gruppenVon`). */
  gruppen: readonly Gruppe[];
  commands: UniverseCommandSpec[];
  queries: UniverseQuerySpec[];
  /** Initial JSON state for one run. */
  create(setup: Setup): S;
  /** Execute one command, mutate `state`, return a short status message. */
  run(state: S, name: string, args: Value[], setup: Setup): string;
  /** Evaluate one sensor without changing `state`. */
  ask(state: S, name: string, args: Value[], setup: Setup): Value;
  /** Remaining goal violations after the program ended. */
  goal(state: S, setup: Setup, run: UniverseRun): string[];
  /**
   * Reproducible random round derived from the authored setup. A setup field
   * `inputs` (list) becomes the round's read() inputs, also for authored cases.
   */
  vary?(setup: Setup, random: () => number): Setup;
  /** Wie viel die bisherigen Befehle zur Welt beigetragen haben (z. B. Zahl der Töne); für `errorAt`. */
  progress?(state: S): number;
  /** Nach dem Lauf: Index (in `progress`-Einheiten) des ersten falschen Beitrags; der Befehl dazu wird im Editor markiert. */
  errorAt?(state: S, setup: Setup): number | undefined;
  /** Small numbers shown above the world. */
  stats?(state: S, setup: Setup): UniverseStat[];
  /**
   * Pause (ms bei Tempo 1×) zwischen zwei Befehlen des Laufs; ohne diese Funktion gelten 250 ms.
   * Welten mit eigenem Zeitplan (Musik) geben den Takt in der Ansicht vor und brauchen hier nur einen kurzen Schritt.
   */
  stepMs?(): number;
  /**
   * Welten mit eigenem Zeitplan (Musik): Zeitpunkt (performance.now, ms), zu dem der Befehl des Schritts `steps` zu sehen oder zu hören sein soll.
   * Block, Zeile und Rolle leuchten dann erst zu diesem Zeitpunkt, nicht schon, wenn der Lauf den Befehl ausführt. `undefined`: sofort.
   */
  anzeigeZeit?(steps: number): number | undefined;
  /** Zeitpunkt (performance.now, ms), zu dem die letzte Wiedergabe verklungen ist; Erfolg oder Fehler erscheinen erst dann. */
  endeZeit?(): number | undefined;
}

export const pythonName = (name: string): string =>
  name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
