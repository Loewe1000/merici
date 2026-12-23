import {
  answerOf,
  featureIndex,
  fmt,
  nearest,
  vote3,
  type KiSetup,
  type KiTheme,
} from "../../../course/universes/ki";

/** Rechnungen des KI-Labors für die Ansicht: Achsenmarken, Nachbarn, Gebiete einer Regel, Befunde nach dem Lösen. */

/** Schöne Achsenmarken (1, 2, 5 mal Zehnerpotenz), so dicht, wie der Abstand `gap` in Bildpunkten es erlaubt. */
export function ticks([lo, hi]: [number, number], size: number, gap: number): { values: number[]; step: number } {
  const raw = ((hi - lo || 1) * gap) / size;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? power * 10;
  const values: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step)
    values.push(Math.round(v * 1e6) / 1e6);
  return { values, step };
}

/**
 * Plätze für Beschriftungen neben den Punkten: rund um den Punkt, wo am wenigsten anderes liegt. In engen Gruppen rücken sie weiter
 * hinaus (dann führt ein dünner Strich zum Punkt). `belegt`: Stellen, die schon vergeben sind, `feld`: Rand der Zeichenfläche.
 */
export function placeLabels(
  points: [number, number][],
  r: number,
  w: number,
  belegt: [number, number][],
  [x0, y0, x1, y1]: [number, number, number, number],
): [number, number][] {
  const placed: [number, number][] = [];
  points.forEach(([x, y]) => {
    let best: [number, number] = [x, y],
      least = Infinity;
    [1, 1.75, 2.6].forEach((weit, ring) => {
      for (let n = 0; n < 12; n++) {
        const angle = ((n * 30 - 35) * Math.PI) / 180;
        const lx = x + Math.cos(angle) * (r * weit + w / 2 + 2),
          ly = y + Math.sin(angle) * (r * weit + 7);
        let cost = n * 0.02 + ring * 0.42;
        for (const [px, py] of [...points, ...belegt])
          cost += 2.2 * Math.max(0, 1 - Math.hypot((px - lx) / (r + w / 2 + 1), (py - ly) / (r + 7)));
        for (const [px, py] of placed) cost += 3 * Math.max(0, 1 - Math.hypot((px - lx) / (w + 5), (py - ly) / 16));
        if (lx - w / 2 < x0 || lx + w / 2 > x1 || ly - 7 < y0 || ly + 7 > y1) cost += 3;
        if (cost < least) {
          least = cost;
          best = [lx, ly];
        }
      }
    });
    placed.push(best);
  });
  return placed;
}

/** Mitte für ein Schild (Breite w, Höhe h) möglichst nah an `ziel`, wo es am wenigsten Punkte verdeckt. */
export function freiePlatte(ziel: [number, number], w: number, h: number, punkte: [number, number][], [x0, y0, x1, y1]: [number, number, number, number]): [number, number] {
  let best: [number, number] = ziel,
    least = Infinity;
  for (let x = x0 + w / 2 + 3; x <= x1 - w / 2 - 3; x += 8)
    for (let y = y0 + h / 2 + 3; y <= y1 - h / 2 - 3; y += 8) {
      const zu = punkte.filter(([px, py]) => Math.abs(px - x) < w / 2 + 9 && Math.abs(py - y) < h / 2 + 9).length;
      const kosten = zu * 90 + Math.hypot(ziel[0] - x, ziel[1] - y);
      if (kosten < least) {
        least = kosten;
        best = [x, y];
      }
    }
  return best;
}

/** Wie eng liegen die Punkte? 1: genug Platz, darunter: Dinge kleiner zeichnen. */
export function enge(points: [number, number][], platz: number): number {
  if (points.length < 3) return 1;
  const near = points
    .map(([x, y], i) => Math.min(...points.map(([px, py], j) => (i === j ? Infinity : Math.hypot(px - x, py - y)))))
    .sort((a, b) => a - b);
  return Math.max(0.72, Math.min(1, near[Math.floor(near.length / 4)] / platz));
}

/**
 * Bereich einer Achse. Bei Trenngeraden gilt der feste Bereich des Themas (die Gerade läuft auch neben den Daten vorbei), sonst reicht
 * er knapp um die Daten, Grenzwerte und Befunde. Die Null bleibt dabei, wenn die Daten nahe an ihr beginnen.
 */
