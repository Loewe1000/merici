import type { Value } from "../engine.ts";
import { gruppe, UniverseError, type Universe } from "./types.ts";

/**
 * KI-Labor: eine Datentabelle mit einem Streudiagramm. Jeder Datensatz ist eine Zeile mit ganzzahligen
 * Merkmalen (und bei Trainingsdaten einer Klasse). Kinder werten die Daten aus (Summe, Mittelwert, Filter,
 * Häufigkeiten), bauen Klassifizierer (Schwelle, Entscheidungsbaum, nächster Nachbar) und trainieren ein
 * Perzeptron. Die Welt kennt nur Abfragen und drei Befehle; gerechnet wird im Programm des Kindes.
 *
 *  - `rows`/`classes`: Trainings- bzw. Auswertungsdaten, `test`/`testClasses`: Testdaten mit verdeckten Klassen.
 *  - `answer`: Welche Zahlen das Programm mit write() ausgeben muss (wird hier aus den Daten berechnet).
 *  - Markieren (`markRule`), Zuordnen (`classify`) und die Trenngerade des Perzeptrons (`separate`) sind eigene Ziele.
 *  - `random`: erzeugt bei jedem Start eine neue, mit festem Seed reproduzierbare Runde (`vary`).
 */
export type KiThemeId =
  | "obst"
  | "tage"
  | "wetter"
  | "pinguin"
  | "blumen"
  | "messung"
  | "logik"
  | "punkte";

export interface KiTheme {
  title: string;
  /** Spaltennamen, so schreibt sie das Kind in `merkmal(i, "gewicht")`. */
  features: string[];
  units: string[];
  classNames: string[];
  /** Darstellungsbereich je Merkmal (Achsen). */
  range: [number, number][];
  /** Typische Werte je Klasse und Merkmal (Erzeugung der Zufallsrunden). */
  cls: [number, number][][];
}

export const THEMES: Record<KiThemeId, KiTheme> = {
  obst: {
    title: "Obstkiste",
    features: ["gewicht", "laenge"],
    units: ["g", "mm"],
    classNames: ["Apfel", "Birne"],
    range: [
      [90, 270],
      [50, 130],
    ],
    cls: [
      [
        [110, 170],
        [60, 86],
      ],
      [
        [165, 250],
        [84, 120],
      ],
    ],
  },
  tage: {
    title: "Wettertage",
    features: ["temperatur", "regen"],
    units: ["°C", "mm"],
    classNames: ["trocken", "Regen"],
    range: [
      [0, 34],
      [0, 26],
    ],
    cls: [
      [
        [2, 32],
        [0, 4],
      ],
      [
        [0, 28],
        [5, 24],
      ],
    ],
  },
  wetter: {
    title: "Wetterstation",
    features: ["feuchte", "druck"],
    units: ["%", "hPa"],
    classNames: ["trocken", "Regen"],
    range: [
      [20, 100],
      [980, 1035],
    ],
    cls: [
      [
        [30, 95],
        [985, 1030],
      ],
      [
        [30, 95],
        [985, 1030],
      ],
    ],
  },
  pinguin: {
    title: "Pinguinkolonie",
    features: ["schnabel", "flosse"],
    units: ["mm", "mm"],
    classNames: ["Rotband", "Blaustirn", "Gelbfuß"],
    range: [
      [28, 62],
      [168, 232],
    ],
    cls: [
      [
        [32, 58],
        [175, 195],
      ],
      [
        [32, 42],
        [206, 225],
      ],
      [
        [48, 58],
        [206, 225],
      ],
    ],
  },
  blumen: {
    title: "Blumenbeet",
    features: ["kelch", "blatt"],
    units: ["mm", "mm"],
    classNames: ["Sorte A", "Sorte B"],
    range: [
      [0, 70],
      [0, 80],
    ],
    cls: [
      [
        [10, 30],
        [15, 35],
      ],
      [
        [40, 60],
        [45, 65],
      ],
    ],
  },
  messung: {
    title: "Messreihe",
    features: ["wert"],
    units: [""],
    classNames: ["Gruppe A", "Gruppe B"],
    range: [[0, 100]],
    cls: [[[5, 95]], [[5, 95]]],
  },
  logik: {
    title: "Logik-Tabelle",
    features: ["x1", "x2"],
    units: ["", ""],
    classNames: ["0", "1"],
    range: [
      [-0.4, 1.4],
      [-0.4, 1.4],
    ],
    cls: [
      [
        [0, 1],
        [0, 1],
      ],
      [
        [0, 1],
        [0, 1],
      ],
    ],
  },
  punkte: {
    title: "Punktwolke",
    features: ["x1", "x2"],
    units: ["", ""],
    classNames: ["blau", "orange"],
    range: [
      [0, 10],
      [0, 10],
    ],
    cls: [
      [
        [0, 10],
        [0, 10],
      ],
      [
        [0, 10],
        [0, 10],
      ],
    ],
  },
};

export type KiAnswer =
  | "countFirst"
  | "sum"
  | "mean"
  | "extremes"
  | "countAbove"
  | "classCounts"
  | "classMeans"
  | "bins"
  | "outliers"
  | "sorted"
  | "accRule"
  | "accNN"
  | "overfit"
  | "recall"
  | "weightedSum"
  | "step"
  | "perceptronAll"
  | "errorCount"
  | "updateStep"
  | "epoch"
  | "epochs"
  | "epochsWeights"
  | "trainEpochs"
  | "xorTrain"
  | "bestLine";

export interface KiCond {
  feature: string;
  op: ">" | "<";
  t: number;
}

export type KiRandomKind =
  | "plain"
  | "bins"
  | "outlier"
  | "threshold"
  | "means"
  | "two"
  | "tree"
  | "nn1"
  | "nn2"
  | "acc"
  | "knn3"
  | "overfit"
  | "predict"
  | "bias"
  | "neuron"
  | "update"
  | "points"
  | "weights"
  | "lrStart"
  | "xor";

export interface KiRandom {
  kind: KiRandomKind;
  /** Zahl der Datensätze (min, max). */
  n?: [number, number];
  /** Zahl der Testobjekte. */
  nTest?: number;
  /** Anteil der Klasse 1, Standard 0,5. */
  p?: number;
  /** Feste Grenze (Schwellenwert-Level). */
  t?: number;
  /** Mindestabstand der Daten von der Grenze. */
  margin?: number;
  /** Zufällige Grenze, die per read() ankommt. */
  readT?: [number, number];
}

export interface KiSetup {
  theme: KiThemeId;
  rows: number[][];
  classes?: number[];
  test?: number[][];
  testClasses?: number[];
  /** `test_class_of(i)` ist erlaubt (zum Messen der Genauigkeit). */
  showTestClasses?: boolean;
  answer?: KiAnswer;
  /** Hauptmerkmal des Levels. */
  feature?: string;
  /** Beschriftung der Ausgaben (eine je erwarteter Zahl). */
  labels?: string[];
  bins?: { start: number; width: number; count: number };
  /** Abstand vom Mittelwert, ab dem ein Wert als Ausreißer zählt. */
  dev?: number;
  /** Feste Regel „Merkmal > Grenze ist Klasse 1“ (Genauigkeit messen). */
  rule?: { feature: string; t: number };
  /** Diese Zeilen müssen markiert sein (alle Bedingungen zugleich). */
  markRule?: KiCond[];
  /** Anteil der Testobjekte, der richtig zugeordnet sein muss. */
  classify?: { minAccuracy: number };
  /** Die gezeigte Gerade muss alle Datensätze richtig trennen. */
  separate?: boolean;
  /** Die Gerade wird genau so oft gezeigt, wie Epochen nötig sind. */
  expectLines?: boolean;
  lr?: number;
  w0?: number[];
  /** Perzeptron-Schema statt Streudiagramm zeigen. */
  neuron?: boolean;
  inputs?: Value[];
  random?: KiRandom;
}

