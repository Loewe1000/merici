// Helfer für Klasse 6: Streifzug „Mischungsverhältnisse“ (Kap. 1) und Kapitel 2 (Brüche und Dezimalzahlen
// addieren und subtrahieren). Brüche als ganzzahlige Zähler/Nenner-Paare, Dezimalzahlen als Dec (ganze Zahl · 10^−d).

import type { Content, FigureItem, Inline, Level, Mistake, NumberGap, Pt, Rng, Step, Task } from "../types";
import { circleParts, F, mistake, num, poly, rectCells, rectStrips, reduce } from "./util-k7a";
import { dAt, lenOf, addInfo, addDigitMistakes, aeNotes, subInfo, subDigitMistakes, keyView, noteGap, subBuildGrid, type SubSpec, type Cell, type ColRow } from "./util-k2b";
import { keyLike } from "@schule/luecken/src/content/helpers";
import { useMethod } from "@schule/luecken/src/content/methods";
import { P10, fd, type Dec } from "./util-k7b";

export type Draft = Omit<Task, "blockId" | "level" | "key">;

export const step = (instruction: string, content: Content[], hint: string, explanation: string): Step => ({ instruction, content, hint, explanation });
export const text = (...parts: Inline[]): Content => ({ t: "text", parts });

// ---------------------------------------------------------------------------
// Brüche

/** Bruch als Text für Anweisungen/Lösungswege: „3/4“, „2 1/4“, „3“ (vollständig gekürzt) */
export function qText(n: number, d: number): string {
  const [rn, rd] = reduce(n, d);
  if (rd === 1) return String(rn);
  if (rn > rd) return `${Math.floor(rn / rd)} ${rn % rd}/${rd}`;
  return `${rn}/${rd}`;
}

/** ungekürzt, aber mit Ganzen: „2 3/6“ */
export function mixedRaw(n: number, d: number): string {
  if (n % d === 0) return String(n / d);
  if (n > d) return `${Math.floor(n / d)} ${n % d}/${d}`;
  return `${n}/${d}`;
}

/** Bruch n/d im Inhalt: gemischte Zahl, wenn unecht (ungekürzt, wie gegeben) */
export function qInline(n: number, d: number, asMixed = true): Inline {
  if (asMixed && n > d && n % d !== 0) return F(n % d, d, Math.floor(n / d));
  if (n % d === 0 && asMixed) return String(n / d);
  return F(n, d);
}

export const NOT_REDUCED = "Das kannst du noch weiter kürzen.";

export interface ResultExtra {
  num?: Mistake[];
  den?: Mistake[];
  whole?: Mistake[];
  /** Fehler, wenn das Ergebnis eine natürliche Zahl ist */
  nat?: Mistake[];
  /** Einheit hinter der Lücke (nur Anzeige im Aufrufer) */
  unit?: string;
}

/**
 * Ergebnislücke n/d – immer dieselbe Form: Ganze + Zähler/Nenner, die Form verrät nichts.
 * - Bruch/gemischte Zahl: Ganze optional, Prüfung nach dem Wert. 7/4 statt 1 3/4 und 6/8 statt 3/4 geben nur eine
 *   Anmerkung (kostet keinen Versuch).
 * - Natürliche Zahl: gehört ins Ganze-Feld; Zähler und Nenner dürfen leer bleiben.
 */
export function resultGap(n: number, d: number, extra: ResultExtra = {}): Inline {
  const [rn, rd] = reduce(n, d);
  if (rd === 1) {
    // Wertgleicher Bruch (6/6 statt 1, 0/45 statt 0): gezielter Hinweis am Zähler/Nenner. Eine Wertprüfung mit Anmerkung
    // bräuchte ein optionales Ganzes – das änderte den Fingerabdruck (taskKey) aller Aufgaben mit natürlichem Ergebnis.
    const NAT = "Lässt sich dein Bruch ganz kürzen? Dann ist das Ergebnis eine natürliche Zahl: Sie gehört ins große Feld, Zähler und Nenner bleiben leer.";
    const natFor = (v: number) => (v > 0 ? [{ ...mistake(v, NAT), tag: "als Bruch geschrieben", code: "bruch.natuerlich-als-bruch" }] : []);
    return F(
      num(0, { optional: true, width: 2, mistakes: [...(extra.num ?? []), ...natFor(n)] }),
      num(0, { optional: true, width: 2, mistakes: [...(extra.den ?? []), ...natFor(d)] }),
      num(rn, { width: 2, mistakes: [...(extra.nat ?? []), ...(extra.whole ?? [])] }),
    );
  }
  const w = rn > rd ? Math.floor(rn / rd) : 0;
  const r = rn > rd ? rn % rd : rn;
  return {
    frac: {
      whole: num(w, { optional: true, width: 2, mistakes: extra.whole }),
      num: num(r, { width: 2, mistakes: [...(extra.num ?? []), ...(rd !== r ? [mistake(rd, "Zähler und Nenner vertauscht? Der Zähler steht oben.")] : [])] }),
      den: num(rd, { width: 2, mistakes: [...(extra.den ?? []), ...(rd !== r ? [mistake(r, "Zähler und Nenner vertauscht? Der Nenner steht unten.")] : [])] }),
      reduce: "remark",
      mixed: "remark",
    },
  };
}

