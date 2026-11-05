// Jahrgang 12/13 · Kapitel 3.4/3.5 (Stammfunktionen, Flächen): gemeinsame Bausteine für k12-k3b-stammfunktionen-flaechen.ts (Agent B).
// Stammfunktions-Anzeige (Lösungsweg), typische Fehler beim Integrieren (aus der Rechnung erzeugt), Integral-Schreibweise, Fenster für Flächen.

import type { Content, TermGap, WorkedLine } from "../types";
import {
  collect, dFx, dTerm, fx, fxFn, fxFnOf, fxInp, fxTex, fxVal, mn, normTerm, rq, sameFn, termParts, wl, type Fx, type Term,
} from "./util-k12-k2";
import { tf, type Keys } from "./util-k12-k2a";
import { absExact, boundTex, defInt, iFx, type Bound, type DefInt, type Exact } from "./util-k12-k3";

export { tf };
export type { Keys };

// ---------------------------------------------------------------------------
// Tastensätze (je Block für ALLE Felder gleich: die Tasten verraten nichts)

export const K_POT: Keys = { powers: true, fraction: true };
export const K_GRUND: Keys = { exp: true, trig: true, powers: true, fraction: true };
export const K_WURZEL: Keys = { roots: true, powers: true, fraction: true };
export const K_LIN_POT: Keys = { roots: true, powers: true, fraction: true };
export const K_LIN_ET: Keys = { exp: true, trig: true, pi: true, powers: true, fraction: true };
export const K_ALL: Keys = { exp: true, trig: true, pi: true, roots: true, powers: true, fraction: true };
export const K_LN: Keys = { ln: true, exp: true, powers: true, fraction: true };

/** Tasten passend zum Integranden (und ggf. zu π-Grenzen): nur was vorkommt, in allen Feldern eines Schritts gleich */
export function keysOf(f: Fx, bounds: Bound[] = []): Keys {
  const k: Keys = { powers: true, fraction: true };
  if (f.some((t) => t.u === "exp")) k.exp = true;
  if (f.some((t) => t.u === "sin" || t.u === "cos")) k.trig = true;
  if (f.some((t) => t.u === "pow" && (Math.abs(t.n - 0.5) < 1e-9 || Math.abs(t.n + 0.5) < 1e-9))) k.roots = true;
  if (bounds.some((b) => b.kind === "pi")) k.pi = true;
  return k;
}

/** Funktionsname → Stammfunktionsname (f → F) */
export const bigName = (name: string): string => name.toUpperCase();

// ---------------------------------------------------------------------------
// Anzeige

/** Anzahl angezeigter Summanden (mit Vorzeichen) */
export const partCount = (f: Fx): number => f.flatMap((t) => termParts(t)).length;
/** Integrand als TeX: Summe/Differenz in Klammern */
export const integrand = (f: Fx): string => (partCount(f) > 1 ? `\\left(${fxTex(f, { sty: "frac" })}\\right)` : fxTex(f, { sty: "frac" }));
/** ∫ₐᵇ f(x) dx als TeX (Funktionsterm ausgeschrieben) */
export const intTex = (f: Fx, a: Bound, b: Bound, vn = "x"): string => `\\int_{${boundTex(a)}}^{${boundTex(b)}} ${integrand(f)}\\,\\mathrm{d}${vn}`;
/** ∫ₐᵇ f(x) dx mit Funktionsname */
export const intName = (name: string, a: Bound | string, b: Bound | string): string => `\\int_{${typeof a === "string" ? a : boundTex(a)}}^{${typeof b === "string" ? b : boundTex(b)}} ${name}(x)\\,\\mathrm{d}x`;
/** Klammer um negative Einsetzwerte */
export const tp = (tex: string): string => (tex.startsWith("-") ? `\\left(${tex}\\right)` : tex);

// ---------------------------------------------------------------------------
// Lösungsweg: Stammfunktion Glied für Glied

