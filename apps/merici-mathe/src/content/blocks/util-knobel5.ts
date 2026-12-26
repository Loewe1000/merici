// Gemeinsame Helfer für die Knobelaufgaben der Klasse 5 (Abschnitte „Knobeln und Spielen“ in den Kapiteln 1 bis 7).
// Jede Rückmeldung bekommt gleich alle Felder, die der Selbsttest für Kapitel 1 bis 7 verlangt:
// message (kurz am Feld), why (was ist passiert), next (So kommst du weiter), short (Zeile im Lösungsweg), row (welche Zeile).

import { formatNumber } from "../check";
import type { BlockDef, Content, Inline, Level, Mistake, NumberGap, Pt, Rng, SelectGap, Step, Task, WorkedLine } from "../types";
import { pick, randInt, sample, shuffle } from "./util-k1a";

export { pick, randInt, sample, shuffle };
export type Draft = Omit<Task, "blockId" | "level" | "key">;
export const fmt = formatNumber;
export const ALL: Level[] = [1, 2, 3];

export const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });

/** Rätsel (Knobelbrett): eine Runde ist ein Rätsel, die Aufgabe baut knobelAufgabe (packages/luecken/src/content/knobel) */
export const raetselBlock = (id: string, generate: (level: Level, rng: Rng) => Draft, levels: Level[] = ALL): BlockDef => ({ id, levels, generate, raetsel: true });

/** bis zu 500 Versuche, bis fn etwas liefert */
export function retry<T>(fn: () => T | null | undefined): T {
  for (let i = 0; i < 500; i++) {
    const out = fn();
    if (out !== null && out !== undefined) return out;
  }
  throw new Error("kein passender Zufallswert gefunden");
}

export const coin = (rng: Rng, p = 0.5) => rng() < p;

/** Text-Inhalt aus Teilen (Text und Lücken) */
export const text = (...parts: Inline[]): Content => ({ t: "text", parts });

/** Zeile des Lösungswegs: Titel, Erklärsatz und je Rechnung eine Zeile */
export const wl = (title: string, body: string, ...calc: string[]): WorkedLine => (calc.length ? { title, text: body, calc } : { title, text: body });

/** Rückmeldung zu einem vorhergesehenen Fehler */
export interface Fb {
  message: string;
  why: string;
  next: string;
  /** Zeile im Lösungsweg (Standard 0) */
  row?: number;
  /** Zeile für den Lösungsweg nach dem 2. Versuch, ohne „Dein …:“ (Standard: message) */
  short?: string;
  tag?: string;
  rule?: string;
}

const detail = (fb: Fb) => ({
  message: fb.message, why: fb.why, next: fb.next, row: fb.row ?? 0, short: fb.short ?? fb.message,
  ...(fb.tag ? { tag: fb.tag } : {}), ...(fb.rule ? { rule: fb.rule } : {}),
});

/** Fehlerwert einer Zahlenlücke */
export const mk = (value: number, fb: Fb): Mistake => ({ value: value + 0, ...detail(fb) });

/**
 * Zahlenlücke ohne Minus-Taste. Fehlerwerte, die der Lösung gleichen, doppelt, negativ oder ohne Komma-Taste nicht
 * eingebbar sind, werden entfernt.
 */
