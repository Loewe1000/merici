// Jahrgang 12/13 · Kapitel 2 (2.5 Produktregel, 2.6 Exponentialgleichungen, 2.8 Begrenztes Wachstum): gemeinsame Bausteine
// für k12-k2b-produkt-gleichung-begrenzt.ts (Dateien util-k12-k2b-prod.ts, -elog.ts, -elog2.ts, -begr.ts, -begr2.ts).
// Siehe docs/KATALOG-KLASSE-12.md und scratchpad q/DESIGN-KAP2.md.
//
// AUSDRÜCKE (`Ex`): Anzeige (TeX), Eingabetext fürs Term-Feld (`inp`) und Zahlenwert (`f`) gehören zusammen und werden gemeinsam gebaut:
//   X, C(v), pol(p), ee(k) = e^(kx), eeOf(arg), sinE/cosE(k, r), rootX, recipX, powLin(a, b, n), eConst(r) …
//   add / sub / mul / neg / scale setzen Klammern und Vorzeichen selbst; `prodRule(u, v)` = u′v + uv′ (unvereinfacht).
//   `assertDeriv(f, d)` prüft numerisch (Differenzenquotient) – jede gebaute Ableitung wird beim Erzeugen geprüft.
// e-TERME (`EP` = Summe aus p(x)·e^(kx)): ep, epDer, epEx, epAt (Ableiten nach Produktregel, Ausklammern).
// FELDER: `T(answer, keys, mistakes)` = Term-Feld (Tasten pro Schritt gleich), nn/mis/nnR (Zahlfeld, Rundung), `chc` (Auswahl, gemischt),
//   `mathOf`, `wl` (Lösungsweg-Zeile), `S` (Schritt).
// Zahlen sind JS-Zahlen mit endlicher Dezimaldarstellung (Halbe, Viertel) bzw. Brüchen mit kleinem Nenner; alle Ausgaben laufen über nTex/nTxt/nIn.

import { formatNumber } from "../check";
import { roundTo } from "@schule/luecken/src/content/formats";
import { texNum } from "@schule/luecken/src/content/math";
import { equivalentTerms, evaluateTerm, parseTerm } from "@schule/luecken/src/content/term";
import type { Content, Inline, MathContent, Mistake, NumberGap, Rng, SelectGap, Step, TermGap } from "../types";
import {
  ALL, add as padd, at as pat, blk as blk0, coin, derive as pderive, fmt, mis, nn, pick, polyInput, polyTex, randInt, retry, sample, scale as pscale, shuffle, step as stepBase, text, wl,
  type Poly,
} from "./util-k11-k5";

export { ALL, coin, fmt, mis, nn, pick, randInt, retry, sample, shuffle, text, wl, texNum, roundTo, padd, pat, pderive, pscale, polyTex, polyInput };
export type { Poly };

// ---------------------------------------------------------------------------
// Zahlen

