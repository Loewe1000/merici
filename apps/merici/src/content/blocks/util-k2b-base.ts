// Gemeinsame Grundlagen der schriftlichen Rechenverfahren (Zellen, Zeilen, Lücken, Lösungsweg-Zeilen, Rundung) –
// aus util-k2b.ts aufgeteilt (Verfahrenswahl, PLAN AP0), Verhalten unverändert. Einstieg weiterhin über util-k2b.ts.

import type { Content, Mistake, NumberGap, Rng, Step, Task, WorkedLine } from "../types";
import { fmt, num, shuffle } from "./util-k1a";
import { completeK2Step } from "./util-k2a";
import type { Kind } from "./k2-kinds";

export type Draft = Omit<Task, "blockId" | "level" | "key">;
export type Cell = string | NumberGap | null;
/**
 * Zeile des Rechengitters; strike = durchgestrichene Spalten (Entbündeln, nur Anzeige);
 * note/strikeBy/stampBy: Aufbau-Gitter beim Entbündeln (siehe types.ts, column)
 */
export interface ColRow { op?: string; cells: Cell[]; carry?: boolean; strike?: number[]; note?: "carry" | "less" | "ten" | "prod" | "rest" | "merk" | "teil"; strikeBy?: number; stampBy?: number; step?: number; quotient?: [number, number]; grow?: [number, number][] }

export const MINUS = "−";
export const TIMES = "·";

export const PLACE = ["Einer", "Zehner", "Hunderter", "Tausender", "Zehntausender", "Hunderttausender", "Millionen", "Zehnmillionen"];

export const digitsOf = (n: number): number[] => String(n).split("").map(Number);
export const lenOf = (n: number) => String(n).length;
/** Ziffer an der Stelle 10^i (i = 0: Einer) */
export const dAt = (n: number, i: number) => Math.floor(n / 10 ** i) % 10;
export const mod10 = (n: number) => ((n % 10) + 10) % 10;
export const sumOf = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

/** Ziffernlücke (ein Kästchen) */
export function dgap(d: number, mistakes: Mistake[] = []): NumberGap {
  return num(d, { width: 1, mistakes: uniqueMistakes(mistakes, d) });
}

/** Stellenspalte i (0 = Einer) am Fehlerhinweis vermerken – der Lösungsweg markiert daraufhin die Zeile dieser Spalte */
export const atCol = (list: readonly Mistake[], i: number): Mistake[] => list.map((m) => ({ ...m, col: i }) as Mistake);

/** Fehlerhinweise ohne die richtige Antwort, ohne negative Werte und ohne doppelte Werte (der erste gewinnt) */
export function uniqueMistakes(mistakes: readonly Mistake[], answer: number): Mistake[] {
  const seen = new Set<number>();
  return mistakes.filter((m) => {
    if (m.value === answer || m.value < 0 || !Number.isFinite(m.value) || seen.has(m.value)) return false;
    seen.add(m.value);
    return true;
  });
}

/** Zeile der Breite w; `cells` enden in Spalte `end` (inklusive). */
export function place(w: number, end: number, cells: Cell[]): Cell[] {
  const row: Cell[] = Array.from({ length: w }, () => null);
  cells.forEach((cell, i) => {
    const at = end - cells.length + 1 + i;
    if (at < 0 || at >= w) throw new Error("Rechenschema: Zelle außerhalb");
    row[at] = cell;
  });
  return row;
}

/** Ziffern einer Zahl als feste Zellen */
export const shown = (n: number | string): Cell[] => String(n).split("");

/** Zahl rechtsbündig als Zeile, Ziffern an Stelle i (von rechts) wahlweise als Lücke */
export function numberCells(n: number, mode: "show" | "gap", mistakesAt?: (i: number, d: number) => Mistake[]): Cell[] {
  const ds = digitsOf(n);
  return ds.map((d, k) => {
    const i = ds.length - 1 - k;
    return mode === "show" ? String(d) : dgap(d, mistakesAt?.(i, d) ?? []);
  });
}

export const column = (rows: ColRow[], rules: number[]): Content => ({ t: "column", rows, rules });

/** Schlüsselrelevante Teile eines Knotens (wie taskKey sie sieht): Fehlerhinweise, Feldbreite, Fassung, Eingabereihenfolge, Streichung weg */
const KEY_HIDDEN = new Set(["mistakes", "width", "why", "verfahren", "entry", "strike"]);
function stripped(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripped);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).filter(([key]) => !KEY_HIDDEN.has(key)).map(([key, item]) => [key, stripped(item)]));
  return value;
}
/**
 * Alte Darstellung für keyLike(neu, alt) in kleiner Form: ohne Fehlerhinweise & Co. (der Schlüssel sieht sie ohnehin nicht –
 * registry.ts INVISIBLE), damit das Aufgabenobjekt nicht doppelt so groß wird. Der Fingerabdruck bleibt derselbe.
 */
export const keyView = <T extends Content>(node: T): T => stripped(node) as T;

// ---------------------------------------------------------------------------
// Addition

export interface SchemaOpts {
  /** Überträge: als Lücken, fest angezeigt oder gar nicht */
  carry: "gap" | "show" | "none";
  /** Ergebnis: Lücken, fest angezeigt oder eine (falsche) gezeigte Zahl */
  result: "gap" | "show" | { wrong: number };
  /** gezeigte (ggf. falsche) Überträge; Standard: die richtigen */
  shownCarries?: number[];
  /** Zeilen als Symbole (Rätsel): ersetzt die Anzeige einer Zeile */
  rowCells?: (Cell[] | null)[];
  /** Fehlerhinweise mit ausführlicher Erklärung („Warum?“) an den Ergebnisziffern */
  why?: boolean;
  /** ganze falsche Ergebnisse (z. B. abgeschrieben von oben): ihre Ziffern werden als Fehlerhinweise an die Ergebnisziffern gehängt */
  wrongs?: Mistake[];
}

