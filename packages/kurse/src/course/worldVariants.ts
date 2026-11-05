import {
  runProgram,
  taskForCase,
  type Direction,
  type Point,
  type Task,
  type WorldCase,
} from "./engine.ts";
import { fromCode } from "./code.ts";
import { getUniverse } from "./universes/index.ts";
import { focusedToolbox } from "./toolboxFocus.ts";
import { gardenGenerators } from "./gardenGenerators.ts";
import { NEUE_GARTEN_IDS } from "./gardenNutria/gartenKursIds.ts";
import { applyRound, makeCtx } from "./gardenRounds.ts";
import {
  straight,
  stationCase,
  stepCase,
  interact,
  left as turnLeft,
  move,
  type Step,
} from "./courseMaps.ts";

/**
 * One reproducible play world. Source cases are generator templates, not tests to clear.
 * Levels without `variableWorld` always show their one fixed world (seed 0); hidden test
 * rounds (`testRound`) may still vary. A world with its own reference solution also gets
 * its own focused block toolbox.
 */
export function instantiateWorld(
  source: Task,
  seed: number,
  options: { allowEmpty?: boolean; testRound?: boolean } = {},
): Task {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new Error("Ungültiger Weltschlüssel.");
  const world = buildWorld(
    source,
    source.variableWorld || options.testRound ? seed : 0,
    options,
  );
  if (world.solution !== source.solution) {
    // Die eigene Musterlösung dieser Welt kann Blöcke brauchen, die die Vorlage nicht zeigt;
    // was frühere Level eingeführt haben, bleibt trotzdem sichtbar.
    const shown = new Set([...focusedToolbox(world), ...(world.toolboxCarried ?? [])]);
    world.toolbox = world.available.filter((block) => shown.has(block));
  }
  return world;
}