export const R = (v: number): number => Math.round(v * 1e9) / 1e9 + 0;
const close = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
/** endliche Dezimalzahl mit höchstens 2 Nachkommastellen? */
const dec2 = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-7;
/** Bruch p/q mit q ≤ 24 */
export function fracOf(v: number): [number, number] | null {
  for (let q = 1; q <= 24; q++) { const p = Math.round(v * q); if (Math.abs(p / q - v) < 1e-9) return [p, q]; }
  return null;
}
/** Zahl als TeX: ganz oder Dezimalzahl (≤ 2 Stellen) mit Komma, sonst Bruch */
export function nTex(v: number): string {
  if (close(v)) return texNum(Math.round(v));
  if (dec2(v)) return texNum(R(v));
  const f = fracOf(v);
  return f ? `${f[0] < 0 ? "-" : ""}\\frac{${Math.abs(f[0])}}{${f[1]}}` : texNum(R(v));
}
/** Zahl als Fließtext (Dezimalkomma, Minus „−“), Bruch als p/q */
export function nTxt(v: number): string {
  if (close(v) || dec2(v)) return fmt(v);
  const f = fracOf(v);
  return f ? `${f[0] < 0 ? "−" : ""}${Math.abs(f[0])}/${f[1]}` : fmt(v);
}
/** Zahl fürs Term-Feld: Punkt als Dezimaltrennzeichen, Bruch als p/q */
export function nIn(v: number): string {
  if (close(v)) return String(Math.round(v));
  if (dec2(v)) return String(R(v));
  const f = fracOf(v);
  return f ? `${f[0]}/${f[1]}` : String(R(v));
}
export const M = (tex: string) => `$${tex}$`;
export const minus = (s: string) => s.replace(/(^|[\s(=;,])-(?=\d)/g, "$1−");
/** Zahl in der Anzeige mit Einheit-Abstand */
export const withUnit = (v: number, unit: string) => `${fmt(v)} ${unit}`;

// ---------------------------------------------------------------------------
// Ausdrücke

export interface Ex {
  tex: string;
  inp: string;
  f: (x: number) => number;
  /** konstanter Wert (Zahl) */
  val?: number;
  /** = c · rest (rest ohne Zahlenfaktor), für schöne Produkte: 3 · (2x · e^x) = 6x e^x */
  lead?: { c: number; rest: Ex };
  /** = n / den (Bruch mit Zähler n ∈ ℤ): Produkte mit 1/(2√x), 1/x … werden zu einem Bruch */
  fr?: { n: number; den: Ex };
}

const topSum = (s: string): boolean => {
  let d = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "(") d++;
    else if (ch === ")") d--;
    else if (d === 0 && i > 0 && (ch === "+" || ch === "-")) return true;
  }
  return false;
};
const isSum = (e: Ex) => topSum(e.inp);
const isNeg = (e: Ex) => e.inp.startsWith("-");
const isConst = (e: Ex) => e.val !== undefined;
const isZero = (e: Ex) => e.val === 0;
const par = (e: Ex): Ex => ({ tex: `\\left(${e.tex}\\right)`, inp: `(${e.inp})`, f: e.f });

export const C = (v: number): Ex => ({ tex: nTex(v), inp: nIn(v), f: () => v, val: v });
export const X: Ex = { tex: "x", inp: "x", f: (x) => x };
/** Variable mit anderem Buchstaben (Zeit t …) */
export const V = (name: string): Ex => ({ tex: name, inp: name, f: (x) => x });
export const pol = (p: Poly, v = "x"): Ex => {
  const trimmed = p.length ? p : [0];
  let base: Ex = { tex: polyTex(trimmed, { v }), inp: polyInput(trimmed, { v, frac: false }), f: (x) => pat(trimmed, x) };
  // negativer Leitkoeffizient und positives Absolutglied: aufsteigend schreiben (5 − 3x, 2 + 3x − x² statt −3x + 5, −x² + 3x + 2)
  const lastC = trimmed[trimmed.length - 1];
  if (trimmed.length >= 2 && lastC < 0 && trimmed[0] > 0) {
    const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
    const parts = trimmed.map((c, i) => [c, i] as const).filter(([c]) => c !== 0).map(([c, i], k) => {
      const mag = Math.abs(c);
      const body = i === 0 ? "" : i === 1 ? v : `${v}^{${i}}`;
      const bodyIn = i === 0 ? "" : i === 1 ? v : v + String(i).split("").map((d) => SUP[Number(d)]).join("");
      const sign = c < 0 ? "-" : k > 0 ? "+" : "";
      return { tex: sign + (body && mag === 1 ? "" : nTex(mag)) + body, inp: sign + (bodyIn && mag === 1 ? "" : nIn(mag)) + bodyIn };
    });
    base = { tex: parts.map((q) => q.tex).join(""), inp: parts.map((q) => q.inp).join(""), f: base.f };
  }
  const nonzero = trimmed.map((c, i) => [c, i] as const).filter(([c]) => c !== 0);
  if (nonzero.length === 0) return { ...base, val: 0 };
  if (nonzero.length === 1 && nonzero[0][1] === 0) return { ...base, val: nonzero[0][0] };
  if (nonzero.length === 1 && Math.abs(nonzero[0][0]) !== 1) {
    const [c, i] = nonzero[0];
    const mono = trimmed.map((_, j) => (j === i ? 1 : 0));
    return { ...base, lead: { c, rest: { tex: polyTex(mono, { v }), inp: polyInput(mono, { v, frac: false }), f: (x) => pat(mono, x) } } };
  }
  return base;
};

