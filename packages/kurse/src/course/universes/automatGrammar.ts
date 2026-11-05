/**
 * Grammars in the Automatenwerkstatt: parsing of the rule text, a recognizer
 * (Earley, works for every context-free grammar including ε-rules and left
 * recursion), a search for derivations and the check of derivation steps.
 * Pure functions on plain data; the world, the editor and the tests share them.
 *
 * Conventions: a nonterminal is one capital letter, a terminal is a symbol of the
 * task's alphabet, the empty word is written ε. Rules read `A -> x | y | ε`.
 * Every function has a hard budget, so even strange input ends quickly.
 */
export interface Rule {
  lhs: string;
  rhs: string;
}

export interface Grammar {
  start: string;
  rules: Rule[];
}

export const MAX_GRAMMAR_CHARS = 2000;
export const MAX_RULES = 40;
export const MAX_RHS = 12;
/** Longest derivation (steps) and longest sentential form accepted from learners. */
export const MAX_STEPS = 40;
export const MAX_FORM = 60;

export const isNonterminal = (symbol: string): boolean =>
  /^[A-Z]$/.test(symbol);

const EPSILON_WORDS = new Set(["ε", "eps", "epsilon", "λ", "lambda"]);
const quoted = (text: string) => `„${text}“`;
/** The empty word is written ε in rules and derivations. */
export const show = (form: string): string => (form === "" ? "ε" : form);
const list = (items: string[]) => items.map(quoted).join(", ");

/** Rules as a readable block: `S → aSb | ε`, one line per nonterminal. */
export function formatRules(rules: Rule[]): string {
  const order: string[] = [];
  const byLhs = new Map<string, string[]>();
  for (const { lhs, rhs } of rules) {
    if (!byLhs.has(lhs)) {
      byLhs.set(lhs, []);
      order.push(lhs);
    }
    byLhs.get(lhs)!.push(show(rhs));
  }
  return order
    .map((lhs) => `${lhs} → ${byLhs.get(lhs)!.join(" | ")}`)
    .join("\n");
}

export interface ParsedGrammar {
  grammar?: Grammar;
  /** Friendly messages, most important first; empty when the text is a usable grammar. */
  errors: string[];
}

export interface ParseOptions {
  alphabet: string[];
  start?: string;
  /** Right-linear (regular) grammar required. */
  regular?: boolean;
  /** At most this many rules (a rule with `|` counts once per alternative). */
  maxRules?: number;
}

