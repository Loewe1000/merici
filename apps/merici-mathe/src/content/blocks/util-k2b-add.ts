// Schriftliches Addieren: Spalteninfo, Schema, Fehler an Ergebnisziffern, Lösungsweg (aus util-k2b.ts aufgeteilt).

import type { Content, Mistake, NumberGap, WorkedLine } from "../types";
import { keyLike } from "@schule/luecken/src/content/helpers";
import { fmt } from "./util-k1a";
import { mistake } from "./util-k2a";
import { byMethod, useMethod } from "@schule/luecken/src/content/methods";
import { at, atCol, type Cell, colName, type ColRow, column, dAt, dgap, keyView, digitGapsWithWrong, joinUnd, lenOf, mod10, mw, numberCells, packLines, PLACE, place, type SchemaOpts, shown, sumOf, uniqueMistakes, wl } from "./util-k2b-base";

export interface AddInfo {
  sum: number;
  /** carryIn[i] = Übertrag in die Stelle i (i = 0: Einer) */
  carryIn: number[];
  /** Spaltensumme inklusive Übertrag */
  colSum: number[];
}

export function addInfo(nums: readonly number[]): AddInfo {
  const sum = sumOf(nums);
  const n = Math.max(lenOf(sum), ...nums.map(lenOf));
  const carryIn = [0];
  const colSum: number[] = [];
  for (let i = 0; i < n; i++) {
    const s = sumOf(nums.map((x) => dAt(x, i))) + carryIn[i];
    colSum.push(s);
    carryIn.push(Math.floor(s / 10));
  }
  return { sum, carryIn, colSum };
}

/** Anzahl der Stellen mit Übertrag */
export const carryCount = (info: { carryIn: number[] }) => info.carryIn.filter((c) => c > 0).length;

export function addDigitMistakes(info: AddInfo, i: number, d: number): Mistake[] {
  const out: Mistake[] = [];
  const c = info.carryIn[i] ?? 0;
  if (c > 0) out.push(mistake(mod10(d - c), `Hast du den Übertrag ${c} aus der Spalte rechts daneben vergessen?`, undefined, "sw.uebertrag-vergessen"));
  if ((info.colSum[i] ?? 0) >= 10) out.push(mistake(info.colSum[i], "In jedes Kästchen kommt nur eine Ziffer. Schreib die Einer hin – die Zehner wandern als Übertrag in die nächste Spalte.", undefined, "sw.zwei-ziffern"));
  return out;
}

/**
 * Schriftliche Addition: Summanden, Übertragszeile, Strich, Ergebnis.
 * Verfahrenswahl (add): „unten“ (Schlüssel-Fassung) = Übertragszeile zwischen letztem Summanden und Strich;
 * „oben“ = Übertragszeile über dem ersten Summanden, dazu die Eingabereihenfolge entry (je Spalte von rechts: Ergebnisziffer,
 * dann der Übertrag über der nächsten Spalte). Ohne Übertragszeile (carry "none") sehen beide gleich aus – dann wird das
 * Verfahren gar nicht abgefragt und die Aufgabe bleibt verfahrensunabhängig.
 */
