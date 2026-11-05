// Helfer für Klasse 9, Kapitel 1 „Quadratwurzeln“ (wurzel-*, qgl-rein-*).
// Zahlen werden ohne Rundungsartefakte gehalten (cl), deutsch angezeigt (fd) bzw. als TeX (tn).
// Formeln mit Lücken baut MB (Formel-Baukasten): Lücken der Reihe nach, Wurzel-/Bruch-Gruppen mit den richtigen Indizes.

import { formatNumber } from "../check";
import { texNum } from "@schule/luecken/src/content/math";
import type { BlockDef, Content, Level, MathContent, MathGroup, MathSlot, NumberGap, Rng, SelectGap, Step, WorkedLine } from "../types";
import { type Draft, pick, randInt, shuffle } from "./util-f7-k7";

export const ALL: Level[] = [1, 2, 3];

/** Zahl ohne Rundungsartefakte (−0 → 0) */
export const cl = (x: number, d = 9) => Number(x.toFixed(d)) + 0;
/** deutsch mit Komma */
export const fd = (x: number) => formatNumber(cl(x));
/** TeX-Zahl */
export const tn = (x: number) => texNum(cl(x));
/** TeX-Zahl mit Klammer, falls negativ */
export const tp = (x: number) => (x < 0 ? `(${tn(x)})` : tn(x));
/** auf d Nachkommastellen gerundet */
export const rd = (x: number, d: number) => cl(Math.round(x * 10 ** d) / 10 ** d);
export const isSquare = (n: number) => Number.isInteger(n) && n >= 0 && Math.round(Math.sqrt(n)) ** 2 === n;

/** größter Faktor k mit k² | n → [k, n / k²] (teilweise Wurzel ziehen) */
export function splitRoot(n: number): [number, number] {
  let best = 1;
  for (let k = 2; k * k <= n; k++) if (n % (k * k) === 0) best = k;
  return [best, n / (best * best)];
}
export const squarefree = (n: number) => n > 1 && splitRoot(n)[0] === 1;
export const SQF = [2, 3, 5, 6, 7, 10, 11, 13, 14, 15, 17, 19, 21, 22, 23];

