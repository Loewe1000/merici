import type { Task } from "../engine.ts";
import { worldTasks } from "./worldTasks.ts";
import {
  BEDINGT_NEU,
  DATEN_NEU,
  MUSTER_NEU,
  NEU_VARIABEL,
  weave,
} from "./pixelTasksNeu.ts";
import {
  pixelRound,
  type PixelRandom,
  type PixelRule,
  type PixelSetup,
} from "./pixel.ts";

const setups = (...items: PixelSetup[]) => items;
/** Levels that are about reacting to an unknown world; all others show one fixed world. */
const makeVariable = (tasks: Task[], ids: string[]) => {
  for (const id of ids) {
    const task = tasks.find((item) => item.id === id);
    if (!task) throw new Error(`Unbekanntes Pixel-Level ${id}`);
    task.variableWorld = true;
  }
};
/** Tasks whose content changed after release get a higher version. */
const bumpVersions = (tasks: Task[], versions: Record<string, number>) => {
  for (const task of tasks)
    if (versions[task.id]) task.version = versions[task.id];
};
/** The authored round of a data level without a random rule: its one fixed world. */
const fixedRound = (
  mode: Parameters<typeof pixelRound>[0],
  data: Parameters<typeof pixelRound>[1],
): PixelSetup => {
  const setup = pixelRound(mode, data);
  delete setup.random;
  return setup;
};
const py = (...lines: string[]) => lines.join("\n") + "\n";

/** A line of four marked fields; the robot stands on its first field. */
const line = (
  width: number,
  height: number,
  col: number,
  row: number,
): PixelSetup => ({
  width,
  height,
  start: { col, row },
  rule: "marked",
  colour: "black",
  marked: Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) =>
      y === row && x >= col && x < col + 4 ? "#" : ".",
    ).join(""),
  ),
});

/** A canvas whose size is drawn anew each round from the given ranges. */
const sized = (
  rule: PixelRule,
  colour: string,
  [width, height]: [number, number],
  widths: [number, number],
  heights: [number, number],
  more: Partial<Extract<PixelRandom, { kind: "size" }>> = {},
): PixelSetup => ({
  width,
  height,
  rule,
  colour,
  random: { kind: "size", width: widths, height: heights, ...more },
});

const scaffoldBlocks = () => [
  "goDown",
  "goLeft",
  "goRight",
  "paint",
  "column",
  "row",
  "canvasWidth",
  "canvasHeight",
  "repeat",
  "if",
  "math",
  "logic",
];
const scaffoldCodeBlocks = () => [
  "goDown",
  "goLeft",
  "goRight",
  "fieldColour",
  "write",
  "column",
  "row",
  "canvasWidth",
  "canvasHeight",
  "repeat",
  "if",
  "math",
  "logic",
];

/** A 5 × 5 frame whose upper left corner lies on (col, row). */
const frame = (
  width: number,
  height: number,
  col: number,
  row: number,
): PixelSetup => ({
  width,
  height,
  start: { col, row },
  rule: "marked",
  colour: "black",
  marked: Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const inside = x >= col && x <= col + 4 && y >= row && y <= row + 4;
      const edge = x === col || x === col + 4 || y === row || y === row + 4;
      return inside && edge ? "#" : ".";
    }).join(""),
  ),
});

/** Column heights as numbers on the bottom row. */
/** Bars whose heights come as a list through read(). */
const listTowers = (heights: number[], height: number): PixelSetup => ({
  width: heights.length,
  height,
  start: { col: 0, row: height - 1 },
  rule: "listTowers",
  colour: "green",
  inputs: [heights],
  random: { kind: "listTowers", width: [3, 8], height: [4, 7] },
});
const towers = (heights: number[], height: number): PixelSetup => ({
  width: heights.length,
  height,
  start: { col: 0, row: height - 1 },
  rule: "towers",
  colour: "blue",
  numbers: [
    ...Array.from({ length: height - 1 }, () => ".".repeat(heights.length)),
    heights.join(""),
  ],
  random: { kind: "towers", width: [3, 7], height: [4, 7] },
});

/** Squares as [col, row, side]; the number sits on the lower left corner. */
const squares = (
  width: number,
  height: number,
  items: [number, number, number][],
): PixelSetup => {
  const rows = Array.from({ length: height }, () =>
    Array<string>(width).fill("."),
  );
  for (const [col, row, side] of items) rows[row][col] = String(side);
  return {
    width,
    height,
    rule: "squares",
    colour: "yellow",
    numbers: rows.map((row) => row.join("")),
  };
};

/** The picture for „Malen nach Zahlen“: 1 = schwarz, 2 = rot, 3 = gelb. */
const picture = (motif: string[]): PixelSetup => ({
  width: 7,
  height: 6,
  rule: "numbers",
  palette: ["", "black", "red", "yellow"],
  numbers: motif,
});

/** A picture of marked fields (rows of "#" and "."); the robot starts top left. */
const markedPicture = (rows: string[]): PixelSetup => ({
  width: rows[0].length,
  height: rows.length,
  rule: "marked",
  colour: "black",
  marked: rows,
});

/** Three squares with the sides 2, 3 and 4 in a row; the robot stands on the lower left field of the first. */
const squareRow = (
  col: number,
  row: number,
  width: number,
  height: number,
): PixelSetup => {
  const squares: [number, number][] = [
    [col, 2],
    [col + 3, 3],
    [col + 7, 4],
  ];
  return {
    width,
    height,
    start: { col, row },
    rule: "marked",
    colour: "yellow",
    marked: Array.from({ length: height }, (_, y) =>
      Array.from({ length: width }, (_, x) =>
        squares.some(
          ([c, side]) => x >= c && x < c + side && y <= row && y > row - side,
        )
          ? "#"
          : ".",
      ).join(""),
    ),
  };
};

/** Staircase canvas: `rows` rows, one column more than rows. */
const treppe = (rows: number): PixelSetup => ({
  width: rows + 1,
  height: rows,
  rule: "stairs",
  colour: "red",
});

/** A canvas of fixed size: the one world of a level. */
const canvas = (
  rule: PixelRule,
  colour: string,
  width: number,
  height: number,
  more: Partial<PixelSetup> = {},
): PixelSetup => ({ width, height, rule, colour, ...more });

const sweep = `for _ in range(canvas_height()):
    for _ in range(canvas_width()):
BODY        if column() < canvas_width() - 1:
            go_right()
    for _ in range(canvas_width() - 1):
        go_left()
    if row() < canvas_height() - 1:
        go_down()
`;
const withBody = (body: string) =>
  sweep.replace(
    "BODY",
    body
      .split("\n")
      .map((line) => (line ? `        ${line}\n` : ""))
      .join(""),
  );

/** Scaffold of the first condition: the robot visits every field, row by row, without border checks. */
export const visitAll = (body: string) =>
  `for _ in range(canvas_width() * canvas_height()):\n${body
    .split("\n")
    .map((line) => (line ? `    ${line}\n` : ""))
    .join("")}    next_field()\n`;

