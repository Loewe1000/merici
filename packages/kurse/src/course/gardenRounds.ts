import {
  runProgram,
  type Direction,
  type Point,
  type Program,
  type Requirements,
  type Task,
  type Value,
  type WorldCase,
  type WorldBaby,
  type WorldBurrow,
  type WorldStation,
  type WorldSwitch,
  type WorldTurnip,
} from "./engine.ts";
import { sourceIds, toOwnTile } from "./courseMaps.ts";

/**
 * Welt-Generatoren des Gartenkurses.
 *
 * Jede Runde eines Levels entsteht aus dem Weltschlüssel (Seed): Weglängen,
 * Abbiegungen, Positionen von Karotten, Stationen, Brücken und Eingaben
 * wechseln wirklich, nicht nur Lage und Blickrichtung. Ein Generator liefert
 * die Welt und die Musterlösung genau dieser Welt (Task.solution der
 * instanziierten Welt); Starter, Auflagen und Beschreibung dürfen
 * mitwechseln. Alles ist deterministisch: gleicher Seed, gleiche Welt.
 */
export interface Ctx {
  seed: number;
  random: () => number;
  /** Ganze Zahl von min bis max einschließlich. */
  int(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
  chance(probability: number): boolean;
  /** Läuft mit dem Seed durch 0..n-1 und deckt so bei fortlaufenden Seeds alle Werte ab. */
  cycle(n: number, salt?: number): number;
  /** Ein Eintrag der Liste; fortlaufende Seeds durchlaufen die Liste, zufällige Seeds mischen sie. */
  sweep<T>(items: readonly T[], salt?: number): T;
}

export function makeCtx(seed: number, random: () => number): Ctx {
  const int = (min: number, max: number) =>
    min + Math.floor(random() * (max - min + 1));
  return {
    seed,
    random,
    int,
    pick: (items) => items[int(0, items.length - 1)],
    chance: (probability) => random() < probability,
    cycle: (n, salt = 0) => (((seed + salt) % n) + n) % n,
    sweep: (items, salt = 0) =>
      items[(((seed + salt) % items.length) + items.length) % items.length],
  };
}

/** Eine Runde: Welt, Musterlösung und was sonst von der Welt abhängt. */
export interface Round {
  world: string[];
  start: Point & { direction: Direction };
  goal: Point;
  carrots: Point[];
  bridges?: Point[];
  stations?: WorldStation[];
  switches?: WorldSwitch[];
  /** Nutria-Dinge der Welt (Jungtiere, Nest, Bau, Riegelrüben mit Steintor). */
  babies?: WorldBaby[];
  nest?: Point;
  burrows?: WorldBurrow[];
  turnips?: WorldTurnip[];
  /** Höhenstufen je Feld (siehe docs/HOEHEN_KONZEPT.md); ohne Angabe ist die Welt flach. */
  heights?: number[][];
  expected?: WorldCase["expected"];
  initialVariables?: Record<string, Value>;
  inputs?: Value[];
  solution: Program;
  /**
   * Die Musterlösung erntet Karotten von vorne. `nutria` und `toOwnTile` bleiben als Kennzeichen der
   * früheren Schreibweise erhalten; seit der neuen Karottenregel sind beide Schreibweisen gleich.
   */
  nutria?: boolean;
  starter?: Program;
  requirements?: Requirements;
  maxBlocks?: number;
  description?: string;
  /** Referenzlänge (Aktionen) für Bewertung/Anzeige; sonst aus der Musterlösung gemessen. */
  optimalSteps?: number;
}

export type Generator = (ctx: Ctx) => Round;

const DIRS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;
const node = (type: string): Program[number] => ({ type }) as Program[number];

/**
 * Routenschrift (ein Zeichen je Befehl der Musterlösung):
 * F vorwärts, L links, R rechts, c Karotte sammeln, b Laterne, g Beet,
 * p Abholung, d Lieferung, w Brücke bauen, x Laterne, die stehen bleibt
 * (Platzhalter ohne Aktion), . Leerzeichen/Trenner (ignoriert).
 */
export interface LayOptions {
  padding?: number;
  /** Fahne am Start statt am Ende (Rundwege). */
  flagAtStart?: boolean;
  /** Nutrotto muss kein bestimmtes Feld erreichen. */
  endAnywhere?: boolean;
  visit?: boolean;
  direction?: boolean;
  /** Eigene Musterlösung (z. B. mit Schleifen); sonst die Befehle der Route. */
  solution?: Program;
  expected?: WorldCase["expected"];
}

/** Alle Kombinationen aus mehreren Wertebereichen. */
export const range = (min: number, max: number) =>
  Array.from({ length: max - min + 1 }, (_, i) => min + i);
export function product<T extends unknown[]>(
  ...lists: { [K in keyof T]: readonly T[K][] }
): T[] {
  return lists.reduce<unknown[][]>(
    (rows, list) => rows.flatMap((row) => (list as unknown[]).map((item) => [...row, item])),
    [[]],
  ) as T[];
}

export const rep = (unit: string, n: number) => unit.repeat(Math.max(0, n));

export function lay(route: string, o: LayOptions = {}): Round {
  let x = 0,
    z = 0,
    d = 1;
  const walked: Point[] = [{ x, z }];
  const carrots: Point[] = [],
    bridges: Point[] = [];
  const stations: { at: Point; kind: WorldStation["kind"]; live: boolean }[] =
    [];
  const solution: Program = [];
  const claimed = new Set<string>();
  const ahead = (): Point => ({ x: x + DIRS[d][0], z: z + DIRS[d][1] });
  const claim = (p: Point) => {
    const key = `${p.x},${p.z}`;
    if (claimed.has(key)) throw new Error("Zwei Dinge auf einem Feld");
    claimed.add(key);
  };
  const station = (kind: WorldStation["kind"], live = true) => {
    const at = ahead();
    claim(at);
    stations.push({ at, kind, live });
    if (live) solution.push(node("interact"));
  };
  for (const token of route.replace(/[\s.]/g, "")) {
    if (token === "F") {
      const p = ahead();
      x = p.x;
      z = p.z;
      walked.push(p);
      solution.push(node("move"));
    } else if (token === "L") {
      d = (d + 3) % 4;
      solution.push(node("left"));
    } else if (token === "R") {
      d = (d + 1) % 4;
      solution.push(node("right"));
    } else if (token === "c") {
      const p = ahead();
      claim(p);
      carrots.push(p);
      solution.push(node("collect"));
    } else if (token === "w") {
      const p = ahead();
      claim(p);
      bridges.push(p);
      solution.push(node("build"));
    } else if (token === "b") station("beacon");
    else if (token === "g") station("garden");
    else if (token === "p") station("pickup");
    else if (token === "d") station("delivery");
    else if (token === "x") station("beacon", false);
    else throw new Error(`Unbekanntes Routenzeichen ${token}`);
  }
  const padding = o.padding ?? 1;
  const all = [...walked, ...carrots, ...bridges, ...stations.map((s) => s.at)];
  const minX = Math.min(...all.map((p) => p.x)),
    minZ = Math.min(...all.map((p) => p.z));
  const shift = (p: Point): Point => ({
    x: p.x - minX + padding,
    z: p.z - minZ + padding,
  });
  const width = Math.max(...all.map((p) => p.x)) - minX + padding * 2 + 1;
  const height = Math.max(...all.map((p) => p.z)) - minZ + padding * 2 + 1;
  const grid = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => "~"),
  );
  for (const p of [...walked, ...carrots, ...stations.map((s) => s.at)]) {
    const q = shift(p);
    grid[q.z][q.x] = ".";
  }
  for (const p of bridges) {
    const q = shift(p);
    grid[q.z][q.x] = "~";
  }
  const start = { ...shift({ x: 0, z: 0 }), direction: 1 as Direction };
  const end = shift({ x, z });
  // Abholungen geben so viele Pakete, wie bis zur nächsten Abholung geliefert werden.
  const stationList: WorldStation[] = stations.map((s, i) => ({
    id: `station-${i + 1}`,
    position: shift(s.at),
    kind: s.kind,
  }));
  stations.forEach((s, i) => {
    if (s.kind !== "pickup") return;
    let load = 0;
    for (let j = i + 1; j < stations.length && stations[j].kind !== "pickup"; j++)
      if (stations[j].kind === "delivery") load++;
    if (load > 1) stationList[i].quantity = load;
  });
  const live = stationList.filter((_, i) => stations[i].live);
  const deliveries = stations.some((s) => s.kind === "delivery");
  const expected: NonNullable<WorldCase["expected"]> = {
    position: o.endAnywhere ? false : end,
    collected: carrots.length ? "all" : 0,
    ...(stationList.length
      ? {
          serviced:
            live.length === stationList.length
              ? ("all" as const)
              : live.map((s) => s.id),
        }
      : {}),
    ...(bridges.length ? { built: "all" as const } : {}),
    ...(deliveries ? { cargo: 0 } : {}),
    ...(o.visit
      ? {
          visited: [
            ...new Map(
              walked.map((p) => [`${p.x},${p.z}`, shift(p)] as const),
            ).values(),
          ],
        }
      : {}),
    ...(o.direction ? { direction: 1 as Direction } : {}),
    ...o.expected,
  };
  return {
    world: grid.map((row) => row.join("")),
    start,
    goal: o.flagAtStart ? { x: start.x, z: start.z } : end,
    carrots: carrots.map(shift),
    ...(bridges.length ? { bridges: bridges.map(shift) } : {}),
    ...(stationList.length ? { stations: stationList } : {}),
    expected,
    solution: o.solution ?? solution,
  };
}