/** Parses `S -> aSb | ε` (also `→`), one nonterminal per line or separated by `;`. */
export function parseGrammar(
  text: unknown,
  options: ParseOptions,
): ParsedGrammar {
  const errors: string[] = [];
  const start = options.start ?? "S";
  if (typeof text !== "string" || !text.trim())
    return {
      errors: [
        `Schreibe zuerst Regeln, zum Beispiel ${start} -> a${start}b | ε. Jede Regel hat links ein Nichtterminal (ein Großbuchstabe), dann einen Pfeil und rechts die Ersetzung.`,
      ],
    };
  if (text.length > MAX_GRAMMAR_CHARS)
    return {
      errors: [
        `Die Grammatik ist zu lang (höchstens ${MAX_GRAMMAR_CHARS} Zeichen).`,
      ],
    };
  const alphabet = new Set(options.alphabet);
  const rules: Rule[] = [];
  const lines = text
    .split(/[\n;]+/)
    .map((line) => line.trim())
    .filter(Boolean);
  for (const line of lines) {
    const arrow = line.match(/->|→|=>|⇒/);
    if (!arrow || arrow.index === undefined) {
      errors.push(
        `In der Zeile ${quoted(line)} fehlt der Pfeil. Schreibe zum Beispiel ${start} -> ab.`,
      );
      continue;
    }
    const lhs = line.slice(0, arrow.index).replace(/\s+/g, "");
    const right = line.slice(arrow.index + arrow[0].length);
    if (!isNonterminal(lhs)) {
      errors.push(
        lhs === ""
          ? `In der Zeile ${quoted(line)} fehlt links vom Pfeil das Nichtterminal.`
          : `Links vom Pfeil steht ${quoted(lhs)}. Dort steht genau ein Nichtterminal, also ein Großbuchstabe wie ${start}.`,
      );
      continue;
    }
    const alternatives = right
      .split("|")
      .map((part) => part.replace(/\s+/g, ""));
    for (const alternative of alternatives) {
      if (alternative === "") {
        errors.push(
          `Bei ${lhs} fehlt eine rechte Seite (nach dem Pfeil oder nach „|“). Das leere Wort schreibst du als ε.`,
        );
        continue;
      }
      const rhs = EPSILON_WORDS.has(alternative.toLowerCase())
        ? ""
        : alternative;
      if (rhs.includes("ε")) {
        errors.push(
          `In ${lhs} → ${alternative} steht ε zwischen anderen Zeichen. ε steht nur allein für das leere Wort, sonst lässt du es weg.`,
        );
        continue;
      }
      const bad = [...rhs].find((c) => !isNonterminal(c) && !alphabet.has(c));
      if (bad !== undefined) {
        errors.push(
          `In ${lhs} → ${alternative} kommt ${quoted(bad)} vor. Erlaubt sind die Zeichen des Alphabets (${options.alphabet.join(", ")}) und Nichtterminale (Großbuchstaben).`,
        );
        continue;
      }
      if (rhs.length > MAX_RHS) {
        errors.push(
          `Die Regel ${lhs} → ${alternative} ist zu lang (höchstens ${MAX_RHS} Zeichen rechts).`,
        );
        continue;
      }
      rules.push({ lhs, rhs });
    }
  }
  if (errors.length) return { errors };
  const unique = rules.filter(
    (rule, i) =>
      rules.findIndex((r) => r.lhs === rule.lhs && r.rhs === rule.rhs) === i,
  );
  if (unique.length > MAX_RULES)
    return { errors: [`Zu viele Regeln (höchstens ${MAX_RULES}).`] };
  if (options.maxRules !== undefined && unique.length > options.maxRules)
    return {
      errors: [
        `Deine Grammatik hat ${unique.length} Regeln, erlaubt sind höchstens ${options.maxRules}. Eine Regel mit „|“ zählt für jede Möglichkeit einzeln. Eine allgemeine Regel ersetzt viele Einzelfälle.`,
      ],
    };
  const defined = new Set(unique.map((r) => r.lhs));
  if (!defined.has(start))
    return {
      errors: [
        `Es gibt keine Regel für das Startsymbol ${start}. Jede Ableitung beginnt mit ${start}, also braucht ${start} mindestens eine Regel.`,
      ],
    };
  const missing = [
    ...new Set(
      unique
        .flatMap((r) => [...r.rhs].filter(isNonterminal))
        .filter((n) => !defined.has(n)),
    ),
  ];
  if (missing.length)
    return {
      errors: [
        `${missing.length === 1 ? "Das Nichtterminal" : "Die Nichtterminale"} ${list(missing)} ${missing.length === 1 ? "wird" : "werden"} benutzt, ${missing.length === 1 ? "hat" : "haben"} aber keine Regel. Ohne Regel bleibt ${missing.length === 1 ? "es" : "sie"} für immer stehen, und kein Wort wird fertig.`,
      ],
    };
  if (options.regular)
    for (const { lhs, rhs } of unique) {
      const rightLinear =
        rhs === "" ||
        (rhs.length === 1 && !isNonterminal(rhs)) ||
        (rhs.length === 2 && !isNonterminal(rhs[0]) && isNonterminal(rhs[1]));
      if (!rightLinear)
        return {
          errors: [
            `Die Regel ${lhs} → ${show(rhs)} ist nicht regulär. In einer regulären Grammatik steht rechts nur ε, ein Zeichen (A → a) oder ein Zeichen mit einem Nichtterminal dahinter (A → aB).`,
          ],
        };
    }
  return { grammar: { start, rules: unique }, errors: [] };
}

/* ---------- recognizer (Earley) ---------- */

export class BudgetError extends Error {}

const nullableSet = (rules: Rule[]): Set<string> => {
  const nullable = new Set<string>();
  for (let changed = true; changed;) {
    changed = false;
    for (const { lhs, rhs } of rules)
      if (!nullable.has(lhs) && [...rhs].every((c) => nullable.has(c))) {
        nullable.add(lhs);
        changed = true;
      }
  }
  return nullable;
};

const ITEM_BUDGET = 300000;