export function addSchema(nums: readonly number[], opts: SchemaOpts): Content {
  const info = addInfo(nums);
  const shownResult = typeof opts.result === "object" ? opts.result.wrong : info.sum;
  const w = Math.max(lenOf(info.sum), lenOf(shownResult), ...nums.map(lenOf));
  const rows: ColRow[] = nums.map((n, k) => ({
    op: k === 0 ? undefined : "+",
    cells: place(w, w - 1, opts.rowCells?.[k] ?? shown(n)),
  }));
  const top = opts.carry !== "none" && useMethod("add") === "oben";
  if (opts.carry !== "none") {
    const carries = opts.shownCarries ?? info.carryIn;
    const cells: Cell[] = Array.from({ length: w }, () => null);
    for (let i = 1; i < w; i++) {
      const c = carries[i] ?? 0;
      if (c > 0) cells[w - 1 - i] = opts.carry === "gap" ? dgap(c) : String(c);
    }
    if (top) rows.unshift({ cells, carry: true });
    else rows.push({ cells, carry: true });
  }
  const rule = rows.length - 1;
  let resultCells: Cell[];
  if (opts.result === "gap") resultCells = opts.why ? digitGapsWithWrong(info.sum, opts.wrongs ?? [], (i, d) => addDigitMistakesW(nums, info, i, d)) : numberCells(info.sum, "gap", (i, d) => addDigitMistakes(info, i, d));
  else if (opts.result === "show") resultCells = opts.rowCells?.[nums.length] ?? shown(info.sum);
  else resultCells = shown(opts.result.wrong);
  rows.push({ cells: place(w, w - 1, resultCells) });
  if (!top) return column(rows, [rule]);
  const entry = addEntryTop(rows);
  return { t: "column", rows, rules: [rule], verfahren: "add=oben", ...(entry.length ? { entry } : {}) };
}

/** Notizfeld (nie geprüft, leer ist ok), optional mit Musterwert für „Lösung zeigen“ */
export const noteGap = (sample?: number): NumberGap => ({ gap: "number", answer: 0, width: 1, free: true, ...(sample ? { sample } : {}) });
/** Feld, das leer bleiben muss (Reservestelle links im Ergebnis – verrät nicht, ob die Summe eine Stelle länger wird) */
export const reserveGap = (): NumberGap => ({ gap: "number", answer: 0, width: 1, blank: true });

/**
 * Schriftliche Addition zum Selbermachen (Aufbau-Gitter, PLAN-SCHRIFTLICH-DYNAMISCH P1): Die Aufgabe steht da, das Kind notiert wie im
 * Heft. Pflicht ist nur das Ergebnis; in JEDER Spalte (außer ganz rechts) steht ein blasses Notizfeld für den Übertrag – dort tippt
 * das Kind ihn ein, wenn es möchte (nie ein Fehler). Ganz links gibt es immer eine Reservestelle, damit die Ziffernzahl der Summe
 * nichts verrät. Verfahrenswahl add: „unten“ = Übertragszeile zwischen letztem Summanden und Strich, „oben“ = über den Summanden;
 * die Eingabereihenfolge ist in beiden: Ergebnisziffer, dann der Übertrag über/unter der nächsten Spalte links.
 * Folgefehler (follow) werden fair behandelt (check.ts). Der Fingerabdruck bleibt der der alten Darstellung `legacy`.
 */
export function addBuild(nums: readonly number[], legacy: SchemaOpts): Content {
  const info = addInfo(nums);
  const w = Math.max(...nums.map(lenOf)) + 1;
  const top = useMethod("add") === "oben";
  const rows: ColRow[] = nums.map((n, k) => ({ op: k === 0 ? undefined : "+", cells: place(w, w - 1, shown(n)) }));
  // Übertrag in die Spalte c steht in Spalte c (Musterwert = richtiger Übertrag); ganz rechts gibt es keinen
  const carry: Cell[] = Array.from({ length: w }, (_, c) => (c === w - 1 ? null : noteGap(info.carryIn[w - 1 - c] ?? 0)));
  const sumCells = digitGapsWithWrong(info.sum, legacy.wrongs ?? [], (i, d) => addDigitMistakesW(nums, info, i, d));
  const resultCells: Cell[] = [...Array.from({ length: w - sumCells.length }, reserveGap), ...sumCells];
  if (top) rows.unshift({ cells: carry, carry: true });
  else rows.push({ cells: carry, carry: true });
  const carryRow = top ? 0 : rows.length - 1;
  rows.push({ cells: resultCells });
  const resultRow = rows.length - 1;
  const rule = top ? resultRow - 1 : carryRow;
  const entry: [number, number][] = [];
  for (let i = 0; i < w; i++) {
    entry.push([resultRow, w - 1 - i]);
    if (i + 1 < w) entry.push([carryRow, w - 2 - i]);
  }
  const node: Content = { t: "column", rows, rules: [rule], entry, build: true, follow: "add", ...(top ? { verfahren: "add=oben" } : {}) };
  return keyLike(node, keyView(addSchema(nums, legacy)));
}