/** Kapitel „Muster malen“: von der Folge von Befehlen bis zu Flächen und Funktionen. */
export const pixelMuster = worldTasks("pixel", "welt-pixel", weave([
  {
    id: "pixel-erster-strich",
    title: "Der erste Strich",
    subtitle: "Befehle laufen der Reihe nach ab",
    description:
      "Die markierten Felder bilden einen Strich aus vier Feldern. Der Roboter steht auf dem Anfang des Strichs. Male den Strich schwarz. Der Roboter malt nur das Feld, auf dem er gerade steht.",
    concept: "Sequenz: Befehle laufen nacheinander ab",
    difficulty: 1,
    setups: setups(line(7, 3, 1, 1)),
    available: ["goUp", "goDown", "goLeft", "goRight", "paint"],
    starter: 'paint("black")\n',
    solution: py(
      'paint("black")',
      "go_right()",
      'paint("black")',
      "go_right()",
      'paint("black")',
      "go_right()",
      'paint("black")',
    ),
    hint: "Welcher Befehl kommt nach dem Malen, damit der Roboter auf das nächste Feld des Strichs kommt?",
    tips: [
      "Der Roboter malt nur sein eigenes Feld. Für ein weiteres Feld muss er zuerst fahren.",
      "Das Muster heißt: malen, ein Feld fahren, malen, ein Feld fahren, und so weiter.",
      "Vier Felder bedeuten vier Mal malen, dazwischen drei Mal fahren. Das letzte Feld braucht keine Fahrt mehr.",
    ],
    check: {
      prompt:
        "Der Strich hat vier Felder. Wie oft fährt der Roboter, wenn er jedes Feld einmal malt?",
      answer: "Drei Mal, denn zwischen vier Feldern liegen drei Schritte.",
      distractors: [
        "Vier Mal, denn jedes Feld braucht vorher eine Fahrt hin zu ihm.",
        "Fünf Mal, denn zum Schluss fährt er noch einen Schritt weiter.",
      ],
      explanation:
        "Der Roboter steht schon auf dem ersten Feld und malt es sofort. Danach fährt er zum zweiten, dritten und vierten Feld: drei Fahrten.",
      misconception: "Für n Felder braucht man immer n Fahrten",
    },
    maxBlocks: 8,
  },

  {
    id: "pixel-bilderrahmen",
    title: "Der Bilderrahmen",
    subtitle: "Vier Seiten, vier Schleifen",
    description:
      "Die markierten Felder bilden einen quadratischen Rahmen aus 5 mal 5 Feldern. Der Roboter startet auf der oberen linken Ecke. Male den Rahmen schwarz. Mit höchstens 14 Blöcken geht das, wenn du Wiederholungen nutzt.",
    concept: "Feste Wiederholung",
    difficulty: 2,
    setups: setups(frame(5, 5, 0, 0)),
    available: ["goUp", "goDown", "goLeft", "goRight", "paint", "repeat"],
    starter: 'paint("black")\n',
    solution:
      'for _ in range(4):\n    paint("black")\n    go_right()\nfor _ in range(4):\n    paint("black")\n    go_down()\nfor _ in range(4):\n    paint("black")\n    go_left()\nfor _ in range(4):\n    paint("black")\n    go_up()\n',
    hint: "Jede Seite des Rahmens ist vier Felder lang: malen, fahren, vier Mal.",
    tips: [
      "Der Roboter malt das Feld, auf dem er steht. Fahre erst weiter, wenn es gemalt ist.",
      "Eine Seite besteht aus „malen, einen Schritt fahren“. Das wiederholst du vier Mal.",
      "Vier Schleifen nacheinander: nach rechts, nach unten, nach links, nach oben.",
    ],
    check: {
      prompt:
        "Warum hört jede Seite nach vier Wiederholungen auf und nicht nach fünf?",
      answer:
        "Das Eckfeld gehört zur nächsten Seite, deshalb wird es dort gemalt.",
      distractors: [
        "Der Rahmen ist nur vier Felder hoch, deshalb passen fünf nicht hinein.",
        "Das Eckfeld gehört zu keiner Seite, deshalb wird es extra gemalt.",
      ],
      explanation:
        "Der Rahmen hat 16 Felder, nicht 20. Jede Ecke gehört zu genau einer Seite, sonst würde sie doppelt gemalt.",
      misconception:
        "Jede Seite braucht so viele Felder, wie sie lang ist, ohne an die Ecken zu denken",
    },
    maxBlocks: 14,
    requirements: { types: ["repeat"] },
  },

  {
    id: "pixel-zeile",
    title: "Eine ganze Zeile",
    subtitle: "Die Breite bestimmt die Wiederholungen",
    description:
      "Male die oberste Zeile der Leinwand blau, von einem Rand bis zum anderen. Der Roboter startet oben links. Die Leinwand ist in jeder Runde anders breit. Den Sensor „Breite der Leinwand“ findest du bei den Bausteinen. Mit höchstens 8 Blöcken geht das.",
    concept: "Wiederholung mit Zähler aus einem Sensor",
    difficulty: 2,
    setups: setups(
      sized("topRow", "blue", [6, 3], [3, 9], [2, 4]),
      sized("topRow", "blue", [4, 2], [3, 9], [2, 4]),
      sized("topRow", "blue", [9, 4], [3, 9], [2, 4]),
    ),
    available: [
      "goDown",
      "goLeft",
      "goRight",
      "paint",
      "canvasWidth",
      "repeat",
      "math",
    ],
    starter: "",
    solution: py(
      "for _ in range(canvas_width() - 1):",
      '    paint("blue")',
      "    go_right()",
      'paint("blue")',
    ),
    hint: "Wie viele Schritte liegen zwischen dem ersten und dem letzten Feld einer Zeile?",
    tips: [
      "Der Sensor „Breite der Leinwand“ zeigt, wie viele Felder die Zeile hat. Er ändert sich von Runde zu Runde.",
      "Wiederhole „malen, ein Feld nach rechts fahren“. Rechne die Anzahl aus der Breite aus.",
      "Bei einer Breite von 6 sind es 5 Fahrten. Das letzte Feld malst du nach der Schleife.",
    ],
    check: {
      prompt:
        "Die Leinwand ist 6 Felder breit. Wie oft darf der Roboter nach rechts fahren, ohne an den Rand zu stoßen?",
      answer:
        "Fünf Mal, denn vom ersten zum sechsten Feld sind es fünf Schritte.",
      distractors: [
        "Sechs Mal, denn jedes der sechs Felder braucht einen eigenen Schritt.",
        "Sieben Mal, denn zum Schluss fährt er noch ein Feld über das Ende.",
      ],
      explanation:
        "Der Roboter beginnt auf dem ersten Feld. Bis zum letzten sind es immer „Breite minus 1“ Schritte. Ein weiterer Schritt würde über den Rand führen.",
      misconception:
        "Die Zahl der Schritte ist so groß wie die Zahl der Felder",
    },
    maxBlocks: 8,
    requirements: { types: ["repeat"], extraRounds: 2 },
  },

  {
    id: "pixel-winkel",
    title: "Der Winkel",
    subtitle: "Zwei Wege, ein gemeinsames Eckfeld",
    description:
      "Male einen roten Winkel: die ganze linke Spalte und die ganze unterste Zeile. Der Roboter startet oben links. Die Leinwand ist in jeder Runde anders groß. Das Eckfeld unten links gehört zu beiden Schenkeln.",
    concept: "Zwei Wiederholungen mit verschiedenen Richtungen",
    difficulty: 2,
    setups: setups(
      sized("lShape", "red", [5, 4], [3, 8], [3, 6]),
      sized("lShape", "red", [3, 3], [3, 8], [3, 6]),
      sized("lShape", "red", [7, 5], [3, 8], [3, 6]),
    ),
    available: [
      "goUp",
      "goDown",
      "goLeft",
      "goRight",
      "paint",
      "canvasWidth",
      "canvasHeight",
      "repeat",
      "math",
    ],
    starter: "",
    solution: py(
      "for _ in range(canvas_height() - 1):",
      '    paint("red")',
      "    go_down()",
      "for _ in range(canvas_width() - 1):",
      '    paint("red")',
      "    go_right()",
      'paint("red")',
    ),
    hint: "Welche Strecke legt der Roboter zuerst zurück, und wo steht er danach?",
    tips: [
      "Der Winkel besteht aus zwei geraden Strecken. Für jede brauchst du eine eigene Wiederholung.",
      "Erst nach unten, bis zur Ecke, dann nach rechts. Beide Anzahlen hängen von der Leinwand ab.",
      "Zuerst „Höhe minus 1“ Mal malen und nach unten fahren, dann „Breite minus 1“ Mal malen und nach rechts fahren. Das letzte Feld malst du danach.",
    ],
    check: {
      prompt:
        "Die Leinwand ist 4 Felder breit und 3 Felder hoch. Wie viele Felder gehören zum Winkel?",
      answer: "Sechs, denn die Ecke zählt für beide Schenkel nur einmal.",
      distractors: [
        "Sieben, denn die Ecke gehört zu beiden Schenkeln und zählt doppelt.",
        "Zwölf, denn der Winkel besteht aus Breite mal Höhe vielen Feldern.",
      ],
      explanation:
        "Die linke Spalte hat 3 Felder, die untere Zeile 4. Das Eckfeld liegt in beiden, wird aber nur einmal gemalt: 3 + 4 − 1 = 6.",
      misconception:
        "Ein Feld, das in zwei Strecken liegt, wird doppelt gezählt",
    },
    maxBlocks: 12,
    requirements: { types: ["repeat"], extraRounds: 2 },
  },

  {
    id: "pixel-rahmen-leinwand",
    title: "Rahmen um die Leinwand",
    subtitle: "Vorhersage und Fehlersuche: Das Programm stößt an den Rand",
    description:
      "Das Programm im Editor soll den Rand der ganzen Leinwand schwarz malen. Sage zuerst voraus, was beim Ausführen passiert (Verständnisfrage unten), und führe es dann aus. Der Roboter startet oben links, die Leinwand ist 6 Felder breit und 5 hoch. Finde den Fehler und bessere ihn aus.",
    concept: "Fehlersuche: Zählung an den Rändern",
    difficulty: 3,
    setups: setups(canvas("frame", "black", 6, 5)),
    available: ["goUp", "goDown", "goLeft", "goRight", "paint", "repeat"],
    starter: py(
      "for _ in range(6):",
      '    paint("black")',
      "    go_right()",
      "for _ in range(5):",
      '    paint("black")',
      "    go_down()",
      "for _ in range(6):",
      '    paint("black")',
      "    go_left()",
      "for _ in range(5):",
      '    paint("black")',
      "    go_up()",
    ),
    solution: py(
      "for _ in range(5):",
      '    paint("black")',
      "    go_right()",
      "for _ in range(4):",
      '    paint("black")',
      "    go_down()",
      "for _ in range(5):",
      '    paint("black")',
      "    go_left()",
      "for _ in range(4):",
      '    paint("black")',
      "    go_up()",
    ),
    hint: "Lies die Fehlermeldung genau: Wo steht der Roboter, wenn sie erscheint, und was wollte er tun?",
    tips: [
      "Die Meldung nennt den Rand, an dem der Roboter stehen bleibt. Danach wollte er noch einen Schritt weiter.",
      "Jede Seite hat ein Feld mehr, als der Roboter Schritte braucht. Prüfe die Anzahl in jeder der vier Schleifen.",
      "Zähle für die obere Seite die Schritte von Ecke zu Ecke und vergleiche sie mit der Zahl in der Schleife. Prüfe die anderen drei Seiten genauso.",
    ],
    check: {
      prompt:
        "Das Startprogramm läuft auf einer Leinwand mit 6 Spalten und 5 Zeilen. Was passiert, wenn die erste Schleife zu Ende ist?",
      answer:
        "Der Roboter fährt über den rechten Rand hinaus und das Programm bricht ab.",
      distractors: [
        "Der Roboter malt das Eckfeld doppelt, das Bild bleibt aber richtig.",
        "Der Roboter bleibt am rechten Rand stehen und malt dort noch einmal.",
      ],
      explanation:
        "Die erste Schleife malt sechs Felder und fährt danach noch einmal nach rechts, obwohl die Leinwand dort endet. Fährt der Roboter am Rand weiter, meldet die Welt einen Fehler und das Programm endet. Jede Schleife darf nur so oft laufen, wie es Schritte bis zur Ecke gibt.",
      misconception: "Ein Schritt über den Rand wird einfach ignoriert",
    },
    maxBlocks: 16,
    requirements: { types: ["repeat"] },
  },

  {
    id: "pixel-flaeche",
    title: "Alles ausmalen",
    subtitle: "Zeile für Zeile, verschachtelt",
    description:
      "Male die ganze Leinwand gelb aus. Der Roboter startet oben links. Die Leinwand ist 5 Felder breit und 3 hoch. Eine Zeile malst du, indem du darin entlangfährst. Danach muss der Roboter wieder an den Anfang einer Zeile, ehe er eine Zeile tiefer geht.",
    concept: "Verschachtelte Wiederholung: Zeilen aus Feldern",
    difficulty: 3,
    setups: setups(canvas("full", "yellow", 5, 3)),
    available: ["goUp", "goDown", "goLeft", "goRight", "paint", "repeat"],
    starter: "",
    solution: py(
      'paint("yellow")',
      "for _ in range(4):",
      "    go_right()",
      '    paint("yellow")',
      "for _ in range(4):",
      "    go_left()",
      "for _ in range(2):",
      "    go_down()",
      '    paint("yellow")',
      "    for _ in range(4):",
      "        go_right()",
      '        paint("yellow")',
      "    for _ in range(4):",
      "        go_left()",
    ),
    hint: "Eine Zeile ist ein kleines Programm für sich. Wie oft brauchst du es?",
    tips: [
      "Schreibe zuerst nur das Programm für die oberste Zeile, mit Rückweg an den Zeilenanfang.",
      "Die ganze Fläche ist dieses Zeilenprogramm, wiederholt für jede weitere Zeile, jeweils nach einer Fahrt nach unten.",
      "Die oberste Zeile malst du einmal, danach noch 2-mal: nach unten fahren, die Zeile malen, zurück an den Anfang.",
    ],
    check: {
      prompt:
        "Warum fährt der Roboter nach jeder gemalten Zeile zurück an den Zeilenanfang?",
      answer:
        "Die nächste Zeile soll am Anfang beginnen und nicht am rechten Rand.",
      distractors: [
        "Sonst würde er über den unteren Rand der Leinwand hinausfahren.",
        "Gemalte Felder werden erst nach der Rückfahrt gespeichert.",
      ],
      explanation:
        "Nach der Zeile steht der Roboter am rechten Ende. Fährt er nach unten, müsste die nächste Zeile von rechts nach links gemalt werden. Mit dem Rückweg bleibt der Ablauf in jeder Zeile gleich.",
      misconception:
        "Die Rückfahrt gehört nicht zur Zeile, sondern ist nur Zierde",
    },
    maxBlocks: 22,
    requirements: { types: ["repeat"], nested: true },
  },

  {
    id: "pixel-streifen-zeilen",
    title: "Waagerechte Streifen",
    subtitle: "Jede zweite Zeile, ohne Bedingung",
    description:
      "Male jede zweite Zeile blau, beginnend mit der obersten. Die Leinwand ist 8 Felder breit und hat 7 Zeilen. Der Roboter startet oben links. Dazwischen bleibt je eine Zeile leer.",
    concept:
      "Wiederholung eines Blocks aus Zeile malen und Zeilen überspringen",
    difficulty: 4,
    setups: setups(canvas("rowStripes", "blue", 8, 7)),
    available: ["goDown", "goLeft", "goRight", "paint", "repeat"],
    starter: "",
    solution: py(
      "for _ in range(3):",
      '    paint("blue")',
      "    for _ in range(7):",
      "        go_right()",
      '        paint("blue")',
      "    for _ in range(7):",
      "        go_left()",
      "    go_down()",
      "    go_down()",
      'paint("blue")',
      "for _ in range(7):",
      "    go_right()",
      '    paint("blue")',
    ),
    hint: "Welches Stück wiederholt sich: Eine gemalte Zeile samt Rückweg, dann zwei Zeilen tiefer?",
    tips: [
      "Das Muster heißt: Zeile malen, zwei Zeilen tiefer, wieder eine Zeile malen, und so weiter.",
      "Bei 7 Zeilen sind es 4 Streifen. Drei davon holst du aus einer Schleife, den letzten malst du danach, ohne weiter nach unten zu fahren.",
      "Die Schleife läuft 3-mal: Zeile malen, zurück an den Anfang, zweimal nach unten. Danach folgt die letzte Zeile.",
    ],
    check: {
      prompt:
        "Die Leinwand ist 7 Zeilen hoch. Wie viele Streifen werden gemalt?",
      answer: "Vier Streifen, denn gemalt werden die Zeilen 0, 2, 4 und 6.",
      distractors: [
        "Drei Streifen, denn sieben geteilt durch zwei ergibt abgerundet drei.",
        "Sieben Streifen, denn jede Zeile bekommt einen eigenen Streifen.",
      ],
      explanation:
        "Es werden die Zeilen 0, 2, 4 und 6 gemalt. Das ist einer mehr, als zweimal nach unten gefahren wird: Die Schleife deckt drei davon ab, der vierte folgt danach.",
      misconception:
        "Die Anzahl der Streifen ist die halbe Zeilenzahl, abgerundet",
    },
    maxBlocks: 24,
    requirements: { types: ["repeat"], nested: true },
  },

  {
    id: "pixel-rahmen-im-rahmen",
    title: "Rahmen im Rahmen",
    subtitle: "Eine Funktion mit mehreren Parametern",
    role: "transfer",
    description:
      "Male zwei Rahmen ineinander. Beide sind schwarz. Die Leinwand ist 7 Felder breit und 6 hoch. Der äußere Rahmen liegt am Rand der Leinwand, der innere ein Feld weiter innen. Der Roboter startet oben links. Schreibe eine Funktion „rahmen“ mit den Parametern „breite“ und „hoehe“ und rufe sie zweimal auf.",
    concept: "Funktion mit mehreren Parametern, wiederverwendet",
    difficulty: 4,
    setups: setups(canvas("doubleFrame", "black", 7, 6, { colour2: "black" })),
    available: [
      "goUp",
      "goDown",
      "goLeft",
      "goRight",
      "paint",
      "canvasWidth",
      "canvasHeight",
      "repeat",
      "math",
      "set",
      "define",
      "call",
    ],
    starter: "",
    solution: py(
      "def rahmen(breite, hoehe):",
      "    for _ in range(breite - 1):",
      '        paint("black")',
      "        go_right()",
      "    for _ in range(hoehe - 1):",
      '        paint("black")',
      "        go_down()",
      "    for _ in range(breite - 1):",
      '        paint("black")',
      "        go_left()",
      "    for _ in range(hoehe - 1):",
      '        paint("black")',
      "        go_up()",
      "",
      "rahmen(canvas_width(), canvas_height())",
      "go_right()",
      "go_down()",
      "rahmen(canvas_width() - 2, canvas_height() - 2)",
    ),
    hint: "Der innere Rahmen ist ein kleinerer Rahmen, der ein Feld weiter innen beginnt. Was ändert sich beim Aufruf?",
    tips: [
      "Schreibe erst die Funktion für einen Rahmen beliebiger Größe. Prüfe sie mit dem äußeren Rahmen.",
      "Der Roboter muss nach dem ersten Rahmen wieder auf der Startecke stehen. Fahre ihn dann ein Feld nach rechts und eines nach unten.",
      "Der innere Rahmen ist zwei Felder schmaler und zwei Felder niedriger: Rufe „rahmen“ mit „Breite minus 2“ und „Höhe minus 2“ auf.",
    ],
    check: {
      prompt:
        "Der äußere Rahmen ist 7 Felder breit. Welche Breite bekommt der innere Rahmen?",
      answer: "Fünf Felder, denn links und rechts fehlt je ein Feld.",
      distractors: [
        "Sechs Felder, denn nur auf einer Seite rückt der Rahmen ein.",
        "Drei Felder, denn der Rahmen halbiert sich, wenn er weiter innen liegt.",
      ],
      explanation:
        "Der innere Rahmen beginnt ein Feld weiter rechts und endet ein Feld früher. Damit ist er um 2 schmaler. Mit Parametern rufst du dieselbe Funktion mit anderen Werten auf.",
      misconception: "Der innere Rahmen ist nur um ein Feld kleiner",
    },
    requirements: { types: ["define", "repeat"], parameter: true },
  },

  {
    id: "pixel-quadrate-reihe",
    title: "Drei Quadrate in einer Reihe",
    subtitle: "Eine Funktion, dreimal mit anderem Wert",
    role: "transfer",
    description:
      "Male drei gelbe Quadrate nebeneinander: Die Seitenlängen sind 2, 3 und 4, zwischen zwei Quadraten liegt eine freie Spalte. Der Roboter startet auf dem Feld unten links im ersten Quadrat. Schreibe eine Funktion „quadrat“ mit dem Parameter „seite“ und rufe sie dreimal auf. Nach einem Quadrat soll der Roboter wieder unten links in diesem Quadrat stehen.",
    concept: "Funktion mit Parameter, dreimal mit anderem Wert aufgerufen",
    difficulty: 4,
    setups: setups(squareRow(0, 4, 12, 5)),
    available: [
      "goUp",
      "goDown",
      "goLeft",
      "goRight",
      "paint",
      "repeat",
      "set",
      "define",
      "call",
    ],
    starter: "",
    solution: py(
      "def quadrat(seite):",
      "    for _ in range(seite):",
      "        for _ in range(seite):",
      '            paint("yellow")',
      "            go_right()",
      "        for _ in range(seite):",
      "            go_left()",
      "        go_up()",
      "    for _ in range(seite):",
      "        go_down()",
      "",
      "quadrat(2)",
      "for _ in range(3):",
      "    go_right()",
      "quadrat(3)",
      "for _ in range(4):",
      "    go_right()",
      "quadrat(4)",
    ),
    hint: "Das Quadrat wächst nach rechts und nach oben. Wo muss der Roboter nach dem Aufruf stehen, damit die nächste Fahrt passt?",
    tips: [
      "Schreibe zuerst die Funktion für ein Quadrat beliebiger Seitenlänge und prüfe sie gedanklich für die Seitenlänge 2.",
      "Eine Zeile des Quadrats: „seite“-mal malen und nach rechts fahren, dann zurück und eine Zeile höher. Danach fährt der Roboter „seite“-mal nach unten.",
      "Rufe quadrat(2) auf, fahre 3 Felder nach rechts, rufe quadrat(3) auf, fahre 4 Felder nach rechts und rufe quadrat(4) auf.",
    ],
    check: {
      prompt:
        "Warum sollte die Funktion den Roboter am Ende wieder auf das Feld unten links zurückbringen?",
      answer:
        "Jeder Aufruf geht davon aus, dass der Roboter unten links beginnt.",
      distractors: [
        "Sonst würde die Funktion das Quadrat nicht vollständig malen.",
        "Der Roboter muss am Ende immer auf dem Startfeld der Leinwand stehen.",
      ],
      explanation:
        "Die Funktion malt von ihrer Startposition aus nach rechts und nach oben. Kehrt sie zurück, kann die Reihe mit festen Fahrten weitergehen. Bliebe der Roboter oben stehen, läge jedes weitere Quadrat zu hoch.",
      misconception:
        "Wo der Roboter nach einem Aufruf steht, spielt keine Rolle",
    },
    requirements: { types: ["define", "repeat"], parameter: true },
  },

  {
    id: "pixel-treppe",
    title: "Die Treppe",
    subtitle: "Die innere Schleife hängt von der äußeren ab",
    role: "challenge",
    description:
      "Male eine Treppe aus roten Feldern, linksbündig: Die oberste Zeile hat 1 Feld, die zweite 2, die dritte 3 und so weiter bis zur untersten Zeile. Der Roboter startet oben links. Die Leinwand ist 5 Zeilen hoch und 6 Spalten breit. Die Länge der Zeilen wächst von Zeile zu Zeile um eins. Merke sie dir in einer Variablen.",
    concept: "Wiederholung, deren Anzahl sich mit einer Variablen ändert",
    difficulty: 5,
    setups: setups(treppe(5)),
    available: [
      "goDown",
      "goLeft",
      "goRight",
      "paint",
      "canvasHeight",
      "repeat",
      "set",
      "math",
    ],
    solution: py(
      "laenge = 1",
      "for _ in range(canvas_height() - 1):",
      "    for _ in range(laenge):",
      '        paint("red")',
      "        go_right()",
      "    for _ in range(laenge):",
      "        go_left()",
      "    go_down()",
      "    laenge = laenge + 1",
      "for _ in range(laenge):",
      '    paint("red")',
      "    go_right()",
    ),
    hint: "Was ändert sich von Zeile zu Zeile, und was bleibt gleich?",
    tips: [
      "Außen läuft eine Wiederholung über die Zeilen. Innen malst du die Felder einer Zeile.",
      "Zeile 1 hat 1 Feld, Zeile 2 hat 2 Felder. Lege eine Variable an, die mit 1 beginnt und nach jeder Zeile um 1 größer wird.",
      "Pro Zeile: so oft malen und nach rechts fahren, wie die Variable sagt, genauso oft zurück nach links, eine Zeile nach unten, Variable um 1 erhöhen. Die letzte Zeile malst du nach der Schleife, ohne weiter nach unten zu fahren.",
    ],
    check: {
      prompt:
        "Eine Treppe hat 4 Zeilen. Wie oft wird „Feld malen“ insgesamt ausgeführt?",
      answer:
        "10 Mal, denn die Zeilen haben der Reihe nach 1, 2, 3 und 4 Felder.",
      distractors: [
        "16 Mal, denn es gibt vier Zeilen mit jeweils vier Feldern.",
        "4 Mal, denn die äußere Wiederholung malt in jedem Durchlauf ein Feld.",
      ],
      explanation:
        "Die innere Schleife läuft in jeder Zeile anders oft, weil ihre Grenze vom Zähler der äußeren Schleife abhängt. Insgesamt sind es 1 + 2 + 3 + 4 Durchläufe.",
      misconception:
        "Die innere Schleife läuft in jeder Runde der äußeren gleich oft",
    },
    requirements: { types: ["repeat", "set"], nested: true },
  },
], MUSTER_NEU));
makeVariable(pixelMuster, ["pixel-zeile", "pixel-winkel"]);
bumpVersions(pixelMuster, {
  "pixel-erster-strich": 2,
  "pixel-bilderrahmen": 2,
  "pixel-quadrate-reihe": 2,
  "pixel-zaun": 2,
  "pixel-plus-funktion": 2,
  "pixel-balken-funktion": 2,
  "pixel-rechtecke": 2,
});