export function ng(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const gap: NumberGap = { gap: "number", answer: answer + 0, width: Math.max(2, fmt(Math.abs(answer)).replace(/\s/g, "").length + 1), ...extra };
  if (!Number.isInteger(answer)) gap.decimal = true;
  if (extra.mistakes) {
    const seen = new Set<number>();
    gap.mistakes = extra.mistakes.filter((m) => {
      if (!Number.isFinite(m.value) || m.value < 0 || Math.abs(m.value - answer) < 1e-9 || seen.has(m.value)) return false;
      if (!gap.decimal && !Number.isInteger(m.value)) return false;
      seen.add(m.value);
      return true;
    });
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  return gap;
}

/** Schritt mit Tipp, zweitem Tipp (hintRetry), Kurzlösung und Lösungsweg */
export function stp(instruction: string, content: Content[], hint: string, hintRetry: string, explanation: string, worked: WorkedLine[]): Step {
  return { instruction, content, hint, hintRetry, explanation, worked };
}

/** Auswahl-Lücke im Text mit Rückmeldung je falscher Option */
export function selK(options: string[], answer: number, fb: (wrongIndex: number) => Fb): SelectGap {
  return {
    gap: "select", options, answer,
    mistakes: options.flatMap((_, index) => (index === answer ? [] : [{ option: index, ...detail(fb(index)) }])),
  };
}

/** Einfachauswahl: richtige Option und falsche mit eigener Rückmeldung (gemischt) */
export function choiceK(rng: Rng, correct: string, wrong: { text: string; fb: Fb }[]): Content {
  const seen = new Set<string>([correct]);
  const list = wrong.filter((w) => !seen.has(w.text) && (seen.add(w.text), true));
  const options = shuffle(rng, [correct, ...list.map((w) => w.text)]);
  return {
    t: "choice", options, answer: [options.indexOf(correct)],
    mistakes: list.map((w) => ({ option: options.indexOf(w.text), ...detail(w.fb) })),
  };
}

/** Mehrfachauswahl (auch mit Grafik-Kärtchen): Rückmeldung für jede falsch gewählte und jede vergessene Option */
export function multiK(
  rng: Rng, correct: string[], wrong: string[], fbWrong: (option: string) => Fb, fbMissed: (option: string) => Fb,
  cards?: (option: string) => Content,
): Content {
  const unique = wrong.filter((w, i, all) => !correct.includes(w) && all.indexOf(w) === i);
  const options = shuffle(rng, [...correct, ...unique]);
  return {
    t: "choice", options, answer: correct.map((c) => options.indexOf(c)), multiple: true,
    ...(cards ? { cards: options.map(cards) } : {}),
    mistakes: options.map((option, index) => ({ option: index, ...detail(correct.includes(option) ? fbMissed(option) : fbWrong(option)) })),
  };
}

/** Tabelle (Kopf optional), jede Zelle eine Inline-Liste */
export const table = (head: string[] | null, rows: (Inline | Inline[])[][]): Content => {
  const body = rows.map((r) => r.map((c) => (Array.isArray(c) ? c : [c])));
  return head ? { t: "table", head: head.map((h) => [h]), rows: body } : { t: "table", rows: body };
};

/** Zahlen mit Rechenzeichen: „3 · 4 + 2“ */
export const times = (a: number, b: number) => `${fmt(a)} · ${fmt(b)}`;

// ---------------------------------------------------------------------------
// Kästchenfiguren (Polyominos) als Grafik

export type Cell = [number, number];

export function cellBox(cells: readonly Cell[]) {
  const xs = cells.map((c) => c[0]);
  const ys = cells.map((c) => c[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  return { minX, minY, w: Math.max(...xs) - minX + 1, h: Math.max(...ys) - minY + 1 };
}

export const shiftCells = (cells: readonly Cell[], dx: number, dy: number): Cell[] => cells.map(([x, y]) => [x + dx, y + dy]);

/** Umfang einer Kästchenfigur in Kästchenlängen */
export function perimeterOf(cells: readonly Cell[]): number {
  const set = new Set(cells.map(([x, y]) => `${x},${y}`));
  let p = 0;
  for (const [x, y] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!set.has(`${x + dx},${y + dy}`)) p++;
  return p;
}

/** Randlinie einer einfachen Kästchenfigur (Gitterpunkte), nur für Figuren ohne Loch */
export function outlineOf(cells: readonly Cell[]): Pt[] {
  const set = new Set(cells.map(([x, y]) => `${x},${y}`));
  type Edge = [Pt, Pt];
  const edges: Edge[] = [];
  for (const [x, y] of cells) {
    if (!set.has(`${x},${y - 1}`)) edges.push([[x, y], [x + 1, y]]);
    if (!set.has(`${x + 1},${y}`)) edges.push([[x + 1, y], [x + 1, y + 1]]);
    if (!set.has(`${x},${y + 1}`)) edges.push([[x + 1, y + 1], [x, y + 1]]);
    if (!set.has(`${x - 1},${y}`)) edges.push([[x, y + 1], [x, y]]);
  }
  const startOf = new Map<string, Edge[]>();
  for (const e of edges) { const k = e[0].join(","); startOf.set(k, [...(startOf.get(k) ?? []), e]); }
  const used = new Set<Edge>();
  const first = edges[0];
  const path: Pt[] = [first[0]];
  let cur = first;
  used.add(cur);
  for (let i = 0; i < edges.length + 2; i++) {
    const next = (startOf.get(cur[1].join(",")) ?? []).find((e) => !used.has(e));
    if (!next) break;
    used.add(next);
    path.push(next[0]);
    cur = next;
  }
  // Punkte auf gerader Strecke weglassen
  return path.filter((p, i) => {
    const a = path[(i + path.length - 1) % path.length], b = path[(i + 1) % path.length];
    return (p[0] - a[0]) * (b[1] - p[1]) !== (p[1] - a[1]) * (b[0] - p[0]);
  });
}

/** Zufällige zusammenhängende Kästchenfigur aus n Kästchen in einem Feld w × h */
export function randomCells(rng: Rng, n: number, w: number, h: number): Cell[] {
  const cells: Cell[] = [[randInt(rng, 0, w - 1), randInt(rng, 0, h - 1)]];
  const has = (x: number, y: number) => cells.some((c) => c[0] === x && c[1] === y);
  for (let guard = 0; cells.length < n && guard < 400; guard++) {
    const [x, y] = pick(rng, cells);
    const [dx, dy] = pick(rng, [[1, 0], [-1, 0], [0, 1], [0, -1]]);
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= w || ny >= h || has(nx, ny)) continue;
    cells.push([nx, ny]);
  }
  return cells;
}

/** Figur ohne Loch? (jedes Kästchen außerhalb der Figur erreicht den Rand des Umfelds) */
export function hasNoHole(cells: readonly Cell[]): boolean {
  const b = cellBox(cells);
  const set = new Set(cells.map(([x, y]) => `${x - b.minX + 1},${y - b.minY + 1}`));
  const W = b.w + 2, H = b.h + 2;
  const seen = new Set<string>(["0,0"]);
  const queue: Cell[] = [[0, 0]];
  while (queue.length) {
    const [x, y] = queue.pop() as Cell;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(k) || set.has(k)) continue;
      seen.add(k);
      queue.push([nx, ny]);
    }
  }
  return seen.size + set.size === W * H;
}