export interface KiState {
  marked: number[];
  assigned: (number | null)[];
  line: [number, number, number] | null;
  /** Die zuletzt gezeigten Geraden (höchstens 12, für die Ansicht). */
  lines: [number, number, number][];
  lineCalls: number;
}

export type Rng = () => number;

// ------------------------------------------------------------------ Hilfen

export const themeOf = (setup: KiSetup): KiTheme => THEMES[setup.theme];

const int = (r: Rng, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const pick = <T>(r: Rng, list: T[]): T => list[Math.floor(r() * list.length)];
export const fmt = (value: number): string => String(Math.round(value * 10000) / 10000).replace(".", ",");

/** Geradengleichung, negative Zahlen mit Minuszeichen statt „+ -2“. */
export const lineText = (line: readonly number[]): string => {
  const term = (v: number) => (v < 0 ? `− ${fmt(-v)}` : `+ ${fmt(v)}`);
  const first = line[0] < 0 ? `−${fmt(-line[0])}` : fmt(line[0]);
  return `${first} · x1 ${term(line[1])} · x2 ${term(line[2])} = 0`;
};

export function featureIndex(setup: KiSetup, name: Value): number {
  const features = themeOf(setup).features;
  if (typeof name === "number" && Number.isInteger(name) && name >= 0 && name < features.length)
    return name;
  const at = typeof name === "string" ? features.indexOf(name) : -1;
  if (at < 0)
    throw new UniverseError(
      `Das Merkmal ${typeof name === "string" ? `„${name}“` : String(name)} gibt es nicht. Hier gibt es: ${features.map((f) => `„${f}“`).join(", ")}.`,
      "feature",
    );
  return at;
}

export const predict = (w: number[], x: number[]): number =>
  w[0] * x[0] + w[1] * x[1] + w[2] >= 0 ? 1 : 0;

/** Eine Epoche des Perzeptrons: alle Zeilen der Reihe nach, Lernregel nach jeder Zeile. */
export function perceptronEpoch(
  rows: number[][],
  classes: number[],
  w: number[],
  lr: number,
): { w: number[]; errors: number } {
  const next = [...w];
  let errors = 0;
  rows.forEach((x, i) => {
    const error = classes[i] - predict(next, x);
    if (error !== 0) errors++;
    next[0] += lr * error * x[0];
    next[1] += lr * error * x[1];
    next[2] += lr * error;
  });
  return { w: next, errors };
}

/** Training, bis eine Epoche ohne Fehler bleibt (diese letzte Epoche zählt mit). */
export function perceptronTrain(
  rows: number[][],
  classes: number[],
  w0: number[],
  lr: number,
  limit = 500,
): { w: number[]; epochs: number; converged: boolean } {
  let w = [...w0];
  for (let epoch = 1; epoch <= limit; epoch++) {
    const result = perceptronEpoch(rows, classes, w, lr);
    w = result.w;
    if (result.errors === 0) return { w, epochs: epoch, converged: true };
  }
  return { w, epochs: limit, converged: false };
}

export const dist2 = (a: number[], b: number[]): number =>
  a.reduce((sum, value, i) => sum + (value - b[i]) ** 2, 0);

/** Nächster Nachbar: erste Zeile mit dem kleinsten Abstand; `unique` meldet Gleichstände. */
export function nearest(rows: number[][], x: number[]): { index: number; unique: boolean } {
  let best = -1,
    bestDistance = Infinity,
    unique = true;
  rows.forEach((row, i) => {
    const d = dist2(row, x);
    if (d < bestDistance) {
      best = i;
      bestDistance = d;
      unique = true;
    } else if (d === bestDistance) unique = false;
  });
  return { index: best, unique };
}

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** Die Zahlen, die das Programm für `setup.answer` ausgeben muss. */
export function answerOf(setup: KiSetup): number[] | undefined {
  if (!setup.answer) return undefined;
  const theme = themeOf(setup);
  const rows = setup.rows,
    classes = setup.classes ?? [];
  const fi = featureIndex(setup, setup.feature ?? theme.features[0]);
  const col = rows.map((row) => row[fi]);
  const inputs = (setup.inputs ?? []) as number[];
  const test = setup.test ?? [],
    truth = setup.testClasses ?? [];
  switch (setup.answer) {
    case "countFirst":
      return [rows.length, col[0]];
    case "sum":
      return [col.reduce((a, b) => a + b, 0)];
    case "mean":
      return [mean(col)];
    case "extremes": {
      const top = Math.max(...col);
      return [top, col.indexOf(top), Math.min(...col)];
    }
    case "countAbove":
      return [col.filter((value) => value > inputs[0]).length];
    case "classCounts":
      return [0, 1].map((k) => classes.filter((c) => c === k).length);
    case "classMeans":
      return [0, 1].map((k) => mean(col.filter((_, i) => classes[i] === k)));
    case "bins": {
      const { start, width, count } = setup.bins!;
      const counts = Array<number>(count).fill(0);
      for (const value of col) {
        const at = Math.floor((value - start) / width);
        if (at >= 0 && at < count) counts[at]++;
      }
      return counts;
    }
    case "outliers": {
      const m = mean(col);
      return col.filter((value) => Math.abs(value - m) > (setup.dev ?? 30));
    }
    case "sorted":
      return [...col].sort((a, b) => a - b);
    case "accRule": {
      const f = featureIndex(setup, setup.rule!.feature);
      const guess = test.map((row) => (row[f] > setup.rule!.t ? 1 : 0));
      const count = (said: number, real: number) =>
        guess.filter((g, i) => g === said && truth[i] === real).length;
      return [(100 * (count(0, 0) + count(1, 1))) / test.length, count(1, 0), count(0, 1)];
    }
    case "accNN": {
      const trainOk = rows.filter((row, i) => classes[nearest(rows, row).index] === classes[i]).length;
      const testOk = test.filter((row, i) => classes[nearest(rows, row).index] === truth[i]).length;
      return [(100 * trainOk) / rows.length, (100 * testOk) / test.length];
    }
    case "overfit": {
      const share = (data: number[][], real: number[], guess: (x: number[]) => number) =>
        (100 * data.filter((x, i) => guess(x) === real[i]).length) / data.length;
      const one = (x: number[]) => classes[nearest(rows, x).index];
      const three = (x: number[]) => vote3(rows, classes, x);
      return [
        share(rows, classes, one),
        share(test, truth, one),
        share(rows, classes, three),
        share(test, truth, three),
      ];
    }
    case "recall": {
      const ok = test.filter((row, i) => classes[nearest(rows, row).index] === truth[i]).length;
      const ones = truth.filter((c) => c === 1).length;
      const hit = test.filter(
        (row, i) => truth[i] === 1 && classes[nearest(rows, row).index] === 1,
      ).length;
      return [(100 * ok) / test.length, ones ? (100 * hit) / ones : 0];
    }
    case "weightedSum":
      return [inputs[2] * inputs[0] + inputs[3] * inputs[1] + inputs[4]];
    case "step":
      return [inputs[2] * inputs[0] + inputs[3] * inputs[1] + inputs[4] >= 0 ? 1 : 0];
    case "perceptronAll":
      return rows.map((row) => predict(inputs, row));
    case "errorCount":
      return [rows.filter((row, i) => predict(inputs, row) !== classes[i]).length];
    case "updateStep": {
      const [w1, w2, b, x1, x2, target, lr] = inputs;
      const error = target - predict([w1, w2, b], [x1, x2]);
      return [w1 + lr * error * x1, w2 + lr * error * x2, b + lr * error];
    }
    case "epoch":
      return perceptronEpoch(rows, classes, setup.w0 ?? [0, 0, 0], setup.lr ?? 1).w;
    case "epochs":
      return [perceptronTrain(rows, classes, inputs.slice(1, 4), inputs[0]).epochs];
    case "epochsWeights":
      // Je Lauf vier Eingaben: Lernrate, w1, w2, b.
      return Array.from({ length: inputs.length / 4 }, (_, k) => {
        const trained = perceptronTrain(rows, classes, inputs.slice(4 * k + 1, 4 * k + 4), inputs[4 * k]);
        return [trained.epochs, ...trained.w];
      }).flat();
    case "trainEpochs":
      return [perceptronTrain(rows, classes, setup.w0 ?? [0, 0, 0], setup.lr ?? 1).epochs];
    case "xorTrain": {
      let w = inputs.length > 3 ? inputs.slice(1, 4) : (setup.w0 ?? [0, 0, 0]),
        errors = 0;
      for (let e = 0; e < inputs[0]; e++) {
        const result = perceptronEpoch(rows, classes, w, setup.lr ?? 1);
        w = result.w;
        errors = result.errors;
      }
      return [errors, ...w];
    }
    case "bestLine": {
      let best = 0;
      for (let a = -2; a <= 2; a++)
        for (let b = -2; b <= 2; b++)
          for (let c = -2; c <= 2; c++)
            best = Math.max(
              best,
              rows.filter((row, i) => predict([a, b, c], row) === classes[i]).length,
            );
      return [best];
    }
  }
}

/** Wie oft die Gerade gezeigt werden muss (einmal je Epoche). */
export function expectedLineCalls(setup: KiSetup): number | undefined {
  if (!setup.expectLines) return undefined;
  if (setup.answer === "xorTrain") return (setup.inputs as number[])[0];
  return perceptronTrain(setup.rows, setup.classes ?? [], setup.w0 ?? [0, 0, 0], setup.lr ?? 1).epochs;
}

export const markedRows = (setup: KiSetup): number[] =>
  setup.rows
    .map((row, i) => ({ row, i }))
    .filter(({ row }) =>
      (setup.markRule ?? []).every((cond) => {
        const value = row[featureIndex(setup, cond.feature)];
        return cond.op === ">" ? value > cond.t : value < cond.t;
      }),
    )
    .map(({ i }) => i);

/** Beschreibt einen Datensatz so, wie ihn das Kind in der Tabelle sieht. */
export function describeRow(setup: KiSetup, row: number[]): string {
  return themeOf(setup)
    .features.map((name, i) => `${name} ${fmt(row[i])}`)
    .join(", ");
}

// --------------------------------------------------------------- Zufallsrunden

const classRow = (r: Rng, theme: KiTheme, c: number): number[] =>
  theme.cls[c].map(([a, b]) => int(r, a, b));

/** Senkt Werte so, dass die Summe durch die Anzahl teilbar ist (ganzzahliger Mittelwert). */
function fixMean(rows: number[][], f: number, only: number[], lo: number) {
  if (!only.length) return;
  let remainder = only.reduce((a, i) => a + rows[i][f], 0) % only.length;
  for (const i of only) {
    if (!remainder) break;
    if (rows[i][f] - 1 >= lo) {
      rows[i][f] -= 1;
      remainder--;
    }
  }
}

function plainRound(setup: KiSetup, r: Rng, spec: KiRandom): KiSetup {
  const theme = themeOf(setup);
  const n = int(r, spec.n![0], spec.n![1]);
  const fi = featureIndex(setup, setup.feature ?? theme.features[0]);
  const classes = Array.from({ length: n }, () => (r() < (spec.p ?? 0.5) ? 1 : 0));
  if (spec.p !== undefined && spec.p < 0.25) {
    // Wenige Klasse-1-Zeilen: mindestens zwei, höchstens ein Fünftel.
    const ones = classes.map((c, i) => (c ? i : -1)).filter((i) => i >= 0);
    while (ones.length > Math.max(2, Math.floor(n / 5))) classes[ones.pop()!] = 0;
    while (ones.length < 2) {
      const spot = classes.findIndex((c) => c === 0);
      classes[spot] = 1;
      ones.push(spot);
    }
  }
  if (!classes.includes(1)) classes[int(r, 0, n - 1)] = 1;
  if (!classes.includes(0)) classes[int(r, 0, n - 1)] = 0;
  const rows = classes.map((c) => classRow(r, theme, c));
  const answer = setup.answer;
  if (answer === "mean" || answer === "sum")
    fixMean(rows, fi, rows.map((_, i) => i), theme.cls[0][fi][0]);
  if (answer === "classMeans")
    for (const k of [0, 1])
      fixMean(
        rows,
        fi,
        classes.map((c, i) => (c === k ? i : -1)).filter((i) => i >= 0),
        theme.cls[k][fi][0],
      );
  if (answer === "extremes") {
    // Größter und kleinster Wert kommen nur einmal vor.
    for (const [pickValue, step] of [
      [Math.max, -1],
      [Math.min, 1],
    ] as const) {
      const target = pickValue(...rows.map((row) => row[fi]));
      let seen = false;
      for (const row of rows)
        if (row[fi] === target) {
          if (seen) row[fi] += step;
          seen = true;
        }
    }
  }
  let inputs = setup.inputs;
  if (answer === "countAbove") {
    const t = int(r, 140, 190);
    for (const row of rows) if (row[fi] === t) row[fi] += 1;
    inputs = [t];
  }
  for (const cond of setup.markRule ?? []) {
    const k = featureIndex(setup, cond.feature);
    for (const row of rows) if (row[k] === cond.t) row[k] += 1;
  }
  return { ...setup, rows, classes, ...(inputs ? { inputs } : {}) };
}

/** Zweites Merkmal (Länge) passend zur Klasse, die sich aus dem Gewicht ergibt. */
const withLength = (r: Rng, theme: KiTheme, values: number[]) => {
  const classes = values.map((v) => (v >= 165 ? 1 : 0));
  const rows = values.map((v, i) => [
    v,
    int(r, theme.cls[classes[i]][1][0], theme.cls[classes[i]][1][1]),
  ]);
  return { rows, classes };
};

function binsRound(setup: KiSetup, r: Rng, spec: KiRandom): KiSetup {
  const { start, width, count } = setup.bins!;
  const span = width * count;
  const n = int(r, spec.n![0], spec.n![1]);
  const values = Array.from({ length: n }, () =>
    Math.max(start, Math.min(start + span - 1, Math.round(start + (span * (r() + r())) / 2))),
  );
  return { ...setup, ...withLength(r, themeOf(setup), values) };
}

function outlierRound(setup: KiSetup, r: Rng, spec: KiRandom): KiSetup {
  const dev = setup.dev ?? 30;
  for (let attempt = 0; attempt < 500; attempt++) {
    const n = int(r, spec.n![0], spec.n![1]);
    const centre = int(r, 140, 190);
    const values = Array.from({ length: n }, () => centre + int(r, -12, 12));
    const high = int(r, 0, n - 1);
    values[high] = centre + int(r, 42, 65);
    if (r() < 0.6) values[(high + 1 + int(r, 0, n - 2)) % n] = centre - int(r, 42, 65);
    const m = mean(values);
    if (values.some((v) => Math.abs(Math.abs(v - m) - dev) < 4)) continue;
    if (values.reduce((a, b) => a + b, 0) % n !== 0) continue;
    return { ...setup, ...withLength(r, themeOf(setup), values) };
  }
  return setup;
}

const noisy = (r: Rng, centre: number, spread: number) => centre + int(r, -spread, spread);

/** Wiederholt die Erzeugung, bis `ok` die Runde annimmt (feste Seeds geben feste Runden). */
function until(
  setup: KiSetup,
  make: () => Partial<KiSetup>,
  ok: (candidate: KiSetup) => boolean,
): KiSetup {
  let last = setup;
  for (let attempt = 0; attempt < 4000; attempt++) {
    const candidate: KiSetup = { ...setup, ...make() };
    last = candidate;
    if (ok(candidate)) return candidate;
  }
  return last;
}
/** Die Nummern 0 bis n − 1 in zufälliger Reihenfolge. */
const shuffled = (r: Rng, n: number): number[] =>
  Array.from({ length: n }, (_, i) => ({ i, at: r() }))
    .sort((a, b) => a.at - b.at)
    .map((item) => item.i);
/** Folgen die Klassen einem festen Takt (jedes zweite, dritte, vierte)? Dann ginge es ohne die Daten. */
const periodic = (classes: number[]): boolean =>
  [1, 2, 3, 4].some((p) => classes.every((c, i) => i < p || c === classes[i - p]));

const noTies = (c: KiSetup): boolean => {
  if (new Set(c.rows.map((row) => row.join(","))).size !== c.rows.length) return false;
  return (c.test ?? []).every((x) => nearest(c.rows, x).unique);
};

const nnAllRight = (c: KiSetup): boolean =>
  (c.test ?? []).every((x, i) => c.classes![nearest(c.rows, x).index] === c.testClasses![i]);

/** Die drei nächsten Nachbarn jedes Punkts stehen ohne Gleichstand fest. */
const threeNearestClear = (c: KiSetup, points: number[][]): boolean =>
  points.every((x) => {
    const d = c.rows.map((row) => dist2(row, x)).sort((a, b) => a - b);
    return d[0] < d[1] && d[1] < d[2] && d[2] < d[3];
  });

/** Die Gerade läuft durch das Bild der Logik-Tabelle. */
const crossesLogic = ([w1, w2, b]: number[]): boolean => {
  const sides = [-0.4, 1.4].flatMap((x) => [-0.4, 1.4].map((y) => w1 * x + w2 * y + b));
  return Math.min(...sides) < 0 && Math.max(...sides) > 0;
};

/** XOR-Start, bei dem das Training sichtbar etwas ändert: mindestens drei Geraden im Bild, Ende ungleich Start. */
function xorMoves([epochs, ...start]: number[]): boolean {
  let w = start;
  const lines = new Set<string>();
  for (let e = 0; e < epochs; e++) {
    w = perceptronEpoch([[0, 0], [0, 1], [1, 0], [1, 1]], [0, 1, 1, 0], w, 1).w;
    if (crossesLogic(w)) lines.add(w.join(","));
  }
  return lines.size >= 3 && w.join(",") !== start.join(",");
}

/** Dreier-Abstimmung der drei nächsten Nachbarn. */
export function vote3(rows: number[][], classes: number[], x: number[]): number {
  const order = rows
    .map((row, i) => ({ i, d: dist2(row, x) }))
    .sort((a, b) => a.d - b.d || a.i - b.i);
  return order.slice(0, 3).reduce((s, { i }) => s + classes[i], 0) >= 2 ? 1 : 0;
}

function pointsRound(setup: KiSetup, r: Rng, spec: KiRandom): KiSetup {
  const kind = spec.kind;
  for (let attempt = 0; attempt < 3000; attempt++) {
    const n = int(r, spec.n![0], spec.n![1]);
    const a = int(r, 1, 3) * (r() < 0.5 ? 1 : -1),
      b = int(r, 1, 3) * (r() < 0.5 ? 1 : -1);
    const c = -(a * 5 + b * 5) + int(r, -4, 4);
    const rows: number[][] = [],
      classes: number[] = [];
    for (let guard = 0; rows.length < n && guard < 400; guard++) {
      const x = [int(r, 0, 10), int(r, 0, 10)];
      const s = a * x[0] + b * x[1] + c;
      if (Math.abs(s) < 3 && kind !== "weights") continue;
      if (rows.some((row) => row[0] === x[0] && row[1] === x[1])) continue;
      rows.push(x);
      classes.push(s >= 0 ? 1 : 0);
    }
    if (rows.length < n) continue;
    if (classes.filter((k) => k === 1).length < 3 || classes.filter((k) => k === 0).length < 3)
      continue;
    let w0 = setup.w0 ?? [0, 0, 0];
    let inputs = setup.inputs;
    let testData: Partial<KiSetup> = {};
    if (kind === "weights") {
      const w = [int(r, -3, 3), int(r, -3, 3), int(r, -8, 8)];
      const wrong = rows.filter((row, i) => predict(w, row) !== classes[i]).length;
      if (wrong < 1 || wrong > rows.length - 2) continue;
      if (setup.answer === "perceptronAll") {
        const ones = rows.filter((row) => predict(w, row) === 1).length;
        if (ones < 2 || ones > rows.length - 2) continue;
      }
      inputs = w;
    } else {
      let lr = setup.lr ?? 1;
      if (kind === "lrStart") {
        // Zweiter Lauf: derselbe Datensatz, Start ungleich 0.
        const other = [int(r, -3, 3), int(r, -3, 3), int(r, -4, 4)];
        lr = pick(r, [0.5, 1, 1, 2]);
        const second = perceptronTrain(rows, classes, other, lr);
        const first = perceptronTrain(rows, classes, [0, 0, 0], lr);
        if (!second.converged || second.epochs > 24 || second.epochs === first.epochs) continue;
        inputs = [lr, 0, 0, 0, lr, ...other];
        w0 = [0, 0, 0];
      }
      const trained = perceptronTrain(rows, classes, w0, lr);
      if (!trained.converged || trained.epochs < (setup.answer === "trainEpochs" ? 4 : 2) ||
        trained.epochs > (kind === "lrStart" ? 24 : 16))
        continue;
      if (setup.answer === "epoch") {
        const after = perceptronEpoch(rows, classes, w0, lr).w;
        if (after.filter((v) => v !== 0).length < 3) continue;
      }
      if (kind === "predict") {
        // Neue Punkte nahe der wahren Grenze, je Klasse gleich viele. Mindestens einen sagt das
        // fertig trainierte Perzeptron falsch voraus, höchstens zwei.
        const test: number[][] = [],
          testClasses: number[] = [];
        const nTest = spec.nTest ?? 6;
        for (let guard = 0; test.length < nTest && guard < 600; guard++) {
          const x = [int(r, 0, 10), int(r, 0, 10)];
          const s = a * x[0] + b * x[1] + c;
          const k = s >= 0 ? 1 : 0;
          if (Math.abs(s) > 4 || testClasses.filter((t) => t === k).length >= nTest / 2) continue;
          if ([...rows, ...test].some((row) => row[0] === x[0] && row[1] === x[1])) continue;
          test.push(x);
          testClasses.push(k);
        }
        const wrong = test.filter((x, i) => predict(trained.w, x) !== testClasses[i]).length;
        if (test.length < nTest || wrong < 1 || wrong > 2) continue;
        testData = { test, testClasses };
      }
    }
    return { ...setup, rows, classes, ...testData, ...(inputs ? { inputs } : {}), w0 };
  }
  return setup;
}

function pair(
  r: Rng,
  n: number,
  make: (c: number) => number[],
  classCount = 2,
): { rows: number[][]; classes: number[] } {
  for (let attempt = 0; attempt < 500; attempt++) {
    const classes = Array.from({ length: n }, () => int(r, 0, classCount - 1));
    if ([...Array(classCount).keys()].every((k) => classes.filter((c) => c === k).length >= 2))
      return { rows: classes.map(make), classes };
  }
  const classes = Array.from({ length: n }, (_, i) => i % classCount);
  return { rows: classes.map(make), classes };
}

/** Erzeugt die Runde zu `setup.random` (gleicher Seed, gleiche Runde). */
function build(setup: KiSetup, r: Rng): KiSetup {
  const spec = setup.random!;
  const theme = themeOf(setup);
  switch (spec.kind) {
    case "plain": {
      // Mit Markier-Regel: mindestens zwei Zeilen passen, mindestens zwei nicht.
      let round = plainRound(setup, r, spec);
      for (let attempt = 0; setup.markRule && attempt < 200; attempt++) {
        const hits = markedRows(round).length;
        if (hits >= 2 && hits <= round.rows.length - 2) break;
        round = plainRound(setup, r, spec);
      }
      return round;
    }
    case "bins":
      return binsRound(setup, r, spec);
    case "outlier":
      return outlierRound(setup, r, spec);
    case "threshold": {
      const f = featureIndex(setup, setup.feature ?? theme.features[0]);
      const [lo, hi] = theme.range[f];
      const margin = spec.margin ?? 8;
      const t = spec.readT ? int(r, spec.readT[0], spec.readT[1]) : (spec.t ?? 150);
      const make = (n: number) =>
        pair(r, n, (c) => {
          const row = classRow(r, theme, c);
          row[f] = c ? int(r, t + margin, hi - 10) : int(r, lo + 10, t - margin);
          return row;
        });
      const train = make(int(r, 8, 12)),
        test = make(spec.nTest ?? 8);
      return {
        ...setup,
        rows: train.rows,
        classes: train.classes,
        test: test.rows,
        testClasses: test.classes,
        ...(spec.readT ? { inputs: [t] } : {}),
      };
    }
    case "means": {
      const f = featureIndex(setup, setup.feature ?? theme.features[0]);
      const spread = 14;
      return until(
        setup,
        () => {
          const c0 = int(r, 105, 185),
            c1 = c0 + int(r, 2 * spread + 14, 2 * spread + 40);
          const make = (n: number) =>
            pair(r, n, (c) => {
              const row = classRow(r, theme, c);
              row[f] = noisy(r, c ? c1 : c0, spread);
              return row;
            });
          const train = make(int(r, 8, 12)),
            test = make(spec.nTest ?? 8);
          return { rows: train.rows, classes: train.classes, test: test.rows, testClasses: test.classes };
        },
        (c) => {
          const m = [0, 1].map((k) =>
            mean(c.rows.filter((_, i) => c.classes![i] === k).map((row) => row[f])),
          );
          const t = (m[0] + m[1]) / 2;
          return (
            c.test!.every((row, i) => (row[f] > t ? 1 : 0) === c.testClasses![i]) &&
            c.rows.every((row, i) => (row[f] > t ? 1 : 0) === c.classes![i]) &&
            [...c.test!, ...c.rows].every((row) => Math.abs(row[f] - t) >= 3)
          );
        },
      );
    }
    case "two": {
      const make = (n: number) => {
        for (let attempt = 0; attempt < 800; attempt++) {
          const rows: number[][] = [],
            classes: number[] = [];
          while (rows.length < n) {
            const x = [int(r, 30, 95), int(r, 985, 1030)];
            if (Math.abs(x[0] - 65) < 4 || Math.abs(x[1] - 1005) < 3) continue;
            rows.push(x);
            classes.push(x[0] > 65 && x[1] < 1005 ? 1 : 0);
          }
          const mixed = rows.filter((x) => x[0] > 65 !== x[1] < 1005).length;
          if (
            classes.filter((k) => k === 1).length >= Math.floor(n / 4) &&
            classes.filter((k) => k === 0).length >= Math.floor(n / 4) &&
            mixed >= 2
          )
            return { rows, classes };
        }
        return { rows: [[80, 990]], classes: [1] };
      };
      const train = make(int(r, 10, 14)),
        test = make(spec.nTest ?? 10);
      return { ...setup, rows: train.rows, classes: train.classes, test: test.rows, testClasses: test.classes };
    }
    case "tree": {
      const make = (n: number) => pair(r, n, (c) => classRow(r, theme, c), 3);
      const train = make(int(r, 9, 12)),
        test = make(spec.nTest ?? 9);
      return { ...setup, rows: train.rows, classes: train.classes, test: test.rows, testClasses: test.classes };
    }
    case "nn1":
      return until(
        setup,
        () => {
          // Lage und Breite der Blöcke wechseln je Runde, B bleibt in der Mitte.
          const mid = int(r, 32, 68),
            half = int(r, 8, 12);
          const left = mid - half - int(r, 8, 12),
            right = mid + half + int(r, 8, 12);
          const blocks: [number, number, number][] = [
            [Math.max(0, left - int(r, 14, 22)), left, 0],
            [mid - half, mid + half, 1],
            [right, Math.min(100, right + int(r, 14, 22)), 0],
          ];
          const rows: number[][] = [],
            classes: number[] = [];
          for (const [lo, hi, c] of blocks)
            for (let i = 0, count = int(r, 3, 4); i < count; i++) {
              rows.push([int(r, lo, hi)]);
              classes.push(c);
            }
          const test: number[][] = [],
            testClasses: number[] = [];
          for (const i of shuffled(r, spec.nTest ?? 8)) {
            const [lo, hi, c] = blocks[i % 3];
            test.push([int(r, lo, hi)]);
            testClasses.push(c);
          }
          return { rows, classes, test, testClasses };
        },
        (c) => noTies(c) && nnAllRight(c) && !periodic(c.testClasses!),
      );
    case "nn2":
      return until(
        setup,
        () => {
          // Die Gruppen rücken je Runde gemeinsam, und die Diagonalen tauschen die Klasse.
          const dx = int(r, -11, 11),
            dy = int(r, -12, 12),
            swap = r() < 0.5 ? 1 : 0;
          const centres: [number, number, number][] = [
            [18 + dx, 22 + dy, swap],
            [52 + dx, 58 + dy, swap],
            [18 + dx, 58 + dy, 1 - swap],
            [52 + dx, 22 + dy, 1 - swap],
          ];
          const rows: number[][] = [],
            classes: number[] = [];
          for (const [x, y, c] of centres)
            for (let i = 0, count = int(r, 2, 3); i < count; i++) {
              rows.push([noisy(r, x, 7), noisy(r, y, 7)]);
              classes.push(c);
            }
          const test: number[][] = [],
            testClasses: number[] = [];
          for (const i of shuffled(r, spec.nTest ?? 8)) {
            const [x, y, c] = centres[i % 4];
            test.push([noisy(r, x, 7), noisy(r, y, 7)]);
            testClasses.push(c);
          }
          return { rows, classes, test, testClasses };
        },
        (c) => noTies(c) && nnAllRight(c) && !periodic(c.testClasses!),
      );
    case "acc":
      return until(
        setup,
        () => {
          const make = (n: number) => {
            const classes = Array.from({ length: n }, (_, i) => (i % 2 ? 1 : 0));
            const rows = classes.map((c) => [
              c ? int(r, 150, 250) : int(r, 110, 180),
              c ? int(r, 75, 118) : int(r, 60, 96),
            ]);
            return { rows, classes };
          };
          const train = make(spec.n![0]),
            test = make(spec.nTest ?? 10);
          return { rows: train.rows, classes: train.classes, test: test.rows, testClasses: test.classes };
        },
        (c) => {
          const out = answerOf(c)!;
          if (c.answer === "accRule")
            return out[0] >= 60 && out[0] <= 90 && out[1] > 0 && out[2] > 0 && out[1] !== out[2];
          return noTies(c) && out[1] >= 50 && out[1] <= 90;
        },
      );
    case "knn3":
      return until(
        setup,
        () => {
          // Eine Sorte liegt in zwei Gruppen beiderseits der anderen. Ihr Mittelpunkt sagt deshalb nichts aus.
          const [ux, uy] = pick(r, [
            [1, 0],
            [0, 1],
            [1, 1],
            [1, -1],
          ]);
          const sep = ux && uy ? 17 : 23;
          const cx = 35 + int(r, -4, 4),
            cy = 40 + int(r, -6, 6),
            split = r() < 0.5 ? 1 : 0;
          const groups: [number, number, number, number][] = [
            [cx - ux * sep, cy - uy * sep, split, int(r, 3, 4)],
            [cx, cy, 1 - split, int(r, 5, 6)],
            [cx + ux * sep, cy + uy * sep, split, int(r, 3, 4)],
          ];
          const rows: number[][] = [],
            classes: number[] = [];
          for (const [x, y, c, size] of groups)
            for (let i = 0; i < size; i++) {
              rows.push([noisy(r, x, 7), noisy(r, y, 7)]);
              classes.push(c);
            }
          // Zwei falsch beschriftete Trainingspunkte, je einer aus beiden Sorten (Rauschen).
          for (const k of [0, 1])
            classes[pick(r, classes.flatMap((c, i) => (c === k ? [i] : [])))] = 1 - k;
          const points = [0, 1, 2, 1].map((g) => {
            const [x, y, c] = groups[g];
            return { row: [noisy(r, x, 7), noisy(r, y, 7)], c, at: r() };
          });
          points.sort((a, b) => a.at - b.at);
          return { rows, classes, test: points.map((p) => p.row), testClasses: points.map((p) => p.c) };
        },
        (c) => {
          if (!noTies(c) || !threeNearestClear(c, c.test!)) return false;
          const centre = [0, 1].map((k) => {
            const own = c.rows.filter((_, i) => c.classes![i] === k);
            return [0, 1].map((f) => mean(own.map((row) => row[f])));
          });
          return (
            c.test!.every((x, i) => vote3(c.rows, c.classes!, x) === c.testClasses![i]) &&
            c.test!.some((x, i) => c.classes![nearest(c.rows, x).index] !== c.testClasses![i]) &&
            c.test!.some((x, i) => nearest(centre, x).index !== c.testClasses![i])
          );
        },
      );
    case "overfit": {
      // Wechselnde Größen, damit keine der Genauigkeiten aus einer anderen Runde abgeschrieben passt.
      const wanted = pick(r, [75, 87.5, 100]);
      return until(
        setup,
        () => {
          // Lage der Gruppen und Richtung der Trennung wechseln je Runde.
          const [ux, uy] = pick(r, [
            [1, 0],
            [0, 1],
            [1, 1],
            [1, -1],
          ]);
          const sep = (ux && uy ? 13 : 17) * (r() < 0.5 ? 1 : -1);
          const cx = 35 + int(r, -6, 6),
            cy = 40 + int(r, -8, 8);
          const centres: [number, number, number][] = [
            [cx - ux * sep, cy - uy * sep, 0],
            [cx + ux * sep, cy + uy * sep, 1],
          ];
          const rows: number[][] = [],
            classes: number[] = [];
          const size = int(r, spec.n![0] / 2, spec.n![1] / 2);
          for (const [x, y, c] of centres)
            for (let i = 0; i < size; i++) {
              rows.push([noisy(r, x, 11), noisy(r, y, 11)]);
              classes.push(c);
            }
          // Falsch beschriftete Trainingspunkte (Rauschen): einer je Sorte, manchmal ein dritter.
          const spots = new Set([int(r, 0, size - 1), int(r, size, 2 * size - 1)]);
          if (size > 4 && r() < 0.5) while (spots.size < 3) spots.add(int(r, 0, 2 * size - 1));
          for (const spot of spots) classes[spot] = 1 - classes[spot];
          const test: number[][] = [],
            testClasses: number[] = [];
          for (let i = 0; i < (spec.nTest ?? 8); i++) {
            const [x, y, c] = centres[i % 2];
            test.push([noisy(r, x, 11), noisy(r, y, 11)]);
            testClasses.push(c);
          }
          return { rows, classes, test, testClasses };
        },
        (c) => {
          if (!noTies(c) || !threeNearestClear(c, [...c.test!, ...c.rows])) return false;
          const [train1, test1, train3, test3] = answerOf(c)!;
          return train1 === 100 && train3 < 100 && train3 >= 60 && test3 === wanted && test3 > test1;
        },
      );
    }
    case "bias":
      return until(
        setup,
        () => {
          const make = (n: number, ones: number) => {
            const classes = Array.from({ length: n }, (_, i) => (i < ones ? 1 : 0)).sort(
              () => r() - 0.5,
            );
            const rows = classes.map((c) => [
              c ? int(r, 150, 250) : int(r, 110, 180),
              c ? int(r, 75, 118) : int(r, 60, 96),
            ]);
            return { rows, classes };
          };
          const train = make(20, int(r, 2, 3)),
            test = make(20, int(r, 4, 6));
          return { rows: train.rows, classes: train.classes, test: test.rows, testClasses: test.classes };
        },
        (c) => {
          if (!noTies(c)) return false;
          const [overall, recall] = answerOf(c)!;
          return overall >= 70 && overall - recall >= 20;
        },
      );
    case "neuron": {
      for (let attempt = 0; attempt < 200; attempt++) {
        const nonZero = () => pick(r, [-3, -2, -1, 1, 2, 3, 4]);
        const inputs = [int(r, 1, 6), int(r, 1, 6), nonZero(), nonZero(), int(r, -5, 5)];
        const sum = inputs[2] * inputs[0] + inputs[3] * inputs[1] + inputs[4];
        // Gelegentlich genau 0: die Schwelle selbst (nur bei der Stufenfunktion).
        if (setup.answer === "step" && r() < 0.25) inputs[4] = -(inputs[2] * inputs[0] + inputs[3] * inputs[1]);
        else if (sum === 0) continue;
        return { ...setup, inputs, rows: [], classes: [] };
      }
      return setup;
    }
    case "update": {
      const w = [int(r, -3, 3), int(r, -3, 3), int(r, -4, 4)];
      const x = [int(r, 0, 5), int(r, 0, 5)];
      const lr = pick(r, [0.5, 1, 1, 2]);
      // Meist ein Fehler, selten stimmt die Ausgabe schon.
      const out = predict(w, x);
      const target = r() < 0.8 ? 1 - out : out;
      return { ...setup, inputs: [...w, ...x, target, lr], rows: [], classes: [] };
    }
    case "points":
    case "predict":
    case "weights":
    case "lrStart":
      return pointsRound(setup, r, spec);
    case "xor":
      return until(
        setup,
        () => ({ inputs: [int(r, 4, 8), int(r, -3, 3), int(r, -3, 3), int(r, -3, 3)] }),
        (c) => xorMoves(c.inputs as number[]),
      );
  }
  return setup;
}

// -------------------------------------------------------------------- Welt

const rowIndex = (value: Value, length: number, noun: string): number => {
  const genitive = noun === "Datensatz" ? "eines Datensatzes" : `eines ${noun}s`;
  const none = noun === "Datensatz" ? "keinen Datensatz" : `kein ${noun}`;
  if (typeof value !== "number" || !Number.isInteger(value))
    throw new UniverseError(`Die Nummer ${genitive} muss eine ganze Zahl sein.`, "type");
  if (value < 0 || value >= length)
    throw new UniverseError(
      length
        ? `${noun} ${value} gibt es nicht. Die Nummern gehen von 0 bis ${length - 1}.`
        : `Hier gibt es ${none}.`,
      "index",
    );
  return value;
};

function classNumber(setup: KiSetup, value: Value): number {
  const names = themeOf(setup).classNames;
  if (typeof value === "string") {
    const at = names.indexOf(value);
    if (at >= 0) return at;
  }
  if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value < names.length)
    return value;
  throw new UniverseError(
    `Die Klasse ${typeof value === "string" ? `„${value}“` : String(value)} gibt es nicht. Erlaubt sind ${names.map((name, i) => `${i} (${name})`).join(", ")}.`,
    "class",
  );
}

