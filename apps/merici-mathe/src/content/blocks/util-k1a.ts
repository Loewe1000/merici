// Gemeinsame Helfer für die Blöcke 1.1–1.4 (Daten, große Zahlen, Runden, Zahlenstrahl).
import { formatNumber } from "../check";
import type { Content, Inline, Mistake, NumberGap, Rng, SelectGap, Step } from "../types";

export const fmt = formatNumber;

// ---------------------------------------------------------------------------
// Zufall

export const randInt = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
export const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];

export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const sample = <T,>(rng: Rng, items: readonly T[], count: number): T[] => shuffle(rng, items).slice(0, count);

/** Zerlegt total in `parts` Summanden zwischen min und max (optional mit eindeutigem Maximum/lauter verschiedenen Werten). */
export function composition(rng: Rng, total: number, parts: number, min: number, max: number, distinct = false): number[] {
  for (let attempt = 0; attempt < 3000; attempt++) {
    const values: number[] = [];
    let sum = 0;
    for (let i = 0; i < parts - 1; i++) {
      const value = randInt(rng, min, max);
      values.push(value);
      sum += value;
    }
    const last = total - sum;
    if (last < min || last > max) continue;
    values.push(last);
    if (distinct && new Set(values).size !== values.length) continue;
    return values;
  }
  const base = Math.floor(total / parts);
  const values = Array.from({ length: parts }, () => base);
  values[0] += total - base * parts;
  return values;
}

export const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

// ---------------------------------------------------------------------------
// Bausteine

