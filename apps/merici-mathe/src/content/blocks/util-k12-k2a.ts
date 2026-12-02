// Jahrgang 12/13 · Kapitel 2 (2.1–2.4, Streifzüge): Bausteine für die Blöcke von k12-k2a (Agent A).
// Term-Lücken mit gleichen Tasten je Schritt, Formel-Zeilen, Lösungsweg zur Ableitung, Funktionsfamilien.

import { equivalentTerms, parseTerm } from "@schule/luecken/src/content/term";
import type { Content, MathSlot, Rng, Step, TermGap, WorkedLine } from "../types";
import {
  pDerive, polyTex, chainTex, dFx, dTerm, fxFn, fxInp, fxTex, fxVal, mn, pick, rq, shuffle, termMistakes, wl, wrongDerivs, wrongInfo, type Draft, type Fx, type FxFmt, type Opt, type Term,
} from "./util-k12-k2";

export type { Draft };

/** Tasten für Term-Felder (in allen Feldern eines Schritts gleich setzen) */
export interface Keys { exp?: boolean; ln?: boolean; trig?: boolean; pi?: boolean; roots?: boolean; powers?: boolean; fraction?: boolean; vars?: string[] }
export const KEY_E: Keys = { exp: true, powers: true, fraction: true };
export const KEY_P: Keys = { powers: true, fraction: true };
export const KEY_T: Keys = { trig: true, pi: true, powers: true, fraction: true };
export const KEY_L: Keys = { ln: true, powers: true, fraction: true };
export const KEY_R: Keys = { roots: true, powers: true, fraction: true };
/** alle Tasten, die das Kapitel braucht (eine Teilmenge je Block, aber nie nach Antwort gewählt) */
export const keysOf = (...ks: Keys[]): Keys => Object.assign({}, ...ks);

/** Term-Lücke; Fehlerterme, die gleichwertig zur Lösung oder nicht lesbar sind, fallen weg */
export function tf(answer: string, keys: Keys = {}, mistakes: NonNullable<TermGap["mistakes"]> = [], extra: Partial<TermGap> = {}): TermGap {
  const gap: TermGap = { gap: "term", answer, vars: keys.vars ?? ["x"], ...extra };
  // sehr lange Antworten: Feldbreite begrenzen (sonst läuft die Seite am Handy über)
  if (extra.width === undefined && answer.length > 18) gap.width = 18;
  for (const k of ["exp", "ln", "trig", "pi", "roots", "powers", "fraction"] as const) if (keys[k]) gap[k] = true;
  if (mistakes.length) {
    const opts = { exp: !!keys.exp, ln: !!keys.ln };
    const a = parseTerm(answer, opts);
    const seen: string[] = [];
    const ok = mistakes.filter((m) => {
      const w = parseTerm(m.term, opts);
      if (!w.ok || !a.ok || equivalentTerms(w.node, a.node) || seen.includes(m.term)) return false;
      seen.push(m.term);
      return true;
    });
    if (ok.length) gap.mistakes = ok;
  }
  return gap;
}

/** Formel mit Lücken */
export const slotMath = (tex: string, slots: MathSlot[]): Content => ({ t: "math", tex, slots });
/** Formel ohne Lücken */
export const mathLine = (tex: string): Content => ({ t: "math", tex });

/** Funktionsbuchstabe (Varianz) */
export const fname = (rng: Rng): string => pick(rng, ["f", "f", "f", "g", "h"]);
/** Zeile „f(x) = …“ */
export const fLine = (f: Fx, name = "f", o: FxFmt = {}): Content => mathLine(`${name}(${o.v ?? "x"})=${fxTex(f, o)}`);
/** Zeile „f′(x) = ☐“ (Slot 0) */
export const dSlot = (slot: MathSlot, name = "f", vn = "x"): Content => slotMath(`${name}'(${vn})=\\slot{0}`, [slot]);
/** Zeile „f″(x) = ☐“ */
export const ddSlot = (slot: MathSlot, name = "f", vn = "x"): Content => slotMath(`${name}''(${vn})=\\slot{0}`, [slot]);

/** Zeilennummer im Lösungsweg begrenzen (Fehlerhinweise zeigen nie auf eine nicht vorhandene Zeile) */
export function clampRows<D extends { steps: Step[] }>(draft: D): D {
  const walk = (n: unknown, max: number) => {
    if (Array.isArray(n)) n.forEach((x) => walk(x, max));
    else if (n && typeof n === "object") {
      const o = n as Record<string, unknown>;
      if (typeof o.row === "number" && max > 0 && o.row >= max) o.row = max - 1;
      Object.values(o).forEach((x) => walk(x, max));
    }
  };
  draft.steps.forEach((st) => walk(st.content, st.worked?.length ?? 0));
  return draft;
}

/** Ableitung eines Glieds für die Zwischenzeile (Kettenregel-Form oder fertig abgeleitet bei Polynomgliedern) */
const midOf = (t: Term, o: FxFmt): string => {
  if (t.u === "poly") return fxTex(dTerm(t), o);
  const m = t.m.length > 1 ? t.m : null;
  if (!m) return chainTex(t, o);
  // Produktregel: c·m′·U(v) + c·m·(U′(v)·v′)
  const dm = pDerive(m);
  const first = fxTex([{ ...t, m: dm }], o);
  const second = chainTex({ ...t, m: [1] }, o);
  const mt = `\\left(${polyTex(m, { v: o.v ?? "x" } as never)}\\right)`;
  return `${first}+${mt}\\cdot ${second}`;
};