const monoms = (t: Term): { c: number; j: number }[] => t.m.map((a, j) => ({ c: t.c * a, j })).filter((p) => p.c !== 0);
const cTex = (c: number): string => { const r = rq(c); if (Math.abs(r) === 1) return ""; const f = fracOfLocal(Math.abs(r)); return f ? `\\frac{${f[0]}}{${f[1]}}` : String(Math.abs(r)).replace(".", "{,}"); };
function fracOfLocal(v: number): [number, number] | null {
  for (let q = 2; q <= 24; q++) { const p = Math.round(v * q); if (Math.abs(p / q - v) < 1e-9) return [p, q]; }
  return null;
}
const absCoef = (c: number): string => (Number.isInteger(rq(Math.abs(c))) ? String(Math.abs(rq(c))) : fracOfLocal(Math.abs(rq(c))) ? cTex(c) : String(Math.abs(rq(c))).replace(".", "{,}"));
const cdot = (c: number): string => (Math.abs(rq(c)) === 1 ? "" : `${absCoef(c)}\\cdot `);

/** Zwischenzeile (unvereinfacht) der Stammfunktion eines Glieds: Teile mit Vorzeichen */
export function antiParts(t0: Term): { neg: boolean; tex: string }[] {
  const t = normTerm(t0);
  if (!t) return [];
  if (t.u === "poly") {
    return monoms(t).map(({ c, j }) => {
      const body = j === 0 ? "x" : `\\frac{x^{${j + 1}}}{${j + 1}}`;
      return { neg: c < 0, tex: j === 0 ? `${Math.abs(rq(c)) === 1 ? "" : absCoef(c)}x` : `${cdot(c)}${body}` };
    });
  }
  const k = t.v[1] ?? 1;
  const kTex = rq(k) === 1 ? "" : `\\frac{1}{${rq(k) < 0 ? `-${absCoef(k)}` : absCoef(k)}}\\cdot `;
  const base = (tt: Term): string => fxTex(fx({ ...tt, c: 1, neg: "pow" }));
  const c = t.c;
  const neg = c < 0;
  if (t.u === "pow" && Math.abs(t.n + 1) < 1e-9) {
    const iv = fxTex(fx({ ...t, u: "ln", c: 1, n: 1 }));
    return [{ neg, tex: `${cdot(c)}${kTex}${iv}` }];
  }
  if (t.u === "pow") {
    const n1 = t.n + 1;
    const pw = base({ ...t, n: n1 });
    const nTex = Number.isInteger(n1) ? String(n1) : `${n1 < 0 ? "-" : ""}\\frac{${fracOfLocal(Math.abs(n1))![0]}}{${fracOfLocal(Math.abs(n1))![1]}}`;
    return [{ neg, tex: `${cdot(c)}${kTex}\\frac{${pw}}{${nTex}}` }];
  }
  const inner = fxTex(fx({ ...t, c: 1 }));
  if (t.u === "exp") return [{ neg, tex: `${cdot(c)}${kTex}${inner}` }];
  if (t.u === "sin") return [{ neg, tex: `${cdot(c)}${kTex}\\left(-${fxTex(fx({ ...t, u: "cos", c: 1 }))}\\right)` }];
  if (t.u === "cos") return [{ neg, tex: `${cdot(c)}${kTex}${fxTex(fx({ ...t, u: "sin", c: 1 }))}` }];
  if (t.u === "ln") return [{ neg, tex: `${cdot(c)}${kTex}${inner}` }];
  return [];
}
/** Zwischenzeile der Stammfunktion der Summe */
export function antiMid(f: Fx): string {
  const parts = f.flatMap(antiParts);
  return parts.map((p, i) => (p.neg ? "-" : i > 0 ? "+" : "") + p.tex).join("");
}

/** negative Exponenten als Bruch anzeigen (auch wenn f in Potenzschreibweise steht) */
export const fracStyle = (F: Fx): Fx => F.map((t) => ({ ...t, neg: "frac" as const }));