/** Zufällige Wegform: Abschnittslängen und Abbiegungen. */
export const turn = (ctx: Ctx, only?: "L" | "R") => only ?? ctx.pick(["L", "R"]);
export const opposite = (t: string) => (t === "L" ? "R" : "L");

/** Zahlwörter für Beschreibungen mit wechselnden Werten. */
const WORDS = [
  "null",
  "ein",
  "zwei",
  "drei",
  "vier",
  "fünf",
  "sechs",
  "sieben",
  "acht",
  "neun",
  "zehn",
  "elf",
  "zwölf",
];
export const word = (n: number) => WORDS[n] ?? String(n);
export const ordinal = (n: number) =>
  ["", "erste", "zweite", "dritte", "vierte", "fünfte", "sechste"][n] ??
  `${n}.`;

const copyWorld = (round: Round) => ({
  world: [...round.world],
  start: { ...round.start },
  goal: { ...round.goal },
  carrots: round.carrots.map((p) => ({ ...p })),
  bridges: round.bridges?.map((p) => ({ ...p })) ?? [],
  stations: round.stations?.map((s) => ({ ...s, position: { ...s.position } })) ?? [],
  babies: structuredClone(round.babies),
  nest: round.nest ? { ...round.nest } : undefined,
  burrows: structuredClone(round.burrows),
  turnips: structuredClone(round.turnips),
  heights: structuredClone(round.heights),
});

