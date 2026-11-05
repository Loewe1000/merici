// Helfer für Klasse 8, Kapitel 3 (Terme): Glieder mit mehreren Variablen und Potenzen.
// Gepflegt vom Generator für 3.1–3.5 (k8-k3a-terme.ts); k8-k3b-klammern.ts darf importieren, ändert aber nicht.
//
// Ein Glied (Mn) = Koeffizient (exakter Bruch Q) · Variablen mit Exponenten, z. B. mn(-3, "a2b") = −3a²b.
// Anzeige deutsch („−“, Dezimalkomma, hochgestellte Exponenten), Antworten für Termlücken in Tipp-Schreibweise („-3a^2b“).

import { texNum } from "@schule/luecken/src/content/math";
import type { Content, Rng, Step, TermGap, WorkedLine } from "../types";
import { add, isInt, mul, neg, places, Q, qs, val } from "./util-f7-k3b";
import { tg } from "./util-f7-k7";
import { pick, randInt, shuffle } from "./util-k1a";

export { Q, add, mul, neg, isInt, places, qs, val, tg, pick, randInt, shuffle };
export type { Q as QNum } from "./util-f7-k3b";

// ---------------------------------------------------------------------------
// Glieder und Terme

export interface Mn { c: Q; e: Record<string, number> }
export type Pl = Mn[];

export const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const toQ = (c: number | Q): Q => (typeof c === "number" ? Q(Math.round(c * 10000), 10000) : c);

/** Glied aus Koeffizient und Variablenteil: mn(3, "ab"), mn(-2, "x2y"), mn(1.5, "a²") */
export function mn(c: number | Q, vars = ""): Mn {
  const e: Record<string, number> = {};
  let i = 0;
  while (i < vars.length) {
    const ch = vars[i];
    if (!/[a-z]/.test(ch)) throw new Error("mn: ungültiger Variablenteil " + vars);
    i++;
    let digits = "";
    while (i < vars.length && (/\d/.test(vars[i]) || SUP.includes(vars[i]))) {
      digits += /\d/.test(vars[i]) ? vars[i] : String(SUP.indexOf(vars[i]));
      i++;
    }
    e[ch] = (e[ch] ?? 0) + (digits ? Number(digits) : 1);
  }
  return { c: toQ(c), e };
}

const letters = (m: Mn) => Object.keys(m.e).filter((k) => m.e[k] !== 0).sort();

/** hochgestellte Zahl: 2 → „²“ */
export const sup = (n: number) => String(n).split("").map((d) => SUP[Number(d)]).join("");

/** Schlüssel des Variablenteils (alphabetisch): „a2b“, „“ für Zahlen */
export const vkey = (m: Mn) => letters(m).map((k) => k + (m.e[k] === 1 ? "" : m.e[k])).join("");
/** Variablenteil als Anzeige: „a²b“ */
export const varText = (m: Mn) => letters(m).map((k) => k + (m.e[k] === 1 ? "" : sup(m.e[k]))).join("");
/** Variablenteil zum Tippen: „a^2b“ */
export const varTip = (m: Mn) => letters(m).map((k) => k + (m.e[k] === 1 ? "" : "^" + m.e[k])).join("");
/** Grad (Summe der Exponenten) */
export const deg = (m: Mn) => letters(m).reduce((s, k) => s + m.e[k], 0);
/** alle Variablen eines Terms (alphabetisch) */
export const plVars = (...ps: Pl[]) => [...new Set(ps.flat().flatMap(letters))].sort();

/** Betrag des Koeffizienten als Text, 1 vor Variablen weggelassen */
function coefAbs(c: Q, hasVars: boolean): string {
  const a = Q(Math.abs(c.n), c.d);
  if (hasVars && a.n === 1 && a.d === 1) return "";
  return qs(a, "dec");
}

/** Glied als Anzeige mit Vorzeichen: lead → „−3a²“, sonst „ − 3a²“ bzw. „ + 3a²“ */
export function mnText(m: Mn, lead = true): string {
  const v = varText(m);
  const body = coefAbs(m.c, !!v) + v;
  if (lead) return (m.c.n < 0 ? "−" : "") + body;
  return (m.c.n < 0 ? " − " : " + ") + body;
}