export function neg(a: Ex): Ex {
  if (isConst(a)) return C(-a.val!);
  if (a.lead) return withCoef(-a.lead.c, a.lead.rest);
  if (isSum(a)) return { tex: `-\\left(${a.tex}\\right)`, inp: `-(${a.inp})`, f: (x) => -a.f(x) };
  if (isNeg(a)) return { tex: a.tex.replace(/^-/, ""), inp: a.inp.replace(/^-/, ""), f: (x) => -a.f(x) };
  return { tex: `-${a.tex}`, inp: `-${a.inp}`, f: (x) => -a.f(x) };
}

export function add(a: Ex, b: Ex): Ex {
  if (isZero(a)) return b;
  if (isZero(b)) return a;
  const sep = isNeg(b) ? "" : "+";
  const out: Ex = { tex: `${a.tex}${sep}${b.tex}`, inp: `${a.inp}${sep}${b.inp}`, f: (x) => a.f(x) + b.f(x) };
  if (isConst(a) && isConst(b)) out.val = a.val! + b.val!;
  return out;
}
export const sub = (a: Ex, b: Ex): Ex => add(a, neg(b));
export const sum = (...es: Ex[]): Ex => es.reduce((acc, e) => add(acc, e));

/** Bruch num/den (Anzeige \frac, Eingabe num/den) */
export function div(a: Ex, b: Ex): Ex {
  const inA = isSum(a) || isNeg(a) || /[/]/.test(a.inp) ? `(${a.inp})` : a.inp;
  const inB = /^([\w.]+|[a-z]+\([^()]*\))$/.test(b.inp) ? b.inp : b.inp.startsWith("(") && b.inp.endsWith(")") && !b.inp.slice(1, -1).includes(")") ? b.inp : `(${b.inp})`;
  return { tex: `\\frac{${a.tex}}{${b.tex}}`, inp: `${inA}/${inB}`, f: (x) => a.f(x) / b.f(x) };
}
/** n/den */
export function frEx(n: number, den: Ex): Ex {
  const body = div(C(Math.abs(n)), den);
  const e: Ex = { ...(n < 0 ? neg(body) : body), fr: { n, den } };
  return e;
}

/** c · body (body ohne Zahlenfaktor) */
function withCoef(c: number, body: Ex | null): Ex {
  if (body === null) return C(c);
  if (c === 0) return C(0);
  if (c === 1) return body;
  if (c === -1) return isSum(body) ? { tex: `-\\left(${body.tex}\\right)`, inp: `-(${body.inp})`, f: (x) => -body.f(x) } : isNeg(body) ? { tex: body.tex.replace(/^-/, ""), inp: body.inp.replace(/^-/, ""), f: body.f } : { tex: `-${body.tex}`, inp: `-${body.inp}`, f: (x) => -body.f(x) };
  const B = isSum(body) ? par(body) : body;
  const frac = !Number.isInteger(c) && !dec2(c);
  const needDot = /^\d|^\\frac/.test(B.tex) || frac;
  const tex = `${nTex(c)}${needDot ? "\\cdot " : ""}${B.tex}`;
  const inp = `${nIn(c)}${/^[a-zA-Z√(]/.test(B.inp) && !frac ? "" : "*"}${B.inp}`;
  return { tex, inp, f: (x) => c * body.f(x), lead: { c, rest: body } };
}
const split = (a: Ex): { c: number; r: Ex | null } => (isConst(a) ? { c: a.val!, r: null } : a.lead ? { c: a.lead.c, r: a.lead.rest } : isNeg(a) && !isSum(a) && !a.fr ? { c: -1, r: neg(a) } : { c: 1, r: a });