/** Does the grammar generate the word? Throws BudgetError when the chart explodes. */
export function generates(grammar: Grammar, word: string): boolean {
  const { rules, start } = grammar;
  const nullable = nullableSet(rules);
  const byLhs = new Map<string, number[]>();
  rules.forEach((r, i) => {
    if (!byLhs.has(r.lhs)) byLhs.set(r.lhs, []);
    byLhs.get(r.lhs)!.push(i);
  });
  // item = rule * 4096 * 4096 + dot * 4096 + origin (word length is small)
  const key = (rule: number, dot: number, origin: number) =>
    (rule * 64 + dot) * 4096 + origin;
  const chart: Map<number, [number, number, number]>[] = Array.from(
    { length: word.length + 1 },
    () => new Map(),
  );
  let budget = ITEM_BUDGET;
  const add = (set: number, rule: number, dot: number, origin: number) => {
    const k = key(rule, dot, origin);
    if (chart[set].has(k)) return;
    if (--budget < 0) throw new BudgetError("budget");
    chart[set].set(k, [rule, dot, origin]);
    queue[set].push([rule, dot, origin]);
  };
  const queue: [number, number, number][][] = chart.map(() => []);
  for (const i of byLhs.get(start) ?? []) add(0, i, 0, 0);
  for (let pos = 0; pos <= word.length; pos++) {
    const todo = queue[pos];
    for (let head = 0; head < todo.length; head++) {
      const [rule, dot, origin] = todo[head];
      const rhs = rules[rule].rhs;
      if (dot < rhs.length) {
        const next = rhs[dot];
        if (isNonterminal(next)) {
          for (const i of byLhs.get(next) ?? []) add(pos, i, 0, pos);
          // Aycock-Horspool: a nullable nonterminal may be skipped at once.
          if (nullable.has(next)) add(pos, rule, dot + 1, origin);
        } else if (pos < word.length && word[pos] === next)
          add(pos + 1, rule, dot + 1, origin);
      } else {
        // completion: advance every item of the origin set waiting for this lhs
        const lhs = rules[rule].lhs;
        for (const [r2, d2, o2] of [...chart[origin].values()]) {
          if (rules[r2].rhs[d2] === lhs) add(pos, r2, d2 + 1, o2);
        }
      }
    }
  }
  for (const [rule, dot, origin] of chart[word.length].values())
    if (
      origin === 0 &&
      rules[rule].lhs === start &&
      dot === rules[rule].rhs.length
    )
      return true;
  return false;
}

/** Like `generates`, but a blown budget counts as "no" (such grammars are not tested further). */
export const safeGenerates = (grammar: Grammar, word: string): boolean => {
  try {
    return generates(grammar, word);
  } catch (error) {
    if (error instanceof BudgetError) return false;
    throw error;
  }
};

/* ---------- derivations ---------- */

/** All sentential forms one rule application away from `form` (leftmost only if asked). */
export function successors(
  grammar: Grammar,
  form: string,
  leftmost = false,
): string[] {
  const out = new Set<string>();
  for (let i = 0; i < form.length; i++) {
    if (!isNonterminal(form[i])) continue;
    for (const { lhs, rhs } of grammar.rules)
      if (lhs === form[i]) out.add(form.slice(0, i) + rhs + form.slice(i + 1));
    if (leftmost) break;
  }
  return [...out];
}

/** A leftmost derivation S ⇒ … ⇒ word as a list of forms, or undefined (bounded search). */
export function findDerivation(
  grammar: Grammar,
  word: string,
): string[] | undefined {
  // Shortest word each nonterminal can produce (lower bound for pruning).
  const shortest = new Map<string, number>();
  for (let changed = true; changed;) {
    changed = false;
    for (const { lhs, rhs } of grammar.rules) {
      let total = 0;
      for (const c of rhs)
        total += isNonterminal(c) ? (shortest.get(c) ?? Infinity) : 1;
      if (total < (shortest.get(lhs) ?? Infinity)) {
        shortest.set(lhs, total);
        changed = true;
      }
    }
  }
  const lower = (form: string) => {
    let total = 0;
    for (const c of form)
      total += isNonterminal(c) ? (shortest.get(c) ?? Infinity) : 1;
    return total;
  };
  const limit = word.length + 8;
  const seen = new Set<string>([grammar.start]);
  const parent = new Map<string, string>();
  const queue = [grammar.start];
  let budget = 60000;
  for (let head = 0; head < queue.length; head++) {
    const form = queue[head];
    if (form === word) {
      const path = [form];
      while (parent.has(path[0])) path.unshift(parent.get(path[0])!);
      return path;
    }
    for (const next of successors(grammar, form, true)) {
      if (seen.has(next) || next.length > limit) continue;
      const firstNon = [...next].findIndex(isNonterminal);
      const prefix = firstNon < 0 ? next : next.slice(0, firstNon);
      if (!word.startsWith(prefix) || lower(next) > word.length) continue;
      if (--budget < 0) return undefined;
      seen.add(next);
      parent.set(next, form);
      queue.push(next);
    }
  }
  return undefined;
}

