// Helfer für Klasse 10, Kapitel 2 (Potenzen, Zehnerpotenzen, n-te Wurzeln, Wurzelgleichungen).
// Gepflegt vom Generator k10-k2-potenzen.ts.
//
// Grundsätze: gleiche Tasten und gleiche Feldbreite für alle Zahlenfelder eines Schritts (unifyStep), Formel-Gruppen
// werden über die Lücken-Objekte angegeben und erst am fertigen MathContent in Indizes übersetzt (grp).

import { formatNumber } from "../check";
import { formulaParts } from "@schule/luecken/src/content/formula";
import { texNum as texNum0 } from "@schule/luecken/src/content/math";
import type { Content, FracTexts, Inline, MathContent, MathGroup, MathSlot, NumberGap, Rng, SelectGap, SolutionSet, Step, TermGap, WorkedLine } from "../types";
import { equivalentTerms, parseTerm } from "@schule/luecken/src/content/term";
import { gcd } from "./util-f7-k3b";
import { pick, randInt, shuffle } from "./util-k1a";

export { gcd, pick, randInt, shuffle };
/** Zahl als TeX ohne Rundungsartefakte */
export const texNum = (x: number) => {
  const c = clean(x);
  if (!String(c).includes("e")) return texNum0(c);
  return (c < 0 ? "-" : "") + plainDec(c).replace(".", "{,}");
};
/** Dezimaldarstellung ohne e-Schreibweise (JS schreibt 7,3e−7) */
function plainDec(x: number): string {
  const c = clean(x);
  const s = String(Math.abs(c));
  if (!s.includes("e")) return s;
  const digits = Math.min(20, Math.max(0, 11 - Math.floor(Math.log10(Math.abs(c)))));
  return Math.abs(c).toFixed(digits).replace(/0+$/, "").replace(/\.$/, "");
}
/** Zahl deutsch, ohne Rundungsartefakte */
export const fmt = (x: number) => {
  const c = clean(x);
  if (!String(c).includes("e")) return formatNumber(c);
  return (c < 0 ? "−" : "") + plainDec(c).replace(".", ",");
};

// ---------------------------------------------------------------------------
// Zufall

export const coin = (rng: Rng, p = 0.5) => rng() < p;
export const sample = <T,>(rng: Rng, items: readonly T[], count: number): T[] => shuffle(rng, items).slice(0, count);
/** zwei verschiedene Elemente */
export function two<T>(rng: Rng, items: readonly T[]): [T, T] {
  const s = shuffle(rng, items);
  return [s[0], s[1]];
}

// ---------------------------------------------------------------------------
// Zahlen

/** Rundungsartefakte entfernen */
export const clean = (x: number) => (x === 0 ? 0 : Number(x.toPrecision(12)));
export const isInt = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;

/** gekürzter Bruch [p, q] mit q > 0 */
export function red(p: number, q: number): [number, number] {
  if (q < 0) { p = -p; q = -q; }
  const g = gcd(Math.abs(p), Math.abs(q)) || 1;
  return [p / g, q / g];
}

/** Potenz eines Bruchs [p, q]^k (k ganzzahlig, auch negativ) */
export function qpow(p: number, q: number, k: number): [number, number] {
  if (k >= 0) return red(p ** k, q ** k);
  return red(q ** -k, p ** -k);
}

/** exakte n-te Wurzel einer natürlichen Zahl, sonst null */
export function iroot(a: number, n: number): number | null {
  const r = Math.round(Math.abs(a) ** (1 / n));
  for (const c of [r - 1, r, r + 1]) if (c >= 0 && c ** n === Math.abs(a)) return a < 0 ? -c : c;
  return null;
}

// ---------------------------------------------------------------------------
// TeX