/** Produkt ohne Zahlenfaktor-Behandlung */
function mulCore(a: Ex, b: Ex): Ex {
  if (b.fr && !a.fr) return withFrac(a, b.fr.n, b.fr.den);
  if (a.fr && !b.fr) return withFrac(b, a.fr.n, a.fr.den);
  const A = isSum(a) ? par(a) : a;
  const B = isSum(b) || isNeg(b) ? par(b) : b;
  const sep = /^[\d]|^\\frac|^x/.test(B.tex) ? "\\cdot " : "\\,";
  return { tex: `${A.tex}${sep}${B.tex}`, inp: `${A.inp}*${B.inp}`, f: (x) => a.f(x) * b.f(x) };
}
function withFrac(numEx: Ex, n: number, den: Ex): Ex {
  const top = n === 1 || n === -1 ? numEx : scale(Math.abs(n), numEx);
  const body = div(top, den);
  return { ...(n < 0 ? neg(body) : body), f: (x) => (n * numEx.f(x)) / den.f(x) };
}

export function mul(a: Ex, b: Ex): Ex {
  if (isZero(a) || isZero(b)) return C(0);
  if (a.fr && isConst(b)) return frEx(a.fr.n * b.val!, a.fr.den);
  if (b.fr && isConst(a)) return frEx(b.fr.n * a.val!, b.fr.den);
  // zwei Faktoren mit Zahlenfaktor (8x · 2x e^…): als Produkt stehen lassen, nicht zusammenfassen
  if (a.lead && b.lead) return mulCore(a, b);
  const sa = split(a), sb = split(b);
  const c = sa.c * sb.c;
  const rs = [sa.r, sb.r].filter((r): r is Ex => r !== null);
  if (rs.length === 0) return C(c);
  const body = rs.length === 1 ? rs[0] : mulCore(rs[0], rs[1]);
  return withCoef(c, body);
}
export const scale = (c: number, a: Ex): Ex => mul(C(c), a);

/** Potenz a^n (n ganz) */
export function pw(a: Ex, n: number): Ex {
  if (n === 1) return a;
  if (n === 0) return C(1);
  const A = isSum(a) || isNeg(a) || /[*/]/.test(a.inp) ? par(a) : a;
  return { tex: `${A.tex}^{${n}}`, inp: `${A.inp}^${n < 0 ? `(${n})` : n}`, f: (x) => a.f(x) ** n };
}

export const expTex = (k: number, v = "x"): string => (k === 1 ? v : k === -1 ? `-${v}` : `${nTex(k)}${v}`);
export const expIn = (k: number, v = "x"): string => (k === 1 ? v : k === -1 ? `-${v}` : `${nIn(k)}${v}`);

/** e^(kx) */
export function ee(k: number, v = "x"): Ex {
  if (k === 0) return C(1);
  return { tex: `e^{${expTex(k, v)}}`, inp: /^[a-z]$/.test(expIn(k, v)) ? `e^${expIn(k, v)}` : `e^(${expIn(k, v)})`, f: (x) => Math.exp(k * x) };
}
/** e^(arg) mit beliebigem Exponenten */
export const eeOf = (arg: Ex): Ex => ({ tex: `e^{${arg.tex}}`, inp: `e^(${arg.inp})`, f: (x) => Math.exp(arg.f(x)) });
/** Konstante e^r (r Zahl): e, e^2, e^(−1) */
export function eConst(r: number): Ex {
  if (r === 0) return C(1);
  return { tex: r === 1 ? "e" : `e^{${nTex(r)}}`, inp: r === 1 ? "e" : `e^(${nIn(r)})`, f: () => Math.exp(r), val: undefined };
}
/** ln(a) für eine Zahl a > 0 */
export function lnC(a: number): Ex {
  const v = Math.log(a);
  return { tex: close(a) || dec2(a) ? `\\ln(${close(a) ? texNum(a) : `\\left(${texNum(R(a))}\\right)`})` : `\\ln\\left(${nTex(a)}\\right)`, inp: `ln(${nIn(a)})`, f: () => v };
}
const argOf = (k: number, r: number): Poly => [r, k];
export function trigE(name: "sin" | "cos", k: number, r: number): Ex {
  const arg = pol(argOf(k, r));
  const plain = k === 1 && r === 0;
  return { tex: plain ? `\\${name}(x)` : `\\${name}\\left(${arg.tex}\\right)`, inp: `${name}(${plain ? "x" : arg.inp})`, f: (x) => (name === "sin" ? Math.sin(k * x + r) : Math.cos(k * x + r)) };
}
export const sinE = (k = 1, r = 0) => trigE("sin", k, r);
export const cosE = (k = 1, r = 0) => trigE("cos", k, r);
export const rootX: Ex = { tex: "\\sqrt{x}", inp: "√x", f: (x) => Math.sqrt(x) };
/** (ax + b)^n */
export const powLin = (a: number, b: number, n: number): Ex => pw(pol([b, a]), n);