/** Lösungsweg „Stammfunktion bilden“ + „Probe“ (zwei Zeilen) */
export function workedAnti(f: Fx, name = "f", o: { ln?: boolean; domain?: string; extra?: WorkedLine[] } = {}): WorkedLine[] {
  const F = fracStyle(iFx(f, { ln: o.ln }));
  const N = bigName(name);
  const mid = antiMid(f);
  const res = fxTex(F, { sty: "frac" });
  const lines = [`${N}(x)&=${mid}`];
  if (mid !== res) lines.push(`&=${res}`);
  const hasInner = f.some((t) => t.u !== "poly" && !(t.v[1] === 1 && (t.v[0] ?? 0) === 0 && !t.pi));
  const hasLn = f.some((t) => t.u === "pow" && Math.abs(t.n + 1) < 1e-9);
  const text = hasLn
    ? "1/(ax + b) wird zu (1/a) · ln(ax + b); die übrigen Glieder wie gewohnt einzeln integrieren."
    : hasInner
    ? "Jedes Glied einzeln: Stammfunktion der äußeren Funktion bilden und durch die Ableitung der inneren Funktion teilen."
    : "Jedes Glied einzeln: Exponent um 1 erhöhen und durch den neuen Exponenten teilen.";
  const kinds = new Set(f.map((x) => x.u));
  const rules: string[] = [];
  if (kinds.has("poly") || kinds.has("pow")) rules.push(hasInner ? "Potenzen: Hochzahl um 1 erhöhen, durch die neue Hochzahl und die innere Ableitung teilen" : "Potenzen: Hochzahl um 1 erhöhen und durch die neue Hochzahl teilen");
  if (kinds.has("exp")) rules.push(hasInner ? "e^(kx+r): durch k teilen" : "Stammfunktion von eˣ ist eˣ");
  if (kinds.has("sin")) rules.push(hasInner ? "sin: −cos, durch die innere Ableitung teilen" : "Stammfunktion von sin(x) ist −cos(x)");
  if (kinds.has("cos")) rules.push(hasInner ? "cos: sin, durch die innere Ableitung teilen" : "Stammfunktion von cos(x) ist sin(x)");
  const textB = hasLn ? text : rules.length > 1 || kinds.has("exp") || kinds.has("sin") || kinds.has("cos") ? `Jedes Glied einzeln: ${rules.join("; ")}.` : text;
  const d = dFx(F);
  const out: WorkedLine[] = [wl("Stammfunktion bilden", textB, `\\begin{aligned}${lines.join("\\\\")}\\end{aligned}`)];
  out.push(wl("Probe durch Ableiten", "Die Ableitung der Stammfunktion muss wieder die gegebene Funktion ergeben.", `${N}'(x)=${fxTex(d, { sty: "frac" })}=${name}(x)`));
  if (o.domain) out.push(wl("Definitionsbereich", "Das Argument des Logarithmus muss positiv sein.", o.domain));
  if (o.extra) out.push(...o.extra);
  return out;
}

// ---------------------------------------------------------------------------
// Typische Fehler beim Integrieren (aus der Rechnung erzeugt, nie fester Text)

