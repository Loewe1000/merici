import type { Value } from "../engine.ts";
import { gruppe, UniverseError, type Universe } from "./types.ts";

/**
 * Malroboter: a robot drives over a canvas of fields and paints the field it
 * stands on. Fields can carry numbers and marks. The canvas is the result: the
 * goal compares every field with a target picture that is computed from the
 * setup (`rule`), so random rounds always have a matching target.
 */
export type PixelRule =
  | "marked"
  | "checker"
  | "numbers"
  | "towers"
  | "squares"
  | "listTowers"
  /** Staircase: field (col, row) is painted when col <= row. */
  | "stairs"
  /** Coordinate patterns: the whole canvas, top row, frame, stripes, diagonals … */
  | "full"
  | "topRow"
  | "frame"
  | "colStripes"
  | "rowStripes"
  | "diagonal"
  | "cross"
  | "mod3"
  | "lShape"
  /** Two colours: `colour` and `colour2`. */
  | "checker2"
  | "rings"
  | "doubleFrame"
  /** Target is the picture given by `picture` (default: the painted `image`). */
  | "picture"
  /** Bars from `bars` (and `barColours`), vertical from the bottom or horizontal from the left. */
  | "bars";

/** Rounds with data: bars and coded pictures (see `pixelRound`). */
export type PixelMode =
  | "barOne"
  | "barTwo"
  /** Two bars; both heights arrive as one list. */
  | "barPair"
  | "barScaled"
  | "barHoriz"
  | "barMax"
  | "barSum"
  | "barCount"
  | "barSort"
  | "rowBits"
  | "imageBits"
  | "readRow"
  | "readImage"
  | "rowNumbers"
  | "numbersToImage"
  | "runsDecode"
  | "runsEncode"
  | "colourCodes"
  | "compress";

export type PixelRandom =
  | {
      kind: "size";
      width: [number, number];
      height: [number, number];
      /** Odd height; with `square` also odd width. */
      odd?: boolean;
      square?: boolean;
    }
  /** A fresh round of data (bars, coded pictures) for `mode`. */
  | { kind: "generate"; mode: PixelMode }
  | { kind: "towers"; width: [number, number]; height: [number, number] }
  /** Heights arrive as a list through read(); the canvas shows no numbers. */
  | { kind: "listTowers"; width: [number, number]; height: [number, number] };

export interface PixelSetup {
  width: number;
  height: number;
  /** Start field, default top left. */
  start?: { col: number; row: number };
  /** One string per row; "#" marks a field as "to paint". */
  marked?: string[];
  /** One string per row; a digit is the number on the field, "." means none. */
  numbers?: string[];
  /** How the target picture follows from marks and numbers. */
  rule: PixelRule;
  /** Colour for the rules marked, checker, towers and squares (default black). */
  colour?: string;
  /** Second colour of checker2, rings and doubleFrame. */
  colour2?: string;
  /** Painted fields at the start; one string per row: "." empty, # black, r red, b blue, y yellow, g green. */
  image?: string[];
  /** The whole canvas is painted in this colour at the start (for tasks that erase). */
  fill?: string;
  /** Target picture of the rule picture, same letters as `image`. */
  picture?: string[];
  /** Heights (or lengths) of the bars of the rule bars. */
  bars?: number[];
  barColours?: string[];
  horizontal?: boolean;
  /** The values the program must write, in this order. */
  output?: Value[];
  /** For the rule numbers: palette[n] is the colour of number n. */
  palette?: string[];
  random?: PixelRandom;
  /** read() inputs of the round; for listTowers inputs[0] is the list of heights. */
  inputs?: Value[];
}

export interface PixelState {
  cols: number;
  rows: number;
  x: number;
  y: number;
  /** Row-major colours, "" = empty. */
  cells: string[][];
  moves: number;
  paints: number;
}

