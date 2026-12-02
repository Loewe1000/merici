// Helfer für Kapitel 6 Teilbarkeit: Teiler, Primzahlen, ggT/kgV, Lückenreihen und Zahlenrätsel.
import type { Content, Inline, Mistake, Rng, SelectGap, Task } from "../types";
import { choice, fmt, mistake, multiChoice, num, pick, randInt, sample, sel, shuffle, step, text } from "./util-k1a";

export { choice, fmt, mistake, multiChoice, num, pick, randInt, sample, sel, shuffle, step, text };

export type Draft = Omit<Task, "blockId" | "level" | "key">;

// ---------------------------------------------------------------------------
// Zahlentheorie

export function divisors(n: number): number[] {
  const small: number[] = [];
  const large: number[] = [];
  for (let i = 1; i * i <= n; i++) {
    if (n % i !== 0) continue;
    small.push(i);
    if (i * i !== n) large.unshift(n / i);
  }
  return [...small, ...large];
}

export function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
}

export const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
export const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b;
export const gcdAll = (values: readonly number[]) => values.reduce((a, b) => gcd(a, b));
export const lcmAll = (values: readonly number[]) => values.reduce((a, b) => lcm(a, b));

/** Primfaktoren aufsteigend, z. B. 60 → [2, 2, 3, 5] */
export function primeFactors(n: number): number[] {
  const out: number[] = [];
  let rest = n;
  for (let p = 2; p * p <= rest; p++) {
    while (rest % p === 0) {
      out.push(p);
      rest /= p;
    }
  }
  if (rest > 1) out.push(rest);
  return out;
}

export const digitSum = (n: number) => String(n).split("").reduce((s, d) => s + Number(d), 0);
export const product = (values: readonly number[]) => values.reduce((a, b) => a * b, 1);
export const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
export const primesBetween = (from: number, to: number) => range(from, to).filter(isPrime);

/** „2 · 2 · 3“ */
export const times = (values: readonly number[]) => values.map(fmt).join(" · ");

/** Potenzschreibweise als Text: [2,2,2,3,5] → „2³ · 3 · 5“ */
export function powText(factors: readonly number[]): string {
  const sup = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  const counts = new Map<number, number>();
  for (const p of factors) counts.set(p, (counts.get(p) ?? 0) + 1);
  return [...counts].map(([p, e]) => (e > 1 ? p + String(e).split("").map((d) => sup[Number(d)]).join("") : String(p))).join(" · ");
}

/** Zufällige Zahl aus Primfaktoren (Anzahl Faktoren minCount…maxCount) im Bereich lo…hi. */
export function composite(rng: Rng, primes: readonly number[], minCount: number, maxCount: number, lo: number, hi: number, accept: (n: number) => boolean = () => true): number {
  for (let attempt = 0; attempt < 500; attempt++) {
    const count = randInt(rng, minCount, maxCount);
    const factors = Array.from({ length: count }, () => pick(rng, primes));
    const n = product(factors);
    if (n >= lo && n <= hi && accept(n)) return n;
  }
  for (let n = lo; n <= hi; n++) {
    const f = primeFactors(n);
    if (f.length >= minCount && f.length <= maxCount && f.every((p) => primes.includes(p)) && accept(n)) return n;
  }
  return lo;
}

// ---------------------------------------------------------------------------
// Bausteine

export const YES_NO = ["ja", "nein"];
export const TRUE_FALSE = ["stimmt", "stimmt nicht"];
export const yesNo = (yes: boolean): SelectGap => sel(YES_NO, yes ? 0 : 1);
export const trueFalse = (ok: boolean): SelectGap => sel(TRUE_FALSE, ok ? 0 : 1);
export const divides = (d: number, n: number): SelectGap => sel(["|", "∤"], n % d === 0 ? 0 : 1);

