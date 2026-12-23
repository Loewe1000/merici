import type { Value } from "../engine.ts";
import { gruppe, UniverseError, type Universe } from "./types.ts";

/**
 * Raketenflug: ein senkrechter Korridor aus Spuren. Jeder Flugbefehl bringt die
 * Rakete genau eine Reihe nach oben; nur die Spur lässt sich ändern. Die Zeit
 * läuft also immer mit – man muss vorausdenken, statt stehen zu bleiben.
 *
 * `field` steht von oben nach unten (erste Zeichenkette = oberste Reihe, dort
 * liegt die Station; letzte = Startreihe 0). '.' leer, '#' Asteroid, '*' Stern.
 */
export interface RaketeSetup {
  field: string[];
  /** Startspur der Rakete (ab 0 von links). */
  lane: number;
  /** Spur der Station in der obersten Reihe; ohne Angabe zählt jede Spur. */
  station?: number;
  /** Mindestens so viele Sterne einsammeln, oder alle. */
  stars?: number | "all";
  /** Zufallsrunde: erzeugt Feld (und ggf. Start/Station) neu. */
  random?: RaketeRandom;
  /** Funkraum-Runde: statt des Korridors kommt ein Funkspruch an (Feld bleibt leer). */
  funk?: FunkSetup;
  /** Eingaben für „nächste Eingabe“; im Funkraum aus dem Funkspruch berechnet. */
  inputs?: Value[];
  /**
   * Weltziel: höchstens so viele Abfragen je Sensor (z. B. `{ stationLane: 1 }`).
   * Gezählt wird pro Zustand nur einmal: Mehrfachauswertungen der Engine im selben
   * Zustand (gleiche Reihe) kosten nichts, eine Abfrage in jeder Reihe schon.
   */
  maxQueries?: Record<string, number>;
  /**
   * Weltziel „Funkbericht“: Am Ende muss die Zahl der Lenkmanöver (nach links oder rechts)
   * gesendet werden, die das Programm tatsächlich geflogen ist.
   */
  report?: "steers";
}

/**
 * Funkraum: Die Rakete ist angedockt, die Station funkt Texte. Das Programm liest
 * sie mit read() und sendet die Antwort mit write(). Jede Aufgabe ist eine Art
 * Funkspruch (`kind`); Eingaben und erwartete Antwort folgen aus `message` und `key`.
 */
export type FunkKind =
  | "count"
  | "reverse"
  | "position"
  | "caesar"
  | "crack"
  | "fence"
  | "ends"
  | "echo"
  | "first"
  | "vowels"
  | "second"
  | "find"
  | "palindrome"
  | "firstWord"
  | "shiftLetter"
  | "encrypt"
  | "brute"
  | "keyspace"
  | "vigenere"
  | "vigenereDecrypt"
  | "known"
  | "crackFull"
  // Kapitel „Sparsam und sicher funken“: Kodieren statt Verschlüsseln.
  | "rleEncode"
  | "rleDecode"
  | "parityAppend"
  | "parityCheck"
  | "hammingEncode"
  | "hammingSyndrome"
  | "hammingFix"
  | "hammingMessage"
  | "huffEncode"
  | "huffDecode"
  | "huffSaved"
  | "huffTree"
  | "huffLengths"
  | "eanCheck";
export interface FunkSetup {
  kind: FunkKind;
  /** Klartext (Großbuchstaben ohne Umlaute); bei „position“ das Rufzeichen. */
  message: string;
  /** Caesar-Verschiebung 1 bis 25 (Caesar-Aufgaben). */
  key?: number;
  /** Zusatzwert als Text: gesuchter Buchstabe („find“) oder Schlüsselwort („vigenere…“). */
  word?: string;
  /** Zufallsrunde: Funkspruch (und Schlüssel) kommen bei jedem Start neu aus dem Pool. */
  random?: boolean;
}

export type RaketeRandom =
  /** Feste Route (F, L, R); nur abseits davon kommen zufällige Asteroiden dazu. */
  | { kind: "decoys"; route: string; density: number }
  /**
   * Asteroiden in der eigenen Spur, ausgewichen wird immer nach rechts. Optional: zufällige Höhe
   * bis `heightMax`, Mindestzahl Ausweichmanöver (Standard 2) und deren Wahrscheinlichkeit (Standard 0,3).
   */
  | {
      kind: "drift";
      width: number;
      height: number;
      density: number;
      heightMax?: number;
      minDodges?: number;
      dodgeChance?: number;
    }
  /**
   * Verstreute Asteroiden, Start in der Mitte, jede Station zählt. Gelöst wird mit „voraus frei? geradeaus,
   * sonst rechts, wenn frei, sonst links“; jede Runde braucht mindestens `minDodges` Ausweichmanöver (Standard 3),
   * darunter eines nach links und eines nach rechts bei blockierter anderer Seite.
   */
  | {
      kind: "scatter";
      width: number;
      rows: [number, number];
      density: number;
      minDodges?: number;
      /** Mindestzahl Ausweichmanöver nach links (Standard 1); ab 2 lässt sich die Spur nicht als Zählerersatz nutzen. */
      minLeft?: number;
    }
  /** Einzelne Asteroiden in Spur `station`, danach zurück in die Stationsspur. */
  | {
      kind: "return";
      width: number;
      station: number;
      rows: [number, number];
      density: number;
    }
  /** Freies Feld, Start in der Mitte, Station in zufälliger anderer Spur. */
  | { kind: "free"; width: number; rows: [number, number] }
  /** Zufällige Stationsspur und verstreute Asteroiden, immer mit lösbarem Weg. */
  | { kind: "radio"; width: number; rows: [number, number]; density: number };

export interface RaketeState {
  lane: number;
  row: number;
  /** Aktuelles Feld, oberste Reihe zuerst; eingesammelte Sterne sind entfernt. */
  field: string[];
  stars: number;
  docked: boolean;
  moves: number;
  /** Zahl der Lenkmanöver (nach links oder rechts). */
  steers: number;
  /** Wohin der letzte Befehl führen sollte, wenn er scheiterte (für die Darstellung des Aufpralls). */
  crash?: { row: number; lane: number; kind: "asteroid" | "edge" };
  /** Gezählte Abfragen je Sensor (nur mit `maxQueries`). */
  queries?: Record<string, number>;
  /** Zustand (Zahl der Flugbefehle) der letzten gezählten Abfrage je Sensor. */
  queryMark?: Record<string, number>;
}

/** Wie Meldungen einen begrenzten Sensor nennen. */
const QUERY_NOUN: Record<string, string> = {
  stationLane: "die Spur der Station",
  lane: "die Spur der Rakete",
};

export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const width = (setup: RaketeSetup) => setup.field[0]?.length ?? 0;
const height = (setup: RaketeSetup) => setup.field.length - 1;

/** Zeichen im Feld an (Reihe ab unten, Spur); außerhalb gilt der Rand als '#'. */
const cell = (field: string[], row: number, lane: number): string => {
  const line = field[field.length - 1 - row];
  if (!line || lane < 0 || lane >= line.length) return "#";
  return line[lane];
};

const withCell = (field: string[], row: number, lane: number, char: string) => {
  const index = field.length - 1 - row;
  field[index] =
    field[index].slice(0, lane) + char + field[index].slice(lane + 1);
};

const STEER: Record<string, number> = { fly: 0, steerLeft: -1, steerRight: 1 };