export const PIXEL_COLOURS: [string, string][] = [
  ["schwarz", "black"],
  ["rot", "red"],
  ["blau", "blue"],
  ["gelb", "yellow"],
  ["grün", "green"],
];
export const PIXEL_COLOUR_NAMES: Record<string, string> = Object.fromEntries(
  PIXEL_COLOURS.map(([label, value]) => [value, label]),
);
export const DEFAULT_PALETTE = ["", "black", "red", "yellow"];

const LETTERS: Record<string, string> = {
  "#": "black",
  r: "red",
  b: "blue",
  y: "yellow",
  g: "green",
};
export const colourOfLetter = (letter: string | undefined): string =>
  (letter && LETTERS[letter]) || "";
/** Farbe eines Feldes vor dem ersten Befehl. */
export const startColour = (setup: PixelSetup, col: number, row: number) =>
  setup.fill ?? colourOfLetter(setup.image?.[row]?.[col]);
const rowsToCells = (
  rows: string[] | undefined,
  width: number,
  height: number,
) =>
  Array.from({ length: height }, (_, row) =>
    Array.from({ length: width }, (_, col) =>
      colourOfLetter(rows?.[row]?.[col]),
    ),
  );

export const numberAt = (
  setup: PixelSetup,
  col: number,
  row: number,
): number => {
  const char = setup.numbers?.[row]?.[col];
  return char && char >= "0" && char <= "9" ? Number(char) : 0;
};
export const markedAt = (
  setup: PixelSetup,
  col: number,
  row: number,
): boolean => setup.marked?.[row]?.[col] === "#";

/** The target picture, computed from the setup. "" = the field stays empty. */
export function targetOf(setup: PixelSetup): string[][] {
  const colour = setup.colour ?? "black";
  const target = Array.from({ length: setup.height }, () =>
    Array<string>(setup.width).fill(""),
  );
  if (setup.rule === "picture")
    return rowsToCells(setup.picture ?? setup.image, setup.width, setup.height);
  if (setup.rule === "bars") {
    (setup.bars ?? []).forEach((length, index) => {
      const paintColour = setup.barColours?.[index] ?? colour;
      for (let k = 0; k < length; k++) {
        const col = setup.horizontal ? k : index;
        const row = setup.horizontal ? index : setup.height - 1 - k;
        if (target[row]?.[col] !== undefined) target[row][col] = paintColour;
      }
    });
    return target;
  }
  const colour2 = setup.colour2 ?? "red";
  for (let row = 0; row < setup.height; row++)
    for (let col = 0; col < setup.width; col++) {
      const number = numberAt(setup, col, row);
      const ring = Math.min(
        col,
        row,
        setup.width - 1 - col,
        setup.height - 1 - row,
      );
      const last = setup.width - 1;
      if (setup.rule === "full") target[row][col] = colour;
      if (setup.rule === "topRow" && row === 0) target[row][col] = colour;
      if (
        setup.rule === "frame" &&
        (col === 0 || row === 0 || col === last || row === setup.height - 1)
      )
        target[row][col] = colour;
      if (setup.rule === "colStripes" && col % 2 === 0)
        target[row][col] = colour;
      if (setup.rule === "rowStripes" && row % 2 === 0)
        target[row][col] = colour;
      if (setup.rule === "diagonal" && col === row) target[row][col] = colour;
      if (setup.rule === "cross" && (col === row || col + row === last))
        target[row][col] = colour;
      if (setup.rule === "mod3" && (col + row) % 3 === 0)
        target[row][col] = colour;
      if (setup.rule === "lShape" && (col === 0 || row === setup.height - 1))
        target[row][col] = colour;
      if (setup.rule === "checker2")
        target[row][col] = (col + row) % 2 === 0 ? colour : colour2;
      if (setup.rule === "rings")
        target[row][col] = ring % 2 === 0 ? colour : colour2;
      if (setup.rule === "doubleFrame" && ring <= 1)
        target[row][col] = ring === 0 ? colour : colour2;
      if (setup.rule === "marked" && markedAt(setup, col, row))
        target[row][col] = colour;
      if (setup.rule === "checker" && (col + row) % 2 === 0)
        target[row][col] = colour;
      if (setup.rule === "stairs" && col <= row) target[row][col] = colour;
      if (setup.rule === "numbers" && number > 0)
        target[row][col] = (setup.palette ?? DEFAULT_PALETTE)[number] ?? "";
      if (setup.rule === "towers" && row === setup.height - 1)
        for (let k = 0; k < number; k++) target[row - k][col] = colour;
      if (setup.rule === "listTowers" && row === setup.height - 1) {
        const heights = Array.isArray(setup.inputs?.[0])
          ? (setup.inputs[0] as Value[])
          : [];
        const height =
          typeof heights[col] === "number" ? (heights[col] as number) : 0;
        for (let k = 0; k < height && row - k >= 0; k++)
          target[row - k][col] = colour;
      }
      if (setup.rule === "squares" && number > 0)
        for (let dy = 0; dy < number; dy++)
          for (let dx = 0; dx < number; dx++) {
            const x = col + dx,
              y = row - dy;
            if (x < setup.width && y >= 0) target[y][x] = colour;
          }
    }
  return target;
}