/** Bruch-Lücke ohne Ganze (Vertauschen wird abgefangen) */
function mixedFree(n: number, d: number, extra: { num: Mistake[]; den: Mistake[] }): Inline {
  return F(
    num(n, { mistakes: [...extra.num, mistake(d, "Zähler und Nenner vertauscht? Der Zähler steht oben.")] }),
    num(d, { mistakes: [...extra.den, mistake(n, "Zähler und Nenner vertauscht? Der Nenner steht unten.")] }),
  );
}

/** Bruch mit Lücken (fester Wert, z. B. erweiterter Bruch); Vertauschen abgefangen */
export function fracGapM(n: number, d: number, extra: { num?: Mistake[]; den?: Mistake[] } = {}): Inline {
  return mixedFree(n, d, { num: extra.num ?? [], den: extra.den ?? [] });
}

/** kurzer Rechenweg-Schluss: „= 6/8 = 3/4“ bzw. „= 9/4 = 2 1/4“ */
export function simplifyTail(n: number, d: number): string {
  const parts = [`${n}/${d}`];
  const [rn, rd] = reduce(n, d);
  if (rd === 1) parts.push(String(rn));
  else {
    if (rd !== d) parts.push(`${rn}/${rd}`);
    if (rn > rd) parts.push(`${Math.floor(rn / rd)} ${rn % rd}/${rd}`);
  }
  return parts.join(" = ");
}

export const pickW = <T,>(rng: Rng, items: readonly T[], weights: readonly number[]): T => {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r < 0) return items[i];
  }
  return items[items.length - 1];
};

export const byLevel = <T,>(level: Level, a: T, b: T, c: T): T => (level === 1 ? a : level === 2 ? b : c);

// ---------------------------------------------------------------------------
// Figuren: Teile gefärbt, schraffiert oder durchgestrichen

export type Paint = "fill" | "coral" | "hatch" | "cross" | "fillcross" | null;

const round2 = (v: number) => Math.round(v * 100) / 100;

function crossRect(x0: number, y0: number, x1: number, y1: number): FigureItem[] {
  const mx = Math.min(0.25 * (x1 - x0), 0.6);
  const my = Math.min(0.25 * (y1 - y0), 0.6);
  return [
    { k: "segment", from: [round2(x0 + mx), round2(y0 + my)], to: [round2(x1 - mx), round2(y1 - my)] },
    { k: "segment", from: [round2(x1 - mx), round2(y0 + my)], to: [round2(x0 + mx), round2(y1 - my)] },
  ];
}

const bbox = (points: Pt[]) => {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const;
};

/** Füllung/Schraffur eines Teils (Polygon) */
function painted(item: FigureItem, paint: Paint): FigureItem {
  if (item.k !== "polygon") return item;
  const base = { ...item, fill: undefined, hatch: undefined };
  if (paint === "fill" || paint === "fillcross") return { ...base, fill: "accent" };
  if (paint === "coral") return { ...base, fill: "coral" };
  if (paint === "hatch") return { ...base, hatch: true };
  return base;
}

/** Rechteck-Teile (Streifen oder Zellen) bemalen: grün, koralle, schraffiert, durchgestrichen */
function paintRects(items: FigureItem[], paints: readonly Paint[]): FigureItem[] {
  const out: FigureItem[] = [];
  const crosses: FigureItem[] = [];
  items.forEach((item, i) => {
    const paint = paints[i] ?? null;
    out.push(painted(item, paint));
    if (item.k === "polygon" && (paint === "cross" || paint === "fillcross")) {
      const [x0, y0, x1, y1] = bbox(item.points);
      crosses.push(...crossRect(x0, y0, x1, y1));
    }
  });
  return [...out, ...crosses];
}