export function achse(setup: KiSetup, theme: KiTheme, k: number): [number, number] {
  const values = [...setup.rows, ...(setup.test ?? [])].map((row) => row[k]);
  const gerade = setup.separate || setup.expectLines || setup.answer === "perceptronAll" || setup.answer === "errorCount";
  if (gerade) values.push(...theme.range[k]);
  else {
    if (k === 0) {
      const t = threshold(setup);
      values.push(...findings(setup).map((f) => f.value), ...(t === null ? [] : [t]));
    }
    if (setup.classify && setup.random?.kind === "two") values.push([65, 1005][k]);
    if (setup.classify && setup.random?.kind === "tree") values.push([45, 200][k]);
  }
  const hi = Math.max(...values);
  let lo = Math.min(...values);
  if (theme.range[k][0] === 0 && lo > 0 && lo < 0.2 * hi) lo = 0;
  const pad = (hi - lo) * (gerade ? 0.06 : 0.09) || 1;
  return [lo - pad, hi + pad];
}

/** Klassen, die nur „0“ und „1“ heißen, werden nicht doppelt genannt. */
export const className = (theme: KiTheme, k: number) =>
  theme.classNames[k] === String(k) ? "" : (theme.classNames[k] ?? "");

/** „gewicht (g)“ */
export const axisLabel = (theme: KiTheme, k: number) =>
  theme.units[k] ? `${theme.features[k]} (${theme.units[k]})` : theme.features[k];

/** So viele nächste Nachbarn befragt die Aufgabe (0: keine Nachbarn im Spiel). */
export function neighbourCount(setup: KiSetup): 0 | 1 | 3 {
  const kind = setup.random?.kind;
  if (kind === "knn3" || setup.answer === "overfit") return 3;
  if (kind === "nn1" || kind === "nn2" || setup.answer === "accNN" || setup.answer === "recall") return 1;
  return 0;
}