/** Term als Anzeige (NICHT zusammengefasst): „3a² − 2ab + 5“ */
export function plText(p: Pl): string {
  const list = p.filter((t) => t.c.n !== 0);
  if (!list.length) return "0";
  return list.map((t, i) => mnText(t, i === 0)).join("");
}

/** Glied als Faktor in einem Produkt: negative Glieder in Klammern (außer am Anfang) */
export const fac = (m: Mn, first = false) => (m.c.n < 0 && !first ? `(${mnText(m)})` : mnText(m));
/** Term als Faktor: mehrgliedrig → in Klammern */
export const facP = (p: Pl, first = false) => (p.filter((t) => t.c.n !== 0).length > 1 ? `(${plText(p)})` : fac(p[0], first));

/** Glied zum Tippen: „-3a^2b“, „1.5x“, „a^2/6“ */
function mnTip(m: Mn, lead: boolean): string {
  const v = varTip(m);
  const a = Q(Math.abs(m.c.n), m.c.d);
  const sign = m.c.n < 0 ? "-" : lead ? "" : "+";
  let body: string;
  if (isInt(a) || places(a) !== null) {
    const n = String(val(a));
    body = v ? (n === "1" ? v : n + v) : n;
  } else body = v ? `${a.n}/${a.d}${v}` : `${a.n}/${a.d}`;
  return sign + body;
}

/** Term zum Tippen (zusammengefasst) */
export function plTip(p: Pl): string {
  const list = plCollect(p);
  if (!list.length) return "0";
  return list.map((t, i) => mnTip(t, i === 0)).join("");
}
/** Term zum Tippen OHNE Zusammenfassen (für Fehler-Terme wie „2a+3a“) */
export function plTipRaw(p: Pl): string {
  const list = p.filter((t) => t.c.n !== 0);
  if (!list.length) return "0";
  return list.map((t, i) => mnTip(t, i === 0)).join("");
}

/** gleichartige Glieder zusammenfassen (Reihenfolge des ersten Auftretens), Nullglieder weg */
export function plCollect(p: Pl): Pl {
  const out: Mn[] = [];
  for (const t of p) {
    const same = out.find((o) => vkey(o) === vkey(t));
    if (same) same.c = add(same.c, t.c);
    else out.push({ c: t.c, e: { ...t.e } });
  }
  return out.filter((t) => t.c.n !== 0);
}

/** übliche Reihenfolge für Ergebnisse: höherer Grad zuerst, dann alphabetisch, Zahl am Ende */
export function plSort(p: Pl): Pl {
  return [...p].sort((a, b) => deg(b) - deg(a) || (vkey(a) < vkey(b) ? -1 : vkey(a) > vkey(b) ? 1 : 0));
}

export const mnMul = (a: Mn, b: Mn): Mn => {
  const e: Record<string, number> = { ...a.e };
  for (const [k, n] of Object.entries(b.e)) e[k] = (e[k] ?? 0) + n;
  return { c: mul(a.c, b.c), e };
};
export const mnNeg = (a: Mn): Mn => ({ c: neg(a.c), e: { ...a.e } });
/** Produkt mehrerer Glieder */
export const mnProd = (list: Mn[]): Mn => list.reduce(mnMul, mn(1));
/** Glied mal Term (jedes Glied einzeln, NICHT zusammengefasst) */
export const plTimes = (k: Mn, p: Pl): Pl => p.map((t) => mnMul(k, t));
export const plNeg = (p: Pl): Pl => p.map(mnNeg);
export const plMul = (p: Pl, q: Pl): Pl => plCollect(p.flatMap((a) => q.map((b) => mnMul(a, b))));

/** Wert eines Terms bei ganzzahligen Einsetzungen */
export function plEval(p: Pl, env: Record<string, number>): number {
  let s = Q(0);
  for (const t of p) {
    let term = t.c;
    for (const k of letters(t)) term = mul(term, Q(env[k] ** t.e[k]));
    s = add(s, term);
  }
  return val(s);
}