export const pow = (base: number | NumberGap, exp: number | NumberGap) => ({ pow: { base, exp } });

/** „Stimmt“/„Stimmt nicht“ als Auswahl */
export function yesNo(correct: boolean, yes = "Stimmt", no = "Stimmt nicht"): Content {
  return { t: "choice", options: [yes, no], answer: [correct ? 0 : 1] };
}

/** Mehrfachauswahl mit fester Reihenfolge (z. B. Rechnungen a–d). */
export function multiFixed(options: string[], correct: number[]): Content {
  return { t: "choice", options, answer: [...correct].sort((a, b) => a - b), multiple: true };
}

export function singleShuffled(rng: Rng, correct: string, wrong: string[]): Content {
  const unique = [...new Set(wrong)].filter((w) => w !== correct);
  const options = shuffle(rng, [correct, ...unique]);
  return { t: "choice", options, answer: [options.indexOf(correct)] };
}

export function stepOf(instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[]): Step {
  return completeK2Step(worked?.length ? { instruction, content, hint, explanation, worked } : { instruction, content, hint, explanation });
}

/** Euro-Betrag aus Cent: 1234 → „12,34 €“ */
export const euro = (ct: number) => `${fmt(Math.floor(ct / 100))},${String(ct % 100).padStart(2, "0")} €`;

/** Ganze Zahl mit höchster Stelle gerundet (z. B. 3297 → 3000, 19 → 20) */
export function roundLead(n: number): number {
  const unit = 10 ** (lenOf(n) - 1);
  return Math.round(n / unit) * unit;
}

export const roundTo = (n: number, unit: number) => Math.round(n / unit) * unit;

/** Zufällige Zahl mit genau `digits` Stellen */
export const randDigits = (rng: Rng, digits: number) => Math.floor(10 ** (digits - 1) + rng() * 9 * 10 ** (digits - 1));

/** Zahl aus Ziffern, deren Werte zwischen lo und hi liegen (erste Ziffer ≥ 1) */
export function numFromDigits(rng: Rng, digits: number, lo: number, hi: number): number {
  let s = "";
  for (let k = 0; k < digits; k++) {
    const min = k === 0 ? Math.max(1, lo) : lo;
    s += String(min + Math.floor(rng() * (hi - min + 1)));
  }
  return Number(s);
}

// ===========================================================================
// Ausführliche Lösungswege (worked) und Fehler mit Erklärung („Warum?“) für die Rechenschemata.
// Die Fehlerwerte werden aus der Aufgabe berechnet: Wie sähe die Ziffer aus, wenn das Kind genau diesen Fehler macht?

/** Fehlerhinweis mit ausführlicher Erklärung */
export const mw = (value: number, message: string, why: string, kind?: Kind): Mistake => ({ value, message, why, ...(kind ? { kind } : {}) }) as Mistake;
/** Zeile eines Lösungswegs, optional mit Darstellung (ohne Lücken) */
export const wl = (text: string, ...show: Content[]): WorkedLine => (show.length ? { text, show } : { text });
/** Zeile des Lösungswegs mit eigenem Titel */
export const wt = (title: string, text: string, ...show: Content[]): WorkedLine => ({ title, text, ...(show.length ? { show } : {}) });

/** „Zehnerspalte“ */
export const colName = (i: number) => `${PLACE[i] ?? `${i + 1}. Stelle`}spalte`;
/** „3, 5 und 8“ */
export const joinUnd = (xs: readonly (number | string)[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} und ${xs[xs.length - 1]}`);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Zeilen zusammenfassen, damit es höchstens `max` Zeilen werden */
export function packLines(lines: string[], max: number): string[] {
  if (lines.length <= max) return lines;
  const per = Math.ceil(lines.length / max);
  const out: string[] = [];
  for (let k = 0; k < lines.length; k += per) out.push(lines.slice(k, k + per).join(" "));
  return out;
}

// ---------------------------------------------------------------------------
// Addition: Fehler an der Ergebnisziffer der Spalte i
// Regeln: echte Fehler zuerst (der erste passende gewinnt); höchstens ein „Rechne noch einmal“-Hinweis je Feld;
// die Meldung nennt die Spalte (bei mehreren falschen Feldern zeigt der Player nur die erste Meldung);
// weder Meldung noch Warum nennen die Größe der Korrektur (z. B. „Übertrag 1“) oder die entscheidende Ziffer.

/** „Zehner: …“ – Spaltenname vor der Meldung */
export const at = (i: number, text: string) => `${PLACE[i] ?? `${i + 1}. Stelle`}: ${text}`;

/** Ziffernlücken für n; zu jeder Stelle die Ziffer ganzer falscher Zahlen (rechtsbündig) als Fehlerhinweis */
export function digitGapsWithWrong(n: number, wrongs: readonly Mistake[], extra?: (i: number, d: number) => Mistake[]): Cell[] {
  const len = lenOf(n);
  return digitsOf(n).map((d, k) => {
    const i = len - 1 - k;
    const list: Mistake[] = [...(extra?.(i, d) ?? [])];
    for (const w of wrongs) if (lenOf(w.value) <= len && lenOf(w.value) > i && dAt(w.value, i) !== d) list.push({ ...w, value: dAt(w.value, i) });
    return dgap(d, list);
  });
}

// ---------------------------------------------------------------------------
// Lösungswege