/** Kreis in n Sektoren */
function paintCircle(cx: number, cy: number, r: number, n: number, paints: readonly Paint[]): FigureItem[] {
  const items = circleParts(cx, cy, r, n, []).map((item, i) => painted(item, paints[i] ?? null));
  const crosses: FigureItem[] = [];
  paints.forEach((p, i) => {
    if (p !== "cross" && p !== "fillcross") return;
    const mid = ((i + 0.5) / n) * 2 * Math.PI - Math.PI / 2;
    const rr = n <= 2 ? r * 0.5 : r * 0.62;
    const px = cx + rr * Math.cos(mid);
    const py = cy + rr * Math.sin(mid);
    const sz = Math.min(0.45, (Math.PI * rr) / n * 0.45);
    crosses.push(
      { k: "segment", from: [round2(px - sz), round2(py - sz)], to: [round2(px + sz), round2(py + sz)] },
      { k: "segment", from: [round2(px + sz), round2(py - sz)], to: [round2(px - sz), round2(py + sz)] },
    );
  });
  return [...items, ...crosses];
}

export type Shape = "strips" | "circle" | "grid";

const GRID: Record<number, [number, number]> = { 4: [2, 2], 6: [3, 2], 8: [4, 2], 9: [3, 3], 10: [5, 2], 12: [4, 3], 15: [5, 3], 16: [4, 4], 18: [6, 3], 20: [5, 4], 24: [6, 4] };

export function shapesFor(n: number, allowCircle = true): Shape[] {
  const s: Shape[] = [];
  if (n <= 12) s.push("strips");
  if (allowCircle && n <= 12) s.push("circle");
  if (GRID[n]) s.push("grid");
  return s.length ? s : ["strips"];
}

/** Ein Ganzes in n gleiche Teile an Position (x, y); Größe ca. 7 × 5 */
export function wholeFigure(shape: Shape, n: number, paints: readonly Paint[], x = 0, y = 0): { items: FigureItem[]; w: number; h: number } {
  if (shape === "circle") return { items: paintCircle(x + 2.5, y + 2.5, 2.5, n, paints), w: 5, h: 5 };
  if (shape === "grid") {
    const [cols, rows] = GRID[n];
    const size = Math.min(7 / cols, 4.5 / rows, 1.6);
    return { items: paintRects(rectCells(x, y, cols * size, rows * size, cols, rows, []), paints), w: cols * size, h: rows * size };
  }
  const w = n <= 6 ? 6 : 8;
  return { items: paintRects(rectStrips(x, y, w, 3, n, []), paints), w, h: 3 };
}

/** Rechteck als cols × rows Zellen (Index = Zeile · cols + Spalte) */
export function cellsFigure(cols: number, rows: number, paints: readonly Paint[], x = 0, y = 0, w = 6, h = 4): FigureItem[] {
  return paintRects(rectCells(x, y, w, h, cols, rows, []), paints);
}

/** Streifen (dir "v": nebeneinander, "h": übereinander von oben) */
export function stripsFigure(n: number, paints: readonly Paint[], x: number, y: number, w: number, h: number, dir: "v" | "h"): FigureItem[] {
  return paintRects(rectStrips(x, y, w, h, n, [], dir), paints);
}

export const fig = (width: number, height: number, items: FigureItem[]): Content => ({ t: "figure", width: round2(width), height: round2(height), items });

export { poly };

// ---------------------------------------------------------------------------
// Dezimalzahlen im schriftlichen Rechenschema (Komma als eigene Spalte, Komma unter Komma)

/** Ziffer als Lücke (ein Kästchen) */
export const cellGap = (d: number, mistakes: Mistake[] = []): NumberGap => num(d, { width: 1, mistakes: mistakes.filter((m) => m.value !== d && m.value >= 0 && m.value <= 99) });
export const blankGap = (): NumberGap => ({ gap: "number", answer: 0, width: 1, blank: true });

/** auf D Nachkommastellen skaliert (ganze Zahl) */
export const scaled = (x: Dec, D: number) => x.n * P10(D - x.d);
export const intLen = (x: Dec) => String(Math.floor(x.n / P10(x.d))).length;