const colourName = (value: string) => PIXEL_COLOUR_NAMES[value] ?? value;

export function wrongFields(state: PixelState, setup: PixelSetup) {
  const target = targetOf(setup);
  const wrong: { col: number; row: number; has: string; wants: string }[] = [];
  for (let row = 0; row < state.rows; row++)
    for (let col = 0; col < state.cols; col++)
      if (state.cells[row][col] !== target[row][col])
        wrong.push({
          col,
          row,
          has: state.cells[row][col],
          wants: target[row][col],
        });
  return { wrong, target };
}

const directions: Record<string, [number, number, string]> = {
  goUp: [0, -1, "oberen"],
  goDown: [0, 1, "unteren"],
  goLeft: [-1, 0, "linken"],
  goRight: [1, 0, "rechten"],
};

const between = (random: () => number, [min, max]: [number, number]) =>
  min + Math.floor(random() * (max - min + 1));

// ---------------------------------------------------------------- data rounds

const CODE_OF_LETTER: Record<string, number> = { ".": 0, "#": 1, r: 2, y: 3 };
const bitOf = (letter: string) => (letter === "." ? 0 : 1);
/** Runs of a row, alternating empty / painted, always beginning with an empty run (may be 0). */
export function runsOf(row: string): number[] {
  const runs: number[] = [];
  let painted = false;
  let length = 0;
  for (const letter of row) {
    if ((letter !== ".") === painted) length++;
    else {
      runs.push(length);
      painted = !painted;
      length = 1;
    }
  }
  runs.push(length);
  return runs;
}
/** Blocks of equal fields in a row; no empty first run counted. */
const blocksOf = (row: string) =>
  runsOf(row).filter((length) => length > 0).length;
const barPalette = {
  barOne: "green",
  barTwo: "blue",
  barPair: "blue",
  barScaled: "blue",
  barHoriz: "blue",
  barMax: "green",
  barSum: "blue",
  barCount: "green",
  barSort: "yellow",
} as const;

/**
 * The complete setup of a data round: canvas, pre-painted image, target,
 * read() inputs and expected output follow from `data` (the bar values or
 * the picture rows), so authored and random rounds always agree.
 */