export const rakete: Universe<RaketeState, RaketeSetup> = {
  id: "rakete",
  title: "Raketenflug",
  tagline:
    "Mit jedem Befehl steigt die Rakete eine Reihe. Plane ihren Weg durchs Asteroidenfeld zur Station.",
  colour: "#5b4fc4",
  gruppen: [
    gruppe("Fliegen", "motion", "fly", "steerLeft", "steerRight"),
  ],
  commands: [
    {
      name: "fly",
      block: "Geradeaus fliegen",
      tooltip: "Die Rakete steigt eine Reihe auf und bleibt in ihrer Spur.",
    },
    {
      name: "steerLeft",
      block: "Nach links lenken",
      tooltip:
        "Die Rakete steigt eine Reihe auf und wechselt dabei eine Spur nach links.",
    },
    {
      name: "steerRight",
      block: "Nach rechts lenken",
      tooltip:
        "Die Rakete steigt eine Reihe auf und wechselt dabei eine Spur nach rechts.",
    },
  ],
  queries: [
    {
      name: "asteroidAhead",
      block: "Asteroid voraus?",
      returns: "boolean",
      tooltip: "Wahr, wenn im Feld direkt über der Rakete ein Asteroid liegt.",
    },
    {
      name: "asteroidLeft",
      block: "Asteroid links voraus?",
      returns: "boolean",
      tooltip:
        "Wahr, wenn das Ziel von „nach links lenken“ blockiert ist. Der Rand zählt als blockiert.",
    },
    {
      name: "asteroidRight",
      block: "Asteroid rechts voraus?",
      returns: "boolean",
      tooltip:
        "Wahr, wenn das Ziel von „nach rechts lenken“ blockiert ist. Der Rand zählt als blockiert.",
    },
    {
      name: "lane",
      block: "Spur der Rakete",
      returns: "number",
      tooltip: "Nummer der Spur, in der die Rakete fliegt (ab 0 von links).",
    },
    {
      name: "rowsLeft",
      block: "Reihen bis zur Station",
      returns: "number",
      tooltip:
        "Wie viele Reihen die Rakete noch aufsteigen muss, bis sie oben ist.",
    },
    {
      name: "underway",
      block: "Noch unterwegs?",
      returns: "boolean",
      tooltip:
        "Wahr, solange die Rakete die Station noch nicht erreicht hat. Nach dem Andocken ist sie falsch.",
    },
    {
      name: "docked",
      block: "Station erreicht?",
      returns: "boolean",
      tooltip: "Wahr, wenn die Rakete an der Station angedockt hat.",
    },
    {
      name: "starsCollected",
      block: "Gesammelte Sterne",
      returns: "number",
      tooltip: "Wie viele Sterne die Rakete bisher eingesammelt hat.",
    },
    {
      name: "stationLane",
      block: "Spur der Station",
      returns: "number",
      tooltip:
        "Der Funkpeilung der Station: in welcher Spur sie oben liegt (ab 0 von links).",
    },
    {
      name: "alphabet",
      block: "Alphabet",
      returns: "string",
      tooltip:
        "Das Alphabet als Text: ABCDEFGHIJKLMNOPQRSTUVWXYZ. Stelle 0 ist das A.",
    },
  ],
  create: (setup) => ({
    lane: setup.lane,
    row: 0,
    field: [...setup.field],
    stars: 0,
    docked: false,
    moves: 0,
    steers: 0,
    ...(setup.maxQueries ? { queries: {}, queryMark: {} } : {}),
  }),
  run(state, name, _args, setup) {
    if (!(name in STEER))
      throw new UniverseError("Diesen Raketenbefehl gibt es nicht.");
    if (setup.funk)
      throw new UniverseError(
        "Im Funkraum ist die Rakete angedockt. Flugbefehle gibt es hier nicht: Lies den Funkspruch mit „nächste Eingabe“ und sende die Antwort mit „gib … aus“.",
        "funk",
      );
    if (state.docked)
      throw new UniverseError(
        "Die Rakete hat schon angedockt. Nach dem Andocken sind keine Flugbefehle mehr nötig.",
        "docked",
      );
    const top = height(setup);
    const lane = state.lane + STEER[name];
    const row = state.row + 1;
    if (lane < 0 || lane >= width(setup)) {
      state.crash = { row, lane, kind: "edge" };
      throw new UniverseError(
        `Die Rakete würde den Korridor verlassen (Spur ${lane}). Die Spuren heißen 0 bis ${width(setup) - 1}.`,
        "edge",
      );
    }
    if (cell(state.field, row, lane) === "#") {
      state.crash = { row, lane, kind: "asteroid" };
      throw new UniverseError(
        `Zusammenstoß in Reihe ${row}, Spur ${lane}: dort liegt ein Asteroid. Plane einen anderen Kurs.`,
        "asteroid",
      );
    }
    if (row === top && setup.station !== undefined && lane !== setup.station)
      throw new UniverseError(
        `Vorbeigeflogen! Die Station liegt in Spur ${setup.station}, die Rakete wäre in Spur ${lane} oben angekommen. Steuere früher zur Stationsspur.`,
        "missed_station",
      );
    state.lane = lane;
    state.row = row;
    state.moves++;
    if (name !== "fly") state.steers++;
    let message = `Reihe ${row}, Spur ${lane}.`;
    if (cell(state.field, row, lane) === "*") {
      withCell(state.field, row, lane, ".");
      state.stars++;
      message = `Stern eingesammelt (${state.stars}).`;
    }
    if (row === top) {
      state.docked = true;
      message = "Angedockt! Die Rakete hat die Station erreicht.";
    }
    return message;
  },
  ask(state, name, _args, setup) {
    const limit = setup.maxQueries?.[name];
    if (
      limit !== undefined &&
      state.queries &&
      state.queryMark &&
      state.queryMark[name] !== state.moves
    ) {
      state.queryMark[name] = state.moves;
      state.queries[name] = (state.queries[name] ?? 0) + 1;
    }
    const next = state.row + 1;
    const blocked = (direction: number) =>
      state.docked || cell(state.field, next, state.lane + direction) === "#";
    switch (name) {
      case "asteroidAhead":
        return !state.docked && cell(state.field, next, state.lane) === "#";
      case "asteroidLeft":
        return blocked(-1);
      case "asteroidRight":
        return blocked(1);
      case "lane":
        return state.lane;
      case "rowsLeft":
        return height(setup) - state.row;
      case "docked":
        return state.docked;
      case "underway":
        return !state.docked;
      case "starsCollected":
        return state.stars;
      case "stationLane":
        return setup.station ?? state.lane;
      case "alphabet":
        return ALPHABET;
    }
    throw new UniverseError("Diesen Raketensensor gibt es nicht.");
  },
  goal(state, setup, run) {
    if (setup.funk) return funkGoal(setup.funk, run.output, [
        ...Object.values(run.variables),
        ...(run.localLists ?? []),
      ]);
    const errors: string[] = [];
    for (const [name, limit] of Object.entries(setup.maxQueries ?? {})) {
      const used = state.queries?.[name] ?? 0;
      if (used > limit && limit === 0) {
        const ausgefallen =
          setup.inputs
            ? "Die Sensoren sind hier ausgefallen. Nutze die Werte aus der Eingabe."
            : "Die Sensoren sind hier ausgefallen. Plane den Weg nach den Reihen aus dem Text.";
        if (!errors.includes(ausgefallen)) errors.push(ausgefallen);
      } else if (used > limit)
        errors.push(
          `Du hast ${QUERY_NOUN[name] ?? "den Sensor"} ${used}-mal abgefragt. Frage ${limit === 1 ? "sie einmal" : `sie höchstens ${limit}-mal`} ab und merke dir den Wert.`,
        );
    }
    if (setup.report === "steers") {
      if (run.output.length === 0)
        errors.push(
          "Es wurde noch nichts gesendet. Sende am Ende mit „gib … aus“, wie oft die Rakete gelenkt hat.",
        );
      else if (run.output.length > 1)
        errors.push(
          `Erwartet ist genau eine Zahl, gesendet wurden ${run.output.length}. Sende die Zahl erst am Ende des Flugs.`,
        );
      else if (run.output[0] !== state.steers)
        errors.push(
          typeof run.output[0] !== "number"
            ? "Der Funkbericht muss eine Zahl sein."
            : `Gesendet wurde ${run.output[0]}, die Rakete hat aber ${state.steers}-mal gelenkt. Zähle jedes Lenkmanöver mit.`,
        );
    }
    if (!state.docked) {
      const left = height(setup) - state.row;
      errors.push(
        `Die Rakete hat die Station noch nicht erreicht. ${left === 1 ? "Es fehlt noch 1 Reihe." : `Es fehlen noch ${left} Reihen.`}`,
      );
    }
    if (setup.stars !== undefined) {
      const total = setup.field.join("").split("*").length - 1;
      const need = setup.stars === "all" ? total : setup.stars;
      if (state.stars < need)
        errors.push(
          `Es wurden ${state.stars} von ${need} nötigen Sternen eingesammelt. Lenke die Rakete über die Sterne.`,
        );
    }
    return errors;
  },
  vary(setup, random) {
    if (setup.funk)
      return setup.funk.random ? funkRound(setup.funk.kind, random) : setup;
    if (!setup.random) return setup;
    return generateRound(setup, random);
  },
  stats: (state, setup) =>
    setup.funk
      ? [
          {
            label: "Funkspruch",
            value:
              setup.funk.kind === "huffTree" || setup.funk.kind === "huffLengths"
                ? "4 Häufigkeiten"
                : `${String(funkInputs(setup.funk).at(-1) ?? "").length} Zeichen`,
          },
        ]
      : [
          { label: "Sterne", value: String(state.stars) },
          { label: "Spur", value: String(state.lane) },
          { label: "Reihen übrig", value: String(height(setup) - state.row) },
          ...(setup.report
            ? [{ label: "Lenkungen", value: String(state.steers) }]
            : []),
        ],
};

// ---------------------------------------------------------------------------
// Zufallsrunden. Jede erzeugte Runde ist lösbar; das prüft ein Referenzkurs.
// ---------------------------------------------------------------------------

type Grid = string[][]; // grid[row][lane], Reihe 0 = Start

const emptyGrid = (w: number, h: number): Grid =>
  Array.from({ length: h + 1 }, () => Array<string>(w).fill("."));
const toField = (grid: Grid): string[] =>
  [...grid].reverse().map((line) => line.join(""));
const between = (random: () => number, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));