export interface Layout { intW: number; D: number; /** zusätzliche Nachkommaspalten, die leer bleiben (Stellenzahl nicht verraten) */ extra?: number }

/** Spaltenzahl des Schemas: intW Ganze + Komma + D Nachkommastellen */
export const layoutWidth = (L: Layout) => L.intW + 1 + L.D + (L.extra ?? 0);

/** freiwillige Übertragszeile (Notizfelder, werden nicht geprüft) über dem Ergebnis */
export function carryRow(L: Layout, carryIn?: readonly number[]): ColRow {
  // Musterwert (richtiger Übertrag in die Stelle pos, 0 = letzte Nachkommastelle) für „Lösung zeigen“, falls bekannt
  const note = (pos: number): Cell => noteGap(carryIn?.[pos]);
  const cells: Cell[] = [];
  for (let k = 0; k < L.intW; k++) cells.push(note(L.D + L.intW - 1 - k));
  cells.push(null);
  for (let j = 1; j <= L.D; j++) cells.push(j === L.D ? null : note(L.D - j));
  return { cells, carry: true };
}

/** Index der Zelle für die Stelle pos (0 = letzte Nachkommastelle) im Schema mit Layout L (ohne extra) */
export const cellIndex = (pos: number, L: Layout) => (pos >= L.D ? L.intW - 1 - (pos - L.D) : L.intW + (L.D - pos));

const isGapCell = (cell: Cell | undefined): boolean => typeof cell === "object" && cell !== null;

/**
 * Schriftliche Addition mit Dezimalzahlen: Summanden, freiwillige Übertragszeile, Strich, Ergebnis.
 * Verfahrenswahl add (methods.ts): „unten“ (Schlüssel-Fassung) = Übertragszeile über dem Strich, „oben“ = über dem ersten
 * Summanden, dazu die Eingabereihenfolge (je Spalte von rechts: Ergebnisziffer, dann der Übertrag über der nächsten Spalte
 * links – über das Komma hinweg). Der Strich liegt in beiden Fassungen unter derselben Zeilennummer (rules = [Anzahl Summanden]).
 */
export function decAddColumn(summands: ColRow[], L: Layout, result: ColRow, carryIn?: readonly number[]): Content {
  // bisherige Darstellung (zählt für den Fingerabdruck): Übertragszeile ohne Musterwerte
  const top = useMethod("add") === "oben";
  const old: Content = top
    ? { t: "column", rows: [carryRow(L), ...summands, result], rules: [summands.length], verfahren: "add=oben", entry: addEntry([carryRow(L), ...summands, result], L, 0) }
    : column([...summands, carryRow(L), result], [summands.length]);
  // Aufbau-Gitter (PLAN-SCHRIFTLICH-DYNAMISCH P1): Übertragsfelder mit Musterwert, nach einer Notiz geht es zum nächsten Ergebnisfeld, Folgefehler fair
  const carry = carryRow(L, carryIn);
  const rows: ColRow[] = top ? [carry, ...summands, result] : [...summands, carry, result];
  const carryAt = top ? 0 : summands.length;
  const entry = addEntry(rows, L, carryAt);
  const node: Content = { t: "column", rows, rules: [summands.length], entry, build: true, follow: "add", ...(top ? { verfahren: "add=oben" } : {}) };
  return keyLike(node, keyView(old));
}

/** Eingabereihenfolge der Addition mit Komma: je Spalte von rechts die Ergebnisziffer, dann der Übertrag über/unter der nächsten Spalte links (über das Komma hinweg) */
function addEntry(rows: readonly ColRow[], L: Layout, carryAt: number): [number, number][] {
  const w = layoutWidth(L);
  const resultAt = rows.length - 1;
  const entry: [number, number][] = [];
  for (let c = w - 1; c >= 0; c--) {
    if (c === L.intW) continue; // Kommaspalte
    if (isGapCell(rows[resultAt].cells[c])) entry.push([resultAt, c]);
    const left = c - 1 === L.intW ? c - 2 : c - 1;
    if (left >= 0 && isGapCell(rows[carryAt].cells[left])) entry.push([carryAt, left]);
  }
  return entry;
}

/**
 * Freiwillige Notizzeile beim Entbündeln (sub=ae): über jeder Ziffer des Minuenden ein Notizfeld für die verringerte Ziffer
 * (nie geprüft, verrät nichts). Die letzte Stelle gibt nie etwas ab – dort bleibt es leer (wie bei der Übertragszeile).
 */