export type AKind = "no-n1" | "mul-n1" | "ln-drop" | "no-k" | "mul-k" | "sign-k" | "trig-sign" | "deriv" | "drop";
export interface WrongAnti { fx: Fx; kind: AKind; idx: number; inp: string }
interface KindInfo { message: string; tag: string; rule: string; next: string; short: string; code: string; why: (a: { slope?: number; exp?: number; dInp: string; fInp: string }) => string }
export const A_INFO: Record<AKind, KindInfo> = {
  "no-n1": { message: "Beim Integrieren wird durch den neuen Exponenten geteilt.", tag: "nicht durch neuen Exponenten geteilt", rule: "Beim Integrieren wird der Exponent um 1 erhöht und durch den neuen Exponenten geteilt.", next: "Teile deinen Term durch den neuen Exponenten und prüfe durch Ableiten.", short: "Durch den neuen Exponenten teilen.", code: "stammf.exponent-teilen", why: ({ dInp, fInp }) => `Leite deine Funktion ab: Du erhältst ${dInp} statt ${fInp}.` },
  "mul-n1": { message: "Durch einen Bruch teilen heißt mit dem Kehrwert malnehmen.", tag: "Bruch als Divisor falsch", rule: "Durch einen Bruch teilen heißt mit dem Kehrwert malnehmen.", next: "Ersetze das Teilen durch den Exponenten-Bruch durch eine Multiplikation mit dem Kehrwert.", short: "Durch den Exponenten-Bruch teilen = mit dem Kehrwert malnehmen.", code: "stammf.bruch-divisor", why: ({ dInp, fInp }) => `Die Probe zeigt es: Abgeleitet ergibt deine Funktion ${dInp} statt ${fInp}.` },
  "ln-drop": { message: "Auch zu 1/x gehört eine Stammfunktion: ln(x).", tag: "ln-Summand vergessen", rule: "Die Stammfunktion von 1/x ist ln(x) (für x > 0).", next: "Ergänze den ln-Summanden und prüfe durch Ableiten.", short: "Stammfunktion von 1/x ist ln(x).", code: "stammf.ln-fehlt", why: ({ dInp, fInp }) => `Abgeleitet ergibt deine Funktion ${dInp} statt ${fInp}.` },
  "no-k": { message: "Die innere Funktion ist linear: Du musst durch ihre Ableitung teilen.", tag: "nicht durch innere Ableitung geteilt", rule: "Bei linearer innerer Funktion wird zusätzlich durch die innere Ableitung geteilt.", next: "Teile deinen Term durch die Zahl vor x und prüfe durch Ableiten.", short: "Durch die innere Ableitung teilen.", code: "stammf.innere-fehlt", why: ({ slope, dInp, fInp }) => `Beim Ableiten kommt der Faktor ${mn(String(slope).replace(".", ","))} dazu (Kettenregel): Du erhältst ${dInp} statt ${fInp}.` },
  "mul-k": { message: "Beim Integrieren teilst du durch die innere Ableitung, du multiplizierst nicht.", tag: "mit innerer Ableitung multipliziert", rule: "Beim Integrieren wird durch die innere Ableitung geteilt, nicht mit ihr multipliziert.", next: "Teile deinen Term durch die innere Ableitung und prüfe durch Ableiten.", short: "Teilen, nicht mal nehmen.", code: "stammf.innere-multipliziert", why: ({ dInp, fInp }) => `Die Probe zeigt es: Abgeleitet ergibt sich ${dInp} statt ${fInp}.` },
  "sign-k": { message: "Die innere Ableitung ist negativ: Du teilst durch eine negative Zahl.", tag: "Vorzeichen der inneren Ableitung", rule: "Die innere Ableitung gehört mit ihrem Vorzeichen in den Nenner.", next: "Teile durch die negative innere Ableitung und prüfe das Vorzeichen durch Ableiten.", short: "Das Vorzeichen der inneren Ableitung gehört dazu.", code: "stammf.innere-vorzeichen", why: ({ slope }) => `Die innere Ableitung ist ${mn(String(slope).replace(".", ","))}, das Minus bleibt im Ergebnis.` },
  "trig-sign": { message: "Prüfe das Vorzeichen: (cos(x))′ = −sin(x) und (sin(x))′ = cos(x).", tag: "Vorzeichen bei sin/cos", rule: "Stammfunktion von sin(x) ist −cos(x), von cos(x) ist sin(x).", next: "Drehe das Vorzeichen des sin- bzw. cos-Glieds um und prüfe durch Ableiten.", short: "Stammfunktion von sin ist −cos, von cos ist sin.", code: "stammf.trig-vorzeichen", why: ({ dInp, fInp }) => `Abgeleitet ergibt deine Funktion ${dInp} statt ${fInp}.` },
  deriv: { message: "Ein Summand wurde abgeleitet statt integriert. Gesucht ist eine Funktion, deren Ableitung die gegebene Funktion ist.", tag: "abgeleitet statt integriert", rule: "Integrieren ist die Umkehrung des Ableitens: Der Exponent wird um 1 erhöht.", next: "Bilde die Stammfunktion statt der Ableitung und prüfe durch Ableiten.", short: "Integrieren ist das Gegenteil von Ableiten.", code: "stammf.abgeleitet", why: () => "Beim Integrieren wird der Exponent um 1 erhöht, nicht verringert." },
  drop: { message: "Auch ein konstanter Summand hat eine Stammfunktion.", tag: "konstanten Summanden vergessen", rule: "Auch eine Konstante c hat die Stammfunktion c · x.", next: "Integriere den konstanten Summanden mit.", short: "Stammfunktion von c ist c · x.", code: "stammf.konstante-integrieren", why: ({ dInp, fInp }) => `Abgeleitet ergibt deine Funktion ${dInp} statt ${fInp}.` },
};