/** Zahlenlücke; Fehlerhinweise für die richtige Antwort oder doppelte Werte werden entfernt. */
export function num(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const gap: NumberGap = { gap: "number", answer, ...extra };
  if (extra.mistakes) {
    const seen = new Set<number>();
    gap.mistakes = extra.mistakes.filter((item) => {
      if (Math.abs(item.value - answer) < 1e-9 || seen.has(item.value) || !Number.isFinite(item.value) || item.value < 0) return false;
      seen.add(item.value);
      return true;
    });
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  return gap;
}

export const mistake = (value: number, message: string): Mistake => ({ value, message });

export const sel = (options: string[], answer: number): SelectGap => ({ gap: "select", options, answer });

export const text = (...parts: Inline[]): Content => ({ t: "text", parts });

export function step(instruction: string, content: Content[], hint: string, explanation: string): Step {
  return { instruction, content, hint, explanation };
}

/** Einfachauswahl mit gemischten Optionen (Duplikate und die richtige Antwort werden aus den Ablenkern entfernt). */
export function choice(rng: Rng, correct: string, distractors: string[], count = 4): Content {
  const unique: string[] = [];
  for (const option of distractors) if (option !== correct && !unique.includes(option)) unique.push(option);
  const options = shuffle(rng, [correct, ...unique.slice(0, count - 1)]);
  return { t: "choice", options, answer: [options.indexOf(correct)] };
}

/** Mehrfachauswahl: options gemischt, answer = Indizes der richtigen. */
export function multiChoice(rng: Rng, correct: string[], wrong: string[]): Content {
  const options = shuffle(rng, [...correct, ...wrong.filter((item) => !correct.includes(item))]);
  return { t: "choice", options, answer: correct.map((item) => options.indexOf(item)), multiple: true };
}

/** Sortieren: Werte müssen verschieden sein; die Kärtchen liegen nie schon richtig. */
export function sortContent(rng: Rng, items: { text: string; key: number }[], ascending: boolean): Content {
  const inOrder = (list: { key: number }[]) => list.every((item, i) => i === 0 || (ascending ? list[i - 1].key < item.key : list[i - 1].key > item.key));
  let shuffled = shuffle(rng, items);
  for (let i = 0; i < 20 && inOrder(shuffled); i++) shuffled = shuffle(rng, items);
  if (inOrder(shuffled)) shuffled = [...shuffled].reverse();
  const answer = shuffled
    .map((item, index) => ({ key: item.key, index }))
    .sort((a, b) => (ascending ? a.key - b.key : b.key - a.key))
    .map((item) => item.index);
  return { t: "sort", items: shuffled.map((item) => item.text), answer, direction: ascending ? "die kleinste zuerst" : "die größte zuerst" };
}

export const LETTERS = ["A", "B", "C", "D", "E", "F"];
export const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Ella", "Noah"];

// ---------------------------------------------------------------------------
// Stellenwerte und Zahlwörter

/** Spaltenköpfe der Stellenwerttafel, von rechts (Einer) nach links. */
export const PLACE_SHORT = ["E", "Z", "H", "T", "ZT", "HT", "Mio", "ZMio", "HMio", "Mrd", "ZMrd", "HMrd"];
export const PLACE_NAME = [
  "Einer", "Zehner", "Hunderter", "Tausender", "Zehntausender", "Hunderttausender",
  "Millionen", "Zehnmillionen", "Hundertmillionen", "Milliarden", "Zehnmilliarden", "Hundertmilliarden",
];

/** „Hunderter“ → „Hundertern“, „Millionen“ bleibt */
export const dative = (name: string) => (name.endsWith("n") ? name : name + "n");
export const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

/** Ziffer an der Stelle 10^exp */
export const digitAt = (n: number, exp: number) => Math.floor(n / 10 ** exp) % 10;
export const roundTo = (n: number, unit: number) => Math.round(n / unit) * unit;

const ONES = [
  "", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf",
  "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn",
];
const TENS = ["", "", "zwanzig", "dreißig", "vierzig", "fünfzig", "sechzig", "siebzig", "achtzig", "neunzig"];

function below100(n: number, compound: boolean): string {
  if (n === 0) return "";
  if (n === 1) return compound ? "ein" : "eins";
  if (n < 20) return ONES[n];
  const o = n % 10;
  return (o ? (o === 1 ? "ein" : ONES[o]) + "und" : "") + TENS[Math.floor(n / 10)];
}

function below1000(n: number, compound: boolean): string {
  const h = Math.floor(n / 100);
  return (h ? (h === 1 ? "ein" : ONES[h]) + "hundert" : "") + below100(n % 100, compound);
}

/** Zahlwort, z. B. 2 340 500 → „zwei Millionen dreihundertvierzigtausendfünfhundert“ (n ≥ 1) */
export function numberWord(n: number): string {
  const mrd = Math.floor(n / 1e9);
  const mio = Math.floor(n / 1e6) % 1000;
  const th = Math.floor(n / 1000) % 1000;
  const rest = n % 1000;
  const words: string[] = [];
  if (mrd) words.push(mrd === 1 ? "eine Milliarde" : below1000(mrd, false) + " Milliarden");
  if (mio) words.push(mio === 1 ? "eine Million" : below1000(mio, false) + " Millionen");
  const low = (th ? below1000(th, true) + "tausend" : "") + below1000(rest, false);
  if (low) words.push(low);
  return words.join(" ");
}

/** Vermeidet Sonderfälle wie „einhunderteine Millionen“. */
export function wordSafe(n: number): boolean {
  const mrd = Math.floor(n / 1e9);
  const mio = Math.floor(n / 1e6) % 1000;
  return n > 0 && !(mrd > 1 && mrd % 100 === 1) && !(mio > 1 && mio % 100 === 1);
}

/** Zahl mit genau `digits` Stellen; Nullen kommen mit Wahrscheinlichkeit zeroProb vor. */
export function makeNumber(rng: Rng, digits: number, zeroProb: number): number {
  for (let attempt = 0; attempt < 100; attempt++) {
    let s = String(randInt(rng, 1, 9));
    for (let i = 1; i < digits; i++) s += rng() < zeroProb ? "0" : String(randInt(rng, 1, 9));
    const n = Number(s);
    if (wordSafe(n)) return n;
  }
  return 2 * 10 ** (digits - 1);
}

/** Dreiergruppen von rechts: 3 040 005 → [3, 40, 5] */
export function groupsOf(n: number): number[] {
  const groups: number[] = [];
  for (let rest = n; rest > 0; rest = Math.floor(rest / 1000)) groups.unshift(rest % 1000);
  return groups;
}

/** Typische Fehlzahlen: Null vergessen, Null zu viel, Dreiergruppen ohne Nullen aneinandergehängt, Ziffern vertauscht. */
export function wrongNumbers(rng: Rng, n: number): { value: number; kind: "zero-missing" | "zero-extra" | "glued" | "swapped" | "place" }[] {
  const s = String(n);
  const result: { value: number; kind: "zero-missing" | "zero-extra" | "glued" | "swapped" | "place" }[] = [];
  const zeros = [...s].map((c, i) => (c === "0" ? i : -1)).filter((i) => i >= 0);
  if (zeros.length) {
    const i = pick(rng, zeros);
    result.push({ value: Number(s.slice(0, i) + s.slice(i + 1)), kind: "zero-missing" });
  }
  const ins = randInt(rng, 1, s.length - 1);
  result.push({ value: Number(s.slice(0, ins) + "0" + s.slice(ins)), kind: "zero-extra" });
  const groups = groupsOf(n);
  if (groups.length > 1) {
    const glued = Number(groups.map((g, i) => (i === groups.length - 1 ? String(g).padStart(3, "0") : String(g))).join(""));
    result.push({ value: glued, kind: "glued" });
  }
  if (s.length > 2) {
    const j = randInt(rng, 1, s.length - 2);
    if (s[j] !== s[j + 1]) result.push({ value: Number(s.slice(0, j) + s[j + 1] + s[j] + s.slice(j + 2)), kind: "swapped" });
  }
  result.push({ value: n + 10 ** randInt(rng, 1, Math.max(1, s.length - 2)), kind: "place" });
  return shuffle(rng, result.filter((item) => item.value > 0 && item.value !== n && wordSafe(item.value)));
}

export const WRONG_NUMBER_MESSAGE: Record<string, string> = {
  "zero-missing": "Da fehlt eine Null. Jede Dreiergruppe hat genau drei Ziffern – leere Stellen füllst du mit 0.",
  "zero-extra": "Da ist eine Null zu viel. Zähle die Stellen in jeder Dreiergruppe nach.",
  glued: "Jede Dreiergruppe braucht drei Ziffern – hast du Nullen am Anfang einer Gruppe vergessen?",
  swapped: "Zwei Ziffern sind vertauscht.",
  place: "Eine Ziffer stimmt nicht. Vergleiche Stelle für Stelle.",
};

// ---------------------------------------------------------------------------
// Sachkontexte für große Zahlen (Größenordnung passend)

export const NUMBER_CONTEXTS: { text: (n: string) => string; min: number; max: number }[] = [
  { text: (n) => `Ein Dorf hat ${n} Einwohner.`, min: 1000, max: 9999 },
  { text: (n) => `Ein Fußballstadion hat ${n} Plätze.`, min: 1000, max: 81_000 },
  { text: (n) => `Zum Stadtfest kamen ${n} Besucher.`, min: 1000, max: 500_000 },
  { text: (n) => `Ein dickes Buch hat ${n} Buchstaben.`, min: 10_000, max: 999_999 },
  { text: (n) => `Eine Stadt in Niedersachsen hat ${n} Einwohner.`, min: 10_000, max: 600_000 },
  { text: (n) => `Ein altes Auto ist schon ${n} Kilometer gefahren.`, min: 1000, max: 400_000 },
  { text: (n) => `Im Stadtwald stehen ${n} Bäume.`, min: 1000, max: 5_000_000 },
  { text: (n) => `Die Stadtbibliothek hat ${n} Bücher.`, min: 1000, max: 5_000_000 },
  { text: (n) => `Der Lotto-Jackpot beträgt ${n} Euro.`, min: 1_000_000, max: 100_000_000 },
  { text: (n) => `Ein Freizeitpark hatte in einem Jahr ${n} Besucher.`, min: 100_000, max: 6_000_000 },
  { text: (n) => `In einem Land leben ${n} Menschen.`, min: 1_000_000, max: 150_000_000 },
  { text: (n) => `Ein Flughafen hatte in einem Jahr ${n} Fluggäste.`, min: 1_000_000, max: 80_000_000 },
  { text: (n) => `Von einem Computerspiel wurden ${n} Stück verkauft.`, min: 10_000, max: 50_000_000 },
  { text: (n) => `Eine Firma hat ${n} Euro Umsatz gemacht.`, min: 1_000_000, max: 9_999_999_999 },
  { text: (n) => `Ein Streamingdienst hat ${n} Nutzer.`, min: 1_000_000, max: 500_000_000 },
  { text: (n) => `Eine Lern-App hat ${n} Downloads.`, min: 1000, max: 900_000_000 },
  { text: (n) => `Ein Musikvideo hat ${n} Aufrufe.`, min: 1000, max: 900_000_000 },
  { text: (n) => `Ein Stausee fasst ${n} Liter Wasser.`, min: 1_000_000, max: 9_999_999_999 },
  { text: (n) => `Ein Rechenzentrum speichert ${n} Fotos.`, min: 1_000_000, max: 9_999_999_999 },
  { text: (n) => `Ein Bundesland gibt in einem Jahr ${n} Euro für Schulen aus.`, min: 100_000_000, max: 9_999_999_999 },
  { text: (n) => `In einem großen Wald leben ${n} Ameisen.`, min: 1_000_000, max: 9_999_999_999 },
  { text: (n) => `Von einer Zeitschrift wurden insgesamt ${n} Hefte gedruckt.`, min: 100_000, max: 9_999_999 },
];

export function fitting<T extends { min: number; max: number }>(list: readonly T[], n: number): T[] {
  return list.filter((item) => n >= item.min && n <= item.max);
}

/** Kontext zu n (oder null) + Name für den Varianz-Test */
export function numberContext(rng: Rng, n: number): { ctx: (typeof NUMBER_CONTEXTS)[number] | null; context?: string } {
  const options = fitting(NUMBER_CONTEXTS, n);
  if (!options.length) return { ctx: null };
  const ctx = pick(rng, options);
  return { ctx, context: "zahl: " + NUMBER_CONTEXTS.indexOf(ctx) };
}