export function noteRow(L: Layout): ColRow {
  return { ...carryRow(L) };
}

/**
 * Schriftliche Subtraktion a − b mit Dezimalzahlen zum Ausrechnen (Ergebniszeile result).
 * Verfahrenswahl sub: „ee“ (Schlüssel-Fassung) = Ergänzen, freiwillige Übertragszeile zwischen Subtrahend und Strich;
 * „ae“ = Entbündeln, freiwillige Notizzeile für die verringerten Ziffern über dem Minuenden. Strich in beiden unter Zeile 2.
 */
export function decSubColumn(aRow: ColRow, bRow: ColRow, L: Layout, result: ColRow, A: number, B: number): Content {
  // bisherige Darstellung (zählt für den Fingerabdruck)
  const ae = useMethod("sub") === "ae";
  const old: Content = ae
    ? { t: "column", rows: [noteRow(L), aRow, bRow, result], rules: [2], verfahren: "sub=ae", entry: result.cells.flatMap((cell, c) => (isGapCell(cell) ? [[3, c] as [number, number]] : [])).reverse() }
    : column([aRow, bRow, carryRow(L), result], [2]);
  // Aufbau-Gitter (PLAN-SCHRIFTLICH-DYNAMISCH P2): Ergänzen mit Übertrags-Notizen unter dem Subtrahenden, Entbündeln mit antippbarer Ziffer
  // (kleine „10“) und Notizfeld für die verringerte Ziffer – beide mit Musterwerten, Folgefehler fair
  const n = L.intW + L.D;
  const spec: SubSpec = {
    width: layoutWidth(L),
    cols: Array.from({ length: n }, (_, pos) => cellIndex(pos, L)),
    minuend: aRow.cells,
    subs: [bRow.cells],
    result: result.cells,
  };
  return subBuildGrid(spec, A, [B], ae, keyView(old));
}

/**
 * Fertig gerechnete Subtraktion a − b (Lösungsweg, ohne Lücken) im gewählten Verfahren: beim Ergänzen mit den Überträgen
 * über dem Strich, beim Entbündeln mit durchgestrichenen Ziffern, verringerten Ziffern und der kleinen „10“ darüber.
 */
export function decSubShow(a: Dec, b: Dec, L: Layout): Content {
  const A = scaled(a, L.D), B = scaled(b, L.D);
  const r: Dec = { n: A - B, d: L.D };
  const w = layoutWidth(L);
  const info = subInfo(A, [B]);
  const aRow: ColRow = { cells: decCells(a, L, "show") };
  const bRow: ColRow = { op: "−", cells: decCells(b, L, "show") };
  const rRow: ColRow = { cells: decCells(r, L, "show") };
  if (useMethod("sub") !== "ae") {
    const carries: Cell[] = Array.from({ length: w }, () => null);
    for (let pos = 1; pos < L.intW + L.D; pos++) if ((info.carryIn[pos] ?? 0) > 0) carries[cellIndex(pos, L)] = String(info.carryIn[pos]);
    return column([aRow, bRow, { cells: carries, carry: true }, rRow], [2]);
  }
  const notes = aeNotes(A, B, info);
  const less: Cell[] = Array.from({ length: w }, () => null);
  const tens: Cell[] = Array.from({ length: w }, () => null);
  const strike: number[] = [];
  for (let pos = 0; pos < L.intW + L.D; pos++) {
    const t = dAt(A, pos);
    const dec = notes.dec[pos] ?? false;
    const ten = notes.ten[pos] ?? false;
    const nine = dec && ten && t === 0;
    if (dec) { less[cellIndex(pos, L)] = String(nine ? 9 : t - 1); strike.push(cellIndex(pos, L)); }
    if (ten && !nine) tens[cellIndex(pos, L)] = "10";
  }
  const rows: ColRow[] = [];
  if (strike.length) rows.push({ cells: less, carry: true });
  if (tens.some((c) => c !== null)) rows.push({ cells: tens, carry: true });
  rows.push({ ...aRow, ...(strike.length ? { strike } : {}) }, bRow, rRow);
  return { t: "column", rows, rules: [rows.length - 2], verfahren: "sub=ae" };
}