/** Bruch als TeX (Minus vor dem Bruch) */
export function tq(p: number, q: number): string {
  const [a, b] = red(p, q);
  if (b === 1) return texNum(a);
  return (a < 0 ? "-" : "") + `\\frac{${texNum(Math.abs(a))}}{${texNum(b)}}`;
}
/** Basis mit Klammer, wenn negativ oder Bruch */
export function tbase(t: string, needParen: boolean): string {
  return needParen ? `\\left(${t}\\right)` : t;
}
/** Potenz einer Zahl: negative Zahlen und Brüche in Klammern */
export function tpow(base: number | [number, number], exp: number | string): string {
  const e = typeof exp === "number" ? texNum(exp) : exp;
  if (Array.isArray(base)) return `${tbase(tq(base[0], base[1]), true)}^{${e}}`;
  return `${tbase(texNum(base), base < 0)}^{${e}}`;
}
/** n-te Wurzel als TeX */
export const troot = (n: number, rad: string | number) => (n === 2 ? `\\sqrt{${typeof rad === "number" ? texNum(rad) : rad}}` : `\\sqrt[${n}]{${typeof rad === "number" ? texNum(rad) : rad}}`);

/** Zahl als Text mit echtem Minus (für Rückmeldungen) */
export const ftxt = (x: number) => (x < 0 ? "−" + fmt(-x) : fmt(x));
/** Bruch als Text „−3/4“ */
export const qtxt = (p: number, q: number) => { const [a, b] = red(p, q); return b === 1 ? ftxt(a) : `${a < 0 ? "−" : ""}${Math.abs(a)}/${b}`; };

/** Ordnungswort für Wurzelexponenten: 3 → „dritte“ */
export const ORD: Record<number, string> = { 2: "zweite", 3: "dritte", 4: "vierte", 5: "fünfte", 6: "sechste", 7: "siebte", 8: "achte", 9: "neunte", 10: "zehnte" };
/** Name der Wurzel: „Kubikwurzel“, „vierte Wurzel“ */
export const rootName = (n: number) => (n === 2 ? "Quadratwurzel" : n === 3 ? "Kubikwurzel" : `${ORD[n]} Wurzel`);

// ---------------------------------------------------------------------------
// Lücken

/** Zahlenlücke; Fehlerwerte = Lösung, doppelt oder negativ ohne Minus-Taste fallen weg */
export function ng(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  answer = clean(answer);
  const gap: NumberGap = { gap: "number", answer, ...extra };
  if (!isInt(answer)) gap.decimal = true;
  if (answer < 0) gap.signed = true;
  if (extra.mistakes) {
    const seen = new Set<number>();
    gap.mistakes = extra.mistakes
      .map((mk) => ({ ...mk, value: clean(mk.value) }))
      .filter((mk) => {
        if (!Number.isFinite(mk.value) || Math.abs(mk.value - answer) < 1e-9 || seen.has(mk.value)) return false;
        // krumme Werte (z. B. 7,777…) tippt niemand – solche Fehlerhinweise weglassen
        if (mk.value !== 0 && Math.abs(mk.value - Number(mk.value.toPrecision(6))) > 1e-9 * Math.abs(mk.value)) return false;
        if (gap.tolerance !== undefined && Math.abs(mk.value - answer) <= gap.tolerance) return false;
        seen.add(mk.value);
        return true;
      });
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  return gap;
}

export interface Mk { value: number; message: string; why?: string; tag?: string; code?: string }
// Einzelne Potenzen im Fließtext („4⁵ bedeutet nicht 4 · 5“, „(−2)³“, „10⁻ⁿ“) lässt die zentrale Formelanzeige als Text
// stehen. Hier werden sie in Tipps, Erklärungen, Lösungstexten und Rückmeldungen als $…$ gesetzt – aber nur dort, wo die
// Anzeige sie nicht schon als Formel setzt (Ketten wie „2⁵ = 32“ bleiben Klartext).
const SUP_DIGIT: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "ⁿ": "n", "⁻": "-" };
const POWER_RE = /(?<![\p{L}\d)^_])(−?)(\d+(?:,\d+)?|\([^()]+\)|[a-zA-Z])([⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ⁻]+)/gu;
const decTex = (t: string) => t.replace(/(\d),(\d)/g, "$1{,}$2");
function powerBaseTex(b: string): string {
  if (!b.startsWith("(")) return decTex(b);
  const inner = b.slice(1, -1).replace(/−/g, "-");
  const f = inner.match(/^(-?)(\d+(?:,\d+)?)\/(\d+)$/);
  return `\\left(${f ? `${f[1]}\\frac{${decTex(f[2])}}{${f[3]}}` : decTex(inner)}\\right)`;
}
function wrapPowers(text: string): string {
  return text.split(/(\$[^$]*\$)/).map((seg, i) => (i % 2 ? seg : seg.replace(POWER_RE, (_m, minus: string, base: string, exp: string) =>
    `$${minus ? "-" : ""}${powerBaseTex(base)}^{${[...exp].map((c) => SUP_DIGIT[c]).join("")}}$`))).join("");
}
export function texPowers(text: string): string;
export function texPowers(text: string | undefined): string | undefined;
export function texPowers(text: string | undefined): string | undefined {
  if (!text || text.includes("$") || !/[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]/.test(text)) return text;
  const parts = formulaParts(text, "text");
  if (!parts) return wrapPowers(text);
  let pos = 0, out = "";
  for (const part of parts) {
    if (!("text" in part)) continue;
    const at = text.indexOf(part.text, pos);
    if (at < 0) return text;
    out += text.slice(pos, at) + wrapPowers(part.text);
    pos = at + part.text.length;
  }
  return out + text.slice(pos);
}