const nice = (v: number): boolean => { for (let q = 1; q <= 24; q++) if (Math.abs(v * q - Math.round(v * q)) < 1e-9) return true; return false; };
const CMP = [0.7, -1.3, 2.9, -3.7, 1.9, 5.3, -0.45, 3.35, 0.35, 4.1];
const slopeOf = (t: Term): number => (t.v[1] ?? 1);
/** alle Stammfunktions-Fehler zu f: je Glied und Fehlerart; nicht gleichwertig (Ableitung ≠ f), paarweise verschieden */
export function wrongAnti(f: Fx, kinds?: AKind[], opts: { sty?: "frac" | "auto"; ln?: boolean } = {}): WrongAnti[] {
  const out: WrongAnti[] = [];
  const o = { sty: opts.sty ?? "frac" } as const;
  const correct = iFx(f, { ln: opts.ln });
  const seen = new Set<string>([fxInp(correct, o)]);
  f.forEach((t, idx) => {
    const parts = iFx([t], { ln: opts.ln });
    const k = slopeOf(t);
    const cands: [AKind, Term[]][] = [];
    const scaleAll = (s: number) => parts.map((p) => ({ ...p, c: p.c * s }));
    if (t.u === "poly") {
      const hi = Math.max(...t.m.map((a, j) => (a !== 0 ? j : 0)));
      if (hi >= 1) cands.push(["no-n1", [{ ...t, c: 1, m: [0, ...t.m.map((a) => a * t.c)] }]]);
      if (hi === 0) cands.push(["drop", [t]]);
      cands.push(["deriv", dTerm(t)]);
    } else {
      if (t.u === "pow") {
        const n1 = t.n + 1;
        if (Math.abs(n1) < 1e-9) cands.push(["ln-drop", []]);
        else {
          if (Math.abs(n1 - 1) > 1e-9) cands.push(["no-n1", scaleAll(n1)]);
          if (!Number.isInteger(n1)) cands.push(["mul-n1", scaleAll(n1 * n1)]);
        }
      }
      if (Math.abs(Math.abs(k) - 1) > 1e-9) {
        cands.push(["no-k", scaleAll(k)]);
        cands.push(["mul-k", scaleAll(k * k)]);
      }
      if (k < 0) cands.push(["sign-k", scaleAll(-1)]);
      if (t.u === "sin" || t.u === "cos") cands.push(["trig-sign", scaleAll(-1)]);
      cands.push(["deriv", dTerm(t)]);
    }
    const sigOf = (repl: Term[]): string => {
      const list: Term[] = [];
      f.forEach((g, j) => { if (j === idx) list.push(...repl); else list.push(...iFx([g], { ln: opts.ln })); });
      const w = collect(fx(...list));
      return w.length ? fxInp(w, o) : "";
    };
    const count = new Map<string, number>();
    for (const [, repl] of cands) { const sg = sigOf(repl); count.set(sg, (count.get(sg) ?? 0) + 1); }
    for (const [kind, repl] of cands) {
      if (kinds && !kinds.includes(kind)) continue;
      if ((count.get(sigOf(repl)) ?? 0) > 1) continue;
      const list: Term[] = [];
      f.forEach((g, j) => { if (j === idx) list.push(...repl); else list.push(...iFx([g], { ln: opts.ln })); });
      const w = collect(fx(...list));
      if (!w.length) continue;
      const inp = fxInp(w, o);
      if (seen.has(inp)) continue;
      // Ableitung der falschen Funktion darf f nicht ergeben (sonst richtig bis auf Konstante)
      if (sameFn(fxFnOf(dFx(w)), fxFnOf(f), [0.45, 0.8, 1.35, 1.9, 2.6, 3.3, 4.1, -0.65, -1.4])) continue;
      // bis auf Konstante gleich der Lösung oder einem früheren Fehlterm → verwerfen
      const same0 = (a: Fx, b: Fx): boolean => { let c: number | null = null, n = 0; for (const x of CMP) { const d = fxVal(a, x) - fxVal(b, x); if (!Number.isFinite(d)) continue; if (c === null) c = d; else if (Math.abs(d - c) > 1e-7 * Math.max(1, Math.abs(c))) return false; n++; } return n >= 3; };
      if (same0(w, correct) || out.some((q) => same0(q.fx, w))) continue;
      seen.add(inp);
      out.push({ fx: w, kind, idx, inp });
    }
  });
  return out;
}