/** Kleiner deterministischer Zufall für feste, per Seed erzeugte Runden. */
export function seeded(seed: number): () => number {
  let cursor = seed >>> 0;
  return () => {
    cursor = (cursor + 0x6d2b79f5) >>> 0;
    let value = Math.imul(cursor ^ (cursor >>> 15), cursor | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Kurs aus F/L/R: Spuren pro Reihe, beginnend mit der Startspur in Reihe 0. */
export function routeLanes(start: number, route: string): number[] {
  const lanes = [start];
  for (const step of route)
    lanes.push(
      lanes[lanes.length - 1] + (step === "L" ? -1 : step === "R" ? 1 : 0),
    );
  return lanes;
}

/** Fliegt eine Strategie auf dem Feld; true, wenn sie sicher andockt. */
export function flies(
  setup: RaketeSetup,
  decide: (ask: (name: string) => Value) => "fly" | "steerLeft" | "steerRight",
): boolean {
  // Der Referenzkurs fragt bewusst oft ab; das Abfragebudget gilt für Lernende.
  setup = { ...setup, maxQueries: undefined };
  const state = rakete.create(setup);
  try {
    for (let i = 0; i <= height(setup) && !state.docked; i++)
      rakete.run(
        state,
        decide((name) => rakete.ask(state, name, [], setup)),
        [],
        setup,
      );
  } catch {
    return false;
  }
  return (
    rakete.goal(state, setup, { output: [], variables: {}, steps: 0 })
      .length === 0
  );
}

/** Referenzkurs der Funkaufgabe: erst zur Stationsspur, bei Asteroid ausweichen. */
export const radioCourse = (ask: (name: string) => Value) => {
  const lane = ask("lane") as number;
  const goal = ask("stationLane") as number;
  if (lane < goal && !ask("asteroidRight")) return "steerRight" as const;
  if (lane > goal && !ask("asteroidLeft")) return "steerLeft" as const;
  if (!ask("asteroidAhead")) return "fly" as const;
  return !ask("asteroidRight")
    ? ("steerRight" as const)
    : ("steerLeft" as const);
};

/** Referenzkurs der Streuwelt: voraus frei, sonst rechts, wenn frei, sonst links. */
export const scatterCourse = (ask: (name: string) => Value) => {
  if (!ask("asteroidAhead")) return "fly" as const;
  return !ask("asteroidRight")
    ? ("steerRight" as const)
    : ("steerLeft" as const);
};

/**
 * Prüft eine Streurunde: Der Referenzkurs kommt durch, weicht mindestens `minDodges`-mal aus und
 * trifft sowohl auf eine blockierte rechte als auch auf eine blockierte linke Seite. So scheitern
 * „immer rechts“ und „immer links“ in jeder Runde.
 */
export function scatterWorks(
  setup: RaketeSetup,
  minDodges: number,
  minLeft = 1,
): boolean {
  const plain = { ...setup, maxQueries: undefined };
  const state = rakete.create(plain);
  let dodges = 0;
  let lefts = 0;
  let needsRight = false;
  try {
    for (let i = 0; i <= height(plain) && !state.docked; i++) {
      const ask = (name: string) => rakete.ask(state, name, [], plain);
      const command = scatterCourse(ask);
      if (command !== "fly") {
        dodges++;
        if (command === "steerLeft") lefts++;
        else if (ask("asteroidLeft")) needsRight = true;
      }
      rakete.run(state, command, [], plain);
    }
  } catch {
    return false;
  }
  return state.docked && dodges >= minDodges && lefts >= minLeft && needsRight;
}

function generateRound(setup: RaketeSetup, random: () => number): RaketeSetup {
  const config = setup.random!;
  if (config.kind === "decoys") {
    const lanes = routeLanes(setup.lane, config.route);
    const field = [...setup.field];
    for (let row = 1; row < field.length - 1; row++)
      for (let lane = 0; lane < width(setup); lane++)
        if (
          cell(field, row, lane) === "." &&
          lanes[row] !== lane &&
          random() < config.density
        )
          withCell(field, row, lane, "#");
    return { ...setup, field };
  }
  for (let attempt = 0; attempt < 400; attempt++) {
    const round = attemptRound(config, random);
    if (!round) continue;
    if (
      config.kind === "scatter" &&
      !scatterWorks(round, config.minDodges ?? 3, config.minLeft ?? 1)
    )
      continue;
    if (config.kind !== "radio" || flies(round, radioCourse))
      return { ...setup, ...round };
  }
  // Notausgang: freies Feld, damit eine Runde nie unlösbar ist.
  const h =
    config.kind === "drift"
      ? config.height
      : config.kind === "scatter"
        ? config.rows[0]
        : config.rows[1];
  const lane =
    config.kind === "return"
      ? config.station
      : config.kind === "radio" || config.kind === "free"
        ? 3
        : config.kind === "scatter"
          ? Math.floor(config.width / 2)
          : 0;
  return {
    ...setup,
    field: toField(emptyGrid(config.width, h)),
    lane,
    station:
      config.kind === "drift" || config.kind === "scatter" ? undefined : lane,
  };
}

function attemptRound(
  config: Exclude<RaketeRandom, { kind: "decoys" }>,
  random: () => number,
): RaketeSetup | undefined {
  if (config.kind === "scatter") {
    const h = between(random, config.rows[0], config.rows[1]);
    const grid = emptyGrid(config.width, h);
    for (let row = 1; row < h; row++)
      for (let l = 0; l < config.width; l++)
        if (random() < config.density) grid[row][l] = "#";
    return { field: toField(grid), lane: Math.floor(config.width / 2) };
  }
  if (config.kind === "drift") {
    const { width: w } = config;
    const h = config.heightMax
      ? between(random, config.height, config.heightMax)
      : config.height;
    const grid = emptyGrid(w, h);
    const path = [0];
    let lane = 0;
    let dodges = 0;
    for (let row = 1; row <= h; row++) {
      if (row < h && dodges < w - 1 && random() < (config.dodgeChance ?? 0.3)) {
        grid[row][lane] = "#";
        lane++;
        dodges++;
      }
      path.push(lane);
    }
    if (dodges < (config.minDodges ?? 2)) return undefined;
    for (let row = 1; row < h; row++)
      for (let l = 0; l < w; l++)
        if (
          grid[row][l] === "." &&
          l !== path[row] &&
          random() < config.density
        )
          grid[row][l] = "#";
    return { field: toField(grid), lane: 0 };
  }
  if (config.kind === "return") {
    const h = between(random, config.rows[0], config.rows[1]);
    const grid = emptyGrid(config.width, h);
    const dodgeRows: number[] = [];
    for (let row = 1; row < h; row++)
      if (!dodgeRows.includes(row - 1) && random() < 0.32) {
        dodgeRows.push(row);
        grid[row][config.station] = "#";
      }
    if (dodgeRows.length < 2) return undefined;
    // Nach dem Ausweichen (Spur station + 1) liegt direkt voraus ein Asteroid und rechts daneben
    // ebenfalls einer: Wer dann erst nach Asteroiden fragt statt zuerst zurückzulenken, scheitert immer.
    const trap = dodgeRows.filter((row) => row + 1 < h);
    if (!trap.length || config.station + 2 >= config.width) return undefined;
    for (let row = 1; row < h; row++)
      for (let l = 0; l < config.width; l++) {
        if (l === config.station) continue;
        const next =
          dodgeRows.includes(row) && Math.abs(l - config.station) === 1;
        if (!next && random() < config.density) grid[row][l] = "#";
      }
    for (const row of trap) {
      grid[row + 1][config.station + 1] = "#";
      grid[row + 1][config.station + 2] = "#";
    }
    return {
      field: toField(grid),
      lane: config.station,
      station: config.station,
    };
  }
  if (config.kind === "free") {
    const rows = between(random, config.rows[0], config.rows[1]);
    const start = Math.floor(config.width / 2);
    let station = between(random, 0, config.width - 2);
    if (station >= start) station++;
    return {
      field: toField(emptyGrid(config.width, rows)),
      lane: start,
      station,
    };
  }
  const h = between(random, config.rows[0], config.rows[1]);
  const grid = emptyGrid(config.width, h);
  for (let row = 1; row < h; row++)
    for (let l = 0; l < config.width; l++)
      if (random() < config.density) grid[row][l] = "#";
  const start = Math.floor(config.width / 2);
  return {
    field: toField(grid),
    lane: start,
    station: between(random, 0, config.width - 1),
  };
}

// ---------------------------------------------------------------------------
// Funkraum: Funksprüche, Verfahren und erwartete Antworten.
// ---------------------------------------------------------------------------

/** Codetabelle der Station für Huffman: häufige Buchstaben bekommen kurze Codes, kein Code ist Anfang eines anderen. */
export const HUFFMAN_CODES: Record<string, string> = {
  E: "0",
  N: "10",
  A: "110",
  T: "111",
};

/** Funksprüche je Aufgabe. Großbuchstaben ohne Umlaute; Länge passt zum Schrittlimit. */
export const FUNK_POOL = {
  // Wird zweimal zurückgesendet: Länge und Wortwahl dürfen beliebig sein.
  // Erstes Zeichen: möglichst viele verschiedene Anfangsbuchstaben.
  first: [
    "MOND VORAUS",
    "KURS HALTEN",
    "NEUER KURS",
    "ALLES IN ORDNUNG",
    "ANDOCKEN ERLAUBT",
    "BATTERIE LEER",
    "LANDUNG UM ZEHN UHR",
    "TREFFEN AM MOND",
    "ERDE IN SICHT",
    "FUNKSTILLE BIS MORGEN",
    "HILFE UNTERWEGS",
    "GUTEN FLUG",
    "BASIS ANTWORTET",
    "TANK IST VOLL",
    "LUKE SCHLIESSEN",
    "ZIEL ERREICHT",
    "EUROPA IN SICHT",
  ],
  echo: [
    "ALLES IN ORDNUNG",
    "LANDUNG UM ZEHN UHR",
    "TREFFEN AM MOND",
    "SOLARSTURM IN SICHT",
    "ANDOCKEN ERLAUBT",
    "BATTERIE LEER",
    "NEUER KURS",
    "KURS HALTEN",
    "MOND VORAUS",
    "BASIS ANTWORTET",
    "TANK IST VOLL",
    "GUTEN FLUG",
    "LUKE SCHLIESSEN",
    "EUROPA IN SICHT",
    "FUNKSTILLE BIS MORGEN",
    "ERDE IN SICHT",
  ],
  count: [
    "ALLES IN ORDNUNG",
    "LANDUNG UM ZEHN UHR",
    "SAUERSTOFF REICHT NOCH",
    "TREFFEN AM MOND",
    "SOLARSTURM IN SICHT",
    "ANDOCKEN ERLAUBT",
    "BATTERIE LEER",
    "NEUER KURS",
    "FUNKSTILLE BIS MORGEN",
    "ALLE MODULE BEREIT HEUTE",
  ],
  reverse: [
    "ALLES IN ORDNUNG",
    "ANDOCKEN ERLAUBT",
    "MOND VORAUS",
    "NOTRUF AN BASIS",
    "LANDUNG ERFOLGT",
    "KURS HALTEN",
    "BASIS ANTWORTET",
    "STURM KOMMT AUF",
    "LUKE SCHLIESSEN",
    "GUTEN FLUG",
    "TANK IST VOLL",
    "SOLARSTURM IN SICHT",
    "ENERGIE REICHT NOCH",
    "EUROPA IN SICHT",
    "ERDE IN SICHT",
    "TREFFEN AM MOND",
    "NEUER KURS",
    "SIGNAL EMPFANGEN",
  ],
  position: [
    "LUNA",
    "MARS",
    "VEGA",
    "ORION",
    "TITAN",
    "RIGEL",
    "SIRIUS",
    "PLUTO",
    "ZEUS",
    "ATLAS",
    "NOVA",
    "EUROPA",
  ],
  caesar: [
    "MOND IN SICHT",
    "TREFFEN UM ZEHN",
    "ALLES IN ORDNUNG",
    "LANDUNG ERFOLGT",
    "KURS HALTEN",
    "HILFE UNTERWEGS",
    "BASIS ANTWORTET",
    "STURM KOMMT AUF",
    "TANK IST VOLL",
    "BITTE ANTWORTEN",
    "LUKE SCHLIESSEN",
    "GUTEN FLUG",
  ],
  // Ohne Leerzeichen; in jedem Spruch ist E der eindeutig häufigste Buchstabe,
  // und höchstens ein Spruch beginnt mit E (sonst rät man den ersten Buchstaben).
  crack: [
    "ENERGIEREICHT",
    "SENDEZEITENDE",
    "DREIMELDUNGEN",
    "KEINEENERGIE",
    "SEHRGEHEIMNIS",
    "SPEICHERLEER",
    "LEERESTELLE",
    "KEINEFEINDE",
    "TREFFENDERTEE",
  ],
  // Ohne Leerzeichen, gerade und ungerade Längen.
  fence: [
    "TREFFPUNKTISTDERMOND",
    "LANDUNGUMZEHNUHR",
    "SAUERSTOFFREICHTNOCH",
    "ANDOCKENERLAUBTJETZT",
    "NEUERKURSAUFDENMARS",
    "BATTERIEFASTLEERBITTEHILFE",
    "SOLARSTURMINSICHTBLEIBTDRINNEN",
    "STATIONMELDETKEINEFEHLER",
    "KURSAUFMARSHALTEN",
    "ANTENNEGEHTDURCHSFEUER",
  ],
  // Erstes und letztes Zeichen sind verschieden.
  ends: [
    "LANDUNG ERFOLGT",
    "MOND VORAUS",
    "KURS HALTEN",
    "NOTRUF AN BASIS",
    "ANDOCKEN ERLAUBT",
    "FUNKSTILLE",
    "TREFFEN AM MARS",
    "BASIS ANTWORTET",
    "LUKE SCHLIESSEN",
    "TANK IST VOLL",
    "ERDE IN SICHT",
    "SOLARSTURM IN SICHT",
    "ENERGIE REICHT NOCH",
    "ANTENNE AUSGEFAHREN",
    "SAUERSTOFF REICHT NOCH",
    "BATTERIE LEER",
    "ZIEL ERREICHT",
    "NEUER KURS",
  ],
  // Vokalzahlen von 1 bis 12, damit die Welten verschiedene Antworten verlangen.
  vowels: [
    "KURS",
    "NOTRUF",
    "KURS HALTEN",
    "MOND VORAUS",
    "ALLES IN ORDNUNG",
    "ANDOCKEN ERLAUBT",
    "SAUERSTOFF REICHT NOCH",
    "ANTENNE EINGEFAHREN",
    "EUROPA UND ANDROMEDA",
    "ALLE ANTENNEN AUSGEFAHREN",
    "AUSSTIEG ERLAUBT UND ANDOCKEN",
    "ENERGIE UND SAUERSTOFF REICHEN",
    "BASIS ANTWORTET",
    "TANK IST VOLL",
    "LUKE SCHLIESSEN",
    "GUTEN FLUG",
  ],
  second: [
    "TREFFPUNKT MOND",
    "LANDUNG UM ZEHN",
    "NOTRUF AN BASIS",
    "KURS HALTEN",
    "SOLARSTURM VORAUS",
    "BASIS ANTWORTET",
    "FUNKSTILLE",
    "SIGNAL EMPFANGEN",
  ],
  // Mehrere Wörter, damit der gesuchte Buchstabe oft mehrfach vorkommt.
  find: [
    "ANDOCKEN ERLAUBT",
    "NOTRUF AN BASIS",
    "TREFFEN AM MOND",
    "SAUERSTOFF REICHT NOCH",
    "STURM KOMMT AUF",
    "LANDUNG ERFOLGT",
    "BATTERIE LEER",
    "FUNKSTILLE HEUTE",
    "LUKE SCHLIESSEN",
    "ENERGIE REICHT NOCH",
    "ANTENNE AUSGEFAHREN",
    "SOLARSTURM IN SICHT",
    "GUTEN FLUG HEUTE",
    "TANK IST VOLL",
  ],
  // Ohne Leerzeichen; Palindrome und knappe Fastpalindrome (gleicher Anfang und gleiches Ende) gemischt.
  palindrome: [
    "ANNA",
    "OTTO",
    "RENTNER",
    "REITTIER",
    "LAGERREGAL",
    "RELIEFPFEILER",
    "RAKETE",
    "NOTRUF",
    "MONDLICHT",
    "ERDE",
    "EINE",
    "SIGNAL",
    "ANTENNA",
  ],
  firstWord: [
    "LANDUNG ERFOLGT",
    "MOND VORAUS",
    "NOTRUF AN BASIS",
    "ANDOCKEN ERLAUBT",
    "BASIS ANTWORTET",
    "FUNKSTILLE",
    "STURM KOMMT AUF",
    "KURS HALTEN",
    "LUKE SCHLIESSEN",
    "GUTEN FLUG",
    "TANK IST VOLL",
    "EUROPA IN SICHT",
    "ERDE IN SICHT",
    "SOLARSTURM IN SICHT",
    "ENERGIE REICHT NOCH",
    "ANTENNE AUSGEFAHREN",
    "SAUERSTOFF REICHT NOCH",
  ],
  // Ein einzelner Buchstabe.
  shiftLetter: [...ALPHABET],
  encrypt: [
    "MOND IN SICHT",
    "TREFFEN UM ZEHN",
    "KURS HALTEN",
    "ALLES IN ORDNUNG",
    "GUTEN FLUG",
    "LUKE SCHLIESSEN",
    "STURM KOMMT AUF",
    "BASIS ANTWORTET",
  ],
  // Kurze Wörter ohne Leerzeichen: 25 Schlüssel mal Länge müssen in das Schrittlimit passen.
  brute: ["MOND", "MARS", "STERN", "ORION", "VEGA", "LUNA", "KOMET", "TITAN"],
  // Schlüsselwörter der Länge 1 bis 11 (26 hoch 11 ist noch exakt als Zahl darstellbar).
  keyspace: [
    "Z",
    "ZU",
    "SOL",
    "MOND",
    "STERN",
    "PLANET",
    "ORBITAL",
    "ANTENNEN",
    "ASTEROIDE",
    "SATELLITEN",
    "KOMETENBAHN",
  ],
  // Klartexte ohne Leerzeichen, höchstens sechs Buchstaben.
  vigenere: [
    "RAKETE",
    "KOMET",
    "ORBIT",
    "STERN",
    "SONDE",
    "PLANET",
    "SIGNAL",
    "NOTRUF",
  ],
  vigenereDecrypt: [
    "RAKETE",
    "KOMET",
    "ORBIT",
    "STERN",
    "SONDE",
    "PLANET",
    "SIGNAL",
    "NOTRUF",
    "FUNK",
    "BASIS",
    "KURS",
    "LUNA",
    "MARS",
    "STURM",
    "MODUL",
    "ERDE",
  ],
  known: [
    "MOND IN SICHT",
    "TREFFEN UM ZEHN",
    "ALLES IN ORDNUNG",
    "LANDUNG ERFOLGT",
    "KURS HALTEN",
    "HILFE UNTERWEGS",
    "BASIS ANTWORTET",
    "TANK IST VOLL",
  ],
  // Kurz, ohne Leerzeichen; E ist in jedem Wort der eindeutig häufigste Buchstabe.
  crackFull: [
    "MEERES",
    "FEDERN",
    "HELDEN",
    "LEBEN",
    "SEHEN",
    "ERDE",
    "MERKEN",
    "BERGEN",
    "KERZEN",
    "WERDEN",
    "MEDIEN",
    "FELDER",
    "ZEILEN",
    "REGELN",
    "NEBEL",
    "SEGEL",
    "BESEN",
    "LESEN",
  ],
  // Bildzeilen aus W (weiß) und B (schwarz); jeder Lauf hat höchstens 9 Pixel.
  // Die Arten aus „Sparsam und sicher funken“ haben keinen Textpool: `funkRound` würfelt ihre
  // Zeilen, Wörter, Bitfolgen und Ziffern jedes Mal neu. Deshalb fehlen ihre Schlüssel hier mit Absicht.
} as Record<FunkKind, string[]>;

/** Schlüsselwörter für Vigenère (kurz, ohne Wiederholungen von Buchstaben im Pool). */
export const VIGENERE_KEYS = ["MOND", "SOL", "ERDE", "VEGA", "LUNA", "ZEUS"];

/** Verschiebt jeden Buchstaben um `shift` Stellen im Alphabet (Leerzeichen bleiben). */
export function caesarShift(text: string, shift: number): string {
  return [...text]
    .map((char) => {
      const index = ALPHABET.indexOf(char);
      return index < 0 ? char : ALPHABET[(((index + shift) % 26) + 26) % 26];
    })
    .join("");
}

/** Vigenère: Der i-te Buchstabe wird um die Stelle des (i mod Länge)-ten Schlüsselbuchstabens verschoben. */
export function vigenereShift(
  text: string,
  word: string,
  direction: 1 | -1 = 1,
): string {
  return [...text]
    .map((char, i) =>
      caesarShift(char, direction * ALPHABET.indexOf(word[i % word.length])),
    )
    .join("");
}

/** Gartenzaun mit zwei Zeilen: erst die Zeichen an geraden, dann an ungeraden Stellen (ab 0 gezählt). */
export function fenceEncrypt(text: string): string {
  const chars = [...text];
  return (
    chars.filter((_, i) => i % 2 === 0).join("") +
    chars.filter((_, i) => i % 2 === 1).join("")
  );
}

/** Der häufigste Buchstabe eines Textes, oder undefined bei Gleichstand. */
export function mostFrequent(text: string): string | undefined {
  const counts = new Map<string, number>();
  for (const char of text)
    if (char !== " ") counts.set(char, (counts.get(char) ?? 0) + 1);
  const sorted = [...counts].sort((a, b) => b[1] - a[1]);
  return sorted[0] && sorted[0][1] > (sorted[1]?.[1] ?? 0)
    ? sorted[0][0]
    : undefined;
}

const VOWELS = "AEIOU";

// ---------------------------------------------------------------------------
// Kodieren statt Verschlüsseln: Lauflänge, Parität, Hamming, Huffman, Prüfziffer.
// ---------------------------------------------------------------------------

/** Lauflängenkodierung: aus „WWWWBBW“ wird „4W2B1W“ (Zahl vor dem Zeichen). */
export function rleEncode(text: string): string {
  let code = "";
  for (let start = 0; start < text.length; ) {
    let end = start;
    while (end < text.length && text[end] === text[start]) end++;
    code += `${end - start}${text[start]}`;
    start = end;
  }
  return code;
}

/** Zahl der Einsen in einer Bitfolge aus „0“ und „1“. */
export const countOnes = (bits: string): number =>
  [...bits].filter((char) => char === "1").length;

/** Paritätsbit bei gerader Parität: macht die Zahl der Einsen im ganzen Wort gerade. */
export const parityBit = (bits: string): string => String(countOnes(bits) % 2);

/** Kippt das Bit an Stelle `index` (ab 0) einer Bitfolge. */
export const flipBit = (bits: string, index: number): string =>
  bits.slice(0, index) + (bits[index] === "1" ? "0" : "1") + bits.slice(index + 1);

/**
 * Hamming(7,4) mit gerader Parität. Positionen 1 bis 7: p1 p2 d1 p4 d2 d3 d4. Das Paritätsbit p1 prüft
 * die Positionen 1, 3, 5, 7, p2 die Positionen 2, 3, 6, 7 und p4 die Positionen 4, 5, 6, 7.
 */
export function hammingEncode(data: string): string {
  const [d1, d2, d3, d4] = [...data].map(Number);
  return `${(d1 + d2 + d4) % 2}${(d1 + d3 + d4) % 2}${d1}${(d2 + d3 + d4) % 2}${d2}${d3}${d4}`;
}

/** Fehlerstelle (Syndrom): c1 + 2·c2 + 4·c4. 0 heißt: kein Fehler, sonst die Position des gekippten Bits. */
export function hammingSyndrome(word: string): number {
  const b = [...word].map(Number);
  const c1 = (b[0] + b[2] + b[4] + b[6]) % 2;
  const c2 = (b[1] + b[2] + b[5] + b[6]) % 2;
  const c4 = (b[3] + b[4] + b[5] + b[6]) % 2;
  return c1 + 2 * c2 + 4 * c4;
}

/** Das empfangene Wort mit zurückgekipptem Fehler. */
export function hammingCorrect(word: string): string {
  const position = hammingSyndrome(word);
  return position === 0 ? word : flipBit(word, position - 1);
}

/** Die Datenbits d1 bis d4 (Positionen 3, 5, 6, 7) eines Codeworts. */
export const hammingData = (word: string): string =>
  word[2] + word[4] + word[5] + word[6];

/** Vier Datenbits je Buchstabe A bis P (0000 bis 1111). */
export const hammingLetterBits = (letter: string): string =>
  ALPHABET.indexOf(letter).toString(2).padStart(4, "0");

/** Eine Nachricht aus 7-Bit-Blöcken: jeden Block korrigieren, aus den vier Datenbits einen Buchstaben A bis P machen. */
export function hammingDecodeBlocks(text: string): string {
  let word = "";
  for (let start = 0; start + 7 <= text.length; start += 7)
    word +=
      ALPHABET[
        parseInt(hammingData(hammingCorrect(text.slice(start, start + 7))), 2)
      ];
  return word;
}

/** Wörter aus den Buchstaben A bis P für die Hamming-Nachricht (drei Buchstaben, also drei Blöcke). */
const HAMMING_WORDS = ["BAD", "EIN", "DIE", "HOF", "FAN", "GAB", "BEI", "NAH"];

/** Die Bitfolge eines Wortes mit der Codetabelle der Station. */
export const huffmanEncode = (text: string): string =>
  [...text].map((char) => HUFFMAN_CODES[char]).join("");

/** Gesamtlänge in Bit bei Huffman: Beim Verbinden der zwei kleinsten Häufigkeiten kommt je Schritt deren Summe dazu. */
export function huffmanCost(weights: number[]): number {
  const rest = [...weights];
  let total = 0;
  while (rest.length > 1) {
    rest.sort((a, b) => a - b);
    const merged = rest[0] + rest[1];
    total += merged;
    rest.splice(0, 2, merged);
  }
  return total;
}

/**
 * Codelänge je Buchstabe im Huffman-Baum: die Zahl der Zusammenfassungen, an denen der Buchstabe beteiligt ist.
 * Bei gleichen Häufigkeiten gilt die weiter vorn stehende zuerst; ein neuer Knoten steht hinten an.
 */
export function huffmanLengths(weights: number[]): number[] {
  const lengths = weights.map(() => 0);
  const open = weights.map((weight, i) => ({ weight, letters: [i] }));
  const takeSmallest = () => {
    let best = 0;
    open.forEach((node, i) => {
      if (node.weight < open[best].weight) best = i;
    });
    return open.splice(best, 1)[0];
  };
  while (open.length > 1) {
    const a = takeSmallest();
    const b = takeSmallest();
    const letters = [...a.letters, ...b.letters];
    for (const letter of letters) lengths[letter] += 1;
    open.push({ weight: a.weight + b.weight, letters });
  }
  return lengths;
}

/** Reihenfolge der Zähler beim Zählen der Häufigkeiten. */
export const HUFFMAN_LETTERS = ["E", "N", "A", "T"];

/** Prüfziffer (EAN-13): Die Summe aus Ziffern mal 1 und 3 im Wechsel (von links) geht durch 10 auf. */
export function eanValid(code: string): boolean {
  let sum = 0;
  [...code].forEach((char, i) => {
    sum += Number(char) * (i % 2 === 0 ? 1 : 3);
  });
  return sum % 10 === 0;
}

/** Hängt an zwölf Ziffern die passende Prüfziffer an. */
export function eanComplete(first12: string): string {
  let sum = 0;
  [...first12].forEach((char, i) => {
    sum += Number(char) * (i % 2 === 0 ? 1 : 3);
  });
  return first12 + String((10 - (sum % 10)) % 10);
}

/** Werte, die read() nacheinander liefert. */
export function funkInputs(funk: FunkSetup): Value[] {
  const key = funk.key ?? 0;
  const word = funk.word ?? "";
  switch (funk.kind) {
    case "caesar":
      return [key, caesarShift(funk.message, key)];
    case "crack":
    case "brute":
    case "crackFull":
      return [caesarShift(funk.message, key)];
    case "reverse":
      return [[...funk.message].reverse().join("")];
    case "fence":
      return [fenceEncrypt(funk.message)];
    case "find":
      return [word, funk.message];
    case "shiftLetter":
    case "encrypt":
      return [key, funk.message];
    case "vigenere":
      return [word, funk.message];
    case "vigenereDecrypt":
      return [word, vigenereShift(funk.message, word)];
    case "known":
      return [funk.message, caesarShift(funk.message, key)];
    case "rleDecode":
      return [rleEncode(funk.message)];
    case "huffDecode":
      return [huffmanEncode(funk.message)];
    case "huffTree":
    case "huffLengths":
      return [...funk.message].map(Number);
    default:
      return [funk.message];
  }
}

/** Erwartete Ausgabe, berechnet aus dem Funkspruch. */
export function funkExpected(funk: FunkSetup): Value[] {
  const key = funk.key ?? 0;
  const text = funk.message;
  switch (funk.kind) {
    case "count":
      return [text.replaceAll(" ", "").length];
    case "echo":
      return [text, text];
    case "first":
      return [text[0]];
    case "reverse":
    case "caesar":
    case "fence":
    case "vigenereDecrypt":
    case "crackFull":
      return [text];
    case "position":
      return [...text].map((char) => ALPHABET.indexOf(char));
    case "crack":
    case "known":
      return [key];
    case "ends":
      return [text[0], text[text.length - 1]];
    case "vowels":
      return [[...text].filter((char) => VOWELS.includes(char)).length];
    case "second":
      return [[...text].filter((_, i) => i % 2 === 0).join("")];
    case "find":
      return [text.indexOf(funk.word ?? "")];
    case "palindrome":
      return [[...text].reverse().join("") === text ? "JA" : "NEIN"];
    case "firstWord":
      return [text.split(" ")[0]];
    case "shiftLetter":
    case "encrypt":
      return [caesarShift(text, key)];
    case "brute":
      return Array.from({ length: 25 }, (_, i) =>
        caesarShift(caesarShift(text, key), -(i + 1)),
      );
    case "keyspace":
      return [26 ** text.length];
    case "vigenere":
      return [vigenereShift(text, funk.word ?? "A")];
    case "rleEncode":
      return [rleEncode(text)];
    case "rleDecode":
    case "huffDecode":
      return [text];
    case "parityAppend":
      return [text + parityBit(text)];
    case "parityCheck":
      return [countOnes(text) % 2 === 0 ? "OK" : "FEHLER"];
    case "hammingEncode":
      return [hammingEncode(text)];
    case "hammingSyndrome":
      return [hammingSyndrome(text)];
    case "hammingFix":
      return [hammingCorrect(text)];
    case "hammingMessage":
      return [hammingDecodeBlocks(text)];
    case "huffEncode":
      return [huffmanEncode(text)];
    case "huffSaved":
      return [8 * text.length - huffmanEncode(text).length];
    case "huffTree":
      return [huffmanCost([...text].map(Number))];
    case "huffLengths":
      return huffmanLengths([...text].map(Number));
    case "eanCheck":
      return [eanValid(text) ? "JA" : "NEIN"];
  }
}

/** Fertige Funkraum-Runde aus Art, Spruch, Schlüssel und Zusatzwort. */
export function funkSetup(
  kind: FunkKind,
  message: string,
  key?: number,
  random = true,
  word?: string,
): RaketeSetup {
  const funk: FunkSetup = {
    kind,
    message,
    ...(key !== undefined ? { key } : {}),
    ...(word !== undefined ? { word } : {}),
    ...(random ? { random } : {}),
  };
  return { field: [], lane: 0, funk, inputs: funkInputs(funk) };
}

const pick = <T>(items: readonly T[], random: () => number): T =>
  items[Math.floor(random() * items.length)];

/** Meist ein Buchstabe, der mehrfach vorkommt; manchmal einer, den der Spruch nicht enthält. */
function searchLetter(message: string, random: () => number): string {
  const letters = [...new Set([...message].filter((char) => char !== " "))];
  if (random() < 0.2) {
    const absent = [...ALPHABET].filter((char) => !message.includes(char));
    if (absent.length) return pick(absent, random);
  }
  const repeated = letters.filter((char) => message.split(char).length > 2);
  return pick(repeated.length ? repeated : letters, random);
}

/** Bildzeile aus zufälligen Läufen: Farben im Wechsel, höchstens 14 Pixel (eine Zeile auf dem Lochstreifen). */
function randomRow(random: () => number): string {
  let color = random() < 0.5 ? "W" : "B";
  let row = "";
  const runs = 3 + Math.floor(random() * 3);
  for (let i = 0; i < runs && row.length < 14; i++) {
    const length = random() < 0.25 ? 1 : 2 + Math.floor(random() * 6);
    row += color.repeat(Math.min(length, 14 - row.length));
    color = color === "W" ? "B" : "W";
  }
  return row;
}

/** 4 bis 8 Zeichen aus E, N, A und T, mindestens zwei verschiedene; E etwas häufiger. */
function randomHuffmanWord(random: () => number): string {
  const word = Array.from({ length: 4 + Math.floor(random() * 5) }, () =>
    pick([..."EEENNAT"], random),
  ).join("");
  return new Set(word).size > 1 ? word : randomHuffmanWord(random);
}

const randomBits = (count: number, random: () => number): string =>
  Array.from({ length: count }, () => (random() < 0.5 ? "0" : "1")).join("");

function funkRound(kind: FunkKind, random: () => number): RaketeSetup {
  // Bit- und Ziffernarten haben keinen Textpool; ihre Runden entstehen unten aus `random`.
  const message = (FUNK_POOL[kind] ? pick(FUNK_POOL[kind], random) : "");
  // Beim vollständigen Angriff meist Schlüssel ab 22: Dann landet das E hinter dem Z und „% 26“ ist nötig.
  // Beim Schlüssel-Finden gleichmäßig, damit die Welten verschiedene Schlüssel verlangen; den Umbruch prüfen die festen Fälle.
  const crackKey = () =>
    random() < 0.7
      ? 22 + Math.floor(random() * 4)
      : 1 + Math.floor(random() * 21);
  const anyKey = () => 1 + Math.floor(random() * 25);
  switch (kind) {
    case "crackFull":
      return funkSetup(kind, message, crackKey());
    case "crack":
    case "caesar":
    case "encrypt":
    case "shiftLetter":
    case "brute":
    case "known":
      return funkSetup(kind, message, anyKey());
    case "find":
      return funkSetup(
        kind,
        message,
        undefined,
        true,
        searchLetter(message, random),
      );
    case "vigenere":
    case "vigenereDecrypt":
      return funkSetup(
        kind,
        message,
        undefined,
        true,
        pick(VIGENERE_KEYS, random),
      );
    case "rleEncode":
    case "rleDecode":
      return funkSetup(kind, randomRow(random));
    case "huffEncode":
    case "huffDecode":
    case "huffSaved":
      return funkSetup(kind, randomHuffmanWord(random));
    case "parityAppend":
      return funkSetup(kind, randomBits(7, random));
    case "parityCheck": {
      const body = randomBits(7, random);
      const word = body + parityBit(body);
      return funkSetup(
        kind,
        random() < 0.5 ? flipBit(word, Math.floor(random() * 8)) : word,
      );
    }
    case "hammingEncode":
      return funkSetup(kind, randomBits(4, random));
    case "hammingSyndrome":
    case "hammingFix": {
      const word = hammingEncode(randomBits(4, random));
      return funkSetup(
        kind,
        random() < 0.15 ? word : flipBit(word, Math.floor(random() * 7)),
      );
    }
    case "hammingMessage": {
      const letters = pick(HAMMING_WORDS, random);
      const blocks = [...letters].map((letter) =>
        hammingEncode(hammingLetterBits(letter)),
      );
      // Meist hat jeder Block ein gekipptes Bit, mindestens einer aber sicher.
      const flipped = blocks.map(() => random() < 0.7);
      if (!flipped.some(Boolean)) flipped[Math.floor(random() * blocks.length)] = true;
      return funkSetup(
        kind,
        blocks
          .map((block, i) =>
            flipped[i] ? flipBit(block, Math.floor(random() * 7)) : block,
          )
          .join(""),
      );
    }
    case "huffTree":
      // Vier Häufigkeiten von 1 bis 9 (E, N, A, T), nicht sortiert.
      return funkSetup(
        kind,
        Array.from({ length: 4 }, () => 1 + Math.floor(random() * 9)).join(""),
      );
    case "huffLengths": {
      // Vier verschiedene Häufigkeiten von 1 bis 9, nicht sortiert: So ist die Antwort ohne Gleichstand eindeutig.
      const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
      const chosen: number[] = [];
      while (chosen.length < 4)
        chosen.push(digits.splice(Math.floor(random() * digits.length), 1)[0]);
      return funkSetup(kind, chosen.join(""));
    }
    case "eanCheck": {
      const code = eanComplete(
        Array.from({ length: 12 }, () => Math.floor(random() * 10)).join(""),
      );
      if (random() < 0.5) return funkSetup(kind, code);
      const at = Math.floor(random() * 13);
      const digit = (Number(code[at]) + 1 + Math.floor(random() * 9)) % 10;
      return funkSetup(kind, code.slice(0, at) + digit + code.slice(at + 1));
    }
    default:
      return funkSetup(kind, message);
  }
}

const place = (index: number) => `${index + 1}. Zeichen`;

/** Erste Abweichung zweier Texte als freundlicher Hinweis. */
function textHint(given: string, wanted: string): string {
  if (given.length !== wanted.length)
    return `Die Antwort hat ${given.length} Zeichen, erwartet sind ${wanted.length}.`;
  const at = [...wanted].findIndex((char, i) => given[i] !== char);
  return `Das ${place(at)} stimmt noch nicht.`;
}

/** Wie viele Antworten erwartet sind, in der Sprache der Aufgabe. */
function countHint(funk: FunkSetup, wanted: number, given: number): string {
  switch (funk.kind) {
    case "position":
      return `Erwartet ist eine Zahl pro Buchstabe (${wanted}), gesendet wurden ${given}. Sende jede Stelle einzeln mit „gib … aus“.`;
    case "ends":
      return `Erwartet sind zwei Antworten: erst das erste, dann das letzte Zeichen. Gesendet wurden ${given}.`;
    case "echo":
      return `Erwartet ist der Funkspruch zweimal hintereinander, gesendet wurde er ${given}-mal.`;
    case "huffLengths":
      return `Erwartet sind vier Zahlen: erst die Codelänge von E, dann von N, A und T. Gesendet wurden ${given}.`;
    case "brute":
      return `Erwartet sind 25 Texte, einer pro Schlüssel von 1 bis 25 (in dieser Reihenfolge). Gesendet wurden ${given}.`;
    default:
      return `Erwartet ist genau eine Antwort, gesendet wurden ${given}. Setze die Antwort zuerst zusammen und gib sie dann einmal aus.`;
  }
}

/** Häufigkeitsanalyse: Irgendeine Liste, auch in einer eigenen Funktion, muss die 26 Buchstabenzähler halten (gleich, wie sie gefüllt wurde). */
function hasLetterCounts(text: string, values: Value[]): boolean {
  const counts = [...ALPHABET].map((letter) => text.split(letter).length - 1);
  return values.some(
    (value) =>
      Array.isArray(value) &&
      value.length === counts.length &&
      value.every((count, i) => count === counts[i]),
  );
}

/** Prüft die gesendete Antwort gegen die aus dem Funkspruch berechnete. */
function funkGoal(
  funk: FunkSetup,
  output: Value[],
  values: Value[],
): string[] {
  const wanted = funkExpected(funk);
  if (output.length === 0)
    return [
      "Es wurde noch nichts gesendet. Sende deine Antwort mit „gib … aus“.",
    ];
  if (output.length !== wanted.length)
    return [countHint(funk, wanted.length, output.length)];
  const same = output.every((value, i) => value === wanted[i]);
  if (same) {
    if (
      funk.kind !== "crack" ||
      hasLetterCounts(String(funkInputs(funk)[0]), values)
    )
      return [];
    return [
      "Der Schlüssel stimmt, aber es fehlt die Zählertabelle. Lege eine Liste mit 26 Zählern an: An Stelle 0 steht, wie oft A vorkommt, an Stelle 1 das B und so weiter.",
    ];
  }
  const [first] = output;
  const key = funk.key ?? 0;
  const text = funk.message;
  const word = funk.word ?? "";
  switch (funk.kind) {
    case "count":
      if (typeof first !== "number")
        return ["Die Antwort muss eine Zahl sein."];
      return [
        first === funk.message.length
          ? "Die Leerzeichen werden nicht mitgezählt. Zähle nur Buchstaben."
          : `Die Anzahl stimmt noch nicht: gezählt wurden ${first}. Prüfe, welche Zeichen du mitzählst.`,
      ];
    case "reverse":
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      return [
        first === funkInputs(funk)[0]
          ? "Der Funkspruch wurde unverändert zurückgesendet. Er soll umgedreht werden."
          : textHint(first, funk.message),
      ];
    case "position": {
      const bad = output.findIndex((value, i) => value !== wanted[i]);
      const letter = funk.message[bad];
      if (typeof output[bad] !== "number")
        return [`Für „${letter}“ muss eine Zahl gesendet werden.`];
      return [
        output[bad] === (wanted[bad] as number) + 1
          ? `Für „${letter}“ wurde ${output[bad]} gesendet. Gezählt wird ab 0: A hat die Stelle 0.`
          : `Die Stelle von „${letter}“ stimmt nicht (gesendet: ${output[bad]}). Suche den Buchstaben im Alphabet und zähle ab 0.`,
      ];
    }
    case "caesar":
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      if (first === caesarShift(funk.message, 2 * key))
        return [
          "Die Verschiebung zeigt in die falsche Richtung. Zum Entschlüsseln gehst du im Alphabet um den Schlüssel zurück.",
        ];
      if (first === caesarShift(funk.message, key))
        return [
          "Der Funkspruch wurde unverändert zurückgesendet. Er soll entschlüsselt werden.",
        ];
      return [textHint(first, funk.message)];
    case "crack":
      if (typeof first !== "number")
        return ["Die Antwort muss eine Zahl sein."];
      return [
        first === (26 - key) % 26
          ? "Der Schlüssel zeigt in die falsche Richtung. Zähle von E zum häufigsten Buchstaben, nicht umgekehrt."
          : "Der Schlüssel stimmt nicht. Er ist der Abstand vom E zum häufigsten Buchstaben des Funkspruchs (mit Modulo 26).",
      ];
    case "fence":
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      if (first === funkInputs(funk)[0])
        return [
          "Der Funkspruch wurde unverändert zurückgesendet. Er soll entschlüsselt werden.",
        ];
      if (first.length !== funk.message.length && funk.message.length % 2 === 1)
        return [
          `Die Antwort hat ${first.length} Zeichen, erwartet sind ${funk.message.length}. Bei ungerader Länge hat die obere Zeile ein Zeichen mehr.`,
        ];
      return [textHint(first, funk.message)];
    case "ends": {
      const bad = output.findIndex((value, i) => value !== wanted[i]);
      const name = bad === 0 ? "erste" : "letzte";
      const value = output[bad];
      if (typeof value !== "string")
        return [`Das ${name} Zeichen muss als Text gesendet werden.`];
      if (bad === 0 && value === text[1])
        return [
          "Das erste Zeichen steht an Stelle 0, nicht an Stelle 1: Gezählt wird ab 0.",
        ];
      if (bad === 1 && value === text[text.length - 2])
        return [
          "Das letzte Zeichen steht an Stelle „Länge − 1“: Bei Länge 5 ist das die Stelle 4.",
        ];
      return [`Das ${name} Zeichen stimmt nicht (gesendet: ${value}).`];
    }
    case "vowels":
      if (typeof first !== "number")
        return ["Die Antwort muss eine Zahl sein."];
      return [
        first === text.replaceAll(" ", "").length
          ? "Gezählt wurden alle Buchstaben. Zähle nur die Vokale A, E, I, O und U."
          : `Die Anzahl stimmt noch nicht: gezählt wurden ${first}. Prüfe, welche Zeichen als Vokal zählen.`,
      ];
    case "second":
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      if (first === [...text].filter((_, i) => i % 2 === 1).join(""))
        return [
          "Das sind die Zeichen an den Stellen 1, 3, 5, … Gesucht sind die Stellen 0, 2, 4, … (ab 0 gezählt).",
        ];
      if (first === text)
        return [
          "Der Funkspruch wurde unverändert zurückgesendet. Es sollen nur die Zeichen an geraden Stellen bleiben.",
        ];
      return [textHint(first, wanted[0] as string)];
    case "find":
      if (typeof first !== "number")
        return ["Die Antwort muss eine Zahl sein."];
      if (first === (wanted[0] as number) + 1 && (wanted[0] as number) >= 0)
        return [
          `Gezählt wird ab 0: Das erste Zeichen steht an Stelle 0, gesendet wurde ${first}.`,
        ];
      if (wanted[0] === -1)
        return [
          `Der Buchstabe „${word}“ kommt im Funkspruch nicht vor. Dann soll −1 gesendet werden.`,
        ];
      if (first === text.lastIndexOf(word))
        return [
          "Gesucht ist die Stelle des ersten Vorkommens, nicht die des letzten.",
        ];
      return [
        `Die Stelle stimmt nicht (gesendet: ${first}). Gesucht ist das erste Vorkommen von „${word}“, gezählt ab 0.`,
      ];
    case "palindrome":
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      return [
        first === "JA" || first === "NEIN"
          ? "Das Urteil stimmt nicht. Ein Palindrom liest sich vorwärts und rückwärts gleich."
          : "Die Antwort muss genau JA oder NEIN lauten, in Großbuchstaben.",
      ];
    case "first":
      return [
        typeof first !== "string"
          ? "Die Antwort muss ein Text sein."
          : first === text[1]
            ? "Das erste Zeichen steht an Stelle 0, nicht an Stelle 1: Gezählt wird ab 0."
            : `Das erste Zeichen stimmt nicht (gesendet: ${first}).`,
      ];
    case "echo": {
      const bad = output.findIndex((value, i) => value !== wanted[i]);
      return [
        typeof output[bad] !== "string"
          ? "Die Antwort muss ein Text sein."
          : `Das ${bad === 0 ? "erste" : "zweite"} Senden stimmt nicht. Der Funkspruch soll unverändert, einmal wie empfangen, zweimal gesendet werden.`,
      ];
    }
    case "firstWord":
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      if (first === text)
        return [
          "Der ganze Funkspruch wurde zurückgesendet. Gesucht ist nur das erste Wort, bis vor dem ersten Leerzeichen.",
        ];
      return [textHint(first, wanted[0] as string)];
    case "shiftLetter":
    case "encrypt":
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      if (first === caesarShift(text, -key))
        return [
          "Die Verschiebung zeigt in die falsche Richtung. Beim Verschlüsseln geht es im Alphabet um den Schlüssel nach vorn.",
        ];
      if (first === text)
        return [
          "Der Klartext wurde unverändert zurückgesendet. Er soll verschlüsselt werden.",
        ];
      return [textHint(first, wanted[0] as string)];
    case "brute": {
      const bad = output.findIndex((value, i) => value !== wanted[i]);
      const value = output[bad];
      if (typeof value !== "string")
        return [`Antwort ${bad + 1} muss ein Text sein.`];
      return [
        `Antwort ${bad + 1} (Schlüssel ${bad + 1}) stimmt nicht. ${textHint(value, wanted[bad] as string)}`,
      ];
    }
    case "keyspace":
      if (typeof first !== "number")
        return ["Die Antwort muss eine Zahl sein."];
      return [
        first === 26 * funk.message.length
          ? "Es wurde 26 mal die Länge gerechnet. Jede Stelle des Schlüsselworts kann 26 Buchstaben haben, und alle Stellen kombinieren sich: 26 mit sich selbst malnehmen."
          : `Die Zahl stimmt noch nicht (gesendet: ${first}). Zähle die Möglichkeiten für Wörter der Länge ${funk.message.length} aus 26 Buchstaben.`,
      ];
    case "vigenere":
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      if (first === vigenereShift(text, word, -1))
        return [
          "Die Verschiebung zeigt in die falsche Richtung. Beim Verschlüsseln geht es im Alphabet nach vorn.",
        ];
      if (first === caesarShift(text, ALPHABET.indexOf(word[0])))
        return [
          "Alle Buchstaben wurden mit dem ersten Schlüsselbuchstaben verschoben. Jede Stelle nimmt den nächsten Buchstaben des Schlüsselworts, und nach dem letzten geht es von vorn weiter.",
        ];
      return [textHint(first, wanted[0] as string)];
    case "vigenereDecrypt":
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      if (
        first === vigenereShift(text, word, 1) ||
        first === funkInputs(funk)[1]
      )
        return [
          "Der Funkspruch wurde nicht entschlüsselt. Zum Entschlüsseln gehst du im Alphabet um die Stelle des Schlüsselbuchstabens zurück.",
        ];
      return [textHint(first, text)];
    case "known":
      if (typeof first !== "number")
        return ["Die Antwort muss eine Zahl sein."];
      return [
        first === (26 - key) % 26
          ? "Der Schlüssel zeigt in die falsche Richtung. Er sagt, um wie viele Stellen der Klartext nach vorn verschoben wurde."
          : `Der Schlüssel stimmt nicht (gesendet: ${first}). Vergleiche, an welcher Stelle derselbe Buchstabe im Klartext und im Geheimtext steht.`,
      ];
    case "crackFull":
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      if (first === funkInputs(funk)[0])
        return [
          "Der Funkspruch wurde unverändert zurückgesendet. Er soll geknackt und entschlüsselt werden.",
        ];
      return [textHint(first, text)];
    case "rleEncode": {
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      if (first === text)
        return [
          "Die Bildzeile wurde unverändert zurückgesendet. Sie soll als Läufe codiert werden: Zahl und Zeichen.",
        ];
      if (first === rleEncode(text).replace(/(\d)([A-Z])/g, "$2$1"))
        return [
          "Zuerst steht die Länge des Laufs, dann das Zeichen: 4W, nicht W4.",
        ];
      return [textHint(first, wanted[0] as string)];
    }
    case "rleDecode":
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      if (first === funkInputs(funk)[0])
        return [
          "Der Code wurde unverändert zurückgesendet. Er soll wieder zur Bildzeile werden.",
        ];
      return [textHint(first, text)];
    case "parityAppend": {
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      if (first === text)
        return [
          "Das Wort wurde ohne Paritätsbit zurückgesendet. Hänge ein Bit an, das die Zahl der Einsen gerade macht.",
        ];
      if (first.length === text.length + 1 && first.startsWith(text))
        return [
          "Das Paritätsbit stimmt nicht. Bei gerader Parität muss die Zahl der Einsen im ganzen Wort gerade sein, auch mit dem neuen Bit.",
        ];
      return [textHint(first, wanted[0] as string)];
    }
    case "parityCheck":
      if (first !== "OK" && first !== "FEHLER")
        return ["Die Antwort muss genau OK oder FEHLER lauten, in Großbuchstaben."];
      return [
        "Das Urteil stimmt nicht. Zähle die Einsen im ganzen Wort noch einmal: Eine gerade Zahl heißt OK.",
      ];
    case "hammingEncode": {
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      if (first.length === 7 && hammingData(first) !== text)
        return [
          "Die Datenbits stehen an den Positionen 3, 5, 6 und 7, die Paritätsbits an 1, 2 und 4.",
        ];
      return [textHint(first, wanted[0] as string)];
    }
    case "hammingSyndrome":
      if (typeof first !== "number")
        return ["Die Antwort muss eine Zahl sein."];
      return [
        `Die Fehlerstelle stimmt nicht (gesendet: ${first}). Rechne c1 + 2 · c2 + 4 · c4. Das Ergebnis ist die Position des gekippten Bits, ab 1 gezählt, und 0 heißt: kein Fehler.`,
      ];
    case "hammingFix": {
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      if (first === text)
        return [
          "Das empfangene Wort wurde unverändert zurückgesendet, es enthält aber ein gekipptes Bit.",
        ];
      if (wanted[0] === text)
        return [
          "Das empfangene Wort ist fehlerfrei. Dann darf kein Bit gekippt werden.",
        ];
      const at = hammingSyndrome(text);
      if (first === flipBit(text, at) || (at > 1 && first === flipBit(text, at - 2)))
        return [
          "Das Bit an der falschen Stelle wurde gekippt. Die Position zählt ab 1, das erste Zeichen ist also Position 1.",
        ];
      return [textHint(first, wanted[0] as string)];
    }
    case "hammingMessage":
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      return [
        first.length !== (wanted[0] as string).length
          ? `Die Nachricht hat ${text.length / 7} Blöcke zu je 7 Bits, aus jedem Block wird ein Buchstabe. Gesendet wurden ${first.length} Buchstaben.`
          : `${textHint(first, wanted[0] as string)} Prüfe, ob der Block vor dem Decodieren korrigiert wurde. Die Buchstaben gehen von A (0000) bis P (1111).`,
      ];
    case "huffEncode":
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      if (first === text)
        return [
          "Das Wort wurde unverändert zurückgesendet. Ersetze jeden Buchstaben durch seine Bitfolge.",
        ];
      return [textHint(first, wanted[0] as string)];
    case "huffDecode":
      if (typeof first !== "string") return ["Die Antwort muss ein Text sein."];
      if (first === funkInputs(funk)[0])
        return [
          "Der Bitstrom wurde unverändert zurückgesendet. Lies ihn Bit für Bit und mache aus jedem Code den Buchstaben.",
        ];
      return [textHint(first, text)];
    case "huffSaved":
      if (typeof first !== "number")
        return ["Die Antwort muss eine Zahl sein."];
      if (first === huffmanEncode(text).length)
        return [
          "Das sind die Bits mit Huffman. Gesucht ist, wie viele Bits du gegenüber 8 Bit pro Zeichen sparst.",
        ];
      if (first === 8 * text.length)
        return [
          "Das sind die Bits als Text mit 8 Bit pro Zeichen. Gesucht ist die Ersparnis mit Huffman.",
        ];
      return [
        `Die Ersparnis stimmt nicht (gesendet: ${first}). Zähle die Bits mit Huffman (E 1, N 2, A 3, T 3) und ziehe sie von 8 mal der Zeichenzahl ab.`,
      ];
    case "huffTree":
      if (typeof first !== "number")
        return ["Die Antwort muss eine Zahl sein."];
      return [
        first === [...text].reduce((sum, digit) => sum + Number(digit), 0)
          ? "Das ist nur die Summe der vier Häufigkeiten. Gesucht ist die Gesamtlänge in Bit, also die Summe aller Zusammenfassungen, auch der neuen Knoten."
          : `Die Gesamtlänge stimmt nicht (gesendet: ${first}). Fasse jedes Mal die zwei kleinsten Häufigkeiten zusammen, auch die neuen Knoten zählen mit, und addiere alle Summen.`,
      ];
    case "huffLengths": {
      const bad = output.findIndex((value, i) => value !== wanted[i]);
      if (typeof output[bad] !== "number")
        return ["Die Antworten müssen Zahlen sein."];
      return [
        `Die Codelänge für ${HUFFMAN_LETTERS[bad]} stimmt nicht (gesendet: ${output[bad]}). Zähle, an wie vielen Zusammenfassungen ${HUFFMAN_LETTERS[bad]} beteiligt ist, auch über neue Knoten. Bei gleichen Häufigkeiten kommt der weiter vorn stehende Eintrag zuerst dran.`,
      ];
    }
    case "eanCheck":
      if (first !== "JA" && first !== "NEIN")
        return ["Die Antwort muss genau JA oder NEIN lauten, in Großbuchstaben."];
      return [
        "Das Urteil stimmt nicht. Rechne die Summe noch einmal: Ziffern von links mit 1 und 3 im Wechsel malnehmen, alles addieren. Gültig ist die Nummer, wenn die Summe durch 10 teilbar ist.",
      ];
  }
}
