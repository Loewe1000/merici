import type {
  Direction,
  GoalSpec,
  Point,
  Program,
  Value,
  WorldCase,
} from "./engine.ts";

const directions = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;
export const move = (): Program[number] => ({ type: "move" });
export const left = (): Program[number] => ({ type: "left" });
export const right = (): Program[number] => ({ type: "right" });
export const collect = (): Program[number] => ({ type: "collect" });
export const build = (): Program[number] => ({ type: "build" });
export const interact = (): Program[number] => ({ type: "interact" });
export const repeat = (count: number, body: Program): Program[number] => ({
  type: "repeat",
  count,
  body,
});
export const moves = (n: number): Program => Array.from({ length: n }, move);
export const harvest = (n: number): Program =>
  Array.from({ length: n }, () => [collect(), move()]).flat();

/** Geometry is built from a concrete physical route, never from the learner interpreter. */
export function routeCase(
  name: string,
  route: Program,
  options: {
    direction?: Direction;
    padding?: number;
    inputs?: Value[];
    initialVariables?: Record<string, Value>;
    expected?: GoalSpec;
    visit?: boolean;
    flagAtStart?: boolean;
  } = {},
): WorldCase {
  let x = 0,
    z = 0,
    direction = options.direction ?? 1;
  const visited: Point[] = [{ x, z }],
    carrots: Point[] = [];
  function walk(program: Program): void {
    for (const node of program) {
      if (node.type === "repeat" && typeof node.count === "number") {
        for (let i = 0; i < node.count; i++) walk(node.body);
      } else if (node.type === "move") {
        const vector = directions[direction];
        x += vector[0];
        z += vector[1];
        visited.push({ x, z });
      } else if (node.type === "left")
        direction = ((direction + 3) % 4) as Direction;
      else if (node.type === "right")
        direction = ((direction + 1) % 4) as Direction;
      else if (node.type === "collect") {
        const vector = directions[direction],
          carrot = { x: x + vector[0], z: z + vector[1] };
        if (carrots.some((p) => p.x === carrot.x && p.z === carrot.z))
          throw new Error(`${name}: repeated physical harvest`);
        carrots.push(carrot);
      } else
        throw new Error(`${name}: geometry requires a concrete action route`);
    }
  }
  walk(route);
  const padding = options.padding ?? 1;
  const points = [...visited, ...carrots];
  const minX = Math.min(...points.map((p) => p.x)),
    minZ = Math.min(...points.map((p) => p.z));
  const shift = (p: Point): Point => ({
    x: p.x - minX + padding,
    z: p.z - minZ + padding,
  });
  const width = Math.max(...points.map((p) => p.x)) - minX + padding * 2 + 1;
  const height = Math.max(...points.map((p) => p.z)) - minZ + padding * 2 + 1;
  const grid = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => "~"),
  );
  for (const p of points) {
    const q = shift(p);
    grid[q.z][q.x] = ".";
  }
  const uniqueVisited = [
    ...new Map(visited.map((p) => [`${p.x},${p.z}`, shift(p)])).values(),
  ];
  const start = { ...shift({ x: 0, z: 0 }), direction: options.direction ?? 1 };
  const end = shift({ x, z });
  const expected: GoalSpec = {
    position: end,
    collected: "all",
    ...options.expected,
  };
  if (options.visit) expected.visited = uniqueVisited;
  return {
    id: "",
    name,
    world: grid.map((row) => row.join("")),
    start,
    goal: options.flagAtStart ? { x: start.x, z: start.z } : end,
    carrots: carrots.map(shift),
    ...(options.inputs ? { inputs: options.inputs } : {}),
    ...(options.initialVariables
      ? { initialVariables: options.initialVariables }
      : {}),
    expected,
  };
}

export function straight(
  name: string,
  length: number,
  carrotSteps: number[] = [],
  options: Parameters<typeof routeCase>[2] = {},
): WorldCase {
  const route: Program = [];
  for (let step = 1; step <= length; step++) {
    if (carrotSteps.includes(step)) route.push(collect());
    route.push(move());
  }
  return routeCase(name, route, options);
}

/** A concrete river crossing: marked cells can be bridged, all other water stays water. */
export function bridgeCase(
  name: string,
  waterLength = 2,
  padding = 1,
): WorldCase {
  const map = straight(name, waterLength + 2, [waterLength + 2], { padding });
  const bridges = Array.from({ length: waterLength }, (_, index) => ({
    x: map.start.x + index + 1,
    z: map.start.z,
  }));
  const grid = map.world.map((row) => row.split(""));
  for (const point of bridges) grid[point.z][point.x] = "~";
  return {
    ...map,
    world: grid.map((row) => row.join("")),
    bridges,
    expected: { ...map.expected, built: "all" },
  };
}

/** The first dry cell carries a switch; its linked gate blocks the following cell. */
export function switchCase(name: string, padding = 1): WorldCase {
  const map = straight(name, 4, [4], { padding });
  return {
    ...map,
    switches: [
      {
        id: "ufer-tor",
        position: { x: map.start.x + 1, z: map.start.z },
        gates: [{ x: map.start.x + 2, z: map.start.z }],
      },
    ],
    expected: { ...map.expected, activated: "all" },
  };
}

/** Mixed interaction route for a reusable sensor-driven expedition command. */
export function expeditionCase(name: string, padding = 1): WorldCase {
  const map = straight(name, 8, [8], { padding });
  const point = (step: number) => ({ x: map.start.x + step, z: map.start.z });
  const bridges = [point(2), point(5)];
  const grid = map.world.map((row) => row.split(""));
  for (const site of bridges) grid[site.z][site.x] = "~";
  return {
    ...map,
    world: grid.map((row) => row.join("")),
    bridges,
    switches: [
      { id: "gartentor", position: point(1), gates: [point(3)] },
      { id: "stegtor", position: point(4), gates: [point(6)] },
    ],
    expected: { ...map.expected, built: "all", activated: "all" },
  };
}

