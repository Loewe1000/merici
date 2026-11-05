// Helfer für Klasse 7, Kapitel 6 (Zufall und Wahrscheinlichkeit).
// Wahrscheinlichkeiten werden als ganzzahlige Zähler/Nenner-Paare gerechnet, Dezimalzahlen als Tausendstel/Hundertstel.
// Simulierte Versuchsreihen entstehen ausschließlich über das übergebene rng (deterministisch je Seed).

import { formatNumber } from "../check";
import type { Content, FracInline, Inline, Mistake, NumberGap, PartColor, Rng, Step, Task } from "../types";
import { mistake, num as baseNum, sample, sel, shuffle } from "./util-k1a";

export { choice, mistake, multiChoice, pick, randInt, sample, sel, shuffle, sum, text } from "./util-k1a";

export type Draft = Omit<Task, "blockId" | "level" | "key">;
export const fmt = formatNumber;

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export function reduce(n: number, d: number): [number, number] {
  const g = gcd(n, d) || 1;
  return [n / g, d / g];
}

export const step = (instruction: string, content: Content[], hint: string, explanation: string): Step => ({ instruction, content, hint, explanation });

/** Wiederholen, bis eine Bedingung erfüllt ist (mit Notbremse) */
export function draw<T>(make: () => T, ok: (x: T) => boolean, tries = 4000): T {
  let last = make();
  for (let i = 0; i < tries; i++) {
    if (ok(last)) return last;
    last = make();
  }
  throw new Error("draw: keine passende Zufallsauswahl gefunden");
}

// ---------------------------------------------------------------------------
// Lücken