/** Ableitungs-Prüfung: Differenzenquotient an mehreren positiven Stellen */
export function assertDeriv(fn: Ex, d: Ex, label = "", xs = [0.6, 1.1, 1.9, 2.7]) {
  for (const x of xs) {
    const h = 1e-5;
    const num = (fn.f(x + h) - fn.f(x - h)) / (2 * h);
    const ex = d.f(x);
    if (!(Math.abs(num - ex) <= 1e-4 * Math.max(1, Math.abs(ex)))) throw new Error(`Ableitung falsch (${label}) bei x=${x}: ${num} statt ${ex} (${fn.inp} → ${d.inp})`);
  }
}
export function assertEq(a: Ex, b: Ex, label = "", xs = [0.6, 1.1, 1.9, 2.7]) {
  for (const x of xs) if (!(Math.abs(a.f(x) - b.f(x)) <= 1e-7 * Math.max(1, Math.abs(b.f(x))))) throw new Error(`Ausdrücke verschieden (${label}) bei x=${x}: ${a.inp} / ${b.inp}`);
}
export const differs = (a: Ex, b: Ex, xs = [0.6, 1.1, 1.9, 2.7]) => xs.some((x) => !(Math.abs(a.f(x) - b.f(x)) <= 1e-7 * Math.max(1, Math.abs(b.f(x)))));

// ---------------------------------------------------------------------------
// Faktoren und Produktregel

/** Faktor mit Ableitung (d) und – wo es eine typische Verwechslung gibt – falscher Ableitung (bad: innere Ableitung fehlt) */
export interface Fac { ex: Ex; d: Ex; bad?: Ex }

export const facPoly = (p: Poly): Fac => { const q = pderive(p); return { ex: pol(p), d: pol(q) }; };
export const facExp = (k: number): Fac => ({ ex: ee(k), d: scale(k, ee(k)), ...(k !== 1 ? { bad: ee(k) } : {}) });
export const facRoot: Fac = { ex: rootX, d: frEx(1, mul(C(2), rootX)) };
export const facRecip: Fac = { ex: frEx(1, X), d: frEx(-1, pw(X, 2)) };
export const facRecipSq: Fac = { ex: frEx(1, pw(X, 2)), d: frEx(-2, pw(X, 3)) };
export function facSin(k: number, r: number): Fac { return { ex: sinE(k, r), d: scale(k, cosE(k, r)), ...(k !== 1 ? { bad: cosE(k, r) } : {}) }; }
export function facCos(k: number, r: number): Fac { return { ex: cosE(k, r), d: scale(-k, sinE(k, r)), ...(k !== 1 ? { bad: neg(sinE(k, r)) } : {}) }; }
/** (ax + b)^n mit Kettenregel */
export function facLinPow(a: number, b: number, n: number): Fac {
  const inner = pol([b, a]);
  return { ex: pw(inner, n), d: scale(n * a, pw(inner, n - 1)), ...(a !== 1 ? { bad: scale(n, pw(inner, n - 1)) } : {}) };
}
/** e^(s·x²) (nichtlineare innere Funktion); bad = ohne die innere Ableitung */
export function facExpSq(s: number): Fac {
  const base = pol([0, 0, s]);
  const arg: Ex = Math.abs(s) === 0.5 ? { tex: `${s < 0 ? "-" : ""}\\frac{x^{2}}{2}`, inp: `${s < 0 ? "-" : ""}0.5x²`, f: base.f } : base;
  const ex = eeOf(arg);
  return { ex, d: mul(pol([0, 2 * s]), ex), bad: ex };
}
/** (x² + c)^n (nichtlineare innere Funktion); bad = ohne die innere Ableitung 2x */
export function facQuadPow(c: number, n: number): Fac {
  const inner = pol([c, 0, 1]);
  return { ex: pw(inner, n), d: mul(pol([0, 2 * n]), pw(inner, n - 1)), bad: scale(n, pw(inner, n - 1)) };
}