const isGap = (cell: Cell) => typeof cell === "object" && cell !== null;

/**
 * Eingabereihenfolge bei „Übertrag oben“ (Zeile 0 = Übertragszeile, dann Summanden, letzte Zeile = Ergebnis):
 * Spalte für Spalte von rechts – Lücken in den Summanden, die Ergebnisziffer, danach der Übertrag, der über die
 * nächste Spalte links geschrieben wird. (columnGapOrder würde die Übertragszeile mit dem ersten Summanden verzahnen.)
 */
function addEntryTop(rows: readonly ColRow[]): [number, number][] {
  const w = rows[0]?.cells.length ?? 0;
  const last = rows.length - 1;
  const out: [number, number][] = [];
  for (let c = w - 1; c >= 0; c--) {
    for (let r = 1; r <= last; r++) if (isGap(rows[r].cells[c])) out.push([r, c]);
    if (c > 0 && isGap(rows[0].cells[c - 1])) out.push([0, c - 1]);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Addition: Fehler mit Erklärung („Warum?“) an der Ergebnisziffer der Spalte i (auch für Teilprodukte der Multiplikation)

export function addDigitMistakesW(nums: readonly number[], info: AddInfo, i: number, d: number, digitsAt?: (i: number) => number[]): Mistake[] {
  const c = info.carryIn[i] ?? 0;
  const s = info.colSum[i] ?? 0;
  const digits = digitsAt ? digitsAt(i) : nums.filter((x) => lenOf(x) > i).map((x) => dAt(x, i));
  const col = colName(i);
  const prev = i > 0 ? colName(i - 1) : "";
  const listed = digits.length > 1 ? `stehen die Ziffern ${joinUnd(digits)}` : `steht die Ziffer ${digits[0]}`;
  const out: Mistake[] = [];
  if (c > 0) {
    out.push(mw(mod10(d - c), at(i, "Hast du den Übertrag vergessen?"),
      digits.length
        ? `In der ${col} ${listed}. Dazu kommt noch der Übertrag aus der ${prev}, weil die Summe dort größer als 9 war. Zähle die Spalte noch einmal zusammen – diesmal mit dem Übertrag.`
        : `In der ${col} steht oben keine Ziffer mehr. Der Übertrag aus der ${prev} muss aber trotzdem unten hingeschrieben werden.`, "sw.uebertrag-vergessen"));
  }
  if (c >= 2) {
    out.push(mw(mod10(d - c + 1), at(i, "Prüfe, wie groß der Übertrag ist."),
      `Der Übertrag ist die Zehnerziffer der Summe aus der ${prev}. Bei vielen Summanden kann er auch 2, 3 oder mehr sein.`, "sw.uebertrag-groesse"));
  }
  if (s >= 10) {
    out.push(mw(s, at(i, "In jedes Kästchen kommt nur eine Ziffer."),
      `Die Summe in der ${col} ist zweistellig. Unten schreibst du nur ihre Einerziffer hin. Die Zehnerziffer notierst du als Übertrag bei der nächsten Spalte links und zählst sie dort mit.`, "sw.zwei-ziffern"));
    const tens = Math.floor(s / 10);
    if (tens !== d) out.push(mw(tens, at(i, "Du hast die Zehnerziffer der Spaltensumme hingeschrieben."),
      `Die Summe in der ${col} hat zwei Ziffern. Die Zehnerziffer ist der Übertrag für die nächste Spalte links. Unten hin gehört die Einerziffer der Spaltensumme.`, "sw.zehnerziffer"));
  }
  if (digits.length && i > 0 && c === 0) {
    out.push(mw(mod10(d + 1), at(i, "Hast du einen Übertrag mitgezählt, den es hier nicht gibt?"),
      `In der ${prev} war die Summe kleiner als 10. Dann entsteht kein Übertrag für die ${col} – hier zählst du nur die Ziffern dieser Spalte.`, "sw.uebertrag-zu-viel"));
  }
  if (digits.length > 1 || (digits.length && c)) {
    const slip = `Zähle die Ziffern der ${col}${c ? " und den Übertrag" : ""} noch einmal einzeln zusammen${s >= 10 ? " – am besten erst bis 10 und dann weiter" : ""}.`;
    const used = new Set(out.map((m) => m.value));
    const v = used.has(mod10(d + 1)) ? mod10(d - 1) : mod10(d + 1);
    out.push(mw(v, at(i, "Rechne die Spalte noch einmal nach."), slip, "sw.spalte-nachrechnen"));
  }
  return atCol(uniqueMistakes(out, d), i);
}

// ---------------------------------------------------------------------------
// Addition: Lösungsweg Spalte für Spalte

const SCHEMA_ADD_INTRO = "Schreibe die Zahlen stellengerecht untereinander (Einer unter Einer) und rechne von rechts nach links. Ist eine Spaltensumme zweistellig, schreibst du die Einerziffer hin – die Zehnerziffer kommt als Übertrag in die nächste Spalte.";
const SCHEMA_ADD_INTRO_OBEN = "Schreibe die Zahlen stellengerecht untereinander (Einer unter Einer) und rechne von rechts nach links. Ist eine Spaltensumme zweistellig, schreibst du die Einerziffer hin – die Zehnerziffer schreibst du als kleinen Übertrag oben über die nächste Spalte.";

/** Wo der Übertrag notiert wird, als Satzende: „klein unter die nächste Spalte“ / „klein oben über die nächste Spalte“ (Verfahrenswahl add) */
export const addCarryPlace = (): string => byMethod<"add", string>("add", { unten: "klein unter die nächste Spalte (über den Strich)", oben: "klein oben über die nächste Spalte" });

/** Schriftliche Addition Spalte für Spalte (kompakt, höchstens 6 Zeilen), letzte Zeile mit dem fertigen Rechenschema */
export function addWorked(nums: readonly number[], opts: { intro?: string | null; result?: string } = {}): WorkedLine[] {
  const info = addInfo(nums);
  const cols: string[] = [];
  for (let i = 0; i < info.colSum.length; i++) {
    const digits = nums.filter((x) => lenOf(x) > i).map((x) => dAt(x, i));
    const c = info.carryIn[i];
    const s = info.colSum[i];
    const head = `**${PLACE[i]}:**`;
    const last = i === info.colSum.length - 1;
    if (!digits.length) { cols.push(`${head} nur der Übertrag ${c} → vorne ${c}.`); continue; }
    if (digits.length === 1 && !c) { cols.push(`${head} nur die ${s} → ${s}.`); continue; }
    const calc = `${digits.join(" + ")}${c ? ` + Übertrag ${c}` : ""} = ${s}`;
    cols.push(s >= 10 && !last ? `${head} ${calc} → ${s % 10}, Übertrag ${Math.floor(s / 10)}.` : `${head} ${calc} → ${s}.`);
  }
  const lines: WorkedLine[] = [];
  // ohne Übertrag sehen beide Verfahren gleich aus – dann nicht nach dem Verfahren fragen
  if (opts.intro !== null) lines.push(wl(opts.intro ?? (carryCount(info) ? byMethod<"add", string>("add", { unten: SCHEMA_ADD_INTRO, oben: SCHEMA_ADD_INTRO_OBEN }) : SCHEMA_ADD_INTRO)));
  lines.push(...packLines(cols, 4).map((t) => wl(t)));
  lines.push(wl(opts.result ?? `Ergebnis: **${fmt(info.sum)}**`, addSchema(nums, { carry: carryCount(info) ? "show" : "none", result: "show" })));
  return lines;
}