/** Fehler-Hinweise für ein Term-Feld der Stammfunktion (höchstens max, möglichst verschiedene Fehlerarten) */
export function antiMistakes(f: Fx, max = 4, kinds?: AKind[], row = 0, opts: { ln?: boolean } = {}): NonNullable<TermGap["mistakes"]> {
  const all = wrongAnti(f, kinds, opts);
  const byKind = new Map<string, WrongAnti[]>();
  for (const w of all) byKind.set(w.kind, [...(byKind.get(w.kind) ?? []), w]);
  const picked: WrongAnti[] = [];
  for (const list of byKind.values()) if (picked.length < max) picked.push(list[Math.floor(list.length / 2)] ?? list[0]);
  return picked.map((w) => {
    const info = A_INFO[w.kind];
    const t = f[w.idx];
    const dW = dFx(w.fx);
    const niceD = dW.every((q) => nice(q.c) && q.m.every((a) => nice(a)));
    const dInp = niceD ? mn(fxInp(dW, { sty: "frac" })) : "eine Funktion mit falschem Faktor";
    const fInp = mn(fxInp(f, { sty: "frac" }));
    const slope = rq(slopeOf(t));
    return { term: w.inp, message: info.message, why: info.why({ slope, dInp, fInp }), tag: info.tag, rule: info.rule, next: info.next, short: info.short, code: info.code, row };
  });
}

/** Term-Feld für die Stammfunktion von f (bis auf Konstante), mit typischen Fehlern */
export function antiField(f: Fx, keys: Keys, opts: { max?: number; kinds?: AKind[]; ln?: boolean; width?: number } = {}): TermGap {
  const F = fracStyle(iFx(f, { ln: opts.ln }));
  return tf(fxInp(F, { sty: "frac" }), keys, antiMistakes(f, opts.max ?? 4, opts.kinds, 0, { ln: opts.ln }), { upToConstant: true, ...(opts.width ? { width: opts.width } : {}) });
}

/** Funktionsvorschrift (coord) */
export const fnOfFx = (f: Fx): string => fxFn(f);
export { fxFnOf };
export type { Exact, DefInt };
export { absExact, defInt };

// ---------------------------------------------------------------------------
// Fenster für Flächenbilder (Grenzen, Nullstellen, Schnittstellen im Fenster; y-Grenzen auf Achsenschritt)

export interface AreaWin { xMin: number; xMax: number; yMin: number; yMax: number; xStep?: number; yStep?: number }
/** Fenster, das alle x-Stellen (Grenzen, Nullstellen, Schnittstellen) und den sichtbaren Teil der Graphen enthält */
export function areaWindow(o: { xs: number[]; fns: ((x: number) => number)[]; ys?: number[]; cap?: number; padX?: number }): AreaWin {
  const padX = o.padX ?? 1;
  let xMin = Math.floor(Math.min(...o.xs)) - padX;
  let xMax = Math.ceil(Math.max(...o.xs)) + padX;
  while (xMax - xMin < 6) { if ((xMax - xMin) % 2) xMax++; else xMin--; }
  const ys: number[] = [0, ...(o.ys ?? [])];
  const cap = o.cap ?? 12;
  for (const f of o.fns) for (let i = 0; i <= 120; i++) { const y = f(xMin + ((xMax - xMin) * i) / 120); if (Number.isFinite(y)) ys.push(Math.max(-cap, Math.min(cap, y))); }
  let yMin = Math.floor(Math.min(...ys) - 0.6);
  let yMax = Math.ceil(Math.max(...ys) + 0.6);
  while (yMax - yMin < 4) { if ((yMax - yMin) % 2) yMax++; else yMin--; }
  const fit = (lo: number, hi: number) => {
    const span = hi - lo;
    const step = span > 24 ? 5 : span > 12 ? 2 : 1;
    return { lo: Math.floor(lo / step) * step, hi: Math.ceil(hi / step) * step, step: step === 1 ? undefined : step };
  };
  const fxw = fit(xMin, xMax), fyw = fit(yMin, yMax);
  return { xMin: fxw.lo, xMax: fxw.hi, yMin: fyw.lo, yMax: fyw.hi, ...(fxw.step ? { xStep: fxw.step } : {}), ...(fyw.step ? { yStep: fyw.step } : {}) };
}
/** ein Koordinatensystem mit Graphen und Flächen */
export function areaCoord(w: AreaWin, graphs: { fn: string; label?: string; color?: "accent" | "coral" | "muted"; dashed?: boolean }[], areas: { fn: string; g?: string; from: number; to: number; sign?: "auto" | "pos" | "neg"; label?: string }[], extra: Record<string, unknown> = {}): Content {
  return { t: "coord", ...w, graphs, areas, ...extra } as Content;
}
