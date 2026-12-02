// Helfer für die Knobelaufgaben der Qualifikationsphase, Kapitel 6 bis 10 (knobel-k12-6-…, -7-…, -8-…, -9-…, -10-…).
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Nur vorhandene Formate (Zahlenlücken mit accept, distinct, sum; Koordinaten- und
// Geradengleichungen mit Bedingung; Auswahl; Tabellen). Keine neuen Prüffunktionen.

import type { Content, Mistake, Rng, Step, WorkedLine } from "../types";
import { choiceOf, step, wl, pm, N, cl, shuffle } from "./util-k12-k5";

export { choiceOf, step, wl, pm, N, cl };

/** Schritt mit Tipp (hint), zweitem Tipp (hintRetry) und Lösungsweg; die Kurzfassung entsteht aus den Erklärsätzen */
export function S(instruction: string, content: Content[], hint: string, hintRetry: string, worked: WorkedLine[]): Step {
  const explanation = worked.map((w) => w.text).join(" ");
  return { ...step(instruction, content, hint, explanation, worked), hintRetry };
}

/** Fehlerwert mit Meldung und Verweis auf die Zeile im Lösungsweg */
export const mr = (value: number, message: string, row = 0, next?: string): Mistake => pm(cl(value, 6), message, undefined, next, row);

/** Option mit Rückmeldung für choiceOf (Zeile row im Lösungsweg) */
export interface Opt { text: string; message?: string }

/** Ablenker mit Rückmeldung */
export interface PO { text: string; message: string }
/**
 * Auswahl mit Pool: die richtige Aussage und die Ablenker werden aus Listen gezogen. So bleibt weder die Stelle noch die
 * Länge der richtigen Option über die Seeds gleich (Pool-Ablenker haben unterschiedliche Längen).
 */
export function poolChoice(rng: Rng, rights: string[], wrongs: PO[], count = 4, row = 0): Extract<Content, { t: "choice" }> {
  const right = rights[Math.floor(rng() * rights.length)];
  const cand = wrongs.filter((w) => w.text !== right);
  let picked = shuffle(rng, cand).slice(0, count - 1);
  // Die richtige Option soll nicht regelmäßig die längste oder kürzeste sein: Ablenker neu ziehen, außer zufällig (ein Viertel der Fälle)
  for (let i = 0; i < 40; i++) {
    const lens = picked.map((w) => w.text.length);
    const extreme = lens.every((l) => l < right.length) || lens.every((l) => l > right.length);
    if (!extreme || rng() < 0.25) break;
    picked = shuffle(rng, cand).slice(0, count - 1);
  }
  return choiceOf(rng, right, picked, row);
}