/** Lücken „der Größe nach“, getrennt durch sep; Werte an anderer Stelle → Hinweis auf die Reihenfolge. */
export function orderedGaps(values: readonly number[], sep = ", ", extra: (value: number, index: number) => Mistake[] = () => []): Inline[] {
  const parts: Inline[] = [];
  values.forEach((value, index) => {
    if (index > 0) parts.push(sep);
    const order = values.filter((other) => other !== value).map((other): Mistake => ({
      value: other,
      message: "Die Reihenfolge stimmt hier noch nicht. Ordne der Größe nach.",
      why: "Die Zahlen sollen der Größe nach stehen, die kleinste zuerst. An dieser Stelle steht eine andere Zahl als erwartet.",
      tag: "Reihenfolge",
      rule: "Beim Aufzählen von Zahlen beginnst du mit der kleinsten und gehst dann aufsteigend weiter.",
      next: "Lege fest, welche deiner Zahlen die kleinste ist, und schreibe sie ganz nach vorn.",
      short: "Hier steht eine Zahl, die erst später kommt.",
    }));
    parts.push(num(value, { mistakes: [...extra(value, index), ...order] }));
  });
  return parts;
}

/** Fehlerhinweise für eine Primfaktor-Lücke: 1, zusammengesetzte Teiler, falsche Reihenfolge. */
export function factorMistakes(n: number, factors: readonly number[]): Mistake[] {
  const rule = "In einer Primfaktorzerlegung stehen nur Primzahlen, also Zahlen mit genau zwei Teilern (1 und sie selbst).";
  const out: Mistake[] = [{
    value: 1, message: "Den Faktor 1 schreibt man in der Primfaktorzerlegung nicht.",
    why: "Die 1 hat nur einen Teiler und ist deshalb keine Primzahl. Sie ändert das Produkt nicht und gehört nicht in die Zerlegung.",
    tag: "1 als Faktor", rule, next: "Suche die kleinste Primzahl, die ohne Rest in die Zahl passt, und teile.", short: "Die 1 ist keine Primzahl.",
  }];
  for (const d of divisors(n)) {
    if (d > 1 && !isPrime(d)) out.push({
      value: d, message: `${fmt(d)} ist keine Primzahl – zerlege weiter.`,
      why: "Diese Zahl hat außer der Eins und sich selbst noch weitere Teiler. Ein Faktor in der Zerlegung darf sich nicht mehr in kleinere Faktoren zerlegen lassen.",
      tag: "nicht weit genug zerlegt", rule, next: "Zerlege diese Zahl weiter in ein Produkt aus zwei kleineren Zahlen, bis nur noch Primzahlen übrig sind.", short: `${fmt(d)} lässt sich noch weiter zerlegen.`,
    });
  }
  for (const p of new Set(factors)) out.push({
    value: p, message: "Diese Primzahl kommt vor – aber an einer anderen Stelle. Sortiere der Größe nach.",
    why: "Die Primfaktoren sollen der Größe nach stehen, die kleinste zuerst. Diese Primzahl gehört an eine andere Stelle.",
    tag: "Reihenfolge", rule: "Die Primfaktorzerlegung schreibt man aufsteigend: die kleinsten Primfaktoren zuerst.", next: "Vergleiche die Primfaktoren untereinander und schreibe die kleinste Primzahl ganz nach vorn.", short: "Diese Primzahl kommt an einer anderen Stelle.",
  });
  return out;
}

/** Lücken für eine sortierte Primfaktorzerlegung: [ ] · [ ] · [ ] */
export function factorGaps(n: number): Inline[] {
  const factors = primeFactors(n);
  const parts: Inline[] = [];
  factors.forEach((p, i) => {
    if (i > 0) parts.push(" · ");
    parts.push(num(p, { mistakes: factorMistakes(n, factors) }));
  });
  return parts;
}