/** u′v + uv′ (unvereinfacht, in dieser Reihenfolge) */
export function prodRule(u: Fac, v: Fac): Ex {
  const out = add(mul(u.d, v.ex), mul(u.ex, v.d));
  assertDeriv(mul(u.ex, v.ex), out, "prodRule");
  const pi = parseTerm(out.inp, { exp: true, ln: true });
  if (pi.ok) for (const x of [0.7, 1.4, 2.2]) { const val = evaluateTerm(pi.node, { x }); if (!(Math.abs(val - out.f(x)) <= 1e-8 * Math.max(1, Math.abs(val)))) throw new Error("Zwischenzeile inkonsistent: " + out.inp); }
  return out;
}
export const prodEx = (u: Fac, v: Fac): Ex => mul(u.ex, v.ex);

// ---------------------------------------------------------------------------
// e-Terme p(x)·e^(kx)

export interface EpTerm { p: Poly; k: number }
export type EP = EpTerm[];
export const ep = (p: Poly, k: number): EP => [{ p, k }];
const clean = (p: Poly): Poly => pderive(padd(p, [0]), 0);
export function epDer(e: EP): EP {
  const out = new Map<number, Poly>();
  for (const { p, k } of e) {
    const d = k === 0 ? pderive(p) : padd(pderive(p), pscale(p, k));
    out.set(k, padd(out.get(k) ?? [0], d));
  }
  return [...out.entries()].map(([k, p]) => ({ p: clean(p), k })).filter((t) => t.p.some((c) => c !== 0));
}
export const epDerN = (e: EP, n: number): EP => { let cur = e; for (let i = 0; i < n; i++) cur = epDer(cur); return cur; };
export function epEx(e: EP): Ex {
  const parts = e.map(({ p, k }) => (k === 0 ? pol(p) : mul(pol(p), ee(k))));
  return parts.length ? sum(...parts) : C(0);
}
export const epAt = (e: EP, x: number): number => e.reduce((acc, { p, k }) => acc + pat(p, x) * Math.exp(k * x), 0);
/** p(x)·e^(kx) mit gleichem k für alle Glieder? */
export function epSingle(e: EP): EpTerm | null { return e.length === 1 ? e[0] : null; }

// ---------------------------------------------------------------------------
// Term-Feld

export interface Keys { exp?: boolean; ln?: boolean; roots?: boolean; trig?: boolean; fraction?: boolean; vars?: string[]; exact?: boolean; pi?: boolean }
export interface TMis { term: string; message: string; why?: string; next?: string; short?: string; tag?: string; rule?: string; row?: number; remark?: boolean; code?: string }

const optsOf = (keys: Keys) => ({ exp: !!keys.exp, ln: !!keys.ln });

/** Term-Feld mit gleichen Tasten (keys) für alle Felder eines Schritts; Fehler-Terme, die gleichwertig zur Lösung sind, entfallen */
export function T(answer: string, keys: Keys, mistakes: TMis[] = [], extra: Partial<TermGap> = {}): TermGap {
  const opts = optsOf(keys);
  const ans = parseTerm(answer, opts);
  if (!ans.ok) throw new Error("Term nicht lesbar: " + answer);
  const seen: string[] = [];
  const list = mistakes.filter((m) => {
    const w = parseTerm(m.term, opts);
    if (!w.ok) throw new Error("Fehler-Term nicht lesbar: " + m.term);
    if (equivalentTerms(w.node, ans.node)) return false;
    if (seen.some((s) => { const o = parseTerm(s, opts); return o.ok && equivalentTerms(o.node, w.node); })) return false;
    seen.push(m.term);
    return true;
  });
  const gap: TermGap = { gap: "term", answer, powers: true, vars: keys.vars ?? ["x"], ...(keys.exp ? { exp: true } : {}), ...(keys.ln ? { ln: true } : {}), ...(keys.roots ? { roots: true } : {}), ...(keys.trig ? { trig: true } : {}), ...(keys.pi ? { pi: true } : {}), ...(keys.fraction ? { fraction: true } : {}), ...(keys.exact ? { exact: true } : {}), ...(answer.length > 16 ? { width: 16 } : {}), ...extra };
  if (list.length) gap.mistakes = list;
  return gap;
}