export const mk = (value: number, message: string, why?: string, code?: string): Mk => ({ value, message: texPowers(message), ...(why ? { why: texPowers(why) } : {}), ...(code ? { code } : {}) });

/** Auswahl im Text/in der Formel */
export function sel(options: string[], answer: number, mistakes: { option: number; message: string; why?: string }[] = []): SelectGap {
  const list = mistakes.filter((m) => m.option !== answer && m.option >= 0 && m.option < options.length).map((m) => ({ ...m, message: texPowers(m.message), ...(m.why ? { why: texPowers(m.why) } : {}) }));
  return { gap: "select", options, answer, ...(list.length ? { mistakes: list } : {}) };
}

/** Termlücke mit Exponenten-Taste */
export function tg(answer: string, extra: Partial<TermGap> = {}): TermGap {
  const gap: TermGap = { gap: "term", answer, powers: true, ...extra };
  if (gap.mistakes) {
    const a = parseTerm(answer);
    const seen: string[] = [];
    gap.mistakes = gap.mistakes.filter((mt) => {
      const w = parseTerm(mt.term);
      if (!w.ok || !a.ok || equivalentTerms(w.node, a.node) || seen.includes(mt.term)) return false;
      seen.push(mt.term);
      return true;
    });
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  return gap;
}

/** Lösungsmengen-Feld */
export function solset(answer: number[], extra: Partial<SolutionSet> = {}): SolutionSet {
  const out: SolutionSet = { t: "solset", answer: answer.map(clean), signed: true, ...extra };
  if (answer.some((a) => !isInt(a))) out.decimal = true;
  if (out.mistakes) {
    const seen = new Set<number>();
    out.mistakes = out.mistakes
      .map((m) => (typeof m.value === "number" ? { ...m, value: clean(m.value) } : m))
      .filter((m) => typeof m.value === "number" && Number.isFinite(m.value) && Math.abs(m.value * 1e4 - Math.round(m.value * 1e4)) < 1e-6 && !answer.some((a) => Math.abs(a - (m.value as number)) < 1e-9) && !seen.has(m.value as number) && (seen.add(m.value as number), true));
    if (!out.mistakes.length) delete out.mistakes;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Formel-Gruppen über Lücken-Objekte

export type PendingGroup =
  | { kind: "frac"; num: NumberGap; den: NumberGap; value: [number, number]; reduce?: "remark" | "error"; unsigned?: boolean; texts?: FracTexts }
  | { kind: "root"; coef?: NumberGap; rad: NumberGap; n?: number; value: [number, number]; simplify?: "remark" | "error" }
  | { kind: "rootfrac"; coef?: NumberGap; rad: NumberGap; den: NumberGap; value: [number, number, number] }
  | { kind: "sci"; mant: NumberGap; exp: NumberGap; value: number; form?: "remark" | "error" };

/** Gruppen an eine fertige Formel hängen (Indizes aus den Lücken-Objekten) */
export function grp(node: MathContent, ...groups: PendingGroup[]): MathContent {
  const slots = node.slots ?? [];
  const at = (gap: MathSlot) => { const i = slots.indexOf(gap); if (i < 0) throw new Error("grp: Lücke nicht in der Formel"); return i; };
  const out: MathGroup[] = groups.map((g) => {
    if (g.kind === "frac") return { kind: "frac", num: at(g.num), den: at(g.den), value: red(g.value[0], g.value[1]), ...(g.reduce ? { reduce: g.reduce } : {}), ...(g.unsigned ? { unsigned: true } : {}), ...(g.texts ? { texts: g.texts } : {}) };
    if (g.kind === "root") return { kind: "root", ...(g.coef ? { coef: at(g.coef) } : {}), rad: at(g.rad), ...(g.n && g.n !== 2 ? { n: g.n } : {}), value: g.value, ...(g.simplify ? { simplify: g.simplify } : {}) };
    if (g.kind === "rootfrac") return { kind: "rootfrac", ...(g.coef ? { coef: at(g.coef) } : {}), rad: at(g.rad), den: at(g.den), value: g.value };
    return { kind: "sci", mant: at(g.mant), exp: at(g.exp), value: g.value, ...(g.form ? { form: g.form } : {}) };
  });
  return { ...node, groups: [...(node.groups ?? []), ...out] };
}

/** Bruch-Lücken (Zähler, Nenner) mit Musterlösung [p, q] (gekürzt, Minus im Zähler) */
export function fracGaps(p: number, q: number): { num: NumberGap; den: NumberGap; value: [number, number] } {
  const [a, b] = red(p, q);
  return { num: ng(a, { signed: true }), den: ng(b, { signed: true }), value: [a, b] };
}

/** Zehnerpotenz-Lücken m · 10^k für den Wert v (Normform) */
export function sciParts(v: number): { mant: number; exp: number } {
  const exp = Math.floor(Math.log10(Math.abs(v)) + 1e-9);
  return { mant: clean(v / 10 ** exp), exp };
}
export function sciGaps(v: number, extra: Partial<NumberGap> = {}): { mant: NumberGap; exp: NumberGap; value: number } {
  let { mant, exp } = sciParts(v);
  // gerundeter Faktor 9,996 → 10,00: erst runden, dann normieren
  if (extra.round !== undefined && Math.abs(Math.round(mant * 10 ** extra.round) / 10 ** extra.round) >= 10) { mant = clean(mant / 10); exp += 1; }
  return { mant: ng(mant, { decimal: true, signed: true, ...extra }), exp: ng(exp, { signed: true }), value: v };
}

/** Zahl in Normform als TeX: 3{,}2 \cdot 10^{-4} */
export function tsci(v: number): string {
  const { mant, exp } = sciParts(v);
  return `${texNum(mant)} \\cdot 10^{${texNum(exp)}}`;
}
/** m · 10^k als TeX (nicht normiert) */
export const tsciRaw = (m: number, k: number) => `${texNum(m)} \\cdot 10^{${texNum(k)}}`;
/** Normform als Text „3,2 · 10⁻⁴“ */
const SUPD = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const supText = (k: number) => (k < 0 ? "⁻" : "") + String(Math.abs(k)).split("").map((d) => SUPD[Number(d)]).join("");
export function sciText(v: number): string {
  const { mant, exp } = sciParts(v);
  return `${fmt(mant)} · 10${supText(exp)}`;
}

// ---------------------------------------------------------------------------
// Inhalt und Schritte

export const tx = (...parts: Inline[]): Content => ({ t: "text", parts });

/** alle Zahlenlücken eines Inhalts (auch in Formeln, Brüchen, Tabellen) */
function numberGaps(content: readonly Content[]): NumberGap[] {
  const out: NumberGap[] = [];
  const inline = (part: Inline) => {
    if (typeof part === "string" || "bold" in part) return;
    if ("frac" in part) { for (const v of [part.frac.whole, part.frac.num, part.frac.den]) if (v && typeof v === "object") out.push(v); return; }
    if ("pow" in part) { for (const v of [part.pow.base, part.pow.exp]) if (typeof v === "object") out.push(v); return; }
    if (part.gap === "number") out.push(part);
  };
  for (const node of content) {
    if (node.t === "text") node.parts.forEach(inline);
    else if (node.t === "math") for (const s of node.slots ?? []) { if (s.gap === "number") out.push(s); }
    else if (node.t === "table") for (const row of node.rows) for (const cell of row) cell.forEach(inline);
  }
  return out;
}

/**
 * Gleiche Tasten und Feldbreite für alle Zahlenfelder eines Schritts: Minus-Taste und Komma für alle, sobald ein Feld sie
 * braucht (Formel-Gruppen: Zehnerpotenz → Komma und Minus, Bruch → Minus); Breite = längste Musterlösung (mindestens 3).
 */
export function unifyStep(step: Step): Step {
  const gaps = numberGaps(step.content);
  let signed = gaps.some((g) => g.signed), decimal = gaps.some((g) => g.decimal);
  for (const node of step.content) {
    if (node.t !== "math") continue;
    for (const g of node.groups ?? []) { if (g.kind === "sci") { signed = true; decimal = true; } if (g.kind === "frac" && !g.unsigned) signed = true; }
  }
  const width = Math.max(3, ...gaps.map((g) => fmt(Math.abs(g.answer)).length + (g.answer < 0 ? 1 : 0)));
  for (const g of gaps) {
    if (g.free || g.blank) continue;
    if (signed) g.signed = true;
    if (decimal) g.decimal = true;
    if (g.round === undefined) g.width = width;
  }
  return step;
}

/** Schritt mit einheitlichen Tasten */
export function st(instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[], hintRetry?: string): Step {
  const lines = worked?.map((w) => ({ ...w, ...(w.title ? { title: texPowers(w.title) } : {}), text: texPowers(w.text) }));
  return unifyStep({ instruction, content, hint: texPowers(hint), explanation: texPowers(explanation), ...(lines?.length ? { worked: lines } : {}), ...(hintRetry ? { hintRetry: texPowers(hintRetry) } : {}) });
}

/** Einfachauswahl mit gezielten Hinweisen je Ablenker */
export function single(rng: Rng, right: string, wrong: { text: string; msg: string }[]): Content {
  const seen = new Set<string>([right]);
  const list = wrong.filter((w) => !seen.has(w.text) && (seen.add(w.text), true));
  const opts = shuffle(rng, [{ text: right, msg: "" }, ...list]);
  return {
    t: "choice", options: opts.map((o) => o.text), answer: [opts.findIndex((o) => o.text === right)],
    mistakes: opts.flatMap((o, i) => (o.text === right ? [] : [{ option: i, message: texPowers(o.msg) }])),
  };
}

export interface Card { text: string; ok: boolean; msg?: string }
/** Mehrfachauswahl; vergessene richtige Kärtchen bekommen einen allgemeinen Hinweis */
export function multi(rng: Rng, cards: Card[], forgot: string): Content {
  const seen = new Set<string>();
  const list = shuffle(rng, cards.filter((c) => !seen.has(c.text) && (seen.add(c.text), true)));
  return {
    t: "choice", options: list.map((c) => c.text), answer: list.flatMap((c, i) => (c.ok ? [i] : [])), multiple: true,
    mistakes: list.flatMap((c, i) => (c.ok ? [{ option: i, message: forgot }] : c.msg ? [{ option: i, message: texPowers(c.msg) }] : [])),
  };
}

/** Namen (aus src/content/names.ts, Gruppe f/m) */
export const NAMES10 = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Ella", "Noah", "Greta", "Milan", "Aylin", "Luca", "Frieda", "Elias", "Samira", "Theo"];

export const REL = ["<", "=", ">"];
/** Vergleichszeichen für a ? b */
export const relIndex = (a: number, b: number) => (Math.abs(a - b) < 1e-12 * Math.max(1, Math.abs(a)) ? 1 : a < b ? 0 : 2);