/** Zahlenlücke mit fester Breite (verrät die Stellenzahl nicht); Fehlerhinweise für die Lösung/doppelte werden entfernt. */
export function num(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const mistakes = extra.mistakes?.filter((item) => Number.isInteger(item.value) || !Number.isInteger(answer) || extra.decimal);
  const gap = baseNum(answer, { width: 3, ...extra, mistakes });
  if (gap.tolerance !== undefined && gap.mistakes) {
    gap.mistakes = gap.mistakes.filter((item) => Math.abs(item.value - answer) > gap.tolerance! + 1e-9);
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  return gap;
}

/** Dezimalzahl-Lücke (Komma-Taste) */
export const dgap = (answer: number, extra: Partial<NumberGap> = {}) => num(r6(answer), { decimal: true, width: 5, ...extra });
/** Prozent-Lücke */
export const pgap = (answer: number, extra: Partial<NumberGap> = {}) => num(r6(answer), { decimal: true, width: 4, unit: "%", ...extra });

export const r6 = (x: number) => Math.round(x * 1e6) / 1e6;

export const SWAP_NUM = "Zähler und Nenner vertauscht? Oben steht die Anzahl der günstigen Ergebnisse.";
export const SWAP_DEN = "Zähler und Nenner vertauscht? Unten steht die Anzahl aller möglichen Ergebnisse.";
/** Bruch ohne Lücken */
export const F = (n: number | NumberGap, d: number | NumberGap): FracInline => ({ frac: { num: n, den: d } });

/**
 * Wahrscheinlichkeit n/d als Bruchlücke, geprüft nach dem Wert: Ein wertgleicher, ungekürzter Bruch gibt nur die
 * Anmerkung „Stimmt – kürze noch vollständig.“ (kostet keinen Versuch). Zusätzliche Fehlerhinweise hängen an
 * Zähler bzw. Nenner und erscheinen nur, wenn der Wert nicht stimmt.
 */
export function pfrac(n: number, d: number, extra: { num?: Mistake[]; den?: Mistake[] } = {}): FracInline {
  const [a, b] = reduce(n, d);
  return {
    frac: {
      num: num(a, { width: 3, mistakes: [...(extra.num ?? []), ...(b !== a ? [mistake(b, SWAP_NUM)] : [])] }),
      den: num(b, { width: 3, mistakes: [...(extra.den ?? []), ...(a !== b ? [mistake(a, SWAP_DEN)] : [])] }),
      reduce: "remark",
    },
  };
}

/** Fehlerbruch p/q als Hinweise für pfrac (nur die Felder, die sich von der Lösung unterscheiden, werden markiert) */
export function wrongFrac(p: number, q: number, message: string): { num: Mistake[]; den: Mistake[] } {
  return { num: [mistake(p, message)], den: [mistake(q, message)] };
}
/** Fehler „Wahrscheinlichkeit des Ereignisses statt des Gegenereignisses“: ungekürzt und gekürzt */
export function complementWrong(p: number, q: number, message: string): { num: Mistake[]; den: Mistake[] } {
  const [a, b] = reduce(p, q);
  return joinM(wrongFrac(p, q, message), ...(a !== p ? [wrongFrac(a, b, message)] : []));
}
/** mehrere Hinweis-Sammlungen zusammenführen */
export function joinM(...parts: { num?: Mistake[]; den?: Mistake[] }[]): { num: Mistake[]; den: Mistake[] } {
  return { num: parts.flatMap((x) => x.num ?? []), den: parts.flatMap((x) => x.den ?? []) };
}

/** Bruch mit fest vorgegebenem Nenner (z. B. Summanden p/8) */
export const fixedDen = (n: number, d: number, mistakes?: Mistake[]): FracInline => F(num(n, { width: 3, mistakes }), d);

/** Bruch als Text für Lösungswege: „3/8“ */
export const fs = (n: number, d: number) => `${n}/${d}`;
/** gekürzter Bruch als Text */
export const fr = (n: number, d: number) => { const [a, b] = reduce(n, d); return fs(a, b); };
/** „6/36 = 1/6“ (nur wenn kürzbar) */
export const frChain = (n: number, d: number) => { const [a, b] = reduce(n, d); return a === n ? fs(n, d) : `${fs(n, d)} = ${fs(a, b)}`; };

/** Unicode-Brüche für Auswahltexte (dort gibt es keine Bruchdarstellung) */
const VULGAR: Record<string, string> = {
  "1/2": "½", "1/3": "⅓", "2/3": "⅔", "1/4": "¼", "3/4": "¾", "1/5": "⅕", "2/5": "⅖", "3/5": "⅗", "4/5": "⅘",
  "1/6": "⅙", "5/6": "⅚", "1/8": "⅛", "3/8": "⅜", "5/8": "⅝", "7/8": "⅞", "1/7": "⅐", "1/9": "⅑", "1/10": "⅒",
};
/** gekürzter Bruch als Zeichen, falls vorhanden (sonst „a von b“ ist Sache des Aufrufers) */
export function vulgar(n: number, d: number): string | null {
  const [a, b] = reduce(n, d);
  return VULGAR[`${a}/${b}`] ?? null;
}

/** Dezimalzahl als Text (Komma) */
export const dec = (x: number) => fmt(r6(x));
/** Prozent als Text */
export const pct = (x: number) => fmt(r6(x)) + " %";

/** Prozentwert von n/d, falls endlich mit höchstens 2 Nachkommastellen, sonst null */
export function percentOf(n: number, d: number): number | null {
  const v = (n * 10000) / d;
  if (Math.abs(v - Math.round(v)) > 1e-9) return null;
  return Math.round(v) / 100;
}

// ---------------------------------------------------------------------------
// Farben (Glücksrad)

export const WHEEL_COLORS: PartColor[] = ["green", "coral", "blue", "yellow", "purple"];
/** Name als Nomen („auf Grün“) */
export const COLOR_NOUN: Record<PartColor, string> = { green: "Grün", coral: "Orange", blue: "Blau", yellow: "Gelb", purple: "Lila", gray: "Grau", white: "Weiß", black: "Schwarz", cat1: "Orange", cat2: "Hellblau", cat3: "Blau", cat4: "Gelb", cat5: "Rosa", cat6: "Grau" };

export type Sector = { color: PartColor; label?: string; weight?: number };
export const wheel = (sectors: Sector[]): Content => ({ t: "wheel", pointer: true, sectors });

/**
 * Felder so anordnen, dass gleiche Farben möglichst nicht nebeneinander liegen (wirkt wie ein echtes Glücksrad).
 */
export function spread<T>(rng: Rng, items: T[], key: (x: T) => string): T[] {
  let best = shuffle(rng, items);
  let bestScore = Infinity;
  for (let i = 0; i < 60; i++) {
    const cand = shuffle(rng, items);
    let score = 0;
    for (let j = 0; j < cand.length; j++) if (key(cand[j]) === key(cand[(j + 1) % cand.length])) score++;
    if (score < bestScore) { best = cand; bestScore = score; }
    if (score === 0) break;
  }
  return best;
}

// ---------------------------------------------------------------------------
// Simulation

/** Anzahl der Treffer bei n Versuchen mit Trefferwahrscheinlichkeit p */
export function binom(rng: Rng, n: number, p: number): number {
  let k = 0;
  for (let i = 0; i < n; i++) if (rng() < p) k++;
  return k;
}

/** n Ziehungen mit Wahrscheinlichkeiten probs (Summe 1) → Anzahlen je Ergebnis */
export function multinom(rng: Rng, n: number, probs: number[]): number[] {
  const counts = probs.map(() => 0);
  for (let i = 0; i < n; i++) {
    let u = rng();
    let j = 0;
    while (j < probs.length - 1 && u >= probs[j]) { u -= probs[j]; j++; }
    counts[j]++;
  }
  return counts;
}

/** kaufmännisch gerundet a/b auf ganze Zahl (a, b ≥ 0) */
export const roundDiv = (a: number, b: number) => Math.floor((2 * a + b) / (2 * b));

// ---------------------------------------------------------------------------
// Texte

export const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Paul", "Mila", "Ben", "Ida", "Noah", "Lina", "Emil", "Frieda", "Jonte", "Nele", "Luca", "Maja", "Tom", "Aylin", "Can", "Sophie", "Leon"];
export const twoNames = (rng: Rng): [string, string] => { const [a, b] = sample(rng, NAMES, 2); return [a, b]; };

/** Auswahl ja/nein */
export const yesNo = (yes: boolean) => sel(["ja", "nein"], yes ? 0 : 1);

export const joinAnd = (items: string[]) => (items.length <= 1 ? items.join("") : items.slice(0, -1).join(", ") + " und " + items[items.length - 1]);
export const joinOr = (items: string[]) => (items.length <= 1 ? items.join("") : items.slice(0, -1).join(", ") + " oder " + items[items.length - 1]);

export const isPrime = (n: number) => n > 1 && Array.from({ length: n - 2 }, (_, i) => i + 2).every((t) => n % t !== 0);
export const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/** Text-Inline-Liste aus Stücken */
export const P = (...parts: Inline[]): Content => ({ t: "text", parts });
