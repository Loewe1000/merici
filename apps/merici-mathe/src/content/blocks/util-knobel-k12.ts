// Helfer für die Knobelaufgaben der Qualifikationsphase (knobel-k12-*.ts). Siehe docs/plan-knobeln/KLASSE-11-13.md.
// Nur vorhandene Formate: Zahlenlücken (auch mit Bedingung accept, distinct, sum), Termlücken, Formel-Bausteine mit
// Lücken (Mx), Vektorfelder mit Regel (vecInput), Auswahl und Tabellen. Keine neuen Prüffunktionen.

import type { BlockDef, Content, Inline, Level, MathContent, NumberGap, Rng, Step, WorkedLine } from "../types";
import { blk, cl, choiceOf, fm, isInt, N, pm, T, tm, tx, txp, ALL, byLevel, coin, fmt, pick, randInt, retry, sample, shuffle, step, text, wl, type Draft } from "./util-k12-k2c";
import { mx, mt, vecInput, ptInput, type Wrong } from "./util-k12-k5";
import { tf } from "./util-k11-k3b";
import { polyInput, polyTex, polyFn } from "./util-k11-poly";

export { blk, cl, choiceOf, fm, isInt, N, pm, T, tm, tx, txp, ALL, byLevel, coin, fmt, pick, randInt, retry, sample, shuffle, text, wl, mx, mt, vecInput, ptInput, tf, polyInput, polyTex, polyFn };
export type { BlockDef, Content, Draft, Level, MathContent, NumberGap, Rng, Wrong };

/** Schritt mit Tipp (hint), zweitem Tipp (hintRetry) und Lösungsweg; die Kurzfassung entsteht aus den Erklärsätzen */
export function S(instruction: string, content: Content[], hint: string, hintRetry: string, worked: WorkedLine[]): Step {
  const explanation = worked.map((w) => w.text).join("; ");
  return { ...step(instruction, content, hint, explanation, worked), hintRetry };
}

/** Beschriftung und Lücke in getrennten Zeilen: je ein text-Inhalt */
export const line = (...parts: Inline[]): Content => text(...parts);

/** Tabelle mit Kopfzeile */
export const tab = (head: (string | Inline[])[], rows: (string | Inline | Inline[])[][]): Content => {
  const cell = (c: string | Inline | Inline[]): Inline[] => (Array.isArray(c) ? c : [c]);
  return { t: "table", head: head.map((h) => (typeof h === "string" ? [h] : h)), rows: rows.map((r) => r.map(cell)) };
};

/** Einfachauswahl: richtige Option plus falsche mit je eigener Rückmeldung (Zeile row im Lösungsweg) */
export function pickOne(rng: Rng, correct: string, wrong: [string, string][], row = 0): Content {
  const right = correct;
  const wr = wrong;
  return choiceOf(rng, right, wr.map(([t, message]) => ({ text: t, message })), row);
}

/** Fehlerwert mit Rückmeldung und Zeile im Lösungsweg (ohne Lösung) */
export const mr = (value: number, message: string, row = 0) => pm(value, message, undefined, undefined, row);

/** Zahlfeld mit Minus- und Komma-Taste, gewünschter Breite */
export const num = (answer: number, mistakes: ReturnType<typeof mr>[] = [], extra: Partial<NumberGap> = {}): NumberGap => N(answer, mistakes, { width: 3, ...extra });

/** Zahl als Text mit Klammern, wenn negativ: (−2) */
export const pt = (x: number): string => (x < 0 ? `(${fm(x)})` : fm(x));