/** Kästchenpapier mit mehreren Figuren nebeneinander (Namen A, B, …), je Figur eigener Rand */
export function figureRow(shapes: readonly (readonly Cell[])[], labels: readonly string[] = [], gap = 1): Content {
  const filled: Cell[] = [];
  const polygons: { points: Pt[]; label?: string }[] = [];
  let x = 1;
  let rows = 0;
  shapes.forEach((shape, i) => {
    const b = cellBox(shape);
    const moved = shiftCells(shape, x - b.minX, 1 - b.minY);
    filled.push(...moved);
    polygons.push({ points: outlineOf(moved), label: labels[i] });
    x += b.w + gap + 1;
    rows = Math.max(rows, b.h);
  });
  return { t: "grid", cols: x - gap, rows: rows + 2, filled, polygons };
}

/** Eine einzelne Kästchenfigur als Grafik */
export const figureOne = (cells: readonly Cell[], label?: string): Content => figureRow([cells], label ? [label] : []);

/** Vermutung ohne Wertung (choice free): jede Wahl ist richtig, „Lösung zeigen“ trägt `shown` ein (darf nichts verraten) */
export function vermutung(question: string, options: string[], shown: number, content: Content[] = []): Step {
  return stp(question, [...content, { t: "choice", options, answer: [shown], free: true }],
    "Hier gibt es kein Falsch. Wähle, was du vermutest.", "Vertraue deinem Gefühl. Gleich prüfst du es.",
    "Das war deine Vermutung. Prüfe sie im nächsten Schritt.",
    [wl("Vermuten", "Erst vermuten, dann prüfen. Jede Vermutung ist erlaubt."), wl("Weiter", "Im nächsten Schritt findest du es selbst heraus.")]);
}

/** Ziffernkarten als Bild */
export function cardPicture(digits: readonly number[]): Content {
  return {
    t: "figure", width: digits.length * 3 + 1, height: 5,
    items: digits.flatMap((d, i) => [
      { k: "polygon" as const, points: [[1 + 3 * i, 1], [3 + 3 * i, 1], [3 + 3 * i, 4], [1 + 3 * i, 4]] as Pt[], fill: true },
      { k: "text" as const, at: [2 + 3 * i, 2.5] as Pt, text: String(d) },
    ]),
  };
}

// ---------------------------------------------------------------------------
// Vermutung vor dem Rechnen und Auswahl ohne Wertung

/** „Erst vermuten“: Auswahl ohne Fehlerwertung (jede Wahl ist richtig), optional mit Bildkärtchen. */
export function guessStep(instruction: string, content: Content[], options: string[], answer: number, cards?: Content[]): Step {
  return {
    instruction,
    content: [...content, { t: "choice", options, answer: [answer], free: true, ...(cards ? { cards } : {}) }],
    hint: "Du darfst raten. Gleich prüfst du deine Vermutung.",
    hintRetry: "Wähle das, was dir am wahrscheinlichsten vorkommt.",
    explanation: "Eine Vermutung zählt nie als Fehler. Die nächsten Schritte zeigen, was stimmt.",
    worked: [wl("Vermuten", "Eine Vermutung darf falsch sein."), wl("Prüfen", "In den nächsten Schritten rechnest du nach.")],
  };
}