export function pixelRound(
  mode: PixelMode,
  data: number[] | string[],
): PixelSetup {
  const random: PixelRandom = { kind: "generate", mode };
  if (mode.startsWith("bar")) {
    const values = data as number[];
    const top = Math.max(...values);
    const base = {
      rule: "bars" as const,
      colour: barPalette[mode as keyof typeof barPalette],
      random,
    };
    if (mode === "barOne")
      return {
        ...base,
        width: 3,
        // Feste Höhe: sonst verrät die Leinwand die Eingabe (Werte 1 bis 6).
        height: 7,
        start: { col: 0, row: 6 },
        bars: [values[0]],
        inputs: [values[0]],
      };
    if (mode === "barTwo")
      return {
        ...base,
        width: 2,
        height: top + 1,
        start: { col: 0, row: top },
        bars: [...values],
        inputs: [...values],
      };
    if (mode === "barPair")
      return {
        ...base,
        width: 2,
        height: top + 1,
        start: { col: 0, row: top },
        bars: [...values],
        inputs: [[...values]],
      };
    if (mode === "barHoriz")
      return {
        ...base,
        width: top + 1,
        height: values.length,
        bars: [...values],
        horizontal: true,
        inputs: [[...values]],
      };
    let bars = [...values];
    let barColours: string[] | undefined;
    let height = top + 1;
    let width = values.length;
    if (mode === "barScaled") {
      bars = values.map((value) => value / 10);
      height = Math.max(...bars) + 1;
    }
    if (mode === "barMax")
      barColours = values.map((value) => (value === top ? "red" : "green"));
    if (mode === "barSum") {
      let sum = 0;
      bars = values.map((value) => (sum += value));
      height = sum + 1;
    }
    if (mode === "barCount") {
      bars = [1, 2, 3, 4].map(
        (grade) => values.filter((value) => value === grade).length,
      );
      height = Math.max(...bars) + 1;
      width = 4;
    }
    if (mode === "barSort") bars = [...values].sort((a, b) => a - b);
    return {
      ...base,
      width,
      height,
      start: { col: 0, row: height - 1 },
      bars,
      ...(barColours ? { barColours } : {}),
      inputs: [[...values]],
    };
  }
  const rows = data as string[];
  const width = rows[0].length,
    height = rows.length;
  const base: PixelSetup = {
    width,
    height,
    rule: "picture",
    colour: "black",
    random,
  };
  const bits = rows.map((row) => [...row].map(bitOf));
  const binary = (row: number[]) => row.reduce((sum, bit) => sum * 2 + bit, 0);
  if (mode === "rowBits") return { ...base, picture: rows, inputs: [bits[0]] };
  if (mode === "imageBits") return { ...base, picture: rows, inputs: [bits] };
  if (mode === "numbersToImage")
    return { ...base, picture: rows, inputs: [bits.map(binary)] };
  if (mode === "runsDecode")
    return { ...base, picture: rows, inputs: [runsOf(rows[0])] };
  const withImage = { ...base, image: rows, picture: rows };
  if (mode === "readRow" || mode === "readImage")
    return { ...withImage, output: bits.flat() };
  if (mode === "rowNumbers") return { ...withImage, output: bits.map(binary) };
  if (mode === "runsEncode") return { ...withImage, output: runsOf(rows[0]) };
  if (mode === "colourCodes")
    return {
      ...withImage,
      output: rows.flatMap((row) =>
        [...row].map((letter) => CODE_OF_LETTER[letter] ?? 0),
      ),
    };
  // compress: blocks of equal fields per row, then the number of fields saved.
  const blocks = rows.reduce((sum, row) => sum + blocksOf(row), 0);
  return { ...withImage, output: [blocks, width * height - blocks] };
}

const bitRows = (random: () => number, width: number, height: number) => {
  for (;;) {
    const rows = Array.from({ length: height }, () =>
      Array.from({ length: width }, () => (random() < 0.5 ? "#" : ".")).join(
        "",
      ),
    );
    const all = rows.join("");
    if (all.includes("#") && all.includes(".")) return rows;
  }
};
const runRows = (
  random: () => number,
  width: number,
  height: number,
  letters = "#",
) =>
  Array.from({ length: height }, () => {
    let row = "";
    let painted = random() < 0.5;
    while (row.length < width) {
      const length = Math.min(between(random, [1, 4]), width - row.length);
      const letter = letters[Math.floor(random() * letters.length)];
      row += (painted ? letter : ".").repeat(length);
      painted = !painted;
    }
    return row;
  });

