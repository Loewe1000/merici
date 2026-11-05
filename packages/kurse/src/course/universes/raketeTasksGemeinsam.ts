import type { Task } from "../engine.ts";
import {
  rakete,
  routeLanes,
  seeded,
  type RaketeRandom,
  type RaketeSetup,
} from "./rakete.ts";

export const setups = (...items: RaketeSetup[]) => items;
export const flight = ["fly", "steerLeft", "steerRight"];

/** Feste Zufallsrunde aus einem Seed (die Lernrunden erzeugt `vary` später neu). */
export const round = (
  random: RaketeRandom,
  seed: number,
  base: Partial<RaketeSetup> = {},
): RaketeSetup =>
  rakete.vary!(
    { field: [], lane: 0, ...base, random },
    seeded(seed),
  ) as RaketeSetup;

/** Feste Welt aus einer Zufallsrunde: Das Feld bleibt, die Zufallsvorgabe fällt weg. */
export const frozen = (setup: RaketeSetup): RaketeSetup => {
  const { random: _random, ...fixed } = setup;
  return fixed;
};

/**
 * Festes Feld mit `rows` Reihen Strecke (plus Stationsreihe). Asteroiden als [Reihe ab Start, Spur];
 * die Reihe zählt von der Startreihe 0 aus nach oben.
 */
export function fixedField(
  width: number,
  rows: number,
  blocks: [number, number][] = [],
): string[] {
  const grid = Array.from({ length: rows + 1 }, () =>
    Array<string>(width).fill("."),
  );
  for (const [row, lane] of blocks) grid[rows - row][lane] = "#";
  return grid.map((line) => line.join(""));
}

/** Weltziel: Die Spur der Station darf nur einmal abgefragt werden (Merken statt Wiederholen). */
export const stationOnce: Partial<RaketeSetup> = {
  maxQueries: { stationLane: 1 },
};

export interface TrailOptions {
  width: number;
  start: number;
  /** Kurs aus F (geradeaus), L (links), R (rechts); eine Angabe je Reihe. */
  route: string;
  /** Asteroiden fest im Feld: [Reihe ab Start, Spur]. */
  blocks?: [number, number][];
  /** Reihen (ab Start), in denen auf dem Kurs ein Stern liegt; "all" = in jeder Reihe. */
  stars?: number[] | "all";
  /** Dichte der Zufallsasteroiden abseits des Kurses. */
  density?: number;
  seed: number;
}

/**
 * Feste Runde mit festem Kurs: Der Kurs ist frei, die Station liegt in seiner letzten Spur, und
 * abseits davon liegen Asteroiden (einmal aus dem Seed gewürfelt, danach fest). Die Sterne
 * (falls vorhanden) müssen alle eingesammelt werden.
 */
export function trail(options: TrailOptions): RaketeSetup {
  const { width, start, route, seed } = options;
  const lanes = routeLanes(start, route);
  const grid = lanes.map(() => Array<string>(width).fill("."));
  for (const [row, lane] of options.blocks ?? []) grid[row][lane] = "#";
  const starRows =
    options.stars === "all"
      ? lanes.map((_, row) => row).filter((row) => row > 0)
      : (options.stars ?? []);
  for (const row of starRows) grid[row][lanes[row]] = "*";
  const field = [...grid].reverse().map((line) => line.join(""));
  return frozen(
    round({ kind: "decoys", route, density: options.density ?? 0.22 }, seed, {
      field,
      lane: start,
      station: lanes[lanes.length - 1],
      ...(starRows.length ? { stars: "all" as const } : {}),
    }),
  );
}

/** Die Operation aus „Wo steht der Buchstabe im Alphabet?“, in späteren Aufgaben schon vorgegeben. */
export const stelleOperation =
  "def stelle(buchstabe):\n    for i in range(26):\n        if text_part(alphabet(), i, i + 1) == buchstabe:\n            return i\n";

/** Grundbausteine des Funkraums: Eingabe, Ausgabe, Textzugriff, Variablen und Rechnen. */
export const textTools = ["read", "write", "length", "textPart", "set", "math"];

/**
 * Markiert die Level als variable Welt (unbekannte Welt ist das Lernziel); `fixed` nennt die
 * Level, die trotzdem eine feste Welt behalten.
 */
export function variable(tasks: Task[], fixed: string[] = []): Task[] {
  return tasks.map((task) =>
    fixed.includes(task.id) ? task : { ...task, variableWorld: true },
  );
}

/** Erhöht die Version der Aufgaben mit geänderter Aufgabe. */
export function revise(
  tasks: Task[],
  changes: Record<string, { version: number }>,
): Task[] {
  return tasks.map((task) => {
    const change = changes[task.id];
    return change ? { ...task, version: change.version } : task;
  });
}

/**
 * Fester Randfall zur Prüfung: Er wird bewertet wie jede andere Runde, erscheint aber nie als
 * sichtbare Welt. Dazu trägt er die Zufallsvorgabe der Aufgabe, die ihn bei `vary` ersetzt.
 */
export const edgeCase = (
  setup: RaketeSetup,
  random: RaketeRandom,
): RaketeSetup => ({ ...setup, random });