export const neighboursOf = (rows: number[][], x: number[], k: number): number[] =>
  rows
    .map((row, i) => ({ i, d: row.reduce((sum, v, f) => sum + (v - x[f]) ** 2, 0) }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .slice(0, k)
    .map(({ i }) => i);

/** Grenzwert einer Regel mit nur einem Merkmal. */
export function threshold(setup: KiSetup): number | null {
  if (setup.rule) return setup.rule.t;
  if (!setup.classify) return null;
  if (setup.random?.kind === "threshold")
    return setup.random.readT ? Number(setup.inputs?.[0]) : (setup.random.t ?? 150);
  if (setup.random?.kind === "means") {
    const f = featureIndex(setup, setup.feature ?? "gewicht");
    const [a, b] = [0, 1].map((k) => {
      const values = setup.rows.filter((_, i) => setup.classes?.[i] === k).map((row) => row[f]);
      return values.reduce((sum, v) => sum + v, 0) / values.length;
    });
    return (a + b) / 2;
  }
  return null;
}

/** Gelernte oder vorgegebene Grenzwerte der gelösten Regel: Sie stehen als Schildchen an den Achsen. */
export function grenzwerte(setup: KiSetup): { x?: number; y?: number } {
  const t = threshold(setup);
  if (t !== null) return { x: Math.round(t * 100) / 100 };
  if (setup.classify && setup.random?.kind === "two") return { x: 65, y: 1005 };
  if (setup.classify && setup.random?.kind === "tree") return { x: 45, y: 200 };
  return {};
}

/**
 * Plätze für die Marken der befragten Nachbarn: möglichst am echten Ort, sonst das nächste freie Stück Papier. Jedes Hindernis ist
 * [x, y, Mindestabstand]; `platz` ist der Abstand der Marken untereinander. Keine Marke liegt auf dem echten Ort oder auf der
 * Linie einer anderen (die Linien beginnen in `von`).
 */
export function freiePlaetze(von: [number, number], orte: [number, number][], platz: number, hindernisse: [number, number, number][], [x0, y0, x1, y1]: [number, number, number, number]): [number, number][] {
  const fest = [...hindernisse];
  const marken: [number, number][] = [];
  /** Abstand des Punktes p von der Strecke von `von` nach q. */
  const zurLinie = (p: [number, number], q: [number, number]) => {
    const dx = q[0] - von[0],
      dy = q[1] - von[1];
    const t = Math.max(0, Math.min(1, ((p[0] - von[0]) * dx + (p[1] - von[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(von[0] + dx * t - p[0], von[1] + dy * t - p[1]);
  };
  return orte.map(([x, y], i) => {
    let best: [number, number] = [x, y],
      least = Infinity;
    for (let weit = 0; weit <= 4.5 * platz; weit += platz / 6)
      for (let n = 0; n < (weit ? 24 : 1); n++) {
        const px = Math.max(x0, Math.min(x1, x + weit * Math.cos((n * Math.PI) / 12))),
          py = Math.max(y0, Math.min(y1, y + weit * Math.sin((n * Math.PI) / 12)));
        let kosten = Math.hypot(px - x, py - y);
        for (const [hx, hy, frei] of fest) kosten += 9 * Math.max(0, frei - Math.hypot(px - hx, py - hy));
        for (const m of marken) kosten += 6 * Math.max(0, platz / 2 - Math.min(zurLinie(m, [px, py]), zurLinie([px, py], m)));
        orte.forEach(([ox, oy], n) => {
          if (n !== i) kosten += 3 * Math.max(0, platz / 2 + 3 - Math.hypot(px - ox, py - oy));
        });
        if (kosten < least) {
          least = kosten;
          best = [px, py];
        }
      }
    fest.push([best[0], best[1], platz]);
    marken.push(best);
    return best;
  });
}

/** Welche Klasse die gelöste Regel jedem Ort des Blattes gibt (ohne Regel mit Gebieten: null). */
export function regionOf(setup: KiSetup): ((x: number[]) => number) | null {
  const t = threshold(setup);
  if (t !== null) return (x) => (x[0] > t ? 1 : 0);
  if (setup.classify && setup.random?.kind === "two") return (x) => (x[0] > 65 && x[1] < 1005 ? 1 : 0);
  if (setup.classify && setup.random?.kind === "tree") return (x) => (x[1] <= 200 ? 0 : x[0] > 45 ? 2 : 1);
  const k = neighbourCount(setup);
  const classes = setup.classes ?? [];
  if (k === 3) return (x) => vote3(setup.rows, classes, x);
  if (k === 1) return (x) => classes[nearest(setup.rows, x).index];
  return null;
}

/** Gerade Grenzen einer Regel mit zwei Merkmalen, in Datenkoordinaten. */
export function borders(
  setup: KiSetup,
  [x0, x1]: [number, number],
  [y0, y1]: [number, number],
): [number, number, number, number][] {
  if (!setup.classify) return [];
  if (setup.random?.kind === "two")
    return [
      [65, y0, 65, 1005],
      [65, 1005, x1, 1005],
    ];
  if (setup.random?.kind === "tree")
    return [
      [x0, 200, x1, 200],
      [45, 200, 45, y1],
    ];
  return [];
}

/** Was die gemessene Regel oder das Modell für die Testobjekte sagt (nur Mess-Level). */
export function measured(setup: KiSetup): number[] | null {
  const test = setup.test ?? [],
    classes = setup.classes ?? [];
  if (setup.answer === "accRule") {
    const f = featureIndex(setup, setup.rule!.feature);
    return test.map((row) => (row[f] > setup.rule!.t ? 1 : 0));
  }
  if (setup.answer === "accNN" || setup.answer === "recall")
    return test.map((row) => classes[nearest(setup.rows, row).index]);
  if (setup.answer === "overfit") return test.map((row) => vote3(setup.rows, classes, row));
  return null;
}

/** Marken, die nach dem Lösen auf dem Blatt stehen: Was hat das Programm über das Gewicht herausgefunden? */
export function findings(setup: KiSetup): { value: number; text: string }[] {
  if (setup.bins || featureIndex(setup, setup.feature ?? 0) !== 0) return [];
  const values = answerOf(setup) ?? [];
  const col = setup.rows.map((row) => row[0]);
  switch (setup.answer) {
    case "mean":
      return [{ value: values[0], text: `Mittelwert ${fmt(values[0])}` }];
    case "classMeans":
      return values.map((value, k) => ({ value, text: `Mittel ${k ? "Birnen" : "Äpfel"} ${fmt(value)}` }));
    case "extremes":
      return [
        { value: values[2], text: `kleinstes ${fmt(values[2])}` },
        { value: values[0], text: `größtes ${fmt(values[0])}` },
      ];
    case "countAbove":
      return [{ value: Number(setup.inputs?.[0]), text: `Grenze ${fmt(Number(setup.inputs?.[0]))}` }];
    case "outliers": {
      const m = col.reduce((a, b) => a + b, 0) / col.length,
        d = setup.dev ?? 30;
      return [
        { value: m - d, text: fmt(m - d) },
        { value: m, text: `Mittelwert ${fmt(m)}` },
        { value: m + d, text: fmt(m + d) },
      ];
    }
    default:
      return [];
  }
}
