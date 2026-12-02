// Kapitel 5 – Volumen und Oberflächeninhalt (5.1–5.5).
// Siehe docs/AUFGABEN-LEITFADEN.md. Referenz für das Format: k1-runden.ts
// Größen intern ganzzahlig in mm, mm², mm³ (util-k5.ts).

import type { BlockDef, Content, Inline, Level, Mistake, Rng, SelectGap, Step, WorkedLine } from "../types";
import {
  CUBE_UNITS, VOL, boxCells, choice, num, cubeBuilding, cuboidFigure, ctx, fmt, gapU, isWhole, matchNode, mk, wk, NAMES, pick, q, randInt, sample, shuffle,
  cubeSurfMistakes, cubeVolMistakes, type Card, type SurfRows, RICHTIG_FALSCH, sortNode, step, surface, surfaceMistakes, netFigure, NET_FACES, text, u, volFactorMistakes, volumeMistakes, type NetFace, type NetSide, solidFigure, volumeOf, surfaceOf, cellBoxes, prismFigure, projectionArea, type Box, type Label3, type P2, type Cell, type Gen, type MUnit,
} from "./util-k5";
import type { FigureItem, Pt, Solid3Common, Solid3Content, Solid3Part } from "../types";
import { calcLine, qty } from "@schule/luecken/src/content/units";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";

// ---------------------------------------------------------------------------
// Körper 3D (solid3d) als reiner Zusatz zum Text: die Maße stehen ohnehin in der Aufgabe, das Bild zählt nicht zum
// Fingerabdruck (keyless). Ersetzt ein Körper eine frühere Zeichnung, zählt er wie diese (keyLike).

/** Anzeige-Kanten: sehr kurze Kanten werden auf ein Fünftel der längsten gestreckt (dann nicht maßstäblich, die Maße stehen dran) */
const shownEdges = (a: number, b: number, c: number): [number, number, number] => {
  const m = Math.max(a, b, c);
  const f = (x: number) => Math.max(x, m / 5);
  return [f(a), f(b), f(c)];
};
/** Quader (a = Länge, b = Breite/Tiefe, c = Höhe) mit beschrifteten Kanten */
const box3 = (a: number, b: number, c: number, labels: { a?: string; b?: string; c?: string }, extra: Solid3Common = {}, scaled = false): Solid3Part => {
  const [x, y, z] = scaled ? [a, b, c] : shownEdges(a, b, c);
  return { shape: "cuboid", a: x, b: y, c: z, labels, ...extra };
};
/** Würfel mit beschrifteter Kante */
const cube3 = (a: number, label?: string, extra: Solid3Common = {}): Solid3Part => ({ shape: "cube", a, ...(label ? { labels: { a: label } } : {}), ...extra });
/** Körper-Bild ohne Fingerabdruck */
const solid = (parts: Solid3Part[], extra: Partial<Solid3Content> = {}): Content => keyless({ t: "solid3d", parts, ...extra });
/** Quader mit Maßen in der gemeinsamen Einheit (Kanten a, b, c), Beschriftung wie angegeben */
const boxPic = (a: number, b: number, c: number, la: string, lb: string, lc: string, extra: Solid3Common = {}): Content => solid([box3(a, b, c, { a: la, b: lb, c: lc }, extra)]);
/** Lösungsweg-Zeile mit Bild */
const withShow = (line: WorkedLine, show: Content): WorkedLine => ({ ...line, show: [show] });

/**
 * Jeder Schritt bringt seinen Lösungsweg (worked) und jede vorhergesehene Fehlvorstellung ihre Fehlerkarte
 * (why, rule, next, tag, short, row) selbst mit – von Hand im Generator geschrieben, keine Ableitung aus Stichwörtern.
 * Diese Stufe prüft nur die Vollständigkeit (bricht sonst mit einer Meldung ab, damit nichts unbemerkt fehlt).
 */
function checkMistakes(node: unknown, rows: number, where: string): unknown {
  if (Array.isArray(node)) return node.map((item) => checkMistakes(item, rows, where));
  if (!node || typeof node !== "object") return node;
  const obj = node as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (key === "mistakes" && Array.isArray(value)) {
      out.mistakes = value.map((item) => {
        const m = item as Record<string, unknown>;
        if (m.remark) return m;
        for (const field of ["why", "next", "tag", "short"]) if (typeof m[field] !== "string" || !(m[field] as string).trim()) throw new Error(`Fehlerkarte ohne ${field}: „${String(m.message)}“ (${where})`);
        const row = m.row === undefined ? rows - 1 : (m.row as number);
        if (!Number.isInteger(row) || row < 0 || row >= rows) throw new Error(`row ${row} außerhalb des Lösungswegs (${rows} Zeilen): „${String(m.message)}“ (${where})`);
        return { ...m, row };
      });
    } else out[key] = checkMistakes(value, rows, where);
  }
  return out;
}

function enrichStep(step: Step): Step {
  if (!step.worked || step.worked.length < 2) throw new Error(`Lösungsweg (worked, mind. 2 Zeilen) fehlt: „${step.instruction}“`);
  return { ...step, content: checkMistakes(step.content, step.worked.length, step.instruction) as Content[] };
}

const block = (id: string, levels: Level[], generate: Gen): BlockDef => ({
  id, levels,
  generate(level, rng) {
    const draft = generate(level, rng);
    return { ...draft, steps: draft.steps.map(enrichStep) };
  },
});

/** Fehlerkarte mit Meldung am Feld (für Auswahl-, Zuordnungs- und Sortierfelder) */
type Spec = Card & { message: string };

/**
 * Auswahlkarten mit Fehlerkarte je Option: info(Option, richtig?) liefert die Karte einer falschen Option
 * (bei Mehrfachwahl auch einer vergessenen richtigen – dann ohne den Optionstext zu nennen) oder null.
 */
function withCards(node: Content, info: (option: string, ok: boolean) => Spec | null): Content {
  if (node.t !== "choice") return node;
  const list: NonNullable<Extract<Content, { t: "choice" }>["mistakes"]> = [];
  node.options.forEach((option, i) => {
    const ok = node.answer.includes(i);
    if (ok && !node.multiple) return;
    const sp = info(option, ok);
    if (sp) list.push({ option: i, ...sp });
  });
  return list.length ? { ...node, mistakes: list } : node;
}

/** Zuordnung mit Fehlerkarte je falscher Paarung (Zeilen der Karte bekommen left/right als Indizes) */
function matchWith(node: Content, info: (left: number, right: number) => Spec | null): Content {
  if (node.t !== "match") return node;
  const list: NonNullable<Extract<Content, { t: "match" }>["mistakes"]> = [];
  node.left.forEach((_l, i) => node.right.forEach((_r, j) => {
    if (node.answer[i] === j) return;
    const sp = info(i, j);
    if (sp) list.push({ left: i, right: j, ...sp });
  }));
  return list.length ? { ...node, mistakes: list } : node;
}

/** Auswahl im Text mit Fehlerkarte je falscher Option */
function selWith(options: string[], answer: number, info: (option: string, index: number) => Spec | null): SelectGap {
  const list: NonNullable<SelectGap["mistakes"]> = [];
  options.forEach((option, i) => {
    if (i === answer) return;
    const sp = info(option, i);
    if (sp) list.push({ option: i, ...sp });
  });
  return list.length ? { gap: "select", options, answer, mistakes: list } : { gap: "select", options, answer };
}

const M3 = VOL.m3.f;
const DM3 = VOL.dm3.f;
const CM3 = VOL.cm3.f;

/** Kubikeinheit → zugehörige Längeneinheit */
const LEN_OF: Record<string, string> = { "m³": "m", "dm³": "dm", "cm³": "cm", "mm³": "mm" };

const DOWN_PAIRS: [MUnit, MUnit][] = [[VOL.m3, VOL.dm3], [VOL.dm3, VOL.cm3], [VOL.cm3, VOL.mm3]];

// ===========================================================================
// 5.1 Körper vergleichen – Würfelbauten
// Würfelbauten werden im Schrägbild gezeichnet. Sie sind immer so gebaut, dass jede Außenfläche ganz zu sehen ist
// (nach rechts nicht höher, nach hinten nicht niedriger). Verdeckte Würfel sind dann eindeutig erschließbar,
// weil jeder Würfel auf dem Boden oder auf einem anderen Würfel steht.

const STANDS = "Alle Würfel stehen auf dem Boden oder auf einem anderen Würfel.";

/** Höhenkarte h[y][x] (y = Reihe, 0 = vorne): nach rechts nicht steigend, nach hinten nicht fallend */
function monotoneHeights(rng: Rng, w: number, d: number, maxH: number, dropP = 0.45): number[][] {
  const h: number[][] = Array.from({ length: d }, () => Array(w).fill(0));
  for (let y = d - 1; y >= 0; y--) {
    for (let x = 0; x < w; x++) {
      const limits = [y < d - 1 ? h[y + 1][x] : maxH, x > 0 ? h[y][x - 1] : maxH];
      const upper = Math.min(...limits);
      const drop = x === 0 && y === d - 1 ? 0 : rng() < dropP ? randInt(rng, 1, 2) : 0;
      h[y][x] = Math.max(0, upper - drop);
    }
  }
  return h;
}

/** Zellen einer Höhenkarte */
function cellsOf(h: number[][]): Cell[] {
  const cells: Cell[] = [];
  h.forEach((row, y) => row.forEach((height, x) => { for (let z = 0; z < height; z++) cells.push([x, y, z]); }));
  return cells;
}

/** Grundriss zusammenhängend (Nachbarn über Kanten)? */
function connected(cells: readonly Cell[]): boolean {
  const foot = new Set(cells.map(([x, y]) => `${x},${y}`));
  const start = [...foot][0];
  if (!start) return false;
  const seen = new Set([start]);
  const todo = [start];
  while (todo.length) {
    const [x, y] = todo.pop()!.split(",").map(Number);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${x + dx},${y + dy}`;
      if (foot.has(k) && !seen.has(k)) { seen.add(k); todo.push(k); }
    }
  }
  return seen.size === foot.size;
}

/** Würfel mit mindestens einer sichtbaren Fläche (vorne, oben, rechts) */
function visibleCount(cells: readonly Cell[]): number {
  const has = new Set(cells.map((c) => c.join(",")));
  return cells.filter(([x, y, z]) => !has.has(`${x},${y - 1},${z}`) || !has.has(`${x},${y},${z + 1}`) || !has.has(`${x + 1},${y},${z}`)).length;
}

/** Anzahl der Säulen (von oben sichtbare Würfel) */
const columnCount = (cells: readonly Cell[]) => new Set(cells.map(([x, y]) => `${x},${y}`)).size;

/** einlagiger Bau auf dem Boden (Polyomino) */
function floorLayer(rng: Rng, n: number, w: number, d: number): Cell[] {
  const cells = new Set<string>([`${randInt(rng, 0, w - 1)},${randInt(rng, 0, d - 1)}`]);
  let guard = 0;
  while (cells.size < n && guard++ < 500) {
    const [x, y] = pick(rng, [...cells]).split(",").map(Number);
    const [dx, dy] = pick(rng, [[1, 0], [-1, 0], [0, 1], [0, -1]]);
    if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < d) cells.add(`${x + dx},${y + dy}`);
  }
  return [...cells].map((k) => { const [x, y] = k.split(",").map(Number); return [x, y, 0] as Cell; });
}

/** Mauer: eine Reihe, nach rechts nicht höher */
function wall(rng: Rng, w: number, maxH: number): Cell[] {
  return cellsOf(monotoneHeights(rng, w, 1, maxH, 0.5));
}

/** normalisiert (links vorne unten bei 0) und sortiert – für stabile Schlüssel */
function norm(cells: readonly Cell[]): Cell[] {
  const mx = Math.min(...cells.map((c) => c[0]));
  const my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y, z]) => [x - mx, y - my, z] as Cell).sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
}

/** Bau nach Stufe: 1 = alle sichtbar, 2 = zwei Reihen hintereinander, 3 = unregelmäßig mit verdeckten Würfeln */
function building(rng: Rng, level: Level, range: [number, number]): Cell[] {
  for (let attempt = 0; attempt < 400; attempt++) {
    let cells: Cell[];
    if (level === 1) {
      cells = rng() < 0.5 ? floorLayer(rng, randInt(rng, range[0], range[1]), 4, 3) : wall(rng, randInt(rng, 3, 5), 4);
    } else if (level === 2) {
      cells = cellsOf(monotoneHeights(rng, randInt(rng, 2, 4), 2, randInt(rng, 2, 3), 0.35));
    } else {
      cells = cellsOf(monotoneHeights(rng, randInt(rng, 3, 4), randInt(rng, 2, 3), randInt(rng, 3, 4), 0.45));
    }
    cells = norm(cells);
    if (cells.length < range[0] || cells.length > range[1] || !connected(cells)) continue;
    if (level === 2 && new Set(cells.map((c) => c[1])).size < 2) continue;
    if (level === 3 && visibleCount(cells) === cells.length) continue;
    if (!cubeBuilding(cells)) continue;
    return cells;
  }
  return norm(boxCells(3, 2, 2));
}

const figureOf = (cells: readonly Cell[]) => cubeBuilding(cells)!;

// volumen-wuerfel-zaehlen ------------------------------------------------------

/** Höhen der Säulen je Reihe (von vorne nach hinten), z. B. „Reihe 1 (vorne): 2 + 2 + 1 = 5“ */
function columnLines(cells: readonly Cell[]): string[] {
  const ys = [...new Set(cells.map((c) => c[1]))].sort((a, b) => a - b);
  return ys.map((y, i) => {
    const xs = [...new Set(cells.filter((c) => c[1] === y).map((c) => c[0]))].sort((a, b) => a - b);
    const hs = xs.map((x) => cells.filter((c) => c[0] === x && c[1] === y).length);
    return `Reihe ${i + 1}${i === 0 ? " (vorne)" : ys.length > 1 && i === ys.length - 1 ? " (hinten)" : ""}: ${hs.join(" + ")}${hs.length > 1 ? ` = ${hs.reduce((p, v) => p + v, 0)}` : ""}`;
  });
}

const volumenWuerfelZaehlen = block("volumen-wuerfel-zaehlen", [1, 2, 3], (level, rng) => {
  const cells = building(rng, level, level === 1 ? [4, 12] : level === 2 ? [6, 18] : [10, 26]);
  const n = cells.length;
  const vis = visibleCount(cells);
  const cols = columnCount(cells);
  const rows = new Set(cells.map((c) => c[1])).size;
  const intro = [text(`Jeder Würfel hat das Volumen 1 cm³.${level > 1 ? " " + STANDS : ""}`), figureOf(cells)];
  const seen = (row: number) => mk(vis, "Du hast nur die Würfel gezählt, die man sieht. Denk an die Würfel dahinter und darunter.", {
    why: "Du hast nur gezählt, was man im Bild sieht. Würfel, die hinten oder unter anderen stehen, gehören auch zum Körper.",
    rule: "Das Volumen zählt alle Würfel, auch die verdeckten.",
    next: "Stell dir vor, du baust den Körper ab: Wie viele Würfel liegen in jeder Säule?",
    tag: "nur sichtbare Würfel", short: "Verdeckte Würfel fehlen.", code: "k5.zaehlen-sichtbar", row,
  });
  const top = (row: number) => mk(cols, "Du hast nur die Würfel von oben gezählt. Unter manchen stehen noch weitere.", {
    why: "Von oben sieht man von jeder Säule nur den obersten Würfel. Darunter stehen oft noch weitere.",
    rule: "Das Volumen zählt jede Säule in ihrer ganzen Höhe.",
    next: "Prüfe für jede Säule, wie viele Würfel übereinanderstehen.",
    tag: "nur von oben gezählt", short: "Nur die oberste Ebene wurde gezählt.", code: "k5.zaehlen-oben", row,
  });
  if (level === 1) {
    // In Stufe 1 sind alle Würfel sichtbar: Zählfehler sind ein fehlender oder doppelt gezählter Würfel.
    const rowsCount = columnLines(cells);
    const countMistakes = [
      mk(n - 1, "Ein Würfel fehlt beim Zählen. Teile den Bau in Reihen und hake jeden Würfel genau einmal ab.", {
        why: "Beim Zählen ist dir ein Würfel durchgerutscht. Das passiert schnell, wenn man ohne feste Ordnung zählt.",
        rule: "Jeder Würfel wird genau einmal gezählt.", next: "Zähle Reihe für Reihe und hake jeden Würfel ab.",
        tag: "Würfel vergessen", short: "Ein Würfel wurde nicht mitgezählt.", code: "k5.zaehlen-fehlt", row: 0,
      }),
      mk(n + 1, "Ein Würfel wurde vielleicht doppelt gezählt. Zeige beim Zählen jeden Würfel nacheinander.", {
        why: "Ein Würfel wurde zweimal gezählt, zum Beispiel an der Stelle, an der zwei Reihen aneinanderstoßen.",
        rule: "Jeder Würfel wird genau einmal gezählt.", next: "Zähle Reihe für Reihe und tippe jeden Würfel nur einmal an.",
        tag: "Würfel doppelt gezählt", short: "Ein Würfel wurde doppelt gezählt.", code: "k5.zaehlen-doppelt", row: 0,
      }),
    ];
    return {
      intro,
      steps: [{ ...step(
        "Zähle die Würfel und gib das Volumen an.",
        [text("Der Körper besteht aus ", gapU(n, "Würfeln", countMistakes), "."), text("Volumen: V = ", gapU(n, "cm³", countMistakes))],
        `Der Bau hat ${rows} ${rows === 1 ? "Reihe" : "Reihen"} hintereinander. Wie viele Würfel liegen in einer Reihe?`,
        `${n} Würfel zu je 1 cm³, also V = ${n} cm³.`,
        [
          wk("Würfel zählen", "Zähle den Bau Reihe für Reihe, jeden Würfel genau einmal.", rowsCount),
          wk("Volumen", "Jeder Würfel hat 1 cm³. Die Zahl der Würfel ist also gleich dem Volumen.", [`${n} · 1 cm³ = ${n} cm³`]),
        ],
      ), ...(rows > 1 ? { hintRetry: `Reihe für Reihe: ${rows} Reihen liegen hintereinander. Zähle die Würfel einer Reihe und nimm diese Zahl ${rows}-mal.` } : {}) }],
    };
  }
  if (level === 2) {
    const front = cells.filter((c) => c[1] === 0).length;
    const back = n - front;
    return {
      intro,
      steps: [step(
        "Zähle Lage für Lage und gib das Volumen an.",
        [
          text("vordere Lage: ", gapU(front, "Würfel")),
          text("hintere Lage: ", gapU(back, "Würfel", [mk(vis - front, "Auch hinter den vorderen Würfeln stehen Würfel – du siehst sie nur nicht.", {
            why: "Du hast in der hinteren Lage nur die Würfel gezählt, die man von oben oder rechts sieht. Die Würfel darunter sind verdeckt, gehören aber dazu.",
            rule: "Jede Lage besteht aus allen Würfeln, die in ihr stehen, auch den verdeckten.",
            next: "Stell dir vor, du nimmst die vordere Lage weg. Wie viele Würfel bleiben in der hinteren Lage stehen?",
            tag: "verdeckte Würfel vergessen", short: "In der hinteren Lage fehlen die verdeckten Würfel.", code: "k5.zaehlen-sichtbar", row: 1,
          })])),
          text("Volumen: V = ", gapU(n, "cm³", [
            mk(front, "Das ist nur die vordere Lage. Dahinter steht noch eine.", {
              why: "Du hast nur die Lage gezählt, die man von vorn sieht. Dahinter steht noch eine zweite Lage.",
              rule: "Das Volumen ist die Summe aller Lagen.", next: "Addiere die Würfel der vorderen und der hinteren Lage.",
              tag: "nur vordere Lage", short: "Die hintere Lage fehlt.", code: "k5.zaehlen-schicht", row: 2,
            }),
            seen(2), top(2),
          ])),
        ],
        `Der Bau hat ${new Set(cells.map((c) => c[1])).size} Reihen. Zähle die vordere Reihe vollständig, dann die hintere samt verdeckten Würfeln.`,
        `vorne ${front}, hinten ${back}: V = ${front} cm³ + ${back} cm³ = ${n} cm³`,
        [
          wk("Vordere Lage", "Zähle die Würfel, die ganz vorn stehen.", [`vorne: ${front} Würfel`]),
          wk("Hintere Lage", "Stell dir die vordere Lage weggenommen vor und zähle die Würfel dahinter, auch die verdeckten.", [`hinten: ${back} Würfel`]),
          wk("Volumen", "Beide Lagen zusammen ergeben alle Würfel, jeder Würfel hat 1 cm³.", [`${front} + ${back} = ${n}`, `V = ${n} cm³`]),
        ],
      )],
    };
  }
  const firstCol = cells.filter((c) => c[0] === cells[0][0] && c[1] === cells[0][1]).length;
  const retryZaehlen = firstCol !== n
    ? `Zähle zuerst eine Säule: Sie ist ${firstCol} Würfel hoch. Zähle so auch die anderen Säulen und addiere.`
    : `Zähle zuerst eine Säule ganz. Zähle so auch die anderen Säulen und addiere.`;
  return {
    intro,
    steps: [{ ...step(
      "Bestimme das Volumen des Würfelbaus.",
      [text("V = ", gapU(n, "cm³", [seen(0), top(0)]))],
      `Der Bau hat ${cols} Säulen. Zähle die Würfel in jeder Säule, auch die verdeckten, und addiere sie.`,
      `${n} Würfel, also V = ${n} cm³ (davon ${n - vis} verdeckt).`,
      [
        wk("Säulen zählen", "Zähle für jede Säule, wie viele Würfel übereinanderstehen, auch die verdeckten.", columnLines(cells)),
        wk("Volumen", "Alle Würfel zusammen, jeder hat 1 cm³.", [`${n} Würfel`, `V = ${n} cm³`]),
      ],
    ), hintRetry: retryZaehlen }],
  };
});

// volumen-wuerfelbauten-ordnen -------------------------------------------------

/** mehrere Würfelbauten in einer Zeichnung (höchstens 3 je Zeile), darunter Buchstaben */
function buildingsRow(list: readonly Cell[][]): FigureNodeT {
  const scale = 1.6;
  const perRow = list.length === 4 ? 2 : 3;
  const items: FigureItem[] = [];
  const figs = list.map((cells) => cubeBuilding(cells, scale)! as FigureNodeT);
  let top = 0;
  let width = 0;
  for (let start = 0; start < figs.length; start += perRow) {
    const row = figs.slice(start, start + perRow);
    const tallest = Math.max(...row.map((f) => f.height));
    let x = 0;
    row.forEach((fig, j) => {
      const dy = top + tallest - fig.height;
      for (const item of fig.items) items.push(shiftItem(item, x, dy));
      items.push({ k: "text", at: [Math.round((x + fig.width / 2) * 100) / 100, top + tallest + 0.3], text: LETTER[start + j] });
      x += fig.width + 1;
    });
    width = Math.max(width, x - 1);
    top += tallest + 1.6;
  }
  return { t: "figure", width: Math.ceil(width), height: Math.ceil(top), items };
}

type FigureNodeT = Extract<import("../types").Content, { t: "figure" }>;
const LETTER = ["A", "B", "C", "D", "E", "F"];

function shiftItem(item: FigureItem, dx: number, dy: number): FigureItem {
  const sh = (p: Pt): Pt => [Math.round((p[0] + dx) * 100) / 100, Math.round((p[1] + dy) * 100) / 100];
  if (item.k === "polygon") return { ...item, points: item.points.map(sh) };
  if (item.k === "text") return { ...item, at: sh(item.at) };
  return item;
}

const volumenWuerfelbautenOrdnen = block("volumen-wuerfelbauten-ordnen", [1, 2, 3], (level, rng) => {
  const count = level === 1 ? 3 : level === 2 ? 4 : 5;
  for (let attempt = 0; attempt < 100; attempt++) {
    const list: Cell[][] = [];
    const sizes: number[] = [];
    let guard = 0;
    while (list.length < count && guard++ < 200) {
      const cells = building(rng, level === 1 ? 1 : level === 2 ? 2 : 3, level === 1 ? [3, 10] : level === 2 ? [5, 12] : [8, 18]);
      if (Math.max(...cells.map((c) => c[0])) > 3) continue;
      const n = cells.length;
      // Stufe 2: genau ein Paar mit gleichem Volumen („teils gleiches Volumen“) – sonst nichts doppelt
      if (level === 2 ? sizes.filter((s) => s === n).length > 1 : sizes.includes(n)) continue;
      // Stufe 1: deutliche Unterschiede
      if (level === 1 && sizes.some((s) => Math.abs(s - n) < 2)) continue;
      sizes.push(n);
      list.push(cells);
    }
    if (list.length < count) continue;
    if (level === 2) {
      const counts = new Map<number, number>();
      for (const s of sizes) counts.set(s, (counts.get(s) ?? 0) + 1);
      if ([...counts.values()].filter((c) => c === 2).length !== 1) continue;
    }
    // Stufe 3: mindestens zwei Bauten liegen nah beieinander (1 Würfel Unterschied)
    const sorted = [...sizes].sort((a, b) => a - b);
    if (level === 3 && !sorted.some((s, i) => i > 0 && s - sorted[i - 1] === 1)) continue;
    const fig = buildingsRow(list);
    const items = list.map((cells, i) => ({ text: LETTER[i], key: cells.length }));
    const node0 = sortNode(rng, items, true, "das kleinste zuerst");
    if (node0.t !== "sort" || node0.items.join("") === LETTER.slice(0, count).join("") && node0.answer.every((v, i) => v === i)) continue;
    // Gleich große Bauten sind untereinander gleichrangig (beliebige Reihenfolge zulässig).
    const groups: number[][] = [];
    const groupOf = (index: number) => groups.findIndex((group) => group.includes(index));
    const sameOrder = (a: readonly number[], b: readonly number[]) => a.every((v, i) => groupOf(v) === groupOf(b[i]));
    if (level === 2) {
      const bySize = new Map<number, string[]>();
      list.forEach((cells, i) => bySize.set(cells.length, [...(bySize.get(cells.length) ?? []), LETTER[i]]));
      for (const same of bySize.values()) if (same.length === 2) groups.push(same.map((l) => node0.items.indexOf(l)));
      if (node0.answer.every((v, i) => v === i || (groupOf(v) >= 0 && groupOf(v) === groupOf(i)))) continue;
    }
    // Fehlerkarten: umgekehrt sortiert; nach den sichtbaren Würfeln sortiert (Stufe 2/3)
    const mistakes: NonNullable<typeof node0.mistakes> = [{
      order: node0.answer.slice().reverse(),
      message: "Die Reihenfolge ist umgekehrt. Vergleiche die Bauten noch einmal.",
      why: "Du hast mit dem größten Bau angefangen. Verlangt ist das kleinste Volumen zuerst.",
      rule: "Kleinstes Volumen zuerst, größtes zuletzt.",
      next: "Zähle die Würfel jedes Baus und lege den Bau mit den wenigsten Würfeln an den Anfang.",
      tag: "andersherum sortiert", short: "Die Reihenfolge ist umgekehrt.", code: "k5.ordnen-umgekehrt", row: 1,
    }];
    if (level > 1) {
      const vis = (letter: string) => visibleCount(list[LETTER.indexOf(letter)]);
      const keys = node0.items.map(vis);
      if (new Set(keys).size === keys.length) {
        const order = node0.items.map((_, k) => k).sort((p, r) => keys[p] - keys[r]);
        if (!sameOrder(order, node0.answer) && !sameOrder(order, [...node0.answer].reverse())) {
          mistakes.push({
            order,
            message: "Zähle auch die verdeckten Würfel mit, nicht nur die sichtbaren.",
            why: "So sieht die Reihenfolge aus, wenn man nur die Würfel zählt, die man im Bild sieht. Verdeckte Würfel gehören aber zum Volumen.",
            rule: "Das Volumen zählt alle Würfel eines Baus, auch die verdeckten.",
            next: "Zähle bei jedem Bau Säule für Säule, wie hoch sie ist, und vergleiche erst dann.",
            tag: "nur sichtbare Würfel", short: "Nur die sichtbaren Würfel wurden verglichen.", code: "k5.zaehlen-sichtbar", row: 0,
          });
        }
      }
    }
    const node: Extract<Content, { t: "sort" }> = groups.length ? { ...node0, groups, mistakes } : { ...node0, mistakes };
    const byCount = [...list.map((cells, i) => ({ l: LETTER[i], n: cells.length }))].sort((a, b) => a.n - b.n);
    const orderText = byCount.map((b, i) => (i === 0 ? `${b.l} (${b.n})` : `${b.n === byCount[i - 1].n ? "=" : "<"} ${b.l} (${b.n})`)).join(" ");
    return {
      intro: [text(`Alle Bauten bestehen aus gleich großen Würfeln.${level > 1 ? " " + STANDS : ""}`), fig],
      steps: [{ ...step(
        "Ordne die Würfelbauten nach ihrem Volumen. Beginne mit dem kleinsten.",
        [node],
        level === 1 ? `Von den ${count} Bauten: Zähle zuerst bei Bau A die Würfel.` : `Prüfe bei den ${count} Bauten jede Säule, auch die verdeckten. Beginne bei Bau A.`,
        orderText,
        [
          wk("Würfel zählen", level === 1 ? "Zähle bei jedem Bau die Würfel." : "Zähle bei jedem Bau die Würfel, auch die verdeckten hinten und unten.", list.map((cells, i) => `${LETTER[i]}: ${cells.length} Würfel`)),
          wk("Ordnen", "Lege den Bau mit den wenigsten Würfeln zuerst, den mit den meisten zuletzt.", [orderText]),
        ],
      ), hintRetry: `Zähle zuerst Bau A vollständig: ${list[0].length} Würfel. Vergleiche dann mit Bau B.` }],
    };
  }
  return volumenWuerfelbautenOrdnen.generate(1, rng);
});

// volumen-verdeckte-wuerfel ----------------------------------------------------

const MATERIAL = [
  { id: "holz", text: "Holzwürfeln" }, { id: "zucker", text: "Zuckerwürfeln" }, { id: "magnet", text: "Magnetwürfeln" },
  { id: "steck", text: "Steckwürfeln" }, { id: "spiel", text: "Spielwürfeln" }, { id: "bau", text: "Bauklötzen in Würfelform" },
  { id: "schaum", text: "Schaumstoffwürfeln" }, { id: "glas", text: "Glaswürfeln" },
];


const volumenVerdeckteWuerfel = block("volumen-verdeckte-wuerfel", [1, 2, 3], (level, rng) => {
  const w = randInt(rng, 2, level === 1 ? 4 : 5);
  const d = randInt(rng, 2, 3);
  const h = randInt(rng, 2, level === 1 ? 3 : 4);
  const cells = boxCells(w, d, h);
  const total = w * d * h;
  const vis = total - (w - 1) * (d - 1) * (h - 1);
  const front = w * h;
  const faces = w * h + w * d + d * h;
  const [kid, other] = sample(rng, NAMES, 2);
  const mat = pick(rng, MATERIAL);
  const intro = [text(`${kid} hat aus ${mat.text} einen Quader gebaut. Er ist innen nicht hohl.`), figureOf(cells)];
  const layerLines = [
    wk("Würfel in einer Schicht", "Die vordere Schicht ist so breit und so hoch wie der Quader.", [`${w} · ${h} = ${front}`]),
    wk("Anzahl der Schichten", "Hinter der vorderen Schicht liegen weitere gleiche Schichten. Alle Schichten zusammen ergeben den Quader.", [`${front} · ${d} = ${total}`]),
  ];
  const reasonText: Record<number, string> = { 0: "nur die sichtbaren Würfel gezählt", 1: "nur die vordere Schicht gezählt", 2: "die Würfel an den Kanten mehrfach gezählt" };
  if (level === 1) {
    // richtig und falsch gleich oft
    const isRight = rng() < 0.5;
    const variant = isRight ? 0 : randInt(rng, 1, 2);
    const claimed = variant === 0 ? total : variant === 1 ? vis : front;
    const cardBase = { rule: "Ein Quader besteht aus gleich großen Schichten. Würfel je Schicht mal Zahl der Schichten gibt alle Würfel, auch die verdeckten.", next: "Rechne selbst nach: Wie viele Würfel liegen in einer Schicht, und wie viele Schichten gibt es? Vergleiche dann mit der Zahl in der Aussage." };
    const verdict = selWith(["richtig", "falsch"], isRight ? 0 : 1, (_o, i) => i === 0
      ? { ...cardBase, message: "Rechne die Anzahl der Würfel selbst nach, bevor du der Aussage glaubst.", why: `Du hast ${other} geglaubt, ohne die Zahl selbst zu prüfen. Von außen sieht man nicht alle Würfel.`, tag: "Aussage nicht geprüft", short: "Die Zahl wurde nicht nachgerechnet.", code: "k5.verdeckt-ungeprueft", row: 2 }
      : { ...cardBase, message: "Rechne die Anzahl der Würfel selbst nach, bevor du die Aussage ablehnst.", why: "Du hast die Aussage abgelehnt. Prüfe, ob du bei deiner eigenen Zählung auch die verdeckten Würfel mitgezählt hast.", tag: "Aussage angezweifelt", short: "Die Aussage wurde nicht nachgerechnet.", code: "k5.verdeckt-ungeprueft", row: 2 });
    return {
      context: ctx("quader", mat.id),
      intro,
      steps: [{ ...step(
        `${other} sagt: „Der Quader besteht aus ${claimed} Würfeln.“ Stimmt das?`,
        [text("Die Aussage ist ", verdict, ".")],
        `Die vordere Schicht ist ${w} Würfel breit und ${h} hoch. Wie viele Schichten liegen dahinter?`,
        `${w} · ${h} = ${front} Würfel je Schicht, ${d} Schichten: ${front} · ${d} = ${total} Würfel. ${isRight ? "Die Aussage stimmt." : `${other} hat ${reasonText[variant - 1]}.`}`,
        [
          ...layerLines,
          wk("Vergleichen", `Vergleiche mit der Zahl von ${other}.`, [`${total} und ${claimed}`, isRight ? "Die Zahlen sind gleich: richtig." : "Die Zahlen sind verschieden: falsch."]),
        ],
      ), hintRetry: `Rechne zuerst die vordere Schicht: ${w} · ${h} = ${front} Würfel. Wie viele solcher Schichten liegen hintereinander?` }],
    };
  }
  const vals = [vis, front, faces];
  // Karten zu den drei typischen Zählfehlern
  const cardOf = (i: number, row: number) => [
    { message: "Das sind nur die sichtbaren Würfel.", why: "Diese Zahl bekommst du, wenn du nur die Würfel zählst, die man von außen sieht. Im Inneren liegen aber weitere.", rule: "Ein Quader ist innen nicht hohl: Alle Würfel zählen.", next: "Rechne: Würfel einer Schicht mal Zahl der Schichten.", tag: "nur sichtbare Würfel", short: "Nur die sichtbaren Würfel wurden gezählt.", code: "k5.verdeckt-sichtbar", row },
    { message: "Das ist nur die vordere Schicht.", why: "Das ist die Zahl der Würfel, die in der vorderen Schicht liegen. Dahinter liegen weitere Schichten.", rule: "Ein Quader besteht aus mehreren gleichen Schichten hintereinander.", next: "Zähle die Schichten und nimm die Würfel einer Schicht so oft.", tag: "nur vordere Schicht", short: "Nur die vordere Schicht wurde gezählt.", code: "k5.verdeckt-schicht", row },
    { message: "So zählst du Würfel an den Kanten mehrfach.", why: "Diese Zahl bekommst du, wenn du die Würfel auf allen drei sichtbaren Seiten einzeln zählst. Würfel an den Kanten gehören zu zwei Seiten und zählen dann doppelt.", rule: "Jeder Würfel wird genau einmal gezählt.", next: "Zähle nicht die Seiten, sondern die Schichten des ganzen Quaders.", tag: "Würfel mehrfach gezählt", short: "Würfel an den Kanten wurden mehrfach gezählt.", code: "k5.verdeckt-mehrfach", row },
  ][i];
  if (level === 2) {
    const options = [total, ...vals].filter((v, i, arr) => arr.indexOf(v) === i);
    const node = choice(rng, [`${total} Würfel`], options.filter((v) => v !== total).map((v) => `${v} Würfel`));
    return {
      context: ctx("quader", mat.id),
      intro,
      steps: [{ ...step(
        "Aus wie vielen Würfeln besteht der Quader?",
        [withCards(node, (option) => {
          const v = Number(option.split(" ")[0]);
          const i = vals.indexOf(v);
          return i < 0 ? null : cardOf(i, 2);
        })],
        `Eine Schicht hat ${w} Reihen zu je ${h} Würfeln. Wie viele solcher Schichten zählst du?`,
        `${w} · ${h} = ${front} Würfel je Schicht, ${d} Schichten: ${total} Würfel. Verdeckt sind ${total - vis} Würfel.`,
        [
          ...layerLines,
          wk("Verdeckte Würfel", "Sichtbar sind nur die Würfel an der Außenseite von vorn, oben und rechts. Die übrigen stehen im Inneren.", [`${total} − ${vis} = ${total - vis} verdeckte Würfel`]),
        ],
      ), hintRetry: `Eine Schicht hat ${w} · ${h} = ${front} Würfel. Wie viele solcher Schichten liegen hintereinander?` }],
    };
  }
  const usable = [0, 1, 2].filter((i) => vals[i] !== total && vals.filter((v) => v === vals[i]).length === 1);
  const reasonIdx = pick(rng, usable.length ? usable : [0]);
  const claimed = vals[reasonIdx];
  const reasons = ["nur die sichtbaren Würfel gezählt", "nur die vordere Schicht gezählt", "die Würfel an den Kanten mehrfach gezählt"];
  const withReason = withCards({ t: "choice", options: reasons, answer: [reasonIdx] }, (option) => {
    const i = reasons.indexOf(option);
    return {
      message: `Prüfe, welche Zahl dieser Zählfehler ergibt.`,
      why: `Hätte ${other} ${reasons[i]}, käme ${vals[i]} heraus. ${other} nennt aber eine andere Zahl.`,
      rule: "Ordne die genannte Zahl dem Zählfehler zu, der genau diese Zahl ergibt.",
      next: `Berechne, was bei den drei Fehlern jeweils herauskäme, und vergleiche mit ${claimed}.`,
      tag: "Fehlerart nicht erkannt", short: `Dieser Fehler würde ${vals[i]} ergeben, nicht ${claimed}.`, code: "k5.verdeckt-fehlerart", row: 1,
    };
  });
  const otherCounts = [
    { text: `nur die sichtbaren Würfel ergeben ${vis} Würfel`, value: vis },
    { text: `nur die vordere Schicht ergibt ${front} Würfel`, value: front },
    { text: `die Würfel an den Kanten mehrfach gezählt ergeben ${faces} Würfel`, value: faces },
  ].filter((x) => x.value !== claimed);
  const otherCount = otherCounts[0] ?? { text: `nur die sichtbaren Würfel ergeben ${vis} Würfel`, value: vis };
  const retryReason = `Rechne zuerst einen Zählfehler nach: ${otherCount.text}. Berechne dann die anderen beiden und vergleiche alle drei mit ${claimed}.`;
  return {
    context: ctx("quader", mat.id),
    intro,
    steps: [
      { ...step(
        `${other} sagt: „Der Quader hat ${claimed} Würfel.“ Wie viele Würfel sind es wirklich?`,
        [text(gapU(total, "Würfel", [mk(vis, cardOf(0, 1).message, cardOf(0, 1)), mk(front, cardOf(1, 1).message, cardOf(1, 1)), mk(faces, cardOf(2, 1).message, cardOf(2, 1))].map((m) => ({ ...m, row: 1 }))))],
        `Die vordere Schicht hat ${w} Reihen zu je ${h} Würfeln. Wie viele Würfel sind das?`,
        `${front} · ${d} = ${total}`,
        [
          wk("Würfel in einer Schicht", "Die vordere Schicht ist so breit und so hoch wie der Quader.", [`${w} · ${h} = ${front}`]),
          wk("Alle Schichten", "Hinter der vorderen Schicht liegen weitere gleiche Schichten. Der Quader ist innen nicht hohl.", [`${front} · ${d} = ${total}`]),
        ],
      ), hintRetry: `Zähle zuerst die vordere Schicht: ${w} · ${h} = ${front} Würfel. Wie viele solcher Schichten liegen hintereinander?` },
      { ...step(
        `Was hat ${other} falsch gemacht? ${other} hat …`,
        [withReason],
        `Rechne die 3 Zählfehler einzeln nach. Welcher ergibt ${claimed}?`,
        `${other} hat ${reasons[reasonIdx]}.`,
        [
          wk("Zahlen vergleichen", "Berechne zu jedem Zählfehler, welche Zahl herauskäme.", [`nur sichtbare Würfel: ${vis}`, `nur vordere Schicht: ${front}`, `Würfel an den Kanten mehrfach: ${faces}`]),
          wk("Zuordnen", `${other} nennt ${claimed}. Diese Zahl gehört zu: ${reasons[reasonIdx]}.`, [`${claimed} = ${["sichtbare Würfel", "vordere Schicht", "mehrfach gezählt"][reasonIdx]}`]),
        ],
      ), hintRetry: retryReason },
    ],
  };
});

// volumen-wuerfel-ergaenzen ----------------------------------------------------


const volumenWuerfelErgaenzen = block("volumen-wuerfel-ergaenzen", [1, 2, 3], (level, rng) => {
  const name = pick(rng, NAMES);
  const mat = pick(rng, MATERIAL);
  for (let attempt = 0; attempt < 300; attempt++) {
    let cells: Cell[];
    let n: number;
    if (level < 3) {
      n = level === 1 ? pick(rng, [2, 3]) : pick(rng, [3, 4]);
      cells = norm(cellsOf(monotoneHeights(rng, n, n, n, 0.4)));
      const ext = [0, 1, 2].map((i) => Math.max(...cells.map((c) => c[i])) + 1);
      if (ext.some((e) => e !== n)) continue; // der Bau soll die Größe des Zielwürfels schon zeigen
    } else {
      const w = randInt(rng, 2, 4), d = randInt(rng, 1, 3), hgt = randInt(rng, 2, 4);
      cells = norm(cellsOf(monotoneHeights(rng, w, d, hgt, 0.4)));
      const ext = [0, 1, 2].map((i) => Math.max(...cells.map((c) => c[i])) + 1);
      n = Math.max(...ext);
      if (ext.every((e) => e === n) || n < 3) continue; // nicht schon ein „Würfel-Rahmen“
    }
    const k = cells.length;
    if (k >= n ** 3 || k < 2 || !connected(cells) || !cubeBuilding(cells)) continue;
    const missing = n ** 3 - k;
    const intro = [text(`${name} baut aus ${mat.text} einen großen Würfel. ${STANDS}`), figureOf(cells)];
    const vis = visibleCount(cells);
    const seenBuilt = (row: number) => mk(vis, "Denk an die verdeckten Würfel hinten und unten – sie sind schon da.", {
      why: "Du hast nur die Würfel gezählt, die man im Bild sieht. Weil alle Würfel auf dem Boden oder auf anderen stehen, sind hinten und unten weitere Würfel verdeckt.",
      rule: "Zum Bau gehören alle Würfel, auch die verdeckten.", next: "Zähle Säule für Säule, wie viele Würfel übereinanderstehen.",
      tag: "verdeckte Würfel vergessen", short: "Die verdeckten Würfel fehlen.", code: "k5.zaehlen-sichtbar", row,
    });
    const missMistakes = [
      mk(n ** 3 - vis, "Denk an die verdeckten Würfel hinten und unten – sie sind schon da.", {
        why: "Du hast die verdeckten Würfel als noch fehlend mitgezählt. Sie stehen schon da, man sieht sie im Bild nur nicht.",
        rule: "Fehlende Würfel = Würfel des großen Würfels − Würfel, die schon stehen (auch die verdeckten).", next: "Zähle zuerst alle schon gebauten Würfel, auch die verdeckten, und ziehe dann ab.",
        tag: "verdeckte Würfel vergessen", short: "Verdeckte Würfel wurden als fehlend gezählt.", code: "k5.zaehlen-sichtbar",
      }),
      mk(k, "Das ist die Anzahl der Würfel, die schon da sind.", {
        why: "Diese Zahl gehört zu dem Bau, der schon steht. Gesucht ist aber, was bis zum großen Würfel noch fehlt.",
        rule: "Fehlende Würfel = Würfel des großen Würfels − Würfel, die schon stehen.", next: "Berechne den ganzen Würfel und ziehe die gebauten Würfel ab.",
        tag: "gebaute statt fehlende Würfel", short: "Das sind die schon gebauten Würfel.", code: "k5.ergaenzen-gebaut",
      }),
    ];
    const colLines = columnLines(cells);
    if (level < 3) {
      return {
        context: ctx("ergaenzen", mat.id),
        intro,
        steps: [{ ...step(
          `Wie viele Würfel fehlen noch bis zum großen Würfel mit ${n} Würfeln Kantenlänge?`,
          [
            text("Der große Würfel hat ", gapU(n ** 3, "Würfel", [
              mk(n * n, "Das ist nur eine Schicht.", {
                why: "Das ist die Zahl der Würfel in einer einzigen Schicht. Der große Würfel hat mehrere solche Schichten übereinander.",
                rule: "Würfel mit n Würfeln an der Kante: n · n · n Würfel.", next: "Wie viele Schichten hat der große Würfel? Nimm die Würfel einer Schicht so oft.",
                tag: "nur eine Schicht", short: "Das ist erst eine Schicht.", code: "k5.zaehlen-schicht", row: 0,
              }),
              mk(n * 3, "Rechne Würfel pro Reihe · Reihen · Schichten.", {
                why: "Du hast die Kantenlänge mit 3 malgenommen. Ein Würfel mit n Würfeln an der Kante hat n Schichten mit je n · n Würfeln.",
                rule: "Würfel mit n Würfeln an der Kante: n · n · n Würfel.", next: "Rechne Würfel pro Reihe mal Reihen pro Schicht mal Schichten.",
                tag: "3 · Kante statt Kante³", short: "Es ist n · n · n, nicht 3 · n.", code: "k5.w-dreimal", row: 0,
              }),
            ]), "."),
            text("Schon gebaut sind ", gapU(k, "Würfel", [seenBuilt(1)]), "."),
            text("Es fehlen noch ", gapU(missing, "Würfel", missMistakes.map((m) => ({ ...m, row: 2 }))), "."),
          ],
          `Die Kante des großen Würfels ist ${n} Würfel lang. Wie viele Würfel liegen in einer Schicht?`,
          `${n} · ${n} · ${n} = ${n ** 3}; ${n ** 3} − ${k} = ${missing}`,
          [
            wk("Großer Würfel", `Der große Würfel hat ${n} Schichten mit je ${n} · ${n} Würfeln.`, [`${n} · ${n} · ${n} = ${n ** 3}`]),
            wk("Schon gebaut", "Zähle Säule für Säule, auch die verdeckten Würfel.", [...colLines, `${k} Würfel`]),
            wk("Fehlende Würfel", "Vom großen Würfel ziehst du die schon gebauten Würfel ab.", [`${n ** 3} − ${k} = ${missing}`]),
          ],
        ), hintRetry: `Eine Schicht hat ${n} Reihen zu je ${n} Würfeln${n * n === k || n * n === missing ? "" : `, also ${n * n} Würfel`}. Wie viele Schichten hat der große Würfel?` }],
      };
    }
    const ext = [0, 1, 2].map((i) => Math.max(...cells.map((c) => c[i])) + 1);
    const boxRest = ext[0] * ext[1] * ext[2] - k;
    return {
      context: ctx("ergaenzen", mat.id),
      intro,
      steps: [{ ...step(
        "Der Bau soll zum kleinstmöglichen Würfel ergänzt werden. Wie viele Würfel fehlen?",
        [
          text("Kantenlänge des großen Würfels: ", gapU(n, "Würfel")),
          text("Es fehlen ", gapU(missing, "Würfel", [
            ...(boxRest !== missing ? [mk(boxRest, "So entsteht ein Quader, aber noch kein Würfel. Alle Kanten müssen gleich lang sein.", {
              why: "Du hast den Bau nur zu einem Quader aufgefüllt. Ein Würfel braucht aber in jeder Richtung so viele Würfel wie die längste Kante des Baus.",
              rule: "Ein Würfel hat drei gleich lange Kanten. Die längste Kante des Baus bestimmt sie.", next: "Lege zuerst die Kantenlänge des großen Würfels fest und berechne dann, wie viele Würfel er hat.",
              tag: "nur zum Quader ergänzt", short: "Das ergänzt nur zu einem Quader, nicht zu einem Würfel.", code: "k5.ergaenzen-quader", row: 1,
            })] : []),
            ...missMistakes.map((m) => ({ ...m, row: 3 })),
          ]), "."),
        ],
        "Die längste Kante des Baus bestimmt die Kantenlänge des Würfels. Wie viele Würfel hat dieser Würfel?",
        `Längste Kante: ${n} Würfel → ${n} · ${n} · ${n} = ${n ** 3} Würfel; ${n ** 3} − ${k} = ${missing}`,
        [
          wk("Kantenlänge", "Die längste Kante des Baus bestimmt die Kante des kleinstmöglichen Würfels.", [`längste Kante: ${n} Würfel`]),
          wk("Großer Würfel", "So viele Würfel hat der große Würfel.", [`${n} · ${n} · ${n} = ${n ** 3}`]),
          wk("Schon gebaut", "Zähle Säule für Säule, auch die verdeckten Würfel.", [...colLines, `${k} Würfel`]),
          wk("Fehlende Würfel", "Vom großen Würfel ziehst du die schon gebauten Würfel ab.", [`${n ** 3} − ${k} = ${missing}`]),
        ],
      ), hintRetry: `Zähle zuerst die schon gebauten Würfel, auch die verdeckten: ${k} Würfel. Wie viele fehlen noch zu den ${n ** 3} Würfeln des großen Würfels?` }],
    };
  }
  return volumenWuerfelErgaenzen.generate(1, rng);
});

// volumen-wuerfelzahlen --------------------------------------------------------

const CUBE_CONTEXTS = [
  { id: "zauberwuerfel", say: (n: number, name: string) => `${name} hat einen Zauberwürfel. Er sieht aus, als wäre er aus kleinen Würfeln gebaut – mit ${n} Würfeln an jeder Kante.` },
  { id: "holz", say: (n: number, name: string) => `${name} baut aus Holzwürfeln (je 1 cm³) einen großen Würfel mit der Kantenlänge ${n} cm.` },
  { id: "zucker", say: (n: number, name: string) => `${name} stapelt Zuckerwürfel zu einem großen Würfel. An jeder Kante liegen ${n} Zuckerwürfel.` },
  { id: "magnet", say: (n: number, name: string) => `${name} setzt Magnetwürfel (je 1 cm³) zu einem großen Würfel mit ${n} cm Kantenlänge zusammen.` },
  { id: "karton", say: (n: number, name: string) => `In einen würfelförmigen Karton passen an jeder Kante genau ${n} Spielwürfel. ${name} füllt ihn ganz.` },
  { id: "steck", say: (n: number, name: string) => `${name} baut aus Steckwürfeln einen großen Würfel mit ${n} Steckwürfeln an jeder Kante.` },
  { id: "eis", say: (n: number, name: string) => `${name} legt Eiswürfel in eine würfelförmige Kühlbox: ${n} an jeder Kante, ohne Lücken.` },
  { id: "kiste", say: (n: number, name: string) => `${name} packt Würfelbausteine in eine würfelförmige Kiste, ${n} an jeder Kante.` },
];

const CUBE_NUMBERS = [1, 8, 27, 64, 125, 216, 343, 512, 729, 1000];
const NOT_CUBES = [4, 6, 9, 12, 16, 18, 24, 25, 32, 36, 48, 49, 54, 60, 81, 96, 100, 144, 150, 200, 250, 300, 400, 500, 900];

/** Bausteine p×q×r, bei denen der kleinste Würfel genau die Kantenlänge kgV(p, q, r) hat */
const BRICKS: [number, number, number][] = [[1, 1, 2], [1, 2, 2], [1, 1, 3], [1, 3, 3], [1, 2, 3], [2, 2, 3], [1, 1, 5], [2, 3, 3], [2, 2, 4], [1, 4, 4], [1, 1, 6], [1, 2, 6]];

function minCubeEdge([p, q, r]: [number, number, number]): number {
  const v = p * q * r;
  let n = 1;
  while ((n ** 3) % v !== 0) n++;
  return n;
}

const volumenWuerfelzahlen = block("volumen-wuerfelzahlen", [1, 2, 3], (level, rng) => {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const n = pick(rng, [2, 3]);
    const c = pick(rng, CUBE_CONTEXTS.filter((cc) => n === 3 || cc.id !== "zauberwuerfel"));
    return {
      context: ctx("wuerfelzahl", c.id),
      intro: [text(c.say(n, name)), figureOf(boxCells(n, n, n))],
      steps: [step(
        "Aus wie vielen kleinen Würfeln besteht der große Würfel?",
        [
          text("in einer Schicht: ", gapU(n * n, "Würfel", [mk(2 * n, "Eine Schicht hat mehrere Reihen: Würfel pro Reihe · Anzahl der Reihen.", {
            why: "Du hast die Würfel einer Reihe und die Zahl der Reihen zusammengezählt. Eine Schicht ist aber ein Rechteck aus lauter gleichen Reihen.",
            rule: "Würfel in einer Schicht = Würfel je Reihe · Anzahl der Reihen.", next: "Wie viele Reihen liegen in der Schicht, und wie viele Würfel hat jede Reihe? Nimm beide Zahlen mal.",
            tag: "addiert statt multipliziert", short: "Reihen und Würfel je Reihe werden multipliziert.", code: "k5.zahlen-add", row: 0,
          })])),
          text("Anzahl der Schichten: ", gapU(n, "")),
          text("insgesamt: ", gapU(n ** 3, "Würfel", [
            mk(n * n, "Das ist nur eine Schicht.", {
              why: "Das ist die Zahl der Würfel in einer einzigen Schicht. Der große Würfel hat mehrere Schichten übereinander.",
              rule: "Alle Würfel = Würfel je Schicht · Anzahl der Schichten.", next: "Nimm die Würfel einer Schicht mal die Anzahl der Schichten.",
              tag: "nur eine Schicht", short: "Das ist erst eine Schicht.", code: "k5.zaehlen-schicht", row: 2,
            }),
            mk(3 * n, "Nicht addieren: Würfel in einer Schicht · Anzahl der Schichten.", {
              why: "Du hast die Kantenlängen zusammengezählt. Der Würfel besteht aus Schichten, und jede Schicht aus Reihen. Dabei wird multipliziert.",
              rule: "Alle Würfel = Würfel je Schicht · Anzahl der Schichten.", next: "Nimm das Ergebnis der ersten Zeile mal die Anzahl der Schichten.",
              tag: "addiert statt multipliziert", short: "Es wird multipliziert, nicht addiert.", code: "k5.zahlen-add", row: 2,
            }),
          ])),
        ],
        `Der Würfel ist ${n} Würfel breit und ${n} hoch. Wie viele Würfel liegen in der vorderen Schicht?`,
        `${n} · ${n} = ${n * n} Würfel je Schicht, ${n} Schichten: ${n * n} · ${n} = ${n ** 3} Würfel.`,
        [
          wk("Eine Schicht", `Eine Schicht hat ${n} Reihen mit je ${n} Würfeln.`, [`${n} · ${n} = ${n * n}`]),
          wk("Schichten", `Der Würfel ist ${n} Würfel hoch, also liegen ${n} Schichten übereinander.`, [`${n} Schichten`]),
          wk("Alle Würfel", "Würfel je Schicht mal Anzahl der Schichten.", [`${n * n} · ${n} = ${n ** 3}`]),
        ],
      )],
    };
  }
  if (level === 2) {
    const correct = sample(rng, CUBE_NUMBERS.slice(1), randInt(rng, 2, 3)).sort((a, b) => a - b);
    const wrong = sample(rng, NOT_CUBES, 6 - correct.length);
    const node = choice(rng, correct.map(String), wrong.map(String));
    const near = (x: number) => { const k = Math.floor(Math.cbrt(x)); return { k, lo: k ** 3, hi: (k + 1) ** 3 }; };
    return {
      steps: [step(
        "Aus welchen Anzahlen gleich großer Würfel kann man einen großen, lückenlosen Würfel bauen? Wähle alle aus.",
        [withCards(node, (option, ok) => {
          if (ok) return {
            message: "Hast du wirklich alle Würfelzahlen gefunden?",
            why: "Manche Würfelzahlen erkennt man nicht auf den ersten Blick. Es lohnt sich, jede Zahl einzeln zu prüfen.",
            rule: "Eine Würfelzahl lässt sich als n · n · n schreiben.", next: "Gehe die Zahlen der Reihe nach durch und probiere kleine Zahlen für die Kante aus: 2, 3, 4, …",
            tag: "Würfelzahl übersehen", short: "Eine Würfelzahl wurde nicht gewählt.", code: "k5.zahlen-uebersehen", row: 0,
          };
          const x = Number(option);
          const { k, lo, hi } = near(x);
          return {
            message: `${option} ist keine Würfelzahl.`,
            why: `${k} · ${k} · ${k} = ${lo} und ${k + 1} · ${k + 1} · ${k + 1} = ${hi}. ${x} liegt dazwischen, also gibt es keinen Würfel mit dieser Anzahl.`,
            rule: "Eine Würfelzahl lässt sich als n · n · n schreiben.", next: "Probiere aus, welche Kantenlänge in die Nähe von dieser Zahl führt, und prüfe, ob das Produkt genau trifft.",
            tag: "keine Würfelzahl gewählt", short: `${option} lässt sich nicht als n · n · n schreiben.`, code: "k5.zahlen-falsch", row: 1,
          };
        })],
        "Probiere zu jeder Zahl der Liste eine Kante. Passt n · n · n genau?",
        `Würfelzahlen: ${correct.map((v) => `${v} = ${Math.round(Math.cbrt(v))} · ${Math.round(Math.cbrt(v))} · ${Math.round(Math.cbrt(v))}`).join(" | ")}`,
        [
          wk("Würfelzahlen finden", "Eine Zahl passt, wenn sie sich als n · n · n schreiben lässt.", correct.map((v) => `${v} = ${Math.round(Math.cbrt(v))} · ${Math.round(Math.cbrt(v))} · ${Math.round(Math.cbrt(v))}`)),
          wk("Andere Zahlen", "Bei den übrigen Zahlen liegt die Zahl zwischen zwei Würfelzahlen.", wrong.map((x) => { const { k, lo, hi } = near(x); return `${x}: zwischen ${lo} (${k} · ${k} · ${k}) und ${hi}`; })),
        ],
      )],
    };
  }
  const brick = shuffle(rng, pick(rng, BRICKS)) as [number, number, number];
  const [p, qq, r] = brick;
  const v = p * qq * r;
  const e = minCubeEdge(brick);
  const piece = norm(boxCells(p, qq, r));
  const ctxId = pick(rng, ["spielstein", "holz", "stapel", "tetris"]);
  const intro = ctxId === "tetris"
    ? "In einem 3D-Legespiel sind alle Spielsteine gleich. Jeder ist aus Würfeln mit 1 cm Kantenlänge zusammengesetzt."
    : ctxId === "holz"
      ? `${name} hat viele gleiche Holzbausteine. Jeder ist aus Würfeln mit 1 cm Kantenlänge zusammengesetzt.`
      : ctxId === "stapel"
        ? `${name} stapelt gleiche Bausteine zu einem großen Würfel. Jeder Baustein ist aus Würfeln mit 1 cm Kantenlänge zusammengesetzt.`
        : `${name} möchte aus gleichen Spielsteinen einen lückenlosen Würfel bauen. Ein Spielstein ist aus Würfeln mit 1 cm Kantenlänge zusammengesetzt.`;
  const longest = Math.max(p, qq, r);
  return {
    context: ctx("mindestwuerfel", ctxId),
    intro: [text(intro), figureOf(piece)],
    steps: [
      { ...step(
        "Welches Volumen hat ein Baustein?",
        [text("V = ", gapU(v, "cm³", [mk(p + qq + r, "Für das Volumen musst du die Kanten multiplizieren.", {
          why: "Du hast die drei Kantenlängen des Bausteins zusammengezählt. Das Volumen ist die Zahl aller Würfel im Baustein, also ein Produkt.",
          rule: "Volumen = Länge · Breite · Höhe.", next: "Multipliziere die drei Kantenlängen des Bausteins.",
          tag: "Kanten addiert", short: "Die Kanten werden multipliziert, nicht addiert.", code: "k5.vol-add", row: 1,
        })]))],
        `Der Baustein von ${name} ist ${p} Würfel lang und ${qq} Würfel breit. Wie viele Würfel liegen in einer Schicht?`,
        `${p} · ${qq} · ${r} = ${v}, also ${v} cm³`,
        [
          wk("Kanten ablesen", "Zähle die Würfel an jeder Kante des Bausteins.", [`${p} · ${qq} · ${r}`]),
          wk("Volumen", "Länge mal Breite mal Höhe.", [`${p} · ${qq} · ${r} = ${v}`, `V = ${v} cm³`]),
        ],
      ), hintRetry: `Eine Schicht hat ${p} · ${qq} = ${p * qq} Würfel. Wie viele solche Schichten hat der Baustein?` },
      { ...step(
        "Aus solchen Bausteinen soll ein möglichst kleiner, lückenloser Würfel entstehen. Welches Volumen hat er mindestens?",
        [
          text("Kantenlänge: ", gapU(e, "cm", [
            ...(longest !== e ? [mk(longest, "Die längste Kante des Bausteins allein reicht noch nicht.", {
              why: "Der Würfel muss an jeder Kante mit ganzen Bausteinen gefüllt sein. Die längste Kante des Bausteins passt oft nicht zu den anderen Kanten.",
              rule: "Die Kante des Würfels muss zu jeder Kante des Bausteins passen: Sie ist ein Vielfaches davon.", next: "Prüfe für eine Kantenlänge, ob sie sich aus ganzen Bausteinkanten in jeder Richtung zusammensetzen lässt.",
              tag: "nur die längste Kante beachtet", short: "Die Kante muss zu allen Bausteinkanten passen.", code: "k5.mindestwuerfel-kante", row: 0,
            })] : []),
            ...(v !== e ? [mk(v, "Das ist das Volumen des Bausteins, keine Kantenlänge.", {
              why: "Das ist die Zahl der Würfel im Baustein. Gesucht ist aber die Kantenlänge des großen Würfels.",
              rule: "Kantenlänge und Volumen sind verschiedene Größen.", next: "Suche eine Länge, die zu allen Kanten des Bausteins passt.",
              tag: "Volumen statt Kante", short: "Das ist ein Volumen, keine Länge.", code: "k5.mindestwuerfel-kante", row: 0,
            })] : []),
          ])),
          text("Volumen: ", gapU(e ** 3, "cm³", [
            mk(v, "Ein Baustein allein ist noch kein Würfel.", {
              why: "Das ist das Volumen eines einzigen Bausteins. Der große Würfel besteht aus mehreren Bausteinen.",
              rule: "Würfelvolumen = Kante · Kante · Kante.", next: "Berechne das Volumen des Würfels aus seiner Kantenlänge.",
              tag: "nur ein Baustein", short: "Das ist das Volumen eines einzelnen Bausteins.", code: "k5.mindestwuerfel-baustein", row: 1,
            }),
            mk(e * e, "Das ist nur eine Fläche. Volumen: Kante · Kante · Kante.", {
              why: "Kante mal Kante ist nur eine Seitenfläche des Würfels. Für das Volumen fehlt die dritte Kante.",
              rule: "Würfelvolumen = Kante · Kante · Kante.", next: "Nimm die Fläche noch einmal mal die Kantenlänge.",
              tag: "nur eine Fläche", short: "Kante · Kante ist nur eine Fläche.", code: "k5.w-flaeche", row: 1,
            }),
          ])),
        ],
        `Beim Baustein von ${name}: Prüfe, welche Würfelkante in cm zu allen Bausteinkanten passt, beginnend bei 1 cm.`,
        `Die Kantenlänge muss zu ${[...new Set(brick)].filter((x) => x > 1).join(" und ")} cm passen: ${e} cm. V = ${e} · ${e} · ${e} = ${e ** 3} cm³ (${e ** 3 / v} Bausteine).`,
        [
          wk("Kantenlänge", `Der Würfel muss an jeder Kante mit ganzen Bausteinen gefüllt sein. Probiere 2, 3, 4, … cm.`, [`Bausteinkanten: ${p} cm, ${qq} cm, ${r} cm`, `kleinste passende Kantenlänge: ${e} cm`]),
          wk("Volumen des Würfels", "Kante mal Kante mal Kante.", [`${e} · ${e} · ${e} = ${e ** 3}`, `V = ${e ** 3} cm³`]),
          wk("Probe", "So viele Bausteine passen hinein.", [`${e ** 3} : ${v} = ${e ** 3 / v} Bausteine`]),
        ],
      ), hintRetry: `Die gesuchte Kante muss zu ${[...new Set(brick)].sort((a, b) => a - b).join(" cm, ")} cm ohne Rest passen. Probiere Vielfache der längsten Bausteinkante ${longest} cm.` },
    ],
  };
});

// ===========================================================================
// 5.2 Volumeneinheiten

// volumeneinheit-schaetzen ----------------------------------------------------

interface VEst {
  id: string;
  label: string;
  /** Volumen in mm³ */
  v: number;
  unit: MUnit;
  easy?: boolean;
}

const V_EST: VEst[] = [
  { id: "teeloeffel", label: "ein Teelöffel", v: 5 * CM3, unit: VOL.ml, easy: true },
  { id: "tasse", label: "eine Tasse Tee", v: 200 * CM3, unit: VOL.ml, easy: true },
  { id: "dose", label: "eine Getränkedose", v: 330 * CM3, unit: VOL.ml },
  { id: "milch", label: "eine Milchtüte", v: 1 * DM3, unit: VOL.l, easy: true },
  { id: "eimer", label: "ein Wassereimer", v: 10 * DM3, unit: VOL.l, easy: true },
  { id: "badewanne", label: "eine volle Badewanne", v: 150 * DM3, unit: VOL.l, easy: true },
  { id: "muelltonne", label: "eine Mülltonne", v: 120 * DM3, unit: VOL.l },
  { id: "aquarium", label: "ein Aquarium im Wohnzimmer", v: 60 * DM3, unit: VOL.l, easy: true },
  { id: "kofferraum", label: "der Kofferraum eines Autos", v: 400 * DM3, unit: VOL.l },
  { id: "schulranzen", label: "ein Schulranzen", v: 20 * DM3, unit: VOL.dm3, easy: true },
  { id: "schuhkarton", label: "ein Schuhkarton", v: 8 * DM3, unit: VOL.dm3 },
  { id: "kinderzimmer", label: "ein Kinderzimmer", v: 30 * M3, unit: VOL.m3, easy: true },
  { id: "klassenraum", label: "ein Klassenraum", v: 200 * M3, unit: VOL.m3, easy: true },
  { id: "schwimmbecken", label: "ein Schwimmbecken (25-m-Bahn)", v: 500 * M3, unit: VOL.m3, easy: true },
  { id: "container", label: "ein großer Müllcontainer", v: 1 * M3, unit: VOL.m3, easy: true },
  { id: "tanklaster", label: "der Tank eines Tanklastwagens", v: 30 * M3, unit: VOL.m3 },
  { id: "ballon", label: "ein Heißluftballon", v: 3000 * M3, unit: VOL.m3 },
  { id: "spielwuerfel", label: "ein kleiner Spielwürfel", v: 1 * CM3, unit: VOL.cm3, easy: true },
  { id: "zuckerwuerfel", label: "ein Stück Würfelzucker", v: 3 * CM3, unit: VOL.cm3, easy: true },
  { id: "radiergummi", label: "ein Radiergummi", v: 8 * CM3, unit: VOL.cm3 },
  { id: "streichholz", label: "eine Streichholzschachtel", v: 25 * CM3, unit: VOL.cm3 },
  { id: "stecknadel", label: "ein Stecknadelkopf", v: 2, unit: VOL.mm3, easy: true },
  { id: "tropfen", label: "ein Wassertropfen", v: 50, unit: VOL.mm3, easy: true },
  { id: "patrone", label: "eine Tintenpatrone", v: 1 * CM3, unit: VOL.ml },
];

const vText = (e: VEst) => q(e.v, e.unit);
const FASST = new Set(["tasse", "dose", "milch", "eimer", "badewanne", "muelltonne", "aquarium", "kofferraum", "schulranzen", "schuhkarton", "container", "tanklaster", "patrone", "teeloeffel"]);
const cap = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
/** „Eine Milchtüte fasst etwa 1 ℓ.“ */
const claim = (e: VEst, shown: string) => `${cap(e.label)} ${FASST.has(e.id) ? "fasst" : "hat ein Volumen von"} etwa ${shown}.`;

/** Einheit, in der der Wert ungewohnt, aber ganzzahlig aussieht (für Stufe 3) */
function oddUnit(rng: Rng, v: number, avoid: MUnit): MUnit | null {
  const options = [VOL.m3, VOL.dm3, VOL.l, VOL.cm3, VOL.ml, VOL.mm3].filter((unit) => unit !== avoid && unit.f !== avoid.f && isWhole(v, unit) && v / unit.f >= 1 && v / unit.f <= 900_000_000);
  return options.length ? pick(rng, options) : null;
}

/**
 * Tipp-Bild: Einheitswürfel im Größenvergleich, je Paar maßstäblich (Kante ×10). 1 cm³, 1 dm³ und 1 m³ passen nicht
 * zusammen maßstäblich in ein Bild (1 cm³ wäre neben 1 m³ unsichtbar), darum zwei Paare. Nur im Tipp: die Zuordnung bleibt Schätzen.
 */
// Volumen des großen Würfels auf seiner Vorderfläche (unter dem Körper sähe es aus wie ein zweites Kantenmaß); am Desktop nebeneinander
const UNIT_CUBES_HINT: Content = {
  t: "figrow", cols: 2, phoneCols: 1, items: [
    { label: "1 cm³ neben 1 dm³", content: { t: "solid3d", rotatable: false, parts: [cube3(1, undefined, { name: "1 cm³" }), cube3(10, "1 dm = 10 cm", { faceLabels: ["", "", "1 dm³"] })] } },
    { label: "1 dm³ neben 1 m³", content: { t: "solid3d", rotatable: false, parts: [cube3(1, undefined, { name: "1 dm³" }), cube3(10, "1 m = 10 dm", { faceLabels: ["", "", "1 m³"] })] } },
  ],
};

const volumeneinheitSchaetzen = block("volumeneinheit-schaetzen", [1, 2, 3], (level, rng) => {
  if (level < 3) {
    const count = level === 1 ? 4 : 6;
    const pool = level === 1 ? V_EST.filter((e) => e.easy) : V_EST;
    // Stufe 1: Größenordnungen weit auseinander (mind. Faktor 50); Stufe 2: mind. Faktor 5, auch gleiche Einheiten
    const minRatio = level === 1 ? 50 : 5;
    let chosen: VEst[] = [];
    for (let attempt = 0; attempt < 300 && chosen.length < count; attempt++) {
      chosen = [];
      for (const e of shuffle(rng, pool)) {
        if (chosen.every((o) => Math.max(o.v, e.v) / Math.min(o.v, e.v) >= minRatio)) chosen.push(e);
        if (chosen.length === count) break;
      }
    }
    chosen.sort((a, b) => a.v - b.v);
    const pairs = chosen.map((e) => ({ left: cap(e.label), right: vText(e) }));
    const byLeft = new Map(chosen.map((e) => [cap(e.label), e]));
    const byRight = new Map(chosen.map((e) => [vText(e), e]));
    const node0 = matchNode(rng, shuffle(rng, pairs)) as Extract<Content, { t: "match" }>;
    const finalNode = matchWith(node0, (li, ri) => {
      const m = node0.left[li], rt = node0.right[ri];
      const est = byLeft.get(m)!, prop = byRight.get(rt)!;
      const tooLarge = prop.v > est.v;
      return {
        message: `Das Volumen ${rt} ist für „${m}“ zu ${tooLarge ? "groß" : "klein"}. Prüfe die Größenordnung.`,
        why: `„${m}“ hat ${tooLarge ? "weniger" : "mehr"} Volumen als ${rt}. Die beiden Größen liegen weit auseinander.`,
        rule: "Sortiere zuerst grob nach der Größe: winzig, Alltagsgegenstand, Raum. Erst danach kommt die genaue Karte.",
        next: tooLarge ? "Suche für diesen Gegenstand eine Karte mit kleinerem Volumen." : "Suche für diesen Gegenstand eine Karte mit größerem Volumen.",
        tag: "Größenordnung verwechselt", short: `${rt} ist ${tooLarge ? "zu groß" : "zu klein"} für „${m}“.`, code: "k5.schaetzen-groesse", row: 1,
      };
    });
    return {
      context: ctx("schaetzen", chosen[0].id),
      steps: [{ ...step(
        "Ordne jedem Gegenstand das passende Volumen zu.",
        [finalNode],
        level === 1
          ? `Ordne zuerst die ${count} Karten grob: Welcher Gegenstand ist winzig, welcher füllt einen ganzen Raum?`
          : `${cap(chosen[0].label)} und ${chosen[1].label}: Welches Volumen passt zu jedem?`,
        chosen.map((e) => `${cap(e.label)}: ${vText(e)}`).join(" | "),
        [
          withShow(wk("Größe einschätzen", "Überlege für jeden Gegenstand, ob er winzig, alltäglich oder riesig ist, und vergleiche mit Dingen, die du kennst.", chosen.map((e) => `${cap(e.label)}: eher ${e.v < 100 * CM3 ? "klein" : e.v < 100 * DM3 ? "Alltagsgröße" : "groß"}`)), keyless(UNIT_CUBES_HINT)),
          wk("Zuordnen", "Ordne die Volumen von klein nach groß den Gegenständen zu.", chosen.map((e) => `${cap(e.label)}: ${vText(e)}`)),
        ],
      ), hintRetry: `Vergleiche zuerst die kleinste und die größte Karte: ${vText(chosen[0])} und ${vText(chosen[chosen.length - 1])}. Welche Karte gehört zum kleineren Gegenstand?`, hintShow: [UNIT_CUBES_HINT] }],
    };
  }
  // Stufe 3: Angaben in ungewohnten Einheiten prüfen
  const rows: { e: VEst; shown: string; ok: boolean; note: string }[] = [];
  const used = new Set<string>();
  let guard = 0;
  while (rows.length < 3 && guard++ < 200) {
    const e = pick(rng, V_EST);
    if (used.has(e.id)) continue;
    const ok = rows.length === 0 ? rng() < 0.5 : rows.some((r) => r.ok) && rows.some((r) => !r.ok) ? rng() < 0.5 : !rows[0].ok;
    const v = ok ? e.v : e.v * pick(rng, [1000, 1000, 1 / 1000]);
    if (!Number.isInteger(v) || v < 1) continue;
    const unit = oddUnit(rng, v, e.unit);
    if (!unit) continue;
    used.add(e.id);
    rows.push({ e, shown: q(v, unit), ok, note: `${q(v, unit)} = ${q(v, e.unit)}` });
  }
  const who = pick(rng, NAMES);
  const verdicts = ["kann stimmen", "kann nicht stimmen"];
  return {
    context: ctx("plausibel", rows[0].e.id),
    intro: [text(`${who} hat Behauptungen aufgeschrieben.`)],
    steps: [step(
      "Kann das stimmen? Entscheide für jede Angabe.",
      [{
        t: "table",
        head: [["Behauptung"], ["Urteil"]],
        rows: rows.map((r): Inline[][] => [[claim(r.e, r.shown)], [selWith(verdicts, r.ok ? 0 : 1, (_o, i) => i === 1
          ? { message: "Rechne die Angabe um, bevor du sie ablehnst.", why: `Du hast die Angabe abgelehnt. Rechne ${r.shown} in ${r.e.unit.sym} um und stell dir vor, ob das zum Gegenstand passt.`, rule: "Rechne in eine Einheit um, unter der du dir etwas vorstellen kannst.", next: `Wandle ${r.shown} in ${r.e.unit.sym} um und vergleiche mit deiner Vorstellung.`, tag: "Angabe nicht umgerechnet", short: "Erst umrechnen, dann urteilen.", code: "k5.schaetzen-umrechnen", row: 0 }
          : { message: "Rechne die Angabe um, bevor du sie glaubst.", why: `Die Zahl wirkt vielleicht vernünftig, aber die Einheit verändert die Größe stark. Rechne ${r.shown} in ${r.e.unit.sym} um.`, rule: "Rechne in eine Einheit um, unter der du dir etwas vorstellen kannst.", next: `Wandle ${r.shown} in ${r.e.unit.sym} um und vergleiche mit dem Gegenstand.`, tag: "Einheit nicht beachtet", short: "Die Einheit ändert die Größe.", code: "k5.schaetzen-einheit", row: 1 })]]),
      }],
      "Wandle die 3 Angaben in eine Einheit um, die du dir vorstellen kannst. Welche Größe passt zum Gegenstand?",
      rows.map((r) => `${r.note}: ${r.ok ? "passt" : `passt nicht – richtig wäre etwa ${vText(r.e)}`}`).join(" | "),
      [
        wk("Umrechnen", "Rechne jede Angabe in eine Einheit um, unter der du dir etwas vorstellen kannst.", rows.map((r) => r.note)),
        wk("Urteilen", "Vergleiche das Ergebnis mit dem, was du über den Gegenstand weißt.", rows.map((r) => `${cap(r.e.label)}: ${r.ok ? "kann stimmen" : `kann nicht stimmen (etwa ${vText(r.e)})`}`)),
      ],
    )],
  };
});

// volumeneinheit-kleiner -------------------------------------------------------

/** Fehlerwerte für das Feld „1 groß = ? klein“ (Antwort 1000), ohne die Zahl selbst zu nennen */
function factorFieldMistakes(rows: { same: number; one: number; layer: number; many: number }): Mistake[] {
  const rule = "Anzahl der kleinen Würfel = Würfel in einer Reihe · Reihen einer Schicht · Schichten.";
  return [
    mk(1, "Die Einheit ändert sich – dann ändert sich auch die Maßzahl.", {
      why: "Der kleine Würfel ist viel kleiner als der große. In den großen passen also viele kleine; die Maßzahl kann nicht gleich bleiben.",
      rule, next: "Stell dir den großen Würfel vor und überlege, wie viele kleine Würfel hineinpassen.",
      tag: "Maßzahl nicht geändert", short: "Es passen mehr als ein kleiner Würfel hinein.", code: "k5.kleiner-gleich", row: rows.same,
    }),
    mk(10, "Du hast nur eine Kante gezählt. Prüfe zusätzlich die Reihen und Schichten des ganzen Würfels.", {
      why: "So viele kleine Würfel liegen in einer Reihe an einer Kante. Der große Würfel hat aber auch mehrere Reihen nebeneinander und mehrere Schichten übereinander.",
      rule, next: "Zähle erst eine Reihe, dann die Reihen einer Schicht, dann die Schichten.",
      tag: "nur eine Kante gezählt", short: "Das ist erst eine Reihe.", code: "k5.vol-faktor10", row: rows.one,
    }),
    mk(100, "Du hast nur eine Schicht gezählt. Zum Volumen gehören auch alle Schichten in der Höhe.", {
      why: "So viele kleine Würfel passen in eine Schicht. Der große Würfel hat aber mehrere Schichten übereinander.",
      rule, next: "Wie viele Schichten liegen im großen Würfel übereinander? Nimm die Würfel einer Schicht so oft.",
      tag: "nur eine Schicht", short: "Das ist erst eine Schicht.", code: "k5.vol-faktor100", row: rows.layer,
    }),
    ...[10_000, 100_000, 1_000_000].map((v) => mk(v, "Das sind zu viele kleine Würfel. Prüfe die Anzahl noch einmal.", {
      why: "So viele kleine Würfel passen nicht in den großen Würfel. Prüfe der Reihe nach: Reihe, Schicht, ganzer Würfel.",
      rule, next: "Rechne Reihe für Reihe und Schicht für Schicht nach, wie viele kleine Würfel es sind.",
      tag: "zu viele Nullen", short: "Es sind weniger kleine Würfel.", code: "k5.kleiner-nullen", row: rows.many,
    })),
  ];
}

const volumeneinheitKleiner = block("volumeneinheit-kleiner", [1, 2, 3], (level, rng) => {
  if (level === 1) {
    const [big, small] = pick(rng, DOWN_PAIRS);
    const [n1, n2] = sample(rng, [2, 3, 4, 5, 6, 7, 8, 9], 2);
    const line = (n: number) => text(`${u(n, big.sym)} = `, gapU(n * 1000, small.sym, volFactorMistakes(n, 1000, "down", big, small, 1)));
    return {
      steps: [
        step(
          `Wie viele ${small.sym} hat 1 ${big.sym}?`,
          [text(`1 ${big.sym} = `, gapU(1000, small.sym, factorFieldMistakes({ same: 2, one: 0, layer: 1, many: 2 })))],
          "Am großen Würfel passen 10 kleine Würfel an eine Kante. Wie viele Reihen hat eine Schicht?",
          `10 · 10 · 10 = 1000, also 1 ${big.sym} = 1000 ${small.sym}.`,
          [
            wk("Eine Reihe", `Am großen Würfel passen 10 kleine Würfel an eine Kante (1 ${LEN_OF[big.sym]} = 10 ${LEN_OF[small.sym]}).`, ["10 kleine Würfel in einer Reihe"]),
            wk("Eine Schicht", "Eine Schicht besteht aus 10 solchen Reihen.", ["10 · 10 = 100 kleine Würfel"]),
            wk("Ganzer Würfel", "10 Schichten liegen übereinander.", ["100 · 10 = 1000", `1 ${big.sym} = 1000 ${small.sym}`]),
          ],
        ),
        { ...step(
          `Rechne in ${small.sym} um.`,
          [line(n1), line(n2)],
          `In 1 ${big.sym} passen 1000 ${small.sym}. Was machst du mit der Maßzahl von ${u(n1, big.sym)}?`,
          `${u(n1, big.sym)} = ${n1} · 1000 ${small.sym} = ${u(n1 * 1000, small.sym)}; ${u(n2, big.sym)} = ${n2} · 1000 ${small.sym} = ${u(n2 * 1000, small.sym)}`,
          [
            wk("Umrechnungszahl", `Aus dem ersten Schritt: In 1 ${big.sym} passen 1000 ${small.sym}.`, [`1 ${big.sym} = 1000 ${small.sym}`]),
            wk("Umrechnen", "Jeder große Würfel bringt so viele kleine mit: Maßzahl mal Umrechnungszahl.", [`${u(n1, big.sym)} = ${n1} · 1000 ${small.sym} = ${u(n1 * 1000, small.sym)}`, `${u(n2, big.sym)} = ${n2} · 1000 ${small.sym} = ${u(n2 * 1000, small.sym)}`]),
          ],
        ), hintRetry: `In 1 ${big.sym} passen 1000 ${small.sym}. Hänge an die erste Maßzahl ${n1} drei Nullen an.` },
      ],
    };
  }
  if (level === 2) {
    const pairs = shuffle(rng, DOWN_PAIRS);
    const values = [randInt(rng, 11, 99), randInt(rng, 101, 999), randInt(rng, 2, 9) * pick(rng, [10, 100])];
    const rows = pairs.map(([big, small], i) => ({ big, small, n: values[i] }));
    return {
      steps: [{ ...step(
        "Wandle in die nächstkleinere Einheit um.",
        rows.map(({ big, small, n }) => text(`${u(n, big.sym)} = `, gapU(n * 1000, small.sym, volFactorMistakes(n, 1000, "down", big, small, 1)))),
        `Die Einheit wird kleiner. Rechnest du bei ${u(values[0], rows[0].big.sym)} mit 1000 mal oder durch 1000?`,
        rows.map(({ big, small, n }) => `${u(n, big.sym)} = ${u(n * 1000, small.sym)}`).join("; "),
        [
          wk("Umrechnungszahl", "Zwischen zwei benachbarten Volumeneinheiten gilt die Umrechnungszahl 1000. In die kleinere Einheit rechnest du mal 1000.", ["mal 1000 = drei Nullen anhängen"]),
          wk("Umrechnen", "Hänge an jede Maßzahl drei Nullen an.", rows.map(({ big, small, n }) => `${u(n, big.sym)} = ${n} · 1000 ${small.sym} = ${u(n * 1000, small.sym)}`)),
        ],
      ), hintRetry: `In 1 ${rows[0].big.sym} passen 1000 ${rows[0].small.sym}. Rechne zuerst ${u(rows[0].n, rows[0].big.sym)} mit 1000 mal.` }],
    };
  }
  // Stufe 3: Rechenweg mit Lücken, auch Kommazahlen
  const [big, small] = pick(rng, DOWN_PAIRS);
  const kind = pick(rng, ["komma1", "komma2", "komma3", "gross"] as const);
  let nSmall: number;
  if (kind === "komma1") nSmall = randInt(rng, 1, 9) * 1000 + randInt(rng, 1, 9) * 100;
  else if (kind === "komma2") nSmall = randInt(rng, 0, 9) * 1000 + randInt(rng, 1, 99) * 10;
  else if (kind === "komma3") nSmall = randInt(rng, 0, 5) * 1000 + randInt(rng, 1, 999);
  else nSmall = randInt(rng, 101, 999) * 1000;
  if (nSmall % 10 === 0 && kind === "komma3") nSmall += 1;
  if (nSmall % 1000 !== 0 && nSmall % 10 === 0 && kind === "komma2" && (nSmall / 10) % 10 === 0) nSmall += 10;
  const nBig = nSmall / 1000;
  const bigText = fmt(nBig);
  const glued = Number(bigText.replace(/\s/g, "").replace(",", ""));
  const mistakes: Mistake[] = [
    ...(bigText.includes(",") ? [mk(glued, "Du hast nur das Komma weggelassen. Prüfe mit der Einheitentafel, wie die Maßzahl beim Wechsel der Volumeneinheit angepasst wird.", {
      why: "Beim Wechsel der Einheit reicht es nicht, das Komma zu streichen. Die Maßzahl wird mit der Umrechnungszahl multipliziert; dabei wandert das Komma nach rechts.",
      rule: "Kleinere Einheit: Maßzahl mal Umrechnungszahl, das Komma wandert nach rechts.", next: "Verschiebe das Komma so viele Stellen nach rechts, wie die Umrechnungszahl Nullen hat, und fülle fehlende Stellen mit Nullen auf.",
      tag: "Komma weggelassen", short: "Das Komma muss nach rechts wandern, nicht nur wegfallen.", code: "k5.kleiner-komma", row: 1,
    })] : []),
    ...volFactorMistakes(nBig, 1000, "down", big, small, 1),
  ];
  return {
    steps: [{ ...step(
      `Rechne in ${small.sym} um. Ergänze den Rechenweg.`,
      [text(`${bigText} ${big.sym} = ${bigText} · `, gapU(1000, small.sym, factorFieldMistakes({ same: 0, one: 0, layer: 0, many: 0 })), " = ", gapU(nSmall, small.sym, mistakes))],
      `Wie viele ${small.sym} passen in 1 ${big.sym}? Mit dieser Zahl rechnest du mal, weil die Einheit kleiner wird.`,
      `${bigText} ${big.sym} = ${bigText} · 1000 ${small.sym} = ${u(nSmall, small.sym)}`,
      [
        wk("Umrechnungszahl", `In 1 ${big.sym} passen 1000 ${small.sym}.`, [`1 ${big.sym} = 1000 ${small.sym}`]),
        wk("Multiplizieren", "Die Maßzahl wird mit der Umrechnungszahl multipliziert; das Komma wandert drei Stellen nach rechts.", [`${bigText} · 1000 = ${fmt(nSmall)}`, `${bigText} ${big.sym} = ${u(nSmall, small.sym)}`]),
      ],
    ), hintRetry: `Rechne ${bigText} · 1000. ${bigText.includes(",") ? "Das Komma wandert dabei drei Stellen nach rechts, fehlende Stellen füllst du mit Nullen auf." : "Mal 1000 heißt: drei Nullen anhängen."}` }],
  };
});

// volumeneinheit-groesser -------------------------------------------------------

const volumeneinheitGroesser = block("volumeneinheit-groesser", [1, 2, 3], (level, rng) => {
  if (level < 3) {
    const [big, small] = pick(rng, DOWN_PAIRS);
    const values = level === 1
      ? sample(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 50], 3)
      : [randInt(rng, 11, 99), randInt(rng, 101, 999), randInt(rng, 11, 99) * 10];
    const lines = shuffle(rng, values).map((n) => text(`${u(n * 1000, small.sym)} = `, gapU(n, big.sym, volFactorMistakes(n * 1000, 1000, "up", big, small, 1))));
    return {
      steps: [{ ...step(
        `Rechne in ${big.sym} um.`,
        lines,
        `Die Einheit wird größer. Rechnest du bei ${u(values[0] * 1000, small.sym)} mit 1000 mal oder durch 1000?`,
        values.map((n) => `${u(n * 1000, small.sym)} = ${u(n, big.sym)}`).join(" | "),
        [
          wk("Umrechnungszahl", `Ein ${big.sym}-Würfel hat so viel Volumen wie 1000 ${small.sym}-Würfel. In die größere Einheit rechnest du durch 1000.`, [`1 ${big.sym} = 1000 ${small.sym}`]),
          wk("Umrechnen", "Teile jede Maßzahl durch 1000 (drei Nullen streichen).", values.map((n) => `${u(n * 1000, small.sym)} : 1000 = ${u(n, big.sym)}`)),
        ],
      ), hintRetry: `1 ${big.sym} = 1000 ${small.sym}, also teilst du. Beginne bei ${u(values[0] * 1000, small.sym)} und streiche drei Nullen.` }],
    };
  }
  // Stufe 3: größte Einheit, in der die Maßzahl ganz ist
  const start = pick(rng, [VOL.mm3, VOL.cm3, VOL.mm3]);
  const targetIdx = randInt(rng, 0, CUBE_UNITS.indexOf(start) - 1);
  const target = CUBE_UNITS[targetIdx];
  let n = randInt(rng, 2, 99);
  if (target !== VOL.m3 && n % 1000 === 0) n += 1;
  // nicht zufällig auch in der nächstgrößeren Einheit ganz
  if (targetIdx > 0) while ((n * target.f) % CUBE_UNITS[targetIdx - 1].f === 0) n += 1;
  const v = n * target.f;
  const options = CUBE_UNITS.map((unit) => unit.sym);
  const steps = CUBE_UNITS.indexOf(start) - targetIdx;
  const chain: string[] = [];
  for (let i = CUBE_UNITS.indexOf(start); i >= targetIdx; i--) chain.push(q(v, CUBE_UNITS[i]));
  const nextBig = targetIdx > 0 ? CUBE_UNITS[targetIdx - 1] : null;
  const firstUp = CUBE_UNITS[CUBE_UNITS.indexOf(start) - 1];
  const firstUpVal = q(v, firstUp);
  const retryBig = steps >= 2
    ? `Teile zuerst ${q(v, start)} durch 1000: ${firstUpVal}. Prüfe dann, ob noch eine ganze Zahl herauskommt.`
    : undefined;
  return {
    steps: [{ ...step(
      "Schreibe mit der größten Einheit, in der die Maßzahl noch eine ganze Zahl ist.",
      [text(`${q(v, start)} = `, gapU(n, "", [
        ...volFactorMistakes(v / start.f, 1000, "up", target, start, 0),
        mk(v / start.f / 1000 ** (steps - 1), "In dieser Einheit ist die Maßzahl ganz – aber es geht noch eine Einheit größer.", {
          why: "Diese Maßzahl gehört zu einer kleineren Einheit als nötig. Du kannst noch eine Stufe weitergehen und behältst eine ganze Zahl.",
          rule: "Gesucht ist die größte Einheit, bei der die Maßzahl noch eine ganze Zahl ist.", next: "Teile noch einmal durch die Umrechnungszahl und prüfe, ob wieder eine ganze Zahl herauskommt.",
          tag: "nicht die größte Einheit", short: "Es geht noch eine Stufe größer.", code: "k5.groesser-stufe", row: 1,
        }),
      ], { unit: undefined }), " ", selWith(options, targetIdx, (_o, i) => i < targetIdx
        ? { message: "In dieser größeren Einheit ist die Maßzahl keine ganze Zahl mehr.", why: "Wenn du noch eine Stufe größer gehst, bleibt beim Teilen durch die Umrechnungszahl ein Rest. Die Maßzahl wird dann eine Kommazahl.", rule: "Gesucht ist die größte Einheit, bei der die Maßzahl noch eine ganze Zahl ist.", next: "Rechne Stufe für Stufe hoch und höre auf, bevor eine Kommazahl entsteht.", tag: "Einheit zu groß", short: "Eine Stufe weiter entsteht eine Kommazahl.", code: "k5.groesser-zugross", row: 1 }
        : { message: "Es geht noch eine Einheit größer, ohne dass eine Kommazahl entsteht.", why: "In der Einheit, die du gewählt hast, ist die Zahl ganz. Du kannst aber noch weiter in größere Einheiten rechnen.", rule: "Gesucht ist die größte Einheit, bei der die Maßzahl noch eine ganze Zahl ist.", next: "Teile noch einmal durch die Umrechnungszahl und prüfe, ob wieder eine ganze Zahl herauskommt.", tag: "nicht die größte Einheit", short: "Es geht noch eine Stufe größer.", code: "k5.groesser-stufe", row: 1 }))],
      `Teile ${q(v, start)} so oft durch 1000, wie es ohne Rest geht. Jedes Mal wird die Einheit eine Stufe größer.`,
      `${q(v, start)}${steps > 1 ? ` = ${q(v, CUBE_UNITS[targetIdx + 1])}` : ""} = ${q(v, target)}${targetIdx > 0 ? ` (in ${CUBE_UNITS[targetIdx - 1].sym} wäre es keine ganze Zahl mehr)` : ""}`,
      [
        wk("Stufe für Stufe größer", "Teile jedes Mal durch 1000, solange eine ganze Zahl herauskommt.", chain),
        wk("Nächste Stufe prüfen", nextBig ? `In ${nextBig.sym} wäre die Maßzahl eine Kommazahl. Also ist ${target.sym} die größte Einheit mit ganzer Maßzahl.` : `${target.sym} ist die größte Einheit von allen.`, nextBig ? [`in ${nextBig.sym}: ${fmt(v / nextBig.f)} (keine ganze Zahl)`] : [`${q(v, target)}`]),
      ],
    ), ...(retryBig ? { hintRetry: retryBig } : {}) }],
  };
});

// volumeneinheit-liter ---------------------------------------------------------

type Conv = { from: MUnit; to: MUnit };

function convLine(v: number, from: MUnit, to: MUnit): Content {
  const a = v / from.f;
  const b = v / to.f;
  const f = from.f / to.f;
  const mistakes: Mistake[] = f >= 1 ? volFactorMistakes(a, f, "down", from, to, 1) : volFactorMistakes(a, 1 / f, "up", to, from, 1);
  if (from.f !== to.f && [VOL.l, VOL.ml].includes(from as typeof VOL.l) !== [VOL.l, VOL.ml].includes(to as typeof VOL.l)) {
    // Liter ↔ Würfeleinheit: „1 ℓ = 1000 dm³“-Fehler
    const wrongL = f >= 1 ? a * f * 1000 : a / (1 / f) / 1000;
    if (Number.isInteger(wrongL) && wrongL > 0) mistakes.push(mk(wrongL, "Achtung: 1 ℓ = 1 dm³ und 1 mℓ = 1 cm³.", {
      why: "Ein Liter ist nicht dasselbe wie ein Kubikmeter. Er hat genau das Volumen von 1 dm³, und 1 mℓ hat genau das Volumen von 1 cm³. Beginne beim Umrechnen bei diesem Kubikmaß.",
      rule: "1 ℓ = 1 dm³ und 1 mℓ = 1 cm³.", next: "Ersetze den Liter (oder Milliliter) zuerst durch das gleich große Kubikmaß und rechne dann mit dem Tausenderschritt weiter.",
      tag: "Liter verwechselt", short: "Ein Liter ist 1 dm³ groß, nicht mehr.", code: "k5.liter-verwechselt", row: 0,
    }));
  }
  return text(`${fmt(a)} ${from.sym} = `, gapU(b, to.sym, mistakes));
}

const volumeneinheitLiter = block("volumeneinheit-liter", [1, 2, 3], (level, rng) => {
  const lvl1: Conv[] = [{ from: VOL.l, to: VOL.dm3 }, { from: VOL.dm3, to: VOL.l }, { from: VOL.ml, to: VOL.cm3 }, { from: VOL.cm3, to: VOL.ml }];
  const lvl2: Conv[] = [{ from: VOL.l, to: VOL.cm3 }, { from: VOL.ml, to: VOL.l }, { from: VOL.cm3, to: VOL.l }, { from: VOL.l, to: VOL.ml }, { from: VOL.dm3, to: VOL.ml }, { from: VOL.ml, to: VOL.dm3 }];
  const lvl3: Conv[] = [{ from: VOL.l, to: VOL.mm3 }, { from: VOL.m3, to: VOL.l }, { from: VOL.l, to: VOL.m3 }, { from: VOL.ml, to: VOL.mm3 }, { from: VOL.m3, to: VOL.ml }, { from: VOL.mm3, to: VOL.ml }];
  const convs = sample(rng, level === 1 ? lvl1 : level === 2 ? lvl2 : lvl3, 3);
  // Wert so, dass beide Maßzahlen ganz sind: Vielfaches der größeren Einheit
  const values = convs.map(({ from, to }) => {
    const bigger = from.f >= to.f ? from : to;
    const n = level === 1 ? randInt(rng, 2, 950) : randInt(rng, 2, 99) * (rng() < 0.3 ? 10 : 1);
    return n * bigger.f;
  });
  const hint = level === 1
    ? `Bei ${convs[0].from.sym} und ${convs[0].to.sym}: Prüfe, ob beide Einheiten dasselbe Volumen meinen. Was folgt daraus für die Maßzahl?`
    : level === 2
      ? `${fmt(values[0] / convs[0].from.f)} ${convs[0].from.sym}: Wird die Einheit kleiner oder größer? Danach mal oder durch 1000.`
      : `Rechne ${fmt(values[0] / convs[0].from.f)} ${convs[0].from.sym} schrittweise in ${convs[0].to.sym} um. Welche Stufen liegen dazwischen?`;
  const retryLiter = (() => {
    if (level === 1) return undefined;
    const c0 = convs[0];
    const big = c0.from.f >= c0.to.f ? c0.from : c0.to;
    const small = c0.from.f >= c0.to.f ? c0.to : c0.from;
    const known0 = values[0] / c0.from.f;
    return `1 ${big.sym} = ${fmt(big.f / small.f)} ${small.sym}. In der ersten Zeile steht ${fmt(known0)} ${c0.from.sym}, rechne damit in ${c0.to.sym} um.`;
  })();
  return {
    intro: level === 1 ? [text({ bold: "Merke: " }, "1 ℓ = 1 dm³ und 1 mℓ = 1 cm³")] : undefined,
    steps: [{ ...step(
      "Rechne in die angegebene Einheit um.",
      convs.map(({ from, to }, i) => convLine(values[i], from, to)),
      hint,
      convs.map(({ from, to }, i) => `${q(values[i], from)} = ${q(values[i], to)}`).join(" | "),
      [
        wk("Liter als Kubikmaß", "Liter und Milliliter sind eigene Namen für Volumen: 1 ℓ ist so groß wie 1 dm³, 1 mℓ so groß wie 1 cm³. Danach gilt zwischen Kubikmaßen die Umrechnungszahl 1000.", ["1 ℓ = 1 dm³", "1 mℓ = 1 cm³"]),
        wk("Umrechnen", "Wird die Einheit kleiner, wird die Maßzahl mit 1000 je Stufe größer; wird sie größer, wird die Maßzahl kleiner. Zwischen ℓ und dm³ (mℓ und cm³) ändert sich die Maßzahl nicht.", convs.map(({ from, to }, i) => `${q(values[i], from)} = ${q(values[i], to)}`)),
      ],
    ), ...(retryLiter ? { hintRetry: retryLiter } : {}) }],
  };
});

// volumeneinheit-mehrschrittig --------------------------------------------------

const volumeneinheitMehrschrittig = block("volumeneinheit-mehrschrittig", [1, 2, 3], (level, rng) => {
  let chain: MUnit[];
  if (level === 1) chain = pick(rng, [[VOL.m3, VOL.dm3, VOL.cm3], [VOL.dm3, VOL.cm3, VOL.mm3]]);
  else if (level === 2) chain = pick(rng, [[VOL.cm3, VOL.dm3, VOL.m3], [VOL.mm3, VOL.cm3, VOL.dm3]]);
  else chain = pick(rng, [
    [VOL.m3, VOL.dm3, VOL.cm3, VOL.mm3],
    [VOL.l, VOL.dm3, VOL.cm3, VOL.mm3],
    [VOL.mm3, VOL.cm3, VOL.dm3, VOL.m3],
    [VOL.ml, VOL.l, VOL.dm3, VOL.m3],
    [VOL.m3, VOL.l, VOL.ml, VOL.mm3],
  ]);
  const biggest = chain.reduce((a, b) => (a.f >= b.f ? a : b));
  const n = level === 3 && biggest === VOL.m3 ? randInt(rng, 2, 19) : randInt(rng, 2, level === 1 ? 99 : 60);
  const v = n * biggest.f;
  const parts: Inline[] = [`${q(v, chain[0])}`];
  const worked: WorkedLine[] = [];
  for (let i = 1; i < chain.length; i++) {
    const prev = v / chain[i - 1].f;
    const f = chain[i - 1].f / chain[i].f;
    const mistakes = f === 1 ? volFactorMistakes(prev, 1, "down", chain[i - 1], chain[i], i - 1) : f > 1 ? volFactorMistakes(prev, f, "down", chain[i - 1], chain[i], i - 1) : volFactorMistakes(prev, 1 / f, "up", chain[i], chain[i - 1], i - 1);
    parts.push(" = ", gapU(v / chain[i].f, chain[i].sym, mistakes));
    worked.push(wk(`${chain[i - 1].sym} → ${chain[i].sym}`,
      f > 1 ? `Die Einheit wird kleiner: Die Maßzahl wird mit ${fmt(f)} multipliziert.`
        : f === 1 ? `${chain[i - 1].sym} und ${chain[i].sym} sind gleich groß, die Maßzahl bleibt gleich.`
          : `Die Einheit wird größer: Die Maßzahl wird durch ${fmt(1 / f)} geteilt.`,
      [`${q(v, chain[i - 1])} = ${q(v, chain[i])}`]));
  }
  const f0 = chain[0].f / chain[1].f;
  const convVals = chain.slice(1).map((unit) => v / unit.f);
  const factorSafe = !convVals.includes(f0) && !convVals.includes(1 / f0);
  const retryMulti = f0 > 1
    ? `Die Einheit wird kleiner, also multiplizierst du ${q(v, chain[0])} mit ${factorSafe ? fmt(f0) : "der Umrechnungszahl"}.`
    : f0 === 1
      ? `Die Einheit bleibt gleich groß, die Maßzahl ändert sich nicht.`
      : `Die Einheit wird größer, also teilst du ${q(v, chain[0])} durch ${factorSafe ? fmt(1 / f0) : "die Umrechnungszahl"}.`;
  return {
    steps: [{ ...step(
      `Rechne schrittweise in ${chain[chain.length - 1].sym} um.`,
      [text(...parts)],
      `Starte bei ${q(v, chain[0])}. Wird die Einheit beim nächsten Schritt kleiner oder größer?`,
      chain.map((unit) => q(v, unit)).join(" = "),
      worked,
    ), hintRetry: retryMulti }],
  };
});

// volumeneinheit-luecken --------------------------------------------------------

const ALL_V: MUnit[] = [VOL.m3, VOL.dm3, VOL.l, VOL.cm3, VOL.ml, VOL.mm3];

const volumeneinheitLuecken = block("volumeneinheit-luecken", [1, 2, 3], (level, rng) => {
  if (level === 1) {
    // fehlende Maßzahl, beide Richtungen, auch mit Liter
    const pairs: [MUnit, MUnit][] = [[VOL.m3, VOL.dm3], [VOL.dm3, VOL.cm3], [VOL.cm3, VOL.mm3], [VOL.l, VOL.ml], [VOL.m3, VOL.l], [VOL.l, VOL.cm3]];
    const notes: string[] = [];
    const infos: { big: MUnit; small: MUnit; known: string; missing: MUnit }[] = [];
    const picked = sample(rng, pairs, 3);
    const lines = picked.map(([big, small], idx) => {
      const n = randInt(rng, 2, 90);
      const v = n * big.f;
      const f = big.f / small.f;
      const form = randInt(rng, 0, 3);
      notes.push(`${q(v, big)} = ${q(v, small)}`);
      if (idx === 0) infos.push({
        big, small,
        known: form === 0 || form === 3 ? q(v, big) : q(v, small),
        missing: form === 0 || form === 3 ? small : big,
      });
      if (form === 0) return text(`${q(v, big)} = `, gapU(v / small.f, small.sym, volFactorMistakes(n, f, "down", big, small, 1)));
      if (form === 1) return text(`${q(v, small)} = `, gapU(n, big.sym, volFactorMistakes(v / small.f, f, "up", big, small, 1)));
      if (form === 2) return text(gapU(n, big.sym, volFactorMistakes(v / small.f, f, "up", big, small, 1)), ` = ${q(v, small)}`);
      return text(gapU(v / small.f, small.sym, volFactorMistakes(n, f, "down", big, small, 1)), ` = ${q(v, big)}`);
    });
    return {
      steps: [{ ...step(
        "Ergänze die fehlende Maßzahl.",
        lines,
        `In der ersten Zeile: ${picked[0][0].sym} und ${picked[0][1].sym}. Ist die eine Einheit 1000-mal so groß?`,
        notes.join(" | "),
        [
          wk("Umrechnungszahl", "Zwischen benachbarten Volumeneinheiten gilt 1000. Kleinere Einheit: Maßzahl mal 1000. Größere Einheit: durch 1000. Liter und dm³ (mℓ und cm³) sind gleich groß.", ["1 ℓ = 1 dm³", "1 mℓ = 1 cm³"]),
          wk("Ergänzen", "Rechne in jeder Zeile von der bekannten zur fehlenden Maßzahl.", notes),
        ],
      ), ...(infos[0] ? { hintRetry: `1 ${infos[0].big.sym} = 1000 ${infos[0].small.sym}. In der ersten Zeile sind ${infos[0].known} gegeben, rechne damit in ${infos[0].missing.sym} um.` } : {}) }],
    };
  }
  if (level === 2) {
    // fehlende Einheit (nur Würfel-Einheiten zur Auswahl → eindeutig)
    const options = CUBE_UNITS.map((unit) => unit.sym);
    const lines: Content[] = [];
    const notes: string[] = [];
    const used = new Set<string>();
    let first: { known: MUnit; missing: MUnit } | undefined;
    while (lines.length < 3) {
      const bigIdx = randInt(rng, 0, 2);
      const big = CUBE_UNITS[bigIdx];
      const small = CUBE_UNITS[bigIdx + 1];
      const n = randInt(rng, 2, 90);
      const v = n * big.f;
      // eine Seite darf auch in ℓ/mℓ stehen
      const known = pick(rng, [0, 1]);
      const shownKnown = known === 0 ? big : small;
      const alt = shownKnown === VOL.dm3 ? VOL.l : shownKnown === VOL.cm3 ? VOL.ml : shownKnown;
      const displayKnown = rng() < 0.3 ? alt : shownKnown;
      const missing = known === 0 ? small : big;
      if (!first) first = { known: displayKnown, missing };
      const key = `${big.sym}${n}`;
      if (used.has(key)) continue;
      used.add(key);
      const missIdx = CUBE_UNITS.indexOf(missing);
      const gap = selWith(options, missIdx, (o, i) => i > missIdx
        ? { message: `Mit ${o} passt die Maßzahl nicht.`, why: `${o} ist eine kleinere Einheit als gesucht. Für dasselbe Volumen bräuchte man dann eine größere Maßzahl, als in der Gleichung steht.`, rule: "Kleinere Einheit: größere Maßzahl. Größere Einheit: kleinere Maßzahl.", next: "Vergleiche die beiden Maßzahlen: Wie viele Stufen liegen zwischen ihnen? Jede Stufe ist ein Tausenderschritt.", tag: "Einheit zu klein", short: "Die Einheit ist zu klein für diese Maßzahl.", code: "k5.luecken-einheit", row: 1 }
        : { message: `Mit ${o} passt die Maßzahl nicht.`, why: `${o} ist eine größere Einheit als gesucht. Für dasselbe Volumen bräuchte man dann eine kleinere Maßzahl, als in der Gleichung steht.`, rule: "Kleinere Einheit: größere Maßzahl. Größere Einheit: kleinere Maßzahl.", next: "Vergleiche die beiden Maßzahlen: Wie viele Stufen liegen zwischen ihnen? Jede Stufe ist ein Tausenderschritt.", tag: "Einheit zu groß", short: "Die Einheit ist zu groß für diese Maßzahl.", code: "k5.luecken-einheit", row: 1 });
      const left: Inline[] = known === 0 ? [q(v, displayKnown)] : [fmt(v / missing.f) + " ", gap];
      const right: Inline[] = known === 0 ? [fmt(v / missing.f) + " ", gap] : [q(v, displayKnown)];
      lines.push(text(...(rng() < 0.5 ? [...left, " = ", ...right] : [...right, " = ", ...left])));
      notes.push(`${q(v, displayKnown)} = ${q(v, missing)}`);
    }
    return {
      steps: [step(
        "Ergänze die fehlende Einheit.",
        lines,
        `Vergleiche in der ersten Zeile die beiden Maßzahlen. Wie viele Stufen liegen zwischen ihnen?`,
        notes.join(" | "),
        [
          wk("Maßzahlen vergleichen", "Um welchen Faktor unterscheiden sich die beiden Maßzahlen? Eine größere Maßzahl gehört zu einer kleineren Einheit, eine Stufe ist der Faktor 1000.", ["1000-mal so groß = eine Stufe kleiner"]),
          wk("Einheit ergänzen", "Setze die passende Einheit ein.", notes),
        ],
      )],
    };
  }
  // Stufe 3: mehrere richtige Möglichkeiten – alle auswählen
  const n = randInt(rng, 2, 99);
  const statements = new Map<string, { ok: boolean; ratio: number }>();
  for (const x of ALL_V) for (const y of ALL_V) {
    if (x === y) continue;
    statements.set(`${fmt(n)} ${x.sym} = ${fmt(n * 1000)} ${y.sym}`, { ok: x.f === 1000 * y.f, ratio: x.f / y.f });
  }
  const correct = sample(rng, [...statements].filter(([, s]) => s.ok).map(([t]) => t), randInt(rng, 2, 3));
  // Ablenker: typische Verwechslungen (zwei Stufen, falsche Richtung, Liter = Kubikmeter …)
  const wrong = sample(rng, [...statements].filter(([, s]) => !s.ok).map(([t]) => t), 6 - correct.length);
  const node = choice(rng, correct, wrong);
  return {
    steps: [step(
      `Welche Einheiten machen die Gleichung richtig? Wähle alle richtigen aus.`,
      [withCards(node, (option, ok) => {
        if (ok) return {
          message: "Hast du alle richtigen Gleichungen gefunden?",
          why: "Manche Gleichungen erkennt man erst, wenn man jede einzeln prüft. Die Maßzahl rechts muss tausendmal so groß sein, dann ist die Einheit rechts genau eine Stufe kleiner.",
          rule: "Eine Stufe kleiner bedeutet Maßzahl mal Tausend. Liter und dm³ (mℓ und cm³) sind gleich groß.", next: "Gehe die Gleichungen der Reihe nach durch und prüfe für jede, ob die Einheit rechts genau eine Stufe kleiner ist.",
          tag: "Gleichung übersehen", short: "Eine richtige Gleichung fehlt.", code: "k5.luecken-uebersehen", row: 1,
        };
        const s = statements.get(option)!;
        return s.ratio === 1
          ? { message: "Diese beiden Einheiten sind gleich groß.", why: "Die beiden Einheiten stehen für dasselbe Volumen. Dann müssten auch die Maßzahlen gleich sein und nicht tausendmal so groß.", rule: "Eine Stufe kleiner bedeutet Maßzahl mal Tausend. Liter und dm³ (mℓ und cm³) sind gleich groß.", next: "Prüfe, ob die beiden Einheiten wirklich verschieden groß sind.", tag: "gleich große Einheiten", short: "Die Einheiten sind gleich groß, die Maßzahl bliebe gleich.", code: "k5.luecken-gleich", row: 1 }
          : s.ratio < 1
            ? { message: "Rechts steht hier die größere Einheit.", why: "Rechts steht eine größere Einheit als links. Dann müsste die Maßzahl rechts kleiner sein, nicht tausendmal so groß.", rule: "Kleinere Einheit: größere Maßzahl. Größere Einheit: kleinere Maßzahl.", next: "Vergleiche die Einheiten: Ist die Einheit rechts kleiner als links?", tag: "Richtung vertauscht", short: "Rechts steht die größere Einheit, die Zahl müsste kleiner sein.", code: "k5.luecken-richtung", row: 1 }
            : { message: "Zwischen diesen Einheiten liegt mehr als eine Stufe.", why: "Zwischen den beiden Einheiten liegen mehrere Stufen. Der Tausenderschritt gilt nur für genau eine Stufe.", rule: "Eine Stufe kleiner bedeutet Maßzahl mal Tausend.", next: "Zähle die Stufen zwischen den beiden Einheiten in der Einheitentafel.", tag: "Stufen falsch gezählt", short: "Mehr als eine Stufe liegt dazwischen.", code: "k5.luecken-stufen", row: 1 };
      })],
      `Die Maßzahl rechts ist 1000-mal so groß wie ${fmt(n)}. Welche Einheit liegt genau eine Stufe tiefer?`,
      `Richtig: ${correct.join(" | ")}`,
      [
        wk("Regel", "Ist die Maßzahl 1000-mal so groß, muss die Einheit genau eine Stufe kleiner sein. Liter und dm³ sowie mℓ und cm³ sind gleich groß.", ["m³ → dm³ → cm³ → mm³", "ℓ = dm³, mℓ = cm³"]),
        wk("Gleichungen prüfen", "Prüfe jede Gleichung: Ist die Einheit rechts genau eine Stufe kleiner als links?", correct.map((t) => `${t}: stimmt`)),
      ],
    )],
  };
});

// volumeneinheit-ordnen ---------------------------------------------------------

/** zeigt v in einer zufälligen passenden Einheit (Maßzahl ganz, höchstens 6 Stellen) */
function showVol(rng: Rng, v: number, units: MUnit[], avoid?: string): string {
  const fitting = units.filter((unit) => isWhole(v, unit) && v / unit.f >= 1 && v / unit.f < 1_000_000);
  const pref = fitting.filter((unit) => unit.sym !== avoid);
  return q(v, pick(rng, pref.length ? pref : fitting));
}

const VOL_BY_LENGTH = Object.values(VOL).sort((a, b) => b.sym.length - a.sym.length);
/** „12 000 mℓ“ → Wert in mm³ und Einheit */
function parseVol(value: string): { mm3: number; unit: MUnit } | null {
  const unit = VOL_BY_LENGTH.find((candidate) => value.trim().endsWith(candidate.sym));
  if (!unit) return null;
  const amount = Number(value.trim().slice(0, -unit.sym.length).replace(/[\s   ]/g, "").replace(",", "."));
  return Number.isFinite(amount) ? { mm3: amount * unit.f, unit } : null;
}

const volumeneinheitOrdnen = block("volumeneinheit-ordnen", [1, 2, 3], (level, rng) => {
  if (level < 3) {
    const units = level === 1 ? pick(rng, [[VOL.m3, VOL.dm3], [VOL.dm3, VOL.cm3], [VOL.cm3, VOL.mm3], [VOL.l, VOL.ml]]) : ALL_V;
    const count = level === 1 ? 3 : 5;
    const big = units.reduce((a, b) => (a.f >= b.f ? a : b));
    const small = units.find((unit) => unit !== big)!;
    let items: { text: string; key: number }[];
    if (level === 1) {
      // eine glatte Angabe in der großen Einheit, zwei in der kleinen – gleiche Größenordnung, damit man umrechnen muss
      const n = randInt(rng, 2, 8);
      const values = new Set<number>([n * big.f]);
      let guard = 0;
      while (values.size < 3 && guard++ < 100) {
        const v = rng() < 0.6 ? randInt(rng, n - 1, n + 1) * big.f + randInt(rng, 1, 9) * (big.f / 10) : randInt(rng, 2, 9) * (big.f / 10) * pick(rng, [1, 10]);
        if (v > 0 && v % big.f !== 0) values.add(v);
      }
      items = [...values].map((v, i) => ({ text: q(v, i === 0 ? big : small), key: v }));
    } else {
      const values = new Set<number>();
      let guard = 0;
      while (values.size < count && guard++ < 500) {
        const digit = pick(rng, [2, 3, 4, 5, 6, 8, 12, 15, 25]);
        values.add(digit * 10 ** randInt(rng, 3, 10));
      }
      items = [...values].map((v) => ({ text: showVol(rng, v, ALL_V), key: v }));
    }
    if (new Set(items.map((it) => it.text)).size !== items.length) return volumeneinheitOrdnen.generate(level, rng);
    const node0 = sortNode(rng, items, true, "das kleinste zuerst") as Extract<Content, { t: "sort" }>;
    const mass = (text: string) => parseVol(text)!;
    const massKeys = node0.items.map((t) => Number(t.replace(/[\s   ]/g, "").replace(/[^\d,]/g, "").replace(",", ".")));
    const mistakes: NonNullable<typeof node0.mistakes> = [{
      order: node0.answer.slice().reverse(),
      message: "Die Reihenfolge ist umgekehrt. Beginne mit dem kleinsten Volumen.",
      why: "Du hast mit dem größten Volumen angefangen. Verlangt ist das kleinste zuerst.",
      rule: "Kleinstes Volumen zuerst, größtes zuletzt.", next: "Rechne alle Angaben in dieselbe Einheit um und lege die kleinste Zahl an den Anfang.",
      tag: "andersherum sortiert", short: "Die Reihenfolge ist umgekehrt.", code: "k5.ordnen-umgekehrt", row: 1,
    }];
    if (new Set(massKeys).size === massKeys.length) {
      const order = node0.items.map((_, k) => k).sort((a, b) => massKeys[a] - massKeys[b]);
      const same = (x: number[], y: number[]) => x.length === y.length && x.every((v, i) => v === y[i]);
      if (!same(order, node0.answer) && !same(order, node0.answer.slice().reverse())) {
        mistakes.push({
          order,
          message: "Vergleiche nicht nur die Zahlen. Die Einheiten sind verschieden groß.",
          why: "So sieht die Reihenfolge aus, wenn man nur die Maßzahlen vergleicht. Aber 1 dm³ ist viel mehr als 1 cm³: Die Einheit entscheidet mit.",
          rule: "Volumen erst in dieselbe Einheit umrechnen, dann die Maßzahlen vergleichen.", next: "Rechne jede Angabe in die kleinste vorkommende Einheit um.",
          tag: "Einheiten nicht beachtet", short: "Nur die Maßzahlen wurden verglichen.", code: "k5.ordnen-masszahl", row: 0,
        });
      }
    }
    const smallest = node0.items.map(mass).reduce((a, b) => (a.unit.f <= b.unit.f ? a : b)).unit;
    const sorted = [...node0.items].sort((a, b) => mass(a).mm3 - mass(b).mm3);
    const firstConv = node0.items.find((t) => mass(t).unit.f !== smallest.f) ?? node0.items.find((t) => mass(t).unit.sym !== smallest.sym) ?? node0.items[0];
    return {
      steps: [{ ...step(
        "Ordne der Größe nach. Beginne mit dem kleinsten Volumen.",
        [{ ...node0, mistakes }],
        `Rechne zuerst ${node0.items.find((t) => mass(t).unit.sym !== smallest.sym) ?? node0.items[0]} in ${smallest.sym} um. Welche Angabe ist dann am kleinsten?`,
        sorted.join(" < "),
        [
          wk("In eine Einheit umrechnen", `Rechne jede Angabe in ${smallest.sym} um, die kleinste Einheit, die vorkommt.`, node0.items.map((t) => `${t} = ${q(mass(t).mm3, smallest)}`)),
          wk("Ordnen", "Vergleiche die Maßzahlen und lege das kleinste Volumen zuerst.", [sorted.join(" < ")]),
        ],
      ), hintRetry: `Rechne zuerst ${firstConv} in ${smallest.sym} um: ${q(mass(firstConv).mm3, smallest)}. Vergleiche dann alle Angaben in ${smallest.sym}.` }],
    };
  }
  // Stufe 3: gleich große Angaben zuordnen
  const pairs: { left: string; right: string }[] = [];
  const used = new Set<number>();
  let first: { v: number; unit: MUnit } | null = null;
  let guard = 0;
  while (pairs.length < 4 && guard++ < 300) {
    const exp = randInt(rng, 3, 9);
    const v = randInt(rng, 2, 9) * 10 ** exp * pick(rng, [1, 1, 5]);
    if (used.has(v) || used.has(v * 100) || used.has(v / 100)) continue;
    const fitting = ALL_V.filter((unit) => isWhole(v, unit) && v / unit.f >= 1 && v / unit.f < 10_000_000);
    if (fitting.length < 2) continue;
    const [x, y] = sample(rng, fitting, 2);
    if (x.f === y.f) continue;
    used.add(v);
    first ??= { v, unit: y };
    pairs.push({ left: q(v, x), right: q(v, y) });
  }
  // Ablenker: ein Wert, der um den Faktor 10 vom Partner abweicht
  const extra = first ? [q(first.v / 10, first.unit)] : [];
  const node0 = matchNode(rng, pairs, extra.filter((e) => !e.startsWith("0"))) as Extract<Content, { t: "match" }>;
  const node = matchWith(node0, (li, ri) => {
    const a = parseVol(node0.left[li])!, b = parseVol(node0.right[ri])!;
    if (a.unit.f === b.unit.f) return {
      message: "Diese Angaben nennen dieselbe Einheit, aber unterschiedliche Maßzahlen.", why: "Bei gleicher Einheit müssten auch die Maßzahlen gleich sein. Hier sind sie es nicht, also sind die Volumen verschieden.",
      rule: "Gleich große Volumen brauchen bei verschiedenen Einheiten verschiedene Maßzahlen.", next: "Suche eine Angabe mit einer anderen Einheit.", tag: "gleiche Einheit", short: "Gleiche Einheit, aber verschiedene Zahlen.", code: "k5.ordnen-einheit", row: 1,
    };
    const ratio = Math.round((Math.max(a.mm3, b.mm3) / Math.min(a.mm3, b.mm3)) * 1000) / 1000;
    const rule = "Volumen: Tausenderschritt je Stufe. Liter und dm³ (mℓ und cm³) sind gleich groß.";
    return ratio === 10 || ratio === 100
      ? { message: "Diese Angaben sind nicht gleich groß. Rechne beide in dieselbe Einheit um.", why: "Nach dem Umrechnen unterscheiden sich die beiden Angaben nur um einen Zehner- oder Hunderterschritt. Das passiert, wenn man mit dem Schritt für Längen oder Flächen rechnet.", rule, next: "Rechne beide Angaben mit dem Tausenderschritt in dieselbe Einheit um und vergleiche.", tag: "Umrechnungszahl verwechselt", short: "Die Angaben unterscheiden sich nur um einen Zehner- oder Hunderterschritt.", code: "k5.ordnen-faktor", row: 0 }
      : ratio === 1000
        ? { message: "Diese Angaben sind nicht gleich groß. Rechne beide in dieselbe Einheit um.", why: "Nach dem Umrechnen liegt genau eine Volumenstufe zwischen den beiden Angaben. Ein Tausenderschritt wurde zu viel oder zu wenig gerechnet.", rule, next: "Zähle die Stufen zwischen den beiden Einheiten in der Einheitentafel.", tag: "eine Stufe daneben", short: "Zwischen den Angaben liegt genau eine Stufe.", code: "k5.ordnen-stufe", row: 0 }
        : { message: "Diese Angaben sind nicht gleich groß. Rechne beide in dieselbe Einheit um.", why: "Nach dem Umrechnen bleiben verschiedene Maßzahlen übrig. Die beiden Angaben gehören zu verschiedenen Volumen.", rule, next: "Rechne beide Angaben in dieselbe Einheit um und vergleiche die Maßzahlen.", tag: "Umrechnung nicht geprüft", short: "Nach dem Umrechnen sind die Maßzahlen verschieden.", code: "k5.ordnen-stufen", row: 0 };
  });
  return {
    steps: [step(
      "Welche Angaben sind gleich groß? Ordne zu.",
      [node],
      `Rechne ${node0.left[0]} Stufe für Stufe in die anderen Einheiten um (1000 je Stufe, 1 dm³ = 1 ℓ). Welche Angabe rechts ergibt dasselbe Volumen?`,
      pairs.map((p) => `${p.left} = ${p.right}`).join(" | "),
      [
        wk("In dieselbe Einheit umrechnen", "Rechne jede Angabe in die kleinere der beiden Einheiten um, die zu dem Paar gehören. Liter und dm³ (mℓ und cm³) sind gleich groß.", pairs.map((p) => `${p.left} = ${p.right}`)),
        wk("Zuordnen", "Ordne Angaben zu, die nach dem Umrechnen dieselbe Maßzahl haben. Bleibt eine Angabe übrig, passt sie zu keiner.", ["Gleiche Maßzahl in derselben Einheit: gleich groß."]),
      ],
    )],
  };
});

// volumeneinheit-fehler ---------------------------------------------------------

interface Faulty { line: string; correctLine: string; ok: boolean; why: string; kind: "100" | "richtung" | "nichts" | ""; answer: number; unit: string; shownAnswer: number }

function conversion(rng: Rng, forceWrong: boolean | null): Faulty {
  const [big, small] = pick(rng, [...DOWN_PAIRS, [VOL.l, VOL.ml], [VOL.m3, VOL.l]] as [MUnit, MUnit][]);
  const down = rng() < 0.6;
  const n = randInt(rng, 2, 99);
  const v = n * big.f;
  const from = down ? big : small;
  const to = down ? small : big;
  const a = v / from.f;
  const right = v / to.f;
  const wrongKinds = down ? ["100", "richtung", "nichts"] as const : ["100", "richtung"] as const;
  const ok = forceWrong === null ? rng() < 0.5 : !forceWrong;
  if (ok) {
    return { line: `${fmt(a)} ${from.sym} = ${fmt(a)} ${down ? "·" : ":"} 1000 ${to.sym} = ${fmt(right)} ${to.sym}`, correctLine: `${fmt(a)} ${from.sym} = ${fmt(right)} ${to.sym}`, ok: true, why: "", kind: "", answer: right, unit: to.sym, shownAnswer: right };
  }
  const kind = pick(rng, [...wrongKinds]);
  if (kind === "100") {
    const w = down ? a * 100 : a / 100;
    if (!Number.isInteger(w)) return conversion(rng, true);
    return { line: `${fmt(a)} ${from.sym} = ${fmt(a)} ${down ? "·" : ":"} 100 ${to.sym} = ${fmt(w)} ${to.sym}`, correctLine: `${fmt(a)} ${from.sym} = ${fmt(right)} ${to.sym}`, ok: false, why: "mit 100 statt mit 1000 gerechnet", kind, answer: right, unit: to.sym, shownAnswer: w };
  }
  if (kind === "richtung") {
    const w = down ? a / 1000 : a * 1000;
    if (!Number.isInteger(w)) return conversion(rng, true);
    return { line: `${fmt(a)} ${from.sym} = ${fmt(a)} ${down ? ":" : "·"} 1000 ${to.sym} = ${fmt(w)} ${to.sym}`, correctLine: `${fmt(a)} ${from.sym} = ${fmt(right)} ${to.sym}`, ok: false, why: down ? "durch 1000 geteilt statt mit 1000 malgenommen" : "mit 1000 malgenommen statt durch 1000 geteilt", kind, answer: right, unit: to.sym, shownAnswer: w };
  }
  // „nichts“: nicht umgerechnet (z. B. 6 m³ = 6 ℓ)
  return { line: `${fmt(a)} ${from.sym} = ${fmt(a)} ${to.sym}`, correctLine: `${fmt(a)} ${from.sym} = ${fmt(right)} ${to.sym}`, ok: false, why: "die Maßzahl nicht umgerechnet", kind: "nichts", answer: right, unit: to.sym, shownAnswer: a };
}

const volumeneinheitFehler = block("volumeneinheit-fehler", [1, 2, 3], (level, rng) => {
  const who = pick(rng, NAMES);
  if (level === 1) {
    const c = conversion(rng, null);
    const verdict = selWith(RICHTIG_FALSCH, c.ok ? 0 : 1, (_o, i) => i === 0
      ? { message: "Rechne die Umrechnung selbst nach.", why: "Du hast die Rechnung für richtig gehalten. Prüfe aber, ob die Umrechnungszahl für Volumen stimmt und ob die Maßzahl größer oder kleiner werden muss.", rule: "Volumen: Tausenderschritt je Stufe. Kleinere Einheit: mal, größere Einheit: durch.", next: "Rechne die Umrechnung selbst durch: Welche Einheit ist größer, und welche Zahl steht als Umrechnungszahl da?", tag: "Fehler übersehen", short: "Umrechnungszahl und Richtung prüfen.", code: "k5.fehler-uebersehen", row: 0 }
      : { message: "Rechne die Umrechnung selbst nach.", why: "Du hast die Rechnung für falsch gehalten. Prüfe noch einmal Umrechnungszahl und Rechenrichtung.", rule: "Volumen: Tausenderschritt je Stufe. Kleinere Einheit: mal, größere Einheit: durch.", next: "Rechne die Umrechnung selbst durch und vergleiche mit der Zeile.", tag: "richtige Rechnung angezweifelt", short: "Die Zeile stimmt, wenn Zahl und Richtung passen.", code: "k5.fehler-angezweifelt", row: 0 });
    const [fromSide, toSide] = c.correctLine.split(" = ");
    const fv = parseVol(fromSide)!, tv = parseVol(toSide)!;
    return {
      steps: [{ ...step(
        `${who} hat umgerechnet. Stimmt die Rechnung?`,
        [text(c.line), text("Die Rechnung ist ", verdict, ".")],
        "Rechne selbst nach: Umrechnungszahl 1000. In die kleinere Einheit mal 1000, in die größere durch 1000.",
        c.ok ? `Richtig: ${c.correctLine}` : `Falsch (${c.why}). Richtig: ${c.correctLine}`,
        [
          wk("Umrechnungszahl und Richtung prüfen", "Bei Volumen gilt 1000 je Stufe. In die kleinere Einheit rechnet man mal 1000, in die größere durch 1000.", [c.correctLine]),
          wk("Urteil", c.ok ? "Die Zeile passt dazu: Zahl, Rechenzeichen und Ergebnis stimmen." : `In der Zeile wurde ${c.why}.`, [c.ok ? "richtig" : `falsch, richtig ist: ${c.correctLine}`]),
        ],
      ), hintRetry: `Starte bei ${fromSide}. ${tv.unit.f < fv.unit.f ? `Weil ${tv.unit.sym} kleiner ist, wird die Maßzahl größer.` : `Weil ${tv.unit.sym} größer ist, wird die Maßzahl kleiner.`}` }],
    };
  }
  const names = sample(rng, NAMES, 4);
  const wrong = conversion(rng, true);
  const others = [conversion(rng, false), conversion(rng, false), conversion(rng, false)];
  const list = shuffle(rng, [wrong, ...others]);
  const lines = list.map((c, i) => `${names[i]}: ${c.line}`);
  const wrongLine = lines[list.indexOf(wrong)];
  const wrongName = names[list.indexOf(wrong)];
  const node = withCards({ t: "choice", options: lines, answer: [lines.indexOf(wrongLine)] }, (option) => ({
    message: "In dieser Zeile stimmt die Rechnung. Prüfe die anderen noch einmal.",
    why: "Hier passen Umrechnungszahl und Rechenrichtung zusammen. Der Fehler steckt in einer anderen Zeile.",
    rule: "Volumen: Tausenderschritt je Stufe. Kleinere Einheit: mal, größere Einheit: durch.", next: "Prüfe bei jeder Zeile, ob der Tausenderschritt verwendet wurde und ob mal oder durch zur Umrechnung passt.",
    tag: "richtige Rechnung gewählt", short: `Die Zeile „${option.split(":")[0]}“ ist richtig gerechnet.`, code: "k5.fehler-richtig-gewaehlt", row: 0,
  }));
  const pickStep = step(
    "Vier Kinder haben umgerechnet. Wer hat einen Fehler gemacht?",
    [node],
    `Geh die 4 Zeilen von ${names[0]} bis ${names[3]} durch. Prüfe Umrechnungszahl und Richtung, mal oder durch.`,
    `${wrongName} hat ${wrong.why}. Richtig: ${wrong.correctLine}`,
    [
      wk("Jede Zeile prüfen", "Prüfe bei jeder Zeile die Umrechnungszahl (1000 bei Volumen) und die Rechenrichtung.", list.map((c, i) => `${names[i]}: ${c.ok ? "stimmt" : "Fehler"}`)),
      wk("Fehler benennen", `${wrongName} hat ${wrong.why}.`, [`richtig: ${wrong.correctLine}`]),
    ],
  );
  if (level === 2) return { steps: [pickStep] };
  const [from, toSide] = wrong.correctLine.split(" = ");
  const wf = parseVol(from)!, wt = parseVol(toSide)!;
  const shownCard = {
    "100": { why: "Das ist wieder das Ergebnis mit dem Hunderterschritt. Beim Volumen gilt aber eine andere.", tag: "Fehler übernommen" },
    richtung: { why: "Das ist wieder das Ergebnis mit der falschen Rechenrichtung. Prüfe, ob die Zieleinheit größer oder kleiner ist.", tag: "Fehler übernommen" },
    nichts: { why: "Das ist die alte Maßzahl. Beim Wechsel der Einheit muss sie umgerechnet werden.", tag: "nicht umgerechnet" },
    "": { why: "", tag: "" },
  }[wrong.kind];
  return {
    steps: [
      pickStep,
      { ...step(
        `Berichtige die Rechnung von ${wrongName}.`,
        [text(`${from} = `, gapU(wrong.answer, wrong.unit, [mk(wrong.shownAnswer, `Das ist das falsche Ergebnis von ${wrongName}.`, {
          ...shownCard, rule: "Volumen: Tausenderschritt je Stufe. Kleinere Einheit: mal, größere Einheit: durch.", next: "Rechne die Aufgabe selbst neu, mit der richtigen Umrechnungszahl und Rechenrichtung.",
          short: `Das ist das falsche Ergebnis von ${wrongName}.`, code: "k5.fehler-uebernommen", row: 1,
        })]))],
        `Bei ${wrongName}: Wird die Maßzahl größer oder kleiner? Rechne dann mit 1000.`,
        wrong.correctLine,
        [
          wk("Regel", "Bei Volumen gilt 1000 je Stufe. In die kleinere Einheit mal 1000, in die größere durch 1000. 1 ℓ = 1 dm³, 1 mℓ = 1 cm³.", ["kleinere Einheit: mal 1000", "größere Einheit: durch 1000"]),
          wk("Richtig rechnen", `${wrongName} hat ${wrong.why}.`, [wrong.correctLine]),
        ],
      ), hintRetry: wf.unit.f > wt.unit.f
        ? `1 ${wf.unit.sym} = 1000 ${wt.unit.sym}. Multipliziere ${from} mit 1000.`
        : `1 ${wt.unit.sym} = 1000 ${wf.unit.sym}. Teile ${from} durch 1000.` },
    ],
  };
});

// volumeneinheit-gemischt -------------------------------------------------------

const KIND_OPTIONS = ["Länge", "Flächeninhalt", "Volumen"];
const MIXED_UNITS: { sym: string; kind: 0 | 1 | 2 }[] = [
  { sym: "km", kind: 0 }, { sym: "m", kind: 0 }, { sym: "dm", kind: 0 }, { sym: "cm", kind: 0 }, { sym: "mm", kind: 0 },
  { sym: "km²", kind: 1 }, { sym: "ha", kind: 1 }, { sym: "a", kind: 1 }, { sym: "m²", kind: 1 }, { sym: "dm²", kind: 1 }, { sym: "cm²", kind: 1 }, { sym: "mm²", kind: 1 },
  { sym: "m³", kind: 2 }, { sym: "dm³", kind: 2 }, { sym: "cm³", kind: 2 }, { sym: "mm³", kind: 2 }, { sym: "ℓ", kind: 2 }, { sym: "mℓ", kind: 2 },
];

/** benachbarte Einheiten je Art (groß → klein) und Umrechnungszahl */
const NEXT_SMALLER: { big: string; small: string; f: number; kind: 0 | 1 | 2 }[] = [
  { big: "km", small: "m", f: 1000, kind: 0 }, { big: "m", small: "dm", f: 10, kind: 0 }, { big: "dm", small: "cm", f: 10, kind: 0 }, { big: "cm", small: "mm", f: 10, kind: 0 },
  { big: "m²", small: "dm²", f: 100, kind: 1 }, { big: "dm²", small: "cm²", f: 100, kind: 1 }, { big: "cm²", small: "mm²", f: 100, kind: 1 },
  { big: "m³", small: "dm³", f: 1000, kind: 2 }, { big: "dm³", small: "cm³", f: 1000, kind: 2 }, { big: "cm³", small: "mm³", f: 1000, kind: 2 },
];
const EXTRA_CONV: { big: string; small: string; f: number; kind: 0 | 1 | 2 }[] = [
  { big: "km²", small: "ha", f: 100, kind: 1 }, { big: "ha", small: "a", f: 100, kind: 1 }, { big: "a", small: "m²", f: 100, kind: 1 },
  { big: "ℓ", small: "cm³", f: 1000, kind: 2 }, { big: "m³", small: "ℓ", f: 1000, kind: 2 }, { big: "ℓ", small: "mℓ", f: 1000, kind: 2 },
];
const KIND_F = [10, 100, 1000];

const KIND_STEP_WORD = ["Zehnerschritte", "Hunderterschritte", "Tausenderschritte"];
const KIND_PHRASE = ["die Länge", "den Flächeninhalt", "das Volumen"];

const volumeneinheitGemischt = block("volumeneinheit-gemischt", [1, 2, 3], (level, rng) => {
  if (level === 1) {
    const chosen = [...sample(rng, MIXED_UNITS.filter((x) => x.kind === 0), 2), ...sample(rng, MIXED_UNITS.filter((x) => x.kind === 1), 2), ...sample(rng, MIXED_UNITS.filter((x) => x.kind === 2), 2)];
    const rows = shuffle(rng, chosen);
    const cardOf = (x: (typeof MIXED_UNITS)[number]): Spec => {
      const special = !/[²³]/.test(x.sym) && x.kind > 0;
      return {
        message: `Prüfe noch einmal, was ${x.sym} misst.`,
        why: special
          ? `Bei ${x.sym} gibt es keine Hochzahl, das Zeichen ist aber trotzdem kein Längenmaß. Überlege, wofür man diese Einheit im Alltag benutzt.`
          : x.kind === 0
            ? `Bei ${x.sym} steht keine kleine Hochzahl. Achte darauf: Die Hochzahl sagt, in wie vielen Richtungen gemessen wird.`
            : `Bei ${x.sym} steht eine kleine Hochzahl. Sie sagt, in wie vielen Richtungen gemessen wird.`,
        rule: "Hochzahl 2: Fläche. Hochzahl 3: Volumen. Keine Hochzahl: meist Länge. Sonderfälle: a und ha (Fläche), ℓ und mℓ (Volumen).",
        next: "Schau nach einer Hochzahl und denke an die Sonderfälle a, ha, ℓ und mℓ.",
        tag: "Größenart verwechselt", short: `${x.sym} misst etwas anderes.`, code: "k5.gemischt-groesse", row: 1,
      };
    };
    return {
      steps: [{ ...step(
        "Gib an, ob es eine Einheit für die Länge, den Flächeninhalt oder das Volumen ist.",
        [{ t: "table", head: [["Einheit"], ["Größe"]], rows: rows.map((x): Inline[][] => [[{ bold: x.sym }], [selWith(KIND_OPTIONS, x.kind, () => cardOf(x))]]) }],
        `Bei ${rows[0].sym}: Steht eine 2 oder 3 daran, oder ist es ein Sonderfall?`,
        rows.map((x) => `${x.sym}: ${KIND_OPTIONS[x.kind]}`).join(" | "),
        [
          wk("Regel", "Hochzahl 2 (Quadrat…): Fläche. Hochzahl 3 (Kubik…): Volumen. Keine Hochzahl: meist Länge. Sonderfälle: a und ha sind Flächenmaße, ℓ und mℓ Volumenmaße.", ["m, cm, km: Länge", "m², a, ha: Fläche", "m³, ℓ, mℓ: Volumen"]),
          wk("Zuordnen", "Wende die Regel auf jede Einheit an.", rows.map((x) => `${x.sym}: ${KIND_OPTIONS[x.kind]}`)),
        ],
      ), hintRetry: (() => {
        const noExp = rows.filter((x) => !/[²³]/.test(x.sym));
        const sonder = noExp.filter((x) => x.kind > 0).map((x) => x.sym);
        const tail = sonder.length === 0 ? "Das sind meist Längen." : sonder.length === 1 ? `Davon ist ${sonder[0]} ein Sonderfall, die anderen sind meist Längen.` : `Davon sind ${sonder.join(" und ")} Sonderfälle, die anderen sind meist Längen.`;
        return `Ohne Hochzahl stehen hier ${noExp.map((x) => x.sym).join(", ")}. ${tail}`;
      })() }],
    };
  }
  const pool = level === 2 ? NEXT_SMALLER.filter((c) => c.big !== "km") : [...NEXT_SMALLER.filter((c) => c.kind > 0), ...EXTRA_CONV, ...EXTRA_CONV];
  let convs = sample(rng, pool, 4);
  // alle drei Arten sollen vorkommen (Stufe 2) bzw. mindestens zwei (Stufe 3)
  for (let i = 0; i < 30 && new Set(convs.map((c) => c.kind)).size < (level === 2 ? 3 : 2); i++) convs = sample(rng, pool, 4);
  convs = convs.filter((c, i) => convs.findIndex((d) => d.big === c.big && d.small === c.small) === i);
  const n = level === 2 && rng() < 0.5 ? randInt(rng, 2, 9) : 0;
  const lines = convs.map((c) => {
    const a = n || randInt(rng, 2, 60);
    const unitName = c.big === "a" ? "a (Ar)" : c.big === "ha" ? "ha (Hektar)" : c.big;
    const mistakes: Mistake[] = KIND_F.filter((f) => f !== c.f).map((f) => {
      const fk = KIND_F.indexOf(f);
      return mk(a * f, `${unitName} ist eine Einheit für ${KIND_PHRASE[c.kind]}. Hier ist die Umrechnungszahl ${fmt(c.f)}, nicht ${fmt(f)}.`, {
        why: `Du hast mit ${KIND_STEP_WORD[fk]} gerechnet. ${unitName} misst aber ${KIND_PHRASE[c.kind]}, und dafür gilt ein anderer Schritt.`,
        rule: "Längen: Zehnerschritte. Flächen: Hunderterschritte. Volumen: Tausenderschritte.",
        next: "Überlege zuerst, ob die Einheit eine Länge, einen Flächeninhalt oder ein Volumen misst, und wähle dann die passende Umrechnungszahl.",
        tag: "Umrechnungszahl verwechselt", short: `Für ${unitName} gilt nicht die Umrechnungszahl einer anderen Größenart.`, code: "k5.gemischt-faktor", row: 1,
      });
    });
    return { c, a, content: text(`${a} ${c.big} = `, gapU(a * c.f, c.small, mistakes)) };
  });
  const factorClash = lines.some((l) => l.a * l.c.f === lines[0].c.f);
  const factorStep = ["Zehner", "Hunderter", "Tausender"][lines[0].c.kind];
  return {
    steps: [{ ...step(
      level === 2 ? "Achtung, gemischt! Rechne in die nächstkleinere Einheit um." : "Achtung, gemischt! Rechne in die angegebene Einheit um.",
      lines.map((l) => l.content),
      `Bei den 4 Umrechnungen: Prüfe zuerst, ob ${lines[0].c.big} eine Länge, Fläche oder ein Volumen misst.`,
      lines.map((l) => `${l.a} ${l.c.big} = ${fmt(l.a * l.c.f)} ${l.c.small}`).join(" | "),
      [
        wk("Größenart bestimmen", "Überlege für jede Umrechnung, ob die Einheit eine Länge, einen Flächeninhalt oder ein Volumen misst.", lines.map((l) => `${l.c.big}: ${["Länge (Zehnerschritt)", "Fläche (Hunderterschritt)", "Volumen (Tausenderschritt)"][l.c.kind]}`)),
        wk("Umrechnen", "Rechne mit der passenden Umrechnungszahl.", lines.map((l) => `${l.a} ${l.c.big} = ${fmt(l.a * l.c.f)} ${l.c.small}`)),
      ],
    ), hintRetry: `${lines[0].c.big} ist eine Einheit für ${KIND_PHRASE[lines[0].c.kind]}. Nimm für die erste Umrechnung ${factorClash ? `${factorStep}schritt` : `die Zahl ${fmt(lines[0].c.f)}`}.` }],
  };
});

// volumeneinheit-rechnen --------------------------------------------------------

interface RechnenCase { intro: string; steps: { q: string; answer: number; unit: string; mistakes: Mistake[]; hint: string; expl: string; worked: WorkedLine[]; retry?: string }[]; id: string }

/** Ergebnis steht noch in der Ausgangseinheit */
const noConvert = (value: number, from: string, to: string, row: number): Mistake => mk(value, `Das sind noch ${from}. Rechne in ${to} um.`, {
  why: `Diese Zahl ist noch in ${from} angegeben. Gefragt ist das Ergebnis in ${to}, dafür muss noch umgerechnet werden.`,
  rule: "Erst rechnen, dann in die verlangte Einheit umrechnen.", next: `Wandle die Zahl in ${to} um.`,
  tag: "nicht umgerechnet", short: `Das Ergebnis steht noch in ${from}.`, code: "k5.rechnen-einheit", row,
});
/** mit 100 statt 1000 umgerechnet */
const wrongHundred = (value: number, big: string, small: string, row: number): Mistake => mk(value, `1 ${big} = 1000 ${small}, nicht 100 ${small}.`, {
  why: `Du hast mit dem Hunderterschritt statt mit dem Tausenderschritt umgerechnet. Zwischen ${small} und ${big} liegen drei Nullen.`,
  rule: "Volumen: Tausenderschritt je Stufe.", next: "Rechne die Umrechnung noch einmal mit der Umrechnungszahl für Volumen.",
  tag: "Umrechnungszahl 100", short: "Es gilt 1000, nicht 100.", code: "k5.vol-faktor100", row,
});

function rechnenSach(rng: Rng): RechnenCase {
  const name = pick(rng, NAMES);
  const kind = randInt(rng, 0, 7);
  if (kind === 0) {
    const guests = pick(rng, [8, 10, 12, 15, 20]);
    const glasses = pick(rng, [2, 3, 4]);
    const glass = pick(rng, [200, 250]);
    const total = guests * glasses * glass;
    if (total % 1000 !== 0) return rechnenSach(rng);
    return {
      id: "geburtstag",
      intro: `${name} feiert Geburtstag mit ${guests} Gästen. Jeder Gast trinkt ${glasses} Gläser Apfelschorle zu je ${glass} mℓ. Die Schorle gibt es in 1-ℓ-Flaschen.`,
      steps: [
        {
          q: "Wie viel Schorle wird insgesamt getrunken?", answer: total, unit: "mℓ",
          mistakes: [mk(guests * glass, "Jeder Gast trinkt mehrere Gläser.", {
            why: "Du hast nur ein Glas je Gast gerechnet. Jeder Gast trinkt aber mehrere Gläser.", rule: "Gesamtmenge = Gäste · Gläser je Gast · Menge je Glas.", next: "Rechne zuerst, wie viele Gläser insgesamt getrunken werden.",
            tag: "Gläser vergessen", short: "Die Zahl der Gläser je Gast fehlt.", code: "k5.rechnen-faktor", row: 0,
          })],
          hint: "Gäste · Gläser · Inhalt eines Glases", expl: `${guests} · ${glasses} · ${glass} mℓ = ${u(total, "mℓ")}`,
          retry: `Rechne zuerst die Gläser: ${guests} · ${glasses} = ${guests * glasses} Gläser. Dann kommt die Menge je Glas dazu.`,
          worked: [
            wk("Gläser insgesamt", "Jeder Gast trinkt gleich viele Gläser.", [`${guests} · ${glasses} = ${guests * glasses} Gläser`]),
            wk("Menge in mℓ", "Jedes Glas hat den gleichen Inhalt.", [`${guests * glasses} · ${glass} mℓ = ${fmt(total)} mℓ`]),
          ],
        },
        {
          q: "Wie viele Flaschen werden gebraucht?", answer: total / 1000, unit: "Flaschen",
          mistakes: [wrongHundred(total / 100, "ℓ", "mℓ", 0), noConvert(total, "Milliliter", "Liter", 0)],
          hint: "1 ℓ = 1000 mℓ", expl: `${u(total, "mℓ")} = ${u(total / 1000, "ℓ")}, also ${total / 1000} Flaschen.`,
          retry: `Teile zuerst die ${fmt(total)} mℓ durch 1000: So viele Liter sind es. Jede Flasche fasst 1 ℓ.`,
          worked: [
            wk("In Liter umrechnen", "1 ℓ = 1000 mℓ, also durch 1000 teilen.", [`${fmt(total)} mℓ = ${fmt(total / 1000)} ℓ`]),
            wk("Flaschen", "Jede Flasche hat 1 ℓ.", [`${fmt(total / 1000)} ℓ : 1 ℓ = ${total / 1000} Flaschen`]),
          ],
        },
      ],
    };
  }
  if (kind === 1) {
    const breath = pick(rng, [300, 400, 500]);
    const perMin = pick(rng, [12, 15, 16, 20]);
    const perMinTotal = breath * perMin;
    const hourL = (perMinTotal * 60) / 1000;
    return {
      id: "atmen",
      intro: `${name} atmet bei jedem Atemzug etwa ${breath} mℓ Luft ein, und zwar ${perMin}-mal in der Minute.`,
      steps: [
        {
          q: "Wie viel Luft atmet " + name + " in einer Minute ein?", answer: perMinTotal, unit: "mℓ",
          mistakes: [mk(breath + perMin, "Multipliziere: Luft pro Atemzug · Anzahl der Atemzüge.", {
            why: "Du hast die Luftmenge und die Zahl der Atemzüge addiert. Jeder Atemzug bringt aber die gleiche Menge, also wird multipliziert.", rule: "Gleiche Menge mehrmals: Menge · Anzahl.", next: "Nimm die Luftmenge eines Atemzugs mal die Zahl der Atemzüge.",
            tag: "addiert statt multipliziert", short: "Menge und Anzahl werden multipliziert.", code: "k5.rechnen-add", row: 1,
          })],
          hint: `Jeder Atemzug bringt ${breath} mℓ, und das ${perMin}-mal pro Minute. Was rechnest du?`, expl: `${breath} mℓ · ${perMin} = ${u(perMinTotal, "mℓ")}`,
          retry: `Schreibe die Rechnung zuerst auf: ${breath} mℓ · ${perMin}. Das Ergebnis ist die Luftmenge einer Minute.`,
          worked: [
            wk("Rechenart", "Jeder Atemzug bringt gleich viel Luft: Menge mal Anzahl der Atemzüge."),
            wk("Rechnung", `${breath} mℓ pro Atemzug, ${perMin} Atemzüge.`, [`${breath} mℓ · ${perMin} = ${fmt(perMinTotal)} mℓ`]),
          ],
        },
        {
          q: "Wie viel Liter sind das in einer Stunde?", answer: hourL, unit: "ℓ",
          mistakes: [noConvert(perMinTotal * 60, "Milliliter", "Liter", 1), wrongHundred((perMinTotal * 60) / 100, "ℓ", "mℓ", 1)],
          hint: "Eine Stunde hat 60 Minuten. Dann in Liter umrechnen: 1 ℓ = 1000 mℓ.", expl: `${u(perMinTotal, "mℓ")} · 60 = ${u(perMinTotal * 60, "mℓ")} = ${u(hourL, "ℓ")}`,
          retry: `Rechne zuerst die Minute auf die Stunde hoch: ${fmt(perMinTotal)} mℓ · 60. Danach in Liter umrechnen.`,
          worked: [
            wk("Eine Stunde", "Eine Stunde hat 60 Minuten.", [`${fmt(perMinTotal)} mℓ · 60 = ${fmt(perMinTotal * 60)} mℓ`]),
            wk("In Liter", "1 ℓ = 1000 mℓ, also durch 1000 teilen.", [`${fmt(perMinTotal * 60)} mℓ = ${fmt(hourL)} ℓ`]),
          ],
        },
      ],
    };
  }
  if (kind === 2) {
    const tank = pick(rng, [60, 80, 96, 120, 150]);
    const bucket = pick(rng, [5, 8, 10, 12]);
    const starts = [0, 10, 20, 30, 40].filter((a) => a < tank && (tank - a) % bucket === 0);
    if (!starts.length) return rechnenSach(rng);
    const already = pick(rng, starts);
    const fill = [
      {
        q: "Wie viel Wasser fehlt noch?", answer: tank - already, unit: "ℓ", mistakes: [] as Mistake[],
        hint: "Fassungsvermögen minus Wasser, das schon drin ist", expl: `${tank} ℓ − ${already} ℓ = ${tank - already} ℓ`,
        retry: `Ziehe zuerst das vorhandene Wasser vom Fassungsvermögen ab: ${tank} ℓ − ${already} ℓ.`,
        worked: [
          wk("Rechenart", "Was fehlt, ist der Unterschied zwischen dem Fassungsvermögen und dem, was schon drin ist."),
          wk("Rechnung", "Fassungsvermögen minus Wasser im Aquarium.", [`${tank} ℓ − ${already} ℓ = ${tank - already} ℓ`]),
        ],
      },
      {
        q: "Wie viele volle Eimer braucht " + name + "?", answer: (tank - already) / bucket, unit: "Eimer",
        mistakes: already && Number.isInteger(tank / bucket) ? [mk(tank / bucket, "Ein Teil des Wassers ist schon im Aquarium.", {
          why: "Du hast mit dem ganzen Fassungsvermögen gerechnet. Ein Teil des Wassers ist aber schon im Aquarium.", rule: "Nur das fehlende Wasser muss noch eingefüllt werden.", next: "Teile das Wasser, das noch fehlt, durch den Inhalt eines Eimers.",
          tag: "schon vorhandenes Wasser vergessen", short: "Es fehlt weniger als das ganze Aquarium.", code: "k5.rechnen-vorhanden", row: 1,
        })] : [],
        hint: "Wie oft passt ein Eimer in das fehlende Wasser?", expl: `${tank - already} ℓ : ${bucket} ℓ = ${(tank - already) / bucket}`,
        retry: `Teile zuerst das fehlende Wasser durch den Eimerinhalt: ${tank - already} ℓ : ${bucket} ℓ.`,
        worked: [
          wk("Was ist noch zu füllen?", already ? `Im Aquarium sind schon ${already} ℓ, es fehlen ${tank - already} ℓ.` : `Das Aquarium ist leer, es fehlen ${tank} ℓ.`),
          wk("Eimer", `Ein Eimer fasst ${bucket} ℓ. Wie oft passt das in das fehlende Wasser?`, [`${tank - already} ℓ : ${bucket} ℓ = ${(tank - already) / bucket}`]),
        ],
      },
    ];
    return {
      id: "aquarium",
      intro: `Ein Aquarium fasst ${tank} ℓ. ${already ? `Es sind schon ${already} ℓ Wasser drin. ` : ""}${name} füllt es mit einem ${bucket}-ℓ-Eimer auf.`,
      steps: fill.slice(already ? 0 : 1),
    };
  }
  if (kind === 3) {
    const dose = pick(rng, [20, 25, 30]);
    const times = pick(rng, [2, 3]);
    const days = pick(rng, [5, 7, 10]);
    const bottle = dose * times * days;
    return {
      id: "sirup",
      intro: `Eine Flasche Sirup enthält ${bottle} mℓ. ${name} trinkt ${times}-mal am Tag ein Glas Sirupwasser. Dafür nimmt ${name} jedes Mal ${dose} mℓ Sirup.`,
      steps: [
        {
          q: "Wie viel Sirup nimmt " + name + " an einem Tag?", answer: dose * times, unit: "mℓ", mistakes: [],
          hint: "Menge pro Glas · Gläser pro Tag", expl: `${times} · ${dose} mℓ = ${dose * times} mℓ`,
          retry: `Rechne zuerst die Menge eines Tages: ${times} · ${dose} mℓ.`,
          worked: [
            wk("Rechenart", "Jedes Glas braucht gleich viel Sirup: Menge mal Zahl der Gläser."),
            wk("Rechnung", `${times} Gläser zu je ${dose} mℓ.`, [`${times} · ${dose} mℓ = ${dose * times} mℓ`]),
          ],
        },
        {
          q: "Für wie viele Tage reicht die Flasche?", answer: days, unit: "Tage",
          mistakes: [mk(bottle / dose, "Das ist die Anzahl der Gläser, nicht der Tage.", {
            why: "Du hast den Flascheninhalt durch die Menge für ein einziges Glas geteilt. Das gibt die Zahl der Gläser. Gefragt sind aber ganze Tage mit mehreren Gläsern.", rule: "Tage = Flascheninhalt : Menge pro Tag.", next: "Teile den Flascheninhalt durch die Menge, die ein ganzer Tag braucht.",
            tag: "Gläser statt Tage", short: "Das ist die Zahl der Gläser, nicht der Tage.", code: "k5.rechnen-tage", row: 1,
          })],
          hint: "Flascheninhalt geteilt durch die Menge pro Tag", expl: `${bottle} mℓ : ${dose * times} mℓ = ${days}`,
          retry: `Teile zuerst den Flascheninhalt durch die Tagesmenge: ${bottle} mℓ : ${dose * times} mℓ.`,
          worked: [
            wk("Menge pro Tag", "Aus dem ersten Schritt: So viel Sirup wird an einem Tag gebraucht.", [`${dose * times} mℓ pro Tag`]),
            wk("Tage", "Wie oft passt die Tagesmenge in die Flasche?", [`${bottle} mℓ : ${dose * times} mℓ = ${days}`]),
          ],
        },
      ],
    };
  }
  if (kind === 4) {
    const cups = pick(rng, [8, 12, 16, 20, 24]);
    const cup = pick(rng, [125, 250]);
    const total = cups * cup;
    if (total % 1000 !== 0) return rechnenSach(rng);
    return {
      id: "kakao",
      intro: `Für das Klassenfrühstück kocht ${name} Kakao. Für eine Tasse braucht man ${cup} mℓ Milch. Es sollen ${cups} Tassen werden.`,
      steps: [
        {
          q: "Wie viel Milch wird gebraucht? Gib das Ergebnis in Liter an.", answer: total / 1000, unit: "ℓ",
          mistakes: [noConvert(total, "Milliliter", "Liter", 1), wrongHundred(total / 100, "ℓ", "mℓ", 1)],
          hint: "Erst in mℓ ausrechnen, dann in ℓ umrechnen: 1 ℓ = 1000 mℓ.", expl: `${cups} · ${cup} mℓ = ${u(total, "mℓ")} = ${total / 1000} ℓ`,
          retry: `Rechne zuerst die Milch in mℓ: ${cups} · ${cup} mℓ = ${fmt(total)} mℓ.`,
          worked: [
            wk("Milch in mℓ", "Jede Tasse braucht gleich viel Milch.", [`${cups} · ${cup} mℓ = ${fmt(total)} mℓ`]),
            wk("In Liter", "1 ℓ = 1000 mℓ, also durch 1000 teilen.", [`${fmt(total)} mℓ = ${fmt(total / 1000)} ℓ`]),
          ],
        },
      ],
    };
  }
  if (kind === 5) {
    const drop = pick(rng, [40, 50]);
    const perMin = pick(rng, [20, 30, 50, 100]);
    const hour = drop * perMin * 60;
    if (hour % 1000 !== 0) return rechnenSach(rng);
    return {
      id: "wasserhahn",
      intro: `Ein Wasserhahn tropft ${perMin}-mal in der Minute. Ein Tropfen hat etwa ${drop} mm³.`,
      steps: [
        {
          q: "Wie viel Wasser tropft in einer Minute heraus?", answer: drop * perMin, unit: "mm³", mistakes: [],
          hint: "Tropfen pro Minute · Volumen eines Tropfens", expl: `${perMin} · ${drop} mm³ = ${u(drop * perMin, "mm³")}`,
          retry: `Rechne zuerst die Tropfen einer Minute: ${perMin} · ${drop} mm³.`,
          worked: [
            wk("Rechenart", "Jeder Tropfen hat gleich viel Volumen: Zahl der Tropfen mal Volumen eines Tropfens."),
            wk("Rechnung", `${perMin} Tropfen zu je ${drop} mm³.`, [`${perMin} · ${drop} mm³ = ${fmt(drop * perMin)} mm³`]),
          ],
        },
        {
          q: "Wie viel sind das in einer Stunde? Gib das Ergebnis in cm³ an.", answer: hour / 1000, unit: "cm³",
          mistakes: [noConvert(hour, "mm³", "cm³", 1), wrongHundred(hour / 100, "cm³", "mm³", 1)],
          hint: "Mal 60, dann durch 1000 (1 cm³ = 1000 mm³).", expl: `${u(drop * perMin, "mm³")} · 60 = ${u(hour, "mm³")} = ${u(hour / 1000, "cm³")}`,
          retry: `Rechne zuerst eine Stunde in mm³: ${fmt(drop * perMin)} mm³ · 60 = ${fmt(hour)} mm³.`,
          worked: [
            wk("Eine Stunde", "Eine Stunde hat 60 Minuten.", [`${fmt(drop * perMin)} mm³ · 60 = ${fmt(hour)} mm³`]),
            wk("In cm³", "1 cm³ = 1000 mm³, also durch 1000 teilen.", [`${fmt(hour)} mm³ = ${fmt(hour / 1000)} cm³`]),
          ],
        },
      ],
    };
  }
  if (kind === 6) {
    const tonne = pick(rng, [150, 200, 300]);
    const plants = pick(rng, [10, 12, 15, 20]);
    const per = pick(rng, [500, 250]);
    const need = (plants * per) / 1000;
    if (!Number.isInteger(need)) return rechnenSach(rng);
    return {
      id: "regentonne",
      intro: `In der Regentonne im Schulgarten sind ${tonne} ℓ Wasser. ${name} gießt ${plants} Tomatenpflanzen mit je ${per} mℓ Wasser.`,
      steps: [
        {
          q: "Wie viel Liter Wasser braucht " + name + "?", answer: need, unit: "ℓ", mistakes: [noConvert(plants * per, "Milliliter", "Liter", 1)],
          hint: "Pflanzen · Wasser pro Pflanze, dann in ℓ umrechnen", expl: `${plants} · ${per} mℓ = ${u(plants * per, "mℓ")} = ${need} ℓ`,
          retry: `Rechne zuerst das Wasser in mℓ: ${plants} · ${per} mℓ = ${fmt(plants * per)} mℓ.`,
          worked: [
            wk("Wasser in mℓ", "Jede Pflanze bekommt gleich viel Wasser.", [`${plants} · ${per} mℓ = ${fmt(plants * per)} mℓ`]),
            wk("In Liter", "1 ℓ = 1000 mℓ, also durch 1000 teilen.", [`${fmt(plants * per)} mℓ = ${fmt(need)} ℓ`]),
          ],
        },
        {
          q: "Wie viel Wasser ist danach noch in der Tonne?", answer: tonne - need, unit: "ℓ",
          mistakes: [mk(tonne - plants * per, "Rechne zuerst alles in Liter um.", {
            why: "Du hast Liter und Milliliter voneinander abgezogen. Beide Zahlen müssen in derselben Einheit stehen.", rule: "Vor dem Subtrahieren müssen beide Größen dieselbe Einheit haben.", next: "Nimm die verbrauchte Menge in Liter aus dem ersten Schritt und ziehe sie von den Litern in der Tonne ab.",
            tag: "Einheiten nicht angeglichen", short: "Liter und Milliliter wurden gemischt.", code: "k5.rechnen-einheiten", row: 1,
          })],
          hint: "Vorher minus verbraucht", expl: `${tonne} ℓ − ${need} ℓ = ${tonne - need} ℓ`,
          retry: `Ziehe zuerst den Verbrauch von den Litern in der Tonne ab: ${tonne} ℓ − ${need} ℓ.`,
          worked: [
            wk("Verbrauch in Liter", "Aus dem ersten Schritt: Verbraucht wurden diese Liter.", [`${fmt(need)} ℓ`]),
            wk("Was bleibt", "Vorher minus verbraucht, beides in Liter.", [`${tonne} ℓ − ${fmt(need)} ℓ = ${fmt(tonne - need)} ℓ`]),
          ],
        },
      ],
    };
  }
  const pool = pick(rng, [2000, 3000, 4000, 5000]);
  const hose = pick(rng, [20, 25, 40, 50]);
  return {
    id: "gartenpool",
    intro: `Ein aufblasbarer Gartenpool fasst ${fmt(pool)} ℓ. Aus dem Gartenschlauch fließen ${hose} ℓ pro Minute.`,
    steps: [
      {
        q: "Wie lange dauert es, bis der Pool voll ist?", answer: pool / hose, unit: "min",
        mistakes: [mk(pool * hose, "Teile das Fassungsvermögen durch die Menge pro Minute.", {
          why: "Du hast mit der Menge pro Minute malgenommen. Gesucht ist aber, wie oft diese Menge in das Fassungsvermögen passt.", rule: "Wie oft passt A in B? B : A.", next: "Frage dich: Wie oft passt die Menge einer Minute in das Fassungsvermögen?",
          tag: "mal statt geteilt", short: "Hier wird geteilt, nicht malgenommen.", code: "k5.rechnen-mal", row: 1,
        })],
        hint: "Wie oft passen " + hose + " ℓ in " + fmt(pool) + " ℓ?", expl: `${fmt(pool)} ℓ : ${hose} ℓ = ${pool / hose}, also ${pool / hose} Minuten.`,
        retry: `Frage dich zuerst, wie oft ${hose} ℓ in ${fmt(pool)} ℓ passen: ${fmt(pool)} : ${hose}.`,
        worked: [
          wk("Rechenart", "Wie oft die Menge einer Minute in das Fassungsvermögen passt, sagt eine Division."),
          wk("Rechnung", `${fmt(pool)} ℓ : ${hose} ℓ pro Minute`, [`${fmt(pool)} : ${hose} = ${pool / hose} Minuten`]),
        ],
      },
      {
        q: "Wie viele m³ Wasser sind dann im Pool?", answer: pool / 1000, unit: "m³",
        mistakes: [wrongHundred(pool / 100, "m³", "ℓ", 1), noConvert(pool, "Liter", "m³", 1)],
        hint: "1 m³ = 1000 dm³ = 1000 ℓ", expl: `${fmt(pool)} ℓ = ${fmt(pool)} dm³ = ${fmt(pool / 1000)} m³`,
        retry: `Rechne zuerst die Liter in dm³ um: ${fmt(pool)} ℓ = ${fmt(pool)} dm³. Danach fehlt nur der Schritt zu m³.`,
        worked: [
          wk("Liter und dm³", "1 ℓ = 1 dm³, die Maßzahl bleibt gleich.", [`${fmt(pool)} ℓ = ${fmt(pool)} dm³`]),
          wk("In m³", "1 m³ = 1000 dm³, also durch 1000 teilen.", [`${fmt(pool)} dm³ = ${fmt(pool / 1000)} m³`]),
        ],
      },
    ],
  };
}

const volumeneinheitRechnen = block("volumeneinheit-rechnen", [1, 2, 3], (level, rng) => {
  if (level === 1) {
    const unit = pick(rng, ALL_V);
    const terms = randInt(rng, 2, 3);
    const values = Array.from({ length: terms }, () => randInt(rng, 2, 9) * pick(rng, [1, 10, 100]) + (rng() < 0.3 ? randInt(rng, 1, 9) : 0));
    const minus = terms === 2 && rng() < 0.4 && values[0] !== values[1];
    if (minus && values[0] < values[1]) values.reverse();
    const result = minus ? values[0] - values[1] : values.reduce((a, b) => a + b, 0);
    const expr = values.map((v) => u(v, unit.sym)).join(minus ? " − " : " + ");
    return {
      steps: [{ ...step(
        "Berechne.",
        [text(expr + " = ", gapU(result, unit.sym, minus ? [mk(values[0] + values[1], "Hier wird subtrahiert, nicht addiert.", {
          why: "Du hast die beiden Zahlen addiert. Im Term steht aber ein Minuszeichen.", rule: "Steht ein Minus, ziehst du die zweite Zahl von der ersten ab.", next: "Rechne die Maßzahlen mit dem Rechenzeichen, das im Term steht.",
          tag: "addiert statt subtrahiert", short: "Es steht ein Minus im Term.", code: "k5.rechnen-rechenzeichen", row: 1,
        })] : []))],
        `Alle Angaben stehen in ${unit.sym}, zum Beispiel ${u(values[0], unit.sym)}. Rechne nur mit den Maßzahlen.`,
        `${values.join(minus ? " − " : " + ")} = ${result}, also ${u(result, unit.sym)}`,
        [
          wk("Einheiten prüfen", `Alle Angaben haben dieselbe Einheit (${unit.sym}), du rechnest mit den Maßzahlen.`),
          wk("Rechnen", "Rechne die Maßzahlen und schreibe die Einheit dazu.", [`${expr} = ${u(result, unit.sym)}`]),
        ],
      ), ...(terms === 3 ? { hintRetry: `Addiere zuerst die ersten beiden Maßzahlen: ${values[0]} + ${values[1]} = ${values[0] + values[1]}. Danach kommt die dritte Angabe dazu.` } : {}) }],
    };
  }
  if (level === 2) {
    const [big, small] = pick(rng, [...DOWN_PAIRS, [VOL.l, VOL.ml], [VOL.m3, VOL.l]] as [MUnit, MUnit][]);
    const nb = randInt(rng, 1, 30);
    const ns = randInt(rng, 2, 9) * pick(rng, [1, 10, 100]) + randInt(rng, 0, 9);
    const minus = rng() < 0.4 && ns < nb * 1000;
    const bigFirst = minus || rng() < 0.5;
    const result = minus ? nb * 1000 - ns : nb * 1000 + ns;
    const expr = minus ? `${u(nb, big.sym)} − ${u(ns, small.sym)}` : bigFirst ? `${u(nb, big.sym)} + ${u(ns, small.sym)}` : `${u(ns, small.sym)} + ${u(nb, big.sym)}`;
    return {
      steps: [{ ...step(
        `Berechne. Gib das Ergebnis in ${small.sym} an.`,
        [text(`${expr} = `, gapU(result, small.sym, [
          mk(minus ? nb - ns : nb + ns, `Erst in dieselbe Einheit umrechnen! ${u(nb, big.sym)} = ${u(nb * 1000, small.sym)}.`, {
            why: `Du hast die Maßzahlen verrechnet, obwohl die Einheiten verschieden sind (${big.sym} und ${small.sym}). Das geht nur mit gleicher Einheit.`, rule: "Nur Größen mit derselben Einheit kann man addieren oder subtrahieren.", next: `Wandle zuerst die Angabe in ${big.sym} in ${small.sym} um und rechne dann.`,
            tag: "Einheiten nicht angeglichen", short: "Erst umrechnen, dann verrechnen.", code: "k5.rechnen-einheiten", row: 1,
          }),
          mk(minus ? nb * 100 - ns : nb * 100 + ns, `Die Umrechnungszahl ist 1000: ${u(nb, big.sym)} = ${u(nb * 1000, small.sym)}.`, {
            why: "Du hast umgerechnet, aber mit dem Hunderterschritt. Bei Volumen ist der Schritt größer.", rule: "Volumen: Tausenderschritt je Stufe.", next: "Rechne die Angabe in der größeren Einheit noch einmal mit der Umrechnungszahl für Volumen um.",
            tag: "Umrechnungszahl 100", short: "Die Umrechnungszahl für Volumen ist größer als 100.", code: "k5.vol-faktor100", row: 0,
          }),
        ]))],
        `Rechne zuerst ${u(nb, big.sym)} in ${small.sym} um.`,
        `${u(nb, big.sym)} = ${u(nb * 1000, small.sym)}; ${fmt(nb * 1000)} ${minus ? "−" : "+"} ${fmt(ns)} = ${fmt(result)}, also ${u(result, small.sym)}`,
        [
          wk("Umrechnen", `Beide Angaben brauchen dieselbe Einheit. Wandle die ${big.sym}-Angabe in ${small.sym} um.`, [`${u(nb, big.sym)} = ${u(nb * 1000, small.sym)}`]),
          wk("Rechnen", minus ? "Ziehe die beiden Maßzahlen voneinander ab." : "Addiere die beiden Maßzahlen.", [`${u(nb * 1000, small.sym)} ${minus ? "−" : "+"} ${u(ns, small.sym)} = ${u(result, small.sym)}`]),
        ],
      ), hintRetry: `Rechne zuerst ${u(nb, big.sym)} in ${small.sym} um: ${u(nb * 1000, small.sym)}. ${minus ? `Ziehe dann ${u(ns, small.sym)} ab.` : `Addiere dann ${u(ns, small.sym)}.`}` }],
    };
  }
  const c = rechnenSach(rng);
  return {
    context: ctx("rechnen", c.id),
    intro: [text(c.intro)],
    steps: c.steps.map((s) => ({ ...step(s.q, [text(gapU(s.answer, s.unit, s.mistakes))], s.hint, s.expl, s.worked), ...(s.retry ? { hintRetry: s.retry } : {}) })),
  };
});

// ===========================================================================
// 5.3 Volumen eines Quaders

/** Längeneinheit → Symbol der Volumeneinheit */
const cube = (sym: string) => `${sym}³`;
const sq = (sym: string) => `${sym}²`;
const LEN_SYMS = ["m", "dm", "cm", "mm"];
/** nächstkleinere Längeneinheit */
const nextSmaller = (sym: string) => LEN_SYMS[LEN_SYMS.indexOf(sym) + 1];

/** a · b · c als Text mit Einheit */
const times3 = (a: number, b: number, c: number, sym: string) => `${u(a, sym)} · ${u(b, sym)} · ${u(c, sym)}`;

/** Kantenlängen, deren Produkt man gut im Kopf rechnet: ein „schönes Paar“ (5·2, 25·4, 50·2 …) und eine dritte Kante */
function friendlyTriple(rng: Rng): [number, number, number] {
  const pairs: [number, number][] = [[25, 4], [25, 8], [5, 2], [5, 4], [5, 6], [5, 8], [50, 2], [50, 4], [20, 5], [15, 2], [15, 4], [12, 5], [4, 25], [2, 35], [2, 45]];
  const [x, y] = pick(rng, pairs);
  const z = randInt(rng, 3, 15);
  const [big, ...rest] = [x, y, z].sort((p, q2) => q2 - p);
  return [big, ...shuffle(rng, rest)] as [number, number, number];
}

/** Rechenweg mit dem geschickten Paar zuerst */
function smartWay(a: number, b: number, c: number): string {
  const e = [a, b, c];
  for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) {
    const pr = e[i] * e[j];
    if (pr % 10 === 0) {
      const k = 3 - i - j;
      return `geschickt: ${e[i]} · ${e[j]} = ${pr}, dann ${pr} · ${e[k]} = ${fmt(pr * e[k])}`;
    }
  }
  return `${a} · ${b} = ${a * b}, dann ${a * b} · ${c} = ${fmt(a * b * c)}`;
}

/** die zwei Rechenschritte des geschickten Wegs: erst das „schöne“ Paar, dann die dritte Kante */
function smartLines(a: number, b: number, c: number, sym: string): string[] {
  const e = [a, b, c];
  for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) {
    const pr = e[i] * e[j];
    if (pr % 10 === 0) {
      const k = 3 - i - j;
      return [`${u(e[i], sym)} · ${u(e[j], sym)} = ${u(pr, sq(sym))}`, `${u(pr, sq(sym))} · ${u(e[k], sym)} = ${u(pr * e[k], cube(sym))}`, `V = ${u(a * b * c, cube(sym))}`];
    }
  }
  return [`${u(a, sym)} · ${u(b, sym)} = ${u(a * b, sq(sym))}`, `${u(a * b, sq(sym))} · ${u(c, sym)} = ${u(a * b * c, cube(sym))}`, `V = ${u(a * b * c, cube(sym))}`];
}

// quader-volumen-berechnen -----------------------------------------------------

const quaderVolumenBerechnen = block("quader-volumen-berechnen", [1, 2, 3], (level, rng) => {
  if (level === 1) {
    const sym = pick(rng, ["cm", "cm", "dm", "m"]);
    let [a, b, c] = [randInt(rng, 2, 5), randInt(rng, 2, 4), randInt(rng, 2, 4)];
    if (a === b && b === c) c = c === 2 ? 3 : c - 1;
    const fig = cubeBuilding(boxCells(a, b, c), 1.8)!;
    return {
      intro: [text(`Der Quader ist ${u(a, sym)} lang, ${u(b, sym)} breit und ${u(c, sym)} hoch. Er ist aus Würfeln mit 1 ${sym} Kantenlänge gebaut.`), fig],
      steps: [{ ...step(
        "Berechne das Volumen Schicht für Schicht.",
        [
          text(`Würfel in der untersten Schicht: ${a} · ${b} = `, gapU(a * b, "", [mk(a + b, "Multipliziere: Würfel pro Reihe · Anzahl der Reihen.", {
            why: "Du hast die Würfel einer Reihe und die Zahl der Reihen addiert. Die unterste Schicht ist aber ein Rechteck aus lauter gleichen Reihen.", rule: "Würfel in einer Schicht = Würfel je Reihe · Anzahl der Reihen.", next: "Nimm die Zahl der Würfel einer Reihe mal die Zahl der Reihen.",
            tag: "addiert statt multipliziert", short: "Reihen und Würfel je Reihe werden multipliziert.", code: "k5.vol-add", row: 0,
          })], { unit: undefined })),
          text("Anzahl der Schichten: ", gapU(c, "", [], { unit: undefined })),
          text("Volumen: V = ", gapU(a * b * c, cube(sym), volumeMistakes(a, b, c, sq(sym), { ab: 1 }))),
        ],
        `Die unterste Schicht hat ${b} Reihen mit je ${a} Würfeln. Wie viele Schichten liegen darüber?`,
        `${a} · ${b} = ${a * b} Würfel je Schicht, ${c} Schichten: V = ${a * b} · ${c} ${cube(sym)} = ${a * b * c} ${cube(sym)}`,
        [
          wk("Unterste Schicht", `Die unterste Schicht hat ${b} Reihen mit je ${a} Würfeln.`, [`${a} · ${b} = ${a * b} Würfel`]),
          wk("Schichten", `Der Quader ist ${u(c, sym)} hoch, also liegen ${c} Schichten übereinander.`, [`${c} Schichten`]),
          wk("Volumen", "Würfel je Schicht mal Anzahl der Schichten. Jeder Würfel hat 1 " + cube(sym) + ".", [`${a * b} Würfel · ${c} = ${a * b * c} Würfel`, `V = ${u(a * b * c, cube(sym))}`]),
        ],
      ), hintRetry: `Multipliziere zuerst Würfel je Reihe mit der Zahl der Reihen: ${a} · ${b}. Zähle danach, wie viele Schichten übereinander liegen.` }],
    };
  }
  const sym = pick(rng, ["cm", "cm", "mm", "dm", "m"]);
  let a: number, b: number, c: number;
  if (level === 2) {
    a = randInt(rng, 11, 25);
    b = pick(rng, [10, 20, 10, 12, 15]);
    c = randInt(rng, 2, 9);
    if (b !== 10 && b !== 20) a = pick(rng, [10, 20, 30]);
  } else {
    [a, b, c] = friendlyTriple(rng);
  }
  const V = a * b * c;
  const gap = gapU(V, cube(sym), volumeMistakes(a, b, c, sq(sym), { add: 1, surface: 1, ab: 1, ac: 1, bc: 1, edges: 1 }));
  if (level === 2) {
    return {
      steps: [{ ...step(
        "Berechne das Volumen des Quaders.",
        [boxPic(a, b, c, `a = ${u(a, sym)}`, `b = ${u(b, sym)}`, `c = ${u(c, sym)}`), text(`a = ${u(a, sym)}, b = ${u(b, sym)}, c = ${u(c, sym)}`), text("V = ", gap)],
        `Die Grundfläche ist ${u(a, sym)} · ${u(b, sym)}. Wie viele Schichten stehen darüber?`,
        `V = ${times3(a, b, c, sym)} = ${fmt(a * b)} ${sq(sym)} · ${u(c, sym)} = ${fmt(V)} ${cube(sym)}`,
        [
          wk("Grundfläche", "Länge mal Breite gibt die Grundfläche.", [`${u(a, sym)} · ${u(b, sym)} = ${u(a * b, sq(sym))}`]),
          wk("Volumen", "Grundfläche mal Höhe.", [`${u(a * b, sq(sym))} · ${u(c, sym)} = ${u(V, cube(sym))}`]),
        ],
      ), hintRetry: `Nimm zuerst Länge mal Breite: ${u(a, sym)} · ${u(b, sym)} = ${u(a * b, sq(sym))}. Danach multiplizierst du mit der Höhe.` }],
    };
  }
  return {
    intro: [keyLike({ t: "solid3d", parts: [box3(a, b, c, { a: u(a, sym), b: u(b, sym), c: u(c, sym) })] }, cuboidFigure(a, b, c, { a: u(a, sym), b: u(b, sym), c: u(c, sym) }))],
    steps: [{ ...step(
      "Berechne das Volumen des Quaders. Die Maße stehen an der Skizze.",
      [text("V = ", gap)],
      `Die Kanten sind ${u(a, sym)}, ${u(b, sym)} und ${u(c, sym)}. Welche zwei ergeben zusammen eine glatte Zahl?`,
      `V = ${times3(a, b, c, sym)} = ${fmt(V)} ${cube(sym)} (${smartWay(a, b, c)})`,
      [
        wk("Geschickt beginnen", "Suche zwei Kanten, deren Produkt eine glatte Zahl ergibt, und rechne sie zuerst.", [smartLines(a, b, c, sym)[0]]),
        wk("Dritte Kante", "Nimm das Ergebnis mal die dritte Kante.", [smartLines(a, b, c, sym)[1], smartLines(a, b, c, sym)[2]]),
      ],
    ), hintRetry: `Beginne mit den beiden Kanten, deren Produkt glatt ist: ${smartLines(a, b, c, sym)[0]}. Nimm das Ergebnis dann mal die dritte Kante.` }],
  };
});

// quader-volumen-einheiten -----------------------------------------------------

/** Kante in der Zieleinheit (ganzzahlig) in einer anderen Einheit anzeigen */
function showEdge(n: number, target: string, other: string): string {
  const f = 10 ** (LEN_SYMS.indexOf(target) - LEN_SYMS.indexOf(other)); // >1: other ist größer
  return u(n / f, other);
}

/** Kante nicht umgerechnet: die Maßzahlen wurden trotz verschiedener Einheiten multipliziert */
const unitsMixed = (value: number, row: number): Mistake => mk(value, "Alle Kanten müssen dieselbe Einheit haben. Rechne zuerst um.", {
  why: "Du hast die Maßzahlen multipliziert, obwohl die Kanten in verschiedenen Einheiten angegeben sind. Das geht nur, wenn alle Kanten dieselbe Einheit haben.",
  rule: "Vor dem Multiplizieren müssen alle Kanten in derselben Einheit stehen.", next: "Wandle die Kante mit der anderen Einheit in die gemeinsame Einheit um und rechne dann.",
  tag: "Einheiten nicht angeglichen", short: "Die Kanten haben verschiedene Einheiten.", code: "k5.einheiten-gemischt", row,
});

const quaderVolumenEinheiten = block("quader-volumen-einheiten", [1, 2, 3], (level, rng) => {
  if (level === 1) {
    const target = pick(rng, ["cm", "dm", "m"]);
    const small = nextSmaller(target);
    const edges = [randInt(rng, 2, 9), randInt(rng, 2, 9), randInt(rng, 2, 6)];
    const odd = randInt(rng, 0, 2);
    const names = ["a", "b", "c"];
    const shown = edges.map((e, i) => (i === odd ? u(e * 10, small) : u(e, target)));
    const [a, b, c] = edges;
    const V = a * b * c;
    const raw = edges.map((e, i) => (i === odd ? e * 10 : e));
    return {
      steps: [{ ...step(
        `Berechne das Volumen in ${cube(target)}.`,
        [
          boxPic(a, b, c, ...names.map((n, i) => `${n} = ${shown[i]}`) as [string, string, string]),
          text(names.map((n, i) => `${n} = ${shown[i]}`).join(", ")),
          text(`Rechne zuerst um: ${names[odd]} = ${shown[odd]} = `, gapU(edges[odd], target, lengthWrong(edges[odd], small, target, 0))),
          text("V = ", gapU(V, cube(target), [unitsMixed(raw[0] * raw[1] * raw[2], 0), ...volumeMistakes(a, b, c, sq(target))])),
        ],
        `Alle Kanten müssen in derselben Einheit sein. 1 ${target} = 10 ${small}.`,
        `${names[odd]} = ${shown[odd]} = ${u(edges[odd], target)}; V = ${times3(a, b, c, target)} = ${fmt(V)} ${cube(target)}`,
        [
          wk("Kante umrechnen", `${names[odd]} steht in ${small}. Wegen 1 ${target} = 10 ${small} teilst du die Maßzahl durch 10.`, [`${shown[odd]} = ${u(edges[odd], target)}`]),
          wk("Volumen", `Jetzt sind alle Kanten in ${target}: Länge mal Breite mal Höhe.`, [`${times3(a, b, c, target)} = ${u(V, cube(target))}`]),
        ],
      ), hintRetry: `Nimm die Kante ${shown[odd]} und teile ihre Maßzahl durch 10. Dann steht sie in ${target}.` }],
    };
  }
  if (level === 2) {
    // drei verschiedene Einheiten: eine größer, eine gleich, eine kleiner als die Zieleinheit
    const target = pick(rng, ["cm", "dm"]);
    const big = LEN_SYMS[LEN_SYMS.indexOf(target) - 1];
    const small = nextSmaller(target);
    const eBig = pick(rng, [10, 20, 30, 40, 50]);
    const eMid = randInt(rng, 3, 25);
    const eSmall = randInt(rng, 2, 9);
    const order = shuffle(rng, [0, 1, 2]);
    const vals = [eBig, eMid, eSmall];
    const showOf = [u(eBig / 10, big), u(eMid, target), u(eSmall * 10, small)];
    const shownNum = [eBig / 10, eMid, eSmall * 10];
    const names = ["a", "b", "c"];
    const V = eBig * eMid * eSmall;
    const edges = order.map((k) => vals[k]);
    const texts = order.map((k) => showOf[k]);
    const nums = order.map((k) => shownNum[k]);
    const tenClash = edges.includes(10) && !nums.includes(10);
    const factorWord = tenClash ? "der Umrechnungszahl" : "10";
    const retryEinheiten = order[0] === 0
      ? `Kante ${names[0]} = ${texts[0]} steht in ${big}. Multipliziere ihre Maßzahl mit ${factorWord}, dann steht sie in ${target}.`
      : order[0] === 1
        ? `Kante ${names[0]} = ${texts[0]} steht schon in ${target}. Wandle dann die anderen beiden Kanten um.`
        : `Kante ${names[0]} = ${texts[0]} steht in ${small}. Teile ihre Maßzahl durch ${factorWord}, dann steht sie in ${target}.`;
    return {
      steps: [{ ...step(
        `Berechne das Volumen in ${cube(target)}.`,
        [
          boxPic(edges[0], edges[1], edges[2], ...names.map((n, i) => `${n} = ${texts[i]}`) as [string, string, string]),
          text(names.map((n, i) => `${n} = ${texts[i]}`).join(", ")),
          text("in " + target + ": ", ...names.flatMap((n, i): Inline[] => [`${i ? ", " : ""}${n} = `, gapU(edges[i], target, nums[i] === edges[i] ? [] : [mk(nums[i], "Die Maßzahl ändert sich beim Umrechnen.", {
            why: `Du hast die Maßzahl übernommen. Die Kante steht aber nicht in ${target}, also ändert sich die Maßzahl beim Umrechnen.`, rule: "Größere Einheit: Maßzahl wird beim Umrechnen größer. Kleinere Einheit: Maßzahl wird kleiner.", next: `Prüfe, ob die Einheit größer oder kleiner als ${target} ist, und wandle die Kante um.`,
            tag: "nicht umgerechnet", short: `Die Kante wurde nicht in ${target} umgerechnet.`, code: "k5.einheiten-nicht-umgerechnet", row: 0,
          })])])),
          text("V = ", gapU(V, cube(target), [
            unitsMixed(nums[0] * nums[1] * nums[2], 0),
            ...volumeMistakes(edges[0], edges[1], edges[2], sq(target)),
          ])),
        ],
        `Rechne zuerst Kante ${names[order.indexOf(0)]} = ${texts[order.indexOf(0)]} in ${target} um. 1 ${big} = 10 ${target}.`,
        `${texts.map((t, i) => `${t} = ${u(edges[i], target)}`).join("; ")}; V = ${times3(edges[0], edges[1], edges[2], target)} = ${fmt(V)} ${cube(target)}`,
        [
          wk("Kanten umrechnen", `Wandle jede Kante in ${target} um: 1 ${big} = 10 ${target} und 10 ${small} = 1 ${target}.`, texts.map((t, i) => `${t} = ${u(edges[i], target)}`)),
          wk("Volumen", `Alle Kanten haben jetzt die Einheit ${target}.`, [`${times3(edges[0], edges[1], edges[2], target)} = ${u(V, cube(target))}`]),
        ],
      ), hintRetry: retryEinheiten }],
    };
  }
  // Stufe 3: mit Kommazahl, z. B. 2,5 cm = 25 mm
  const target = pick(rng, ["mm", "cm", "dm"]);
  const big = LEN_SYMS[LEN_SYMS.indexOf(target) - 1];
  const edges = [pick(rng, [15, 25, 35, 45, 12, 24]), pick(rng, [10, 20, 40, 50]), randInt(rng, 2, 8)];
  const shown = [u(edges[0] / 10, big), u(edges[1] / 10, big), u(edges[2], target)];
  const names = ["a", "b", "c"];
  const order = shuffle(rng, [0, 1, 2]);
  const E = order.map((k) => edges[k]);
  const S = order.map((k) => shown[k]);
  const V = E[0] * E[1] * E[2];
  const firstBigPos = order.indexOf(0); // Kante mit Kommazahl
  return {
    steps: [{ ...step(
      `Berechne das Volumen in ${cube(target)}.`,
      [boxPic(E[0], E[1], E[2], ...names.map((n, i) => `${n} = ${S[i]}`) as [string, string, string]), text(names.map((n, i) => `${n} = ${S[i]}`).join(", ")), text("V = ", gapU(V, cube(target), [
        ...(Number.isInteger(V / 100) ? [mk(V / 100, `Du hast nicht alle Kanten in ${target} umgerechnet.`, {
          why: `Du hast die Kanten in ${big} multipliziert und die dritte Kante in ${target}. Die Einheiten sind gemischt.`, rule: "Vor dem Multiplizieren müssen alle Kanten in derselben Einheit stehen.", next: `Wandle die Kanten mit Komma zuerst in ${target} um. Dann gibt es keine Kommazahl mehr.`,
          tag: "Einheiten nicht angeglichen", short: "Zwei Kanten sind nicht umgerechnet.", code: "k5.einheiten-gemischt", row: 0,
        })] : []),
        ...(Number.isInteger(V / 10) ? [mk(V / 10, `Du hast nicht alle Kanten in ${target} umgerechnet.`, {
          why: `Eine der Kanten hast du noch in ${big} verwendet. Alle drei müssen in ${target} stehen.`, rule: "Vor dem Multiplizieren müssen alle Kanten in derselben Einheit stehen.", next: `Prüfe bei jeder Kante die Einheit und wandle die mit ${big} in ${target} um.`,
          tag: "Einheiten nicht angeglichen", short: "Eine Kante ist nicht umgerechnet.", code: "k5.einheiten-gemischt", row: 0,
        })] : []),
        ...volumeMistakes(E[0], E[1], E[2], sq(target)),
      ]))],
      `Wandle zuerst ${S[firstBigPos]} in ${target} um. Danach gibt es keine Kommazahl mehr.`,
      `${S.map((t, i) => `${t} = ${u(E[i], target)}`).join("; ")}; V = ${times3(E[0], E[1], E[2], target)} = ${fmt(V)} ${cube(target)}`,
      [
        wk("Kanten umrechnen", `Wandle alle Kanten in ${target} um: 1 ${big} = 10 ${target}. So verschwindet das Komma.`, S.map((t, i) => `${t} = ${u(E[i], target)}`)),
        wk("Volumen", `Alle Kanten stehen in ${target}: Länge mal Breite mal Höhe.`, [`${times3(E[0], E[1], E[2], target)} = ${u(V, cube(target))}`]),
      ],
    ), hintRetry: `Wandle zuerst ${S[firstBigPos]} in ${target} um: ${u(E[firstBigPos], target)}. Wandle dann die übrigen Kanten genauso um.` }],
  };
});

// quader-volumen-wuerfel -------------------------------------------------------

const CUBE_OBJECTS: { id: string; label: string; plural: string; say: (a: string) => string; sym: string; range: [number, number] }[] = [
  { id: "holz", label: "Holzwürfel", plural: "Holzwürfel", say: (a) => `Ein Holzwürfel hat die Kantenlänge ${a}.`, sym: "cm", range: [1, 6] },
  { id: "eis", label: "Eiswürfel", plural: "Eiswürfel", say: (a) => `Ein Eiswürfel hat die Kantenlänge ${a}.`, sym: "cm", range: [2, 4] },
  { id: "geschenk", label: "Geschenkschachtel", plural: "Geschenkschachteln", say: (a) => `Eine würfelförmige Geschenkschachtel hat die Kantenlänge ${a}.`, sym: "cm", range: [5, 30] },
  { id: "kuebel", label: "Blumenkübel", plural: "Blumenkübel", say: (a) => `Ein würfelförmiger Blumenkübel hat die Kantenlänge ${a}.`, sym: "dm", range: [3, 6] },
  { id: "hocker", label: "Sitzwürfel", plural: "Sitzwürfel", say: (a) => `Ein Sitzwürfel im Klassenraum hat die Kantenlänge ${a}.`, sym: "dm", range: [3, 5] },
  { id: "tank", label: "Wassertank", plural: "Wassertanks", say: (a) => `Ein würfelförmiger Wassertank hat die Kantenlänge ${a}.`, sym: "m", range: [1, 3] },
  { id: "kunst", label: "Kunstwerk im Park", plural: "Kunstwerke im Park", say: (a) => `Ein Kunstwerk im Park ist ein Würfel mit der Kantenlänge ${a}.`, sym: "m", range: [2, 6] },
  { id: "karton", label: "Versandkarton", plural: "Versandkartons", say: (a) => `Ein würfelförmiger Versandkarton hat die Kantenlänge ${a}.`, sym: "cm", range: [11, 40] },
  { id: "aquarium", label: "Aquarium", plural: "Aquarien", say: (a) => `Ein würfelförmiges Aquarium hat die Kantenlänge ${a}.`, sym: "cm", range: [20, 60] },
  { id: "lautsprecher", label: "Lautsprecherbox", plural: "Lautsprecherboxen", say: (a) => `Eine würfelförmige Lautsprecherbox hat die Kantenlänge ${a}.`, sym: "cm", range: [15, 30] },
  { id: "holzkiste", label: "Holzkiste", plural: "Holzkisten", say: (a) => `Eine würfelförmige Holzkiste hat die Kantenlänge ${a}.`, sym: "dm", range: [3, 9] },
  { id: "wuerfelhaus", label: "Würfelhaus", plural: "Ferienhäuser", say: (a) => `Ein würfelförmiges Ferienhaus hat die Kantenlänge ${a}.`, sym: "m", range: [6, 12] },
  { id: "perle", label: "Holzperle", plural: "Holzperlen", say: (a) => `Eine würfelförmige Holzperle hat die Kantenlänge ${a}.`, sym: "mm", range: [4, 9] },
  { id: "kiste", label: "Spielzeugkiste", plural: "Spielzeugkisten", say: (a) => `Eine würfelförmige Spielzeugkiste hat die Kantenlänge ${a}.`, sym: "cm", range: [30, 50] },
];

/** Würfel für Stufe 2: Kante 10, 20, … oder in mm */
const CUBE_TENS: { id: string; t: string; values: number[]; sym: string }[] = [
  { id: "geschenk", t: "würfelförmige Geschenkschachtel", values: [10, 20, 30], sym: "cm" },
  { id: "kiste", t: "würfelförmige Spielzeugkiste", values: [30, 40, 50], sym: "cm" },
  { id: "eis", t: "großer Eiswürfel", values: [20, 30], sym: "mm" },
  { id: "holz", t: "Holzwürfel", values: [20, 30, 40, 50], sym: "mm" },
  { id: "haus", t: "würfelförmiges Kunsthaus", values: [10], sym: "m" },
  { id: "tank", t: "würfelförmiger Wassertank", values: [10], sym: "dm" },
  { id: "hocker", t: "Sitzwürfel", values: [40, 50], sym: "cm" },
  { id: "kuebel", t: "würfelförmiger Blumenkübel", values: [30, 40, 50], sym: "cm" },
];

/** Stufe 3 ohne Hilfsmittel: nur kopfrechenfreundliche Kanten (Kuben bis 27 000) */
const CUBE_FRIENDLY = [8, 10, 12, 15, 20, 25, 30];

const quaderVolumenWuerfel = block("quader-volumen-wuerfel", [1, 2, 3], (level, rng) => {
  if (level < 3) {
    // zwei Würfel je Aufgabe, nie mit gleicher Kante und Einheit
    let items: { id: string; label: string; a: number; sym: string }[] = [];
    for (let attempt = 0; attempt < 50; attempt++) {
      items = level === 1
        ? sample(rng, CUBE_OBJECTS.filter((o) => o.range[0] <= 5), 2).map((o) => ({ id: o.id, label: o.label, a: randInt(rng, Math.max(2, o.range[0]), Math.min(5, o.range[1])), sym: o.sym }))
        : sample(rng, CUBE_TENS, 2).map((o) => ({ id: o.id, label: o.t.charAt(0).toUpperCase() + o.t.slice(1), a: pick(rng, o.values), sym: o.sym }));
      if (!(items[0].a === items[1].a && items[0].sym === items[1].sym)) break;
    }
    const cubeRetry = (() => {
      const answers = [items[0].a ** 3, items[1].a ** 3];
      const idx = [0, 1].find((i) => !answers.includes(items[i].a ** 2));
      if (idx === undefined) return `Beim ersten Würfel: ${items[0].a} · ${items[0].a}. Danach fehlt noch eine Kante.`;
      const it = items[idx];
      return `Beim ${idx === 0 ? "ersten" : "zweiten"} Würfel: ${it.a} · ${it.a} = ${it.a ** 2}. Welche Kante fehlt noch?`;
    })();
    return {
      context: ctx("wuerfel", items[0].id),
      steps: [{ ...step(
        "Berechne das Volumen der Würfel.",
        items.map((it) => text(`${it.label}, a = ${u(it.a, it.sym)}: V = `, gapU(it.a ** 3, cube(it.sym), cubeVolMistakes(it.a)))),
        `Der erste Würfel hat die Kantenlänge ${u(items[0].a, items[0].sym)}. Welche drei gleichen Zahlen multiplizierst du?`,
        items.map((it) => `${it.a} · ${it.a} · ${it.a} = ${fmt(it.a ** 3)}, also ${u(it.a ** 3, cube(it.sym))}`).join(" | "),
        [
          wk("Formel", "Beim Würfel sind Länge, Breite und Höhe gleich lang. Volumen = Kante · Kante · Kante.", ["V = a · a · a"]),
          wk("Rechnen", level === 1 ? "Rechne erst a · a, dann das Ergebnis noch einmal mal a." : "Rechne zuerst ohne die Nullen und hänge sie dann an: Jede Kante bringt ihre Nullen mit.", items.map((it) => `${u(it.a, it.sym)} · ${u(it.a, it.sym)} · ${u(it.a, it.sym)} = ${u(it.a ** 3, cube(it.sym))}`)),
        ],
      ), hintRetry: cubeRetry }],
    };
  }
  const o3 = pick(rng, CUBE_OBJECTS.filter((o) => o.range[1] >= 6));
  const nice = CUBE_FRIENDLY.filter((v) => v >= Math.max(6, o3.range[0]) && v <= o3.range[1]);
  const a = nice.length ? pick(rng, nice) : Math.min(o3.range[1], 6);
  const V = a ** 3;
  const sym = o3.sym;
  const formulas = ["V = a · a · a", "V = 3 · a", "V = a · a", "V = 6 · a · a", "V = a + a + a", "V = 12 · a"];
  const rule = "Beim Würfel sind Länge, Breite und Höhe alle gleich lang (a). Volumen = a · a · a.";
  const wrongCards: Record<string, Spec> = {
    "V = 3 · a": { message: "3 · a ist keine Formel für das Volumen.", why: "Hier wird die Kante nur mit 3 malgenommen. Beim Würfel muss die Kante dreimal als Faktor stehen: für die Länge, die Breite und die Höhe.", rule, next: "Schreibe für Länge, Breite und Höhe jeweils a und verbinde sie mit dem Malzeichen.", tag: "3 · a statt a · a · a", short: "3 · a ist etwas anderes als a · a · a.", code: "k5.w-dreimal", row: 1 },
    "V = a · a": { message: "a · a ist nur eine Fläche.", why: "Kante mal Kante ergibt die Fläche einer Seite. Für das Volumen fehlt die dritte Kante.", rule, next: "Ergänze die Höhe als dritten Faktor.", tag: "nur eine Fläche", short: "a · a ist nur eine Seitenfläche.", code: "k5.w-flaeche", row: 1 },
    "V = 6 · a · a": { message: "6 · a · a ist der Oberflächeninhalt.", why: "Die sechs Flächen des Würfels zusammenzuzählen ergibt seine Außenhaut. Das Volumen zählt die Würfel im Inneren.", rule, next: "Lass die sechs Seiten weg und nimm die Kante dreimal als Faktor.", tag: "Oberfläche statt Volumen", short: "6 · a · a ist die Oberfläche.", code: "k5.w-oberflaeche", row: 1 },
    "V = a + a + a": { message: "Addieren ergibt keine Formel für das Volumen.", why: "Wenn man die drei Kanten zusammenzählt, entsteht wieder nur eine Länge. Beim Volumen werden die Kanten multipliziert.", rule, next: "Ersetze die Pluszeichen durch Malzeichen.", tag: "addiert statt multipliziert", short: "Kanten werden multipliziert, nicht addiert.", code: "k5.vol-add", row: 1 },
    "V = 12 · a": { message: "12 · a ist die Summe aller Kanten.", why: "Ein Würfel hat zwölf gleich lange Kanten. Ihre Gesamtlänge sagt nichts über den Raum im Würfel.", rule, next: "Schreibe die Kante dreimal als Faktor auf.", tag: "Kantenlänge insgesamt", short: "12 · a ist die Kantenlänge insgesamt.", code: "k5.w-kantensumme", row: 1 },
  };
  return {
    context: ctx("wuerfel", o3.id),
    steps: [
      step(
        "Mit welcher Formel berechnet man das Volumen eines Würfels mit der Kantenlänge a?",
        [withCards(choice(rng, [formulas[0]], formulas.slice(1)), (option) => wrongCards[option] ?? null)],
        `Länge, Breite und Höhe sind gleich. Welche Formel hat drei gleiche Faktoren?`,
        "V = Länge · Breite · Höhe = a · a · a",
        [
          wk("Quader", "Für jeden Quader gilt: Volumen = Länge · Breite · Höhe.", ["V = Länge · Breite · Höhe"]),
          wk("Würfel", "Beim Würfel sind alle drei Kanten gleich lang, nämlich a.", ["V = a · a · a"]),
        ],
      ),
      { ...step(
        o3.say(u(a, sym)) + " Berechne das Volumen.",
        [text("V = ", gapU(V, cube(sym), cubeVolMistakes(a)))],
        `Der Würfel hat die Kantenlänge ${u(a, sym)}. Wie groß ist eine Seitenfläche?`,
        `V = ${a} · ${a} · ${a} ${cube(sym)} = ${fmt(V)} ${cube(sym)}`,
        [
          wk("Erste zwei Kanten", "Rechne zuerst a · a.", [`${u(a, sym)} · ${u(a, sym)} = ${u(a * a, sq(sym))}`]),
          wk("Dritte Kante", "Nimm das Ergebnis noch einmal mal a.", [`${u(a * a, sq(sym))} · ${u(a, sym)} = ${u(V, cube(sym))}`, `V = ${u(V, cube(sym))}`]),
        ],
      ), hintRetry: `Rechne zuerst ${a} · ${a} = ${a * a}. Das Ergebnis nimmst du noch einmal mal ${a}.` },
    ],
  };
});

// quader-volumen-kante ---------------------------------------------------------

const quaderVolumenKante = block("quader-volumen-kante", [1, 2, 3], (level, rng) => {
  const oneEdge = (value: number, row: number): Mistake => mk(value, "Teile durch das Produkt der beiden anderen Kanten.", {
    why: "Du hast das Volumen nur durch eine der beiden anderen Kanten geteilt. Im Volumen stecken aber alle drei Kanten.",
    rule: "Volumen = Länge · Breite · Höhe. Fehlt eine Kante, teilst du das Volumen durch das Produkt der beiden anderen.", next: "Rechne zuerst das Produkt der beiden bekannten Kanten und teile dann das Volumen durch dieses Produkt.",
    tag: "nur durch eine Kante geteilt", short: "Es muss durch beide bekannten Kanten geteilt werden.", code: "k5.kante-einmal", row,
  });
  if (level === 1) {
    const sym = pick(rng, ["cm", "dm", "m", "mm"]);
    const a = randInt(rng, 2, 10), b = randInt(rng, 2, 6), c = randInt(rng, 2, 9);
    const V = a * b * c;
    return {
      intro: [cuboidFigure(a, b, c, { a: u(a, sym), b: u(b, sym), c: "c = ?" }), text(`Das Volumen des Quaders ist V = ${u(V, cube(sym))}.`)],
      steps: [{ ...step(
        "Bestimme die Kantenlänge c.",
        [
          text(`Grundfläche: ${u(a, sym)} · ${u(b, sym)} = `, gapU(a * b, sq(sym), [mk(a + b, "Multipliziere Länge und Breite.", {
            why: "Du hast Länge und Breite addiert. Die Grundfläche ist aber ein Rechteck: Länge mal Breite.", rule: "Flächeninhalt eines Rechtecks = Länge · Breite.", next: "Nimm Länge mal Breite.",
            tag: "addiert statt multipliziert", short: "Länge und Breite werden multipliziert.", code: "k5.vol-add", row: 0,
          })])),
          text(`c = ${u(V, cube(sym))} : `, gapU(a * b, sq(sym)), " = ", gapU(c, sym, [
            oneEdge(V / a, 1),
            mk(V - a * b, "Nicht subtrahieren, sondern dividieren.", {
              why: "Du hast Grundfläche und Volumen voneinander abgezogen. Die Höhe ist aber die Zahl, mit der man die Grundfläche malnehmen muss, um das Volumen zu erhalten.", rule: "Volumen = Grundfläche · Höhe, also Höhe = Volumen : Grundfläche.", next: "Teile das Volumen durch die Grundfläche aus der ersten Zeile.",
              tag: "subtrahiert statt dividiert", short: "Die Höhe erhält man durch Teilen.", code: "k5.kante-minus", row: 1,
            }),
          ])),
        ],
        `Die Grundfläche ist ${u(a, sym)} · ${u(b, sym)}. Rechne zuerst ihren Flächeninhalt aus.`,
        `${a} · ${b} = ${a * b}; c = ${V} : ${a * b} = ${c}, also c = ${u(c, sym)}`,
        [
          wk("Grundfläche", "Länge mal Breite gibt die Grundfläche.", [`${u(a, sym)} · ${u(b, sym)} = ${u(a * b, sq(sym))}`]),
          wk("Höhe", "Das Volumen ist Grundfläche mal Höhe. Die Höhe ist also das Volumen geteilt durch die Grundfläche.", [`${u(V, cube(sym))} : ${u(a * b, sq(sym))} = ${u(c, sym)}`, `c = ${u(c, sym)}`]),
        ],
      ), hintRetry: `Nimm zuerst ${a} · ${b} als Grundfläche. Teile dann das Volumen ${u(V, cube(sym))} durch dieses Produkt.` }],
    };
  }
  // Tabelle: je Zeile fehlt eine Größe
  const rowsCount = 3;
  const missingCols = shuffle(rng, [0, 1, 2, 3]).slice(0, rowsCount);
  const head: Inline[][] = [["Länge"], ["Breite"], ["Höhe"], ["Volumen"]];
  const rows: Inline[][][] = [];
  const notes: string[] = [];
  let retryKante = "";
  for (const miss of missingCols) {
    if (level === 2) {
      const sym = pick(rng, ["cm", "dm", "m", "mm"]);
      const e = [randInt(rng, 2, 12), randInt(rng, 2, 9), pick(rng, [2, 3, 4, 5, 10])];
      const V = e[0] * e[1] * e[2];
      const cells2: Inline[][] = e.map((x, i) => (i === miss ? [gapU(x, sym, [oneEdge(V / e.filter((_, j) => j !== i)[0], 1)])] : [u(x, sym)]));
      cells2.push(miss === 3 ? [gapU(V, cube(sym), volumeMistakes(e[0], e[1], e[2], sq(sym)))] : [u(V, cube(sym))]);
      rows.push(cells2);
      notes.push(miss === 3 ? `${e.map((x) => u(x, sym)).join(" · ")} = ${u(V, cube(sym))}` : `${u(V, cube(sym))} : (${e.filter((_, j) => j !== miss).map((x) => u(x, sym)).join(" · ")}) = ${u(e[miss], sym)}`);
      if (!retryKante) {
        retryKante = miss === 3
          ? `Multipliziere zuerst die drei Kanten der ersten Zeile: ${e.map((x) => u(x, sym)).join(" · ")}.`
          : `Teile zuerst das Volumen der ersten Zeile durch die beiden bekannten Kanten: ${u(V, cube(sym))} : (${e.filter((_, j) => j !== miss).map((x) => u(x, sym)).join(" · ")}).`;
      }
    } else {
      // gemischte Einheiten: Kanten teils in der nächstgrößeren Einheit, Volumen in der kleinen
      const sym = pick(rng, ["cm", "mm", "dm"]);
      const bigSym = LEN_SYMS[LEN_SYMS.indexOf(sym) - 1];
      const e = [pick(rng, [10, 20, 30, 40, 50, 120]), randInt(rng, 3, 15), pick(rng, [5, 10, 20, 30])];
      const V = e[0] * e[1] * e[2];
      const shownIn = e.map((x) => (x % 10 === 0 && rng() < 0.6 ? bigSym : sym));
      const cellsR: Inline[][] = e.map((x, i) => (i === miss ? [gapU(x, sym, shownIn[i] === bigSym && Number.isInteger(x / 10) ? [mk(x / 10, `Gefragt ist die Länge in ${sym}.`, {
        why: `Diese Zahl passt zu ${bigSym}, gefragt ist die Länge aber in ${sym}. Die Maßzahl in der kleineren Einheit ist größer.`, rule: "Kleinere Einheit: größere Maßzahl.", next: `Wandle das Ergebnis am Ende in ${sym} um.`,
        tag: "falsche Einheit", short: `Gefragt ist ${sym}, nicht ${bigSym}.`, code: "k5.kante-einheit", row: 1,
      })] : [])] : [showEdge(x, sym, shownIn[i])]));
      cellsR.push(miss === 3 ? [gapU(V, cube(sym), [unitsMixed(e.reduce((p, x, i) => p * (shownIn[i] === sym ? x : x / 10), 1), 0)])] : [u(V, cube(sym))]);
      rows.push(cellsR);
      notes.push(`in ${sym}: ${e.map((x, i) => (i === miss ? `${x} (gesucht)` : String(x))).join(", ")}${miss === 3 ? ` → V = ${e.map((x) => u(x, sym)).join(" · ")} = ${u(V, cube(sym))}` : ` → ${u(V, cube(sym))} : (${e.filter((_, j) => j !== miss).map((x) => u(x, sym)).join(" · ")}) = ${u(e[miss], sym)}`}`);
      if (!retryKante) {
        const other = e.findIndex((_, i) => i !== miss && shownIn[i] === bigSym);
        retryKante = other >= 0
          ? `Wandle zuerst die Kante ${showEdge(e[other], sym, bigSym)} der ersten Zeile in ${sym} um. Danach fehlt nur noch eine Größe.`
          : miss === 3
            ? `Die Kanten der ersten Zeile stehen schon in ${sym}. Multipliziere sie: ${e.map((x) => u(x, sym)).join(" · ")}.`
            : `Die bekannten Kanten der ersten Zeile stehen schon in ${sym}. Teile das Volumen ${u(V, cube(sym))} durch das Produkt ${e.filter((_, j) => j !== miss).map((x) => u(x, sym)).join(" · ")}.`;
      }
    }
  }
  return {
    steps: [{ ...step(
      level === 2 ? "Ergänze die fehlenden Größen der Quader." : "Ergänze die fehlenden Größen. Achte auf die Einheiten.",
      [{ t: "table", head, rows }],
      level === 2
        ? `In der ersten Zeile fehlt ${missingCols[0] === 3 ? "das Volumen" : ["die Länge", "die Breite", "die Höhe"][missingCols[0]]}. Welche der 3 Größen kennst du?`
        : `In der ersten Zeile fehlt ${missingCols[0] === 3 ? "das Volumen" : ["die Länge", "die Breite", "die Höhe"][missingCols[0]]}. Prüfe bei den 3 Zeilen zuerst, welche Einheit in die Lücke gehört.`,
      notes.join(" | "),
      [
        wk("Vorgehen", level === 2
          ? "Fehlt das Volumen, multipliziere die drei Kanten. Fehlt eine Kante, teile das Volumen durch das Produkt der beiden anderen Kanten."
          : "Rechne in jeder Zeile alle Angaben in die Einheit der Lücke um. Fehlt das Volumen, multipliziere die Kanten; fehlt eine Kante, teile das Volumen durch das Produkt der beiden anderen."),
        wk("Zeilen", "So kommst du in jeder Zeile zur fehlenden Größe.", notes),
      ],
    ), hintRetry: retryKante }],
  };
});

// quader-volumen-wuerfelkante --------------------------------------------------

const quaderVolumenWuerfelkante = block("quader-volumen-wuerfelkante", [1, 2, 3], (level, rng) => {
  const o = pick(rng, CUBE_OBJECTS);
  const rule = "Gesucht ist die Zahl, die dreimal mit sich selbst malgenommen das Volumen ergibt: a · a · a = V.";
  const edgeMistakes = (V: number, a: number, row: number): Mistake[] => [
    ...(V % 3 === 0 ? [mk(V / 3, "Das Volumen ist nicht 3 · a, sondern a · a · a.", {
      why: "Du hast das Volumen durch 3 geteilt, als wäre es dreimal die Kante. Beim Würfel wird die Kante aber dreimal als Faktor genommen.",
      rule, next: "Suche eine Zahl, die dreimal als Faktor stehen kann, und prüfe mit Malnehmen.",
      tag: "3 · a statt a · a · a", short: "Das Volumen ist a · a · a, nicht 3 · a.", code: "k5.w-dreimal", row,
    })] : []),
    ...(Number.isInteger(Math.sqrt(V)) ? [mk(Math.sqrt(V), `${Math.sqrt(V)} · ${Math.sqrt(V)} = ${V} – das wäre eine Fläche. Gesucht ist a mit a · a · a = ${V}.`, {
      why: "Du hast eine Zahl gesucht, die zweimal mit sich selbst malgenommen das Volumen ergibt. Ein Volumen braucht aber drei Faktoren, nicht zwei.",
      rule, next: "Probiere kleinere Zahlen und nimm sie dreimal mal.",
      tag: "zwei Faktoren statt drei", short: "Es müssen drei gleiche Faktoren sein, nicht zwei.", code: "k5.wuerfelkante-quadrat", row,
    })] : []),
    mk(a * a, "Das ist a · a. Gesucht ist die Kante a selbst.", {
      why: "Kante mal Kante ist die Fläche einer Seite. Gefragt ist aber die Kantenlänge selbst.",
      rule, next: "Gib die Zahl an, die dreimal mit sich selbst malgenommen das Volumen ergibt.",
      tag: "Fläche statt Kante", short: "a · a ist keine Kantenlänge.", code: "k5.wuerfelkante-flaeche", row,
    }),
  ];
  if (level < 3) {
    const VCTX: { id: string; t: string; sym: string; l2: number[] }[] = [
      { id: "holz", t: "Holzwürfel", sym: "cm", l2: [5, 6, 7, 8, 9, 10] }, { id: "eis", t: "Eiswürfel", sym: "cm", l2: [3, 4, 5, 6] }, { id: "kiste", t: "Würfelförmige Kiste", sym: "dm", l2: [5, 6, 7, 8, 9, 10] },
      { id: "tank", t: "Würfelförmiger Wassertank", sym: "m", l2: [2, 3, 4, 5, 6] }, { id: "perle", t: "Würfelförmige Perle", sym: "mm", l2: [5, 6, 7, 8, 9, 10] }, { id: "knete", t: "Würfel aus Knete", sym: "cm", l2: [5, 6, 7, 8, 9, 10] },
      { id: "kuebel", t: "Würfelförmiger Blumenkübel", sym: "dm", l2: [4, 5, 6, 7] }, { id: "kunst", t: "Kunstwerk im Park (Würfel)", sym: "m", l2: [5, 6, 7, 8, 9, 10] },
    ];
    const objs = sample(rng, VCTX, 2);
    const values = level === 1 ? sample(rng, [2, 3, 4], 2) : objs.map((ob) => pick(rng, ob.l2));
    return {
      context: ctx("wuerfelkante", objs[0].id),
      steps: [{ ...step(
        "Wie lang ist eine Kante des Würfels?",
        objs.map((ob, i) => {
          const a = values[i];
          const V = a ** 3;
          return text(`${ob.t}: V = ${u(V, cube(ob.sym))}, also a = `, gapU(a, ob.sym, edgeMistakes(V, a, 1)));
        }),
        `${objs[0].t}: Das Volumen ist ${u(values[0] ** 3, cube(objs[0].sym))}. Probiere eine Kantenlänge a und rechne a · a · a. Passt das Ergebnis zum Volumen?`,
        objs.map((ob, i) => `${u(values[i], ob.sym)} · ${u(values[i], ob.sym)} · ${u(values[i], ob.sym)} = ${u(values[i] ** 3, cube(ob.sym))}, also a = ${u(values[i], ob.sym)}`).join(" | "),
        [
          wk("Ansatz", "Beim Würfel gilt V = a · a · a. Gesucht ist die Zahl, die dreimal mit sich selbst malgenommen das Volumen ergibt.", ["a · a · a = V"]),
          wk("Probieren", "Probiere kleine Zahlen als Kante aus, bis das Produkt genau passt.", objs.map((ob, i) => `${u(values[i], ob.sym)} · ${u(values[i], ob.sym)} · ${u(values[i], ob.sym)} = ${u(values[i] ** 3, cube(ob.sym))}, also a = ${u(values[i], ob.sym)}`)),
        ],
      ), hintRetry: `Probiere ${u(1, objs[0].sym)}: 1 · 1 · 1 = 1 ${cube(objs[0].sym)}. Das ist zu klein für ${u(values[0] ** 3, cube(objs[0].sym))}, also probierst du eine größere Zahl.` }],
    };
  }
  if (rng() < 0.5) {
    // große Würfelzahl: 8000 → 20
    const a = pick(rng, [20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 150, 200, 300]);
    const V = a ** 3;
    const sym = pick(rng, ["cm", "mm", "dm"]);
    const tz = String(a).length - String(a.toString().replace(/0+$/, "")).length;
    const k = a / 10 ** tz;
    return {
      context: ctx("wuerfelkante", o.id),
      intro: [text(`Ein Würfel hat das Volumen ${u(V, cube(sym))}.`)],
      steps: [{ ...step(
        "Wie lang ist eine Kante des Würfels?",
        [text("a = ", gapU(a, sym, edgeMistakes(V, a, 1)))],
        `Das Volumen ${u(V, cube(sym))} endet auf Nullen. Wie viele Endnullen bekommt dann jede Kante?`,
        `${a} · ${a} · ${a} = ${fmt(V)}, also a = ${u(a, sym)}`,
        [
          wk("Nullen verteilen", "Das Volumen hat dreimal so viele Endnullen wie die Kante. Verteile die Nullen gleichmäßig auf die drei Kanten.", [`${fmt(V)}: ${3 * tz} Endnullen, also ${tz} Endnull${tz > 1 ? "en" : ""} je Kante`]),
          wk("Übrige Ziffern", "Die Ziffern vor den Endnullen ergeben eine kleine Würfelzahl.", [`${fmt(V / 10 ** (3 * tz))} = ${k} · ${k} · ${k}`, `a = ${k} · ${fmt(10 ** tz)} ${sym} = ${u(a, sym)}`]),
        ],
      ), hintRetry: `Die Kante hat ein Drittel der Endnullen von ${fmt(V)}. Suche dann die Zahl, die ohne diese Nullen dreimal mit sich selbst malgenommen passt.` }],
    };
  }
  // mit Einheitenwechsel; Gegenstand passt zur Größe
  const T = (t: (v: string) => string, id: string) => ({ t, id });
  const tank = T((v) => `Ein würfelförmiger Wassertank fasst ${v}.`, "tank");
  const aqua = T((v) => `Ein würfelförmiges Aquarium fasst ${v}.`, "aquarium");
  const kiste = T((v) => `Eine würfelförmige Kiste hat das Volumen ${v}.`, "kiste");
  const behaelter = T((v) => `Ein würfelförmiger Behälter fasst ${v}.`, "behaelter");
  const karton = T((v) => `Ein würfelförmiger Karton hat das Volumen ${v}.`, "karton");
  const spiel = T((v) => `Ein Spielwürfel hat das Volumen ${v}.`, "spielwuerfel");
  const eis = T((v) => `Ein Eiswürfel hat das Volumen ${v}.`, "eiswuerfel");
  const cases: { V: string; aTarget: number; sym: string; calc: string[]; objs: { t: (v: string) => string; id: string }[] }[] = [
    { V: "8 dm³", aTarget: 20, sym: "cm", calc: ["2 dm · 2 dm · 2 dm = 8 dm³, also a = 2 dm", "2 dm = 20 cm"], objs: [kiste, behaelter, karton] },
    { V: "27 dm³", aTarget: 30, sym: "cm", calc: ["3 dm · 3 dm · 3 dm = 27 dm³, also a = 3 dm", "3 dm = 30 cm"], objs: [aqua, kiste, behaelter, karton] },
    { V: "64 dm³", aTarget: 40, sym: "cm", calc: ["4 dm · 4 dm · 4 dm = 64 dm³, also a = 4 dm", "4 dm = 40 cm"], objs: [aqua, kiste, behaelter, karton] },
    { V: "125 ℓ", aTarget: 50, sym: "cm", calc: ["125 ℓ = 125 dm³", "5 dm · 5 dm · 5 dm = 125 dm³, also a = 5 dm = 50 cm"], objs: [tank, aqua, behaelter] },
    { V: "1 m³", aTarget: 100, sym: "cm", calc: ["1 m · 1 m · 1 m = 1 m³, also a = 1 m", "1 m = 100 cm"], objs: [tank, kiste, behaelter] },
    { V: "27 000 cm³", aTarget: 3, sym: "dm", calc: ["27 000 cm³ = 27 dm³", "3 dm · 3 dm · 3 dm = 27 dm³, also a = 3 dm"], objs: [aqua, kiste, behaelter, karton] },
    { V: "8000 cm³", aTarget: 2, sym: "dm", calc: ["8000 cm³ = 8 dm³", "2 dm · 2 dm · 2 dm = 8 dm³, also a = 2 dm"], objs: [kiste, behaelter, karton] },
    { V: "8 cm³", aTarget: 20, sym: "mm", calc: ["2 cm · 2 cm · 2 cm = 8 cm³, also a = 2 cm", "2 cm = 20 mm"], objs: [spiel, eis] },
    { V: "1000 ℓ", aTarget: 1, sym: "m", calc: ["1000 ℓ = 1000 dm³ = 1 m³", "1 m · 1 m · 1 m = 1 m³, also a = 1 m"], objs: [tank] },
    { V: "216 dm³", aTarget: 60, sym: "cm", calc: ["6 dm · 6 dm · 6 dm = 216 dm³, also a = 6 dm", "6 dm = 60 cm"], objs: [aqua, kiste, behaelter, karton] },
    { V: "64 000 cm³", aTarget: 4, sym: "dm", calc: ["64 000 cm³ = 64 dm³", "4 dm · 4 dm · 4 dm = 64 dm³, also a = 4 dm"], objs: [aqua, kiste, behaelter, karton] },
    { V: "343 ℓ", aTarget: 70, sym: "cm", calc: ["343 ℓ = 343 dm³", "7 dm · 7 dm · 7 dm = 343 dm³, also a = 7 dm = 70 cm"], objs: [tank, aqua, behaelter] },
    { V: "125 dm³", aTarget: 50, sym: "cm", calc: ["5 dm · 5 dm · 5 dm = 125 dm³, also a = 5 dm", "5 dm = 50 cm"], objs: [kiste, behaelter, karton] },
    { V: "512 dm³", aTarget: 80, sym: "cm", calc: ["8 dm · 8 dm · 8 dm = 512 dm³, also a = 8 dm", "8 dm = 80 cm"], objs: [tank, kiste, behaelter] },
    { V: "27 m³", aTarget: 30, sym: "dm", calc: ["3 m · 3 m · 3 m = 27 m³, also a = 3 m", "3 m = 30 dm"], objs: [tank, behaelter] },
    { V: "1000 cm³", aTarget: 10, sym: "cm", calc: ["10 cm · 10 cm · 10 cm = 1000 cm³, also a = 10 cm"], objs: [kiste, karton, behaelter] },
  ];
  const c = pick(rng, cases);
  const obj = pick(rng, c.objs);
  const bigSym = c.sym === "cm" ? "dm" : c.sym === "mm" ? "cm" : c.sym === "dm" ? "m" : "";
  const smallSym = c.sym === "cm" ? "mm" : c.sym === "dm" ? "cm" : c.sym === "m" ? "dm" : "";
  return {
    context: ctx("wuerfelkante-einheit", obj.id),
    intro: [text(obj.t(c.V))],
    steps: [{ ...step(
      `Wie lang ist eine Kante? Gib sie in ${c.sym} an.`,
      [text("a = ", gapU(c.aTarget, c.sym, [
        ...(c.aTarget % 10 === 0 ? [mk(c.aTarget / 10, `Das ist die Kante in der größeren Einheit. Rechne in ${c.sym} um.`, {
          why: `Diese Zahl passt zu ${bigSym || "einer größeren Einheit"}. Gefragt ist aber die Kante in ${c.sym}, und in der kleineren Einheit ist die Maßzahl größer.`,
          rule: "Größere Einheit: kleinere Maßzahl. Kleinere Einheit: größere Maßzahl.", next: `Wandle die Kante am Ende in ${c.sym} um.`,
          tag: "Einheit nicht umgerechnet", short: `Die Kante steht noch nicht in ${c.sym}.`, code: "k5.wuerfelkante-einheit", row: c.calc.length - 1,
        })] : []),
        mk(c.aTarget * 10, `Rechne noch einmal in ${c.sym} um.`, {
          why: `Diese Zahl passt zu ${smallSym || "einer kleineren Einheit"}, nicht zu ${c.sym}. Beim Umrechnen ist eine Stufe zu viel dabei.`,
          rule: "Längeneinheiten: Zehnerschritte.", next: `Prüfe, wie viele ${c.sym} in der bestimmten Kante stecken.`,
          tag: "Stufe zu viel", short: `Die Umrechnung in ${c.sym} hat eine Stufe zu viel.`, code: "k5.wuerfelkante-einheit", row: c.calc.length - 1,
        }),
      ]))],
      `Das Volumen ist ${c.V}. Bestimme zuerst die Kante in der Einheit, die zum Volumen passt.`,
      c.calc.join("; "),
      c.calc.length >= 2
        ? [wk("Volumen und Kante", "Bestimme die Kante zuerst in der Einheit, die zum Volumen passt (dm³ → dm, cm³ → cm). Liter und dm³ sind gleich groß.", [c.calc[0]]), wk("Kante in der gefragten Einheit", `Gib die Kante in ${c.sym} an.`, c.calc.slice(1))]
        : [wk("Kante bestimmen", "Suche die Zahl, die dreimal mit sich selbst malgenommen das Volumen ergibt.", [c.calc[0]]), wk("Ergebnis", `Die Kante ist schon in ${c.sym}.`, [`a = ${u(c.aTarget, c.sym)}`])],
    ), ...(c.calc.length >= 2 ? { hintRetry: `Rechne in der Einheit des Volumens: ${c.calc[0]}. Dann umrechnen.` } : {}) }],
  };
});

// quader-volumen-zerlegungen ---------------------------------------------------

/** alle ungeordneten Tripel (x ≤ y ≤ z) mit x·y·z = V */
function triples(V: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let x = 1; x * x * x <= V; x++) {
    if (V % x) continue;
    for (let y = x; x * y * y <= V; y++) {
      if ((V / x) % y) continue;
      out.push([x, y, V / x / y]);
    }
  }
  return out;
}

const BUILD_CTX = [
  { id: "spiel", t: (V: number, n: string) => `${n} hat ${V} kleine Spielwürfel mit 1 cm Kantenlänge und legt sie lückenlos zu einem Quader zusammen.` },
  { id: "holz", t: (V: number, n: string) => `${n} baut aus ${V} Holzwürfeln (je 1 cm³) einen lückenlosen Quader.` },
  { id: "karton", t: (V: number, n: string) => `${n} sucht einen Karton, in den genau ${V} Würfel mit 1 cm Kantenlänge ohne Lücken passen.` },
  { id: "steck", t: (V: number, n: string) => `${n} steckt ${V} Steckwürfel mit 1 cm Kantenlänge zu einem Quader zusammen.` },
  { id: "kiste", t: (V: number, n: string) => `In die quaderförmige Kiste von ${n} sollen genau ${V} Würfelbausteine (1 dm³) ohne Lücken passen.` },
  { id: "magnet", t: (V: number, n: string) => `${n} setzt ${V} Magnetwürfel mit 1 cm Kantenlänge zu einem lückenlosen Quader zusammen.` },
];

/** Stufe 1: eine Reihe aus a Würfeln zeigt nur die vorgegebene Länge (Breite und Höhe sind gesucht) */
const rowPic = (a: number, unit: string): Content => solid(
  [{ shape: "cubes", cells: Array.from({ length: a }, (_, x): [number, number, number] => [x, 0, 0]) }],
  { dims: [{ from: [-a / 2, -1.1, 0], to: [a / 2, -1.1, 0], text: u(a, unit) }] },
);
/** Stufe 3: EIN Beispielbau (der „würfelähnlichste“ Quader) – nicht alle Quader, die gezählt werden sollen */
const examplePic = (all: [number, number, number][]): Content => {
  const [x, y, z] = [...all].sort((p, q) => (p[2] - p[0]) - (q[2] - q[0]))[0];
  return solid([{ shape: "cubes", cells: boxCells(z, y, x), name: "ein Beispiel" }]);
};

const quaderVolumenZerlegungen = block("quader-volumen-zerlegungen", [1, 2, 3], (level, rng) => {
  const name = pick(rng, NAMES);
  const c = pick(rng, BUILD_CTX);
  const unit = c.id === "kiste" ? "dm" : "cm";
  const missingCard = (row: number): Spec => ({
    message: "Hast du alle passenden Maße gefunden?",
    why: "Es kann mehrere passende Möglichkeiten geben. Prüfe jede Karte einzeln, ob das Produkt genau das Volumen ergibt.",
    rule: "Das Produkt der drei Kanten muss genau das Volumen ergeben.", next: "Gehe die Karten der Reihe nach durch und rechne bei jeder nach.",
    tag: "passende Maße übersehen", short: "Eine passende Möglichkeit wurde nicht gewählt.", code: "k5.zerlegen-uebersehen", row,
  });
  if (level === 1) {
    const V = pick(rng, [24, 30, 36, 40, 48, 60, 72]);
    const a = pick(rng, [2, 3, 4, 5, 6].filter((x) => V % x === 0 && triples(V / x).length));
    const rest = V / a;
    const pairs: [number, number][] = [];
    for (let x = 1; x * x <= rest; x++) if (rest % x === 0) pairs.push([x, rest / x]);
    const correct = sample(rng, pairs, Math.min(pairs.length, randInt(rng, 2, 3)));
    const wrongPool: [number, number][] = [];
    for (const [x, y] of pairs) {
      wrongPool.push([x + 1, y], [x, y + 1], [x, Math.max(1, y - 1)]);
    }
    // Summe statt Produkt: x + y = rest
    for (let x = 2; x < rest - 1 && wrongPool.length < 20; x += 2) wrongPool.push([x, rest - x]);
    const fmtPair = ([x, y]: [number, number]) => `b = ${u(x, unit)}, c = ${u(y, unit)}`;
    const wrongPairs = wrongPool.filter(([x, y]) => x * y !== rest && x > 0 && y > 0);
    const byText = new Map(wrongPairs.map((p) => [fmtPair(p), p]));
    const wrong = shuffle(rng, wrongPairs.map(fmtPair)).filter((w, i, arr) => arr.indexOf(w) === i).slice(0, 5 - correct.length);
    const node = choice(rng, correct.map(fmtPair), wrong);
    return {
      context: ctx("zerlegen", c.id),
      intro: [text(c.t(V, name)), rowPic(a, unit)],
      steps: [step(
        `Der Quader soll ${u(a, unit)} lang werden. Welche Maße können Breite b und Höhe c haben? Wähle alle passenden aus.`,
        [withCards(node, (option, ok) => {
          if (ok) return missingCard(1);
          const [x, y] = byText.get(option)!;
          return x + y === rest
            ? { message: "Die beiden Kanten b und c werden multipliziert, nicht addiert.", why: `Die Summe ${x} + ${y} ergibt zwar ${rest}, aber b und c werden multipliziert: ${a} · ${x} · ${y} = ${a * x * y}. Das Volumen soll aber ${V} sein.`, rule: `Länge · b · c muss genau ${V} ergeben.`, next: "Prüfe bei jeder Karte, ob b · c die richtige Zahl ergibt.", tag: "addiert statt multipliziert", short: `${x} + ${y} ist nicht ${x} · ${y}.`, code: "k5.zerlegen-summe", row: 1 }
            : { message: `Rechne nach: ${a} · ${x} · ${y} ergibt nicht ${V}.`, why: `${a} · ${x} · ${y} = ${a * x * y}, das Volumen soll aber ${V} sein.`, rule: `Länge · b · c muss genau ${V} ergeben.`, next: `Berechne erst b · c und vergleiche mit ${V} : ${a}.`, tag: "Volumen stimmt nicht", short: `${a} · ${x} · ${y} ergibt ${a * x * y}.`, code: "k5.zerlegen-produkt", row: 1 };
        })],
        `Es muss gelten: ${a} · b · c = ${V}. Also b · c = ${V} : ${a}.`,
        `b · c = ${V} : ${a} = ${rest}. Passend: ${correct.map(([x, y]) => `${x} · ${y}`).join(", ")}`,
        [
          wk("b · c bestimmen", `Die Länge ist ${u(a, unit)}. Das Volumen ist Länge · b · c, also muss b · c gleich Volumen : Länge sein.`, [`${u(V, cube(unit))} : ${u(a, unit)} = ${u(rest, sq(unit))}`]),
          wk("Passende Paare", `Suche Paare, deren Produkt ${rest} ergibt.`, correct.map(([x, y]) => `${u(x, unit)} · ${u(y, unit)} = ${u(rest, sq(unit))}`)),
        ],
      )],
    };
  }
  const V = level === 2 ? pick(rng, [24, 30, 36, 40, 48, 60, 64, 72, 90, 100]) : pick(rng, [12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48]);
  const all = triples(V);
  if (level === 2) {
    const correct = sample(rng, all, Math.min(all.length, randInt(rng, 2, 3)));
    const fmtT = (t: number[]) => t.map((x) => u(x, unit)).join(" × ");
    const wrong: string[] = [];
    const wrongOf = new Map<string, number[]>();
    let guard = 0;
    while (wrong.length < 6 - correct.length && guard++ < 200) {
      const [x, y, z] = pick(rng, all);
      const t = shuffle(rng, [x, y, z + pick(rng, [-1, 1, 2])]).filter((v) => v > 0);
      if (t.length === 3 && t[0] * t[1] * t[2] !== V && !wrong.includes(fmtT(t))) { wrong.push(fmtT(t)); wrongOf.set(fmtT(t), t); }
    }
    const node = choice(rng, correct.map((t) => fmtT(shuffle(rng, t))), wrong);
    return {
      context: ctx("zerlegen", c.id),
      intro: [text(c.t(V, name)), solid([cube3(1, `1 ${unit}`, { name: "ein Würfel" })])],
      steps: [step(
        "Welche Maße kann der Quader haben? Wähle alle passenden aus.",
        [withCards(node, (option, ok) => {
          if (ok) return missingCard(1);
          const t = wrongOf.get(option)!;
          const P = t[0] * t[1] * t[2];
          return { message: `Rechne nach: ${t.join(" · ")} ergibt nicht ${V}.`, why: `${t.join(" · ")} = ${P}, das Volumen soll aber ${V} sein.`, rule: `Länge · Breite · Höhe muss genau ${V} ergeben.`, next: "Multipliziere die drei Kanten der Karte und vergleiche mit dem Volumen.", tag: "Volumen stimmt nicht", short: `${t.join(" · ")} ergibt ${P}.`, code: "k5.zerlegen-produkt", row: 1 };
        })],
        `Multipliziere die drei Kanten. Es muss genau ${V} herauskommen.`,
        `Passend: ${correct.map((t) => `${t.join(" · ")} = ${V}`).join("; ")}`,
        [
          wk("Kanten multiplizieren", `Bei jeder Karte multiplizierst du die drei Kanten. Es müssen genau ${V} Würfel herauskommen.`),
          wk("Passende Maße", "Diese Karten ergeben das richtige Volumen.", correct.map((t) => `${t.map((x) => u(x, unit)).join(" · ")} = ${u(V, cube(unit))}`)),
        ],
      )],
    };
  }
  return {
    context: ctx("zerlegen", c.id),
    intro: [text(c.t(V, name)), examplePic(all)],
    steps: [step(
      "Wie viele verschiedene Quader sind möglich? Quader, die nur gedreht sind, zählen nicht doppelt.",
      [text(gapU(all.length, "Quader", [
        mk(all.length - 1, "Hast du auch an ganz flache oder lange Quader gedacht, z. B. 1 · 1 · " + V + "?", {
          why: "Du hast einen Quader übersehen. Sehr flache oder sehr lange Quader mit kleinen Kanten gehören auch dazu.", rule: "Kleinste Kante 1, dann 2, dann 3 … Die Kanten sortierst du immer der Größe nach.", next: "Gehe systematisch vor: Suche für jede mögliche kleinste Kante alle passenden Paare.",
          tag: "Quader vergessen", short: "Ein Quader fehlt.", code: "k5.zerlegen-vergessen", row: 0,
        }),
        mk(all.length + 1, "Zählst du einen Quader doppelt? Gedrehte Quader zählen nur einmal.", {
          why: "Du hast einen Quader doppelt gezählt: zum Beispiel 2 · 3 · 4 und 4 · 3 · 2 sind derselbe Quader, nur gedreht.", rule: "Ein gedrehter Quader ist derselbe Quader.", next: "Schreibe die Kanten immer der Größe nach auf. Dann erkennst du doppelte Quader sofort.",
          tag: "Quader doppelt gezählt", short: "Ein gedrehter Quader wurde doppelt gezählt.", code: "k5.zerlegen-doppelt", row: 1,
        }),
      ]))],
      `${name} sortiert die Kanten der Größe nach. Beginne mit der kleinsten Kante 1 und prüfe alle Paare mit dem Produkt ${V}.`,
      all.map((t) => t.join(" · ")).join(", ") + ` – das sind ${all.length} Quader.`,
      [
        wk("Systematisch suchen", `Die Kanten sortierst du der Größe nach. Suche für die kleinste Kante 1, dann 2, dann 3 … alle Möglichkeiten mit dem Produkt ${V}.`, all.map((t) => `${t.map((x) => u(x, unit)).join(" · ")} = ${u(V, cube(unit))}`)),
        wk("Zählen", "Jede Zeile ist ein anderer Quader. Gedrehte Quader stehen nur einmal da.", [`${all.length} Quader`]),
      ],
    )],
  };
});

// quader-volumen-fehler --------------------------------------------------------

interface CalcCase { line: string; ok: boolean; reason: number; correct: string; answer: number; unit: string; shown: number }
const V_REASONS = [
  "Die Einheiten wurden nicht angeglichen.",
  "Die Kanten wurden addiert statt multipliziert.",
  "Eine Kante wurde vergessen.",
  "Die Einheit im Ergebnis ist falsch (Fläche statt Volumen).",
];

function volumeCalc(rng: Rng, forceWrong: boolean | null, name: string, maxReason = 3): CalcCase {
  const ok = forceWrong === null ? rng() < 0.5 : !forceWrong;
  const reason = ok ? -1 : randInt(rng, 0, maxReason);
  if (reason === 0) {
    // eine Kante in der größeren Einheit, nicht umgerechnet
    const target = pick(rng, ["cm", "dm", "mm"]);
    const big = LEN_SYMS[LEN_SYMS.indexOf(target) - 1];
    const eB = randInt(rng, 1, 5), eM = randInt(rng, 3, 15), eS = randInt(rng, 2, 9);
    const shownVal = eB * eM * eS;
    const correctV = eB * 10 * eM * eS;
    return {
      line: `${name}: V = ${u(eB, big)} · ${u(eM, target)} · ${u(eS, target)} = ${fmt(shownVal)} ${cube(target)}`,
      ok: false, reason, correct: `${u(eB * 10, target)} · ${u(eM, target)} · ${u(eS, target)} = ${fmt(correctV)} ${cube(target)}`,
      answer: correctV, unit: cube(target), shown: shownVal,
    };
  }
  const sym = pick(rng, ["cm", "dm", "m", "mm"]);
  const a = randInt(rng, 2, 12), b = randInt(rng, 2, 9), c = randInt(rng, 2, 8);
  const V = a * b * c;
  const correct = `${times3(a, b, c, sym)} = ${fmt(V)} ${cube(sym)}`;
  if (ok) return { line: `${name}: V = ${correct}`, ok: true, reason: -1, correct, answer: V, unit: cube(sym), shown: V };
  if (reason === 1) return { line: `${name}: V = ${u(a, sym)} + ${u(b, sym)} + ${u(c, sym)} = ${u(a + b + c, cube(sym))}`, ok: false, reason, correct, answer: V, unit: cube(sym), shown: a + b + c };
  if (reason === 2) return { line: `${name}: V = ${u(a, sym)} · ${u(b, sym)} = ${u(a * b, cube(sym))}  (Höhe ${u(c, sym)})`, ok: false, reason, correct, answer: V, unit: cube(sym), shown: a * b };
  return { line: `${name}: V = ${times3(a, b, c, sym)} = ${fmt(V)} ${sq(sym)}`, ok: false, reason, correct, answer: V, unit: cube(sym), shown: V };
}

const quaderVolumenFehler = block("quader-volumen-fehler", [1, 2, 3], (level, rng) => {
  const name = pick(rng, NAMES);
  const rule = "Prüfe beim Volumen: alle Kanten in derselben Einheit, malnehmen, alle drei Kanten, Ergebnis in ³.";
  if (level === 1) {
    const cs = volumeCalc(rng, null, name);
    const verdict = selWith(RICHTIG_FALSCH, cs.ok ? 0 : 1, (_o, i) => i === 0
      ? { message: "Prüfe die Rechnung noch einmal genau.", why: "Du hast die Rechnung für richtig gehalten. Prüfe Schritt für Schritt: Einheiten, Rechenzeichen, alle drei Kanten und die Einheit im Ergebnis.", rule, next: "Gehe die vier Fragen der Reihe nach durch und rechne die Aufgabe selbst nach.", tag: "Fehler übersehen", short: "Einheiten, Rechenzeichen, Kanten und Ergebniseinheit prüfen.", code: "k5.fehler-uebersehen", row: 0 }
      : { message: "Rechne die Aufgabe selbst nach.", why: "Du hast die Rechnung für falsch gehalten. Rechne selbst nach und vergleiche Schritt für Schritt.", rule, next: "Rechne die Aufgabe selbst durch und vergleiche mit jeder Zeile.", tag: "richtige Rechnung angezweifelt", short: "Nachrechnen zeigt, dass hier alles stimmt.", code: "k5.fehler-angezweifelt", row: 0 });
    return {
      steps: [step(
        "Stimmt die Rechnung?",
        [text(cs.line), text("Die Rechnung ist ", verdict, ".")],
        `Geh die Rechnung von ${name} Schritt für Schritt durch: Einheiten, Rechenzeichen, alle 3 Kanten, Einheit im Ergebnis.`,
        cs.ok ? "Die Rechnung ist richtig." : `Falsch: ${V_REASONS[cs.reason]} Richtig: ${cs.correct}`,
        [
          wk("Prüffragen", "Gleiche Einheit bei allen Kanten? Wird multipliziert? Kommen alle drei Kanten vor? Steht ³ im Ergebnis?", [`richtig gerechnet: ${cs.correct}`]),
          wk("Urteil", cs.ok ? "Die Zeile besteht alle vier Prüffragen." : V_REASONS[cs.reason], [cs.ok ? "richtig" : `falsch, richtig ist: ${cs.correct}`]),
        ],
      )],
    };
  }
  const cs = volumeCalc(rng, true, name, level === 3 ? 2 : 3);
  const statements = [
    "Alle Kanten haben hier dieselbe Einheit, daran liegt es nicht.",
    "Zwischen den Kanten stehen Malzeichen, es wird nicht addiert.",
    "Alle drei Kanten kommen in der Rechnung vor.",
    "Das Ergebnis hat die Einheit für Volumen (³).",
  ];
  const node = withCards(choice(rng, [V_REASONS[cs.reason]], V_REASONS.filter((_r, i) => i !== cs.reason)), (option) => {
    const i = V_REASONS.indexOf(option);
    return { message: "Prüfe die Rechnung noch einmal an dieser Stelle.", why: statements[i], rule, next: "Gehe die vier möglichen Fehler der Reihe nach durch und suche die Stelle, die nicht stimmt.", tag: "Fehlerart nicht erkannt", short: "Dieser Fehler liegt hier nicht vor.", code: "k5.fehler-art", row: 0 };
  });
  const reasonStep = step(
    `${name} hat einen Fehler gemacht. Welchen?`,
    [text(cs.line), node],
    `Geh die Zeile von ${name} durch: Einheiten, Rechenzeichen, alle 3 Kanten, Einheit im Ergebnis.`,
    `${V_REASONS[cs.reason]} Richtig: ${cs.correct}`,
    [
      wk("Rechnung durchgehen", "Prüfe der Reihe nach: Einheiten, Rechenzeichen, alle drei Kanten, Einheit im Ergebnis.", [cs.line.replace(`${name}: `, "") + (cs.ok ? "" : " – falsch")]),
      wk("Fehler benennen", V_REASONS[cs.reason], [`richtig: ${cs.correct}`]),
    ],
  );
  if (level === 2) return { steps: [reasonStep] };
  const sameError = [
    "Das ist das Ergebnis mit der Kante in der falschen Einheit. Rechne alle Kanten erst in dieselbe Einheit um.",
    "Das ist das Ergebnis mit dem Pluszeichen. Rechne mit dem Malzeichen.",
    "Das ist das Ergebnis ohne die dritte Kante. Nimm alle drei Kanten mal.",
    "",
  ][cs.reason];
  return {
    steps: [
      reasonStep,
      { ...step(
        "Berechne das Volumen richtig.",
        [text("V = ", gapU(cs.answer, cs.unit, cs.shown !== cs.answer ? [mk(cs.shown, `Das ist das falsche Ergebnis von ${name}.`, {
          why: sameError, rule, next: "Rechne die Aufgabe neu und vermeide den Fehler aus der ersten Aufgabe.", tag: "Fehler übernommen", short: `Das ist das falsche Ergebnis von ${name}.`, code: "k5.fehler-uebernommen", row: 1,
        })] : []))],
        cs.reason === 0 ? `${name} hat 3 Kanten. Rechne sie zuerst in dieselbe Einheit um.` : `Multipliziere die 3 Kanten von ${name}.`,
        cs.correct,
        [
          wk("Ansatz", cs.reason === 0 ? "Wandle zuerst alle Kanten in dieselbe Einheit um. Dann gilt: Volumen = Länge · Breite · Höhe." : "Volumen = Länge · Breite · Höhe, alle drei Kanten werden multipliziert."),
          wk("Rechnen", "Multipliziere die Kanten und schreibe ³ an die Einheit.", [cs.correct]),
        ],
      ), hintRetry: `Beginne mit den ersten beiden Kanten: ${cs.correct.split(" · ")[0]} · ${cs.correct.split(" · ")[1]}. Nimm dann die dritte Kante dazu.` },
    ],
  };
});

// quader-volumen-sachaufgaben --------------------------------------------------

interface Sach { id: string; intro: string; steps: { q: string; answer: number; unit: string; mistakes?: Mistake[]; hint: string; expl: string; worked: WorkedLine[]; retry?: string }[]; fig?: Content }

/** mit der Menge multipliziert statt geteilt */
const mulInstead = (value: number, what: string, row: number): Mistake => mk(value, `Hier wird geteilt: ${what}`, {
  why: "Du hast malgenommen. Gesucht ist aber, wie oft die kleinere Menge in die größere passt, und das rechnet man mit einer Division.",
  rule: "Wie oft passt A in B? B : A.", next: "Frage dich: Was wird in was hineingefüllt? Teile die größere Menge durch die kleinere.",
  tag: "mal statt geteilt", short: "Hier wird geteilt, nicht malgenommen.", code: "k5.sach-mal", row,
});

/** Quader-Aufgabe mit Maßen und Standard-Rechenweg */
function boxTask(id: string, intro: string, q: string, dims: [number, number, number], sym: string, hint: string, what: string): Sach {
  const [a, b, c] = dims;
  return {
    id, intro,
    steps: [{
      q, answer: a * b * c, unit: cube(sym), mistakes: volumeMistakes(a, b, c, sq(sym)), hint, expl: `${a} · ${b} · ${c} = ${fmt(a * b * c)}, also ${fmt(a * b * c)} ${cube(sym)}`,
      retry: `Rechne zuerst die Grundfläche: ${u(a, sym)} · ${u(b, sym)} = ${u(a * b, sq(sym))}.`,
      worked: [
        wk("Grundfläche", `Länge mal Breite: die Grundfläche ${what}.`, [`${u(a, sym)} · ${u(b, sym)} = ${u(a * b, sq(sym))}`]),
        wk("Volumen", "Grundfläche mal Höhe.", [`${u(a * b, sq(sym))} · ${u(c, sym)} = ${u(a * b * c, cube(sym))}`, `V = ${u(a * b * c, cube(sym))}`]),
      ],
    }],
  };
}

function sachL1(rng: Rng): Sach {
  const cases: (() => Sach)[] = [
    () => { const [a, b, c] = [randInt(rng, 7, 10), randInt(rng, 6, 8), 3]; return boxTask("klassenraum", `Ein Klassenraum ist ${a} m lang, ${b} m breit und ${c} m hoch.`, "Wie viel Luft ist im Klassenraum?", [a, b, c], "m", `Länge ${a} m, Breite ${b} m, Höhe ${c} m. Welche zwei davon bilden die Grundfläche?`, "des Raums"); },
    () => { const [a, b, c] = [pick(rng, [4, 5]), pick(rng, [3, 4]), 3]; return boxTask("kinderzimmer", `Das Kinderzimmer von ${pick(rng, NAMES)} ist ${a} m lang, ${b} m breit und ${c} m hoch.`, "Welches Volumen hat das Zimmer?", [a, b, c], "m", `Länge ${a} m, Breite ${b} m, Höhe ${c} m. Welche zwei davon bilden die Grundfläche?`, "des Zimmers"); },
    () => { const [a, b, c] = [pick(rng, [60, 80, 100]), pick(rng, [30, 40]), pick(rng, [40, 50])]; return boxTask("aquarium", `Ein Aquarium ist innen ${a} cm lang, ${b} cm breit und ${c} cm hoch.`, "Wie groß ist das Volumen des Aquariums?", [a, b, c], "cm", `Länge ${a} cm, Breite ${b} cm, Höhe ${c} cm. Welche zwei davon bilden die Grundfläche?`, "des Aquariums"); },
    () => { const [a, b, c] = [60, pick(rng, [30, 40]), pick(rng, [30, 40])]; return boxTask("umzugskarton", `Ein Umzugskarton ist ${a} cm lang, ${b} cm breit und ${c} cm hoch.`, "Welches Volumen hat der Karton?", [a, b, c], "cm", `Länge ${a} cm, Breite ${b} cm, Höhe ${c} cm. Welche zwei davon bilden die Grundfläche?`, "des Kartons"); },
    () => { const [a, b, c] = [pick(rng, [20, 25, 30]), pick(rng, [10, 20]), pick(rng, [5, 10, 12])]; return boxTask("geschenk", `Ein Geschenkpaket ist ${a} cm lang, ${b} cm breit und ${c} cm hoch.`, "Welches Volumen hat das Paket?", [a, b, c], "cm", `Länge ${a} cm, Breite ${b} cm, Höhe ${c} cm. Welche zwei davon bilden die Grundfläche?`, "des Pakets"); },
    () => { const [a, b, c] = [25, pick(rng, [10, 12, 15]), 2]; return boxTask("schwimmbecken", `Ein Schwimmbecken ist ${a} m lang, ${b} m breit und überall ${c} m tief.`, "Wie viel Wasser passt hinein?", [a, b, c], "m", `Länge ${a} m, Breite ${b} m, Höhe ${c} m. Welche zwei davon bilden die Grundfläche?`, "des Beckens"); },
    () => { const [a, b, c] = [pick(rng, [20, 30]), pick(rng, [15, 20]), 3]; return boxTask("sandkasten", `Ein Sandkasten ist ${a} dm lang, ${b} dm breit. Der Sand soll ${c} dm hoch liegen.`, "Wie viel Sand wird gebraucht?", [a, b, c], "dm", `Länge ${a} dm, Breite ${b} dm, Höhe ${c} dm. Welche zwei davon bilden die Grundfläche?`, "des Sandkastens"); },
    () => { const [a, b, c] = [pick(rng, [4, 6]), 2, 2]; return boxTask("container", `Ein Container für Bauschutt ist ${a} m lang, ${b} m breit und ${c} m hoch.`, "Wie viel Schutt passt hinein?", [a, b, c], "m", `Länge ${a} m, Breite ${b} m, Höhe ${c} m. Welche zwei davon bilden die Grundfläche?`, "des Containers"); },
    () => { const [a, b, c] = [pick(rng, [30, 32]), pick(rng, [18, 20]), pick(rng, [10, 12])]; return boxTask("schuhkarton", `Ein Schuhkarton ist ${a} cm lang, ${b} cm breit und ${c} cm hoch.`, "Welches Volumen hat der Schuhkarton?", [a, b, c], "cm", `Länge ${a} cm, Breite ${b} cm, Höhe ${c} cm. Welche zwei davon bilden die Grundfläche?`, "des Kartons"); },
  ];
  return pick(rng, cases)();
}

/**
 * Lösungsweg: Behälter durchsichtig, darin angedeutet, wie die Teile liegen – eine Reihe vorn entlang der Länge,
 * eine nach hinten und ein Stapel nach oben (nicht alle Teile, das Zählen ersetzt die Rechnung nicht)
 */
function packedPic([A, B, C]: [number, number, number], [x, y, z]: [number, number, number], sym: string): Content {
  const piece = (i: number, j: number, k: number): Solid3Part => box3(x, y, z, {}, { at: [-A / 2 + x * (i + 0.5), -B / 2 + y * (j + 0.5), z * k], color: "coral" }, true);
  // höchstens 24 Körper je 3D-Zeichnung (Zeichengrenze, sonst Fehlerkarte statt Bild): Hülle + 23 Teile. Reicht das nicht
  // (Kreide: 20 + 9 Stäbe), bleibt die Reihe vorn ganz, nach hinten und oben nur der Anfang – das Muster ist erkennbar.
  const budget = 23, nRow = Math.min(A / x, budget);
  const fits = A / x + B / y + C / z - 2 <= budget;
  const nUp = fits ? C / z - 1 : Math.min(C / z - 1, Math.max(0, budget - nRow) >> 1);
  const nBack = Math.min(B / y - 1, budget - nRow - nUp);
  const row = Array.from({ length: nRow }, (_, i) => piece(i, 0, 0));
  const back = Array.from({ length: nBack }, (_, j) => piece(0, j + 1, 0));
  const up = Array.from({ length: nUp }, (_, k) => piece(0, 0, k + 1));
  return solid([box3(A, B, C, { a: u(A, sym), b: u(B, sym), c: u(C, sym) }, { ghost: true, at: [0, 0, 0], color: "muted" }, true), ...row, ...back, ...up]);
}

function sachL2(rng: Rng): Sach {
  const name = pick(rng, NAMES);
  const cases: { id: string; box: string; piece: string; B: [number, number, number]; p: [number, number, number]; sym: string; ask: string }[] = [
    { id: "kreide", box: "Ein Kreidekarton", piece: "Kreidestücke (1 cm × 1 cm × 8 cm)", B: [20, 10, 8], p: [1, 1, 8], sym: "cm", ask: "Wie viele Kreidestücke passen genau hinein?" },
    { id: "zucker", box: "Eine Zuckerschachtel", piece: "Zuckerwürfel (2 cm × 2 cm × 1 cm)", B: [16, 8, pick(rng, [5, 6, 8])], p: [2, 2, 1], sym: "cm", ask: "Wie viele Zuckerwürfel passen genau hinein?" },
    { id: "umzug", box: "Der Laderaum eines Transporters", piece: "Umzugskartons (6 dm × 4 dm × 4 dm)", B: [pick(rng, [24, 30]), 12, 12], p: [6, 4, 4], sym: "dm", ask: "Wie viele Umzugskartons passen genau hinein?" },
    { id: "saft", box: "Ein Karton", piece: "Saftpackungen (6 cm × 4 cm × 10 cm)", B: [24, pick(rng, [12, 16, 20]), 10], p: [6, 4, 10], sym: "cm", ask: "Wie viele Saftpackungen passen genau hinein?" },
    { id: "bausteine", box: "Eine Spielzeugkiste", piece: "Holzbausteine (5 cm × 5 cm × 10 cm)", B: [pick(rng, [30, 40, 50]), 20, 20], p: [5, 5, 10], sym: "cm", ask: "Wie viele Bausteine passen genau hinein?" },
    { id: "seife", box: "Ein Versandkarton", piece: "Seifenstücke (8 cm × 5 cm × 3 cm)", B: [40, 20, pick(rng, [9, 12, 15])], p: [8, 5, 3], sym: "cm", ask: "Wie viele Seifenstücke passen genau hinein?" },
    { id: "heu", box: "Der Lagerraum einer Scheune", piece: "Heuballen (1 m × 1 m × 2 m)", B: [pick(rng, [10, 12]), 6, 4], p: [2, 1, 1], sym: "m", ask: "Wie viele Heuballen passen genau hinein?" },
    { id: "wuerfel", box: "Eine Schachtel", piece: "Spielwürfel mit 2 cm Kantenlänge", B: [pick(rng, [10, 12, 14]), 8, 6], p: [2, 2, 2], sym: "cm", ask: "Wie viele Spielwürfel passen genau hinein?" },
  ];
  const c = pick(rng, cases);
  const [A, B, C] = c.B;
  const [x, y, z] = c.p;
  const VB = A * B * C, Vp = x * y * z, n = VB / Vp;
  return {
    id: c.id,
    // Behälter und ein Teil im selben Maßstab nebeneinander (wie viele Teile hineinpassen, zeigt das Bild nicht)
    // spread: Abstand, damit der lange Name des Teils nicht an die Maße des Behälters stößt
    fig: solid([box3(A, B, C, { a: u(A, c.sym), b: u(B, c.sym), c: u(C, c.sym) }, { name: "Behälter" }, true), box3(x, y, z, {}, { name: `ein Teil: ${u(x, c.sym)} × ${u(y, c.sym)} × ${u(z, c.sym)}` }, true)], { spread: Math.max(A, B, C) * 0.7 + x }),
    intro: `${c.box} ist innen ${u(A, c.sym)} lang, ${u(B, c.sym)} breit und ${u(C, c.sym)} hoch. ${name} packt ${c.piece} hinein – ohne Lücken.`,
    steps: [
      {
        q: "Berechne das Volumen des Behälters und eines Teils.", answer: VB, unit: cube(c.sym), mistakes: volumeMistakes(A, B, C, sq(c.sym)), hint: `Der Behälter hat ${u(A, c.sym)}, ${u(B, c.sym)} und ${u(C, c.sym)}. Welche drei Maße hat ein Teil?`, expl: `${A} · ${B} · ${C} = ${fmt(VB)}`,
        retry: `Rechne zuerst die Grundfläche des Behälters: ${u(A, c.sym)} · ${u(B, c.sym)} = ${u(A * B, sq(c.sym))}.`,
        worked: [
          wk("Behälter", "Länge mal Breite mal Höhe des Behälters.", [`${u(A, c.sym)} · ${u(B, c.sym)} · ${u(C, c.sym)} = ${u(VB, cube(c.sym))}`]),
          wk("Ein Teil", "Länge mal Breite mal Höhe eines einzelnen Teils.", [`${u(x, c.sym)} · ${u(y, c.sym)} · ${u(z, c.sym)} = ${u(Vp, cube(c.sym))}`]),
        ],
      },
      { q: "", answer: Vp, unit: cube(c.sym), hint: "", expl: `${x} · ${y} · ${z} = ${Vp}`, worked: [] },
      {
        q: c.ask, answer: n, unit: "Stück",
        mistakes: [
          mk(VB - Vp, "Teile das große Volumen durch das kleine.", {
            why: "Du hast das kleine Volumen vom großen abgezogen. Gesucht ist aber, wie oft das kleine Volumen in das große hineinpasst.", rule: "Wie oft passt A in B? B : A.", next: "Teile das Volumen des Behälters durch das Volumen eines Teils.",
            tag: "subtrahiert statt dividiert", short: "Es wird geteilt, nicht abgezogen.", code: "k5.sach-minus", row: 1,
          }),
          mulInstead(VB * Vp, "das große Volumen durch das kleine.", 1),
        ].filter((m) => m.value < 100_000),
        hint: `Behälter ${u(A, c.sym)} × ${u(B, c.sym)} × ${u(C, c.sym)}, Teil ${u(x, c.sym)} × ${u(y, c.sym)} × ${u(z, c.sym)}. Was rechnest du mit den beiden Volumen?`, expl: `${fmt(VB)} : ${Vp} = ${fmt(n)}`,
        retry: `Teile zuerst das Behältervolumen durch das Volumen eines Teils: ${fmt(VB)} : ${fmt(Vp)}.`,
        worked: [
          withShow(wk("Rechenart", "Wie oft ein Teil in den Behälter passt, sagt eine Division der beiden Volumen."), packedPic(c.B, c.p, c.sym)),
          wk("Rechnung", "Volumen des Behälters durch Volumen eines Teils.", [`${u(VB, cube(c.sym))} : ${u(Vp, cube(c.sym))} = ${fmt(n)}`]),
        ],
      },
    ],
  };
}

function sachL3(rng: Rng): Sach {
  const name = pick(rng, NAMES);
  const kind = randInt(rng, 0, 7);
  if (kind === 0) {
    const a = pick(rng, [60, 80, 100]), b = pick(rng, [30, 40]), c = pick(rng, [40, 50]), gap = pick(rng, [5, 10]);
    const w = a * b * (c - gap);
    return {
      id: "aquarium", intro: `Ein Aquarium ist innen ${a} cm lang, ${b} cm breit und ${c} cm hoch. ${name} füllt es bis ${gap} cm unter den Rand mit Wasser.`,
      steps: [
        {
          q: "Wie hoch steht das Wasser?", answer: c - gap, unit: "cm", hint: `Der freie Streifen oben ist ${gap} cm. Was ziehst du von den ${c} cm ab?`, expl: `${c} cm − ${gap} cm = ${c - gap} cm`,
          retry: `Ziehe zuerst den freien Streifen von der Höhe ab: ${c} cm − ${gap} cm.`,
          worked: [wk("Was ist gefragt?", "Das Wasser steht nicht bis zum Rand: Vom Aquarium ziehst du den freien Streifen oben ab."), wk("Rechnung", "Höhe des Aquariums minus Abstand zum Rand.", [`${c} cm − ${gap} cm = ${c - gap} cm`])],
        },
        {
          q: "Wie viel Liter Wasser sind im Aquarium?", answer: w / 1000, unit: "ℓ",
          mistakes: [
            noConvert(w, "cm³", "Liter", 1),
            mk((a * b * c) / 1000, "Das Aquarium ist nicht bis zum Rand gefüllt.", {
              why: "Du hast mit der ganzen Höhe des Aquariums gerechnet. Das Wasser steht aber nur bis kurz unter den Rand.", rule: "Gerechnet wird mit der Höhe des Wassers, nicht mit der des Behälters.", next: "Nimm die Wasserhöhe aus dem ersten Schritt.",
              tag: "Füllhöhe vergessen", short: "Es zählt die Wasserhöhe, nicht die Aquariumhöhe.", code: "k5.sach-fuellhoehe", row: 0,
            }),
          ],
          hint: `Rechne mit der Wasserhöhe aus ${c} cm und ${gap} cm. 1000 cm³ sind 1 ℓ.`, expl: `${a} · ${b} · ${c - gap} = ${fmt(w)} cm³ = ${fmt(w / 1000)} ℓ`,
          retry: `Rechne zuerst das Volumen in cm³: ${a} cm · ${b} cm · ${c - gap} cm. Danach teilst du durch 1000.`,
          worked: [wk("Volumen in cm³", "Länge mal Breite mal Wasserhöhe.", [`${a} cm · ${b} cm · ${c - gap} cm = ${fmt(w)} cm³`]), wk("In Liter", "1000 cm³ = 1 ℓ, also durch 1000 teilen.", [`${fmt(w)} cm³ = ${fmt(w / 1000)} ℓ`])],
        },
      ],
    };
  }
  if (kind === 1) {
    const a = 16, b = 8, c = 10, h = pick(rng, [7, 8, 9]);
    return {
      id: "zuckerpackung", intro: `Eine Zuckerpackung ist ${a} cm lang, ${b} cm breit und ${c} cm hoch. Sie ist bis ${h} cm Höhe mit Zucker gefüllt.`,
      steps: [
        {
          q: "Wie viel Zucker ist in der Packung?", answer: a * b * h, unit: "cm³",
          mistakes: [mk(a * b * c, "Die Packung ist nur bis zur Füllhöhe gefüllt.", {
            why: "Du hast mit der ganzen Höhe der Packung gerechnet. Der Zucker reicht aber nur bis zur Füllhöhe.", rule: "Gerechnet wird mit der Füllhöhe.", next: "Nimm die Füllhöhe statt der Höhe der Packung.",
            tag: "Füllhöhe vergessen", short: "Es zählt die Füllhöhe.", code: "k5.sach-fuellhoehe", row: 0,
          })],
          hint: `Der Zucker reicht bis ${h} cm Höhe. Welche Grundfläche liegt darunter?`, expl: `${a} · ${b} · ${h} = ${a * b * h} cm³`,
          retry: `Rechne zuerst die Grundfläche: ${a} cm · ${b} cm = ${a * b} cm².`,
          worked: [wk("Grundfläche", "Länge mal Breite.", [`${a} cm · ${b} cm = ${a * b} cm²`]), wk("Zucker", "Grundfläche mal Füllhöhe.", [`${a * b} cm² · ${h} cm = ${a * b * h} cm³`])],
        },
        {
          q: "Wie viel Luft ist noch in der Packung?", answer: a * b * (c - h), unit: "cm³",
          mistakes: [mk(a * b * c, "Das ist das ganze Volumen der Packung.", {
            why: "Das ist das Volumen der ganzen Packung. Die Luft ist nur der Teil, den der Zucker nicht füllt.", rule: "Luft = Volumen der Packung − Zucker, oder Länge · Breite · Höhe der Luftschicht.", next: "Berechne die Höhe der Luftschicht oder ziehe den Zucker vom ganzen Volumen ab.",
            tag: "ganzes Volumen genannt", short: "Das ist das ganze Volumen, nicht die Luft.", code: "k5.sach-ganz", row: 1,
          })],
          hint: `Der Zucker füllt ${h} cm, die Packung ist ${c} cm hoch. Wie hoch ist die Luftschicht?`, expl: `${a} · ${b} · ${c - h} = ${a * b * (c - h)} cm³`,
          retry: `Rechne zuerst die Höhe der Luftschicht: ${c} cm − ${h} cm.`,
          worked: [wk("Höhe der Luftschicht", "Höhe der Packung minus Füllhöhe.", [`${c} cm − ${h} cm = ${c - h} cm`]), wk("Luft", "Grundfläche mal Höhe der Luftschicht.", [`${a} cm · ${b} cm · ${c - h} cm = ${a * b * (c - h)} cm³`])],
        },
      ],
    };
  }
  if (kind === 2) {
    const a = pick(rng, [20, 30, 40]), b = pick(rng, [15, 20]), c = pick(rng, [5, 6]), price = pick(rng, [400, 500]);
    const V = a * b * c;
    return {
      id: "mensa", intro: `Eine neue Mensa soll ${a} m lang, ${b} m breit und ${c} m hoch werden. Ein Kubikmeter umbauter Raum kostet ${price} €.`,
      steps: [
        {
          q: "Wie groß ist der umbaute Raum?", answer: V, unit: "m³", mistakes: volumeMistakes(a, b, c, "m²"), hint: `Länge ${a} m, Breite ${b} m, Höhe ${c} m. Welche zwei davon bilden die Grundfläche?`, expl: `${a} · ${b} · ${c} = ${fmt(V)} m³`,
          retry: `Rechne zuerst die Grundfläche: ${a} m · ${b} m = ${a * b} m².`,
          worked: [wk("Grundfläche", "Länge mal Breite.", [`${a} m · ${b} m = ${a * b} m²`]), wk("Umbauter Raum", "Grundfläche mal Höhe.", [`${a * b} m² · ${c} m = ${fmt(V)} m³`])],
        },
        {
          q: "Wie teuer wird die Mensa?", answer: V * price, unit: "€",
          mistakes: [mk(V, "Jetzt musst du noch mit dem Preis rechnen.", {
            why: "Das ist der umbaute Raum aus dem ersten Schritt. Gefragt sind aber die Kosten, und jeder Kubikmeter kostet Geld.", rule: "Kosten = Anzahl der Kubikmeter · Preis je Kubikmeter.", next: "Nimm die Kubikmeter mal den Preis für einen Kubikmeter.",
            tag: "Preis vergessen", short: "Der Preis fehlt noch.", code: "k5.sach-preis", row: 1,
          })],
          hint: `Ein Kubikmeter kostet ${price} €. Was rechnest du mit dem umbauten Raum?`, expl: `${fmt(V)} · ${price} € = ${fmt(V * price)} €`,
          retry: `Nimm zuerst den umbauten Raum: ${fmt(V)} m³. Dann multiplizierst du mit dem Preis je Kubikmeter.`,
          worked: [wk("Was ist gegeben?", `Der umbaute Raum ist ${fmt(V)} m³, ein Kubikmeter kostet ${price} €.`), wk("Kosten", "Kubikmeter mal Preis je Kubikmeter.", [`${fmt(V)} · ${price} € = ${fmt(V * price)} €`])],
        },
      ],
    };
  }
  if (kind === 3) {
    const a = pick(rng, [20, 30]), b = pick(rng, [15, 20]), sack = pick(rng, [20, 25]);
    const V = a * b * 3;
    if (V % sack) return sachL3(rng);
    return {
      id: "sandkasten", intro: `Ein Sandkasten ist ${fmt(a / 10)} m lang und ${fmt(b / 10)} m breit. Der Sand soll 30 cm hoch liegen. Sand gibt es in Säcken zu ${sack} ℓ.`,
      steps: [
        {
          q: "Wie viel Liter Sand werden gebraucht?", answer: V, unit: "ℓ",
          mistakes: [mk(a * b * 30, "Rechne alle Maße in dm um – am besten in dm, dann bekommst du dm³ = ℓ.", {
            why: "Du hast zwei Maße in dm und ein Maß in cm malgenommen. Die Kanten müssen aber dieselbe Einheit haben.", rule: "Alle Kanten in derselben Einheit; dm³ ist dasselbe wie ℓ.", next: "Wandle alle drei Maße in dm um und rechne dann.",
            tag: "Einheiten nicht angeglichen", short: "Die Maße haben verschiedene Einheiten.", code: "k5.einheiten-gemischt", row: 0,
          })],
          hint: `Wandle ${fmt(a / 10)} m und ${fmt(b / 10)} m in dm um. Wie viele dm sind 30 cm?`, expl: `${a} dm · ${b} dm · 3 dm = ${V} dm³ = ${V} ℓ`,
          retry: `Wandle zuerst alle Maße in dm um: ${fmt(a / 10)} m = ${a} dm, ${fmt(b / 10)} m = ${b} dm, 30 cm = 3 dm.`,
          worked: [wk("Maße in dm", "Rechne alle Maße in dm um: 1 m = 10 dm, 10 cm = 1 dm.", [`${fmt(a / 10)} m = ${a} dm`, `${fmt(b / 10)} m = ${b} dm`, "30 cm = 3 dm"]), wk("Volumen", "In dm gerechnet ist das Ergebnis in dm³, und 1 dm³ = 1 ℓ.", [`${a} dm · ${b} dm · 3 dm = ${V} dm³ = ${V} ℓ`])],
        },
        {
          q: "Wie viele Säcke Sand braucht man?", answer: V / sack, unit: "Säcke", mistakes: [mulInstead(V * sack, "Gesamtmenge durch Inhalt eines Sackes.", 1)],
          hint: `Ein Sack Sand hat ${sack} ℓ. Was rechnest du mit der Gesamtmenge?`, expl: `${V} ℓ : ${sack} ℓ = ${V / sack}`,
          retry: `Teile zuerst die Gesamtmenge durch den Inhalt eines Sackes: ${V} ℓ : ${sack} ℓ.`,
          worked: [wk("Was ist gegeben?", `Insgesamt werden ${V} ℓ gebraucht, ein Sack hat ${sack} ℓ.`), wk("Säcke", "Wie oft passt der Inhalt eines Sackes in die Gesamtmenge?", [`${V} ℓ : ${sack} ℓ = ${V / sack}`])],
        },
      ],
    };
  }
  if (kind === 4) {
    const a = 25, b = pick(rng, [10, 12, 15]), c = 2, pump = pick(rng, [25, 50]);
    const V = a * b * c;
    if (V % pump) return sachL3(rng);
    return {
      id: "schwimmbad", fig: boxPic(a, b, c, u(a, "m"), u(b, "m"), u(c, "m"), { open: true }), intro: `Ein Schwimmbecken ist ${a} m lang, ${b} m breit und ${c} m tief. Eine Pumpe füllt ${pump} m³ Wasser pro Stunde ein.`,
      steps: [
        {
          q: "Wie viel Wasser passt in das Becken?", answer: V, unit: "m³", mistakes: volumeMistakes(a, b, c, "m²"), hint: `Länge ${a} m, Breite ${b} m, Höhe ${c} m. Welche zwei davon bilden die Grundfläche?`, expl: `${a} · ${b} · ${c} = ${V} m³`,
          retry: `Rechne zuerst die Grundfläche: ${a} m · ${b} m = ${a * b} m².`,
          worked: [wk("Grundfläche", "Länge mal Breite.", [`${a} m · ${b} m = ${a * b} m²`]), wk("Volumen", "Grundfläche mal Tiefe.", [`${a * b} m² · ${c} m = ${V} m³`])],
        },
        {
          q: "Wie viele Liter sind das?", answer: V * 1000, unit: "ℓ", mistakes: [wrongHundred(V * 100, "m³", "ℓ", 1)], hint: `Ein Kubikmeter fasst 1000 ℓ. Was rechnest du mit dem Volumen des Beckens?`, expl: `${V} m³ = ${fmt(V * 1000)} ℓ`,
          retry: `Nimm zuerst das Volumen des Beckens: ${V} m³. Ein Kubikmeter fasst 1000 ℓ.`,
          worked: [wk("Umrechnungszahl", "1 m³ = 1000 dm³ und 1 dm³ = 1 ℓ, also 1 m³ = 1000 ℓ."), wk("In Liter", "Mal 1000.", [`${V} m³ = ${fmt(V * 1000)} ℓ`])],
        },
        {
          q: "Wie viele Stunden dauert das Füllen?", answer: V / pump, unit: "h", mistakes: [mulInstead(V * pump, "Volumen durch Menge pro Stunde.", 1)], hint: `Die Pumpe schafft ${pump} m³ pro Stunde. Was rechnest du mit dem Beckenvolumen?`, expl: `${V} : ${pump} = ${V / pump}`,
          retry: `Teile zuerst das Beckenvolumen durch die Menge pro Stunde: ${V} m³ : ${pump} m³.`,
          worked: [wk("Was ist gegeben?", `Das Becken fasst ${V} m³, die Pumpe füllt ${pump} m³ pro Stunde.`), wk("Stunden", "Wie oft passt die Stundenmenge in das Volumen?", [`${V} m³ : ${pump} m³ = ${V / pump}`])],
        },
      ],
    };
  }
  if (kind === 5) {
    const a = 20, b = pick(rng, [10, 12]), h = pick(rng, [3, 4, 5]);
    const V = a * b * h;
    return {
      id: "planschbecken", intro: `Ein quaderförmiges Planschbecken ist 2 m lang und ${b === 10 ? "1 m" : "1,2 m"} breit. ${name} füllt es ${h * 10} cm hoch mit Wasser.`,
      steps: [
        {
          q: "Wie viel Liter Wasser sind im Becken?", answer: V, unit: "ℓ",
          mistakes: [mk(2 * (b / 10) * h * 10, "Rechne alle Maße in dm um, dann bekommst du dm³ = ℓ.", {
            why: "Du hast Meter, Meter und Zentimeter mit den Maßzahlen verrechnet. Die Kanten müssen dieselbe Einheit haben.", rule: "Alle Kanten in derselben Einheit; dm³ ist dasselbe wie ℓ.", next: "Wandle alle drei Maße in dm um und rechne dann.",
            tag: "Einheiten nicht angeglichen", short: "Die Maße haben verschiedene Einheiten.", code: "k5.einheiten-gemischt", row: 0,
          })],
          hint: "Rechne alle Maße in dm um: 2 m = 20 dm, " + (h * 10) + " cm = " + h + " dm.", expl: `20 dm · ${b} dm · ${h} dm = ${V} dm³ = ${V} ℓ`,
          retry: `Rechne zuerst 20 dm · ${b} dm = ${20 * b} dm². Danach nimmst du noch die Höhe ${h} dm dazu.`,
          worked: [wk("Maße in dm", "Rechne alle Maße in dm um.", ["2 m = 20 dm", `${b === 10 ? "1 m" : "1,2 m"} = ${b} dm`, `${h * 10} cm = ${h} dm`]), wk("Volumen", "In dm gerechnet ist das Ergebnis in dm³, und 1 dm³ = 1 ℓ.", [`20 dm · ${b} dm · ${h} dm = ${V} dm³ = ${V} ℓ`])],
        },
      ],
    };
  }
  if (kind === 6) {
    const bags = pick(rng, [40, 50]);
    const [a, b, c] = pick(rng, [[20, 10, 5], [20, 10, 4], [15, 10, 4], [20, 8, 5]] as [number, number, number][]);
    const V = a * b * c;
    if (V % bags) return sachL3(rng);
    return {
      id: "hochbeet", intro: `Ein Hochbeet im Schulgarten ist innen ${fmt(a / 10)} m lang, ${fmt(b / 10)} m breit und wird ${c * 10} cm hoch mit Erde gefüllt. Erde gibt es in Säcken zu ${bags} ℓ.`,
      steps: [
        {
          q: "Wie viel Liter Erde passen hinein?", answer: V, unit: "ℓ",
          mistakes: [mk(V / 10, "Rechne alle Maße in dm um.", {
            why: "Du hast Meter, Meter und Zentimeter mit den Maßzahlen verrechnet. Die Kanten müssen dieselbe Einheit haben.", rule: "Alle Kanten in derselben Einheit; dm³ ist dasselbe wie ℓ.", next: "Wandle alle drei Maße in dm um und rechne dann.",
            tag: "Einheiten nicht angeglichen", short: "Die Maße haben verschiedene Einheiten.", code: "k5.einheiten-gemischt", row: 0,
          })],
          hint: `Wandle ${fmt(a / 10)} m und ${fmt(b / 10)} m in dm um. Wie viele dm sind ${c * 10} cm?`, expl: `${a} dm · ${b} dm · ${c} dm = ${V} dm³ = ${V} ℓ`,
          retry: `Wandle zuerst alle Maße in dm um: ${fmt(a / 10)} m = ${a} dm, ${fmt(b / 10)} m = ${b} dm, ${c * 10} cm = ${c} dm.`,
          worked: [wk("Maße in dm", "Rechne alle Maße in dm um.", [`${fmt(a / 10)} m = ${a} dm`, `${fmt(b / 10)} m = ${b} dm`, `${c * 10} cm = ${c} dm`]), wk("Volumen", "In dm gerechnet ist das Ergebnis in dm³, und 1 dm³ = 1 ℓ.", [`${a} dm · ${b} dm · ${c} dm = ${V} dm³ = ${V} ℓ`])],
        },
        {
          q: "Wie viele Säcke Erde braucht die Klasse?", answer: V / bags, unit: "Säcke", mistakes: [mulInstead(V * bags, "Gesamtmenge durch Inhalt eines Sackes.", 1)], hint: `Ein Sack Erde hat ${bags} ℓ. Was rechnest du mit der Gesamtmenge?`, expl: `${V} ℓ : ${bags} ℓ = ${V / bags}`,
          retry: `Teile zuerst die Gesamtmenge durch den Inhalt eines Sackes: ${V} ℓ : ${bags} ℓ.`,
          worked: [wk("Was ist gegeben?", `Insgesamt werden ${V} ℓ gebraucht, ein Sack hat ${bags} ℓ.`), wk("Säcke", "Wie oft passt der Inhalt eines Sackes in die Gesamtmenge?", [`${V} ℓ : ${bags} ℓ = ${V / bags}`])],
        },
      ],
    };
  }
  const n = pick(rng, [12, 16, 24]), e = pick(rng, [2, 3]);
  const one = e ** 3;
  return {
    id: "eiswuerfel", intro: `In einer Eiswürfelform sind ${n} Fächer. Jedes Fach ist ein Würfel mit ${e} cm Kantenlänge. ${name} füllt alle Fächer mit Wasser.`,
    steps: [
      {
        q: "Wie viel Wasser passt in ein Fach?", answer: one, unit: "cm³", mistakes: cubeVolMistakes(e), hint: `Ein Fach ist ein Würfel mit ${e} cm Kante. Welche drei gleichen Zahlen nimmst du mal?`, expl: `${e} · ${e} · ${e} = ${one} cm³`,
        retry: `Rechne zuerst ${e} · ${e} = ${e * e} cm². Das Ergebnis nimmst du noch einmal mal ${e}.`,
        worked: [wk("Formel", "Ein Fach ist ein Würfel: Volumen = Kante · Kante · Kante."), wk("Rechnung", "Kante dreimal mal.", [`${e} cm · ${e} cm · ${e} cm = ${one} cm³`])],
      },
      {
        q: "Wie viel Milliliter Wasser braucht " + name + " für alle Fächer?", answer: n * one, unit: "mℓ",
        mistakes: [mk(n * e, "Nimm das Volumen eines Fachs mal die Anzahl der Fächer.", {
          why: "Du hast die Kantenlänge mit der Zahl der Fächer malgenommen. Für die Wassermenge zählt aber das Volumen eines Fachs.", rule: "Gesamtmenge = Volumen eines Fachs · Anzahl der Fächer.", next: "Nimm das Volumen aus dem ersten Schritt mal die Anzahl der Fächer.",
          tag: "Kante statt Volumen", short: "Es zählt das Volumen eines Fachs, nicht seine Kante.", code: "k5.sach-kante", row: 1,
        })],
        hint: `Die Form hat ${n} Fächer. Was rechnest du mit dem Volumen eines Fachs?`, expl: `${n} · ${one} cm³ = ${n * one} cm³ = ${n * one} mℓ`,
        retry: `Nimm zuerst das Volumen eines Fachs: ${one} cm³. Multipliziere es dann mit ${n}.`,
        worked: [wk("Alle Fächer", "Volumen eines Fachs mal Anzahl der Fächer.", [`${n} · ${one} cm³ = ${n * one} cm³`]), wk("In Milliliter", "1 cm³ = 1 mℓ, die Maßzahl bleibt gleich.", [`${n * one} cm³ = ${n * one} mℓ`])],
      },
    ],
  };
}

const quaderVolumenSachaufgaben = block("quader-volumen-sachaufgaben", [1, 2, 3], (level, rng) => {
  const s = level === 1 ? sachL1(rng) : level === 2 ? sachL2(rng) : sachL3(rng);
  if (level === 2) {
    const [sBox, sPiece, sCount] = s.steps;
    return {
      context: ctx("sach", s.id),
      intro: [text(s.intro), ...(s.fig ? [s.fig] : [])],
      steps: [
        { ...step(sBox.q, [text("Behälter: V = ", gapU(sBox.answer, sBox.unit, sBox.mistakes)), text("ein Teil: V = ", gapU(sPiece.answer, sPiece.unit))], sBox.hint, `Behälter: ${sBox.expl} ${sBox.unit}; Teil: ${sPiece.expl} ${sPiece.unit}`, sBox.worked), ...(sBox.retry ? { hintRetry: sBox.retry } : {}) },
        { ...step(sCount.q, [text(gapU(sCount.answer, sCount.unit, sCount.mistakes))], sCount.hint, sCount.expl, sCount.worked), ...(sCount.retry ? { hintRetry: sCount.retry } : {}) },
      ],
    };
  }
  return {
    context: ctx("sach", s.id),
    intro: [text(s.intro), ...(s.fig ? [s.fig] : [])],
    steps: s.steps.map((st) => ({ ...step(st.q, [text(gapU(st.answer, st.unit, st.mistakes ?? []))], st.hint, st.expl, st.worked), ...(st.retry ? { hintRetry: st.retry } : {}) })),
  };
});

// quader-volumen-skalieren -----------------------------------------------------

/**
 * Ausgangsquader und veränderter Quader nebeneinander (maßstäblich zueinander), beide mit allen Maßen beschriftet
 * (idx: 0 = Länge, 1 = Breite, 2 = Höhe; k = Faktor je veränderter Kante)
 */
function pairPic(a: number, b: number, c: number, idx: number[], k: number | number[], sym: string, onlyFactor = false): Content {
  const dims = [a, b, c];
  const factor = (i: number) => (idx.includes(i) ? (Array.isArray(k) ? k[idx.indexOf(i)] : k) : 1);
  const after = dims.map((d, i) => d * factor(i));
  const keys = ["a", "b", "c"] as const;
  const labels: { a?: string; b?: string; c?: string } = {};
  // onlyFactor (Aufgabe): veränderte Kanten nur als „2 · 3 m“, die neuen Maße stehen erst im Lösungsweg
  keys.forEach((key, i) => { labels[key] = onlyFactor && factor(i) !== 1 ? `${factor(i)} · ${u(dims[i], sym)}` : u(after[i], sym); });
  return solid([
    box3(a, b, c, { a: u(a, sym), b: u(b, sym), c: u(c, sym) }, { name: "vorher" }, true),
    box3(after[0], after[1], after[2], labels, { name: "nachher" }, true),
  ], { spread: Math.max(...after) * 0.5 + 2 }); // Platz für die Maße zwischen den Körpern – nicht mehr, sonst wird der kleine Körper am Handy winzig
}

const quaderVolumenSkalieren = block("quader-volumen-skalieren", [1, 2, 3], (level, rng) => {
  const sym = pick(rng, ["cm", "dm", "m"]);
  const a = randInt(rng, 2, 5), b = randInt(rng, 1, 4), c = randInt(rng, 1, 3);
  const V = a * b * c;
  const factorRule = "Wird eine Kante k-mal so lang, wird das Volumen dabei k-mal so groß. Das passiert bei jeder Kante, die sich ändert.";
  const oneEdgeCard = (value: number, row: number): Mistake => mk(value, "Jede Kante, die länger wird, verändert das Volumen noch einmal.", {
    why: "Du hast nur den Faktor einer einzigen Kante genommen. Das Volumen besteht aber aus Länge · Breite · Höhe, und jede verlängerte Kante wirkt einmal.",
    rule: factorRule, next: "Zähle, wie viele Kanten länger werden, und wende den Faktor für jede dieser Kanten an.",
    tag: "nur eine Kante beachtet", short: "Der Faktor gilt für jede verlängerte Kante.", code: "k5.skalieren-eine-kante", row,
  });
  const addCard = (value: number, row: number): Mistake => mk(value, "Nicht addieren, sondern multiplizieren.", {
    why: "Du hast die Faktoren addiert. Wirkt ein Faktor auf mehrere Kanten, werden die Faktoren malgenommen.", rule: factorRule, next: "Multipliziere die Faktoren der einzelnen Kanten miteinander.",
    tag: "addiert statt multipliziert", short: "Die Faktoren werden multipliziert.", code: "k5.skalieren-add", row,
  });
  if (level === 1) {
    const k = pick(rng, [2, 3, 4]);
    const kName = k === 2 ? "doppelt" : k === 3 ? "dreimal" : "viermal";
    const V2 = k ** 3 * V;
    return {
      intro: [text(`Ein Quader ist ${u(a, sym)} lang, ${u(b, sym)} breit und ${u(c, sym)} hoch. Ein zweiter Quader ist in allen drei Kanten ${kName} so lang.`), pairPic(a, b, c, [0, 1, 2], k, sym)],
      steps: [{ ...step(
        "Berechne beide Volumen und vergleiche.",
        [
          text("erster Quader: V = ", gapU(V, cube(sym), volumeMistakes(a, b, c, sq(sym), { add: 0, surface: 0, ab: 0, ac: 0, bc: 0, edges: 0 }))),
          text(`zweiter Quader: V = ${u(k * a, sym)} · ${u(k * b, sym)} · ${u(k * c, sym)} = `, gapU(V2, cube(sym), [mk(k * V, `Rechne mit den ${k === 2 ? "verdoppelten" : `${k}-fachen`} Kanten: ${k}a · ${k}b · ${k}c.`, {
            why: `Du hast das Volumen des ersten Quaders nur mit ${k} malgenommen. Es sind aber drei Kanten länger geworden, nicht nur eine.`, rule: factorRule, next: "Multipliziere die drei neuen Kanten miteinander.",
            tag: "nur eine Kante beachtet", short: "Alle drei Kanten sind länger geworden.", code: "k5.skalieren-eine-kante", row: 1,
          })])),
          text("Das Volumen ist ", num(k ** 3, { mistakes: [
            mk(k, "Vergleiche die beiden Ergebnisse: Teile das zweite Volumen durch das erste.", {
              why: "Das ist der Faktor, um den die Kanten länger wurden. Gefragt ist aber, um welchen Faktor das Volumen größer wurde.", rule: factorRule, next: "Teile das zweite Volumen durch das erste.",
              tag: "Kantenfaktor statt Volumenfaktor", short: "Das ist der Faktor der Kanten, nicht des Volumens.", code: "k5.skalieren-kante", row: 2,
            }),
            mk(k * k, `${k * k} wäre der Faktor bei einer Fläche. Beim Volumen sind es drei Kanten.`, {
              why: "Bei zwei Kanten wäre das der Faktor, zum Beispiel bei einer Fläche. Beim Volumen wirkt der Faktor bei allen drei Kanten.", rule: factorRule, next: "Teile das zweite Volumen durch das erste und vergleiche mit deiner Zahl.",
              tag: "Flächenfaktor genommen", short: "Beim Volumen wirkt der Faktor dreimal.", code: "k5.skalieren-flaeche", row: 2,
            }),
            addCard(3 * k, 2),
          ] }), "-mal so groß."),
        ],
        "Die Kanten des zweiten Quaders: " + `${k} · a, ${k} · b, ${k} · c. Teile am Ende das große Volumen durch das kleine.`,
        `${V} ${cube(sym)} und ${V2} ${cube(sym)}; ${V2} : ${V} = ${k ** 3}`,
        [
          wk("Erster Quader", "Länge mal Breite mal Höhe.", [`${u(a, sym)} · ${u(b, sym)} · ${u(c, sym)} = ${u(V, cube(sym))}`]),
          wk("Zweiter Quader", `Jede Kante ist ${k}-mal so lang.`, [`${u(k * a, sym)} · ${u(k * b, sym)} · ${u(k * c, sym)} = ${u(V2, cube(sym))}`]),
          wk("Vergleichen", "Teile das große Volumen durch das kleine.", [`${u(V2, cube(sym))} : ${u(V, cube(sym))} = ${k ** 3}`]),
        ],
      ), hintRetry: `Beginne mit dem ersten Quader: ${u(a, sym)} · ${u(b, sym)} · ${u(c, sym)}.` }],
    };
  }
  if (level === 2) {
    const m = pick(rng, [2, 2, 3]);
    const k = randInt(rng, 1, 3); // wie viele Kanten geändert
    const idx = k === 3 ? [0, 1, 2] : k === 2 ? pick(rng, [[0, 1], [0, 2], [1, 2]]) : pick(rng, [[0], [1], [2]]);
    const names = ["Länge", "Breite", "Höhe"];
    const which = k === 3 ? "alle drei Kanten" : k === 2 ? `${names[idx[0]]} und ${names[idx[1]]}` : `nur die ${names[idx[0]]}`;
    const verb = m === 2 ? "verdoppelt" : "verdreifacht";
    const f = m ** k;
    const dims = [a, b, c];
    const dims2 = dims.map((d, i) => (idx.includes(i) ? m * d : d));
    return {
      intro: [text(`Ein Quader ist ${u(a, sym)} lang, ${u(b, sym)} breit und ${u(c, sym)} hoch.`), pairPic(a, b, c, idx, m, sym, true)],
      steps: [{ ...step(
        `Man ${verb} ${which}. Wie ändert sich das Volumen?`,
        [text("Das Volumen wird ", num(f, { mistakes: [
          ...(k > 1 ? [oneEdgeCard(m, 2)] : []),
          ...(k === 3 ? [mk(m * m, `Auch die dritte Kante wird ${m === 2 ? "verdoppelt" : "verdreifacht"}.`, {
            why: "Du hast den Faktor nur für zwei Kanten genommen. Es werden aber alle drei Kanten geändert.", rule: factorRule, next: "Zähle noch einmal, wie viele Kanten geändert werden.",
            tag: "eine Kante vergessen", short: "Es sind drei Kanten, nicht zwei.", code: "k5.skalieren-zwei", row: 2,
          })] : []),
          addCard(m * k, 2),
        ] }), "-mal so groß.")],
        `Die ${names[idx[0]]} ist ${dims[idx[0]]} ${sym}, sie wird ${m}-mal so lang. Welche Kanten ändern sich noch?`,
        `${k === 3 ? `${m} · ${m} · ${m} = ${m ** 3}` : k === 2 ? `${m} · ${m} = ${m * m}` : `${m}`}: vorher ${V} ${cube(sym)}, nachher ${V * f} ${cube(sym)}`,
        [
          wk("Vorher", "Rechne mit den ursprünglichen Kanten.", [`${u(a, sym)} · ${u(b, sym)} · ${u(c, sym)} = ${u(V, cube(sym))}`]),
          withShow(wk("Nachher", `Jede der genannten Kanten wird ${m}-mal so lang.`, [`${dims2.map((d) => u(d, sym)).join(" · ")} = ${u(V * f, cube(sym))}`]), pairPic(a, b, c, idx, m, sym)),
          wk("Vergleichen", "Teile das neue Volumen durch das alte.", [`${u(V * f, cube(sym))} : ${u(V, cube(sym))} = ${f}`]),
        ],
      ), hintRetry: `Rechne zuerst das Volumen vorher: ${u(a, sym)} · ${u(b, sym)} · ${u(c, sym)}. Rechne dann die neuen Kanten und das neue Volumen und vergleiche beide.` }],
    };
  }
  const n = pick(rng, [3, 4, 5, 10]);
  const mixed = rng() < 0.4;
  if (mixed) {
    const [f1, f2, f3] = [pick(rng, [2, 3]), pick(rng, [2, 3, 4]), 1];
    const f = f1 * f2 * f3;
    return {
      intro: [text(`Ein Quader ist ${u(a, sym)} lang, ${u(b, sym)} breit und ${u(c, sym)} hoch.`), pairPic(a, b, c, [0, 1], [f1, f2], sym, true)],
      steps: [{ ...step(
        `Man macht die Länge ${f1}-mal so lang und die Breite ${f2}-mal so lang. Die Höhe bleibt gleich. Wie ändert sich das Volumen?`,
        [text("Das Volumen wird ", num(f, { mistakes: [
          addCard(f1 + f2, 2),
          oneEdgeCard(f1, 2),
          ...(f1 !== f2 ? [oneEdgeCard(f2, 2)] : []),
        ] }), "-mal so groß.")],
        `Die Länge wird ${f1}-mal, die Breite ${f2}-mal so lang. Was passiert mit dem Volumen?`,
        `${f1} · ${f2} = ${f}: vorher ${V} ${cube(sym)}, nachher ${V * f} ${cube(sym)}`,
        [
          wk("Vorher", "Rechne mit den ursprünglichen Kanten.", [`${u(a, sym)} · ${u(b, sym)} · ${u(c, sym)} = ${u(V, cube(sym))}`]),
          withShow(wk("Nachher", `Die Länge wird ${f1}-mal, die Breite ${f2}-mal so lang, die Höhe bleibt.`, [`${u(f1 * a, sym)} · ${u(f2 * b, sym)} · ${u(c, sym)} = ${u(V * f, cube(sym))}`]), pairPic(a, b, c, [0, 1], [f1, f2], sym)),
          wk("Vergleichen", "Teile das neue Volumen durch das alte.", [`${u(V * f, cube(sym))} : ${u(V, cube(sym))} = ${f}`]),
        ],
      ), hintRetry: `Rechne zuerst das alte Volumen: ${u(a, sym)} · ${u(b, sym)} · ${u(c, sym)} = ${u(V, cube(sym))}. Vergleiche es dann mit dem neuen Volumen.` }],
    };
  }
  return {
    steps: [{ ...step(
      `Alle Kanten eines Quaders werden ${n}-mal so lang. Wie ändert sich das Volumen?`,
      [text("Das Volumen wird ", num(n ** 3, { mistakes: [
        mk(n, `Jede der drei Kanten wird ${n}-mal so lang: ${n} · ${n} · ${n}.`, {
          why: "Das ist der Faktor, um den die Kanten länger werden. Das Volumen hängt aber von drei Kanten ab, der Faktor wirkt also dreimal.", rule: factorRule, next: "Rechne den Faktor mit sich selbst mal, so oft, wie der Quader Kanten hat.",
          tag: "Kantenfaktor statt Volumenfaktor", short: "Der Faktor wirkt bei allen drei Kanten.", code: "k5.skalieren-kante", row: 1,
        }),
        addCard(3 * n, 1),
        mk(n * n, "Das wäre der Faktor für eine Fläche. Beim Volumen sind es drei Kanten.", {
          why: "Bei zwei Kanten, wie bei einer Fläche, wäre das der Faktor. Ein Volumen hat aber drei Kanten.", rule: factorRule, next: "Ergänze den Faktor für die dritte Kante.",
          tag: "Flächenfaktor genommen", short: "Beim Volumen wirkt der Faktor dreimal.", code: "k5.skalieren-flaeche", row: 1,
        }),
      ] }), "-mal so groß.")],
      `Jede Kante wird ${n}-mal so lang. Wie oft wirkt dieser Faktor im Volumen?`,
      `${n} · ${n} · ${n} = ${n ** 3}`,
      [
        wk("Beispiel vorher", "Nimm einen Würfel mit der Kantenlänge 1 als Beispiel.", [`${u(1, sym)} · ${u(1, sym)} · ${u(1, sym)} = ${u(1, cube(sym))}`]),
        wk("Beispiel nachher", `Die Kante wird ${n}-mal so lang, also ${n}.`, [`${u(n, sym)} · ${u(n, sym)} · ${u(n, sym)} = ${u(n ** 3, cube(sym))}`, `${u(n ** 3, cube(sym))} : ${u(1, cube(sym))} = ${n ** 3}`]),
      ],
    ), hintRetry: `Der Faktor wirkt bei drei Kanten. Rechne zuerst ${n} · ${n}.` }],
  };
});

// ===========================================================================
// 5.4 Oberflächeninhalt eines Quaders

/** drei verschiedene Kantenlängen */
function distinct3(rng: Rng, lo: number, hi: number): [number, number, number] {
  for (let i = 0; i < 100; i++) {
    const t = [randInt(rng, lo, hi), randInt(rng, lo, hi), randInt(rng, lo, hi)];
    if (new Set(t).size === 3) return [Math.max(...t), ...shuffle(rng, t.filter((x) => x !== Math.max(...t)))] as [number, number, number];
  }
  return [5, 3, 2];
}

const oText = (a: number, b: number, c: number, sym: string) => {
  const [x, y, z] = [qty(a, sym), qty(b, sym), qty(c, sym)];
  const A = sq(sym);
  return calcLine("O", [
    [2, "·", x, "·", y, "+", 2, "·", x, "·", z, "+", 2, "·", y, "·", z],
    [qty(2 * a * b, A), "+", qty(2 * a * c, A), "+", qty(2 * b * c, A)],
  ], qty(surface(a, b, c), A));
};

// oberflaeche-teilflaechen -----------------------------------------------------

const FACE_NAMES = ["Grundfläche (unten)", "Vorderfläche", "rechte Seitenfläche"];

/** Rechteckfläche mit plus statt mal gerechnet */
const areaAdd = (value: number, row: number): Mistake => mk(value, "Flächeninhalt: mal, nicht plus.", {
  why: "Du hast die beiden Seitenlängen addiert. Der Flächeninhalt eines Rechtecks ist aber Länge mal Breite.", rule: "Flächeninhalt eines Rechtecks = Länge · Breite.", next: "Nimm die beiden Seitenlängen des Rechtecks mal.",
  tag: "addiert statt multipliziert", short: "Länge und Breite werden multipliziert.", code: "k5.flaeche-add", row,
});
/** Umfang statt Flächeninhalt */
const areaPerimeter = (value: number, row: number): Mistake => mk(value, "Das ist der Umfang, nicht der Flächeninhalt.", {
  why: "Du hast die Länge des Randes berechnet. Gefragt ist aber, wie viel Platz das Rechteck innen einnimmt.", rule: "Flächeninhalt eines Rechtecks = Länge · Breite. Der Umfang ist etwas anderes.", next: "Nimm die beiden Seitenlängen mal, statt sie zusammenzuzählen.",
  tag: "Umfang statt Flächeninhalt", short: "Das ist der Umfang, nicht der Flächeninhalt.", code: "k5.flaeche-umfang", row,
});

const oberflaecheTeilflaechen = block("oberflaeche-teilflaechen", [1, 2, 3], (level, rng) => {
  const sym = pick(rng, ["cm", "dm", "m", "mm"]);
  const [a, b, c] = distinct3(rng, 2, level === 1 ? 9 : 15);
  const fig = cuboidFigure(a, b, c, level === 1 ? { a: `a = ${u(a, sym)}`, b: `b = ${u(b, sym)}`, c: `c = ${u(c, sym)}` } : { a: u(a, sym), b: u(b, sym), c: u(c, sym) });
  const pairs = [`${u(a, sym)} · ${u(b, sym)}`, `${u(a, sym)} · ${u(c, sym)}`, `${u(b, sym)} · ${u(c, sym)}`];
  if (level === 1) {
    const where = ["liegt unten auf dem Boden: Sie ist so lang wie der Quader und so tief wie der Quader", "siehst du von vorn: Sie ist so lang und so hoch wie der Quader", "liegt an der rechten Seite: Sie ist so tief und so hoch wie der Quader"];
    const extra = `${u(a, sym)} · ${u(a, sym)}`;
    const node0 = matchNode(rng, FACE_NAMES.map((f, i) => ({ left: f, right: pairs[i] })), [extra]) as Extract<Content, { t: "match" }>;
    const node = matchWith(node0, (li, ri) => node0.right[ri] === extra
      ? { message: "Eine Fläche wird von zwei verschiedenen Kanten begrenzt, nicht von zweimal derselben.", why: "Zweimal dieselbe Kante würde ein Quadrat ergeben. Am Quader wird jede Rechteckfläche aber von zwei verschiedenen der drei Kanten Länge, Breite und Höhe begrenzt.", rule: "Jede Fläche des Quaders wird von zwei verschiedenen Kanten begrenzt.", next: "Suche eine Kombination aus zwei verschiedenen Kanten.", tag: "Kante doppelt genommen", short: "Zwei verschiedene Kanten begrenzen eine Fläche.", code: "k5.teilflaechen-doppelt", row: 1 }
      : { message: `Die Kombination ${node0.right[ri]} passt nicht zur Fläche „${node0.left[li]}“.`, why: `Die ${FACE_NAMES[li].split(" (")[0].replace("rechte ", "")} ${where[li]}. Die gewählten Kanten begrenzen sie nicht.`, rule: "Zuerst die Lage der Fläche bestimmen, dann die beiden Kanten, die sie begrenzen.", next: "Fahre im Bild die Umrandung der Fläche nach und lies die beiden Kanten ab.", tag: "Flächenpaar verwechselt", short: `Die Kanten passen nicht zu „${node0.left[li]}“.`, code: "k5.teilflaechen-paar", row: 1 });
    return {
      intro: [text("Länge a, Breite b (nach hinten) und Höhe c des Quaders:"), fig],
      steps: [step(
        "Welche Kanten begrenzen die Fläche? Ordne zu.",
        [node],
        `Die Grundfläche unten ist ${a} ${sym} lang und ${b} ${sym} tief. Welche Maße hat die Vorderseite?`,
        `Grundfläche: a · b = ${pairs[0]}; Vorderfläche: a · c = ${pairs[1]}; Seitenfläche: b · c = ${pairs[2]}`,
        [
          wk("Lage der Flächen", "Bestimme für jede Fläche, wo sie am Quader liegt.", ["Grundfläche: unten, Länge und Breite", "Vorderfläche: vorn, Länge und Höhe", "rechte Seitenfläche: rechts, Breite und Höhe"]),
          wk("Zuordnen", "Ordne jeder Fläche die beiden Kanten zu, die sie begrenzen.", [`Grundfläche: ${pairs[0]}`, `Vorderfläche: ${pairs[1]}`, `Seitenfläche: ${pairs[2]}`]),
        ],
      )],
    };
  }
  if (level === 2) {
    const areas = [a * b, a * c, b * c];
    const wrongFace = (value: number, what: string, row: number): Mistake => mk(value, what, {
      why: "Du hast die Kanten einer anderen Fläche genommen. Jede Fläche hat ihre eigenen zwei Kanten.", rule: "Grundfläche: Länge und Breite. Vorderfläche: Länge und Höhe. Seitenfläche: Breite und Höhe.", next: "Überlege, wo die Fläche am Quader liegt, und lies ihre beiden Kanten im Bild ab.",
      tag: "Flächenpaar verwechselt", short: "Hier wurden die Kanten einer anderen Fläche genommen.", code: "k5.teilflaechen-paar", row,
    });
    return {
      intro: [fig],
      steps: [{ ...step(
        "Berechne die Flächeninhalte der Teilflächen.",
        [{
          t: "table",
          head: [["Fläche"], ["gleich groß wie"], ["Flächeninhalt"]],
          rows: [
            [["Grundfläche"], ["Deckfläche"], [gapU(areas[0], sq(sym), [areaAdd(a + b, 1), areaPerimeter(2 * (a + b), 1), wrongFace(a * c, "Die Grundfläche liegt unten: Länge · Breite (nach hinten).", 0)])]],
            [["Vorderfläche"], ["Rückfläche"], [gapU(areas[1], sq(sym), [areaAdd(a + c, 1), wrongFace(a * b, "Die Vorderfläche siehst du von vorn: Länge · Höhe.", 0)])]],
            [["rechte Seitenfläche"], ["linke Seitenfläche"], [gapU(areas[2], sq(sym), [areaAdd(b + c, 1), wrongFace(a * c, "Die Seitenfläche ist so breit wie der Quader tief ist: Breite · Höhe.", 0)])]],
          ],
        }],
        `Welche zwei der Maße ${a} ${sym}, ${b} ${sym} und ${c} ${sym} gehören zur Vorderseite?`,
        `Grundfläche ${a} · ${b} = ${areas[0]} ${sq(sym)}; Vorderfläche ${a} · ${c} = ${areas[1]} ${sq(sym)}; Seitenfläche ${b} · ${c} = ${areas[2]} ${sq(sym)}`,
        [
          wk("Kanten der Flächen", "Lies für jede Fläche die zwei Kanten ab, die sie begrenzen.", [`Grundfläche: ${u(a, sym)} · ${u(b, sym)}`, `Vorderfläche: ${u(a, sym)} · ${u(c, sym)}`, `Seitenfläche: ${u(b, sym)} · ${u(c, sym)}`]),
          wk("Ausrechnen", "Länge mal Breite jedes Rechtecks.", [`${u(a, sym)} · ${u(b, sym)} = ${u(areas[0], sq(sym))}`, `${u(a, sym)} · ${u(c, sym)} = ${u(areas[1], sq(sym))}`, `${u(b, sym)} · ${u(c, sym)} = ${u(areas[2], sq(sym))}`]),
        ],
      ), hintRetry: `Rechne zuerst die Grundfläche: ${u(a, sym)} · ${u(b, sym)}. Die anderen Flächen haben je zwei andere Kanten.` }],
    };
  }
  // Stufe 3: Netz mit Buchstaben
  const letters = shuffle(rng, ["A", "B", "C", "D", "E", "F"]);
  const faceText = Object.fromEntries(NET_FACES.map((f, i) => [f, letters[i]])) as Record<NetFace, string>;
  const opposite: Record<NetFace, NetFace> = { deck: "grund", grund: "deck", vorne: "hinten", hinten: "vorne", links: "rechts", rechts: "links" };
  const face = pick(rng, NET_FACES);
  const dims: Record<NetFace, [number, number]> = { deck: [a, b], grund: [a, b], vorne: [a, c], hinten: [a, c], links: [b, c], rechts: [b, c] };
  const [p, q2] = dims[face];
  const net = netFigure(a, b, c, {
    faceText,
    edges: [{ face: "hinten", side: "bottom", text: u(a, sym) }, { face: "deck", side: "left", text: u(b, sym) }, { face: "rechts", side: "right", text: u(c, sym) }],
  });
  const lettersSorted = [...letters].sort();
  const asked = faceText[face];
  const choices = lettersSorted.filter((l) => l !== asked);
  const oppLetter = faceText[opposite[face]];
  return {
    intro: [text("Aus dem Netz wird ein Quader gefaltet."), net],
    steps: [
      step(
        `Welche Fläche liegt beim fertigen Quader gegenüber von Fläche ${asked}?`,
        [text(`Fläche ${asked} liegt gegenüber von Fläche `, selWith(choices, choices.indexOf(oppLetter), (o) => ({
          message: `Fläche ${o} liegt neben Fläche ${asked}, nicht gegenüber.`,
          why: `Beim Falten stoßen Fläche ${o} und Fläche ${asked} an einer Kante zusammen. Gegenüberliegende Flächen berühren sich nie.`,
          rule: "Gegenüberliegende Flächen berühren sich nie. Im Netz liegt immer eine Fläche dazwischen.", next: "Falte das Netz in Gedanken: Welche Fläche berührt Fläche " + asked + " an keiner Kante?",
          tag: "Nachbarfläche gewählt", short: `Fläche ${o} liegt neben Fläche ${asked}.`, code: "k5.teilflaechen-gegenueber", row: 0,
        })), ".")],
        `Fläche ${asked} hat 4 Nachbarn. Welche Fläche berührt sie an keiner Kante?`,
        `Fläche ${asked} und Fläche ${oppLetter} liegen sich gegenüber; beide sind ${u(p, sym)} · ${u(q2, sym)} groß.`,
        [
          wk("Netz falten", "Beim Falten berühren sich gegenüberliegende Flächen nie. Im Netz liegt immer eine Fläche dazwischen.", ["Fläche dazwischen: gegenüber"]),
          wk("Gegenüberliegende Fläche", `Fläche ${asked} und Fläche ${oppLetter} liegen sich gegenüber.`, [`${asked} ↔ ${oppLetter}`]),
        ],
      ),
      step(
        `Berechne den Flächeninhalt von Fläche ${asked}.`,
        [text(`Fläche ${asked}: `, gapU(p * q2, sq(sym), [areaAdd(p + q2, 1), areaPerimeter(2 * (p + q2), 1)]))],
        `Fläche ${asked} hat eine Kante von ${u(p, sym)}. Wie lang ist die andere Kante?`,
        `${u(p, sym)} · ${u(q2, sym)} = ${u(p * q2, sq(sym))}`,
        [
          wk("Kanten ablesen", `Lies die beiden Seitenlängen von Fläche ${asked} im Netz ab.`, [`${u(p, sym)} und ${u(q2, sym)}`]),
          wk("Flächeninhalt", "Länge mal Breite.", [`${u(p, sym)} · ${u(q2, sym)} = ${u(p * q2, sq(sym))}`]),
        ],
      ),
    ],
  };
});

// oberflaeche-quader-berechnen -------------------------------------------------

/** Lösungsweg zum Oberflächeninhalt eines Quaders (4 Zeilen) */
function surfaceWorked(a: number, b: number, c: number, sym: string): WorkedLine[] {
  const A = sq(sym);
  return [
    wk("Grund- und Deckfläche", "Beide sind Länge mal Breite, es sind zwei gleich große Flächen.", [`2 · ${u(a, sym)} · ${u(b, sym)} = ${u(2 * a * b, A)}`]),
    wk("Vorder- und Rückfläche", "Beide sind Länge mal Höhe.", [`2 · ${u(a, sym)} · ${u(c, sym)} = ${u(2 * a * c, A)}`]),
    wk("Linke und rechte Seitenfläche", "Beide sind Breite mal Höhe.", [`2 · ${u(b, sym)} · ${u(c, sym)} = ${u(2 * b * c, A)}`]),
    wk("Alles zusammen", "Addiere die sechs Flächen.", [`${u(2 * a * b, A)} + ${u(2 * a * c, A)} + ${u(2 * b * c, A)} = ${u(surface(a, b, c), A)}`, `O = ${u(surface(a, b, c), A)}`]),
  ];
}
const SURF_ROWS: SurfRows = { half: 3, vol: 3, noSide: 2, noFront: 1, noBase: 0, sixAb: 0 };
/** zwei gleiche Flächen nur einmal gerechnet */
const onlyOnce = (value: number, faces: string, row: number): Mistake => mk(value, "Es sind zwei Flächen: mal 2.", {
  why: `${faces} sind zwei gleich große Flächen. Du hast nur eine davon gerechnet.`, rule: "Am Quader gibt es jede Fläche zweimal: oben und unten, vorne und hinten, links und rechts.", next: "Nimm das Ergebnis mal 2.",
  tag: "mal 2 vergessen", short: `${faces} gibt es zweimal.`, code: "k5.o-einmal", row,
});

const oberflaecheQuaderBerechnen = block("oberflaeche-quader-berechnen", [1, 2, 3], (level, rng) => {
  const sym = pick(rng, ["cm", "dm", "m", "mm"]);
  if (level === 1) {
    const [a, b, c] = distinct3(rng, 1, 6);
    const O = surface(a, b, c);
    return {
      intro: [cuboidFigure(a, b, c, { a: u(a, sym), b: u(b, sym), c: u(c, sym) })],
      steps: [{ ...step(
        "Berechne den Oberflächeninhalt. Fülle den Rechenweg aus.",
        [
          text(`Grund- und Deckfläche: 2 · ${a} · ${b} = `, gapU(2 * a * b, sq(sym), [onlyOnce(a * b, "Grund- und Deckfläche", 0)])),
          text(`Vorder- und Rückfläche: 2 · ${a} · ${c} = `, gapU(2 * a * c, sq(sym), [onlyOnce(a * c, "Vorder- und Rückfläche", 1)])),
          text(`linke und rechte Seitenfläche: 2 · ${b} · ${c} = `, gapU(2 * b * c, sq(sym), [onlyOnce(b * c, "Linke und rechte Seitenfläche", 2)])),
          text("O = ", gapU(O, sq(sym), surfaceMistakes(a, b, c, cube(sym), SURF_ROWS))),
        ],
        `Zähle die Flächenpaare: ${a} ${sym} mal ${b} ${sym} gibt es zweimal. Welche Paare fehlen noch?`,
        oText(a, b, c, sym),
        surfaceWorked(a, b, c, sym),
      ), hintRetry: `Nimm zuerst ${a} ${sym} · ${b} ${sym} für die Grundfläche. Verdopple das Ergebnis, weil es oben und unten dieselbe Fläche gibt.` }],
    };
  }
  if (level === 2) {
    const [a, b, c] = distinct3(rng, 2, 12);
    return {
      intro: [cuboidFigure(a, b, c, { a: u(a, sym), b: u(b, sym), c: u(c, sym) })],
      steps: [{ ...step(
        "Berechne den Oberflächeninhalt des Quaders.",
        [text("O = ", gapU(surface(a, b, c), sq(sym), surfaceMistakes(a, b, c, cube(sym), SURF_ROWS)))],
        `Welche zwei der Maße ${a} ${sym}, ${b} ${sym} und ${c} ${sym} bilden die Grundfläche?`,
        oText(a, b, c, sym),
        surfaceWorked(a, b, c, sym),
      ), hintRetry: `Rechne zuerst Grund- und Deckfläche: 2 · ${a} · ${b} = ${2 * a * b}. Danach kommen Vorder- und Rückfläche dazu.` }],
    };
  }
  // Stufe 3: mehrere Quader in einer Tabelle, ohne Zwischenschritte
  const rows: Inline[][][] = [];
  const notes: string[] = [];
  const parts: string[] = [];
  for (let i = 0; i < 2; i++) {
    const s2 = pick(rng, ["cm", "dm", "m", "mm"]);
    const [a, b, c] = distinct3(rng, 3, 25);
    rows.push([[u(a, s2)], [u(b, s2)], [u(c, s2)], [gapU(surface(a, b, c), sq(s2), surfaceMistakes(a, b, c, cube(s2), { half: 1, vol: 1, noSide: 0, noFront: 0, noBase: 0, sixAb: 0 }))]]);
    notes.push(oText(a, b, c, s2));
    parts.push(`${u(a, s2)} · ${u(b, s2)} = ${u(a * b, sq(s2))}`, `${u(a, s2)} · ${u(c, s2)} = ${u(a * c, sq(s2))}`, `${u(b, s2)} · ${u(c, s2)} = ${u(b * c, sq(s2))}`);
  }
  return {
    steps: [{ ...step(
      "Berechne den Oberflächeninhalt der Quader.",
      [{ t: "table", head: [["Länge"], ["Breite"], ["Höhe"], ["Oberflächeninhalt"]], rows }],
      "O = 2 · a · b + 2 · a · c + 2 · b · c. Rechne jede Teilfläche einzeln und verdopple.",
      notes.join(" | "),
      [
        wk("Drei verschiedene Flächen", "Berechne bei jedem Quader Grundfläche, Vorderfläche und Seitenfläche.", parts),
        wk("Verdoppeln und addieren", "Jede der drei Flächen gibt es zweimal: verdopple und addiere.", notes),
      ],
    ), hintRetry: `Beginne beim ersten Quader mit der Grundfläche: ${parts[0].split(" = ")[0]}. Verdopple sie und nimm dann die anderen Flächen dazu.` }],
  };
});

// oberflaeche-einheiten --------------------------------------------------------

/** Längeneinheiten mit dem Hunderterschritt umgerechnet */
/** Umrechnung einer Kante (Längeneinheit): zwei typische Fehler, je mit passender Karte */
const lengthWrong = (e: number, small: string, target: string, row: number): Mistake[] => [
  mk(e * 100, `Längeneinheiten: Umrechnungszahl 10. ${u(10, small)} = 1 ${target}.`, {
    why: `Du hast mit 10 malgenommen statt durch 10 geteilt. ${target} ist größer als ${small}, also wird die Maßzahl beim Umrechnen kleiner.`,
    rule: "Größere Einheit: Maßzahl kleiner (durch). Kleinere Einheit: Maßzahl größer (mal).", next: `Überlege, ob ${target} größer oder kleiner als ${small} ist, und teile bzw. multipliziere danach.`,
    tag: "Richtung vertauscht", short: "Zieleinheit ist größer: Die Maßzahl muss kleiner werden.", code: "k5.einheiten-richtung", row,
  }),
  mk(e * 10, `Die Kante steht noch in ${small}. ${u(10, small)} = 1 ${target}.`, {
    why: `Du hast die Maßzahl aus der Angabe in ${small} übernommen. Gefragt ist die Kante in ${target}.`, rule: `Größere Einheit ${target}: Die Maßzahl wird beim Umrechnen kleiner.`,
    next: `Teile die Maßzahl durch 10: ${u(10, small)} = 1 ${target}.`,
    tag: "nicht umgerechnet", short: `Das ist noch die Maßzahl in ${small}.`, code: "k5.einheiten-nicht-umgerechnet", row,
  }),
];

const oberflaecheEinheiten = block("oberflaeche-einheiten", [1, 2, 3], (level, rng) => {
  const names = ["a", "b", "c"];
  const toEdge = (num0: number, target: string, row: number): Mistake => mk(num0, "Die Maßzahl ändert sich beim Umrechnen.", {
    why: `Du hast die Maßzahl übernommen. Die Kante steht aber nicht in ${target}, also ändert sich die Maßzahl beim Umrechnen.`, rule: "Größere Einheit: Maßzahl wird beim Umrechnen größer. Kleinere Einheit: Maßzahl wird kleiner.", next: `Prüfe, ob die Einheit größer oder kleiner als ${target} ist, und wandle die Kante um.`,
    tag: "nicht umgerechnet", short: `Die Kante wurde nicht in ${target} umgerechnet.`, code: "k5.einheiten-nicht-umgerechnet", row,
  });
  if (level === 1) {
    const target = pick(rng, ["cm", "dm", "m"]);
    const small = nextSmaller(target);
    const edges = distinct3(rng, 2, 9);
    const odd = randInt(rng, 0, 2);
    const shown = edges.map((e, i) => (i === odd ? u(e * 10, small) : u(e, target)));
    const [a, b, c] = edges;
    const raw = edges.map((e, i) => (i === odd ? e * 10 : e));
    return {
      steps: [{ ...step(
        `Berechne den Oberflächeninhalt in ${sq(target)}.`,
        [
          text(names.map((n, i) => `${n} = ${shown[i]}`).join(", ")),
          text(`Rechne zuerst um: ${names[odd]} = ${shown[odd]} = `, gapU(edges[odd], target, lengthWrong(edges[odd], small, target, 0))),
          text("O = ", gapU(surface(a, b, c), sq(target), [unitsMixed(surface(raw[0], raw[1], raw[2]), 0), ...surfaceMistakes(a, b, c, cube(target), { half: 1, vol: 1, noSide: 1, noFront: 1, noBase: 1, sixAb: 1 })])),
        ],
        `Alle Kanten müssen in derselben Einheit sein. 1 ${target} = 10 ${small}.`,
        `${names[odd]} = ${u(edges[odd], target)}; ${oText(a, b, c, target)}`,
        [
          wk("Kante umrechnen", `${names[odd]} steht in ${small}. Wegen 1 ${target} = 10 ${small} teilst du die Maßzahl durch 10.`, [`${shown[odd]} = ${u(edges[odd], target)}`]),
          wk("Oberflächeninhalt", `Alle Kanten stehen in ${target}: O = 2 · a · b + 2 · a · c + 2 · b · c.`, [oText(a, b, c, target)]),
        ],
      ), hintRetry: `Nimm die Kante ${shown[odd]} und teile ihre Maßzahl durch 10. Dann steht sie in ${target}.` }],
    };
  }
  if (level === 2) {
    const target = pick(rng, ["cm", "dm"]);
    const big = LEN_SYMS[LEN_SYMS.indexOf(target) - 1];
    const small = nextSmaller(target);
    const vals = [pick(rng, [10, 20, 30]), randInt(rng, 3, 15), randInt(rng, 2, 9)];
    if (vals[1] === vals[0] || vals[1] === vals[2]) vals[1] += 1;
    const showOf = [u(vals[0] / 10, big), u(vals[1], target), u(vals[2] * 10, small)];
    const shownNum = [vals[0] / 10, vals[1], vals[2] * 10];
    const order = shuffle(rng, [0, 1, 2]);
    const E = order.map((k) => vals[k]);
    const S = order.map((k) => showOf[k]);
    const N = order.map((k) => shownNum[k]);
    const tenClash = E.includes(10) && !N.includes(10);
    const factorWord = tenClash ? "der Umrechnungszahl" : "10";
    const retryO = order[0] === 0
      ? `Kante ${names[0]} = ${S[0]} steht in ${big}. Multipliziere ihre Maßzahl mit ${factorWord}, dann steht sie in ${target}.`
      : order[0] === 1
        ? `Kante ${names[0]} = ${S[0]} steht schon in ${target}. Wandle dann die anderen beiden Kanten um.`
        : `Kante ${names[0]} = ${S[0]} steht in ${small}. Teile ihre Maßzahl durch ${factorWord}, dann steht sie in ${target}.`;
    return {
      steps: [{ ...step(
        `Berechne den Oberflächeninhalt in ${sq(target)}.`,
        [
          text(names.map((n, i) => `${n} = ${S[i]}`).join(", ")),
          text("in " + target + ": ", ...names.flatMap((n, i): Inline[] => [`${i ? ", " : ""}${n} = `, gapU(E[i], target, N[i] === E[i] ? [] : [toEdge(N[i], target, 0)])])),
          text("O = ", gapU(surface(E[0], E[1], E[2]), sq(target), [unitsMixed(surface(N[0], N[1], N[2]), 0), ...surfaceMistakes(E[0], E[1], E[2], cube(target), { half: 1, vol: 1, noSide: 1, noFront: 1, noBase: 1, sixAb: 1 })])),
        ],
        `Rechne alle Kanten in ${target} um: 1 ${big} = 10 ${target}, 10 ${small} = 1 ${target}.`,
        `${S.map((t, i) => `${t} = ${u(E[i], target)}`).join("; ")}; ${oText(E[0], E[1], E[2], target)}`,
        [
          wk("Kanten umrechnen", `Wandle jede Kante in ${target} um: 1 ${big} = 10 ${target} und 10 ${small} = 1 ${target}.`, S.map((t, i) => `${t} = ${u(E[i], target)}`)),
          wk("Oberflächeninhalt", `Alle Kanten stehen in ${target}.`, [oText(E[0], E[1], E[2], target)]),
        ],
      ), hintRetry: retryO }],
    };
  }
  // Stufe 3: Ergebnis in m² (Kanten in m und cm) oder mit Kommazahl
  if (rng() < 0.5) {
    // in dm rechnen, Ergebnis in m² (glatt)
    for (let i = 0; i < 200; i++) {
      const dm = [pick(rng, [10, 20, 30]), pick(rng, [5, 10, 15, 20]), pick(rng, [4, 5, 6, 8, 10])];
      if (new Set(dm).size < 3) continue;
      const O = surface(dm[0], dm[1], dm[2]);
      if (O % 100) continue;
      const show = dm.map((d) => (d % 10 === 0 ? u(d / 10, "m") : u(d * 10, "cm")));
      return {
        steps: [{ ...step(
          "Berechne den Oberflächeninhalt in m².",
          [text(names.map((n, k) => `${n} = ${show[k]}`).join(", ")), text("O = ", gapU(O / 100, "m²", [
            mk(O, "Das ist das Ergebnis in dm². 1 m² = 100 dm².", {
              why: "Du hast in dm gerechnet und das Ergebnis in dm² stehen lassen. Gefragt ist aber m².", rule: "Flächen: Hunderterschritte.", next: "Teile das Ergebnis in dm² durch die Umrechnungszahl für Flächen.",
              tag: "nicht umgerechnet", short: "Das Ergebnis steht noch in dm².", code: "k5.einheiten-nicht-umgerechnet", row: 2,
            }),
            mk(O / 10, "1 m² = 100 dm², nicht 10 dm².", {
              why: "Du hast mit dem Zehnerschritt umgerechnet. Der gilt für Längen. Bei Flächen ist der Schritt größer.", rule: "Längen: Zehnerschritte. Flächen: Hunderterschritte.", next: "Teile das Ergebnis in dm² durch die Umrechnungszahl für Flächen.",
              tag: "Umrechnungszahl 10", short: "Bei Flächen gilt der Hunderterschritt.", code: "k5.einheiten-faktor", row: 2,
            }),
          ]))],
          "Rechne alle Kanten in dm um: 1 m = 10 dm, 10 cm = 1 dm. Am Ende 100 dm² = 1 m².",
          `in dm: ${dm.join(", ")}; O = 2 · (${dm[0] * dm[1]} + ${dm[0] * dm[2]} + ${dm[1] * dm[2]}) dm² = ${fmt(O)} dm² = ${fmt(O / 100)} m²`,
          [
            wk("Kanten in dm", "Wandle alle Kanten in dm um: 1 m = 10 dm, 10 cm = 1 dm.", show.map((t, k) => `${t} = ${dm[k]} dm`)),
            wk("Oberfläche in dm²", "Berechne den Oberflächeninhalt mit den Kanten in dm.", [`2 · (${u(dm[0] * dm[1], "dm²")} + ${u(dm[0] * dm[2], "dm²")} + ${u(dm[1] * dm[2], "dm²")}) = ${u(O, "dm²")}`]),
            wk("In m²", "1 m² = 100 dm², also durch 100 teilen.", [`${fmt(O)} dm² = ${fmt(O / 100)} m²`]),
          ],
        ), hintRetry: `Rechne zuerst die Kanten in dm um. Erst danach bildest du die drei Flächenpaare und zählst sie zusammen.` }],
      };
    }
  }
  const target = pick(rng, ["mm", "cm"]);
  const big = LEN_SYMS[LEN_SYMS.indexOf(target) - 1];
  const vals = [pick(rng, [15, 25, 12, 35]), pick(rng, [10, 20, 30]), randInt(rng, 2, 9)];
  const show = [u(vals[0] / 10, big), u(vals[1] / 10, big), u(vals[2], target)];
  const shownNum = [vals[0] / 10, vals[1] / 10, vals[2]];
  const order = shuffle(rng, [0, 1, 2]);
  const firstBig = order.findIndex((k) => k < 2);
  const E = order.map((k) => vals[k]);
  const S = order.map((k) => show[k]);
  const N = order.map((k) => shownNum[k]);
  return {
    steps: [{ ...step(
      `Berechne den Oberflächeninhalt in ${sq(target)}.`,
      [text(names.map((n, k) => `${n} = ${S[k]}`).join(", ")), text("O = ", gapU(surface(E[0], E[1], E[2]), sq(target), [
        ...(Number.isInteger(surface(N[0], N[1], N[2])) ? [unitsMixed(surface(N[0], N[1], N[2]), 0)] : []),
        ...surfaceMistakes(E[0], E[1], E[2], cube(target), { half: 1, vol: 1, noSide: 1, noFront: 1, noBase: 1, sixAb: 1 }),
      ]))],
      `Rechne zuerst alle Kanten in ${target} um, dann gibt es keine Kommazahl mehr. 1 ${big} = 10 ${target}.`,
      `${S.map((t, k) => `${t} = ${u(E[k], target)}`).join("; ")}; ${oText(E[0], E[1], E[2], target)}`,
      [
        wk("Kanten umrechnen", `Wandle alle Kanten in ${target} um: 1 ${big} = 10 ${target}. So verschwindet das Komma.`, S.map((t, k) => `${t} = ${u(E[k], target)}`)),
        wk("Oberflächeninhalt", `Alle Kanten stehen in ${target}.`, [oText(E[0], E[1], E[2], target)]),
      ],
    ), hintRetry: `Wandle zuerst ${S[firstBig]} in ${target} um: ${u(E[firstBig], target)}. Wandle dann auch die anderen Kanten so um.` }],
  };
});

// oberflaeche-netz ---------------------------------------------------------------

const oberflaecheNetz = block("oberflaeche-netz", [1, 2, 3], (level, rng) => {
  const sym = pick(rng, ["cm", "dm", "mm"]);
  const [a, b, c] = distinct3(rng, 2, level === 1 ? 8 : 12);
  const O = surface(a, b, c);
  const rectAround = (value: number, row: number): Mistake => mk(value, "Nicht das umgebende Rechteck berechnen – nur die sechs Flächen des Netzes zählen.", {
    why: "Du hast das Rechteck berechnet, in das das Netz hineinpasst. Das Netz füllt es aber nicht ganz aus, in den Ecken bleibt Platz. Gefragt ist nur die Summe der sechs Flächen.",
    rule: "Der Oberflächeninhalt ist die Summe der sechs Rechtecke des Netzes.", next: "Berechne jedes Rechteck des Netzes einzeln und addiere sie.",
    tag: "Rechteck um das Netz", short: "Das ist das umgebende Rechteck, nicht das Netz.", code: "k5.netz-rechteck", row,
  });
  const oMistakes = (row: number) => [...surfaceMistakes(a, b, c, cube(sym), { half: row, vol: row, noSide: row, noFront: row, noBase: row, sixAb: row }), rectAround(2 * (b + a + b) * (b + c) / 2 * 2, row)];
  if (level === 1) {
    const dims: Record<NetFace, [number, number]> = { deck: [a, b], grund: [a, b], vorne: [a, c], hinten: [a, c], links: [b, c], rechts: [b, c] };
    const faceText = Object.fromEntries(NET_FACES.map((f) => [f, `${dims[f][0]} × ${dims[f][1]}`])) as Record<NetFace, string>;
    return {
      intro: [text(`Das Netz eines Quaders. In jeder Fläche stehen ihre Seitenlängen in ${sym}.`), netFigure(a, b, c, { faceText })],
      steps: [{ ...step(
        "Berechne den Oberflächeninhalt aus dem Netz.",
        [text("O = ", gapU(O, sq(sym), oMistakes(1)))],
        `Jede Fläche im Netz zeigt ihre Maße, zum Beispiel ${a} ${sym} × ${b} ${sym}. Wie oft kommt diese Fläche vor?`,
        oText(a, b, c, sym),
        [
          wk("Sechs Rechtecke", "Rechne den Flächeninhalt jedes Rechtecks im Netz aus. Gleich große Flächen gibt es zweimal.", [`${u(a, sym)} · ${u(b, sym)} = ${u(a * b, sq(sym))} (2-mal)`, `${u(a, sym)} · ${u(c, sym)} = ${u(a * c, sq(sym))} (2-mal)`, `${u(b, sym)} · ${u(c, sym)} = ${u(b * c, sq(sym))} (2-mal)`]),
          wk("Summe", "Addiere alle sechs Flächen.", [oText(a, b, c, sym)]),
        ],
      ), hintRetry: `Rechne zuerst ${a} ${sym} × ${b} ${sym}. Diese Fläche kommt zweimal vor, oben und unten.` }],
    };
  }
  if (level === 2) {
    const aEdge = pick(rng, [{ face: "hinten", side: "bottom" }, { face: "deck", side: "top" }] as { face: NetFace; side: NetSide }[]);
    const bEdge = pick(rng, [{ face: "links", side: "top" }, { face: "rechts", side: "bottom" }, { face: "deck", side: "left" }, { face: "grund", side: "right" }] as { face: NetFace; side: NetSide }[]);
    const cEdge = pick(rng, [{ face: "links", side: "left" }, { face: "rechts", side: "right" }, { face: "hinten", side: "right" }] as { face: NetFace; side: NetSide }[]);
    const net = netFigure(a, b, c, { edges: [{ ...aEdge, text: u(a, sym) }, { ...bEdge, text: u(b, sym) }, { ...cEdge, text: u(c, sym) }] });
    return {
      intro: [text("Das Netz eines Quaders. Nur drei Kanten sind beschriftet."), net],
      steps: [{ ...step(
        "Berechne den Oberflächeninhalt des Quaders.",
        [text("O = ", gapU(O, sq(sym), oMistakes(1)))],
        `Die Kante ${a} ${sym} liegt an mehreren Flächen an. Welche zweite Kante brauchst du dort?`,
        `Der Quader ist ${u(a, sym)} lang, ${u(b, sym)} breit und ${u(c, sym)} hoch. ${oText(a, b, c, sym)}`,
        [
          wk("Kanten erschließen", "Gleich lange Kanten liegen beim Falten aufeinander. So findest du für jede Fläche Länge und Breite.", [`Länge ${u(a, sym)}, Breite ${u(b, sym)}, Höhe ${u(c, sym)}`]),
          wk("Oberflächeninhalt", "Berechne die sechs Rechtecke und addiere.", [oText(a, b, c, sym)]),
        ],
      ), hintRetry: `Rechne zuerst eine Fläche: ${u(a, sym)} · ${u(b, sym)} = ${u(a * b, sq(sym))}. Sie kommt zweimal vor.` }],
    };
  }
  // Stufe 3: Gesamtmaße des Netzes gegeben – fehlende Kanten erschließen
  const W = 2 * b + a;
  const H = 2 * b + 2 * c;
  const net = netFigure(a, b, c, { dims: { width: u(W, sym), height: u(H, sym) }, edges: [{ face: "links", side: "top", text: u(b, sym) }] });
  return {
    intro: [text("Von diesem Quadernetz kennst du die Gesamtbreite, die Gesamthöhe und eine Kante."), net],
    steps: [
      { ...step(
        "Bestimme die fehlenden Kantenlängen des Quaders.",
        [
          text("Länge: ", gapU(a, sym, [mk(W - b, "Prüfe, wie oft die Breite in der Gesamtbreite steckt.", {
            why: "In der Gesamtbreite steckt die Breite zweimal: links und rechts neben der Länge. Du hast sie nur einmal abgezogen.", rule: "Gesamtbreite = Breite + Länge + Breite.", next: "Ziehe von der Gesamtbreite alle Breiten ab, die im Netz vorkommen.",
            tag: "Breite nur einmal abgezogen", short: "Die Breite kommt zweimal vor.", code: "k5.netz-breite", row: 0,
          })])),
          text("Höhe: ", gapU(c, sym, [
            mk(H - 2 * b, "Vergleiche noch einmal: Wie viele Höhen bleiben nach dem Abziehen übrig?", {
              why: "Nach dem Abziehen der beiden Breiten bleiben zwei Höhen übrig, denn Vorder- und Rückfläche liegen im Netz übereinander. Eine Höhe ist nur ein Teil davon.", rule: "Gesamthöhe = Breite + Höhe + Breite + Höhe.", next: "Überlege, wie viele Höhen im Rest stecken, und teile entsprechend.",
              tag: "nicht geteilt", short: "Im Rest stecken zwei Höhen.", code: "k5.netz-hoehe", row: 1,
            }),
            ...(Number.isInteger((H - b) / 2) ? [mk((H - b) / 2, "In der Gesamthöhe steckt die Breite zweimal.", {
              why: "In der Gesamthöhe steckt die Breite zweimal: bei der Deckfläche und bei der Grundfläche. Du hast sie nur einmal abgezogen.", rule: "Gesamthöhe = Breite + Höhe + Breite + Höhe.", next: "Ziehe alle Breiten ab, die in der Gesamthöhe vorkommen, und teile den Rest.",
              tag: "Breite nur einmal abgezogen", short: "Die Breite kommt zweimal vor.", code: "k5.netz-breite", row: 1,
            })] : []),
          ])),
        ],
        `Die Gesamtbreite ${W} ${sym} ist aus Länge und Breite zusammengesetzt. Kommt die Breite einmal oder zweimal vor?`,
        `Länge = ${W} − 2 · ${b} = ${a}; Höhe = (${H} − 2 · ${b}) : 2 = ${c}`,
        [
          wk("Länge", "Von der Gesamtbreite ziehst du die beiden Breiten ab.", [`${u(W, sym)} − 2 · ${u(b, sym)} = ${u(a, sym)}`]),
          wk("Höhe", "Von der Gesamthöhe ziehst du die beiden Breiten ab und teilst den Rest durch 2, weil zwei Höhen übrig sind.", [`(${u(H, sym)} − 2 · ${u(b, sym)}) : 2 = ${u(c, sym)}`]),
        ],
      ), hintRetry: `Beginne bei der Länge: Ziehe von der Gesamtbreite ${u(W, sym)} die Breite ${u(b, sym)} zweimal ab.` },
      { ...step(
        "Berechne den Oberflächeninhalt.",
        [text("O = ", gapU(O, sq(sym), [...oMistakes(3), rectAround(W * H, 3)]))],
        `Rechne zuerst Länge mal ${u(b, sym)}. Wie oft zählt diese Fläche in der Oberfläche?`,
        oText(a, b, c, sym),
        surfaceWorked(a, b, c, sym),
      ), hintRetry: `Rechne zuerst ${u(a, sym)} · ${u(b, sym)}. Diese Fläche gibt es oben und unten.` },
    ],
  };
});

// oberflaeche-wuerfel ----------------------------------------------------------

/**
 * Würfel in verschiedenen Einheiten nebeneinander in EINEM Bild (gleich groß gezeichnet, nicht maßstäblich zueinander – die Kanten
 * stehen dran); ein Bild statt Bildreihe, damit die Würfel und Maße am Handy groß genug bleiben
 */
/** Würfel nebeneinander: je ein Bild mit beschrifteter Kante, der Name als Bildunterschrift (Maß bleibt mittig unter der Kante) */
// am Handy untereinander: nebeneinander wären die Würfel nur etwa 120 px breit und ihre Kantenmaße kaum lesbar
const cubesRow = (items: { label: string; edge: string }[]): Content => keyless({ t: "figrow", items: items.map(({ label, edge }) => ({ label, content: solid([cube3(2, edge)]) })), phoneCols: 1 } as Content);

const oberflaecheWuerfel = block("oberflaeche-wuerfel", [1, 2, 3], (level, rng) => {
  if (level < 3) {
    const objs = sample(rng, CUBE_OBJECTS.filter((o) => (level === 1 ? o.range[0] <= 5 : o.range[1] >= 10 && o.range[0] <= 30)), 2);
    const NICE = [10, 11, 12, 13, 15, 20, 25, 30];
    let items: { o: (typeof CUBE_OBJECTS)[number]; a: number }[] = [];
    for (let attempt = 0; attempt < 50; attempt++) {
      items = (attempt === 0 ? objs : sample(rng, CUBE_OBJECTS.filter((o) => (level === 1 ? o.range[0] <= 5 : o.range[1] >= 10 && o.range[0] <= 30)), 2)).map((o) => {
        const nice = NICE.filter((v) => v >= o.range[0] && v <= o.range[1]);
        return { o, a: level === 1 ? randInt(rng, Math.max(1, o.range[0]), Math.min(5, o.range[1])) : pick(rng, nice.length ? nice : [10]) };
      });
      if (!(items[0].a === items[1].a && items[0].o.sym === items[1].o.sym)) break;
    }
    if (level === 1) {
      const { o, a } = items[0];
      const name = pick(rng, NAMES);
      const purpose = pick(rng, ["beklebt den Würfel rundherum mit Folie", "malt den Würfel rundherum an", "beklebt den Würfel rundherum mit Papier", "lackiert den Würfel rundherum"]);
      return {
        context: ctx("wuerfel-o", o.id),
        intro: [text(`${o.say(u(a, o.sym))} ${name} ${purpose}.`), solid([cube3(a, u(a, o.sym))])],
        steps: [{ ...step(
          "Berechne den Oberflächeninhalt des Würfels.",
          [text(`eine Fläche: ${a} · ${a} = `, gapU(a * a, sq(o.sym), [areaAdd(2 * a, 0), areaPerimeter(4 * a, 0)])), text("O = 6 · ", gapU(a * a, sq(o.sym)), " = ", gapU(6 * a * a, sq(o.sym), cubeSurfMistakes(a)))],
          `Eine Fläche ist ${a} ${o.sym} mal ${a} ${o.sym} groß. Wie viele solche Flächen umgeben den Würfel?`,
          `${a} · ${a} = ${a * a}; O = 6 · ${a * a} = ${6 * a * a}, also O = ${u(6 * a * a, sq(o.sym))}`,
          [
            wk("Eine Fläche", "Jede Seite des Würfels ist ein Quadrat mit der Kante a.", [`${u(a, o.sym)} · ${u(a, o.sym)} = ${u(a * a, sq(o.sym))}`]),
            wk("Sechs Flächen", "Ein Würfel hat sechs gleich große Quadrate.", [`6 · ${u(a * a, sq(o.sym))} = ${u(6 * a * a, sq(o.sym))}`, `O = ${u(6 * a * a, sq(o.sym))}`]),
          ],
        ), hintRetry: `Rechne zuerst eine Seitenfläche: ${a} · ${a}. Danach nimmst du sie sechsmal.` }],
      };
    }
    const surfCubeRetry = (() => {
      const answers = [6 * items[0].a ** 2, 6 * items[1].a ** 2];
      const idx = [0, 1].find((i) => !answers.includes(items[i].a ** 2));
      if (idx === undefined) return `Beim ersten Würfel: ${items[0].a} · ${items[0].a}. Zähle dann die sechs Flächen.`;
      const it = items[idx];
      return `Beim ${idx === 0 ? "ersten" : "zweiten"} Würfel: ${it.a} · ${it.a} = ${it.a ** 2} ${sq(it.o.sym)}. Zähle dann, wie viele solche Flächen der Würfel hat.`;
    })();
    return {
      context: ctx("wuerfel-o", items[0].o.id),
      steps: [{ ...step(
        "Berechne den Oberflächeninhalt der Würfel.",
        [cubesRow(items.map(({ o, a }) => ({ label: o.label, edge: u(a, o.sym) }))), ...items.map(({ o, a }) => text(`${o.label}, a = ${u(a, o.sym)}: O = `, gapU(6 * a * a, sq(o.sym), cubeSurfMistakes(a))))],
        "O = 6 · a · a. Rechne erst a · a, dann mal 6.",
        items.map(({ o, a }) => `6 · ${u(a, o.sym)} · ${u(a, o.sym)} = ${u(6 * a * a, sq(o.sym))}`).join(" | "),
        [
          wk("Formel", "Ein Würfel hat sechs gleich große Quadrate: O = 6 · a · a.", ["O = 6 · a · a"]),
          wk("Rechnen", "Rechne erst a · a, dann mal 6.", items.map(({ o, a }) => `6 · ${u(a, o.sym)} · ${u(a, o.sym)} = ${u(6 * a * a, sq(o.sym))}`)),
        ],
      ), hintRetry: surfCubeRetry }],
    };
  }
  // Stufe 3: Kante in anderer Einheit (z. B. 0,5 dm)
  const cases: { shown: string; sn: number; a: number; sym: string }[] = [
    { shown: "0,5 dm", sn: 0.5, a: 5, sym: "cm" }, { shown: "1,5 dm", sn: 1.5, a: 15, sym: "cm" }, { shown: "0,3 m", sn: 0.3, a: 3, sym: "dm" }, { shown: "1,2 dm", sn: 1.2, a: 12, sym: "cm" },
    { shown: "2,5 cm", sn: 2.5, a: 25, sym: "mm" }, { shown: "0,8 cm", sn: 0.8, a: 8, sym: "mm" }, { shown: "0,4 m", sn: 0.4, a: 4, sym: "dm" }, { shown: "1,1 m", sn: 1.1, a: 11, sym: "dm" },
    { shown: "0,2 m", sn: 0.2, a: 20, sym: "cm" }, { shown: "0,7 dm", sn: 0.7, a: 7, sym: "cm" }, { shown: "30 mm", sn: 30, a: 3, sym: "cm" }, { shown: "90 cm", sn: 90, a: 9, sym: "dm" },
  ];
  const two = sample(rng, cases, 2);
  const notConv = (cs: (typeof cases)[number]): Mistake => mk(cs.sn, `Rechne die Kante zuerst in ${cs.sym} um.`, {
    why: `Du hast die Maßzahl der Angabe übernommen. Die Kante steht aber nicht in ${cs.sym}, also ändert sich die Maßzahl beim Umrechnen.`, rule: "Größere Einheit: Maßzahl wird beim Umrechnen größer. Kleinere Einheit: Maßzahl wird kleiner.", next: `Wandle die Kante in ${cs.sym} um. Dann gibt es keine Kommazahl mehr.`,
    tag: "nicht umgerechnet", short: `Die Kante wurde nicht in ${cs.sym} umgerechnet.`, code: "k5.einheiten-nicht-umgerechnet", row: 0,
  });
  const convUp = two[0].a >= two[0].sn;
  const conv = Math.round(convUp ? two[0].a / two[0].sn : two[0].sn / two[0].a);
  return {
    steps: [{ ...step(
      "Berechne den Oberflächeninhalt der beiden Würfel. Rechne zuerst die Kante um.",
      [cubesRow(two.map((cs, i) => ({ label: `Würfel ${i + 1}`, edge: cs.shown }))), ...two.flatMap((cs) => [
        // decimal: Die typische Fehlerzahl (z. B. 0,5) muss eingebbar bleiben – darauf zielt der Block.
        text(`a = ${cs.shown} = `, gapU(cs.a, cs.sym, [notConv(cs)], { decimal: true })),
        text("O = ", gapU(6 * cs.a * cs.a, sq(cs.sym), [
          mk(6 * cs.sn * cs.sn, `Rechne die Kante zuerst in ${cs.sym} um.`, {
            why: "Du hast mit der Maßzahl der ursprünglichen Angabe gerechnet. Die Einheit der Fläche passt dann nicht zur Kante.", rule: "Zuerst die Kante in die verlangte Einheit umrechnen, dann rechnen.", next: `Rechne mit der Kante in ${cs.sym}.`,
            tag: "nicht umgerechnet", short: "Die Kante war nicht umgerechnet.", code: "k5.einheiten-nicht-umgerechnet", row: 0,
          }),
          ...cubeSurfMistakes(cs.a),
        ], { decimal: true })),
      ])],
      `Zum Beispiel ${two[0].shown}: Wandle die Kante vor dem Rechnen in die kleinere Einheit um.`,
      two.map((cs) => `a = ${cs.shown} = ${u(cs.a, cs.sym)}; O = 6 · ${cs.a} · ${cs.a} = ${fmt(6 * cs.a * cs.a)} ${sq(cs.sym)}`).join(" | "),
      [
        wk("Kanten umrechnen", "Rechne jede Kante in die kleinere Einheit um. So gibt es keine Kommazahl.", two.map((cs) => `${cs.shown} = ${u(cs.a, cs.sym)}`)),
        wk("Oberflächeninhalt", "Ein Würfel hat sechs gleich große Quadrate: O = 6 · a · a.", two.map((cs) => `6 · ${u(cs.a, cs.sym)} · ${u(cs.a, cs.sym)} = ${u(6 * cs.a * cs.a, sq(cs.sym))}`)),
      ],
    ), hintRetry: `Wandle zuerst ${two[0].shown} um: ${convUp ? `multipliziere die Maßzahl mit ${conv}` : `teile die Maßzahl durch ${conv}`}. Danach setzt du die Kante in die Formel ein.` }],
  };
});

// oberflaeche-wuerfel-rueckwaerts ------------------------------------------------

const oberflaecheWuerfelRueckwaerts = block("oberflaeche-wuerfel-rueckwaerts", [1, 2, 3], (level, rng) => {
  const name = pick(rng, NAMES);
  const ctxs: { id: string; t: (o: string) => string; sym: string; range: [number, number] }[] = [
    { id: "folie", t: (o) => `${name} beklebt einen Holzwürfel ganz mit Folie. Dafür braucht ${name} genau ${o} Folie.`, sym: "cm", range: [1, 12] },
    { id: "farbe", t: (o) => `${name} streicht eine würfelförmige Kiste rundherum an. Die angestrichene Fläche ist ${o} groß.`, sym: "dm", range: [2, 9] },
    { id: "papier", t: (o) => `Für ein würfelförmiges Geschenk braucht man ohne Überlappen ${o} Geschenkpapier.`, sym: "dm", range: [1, 4] },
    { id: "papier-cm", t: (o) => `Für ein würfelförmiges Geschenk braucht man ohne Überlappen ${o} Geschenkpapier.`, sym: "cm", range: [10, 30] },
    { id: "netz", t: (o) => `Das Würfelnetz aus Pappe von ${name} hat den Flächeninhalt ${o}.`, sym: "cm", range: [1, 12] },
    { id: "glas", t: (o) => `Ein würfelförmiger Glaskasten besteht aus ${o} Glas (alle sechs Seiten).`, sym: "dm", range: [2, 6] },
    { id: "stoff", t: (o) => `Ein Sitzwürfel wird rundherum mit ${o} Stoff bezogen.`, sym: "dm", range: [3, 5] },
    { id: "kunst", t: (o) => `Ein Würfel im Park wird rundherum bemalt. Die bemalte Fläche ist ${o} groß.`, sym: "m", range: [1, 3] },
    { id: "perle", t: (o) => `Eine würfelförmige Perle wird vergoldet. Die vergoldete Fläche ist ${o} groß.`, sym: "mm", range: [3, 12] },
  ];
  const values = level === 1 ? [1, 2, 3] : level === 2 ? [4, 5, 6, 7, 8, 9, 10] : [11, 12, 15, 20, 25, 30];
  const fitting = ctxs.filter((c) => values.some((v) => v >= c.range[0] && v <= c.range[1]));
  let c = pick(rng, fitting);
  let sym = c.sym;
  let a = pick(rng, values.filter((v) => v >= c.range[0] && v <= c.range[1]));
  let O = 6 * a * a;
  let shownO = u(O, sq(sym));
  let note = "";
  let unitNote = "";
  const extra: Mistake[] = [];
  if (level === 3 && rng() < 0.5) {
    // Einheitenwechsel: Oberfläche in der größeren Einheit, Kante in der kleineren gefragt; Gegenstand passt zur Größe
    const cases: { o: string; a: number; sym: string; n: string; ids: string[] }[] = [
      { o: "6 dm²", a: 10, sym: "cm", n: "6 dm² = 600 cm²", ids: ["folie", "papier-cm", "netz"] }, { o: "24 dm²", a: 20, sym: "cm", n: "24 dm² = 2400 cm²", ids: ["folie", "papier-cm", "netz", "farbe"] },
      { o: "54 dm²", a: 30, sym: "cm", n: "54 dm² = 5400 cm²", ids: ["papier-cm", "netz", "farbe", "stoff"] }, { o: "6 m²", a: 10, sym: "dm", n: "6 m² = 600 dm²", ids: ["kunst", "farbe"] },
      { o: "150 cm²", a: 50, sym: "mm", n: "150 cm² = 15 000 mm²", ids: ["folie", "netz"] }, { o: "24 m²", a: 20, sym: "dm", n: "24 m² = 2400 dm²", ids: ["kunst"] },
      { o: "96 dm²", a: 40, sym: "cm", n: "96 dm² = 9600 cm²", ids: ["farbe", "stoff", "papier-cm", "glas"] }, { o: "24 cm²", a: 20, sym: "mm", n: "24 cm² = 2400 mm²", ids: ["folie", "netz"] },
    ];
    const cs = pick(rng, cases);
    const wantId = pick(rng, cs.ids);
    c = ctxs.find((x) => x.id === wantId)!;
    a = cs.a; sym = cs.sym; O = 6 * a * a; shownO = cs.o; note = cs.n + "; "; unitNote = cs.n;
    extra.push(mk(a / 10, `Das ist die Kante in der größeren Einheit. Gefragt ist ${sym}.`, {
      why: `Diese Kante passt zur größeren Einheit der Angabe. Gefragt ist aber ${sym}, und in der kleineren Einheit ist die Maßzahl größer.`, rule: "Größere Einheit: kleinere Maßzahl. Kleinere Einheit: größere Maßzahl.", next: `Wandle die Kante am Ende in ${sym} um.`,
      tag: "Einheit nicht umgerechnet", short: `Die Kante steht noch nicht in ${sym}.`, code: "k5.einheiten-nicht-umgerechnet", row: 2,
    }));
  }
  const off = unitNote ? 1 : 0;
  const worked: WorkedLine[] = [
    ...(unitNote ? [wk("Einheit anpassen", `Rechne die Oberfläche in die Einheit der gesuchten Kante um (${sq(sym)}). Flächen: Hunderterschritte.`, [unitNote])] : []),
    wk("Eine Seitenfläche", "Der Würfel hat sechs gleich große Seitenflächen: Oberfläche durch 6.", [`${u(O, sq(sym))} : 6 = ${u(a * a, sq(sym))}`]),
    wk("Kante", "Die Seitenfläche ist ein Quadrat. Gesucht ist die Zahl, die mit sich selbst malgenommen die Fläche ergibt.", [`${u(a, sym)} · ${u(a, sym)} = ${u(a * a, sq(sym))}`, `a = ${u(a, sym)}`]),
  ];
  return {
    context: ctx("rueckwaerts", c.id),
    // Würfel und sein Netz: sechs gleiche Quadrate, eine Seitenfläche markiert (ohne Maße – die Kante ist gesucht)
    // Netz genau von vorn (Quadrate rechtwinklig); kurze Unterschrift, damit beide am Handy auf einer Höhe stehen
    intro: [text(c.t(shownO)), keyless({ t: "figrow", items: [
      { label: "Würfel", content: solid([cube3(1)]) },
      { label: "Würfelnetz", content: solid([{ shape: "net", of: { body: "cube", a: 1 }, layout: 4, faceMarks: [2], upright: true }], { view: { az: 0, el: 0 }, rotatable: false }) },
    ] } as Content)],
    steps: [{ ...step(
      `Wie groß ist eine Seitenfläche des Würfels, und wie lang ist eine Kante?${note ? ` Rechne in ${sq(sym)} und ${sym}.` : ""}`,
      [
        text("eine Seitenfläche: ", gapU(a * a, sq(sym), [
          mk(O, "Das ist die ganze Oberfläche. Gefragt ist eine einzelne Seitenfläche.", {
            why: "Die Oberfläche besteht aus sechs gleich großen Quadraten. Du hast alle sechs zusammen genommen.", rule: "Eine Seitenfläche = Oberfläche : 6.", next: "Teile die Oberfläche durch 6.",
            tag: "Oberfläche statt Seitenfläche", short: "Das ist die ganze Oberfläche.", code: "k5.rueckwaerts-ganz", row: off,
          }),
          ...(Number.isInteger(O / 4) ? [mk(O / 4, "Ein Würfel hat sechs Seitenflächen, nicht vier.", {
            why: "Du hast die Oberfläche durch 4 geteilt. Ein Würfel hat aber sechs gleich große Seitenflächen.", rule: "Würfel: 6 gleich große Quadrate, also Seitenfläche = Oberfläche : 6.", next: "Teile die Oberfläche durch die Zahl aller Seitenflächen.",
            tag: "durch 4 statt durch 6", short: "Ein Würfel hat sechs Flächen.", code: "k5.rueckwaerts-vier", row: off,
          })] : []),
          ...(note && Number.isInteger((a * a) / 100) ? [mk((a * a) / 100, "Rechne die Oberfläche zuerst in die kleinere Einheit um.", {
            why: "Du hast die Oberfläche nicht in die kleinere Einheit umgerechnet. Flächeneinheiten wechseln im Hunderterschritt.", rule: "Flächen: Hunderterschritte.", next: "Wandle die Oberfläche zuerst in die Einheit der gesuchten Kante um.",
            tag: "nicht umgerechnet", short: "Die Oberfläche musste zuerst umgerechnet werden.", code: "k5.einheiten-nicht-umgerechnet", row: 0,
          })] : []),
        ])),
        text("Kantenlänge: a = ", gapU(a, sym, [
          mk(a * a, "Das ist die Seitenfläche. Gesucht ist die Kantenlänge.", {
            why: "Du hast die Seitenfläche mit der Kante verwechselt. Die Kante ist die Zahl, die mit sich selbst malgenommen die Seitenfläche ergibt.", rule: "Seitenfläche = Kante · Kante.", next: "Probiere Zahlen aus: Welche Zahl mit sich selbst malgenommen ergibt den Flächeninhalt der Seite?",
            tag: "Fläche statt Kante", short: "Das ist die Fläche, nicht die Kante.", code: "k5.rueckwaerts-flaeche", row: 1 + off,
          }),
          ...(Number.isInteger((a * a) / 2) ? [mk((a * a) / 2, "Gesucht ist die Zahl, die mit sich selbst malgenommen den Flächeninhalt einer Seite ergibt.", {
            why: "Du hast den Flächeninhalt halbiert. Die Kante ist aber nicht die Hälfte der Fläche, sondern die Zahl, die mit sich selbst malgenommen die Fläche ergibt.", rule: "Seitenfläche = Kante · Kante.", next: "Probiere Zahlen aus: Welche Zahl mit sich selbst malgenommen ergibt den Flächeninhalt der Seite?",
            tag: "halbiert statt Wurzel", short: "Die Kante ist nicht die Hälfte der Fläche.", code: "k5.rueckwaerts-halb", row: 1 + off,
          })] : []),
          ...(Number.isInteger((a * a) / 4) ? [mk((a * a) / 4, "Die Seitenfläche ist ein Quadrat: a · a, nicht 4 · a.", {
            why: "Du hast so gerechnet, als wäre die Seitenfläche der Umfang (4 · Kante). Die Seitenfläche ist aber Kante mal Kante.", rule: "Seitenfläche = Kante · Kante.", next: "Suche die Zahl, die mit sich selbst malgenommen den Flächeninhalt der Seite ergibt.",
            tag: "Umfang statt Fläche", short: "Die Fläche ist a · a, nicht 4 · a.", code: "k5.rueckwaerts-umfang", row: 1 + off,
          })] : []),
          ...extra,
        ])),
      ],
      unitNote
        ? `Die Kante soll in ${sym} stehen. Rechne zuerst ${shownO} in ${sq(sym)} um.`
        : "Ein Würfel hat 6 gleich große Seitenflächen: Oberfläche : 6. Die Seitenfläche ist ein Quadrat: Welche Zahl mal sich selbst ergibt ihren Flächeninhalt?",
      `${note}${fmt(O)} : 6 = ${fmt(a * a)} ${sq(sym)}; ${a} · ${a} = ${fmt(a * a)}, also a = ${u(a, sym)}`,
      worked,
    ), hintRetry: unitNote
      ? `Umrechnung: ${unitNote}. Teile danach das Ergebnis durch 6.`
      : `Teile zuerst die Oberfläche ${shownO} auf die sechs Seitenflächen auf. Danach suchst du die Zahl, deren Quadrat die Seitenfläche ergibt.` }],
  };
});

// oberflaeche-rechenwege ---------------------------------------------------------

const oberflaecheRechenwege = block("oberflaeche-rechenwege", [1, 2, 3], (level, rng) => {
  const sym = pick(rng, ["cm", "dm", "m"]);
  const [a, b, c] = distinct3(rng, 2, 9);
  const O = surface(a, b, c);
  const fig = cuboidFigure(a, b, c, { a: u(a, sym), b: u(b, sym), c: u(c, sym) });
  const right = [
    `2 · (${a} · ${b} + ${a} · ${c} + ${b} · ${c})`,
    `2 · ${a} · ${b} + 2 · ${a} · ${c} + 2 · ${b} · ${c}`,
    `2 · ${a} · ${b} + (2 · ${a} + 2 · ${b}) · ${c}`,
    `2 · ${a} · ${b} + 2 · (${a} + ${b}) · ${c}`,
  ];
  // falsche Rechnungen mit ihrem Wert und ihrer Fehlerkarte; Rechnungen mit dem Wert O gelten als richtig und fallen weg
  const rule = "Der Quader hat sechs Flächen. Je zwei gegenüberliegende sind gleich groß.";
  const wrongAll: { t: string; v: number; card: Spec }[] = [
    { t: `${a} · ${b} + ${a} · ${c} + ${b} · ${c}`, v: a * b + a * c + b * c, card: { message: "Hier fehlt das Verdoppeln.", why: "In dieser Rechnung kommt jede der drei Flächenarten nur einmal vor. Am Quader gibt es jede Fläche aber zweimal.", rule, next: "Prüfe, ob alle sechs Flächen vorkommen: oben, unten, vorne, hinten, links, rechts.", tag: "Fläche nur einmal gezählt", short: "Jede Fläche kommt zweimal vor.", code: "k5.o-einmal", row: 0 } },
    { t: `2 · ${a} · ${b} · ${c}`, v: 2 * a * b * c, card: { message: "Das ist ein doppeltes Volumen.", why: "Länge mal Breite mal Höhe ist das Volumen. Der Oberflächeninhalt besteht aus Rechtecken, die je nur von zwei Kanten begrenzt werden.", rule, next: "Suche eine Rechnung, in der jeweils nur zwei Kanten multipliziert werden.", tag: "Volumen statt Oberfläche", short: "Drei Kanten malgenommen ergibt ein Volumen.", code: "k5.o-volumen", row: 0 } },
    { t: `2 · ${a} · ${b} + 2 · ${a} · ${c} + ${b} · ${c}`, v: 2 * a * b + 2 * a * c + b * c, card: { message: "Eine Fläche wird nur einmal gezählt.", why: "Bei zwei Flächenarten wird verdoppelt, bei der dritten nicht. Auch die Seitenflächen links und rechts gibt es zweimal.", rule, next: "Prüfe bei jeder Flächenart, ob sie zweimal gezählt wird.", tag: "Fläche vergessen", short: "Eine Fläche wird nur einmal gezählt.", code: "k5.o-vergessen", row: 0 } },
    { t: `6 · ${a} · ${b}`, v: 6 * a * b, card: { message: "Die Flächen sind nicht alle gleich groß.", why: "Sechs gleich große Flächen gibt es nur beim Würfel. Beim Quader sind Boden, Vorderseite und Seite verschieden groß.", rule, next: "Rechne die drei verschiedenen Flächen einzeln.", tag: "alle Flächen gleich groß", short: "Die Flächen sind nicht alle gleich groß.", code: "k5.o-sechsmal", row: 0 } },
    { t: `2 · (${a} + ${b} + ${c})`, v: 2 * (a + b + c), card: { message: "Das zählt Kantenlängen, keine Flächen.", why: "Die Kanten zusammenzuzählen ergibt eine Länge. Der Oberflächeninhalt ist eine Fläche und braucht Produkte aus zwei Kanten.", rule, next: "Suche eine Rechnung mit Produkten aus zwei Kanten.", tag: "Kanten addiert", short: "Kanten addieren gibt eine Länge, keine Fläche.", code: "k5.vol-add", row: 0 } },
    { t: `${a} · ${b} + (2 · ${a} + 2 · ${b}) · ${c}`, v: a * b + (2 * a + 2 * b) * c, card: { message: "Grund- und Deckfläche sind hier nur einmal gezählt.", why: "Der Mantel (vier Seitenflächen) ist richtig, aber vom Boden fehlt die Deckfläche. Es gibt zwei gleiche Flächen, unten und oben.", rule, next: "Prüfe, ob Grund- und Deckfläche beide vorkommen.", tag: "Fläche vergessen", short: "Die Deckfläche fehlt.", code: "k5.o-vergessen", row: 0 } },
    { t: `(${a} + ${b}) · ${c} + 2 · ${a} · ${b}`, v: (a + b) * c + 2 * a * b, card: { message: "Vom Mantel ist nur die Hälfte gezählt.", why: "Der Mantel besteht aus vier Seitenflächen. Länge plus Breite mal Höhe erfasst nur zwei davon.", rule, next: "Prüfe, ob alle vier Seitenflächen vorkommen: der Umfang der Grundfläche mal die Höhe.", tag: "Fläche vergessen", short: "Zwei Seitenflächen fehlen.", code: "k5.o-vergessen", row: 0 } },
  ].filter((w) => w.v !== O);
  const cardOf = new Map(wrongAll.map((w) => [w.t, w.card]));
  const wrong = wrongAll.map((w) => w.t);
  const E = (x: number) => u(x, sym);
  const rightU = [
    `2 · (${E(a)} · ${E(b)} + ${E(a)} · ${E(c)} + ${E(b)} · ${E(c)})`,
    `2 · ${E(a)} · ${E(b)} + 2 · ${E(a)} · ${E(c)} + 2 · ${E(b)} · ${E(c)}`,
    `2 · ${E(a)} · ${E(b)} + (2 · ${E(a)} + 2 · ${E(b)}) · ${E(c)}`,
    `2 · ${E(a)} · ${E(b)} + 2 · (${E(a)} + ${E(b)}) · ${E(c)}`,
  ];
  const workedFor = (list: string[], intro: string): WorkedLine[] => [
    wk("Alle sechs Flächen", intro),
    wk("Richtige Rechnungen", "Diese Rechnungen ergeben den Oberflächeninhalt.", list.map((t) => `${rightU[right.indexOf(t)] ?? t} = ${u(O, sq(sym))}`)),
  ];
  if (level === 1) {
    const node = choice(rng, [right[0]], sample(rng, wrong.slice(0, 5), 3));
    return {
      intro: [fig],
      steps: [step(
        "Mit welcher Rechnung bekommst du den Oberflächeninhalt?",
        [withCards(node, (option) => cardOf.get(option) ?? null)],
        `Je zwei Flächen sind gleich groß, zum Beispiel ${a} ${sym} mal ${b} ${sym}. Welche Rechnung erfasst beide?`,
        `O = ${right[0]} = ${fmt(O)} ${sq(sym)}`,
        workedFor([right[0]], "Zähle: oben und unten, vorne und hinten, links und rechts. Die richtige Rechnung erfasst alle sechs genau einmal."),
      )],
    };
  }
  if (level === 2) {
    const U = 2 * a + 2 * b;
    return {
      intro: [text("Frida rechnet so: Die vier Seitenflächen bilden zusammen einen Streifen (den Mantel). Er ist so lang wie der Umfang der Grundfläche und so hoch wie der Quader."), fig],
      steps: [{ ...step(
        "Ergänze Fridas Rechenweg.",
        [
          text(`Umfang der Grundfläche: 2 · ${a} + 2 · ${b} = `, gapU(U, sym, [
            mk(a * b, "Das ist der Flächeninhalt der Grundfläche. Gesucht ist ihr Umfang.", {
              why: "Länge mal Breite ist der Flächeninhalt. Der Umfang ist die Länge des Randes, also die Summe aller vier Seiten.", rule: "Umfang eines Rechtecks: 2 · Länge + 2 · Breite.", next: "Rechne, was im Term davor steht, aber addiere die vier Seiten.",
              tag: "Fläche statt Umfang", short: "Länge mal Breite ist die Fläche, nicht der Umfang.", code: "k5.rechenwege-umfang", row: 0,
            }),
            mk(a + b, "Der Umfang besteht aus vier Seiten: 2 · a + 2 · b.", {
              why: "Du hast nur zwei Seiten addiert. Das Rechteck hat vier Seiten, jede Länge und jede Breite kommt zweimal vor.", rule: "Umfang eines Rechtecks: 2 · Länge + 2 · Breite.", next: "Rechne den Term genau so, wie er dasteht.",
              tag: "Umfang halb", short: "Der Umfang hat vier Seiten.", code: "k5.rechenwege-halb", row: 0,
            }),
          ])),
          text("Mantel: ", gapU(U, sym), ` · ${u(c, sym)} = `, gapU(U * c, sq(sym), [mk(U + c, "Der Mantel ist ein Rechteck: Umfang mal Höhe.", {
            why: "Du hast Umfang und Höhe addiert. Der abgewickelte Mantel ist ein Rechteck, sein Flächeninhalt ist Länge mal Breite.", rule: "Flächeninhalt eines Rechtecks = Länge · Breite.", next: "Nimm den Umfang mal die Höhe.",
            tag: "addiert statt multipliziert", short: "Umfang und Höhe werden multipliziert.", code: "k5.flaeche-add", row: 1,
          })])),
          text(`Grund- und Deckfläche: 2 · ${a} · ${b} = `, gapU(2 * a * b, sq(sym), [onlyOnce(a * b, "Grund- und Deckfläche", 2)])),
          text("O = ", gapU(O, sq(sym), surfaceMistakes(a, b, c, cube(sym), { half: 3, vol: 3, noSide: 3, noFront: 3, noBase: 2, sixAb: 3 }))),
        ],
        `Wickle die vier Seitenwände ab: Länge ${a} ${sym}, Breite ${b} ${sym}, Höhe ${c} ${sym}. Welches Rechteck entsteht?`,
        `U = ${U} ${sym}; Mantel = ${U} · ${c} = ${U * c} ${sq(sym)}; 2 · ${a} · ${b} = ${2 * a * b} ${sq(sym)}; O = ${fmt(O)} ${sq(sym)}`,
        [
          wk("Umfang der Grundfläche", "Der Umfang ist die Summe aller vier Seiten der Grundfläche.", [`2 · ${u(a, sym)} + 2 · ${u(b, sym)} = ${u(U, sym)}`]),
          wk("Mantel", "Die vier Seitenflächen abgewickelt ergeben ein Rechteck: Umfang mal Höhe.", [`${u(U, sym)} · ${u(c, sym)} = ${u(U * c, sq(sym))}`]),
          wk("Grund- und Deckfläche", "Beide sind Länge mal Breite.", [`2 · ${u(a, sym)} · ${u(b, sym)} = ${u(2 * a * b, sq(sym))}`]),
          wk("Alles zusammen", "Mantel plus Grund- und Deckfläche.", [`${u(U * c, sq(sym))} + ${u(2 * a * b, sq(sym))} = ${u(O, sq(sym))}`, `O = ${u(O, sq(sym))}`]),
        ],
      ), hintRetry: `Rechne zuerst 2 · ${a} = ${2 * a} und 2 · ${b} = ${2 * b}. Addiere die beiden Ergebnisse.` }],
    };
  }
  const correct = sample(rng, right, randInt(rng, 2, 3));
  const node = choice(rng, correct, sample(rng, wrong, 6 - correct.length));
  return {
    intro: [fig],
    steps: [step(
      "Welche Rechnungen ergeben den Oberflächeninhalt des Quaders? Wähle alle richtigen aus.",
      [withCards(node, (option, ok) => ok
        ? { message: "Hast du alle richtigen Rechnungen gefunden?", why: "Es gibt mehrere richtige Wege. Prüfe jede Rechnung: Kommen alle sechs Flächen genau einmal vor?", rule, next: "Gehe die Rechnungen der Reihe nach durch und zähle bei jeder die sechs Flächen.", tag: "richtige Rechnung übersehen", short: "Eine richtige Rechnung fehlt.", code: "k5.rechenwege-uebersehen", row: 1 }
        : cardOf.get(option) ?? null)],
      `Zähle bei jeder Rechnung die Flächen: ${a} ${sym} mal ${b} ${sym} muss zweimal vorkommen.`,
      `O = ${fmt(O)} ${sq(sym)}. Richtig: ${correct.join(" | ")}`,
      workedFor(correct, "Prüfe bei jeder Rechnung, ob alle sechs Flächen genau einmal vorkommen, oder rechne sie aus."),
    )],
  };
});

// oberflaeche-fehler -------------------------------------------------------------

const O_REASONS = [
  "Die Einheiten wurden nicht angeglichen.",
  "Jede Fläche wurde nur einmal gezählt (mal 2 vergessen).",
  "Eine Fläche wurde vergessen.",
  "Es wurde das Volumen berechnet.",
];

function surfaceCalc(rng: Rng, forceWrong: boolean | null, name: string, reasons = [0, 1, 2, 3]): { line: string; ok: boolean; reason: number; correct: string; answer: number; unit: string; shown: number } {
  const ok = forceWrong === null ? rng() < 0.5 : !forceWrong;
  const reason = ok ? -1 : pick(rng, reasons);
  const sym = pick(rng, ["cm", "dm", "m"]);
  const [a, b, c] = distinct3(rng, 2, 9);
  if (reason === 0) {
    // eine Kante in der kleineren Einheit, Maßzahl ohne Umrechnen verwendet (wie Kai im Buch)
    const small = nextSmaller(sym);
    const shownC = c * 10;
    const w = surface(a, b, shownC);
    return {
      line: `${name} (a = ${u(a, sym)}, b = ${u(b, sym)}, c = ${u(shownC, small)}): O = 2 · ${a} · ${b} + 2 · ${a} · ${shownC} + 2 · ${b} · ${shownC} = ${u(w, sq(sym))}`,
      ok: false, reason, correct: `c = ${u(c, sym)}; ${oText(a, b, c, sym)}`, answer: surface(a, b, c), unit: sq(sym), shown: w,
    };
  }
  const O = surface(a, b, c);
  const head = `${name} (a = ${u(a, sym)}, b = ${u(b, sym)}, c = ${u(c, sym)}): O = `;
  const correct = oText(a, b, c, sym);
  if (ok) return { line: head + `2 · ${a} · ${b} + 2 · ${a} · ${c} + 2 · ${b} · ${c} = ${u(O, sq(sym))}`, ok: true, reason: -1, correct, answer: O, unit: sq(sym), shown: O };
  if (reason === 1) return { line: head + `${a} · ${b} + ${a} · ${c} + ${b} · ${c} = ${u(O / 2, sq(sym))}`, ok: false, reason, correct, answer: O, unit: sq(sym), shown: O / 2 };
  if (reason === 2) return { line: head + `2 · ${a} · ${b} + 2 · ${a} · ${c} + ${b} · ${c} = ${u(O - b * c, sq(sym))}`, ok: false, reason, correct, answer: O, unit: sq(sym), shown: O - b * c };
  return { line: head + `${a} · ${b} · ${c} = ${u(a * b * c, sq(sym))}`, ok: false, reason: 3, correct, answer: O, unit: sq(sym), shown: a * b * c };
}

const oberflaecheFehler = block("oberflaeche-fehler", [1, 2, 3], (level, rng) => {
  const name = pick(rng, NAMES);
  const rule = "Prüfe beim Oberflächeninhalt: alle Kanten in derselben Einheit, jede Fläche zweimal, alle sechs Flächen, Flächeninhalt statt Volumen.";
  const checks = [
    "ob eine Kante in einer anderen Einheit steht als die übrigen",
    "ob jede Fläche nur einmal gezählt wird (mal 2 vergessen)",
    "ob eine ganze Flächenart fehlt",
    "ob das Volumen statt der Fläche berechnet wird",
  ];
  if (level === 1) {
    const cs = surfaceCalc(rng, null, name);
    const verdict = selWith(RICHTIG_FALSCH, cs.ok ? 0 : 1, (_o, i) => i === 0
      ? { message: "Prüfe die Rechnung noch einmal genau.", why: "Du hast die Rechnung für richtig gehalten. Prüfe: Einheiten, mal 2, alle sechs Flächen und ob eine Fläche berechnet wird.", rule, next: "Gehe die vier Prüffragen der Reihe nach durch und zähle die Flächen in der Rechnung.", tag: "Fehler übersehen", short: "Einheiten, mal 2, sechs Flächen und Flächeninhalt prüfen.", code: "k5.fehler-uebersehen", row: 0 }
      : { message: "Rechne die Aufgabe selbst nach.", why: "Du hast die Rechnung für falsch gehalten. Rechne selbst nach und vergleiche mit jeder Zeile.", rule, next: "Zähle in der Rechnung die sechs Flächen ab und prüfe die Einheiten.", tag: "richtige Rechnung angezweifelt", short: "Nachrechnen zeigt, dass hier alles stimmt.", code: "k5.fehler-angezweifelt", row: 0 });
    return {
      steps: [step(
        "Stimmt die Rechnung?",
        [text(cs.line), text("Die Rechnung ist ", verdict, ".")],
        "Prüfe 2 Dinge: Kommt jede Fläche zweimal vor? Stehen alle Kanten in einer Einheit?",
        cs.ok ? "Die Rechnung ist richtig." : `Falsch: ${O_REASONS[cs.reason]} Richtig: ${cs.correct}`,
        [
          wk("Prüffragen", "Alle Kanten in derselben Einheit? Jede Fläche zweimal? Alle sechs Flächen? Flächeninhalt statt Volumen?", [`richtig gerechnet: ${cs.correct}`]),
          wk("Urteil", cs.ok ? "Die Zeile besteht alle vier Prüffragen." : O_REASONS[cs.reason], [cs.ok ? "richtig" : `falsch, richtig ist: ${cs.correct}`]),
        ],
      )],
    };
  }
  const cs = surfaceCalc(rng, true, name);
  const node = withCards(choice(rng, [O_REASONS[cs.reason]], O_REASONS.filter((_r, i) => i !== cs.reason)), (option) => {
    const i = O_REASONS.indexOf(option);
    return { message: "Diese Erklärung trifft auf die Rechnung nicht zu.", why: `Prüfe, ${checks[i]}: In der Rechnung von ${name} ist das nicht der Fall.`, rule, next: "Gehe die vier möglichen Fehler der Reihe nach durch und suche die Stelle, die nicht stimmt.", tag: "Fehlerart nicht erkannt", short: "Dieser Fehler liegt hier nicht vor.", code: "k5.fehler-art", row: 0 };
  });
  const reasonStep = step(
    `${name} hat einen Fehler gemacht. Welchen?`,
    [text(cs.line), node],
    "Geh die Rechnung durch: Einheiten, alle sechs Flächen, mal 2, Flächeninhalte statt Volumen.",
    `${O_REASONS[cs.reason]} Richtig: ${cs.correct}`,
    [
      wk("Rechnung durchgehen", "Prüfe der Reihe nach: Einheiten, mal 2, alle sechs Flächen, Fläche statt Volumen.", [cs.ok ? cs.correct : cs.line.replace(`${name} `, "") + " – falsch"]),
      wk("Fehler benennen", O_REASONS[cs.reason], [`richtig: ${cs.correct}`]),
    ],
  );
  if (level === 2) return { steps: [reasonStep] };
  const sameError = [
    "Das ist das Ergebnis mit der Kante in der falschen Einheit. Rechne alle Kanten erst in dieselbe Einheit um.",
    "Das ist das Ergebnis, bei dem jede Fläche nur einmal gezählt wurde. Verdopple die Flächen.",
    "Das ist das Ergebnis ohne die fehlende Fläche. Zähle alle sechs Flächen.",
    "Das ist das Volumen. Gesucht sind Flächen, die aus zwei Kanten bestehen.",
  ][cs.reason];
  const correctParts = cs.correct.split(" = ");
  const firstFace = correctParts.length >= 2 ? correctParts[1].split(" + ")[0] : "";
  const retryCorrect = firstFace
    ? `Rechne zuerst eine Flächenart: ${firstFace}. Dann kommen die beiden anderen Flächenarten dazu.`
    : `Beginne mit einer Flächenart und verdopple sie. Dann kommen die beiden anderen Flächenarten dazu.`;
  return {
    steps: [
      reasonStep,
      { ...step(
        "Berechne den Oberflächeninhalt richtig.",
        [text("O = ", gapU(cs.answer, cs.unit, [mk(cs.shown, `Das ist das falsche Ergebnis von ${name}.`, {
          why: sameError, rule, next: "Rechne die Aufgabe neu und vermeide den Fehler aus der ersten Aufgabe.", tag: "Fehler übernommen", short: `Das ist das falsche Ergebnis von ${name}.`, code: "k5.fehler-uebernommen", row: 1,
        })]))],
        `Rechne die 3 Flächenarten nacheinander. Jede brauchst du 2-mal.`,
        cs.correct,
        [
          wk("Ansatz", cs.reason === 0 ? "Wandle zuerst alle Kanten in dieselbe Einheit um. Dann O = 2 · a · b + 2 · a · c + 2 · b · c." : "O = 2 · a · b + 2 · a · c + 2 · b · c: jede der drei Flächenarten zweimal."),
          wk("Rechnen", "Rechne die drei Flächen, verdopple sie und addiere.", [cs.correct]),
        ],
      ), hintRetry: retryCorrect },
    ],
  };
});

// oberflaeche-offen ----------------------------------------------------------------

interface OpenCase { id: string; intro: (a: string, b: string, c: string) => string; ask: string; faces: string; missing: "deckel" | "deckel+boden"; sym: string; dims: () => [number, number, number] }

const OPEN_CASES = (rng: Rng, name: string): OpenCase[] => [
  { id: "kiste", ask: "Wie viel Holz wird gebraucht?", intro: (a, b, c) => `${name} baut eine Holzkiste ohne Deckel. Sie soll ${a} lang, ${b} breit und ${c} hoch werden.`, faces: "Boden und vier Seitenwände", missing: "deckel", sym: "cm", dims: () => [pick(rng, [30, 40, 50]), pick(rng, [20, 25, 30]), pick(rng, [10, 15, 20])] },
  { id: "aquarium", ask: "Wie viel Glas wird gebraucht?", intro: (a, b, c) => `Ein Aquarium ohne Deckel ist ${a} lang, ${b} breit und ${c} hoch. Es besteht aus Glasscheiben.`, faces: "Boden und vier Seitenscheiben", missing: "deckel", sym: "cm", dims: () => [pick(rng, [60, 80, 100]), pick(rng, [30, 40]), pick(rng, [40, 50])] },
  { id: "schachtel", ask: "Wie viel Papier wird gebraucht?", intro: (a, b, c) => `${name} beklebt eine offene Schachtel (ohne Deckel) von außen mit buntem Papier. Sie ist ${a} lang, ${b} breit und ${c} hoch.`, faces: "Boden und vier Seiten", missing: "deckel", sym: "cm", dims: () => [pick(rng, [20, 24, 30]), pick(rng, [10, 12, 15]), pick(rng, [5, 6, 8])] },
  { id: "becken", ask: "Wie groß ist die Fläche, die gefliest wird?", intro: (a, b, c) => `Ein Schwimmbecken ist ${a} lang, ${b} breit und ${c} tief. Boden und Wände werden gefliest.`, faces: "Boden und vier Wände", missing: "deckel", sym: "m", dims: () => [pick(rng, [20, 25]), pick(rng, [8, 10, 12]), 2] },
  { id: "sandkasten", ask: "Wie viel Holz wird für die Wände gebraucht?", intro: (a, b, c) => `Ein Sandkasten hat keinen Boden und keinen Deckel. Seine Holzwände sind ${a} lang, ${b} breit und ${c} hoch.`, faces: "nur die vier Seitenwände", missing: "deckel+boden", sym: "cm", dims: () => [pick(rng, [150, 200]), pick(rng, [100, 150]), pick(rng, [20, 25, 30])] },
  { id: "blumenkasten", ask: "Wie viel Blech wird gebraucht?", intro: (a, b, c) => `Ein Blumenkasten aus Blech ist oben offen. Er ist ${a} lang, ${b} breit und ${c} hoch.`, faces: "Boden und vier Seiten", missing: "deckel", sym: "cm", dims: () => [pick(rng, [60, 80, 100]), pick(rng, [15, 20]), pick(rng, [15, 20])] },
  { id: "schublade", ask: "Wie viel Filz wird gebraucht?", intro: (a, b, c) => `Eine Schublade (oben offen) ist innen ${a} lang, ${b} breit und ${c} hoch. Sie wird innen mit Filz ausgelegt.`, faces: "Boden und vier Seiten", missing: "deckel", sym: "cm", dims: () => [pick(rng, [40, 50]), pick(rng, [30, 40]), pick(rng, [10, 12, 15])] },
  { id: "zimmer", ask: "Wie groß ist die Fläche, die gestrichen wird?", intro: (a, b, c) => `Ein Zimmer ist ${a} lang, ${b} breit und ${c} hoch. Die vier Wände sollen gestrichen werden (Türen und Fenster zählen mit).`, faces: "nur die vier Wände", missing: "deckel+boden", sym: "m", dims: () => [pick(rng, [4, 5, 6]), pick(rng, [3, 4]), 3] },
];

const openSurface = (a: number, b: number, c: number, missing: OpenCase["missing"]) => (missing === "deckel" ? a * b + 2 * a * c + 2 * b * c : 2 * a * c + 2 * b * c);

/** Quader ohne Deckel (Deckel gestrichelt), Kanten beschriftet; ohne Boden UND Deckel (Sandkasten, Wände eines Zimmers) kein Bild – der Baustein kennt nur „ohne Deckel“ */
const openPic = (a: number, b: number, c: number, sym: string, missing: "deckel" | "deckel+boden"): Content[] => (missing === "deckel"
  ? [boxPic(a, b, c, u(a, sym), u(b, sym), u(c, sym), { open: true, name: "ohne Deckel" })]
  : []);

const oberflaecheOffen = block("oberflaeche-offen", [1, 2, 3], (level, rng) => {
  const name = pick(rng, NAMES);
  const ruleOpen = "Zähle nur die Flächen, die es wirklich gibt: Fehlen Deckel oder Boden, entfallen diese Flächen.";
  if (level < 3) {
    const cases = OPEN_CASES(rng, name).filter((c) => level === 1 || c.sym === "cm");
    const cs = pick(rng, cases);
    const [a, b, c] = cs.dims();
    const O = openSurface(a, b, c, cs.missing);
    const full = surface(a, b, c);
    const wallsWord = cs.missing === "deckel" ? "Boden und vier Seitenwände" : "vier Seitenwände";
    const mk1 = (row: number): Mistake[] => [
      mk(full, cs.missing === "deckel" ? "Die Kiste hat keinen Deckel – die obere Fläche fällt weg." : "Hier fallen oben und unten weg – nur die Wände zählen.", cs.missing === "deckel" ? {
        why: "Du hast alle sechs Flächen des Quaders gezählt. Weil oben eine Fläche fehlt, gibt es aber nur fünf.", rule: ruleOpen, next: "Zähle die Flächen einzeln ab und lass die weg, die es nicht gibt.",
        tag: "Fläche zu viel", short: "Die obere Fläche gibt es nicht.", code: "k5.offen-zuviel", row,
      } : {
        why: "Du hast alle sechs Flächen des Quaders gezählt. Weil oben und unten offen sind, gibt es nur die vier Wände.", rule: ruleOpen, next: "Zähle nur die vier Seitenwände: vorne, hinten, links, rechts.",
        tag: "Fläche zu viel", short: "Oben und unten gibt es nicht.", code: "k5.offen-zuviel", row,
      }),
      ...(cs.missing === "deckel" ? [
        mk(full - 2 * a * b, "Der Boden ist aber da – nur der Deckel fehlt.", {
          why: "Du hast auch den Boden weggelassen. Bei dieser Aufgabe fehlt aber nur der Deckel, der Boden ist vorhanden.", rule: ruleOpen, next: "Nimm den Boden dazu: Länge mal Breite.",
          tag: "Boden vergessen", short: "Der Boden fehlt in der Rechnung.", code: "k5.offen-boden", row,
        }),
        mk(a * b + a * c + b * c, "Die Seitenwände gibt es jeweils zweimal.", {
          why: "Jede der beiden Wandarten gibt es zweimal: vorne und hinten, links und rechts. Du hast sie nur einmal gezählt.", rule: ruleOpen, next: "Verdopple die Seitenwände, den Boden zählst du nur einmal.",
          tag: "Fläche nur einmal gezählt", short: "Die Wände gibt es je zweimal.", code: "k5.o-einmal", row,
        }),
      ] : [
        mk(full - a * b, "Auch der Boden fehlt.", {
          why: "Du hast den Boden noch mitgezählt. Weil auch unten offen ist, gibt es nur die vier Wände.", rule: ruleOpen, next: "Zähle nur die vier Seitenwände.",
          tag: "Fläche zu viel", short: "Auch der Boden gibt es nicht.", code: "k5.offen-zuviel", row,
        }),
      ]),
      mk(a * b * c, "Das ist das Volumen. Gesucht ist eine Fläche.", {
        why: "Länge mal Breite mal Höhe sagt, wie viel hineinpasst. Gefragt ist aber die Fläche des Materials.", rule: ruleOpen, next: "Rechne nur mit Rechtecken aus je zwei Kanten.",
        tag: "Volumen statt Oberfläche", short: "Das ist das Volumen.", code: "k5.o-volumen", row,
      }),
    ];
    const calcLines = cs.missing === "deckel"
      ? [`Boden: ${u(a, cs.sym)} · ${u(b, cs.sym)} = ${u(a * b, sq(cs.sym))}`, `Wände: 2 · ${u(a, cs.sym)} · ${u(c, cs.sym)} + 2 · ${u(b, cs.sym)} · ${u(c, cs.sym)} = ${u(2 * a * c + 2 * b * c, sq(cs.sym))}`, `zusammen: ${u(a * b, sq(cs.sym))} + ${u(2 * a * c + 2 * b * c, sq(cs.sym))} = ${u(O, sq(cs.sym))}`]
      : [`Wände: 2 · ${u(a, cs.sym)} · ${u(c, cs.sym)} + 2 · ${u(b, cs.sym)} · ${u(c, cs.sym)} = ${u(O, sq(cs.sym))}`];
    if (level === 1) {
      return {
        context: ctx("offen", cs.id),
        intro: [text(cs.intro(u(a, cs.sym), u(b, cs.sym), u(c, cs.sym))), ...openPic(a, b, c, cs.sym, cs.missing)],
        steps: [{ ...step(
          `${cs.ask} Zähle ${cs.faces}.`,
          [text(`O = `, gapU(O, sq(cs.sym), mk1(1)))],
          `Die Grundfläche ist ${a} ${cs.sym} mal ${b} ${cs.sym} groß. Welche Flächen zählen hier nicht?`,
          cs.missing === "deckel"
            ? `Boden ${a} · ${b} = ${fmt(a * b)}; Wände 2 · ${a} · ${c} + 2 · ${b} · ${c} = ${fmt(2 * a * c + 2 * b * c)}; zusammen ${fmt(O)} ${sq(cs.sym)}`
            : `2 · ${a} · ${c} + 2 · ${b} · ${c} = ${fmt(O)} ${sq(cs.sym)}`,
          [
            wk("Welche Flächen zählen?", `Es gibt nur ${wallsWord}.`),
            wk("Rechnen", cs.missing === "deckel" ? "Boden einmal, die Wände je zweimal." : "Die Wände gibt es je zweimal.", calcLines),
          ],
        ), hintRetry: cs.missing === "deckel"
          ? `Rechne zuerst den Boden: ${a} ${cs.sym} · ${b} ${cs.sym} = ${a * b} ${sq(cs.sym)}. Danach kommen die vier Wände dazu.`
          : `Rechne zuerst eine Wand: ${a} ${cs.sym} · ${c} ${cs.sym} = ${a * c} ${sq(cs.sym)}. Vorne und hinten gibt es je eine solche Wand.` }],
      };
    }
    // Stufe 2: Ergebnis in dm²
    const Odm = O / 100;
    if (!Number.isInteger(Odm)) return oberflaecheOffen.generate(2, rng);
    return {
      context: ctx("offen", cs.id),
      intro: [text(cs.intro(u(a, cs.sym), u(b, cs.sym), u(c, cs.sym))), ...openPic(a, b, c, cs.sym, cs.missing)],
      steps: [{ ...step(
        `${cs.ask} Gib das Ergebnis in dm² an.`,
        [text(`O = `, gapU(O, "cm²", mk1(1))), text(`O = `, gapU(Odm, "dm²", [
          ...(Number.isInteger(O / 10) ? [mk(O / 10, "1 dm² = 100 cm², nicht 10 cm².", {
            why: "Du hast mit dem Zehnerschritt umgerechnet. Der gilt für Längen. Bei Flächen ist der Schritt größer.", rule: "Längen: Zehnerschritte. Flächen: Hunderterschritte.", next: "Teile das Ergebnis in cm² durch die Umrechnungszahl für Flächen.",
            tag: "Umrechnungszahl 10", short: "Bei Flächen gilt der Hunderterschritt.", code: "k5.einheiten-faktor", row: 2,
          })] : []),
          ...(Number.isInteger(O / 1000) ? [mk(O / 1000, "1 dm² = 100 cm².", {
            why: "Du hast mit dem Tausenderschritt umgerechnet. Der gilt für Volumen. Bei Flächen ist der Schritt kleiner.", rule: "Flächen: Hunderterschritte. Volumen: Tausenderschritte.", next: "Teile das Ergebnis in cm² durch die Umrechnungszahl für Flächen.",
            tag: "Umrechnungszahl 1000", short: "Bei Flächen gilt der Hunderterschritt.", code: "k5.einheiten-faktor", row: 2,
          })] : []),
          ...(Number.isInteger(full / 100) ? [mk(full / 100, "Denk daran, welche Fläche fehlt.", {
            why: "Beim Umrechnen stimmt der Schritt, aber die Ausgangszahl war die Oberfläche des ganzen Quaders. Es gibt aber nicht alle sechs Flächen.", rule: ruleOpen, next: "Zähle zuerst die vorhandenen Flächen und rechne erst dann um.",
            tag: "Fläche zu viel", short: "Die Ausgangszahl war zu groß.", code: "k5.offen-zuviel", row: 1,
          })] : []),
        ]))],
        `Zähle ${cs.faces}. Rechne am Ende um: 100 cm² = 1 dm².`,
        `${fmt(O)} cm² = ${fmt(Odm)} dm²`,
        [
          wk("Welche Flächen zählen?", `Es gibt nur ${wallsWord}.`),
          wk("Oberfläche in cm²", cs.missing === "deckel" ? "Boden einmal, die Wände je zweimal." : "Die Wände gibt es je zweimal.", calcLines),
          wk("In dm²", "1 dm² = 100 cm², also durch 100 teilen.", [`${fmt(O)} cm² = ${fmt(Odm)} dm²`]),
        ],
      ), hintRetry: cs.missing === "deckel"
        ? `Beginne mit dem Boden: ${a} ${cs.sym} · ${b} ${cs.sym} = ${a * b} ${sq(cs.sym)}. Danach kommen die vier Wände dazu.`
        : `Beginne mit einer Wand: ${a} ${cs.sym} · ${c} ${cs.sym} = ${a * c} ${sq(cs.sym)}. Diese Wand gibt es vorne und hinten.` }],
    };
  }
  // Stufe 3: viele Stück, Ergebnis in m²
  const items: { id: string; t: string; dims: [number, number, number]; open: boolean }[] = [
    { id: "etui", t: "Metalletuis (geschlossen)", dims: [20, 6, 3], open: false },
    { id: "schachtel", t: "offene Schachteln (ohne Deckel)", dims: [20, 10, 5], open: true },
    { id: "karton", t: "Kartons (geschlossen)", dims: [30, 20, 10], open: false },
    { id: "kasten", t: "Pflanzkästen ohne Deckel", dims: [40, 20, 15], open: true },
    { id: "geschenk", t: "Geschenkschachteln (geschlossen)", dims: [15, 10, 5], open: false },
    { id: "box", t: "Brotdosen (geschlossen)", dims: [20, 15, 5], open: false },
    { id: "ablage", t: "Ablagekästen ohne Deckel", dims: [30, 25, 10], open: true },
    { id: "schuhkarton", t: "Schuhkartons (geschlossen)", dims: [30, 20, 12], open: false },
    { id: "umzug", t: "Umzugskartons (geschlossen)", dims: [60, 40, 40], open: false },
    { id: "wuerfelbox", t: "würfelförmige Boxen (geschlossen)", dims: [10, 10, 10], open: false },
    { id: "tablett", t: "Tabletts mit Rand (ohne Deckel)", dims: [40, 30, 5], open: true },
  ];
  for (let attempt = 0; attempt < 100; attempt++) {
    const it = pick(rng, items);
    const [a, b, c] = it.dims;
    const one = it.open ? openSurface(a, b, c, "deckel") : surface(a, b, c);
    const n = pick(rng, [10, 20, 25, 40, 50, 80, 100, 125, 200, 250, 400, 500, 1000]);
    const total = one * n;
    if (total % 10_000) continue;
    const oneMistakes: Mistake[] = it.open
      ? [mk(surface(a, b, c), "Die Stücke haben keinen Deckel.", {
        why: "Du hast alle sechs Flächen gezählt. Weil oben eine Fläche fehlt, sind es nur fünf.", rule: ruleOpen, next: "Lass die obere Fläche weg: Boden und vier Seiten.",
        tag: "Fläche zu viel", short: "Die obere Fläche gibt es nicht.", code: "k5.offen-zuviel", row: 1,
      })]
      : surfaceMistakes(a, b, c, "cm³", { half: 1, vol: 1, noSide: 1, noFront: 1, noBase: 1, sixAb: 1 });
    return {
      context: ctx("offen-viele", it.id),
      intro: [text(`Eine Werkstatt stellt ${fmt(n)} ${it.t} her. Jedes Stück ist ${u(a, "cm")} lang, ${u(b, "cm")} breit und ${u(c, "cm")} hoch.`), it.open ? openPic(a, b, c, "cm", "deckel")[0] : boxPic(a, b, c, u(a, "cm"), u(b, "cm"), u(c, "cm"))],
      steps: [
        { ...step(
          "Wie viel Material braucht man für ein Stück?",
          [text("ein Stück: ", gapU(one, "cm²", oneMistakes))],
          it.open ? `Boden ${a} cm mal ${b} cm, dazu vier Wände. Welche Fläche fehlt?` : `Grundfläche ${a} cm mal ${b} cm. Welche Flächen kommen zweimal dazu?`,
          `${fmt(one)} cm²`,
          it.open
            ? [wk("Welche Flächen zählen?", "Es gibt Boden und vier Seitenwände, aber keinen Deckel."), wk("Rechnen", "Boden einmal, die Wände je zweimal.", [`${a} cm · ${b} cm + 2 · ${a} cm · ${c} cm + 2 · ${b} cm · ${c} cm = ${fmt(one)} cm²`])]
            : surfaceWorked(a, b, c, "cm"),
        ), hintRetry: it.open
          ? `Rechne zuerst den Boden: ${a} cm · ${b} cm = ${a * b} cm². Danach kommen die vier Seitenwände dazu.`
          : `Rechne zuerst die Grundfläche: ${a} cm · ${b} cm = ${a * b} cm². Danach kommen die anderen Flächenpaare dazu.` },
        { ...step(
          `Wie viel Quadratmeter Material braucht man für alle ${fmt(n)} Stück?`,
          [text("alle: ", gapU(total / 10_000, "m²", [
            mk(total / 100, "Das sind dm². 1 m² = 100 dm² = 10 000 cm².", {
              why: "Du hast nur eine Stufe umgerechnet, von cm² nach dm². Bis zu m² sind es zwei Stufen, jede im Hunderterschritt.", rule: "Flächen: von cm² zu dm² und von dm² zu m² jeweils ein Hunderterschritt.", next: "Rechne noch einmal von dm² nach m² um.",
              tag: "Stufe vergessen", short: "Bis m² sind es zwei Stufen.", code: "k5.einheiten-stufe", row: 1,
            }),
            mk(total, "Das sind cm². Rechne in m² um: 10 000 cm² = 1 m².", {
              why: "Das ist die Gesamtfläche, aber noch in cm². Verlangt sind m².", rule: "Flächen: von cm² zu dm² und von dm² zu m² jeweils ein Hunderterschritt.", next: "Rechne die cm² in m² um.",
              tag: "nicht umgerechnet", short: "Das Ergebnis steht noch in cm².", code: "k5.einheiten-nicht-umgerechnet", row: 1,
            }),
            mk(total / 1000, "1 m² = 10 000 cm².", {
              why: "Du hast mit dem Tausenderschritt umgerechnet. Der gilt für Volumen. Bei Flächen sind es zwei Hunderterschritte.", rule: "Flächen: Hunderterschritte.", next: "Rechne von cm² über dm² nach m², jedes Mal mit der Umrechnungszahl für Flächen.",
              tag: "Umrechnungszahl 1000", short: "Bei Flächen gilt der Hunderterschritt.", code: "k5.einheiten-faktor", row: 1,
            }),
          ]))],
          "Erst mal die Anzahl, dann umrechnen: 1 m² = 10 000 cm².",
          `${fmt(one)} cm² · ${fmt(n)} = ${fmt(total)} cm² = ${fmt(total / 10_000)} m²`,
          [
            wk("Alle Stücke in cm²", "Material für ein Stück mal Anzahl der Stücke.", [`${fmt(one)} cm² · ${fmt(n)} = ${fmt(total)} cm²`]),
            wk("In m²", "1 m² = 100 dm² = 10 000 cm², also durch 10 000 teilen.", [`${fmt(total)} cm² = ${fmt(total / 10_000)} m²`]),
          ],
        ), hintRetry: `Rechne zuerst das Material für ein Stück: ${fmt(one)} cm². Multipliziere es dann mit ${fmt(n)}.` },
      ],
    };
  }
  return oberflaecheOffen.generate(1, rng);
});

// oberflaeche-skalieren ------------------------------------------------------------

const oberflaecheSkalieren = block("oberflaeche-skalieren", [1, 2, 3], (level, rng) => {
  let sym = pick(rng, ["cm", "dm", "m"]);
  let a = randInt(rng, 1, 8);
  const factorRule = "Wird jede Kante k-mal so lang, wird jede Fläche k · k-mal so groß, denn eine Fläche hat zwei Kanten.";
  const edgeFactor = (value: number, k: number, row: number): Mistake => mk(value, `Jede Fläche wird in beiden Richtungen ${k}-mal so lang: ${k} · ${k}.`, {
    why: "Das ist der Faktor, um den die Kanten länger werden. Eine Fläche hängt aber von zwei Kanten ab, der Faktor wirkt also zweimal.", rule: factorRule, next: "Rechne den Faktor der Kanten mit sich selbst mal.",
    tag: "Kantenfaktor statt Flächenfaktor", short: "Der Faktor wirkt bei beiden Kanten einer Fläche.", code: "k5.skalieren-kante", row,
  });
  const volFactor = (value: number, row: number): Mistake => mk(value, "Das wäre der Faktor beim Volumen. Eine Fläche hat zwei Kanten.", {
    why: "Du hast den Faktor dreimal genommen, wie es beim Volumen richtig wäre. Eine Fläche hat aber nur zwei Kanten.", rule: factorRule, next: "Nimm den Faktor nur für die beiden Kanten einer Fläche.",
    tag: "Volumenfaktor genommen", short: "Beim Flächeninhalt wirkt der Faktor nur zweimal.", code: "k5.skalieren-volumen", row,
  });
  const addFactor = (value: number, k: number, row: number): Mistake => mk(value, `Nicht addieren: ${k} · ${k}.`, {
    why: "Du hast die Faktoren addiert. Der Faktor wirkt auf zwei Kanten, und Faktoren werden multipliziert.", rule: factorRule, next: "Multipliziere den Faktor mit sich selbst.",
    tag: "addiert statt multipliziert", short: "Der Faktor wird mit sich selbst multipliziert.", code: "k5.skalieren-add", row,
  });
  if (level === 1) {
    const o = pick(rng, CUBE_OBJECTS.filter((x) => x.range[0] <= 5));
    sym = o.sym;
    a = randInt(rng, Math.max(1, o.range[0]), Math.min(5, o.range[1]));
    const k = pick(rng, [2, 3, 4]);
    const kWord = k === 2 ? "die doppelte" : k === 3 ? "die dreifache" : "die vierfache";
    const O1 = 6 * a * a, O2 = 6 * k * k * a * a;
    const name = pick(rng, NAMES);
    return {
      context: ctx("skalieren-o", o.id),
      intro: [
        text(`${name} vergleicht zwei ${o.plural}${/würfel/i.test(o.label) ? "" : " in Würfelform"}: Würfel A hat die Kantenlänge ${u(a, sym)}, Würfel B ${kWord} Kantenlänge.`),
        solid([cube3(a, u(a, sym), { name: "A" }), cube3(k * a, u(k * a, sym), { name: "B" })]),
      ],
      steps: [{ ...step(
        "Berechne beide Oberflächeninhalte und vergleiche.",
        [
          text("Würfel A: O = ", gapU(O1, sq(sym), cubeSurfMistakes(a).slice(0, 2).map((m) => ({ ...m, row: 0 })))),
          text(`Würfel B (a = ${u(k * a, sym)}): O = `, gapU(O2, sq(sym), [
            mk(k * O1, `Rechne mit der neuen Kante: 6 · ${k}a · ${k}a.`, {
              why: `Du hast die Oberfläche von Würfel A nur mit ${k} malgenommen. Jede Fläche wird aber in Länge und Breite größer.`, rule: factorRule, next: "Rechne die Oberfläche von Würfel B mit seiner eigenen Kante noch einmal aus.",
              tag: "nur einmal skaliert", short: "Die Fläche wächst in zwei Richtungen.", code: "k5.skalieren-eine-kante", row: 1,
            }),
            ...cubeSurfMistakes(k * a).slice(0, 3).map((m) => ({ ...m, row: 1 })),
          ])),
          text("Der Oberflächeninhalt ist ", num(k * k, { mistakes: [
            mk(k, "Teile das zweite Ergebnis durch das erste.", {
              why: "Das ist der Faktor, um den die Kante länger wurde. Gefragt ist aber, um welchen Faktor der Oberflächeninhalt größer wurde.", rule: factorRule, next: "Teile den Oberflächeninhalt von B durch den von A.",
              tag: "Kantenfaktor statt Flächenfaktor", short: "Das ist der Faktor der Kante, nicht der Fläche.", code: "k5.skalieren-kante", row: 2,
            }),
            volFactor(k ** 3, 2),
            addFactor(2 * k, k, 2),
          ] }), "-mal so groß."),
        ],
        "O = 6 · a · a. Beim zweiten Würfel ist a " + (k === 2 ? "doppelt" : k === 3 ? "dreimal" : "viermal") + " so groß.",
        `${O1} ${sq(sym)} und ${O2} ${sq(sym)}; ${O2} : ${O1} = ${k * k}`,
        [
          wk("Würfel A", "Sechs Quadrate mit der Kante a.", [`6 · ${u(a, sym)} · ${u(a, sym)} = ${u(O1, sq(sym))}`]),
          wk("Würfel B", `Die Kante ist ${k * a} ${sym}.`, [`6 · ${u(k * a, sym)} · ${u(k * a, sym)} = ${u(O2, sq(sym))}`]),
          wk("Vergleichen", "Teile den großen Oberflächeninhalt durch den kleinen.", [`${u(O2, sq(sym))} : ${u(O1, sq(sym))} = ${k * k}`]),
        ],
      ), hintRetry: `Rechne zuerst eine Fläche von Würfel A: ${a} · ${a}. Danach nimmst du sie sechsmal.` }],
    };
  }
  if (level === 2) {
    const quader = rng() < 0.4;
    const [x, y, z] = distinct3(rng, 1, 5);
    const k = pick(rng, [2, 2, 3]);
    const kVerb = k === 2 ? "verdoppelt" : "verdreifacht";
    const before = quader ? surface(x, y, z) : 6 * a * a;
    const after = quader ? surface(k * x, k * y, k * z) : 6 * k * k * a * a;
    let retrySkal2: string;
    if (quader) {
      const pairs: [number, number][] = [[x, y], [x, z], [y, z]];
      const [fx, fy] = pairs.find(([u1, v1]) => u1 * v1 !== k * k) ?? [x, y];
      retrySkal2 = `Rechne zuerst eine Seitenfläche vorher: ${u(fx, sym)} · ${u(fy, sym)} = ${u(fx * fy, sq(sym))}. Vergleiche sie dann mit derselben Fläche nachher.`;
    } else {
      retrySkal2 = a * a !== k * k
        ? `Rechne zuerst eine Seitenfläche vorher: ${u(a, sym)} · ${u(a, sym)} = ${u(a * a, sq(sym))}. Vergleiche sie dann mit derselben Fläche nachher.`
        : `Rechne zuerst eine Seitenfläche nachher: ${k} · ${u(a, sym)} · ${k} · ${u(a, sym)} = ${u(k * k * a * a, sq(sym))}. Vergleiche sie mit derselben Fläche vorher.`;
    }
    return {
      intro: [
        text(quader ? `Ein Quader ist ${u(x, sym)} lang, ${u(y, sym)} breit und ${u(z, sym)} hoch.` : `Ein Würfel hat die Kantenlänge ${u(a, sym)}.`),
        quader ? boxPic(x, y, z, u(x, sym), u(y, sym), u(z, sym)) : solid([cube3(a, u(a, sym))]),
      ],
      steps: [{ ...step(
        `Alle Kanten werden ${kVerb}. Wie ändert sich der Oberflächeninhalt?`,
        [text("Der Oberflächeninhalt wird ", num(k * k, { mistakes: [
          edgeFactor(k, k, 2),
          volFactor(k ** 3, 2),
          mk(6, "Nicht die Anzahl der Flächen – jede Fläche wird größer: Länge und Breite ändern sich.", {
            why: "Die Zahl der Flächen bleibt immer sechs. Es ändert sich, wie groß jede einzelne Fläche ist.", rule: factorRule, next: "Überlege, was mit einem einzelnen Rechteck passiert, wenn Länge und Breite größer werden.",
            tag: "Zahl der Flächen genommen", short: "Es ändert sich die Größe jeder Fläche.", code: "k5.skalieren-anzahl", row: 2,
          }),
          addFactor(2 * k, k, 2),
        ] }), "-mal so groß.")],
        `Eine Fläche hat 2 Kanten, beide werden ${k}-mal so lang. Wie rechnest du daraus die neue Fläche?`,
        `vorher O = ${before} ${sq(sym)}, nachher ${after} ${sq(sym)}: ${k * k}-mal so groß`,
        [
          wk("Vorher", quader ? "Oberflächeninhalt mit den ursprünglichen Kanten." : "Oberflächeninhalt des Würfels: 6 · a · a.", [quader ? `O = 2 · (${u(x * y, sq(sym))} + ${u(x * z, sq(sym))} + ${u(y * z, sq(sym))}) = ${u(before, sq(sym))}` : `6 · ${u(a, sym)} · ${u(a, sym)} = ${u(before, sq(sym))}`]),
          wk("Nachher", `Alle Kanten sind ${k}-mal so lang.`, [quader ? `O = 2 · (${u(k * x * k * y, sq(sym))} + ${u(k * x * k * z, sq(sym))} + ${u(k * y * k * z, sq(sym))}) = ${u(after, sq(sym))}` : `6 · ${u(k * a, sym)} · ${u(k * a, sym)} = ${u(after, sq(sym))}`]),
          wk("Vergleichen", "Teile den neuen Oberflächeninhalt durch den alten.", [`${after} : ${before} = ${k * k}`]),
        ],
      ), hintRetry: retrySkal2 }],
    };
  }
  const n = pick(rng, [3, 4, 5, 6, 7, 10]);
  const retrySkal3 = a * a !== n * n
    ? `Rechne zuerst eine Seitenfläche vorher: ${u(a, sym)} · ${u(a, sym)} = ${u(a * a, sq(sym))}. Vergleiche sie dann mit derselben Fläche nachher.`
    : `Rechne zuerst eine Seitenfläche nachher: ${n} · ${u(a, sym)} · ${n} · ${u(a, sym)} = ${u(n * n * a * a, sq(sym))}. Vergleiche sie mit derselben Fläche vorher.`;
  return {
    intro: [text(`Ein Würfel hat die Kantenlänge ${u(a, sym)}.`), solid([cube3(a, u(a, sym))])],
    steps: [{ ...step(
      `Die Kantenlänge wird ${n}-mal so groß. Wie ändert sich der Oberflächeninhalt?`,
      [text("Der Oberflächeninhalt wird ", num(n * n, { mistakes: [edgeFactor(n, n, 1), volFactor(n ** 3, 1), addFactor(2 * n, n, 1)] }), "-mal so groß.")],
      "Überlege an einer Seitenfläche: Sie ist ein Quadrat mit Seite a. Wie groß wird sie, wenn a " + n + "-mal so lang ist?",
      `${n} · ${n} = ${n * n}: vorher ${6 * a * a} ${sq(sym)}, nachher ${fmt(6 * n * n * a * a)} ${sq(sym)}`,
      [
        wk("Vorher", "Sechs Quadrate mit der Kante a.", [`6 · ${u(a, sym)} · ${u(a, sym)} = ${u(6 * a * a, sq(sym))}`]),
        wk("Nachher", `Die Kante ist ${n}-mal so lang, also ${n * a} ${sym}.`, [`6 · ${u(n * a, sym)} · ${u(n * a, sym)} = ${u(6 * n * n * a * a, sq(sym))}`, `${u(6 * n * n * a * a, sq(sym))} : ${u(6 * a * a, sq(sym))} = ${n * n}`]),
      ],
    ), hintRetry: retrySkal3 }],
  };
});

// ===========================================================================
// 5.5 Zusammengesetzte Körper
// Alle Körper sind so gebaut, dass jede Außenfläche im Schrägbild ganz zu sehen ist (siehe solidFigure).

/** [Länge, Breite (Tiefe), Höhe] */
type D3 = [number, number, number];

interface Shape {
  kind: "L" | "treppe" | "tribuene" | "ecke" | "aufsatz";
  boxes: Box[];
  labels: Label3[];
  /** Zerlegen: Teilquader */
  parts: D3[];
  /** Ergänzen: großer Quader und herausgenommene Quader */
  big: D3;
  cuts: D3[];
  /** Maße, die im Text statt in der Zeichnung stehen */
  note?: string;
  /** Trennlinien für die Zerlegung (vorne sichtbar) */
  splits?: [[number, number, number], [number, number, number]][];
  V: number;
  O: number;
}

const vol3 = ([a, b, c]: D3) => a * b * c;
const dimText = ([a, b, c]: D3, sym: string) => `${u(a, sym)} · ${u(b, sym)} · ${u(c, sym)}`;

function finish(s: Omit<Shape, "V" | "O">): Shape {
  const boxes = s.boxes.filter(([x0, x1, y0, y1, z0, z1]) => x1 > x0 && y1 > y0 && z1 > z0);
  const parts = s.parts.filter((p) => vol3(p) > 0);
  return { ...s, boxes, parts, V: volumeOf(boxes), O: surfaceOf(boxes) };
}

/** L-Form: links hoch, rechts niedrig (Vorderansicht), überall gleich tief */
function shapeL(w1: number, w2: number, h1: number, h2: number, d: number, sym: string, inferred = false): Shape {
  const W = w1 + w2;
  const labels: Label3[] = inferred
    ? [{ at: [W / 2, 0, 0], text: u(W, sym), side: "below" }, { at: [w1 / 2, h1, d], text: u(w1, sym), side: "above" }]
    : [{ at: [w1 / 2, 0, 0], text: u(w1, sym), side: "below" }, { at: [w1 + w2 / 2, 0, 0], text: u(w2, sym), side: "below" }];
  labels.push({ at: [0, h1 / 2, 0], text: u(h1, sym), side: "left" }, { at: [W, h2 / 2, d], text: u(h2, sym), side: "right" }, { at: [0, h1, d / 2], text: u(d, sym), side: "left" });
  return finish({
    kind: "L",
    boxes: [[0, w1, 0, h1, 0, d], [w1, W, 0, h2, 0, d]],
    labels,
    parts: [[w1, d, h1], [w2, d, h2]],
    big: [W, d, h1],
    cuts: [[w2, d, h1 - h2]],
    splits: [[[w1, 0, 0], [w1, h2, 0]]],
  });
}

/** Treppe mit n gleichen Stufen (links die höchste), Stufentiefe t, Stufenhöhe r, Breite b */
function shapeTreppe(n: number, t: number, r: number, b: number, sym: string): Shape {
  const boxes: Box[] = [];
  const parts: D3[] = [];
  const cuts: D3[] = [];
  for (let i = 0; i < n; i++) {
    boxes.push([i * t, (i + 1) * t, 0, (n - i) * r, 0, b]);
    parts.push([t, b, (n - i) * r]);
    if (i > 0) cuts.push([t, b, i * r]);
  }
  return finish({
    kind: "treppe",
    boxes,
    labels: [
      { at: [t / 2, 0, 0], text: u(t, sym), side: "below" },
      { at: [0, (n * r) / 2, 0], text: u(n * r, sym), side: "left" },
      { at: [n * t, 0, b / 2], text: u(b, sym), side: "right" },
    ],
    parts,
    big: [n * t, b, n * r],
    cuts,
    note: `Alle Stufen sind gleich hoch und gleich tief. Die Angabe ${u(t, sym)} unten gilt für eine einzelne Stufe.`,
    splits: Array.from({ length: n - 1 }, (_, i) => [[(i + 1) * t, 0, 0], [(i + 1) * t, (n - i - 1) * r, 0]] as [[number, number, number], [number, number, number]]),
  });
}

/** Tribüne: Reihen von vorne nach hinten immer höher; Breite W, Tiefen ds, Höhen hs (steigend) */
function shapeTribuene(W: number, ds: number[], hs: number[], sym: string): Shape {
  const boxes: Box[] = [];
  const labels: Label3[] = [{ at: [W / 2, 0, 0], text: u(W, sym), side: "below" }];
  const parts: D3[] = [];
  const cuts: D3[] = [];
  const H = hs[hs.length - 1];
  let z = 0;
  ds.forEach((d, i) => {
    boxes.push([0, W, 0, hs[i], z, z + d]);
    parts.push([W, d, hs[i]]);
    if (hs[i] < H) cuts.push([W, d, H - hs[i]]);
    labels.push({ at: [0, (i === 0 ? 0 : hs[i - 1]) + (hs[i] - (i === 0 ? 0 : hs[i - 1])) / 2, z], text: u(hs[i], sym), side: "left" });
    labels.push({ at: [W, 0, z + d / 2], text: u(d, sym), side: "right" });
    z += d;
  });
  return finish({ kind: "tribuene", boxes, labels, parts, big: [W, z, H], cuts, note: "Die Höhen gelten jeweils vom Boden aus." });
}

/** Quader mit ausgeschnittener Ecke vorne oben rechts (p breit, q hoch, r tief) */
function shapeEcke(W: number, D: number, H: number, p: number, q: number, r: number, sym: string): Shape {
  const cube = p === q && q === r;
  return finish({
    kind: "ecke",
    boxes: [[0, W - p, 0, H, 0, D], [W - p, W, 0, H - q, 0, D], [W - p, W, H - q, H, r, D]],
    labels: [
      { at: [W / 2, 0, 0], text: u(W, sym), side: "below" },
      { at: [0, H / 2, 0], text: u(H, sym), side: "left" },
      { at: [W, 0, D / 2], text: u(D, sym), side: "right" },
    ],
    parts: [[W - p, D, H], [p, D, H - q], [p, D - r, q]],
    big: [W, D, H],
    cuts: [[p, r, q]],
    note: cube
      ? `Vorne oben rechts fehlt ein Würfel mit der Kantenlänge ${u(p, sym)}.`
      : q === H
        ? `Vorne rechts fehlt ein Stück über die ganze Höhe: ${u(p, sym)} breit und ${u(r, sym)} tief.`
        : `Vorne oben rechts fehlt ein Quader: ${u(p, sym)} breit, ${u(r, sym)} tief und ${u(q, sym)} hoch.`,
  });
}

/** Sockel (W × D × h1) mit Aufsatz hinten links (w2 × d2, bis zur Gesamthöhe h2) */
function shapeAufsatz(W: number, D: number, h1: number, w2: number, d2: number, h2: number, sym: string): Shape {
  return finish({
    kind: "aufsatz",
    boxes: [[0, W, 0, h1, 0, D], [0, w2, h1, h2, D - d2, D]],
    labels: [
      { at: [W / 2, 0, 0], text: u(W, sym), side: "below" },
      { at: [0, h1 / 2, 0], text: u(h1, sym), side: "left" },
      { at: [0, (h1 + h2) / 2, D - d2], text: u(h2 - h1, sym), side: "left" },
      { at: [w2 / 2, h2, D], text: u(w2, sym), side: "above" },
      { at: [W, 0, D / 2], text: u(D, sym), side: "right" },
    ],
    parts: [[W, D, h1], [w2, d2, h2 - h1]],
    big: [W, D, h2],
    cuts: [[W - w2, D, h2 - h1], [w2, D - d2, h2 - h1]],
    note: `Der Aufsatz ist ${u(d2, sym)} tief.`,
  });
}

/** Zeichnung eines Körpers; optional mit gestrichelten Trennlinien (Zerlegung) */
function shapeFigure(sh: Shape, withSplits = false): Content {
  const fig = solidFigure(sh.boxes, { labels: sh.labels, maxW: 15, maxH: 10, lines: withSplits ? sh.splits : undefined });
  if (!fig) throw new Error("Körper nicht zeichenbar: " + sh.kind);
  return fig;
}

// Zufallsformen ---------------------------------------------------------------

const SYM3 = ["cm", "dm", "m"];

function randomL(rng: Rng, sym: string, inferred = false): Shape {
  const w1 = randInt(rng, 2, 6), w2 = randInt(rng, 2, 6), h1 = randInt(rng, 4, 9), d = randInt(rng, 2, 6);
  const h2 = randInt(rng, 1, h1 - 2);
  return shapeL(w1, w2, h1, h2, d, sym, inferred);
}
const randomTreppe = (rng: Rng, sym: string, n = 3) => shapeTreppe(n, randInt(rng, 2, 4), randInt(rng, 1, 3), randInt(rng, 3, 8), sym);
function randomTribuene(rng: Rng, sym: string, rows = 2): Shape {
  const ds = Array.from({ length: rows }, () => randInt(rng, 2, 3));
  const hs: number[] = [];
  let h = 0;
  for (let i = 0; i < rows; i++) { h += randInt(rng, 1, 3); hs.push(h); }
  return shapeTribuene(randInt(rng, 4, 9), ds, hs, sym);
}
function randomEcke(rng: Rng, sym: string, cube = true, fullHeight = false): Shape {
  if (fullHeight) {
    const W = randInt(rng, 5, 9), D = randInt(rng, 4, 7), H = randInt(rng, 2, 6);
    return shapeEcke(W, D, H, randInt(rng, 2, W - 2), H, randInt(rng, 1, D - 2), sym);
  }
  const e = randInt(rng, 1, 3);
  const W = randInt(rng, e + 3, 9), D = randInt(rng, e + 2, 7), H = randInt(rng, e + 2, 7);
  if (cube) return shapeEcke(W, D, H, e, e, e, sym);
  return shapeEcke(W, D, H, randInt(rng, 1, 3), randInt(rng, 1, 3), randInt(rng, 1, 3), sym);
}
function randomAufsatz(rng: Rng, sym: string): Shape {
  const W = randInt(rng, 5, 9), D = randInt(rng, 4, 7), h1 = randInt(rng, 1, 3);
  return shapeAufsatz(W, D, h1, randInt(rng, 2, W - 2), randInt(rng, 2, D - 1), h1 + randInt(rng, 2, 4), sym);
}

/** Teilvolumina als Rechenweg */
const partsWay = (parts: D3[], sym: string) => parts.map((p) => `${dimText(p, sym)} = ${u(vol3(p), cube(sym))}`).join("; ");
const partsCalc = (parts: D3[], sym: string) => parts.map((p) => `${dimText(p, sym)} = ${u(vol3(p), cube(sym))}`);

/** Karten für die häufigen Fehler beim Zerlegen und Ergänzen */
const bigBox = (value: number, row: number, ergaenzen = false): Mistake => mk(value, ergaenzen ? "Das ist der ganze große Quader. Die fehlenden Teile musst du abziehen." : "Das ist der große Quader um den Körper. Es fehlen Teile.", {
  why: "Das ist das Volumen des Quaders, in den der Körper hineinpasst. Ein Teil davon ist aber leer und gehört nicht zum Körper.", rule: "Das Volumen des Körpers ist nur der Teil des großen Quaders, in dem wirklich etwas steht.", next: ergaenzen ? "Ziehe die fehlenden Stücke vom großen Quader ab." : "Zerlege den Körper in Teilquader und addiere nur deren Volumen.",
  tag: "umgebender Quader", short: "Das ist der große Quader um den Körper.", code: "k5.zus-quader", row,
});
const allSame = (value: number, row: number): Mistake => mk(value, "Die Teilquader sind verschieden hoch.", {
  why: "Du hast so gerechnet, als wäre jeder Teilquader so groß wie der erste. Sie haben aber verschiedene Höhen.", rule: "Jeder Teilquader hat seine eigenen Maße.", next: "Lies für jeden Teilquader seine Höhe einzeln im Bild ab.",
  tag: "Teile gleich groß angenommen", short: "Die Teilquader sind verschieden hoch.", code: "k5.zus-gleich", row,
});

// zus-koerper-zerlegen ---------------------------------------------------------

const zusKoerperZerlegen = block("zus-koerper-zerlegen", [1, 2, 3], (level, rng) => {
  const sym = pick(rng, SYM3);
  if (level === 1) {
    const sh = randomL(rng, sym);
    const [p1, p2] = sh.parts;
    const [v1, v2] = [vol3(p1), vol3(p2)];
    return {
      intro: [text("Der Körper ist aus zwei Quadern zusammengesetzt. Die gestrichelte Linie zeigt die Trennung."), shapeFigure(sh, true)],
      steps: [{ ...step(
        "Berechne die Volumen der beiden Quader und das Gesamtvolumen.",
        [
          text("linker Quader: V₁ = ", gapU(v1, cube(sym), volumeMistakes(p1[0], p1[1], p1[2], sq(sym), { add: 0, surface: 0, ab: 0, ac: 0, bc: 0, edges: 0 }))),
          text("rechter Quader: V₂ = ", gapU(v2, cube(sym), [
            mk(p2[0] * p2[1] * p1[2], "Der rechte Quader ist niedriger. Nimm seine eigene Höhe.", {
              why: "Du hast für den rechten Quader die Höhe des linken genommen. Der rechte Teil ist aber niedriger.", rule: "Jeder Teilquader hat seine eigenen Maße.", next: "Lies die Höhe des rechten Quaders am rechten Rand der Zeichnung ab.",
              tag: "falsche Höhe", short: "Der rechte Quader ist niedriger.", code: "k5.zus-hoehe", row: 1,
            }),
            ...volumeMistakes(p2[0], p2[1], p2[2], sq(sym), { add: 1, surface: 1, ab: 1, ac: 1, bc: 1, edges: 1 }),
          ])),
          text("Gesamtvolumen: V = ", gapU(sh.V, cube(sym), [bigBox(vol3(sh.big), 2)])),
        ],
        `Beide Teile sind ${u(p1[1], sym)} tief. Welche Höhe hat der rechte Teil?`,
        `${partsWay(sh.parts, sym)}; V = ${v1} + ${v2} = ${u(sh.V, cube(sym))}`,
        [
          wk("Linker Quader", "Länge mal Breite (Tiefe) mal Höhe des linken Teils.", [partsCalc(sh.parts, sym)[0]]),
          wk("Rechter Quader", "Länge mal Breite (Tiefe) mal Höhe des rechten Teils. Er ist niedriger.", [partsCalc(sh.parts, sym)[1]]),
          wk("Gesamtvolumen", "Beide Volumen addieren.", [`${u(v1, cube(sym))} + ${u(v2, cube(sym))} = ${u(sh.V, cube(sym))}`, `V = ${u(sh.V, cube(sym))}`]),
        ],
      ), hintRetry: `Beginne links: ${u(p1[0], sym)} · ${u(p1[1], sym)} · ${u(p1[2], sym)}. Multipliziere die drei Kanten und rechne dann den rechten Teil genauso.` }],
    };
  }
  if (level === 2) {
    const sh = rng() < 0.5 ? randomTreppe(rng, sym) : randomTribuene(rng, sym, 3);
    const isTreppe = sh.kind === "treppe";
    const r = isTreppe ? sh.big[2] / 3 : 0;
    const wrongAll = sh.parts.length * vol3(sh.parts[0]);
    return {
      intro: [text(`Zerlege den Körper in drei Quader.${sh.note ? " " + sh.note : ""}`), shapeFigure(sh)],
      steps: [{ ...step(
        "Berechne das Volumen des Körpers.",
        [
          ...(isTreppe ? [text("Höhe einer Stufe: ", gapU(r, sym, [mk(sh.big[2], "Das ist die Höhe der ganzen Treppe. Sie hat drei Stufen.", {
            why: "Das ist die Höhe der ganzen Treppe. Sie besteht aus drei gleich hohen Stufen, jede ist nur ein Teil davon.", rule: "Höhe einer Stufe = Gesamthöhe : Anzahl der Stufen.", next: "Teile die Gesamthöhe durch die Zahl der Stufen.",
            tag: "Gesamthöhe statt Stufenhöhe", short: "Das ist die Höhe der ganzen Treppe.", code: "k5.zus-stufe", row: 0,
          })]))] : []),
          text("V = ", gapU(sh.V, cube(sym), [bigBox(vol3(sh.big), 2), allSame(wrongAll, 2)])),
        ],
        `Der Körper ist ${u(sh.big[2], sym)} hoch. Wie hoch ist die mittlere Stufe?`,
        `${isTreppe ? `Stufenhöhe ${u(r, sym)}; ` : ""}${partsWay(sh.parts, sym)}; V = ${u(sh.V, cube(sym))}`,
        [
          isTreppe
            ? wk("Stufenhöhe", "Die ganze Treppe hat drei gleich hohe Stufen.", [`${u(sh.big[2], sym)} : 3 = ${u(r, sym)}`])
            : wk("In Reihen zerlegen", "Teile den Körper von vorne nach hinten in drei Reihen. Jede ist ein Quader."),
          wk("Teilquader", isTreppe ? "Zerlege in drei senkrechte Säulen. Jede ist ein Quader." : "Berechne jede Reihe als Quader.", partsCalc(sh.parts, sym)),
          wk("Gesamtvolumen", "Addiere die Volumen der drei Teilquader.", [`${sh.parts.map((p) => u(vol3(p), cube(sym))).join(" + ")} = ${u(sh.V, cube(sym))}`, `V = ${u(sh.V, cube(sym))}`]),
        ],
      ), hintRetry: isTreppe
        ? `Teile zuerst die Gesamthöhe ${u(sh.big[2], sym)} durch die Zahl der Stufen. Danach rechnest du die drei Säulen aus.`
        : `Beginne bei der ersten Reihe: ${u(sh.parts[0][0], sym)} · ${u(sh.parts[0][1], sym)} · ${u(sh.parts[0][2], sym)}. Danach kommen die anderen Reihen dazu.` }],
    };
  }
  // Stufe 3: fehlende Maße erschließen
  const sh = randomL(rng, sym, true);
  const [p1, p2] = sh.parts;
  const W = sh.big[0];
  return {
    intro: [text("Einige Maße fehlen in der Zeichnung – du kannst sie aus den anderen erschließen."), shapeFigure(sh)],
    steps: [{ ...step(
      "Bestimme die fehlende Länge und berechne das Volumen.",
      [
        text("Länge des rechten Teils: ", gapU(p2[0], sym, [mk(W, "Das ist die ganze Länge. Zieh den linken Teil ab.", {
          why: "Das ist die Länge des ganzen Körpers. Der rechte Teil ist nur ein Stück davon, der Rest gehört zum linken Teil.", rule: "Gesamtlänge = linker Teil + rechter Teil.", next: "Ziehe die Länge des linken Teils von der Gesamtlänge ab.",
          tag: "Gesamtlänge statt Teillänge", short: "Das ist die ganze Länge.", code: "k5.zus-laenge", row: 0,
        })])),
        text("V = ", gapU(sh.V, cube(sym), [
          bigBox(vol3(sh.big), 2),
          mk(W * p1[1] * p1[2] + W * p2[1] * p2[2], "Der Teil unten links ist doppelt gezählt. Zerlege ohne Überlappen.", {
            why: "Du hast beide Teilquader mit der ganzen Länge gerechnet. Dann wird ein Stück doppelt gezählt.", rule: "Teilquader dürfen sich nicht überlappen. Jeder Teil hat nur seine eigene Länge.", next: "Nimm für jeden Teilquader nur seine eigene Länge.",
            tag: "Stück doppelt gezählt", short: "Ein Stück wurde doppelt gezählt.", code: "k5.zus-doppelt", row: 2,
          }),
        ])),
      ],
      `Die ganze Länge ist ${u(W, sym)}, der linke Teil ist ${u(p1[0], sym)} lang.`,
      `${u(W, sym)} − ${u(p1[0], sym)} = ${u(p2[0], sym)}; ${partsWay(sh.parts, sym)}; V = ${u(sh.V, cube(sym))}`,
      [
        wk("Fehlende Länge", "Von der ganzen Länge ziehst du die Länge des linken Teils ab.", [`${u(W, sym)} − ${u(p1[0], sym)} = ${u(p2[0], sym)}`]),
        wk("Teilquader", "Berechne beide Teile mit ihren eigenen Maßen.", partsCalc(sh.parts, sym)),
        wk("Gesamtvolumen", "Beide Volumen addieren.", [`${u(vol3(p1), cube(sym))} + ${u(vol3(p2), cube(sym))} = ${u(sh.V, cube(sym))}`, `V = ${u(sh.V, cube(sym))}`]),
      ],
    ), hintRetry: `Ziehe zuerst die Länge des linken Teils von der Gesamtlänge ab: ${u(W, sym)} − ${u(p1[0], sym)}. Danach rechnest du beide Teilquader.` }],
  };
});

// zus-koerper-ergaenzen --------------------------------------------------------

const zusKoerperErgaenzen = block("zus-koerper-ergaenzen", [1, 2, 3], (level, rng) => {
  const sym = pick(rng, SYM3);
  let sh: Shape;
  if (level === 1) sh = randomEcke(rng, sym, true);
  else if (level === 2) sh = rng() < 0.5 ? randomTreppe(rng, sym) : randomAufsatz(rng, sym);
  else sh = pick(rng, [() => randomTreppe(rng, sym, 4), () => randomTribuene(rng, sym, 3), () => randomEcke(rng, sym, false)])();
  const Vbig = vol3(sh.big);
  const Vcut = sh.cuts.reduce((sum, c) => sum + vol3(c), 0);
  const plus = (row: number): Mistake => mk(Vbig + Vcut, "Die fehlenden Teile gehören nicht zum Körper – ziehe sie ab.", {
    why: "Du hast die fehlenden Stücke zum großen Quader dazugezählt. Sie gehören aber nicht zum Körper, sie sind ja gerade die Lücken.", rule: "Volumen des Körpers = großer Quader − fehlende Stücke.", next: "Ziehe die fehlenden Stücke vom großen Quader ab.",
    tag: "addiert statt abgezogen", short: "Die fehlenden Stücke werden abgezogen, nicht addiert.", code: "k5.ergaenzen-plus", row,
  });
  const worked: WorkedLine[] = [
    wk("Großer Quader", "Ergänze den Körper gedanklich zu einem großen Quader und berechne ihn.", [`${dimText(sh.big, sym)} = ${u(Vbig, cube(sym))}`]),
    wk(sh.cuts.length === 1 ? "Fehlendes Stück" : "Fehlende Stücke", "Berechne jedes Stück, das zum großen Quader fehlt.", [...sh.cuts.map((c) => `${dimText(c, sym)} = ${u(vol3(c), cube(sym))}`), ...(sh.cuts.length > 1 ? [`zusammen: ${fmt(Vcut)} ${cube(sym)}`] : [])]),
    wk("Volumen des Körpers", "Großer Quader minus fehlende Stücke.", [`${u(Vbig, cube(sym))} − ${u(Vcut, cube(sym))} = ${u(sh.V, cube(sym))}`, `V = ${u(sh.V, cube(sym))}`]),
  ];
  const expl = `${dimText(sh.big, sym)} = ${u(Vbig, cube(sym))}; fehlt: ${sh.cuts.map((c) => `${dimText(c, sym)} = ${u(vol3(c), cube(sym))}`).join(" und ")}; V = ${fmt(Vbig)} − ${fmt(Vcut)} = ${u(sh.V, cube(sym))}`;
  if (level < 3) {
    const cutMistakes: Mistake[] = sh.cuts.length > 1 ? [mk(vol3(sh.cuts[0]), "Es fehlen mehrere Stücke.", {
      why: "Du hast nur eines der fehlenden Stücke gerechnet. An dieser Stelle fehlen aber mehrere.", rule: "Fehlende Teile = alle Stücke, die zum großen Quader fehlen.", next: "Suche im Bild alle Stellen, an denen etwas fehlt, und addiere ihre Volumen.",
      tag: "nur ein Stück gerechnet", short: "Es fehlen mehrere Stücke.", code: "k5.ergaenzen-stuecke", row: 1,
    })] : [];
    return {
      intro: [text(`Ergänze den Körper gedanklich zu einem großen Quader.${sh.note ? " " + sh.note : ""}`), shapeFigure(sh)],
      steps: [{ ...step(
        "Berechne das Volumen mit der Ergänzungsmethode.",
        [
          text("großer Quader: ", gapU(Vbig, cube(sym), volumeMistakes(sh.big[0], sh.big[1], sh.big[2], sq(sym), { add: 0, surface: 0, ab: 0, ac: 0, bc: 0, edges: 0 }))),
          text(sh.cuts.length === 1 ? "fehlender Teil: " : "fehlende Teile zusammen: ", gapU(Vcut, cube(sym), cutMistakes)),
          text("Volumen des Körpers: ", gapU(sh.V, cube(sym), [plus(2), bigBox(Vbig, 2, true)])),
        ],
        `Zum großen Quader ${sh.cuts.length === 1 ? "fehlt 1 Stück" : `fehlen ${sh.cuts.length} Stücke`}. Welche Maße hat ${sh.cuts.length === 1 ? "es" : "jedes"}?`,
        expl,
        worked,
      ), hintRetry: `Beginne mit dem großen Quader: ${dimText(sh.big, sym)}. Danach ziehst du die fehlenden Stücke ab.` }],
    };
  }
  return {
    intro: [text(`Ergänze den Körper gedanklich zu einem großen Quader.${sh.note ? " " + sh.note : ""}`), shapeFigure(sh)],
    steps: [{ ...step(
      "Berechne das Volumen des Körpers.",
      [text("V = ", gapU(sh.V, cube(sym), [plus(2), bigBox(Vbig, 0, true)]))],
      `Zum großen Quader ${sh.cuts.length === 1 ? "fehlt 1 Stück" : `fehlen ${sh.cuts.length} Stücke`}. Was ziehst du ab?`,
      expl,
      worked,
    ), hintRetry: `Rechne zuerst den großen Quader: ${dimText(sh.big, sym)} = ${u(Vbig, cube(sym))}. Danach ziehst du die fehlenden Stücke ab.` }],
  };
});

// zus-koerper-methode ----------------------------------------------------------

const METHODS = ["Zerlegen in Teilquader", "Ergänzen zu einem großen Quader", "Beide brauchen gleich viele Rechnungen"];

const zusKoerperMethode = block("zus-koerper-methode", [1, 2, 3], (level, rng) => {
  const sym = pick(rng, SYM3);
  // gewünschte Antwort zuerst festlegen (Zerlegen, Ergänzen, gleich viele), dann passenden Körper bauen
  const want = randInt(rng, 0, 2);
  let sh: Shape;
  if (want === 0) sh = randomAufsatz(rng, sym);
  else if (want === 1) sh = randomEcke(rng, sym, rng() < 0.5);
  else if (rng() < 0.5) sh = randomEcke(rng, sym, false, true);
  else {
    const W = randInt(rng, 5, 9), D = randInt(rng, 4, 7), h1 = randInt(rng, 1, 3);
    sh = shapeAufsatz(W, D, h1, W, randInt(rng, 2, D - 1), h1 + randInt(rng, 2, 4), sym);
  }
  const cuts = sh.cuts.filter((c) => vol3(c) > 0);
  const nZ = sh.parts.length;
  const nE = 1 + cuts.length;
  const best = nZ < nE ? 0 : nZ > nE ? 1 : 2;
  const why = `Zerlegen: ${nZ} Quader berechnen. Ergänzen: ${nE} Quader berechnen (großer Quader und ${cuts.length === 1 ? "ein fehlendes Stück" : `${cuts.length} fehlende Stücke`}).`;
  const intro = [text(sh.note ?? "Bestimme das Volumen des Körpers."), shapeFigure(sh)];
  const useE = best === 1;
  const way = !useE
    ? `${partsWay(sh.parts, sym)}; V = ${u(sh.V, cube(sym))}`
    : `${dimText(sh.big, sym)} = ${u(vol3(sh.big), cube(sym))}; minus ${cuts.map((c) => u(vol3(c), cube(sym))).join(" und ")}; V = ${u(sh.V, cube(sym))}`;
  const methodRule = "Geschickter ist die Methode, bei der du weniger Quader berechnen musst.";
  const methodSel = selWith(METHODS, best, (_o, i) => ({
    message: i === 0 ? "Zähle nach, wie viele Quader du beim Zerlegen berechnen müsstest." : i === 1 ? "Zähle nach, wie viele Quader du beim Ergänzen berechnen müsstest." : "Zähle für beide Methoden nach, ob die Zahl der Quader wirklich gleich ist.",
    why: i === 0 ? "Du hast Zerlegen gewählt. Dabei musst du jeden Teilquader berechnen. Prüfe, ob das hier die wenigsten Rechnungen sind." : i === 1 ? "Du hast Ergänzen gewählt. Dabei musst du den großen Quader und jedes fehlende Stück berechnen. Prüfe, ob das hier die wenigsten Rechnungen sind." : "Du hast gleich viele Rechnungen angenommen. Zähle bei beiden Methoden die Quader einzeln und vergleiche die Zahlen.",
    rule: methodRule, next: "Zähle für beide Methoden die Quader und vergleiche die Anzahl.", tag: "Rechnungen nicht gezählt",
    short: i === 0 ? "Beim Zerlegen zählt jeder Teilquader." : i === 1 ? "Beim Ergänzen zählen der große Quader und jedes fehlende Stück." : "Die Zahlen der Quader sind nicht gleich.", code: "k5.methode-zaehlen", row: 2,
  }));
  const countWorked: WorkedLine[] = [
    wk("Zerlegen zählen", "Zerlege den Körper in Teilquader. Jeder Teilquader ist eine Rechnung.", [`${nZ} Quader`]),
    wk("Ergänzen zählen", "Ergänze zum großen Quader. Der große Quader und jedes fehlende Stück sind je eine Rechnung.", [`1 + ${cuts.length} = ${nE} Quader`]),
    wk("Vergleichen", best === 2 ? "Beide Methoden brauchen gleich viele Rechnungen." : `Geschickter ist die Methode mit weniger Rechnungen: ${METHODS[best]}.`, [`${nZ} und ${nE}`]),
  ];
  const choiceStep = step(
    "Welche Methode ist hier geschickter – mit weniger Rechnungen?",
    [text("Geschickter ist: ", methodSel)],
    `Zähle bei beiden Methoden die Quader. Wie viele brauchst du beim Zerlegen, wie viele beim Ergänzen?`,
    why,
    countWorked,
  );
  if (level === 1) return { intro, steps: [choiceStep] };
  const vStep = { ...step(
    "Berechne das Volumen des Körpers.",
    [text("V = ", gapU(sh.V, cube(sym), [
      bigBox(vol3(sh.big), 1, useE),
      ...(useE ? [mk(vol3(sh.big) + cuts.reduce((s2, c) => s2 + vol3(c), 0), "Beim Ergänzen musst du die fehlenden Stücke abziehen.", {
        why: "Du hast die fehlenden Stücke zum großen Quader dazugezählt. Sie gehören aber nicht zum Körper.", rule: "Volumen des Körpers = großer Quader − fehlende Stücke.", next: "Ziehe die fehlenden Stücke vom großen Quader ab.",
        tag: "addiert statt abgezogen", short: "Die fehlenden Stücke werden abgezogen.", code: "k5.ergaenzen-plus", row: 1,
      })] : []),
    ]))],
    !useE ? `Addiere die ${sh.parts.length} Teilquader. Welche Maße hat jeder?` : `Ziehe die ${sh.cuts.length} fehlenden Stücke vom großen Quader ab.`,
    way,
    !useE
      ? [wk("Teilquader", "Berechne jeden Teilquader.", partsCalc(sh.parts, sym)), wk("Gesamtvolumen", "Addiere die Volumen der Teilquader.", [`${sh.parts.map((p) => u(vol3(p), cube(sym))).join(" + ")} = ${u(sh.V, cube(sym))}`, `V = ${u(sh.V, cube(sym))}`])]
      : [wk("Großer Quader", "Berechne den ganzen Quader.", [`${dimText(sh.big, sym)} = ${u(vol3(sh.big), cube(sym))}`]), wk("Fehlende Stücke abziehen", "Ziehe jedes fehlende Stück vom großen Quader ab.", [`fehlt: ${cuts.map((c) => u(vol3(c), cube(sym))).join(" und ")}`, `V = ${u(sh.V, cube(sym))}`])],
  ), hintRetry: useE
    ? `Rechne zuerst den großen Quader: ${dimText(sh.big, sym)} = ${u(vol3(sh.big), cube(sym))}. Danach ziehst du die fehlenden Stücke ab.`
    : `Beginne mit dem ersten Teilquader: ${partsCalc(sh.parts, sym)[0]}. Danach kommen die anderen Teile dazu.` };
  if (level === 2) return { intro, steps: [choiceStep, vStep] };
  return {
    intro,
    steps: [
      step(
        "Wie viele Quader musst du bei jeder Methode berechnen?",
        [text("Zerlegen: ", gapU(nZ, "Quader")), text("Ergänzen: ", gapU(nE, "Quader", [mk(cuts.length, "Den großen Quader musst du auch berechnen.", {
          why: "Du hast nur die fehlenden Stücke gezählt. Beim Ergänzen gehört auch der große Quader dazu, von dem du sie abziehst.", rule: "Ergänzen: großer Quader plus jedes fehlende Stück.", next: "Zähle den großen Quader zu den fehlenden Stücken dazu.",
          tag: "großer Quader vergessen", short: "Der große Quader zählt auch.", code: "k5.methode-gross", row: 1,
        })])), text("Geschickter ist: ", methodSel)],
        `Beim Ergänzen zählt 1 großer Quader mit, dazu jedes fehlende Stück. Zähle zuerst die fehlenden Stücke.`,
        why,
        countWorked,
      ),
      vStep,
    ],
  };
});

// zus-koerper-fehler -------------------------------------------------------------

const ERR_TEXT = {
  gleich: "Die beiden Teilquader haben nicht dasselbe Volumen.",
  doppelt: "Ein Stück wurde doppelt gezählt (die Teilquader überlappen sich).",
  plus: "Beim Ergänzen muss das fehlende Stück abgezogen werden, nicht addiert.",
  hoehe: "Der rechte Quader hat eine andere Höhe.",
  erste: "Der linke Quader ist höher: Für ihn wurde die Höhe des rechten Quaders genommen.",
};
type ErrKind = keyof typeof ERR_TEXT;

const zusKoerperFehler = block("zus-koerper-fehler", [1, 2, 3], (level, rng) => {
  const sym = pick(rng, SYM3);
  const name = pick(rng, NAMES);
  const sh = randomL(rng, sym);
  const [p1, p2] = sh.parts;
  const v1 = vol3(p1), v2 = vol3(p2);
  const W = sh.big[0];
  // Fehlerzeile gleichmäßig auf Zeile 1, 2 und 3 verteilen
  const targetLine = randInt(rng, 0, 2);
  let kind: ErrKind | "richtig" = level === 1 && rng() < 0.5
    ? "richtig"
    : targetLine === 0 ? "erste" : targetLine === 1 ? pick(rng, ["gleich", "doppelt", "hoehe"] as const) : "plus";
  // „Quader 2 hat dasselbe Volumen“ ist nur ein Fehler, wenn die Teilquader wirklich verschieden groß sind.
  if (kind === "gleich" && v1 === v2) kind = "doppelt";
  let lines: string[];
  let wrongLine = -1;
  let shown = sh.V;
  const cutV = vol3(sh.cuts[0]);
  const correctWay = kind === "plus"
    ? `${dimText(sh.big, sym)} = ${u(vol3(sh.big), cube(sym))}; ${dimText(sh.cuts[0], sym)} = ${u(cutV, cube(sym))}; V = ${u(vol3(sh.big), cube(sym))} − ${u(cutV, cube(sym))} = ${u(sh.V, cube(sym))}`
    : `${partsWay(sh.parts, sym)}; V = ${u(sh.V, cube(sym))}`;
  const correctCalc = kind === "plus"
    ? [`${dimText(sh.big, sym)} = ${u(vol3(sh.big), cube(sym))}`, `${dimText(sh.cuts[0], sym)} = ${u(cutV, cube(sym))}`, `${u(vol3(sh.big), cube(sym))} − ${u(cutV, cube(sym))} = ${u(sh.V, cube(sym))}`]
    : [...partsCalc(sh.parts, sym), `${u(v1, cube(sym))} + ${u(v2, cube(sym))} = ${u(sh.V, cube(sym))}`];
  if (kind === "richtig") {
    lines = [`Quader 1: ${dimText(p1, sym)} = ${u(v1, cube(sym))}`, `Quader 2: ${dimText(p2, sym)} = ${u(v2, cube(sym))}`, `V = ${fmt(v1)} + ${fmt(v2)} = ${u(sh.V, cube(sym))}`];
  } else if (kind === "erste") {
    const h = p2[2];
    const vv = p1[0] * p1[1] * h;
    lines = [`Quader 1: ${dimText([p1[0], p1[1], h], sym)} = ${u(vv, cube(sym))}`, `Quader 2: ${dimText(p2, sym)} = ${u(v2, cube(sym))}`, `V = ${fmt(vv)} + ${fmt(v2)} = ${u(vv + v2, cube(sym))}`];
    wrongLine = 0; shown = vv + v2;
  } else if (kind === "gleich") {
    lines = [`Quader 1: ${dimText(p1, sym)} = ${u(v1, cube(sym))}`, "Quader 2 hat dasselbe Volumen.", `V = 2 · ${fmt(v1)} = ${u(2 * v1, cube(sym))}`];
    wrongLine = 1; shown = 2 * v1;
  } else if (kind === "doppelt") {
    const vv = W * p2[1] * p2[2];
    lines = [`Quader 1: ${dimText(p1, sym)} = ${u(v1, cube(sym))}`, `Quader 2: ${dimText([W, p2[1], p2[2]], sym)} = ${u(vv, cube(sym))}`, `V = ${fmt(v1)} + ${fmt(vv)} = ${u(v1 + vv, cube(sym))}`];
    wrongLine = 1; shown = v1 + vv;
  } else if (kind === "plus") {
    lines = [`großer Quader: ${dimText(sh.big, sym)} = ${u(vol3(sh.big), cube(sym))}`, `fehlendes Stück: ${dimText(sh.cuts[0], sym)} = ${u(cutV, cube(sym))}`, `V = ${fmt(vol3(sh.big))} + ${fmt(cutV)} = ${u(vol3(sh.big) + cutV, cube(sym))}`];
    wrongLine = 2; shown = vol3(sh.big) + cutV;
  } else {
    const hh = p1[2] - p2[2];
    const vv = p2[0] * p2[1] * hh;
    lines = [`Quader 1: ${dimText(p1, sym)} = ${u(v1, cube(sym))}`, `Quader 2: ${dimText([p2[0], p2[1], hh], sym)} = ${u(vv, cube(sym))}`, `V = ${fmt(v1)} + ${fmt(vv)} = ${u(v1 + vv, cube(sym))}`];
    wrongLine = 1; shown = v1 + vv;
    if (hh === p2[2]) return zusKoerperFehler.generate(level, rng);
  }
  const intro = [text(`${name} hat das Volumen des Körpers berechnet:`), shapeFigure(sh), ...lines.map((l, i) => text(`(${i + 1}) ${l}`))];
  const rule = "Prüfe jede Zeile an der Zeichnung: Welche Maße hat jeder Teilquader wirklich, und werden Teile addiert oder (beim Ergänzen) abgezogen?";
  const worked: WorkedLine[] = [
    wk("Zeichnung ablesen", "Lies an der Zeichnung die Maße jedes Teilquaders ab und vergleiche mit den Zeilen.", correctCalc),
    wk("Ergebnis", kind === "richtig" ? "Alle Zeilen stimmen mit der Zeichnung überein." : ERR_TEXT[kind], [kind === "richtig" ? "richtig" : `Zeile (${wrongLine + 1}) ist falsch`, `richtig: ${correctWay}`]),
  ];
  if (level === 1) {
    const verdict = selWith(RICHTIG_FALSCH, kind === "richtig" ? 0 : 1, (_o, i) => i === 0
      ? { message: "Prüfe jede Zeile an der Zeichnung.", why: `Du hast die Rechnung von ${name} für richtig gehalten. Vergleiche aber jede Zeile mit den Maßen in der Zeichnung.`, rule, next: "Lies für jeden Teilquader die Maße in der Zeichnung ab und vergleiche sie mit der Rechnung.", tag: "Fehler übersehen", short: "Die Maße jeder Zeile an der Zeichnung prüfen.", code: "k5.fehler-uebersehen", row: 0 }
      : { message: "Prüfe jede Zeile an der Zeichnung.", why: `Du hast die Rechnung von ${name} für falsch gehalten. Vergleiche jede Zeile noch einmal mit den Maßen in der Zeichnung.`, rule, next: "Lies für jeden Teilquader die Maße in der Zeichnung ab und rechne nach.", tag: "richtige Rechnung angezweifelt", short: "Die Zeilen stimmen mit der Zeichnung überein.", code: "k5.fehler-angezweifelt", row: 0 });
    return {
      intro,
      steps: [step(
        `Stimmt die Rechnung von ${name}?`,
        [text("Die Rechnung ist ", verdict, ".")],
        "Prüfe jede der 3 Zeilen: Passen die Maße zur Zeichnung? Passt das Rechenzeichen zur Methode (Zerlegen: addieren, Ergänzen: abziehen)?",
        kind === "richtig" ? `Richtig: ${correctWay}` : `Falsch: ${ERR_TEXT[kind]} Richtig: ${correctWay}`,
        worked,
      )],
    };
  }
  const k = kind === "richtig" ? "gleich" : kind;
  const node = withCards({ t: "choice", options: lines.map((l, i) => `(${i + 1}) ${l}`), answer: [wrongLine] }, (option) => {
    const i = lines.findIndex((l, j) => `(${j + 1}) ${l}` === option);
    return i > wrongLine
      ? { message: "Diese Zeile rechnet mit den Angaben davor richtig weiter.", why: `Die Zeile (${i + 1}) folgt aus den Zeilen davor. Der Fehler steckt weiter oben.`, rule, next: "Suche die erste Zeile, deren Maße nicht zur Zeichnung passen.", tag: "Folgezeile gewählt", short: "Diese Zeile folgt nur aus dem Fehler davor.", code: "k5.fehler-zeile", row: 0 }
      : { message: "Diese Zeile passt zur Zeichnung.", why: `In Zeile (${i + 1}) stimmen die Maße mit der Zeichnung überein.`, rule, next: "Prüfe die anderen Zeilen: Lies die Maße in der Zeichnung ab und vergleiche.", tag: "richtige Zeile gewählt", short: "Diese Zeile stimmt mit der Zeichnung überein.", code: "k5.fehler-zeile", row: 0 };
  });
  const lineStep = step(
    `In welcher Zeile steckt der Fehler?`,
    [node],
    `Lies bei ${name} in jeder der 3 Zeilen Länge, Breite und Höhe an der Zeichnung ab.`,
    `Zeile (${wrongLine + 1}): ${ERR_TEXT[k]}`,
    worked,
  );
  if (level === 2) return { intro, steps: [lineStep] };
  const sameError: Record<ErrKind, string> = {
    gleich: "Das ist das Ergebnis, wenn man beide Teilquader gleich groß annimmt. Rechne jeden Teilquader mit seinen eigenen Maßen.",
    doppelt: "Das ist das Ergebnis mit einem doppelt gezählten Stück. Die Teilquader dürfen sich nicht überlappen.",
    plus: "Das ist das Ergebnis, bei dem das fehlende Stück addiert wurde. Es muss abgezogen werden.",
    hoehe: "Das ist das Ergebnis mit der falschen Höhe für den rechten Quader. Lies seine eigene Höhe ab.",
    erste: "Das ist das Ergebnis mit der falschen Höhe für den linken Quader. Lies seine eigene Höhe ab.",
  };
  return {
    intro,
    steps: [
      lineStep,
      { ...step("Berechne das Volumen richtig.", [text("V = ", gapU(sh.V, cube(sym), [mk(shown, `Das ist das falsche Ergebnis von ${name}.`, {
        why: sameError[k], rule, next: "Rechne die Aufgabe neu und vermeide den Fehler aus der ersten Aufgabe.", tag: "Fehler übernommen", short: `Das ist das falsche Ergebnis von ${name}.`, code: "k5.fehler-uebernommen", row: 1,
      })]))], `Zerlege in 2 Quader ohne Überlappen, oder ergänze und ziehe ab.`, correctWay, [
        wk("Ansatz", "Zerlege ohne Überlappen und addiere, oder ergänze zu einem großen Quader und ziehe ab."),
        wk("Rechnen", "Rechne mit den Maßen aus der Zeichnung.", correctCalc),
      ]), hintRetry: `Beginne mit der ersten Zeile: ${correctCalc[0]}. Danach rechnest du Schritt für Schritt weiter.` },
    ],
  };
});

// zus-koerper-sachaufgaben -------------------------------------------------------

interface SachShape { id: string; intro: string; sh: Shape; ask: string; target?: "ℓ" | "dm³" }

function sachShape(rng: Rng, level: Level): SachShape {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const cases: (() => SachShape)[] = [
      () => { const sh = shapeL(pick(rng, [1, 2]), pick(rng, [4, 5]), pick(rng, [8, 9]), 4, pick(rng, [4, 5]), "dm"); return { id: "betonstuhl", intro: "Im Park steht ein Stuhl aus Beton mit Lehne (Maße in der Zeichnung).", sh, ask: "Wie viel Beton steckt in dem Stuhl?" }; },
      () => { const d = pick(rng, [10, 12, 15]); const sh = shapeL(pick(rng, [1, 2]), 4, pick(rng, [8, 9]), 4, d, "dm"); return { id: "bank", intro: `Eine Sitzbank aus Beton hat eine Rückenlehne. Sie ist ${u(d, "dm")} lang.`, sh, ask: "Wie viel Beton braucht man für die Bank?" }; },
      () => { const sh = shapeAufsatz(pick(rng, [6, 8]), pick(rng, [4, 6]), 2, pick(rng, [2, 3]), 2, pick(rng, [5, 6]), "dm"); return { id: "podest", intro: "Für die Schulaufführung wird ein Podest mit Aufsatz gebaut.", sh, ask: "Wie viel Platz nimmt das Podest ein? Berechne sein Volumen." }; },
      () => { const sh = shapeAufsatz(pick(rng, [20, 24]), pick(rng, [20, 24]), pick(rng, [6, 8]), pick(rng, [10, 12]), pick(rng, [10, 12]), pick(rng, [12, 14]), "cm"); return { id: "torte", intro: `${name} backt eine zweistöckige Torte in Quaderform (Maße in der Zeichnung).`, sh, ask: "Welches Volumen hat die Torte?" }; },
      () => { const sh = shapeTribuene(pick(rng, [6, 8, 10]), [1, 1], [1, 2], "m"); return { id: "tribuene", intro: "Am Sportplatz steht eine kleine Tribüne aus Beton mit zwei Stufen.", sh, ask: "Wie viel Beton steckt in der Tribüne?" }; },
      () => { const sh = shapeL(pick(rng, [4, 6]), pick(rng, [6, 8]), pick(rng, [6, 8]), pick(rng, [2, 3]), pick(rng, [4, 5]), "dm"); return { id: "schaumstoff", intro: "In der Turnhalle gibt es einen Bauklotz aus Schaumstoff in L-Form.", sh, ask: "Welches Volumen hat der Bauklotz?" }; },
      () => { const sh = shapeAufsatz(pick(rng, [8, 10]), pick(rng, [6, 8]), 2, pick(rng, [3, 4]), pick(rng, [3, 4]), pick(rng, [8, 10]), "dm"); return { id: "sockel", intro: "Eine Figur im Museum steht auf einem Sockel aus Stein mit Aufsatz.", sh, ask: "Welches Volumen hat der Sockel mit Aufsatz?" }; },
    ];
    return pick(rng, cases)();
  }
  if (level === 2) {
    // Maße in cm, Ergebnis in Litern (Füllung) oder dm³ (fester Körper)
    const cases: (() => SachShape)[] = [
      () => { const sh = shapeL(pick(rng, [40, 50, 60]), pick(rng, [40, 60, 80]), pick(rng, [60, 80]), pick(rng, [20, 30, 40]), pick(rng, [40, 50]), "cm"); return { id: "hochbeet", intro: `${name} füllt ein Hochbeet mit zwei Ebenen ganz mit Erde. So sieht die Erde im Beet aus (Maße in der Zeichnung):`, sh, ask: "Wie viel Liter Erde passen hinein?", target: "ℓ" }; },
      () => { const sh = shapeEcke(pick(rng, [60, 80, 100]), pick(rng, [40, 50, 60]), pick(rng, [40, 50]), 20, 20, 20, "cm"); return { id: "sandkiste", intro: "In eine Sandkiste ist vorne oben rechts ein würfelförmiger Sitz eingebaut. So sieht der Sand in der vollen Kiste aus:", sh, ask: "Wie viel Liter Sand passen in die Kiste?", target: "ℓ" }; },
      () => { const sh = shapeTreppe(3, pick(rng, [20, 30]), pick(rng, [10, 20]), pick(rng, [40, 50]), "cm"); return { id: "schaumtreppe", intro: "Für den Kindergarten wird eine Treppe aus Schaumstoff gebaut.", sh, ask: "Wie viel Schaumstoff wird gebraucht? Gib das Ergebnis in dm³ an.", target: "dm³" }; },
      () => { const sh = shapeAufsatz(pick(rng, [60, 80]), pick(rng, [40, 60]), pick(rng, [20, 30]), pick(rng, [20, 30]), pick(rng, [20, 30]), pick(rng, [50, 60]), "cm"); return { id: "spielburg", intro: "Eine Spielburg aus Schaumstoff besteht aus einem Sockel und einem Turm.", sh, ask: "Wie viel Schaumstoff steckt darin? Gib das Ergebnis in dm³ an.", target: "dm³" }; },
      () => { const sh = shapeL(pick(rng, [30, 40]), pick(rng, [40, 50, 60]), pick(rng, [40, 50]), pick(rng, [20, 30]), pick(rng, [30, 40]), "cm"); return { id: "blumenkasten", intro: "Ein Blumenkasten hat zwei Fächer: ein tiefes und ein flaches. So sieht die Erde darin aus (Maße in der Zeichnung):", sh, ask: "Wie viel Liter Erde passen hinein?", target: "ℓ" }; },
      () => { const hs = pick(rng, [[15, 30], [20, 40]]); const sh = shapeTribuene(pick(rng, [40, 50, 60]), [pick(rng, [20, 25]), pick(rng, [20, 25])], hs, "cm"); return { id: "stufenblock", intro: "Ein massiver Holzblock mit zwei Stufen dient als Tritt vor der Tafel.", sh, ask: "Wie viel Holz steckt darin? Gib das Ergebnis in dm³ an.", target: "dm³" }; },
    ];
    for (let i = 0; i < 20; i++) {
      const c = pick(rng, cases)();
      if (c.sh.V % 1000 === 0) return c;
    }
    return { id: "hochbeet", intro: "Ein Hochbeet mit zwei Ebenen (Innenmaße in der Zeichnung) wird mit Erde gefüllt.", sh: shapeL(50, 50, 80, 40, 50, "cm"), ask: "Wie viel Liter Erde passen hinein?", target: "ℓ" };
  }
  // Stufe 3: Treppe aus gleichen Stufen
  const n = pick(rng, [3, 4, 5]);
  const t = pick(rng, [25, 30]), r = pick(rng, [15, 20]), b = pick(rng, [100, 120, 150]);
  const sh = shapeTreppe(n, t, r, b, "cm");
  const ctxs = [
    { id: "betontreppe", intro: `Eine Betontreppe im Garten hat ${n} Stufen. Jede Stufe ist ${t} cm tief und ${r} cm hoch, die Treppe ist ${fmt(b)} cm breit.` },
    { id: "schwimmbad", intro: `Im Schwimmbad führt eine Treppe aus Beton mit ${n} Stufen ins Becken. Jede Stufe ist ${t} cm tief und ${r} cm hoch, die Treppe ist ${fmt(b)} cm breit.` },
    { id: "buehne", intro: `Vor der Bühne der Aula steht eine massive Holztreppe mit ${n} Stufen: je ${t} cm tief und ${r} cm hoch, ${fmt(b)} cm breit.` },
    { id: "spielplatz", intro: `Auf dem Spielplatz gibt es eine Treppe aus Hartgummi mit ${n} Stufen: je ${t} cm tief und ${r} cm hoch, ${fmt(b)} cm breit.` },
    { id: "deich", intro: `Am Nordseedeich führt eine Treppe aus Beton mit ${n} Stufen nach oben: je ${t} cm tief und ${r} cm hoch, ${fmt(b)} cm breit.` },
    { id: "turnhalle", intro: `In der Turnhalle steht eine Treppe aus Schaumstoffblöcken mit ${n} Stufen: je ${t} cm tief und ${r} cm hoch, ${fmt(b)} cm breit.` },
    { id: "harz", intro: `Auf einem Wanderweg im Harz wird eine Treppe aus Sandstein mit ${n} Stufen gebaut: je ${t} cm tief und ${r} cm hoch, ${fmt(b)} cm breit.` },
  ];
  const c = pick(rng, ctxs);
  return { id: c.id, intro: c.intro, sh, ask: "Wie viel Material braucht man? Gib das Ergebnis in dm³ an." };
}

const zusKoerperSachaufgaben = block("zus-koerper-sachaufgaben", [1, 2, 3], (level, rng) => {
  const c = sachShape(rng, level);
  const sh = c.sh;
  const sym = level === 1 ? sh.labels[0].text.split(" ").pop()! : "cm";
  const fig = shapeFigure(sh);
  if (level === 1) {
    return {
      context: ctx("sach55", c.id),
      intro: [text(c.intro + (sh.note ? " " + sh.note : "")), fig],
      steps: [{ ...step(
        c.ask,
        [text("V = ", gapU(sh.V, cube(sym), [bigBox(vol3(sh.big), 1), allSame(sh.parts.reduce((s2, p) => s2 + p[0] * p[1] * sh.big[2], 0), 1)]))],
        `Zerlege den Körper in ${sh.parts.length} Quader, oder ergänze ihn zu einem großen.`,
        `${partsWay(sh.parts, sym)}; V = ${u(sh.V, cube(sym))}`,
        [
          wk("Teilquader", "Zerlege den Körper in Quader und berechne jeden mit seinen eigenen Maßen.", partsCalc(sh.parts, sym)),
          wk("Gesamtvolumen", "Addiere die Volumen der Teilquader.", [`${sh.parts.map((p) => u(vol3(p), cube(sym))).join(" + ")} = ${u(sh.V, cube(sym))}`, `V = ${u(sh.V, cube(sym))}`]),
        ],
      ), hintRetry: `Beginne mit dem ersten Teilquader: ${partsCalc(sh.parts, sym)[0]}. Danach kommen die anderen Teile dazu.` }],
    };
  }
  if (level === 2) {
    const unitTo = c.target ?? "ℓ";
    return {
      context: ctx("sach55", c.id),
      intro: [text(c.intro + (sh.note ? " " + sh.note : "")), fig],
      steps: [
        { ...step("Berechne das Volumen in cm³.", [text("V = ", gapU(sh.V, "cm³", [bigBox(vol3(sh.big), 1)]))], `Zerlege den Körper in ${sh.parts.length} Quader, oder ergänze ihn zu einem großen.`, `${partsWay(sh.parts, "cm")}; V = ${u(sh.V, "cm³")}`, [
          wk("Teilquader", "Zerlege den Körper in Quader und berechne jeden mit seinen eigenen Maßen.", partsCalc(sh.parts, "cm")),
          wk("Gesamtvolumen", "Addiere die Volumen der Teilquader.", [`${sh.parts.map((p) => u(vol3(p), "cm³")).join(" + ")} = ${u(sh.V, "cm³")}`, `V = ${u(sh.V, "cm³")}`]),
        ]), hintRetry: `Beginne mit dem ersten Teilquader: ${partsCalc(sh.parts, "cm")[0]}. Danach kommen die anderen Teile dazu.` },
        step(c.ask, [text(gapU(sh.V / 1000, unitTo, [
          noConvert(sh.V, "cm³", unitTo === "ℓ" ? "Liter" : "dm³", 1),
          wrongHundred(sh.V / 100, "dm³", "cm³", 1),
        ]))], "1 ℓ = 1 dm³ = 1000 cm³", `${u(sh.V, "cm³")} = ${u(sh.V / 1000, "dm³")}${c.target === "ℓ" ? ` = ${u(sh.V / 1000, "ℓ")}` : ""}`, [
          wk("Umrechnungszahl", "1 dm³ = 1000 cm³, also durch 1000 teilen. Liter und dm³ sind gleich groß.", ["1 ℓ = 1 dm³ = 1000 cm³"]),
          wk("Umrechnen", `Wandle das Volumen in ${unitTo} um.`, [`${fmt(sh.V)} cm³ = ${fmt(sh.V / 1000)} dm³${unitTo === "ℓ" ? ` = ${fmt(sh.V / 1000)} ℓ` : ""}`]),
        ]),
      ],
    };
  }
  const n = sh.parts.length;
  const [t, b, r] = [sh.parts[0][0], sh.parts[0][1], sh.parts[n - 1][2]];
  const one = t * r * b;
  const tri = (n * (n + 1)) / 2;
  return {
    context: ctx("sach55", c.id),
    intro: [text(c.intro), fig],
    steps: [
      { ...step(
        "Die Treppe lässt sich in gleich große Stufen-Klötze zerlegen: jeder so groß wie die unterste Stufe ganz rechts. Berechne das Volumen eines Klotzes und zähle die Klötze.",
        [text("Volumen eines Klotzes: ", gapU(one, "cm³", volumeMistakes(t, r, b, "cm²", { add: 0, surface: 0, ab: 0, ac: 0, bc: 0, edges: 0 }))), text("Anzahl der Klötze: ", gapU(tri, "", [mk(n, "Die Säulen sind verschieden hoch.", {
          why: "Du hast jede Säule als einen einzigen Klotz gezählt. Die Säulen sind aber verschieden hoch.", rule: "Klötze = alle Klötze aller Säulen zusammen.", next: "Zähle für jede Säule, wie viele Klötze übereinanderliegen, und addiere.",
          tag: "Säulen als je einen Klotz gezählt", short: "Die Säulen sind verschieden hoch.", code: "k5.zus-saeulen", row: 1,
        })], { unit: undefined }))],
        `Die Säule ganz rechts ist 1 Klotz hoch, die daneben 2 Klötze, … Die linke Säule ist ${n} Klötze hoch.`,
        `${t} · ${r} · ${b} = ${fmt(one)} cm³; 1 + 2 + … + ${n} = ${tri} Klötze`,
        [
          wk("Ein Klotz", "Ein Klotz ist so groß wie die unterste Stufe: Tiefe mal Höhe mal Breite.", [`${t} cm · ${r} cm · ${b} cm = ${fmt(one)} cm³`]),
          wk("Klötze zählen", "Die Säulen sind 1, 2, … Klötze hoch. Zähle alle Säulen zusammen.", [`${Array.from({ length: n }, (_, i) => i + 1).join(" + ")} = ${tri} Klötze`]),
        ],
      ), hintRetry: `Ein Klotz ist so groß wie die unterste Stufe: ${t} cm · ${r} cm · ${b} cm. Zähle danach die Klötze aller Säulen.` },
      { ...step(
        c.ask,
        [text("V = ", gapU(sh.V / 1000, "dm³", [
          noConvert(sh.V, "cm³", "dm³", 1),
          ...(Number.isInteger((n * one) / 1000) ? [mk((n * one) / 1000, "Nicht jede Säule ist nur einen Klotz hoch.", {
            why: "Du hast mit so vielen Klötzen gerechnet, wie es Säulen gibt. Die meisten Säulen bestehen aber aus mehreren Klötzen.", rule: "Volumen = Anzahl aller Klötze · Volumen eines Klotzes.", next: "Nimm die Zahl aller Klötze aus dem ersten Schritt mal das Volumen eines Klotzes.",
            tag: "Säulen als je einen Klotz gezählt", short: "Es zählen alle Klötze, nicht nur die Säulen.", code: "k5.zus-saeulen", row: 0,
          })] : []),
        ]))],
        "Volumen = Anzahl der Klötze · Volumen eines Klotzes. Dann in dm³ umrechnen: 1000 cm³ = 1 dm³.",
        `${tri} · ${fmt(one)} cm³ = ${fmt(sh.V)} cm³ = ${fmt(sh.V / 1000)} dm³`,
        [
          wk("Volumen in cm³", "Anzahl der Klötze mal Volumen eines Klotzes.", [`${tri} · ${fmt(one)} cm³ = ${fmt(sh.V)} cm³`]),
          wk("In dm³", "1 dm³ = 1000 cm³, also durch 1000 teilen.", [`${fmt(sh.V)} cm³ = ${fmt(sh.V / 1000)} dm³`]),
        ],
      ), hintRetry: `Rechne zuerst die Anzahl der Klötze mal das Volumen eines Klotzes: ${tri} · ${fmt(one)} cm³. Danach rechnest du in dm³ um.` },
    ],
  };
});

// zus-koerper-oberflaeche ---------------------------------------------------------

/** Rechenweg über die drei Ansichten (gilt für Körper ohne Einbuchtungen) */
function oViews(sh: Shape, sym: string): string {
  const [A, B, C] = [projectionArea(sh.boxes, "front"), projectionArea(sh.boxes, "top"), projectionArea(sh.boxes, "side")];
  if (2 * (A + B + C) !== sh.O) return `O = ${u(sh.O, sq(sym))}`;
  return `vorne ${fmt(A)}, oben ${fmt(B)}, rechts ${fmt(C)}; O = 2 · (${fmt(A)} + ${fmt(B)} + ${fmt(C)}) = ${u(sh.O, sq(sym))}`;
}

const zusKoerperOberflaeche = block("zus-koerper-oberflaeche", [1, 2, 3], (level, rng) => {
  const sym = pick(rng, SYM3);
  const ruleO = "Oberflächeninhalt = Summe aller Außenflächen. Bei Körpern ohne Einbuchtung: 2 · (vorne + oben + rechts).";
  if (level === 1) {
    const sh = randomL(rng, sym);
    const [p1, p2] = sh.parts;
    const front = p1[0] * p1[2] + p2[0] * p2[2];
    const topA = sh.big[0] * sh.big[1];
    const side = p1[2] * p1[1];
    return {
      intro: [text("Tipp: Gegenüberliegende Seiten sind zusammen gleich groß – vorne wie hinten, oben wie unten, rechts wie links."), shapeFigure(sh)],
      steps: [{ ...step(
        "Berechne den Oberflächeninhalt Schritt für Schritt.",
        [
          { t: "table", head: [["Blick von …"], ["sichtbare Fläche"]], rows: [
            [["vorne (L-Form)"], [gapU(front, sq(sym), [mk(sh.big[0] * sh.big[2], "Die L-Fläche ist kleiner als das ganze Rechteck: Zerlege sie in zwei Rechtecke.", {
              why: "Du hast das ganze Rechteck gerechnet. Die L-Form füllt es nicht aus: Oben rechts fehlt ein Stück.", rule: ruleO, next: "Zerlege die L-Fläche in zwei Rechtecke und addiere ihre Flächeninhalte.",
              tag: "Lücke mitgezählt", short: "Die L-Fläche ist kleiner als das Rechteck.", code: "k5.zus-luecke", row: 0,
            })])]],
            [["oben (alle Flächen nach oben)"], [gapU(topA, sq(sym), [mk(p1[0] * p1[1], "Auch die obere Fläche des niedrigen Teils zählt.", {
              why: "Du hast nur die obere Fläche des hohen Teils gerechnet. Von oben sieht man aber auch die Fläche des niedrigen Teils.", rule: ruleO, next: "Von oben ist alles zu sehen, was nach oben zeigt: Rechne die ganze Länge mal die Tiefe.",
              tag: "obere Fläche unvollständig", short: "Die obere Fläche des niedrigen Teils fehlt.", code: "k5.zus-oben", row: 0,
            })])]],
            [["rechts (alle Flächen nach rechts)"], [gapU(side, sq(sym), [mk(p2[2] * p2[1], "Auch die Stufe zwischen hohem und niedrigem Teil zeigt nach rechts.", {
              why: "Du hast nur die rechte Seitenfläche des niedrigen Teils gerechnet. Auch die Stufe darüber zeigt nach rechts.", rule: ruleO, next: "Zähle alle Flächen, die nach rechts zeigen: von ganz unten bis zur Höhe des hohen Teils.",
              tag: "Stufenfläche vergessen", short: "Die Fläche der Stufe fehlt.", code: "k5.zus-stufe-flaeche", row: 0,
            })])]],
          ] },
          text("O = 2 · (vorne + oben + rechts) = ", gapU(sh.O, sq(sym), [mk(front + topA + side, "Jede Seite gibt es zweimal: vorne und hinten, oben und unten, rechts und links.", {
            why: "Du hast die drei sichtbaren Ansichten nur einmal gezählt. Auf der Rückseite, unten und links liegen gleich große Flächen.", rule: ruleO, next: "Verdopple die Summe der drei Ansichten.",
            tag: "Fläche nur einmal gezählt", short: "Jede Ansicht gibt es zweimal.", code: "k5.o-einmal", row: 1,
          })])),
        ],
        `Der hohe Teil ist ${u(p1[0], sym)} breit, der niedrige ${u(p2[0], sym)}. Welche Flächen siehst du von vorne?`,
        `vorne: ${p1[0]} · ${p1[2]} + ${p2[0]} · ${p2[2]} = ${front}; oben: ${sh.big[0]} · ${sh.big[1]} = ${topA}; rechts: ${p1[2]} · ${p1[1]} = ${side}; O = 2 · ${front + topA + side} = ${u(sh.O, sq(sym))}`,
        [
          wk("Drei Ansichten", "Berechne die sichtbaren Flächen von vorne, von oben und von rechts.", [`vorne: ${u(p1[0], sym)} · ${u(p1[2], sym)} + ${u(p2[0], sym)} · ${u(p2[2], sym)} = ${u(front, sq(sym))}`, `oben: ${u(sh.big[0], sym)} · ${u(sh.big[1], sym)} = ${u(topA, sq(sym))}`, `rechts: ${u(p1[2], sym)} · ${u(p1[1], sym)} = ${u(side, sq(sym))}`]),
          wk("Oberflächeninhalt", "Jede Ansicht gibt es zweimal, also verdoppelst du die Summe.", [`2 · (${u(front, sq(sym))} + ${u(topA, sq(sym))} + ${u(side, sq(sym))}) = ${u(sh.O, sq(sym))}`, `O = ${u(sh.O, sq(sym))}`]),
        ],
      ), hintRetry: `Beginne von vorne: ${p1[0]} · ${p1[2]} + ${p2[0]} · ${p2[2]}. Zähle dann die Flächen von oben und von rechts.` }],
    };
  }
  let sh: Shape;
  if (level === 2) sh = pick(rng, [() => randomL(rng, sym), () => randomTribuene(rng, sym, 2), () => randomAufsatz(rng, sym)])();
  else sh = pick(rng, [() => randomTreppe(rng, sym), () => randomTribuene(rng, sym, 3), () => randomEcke(rng, sym, true), () => randomEcke(rng, sym, false, true)])();
  const [W, D, H] = sh.big;
  const boxO = surface(W, D, H);
  const frontA = projectionArea(sh.boxes, "front");
  const retryO = sh.kind === "ecke"
    ? sh.cuts[0][2] === H
      ? `Nimm zuerst den großen Quader: 2 · (${W} · ${D} + ${W} · ${H} + ${D} · ${H}) = ${u(boxO, sq(sym))}. Was fehlt?`
      : `Rechne zuerst die Oberfläche des großen Quaders mit ${u(W, sym)}, ${u(D, sym)} und ${u(H, sym)}. Dann vergleichst du Ecke und Außenflächen.`
    : `Von vorne sind ${u(frontA, sq(sym))} zu sehen. Vorne und hinten ergeben zusammen 2 · ${fmt(frontA)} ${sq(sym)}.`;
  const mistakes: Mistake[] = [
    mk(sh.V, "Das ist das Volumen. Gesucht ist die Oberfläche.", {
      why: "Das Volumen zählt die Würfel im Inneren. Gefragt ist die Fläche der Außenhaut.", rule: ruleO, next: "Berechne die Flächen von vorne, oben und rechts und verdopple ihre Summe.",
      tag: "Volumen statt Oberfläche", short: "Das ist das Volumen.", code: "k5.o-volumen", row: 1,
    }),
    mk(sh.O / 2, "Jede Ansicht gibt es zweimal.", {
      why: "Du hast von jeder Ansicht nur eine Seite gezählt. Rückseite, Unterseite und die linke Seite liegen gegenüber und sind gleich groß.", rule: ruleO, next: "Verdopple das Ergebnis.",
      tag: "Fläche nur einmal gezählt", short: "Jede Ansicht gibt es zweimal.", code: "k5.o-einmal", row: 1,
    }),
  ];
  if (sh.kind !== "ecke") mistakes.push(mk(boxO, "Das ist die Oberfläche des großen Quaders drumherum.", {
    why: "Das ist die Oberfläche des Quaders, in den der Körper hineinpasst. Bei Stufen oder Aufsätzen sind die Vorderseiten aber kleiner als beim großen Quader.", rule: ruleO, next: "Berechne die Ansichten von vorne, oben und rechts für den Körper selbst.",
    tag: "umgebender Quader", short: "Das ist die Oberfläche des großen Quaders.", code: "k5.zus-quader", row: 1,
  }));
  if (sh.kind === "ecke" && sh.cuts[0][2] === H) {
    const [p, r] = [sh.cuts[0][0], sh.cuts[0][1]];
    mistakes.push(mk(boxO, `Durch das fehlende Stück fallen oben und unten je ${p} · ${r} weg – die Seiten bleiben gleich groß.`, {
      why: "Du hast die Oberfläche des ganzen Quaders genommen. Oben und unten fehlt aber je ein Stück, weil das Eck über die ganze Höhe fehlt.", rule: ruleO, next: "Ziehe oben und unten die fehlende Fläche vom Quader ab.",
      tag: "fehlende Fläche vergessen", short: "Oben und unten fehlt je ein Stück.", code: "k5.zus-fehlt", row: 1,
    }));
  }
  const views = (() => {
    const [A, B, C] = [projectionArea(sh.boxes, "front"), projectionArea(sh.boxes, "top"), projectionArea(sh.boxes, "side")];
    return 2 * (A + B + C) === sh.O ? { A, B, C } : null;
  })();
  const worked: WorkedLine[] = sh.kind === "ecke" && sh.cuts[0][2] !== H
    ? [
      wk("Was in der Ecke passiert", "Die drei Flächen, die in der Ecke nach innen gehen, sind zusammen so groß wie die drei Außenflächen, die dort fehlen."),
      wk("Oberflächeninhalt", "Die Oberfläche ist so groß wie die des ganzen Quaders.", [`2 · (${u(W, sym)} · ${u(D, sym)} + ${u(W, sym)} · ${u(H, sym)} + ${u(D, sym)} · ${u(H, sym)}) = ${u(sh.O, sq(sym))}`, `O = ${u(sh.O, sq(sym))}`]),
    ]
    : sh.kind === "ecke"
      ? [
        wk("Oberfläche des ganzen Quaders", "Die Stufenflächen vorne und rechts ergeben zusammen wieder so viel wie die Außenflächen des Quaders.", [`2 · (${u(W, sym)} · ${u(D, sym)} + ${u(W, sym)} · ${u(H, sym)} + ${u(D, sym)} · ${u(H, sym)}) = ${u(boxO, sq(sym))}`]),
        wk("Oben und unten fehlt je ein Stück", "Das fehlende Eck nimmt oben und unten je ein Rechteck weg.", [`${u(boxO, sq(sym))} − 2 · ${u(sh.cuts[0][0] * sh.cuts[0][1], sq(sym))} = ${u(sh.O, sq(sym))}`, `O = ${u(sh.O, sq(sym))}`]),
      ]
      : views
        ? [
          wk("Drei Ansichten", "Berechne die sichtbaren Flächen von vorne, von oben und von rechts.", [`vorne ${u(views.A, sq(sym))}`, `oben ${u(views.B, sq(sym))}`, `rechts ${u(views.C, sq(sym))}`]),
          wk("Oberflächeninhalt", "Jede Ansicht gibt es zweimal.", [`2 · (${u(views.A, sq(sym))} + ${u(views.B, sq(sym))} + ${u(views.C, sq(sym))}) = ${u(sh.O, sq(sym))}`, `O = ${u(sh.O, sq(sym))}`]),
        ]
        : [
          wk("Alle Außenflächen", "Zähle die Flächen von vorne, hinten, oben, unten, links und rechts."),
          wk("Oberflächeninhalt", "Addiere alle Außenflächen.", [`O = ${u(sh.O, sq(sym))}`]),
        ];
  return {
    intro: [...(sh.note ? [text(sh.note)] : []), shapeFigure(sh)],
    steps: [{ ...step(
      "Berechne den Oberflächeninhalt des Körpers.",
      [text("O = ", gapU(sh.O, sq(sym), mistakes))],
      sh.kind === "ecke"
        ? `Der Körper ist ${u(W, sym)} lang. Was passiert mit den Flächen in der Ecke?`
        : sh.kind === "treppe"
          ? `Die Treppe ist ${u(sh.big[2], sym)} hoch. Welche 3 Ansichten brauchst du?`
          : sh.kind === "aufsatz"
            ? `Der Körper ist ${u(W, sym)} breit. Welche 3 Ansichten brauchst du?`
            : sh.kind === "tribuene"
              ? `Der Körper ist ${u(W, sym)} breit. Welche 3 Ansichten brauchst du?`
              : `Der hohe Teil ist ${u(sh.parts[0][0], sym)} breit, der niedrige ${u(sh.parts[1][0], sym)}. Welche 3 Ansichten brauchst du?`,
      sh.kind === "ecke" && sh.cuts[0][2] !== H
        ? `Die drei Flächen in der Ecke sind genauso groß wie die fehlenden Außenflächen. O = O des ganzen Quaders = 2 · (${W} · ${D} + ${W} · ${H} + ${D} · ${H}) = ${u(sh.O, sq(sym))}`
        : sh.kind === "ecke"
          ? `Vorne und rechts: die Stufenflächen ergeben zusammen wieder ${W} · ${H} und ${D} · ${H}. Oben und unten fehlt je ${sh.cuts[0][0]} · ${sh.cuts[0][1]}. O = ${fmt(boxO)} − 2 · ${sh.cuts[0][0] * sh.cuts[0][1]} = ${u(sh.O, sq(sym))}`
          : oViews(sh, sym),
      worked,
    ), hintRetry: retryO }],
  };
});

// zus-koerper-wuerfelbau-oberflaeche ----------------------------------------------

/** Anzahl der Außenquadrate eines Würfelbaus */
const squaresOf = (cells: readonly Cell[]) => surfaceOf(cellBoxes(cells));

const WB_CTX = [
  { id: "folie", t: (n: string) => `${n} beklebt einen Baustein ringsherum mit Folie – auch unten.` },
  { id: "farbe", t: (n: string) => `${n} malt einen Baustein ringsherum mit Farbe an – auch unten.` },
  { id: "soma", t: (n: string) => `${n} hat einen Würfel-Puzzle-Stein. Er soll ringsherum mit Glitzerpapier beklebt werden.` },
  { id: "lack", t: (n: string) => `${n} lackiert einen Baustein aus Holzwürfeln von allen Seiten.` },
  { id: "stoff", t: (n: string) => `${n} bezieht einen Sitzbaustein aus Schaumstoffwürfeln ringsherum mit Stoff.` },
  { id: "papier", t: (n: string) => `${n} verpackt einen Baustein so, dass jede Außenfläche genau einmal mit Papier bedeckt ist.` },
];

/** zufälliger, gut zeichenbarer Baustein aus n Würfeln (nach rechts nicht höher, nach hinten nicht niedriger) */
function wbShape(rng: Rng, n: number): Cell[] {
  for (let attempt = 0; attempt < 600; attempt++) {
    const cells = norm(cellsOf(monotoneHeights(rng, randInt(rng, 1, 3), randInt(rng, 1, 3), randInt(rng, 1, 3), 0.4)));
    if (cells.length !== n || !connected(cells) || !cubeBuilding(cells, 2)) continue;
    return cells;
  }
  return norm([[0, 0, 0], [0, 0, 1], [0, 0, 2], [1, 0, 0]]);
}

/** Zahl der Stellen, an denen zwei Würfel aneinanderstoßen */
const jointsOf = (cells: readonly Cell[]) => {
  const has = new Set(cells.map((c) => c.join(",")));
  return cells.reduce((sum, [x, y, z]) => sum + (has.has(`${x + 1},${y},${z}`) ? 1 : 0) + (has.has(`${x},${y + 1},${z}`) ? 1 : 0) + (has.has(`${x},${y},${z + 1}`) ? 1 : 0), 0);
};

const zusKoerperWuerfelbauOberflaeche = block("zus-koerper-wuerfelbau-oberflaeche", [1, 2, 3], (level, rng) => {
  const name = pick(rng, NAMES);
  const c = pick(rng, WB_CTX);
  let cells: Cell[];
  if (level === 1) {
    const n = randInt(rng, 2, 6);
    const standing = rng() < 0.3;
    cells = Array.from({ length: n }, (_, i) => (standing ? [0, 0, i] : [i, 0, 0]) as Cell);
  } else {
    cells = wbShape(rng, level === 2 ? randInt(rng, 3, 5) : randInt(rng, 4, 6));
  }
  const k = squaresOf(cells);
  const e = level === 3 ? pick(rng, [2, 3, 5]) : 1;
  const unitArea = e * e;
  const fig = cubeBuilding(cells, 2)!;
  const intro = [text(`${c.t(name)} Jeder Würfel hat die Kantenlänge ${u(e, "cm")}.`), fig];
  const n = cells.length;
  const joints = jointsOf(cells);
  const ruleWb = "Jeder Würfel hat 6 Quadrate. Wo zwei Würfel aneinanderstoßen, verschwinden 2 Quadrate nach innen.";
  const countMistakes = (rows: { glue: number; seen: number; few: number }): Mistake[] => [
    mk(6 * n, "An den Klebestellen berühren sich zwei Würfel – diese Quadrate liegen innen.", {
      why: "Du hast alle Quadrate aller Würfel gezählt. Wo zwei Würfel aneinanderstoßen, liegen aber zwei Quadrate innen und gehören nicht zur Oberfläche.", rule: ruleWb, next: "Zähle die Klebestellen und ziehe für jede zwei Quadrate ab.",
      tag: "Klebestellen vergessen", short: "Die Quadrate an den Klebestellen liegen innen.", code: "k5.wb-kleben", row: rows.glue,
    }),
    mk(visibleSquares(cells), "Denk auch an die Quadrate unten, hinten und links, die man nicht sieht.", {
      why: "Du hast nur die Quadrate gezählt, die man im Bild sieht. Auch hinten, links und unten gehören Quadrate zur Oberfläche.", rule: ruleWb, next: "Zähle die Quadrate von vorn, hinten, oben, unten, links und rechts einzeln.",
      tag: "nur sichtbare Quadrate", short: "Die Quadrate hinten, links und unten fehlen.", code: "k5.wb-sichtbar", row: rows.seen,
    }),
    mk(k - 2, "Hast du oben und unten, links und rechts, vorne und hinten gezählt?", {
      why: "Es fehlen ein paar Quadrate. Zähle die Seiten getrennt ab, jede Seite hat Quadrate.", rule: ruleWb, next: "Zähle von jeder der sechs Seiten die Quadrate einzeln.",
      tag: "Quadrate vergessen", short: "Es fehlen einzelne Quadrate.", code: "k5.wb-vergessen", row: rows.few,
    }),
  ];
  const explain = `${n} Würfel · 6 = ${6 * n}; ${joints} Klebestellen · 2 = ${2 * joints}; ${6 * n} − ${2 * joints} = ${k} Quadrate zu je ${unitArea} cm², O = ${k * unitArea} cm²`;
  const baseWorked: WorkedLine[] = [
    wk("Alle Quadrate", `Jeder der ${n} Würfel hat 6 Quadrate.`, [`${n} · 6 = ${6 * n} Quadrate`]),
    wk("Klebestellen", `Zwischen den Würfeln gibt es ${joints} Klebestellen. Jede nimmt 2 Quadrate weg.`, [`${joints} · 2 = ${2 * joints} Quadrate`]),
    wk("Außenquadrate", "Alle Quadrate minus die Quadrate an den Klebestellen.", [`${6 * n} − ${2 * joints} = ${k} Quadrate`]),
  ];
  const squaresAll = 6 * n;
  const retryWb = squaresAll !== k && squaresAll !== unitArea && squaresAll !== k * unitArea
    ? `Alle ${n} Würfel zusammen haben ${squaresAll} Quadrate. Ziehe dann die verdeckten Quadrate an den Klebestellen ab.`
    : `Zähle zuerst alle Quadrate der Würfel zusammen. Ziehe dann die verdeckten Quadrate an den Klebestellen ab.`;
  if (level < 3) {
    return {
      context: ctx("wuerfelbau", c.id),
      intro,
      steps: [{ ...step(
        "Wie viele Quadrate hat die Oberfläche? Wie groß ist sie?",
        [text("Anzahl der Außenquadrate: ", gapU(k, "", countMistakes({ glue: 1, seen: 2, few: 2 }), { unit: undefined })), text("O = ", gapU(k, "cm²", countMistakes({ glue: 1, seen: 2, few: 2 })))],
        level === 1
          ? "Jedes Ende zeigt 1 Quadrat. Wie viele Quadrate zählst du auf einer langen Seite?"
          : "Jeder Würfel hat 6 Quadrate. Wo zwei Würfel aneinanderstoßen, verschwinden 2 Quadrate nach innen.",
        explain,
        [...baseWorked, wk("Oberflächeninhalt", "Jedes Quadrat hat 1 cm².", [`${k} · 1 cm² = ${k} cm²`])].slice(0, 4),
      ), hintRetry: retryWb }],
    };
  }
  return {
    context: ctx("wuerfelbau", c.id),
    intro,
    steps: [{ ...step(
      "Berechne den Oberflächeninhalt des Bausteins.",
      [
        text("Anzahl der Außenquadrate: ", gapU(k, "", countMistakes({ glue: 1, seen: 2, few: 2 }), { unit: undefined })),
        text("Flächeninhalt eines Quadrats: ", gapU(unitArea, "cm²", [
          mk(e, "Ein Quadrat ist " + e + " cm · " + e + " cm groß.", {
            why: "Du hast die Kantenlänge genommen. Ein Quadrat hat aber den Flächeninhalt Kante mal Kante.", rule: "Flächeninhalt eines Quadrats = Kante · Kante.", next: "Nimm die Kantenlänge mal sich selbst.",
            tag: "Länge statt Fläche", short: "Der Flächeninhalt ist Kante mal Kante.", code: "k5.o-laenge", row: 3,
          }),
          mk(4 * e, "Das ist der Umfang eines Quadrats.", {
            why: "Du hast den Rand des Quadrats berechnet. Gefragt ist aber, wie viel Platz das Quadrat einnimmt.", rule: "Flächeninhalt eines Quadrats = Kante · Kante.", next: "Nimm die Kantenlänge mal sich selbst.",
            tag: "Umfang statt Fläche", short: "Das ist der Umfang, nicht der Flächeninhalt.", code: "k5.flaeche-umfang", row: 3,
          }),
        ])),
        text("O = ", gapU(k * unitArea, "cm²", [
          mk(k * e, `Jedes Quadrat ist ${unitArea} cm² groß, nicht ${e} cm².`, {
            why: "Du hast die Zahl der Quadrate mit der Kantenlänge malgenommen. Ein Quadrat hat aber den Flächeninhalt Kante mal Kante.", rule: "Oberflächeninhalt = Zahl der Außenquadrate · Flächeninhalt eines Quadrats.", next: "Berechne zuerst den Flächeninhalt eines Quadrats.",
            tag: "Länge statt Fläche", short: "Ein Quadrat hat den Flächeninhalt Kante mal Kante.", code: "k5.o-laenge", row: 4,
          }),
          mk(k, "Die Würfel sind größer als 1 cm.", {
            why: "Du hast nur die Zahl der Quadrate genannt, als wäre jedes 1 cm² groß. Die Würfel haben aber eine längere Kante.", rule: "Oberflächeninhalt = Zahl der Außenquadrate · Flächeninhalt eines Quadrats.", next: "Nimm die Zahl der Quadrate mal den Flächeninhalt eines Quadrats.",
            tag: "Quadratgröße vergessen", short: "Jedes Quadrat ist größer als 1 cm².", code: "k5.wb-quadrat", row: 4,
          }),
        ])),
      ],
      "Zähle erst die Quadrate wie bei 1-cm-Würfeln. Dann: Anzahl · Flächeninhalt eines Quadrats.",
      `${k} Quadrate · ${e} · ${e} cm² = ${k * unitArea} cm²`,
      [
        ...baseWorked,
        wk("Ein Quadrat", `Jede Fläche ist ein Quadrat mit der Kante ${e} cm.`, [`${e} cm · ${e} cm = ${unitArea} cm²`]),
        wk("Oberflächeninhalt", "Zahl der Außenquadrate mal Flächeninhalt eines Quadrats.", [`${k} · ${unitArea} cm² = ${k * unitArea} cm²`]),
      ],
    ), hintRetry: retryWb }],
  };
});

/** Quadrate, die man im Schrägbild sieht (vorne, oben, rechts) */
function visibleSquares(cells: readonly Cell[]): number {
  const has = new Set(cells.map((c) => c.join(",")));
  let n = 0;
  for (const [x, y, z] of cells) {
    if (!has.has(`${x},${y - 1},${z}`)) n++;
    if (!has.has(`${x},${y},${z + 1}`)) n++;
    if (!has.has(`${x + 1},${y},${z}`)) n++;
  }
  return n;
}

// ===========================================================================
// Prismen: 5.1 Körper vergleichen (volumen-vergleich-zerlegen) und 5.5 Ausblick (zus-koerper-prismen)

/** Körper aus halben Würfeln: Spalten mit ganzen Würfeln (je 2 Prismen) und optional einer Schräge oben (1 Prisma) */
interface PrismBody { pieces: P2[][]; count: number; key: string }

const LL = (x: number, y: number): P2[] => [[x, y], [x + 1, y], [x, y + 1]];
const UR = (x: number, y: number): P2[] => [[x + 1, y], [x + 1, y + 1], [x, y + 1]];

function prismBody(rng: Rng, maxCols: number, range: [number, number]): PrismBody {
  for (let attempt = 0; attempt < 400; attempt++) {
    const cols = randInt(rng, 1, maxCols);
    const full: number[] = [];
    const slope: number[] = [];
    for (let x = 0; x < cols; x++) {
      // Oberkante (in halben Würfeln gedacht) nach rechts nicht steigend
      const f = x === 0 ? randInt(rng, 0, 2) : Math.min(full[x - 1], randInt(rng, 0, 2));
      const sl = rng() < 0.45 ? 1 : 0;
      if (f === 0 && sl === 0) break;
      if (x > 0 && full[x - 1] === 0) break; // nur Schräge am rechten Ende
      full.push(f);
      slope.push(sl);
    }
    const pieces: P2[][] = [];
    full.forEach((f, x) => {
      for (let y = 0; y < f; y++) pieces.push(LL(x, y), UR(x, y));
      if (slope[x]) pieces.push(LL(x, f));
    });
    const count = pieces.length;
    if (count < range[0] || count > range[1]) continue;
    // zusammenhängend: jede Spalte außer der ersten braucht links einen Würfel in derselben Höhe
    if (full.some((_f, x) => x > 0 && full[x - 1] === 0)) continue;
    if (!prismFigure(pieces, 1, { scale: 2 })) continue;
    return { pieces, count, key: full.join("") + "/" + slope.join("") };
  }
  return { pieces: [LL(0, 0), UR(0, 0)], count: 2, key: "1/0" };
}

/** mehrere Prismenkörper (höchstens 3 je Zeile), darunter Buchstaben */
function prismRow(bodies: readonly PrismBody[], showPieces: boolean): FigureNodeT {
  const items: FigureItem[] = [];
  const figs = bodies.map((b) => prismFigure(b.pieces, 1, { scale: 2, showPieces })! as FigureNodeT);
  const perRow = bodies.length === 4 ? 4 : 3;
  let top = 0;
  let width = 0;
  for (let start = 0; start < figs.length; start += perRow) {
    const row = figs.slice(start, start + perRow);
    const tallest = Math.max(...row.map((f) => f.height));
    let x = 0;
    row.forEach((fig, j) => {
      const dy = top + tallest - fig.height;
      for (const item of fig.items) items.push(shiftItem(item, x, dy));
      items.push({ k: "text", at: [Math.round((x + fig.width / 2) * 100) / 100, top + tallest + 0.3], text: LETTER[start + j] });
      x += fig.width + 1;
    });
    width = Math.max(width, x - 1);
    top += tallest + 1.6;
  }
  return { t: "figure", width: Math.ceil(width), height: Math.ceil(top), items };
}

const PRISM_INTRO = "Alle Körper sind aus gleichen Prismen zusammengesetzt. Ein Prisma ist ein halber Würfel (ein Würfel ist schräg durchgeschnitten).";

const volumenVergleichZerlegen = block("volumen-vergleich-zerlegen", [1, 2, 3], (level, rng) => {
  if (level === 1) {
    // Antwort A, B oder „gleich“ gleich oft
    const want = randInt(rng, 0, 2);
    for (let attempt = 0; attempt < 400; attempt++) {
      const a = prismBody(rng, 3, [2, 5]);
      const b = prismBody(rng, 3, [2, 5]);
      if (a.key === b.key) continue;
      const answer = a.count === b.count ? 2 : a.count > b.count ? 0 : 1;
      if (answer !== want) continue;
      const options = ["Körper A hat das größere Volumen.", "Körper B hat das größere Volumen.", "Beide haben das gleiche Volumen."];
      const rule = "Alle Körper bestehen aus gleichen Prismen. Mehr Prismen bedeuten mehr Volumen, gleich viele Prismen gleiches Volumen.";
      const cards = withCards({ t: "choice", options, answer: [answer] }, (option) => option === options[2]
        ? { message: "Zähle die Prismen beider Körper einzeln.", why: "Die Körper sehen unterschiedlich aus, aber das sagt noch nichts über ihr Volumen. Entscheidend ist die Zahl der gleichen Prismen.", rule, next: "Zähle bei jedem Körper die Dreiecke vorne und vergleiche die Zahlen.", tag: "Prismen nicht gezählt", short: "Die Zahl der Prismen ist verschieden.", code: "k5.vergleich-zaehlen", row: 0 }
        : { message: "Zähle die Prismen beider Körper einzeln.", why: "Du hast nach dem Aussehen entschieden. Entscheidend ist aber die Zahl der gleichen Prismen, nicht wie hoch oder breit der Körper aussieht.", rule, next: "Zähle bei jedem Körper die Dreiecke vorne und vergleiche die Zahlen.", tag: "nach Aussehen entschieden", short: "Nicht das Aussehen, sondern die Zahl der Prismen entscheidet.", code: "k5.vergleich-aussehen", row: 0 });
      return {
        intro: [text(PRISM_INTRO), prismRow([a, b], true)],
        steps: [step(
          "Vergleiche das Volumen der beiden Körper.",
          [cards],
          "Körper A: Wie viele Dreiecke siehst du vorne?",
          `A besteht aus ${a.count}, B aus ${b.count} Prismen. ${options[answer]}`,
          [
            wk("Prismen zählen", "Zähle bei jedem Körper die Prismen. Jedes Dreieck vorne ist ein Prisma, ein ganzer Würfel besteht aus zwei.", [`A: ${a.count} Prismen`, `B: ${b.count} Prismen`]),
            wk("Vergleichen", "Mehr gleiche Prismen bedeuten mehr Volumen.", [options[answer]]),
          ],
        )],
      };
    }
  }
  if (level === 2) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const n = randInt(rng, 4, 5);
      const list: PrismBody[] = [];
      const counts = new Set<number>();
      let guard = 0;
      while (list.length < n && guard++ < 200) {
        const b = prismBody(rng, 3, [1, 8]);
        if (counts.has(b.count)) continue;
        counts.add(b.count);
        list.push(b);
      }
      if (list.length < n) continue;
      const node0 = sortNode(rng, list.map((b, i) => ({ text: LETTER[i], key: b.count })), true, "das kleinste zuerst") as Extract<Content, { t: "sort" }>;
      const mistakes: NonNullable<typeof node0.mistakes> = [{
        order: node0.answer.slice().reverse(),
        message: "Die Reihenfolge ist umgekehrt. Beginne mit dem kleinsten Volumen.",
        why: "Du hast mit dem größten Körper angefangen. Verlangt ist das kleinste Volumen zuerst.", rule: "Kleinstes Volumen zuerst, größtes zuletzt.", next: "Zähle die Prismen jedes Körpers und lege den Körper mit den wenigsten an den Anfang.",
        tag: "andersherum sortiert", short: "Die Reihenfolge ist umgekehrt.", code: "k5.ordnen-umgekehrt", row: 1,
      }];
      const whole = node0.items.map((t) => Math.floor(list[LETTER.indexOf(t)].count / 2));
      if (new Set(whole).size === whole.length) {
        const order = node0.items.map((_, k) => k).sort((p, r) => whole[p] - whole[r]);
        const same = (x: number[], y: number[]) => x.every((v, i) => v === y[i]);
        if (!same(order, node0.answer) && !same(order, node0.answer.slice().reverse())) mistakes.push({
          order, message: "Zähle auch die einzelnen Prismen mit, nicht nur die ganzen Würfel.",
          why: "So sieht die Reihenfolge aus, wenn man nur die ganzen Würfel zählt. Die einzelnen Prismen (halbe Würfel) gehören aber auch zum Volumen.", rule: "Ein ganzer Würfel besteht aus zwei Prismen. Jedes Prisma zählt.", next: "Zähle bei jedem Körper alle Prismen, auch die einzelnen.",
          tag: "halbe Würfel vergessen", short: "Die einzelnen Prismen fehlen.", code: "k5.vergleich-halb", row: 0,
        });
      }
      return {
        intro: [text(PRISM_INTRO), prismRow(list, true)],
        steps: [step(
          "Ordne die Körper nach ihrem Volumen. Beginne mit dem kleinsten.",
          [{ ...node0, mistakes }],
          "Ein ganzer Würfel besteht aus 2 Prismen. Zähle auch die einzelnen halben Würfel mit.",
          [...list.map((b, i) => ({ l: LETTER[i], c: b.count }))].sort((x, y) => x.c - y.c).map((b) => `${b.l} (${b.c})`).join(" < "),
          [
            wk("Prismen zählen", "Zähle bei jedem Körper alle Prismen. Ein ganzer Würfel besteht aus zwei.", list.map((b, i) => `${LETTER[i]}: ${b.count} Prismen`)),
            wk("Ordnen", "Lege den Körper mit den wenigsten Prismen zuerst.", [[...list.map((b, i) => ({ l: LETTER[i], c: b.count }))].sort((x, y) => x.c - y.c).map((b) => `${b.l} (${b.c})`).join(" < ")]),
          ],
        )],
      };
    }
  }
  // Stufe 3: Zerlegung nicht eingezeichnet – das volumengleiche Paar finden
  for (let attempt = 0; attempt < 300; attempt++) {
    const list: PrismBody[] = [];
    const keys = new Set<string>();
    let guard = 0;
    while (list.length < 4 && guard++ < 200) {
      const b = prismBody(rng, 3, [2, 8]);
      if (keys.has(b.key)) continue;
      keys.add(b.key);
      list.push(b);
    }
    const counts = list.map((b) => b.count);
    const pairs: [number, number][] = [];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (counts[i] === counts[j]) pairs.push([i, j]);
    if (pairs.length !== 1 || list.length < 4) continue;
    const options: string[] = [];
    const pairOf = new Map<string, [number, number]>();
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const t = `${LETTER[i]} und ${LETTER[j]}`; options.push(t); pairOf.set(t, [i, j]); }
    const [i0, j0] = pairs[0];
    const node = withCards({ t: "choice", options, answer: [options.indexOf(`${LETTER[i0]} und ${LETTER[j0]}`)] }, (option) => {
      const [i, j] = pairOf.get(option)!;
      return { message: "Diese beiden Körper haben nicht gleich viele halbe Würfel.", why: `${LETTER[i]} besteht aus ${counts[i]} halben Würfeln, ${LETTER[j]} aus ${counts[j]}. Das ist nicht gleich viel.`, rule: "Gleiches Volumen heißt: gleich viele Prismen (halbe Würfel).", next: "Zähle bei jedem Körper die halben Würfel und suche zwei mit derselben Zahl.", tag: "Prismen nicht gezählt", short: `${LETTER[i]} und ${LETTER[j]} haben verschieden viele halbe Würfel.`, code: "k5.vergleich-paar", row: 0 };
    });
    return {
      intro: [text("Alle Körper sind gleich tief. Zerlege sie in Gedanken in halbe Würfel (Prismen)."), prismRow(list, false)],
      steps: [step(
        "Welche zwei Körper haben das gleiche Volumen?",
        [node],
        "Jedes Dreieck vorne ist 1 halber Würfel. Zähle sie bei allen 4 Körpern.",
        list.map((b, i) => `${LETTER[i]}: ${b.count} halbe Würfel`).join(" | ") + ` → ${LETTER[i0]} und ${LETTER[j0]}`,
        [
          wk("Halbe Würfel zählen", "Zerlege jeden Körper in Gedanken in ganze Würfel (je zwei halbe) und einzelne halbe Würfel.", list.map((b, i) => `${LETTER[i]}: ${b.count} halbe Würfel`)),
          wk("Gleiche Zahl suchen", "Zwei Körper mit gleich vielen halben Würfeln haben das gleiche Volumen.", [`${LETTER[i0]} und ${LETTER[j0]}: je ${counts[i0]} halbe Würfel`]),
        ],
      )],
    };
  }
  return volumenVergleichZerlegen.generate(1, rng);
});

// zus-koerper-prismen ------------------------------------------------------------

const zusKoerperPrismen = block("zus-koerper-prismen", [1, 2, 3], (level, rng) => {
  const name = pick(rng, NAMES);
  const wedgeRule = "Ein Keil ist ein halber Quader: Zwei gleiche Keile ergeben zusammen einen Quader.";
  const halfCard = (value: number, row: number): Mistake => mk(value, "Der Keil ist nur die Hälfte des Quaders.", {
    why: "Du hast das Volumen des ganzen Quaders genannt. Ein Keil füllt aber nur die Hälfte davon.", rule: wedgeRule, next: "Halbiere das Volumen des Quaders, dessen Hälfte der Keil ist.",
    tag: "Hälfte vergessen", short: "Ein Keil ist nur ein halber Quader.", code: "k5.prisma-halb", row,
  });
  if (level === 1) {
    const ctxs = [
      { id: "tuerkeil", t: "Ein Türstopper aus Holz ist ein Keil.", sym: "cm", a: [8, 10, 12], c: [3, 4, 5], b: [4, 5, 6] },
      { id: "rampe", t: "Eine Rampe für den Rollstuhl vor der Schule ist ein Keil aus Beton.", sym: "dm", a: [20, 30, 40], c: [2, 3], b: [10, 12, 15] },
      { id: "kaese", t: `${name} schneidet ein keilförmiges Stück Käse ab.`, sym: "cm", a: [6, 8, 10], c: [4, 5, 6], b: [2, 3, 4] },
      { id: "skater", t: "Eine kleine Skaterrampe hat die Form eines Keils.", sym: "dm", a: [10, 12, 16], c: [4, 5, 6], b: [8, 10] },
      { id: "bremskeil", t: "Ein Bremskeil für einen Anhänger ist ein Keil aus Hartgummi.", sym: "cm", a: [16, 20, 24], c: [8, 10, 12], b: [10, 12] },
      { id: "holzkeil", t: `${name} sägt einen Holzquader schräg durch und erhält zwei gleiche Keile.`, sym: "cm", a: [6, 8, 10, 12], c: [4, 6, 8], b: [3, 5, 7] },
    ];
    const c = pick(rng, ctxs);
    const a = pick(rng, c.a), cc = pick(rng, c.c), b = pick(rng, c.b);
    if ((a * b * cc) % 2) return zusKoerperPrismen.generate(1, rng);
    const fig = prismFigure([[[0, 0], [a, 0], [0, cc]]], b, { labels: [{ at: [a / 2, 0, 0], text: u(a, c.sym), side: "below" }, { at: [0, cc / 2, 0], text: u(cc, c.sym), side: "left" }, { at: [a, 0, b / 2], text: u(b, c.sym), side: "right" }], maxW: 14, maxH: 9 });
    if (!fig) return zusKoerperPrismen.generate(1, rng);
    const V = (a * b * cc) / 2;
    const baseArea = a * b;
    const retryL1 = baseArea !== V && baseArea !== a * b * cc
      ? `Rechne zuerst ${a} · ${b} = ${fmt(baseArea)} ${sq(c.sym)}. Mit der Höhe ${u(cc, c.sym)} bekommst du dann das Volumen des ganzen Quaders.`
      : `Rechne zuerst ${a} · ${b}, dann mal die Höhe ${u(cc, c.sym)}. So bekommst du das Volumen des ganzen Quaders.`;
    return {
      context: ctx("prisma", c.id),
      intro: [text(c.t), fig],
      steps: [{ ...step(
        "Ergänze den Keil zu einem Quader. Berechne erst den Quader, dann den Keil.",
        [text("Quader: V = ", gapU(a * b * cc, cube(c.sym), volumeMistakes(a, b, cc, sq(c.sym), { add: 0, surface: 0, ab: 0, ac: 0, bc: 0, edges: 0 }))), text("Keil: V = ", gapU(V, cube(c.sym), [halfCard(a * b * cc, 1)]))],
        `Der Keil ist halb so groß wie der Quader mit ${u(a, c.sym)} mal ${u(b, c.sym)} mal ${u(cc, c.sym)}.`,
        `Quader: ${a} · ${b} · ${cc} = ${fmt(a * b * cc)}; Keil: ${fmt(a * b * cc)} : 2 = ${fmt(V)} ${cube(c.sym)}`,
        [
          wk("Quader", "Zwei gleiche Keile ergeben einen Quader mit denselben Kanten. Berechne ihn.", [`${u(a, c.sym)} · ${u(b, c.sym)} · ${u(cc, c.sym)} = ${u(a * b * cc, cube(c.sym))}`]),
          wk("Keil", "Der Keil ist die Hälfte des Quaders.", [`${u(a * b * cc, cube(c.sym))} : 2 = ${u(V, cube(c.sym))}`, `V = ${u(V, cube(c.sym))}`]),
        ],
      ), hintRetry: retryL1 }],
    };
  }
  if (level === 2) {
    const ctxs = [
      { id: "gartenhaus", t: "Ein Gartenhaus hat ein schräges Dach (Pultdach).", sym: "m" },
      { id: "stehpult", t: "Ein Stehpult aus Holz ist oben schräg.", sym: "dm" },
      { id: "futterhaus", t: `${name} baut ein Vogelfutterhaus mit schrägem Dach aus einem Holzblock.`, sym: "dm" },
      { id: "sockel", t: "Ein Sockel aus Beton ist oben abgeschrägt.", sym: "dm" },
      { id: "schuppen", t: "Ein Fahrradschuppen hat ein schräges Dach.", sym: "m" },
      { id: "kiste", t: "Eine Aufbewahrungskiste hat einen schrägen Deckel.", sym: "dm" },
    ];
    const c = pick(rng, ctxs);
    for (let attempt = 0; attempt < 50; attempt++) {
      const w = randInt(rng, 3, 8), d = randInt(rng, 2, 6), h1 = randInt(rng, 2, 5), h2 = h1 + randInt(rng, 1, 3);
      if ((w * (h2 - h1) * d) % 2) continue;
      const fig = prismFigure([[[0, 0], [w, 0], [w, h1], [0, h2]]], d, {
        labels: [{ at: [w / 2, 0, 0], text: u(w, c.sym), side: "below" }, { at: [0, h2 / 2, 0], text: u(h2, c.sym), side: "left" }, { at: [w, h1 / 2, d], text: u(h1, c.sym), side: "right" }, { at: [0, h2, d / 2], text: u(d, c.sym), side: "left" }],
        lines: [[[0, h1, 0], [w, h1, 0]]],
        maxW: 14, maxH: 9,
      });
      if (!fig) continue;
      const vq = w * h1 * d, vk = (w * (h2 - h1) * d) / 2;
      const baseL2 = w * d;
      const retryL2 = baseL2 !== vk && baseL2 !== vq && baseL2 !== vq + vk
        ? `Beginne mit dem Quader unten: ${w} · ${d} = ${fmt(baseL2)} ${sq(c.sym)}. Danach multiplizierst du mit ${u(h1, c.sym)} und rechnest den Keil dazu.`
        : `Beginne mit dem Quader unten: ${w} · ${d} · ${h1}. Danach rechnest du den Keil oben und addierst beide.`;
      return {
        context: ctx("prisma", c.id),
        intro: [text(c.t + " Die gestrichelte Linie teilt den Körper in einen Quader und einen Keil."), fig],
        steps: [{ ...step(
          "Berechne das Volumen.",
          [
            text("Quader unten: V = ", gapU(vq, cube(c.sym), volumeMistakes(w, d, h1, sq(c.sym), { add: 0, surface: 0, ab: 0, ac: 0, bc: 0, edges: 0 }))),
            text("Keil oben: V = ", gapU(vk, cube(c.sym), [halfCard(2 * vk, 1)])),
            text("ganzer Körper: V = ", gapU(vq + vk, cube(c.sym), [mk(w * h2 * d, "So wäre der Körper oben nicht schräg. Der Keil ist nur ein halber Quader.", {
              why: "Du hast so gerechnet, als wäre der Körper bis oben ein ganzer Quader. Oben ist er aber schräg, der Keil füllt nur die Hälfte des Aufsatzes.", rule: wedgeRule, next: "Addiere das Volumen des Quaders unten und das Volumen des Keils oben.",
              tag: "umgebender Quader", short: "Oben ist der Körper schräg, kein ganzer Quader.", code: "k5.zus-quader", row: 2,
            })])),
          ],
          `Der Keil ist die Hälfte eines Quaders mit ${u(w, c.sym)} · ${u(d, c.sym)} · ${u(h2 - h1, c.sym)}.`,
          `Quader: ${w} · ${d} · ${h1} = ${vq}; Keil: ${w} · ${d} · ${h2 - h1} : 2 = ${fmt(vk)}; V = ${fmt(vq + vk)} ${cube(c.sym)}`,
          [
            wk("Quader unten", "Länge mal Breite mal Höhe des Quaders unter der gestrichelten Linie.", [`${u(w, c.sym)} · ${u(d, c.sym)} · ${u(h1, c.sym)} = ${u(vq, cube(c.sym))}`]),
            wk("Keil oben", "Der Keil ist die Hälfte eines Quaders mit derselben Länge und Breite und der Höhe des Keils.", [`${u(w, c.sym)} · ${u(d, c.sym)} · ${u(h2 - h1, c.sym)} : 2 = ${u(vk, cube(c.sym))}`]),
            wk("Ganzer Körper", "Quader und Keil zusammen.", [`${u(vq, cube(c.sym))} + ${u(vk, cube(c.sym))} = ${u(vq + vk, cube(c.sym))}`, `V = ${u(vq + vk, cube(c.sym))}`]),
          ],
        ), hintRetry: retryL2 }],
      };
    }
  }
  // Stufe 3: zwei Schrägen
  const ctxs3 = [
    { id: "werkstueck", t: "Ein Werkstück aus Holz hat zwei schräge Flächen.", sym: "cm" },
    { id: "rampe2", t: "Eine Rampe aus Beton hat oben eine Schräge und vorne rechts eine zweite Schräge.", sym: "dm" },
    { id: "deichstueck", t: "Ein Modell eines Deichabschnitts hat zwei Schrägen.", sym: "cm" },
    { id: "sockel2", t: "Ein Sockel aus Stein ist an zwei Seiten abgeschrägt.", sym: "dm" },
  ];
  const c = pick(rng, ctxs3);
  for (let attempt = 0; attempt < 100; attempt++) {
    const w = randInt(rng, 3, 7), s2 = randInt(rng, 2, 4), h = randInt(rng, 2, 5), t = randInt(rng, 1, 3), d = randInt(rng, 2, 6);
    const twice = 2 * w * h * d + w * t * d + s2 * h * d;
    if (twice % 2) continue;
    const V = twice / 2;
    const fig = prismFigure([[[0, 0], [w + s2, 0], [w, h], [0, h + t]]], d, {
      labels: [{ at: [w / 2, 0, 0], text: u(w, c.sym), side: "below" }, { at: [w + s2 / 2, 0, 0], text: u(s2, c.sym), side: "below" }, { at: [0, (h + t) / 2, 0], text: u(h + t, c.sym), side: "left" }, { at: [0, h + t, d / 2], text: u(d, c.sym), side: "left" }],
      lines: [[[w, 0, 0], [w, h, 0]], [[0, h, 0], [w, h, 0]]],
      maxW: 14, maxH: 9,
    });
    if (!fig) continue;
    const vq = w * h * d, vt = (w * t * d) / 2, vr = (s2 * h * d) / 2;
    const retryL3 = `Quader unten: ${w} · ${d} · ${h} = ${fmt(vq)} ${cube(c.sym)}. Danach kommen zwei Keile dazu, einer oben und einer rechts, jeder als halber Quader.`;
    return {
      context: ctx("prisma3", c.id),
      intro: [text(`${c.t} An der gestrichelten Stelle ist der Körper ${u(h, c.sym)} hoch.`), fig],
      steps: [{ ...step(
        "Berechne das Volumen. Zerlege dazu in einen Quader und zwei Keile.",
        [text("V = ", gapU(V, cube(c.sym), [
          mk(w * h * d, "Das ist nur der Quader. Dazu kommen die beiden Keile.", {
            why: "Du hast nur den Quader unten gerechnet. Oben und rechts kommt je ein Keil dazu.", rule: wedgeRule, next: "Berechne auch die beiden Keile und addiere alle drei Teile.",
            tag: "Keile vergessen", short: "Die beiden Keile fehlen.", code: "k5.prisma-keile", row: 3,
          }),
          mk((w + s2) * (h + t) * d, "Das ist der große Quader drumherum. Die schrägen Teile fehlen.", {
            why: "Das ist der Quader, in den der Körper hineinpasst. Zwei Ecken davon sind schräg abgeschnitten und gehören nicht zum Körper.", rule: wedgeRule, next: "Zerlege den Körper in Quader und Keile und addiere nur diese Teile.",
            tag: "umgebender Quader", short: "Das ist der große Quader um den Körper.", code: "k5.zus-quader", row: 3,
          }),
          mk(w * h * d + w * t * d + s2 * h * d, "Die Keile sind jeweils nur halbe Quader.", {
            why: "Du hast beide Keile wie ganze Quader gerechnet. Ein Keil ist aber nur ein halber Quader.", rule: wedgeRule, next: "Halbiere bei jedem Keil das Volumen des Quaders, den er ergänzen würde.",
            tag: "Hälfte vergessen", short: "Ein Keil ist nur ein halber Quader.", code: "k5.prisma-halb", row: 3,
          }),
        ]))],
        `Der Quader unten ist ${u(w, c.sym)} mal ${u(d, c.sym)} mal ${u(h, c.sym)} groß. Welche zwei Keile kommen dazu?`,
        `Quader ${w} · ${d} · ${h} = ${w * d * h}; Keil oben ${w} · ${d} · ${t} : 2 = ${fmt((w * d * t) / 2)}; Keil rechts ${s2} · ${d} · ${h} : 2 = ${fmt((s2 * d * h) / 2)}; V = ${fmt(V)} ${cube(c.sym)}`,
        [
          wk("Quader", `Der Quader ist ${u(w, c.sym)} lang, ${u(d, c.sym)} tief und ${u(h, c.sym)} hoch.`, [`${u(w, c.sym)} · ${u(d, c.sym)} · ${u(h, c.sym)} = ${u(vq, cube(c.sym))}`]),
          wk("Keil oben", `Halber Quader mit der Höhe ${u(t, c.sym)}.`, [`${u(w, c.sym)} · ${u(d, c.sym)} · ${u(t, c.sym)} : 2 = ${u(vt, cube(c.sym))}`]),
          wk("Keil rechts", `Halber Quader mit der Breite ${u(s2, c.sym)}.`, [`${u(s2, c.sym)} · ${u(d, c.sym)} · ${u(h, c.sym)} : 2 = ${u(vr, cube(c.sym))}`]),
          wk("Ganzer Körper", "Quader und beide Keile zusammen.", [`${u(vq, cube(c.sym))} + ${u(vt, cube(c.sym))} + ${u(vr, cube(c.sym))} = ${u(V, cube(c.sym))}`, `V = ${u(V, cube(c.sym))}`]),
        ],
      ), hintRetry: retryL3 }],
    };
  }
  return zusKoerperPrismen.generate(2, rng);
});

// ===========================================================================

export const volumenBlocks: BlockDef[] = [
  volumenVergleichZerlegen,
  volumenWuerfelZaehlen,
  volumenWuerfelbautenOrdnen,
  volumenVerdeckteWuerfel,
  volumenWuerfelErgaenzen,
  volumenWuerfelzahlen,
  volumeneinheitSchaetzen,
  volumeneinheitKleiner,
  volumeneinheitGroesser,
  volumeneinheitLiter,
  volumeneinheitMehrschrittig,
  volumeneinheitLuecken,
  volumeneinheitOrdnen,
  volumeneinheitFehler,
  volumeneinheitGemischt,
  volumeneinheitRechnen,
  quaderVolumenBerechnen,
  quaderVolumenEinheiten,
  quaderVolumenWuerfel,
  quaderVolumenKante,
  quaderVolumenWuerfelkante,
  quaderVolumenZerlegungen,
  quaderVolumenFehler,
  quaderVolumenSachaufgaben,
  quaderVolumenSkalieren,
  oberflaecheTeilflaechen,
  oberflaecheQuaderBerechnen,
  oberflaecheEinheiten,
  oberflaecheNetz,
  oberflaecheWuerfel,
  oberflaecheWuerfelRueckwaerts,
  oberflaecheRechenwege,
  oberflaecheFehler,
  oberflaecheOffen,
  oberflaecheSkalieren,
  zusKoerperZerlegen,
  zusKoerperErgaenzen,
  zusKoerperMethode,
  zusKoerperFehler,
  zusKoerperSachaufgaben,
  zusKoerperOberflaeche,
  zusKoerperWuerfelbauOberflaeche,
  zusKoerperPrismen,
];