/** Kapitel „Koordinaten und Bedingungen“: Spalte und Zeile entscheiden über die Farbe. */
export const pixelBedingt = worldTasks("pixel", "welt-pixel-bedingt", weave([
  {
    id: "pixel-markierte-felder",
    title: "Markierte Felder malen",
    subtitle: "Die erste Bedingung: ist das Feld markiert?",
    description:
      "Male alle markierten Felder schwarz, die anderen bleiben leer. Die Leinwand ist 7 Felder breit und 6 hoch. Der Roboter fährt schon mit „zum nächsten Feld“ über alle 42 Felder, Zeile für Zeile. Ergänze, wann er malt. Der Sensor „Feld ist markiert“ ist wahr oder falsch; „wenn … dann“ führt seine Befehle nur bei „wahr“ aus.",
    concept: "Einfache Bedingung mit einem Wahr-oder-falsch-Sensor",
    difficulty: 1,
    setups: setups(
      markedPicture([
        ".##.##.",
        "#######",
        "#######",
        ".#####.",
        "..###..",
        "...#...",
      ]),
    ),
    available: ["nextField", "paint", "repeat", "if", "isMarked"],
    starter: "for _ in range(42):\n    next_field()\n",
    solution:
      'for _ in range(42):\n    if is_marked():\n        paint("black")\n    next_field()\n',
    hint: "Was liefert der Sensor, wenn das Feld nicht markiert ist?",
    tips: [
      "Der Roboter besucht jedes Feld genau einmal. Entscheide dort für jedes Feld, ob es gemalt wird.",
      "Der Sensor „Feld ist markiert“ ist wahr oder falsch. Die Bedingung führt ihre Befehle nur aus, wenn er wahr ist.",
      "Setze in die Wiederholung vor „zum nächsten Feld“ den Block „wenn … dann“. Welcher Sensor gehört in die Bedingung, und was soll dann passieren?",
    ],
    check: {
      prompt:
        "Der Roboter steht auf einem Feld ohne Markierung. Was passiert mit den Befehlen in der Bedingung?",
      answer: "Sie werden übersprungen, denn die Bedingung ist falsch.",
      distractors: [
        "Sie laufen trotzdem, denn jedes besuchte Feld wird gemalt.",
        "Das Programm bricht ab, weil kein Wert vorliegt.",
      ],
      explanation:
        "Der Sensor liefert für jedes Feld wahr oder falsch. Bei falsch werden die Befehle der Bedingung übersprungen, und das Feld bleibt leer. Der Roboter besucht trotzdem jedes Feld.",
      misconception: "Eine Bedingung führt ihre Befehle bei jedem Feld aus",
    },
    maxBlocks: 5,
    requirements: { types: ["repeat", "if"] },
  },

  {
    id: "pixel-diagonale",
    title: "Die Diagonale",
    subtitle: "Spalte gleich Zeile",
    description:
      "Male die Diagonale von oben links nach unten rechts rot: alle Felder, bei denen Spalte und Zeile dieselbe Nummer haben (ganz links und ganz oben ist es die 0). Der Roboter fährt schon mit „zum nächsten Feld“ über alle 25 Felder. Ergänze, wann er malt.",
    concept: "Bedingung mit Vergleich zweier Sensorwerte",
    difficulty: 2,
    setups: setups(canvas("diagonal", "red", 5, 5)),
    available: [...scaffoldBlocks(), "nextField"],
    starter: py("for _ in range(25):", "    next_field()"),
    solution: py(
      "for _ in range(25):",
      "    if column() == row():",
      '        paint("red")',
      "    next_field()",
    ),
    hint: "Welche Felder haben in Spalte und Zeile dieselbe Nummer?",
    tips: [
      "Schreibe ein paar Felder der Diagonale auf: Spalte und Zeile, zum Beispiel (0, 0) und (1, 1).",
      "Vergleiche die beiden Sensorwerte „Spalte“ und „Zeile“ miteinander.",
      "Setze in die Wiederholung vor „zum nächsten Feld“ den Block „wenn … dann“ mit „Feld malen in rot“. Welche zwei Sensorwerte vergleichst du in der Bedingung?",
    ],
    check: {
      prompt:
        "Die Leinwand ist 5 Felder breit und 5 hoch. Wie viele Felder malt der Roboter?",
      answer: "Fünf, denn nur (0, 0) bis (4, 4) haben gleiche Nummern.",
      distractors: [
        "Zehn, denn für jedes Feld der Diagonale wird auch das Spiegelbild gemalt.",
        "Fünfundzwanzig, denn die Bedingung wird an jedem Feld geprüft und gemalt.",
      ],
      explanation:
        "Die Bedingung wird zwar an allen 25 Feldern geprüft, sie trifft aber nur zu, wenn Spalte und Zeile gleich sind. Das sind die fünf Felder der Diagonale.",
      misconception:
        "Gemalt wird an jedem Feld, an dem die Bedingung geprüft wird",
    },
    maxBlocks: 4,
    requirements: { types: ["repeat", "if"] },
  },

  {
    id: "pixel-senkrechte-streifen",
    title: "Senkrechte Streifen",
    subtitle: "Die Spalte entscheidet",
    description:
      "Male senkrechte rote Streifen: Die erste, dritte, fünfte Spalte und so weiter werden rot, die Spalten dazwischen bleiben leer. Die Leinwand ist 7 Felder breit und 3 hoch. Der Roboter fährt schon Zeile für Zeile über die Leinwand. Ergänze, wann er malt. Neu ist der Rest einer Teilung (Modulo): Teilst du durch 2, ist der Rest 0 oder 1.",
    concept: "Bedingung mit Spaltennummer und Rest (Modulo)",
    difficulty: 2,
    setups: setups(canvas("colStripes", "red", 7, 3)),
    available: scaffoldBlocks(),
    starter: withBody(""),
    solution: withBody('if column() % 2 == 0:\n    paint("red")\n'),
    hint: "Welche Spaltennummern haben nach der Teilung durch 2 denselben Rest?",
    tips: [
      "Das Gerüst besucht jedes Feld genau einmal. Entscheide dort für jedes Feld, ob es gemalt wird.",
      "Der Rest bei der Teilung durch 2 ist 0 oder 1 und wechselt von Spalte zu Spalte. Daran erkennst du jede zweite Spalte.",
      "Setze in den Rumpf: Wenn der Rest von „Spalte“ geteilt durch 2 gleich 0 ist, male das Feld rot.",
    ],
    check: {
      prompt:
        "Gemalt wird, wenn der Rest der Spaltennummer bei Teilung durch 2 gleich 0 ist. In welchen Spalten ist das so?",
      answer: "In den Spalten 0, 2, 4 und so weiter, denn dort ist der Rest 0.",
      distractors: [
        "In den Spalten 2, 4, 6 und so weiter, denn die Zählung beginnt bei 1.",
        "In den Spalten 1, 3, 5 und so weiter, denn dort ist der Rest 0.",
      ],
      explanation:
        "Die Spalten werden ab 0 gezählt. Gerade Nummern lassen bei Teilung durch 2 den Rest 0, ungerade den Rest 1. Darum wird die erste Spalte (Nummer 0) gemalt.",
      misconception: "Die Zählung der Spalten beginnt bei 1",
    },
    requirements: { types: ["repeat", "if"] },
  },

  {
    id: "pixel-schachbrett",
    title: "Schachbrett",
    subtitle: "Verschachtelte Schleifen und Modulo",
    description:
      "Male ein Schachbrett: Alle Felder, bei denen Spalte plus Zeile gerade ist, werden schwarz, die anderen bleiben leer. Die Leinwand ist 6 Felder breit und 4 hoch. Der Roboter fährt schon Zeile für Zeile über die Leinwand. Ergänze, wann er malt.",
    concept: "Bedingung mit Rest (Modulo) in einem vorgegebenen Zeilengerüst",
    difficulty: 2,
    setups: setups(canvas("checker", "black", 6, 4)),
    available: [
      "goDown",
      "goLeft",
      "goRight",
      "paint",
      "column",
      "row",
      "canvasWidth",
      "canvasHeight",
      "repeat",
      "while",
      "if",
      "math",
      "logic",
    ],
    starter: withBody(""),
    solution:
      'for _ in range(canvas_height()):\n    for _ in range(canvas_width()):\n        if (column() + row()) % 2 == 0:\n            paint("black")\n        if column() < canvas_width() - 1:\n            go_right()\n    for _ in range(canvas_width() - 1):\n        go_left()\n    if row() < canvas_height() - 1:\n        go_down()\n',
    hint: "Der Roboter malt nur das Feld, auf dem er gerade steht. Entscheide für jedes Feld neu.",
    tips: [
      "Das Gerüst besucht jedes Feld genau einmal. Überlege, an welcher Stelle darin du entscheidest, ob gemalt wird.",
      "Ein Feld ist schwarz, wenn die Summe aus Spalte und Zeile gerade ist. Gerade heißt: Rest 0 bei Teilung durch 2.",
      "Setze in den Rumpf eine Bedingung: Wenn der Rest von „Spalte + Zeile“ geteilt durch 2 gleich 0 ist, male das Feld schwarz.",
    ],
    check: {
      prompt: "Das Feld in Spalte 3 und Zeile 2: Wird es schwarz?",
      answer: "Nein, denn 5 ist ungerade, der Rest bei Teilung durch 2 ist 1.",
      distractors: [
        "Ja, denn die Summe 5 ist ungleich 0 und damit hat das Feld eine Farbe.",
        "Ja, denn der Rest 1 bei Teilung durch 2 steht für ein schwarzes Feld.",
      ],
      explanation:
        "Der Rest bei Teilung durch 2 ist immer 0 oder 1. Er wechselt von Feld zu Feld, und genau dieser Wechsel ergibt das Schachbrettmuster.",
      misconception: "Der Rest einer Teilung kann größer als der Teiler sein",
    },
    requirements: { types: ["repeat", "if"] },
  },

  {
    id: "pixel-rand-bedingung",
    title: "Rand per Bedingung",
    subtitle: "Fehlersuche: „und“ oder „oder“?",
    description:
      "Male den Rand der Leinwand schwarz: alle Felder in der obersten und der untersten Zeile sowie in der ersten und der letzten Spalte. Das Innere bleibt leer. Das Programm im Editor malt aber nichts. Finde den Fehler in der Bedingung. Die Leinwand ist 6 Felder breit und 5 hoch.",
    concept: "Logische Verknüpfung: Bedingungen mit „oder“",
    difficulty: 3,
    setups: setups(canvas("frame", "black", 6, 5)),
    available: scaffoldBlocks(),
    starter: withBody(
      'if column() == 0 and column() == canvas_width() - 1 and row() == 0 and row() == canvas_height() - 1:\n    paint("black")\n',
    ),
    solution: withBody(
      'if column() == 0 or column() == canvas_width() - 1 or row() == 0 or row() == canvas_height() - 1:\n    paint("black")\n',
    ),
    hint: "Muss ein Feld alle vier Bedingungen erfüllen oder reicht eine?",
    tips: [
      "Frage dich: Kann ein Feld gleichzeitig ganz links und ganz rechts liegen?",
      "Ein Randfeld liegt links oder rechts oder oben oder unten. Es muss nur eine dieser Bedingungen erfüllen.",
      "Ersetze „und“ durch „oder“ zwischen den vier Vergleichen.",
    ],
    check: {
      prompt:
        "Warum malt die Bedingung mit „und“ zwischen allen vier Vergleichen auf einer großen Leinwand kein einziges Feld?",
      answer: "Kein Feld liegt gleichzeitig links, rechts, oben und unten.",
      distractors: [
        "Bei „und“ prüft der Roboter jedes Feld nur ein einziges Mal.",
        "Die Bedingung gilt für das Innere der Leinwand und nicht für den Rand.",
      ],
      explanation:
        "„Und“ verlangt, dass alle Teilbedingungen zugleich stimmen. Ein Randfeld erfüllt aber immer nur einen Teil davon. Mit „oder“ genügt es, wenn eine Bedingung stimmt.",
      misconception: "„und“ und „oder“ sind in Bedingungen austauschbar",
    },
    requirements: { types: ["repeat", "if"] },
  },

  {
    id: "pixel-malen-nach-zahlen",
    title: "Malen nach Zahlen",
    subtitle: "Die Zahl bestimmt die Farbe",
    description:
      "Auf der Leinwand stehen Zahlen: 1 bedeutet schwarz, 2 rot und 3 gelb. Felder ohne Zahl bleiben leer. Der Roboter fährt schon Zeile für Zeile über die Leinwand. Ergänze, was er an jedem Feld malen soll. Den Sensor „Zahl auf dem Feld“ gibt es neu.",
    concept: "Bedingung nach einem Sensorwert",
    difficulty: 3,
    setups: setups(
      picture([
        ".11.11.",
        "1322221",
        "1222221",
        ".12221.",
        "..121..",
        "...1...",
      ]),
    ),
    available: [
      "goDown",
      "goLeft",
      "goRight",
      "paint",
      "fieldNumber",
      "column",
      "row",
      "canvasWidth",
      "canvasHeight",
      "repeat",
      "if",
      "math",
      "logic",
    ],
    starter: withBody('if field_number() == 1:\n    paint("black")\n'),
    solution: withBody(
      'if field_number() == 1:\n    paint("black")\nif field_number() == 2:\n    paint("red")\nif field_number() == 3:\n    paint("yellow")\n',
    ),
    hint: "In der inneren Schleife brauchst du für jede Zahl eine eigene Bedingung.",
    tips: [
      "„Zahl auf dem Feld“ liefert die Zahl unter dem Roboter, bei einem leeren Feld 0.",
      "Eine Bedingung pro Zahl: Wenn „Zahl auf dem Feld“ gleich 2 ist, dann male rot.",
      "Setze die drei Bedingungen in die innere Schleife, vor das Weiterfahren.",
    ],
    check: {
      prompt:
        "Du fragst nur auf 1 und 2. Das Motiv enthält auch eine 3. Was passiert auf dem Feld mit der 3?",
      answer: "Keine Bedingung trifft zu, also bleibt das Feld leer.",
      distractors: [
        "Der Roboter malt es in der Farbe des Feldes davor weiter.",
        "Das Programm bricht mit einer Meldung ab, weil die 3 unbekannt ist.",
      ],
      explanation:
        "Eine Bedingung malt nur, wenn sie zutrifft. Für die 3 trifft weder „gleich 1“ noch „gleich 2“ zu, also wird nichts gemalt. Jede Zahl braucht ihre eigene Bedingung.",
      misconception:
        "Ein Feld bekommt immer irgendeine Farbe, auch ohne passende Bedingung",
    },
    requirements: { types: ["repeat", "if"] },
  },

  {
    id: "pixel-zwei-farben",
    title: "Rot und Blau",
    subtitle: "Entweder oder: wenn … sonst",
    description:
      "Male die ganze Leinwand in zwei Farben nach dem Schachbrettmuster: Felder, bei denen Spalte plus Zeile gerade ist, werden rot, alle anderen blau. Kein Feld bleibt leer. Die Leinwand ist 6 Felder breit und 4 hoch. Der Roboter fährt schon Zeile für Zeile über die Leinwand. Ergänze, was er malt.",
    concept: "Zweiseitige Verzweigung (wenn … sonst)",
    difficulty: 3,
    setups: setups(canvas("checker2", "red", 6, 4, { colour2: "blue" })),
    available: scaffoldBlocks(),
    starter: withBody('if (column() + row()) % 2 == 0:\n    paint("red")\n'),
    solution: withBody(
      'if (column() + row()) % 2 == 0:\n    paint("red")\nelse:\n    paint("blue")\n',
    ),
    hint: "Was soll mit den Feldern passieren, für die die Bedingung nicht zutrifft?",
    tips: [
      "Das Startprogramm malt nur die roten Felder. Die anderen Felder fehlen noch.",
      "Eine Bedingung hat zwei Zweige: einen für „trifft zu“ und einen für „trifft nicht zu“.",
      "Ergänze bei der Bedingung den „sonst“-Zweig und male darin das Feld blau.",
    ],
    check: {
      prompt:
        "Was passiert mit den Feldern, bei denen die Bedingung nicht zutrifft, wenn der „sonst“-Zweig fehlt?",
      answer: "Sie bleiben leer, da für sie kein Befehl ausgeführt wird.",
      distractors: [
        "Sie werden automatisch in der zweiten Farbe gemalt.",
        "Sie behalten die Farbe des zuletzt gemalten Feldes.",
      ],
      explanation:
        "Ohne „sonst“ passiert bei einer nicht zutreffenden Bedingung nichts. Das Feld bleibt, wie es ist: leer.",
      misconception:
        "Ein Feld bekommt immer irgendeine Farbe, auch ohne Befehl",
    },
    requirements: { types: ["repeat", "if"] },
  },

  {
    id: "pixel-waagerechte-streifen",
    title: "Streifen herausschneiden",
    subtitle: "Mit dem Radierer: jede zweite Zeile löschen",
    role: "transfer",
    description:
      "Die ganze Leinwand ist blau. Schneide waagerechte Streifen heraus: Lösche jede zweite Zeile mit dem Befehl „Feld löschen“. Die oberste Zeile bleibt blau, die zweite wird leer, die dritte bleibt blau und so weiter. Die Zeilen sind ab 0 durchnummeriert. Die Leinwand ist 5 Felder breit und 6 hoch, der Roboter startet oben links. Diesmal schreibst du die Schleifen selbst.",
    concept: "Bedingung mit Zeilennummer und Rest, Löschen statt Malen",
    difficulty: 4,
    setups: setups(canvas("rowStripes", "blue", 5, 6, { fill: "blue" })),
    available: [
      "goDown",
      "goLeft",
      "goRight",
      "erase",
      "column",
      "row",
      "canvasWidth",
      "canvasHeight",
      "repeat",
      "if",
      "math",
      "logic",
    ],
    starter: "",
    solution: py(
      "for _ in range(canvas_height()):",
      "    for _ in range(canvas_width()):",
      "        if row() % 2 == 1:",
      "            erase()",
      "        if column() < canvas_width() - 1:",
      "            go_right()",
      "    for _ in range(canvas_width() - 1):",
      "        go_left()",
      "    if row() < canvas_height() - 1:",
      "        go_down()",
    ),
    hint: "Bei welchen Zeilennummern muss das Feld gelöscht werden?",
    tips: [
      "Wie in den Aufgaben davor besucht der Roboter jedes Feld genau einmal. Du schreibst die Zeilen- und die Feldschleife selbst.",
      "Gelöscht wird, wo der Rest der Zeilennummer bei Teilung durch 2 gleich 1 ist. Die geraden Zeilen bleiben blau.",
      "Pro Feld: wenn „Zeile“ mod 2 gleich 1, Feld löschen; dann nach rechts, außer in der letzten Spalte. Nach jeder Zeile zurück nach links und eine Zeile nach unten, außer in der letzten Zeile.",
    ],
    check: {
      prompt:
        "Die Leinwand hat 6 Zeilen und die Zeilen mit ungerader Nummer werden gelöscht. Welche Zeilen sind danach blau?",
      answer: "Die Zeilen 0, 2 und 4, denn dort ist der Rest 0.",
      distractors: [
        "Die Zeilen 1, 3 und 5, denn die Zählung der Zeilen beginnt bei 1.",
        "Die Zeilen 0, 2, 4 und 6, denn jede zweite Zeile bleibt blau.",
      ],
      explanation:
        "Sechs Zeilen tragen die Nummern 0 bis 5. Gelöscht werden 1, 3 und 5, blau bleiben 0, 2 und 4. Beim Löschen beschreibt die Bedingung, was verschwindet, nicht was bleibt.",
      misconception: "Die Bedingung beschreibt immer die Felder, die bleiben",
    },
    maxBlocks: 24,
    requirements: { types: ["repeat", "if"], nested: true },
  },

  {
    id: "pixel-quadrate",
    title: "Quadrate nach Zahlen",
    subtitle: "Eine Funktion mit Parameter",
    description:
      "Auf manchen Feldern steht eine Zahl. Sie bedeutet: Hier beginnt unten links ein gelbes Quadrat, die Zahl ist die Seitenlänge. Das Suchen übernimmt dein Startprogramm. Schreibe eine Funktion „quadrat“ mit dem Parameter „seite“ und rufe sie auf. Danach steht der Roboter wieder auf dem Zahlenfeld.",
    concept: "Funktion mit Parameter",
    role: "transfer",
    difficulty: 5,
    setups: setups(
      squares(8, 6, [
        [1, 3, 2],
        [4, 5, 3],
      ]),
    ),
    available: [
      "goUp",
      "goDown",
      "goLeft",
      "goRight",
      "paint",
      "fieldNumber",
      "column",
      "row",
      "canvasWidth",
      "canvasHeight",
      "repeat",
      "if",
      "set",
      "math",
      "logic",
      "define",
      "call",
    ],
    starter: withBody('if field_number() > 0:\n    paint("yellow")\n'),
    solution:
      'def quadrat(seite):\n    for _ in range(seite):\n        for _ in range(seite):\n            paint("yellow")\n            go_right()\n        for _ in range(seite):\n            go_left()\n        go_up()\n    for _ in range(seite):\n        go_down()\n\n' +
      withBody("if field_number() > 0:\n    quadrat(field_number())\n"),
    hint: "Das Quadrat wächst nach rechts und nach oben. Am Ende muss der Roboter zurück auf dem Zahlenfeld stehen.",
    tips: [
      "Definiere zuerst die Funktion „quadrat“ mit dem Parameter „seite“ und prüfe sie gedanklich für die Seitenlänge 2.",
      "Eine Zeile des Quadrats: „seite“-mal malen und nach rechts fahren, dann zurück und eine Zeile höher.",
      "Nach allen Zeilen fährt der Roboter „seite“-mal nach unten. Rufe im Startprogramm die Funktion mit „Zahl auf dem Feld“ als Wert auf.",
    ],
    check: {
      prompt:
        "Wie viele Felder malt die Funktion bei „seite“ gleich 2 und wie viele bei „seite“ gleich 3?",
      answer:
        "Bei 2 vier, bei 3 neun Felder, denn es sind „seite“ mal „seite“.",
      distractors: [
        "Bei 2 zwei Felder, bei 3 drei Felder, denn es ist nur eine Reihe.",
        "Bei 2 vier Felder, bei 3 sechs Felder, denn die Zahl wird verdoppelt.",
      ],
      explanation:
        "Beim Aufruf wird der Wert, zum Beispiel „Zahl auf dem Feld“, in „seite“ eingesetzt. Dieselbe Funktion malt so große und kleine Quadrate, und sie hat „seite“ Zeilen mit je „seite“ Feldern.",
      misconception: "Für jede Quadratgröße braucht man eine eigene Funktion",
    },
    requirements: { types: ["define", "repeat"], parameter: true },
  },

  {
    id: "pixel-zielscheibe",
    title: "Die Zielscheibe",
    subtitle: "Der Abstand zum Rand bestimmt die Farbe",
    role: "challenge",
    description:
      "Male eine Zielscheibe aus Ringen: Der äußerste Ring am Rand ist schwarz, der nächste rot, dann wieder schwarz und so weiter. Zu welchem Ring ein Feld gehört, sagt sein kleinster Abstand zu den vier Rändern. Die Leinwand ist 7 Felder breit und 7 hoch. Der Roboter fährt schon Zeile für Zeile über die Leinwand. Ergänze, was er malt.",
    concept: "Kleinsten Wert bestimmen und per Modulo auswerten",
    difficulty: 5,
    setups: setups(canvas("rings", "black", 7, 7, { colour2: "red" })),
    available: [...scaffoldBlocks(), "set"],
    starter: withBody(""),
    solution: withBody(
      py(
        "abstand = column()",
        "if canvas_width() - 1 - column() < abstand:",
        "    abstand = canvas_width() - 1 - column()",
        "if row() < abstand:",
        "    abstand = row()",
        "if canvas_height() - 1 - row() < abstand:",
        "    abstand = canvas_height() - 1 - row()",
        "if abstand % 2 == 0:",
        '    paint("black")',
        "else:",
        '    paint("red")',
      ),
    ),
    hint: "Wie bestimmst du den kleinsten von vier Abständen, wenn es keinen Baustein für das Minimum gibt?",
    tips: [
      "Die vier Abstände zum Rand sind: Spalte, Zeile, Breite − 1 − Spalte und Höhe − 1 − Zeile.",
      "Merke dir einen Abstand in einer Variablen und ersetze ihn, wenn ein anderer kleiner ist.",
      "Ist der kleinste Abstand gerade (Rest 0 bei Teilung durch 2), male schwarz, sonst rot.",
    ],
    check: {
      prompt:
        "Auf einer Leinwand mit 7 Spalten und 7 Zeilen: Welchen Abstand zum Rand hat das Feld (2, 3)?",
      answer: "Zwei, denn der Rand links ist am nächsten.",
      distractors: [
        "Drei, denn die Zeilennummer ist die größere der beiden Koordinaten.",
        "Vier, denn nach rechts sind es vier Felder bis zum Rand.",
      ],
      explanation:
        "Die vier Abstände sind: links 2, oben 3, rechts 4, unten 3. Der kleinste ist 2, und der bestimmt den Ring.",
      misconception: "Der Abstand zu einem einzigen Rand genügt",
    },
    requirements: { types: ["repeat", "if", "set"] },
  },
], BEDINGT_NEU));
bumpVersions(pixelBedingt, {
  "pixel-markierte-felder": 3,
  "pixel-diagonale": 2,
  "pixel-rot-oder-blau": 2,
});
makeVariable(
  pixelBedingt,
  NEU_VARIABEL.filter((id) => pixelBedingt.some((task) => task.id === id)),
);