/**
 * Setzt die Runde in die Welt des Levels ein. Liefert false, wenn die
 * erzeugte Musterlösung die Welt nicht löst (dann bleibt die Vorlage).
 */
export function applyRound(base: Task, round: Round, id: string): boolean {
  const solution = sourceIds(round.nutria ? round.solution : toOwnTile(round.solution), `${id}:solution`);
  const merged: Task = {
    ...base,
    ...copyWorld(round),
    expected: round.expected ? structuredClone(round.expected) : base.expected,
    initialVariables: round.initialVariables
      ? structuredClone(round.initialVariables)
      : base.initialVariables,
    inputs: round.inputs ? structuredClone(round.inputs) : base.inputs,
    switches: round.switches ?? [],
    cases: undefined,
    requirements: undefined,
    maxBlocks: undefined,
    solution,
  };
  const check = runProgram(merged, solution);
  if (check.status !== "success") return false;
  Object.assign(base, copyWorld(round), {
    switches: structuredClone(round.switches ?? []),
    expected: merged.expected,
    initialVariables: merged.initialVariables,
    inputs: merged.inputs,
    solution,
    optimalSteps: round.optimalSteps ?? check.steps,
  });
  if (round.starter)
    base.starter = sourceIds(round.nutria ? round.starter : toOwnTile(round.starter), `${id}:starter`);
  if (round.description) base.description = round.description;
  if (round.maxBlocks !== undefined) base.maxBlocks = round.maxBlocks;
  if (round.requirements) {
    const requirements = { ...base.requirements, ...round.requirements };
    // Weltabhängige Grenzen gelten nur, wenn die Runde sie setzt.
    base.requirements = requirements;
  }
  return true;
}

/** Statische Vorlage (Welt und Musterlösung) aus einer Routenschrift. */
export function walkCase(
  name: string,
  route: string,
  options: LayOptions = {},
): WorldCase {
  const round = lay(route, options);
  return {
    id: "",
    name,
    world: round.world,
    start: round.start,
    goal: round.goal,
    carrots: round.carrots,
    ...(round.bridges ? { bridges: round.bridges } : {}),
    ...(round.stations ? { stations: round.stations } : {}),
    expected: round.expected,
  };
}
export const walkSolution = (route: string, options: LayOptions = {}): Program =>
  lay(route, options).solution;

/** Programm aus einer Routenschrift, ohne eine Welt zu bauen. */
export function commandsOf(route: string): Program {
  const map: Record<string, string> = {
    F: "move",
    L: "left",
    R: "right",
    c: "collect",
    w: "build",
    b: "interact",
    g: "interact",
    p: "interact",
    d: "interact",
  };
  return [...route.replace(/[\s.]/g, "")]
    .filter((token) => token !== "x")
    .map((token) => node(map[token]));
}