/**
 * Zellen einer Zahl im Schema.
 * - show: Ziffern fest (mit Endnullen bis D, wenn padZeros)
 * - place: jede Stelle als Lücke (Ziffer, Endnull 0, sonst leer bleiben) – das Kind schreibt stellengerecht
 */
export function decCells(x: Dec, L: Layout, mode: "show" | "place", padZeros = true): Cell[] {
  const cells: Cell[] = [];
  const s = scaled(x, L.D);
  const len = intLen(x);
  for (let k = L.intW - 1; k >= 0; k--) {
    const pos = L.D + k; // Stelle von rechts
    if (k >= len) cells.push(mode === "place" ? blankGap() : null);
    else cells.push(mode === "place" ? cellGap(dAt(s, pos)) : String(dAt(s, pos)));
  }
  cells.push(",");
  for (let j = 1; j <= L.D; j++) {
    const pos = L.D - j;
    const own = j <= x.d;
    if (mode === "place") cells.push(cellGap(own ? dAt(s, pos) : 0));
    else cells.push(own || padZeros ? String(dAt(s, pos)) : null);
  }
  for (let j = 0; j < (L.extra ?? 0); j++) cells.push(mode === "place" ? blankGap() : null);
  return cells;
}

/** Ergebniszeile: Ziffernlücken (führende Stellen leer), Fehlerhinweise je Stelle */
export function resultCells(r: Dec, L: Layout, mistakesAt?: (pos: number, d: number) => Mistake[], shownPositions?: Set<number>): Cell[] {
  const cells: Cell[] = [];
  const s = scaled(r, L.D);
  const len = intLen(r);
  for (let k = L.intW - 1; k >= 0; k--) {
    const pos = L.D + k;
    if (k >= len) cells.push(shownPositions ? null : blankGap());
    else cells.push(shownPositions?.has(pos) ? String(dAt(s, pos)) : cellGap(dAt(s, pos), mistakesAt?.(pos, dAt(s, pos)) ?? []));
  }
  cells.push(",");
  for (let j = 1; j <= L.D; j++) {
    const pos = L.D - j;
    cells.push(shownPositions?.has(pos) ? String(dAt(s, pos)) : cellGap(dAt(s, pos), mistakesAt?.(pos, dAt(s, pos)) ?? []));
  }
  return cells;
}

export const column = (rows: ColRow[], rules: number[]): Content => ({ t: "column", rows, rules });

/** Addition: Fehlerhinweise je Ergebnisziffer (Übertrag vergessen, zweistellig eingetragen) */
export function addMistakesFor(nums: Dec[], D: number) {
  const info = addInfo(nums.map((x) => scaled(x, D)));
  return (pos: number, d: number) => addDigitMistakes(info, pos, d);
}

export function subMistakesFor(minuend: Dec, subs: Dec[], D: number) {
  const m = scaled(minuend, D);
  const ss = subs.map((x) => scaled(x, D));
  const info = subInfo(m, ss);
  return (pos: number, d: number) => subDigitMistakes(m, ss, info, pos, d);
}

export const maxD = (xs: Dec[]) => Math.max(...xs.map((x) => x.d));
export const sumDec = (xs: Dec[]): Dec => {
  const D = maxD(xs);
  return { n: xs.reduce((a, x) => a + scaled(x, D), 0), d: D };
};
export const subDec = (a: Dec, b: Dec): Dec => {
  const D = Math.max(a.d, b.d);
  return { n: scaled(a, D) - scaled(b, D), d: D };
};
/** Dezimalzahl mit genau d Stellen in Kommaschreibweise (Endnullen bleiben stehen) */
export const fdk = (x: Dec) => fd(x, true);

export { lenOf };

// ---------------------------------------------------------------------------
// Brüche im Fließtext: „3/8“ und „2 1/4“ in einem String als FracInline darstellen

const FRACTION_RE = /(?<![\d/,.])(?:(\d+) )?(\d+)\/(\d+)(?![\d/]|,\d)/g;

/** zerlegt einen Satz in Text und Brüche (für intro/Lückentext) */
export function rich(s: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const match of s.matchAll(FRACTION_RE)) {
    const start = match.index ?? 0;
    if (start > last) out.push(s.slice(last, start));
    const [, whole, n, d] = match;
    out.push(whole ? F(Number(n), Number(d), Number(whole)) : F(Number(n), Number(d)));
    last = start + match[0].length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

export const textR = (s: string): Content => text(...rich(s));