/** Fehlerzeile für Term-Felder (message am Feld, why/next in der Fehlerkarte) */
export const tm = (term: string, message: string, why?: string, next?: string, short?: string, extra: Partial<TMis> = {}): TMis => ({ term, message, ...(why ? { why } : {}), ...(next ? { next } : {}), ...(short ? { short } : {}), row: 0, ...extra });

// ---------------------------------------------------------------------------
// Zahlfelder

/** Zahlfeld mit Rundungsvorgabe: answer = ungerundeter Wert */
export function nnR(answer: number, digits: number, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap {
  return nn(answer, mistakes, { round: digits, decimal: true, ...extra });
}

// ---------------------------------------------------------------------------
// Auswahl

export interface ChMis { message: string; why?: string; next?: string; short?: string; row?: number }
/**
 * Einfach- oder Mehrfachauswahl; Optionen werden gemischt (keep = Reihenfolge behalten). correct = Indizes der richtigen Optionen
 * in `options`; msgs[i] = Rückmeldung, wenn Option i (falsch) gewählt wurde (bei Mehrfachauswahl: mitgewählt; msgsMissing[i]: vergessen).
 */
export function chc(rng: Rng, options: string[], correct: number | number[], msgs: Record<number, ChMis | string> = {}, o: { multiple?: boolean; keep?: boolean; missing?: Record<number, ChMis | string> } = {}): Extract<Content, { t: "choice" }> {
  const right = Array.isArray(correct) ? correct : [correct];
  const order = o.keep ? options.map((_, i) => i) : shuffle(rng, options.map((_, i) => i));
  const pos = (orig: number) => order.indexOf(orig);
  const mistakes: NonNullable<Extract<Content, { t: "choice" }>["mistakes"]> = [];
  const norm = (m: ChMis | string): ChMis => (typeof m === "string" ? { message: m } : m);
  for (const [k, v] of Object.entries(msgs)) { const i = Number(k); if (!right.includes(i)) mistakes.push({ option: pos(i), ...norm(v) } as never); }
  for (const [k, v] of Object.entries(o.missing ?? {})) { const i = Number(k); if (right.includes(i)) mistakes.push({ option: pos(i), ...norm(v) } as never); }
  return { t: "choice", options: order.map((i) => options[i]), answer: right.map(pos).sort((a, b) => a - b), ...(o.multiple ? { multiple: true } : {}), ...(mistakes.length ? { mistakes } : {}) };
}

/** Auswahl-Lücke im Text */
export function selGap(options: string[], answer: number, msgs: Record<number, ChMis | string> = {}): SelectGap {
  const mistakes = Object.entries(msgs).filter(([k]) => Number(k) !== answer).map(([k, v]) => ({ option: Number(k), ...(typeof v === "string" ? { message: v } : v) }));
  return { gap: "select", options, answer, ...(mistakes.length ? { mistakes } : {}) };
}

// ---------------------------------------------------------------------------
// Formeln und Schritte

export const mathOf = (tex: string): MathContent => ({ t: "math", tex });
/** Formel mit Lücke(n): \slot{i} im TeX */
export const mathGap = (tex: string, ...slots: (NumberGap | SelectGap | TermGap)[]): MathContent => ({ t: "math", tex, slots });
export const S = (instruction: string, content: Content[], hint: string, explanation: string, worked: ReturnType<typeof wl>[], hintShow?: Content[]): Step => stepBase(instruction, content, hint, explanation, worked, hintShow);
/** Schritt mit zweitem Tipp (hintRetry, erscheint nach dem ersten Fehler); ohne Text bleibt der Schritt unverändert */
export const withRetry = <T extends Step>(step: T, hintRetry: string | undefined): T => (hintRetry ? { ...step, hintRetry } : step);

/** Funktionsterm als Zeile: f(x)=… */
export const fLine = (name: string, e: Ex, v = "x"): string => `${name}(${v})=${e.tex}`;

/** Wertetabelle als Inline */
export const cell = (...parts: Inline[]): Inline[] => parts;

/** Zahl mit Einheit als TeX-Text */
export const unitTex = (u: string): string => `\\,\\text{${u}}`;

export const sgnTex = (v: number): string => (v < 0 ? "-" : "+");

export { formatNumber };

/** Selbstprüfung der Generatoren: bricht mit einer Meldung ab, wenn ein berechneter Wert nicht zur Aufgabe passt */
export function ensure(cond: boolean, msg: string): void {
  if (!cond) throw new Error("Generator-Prüfung: " + msg);
}
export const near = (a: number, b: number, tol = 1e-7): boolean => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

/** lhs = tex als ausgerichtete Formel; eine lange Summe wird am mittleren Plus/Minus der obersten Ebene in zwei Zeilen geteilt (375 px) */
export function breakEq(lhs: string, tex: string, limit = 34): string {
  const plain = tex.replace(/\\[a-zA-Z]+|[{}]/g, "");
  if (plain.length <= limit) return `${lhs}=${tex}`;
  const cuts: number[] = [];
  let depth = 0;
  for (let i = 0; i < tex.length; i++) {
    if (tex.startsWith("\\left", i)) depth++;
    else if (tex.startsWith("\\right", i)) depth--;
    else if (tex[i] === "{") depth++;
    else if (tex[i] === "}") depth--;
    else if (depth === 0 && i > 0 && (tex[i] === "+" || tex[i] === "-") && tex[i - 1] !== "{") cuts.push(i);
  }
  if (!cuts.length) return `${lhs}=${tex}`;
  const mid = tex.length / 2;
  const at = cuts.reduce((b, c) => (Math.abs(c - mid) < Math.abs(b - mid) ? c : b));
  return `\\begin{aligned}${lhs}&=${tex.slice(0, at)}\\\\ &\\quad ${tex.slice(at)}\\end{aligned}`;
}


// ---------------------------------------------------------------------------
// Funktionsbuchstabe aus dem Kontext: Texte (Tipps, Fehlerkarten, Lösungswege) sagen g, h, T … statt immer f

const SKIP_KEYS = new Set(["tex", "math", "answer", "term", "equation", "interval", "options", "key", "context", "fn", "label"]);
function fnName(node: unknown): string | null {
  const texts: string[] = [];
  const walk = (n: unknown, k = ""): void => {
    if (typeof n === "string") { if (k === "tex" || k === "math") texts.push(n); }
    else if (Array.isArray(n)) n.forEach((x) => walk(x, k));
    else if (n && typeof n === "object") for (const [kk, v] of Object.entries(n)) walk(v, kk);
  };
  walk(node);
  for (const t of texts) { const m = /(?:^|[^a-zA-Z\\{])([A-Za-z])'*\((?:x|t)\)(?:=|&=)/.exec(t); if (m) return m[1]; }
  return null;
}
function renamePlain(text: string, nm: string): string {
  return text.replace(/f(?=[′″‴])/g, nm).replace(/\bf\((?=[0-9xt])/g, `${nm}(`).replace(/\bf (?=nimmt|startet|wächst|fällt|bleibt|ist |nähert|erreicht|liegt|geht|steigt|hat )/g, `${nm} `);
}
function renameDeep<T>(node: T, nm: string, key = ""): T {
  if (typeof node === "string") return (SKIP_KEYS.has(key) ? node : renamePlain(node, nm)) as unknown as T;
  if (Array.isArray(node)) return node.map((x) => renameDeep(x, nm, key)) as unknown as T;
  if (node && typeof node === "object") return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, renameDeep(v, nm, k)])) as T;
  return node;
}
/** BlockDef wie blk (util-k11-k5), aber mit dem Funktionsbuchstaben der Aufgabe in allen Fließtexten */
export function blk(id: string, gen: Parameters<typeof blk0>[1], levels?: Parameters<typeof blk0>[2]) {
  return blk0(id, (level, rng) => {
    const d = gen(level, rng);
    const nm = fnName([d.intro, d.steps]);
    return nm && nm !== "f" ? renameDeep(d, nm) : d;
  }, levels);
}