function buildWorld(
  source: Task,
  seed: number,
  options: { allowEmpty?: boolean } = {},
): Task {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new Error("Ungültiger Weltschlüssel.");
  let cursor = seed >>> 0;
  const random = () => {
    cursor = (cursor + 0x6d2b79f5) >>> 0;
    let value = Math.imul(cursor ^ (cursor >>> 15), cursor | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  // The visible world never starts with an empty list; hidden rounds may (allowEmpty).
  const candidates = (source.cases ?? [])
    .map((item, index) => ({ item, index }))
    .filter(
      ({ item }) =>
        options.allowEmpty ||
        (item.inputs?.length !== 0 &&
          !item.inputs?.some(
            (value) => Array.isArray(value) && value.length === 0,
          )),
    )
    .map(({ index }) => index);
  // Weltschlüssel 0 ist im Garten die geschriebene Vorlage: erster Fall, ungedreht.
  const gardenTemplate = seed === 0 && !source.universe;
  const variant = gardenTemplate
    ? (candidates[0] ?? 0)
    : candidates.length
      ? candidates[Math.floor(random() * candidates.length)]
      : Math.floor(random() * (source.cases?.length || 1));
  const base = structuredClone(taskForCase(source, variant));
  const integer = (min: number, max: number) =>
    min + Math.floor(random() * (max - min + 1));
  const universe = getUniverse(source.universe);
  if (universe) {
    const universeSetup = universe.vary
      ? universe.vary(structuredClone(base.universeSetup), random)
      : base.universeSetup;
    // A world round may bring its own read() inputs (e.g. a random list).
    const inputs = (universeSetup as { inputs?: unknown } | undefined)?.inputs;
    // A world round may bring its own reference solution as Python text
    // (`solutionCode` in the setup, set by `universe.vary`). It becomes the
    // round's Task.solution and is removed from the setup sent to clients.
    const { solutionCode, ...publicSetup } = (universeSetup ?? {}) as {
      solutionCode?: unknown;
    };
    if (typeof solutionCode === "string")
      return {
        ...base,
        cases: undefined,
        universeSetup: publicSetup,
        solution: fromCode(solutionCode, "python", base),
        ...(Array.isArray(inputs) ? { inputs: structuredClone(inputs) } : {}),
      };
    return {
      ...base,
      cases: undefined,
      universeSetup,
      ...(Array.isArray(inputs) ? { inputs: structuredClone(inputs) } : {}),
    };
  }
  // Weltschlüssel 0 bleibt die geschriebene Vorlage des Levels (Test- und Vorschauwelt);
  // feste Level zeigen immer diese Welt, ungedreht und unverändert.
  if (gardenTemplate) return { ...base, cases: undefined };
  // Variable Level bringen ihre Welt samt Musterlösung selbst mit.
  // Der neue Garten-Kurs nutzt seine geschriebenen, bewerteten Runden ohne Generator, Drehung und Rand.
  if (NEUE_GARTEN_IDS.has(source.id)) return { ...base, cases: undefined };
  // Der neue Garten-Kurs hat keine Karten-Generatoren; alte Archivlevel behalten ihre.
  const generator = NEUE_GARTEN_IDS.has(source.id) ? undefined : gardenGenerators[source.id];
  if (generator) applyRound(base, generator(makeCtx(seed, random)), source.id);
  // Sensor/data lessons generate fresh values and lengths beyond the authored samples.
  if (source.id === "erntebericht") {
    const distance = integer(1, 9);
    const carrotSteps = Array.from(
      { length: distance },
      (_, index) => index + 1,
    ).filter(() => random() > 0.45);
    const world = straight("Deine zufällige Runde", distance, carrotSteps);
    world.expected = { ...world.expected, output: [carrotSteps.length] };
    Object.assign(base, world, {
      id: source.id,
      optimalSteps: distance + carrotSteps.length,
    });
  }
  if (["alle-werte", "bestes-beet", "auftraege-ordnen"].includes(source.id)) {
    const values = Array.from(
      {
        length: integer(
          source.id === "bestes-beet" || !options.allowEmpty ? 1 : 0,
          7,
        ),
      },
      () => integer(0, 9),
    );
    const maximum = Math.max(...values);
    base.inputs = [values];
    base.expected = {
      ...base.expected,
      output:
        source.id === "alle-werte"
          ? [values.reduce((sum, value) => sum + value, 0)]
          : source.id === "bestes-beet"
            ? [maximum, values.indexOf(maximum) + 1]
            : [[...values].sort((a, b) => a - b)],
    };
  }
  if (source.id === "expedition-wechselufer") {
    const modules = ["bridge", "bridge", "switch", "switch"];
    for (let index = modules.length - 1; index > 0; index--) {
      const other = integer(0, index);
      [modules[index], modules[other]] = [modules[other], modules[index]];
    }
    let step = 1;
    const bridgeSteps: number[] = [],
      switchSteps: number[] = [];
    for (const module of modules) {
      step += integer(0, 1);
      if (module === "bridge") bridgeSteps.push(step++);
      else {
        switchSteps.push(step);
        step += 2;
      }
    }
    const world = straight("Neue Ufer", step, [step]);
    const point = (at: number) => ({ x: world.start.x + at, z: world.start.z });
    const bridges = bridgeSteps.map(point);
    const grid = world.world.map((row) => row.split(""));
    bridges.forEach(({ x, z }) => {
      grid[z][x] = "~";
    });
    Object.assign(base, world, {
      id: source.id,
      world: grid.map((row) => row.join("")),
      bridges,
      switches: switchSteps.map((at, index) => ({
        id: `ufer-${index + 1}`,
        position: point(at),
        gates: [point(at + 1)],
      })),
      expected: { ...world.expected, built: "all", activated: "all" },
      optimalSteps: step + bridges.length + switchSteps.length + 1,
    });
  }
  const values = (minLength = 0, min = -3, max = 9, maxLength = 8) =>
    Array.from(
      {
        length: integer(
          options.allowEmpty ? minLength : Math.max(1, minLength),
          maxLength,
        ),
      },
      () => integer(min, max),
    );
  const dataRound = (
    inputs: import("./engine.ts").Value[],
    output: import("./engine.ts").Value[],
    variables?: Record<string, import("./engine.ts").Value>,
  ) => {
    base.inputs = inputs;
    base.expected = { ...base.expected, output };
    if (variables) base.initialVariables = variables;
  };
  const list = values(
    source.id === "liste-kleinster-wert"
      ? 1
      : source.id === "liste-mittelwerte-paare"
        ? 2
        : 0,
    source.id === "liste-kleinster-wert" ? -6 : -3,
    source.id === "liste-kleinster-wert" ? 14 : 9,
    source.id === "positive-lieferungen" ? 14 : 8,
  );
  switch (source.id) {
    case "preis-aus-texteingabe": {
      const n = integer(0, 12);
      dataRound([String(n)], [n * 4]);
      break;
    }
    case "leerer-name": {
      const names = [
        "Nordsteg",
        "Am alten Ufer",
        "Südbrücke",
        "Bootshaus",
        "Westufer",
        "Insel 2",
        "Rosenbeet",
        "Hinterhof",
        "Quellgarten",
        "Ostwiese",
        "Kräuterecke",
        "Obsthang",
      ];
      const name =
        integer(0, 3) === 0 ? "" : names[integer(0, names.length - 1)];
      dataRound([name], [name || "Name fehlt"]);
      break;
    }
    case "eingaben-bis-stop": {
      const orders = values(0, 0, 9);
      dataRound([...orders, -1], [orders.reduce((a, b) => a + b, 0)]);
      break;
    }
    case "countdown-zaehlschleife": {
      const n = integer(2, 13),
        output: import("./engine.ts").Value[] = Array.from(
          { length: n },
          (_, i) => n - i,
        );
      output.push("Los!");
      dataRound([], output, { n });
      break;
    }
    case "quadratzahlen-tafel": {
      const n = integer(1, 12);
      dataRound(
        [],
        Array.from({ length: n }, (_, i) => (i + 1) ** 2),
        { n },
      );
      break;
    }
    case "summe-paketnummern": {
      const n = integer(1, 12);
      dataRound([], [(n * (n + 1)) / 2], { n });
      break;
    }
    case "nummern-in-zweierschritten": {
      const n = integer(2, 25);
      dataRound(
        [],
        Array.from({ length: Math.floor(n / 2) }, (_, i) => (i + 1) * 2),
        { n },
      );
      break;
    }
    case "giessmengen-tabelle": {
      const n = integer(2, 12);
      dataRound(
        [],
        [
          ...Array.from({ length: n }, (_, i) =>
            Array.from({ length: i + 1 }, () => i + 1),
          ).flat(),
          (n * (n + 1)) / 2,
        ],
        { n },
      );
      break;
    }
    case "positive-lieferungen":
      dataRound([list], [list.filter((x) => x > 0).length]);
      break;
    case "liste-doppelte-kosten":
      dataRound([list], [list.map((x) => x * 2)]);
      break;
    case "liste-rueckwaerts":
      dataRound([list], [[...list].reverse()]);
      break;
    case "liste-kleinster-wert":
      dataRound([list], [Math.min(...list)]);
      break;
    case "liste-nur-positive":
      dataRound([list], [list.filter((x) => x >= 1 && x <= 5)]);
      break;
    case "liste-mittelwerte-paare":
      dataRound([list], [list.slice(1).map((x, i) => (x + list[i]) / 2)]);
      break;
    case "liste-benachbarte-duplikate": {
      const steps = values(0, 0, 3);
      dataRound(
        [steps],
        [steps.filter((x, i) => i === 0 || x !== steps[i - 1])],
      );
      break;
    }
    case "liste-haeufigkeiten": {
      const boats = values(0, 0, 3);
      dataRound(
        [boats],
        [
          Array.from(
            { length: 4 },
            (_, i) => boats.filter((x) => x === i).length,
          ),
        ],
      );
      break;
    }
  }
  if (
    [
      "laternen-bis-zum-ziel",
      "garten-solange-weg",
      "laternen-zaehler",
    ].includes(source.id)
  ) {
    const distance = integer(3, 9);
    const slots = Array.from({ length: distance }, (_, i) => i + 1).filter(
      () => random() > 0.4,
    );
    const world = stationCase(
      "Neue Stationsrunde",
      Array.from({ length: distance }, (_, i) => [
        ...(slots.includes(i + 1) ? [interact()] : []),
        move(),
      ]).flat(),
      source.id === "garten-solange-weg" ? ["garden"] : ["beacon"],
    );
    if (source.id === "laternen-zaehler")
      world.expected = {
        ...world.expected,
        variables: { anzahl: slots.length },
        output: [slots.length],
      };
    Object.assign(base, world, {
      id: source.id,
      optimalSteps: distance + slots.length,
    });
  }
  // Sensor lessons: a fixed card would allow a hard-coded command list, so the
  // positions of stations, carrots and water change each round while the
  // reference loop keeps working.
  const pick = <T>(items: T[]): T => items[integer(0, items.length - 1)];
  const count = (steps: string[], kind: string) =>
    steps.filter((step) => step === kind).length;
  const stations = (steps: string[]) =>
    steps.filter((step) => step === "lamp" || step === "garden").length;
  const adopt = (
    build: WorldCase | (() => WorldCase),
    extra: Partial<Task> = {},
  ): boolean => {
    let world: WorldCase;
    try {
      world = typeof build === "function" ? build() : build;
    } catch {
      return false; // e.g. a layout that crosses its own path
    }
    const round = { ...base, ...world, ...extra, id: source.id };
    const check = runProgram(
      { ...round, cases: undefined, requirements: undefined },
      source.solution,
    );
    if (check.status !== "success") return false;
    Object.assign(base, world, extra, {
      id: source.id,
      optimalSteps: check.steps,
    });
    return true;
  };
  const steps = (
    length: number,
    kinds: Step[],
    accept: (steps: Step[]) => boolean,
  ): Step[] | undefined => {
    for (let attempt = 0; attempt < 60; attempt++) {
      const candidate = Array.from({ length }, () => pick(kinds));
      if (accept(candidate)) return candidate;
    }
  };
  const units = <U extends string>(
    length: number,
    kinds: U[],
    accept: (units: U[]) => boolean,
  ): U[] | undefined => {
    for (let attempt = 0; attempt < 60; attempt++) {
      const candidate = Array.from({ length }, () => pick(kinds));
      if (accept(candidate)) return candidate;
    }
  };
  const lastDry = (steps: Step[]) => steps[steps.length - 1] !== "water";
  switch (source.id) {
    case "licht-nur-an-stationen": {
      const round = steps(
        5,
        ["none", "lamp", "garden"],
        (list) =>
          stations(list) >= 2 &&
          stations(list) <= 4 &&
          count(list, "none") >= 1,
      );
      if (round) adopt(stepCase("Laternen und Beete", round));
      break;
    }
    case "giessen-nur-am-beet": {
      const round = steps(
        5,
        ["none", "carrot", "lamp"],
        (list) =>
          count(list, "carrot") >= 1 &&
          count(list, "lamp") >= 1 &&
          count(list, "none") >= 1,
      );
      if (round) adopt(stepCase("Ernte und Licht", round));
      break;
    }
    case "kurier-mit-leerfeldern": {
      const round = steps(
        5,
        ["none", "lamp", "water"],
        (list) =>
          count(list, "water") >= 1 &&
          count(list, "lamp") >= 1 &&
          count(list, "none") >= 1 &&
          lastDry(list),
      );
      if (round) adopt(stepCase("Wasser und Laternen", round));
      break;
    }
    case "zwei-sensoren-lichtbruecke": {
      const round = steps(
        4,
        ["none", "lamp", "water"],
        (list) =>
          count(list, "water") >= 1 &&
          count(list, "lamp") >= 1 &&
          lastDry(list),
      );
      if (round) adopt(stepCase("Laternen am Bach", round));
      break;
    }
    case "baustelle-licht-und-blumen": {
      const round = steps(
        integer(6, 8),
        ["none", "lamp", "garden", "water"],
        (list) =>
          count(list, "water") >= 1 &&
          count(list, "water") <= 2 &&
          stations(list) >= 2 &&
          lastDry(list),
      );
      if (round) adopt(stepCase("Baustelle", round));
      break;
    }
    case "station-oder-ecke": {
      for (let attempt = 0; attempt < 20; attempt++) {
        const round = units(
          4,
          ["lamp", "corner"],
          (list) => count(list, "lamp") >= 1 && count(list, "corner") >= 1,
        );
        if (
          round &&
          adopt(() =>
            stationCase(
              "Licht oder Kurve",
              round.flatMap((unit) => [
                unit === "lamp" ? interact() : turnLeft(),
                move(),
              ]),
            ),
          )
        )
          break;
      }
      break;
    }
    case "lichtweg-mit-kurven": {
      for (let attempt = 0; attempt < 20; attempt++) {
        const round = units(
          integer(5, 8),
          ["plain", "lamp", "corner", "cornerLamp"],
          (list) =>
            count(list, "corner") + count(list, "cornerLamp") >= 1 &&
            count(list, "corner") + count(list, "cornerLamp") <= 3 &&
            count(list, "lamp") + count(list, "cornerLamp") >= 1,
        );
        if (
          round &&
          adopt(() =>
            stationCase(
              "Nachtpfad",
              round.flatMap((unit) =>
                unit === "plain"
                  ? [move()]
                  : unit === "lamp"
                    ? [interact(), move()]
                    : unit === "corner"
                      ? [turnLeft(), move()]
                      : [turnLeft(), interact(), move()],
              ),
            ),
          )
        )
          break;
      }
      break;
    }
    case "garten-nur-mit-budget": {
      const beds = integer(3, 6),
        water = integer(1, beds - 1);
      const world = stepCase(
        "Gießen mit Budget",
        Array.from({ length: beds }, () => "garden" as const),
      );
      adopt(
        {
          ...world,
          initialVariables: { wasser: water },
          expected: {
            ...world.expected,
            serviced: Array.from(
              { length: water },
              (_, i) => `station-${i + 1}`,
            ),
            variables: { wasser: 0 },
          },
        },
        {},
      );
      break;
    }
  }
  // Absolute map-direction questions keep their orientation; relative commands can rotate.
  const absoluteDirections =
    /oben|unten|unter(?:en)? (?:dem Start|Weg|Rückweg)|norden|süden|osten|westen|schaut.{0,40}nach (rechts|links)/i.test(
      JSON.stringify([source.description, source.tips, source.check]),
    );
  const turns = absoluteDirections ? 0 : Math.floor(random() * 4);
  const width = base.world[0]?.length ?? 0;
  const height = base.world.length;
  const left = 1 + Math.floor(random() * 2);
  const top = 1 + Math.floor(random() * 2);
  const right = 1 + Math.floor(random() * 2);
  const bottom = 1 + Math.floor(random() * 2);
  const rotatedWidth = turns % 2 ? height : width;
  const rotatedHeight = turns % 2 ? width : height;
  const rotate = ({ x, z }: Point): Point => {
    for (let step = 0; step < turns; step++) {
      const oldHeight = step % 2 ? width : height;
      [x, z] = [oldHeight - 1 - z, x];
    }
    return { x: x + left, z: z + top };
  };
  const direction = (value: Direction) => ((value + turns) % 4) as Direction;
  const terrain = Array.from({ length: rotatedHeight + top + bottom }, () =>
    Array.from({ length: rotatedWidth + left + right }, () => "~"),
  );
  // Höhenstufen ziehen mit der Karte um; der Wasserrand hat Höhe 0.
  const levels = base.heights
    ? Array.from({ length: rotatedHeight + top + bottom }, () =>
        Array.from({ length: rotatedWidth + left + right }, () => 0),
      )
    : undefined;
  base.world.forEach((row, z) => {
    [...row].forEach((tile, x) => {
      const point = rotate({ x, z });
      terrain[point.z][point.x] = tile;
      if (levels) levels[point.z][point.x] = base.heights?.[z]?.[x] ?? 0;
    });
  });
  const expected = base.expected && {
    ...base.expected,
    ...(typeof base.expected.position === "object"
      ? { position: rotate(base.expected.position) }
      : {}),
    ...(base.expected.direction !== undefined
      ? { direction: direction(base.expected.direction) }
      : {}),
    ...(base.expected.collectedPoints
      ? { collectedPoints: base.expected.collectedPoints.map(rotate) }
      : {}),
    ...(base.expected.visited
      ? { visited: base.expected.visited.map(rotate) }
      : {}),
    ...(Array.isArray(base.expected.built)
      ? { built: base.expected.built.map(rotate) }
      : {}),
  };
  return {
    ...base,
    cases: undefined,
    world: terrain.map((row) => row.join("")),
    ...(levels ? { heights: levels } : {}),
    start: {
      ...rotate(base.start),
      direction: direction(base.start.direction),
    },
    goal: rotate(base.goal),
    carrots: base.carrots.map(rotate),
    bridges: base.bridges?.map(rotate),
    switches: base.switches?.map((item) => ({
      ...item,
      position: rotate(item.position),
      gates: item.gates.map(rotate),
    })),
    stations: base.stations?.map((item) => ({
      ...item,
      position: rotate(item.position),
    })),
    // Die Nutria-Dinge ziehen mit der Karte um.
    babies: base.babies?.map((item) => ({ ...item, position: rotate(item.position) })),
    nest: base.nest ? rotate(base.nest) : undefined,
    burrows: base.burrows?.map((item) => ({
      ...item,
      position: rotate(item.position),
      ...(item.direction !== undefined ? { direction: direction(item.direction) } : {}),
    })),
    turnips: base.turnips?.map((item) => ({
      ...item,
      position: rotate(item.position),
      gate: rotate(item.gate),
    })),
    expected,
  };
}