/** Rows are walked east, then returned west along the harvested row to the next row. */
export function rowRoute(
  width: number,
  rows: number,
  carrotSteps?: number[][],
): Program {
  const route: Program = [];
  for (let row = 0; row < rows; row++) {
    for (let i = 1; i <= width; i++) {
      if (!carrotSteps || carrotSteps[row]?.includes(i)) route.push(collect());
      route.push(move());
    }
    route.push(
      right(),
      move(),
      right(),
      ...moves(width),
      left(),
      move(),
      left(),
    );
  }
  return route;
}

export function rowBody(width: number): Program {
  return [
    repeat(width, [collect(), move()]),
    right(),
    move(),
    right(),
    repeat(width, [move()]),
    left(),
    move(),
    left(),
  ];
}

/** Static block count: expression fields do not count as separate source commands. */
export function sourceBlocks(program: Program): number {
  return program.reduce(
    (n, node) =>
      n +
      1 +
      (node.type === "if"
        ? sourceBlocks(node.then) + sourceBlocks(node.otherwise)
        : "body" in node
          ? sourceBlocks(node.body)
          : 0),
    0,
  );
}

export function sourceIds(program: Program, prefix: string): Program {
  return program.map((node, i) => {
    const id = `${prefix}:${i}`;
    if (node.type === "if")
      return {
        ...node,
        id,
        then: sourceIds(node.then, `${id}:then`),
        otherwise: sourceIds(node.otherwise, `${id}:else`),
      };
    if ("body" in node)
      return { ...node, id, body: sourceIds(node.body, `${id}:body`) };
    return { ...node, id };
  });
}

/** Stations are approached from the preceding field; the concrete route fixes their order. */
export function stationCase(
  name: string,
  route: Program,
  kinds: import("./engine.ts").WorldStation["kind"][] = ["beacon"],
  options: Parameters<typeof routeCase>[2] & { quantities?: number[] } = {},
): WorldCase {
  const physical = (nodes: Program): Program =>
    nodes.map((node) =>
      node.type === "interact"
        ? collect()
        : node.type === "repeat"
          ? { ...node, body: physical(node.body) }
          : node,
    );
  const map = routeCase(name, physical(route), options);
  const stations = map.carrots.map((position, index) => ({
    id: `station-${index + 1}`,
    position,
    kind: kinds[index % kinds.length],
    ...(options.quantities?.[index] === undefined
      ? {}
      : { quantity: options.quantities[index] }),
  }));
  return {
    ...map,
    carrots: [],
    stations,
    expected: {
      ...map.expected,
      collected: 0,
      serviced: "all",
      ...(stations.some((s) => s.kind === "delivery") ? { cargo: 0 } : {}),
      ...options.expected,
    },
  };
}

export type Step =
  "none" | "lamp" | "garden" | "carrot" | "water" | "pickup" | "delivery";

/**
 * A straight path: per step the field ahead is empty, a station, a carrot or
 * unbridged water. Sensor lessons use it for fixed cards and random rounds.
 */
export function stepCase(
  name: string,
  steps: Step[],
  options: { padding?: number } = {},
): WorldCase {
  const route: Program = steps.flatMap((step) => [
    ...(step === "none" || step === "water" ? [] : [collect()]),
    move(),
  ]);
  const map = routeCase(name, route, { padding: options.padding });
  const point = (index: number): Point => ({
    x: map.start.x + index + 1,
    z: map.start.z,
  });
  const kinds = {
    lamp: "beacon",
    garden: "garden",
    pickup: "pickup",
    delivery: "delivery",
  } as const;
  const deliveries = steps.filter((step) => step === "delivery").length;
  const carrots: Point[] = [],
    stations: NonNullable<WorldCase["stations"]> = [],
    bridges: Point[] = [];
  steps.forEach((step, index) => {
    if (step === "carrot") carrots.push(point(index));
    else if (step === "water") bridges.push(point(index));
    else if (step !== "none")
      stations.push({
        id: `station-${stations.length + 1}`,
        position: point(index),
        kind: kinds[step],
        ...(step === "pickup" && deliveries > 1
          ? { quantity: deliveries }
          : {}),
      });
  });
  const grid = map.world.map((row) => row.split(""));
  for (const site of bridges) grid[site.z][site.x] = "~";
  return {
    ...map,
    world: grid.map((row) => row.join("")),
    carrots,
    ...(stations.length ? { stations } : {}),
    ...(bridges.length ? { bridges } : {}),
    expected: {
      ...map.expected,
      collected: carrots.length ? "all" : 0,
      ...(stations.length ? { serviced: "all" as const } : {}),
      ...(bridges.length ? { built: "all" as const } : {}),
      ...(deliveries ? { cargo: 0 } : {}),
    },
  };
}

/**
 * Die alten Garten-Aufgaben (`mission`, `lesson`, alte Generatoren) beschreiben den Weg aus
 * Nutrottos Sicht: `collect()` erntet die Karotte auf dem Feld vor ihm. Genau das ist seit der
 * neuen Karottenregel (docs/levelentwurf/garten.md, 6.1) auch die Bedeutung im ganzen Garten.
 * Darum bleibt ein Programm der alten Schreibweise unverändert; die Funktion ist nur noch ein
 * benannter Durchreicher für die gemeinsamen Fabriken.
 */
export function toOwnTile(program: Program): Program {
  return structuredClone(program);
}