/** Tabelle „gleiche Primfaktoren untereinander“ (wie im Buch beim ggT/kgV). */
export function alignedFactors(numbers: readonly number[]): Content {
  const lists = numbers.map(primeFactors);
  const primes = [...new Set(lists.flat())].sort((a, b) => a - b);
  const columns: number[] = [];
  for (const p of primes) {
    const most = Math.max(...lists.map((list) => list.filter((q) => q === p).length));
    for (let i = 0; i < most; i++) columns.push(p);
  }
  const rows: Inline[][][] = lists.map((list, r) => {
    const used = new Map<number, number>();
    const cells: Inline[][] = columns.map((p) => {
      const k = used.get(p) ?? 0;
      used.set(p, k + 1);
      return [k < list.filter((q) => q === p).length ? String(p) : ""];
    });
    return [[`${fmt(numbers[r])} =`], ...cells];
  });
  return { t: "table", rows, rowHeads: true };
}

/** Auswahl aus Zahlen (Mehrfachauswahl), Zahlen als Text. */
export function numberChoice(rng: Rng, correct: readonly number[], wrong: readonly number[]): Content {
  return multiChoice(rng, correct.map(fmt), wrong.filter((w) => !correct.includes(w)).map(fmt));
}

/** Ablenker (Nicht-Teiler) für eine Teilerauswahl, möglichst plausibel. */
export function nonDivisors(rng: Rng, n: number, count: number, max = n): number[] {
  const divs = new Set(divisors(n));
  const plausible = range(2, Math.min(max, n - 1)).filter((k) => !divs.has(k));
  // bevorzugt kleine Zahlen und Nachbarn echter Teiler
  const near = plausible.filter((k) => divs.has(k - 1) || divs.has(k + 1) || k <= 12);
  const pool = [...sample(rng, near, count), ...sample(rng, plausible, count)];
  return [...new Set(pool)].slice(0, count);
}

// ---------------------------------------------------------------------------
// Zahlenrätsel „Wer bin ich?“

export interface Clue {
  text: string;
  test: (n: number) => boolean;
}

/**
 * Wählt Hinweise, bis im Bereich lo…hi genau die Zielzahl übrig bleibt (höchstens maxClues).
 * `fixed` sind Pflichthinweise (kommen zuerst). Gibt null zurück, wenn es nicht eindeutig klappt.
 */
export function buildRiddle(rng: Rng, target: number, lo: number, hi: number, fixed: Clue[], pool: Clue[], maxClues = 4): Clue[] | null {
  if (!fixed.every((c) => c.test(target))) return null;
  const candidates = range(lo, hi);
  const left = (clues: Clue[]) => candidates.filter((n) => clues.every((c) => c.test(n)));
  const chosen = [...fixed];
  for (const clue of shuffle(rng, pool.filter((c) => c.test(target)))) {
    if (left(chosen).length === 1) break;
    if (chosen.length >= maxClues) break;
    const before = left(chosen).length;
    if (left([...chosen, clue]).length < before) chosen.push(clue);
  }
  if (left(chosen).length !== 1) return null;
  // überflüssige freie Hinweise wieder entfernen
  for (let i = chosen.length - 1; i >= fixed.length; i--) {
    const without = chosen.filter((_, j) => j !== i);
    if (left(without).length === 1) chosen.splice(i, 1);
  }
  return chosen;
}

export const lessThan = (x: number): Clue => ({ text: `Ich bin kleiner als ${fmt(x)}.`, test: (n) => n < x });
export const greaterThan = (x: number): Clue => ({ text: `Ich bin größer als ${fmt(x)}.`, test: (n) => n > x });
export const evenClue: Clue = { text: "Ich bin gerade.", test: (n) => n % 2 === 0 };
export const oddClue: Clue = { text: "Ich bin ungerade.", test: (n) => n % 2 === 1 };
export const digitSumClue = (s: number): Clue => ({ text: `Meine Quersumme ist ${s}.`, test: (n) => digitSum(n) === s });
export const lastDigitClue = (d: number): Clue => ({ text: `Meine Einerziffer ist ${d}.`, test: (n) => n % 10 === d });
export const twoDigitClue: Clue = { text: "Ich bin eine zweistellige Zahl.", test: (n) => n >= 10 && n <= 99 };