/** Lösungsweg zur Ableitung von f: Zeile 0 Regel, Zeile 1 Rechnung (ausgerichtet), optional weitere Zeilen */
export function workedDeriv(f: Fx, name = "f", o: FxFmt = {}, extra: WorkedLine[] = []): WorkedLine[] {
  const vn = o.v ?? "x";
  const d = dFx(f);
  const hasChain = f.some((t) => t.u !== "poly" && !(t.v.length === 2 && t.v[0] === 0 && t.v[1] === 1 && !t.pi));
  const hasProduct = f.some((t) => t.u !== "poly" && (t.m.length > 1 || (t.m.length === 1 && t.m[0] !== 1)));
  const mid = f.map((t) => midOf(t, o)).filter(Boolean).join("+").replace(/\+-/g, "-");
  const rule = hasProduct ? "Produktregel" : hasChain ? "Kettenregel" : f.length > 1 ? "Summenregel" : "Faktorregel";
  const lines: string[] = [`${name}(${vn})&=${fxTex(f, o)}`];
  if (mid && mid !== fxTex(d, o)) lines.push(`${name}'(${vn})&=${mid}&&\\text{${rule}${f.length > 1 && rule !== "Summenregel" ? ", Summenregel" : ""}}`);
  lines.push(`${name}'(${vn})&=${fxTex(d, o)}`);
  const text = hasChain
    ? "Kettenregel: äußere Ableitung an der Stelle v(x), mal die Ableitung der inneren Funktion v′(x)."
    : "Jedes Glied einzeln ableiten.";
  return [wl("Ableiten", text, `\\begin{aligned}${lines.join("\\\\")}\\end{aligned}`), ...extra];
}

/** Kurztext der Ableitung für explanation */
export const dText = (f: Fx, name = "f", vn = "x", o: FxFmt = {}): string => `${name}′(${vn}) = ${mn(fxInp(dFx(f), o))}.`;

/** Fehlerhinweise (Term-Feld) mit Zeilennummer; kinds wie in wrongDerivs */
export const tmis = (f: Fx, max = 4, kinds?: string[], o: FxFmt = {}, row = 1): NonNullable<TermGap["mistakes"]> => termMistakes(f, max, kinds, o, row);

// ---------------------------------------------------------------------------
// Auswahl-Optionen aus Fehlerarten

/** Optionstexte der Fehlerarten (für Fehlersuche, Schritt „Welcher Fehler?“) */
export const KIND_LABEL: Record<string, string> = {
  inner: "Die Ableitung der inneren Funktion fehlt.",
  "exp-keep": "Die Hochzahl der äußeren Potenz wurde nicht um 1 verringert.",
  "outer-at-inner": "Die äußere Ableitung wurde an der falschen Stelle ausgewertet.",
  "x-only": "Die innere Funktion ist verloren gegangen.",
  "exp-power-rule": "Die Potenzregel wurde auf e^(…) angewendet.",
  "exp-derived": "Die Hochzahl von e wurde mit abgeleitet.",
  sign: "Ein Vorzeichen stimmt nicht.",
  "cos-keep": "Die Ableitung von cos wurde falsch gebildet (cos statt −sin).",
  "sin-keep": "Die Ableitung von sin wurde falsch gebildet (sin statt cos).",
  "arg-derived": "Statt der äußeren Funktion wurde das Argument abgeleitet.",
  "ln-inner": "Die innere Ableitung fehlt im Zähler.",
  "ln-wrong": "Im Nenner steht nur x statt der inneren Funktion.",
  "ln-keep": "Die Ableitung von ln wurde als ln angegeben.",
  "p-exp": "Die Hochzahl wurde nicht verringert.",
  "p-factor": "Der Faktor aus der Hochzahl fehlt.",
};

export { wrongDerivs, wrongInfo, fxFn, fxVal, rq, shuffle };
export type { Opt };

// ---------------------------------------------------------------------------
// Minuszeichen in Lesetexten: „-2“ → „−2“ (nur außerhalb von $…$-Formeln und nur in Textfeldern)

const TEXT_KEYS = new Set(["instruction", "hint", "explanation", "title", "text", "message", "why", "tag", "short", "next", "rule", "label"]);
/** Bindestrich vor Zahl bzw. zwischen Zahlen als Minus („x = -2“, „5 - 2“) – nicht in $…$ */
export function fixMinusText(s: string): string {
  return s.split(/(\$[^$\n]*\$)/).map((part, i) => (i % 2 ? part : part.replace(/(^|[\s(=])-(?=\d)/g, "$1−").replace(/(\d)\s-\s(\d)/g, "$1 − $2"))).join("");
}
/** wendet fixMinusText auf alle Lesetexte einer Aufgabe an (Texte in parts, Zeilen im Lösungsweg, Fehlerhinweise) */
export function deepMinus<T>(node: T): T {
  const walk = (n: unknown, key?: string): unknown => {
    if (typeof n === "string") return key && TEXT_KEYS.has(key) ? fixMinusText(n) : n;
    if (Array.isArray(n)) return n.map((x) => walk(x, key === "calc" || key === "parts" ? "text" : key));
    if (n && typeof n === "object") return Object.fromEntries(Object.entries(n as Record<string, unknown>).map(([k, v]) => [k, walk(v, k)]));
    return n;
  };
  return walk(node) as T;
}