/** Zahlenlücke */
export function num(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const gap: NumberGap = { gap: "number", answer: cl(answer), ...extra };
  if (!Number.isInteger(gap.answer) || gap.round !== undefined) gap.decimal = true;
  if (gap.answer < 0) gap.signed = true;
  if (extra.mistakes) {
    const seen = new Set<number>();
    gap.mistakes = extra.mistakes
      .map((mm) => ({ ...mm, value: cl(mm.value) }))
      .filter((mm) => Number.isFinite(mm.value) && Math.abs(mm.value - gap.answer) > 1e-9 && !seen.has(mm.value) && !!seen.add(mm.value))
      .filter((mm) => gap.round === undefined || rd(mm.value, gap.round) !== rd(gap.answer, gap.round));
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  return gap;
}

export const sel = (options: string[], answer: number, messages: Record<number, string> = {}): SelectGap => {
  const mistakes = Object.entries(messages).map(([k, message]) => ({ option: Number(k), message })).filter((mm) => mm.option !== answer);
  return { gap: "select", options, answer, ...(mistakes.length ? { mistakes } : {}) };
};

export const WF = ["wahr", "falsch"];

/** Einfachauswahl mit fester Reihenfolge und Fehlerhinweisen je Option */
export function choiceFixed(options: string[], answer: number, messages: Record<number, string> = {}): Content {
  const mistakes = Object.entries(messages).map(([k, message]) => ({ option: Number(k), message })).filter((mm) => mm.option !== answer);
  return { t: "choice", options, answer: [answer], ...(mistakes.length ? { mistakes } : {}) };
}

/** Einfachauswahl gemischt; messages zu den Ablenkern (gleiche Reihenfolge wie wrong) */
export function choiceMixed(rng: Rng, correct: string, wrong: { text: string; message?: string }[]): Content {
  const all = shuffle(rng, [{ text: correct, message: undefined as string | undefined }, ...wrong]);
  const answer = all.findIndex((o) => o.text === correct);
  const msgs: Record<number, string> = {};
  all.forEach((o, i) => { if (i !== answer && o.message) msgs[i] = o.message; });
  return choiceFixed(all.map((o) => o.text), answer, msgs);
}

export const text = (...parts: (string | NumberGap | SelectGap)[]): Content => ({ t: "text", parts });

export function stepW(instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[]): Step {
  return worked ? { instruction, content, hint, explanation, worked } : { instruction, content, hint, explanation };
}

// ---------------------------------------------------------------------------
// Formel-Baukasten

export class MB {
  tex = "";
  slots: MathSlot[] = [];
  groups: MathGroup[] = [];
  /** TeX anhängen */
  t(s: string | number): this { this.tex += typeof s === "number" ? tn(s) : s; return this; }
  /** Lücke anhängen, Index zurück */
  g(gap: MathSlot): number { this.tex += `\\slot{${this.slots.length}}`; this.slots.push(gap); return this.slots.length - 1; }
  gap(gap: MathSlot): this { this.g(gap); return this; }
  /** a·√b als Gruppe (Wert zählt, Radikand quadratfrei) */
  root(a: number, b: number, extra: Partial<NumberGap> = {}, after = ""): this {
    const c = this.g(num(a, extra));
    this.tex += "\\sqrt{";
    const r = this.g(num(b, extra));
    this.tex += after + "}";
    this.groups.push({ kind: "root", coef: c, rad: r, value: [a, b] });
    return this;
  }
  /** Bruch p/q als Gruppe (Wert zählt, gekürzt) */
  frac(p: number, q: number, extra: Partial<NumberGap> = {}): this {
    this.tex += "\\frac{";
    const n = this.g(num(p, extra));
    this.tex += "}{";
    const d = this.g(num(q, extra));
    this.tex += "}";
    this.groups.push({ kind: "frac", num: n, den: d, value: [p, q], reduce: "remark" });
    return this;
  }
  done(align?: "left"): MathContent {
    const out: MathContent = { t: "math", tex: this.tex };
    if (this.slots.length) out.slots = this.slots;
    if (this.groups.length) out.groups = this.groups;
    if (align) out.align = align;
    return out;
  }
}
export const mb = () => new MB();

/** Formel ohne Lücken */
export const mt = (tex: string): MathContent => ({ t: "math", tex });

// ---------------------------------------------------------------------------
// Gleiche Tasten für alle Zahlenfelder eines Schritts

function walk(node: unknown, visit: (obj: Record<string, unknown>) => void) {
  if (Array.isArray(node)) { for (const item of node) walk(item, visit); return; }
  if (node && typeof node === "object") {
    visit(node as Record<string, unknown>);
    for (const value of Object.values(node)) walk(value, visit);
  }
}

/** Minus- und Komma-Taste: hat ein Feld sie, bekommen alle Felder des Schritts sie (auch das Lösungsmengen-Feld). */
export function unifyKeys(step: Step): Step {
  const fields: Record<string, unknown>[] = [];
  let signed = false, decimal = false;
  walk(step.content, (obj) => {
    if ((obj.gap === "number" && !obj.free && !obj.blank) || obj.t === "solset") {
      fields.push(obj);
      if (obj.signed) signed = true;
      if (obj.decimal || obj.round !== undefined) decimal = true;
    }
    if (obj.t === "math" && Array.isArray(obj.groups) && (obj.groups as MathGroup[]).some((g) => g.kind === "frac")) signed = true;
  });
  for (const f of fields) { if (signed) f.signed = true; if (decimal) f.decimal = true; }
  return step;
}

type Gen = (level: Level, rng: Rng) => Draft;
export const byLevel = (g1: Gen, g2: Gen, g3: Gen): Gen => (level, rng) => (level === 1 ? g1 : level === 2 ? g2 : g3)(level, rng);

/** BlockDef; alle Schritte bekommen einheitliche Tasten */
export function blk(id: string, gen: Gen, levels: Level[] = ALL): BlockDef {
  return { id, levels, generate: (level, rng) => { const d = gen(level, rng); d.steps = d.steps.map(unifyKeys); return d; } };
}

/** n verschiedene Werte aus make() (nach key) */
export function distinctN<T>(n: number, make: () => T, key: (t: T) => string | number = (t) => JSON.stringify(t)): T[] {
  const out: T[] = [];
  const seen = new Set<string | number>();
  for (let i = 0; out.length < n && i < 2000; i++) {
    const v = make();
    const k = key(v);
    if (!seen.has(k)) { seen.add(k); out.push(v); }
  }
  if (out.length < n) throw new Error("distinctN: zu wenige verschiedene Werte");
  return out;
}

export { pick, randInt, shuffle };
