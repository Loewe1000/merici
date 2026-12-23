// Helfer für die Knobelaufgaben der Klasse 10 (knobel-k10-*.ts). Siehe docs/plan-knobeln/KLASSE-9-10.md.
// Nur Zahlenlücken, Auswahl und Tabellen aus den vorhandenen Formaten, keine neuen Prüffunktionen.

import type { BlockDef, Content, Inline, Level, Mistake, Rng, SketchContent, Step, WorkedLine } from "../types";
import { choice, fmt, mk, num, pick, randInt, retry, rgap, sample, shuffle, step, text, wl, type Draft } from "./util-k10-k3";
import { coin } from "./util-k8-k4";

export { choice, coin, fmt, mk, num, pick, randInt, retry, rgap, sample, shuffle, text, wl, type Draft };
export const ALL: Level[] = [1, 2, 3];

export const block = (id: string, generate: (level: Level, rng: Rng) => Draft, levels: Level[] = ALL): BlockDef => ({ id, levels, generate });

/** Nur die Darstellung geändert: Der Knoten zählt für den Fingerabdruck wie die frühere Fassung `old` */
export const was = (node: Content, old: Content): Content => ({ ...node, keyAs: [old] });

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

/** Text mit Rechnung im Fließtext vermeiden: Beschriftung und Lücke in getrennten Zeilen (zwei text-Inhalte) */
export const line = (...parts: Inline[]): Content => text(...parts);

export const pct = (v: number) => `${fmt(v)} %`;
export const round = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d;
export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** Tabelle mit Kopfzeile */
export const tab = (head: (string | Inline[])[], rows: (string | Inline | Inline[])[][]): Content => {
  const cell = (c: string | Inline | Inline[]): Inline[] => (Array.isArray(c) ? c : [c]);
  return { t: "table", head: head.map((h) => (typeof h === "string" ? [h] : h)), rows: rows.map((r) => r.map(cell)) };
};

/**
 * Vermutung ohne Wertung: jede Wahl zählt, nichts wird als Fehler gezählt. `shown` ist nur die Wahl bei „Lösung zeigen“
 * (sie soll nichts verraten).
 */
export const guess = (question: string, options: string[], content: Content[] = [], shown = 0): Step => ({
  instruction: `Vermute zuerst: ${question}`,
  content: [...content, { t: "choice", options, answer: [shown], free: true }],
  hint: "Hier gibt es kein Falsch. Wähle, was du vermutest.",
  explanation: "Eine Vermutung zählt nie als Fehler. Gleich prüfst du sie.",
});

/** Reines Bild (Sachskizze, Einheiten mit y nach oben); zählt nicht zum Fingerabdruck */
export const pic = (width: number, height: number, items: SketchContent["items"], alt: string): Content => ({ t: "sketch", width, height, items, alt, keyAs: [] });