/** Kapitel „Diagramme aus Listen“: Zahlen werden zu Säulen und Balken. */
export const pixelDaten = worldTasks("pixel", "welt-pixel-daten", weave([
  {
    id: "pixel-eine-saeule",
    title: "Eine Säule",
    subtitle: "Eine Zahl wird zur Höhe",
    description:
      "Du bekommst eine Zahl mit „nächste Eingabe“ (read). Sie gibt die Höhe einer Säule an. Male eine grüne Säule dieser Höhe. Das unterste Feld der Säule ist das Startfeld des Roboters unten links. Die Zahl ändert sich in jeder Runde.",
    concept: "Eingabe lesen und als Wiederholungszahl nutzen",
    difficulty: 1,
    setups: setups(
      pixelRound("barOne", [3]),
      pixelRound("barOne", [5]),
      pixelRound("barOne", [1]),
    ),
    available: ["goUp", "goDown", "goRight", "paint", "read", "repeat"],
    starter: "",
    solution: py(
      "for _ in range(read()):",
      '    paint("green")',
      "    go_up()",
    ),
    hint: "Die gelesene Zahl sagt, wie oft sich „malen und nach oben fahren“ wiederholt.",
    tips: [
      "„nächste Eingabe“ liefert die Zahl. Du kannst sie direkt als Anzahl in die Wiederholung einsetzen.",
      "Eine Säule der Höhe 3 sind drei Felder übereinander. Du brauchst dafür eine Wiederholung.",
      "Wiederhole „Höhe“ Mal: Feld malen, einen Schritt nach oben fahren.",
    ],
    check: {
      prompt:
        "Die Eingabe ist 3 und der Roboter wiederholt „malen, nach oben fahren“ dreimal. Wo steht er danach?",
      answer: "Drei Felder über seinem Startfeld, also über der Säule.",
      distractors: [
        "Auf dem obersten Feld der Säule, das er zuletzt gemalt hat.",
        "Wieder auf dem Startfeld, weil die Schleife dort endet.",
      ],
      explanation:
        "Nach jedem Malen fährt der Roboter ein Feld hoch, auch nach dem letzten. Darum steht er am Ende ein Feld über der Säule. Für die nächste Säule muss er erst zurück nach unten.",
      misconception:
        "Der Roboter steht nach der Schleife auf dem letzten gemalten Feld",
    },
    maxBlocks: 6,
    requirements: { types: [], extraRounds: 2 },
  },

  {
    id: "pixel-zwei-saeulen",
    title: "Zwei Säulen",
    subtitle: "Zwei Eingaben nacheinander",
    description:
      "Du bekommst zwei Zahlen, jede mit „nächste Eingabe“ (read). Male daraus zwei blaue Säulen nebeneinander: Die erste Zahl ist die Höhe der linken Säule, die zweite die der rechten. Der Roboter startet unten links. Die Zahlen ändern sich in jeder Runde.",
    concept: "Mehrere Eingaben, Rückkehr zum Boden",
    difficulty: 2,
    setups: setups(
      pixelRound("barTwo", [3, 2]),
      pixelRound("barTwo", [1, 5]),
      pixelRound("barTwo", [4, 4]),
    ),
    available: ["goUp", "goDown", "goRight", "paint", "read", "repeat", "set"],
    starter: "",
    solution: py(
      "links = read()",
      "rechts = read()",
      "for _ in range(links):",
      '    paint("blue")',
      "    go_up()",
      "for _ in range(links):",
      "    go_down()",
      "go_right()",
      "for _ in range(rechts):",
      '    paint("blue")',
      "    go_up()",
    ),
    hint: "Wo muss der Roboter stehen, wenn die zweite Säule beginnt?",
    tips: [
      "Jede Zahl braucht ihre eigene Variable, sonst überschreibst du die erste.",
      "Nach der linken Säule steht der Roboter oberhalb. Die zweite Säule beginnt aber unten in der Nachbarspalte.",
      "Fahre erst genauso weit nach unten, wie du hinaufgefahren bist, dann ein Feld nach rechts. Dann male die zweite Säule.",
    ],
    check: {
      prompt:
        "Der erste Aufruf von „nächste Eingabe“ liefert 5, der zweite 2. Was liefert ein dritter Aufruf?",
      answer: "Einen Fehler, denn es gibt keine dritte Eingabe mehr.",
      distractors: [
        "Wieder die 5, denn die Eingaben beginnen dann von vorn.",
        "Die 0, denn fehlende Eingaben zählen immer als null.",
      ],
      explanation:
        "Jeder Aufruf holt die nächste noch nicht gelesene Eingabe. Sind alle gelesen, ist das ein Fehler. Darum liest ein Programm genau so oft, wie Eingaben da sind.",
      misconception: "Eingaben können beliebig oft gelesen werden",
    },
    maxBlocks: 12,
    requirements: { types: [], extraRounds: 2 },
  },

  {
    id: "pixel-zwei-saeulen-liste",
    title: "Zwei Säulen aus einer Liste",
    subtitle: "Eine Eingabe, die mehrere Zahlen enthält",
    description:
      "Diesmal kommen beide Höhen zusammen als Liste mit „nächste Eingabe“ (read). Eintrag 0 ist die Höhe der linken Säule, Eintrag 1 die der rechten. Male zwei blaue Säulen nebeneinander. Der Roboter startet unten links. Die Zahlen ändern sich in jeder Runde.",
    concept: "Liste lesen und Einträge über den Index ansprechen",
    difficulty: 2,
    setups: setups(
      pixelRound("barPair", [3, 2]),
      pixelRound("barPair", [1, 5]),
      pixelRound("barPair", [4, 4]),
    ),
    available: [
      "goUp",
      "goDown",
      "goRight",
      "paint",
      "read",
      "repeat",
      "set",
      "lists",
      "item",
    ],
    starter: "",
    solution: py(
      "werte = read()",
      "for _ in range(werte[0]):",
      '    paint("blue")',
      "    go_up()",
      "for _ in range(werte[0]):",
      "    go_down()",
      "go_right()",
      "for _ in range(werte[1]):",
      '    paint("blue")',
      "    go_up()",
    ),
    hint: "Die Liste ist eine einzige Eingabe. Die Zahlen darin holst du über ihren Index.",
    tips: [
      "„nächste Eingabe“ liefert hier die ganze Liste auf einmal. Speichere sie in einer Variablen.",
      "Eine Liste zählt ab 0: Eintrag 0 ist die erste Zahl, Eintrag 1 die zweite. Mit „in Liste Index …“ holst du sie.",
      "Der Ablauf ist derselbe wie bei zwei einzelnen Eingaben: Nach der linken Säule erst zurück nach unten, dann ein Feld nach rechts.",
    ],
    check: {
      prompt:
        "Die Eingabe ist die Liste [4, 1]. Was liefert ein zweiter Aufruf von „nächste Eingabe“?",
      answer: "Einen Fehler, denn die ganze Liste war schon die erste Eingabe.",
      distractors: [
        "Die 1, denn die Liste wird Zahl für Zahl nacheinander geliefert.",
        "Die 4, denn der Aufruf beginnt wieder beim ersten Eintrag.",
      ],
      explanation:
        "Ein Aufruf liefert die ganze Liste als eine einzige Eingabe. Danach ist nichts mehr zu lesen. Einzelne Zahlen holst du dir mit dem Index aus der Variablen, in der die Liste steckt.",
      misconception:
        "Jeder Aufruf von „nächste Eingabe“ liefert genau eine Zahl der Liste",
    },
    maxBlocks: 16,
    requirements: { types: [], extraRounds: 2 },
  },

  {
    id: "pixel-saeulendiagramm",
    title: "Säulendiagramm",
    subtitle: "Aus Zahlen wird ein Bild",
    description:
      "Unten stehen Messwerte: Jede Zahl gibt die Höhe einer Säule an. Male über jeder Zahl eine blaue Säule dieser Höhe. Das Zahlenfeld selbst ist das unterste Feld der Säule. Der Roboter startet unten links. Die Messwerte ändern sich in jeder Runde.",
    concept:
      "Variable und selbst geschriebene verschachtelte Wiederholung mit Messwert",
    difficulty: 3,
    setups: setups(
      towers([3, 1, 4, 2, 3], 5),
      towers([2, 5, 1], 6),
      towers([1, 1, 2, 3, 5, 3, 2], 6),
    ),
    available: [
      "goUp",
      "goDown",
      "goRight",
      "paint",
      "fieldNumber",
      "column",
      "canvasWidth",
      "repeat",
      "if",
      "set",
      "math",
      "logic",
    ],
    solution:
      'for _ in range(canvas_width()):\n    hoehe = field_number()\n    for _ in range(hoehe):\n        paint("blue")\n        go_up()\n    for _ in range(hoehe):\n        go_down()\n    if column() < canvas_width() - 1:\n        go_right()\n',
    hint: "Merke dir die Höhe in einer Variablen, bevor du nach oben fährst. Oben liest du die Zahl nicht mehr.",
    tips: [
      "Pro Spalte brauchst du dieselben Schritte: Höhe feststellen, Säule malen, zurück nach unten.",
      "Die Zahl steht nur im untersten Feld. Speichere sie in einer Variablen, bevor du nach oben fährst.",
      "Die Wiederholungen für Hinauf- und Hinunterfahren zählen mit derselben Variablen. Danach eine Spalte nach rechts, aber nicht nach der letzten.",
    ],
    check: {
      prompt: "Warum fährt der Roboter nach jeder Säule wieder nach unten?",
      answer: "Die nächste Zahl steht unten, dort muss er sie ablesen.",
      distractors: [
        "Sonst würde er über den oberen Rand der Leinwand hinausfahren.",
        "Eine Schleife endet immer dort, wo sie begonnen hat, am Boden.",
      ],
      explanation:
        "Die Daten stehen in der untersten Zeile. Der Roboter beginnt jede Säule am Boden und kehrt dorthin zurück, bevor er zur nächsten Spalte fährt.",
      misconception: "Der Roboter kann die Zahl auch von oben ablesen",
    },
    requirements: { extraRounds: 2, types: ["repeat", "set"] },
  },

  {
    id: "pixel-liste-als-diagramm",
    title: "Diagramm aus der Liste",
    subtitle: "Eine Liste wird zum Bild",
    description:
      "Diesmal stehen die Messwerte nicht auf der Leinwand. Du bekommst sie als Liste mit „nächste Eingabe“ (read). Male für jeden Wert eine grüne Säule dieser Höhe, von links nach rechts, beginnend unten links. Eine 0 bedeutet: Diese Spalte bleibt leer. Nutze dafür die Zählschleife („für … von … bis vor …“). Liste und Leinwand sind jede Runde anders.",
    concept: "Liste mit Index durchlaufen",
    difficulty: 3,
    setups: setups(
      listTowers([2, 4, 1, 3], 5),
      listTowers([0, 3, 5, 0, 1], 6),
      listTowers([1, 1, 1], 4),
    ),
    available: [
      "goUp",
      "goDown",
      "goRight",
      "paint",
      "read",
      "lists",
      "length",
      "item",
      "for",
      "repeat",
      "if",
      "set",
      "math",
      "logic",
    ],
    solution:
      'werte = read()\nfor i in range(length(werte)):\n    for _ in range(werte[i]):\n        paint("green")\n        go_up()\n    for _ in range(werte[i]):\n        go_down()\n    if i < length(werte) - 1:\n        go_right()\n',
    hint: "Die Höhe der Säule in Spalte i steht in der Liste an Index i.",
    tips: [
      "Speichere die ganze Liste mit „nächste Eingabe“ in einer Variablen.",
      "Eine Zählschleife läuft über die Spaltennummern von 0 bis zur „Länge von“ der Liste. „in Liste Index i“ liefert die Höhe.",
      "Nach der letzten Säule fährt der Roboter nicht mehr nach rechts, sonst stößt er an den Rand.",
    ],
    check: {
      prompt:
        "Die Liste ist [2, 4, 1, 3]. Welche Höhe hat die Säule in Spalte 2, wenn die Spalten bei 0 beginnen?",
      answer: "1, denn die Zählung beginnt bei 0: Index 2 ist die dritte Zahl.",
      distractors: [
        "4, denn die zweite Zahl der Liste gehört zur Spalte mit der Nummer 2.",
        "2, denn die Höhe ist immer gleich der Nummer der Spalte, in der sie steht.",
      ],
      explanation:
        "Der Index zählt ab 0: Index 0 ist die erste Zahl, Index 1 die zweite und Index 2 die dritte. Die Höhe der Säule in Spalte i steht darum an Index i der Liste.",
      misconception: "Der Index einer Liste beginnt bei 1",
    },
    requirements: { extraRounds: 2, types: ["for"] },
  },

  {
    id: "pixel-balkendiagramm",
    title: "Waagerechte Balken",
    subtitle: "Jeder Wert bekommt eine Zeile",
    description:
      "Die Messwerte kommen als Liste mit „nächste Eingabe“ (read). Male daraus ein waagerechtes Balkendiagramm: Der erste Wert ist die Länge des Balkens in der obersten Zeile, der zweite die in der Zeile darunter, und so weiter. Alle Balken sind blau und beginnen links. Nutze die Zählschleife („für … von … bis vor …“). Der Roboter startet oben links. Liste und Leinwand sind in jeder Runde anders.",
    concept: "Liste durchlaufen: Index bestimmt die Zeile",
    difficulty: 3,
    setups: setups(
      pixelRound("barHoriz", [3, 5, 2]),
      pixelRound("barHoriz", [4, 1, 6, 2]),
      pixelRound("barHoriz", [2, 2, 3, 5, 1]),
    ),
    available: [
      "goDown",
      "goLeft",
      "goRight",
      "paint",
      "read",
      "lists",
      "length",
      "item",
      "for",
      "repeat",
      "if",
      "set",
      "math",
      "logic",
    ],
    starter: "",
    solution: py(
      "werte = read()",
      "for i in range(length(werte)):",
      "    for _ in range(werte[i]):",
      '        paint("blue")',
      "        go_right()",
      "    for _ in range(werte[i]):",
      "        go_left()",
      "    if i < length(werte) - 1:",
      "        go_down()",
    ),
    hint: "Welche Rolle spielt die Nummer des Wertes in der Liste für die Lage des Balkens?",
    tips: [
      "Speichere die ganze Liste in einer Variablen und gehe sie mit einer Zählschleife über die Nummern durch.",
      "Pro Wert: so viele Felder nach rechts malen, wie der Wert sagt, dann zurück an den Zeilenanfang, dann eine Zeile tiefer.",
      "Nach dem letzten Wert darf der Roboter nicht mehr nach unten fahren. Prüfe das mit einer Bedingung.",
    ],
    check: {
      prompt: "Was legt die Nummer i in der Zählschleife über die Liste fest?",
      answer:
        "Welcher Wert dran ist, denn danach richtet sich die Zeile des Balkens.",
      distractors: [
        "Wie lang der Balken ist, denn die Nummer ist der Messwert.",
        "Wie oft der Roboter nach links fährt, denn das gilt für alle Balken.",
      ],
      explanation:
        "Der Wert an Nummer i bestimmt die Länge des Balkens. Die Nummer selbst legt nur fest, welcher Wert gerade dran ist und damit die Zeile, in der der Balken liegt.",
      misconception: "Der Index einer Liste ist der Wert, der darin steht",
    },
    maxBlocks: 16,
    requirements: { types: ["for"], extraRounds: 2 },
  },

  {
    id: "pixel-skalieren",
    title: "Werte skalieren",
    subtitle: "Ein Feld steht für zehn Einheiten",
    description:
      "Die Messwerte kommen als Liste mit „nächste Eingabe“ (read). Es sind große Zahlen wie 30 oder 70, immer volle Zehner. Male für jeden Wert eine blaue Säule, von links nach rechts, beginnend unten links. Ein Feld steht dabei für 10 Einheiten. Die Leinwand ist so hoch, wie es der größte Wert braucht.",
    concept: "Skalieren: Werte vor dem Zeichnen umrechnen",
    difficulty: 4,
    setups: setups(
      pixelRound("barScaled", [30, 70, 20]),
      pixelRound("barScaled", [10, 50, 80, 40]),
      pixelRound("barScaled", [60, 60, 10, 30, 20]),
    ),
    available: [
      "goUp",
      "goDown",
      "goRight",
      "paint",
      "read",
      "lists",
      "length",
      "item",
      "for",
      "repeat",
      "if",
      "set",
      "math",
      "logic",
    ],
    starter: "",
    solution: py(
      "werte = read()",
      "for i in range(length(werte)):",
      "    hoehe = werte[i] / 10",
      "    for _ in range(hoehe):",
      '        paint("blue")',
      "        go_up()",
      "    for _ in range(hoehe):",
      "        go_down()",
      "    if i < length(werte) - 1:",
      "        go_right()",
    ),
    hint: "Wie viele Felder entsprechen einem Wert, wenn ein Feld zehn Einheiten sind?",
    tips: [
      "Die Zahl selbst ist viel zu groß für die Leinwand. Rechne sie in Felder um.",
      "Ein Feld steht für 10 Einheiten. Wie viele Felder sind das bei dem Wert 70?",
      "Teile jeden Wert durch 10 und male so viele Felder. Merke dir das Ergebnis in einer Variablen, bevor du nach oben fährst.",
    ],
    check: {
      prompt:
        "Die Werte 20 und 80 werden im selben Maßstab gezeichnet. Wie verhalten sich die Säulen?",
      answer: "Die zweite Säule ist viermal so hoch wie die erste.",
      distractors: [
        "Die zweite Säule ist doppelt so hoch wie die erste.",
        "Beide Säulen sind gleich hoch, weil durch 10 geteilt wird.",
      ],
      explanation:
        "Beim Skalieren wird jeder Wert durch dieselbe Zahl geteilt. Das Verhältnis 80 zu 20, also 4 zu 1, bleibt erhalten: 8 Felder zu 2 Feldern. Der Unterschied von 60 Einheiten wird zu 6 Feldern, doppelt so hoch wäre aber 40 statt 80.",
      misconception: "Beim Skalieren gehen die Größenverhältnisse verloren",
    },
    maxBlocks: 20,
    requirements: { types: ["for", "set"], extraRounds: 2 },
  },

  {
    id: "pixel-maximum-markieren",
    title: "Das Maximum markieren",
    subtitle: "Erst suchen, dann malen",
    description:
      "Die Messwerte kommen als Liste mit „nächste Eingabe“ (read). Male für jeden Wert eine Säule, von links nach rechts, beginnend unten links. Die höchste Säule wird rot, alle anderen grün. Gibt es mehrere gleich hohe Maxima, werden alle rot. Liste und Leinwand sind in jeder Runde anders.",
    concept: "Maximum suchen und in einem zweiten Durchlauf nutzen",
    difficulty: 4,
    setups: setups(
      pixelRound("barMax", [3, 6, 2, 5]),
      pixelRound("barMax", [4, 7, 7, 2]),
      pixelRound("barMax", [5]),
    ),
    caseNames: ["Startrunde", "Zwei gleich hohe Maxima", "Nur ein Wert"],
    available: [
      "goUp",
      "goDown",
      "goRight",
      "paint",
      "read",
      "lists",
      "length",
      "item",
      "for",
      "repeat",
      "if",
      "set",
      "math",
      "logic",
    ],
    starter: "",
    solution: py(
      "werte = read()",
      "hoechster = werte[0]",
      "for i in range(length(werte)):",
      "    if werte[i] > hoechster:",
      "        hoechster = werte[i]",
      "for i in range(length(werte)):",
      "    for _ in range(werte[i]):",
      "        if werte[i] == hoechster:",
      '            paint("red")',
      "        else:",
      '            paint("green")',
      "        go_up()",
      "    for _ in range(werte[i]):",
      "        go_down()",
      "    if i < length(werte) - 1:",
      "        go_right()",
    ),
    hint: "Wann weißt du, ob die erste Säule die höchste ist?",
    tips: [
      "Du brauchst zwei Durchläufe über die Liste: einen zum Suchen, einen zum Malen.",
      "Beim Suchen merkst du dir in einer Variablen den bisher größten Wert und ersetzt ihn, wenn ein größerer kommt.",
      "Beim Malen wählst du die Farbe mit einer Bedingung: Ist der Wert gleich dem größten, male rot, sonst grün.",
    ],
    check: {
      prompt:
        "Warum muss das Maximum feststehen, bevor die erste Säule gemalt wird?",
      answer:
        "Die erste Säule könnte die höchste sein, was man erst am Ende weiß.",
      distractors: [
        "Der Roboter kann nur in der Farbe des Maximums beginnen.",
        "Die Liste wird erst durch das Suchen nach dem Maximum sortiert.",
      ],
      explanation:
        "Beim Malen der ersten Säule kennt das Programm die übrigen Werte noch nicht. Darum liest es die Liste erst ganz durch und malt danach.",
      misconception:
        "Das Maximum lässt sich während des Malens nebenbei erkennen",
    },
    maxBlocks: 24,
    requirements: {
      types: ["for", "if", "set"],
      authoredCases: true,
      extraRounds: 2,
    },
  },

  {
    id: "pixel-aufsummieren",
    title: "Aufsummieren",
    subtitle: "Die Säule wächst mit der Summe",
    role: "transfer",
    description:
      "Die Zahlen der Tage kommen als Liste mit „nächste Eingabe“ (read), zum Beispiel gesammelte Punkte pro Tag. Male blaue Säulen, von links nach rechts, beginnend unten links. Die Säule eines Tages ist so hoch wie die Summe aller Zahlen bis einschließlich diesem Tag. Liste und Leinwand sind in jeder Runde anders.",
    concept: "Akkumulator: laufende Summe als Säulenhöhe",
    difficulty: 4,
    setups: setups(
      pixelRound("barSum", [2, 1, 3]),
      pixelRound("barSum", [1, 3, 2, 1]),
      pixelRound("barSum", [3, 1, 1, 2, 2]),
    ),
    available: [
      "goUp",
      "goDown",
      "goRight",
      "paint",
      "read",
      "lists",
      "length",
      "item",
      "for",
      "repeat",
      "if",
      "set",
      "change",
      "math",
      "logic",
    ],
    starter: "",
    solution: py(
      "werte = read()",
      "summe = 0",
      "for i in range(length(werte)):",
      "    summe = summe + werte[i]",
      "    for _ in range(summe):",
      '        paint("blue")',
      "        go_up()",
      "    for _ in range(summe):",
      "        go_down()",
      "    if i < length(werte) - 1:",
      "        go_right()",
    ),
    hint: "Wo merkst du dir die Summe über mehrere Durchläufe hinweg?",
    tips: [
      "Die Höhe hängt nicht nur vom aktuellen Wert ab, sondern auch von allen davor.",
      "Lege vor der Schleife eine Variable mit dem Wert 0 an. In jedem Durchlauf kommt der aktuelle Wert dazu.",
      "Setze die Summe vor der Schleife auf 0. In der Schleife: Summe plus aktueller Wert, dann Säule dieser Höhe malen.",
    ],
    check: {
      prompt: "Die Liste ist [2, 1, 3]. Wie hoch sind die drei Säulen?",
      answer: "2, 3 und 6, denn jede Säule trägt die Summe bis dahin.",
      distractors: [
        "2, 1 und 3, denn jede Säule zeigt nur den Wert ihres Tages.",
        "6, 6 und 6, denn jede Säule zeigt die Gesamtsumme aller Werte.",
      ],
      explanation:
        "Nach dem ersten Wert ist die Summe 2, nach dem zweiten 3, nach dem dritten 6. Die Variable bleibt zwischen den Durchläufen erhalten und wächst jedes Mal.",
      misconception: "Die Summenvariable wird in jedem Durchlauf neu begonnen",
    },
    maxBlocks: 20,
    requirements: { types: ["for", "set"], extraRounds: 2 },
  },

  {
    id: "pixel-haeufigkeit",
    title: "Häufigkeiten zählen",
    subtitle: "Aus vielen Noten werden vier Säulen",
    role: "transfer",
    description:
      "Die Noten einer Klassenarbeit kommen als Liste mit „nächste Eingabe“ (read). Es kommen nur die Noten 1, 2, 3 und 4 vor. Male vier grüne Säulen, von links nach rechts für die Noten 1 bis 4, beginnend unten links. Jede Säule ist so hoch, wie oft die Note vorkommt. Eine Note, die nie vorkommt, hat keine Säule. Liste und Leinwand sind in jeder Runde anders.",
    concept: "Häufigkeiten zählen (Histogramm)",
    difficulty: 5,
    setups: setups(
      pixelRound("barCount", [2, 1, 3, 2, 2, 4]),
      pixelRound("barCount", [1, 1, 4, 4, 1]),
      pixelRound("barCount", [3, 3, 2, 3, 1, 3, 4]),
    ),
    caseNames: [
      "Startrunde",
      "Die Noten 2 und 3 fehlen",
      "Eine Note überwiegt",
    ],
    available: [
      "goUp",
      "goDown",
      "goRight",
      "paint",
      "read",
      "lists",
      "length",
      "item",
      "for",
      "repeat",
      "if",
      "set",
      "change",
      "math",
      "logic",
    ],
    starter: "",
    solution: py(
      "noten = read()",
      "for note in range(4):",
      "    anzahl = 0",
      "    for i in range(length(noten)):",
      "        if noten[i] == note + 1:",
      "            anzahl = anzahl + 1",
      "    for _ in range(anzahl):",
      '        paint("green")',
      "        go_up()",
      "    for _ in range(anzahl):",
      "        go_down()",
      "    if note < 3:",
      "        go_right()",
    ),
    hint: "Welche Zahl musst du für jede Note zuerst bestimmen, bevor du eine Säule malen kannst?",
    tips: [
      "Für jede der vier Noten brauchst du zuerst, wie oft sie in der Liste steht.",
      "Gehe für jede Note die ganze Liste durch und zähle die Treffer in einer Variablen, die du vor dem Durchlauf auf 0 setzt.",
      "Äußere Schleife über die Noten 1 bis 4, innere über die Liste. Danach male die Säule mit der gezählten Höhe.",
    ],
    check: {
      prompt:
        "Wozu setzt das Programm die Zählvariable für jede Note neu auf 0?",
      answer: "Sonst würde die Zahl der vorigen Note weitergezählt werden.",
      distractors: [
        "Sonst wäre die Variable am Ende der Liste leer geblieben.",
        "Eine Variable darf nur einmal im Programm gesetzt werden.",
      ],
      explanation:
        "Die Zählvariable wird für jede Note neu gebraucht. Würde sie nicht auf 0 zurückgesetzt, ständen in der zweiten Säule auch die Treffer der ersten.",
      misconception: "Eine Zählvariable beginnt von selbst bei 0",
    },
    maxBlocks: 24,
    requirements: {
      types: ["for", "if", "set"],
      authoredCases: true,

      extraRounds: 2,
    },
  },

  {
    id: "pixel-sortiert",
    title: "Sortiertes Diagramm",
    subtitle: "Erst ordnen, dann zeichnen",
    role: "challenge",
    description:
      "Die Messwerte kommen als Liste mit „nächste Eingabe“ (read), in beliebiger Reihenfolge. Male gelbe Säulen so, dass sie von links nach rechts nicht niedriger werden: links die kleinste, rechts die größte. Der Roboter startet unten links. Sortiere dazu zuerst die Liste, zum Beispiel durch Vertauschen benachbarter Werte. Einen Wert änderst du mit dem Block „setze in … Index … auf …“.",
    concept: "Liste sortieren (Vertauschen) und als Diagramm ausgeben",
    difficulty: 5,
    setups: setups(
      pixelRound("barSort", [4, 1, 3]),
      pixelRound("barSort", [5, 4, 3, 2]),
      pixelRound("barSort", [2, 3, 4, 1]),
      pixelRound("barSort", [3, 3, 2, 4, 1]),
    ),
    caseNames: [
      "Startrunde",
      "Absteigend sortiert",
      "Kleinster Wert ganz hinten",
      "Doppelte Werte",
    ],
    available: [
      "goUp",
      "goDown",
      "goRight",
      "paint",
      "read",
      "lists",
      "length",
      "item",
      "setItem",
      "for",
      "repeat",
      "if",
      "set",
      "math",
      "logic",
    ],
    starter: "",
    solution: py(
      "werte = read()",
      "n = length(werte)",
      "for i in range(n):",
      "    for j in range(n - 1):",
      "        if werte[j] > werte[j + 1]:",
      "            merk = werte[j]",
      "            werte[j] = werte[j + 1]",
      "            werte[j + 1] = merk",
      "for i in range(n):",
      "    for _ in range(werte[i]):",
      '        paint("yellow")',
      "        go_up()",
      "    for _ in range(werte[i]):",
      "        go_down()",
      "    if i < n - 1:",
      "        go_right()",
    ),
    hint: "Was brauchst du, um zwei Werte der Liste zu vertauschen, ohne einen zu verlieren?",
    tips: [
      "Vergleiche immer zwei benachbarte Werte. Steht der linke über dem rechten, tausche beide.",
      "Zum Tauschen brauchst du eine Hilfsvariable, die einen der beiden Werte kurz festhält, und „setze in … Index … auf …“. Ein Durchlauf reicht meist nicht.",
      "Zwei verschachtelte Schleifen: außen so oft, wie die Liste lang ist, innen über die Paare. Danach zeichne die Liste wie im Diagramm aus einer Liste.",
    ],
    check: {
      prompt:
        "Warum genügt ein einziger Durchlauf mit Vertauschen benachbarter Werte meist nicht?",
      answer:
        "Ein kleiner Wert am Ende rückt pro Durchlauf nur einen Platz vor.",
      distractors: [
        "Beim Vertauschen geht immer einer der beiden Werte verloren.",
        "Der Durchlauf sortiert nur die Werte, die schon in der Mitte stehen.",
      ],
      explanation:
        "Bei jedem Durchlauf wandert der größte noch nicht einsortierte Wert ans Ende, ein kleiner Wert hinten aber nur um einen Platz nach vorn. Darum wiederholt man den Durchlauf.",
      misconception: "Ein Durchlauf mit Vertauschen sortiert die ganze Liste",
    },
    maxBlocks: 28,
    requirements: {
      types: ["for", "setItem"],
      nested: true,
      authoredCases: true,
      extraRounds: 2,
    },
  },
], DATEN_NEU));
bumpVersions(pixelDaten, {
  "pixel-eine-saeule": 2,
  "pixel-wachsende-saeulen": 2,
  "pixel-wachsende-abstaende": 2,
});
// Die wachsenden Säulen und Abstände (Zählschleife) zeigen eine feste Welt.
makeVariable(
  pixelDaten,
  pixelDaten
    .map((task) => task.id)
    .filter((id) => !["pixel-wachsende-saeulen", "pixel-wachsende-abstaende"].includes(id)),
);