function generate(mode: PixelMode, random: () => number): PixelSetup {
  const list = (count: [number, number], value: [number, number]) =>
    Array.from({ length: between(random, count) }, () =>
      between(random, value),
    );
  switch (mode) {
    case "barOne":
      return pixelRound(mode, [between(random, [1, 6])]);
    case "barPair":
      return pixelRound(mode, [
        between(random, [1, 6]),
        between(random, [1, 6]),
      ]);
    case "barTwo":
      return pixelRound(mode, [
        between(random, [1, 6]),
        between(random, [1, 6]),
      ]);
    case "barScaled":
      return pixelRound(
        mode,
        list([3, 7], [1, 8]).map((value) => value * 10),
      );
    case "barHoriz":
      return pixelRound(mode, list([3, 6], [1, 8]));
    case "barMax":
      return pixelRound(mode, list([4, 8], [1, 7]));
    case "barSum":
      return pixelRound(mode, list([3, 5], [1, 3]));
    case "barCount":
      return pixelRound(mode, list([5, 8], [1, 4]));
    case "barSort": {
      // The list is never sorted already: the program has to swap values.
      for (;;) {
        const values = list([3, 5], [1, 5]);
        if (values.some((value, i) => i > 0 && value < values[i - 1]))
          return pixelRound(mode, values);
      }
    }
    case "rowBits":
    case "readRow":
      return pixelRound(mode, bitRows(random, between(random, [4, 8]), 1));
    case "imageBits":
      return pixelRound(
        mode,
        bitRows(random, between(random, [3, 6]), between(random, [3, 5])),
      );
    case "readImage":
      return pixelRound(
        mode,
        bitRows(random, between(random, [3, 5]), between(random, [2, 4])),
      );
    case "rowNumbers":
    case "numbersToImage":
      return pixelRound(
        mode,
        bitRows(random, between(random, [3, 5]), between(random, [3, 5])),
      );
    case "runsDecode":
    case "runsEncode":
      return pixelRound(mode, runRows(random, between(random, [8, 12]), 1));
    case "colourCodes": {
      for (;;) {
        const rows = runRows(
          random,
          between(random, [3, 5]),
          between(random, [2, 3]),
          "#ry",
        );
        const all = rows.join("");
        if (all.includes("r") && all.includes("y") && all.includes("."))
          return pixelRound(mode, rows);
      }
    }
    default:
      return pixelRound(
        mode,
        runRows(random, between(random, [6, 10]), between(random, [2, 4])),
      );
  }
}

/** Messages about the written values, without revealing the expected ones. */
function outputProblems(setup: PixelSetup, output: Value[]): string[] {
  const wanted = setup.output;
  if (!wanted) return [];
  const shown = (values: Value[]) =>
    values.map((value) => JSON.stringify(value)).join(", ");
  if (!output.length)
    return [
      "Es wurde noch nichts ausgegeben. Gib die gesuchten Werte mit „gib … aus“ (write) aus.",
    ];
  if (output.length !== wanted.length)
    return [
      `Ausgegeben: ${shown(output)}. Erwartet ${wanted.length === 1 ? "wird genau ein Wert" : `werden ${wanted.length} Werte`}, ausgegeben wurden ${output.length}. Prüfe, wie oft und an welcher Stelle „gib … aus“ läuft.`,
    ];
  const index = output.findIndex(
    (value, i) => JSON.stringify(value) !== JSON.stringify(wanted[i]),
  );
  if (index < 0) return [];
  return [
    `Ausgegeben: ${shown(output)}. Der ${index + 1}. Wert stimmt nicht. Prüfe Reihenfolge und Rechnung der Ausgabe.`,
  ];
}