/** Glied als TeX: „-3a^{2}b“, Brüche als \frac */
export function mnTex(m: Mn, lead = true): string {
  const v = letters(m).map((k) => k + (m.e[k] === 1 ? "" : `^{${m.e[k]}}`)).join("");
  const a = Q(Math.abs(m.c.n), m.c.d);
  let body: string;
  if (isInt(a) || places(a) !== null) body = v && a.n === 1 && a.d === 1 ? v : texNum(val(a)) + v;
  else body = `\\frac{${a.n}}{${a.d}}${v}`;
  if (lead) return (m.c.n < 0 ? "-" : "") + body;
  return (m.c.n < 0 ? " - " : " + ") + body;
}
/** Term als TeX (nicht zusammengefasst) */
export function plTex(p: Pl): string {
  const list = p.filter((t) => t.c.n !== 0);
  return list.length ? list.map((t, i) => mnTex(t, i === 0)).join("") : "0";
}

export const same = (p: Pl, q: Pl) => plTip(p) === plTip(q) || plTip(plCollect([...p, ...plNeg(q)])) === "0";

// ---------------------------------------------------------------------------
// Lücken und Schritte

export interface TermMistake { term: string | Pl; message: string; why?: string }

/**
 * Termlücke; vars = ALLE Variablen-Tasten der Aufgabe (damit die Tasten nichts verraten). Fehler-Terme, die gleichwertig
 * zur Lösung sind oder doppelt vorkommen, fallen weg (tg).
 */
export function tgap(answer: Pl | string, vars: string[], opts: Partial<Omit<TermGap, "gap" | "answer" | "vars" | "mistakes">> & { mistakes?: TermMistake[] } = {}): TermGap {
  const ans = typeof answer === "string" ? answer : plTip(answer);
  const mistakes = (opts.mistakes ?? []).map((m) => ({ term: typeof m.term === "string" ? m.term : plTipRaw(m.term), message: m.message, ...(m.why ? { why: m.why } : {}) }));
  const { mistakes: _drop, ...rest } = opts;
  void _drop;
  return tg(ans, { vars: [...vars].sort(), ...rest, ...(mistakes.length ? { mistakes } : {}) });
}

/** Zeile im Lösungsweg */
export const wl = (title: string, text: string, math?: string): WorkedLine => (math ? { title, text, math } : { title, text });

/** Schritt mit optionalem ausführlichem Lösungsweg */
export function st(instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[]): Step {
  return worked && worked.length ? { instruction, content, hint, explanation, worked } : { instruction, content, hint, explanation };
}

// ---------------------------------------------------------------------------
// Zufall

/** ganze Zahl ≠ 0 zwischen lo und hi */
export function nz(rng: Rng, lo: number, hi: number): number {
  for (;;) { const v = randInt(rng, lo, hi); if (v !== 0) return v; }
}

/** bis zu 500 Versuche, bis fn etwas liefert */
export function retry<T>(fn: () => T | null | undefined | false): T {
  for (let i = 0; i < 500; i++) {
    const out = fn();
    if (out !== null && out !== undefined && out !== false) return out;
  }
  throw new Error("kein passender Zufallswert gefunden");
}

export const coin = (rng: Rng, p = 0.5) => rng() < p;

/** Variablenpaare und -tripel für Terme mit mehreren Variablen */
export const PAIRS: [string, string][] = [["a", "b"], ["x", "y"], ["m", "n"], ["r", "s"], ["u", "v"], ["p", "q"], ["c", "d"]];
export const TRIPLES: [string, string, string][] = [["a", "b", "c"], ["x", "y", "z"], ["p", "q", "r"], ["r", "s", "t"], ["u", "v", "w"]];

/** Kindernamen (aus src/content/names.ts, Gruppen f/m/u) */
export const NAMES8 = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Aylin", "Noah", "Greta", "Mats", "Yusuf", "Lina", "Ben", "Karla", "Levi", "Nele", "Samira", "Anton", "Frieda", "Karim", "Deniz", "Janne"];
