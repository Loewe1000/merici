// Helfer für die Knobelaufgaben der Klasse 11 (knobel-k11-*.ts). Siehe docs/plan-knobeln/KLASSE-11-13.md.
// Nur vorhandene Formate: Zahlenlücken (auch mit Bedingung accept, distinct, sum), Termlücken, Auswahl, Zuordnen, Zeichnen.
// Diese Datei ändert nur der Autor von knobel-k11-1-statistik.ts; die anderen Dateien importieren nur.

import type { BlockDef, Content, Inline, Level, Mistake, Rng, Step, WorkedLine } from "../types";
import { choice, coin, fmt, mk, num, pick, randInt, retry, sample, shuffle, step, text, wl, type Draft } from "./util-k8-k4";

export { choice, coin, fmt, mk, num, pick, randInt, retry, sample, shuffle, text, wl, type Draft };
export const ALL: Level[] = [1, 2, 3];

export const block = (id: string, generate: (level: Level, rng: Rng) => Draft, levels: Level[] = ALL): BlockDef => ({ id, levels, generate });

/** Fehlerwert mit Verweis auf die Zeile im Lösungsweg */
export const mr = (value: number, message: string, row = 0): Mistake => mk(value, message, undefined, undefined, { row });

/** Schritt mit Tipp (hint), zweitem Tipp (hintRetry) und Lösungsweg; die Kurzfassung entsteht aus den Erklärsätzen */
export function S(instruction: string, content: Content[], hint: string, hintRetry: string, worked: WorkedLine[]): Step {
  const explanation = worked.map((w) => w.text).join("; ");
  return { ...step(instruction, content, hint, explanation, worked), hintRetry };
}

/** Einfachauswahl mit gezielter Rückmeldung je falscher Option (Zeile row im Lösungsweg) */
export function pickOne(rng: Rng, correct: string, wrong: [string, string][], row = 0, count = 4): Content {
  const used = wrong.filter(([o], i, all) => o !== correct && all.findIndex(([p]) => p === o) === i).slice(0, count - 1);
  const rec: Record<string, string> = {};
  for (const [o, m] of used) rec[o] = m;
  const c = choice(rng, correct, used.map(([o]) => o), rec);
  return { ...c, ...(c.mistakes ? { mistakes: c.mistakes.map((m) => ({ ...m, row })) } : {}) };
}

/** Mehrfachauswahl mit gezielter Rückmeldung (Meldung je falsch gewählter Option bzw. je vergessener richtiger Option) */
export function pickMany(rng: Rng, correct: string[], wrong: string[], message: (option: string, missed: boolean) => string, row = 0): Content {
  const options = shuffle(rng, [...correct, ...wrong]);
  return {
    t: "choice", options, answer: correct.map((c) => options.indexOf(c)), multiple: true,
    mistakes: options.map((o, i) => ({ option: i, message: message(o, correct.includes(o)), row })),
  };
}

/** Beschriftung und Lücke in getrennten Zeilen: je ein text-Inhalt */
export const line = (...parts: Inline[]): Content => text(...parts);

export const round = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d;

/** Tabelle mit Kopfzeile */
export const tab = (head: (string | Inline[])[], rows: (string | Inline | Inline[])[][]): Content => {
  const cell = (c: string | Inline | Inline[]): Inline[] => (Array.isArray(c) ? c : [c]);
  return { t: "table", head: head.map((h) => (typeof h === "string" ? [h] : h)), rows: rows.map((r) => r.map(cell)) };
};