export const pixel: Universe<PixelState, PixelSetup> = {
  id: "pixel",
  title: "Malroboter",
  tagline:
    "Ein Roboter malt Muster und Diagramme auf eine Leinwand aus Feldern.",
  colour: "#c2477a",
  gruppen: [
    gruppe("Fahren", "motion", "goUp", "goDown", "goLeft", "goRight", "nextField"),
    gruppe("Malen", "action", "paint", "erase"),
  ],
  commands: [
    {
      name: "goUp",
      block: "nach oben fahren",
      tooltip: "Fährt den Roboter ein Feld nach oben.",
    },
    {
      name: "goDown",
      block: "nach unten fahren",
      tooltip: "Fährt den Roboter ein Feld nach unten.",
    },
    {
      name: "goLeft",
      block: "nach links fahren",
      tooltip: "Fährt den Roboter ein Feld nach links.",
    },
    {
      name: "goRight",
      block: "nach rechts fahren",
      tooltip: "Fährt den Roboter ein Feld nach rechts.",
    },
    {
      name: "nextField",
      block: "zum nächsten Feld",
      tooltip:
        "Fährt ein Feld nach rechts, am Zeilenende an den Anfang der nächsten Zeile. Auf dem letzten Feld der Leinwand bleibt der Roboter stehen.",
    },
    {
      name: "paint",
      block: "Feld malen in %1",
      params: [
        {
          label: "Farbe",
          type: "string",
          options: PIXEL_COLOURS,
          default: "black",
        },
      ],
      tooltip:
        "Malt das Feld, auf dem der Roboter steht. Eine alte Farbe wird überdeckt.",
    },
    {
      name: "erase",
      block: "Feld löschen",
      tooltip: "Macht das Feld unter dem Roboter wieder leer.",
    },
  ],
  queries: [
    {
      name: "fieldNumber",
      block: "Zahl auf dem Feld",
      returns: "number",
      tooltip:
        "Die Zahl auf dem Feld unter dem Roboter, 0 wenn keine Zahl dort steht.",
    },
    {
      name: "isMarked",
      block: "Feld ist markiert",
      returns: "boolean",
      tooltip:
        "Wahr, wenn das Feld unter dem Roboter als „zu malen“ markiert ist.",
    },
    {
      name: "fieldColour",
      block: "Farbe des Feldes",
      returns: "string",
      tooltip:
        'Die Farbe des Feldes unter dem Roboter, zum Beispiel "red". Ein leeres Feld liefert "".',
    },
    {
      name: "column",
      block: "Spalte",
      returns: "number",
      tooltip: "Die Spalte des Roboters, ganz links ist 0.",
    },
    {
      name: "row",
      block: "Zeile",
      returns: "number",
      tooltip: "Die Zeile des Roboters, ganz oben ist 0.",
    },
    {
      name: "canvasWidth",
      block: "Breite der Leinwand",
      returns: "number",
      tooltip: "Wie viele Spalten die Leinwand hat.",
    },
    {
      name: "canvasHeight",
      block: "Höhe der Leinwand",
      returns: "number",
      tooltip: "Wie viele Zeilen die Leinwand hat.",
    },
  ],
  create: (setup) => ({
    cols: setup.width,
    rows: setup.height,
    x: setup.start?.col ?? 0,
    y: setup.start?.row ?? 0,
    cells: setup.fill
      ? Array.from({ length: setup.height }, () =>
          Array<string>(setup.width).fill(setup.fill as string),
        )
      : rowsToCells(setup.image, setup.width, setup.height),
    moves: 0,
    paints: 0,
  }),
  run(state, name, args) {
    const direction = directions[name];
    if (direction) {
      const x = state.x + direction[0],
        y = state.y + direction[1];
      if (x < 0 || y < 0 || x >= state.cols || y >= state.rows)
        throw new UniverseError(
          `Der Roboter steht schon am ${direction[2]} Rand der Leinwand (Spalte ${state.x}, Zeile ${state.y}). Prüfe, wie oft er in diese Richtung fährt.`,
          "canvas_edge",
        );
      state.x = x;
      state.y = y;
      state.moves++;
      return `Der Roboter steht auf Spalte ${x}, Zeile ${y}.`;
    }
    if (name === "nextField") {
      if (state.x < state.cols - 1) state.x++;
      else if (state.y < state.rows - 1) {
        state.x = 0;
        state.y++;
      } else
        return "Der Roboter steht schon auf dem letzten Feld der Leinwand.";
      state.moves++;
      return `Der Roboter steht auf Spalte ${state.x}, Zeile ${state.y}.`;
    }
    if (name === "paint") {
      const colour = args[0];
      if (typeof colour !== "string" || !PIXEL_COLOUR_NAMES[colour])
        throw new UniverseError(
          `Diese Farbe kenne ich nicht. Erlaubt sind: ${PIXEL_COLOURS.map(([, value]) => value).join(", ")}.`,
          "colour",
        );
      state.cells[state.y][state.x] = colour;
      state.paints++;
      return `Das Feld (${state.x}, ${state.y}) ist jetzt ${colourName(colour)}.`;
    }
    if (name === "erase") {
      state.cells[state.y][state.x] = "";
      state.paints++;
      return `Das Feld (${state.x}, ${state.y}) ist wieder leer.`;
    }
    throw new UniverseError("Diesen Malbefehl gibt es nicht.");
  },
  ask(state, name, _args, setup): Value {
    if (name === "fieldNumber") return numberAt(setup, state.x, state.y);
    if (name === "isMarked") return markedAt(setup, state.x, state.y);
    if (name === "fieldColour") return state.cells[state.y][state.x];
    if (name === "column") return state.x;
    if (name === "row") return state.y;
    if (name === "canvasWidth") return state.cols;
    if (name === "canvasHeight") return state.rows;
    throw new UniverseError("Diesen Sensor gibt es nicht.");
  },
  goal(state, setup, run) {
    const problems = outputProblems(setup, run.output);
    const { wrong } = wrongFields(state, setup);
    if (!wrong.length) return problems;
    const first = wrong[0];
    const what = first.has
      ? first.wants
        ? `dort ist ${colourName(first.has)} gemalt, es soll aber ${colourName(first.wants)} sein`
        : `dort ist ${colourName(first.has)} gemalt, das Feld soll aber leer bleiben`
      : `dort fehlt noch ${colourName(first.wants)}`;
    return [
      `${wrong.length} ${wrong.length === 1 ? "Feld stimmt" : "Felder stimmen"} noch nicht mit dem Zielbild überein. Das erste falsche Feld ist (Spalte ${first.col}, Zeile ${first.row}): ${what}.`,
      ...problems,
    ];
  },
  vary(setup, random) {
    const rule = setup.random;
    if (!rule) return setup;
    if (rule.kind === "size") {
      let width = between(random, rule.width);
      let height = rule.square ? width : between(random, rule.height);
      if (rule.odd) {
        if (height % 2 === 0) height++;
        if (rule.square) width = height;
      }
      return { ...setup, width, height };
    }
    if (rule.kind === "generate") return generate(rule.mode, random);
    if (rule.kind === "towers") {
      const width = between(random, rule.width),
        height = between(random, rule.height);
      const heights = Array.from({ length: width }, () =>
        between(random, [1, height - 1]),
      );
      return {
        ...setup,
        width,
        height,
        start: { col: 0, row: height - 1 },
        numbers: [
          ...Array.from({ length: height - 1 }, () => ".".repeat(width)),
          heights.join(""),
        ],
      };
    }
    if (rule.kind === "listTowers") {
      const width = between(random, rule.width),
        height = between(random, rule.height);
      return {
        ...setup,
        width,
        height,
        start: { col: 0, row: height - 1 },
        inputs: [
          Array.from({ length: width }, () => between(random, [0, height - 1])),
        ],
      };
    }
    return setup;
  },
  stats(state, setup) {
    const position = { label: "Position", value: `(${state.x}, ${state.y})` };
    if (setup.output) return [position];
    const total = state.cols * state.rows;
    const right = total - wrongFields(state, setup).wrong.length;
    return [{ label: "Wie im Zielbild", value: `${right} / ${total}` }, position];
  },
};