/** Words of the grammar up to a length, shortest first (for tests and hints); bounded. */
export function wordsOf(
  grammar: Grammar,
  maxLength: number,
  limit = 200,
): string[] {
  const out = new Set<string>();
  const seen = new Set<string>([grammar.start]);
  const queue = [grammar.start];
  let budget = 40000;
  for (let head = 0; head < queue.length && out.size < limit; head++) {
    const form = queue[head];
    if (![...form].some(isNonterminal)) {
      out.add(form);
      continue;
    }
    for (const next of successors(grammar, form, true)) {
      const terminals = [...next].filter((c) => !isNonterminal(c)).length;
      if (
        seen.has(next) ||
        terminals > maxLength ||
        next.length > maxLength + 6
      )
        continue;
      if (--budget < 0)
        return [...out].sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
      seen.add(next);
      queue.push(next);
    }
  }
  return [...out].sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
}

export interface DerivationCheck {
  ok: boolean;
  /** The forms as entered (ε removed), also when the check failed later. */
  forms: string[];
  message?: string;
}

/** Splits a typed derivation `S => aSb => ab` (or one form per line) into forms. */
export function splitDerivation(text: string): string[] {
  return text
    .split(/=>|⇒|\n/)
    .map((part) => part.replace(/\s+/g, ""))
    .filter((part) => part !== "")
    .map((part) => part.replace(/ε/g, ""));
}

/** Checks a derivation of `word`: first form is the start symbol, each step applies one rule. */
export function checkDerivation(
  grammar: Grammar,
  text: unknown,
  word: string,
  options: { leftmost?: boolean } = {},
): DerivationCheck {
  if (typeof text !== "string" || !text.trim())
    return {
      ok: false,
      forms: [],
      message: `Leite ${quoted(show(word))} ab. Beginne mit ${grammar.start} und trenne die Schritte mit ⇒ (oder =>).`,
    };
  if (text.length > 1000)
    return { ok: false, forms: [], message: "Die Ableitung ist zu lang." };
  const forms = splitDerivation(text);
  const target = show(word);
  if (!forms.length)
    return {
      ok: false,
      forms,
      message: `Leite ${quoted(target)} ab. Beginne mit ${grammar.start}.`,
    };
  if (forms.length > MAX_STEPS + 1)
    return {
      ok: false,
      forms,
      message: `Die Ableitung hat mehr als ${MAX_STEPS} Schritte. Für ${quoted(target)} geht es kürzer.`,
    };
  if (forms.some((f) => f.length > MAX_FORM))
    return { ok: false, forms, message: "Eine Satzform ist zu lang." };
  if (forms[0] !== grammar.start)
    return {
      ok: false,
      forms,
      message: `Eine Ableitung beginnt immer mit dem Startsymbol ${grammar.start}, bei dir steht ${quoted(show(forms[0]))} am Anfang.`,
    };
  for (let i = 1; i < forms.length; i++) {
    const before = forms[i - 1];
    const after = forms[i];
    const one = successors(grammar, before, options.leftmost === true);
    if (one.includes(after)) continue;
    const anywhere = successors(grammar, before);
    let why: string;
    if (![...before].some(isNonterminal))
      why = `${quoted(show(before))} enthält kein Nichtterminal mehr, hier ist die Ableitung fertig.`;
    else if (options.leftmost && anywhere.includes(after))
      why = `Das wäre ein erlaubter Schritt, aber hier ist eine Linksableitung gefragt: Ersetze das linkste Nichtterminal.`;
    else if (anywhere.some((mid) => successors(grammar, mid).includes(after)))
      why = `Hier sind zwei Schritte zu einem geworden. Ersetze in jedem Schritt genau ein Nichtterminal.`;
    else
      why = `Aus ${quoted(show(before))} entsteht ${quoted(show(after))} nicht, indem ein Nichtterminal durch die rechte Seite einer seiner Regeln ersetzt wird. Prüfe die Regeln und die übrigen Zeichen.`;
    return {
      ok: false,
      forms,
      message: `Schritt ${i} (${show(before)} ⇒ ${show(after)}): ${why}`,
    };
  }
  const last = forms[forms.length - 1];
  if ([...last].some(isNonterminal))
    return {
      ok: false,
      forms,
      message: `Die Ableitung endet bei ${quoted(show(last))}, dort steht noch ein Nichtterminal. Ein Wort besteht nur aus Zeichen des Alphabets. Mach weiter, bis keine Großbuchstaben mehr übrig sind.`,
    };
  if (last !== word)
    return {
      ok: false,
      forms,
      message: `Die Ableitung endet bei ${quoted(show(last))}, gesucht ist aber ${quoted(target)}.`,
    };
  return { ok: true, forms };
}