const numberArg = (value: Value, label: string): number => {
  if (typeof value !== "number" || !Number.isFinite(value))
    throw new UniverseError(`${label} braucht eine Zahl.`, "type");
  return value;
};

const show = (v: Value) => (typeof v === "number" ? fmt(v) : `„${String(v)}“`);

export const ki: Universe<KiState, KiSetup> = {
  id: "ki",
  title: "KI-Labor",
  tagline: "Daten auswerten, Regeln finden und ein Perzeptron trainieren.",
  colour: "#3a7d44",
  gruppen: [
    gruppe("Zuordnen", "action", "assignClass", "markRow"),
    gruppe("Zeigen", "extra", "showLine"),
  ],
  // Viele kleine Rechenschritte je Ergebnis: bei 250 ms stünde die Welt minutenlang still.
  stepMs: () => 20,
  commands: [
    {
      name: "assignClass",
      block: "ordne Testobjekt %1 der Klasse %2 zu",
      params: [
        { label: "Nummer", type: "number", default: 0 },
        { label: "Klasse (0, 1, bei drei Klassen auch 2)", type: "number", default: 0 },
      ],
      tooltip: "Sagt für ein Testobjekt voraus, zu welcher Klasse es gehört.",
    },
    {
      name: "markRow",
      block: "markiere Datensatz %1",
      params: [{ label: "Nummer", type: "number", default: 0 }],
      tooltip: "Hebt einen Datensatz in der Tabelle und im Diagramm hervor.",
    },
    {
      name: "showLine",
      block: "zeige Gerade mit w1 = %1, w2 = %2, b = %3",
      params: [
        { label: "w1", type: "number", default: 0 },
        { label: "w2", type: "number", default: 0 },
        { label: "Bias b", type: "number", default: 0 },
      ],
      tooltip: "Zeichnet die Trenngerade w1 · x1 + w2 · x2 + b = 0 ins Diagramm.",
    },
  ],
  queries: [
    {
      name: "rowCount",
      block: "Anzahl der Datensätze",
      returns: "number",
      tooltip: "Wie viele Datensätze (Zeilen) die Tabelle hat.",
    },
    {
      name: "feature",
      block: "Merkmal %2 von Datensatz %1",
      params: [
        { label: "Nummer", type: "number", default: 0 },
        { label: "Merkmal", type: "string", default: "gewicht" },
      ],
      returns: "number",
      tooltip: "Der Wert eines Merkmals (einer Spalte) in einem Datensatz. Gezählt wird ab 0.",
    },
    {
      name: "classOf",
      block: "Klasse von Datensatz %1",
      params: [{ label: "Nummer", type: "number", default: 0 }],
      returns: "number",
      tooltip: "Die bekannte Klasse eines Trainingsdatensatzes (0, 1, ...).",
    },
    {
      name: "testRowCount",
      block: "Anzahl der Testobjekte",
      returns: "number",
      tooltip: "Wie viele Testobjekte es gibt.",
    },
    {
      name: "testFeature",
      block: "Merkmal %2 von Testobjekt %1",
      params: [
        { label: "Nummer", type: "number", default: 0 },
        { label: "Merkmal", type: "string", default: "gewicht" },
      ],
      returns: "number",
      tooltip: "Der Wert eines Merkmals bei einem Testobjekt.",
    },
    {
      name: "testClassOf",
      block: "wahre Klasse von Testobjekt %1",
      params: [{ label: "Nummer", type: "number", default: 0 }],
      returns: "number",
      tooltip: "Die richtige Klasse eines Testobjekts. Nur zum Messen der Genauigkeit erlaubt.",
    },
  ],
  create: (setup) => ({
    marked: [],
    assigned: (setup.test ?? []).map(() => null),
    line: null,
    lines: [],
    lineCalls: 0,
  }),
  run(state, name, args, setup) {
    const theme = themeOf(setup);
    if (name === "assignClass") {
      const i = rowIndex(args[0], (setup.test ?? []).length, "Testobjekt");
      const k = classNumber(setup, args[1]);
      state.assigned[i] = k;
      return `Testobjekt ${i} gehört zur Klasse ${k} (${theme.classNames[k]}).`;
    }
    if (name === "markRow") {
      const i = rowIndex(args[0], setup.rows.length, "Datensatz");
      if (!state.marked.includes(i)) state.marked.push(i);
      return `Datensatz ${i} ist markiert.`;
    }
    if (name === "showLine") {
      const line: [number, number, number] = [
        numberArg(args[0], "Das Gewicht w1"),
        numberArg(args[1], "Das Gewicht w2"),
        numberArg(args[2], "Der Bias b"),
      ];
      state.line = line;
      state.lineCalls++;
      state.lines = [...state.lines, line].slice(-12);
      return `Die Gerade ist:\n${lineText(line)}`;
    }
    throw new UniverseError(`Den Befehl „${name}“ gibt es in dieser Welt nicht.`);
  },
  ask(_state, name, args, setup) {
    const test = setup.test ?? [];
    switch (name) {
      case "rowCount":
        return setup.rows.length;
      case "testRowCount":
        return test.length;
      case "feature": {
        const i = rowIndex(args[0], setup.rows.length, "Datensatz");
        return setup.rows[i][featureIndex(setup, args[1])];
      }
      case "testFeature": {
        const i = rowIndex(args[0], test.length, "Testobjekt");
        return test[i][featureIndex(setup, args[1])];
      }
      case "classOf": {
        if (!setup.classes)
          throw new UniverseError("Diese Daten haben keine Klassen.", "class");
        return setup.classes[rowIndex(args[0], setup.rows.length, "Datensatz")];
      }
      case "testClassOf": {
        if (!setup.showTestClasses)
          throw new UniverseError(
            "Die wahren Klassen der Testobjekte sind in diesem Level geheim. Genau die sollst du ja vorhersagen.",
            "secret",
          );
        return setup.testClasses![rowIndex(args[0], test.length, "Testobjekt")];
      }
    }
    throw new UniverseError(`Den Sensor „${name}“ gibt es in dieser Welt nicht.`);
  },
  goal(state, setup, run) {
    const errors: string[] = [];
    const theme = themeOf(setup);
    const name = (k: number) => theme.classNames[k] ?? String(k);
    const expected = answerOf(setup);
    if (expected) {
      const labels = setup.labels ?? [];
      const got = run.output;
      const which = labels.length ? `: ${labels.join(", ")}` : "";
      const plural = expected.length === 1 ? "eine Zahl" : `${expected.length} Zahlen`;
      /** Prozentwerte sind selten ganzzahlig: eine Nachkommastelle genügt (Fehler bis 0,05). */
      const percent =
        setup.answer === "accNN" || setup.answer === "recall" || setup.answer === "overfit";
      const same = (a: Value, b: number) =>
        typeof a === "number" &&
        Math.abs(a - b) <= (percent ? 0.05 : 1e-6 * Math.max(1, Math.abs(b)));
      if (!got.length)
        errors.push(
          `Es wurde noch nichts ausgegeben. Gib das Ergebnis mit „gib … aus“ aus. Erwartet ist ${plural}${which}.`,
        );
      else if (got.length !== expected.length)
        errors.push(
          `${got.length === 1 ? "Ausgegeben wurde 1 Wert" : `Ausgegeben wurden ${got.length} Werte`} (${got.map(show).join(", ")}), erwartet ist ${plural}${which}.`,
        );
      else {
        const bad = expected.findIndex((value, i) => !same(got[i], value));
        if (bad >= 0)
          errors.push(
            `Ausgabe Nummer ${bad + 1}${labels[bad] ? ` („${labels[bad]}“)` : ""} ist ${show(got[bad])}, erwartet ist ${fmt(expected[bad])}. Prüfe Rechnung, Reihenfolge und Anzahl der Ausgaben.`,
          );
      }
    }
    if (setup.markRule) {
      const want = markedRows(setup);
      const have = [...new Set(state.marked)];
      const missing = want.find((i) => !have.includes(i));
      const extra = have.find((i) => !want.includes(i));
      if (missing !== undefined)
        errors.push(
          `Datensatz ${missing} (${describeRow(setup, setup.rows[missing])}) passt zur Regel, ist aber nicht markiert.`,
        );
      else if (extra !== undefined)
        errors.push(
          `Datensatz ${extra} (${describeRow(setup, setup.rows[extra])}) passt nicht zur Regel, ist aber markiert.`,
        );
    }
    if (setup.classify) {
      const test = setup.test ?? [];
      const truth = setup.testClasses ?? [];
      const open = state.assigned.findIndex((k) => k === null);
      if (open >= 0)
        errors.push(
          `Testobjekt ${open} (${describeRow(setup, test[open])}) hast du noch keiner Klasse zugeordnet. Zugeordnet ${state.assigned.filter((k) => k !== null).length === 1 ? "ist 1" : `sind ${state.assigned.filter((k) => k !== null).length}`} von ${test.length} Testobjekten.`,
        );
      else {
        const wrong = test.map((_, i) => i).filter((i) => state.assigned[i] !== truth[i]);
        if ((test.length - wrong.length) / test.length < setup.classify.minAccuracy - 1e-9) {
          const i = wrong[0];
          errors.push(
            `Nur ${test.length - wrong.length} von ${test.length} Testobjekten ${test.length - wrong.length === 1 ? "ist" : "sind"} richtig. Testobjekt ${i} (${describeRow(setup, test[i])}) wurde als ${name(state.assigned[i]!)} zugeordnet, ist aber ${name(truth[i])}.`,
          );
        }
      }
    }
    if (setup.separate) {
      if (!state.line)
        errors.push("Es ist noch keine Gerade zu sehen. Zeige sie mit „zeige Gerade“ (show_line()).");
      else {
        const wrong = setup.rows
          .map((_, i) => i)
          .filter((i) => predict(state.line!, setup.rows[i]) !== setup.classes![i]);
        if (wrong.length) {
          const i = wrong[0];
          errors.push(
            `Die letzte Gerade trennt noch nicht alles: Datensatz ${i} (${describeRow(setup, setup.rows[i])}) liegt auf der falschen Seite. Die Gerade ordnet ihn Klasse ${predict(state.line, setup.rows[i])} zu, richtig wäre Klasse ${setup.classes![i]}. Insgesamt ${wrong.length === 1 ? "ist" : "sind"} ${wrong.length} von ${setup.rows.length} Datensätzen falsch.`,
          );
        }
      }
    }
    const lines = expectedLineCalls(setup);
    if (lines !== undefined && state.lineCalls !== lines)
      errors.push(
        setup.answer === "xorTrain"
          ? `Die Gerade wurde ${state.lineCalls}-mal gezeigt. Du sollst sie nach jeder der ${lines} Epochen zeigen, also ${lines}-mal.`
          : `Die Gerade wurde ${state.lineCalls}-mal gezeigt. Bei dieser Lernregel brauchst du ${lines} Epochen. Zeige die Gerade einmal am Ende jeder Epoche, auch der letzten (fehlerfreien).`,
      );
    return errors;
  },
  vary(setup, random) {
    return setup.random ? build(setup, random) : setup;
  },
  stats(state, setup) {
    const rows: { label: string; value: string }[] = [];
    if (setup.neuron) return rows;
    rows.push({
      label: setup.test?.length ? "Trainingsdaten" : "Datensätze",
      value: String(setup.rows.length),
    });
    if (setup.classify && setup.test?.length)
      rows.push({
        label: "Testobjekte zugeordnet",
        value: `${state.assigned.filter((k) => k !== null).length} von ${setup.test.length}`,
      });
    if (setup.markRule || state.marked.length)
      rows.push({ label: "Markiert", value: String(state.marked.length) });
    if (state.line)
      rows.push({
        label: "Gerade",
        value: `${lineText(state.line)} (${state.lineCalls}-mal gezeigt)`,
      });
    return rows;
  },
};