/** Kapitel „Bilder codieren“: Bits, Binärzahlen, Lauflängen und Farbcodes. */
export const pixelCodierung = worldTasks("pixel", "welt-pixel-codierung", [
  {
    id: "pixel-bits-malen",
    title: "Bits werden Pixel",
    subtitle: "1 ist schwarz, 0 ist weiß",
    description:
      "Ein Schwarz-Weiß-Bild wird als Folge von Bits gespeichert: 1 steht für ein schwarzes Pixel, 0 für ein weißes. Du bekommst die Bits einer Pixelzeile als Liste mit „nächste Eingabe“ (read). Male die Zeile: Schwarze Pixel malst du schwarz, weiße lässt du leer. Der Roboter startet links. Nutze die Zählschleife („für … von … bis vor …“). Die Zeile ist in jeder Runde anders lang.",
    concept: "Bits als Pixel: Liste decodieren",
    difficulty: 1,
    setups: setups(
      pixelRound("rowBits", ["#.##.#.."]),
      pixelRound("rowBits", ["..#.#"]),
      pixelRound("rowBits", ["#.#.#."]),
    ),
    available: [
      "goRight",
      "goLeft",
      "goDown",
      "paint",
      "read",
      "lists",
      "length",
      "item",
      "for",
      "if",
      "set",
      "math",
      "logic",
    ],
    starter: "",
    solution: py(
      "bits = read()",
      "for i in range(length(bits)):",
      "    if bits[i] == 1:",
      '        paint("black")',
      "    if i < length(bits) - 1:",
      "        go_right()",
    ),
    hint: "Das Pixel Nummer i gehört zum Bit Nummer i. Was machst du bei einer 0?",
    tips: [
      "Lies die Liste in eine Variable. Gehe sie mit einer Zählschleife von vorn nach hinten durch.",
      "Bei jedem Bit entscheidest du: Ist es 1, male das Feld. Bei 0 passiert nichts. Danach geht es ein Feld weiter.",
      "Nach dem letzten Bit fährt der Roboter nicht mehr nach rechts, sonst stößt er an den Rand.",
    ],
    check: {
      prompt: "Wie viele Bits braucht eine Zeile aus 8 Pixeln mindestens?",
      answer: "Acht Bits, denn jedes Pixel braucht eine Stelle mit 0 oder 1.",
      distractors: [
        "Vier Bits, denn je zwei Pixel teilen sich zusammen ein Bit.",
        "Sechzehn Bits, denn jedes Pixel braucht eine 0 und eine 1.",
      ],
      explanation:
        "Ein Bit unterscheidet genau zwei Zustände, hier schwarz und weiß. Bei zwei Farben kommt also auf jedes Pixel ein Bit.",
      misconception: "Ein Pixel braucht mehr als ein Bit, auch bei zwei Farben",
    },
    maxBlocks: 10,
    requirements: { types: ["for", "if"], extraRounds: 2 },
  },

  {
    id: "pixel-bild-aus-bits",
    title: "Bild aus Bit-Zeilen",
    subtitle: "Eine Liste von Listen",
    description:
      "Ein ganzes Schwarz-Weiß-Bild kommt als Liste von Zeilen mit „nächste Eingabe“ (read). Jede Zeile ist selbst eine Liste von Bits: 1 ist schwarz, 0 ist weiß. Male das Bild, beginnend oben links. Größe und Bild sind in jeder Runde anders.",
    concept: "Verschachtelte Listen: Zeilen und Spalten",
    difficulty: 2,
    setups: setups(
      pixelRound("imageBits", ["#.#", ".#.", "#.#"]),
      pixelRound("imageBits", ["##..#", "#.#.#", "..###"]),
      pixelRound("imageBits", [".##.", "#..#", "#..#", ".##."]),
    ),
    available: [
      "goRight",
      "goLeft",
      "goDown",
      "paint",
      "read",
      "lists",
      "length",
      "item",
      "for",
      "repeat",
      "if",
      "set",
      "math",
      "logic",
    ],
    starter: "",
    solution: py(
      "zeilen = read()",
      "for z in range(length(zeilen)):",
      "    bits = zeilen[z]",
      "    for s in range(length(bits)):",
      "        if bits[s] == 1:",
      '            paint("black")',
      "        if s < length(bits) - 1:",
      "            go_right()",
      "    for _ in range(length(bits) - 1):",
      "        go_left()",
      "    if z < length(zeilen) - 1:",
      "        go_down()",
    ),
    hint: "Ein Element der äußeren Liste ist selbst eine Liste. Was brauchst du, um an ihre Bits zu kommen?",
    tips: [
      "Die äußere Schleife geht über die Zeilen. Jede Zeile merkst du dir in einer eigenen Variablen.",
      "Die innere Schleife geht über die Bits dieser Zeile, wie in der Aufgabe zuvor.",
      "Nach jeder Zeile fährt der Roboter an den Zeilenanfang zurück und eine Zeile tiefer, aber nicht nach der letzten Zeile.",
    ],
    check: {
      prompt:
        "Ein Bild hat 3 Zeilen mit je 5 Pixeln. Wie viele Bits stehen insgesamt in den Listen?",
      answer: "Fünfzehn Bits, denn jedes der 3 mal 5 Pixel hat ein Bit.",
      distractors: [
        "Acht Bits, denn Zeilen und Spalten werden zusammengezählt.",
        "Fünf Bits, denn die weiteren Zeilen sind Kopien der ersten.",
      ],
      explanation:
        "Pixel im Raster werden mit Zeilen mal Spalten gezählt. Jedes Pixel braucht ein eigenes Bit.",
      misconception: "Die Zahl der Pixel ist die Summe aus Breite und Höhe",
    },
    maxBlocks: 18,
    requirements: {
      types: ["for", "if"],
      nested: true,
      extraRounds: 2,
    },
  },

  {
    id: "pixel-zeile-lesen",
    title: "Eine Zeile lesen",
    subtitle: "Aus Pixeln werden Bits",
    description:
      "Die Zeile ist schon gemalt. Gib von links nach rechts für jedes Feld (Pixel) mit „gib … aus“ (write) 1 aus, wenn es schwarz ist, sonst 0. Der Sensor „Farbe des Feldes“ liefert für Schwarz den Text „black“.",
    concept: "Sensor auslesen und als Bit ausgeben",
    difficulty: 2,
    setups: setups(
      pixelRound("readRow", ["#.##.#.."]),
      pixelRound("readRow", [".#.#."]),
      pixelRound("readRow", ["####."]),
    ),
    available: [
      "goRight",
      "goLeft",
      "goDown",
      "fieldColour",
      "write",
      "canvasWidth",
      "column",
      "for",
      "if",
      "set",
      "math",
      "logic",
    ],
    starter: "",
    solution: py(
      "for i in range(canvas_width()):",
      '    if field_colour() == "black":',
      "        write(1)",
      "    else:",
      "        write(0)",
      "    if i < canvas_width() - 1:",
      "        go_right()",
    ),
    hint: "Was liefert der Sensor „Farbe des Feldes“ bei einem weißen Pixel?",
    tips: [
      "Besuche jedes Pixel der Zeile genau einmal und gib dort genau einen Wert aus.",
      "Ein leeres Feld liefert einen leeren Text. Ein schwarzes Feld liefert den Text „black“.",
      "Wenn die Farbe „black“ ist, gib 1 aus, sonst 0. Danach ein Feld weiter, aber nicht nach dem letzten.",
    ],
    check: {
      prompt:
        "Warum fragt das Programm nach „black“ und nicht nach einer Farbe „white“?",
      answer: "Ein weißes Pixel ist ein leeres Feld ohne Farbname.",
      distractors: [
        "Der Sensor kennt nur dunkle Farben und meldet sonst einen Fehler.",
        "Weiß wird sonst mit der Zahl 0 für leere Felder verwechselt.",
      ],
      explanation:
        "Die Leinwand kennt nur die Malfarben und ein leeres Feld, das als weißes Pixel gilt. Der Sensor liefert für ein leeres Feld einen leeren Text.",
      misconception: "Jedes Pixel hat einen Farbnamen, auch ein weißes",
    },
    maxBlocks: 10,
    requirements: { types: ["write", "if"], extraRounds: 2 },
  },

  {
    id: "pixel-bild-codieren",
    title: "Ein Bild codieren",
    subtitle: "Alle Pixel zu einer Bit-Folge",
    description:
      "Das Bild ist schon gemalt. Gib für jedes Pixel ein Bit mit „gib … aus“ (write) aus: 1 für schwarz, 0 für weiß, Zeile für Zeile von links nach rechts, die oberste Zeile zuerst. Der Roboter fährt schon Zeile für Zeile über die Leinwand. Ergänze, was er ausgibt.",
    concept: "Bild zeilenweise in eine Bit-Folge übersetzen",
    difficulty: 3,
    setups: setups(fixedRound("readImage", ["#.#", ".#.", "#.#"])),
    available: scaffoldCodeBlocks(),
    starter: withBody(""),
    solution: withBody(
      py(
        'if field_colour() == "black":',
        "    write(1)",
        "else:",
        "    write(0)",
      ),
    ),
    hint: "Wo im Gerüst steht der Roboter genau einmal auf jedem Pixel?",
    tips: [
      "Das Gerüst besucht die Pixel Zeile für Zeile, in genau der Reihenfolge, in der die Bits ausgegeben werden sollen.",
      "Gib in jedem Schritt genau ein Bit aus, bevor der Roboter weiterfährt.",
      "Wenn die Farbe „black“ ist, gib 1 aus, sonst 0. Setze das in den Rumpf der inneren Schleife.",
    ],
    check: {
      prompt:
        "Das Bild hat 3 Zeilen mit je 4 Pixeln. Wie viele Bits gibt das Programm aus?",
      answer: "Zwölf Bits, denn jedes der 3 mal 4 Pixel ergibt ein Bit.",
      distractors: [
        "Sieben Bits, denn Zeilen und Spalten werden gezählt.",
        "Vier Bits, denn eine Zeile wird nur einmal ausgegeben.",
      ],
      explanation:
        "Das Gerüst besucht jedes Pixel einmal. Jeder Besuch gibt ein Bit aus: Zeilen mal Spalten Bits.",
      misconception: "Die Zahl der Bits ist die Summe aus Breite und Höhe",
    },
    requirements: { types: ["repeat", "if", "write"] },
  },

  {
    id: "pixel-binaerzahl-zeile",
    title: "Eine Zeile als Zahl",
    subtitle: "Bits werden zu einer Binärzahl",
    description:
      "Jede Bildzeile wird als Binärzahl gespeichert: schwarz ist 1, weiß ist 0, das linke Pixel ist die höchste Stelle. Die Zeile 1 1 0 ist also die Zahl 6. Gib für jede Zeile des Bildes ihre Zahl mit „gib … aus“ (write) aus, die oberste Zeile zuerst. Das Bild ist 3 Pixel breit und 3 Zeilen hoch.",
    concept: "Binärzahl aus Bits berechnen (Stellenwerte)",
    difficulty: 3,
    setups: setups(fixedRound("rowNumbers", ["#.#", ".##", "###"])),
    available: [
      "goRight",
      "goLeft",
      "goDown",
      "fieldColour",
      "write",
      "canvasWidth",
      "canvasHeight",
      "for",
      "repeat",
      "if",
      "set",
      "math",
      "logic",
    ],
    starter: "",
    solution: py(
      "for z in range(canvas_height()):",
      "    zahl = 0",
      "    for s in range(canvas_width()):",
      "        zahl = zahl * 2",
      '        if field_colour() == "black":',
      "            zahl = zahl + 1",
      "        if s < canvas_width() - 1:",
      "            go_right()",
      "    write(zahl)",
      "    for _ in range(canvas_width() - 1):",
      "        go_left()",
      "    if z < canvas_height() - 1:",
      "        go_down()",
    ),
    hint: "Was passiert mit dem bisherigen Wert, wenn rechts ein weiteres Bit angehängt wird?",
    tips: [
      "Pro Zeile entsteht genau eine Zahl. Setze sie am Zeilenanfang auf 0 und gib sie am Zeilenende aus.",
      "Beim Weiterlesen nach rechts verdoppelt sich der bisherige Wert, und das neue Bit kommt dazu.",
      "Pro Pixel: Zahl mal 2 nehmen, bei einem schwarzen Pixel noch 1 addieren. Ausgeben erst nach der letzten Spalte.",
    ],
    check: {
      prompt:
        "Die Bits einer Zeile sind von links nach rechts 1, 1, 0. Welche Zahl ist das?",
      answer: "Sechs, denn das ergibt 1 · 4 + 1 · 2 + 0 · 1.",
      distractors: [
        "Drei, denn das ergibt 1 · 1 + 1 · 2 + 0 · 4.",
        "Zwei, denn die Bits werden einfach addiert.",
      ],
      explanation:
        "In einer Binärzahl hat das linke Bit den größten Stellenwert: hier 4, dann 2, dann 1. Die Zeile 1 1 0 ist also 4 + 2 = 6.",
      misconception: "Das linke Bit hat den kleinsten Stellenwert",
    },
    maxBlocks: 20,
    requirements: {
      types: ["for", "write", "if"],
      nested: true,
    },
  },

  {
    id: "pixel-zahlen-zu-bild",
    title: "Zahlen werden zum Bild",
    subtitle: "Binärzahlen zurückübersetzen",
    description:
      "Ein Bild kommt als Liste von Binärzahlen mit „nächste Eingabe“ (read), eine Zahl je Zeile: schwarz ist 1, weiß ist 0, das linke Pixel ist die höchste Stelle. Male das Bild, beginnend oben links. Die Breite der Leinwand steht fest: Jede Zahl passt genau in eine Zeile. Zahlen und Bild sind in jeder Runde anders. Das Halbieren ohne Rest musst du selbst rechnen.",
    concept: "Zahl in Bits zerlegen: Rest und Division durch 2",
    difficulty: 4,
    setups: setups(
      pixelRound("numbersToImage", ["#.#", ".##", "###"]),
      pixelRound("numbersToImage", ["#..#", "####", "....", ".#.."]),
      pixelRound("numbersToImage", ["..#.#", "#####"]),
    ),
    available: [
      "goRight",
      "goLeft",
      "goDown",
      "paint",
      "read",
      "lists",
      "length",
      "item",
      "canvasWidth",
      "for",
      "repeat",
      "if",
      "set",
      "math",
      "logic",
    ],
    starter: "",
    solution: py(
      "zahlen = read()",
      "for z in range(length(zahlen)):",
      "    for _ in range(canvas_width() - 1):",
      "        go_right()",
      "    zahl = zahlen[z]",
      "    for s in range(canvas_width()):",
      "        if zahl % 2 == 1:",
      '            paint("black")',
      "        zahl = (zahl - zahl % 2) / 2",
      "        if s < canvas_width() - 1:",
      "            go_left()",
      "    if z < length(zahlen) - 1:",
      "        go_down()",
    ),
    hint: "Welches Bit der Zahl lässt sich am leichtesten bestimmen, und an welchem Pixel gehört es?",
    tips: [
      "Der Rest bei der Teilung durch 2 ist das letzte Bit der Zahl. Es gehört zum Pixel ganz rechts.",
      "Danach halbierst du die Zahl ohne Rest. Der Block „÷“ liefert auch Kommazahlen (7 ÷ 2 ist 3,5), also rechne (Zahl − Rest) ÷ 2. Das nächste Bit gehört zum Pixel links davon, du arbeitest dich von rechts nach links.",
      "Fahre pro Zeile zuerst ganz nach rechts. Dann Breite mal: bei Rest 1 malen, Zahl halbieren, ein Feld nach links.",
    ],
    check: {
      prompt:
        "Aus der Zahl 6 wird eine Zeile aus drei Pixeln. Welche Pixel sind schwarz?",
      answer: "Die linken zwei, denn 6 ist binär 110, also 4 + 2.",
      distractors: [
        "Die rechten zwei, denn das rechte Pixel hat die höchste Stelle 4.",
        "Alle drei, denn jede Zahl über 3 setzt jedes Bit.",
      ],
      explanation:
        "6 = 4 + 2 + 0, also die Bits 1, 1, 0 von links nach rechts. Der Rest 0 beim ersten Teilen ist das rechte Pixel, es bleibt leer.",
      misconception: "Das rechte Pixel hat die höchste Stelle",
    },
    maxBlocks: 22,
    requirements: {
      types: ["for", "if", "set"],
      nested: true,
      extraRounds: 2,
    },
  },

  {
    id: "pixel-lauflaenge-lesen",
    title: "Lauflängen decodieren",
    subtitle: "Zahlen beschreiben gleichfarbige Abschnitte",
    description:
      "Bei der Lauflängenkodierung wird eine Zeile durch die Längen ihrer gleichfarbigen Abschnitte gespeichert. Die Liste kommt mit „nächste Eingabe“ (read). Sie beginnt immer mit einem weißen Abschnitt, dann folgen abwechselnd schwarz und weiß. Fängt die Zeile schwarz an, steht am Anfang eine 0. Male die Zeile schwarz, beginnend links. Die Leinwand ist genau eine Zeile.",
    concept: "Lauflängenkodierung decodieren",
    difficulty: 4,
    setups: setups(
      pixelRound("runsDecode", ["..###.##"]),
      pixelRound("runsDecode", ["###..#...#."]),
      pixelRound("runsDecode", ["########"]),
      pixelRound("runsDecode", ["........"]),
    ),
    caseNames: [
      "Startrunde",
      "Die Zeile beginnt schwarz",
      "Ganze Zeile schwarz",
      "Ganze Zeile weiß",
    ],
    available: [
      "goRight",
      "goLeft",
      "goDown",
      "paint",
      "read",
      "lists",
      "length",
      "item",
      "canvasWidth",
      "column",
      "for",
      "repeat",
      "if",
      "set",
      "math",
      "logic",
    ],
    starter: "",
    solution: py(
      "laeufe = read()",
      "for i in range(length(laeufe)):",
      "    for _ in range(laeufe[i]):",
      "        if i % 2 == 1:",
      '            paint("black")',
      "        if column() < canvas_width() - 1:",
      "            go_right()",
    ),
    hint: "Welche Abschnitte der Liste sind schwarz, die mit gerader oder die mit ungerader Nummer?",
    tips: [
      "Jede Zahl der Liste ist eine Länge: So viele Felder haben dieselbe Farbe, eines nach dem anderen.",
      "Die Abschnitte wechseln sich ab, beginnend mit weiß. Entscheide anhand der Nummer in der Liste, ob gemalt wird.",
      "Gemalt wird bei den Abschnitten mit ungerader Nummer (1, 3, 5 …). Fahre nach jedem Feld weiter, außer am rechten Rand.",
    ],
    check: {
      prompt:
        "Die Lauflängen sind 0, 3, 2. Welche Zeile ist damit gespeichert?",
      answer: "Zuerst drei schwarze, dann zwei weiße Felder.",
      distractors: [
        "Zuerst drei weiße, dann zwei schwarze Felder.",
        "Fünf schwarze Felder, die zusammen einen Abschnitt bilden.",
      ],
      explanation:
        "Der erste Abschnitt ist weiß und hat die Länge 0, fehlt also. Danach folgen drei schwarze und zwei weiße Felder. Die 0 am Anfang zeigt, dass die Zeile mit schwarz beginnt.",
      misconception: "Die erste Zahl gehört immer zu einem schwarzen Abschnitt",
    },
    maxBlocks: 14,
    requirements: {
      types: ["for", "if"],
      nested: true,
      authoredCases: true,
      extraRounds: 2,
    },
  },

  {
    id: "pixel-farbcodes",
    title: "Farbcodes",
    subtitle: "Jede Farbe bekommt eine Zahl",
    role: "transfer",
    description:
      "Ein Farbbild wird mit Farbcodes gespeichert: 0 für ein leeres Feld, 1 für schwarz, 2 für rot und 3 für gelb. Das Bild ist schon gemalt. Gib für jedes Pixel seinen Farbcode mit „gib … aus“ (write) aus, Zeile für Zeile von links nach rechts, die oberste Zeile zuerst. Der Roboter startet oben links.",
    concept: "Farben in Codes übersetzen: Mehrfachverzweigung",
    difficulty: 4,
    setups: setups(fixedRound("colourCodes", ["#r.", "y#."])),
    available: [
      "goRight",
      "goLeft",
      "goDown",
      "fieldColour",
      "write",
      "canvasWidth",
      "canvasHeight",
      "for",
      "repeat",
      "if",
      "set",
      "math",
      "logic",
    ],
    starter: "",
    solution: py(
      "for z in range(canvas_height()):",
      "    for s in range(canvas_width()):",
      "        code = 0",
      '        if field_colour() == "black":',
      "            code = 1",
      '        if field_colour() == "red":',
      "            code = 2",
      '        if field_colour() == "yellow":',
      "            code = 3",
      "        write(code)",
      "        if s < canvas_width() - 1:",
      "            go_right()",
      "    for _ in range(canvas_width() - 1):",
      "        go_left()",
      "    if z < canvas_height() - 1:",
      "        go_down()",
    ),
    hint: "Welcher Code gilt, wenn keine der Farben passt?",
    tips: [
      "Für jedes Pixel entsteht genau ein Code. Lege eine Variable an, die vor den Vergleichen den Code für ein leeres Feld hat.",
      "Frage die Farben der Reihe nach ab und ändere die Variable, wenn eine Farbe passt.",
      "Gib den Code erst nach allen Vergleichen aus, damit pro Pixel nur ein Wert entsteht.",
    ],
    check: {
      prompt:
        "Ein Bild ist 3 Pixel breit und 2 Pixel hoch. Jede Farbe ist ein Code von 0 bis 3, das sind 2 Bits. Wie viele Bits braucht das Bild?",
      answer: "12 Bits, denn es sind 3 mal 2 Pixel mit je 2 Bits.",
      distractors: [
        "6 Bits, denn jedes Pixel braucht nur ein einziges Bit.",
        "5 Bits, denn Breite und Höhe werden zusammengezählt.",
      ],
      explanation:
        "n Bits unterscheiden 2 hoch n Farben: Zwei Bits ergeben vier Codes (00, 01, 10, 11). Der Speicherbedarf ist Breite mal Höhe mal Bits je Pixel. Echte Farbbilder speichern je Pixel drei solche Zahlen für Rot, Grün und Blau.",
      misconception: "Der Speicherbedarf hängt nur von der Zahl der Pixel ab",
    },
    maxBlocks: 24,
    requirements: {
      types: ["for", "write", "if"],
      nested: true,
    },
  },

  {
    id: "pixel-lauflaenge-erzeugen",
    title: "Lauflängen erzeugen",
    subtitle: "Eine Zeile komprimieren",
    role: "transfer",
    description:
      "Die Zeile ist schon gemalt. Gib ihre Lauflängenkodierung mit „gib … aus“ (write) aus: die Längen der gleichfarbigen Abschnitte von links nach rechts, jeweils eine Zahl. Der erste Abschnitt ist immer ein weißer, auch wenn er die Länge 0 hat. Der Roboter startet links. Die Zeile ist in jeder Runde anders.",
    concept: "Lauflängenkodierung erzeugen: Abschnitte zählen",
    difficulty: 5,
    setups: setups(
      pixelRound("runsEncode", ["..###.##"]),
      pixelRound("runsEncode", ["###..#...#."]),
      pixelRound("runsEncode", ["########"]),
      pixelRound("runsEncode", ["........"]),
    ),
    caseNames: [
      "Startrunde",
      "Die Zeile beginnt schwarz",
      "Ganze Zeile schwarz",
      "Ganze Zeile weiß",
    ],
    available: [
      "goRight",
      "goLeft",
      "goDown",
      "fieldColour",
      "write",
      "canvasWidth",
      "column",
      "for",
      "if",
      "set",
      "change",
      "math",
      "logic",
    ],
    starter: "",
    solution: py(
      "lauf = 0",
      "aktuell = 0",
      "for i in range(canvas_width()):",
      "    bit = 0",
      '    if field_colour() == "black":',
      "        bit = 1",
      "    if bit == aktuell:",
      "        lauf = lauf + 1",
      "    else:",
      "        write(lauf)",
      "        aktuell = bit",
      "        lauf = 1",
      "    if i < canvas_width() - 1:",
      "        go_right()",
      "write(lauf)",
    ),
    hint: "Wann ist ein Abschnitt zu Ende, und was geschieht mit dem letzten Abschnitt?",
    tips: [
      "Du brauchst eine Variable für die Länge des aktuellen Abschnitts und eine für seine Farbe.",
      "Hat das Pixel dieselbe Farbe wie der Abschnitt, wird er länger. Sonst gibst du seine Länge aus und beginnst einen neuen Abschnitt der Länge 1.",
      "Am Zeilenende gibt es keinen Farbwechsel mehr. Gib dort die Länge des letzten Abschnitts nach der Schleife noch aus.",
    ],
    check: {
      prompt: "Warum wird nach der Schleife noch einmal ein Wert ausgegeben?",
      answer:
        "Der letzte Abschnitt endet am Zeilenrand, nicht durch einen Farbwechsel.",
      distractors: [
        "Die Schleife überspringt in jeder Zeile das letzte Pixel.",
        "Die Ausgaben werden erst gespeichert, wenn das Programm endet.",
      ],
      explanation:
        "Ein Abschnitt wird ausgegeben, wenn die Farbe wechselt. Am Zeilenende wechselt nichts mehr, der letzte Abschnitt wäre verloren gegangen.",
      misconception: "Jeder Abschnitt endet durch einen Farbwechsel",
    },
    maxBlocks: 22,
    requirements: {
      types: ["for", "write", "if", "set"],
      authoredCases: true,
      extraRounds: 2,
    },
  },

  {
    id: "pixel-kompression",
    title: "Lohnt sich die Kompression?",
    subtitle: "Läufe zählen und vergleichen",
    role: "challenge",
    description:
      "Das Schwarz-Weiß-Bild ist schon gemalt. Ein Lauf ist ein Abschnitt gleichfarbiger Felder in einer Zeile und endet spätestens am Zeilenende. Gib zuerst die Zahl der Läufe des ganzen Bildes aus, danach, wie viele Zahlen die Lauflängenkodierung gegenüber den Pixeln spart. Vereinfachung: Ein Lauf zählt als eine Zahl, ein Pixel auch. Die Ersparnis kann negativ sein. Der Roboter startet oben links.",
    concept: "Kompression vergleichen: Läufe zählen, Speicher berechnen",
    difficulty: 5,
    setups: setups(
      pixelRound("compress", ["###...##", "........", "#.#.#.#."]),
      pixelRound("compress", ["####", "####"]),
      pixelRound("compress", ["#.#.#.", ".#.#.#"]),
    ),
    caseNames: [
      "Startrunde",
      "Nur gleichfarbige Zeilen",
      "Schachbrettmuster ohne Ersparnis",
    ],
    available: [
      "goRight",
      "goLeft",
      "goDown",
      "fieldColour",
      "write",
      "canvasWidth",
      "canvasHeight",
      "for",
      "repeat",
      "if",
      "set",
      "change",
      "math",
      "logic",
    ],
    starter: "",
    solution: py(
      "laeufe = 0",
      "for z in range(canvas_height()):",
      '    davor = ""',
      "    for s in range(canvas_width()):",
      "        if s == 0:",
      "            laeufe = laeufe + 1",
      "        else:",
      "            if field_colour() != davor:",
      "                laeufe = laeufe + 1",
      "        davor = field_colour()",
      "        if s < canvas_width() - 1:",
      "            go_right()",
      "    for _ in range(canvas_width() - 1):",
      "        go_left()",
      "    if z < canvas_height() - 1:",
      "        go_down()",
      "write(laeufe)",
      "write(canvas_width() * canvas_height() - laeufe)",
    ),
    hint: "Wann beginnt in einer Zeile ein neuer Abschnitt, und was gilt am Zeilenanfang?",
    tips: [
      "Ein neuer Abschnitt beginnt am Zeilenanfang und überall dort, wo die Farbe von der des vorigen Pixels abweicht.",
      "Merke dir die Farbe des vorigen Pixels in einer Variablen. Am Zeilenanfang gibt es kein voriges Pixel.",
      "Ausgegeben wird erst am Ende: zuerst die Zahl der Läufe, danach Zahl der Pixel minus Zahl der Läufe.",
    ],
    check: {
      prompt:
        "Eine Zeile aus 8 Pixeln wechselt bei jedem Pixel die Farbe. Wie viele Läufe hat die Zeile?",
      answer: "Acht Läufe, denn jedes Pixel bildet einen eigenen Lauf.",
      distractors: [
        "Zwei Läufe, denn es gibt nur zwei Farben in der Zeile.",
        "Ein Lauf, denn die Zeile ist ein einziges wiederholtes Muster.",
      ],
      explanation:
        "Ein Lauf endet bei jedem Farbwechsel. Wechselt die Farbe bei jedem Pixel, ist jeder Lauf nur 1 lang: Es gibt ebenso viele Läufe wie Pixel, und die Kodierung spart nichts.",
      misconception: "Lauflängenkodierung spart immer Speicher",
    },
    maxBlocks: 28,
    requirements: {
      types: ["for", "write", "if", "set"],
      nested: true,
      authoredCases: true,
      extraRounds: 2,
    },
  },
]);
makeVariable(pixelCodierung, [
  "pixel-bits-malen",
  "pixel-bild-aus-bits",
  "pixel-zeile-lesen",
  "pixel-zahlen-zu-bild",
  "pixel-lauflaenge-lesen",
  "pixel-lauflaenge-erzeugen",
  "pixel-kompression",
]);

export const pixelTasks = [
  ...pixelMuster,
  ...pixelBedingt,
  ...pixelDaten,
  ...pixelCodierung,
];
