// Jahrgang 12/13 · Kapitel 2 (Verknüpfung von Funktionen und Wachstum): gemeinsame Helfer für k12-k2a, -k2b, -k2c.
// Siehe scratchpad q/DESIGN-KAP2.md, Abschnitt 0.3. Erweiterungen NUR additiv am Dateiende (neue Exporte), nie Signaturen ändern.
//
// §1 Rationales und exakte Konstanten (rq, qTex, qInp, eConst, lnConst, exSum …)
// §2 Terme als Summe von Gliedern c · m(x) · U(v(x)) (Term, Fx): Anzeige (TeX, Term-Feld-Text, coord), Wert, Ableitung (dTerm, dFx),
//    EP-Schnittstelle (ep, epDerive …) und Rückwärts-Bau (buildExtremum …)
// §3 Prüf- und Anzeigehelfer (numDeriv, windowFor, distinctOptions, noRootOnEdge, nonConstant)
// §4 Kontexte (Struktur) und Fehlerbausteine

export {
  fmt, mk, num, nz, pick, randInt, sample, coin, retry, r6, same, isWhole, decimals, t, tx, tp, txp, M, mis, step, text, wl, sel, shuffle, mathOf, coord, card,
  type Coord, type Draft, type Win, LETTERS,
} from "./util-k11-k4a";
export { add as pAdd, at as pAt, derive as pDerive, fromRoots, mul as pMul, scale as pScale, sub as pSub, trim as pTrim, degree, type Poly, polyTex, polyInput, polyFn } from "./util-k11-poly";

import { at as pAtV, derive as pDeriveV, mul as pMulV, scale as pScaleV, add as pAddV, trim as pTrimV, ratio, type Poly } from "./util-k11-poly";
import type { Content, Rng, TermGap } from "../types";
import { shuffle as shuffleR } from "./util-k11-k4a";

// ===========================================================================
// §1 Rationales und exakte Konstanten

/** Eulersche Zahl in TeX (aufrechtes e) */
export const E_TEX = "\\mathrm{e}";
const EPS = 1e-9;
/** nahe an p/q (q ≤ 24) → genau dieser Wert (1/3 · 3 wird 1), sonst auf 6 Stellen gerundet */
export function rq(v: number): number {
  if (!Number.isFinite(v)) return v;
  if (Math.abs(v) < EPS) return 0;
  for (let q = 1; q <= 24; q++) {
    const p = Math.round(v * q);
    if (Math.abs(p / q - v) < 1e-9 * Math.max(1, Math.abs(v))) return p / q;
  }
  return Math.round(v * 1e6) / 1e6 + 0;
}
/** Bruch p/q (q > 1, q ≤ 24) von |v|, sonst null */
export function fracOf(v: number): [number, number] | null {
  const r = ratio(Math.abs(rq(v)), 24);
  return r && r[1] > 1 ? r : null;
}
/** Anzahl Nachkommastellen (nach rq), −1 = nicht abbrechend */
function decPlaces(v: number): number {
  const a = Math.abs(rq(v));
  for (let d = 0; d <= 4; d++) if (Math.abs(a * 10 ** d - Math.round(a * 10 ** d)) < 1e-9) return d;
  return -1;
}
/** "auto": ganze Zahl bzw. Dezimalzahl mit höchstens einer Nachkommastelle, sonst Bruch; "frac": Bruch wo möglich; "dec": Dezimalzahl wo möglich */
export type NumSty = "auto" | "frac" | "dec";
const useFrac = (v: number, sty: NumSty): boolean => {
  const f = fracOf(v);
  if (!f) return false;
  if (sty === "frac") return true;
  if (sty === "dec") return decPlaces(v) < 0 || decPlaces(v) > 3;
  return decPlaces(v) < 0 || decPlaces(v) > 1;
};
const decTex = (a: number): string => { const [i, d] = String(rq(a)).split("."); return i + (d ? "{,}" + d : ""); };
const decInp = (a: number): string => String(rq(a)).replace(".", ",");

/** Betrag als TeX: 2, 0{,}5, \frac{1}{3} */
export function absTex(v: number, sty: NumSty = "auto"): string {
  const f = useFrac(v, sty) ? fracOf(v) : null;
  return f ? `\\frac{${f[0]}}{${f[1]}}` : decTex(Math.abs(v));
}
/** Betrag als Term-Feld-Text: 2, 0,5, 1/3 */
export function absInp(v: number, sty: NumSty = "auto"): string {
  const f = useFrac(v, sty) ? fracOf(v) : null;
  return f ? `${f[0]}/${f[1]}` : decInp(Math.abs(v));
}
/** mit Vorzeichen (TeX, Minus als „-“) */
export const qTex = (v: number, sty: NumSty = "auto"): string => (rq(v) < 0 ? "-" : "") + absTex(v, sty);
/** mit Vorzeichen (Term-Feld-Text) */
export const qInp = (v: number, sty: NumSty = "auto"): string => (rq(v) < 0 ? "-" : "") + absInp(v, sty);
/** TeX in Klammern, wenn negativ */
export const qTexP = (v: number, sty: NumSty = "auto"): string => (rq(v) < 0 ? `\\left(${qTex(v, sty)}\\right)` : qTex(v, sty));
/** Term-Feld-Text in Klammern, wenn negativ oder Bruch */
export const qInpP = (v: number, sty: NumSty = "auto"): string => (rq(v) < 0 || fracOf(v) && useFrac(v, sty) ? `(${qInp(v, sty)})` : qInp(v, sty));
/** Fließtext (nicht in Formeln): −1/2, 0,5, 3 */
export const qText = (v: number, sty: NumSty = "auto"): string => qInp(v, sty).replace(/-/g, "−");
/** Text mit Minus „−“ statt „-“ */
export const mn = (s: string | number): string => String(s).replace(/-/g, "−");
/** hochgestellte Ziffern */
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const sup = (n: number): string => (n < 0 ? "⁻" : "") + String(Math.abs(n)).split("").map((d) => SUP[Number(d)]).join("");

// ---- exakte Konstanten ----

/** exakter Wert: Anzeige (TeX), Eingabe (Term-Feld, ohne Variable) und Zahlenwert */
export interface Exact { tex: string; inp: string; val: number }

const wrapIf = (s: string, cond: boolean) => (cond ? `(${s})` : s);

/** c · e^r mit rationalem c und r: `2e`, `\frac{2}{e}`, `3e^{2}`, `e^{-2}`-Anzeige als Bruch */
export function eConst(c: number, r: number): Exact {
  c = rq(c); r = rq(r);
  const val = c * Math.exp(r);
  if (c === 0) return { tex: "0", inp: "0", val: 0 };
  const sign = c < 0 ? "-" : "";
  const f = fracOf(c);
  const cd = f ? f[1] : 1;
  const ct = f ? (f[0] === 1 ? "" : String(f[0])) : Math.abs(c) === 1 ? "" : decTex(Math.abs(c));
  const ci = f ? (f[0] === 1 ? "" : String(f[0])) : Math.abs(c) === 1 ? "" : decInp(Math.abs(c));
  // Betrag von r als e-Potenz
  const ePow = (a: number) => (a === 1 ? { tex: E_TEX, inp: "e" } : { tex: `${E_TEX}^{${absTex(a)}}`, inp: `e^(${absInp(a)})` });
  const pos = r > 0 ? ePow(r) : null;
  const negE = r < 0 ? ePow(-r) : null;
  const numT = ct + (pos?.tex ?? "");
  const numI = ci + (pos?.inp ?? "");
  const denParts = [cd > 1 ? String(cd) : "", negE?.tex ?? ""].filter(Boolean);
  const denPartsI = [cd > 1 ? String(cd) : "", negE?.inp ?? ""].filter(Boolean);
  if (!denParts.length) return { tex: sign + (numT || "1"), inp: sign + (numI || "1"), val };
  return {
    tex: `${sign}\\frac{${numT || "1"}}{${denParts.join("")}}`,
    inp: `${sign}${numI || "1"}/${wrapIf(denPartsI.join(""), denPartsI.length > 1)}`,
    val,
  };
}

/** TeX/Eingabe von ln a (a rational > 0): `\ln 3`, `ln(3)` */
export const lnTex = (a: number): string => { const f = fracOf(a); return f ? `\\ln\\frac{${f[0]}}{${f[1]}}` : `\\ln(${decTex(a)})`; };
export const lnInp = (a: number): string => `ln(${absInp(a, "frac")})`;

/** c · ln a: `2\ln 3`, `\frac{\ln 2}{2}`, `-\ln 3` */
export function lnConst(c: number, a: number): Exact {
  c = rq(c);
  const val = c * Math.log(a);
  if (c === 0) return { tex: "0", inp: "0", val: 0 };
  const sign = c < 0 ? "-" : "";
  const f = fracOf(c);
  const cn = f ? f[0] : Math.abs(c);
  const cd = f ? f[1] : 1;
  const coefT = f ? (cn === 1 ? "" : String(cn)) : Math.abs(c) === 1 ? "" : decTex(Math.abs(c));
  const coefI = f ? (cn === 1 ? "" : String(cn)) : Math.abs(c) === 1 ? "" : decInp(Math.abs(c));
  if (cd === 1) return { tex: `${sign}${coefT}${lnTex(a)}`, inp: `${sign}${coefI}${lnInp(a)}`, val };
  return { tex: `${sign}\\frac{${coefT}${lnTex(a)}}{${cd}}`, inp: `${sign}${coefI}${lnInp(a)}/${cd}`, val };
}

/** Summe exakter Werte (Vorzeichen stecken im Anfang von tex/inp): `4-4\ln 2` */
export function exSum(...parts: Exact[]): Exact {
  // reine ganze Zahlen zusammenfassen (z. B. e⁰ = 1 und 2 → 3)
  const isInt = (p: Exact) => /^-?\d+$/.test(p.tex);
  const ints = parts.filter(isInt);
  const merged: Exact[] = ints.length > 1 ? [...parts.filter((p) => !isInt(p)), exNum(ints.reduce((a, p) => a + p.val, 0))] : [...parts];
  const list = merged.filter((p) => p.tex !== "0");
  if (!list.length) return { tex: "0", inp: "0", val: 0 };
  const join = (pick: "tex" | "inp") => list.map((p, i) => (i > 0 && !p[pick].startsWith("-") ? "+" : "") + p[pick]).join("");
  return { tex: join("tex"), inp: join("inp"), val: list.reduce((s, p) => s + p.val, 0) };
}
/** ganze oder rationale Zahl als Exact */
export const exNum = (v: number): Exact => ({ tex: qTex(v), inp: qInp(v), val: v });

// ===========================================================================
// §2 Terme: Summe von Gliedern  c · m(x) · U(v(x))
//
// Ein Glied (Term) hat den Zahlenfaktor c, einen Polynomfaktor m(x), eine äußere Funktion U (poly = nur c·m(x), pow = Potenz v^n,
// exp = e^v, sin, cos, ln) und die innere Funktion v(x) (Poly, Koeffizienten aufsteigend; bei sin/cos zusätzlich + pi·π).
// Alles (Anzeige als TeX und als Term-Feld-Text, Vorschrift für coord, Wert, Ableitung) entsteht aus demselben Objekt, so stimmen
// Aufgabe, Lösung und Lösungsweg immer überein. Die Ableitung wird symbolisch gebildet (Produkt- und Kettenregel), nie numerisch.

export type Outer = "poly" | "pow" | "exp" | "sin" | "cos" | "ln";
export interface Term {
  /** Zahlenfaktor (rational, mit Vorzeichen) */
  c: number;
  /** Polynomfaktor m(x), Standard [1] */
  m: Poly;
  u: Outer;
  /** Exponent bei pow: ganz oder ±½ */
  n: number;
  /** innere Funktion v(x) (Standard x); bei sin/cos kommt pi·π dazu */
  v: Poly;
  pi: number;
  /** negative Exponenten als Bruch (Standard) oder als Potenz (…)⁻ⁿ */
  neg: "frac" | "pow";
}
export type Fx = Term[];

const ONE: Poly = [1];
const X: Poly = [0, 1];
const isConst = (p: Poly): boolean => pTrimV(p).length === 1;
const isX = (p: Poly): boolean => { const t = pTrimV(p); return t.length === 2 && t[0] === 0 && t[1] === 1; };
const isOne = (p: Poly): boolean => { const t = pTrimV(p); return t.length === 1 && t[0] === 1; };
const isZero = (p: Poly): boolean => { const t = pTrimV(p); return t.length === 1 && t[0] === 0; };
/** Monom k·x^j? → [k, j] */
function monomial(p: Poly): [number, number] | null {
  const t = pTrimV(p);
  const nz = t.map((c, i) => [c, i] as const).filter(([c]) => c !== 0);
  return nz.length === 1 ? [nz[0][0], nz[0][1]] : null;
}
const monoPoly = (k: number, j: number): Poly => { const out = new Array(j + 1).fill(0); out[j] = k; return out; };

/** Glied bauen */
export function term(u: Outer, o: Partial<Term> = {}): Term {
  return { c: 1, m: ONE, u, n: 1, v: X, pi: 0, neg: "frac", ...o };
}
/** c · x^k */
export const tPoly = (c: number, k = 1): Term => term("poly", { c, m: monoPoly(1, k) });
/** c · m(x), m ein Polynom */
export const tPolyOf = (c: number, m: Poly): Term => term("poly", { c, m });
/** c · e^(kx + r) */
export const tExp = (c: number, k = 1, r = 0): Term => term("exp", { c, v: [r, k] });
/** c · (kx + r)^n */
export const tPow = (c: number, n: number, k = 1, r = 0, neg: "frac" | "pow" = "frac"): Term => term("pow", { c, n, v: [r, k], neg });
/** c · sin(kx + r + pi·π) */
export const tSin = (c: number, k = 1, r = 0, pi = 0): Term => term("sin", { c, v: [r, k], pi });
export const tCos = (c: number, k = 1, r = 0, pi = 0): Term => term("cos", { c, v: [r, k], pi });
/** c · ln(kx + r) */
export const tLn = (c: number, k = 1, r = 0): Term => term("ln", { c, v: [r, k] });
/** allgemein mit innerer Funktion v (Polynom): c · U(v(x)) */
export const tOf = (u: Exclude<Outer, "poly">, c: number, v: Poly, extra: Partial<Term> = {}): Term => term(u, { c, v, ...extra });

/** Zahlenfaktoren aus m in c ziehen, Sonderfälle (pow n = 1 bzw. 0) in poly umwandeln; null = Glied ist 0 */
export function normTerm(t0: Term): Term | null {
  let { c } = t0;
  let m = pTrimV(t0.m);
  let { u, n } = t0;
  const v = pTrimV(t0.v);
  // c·m·(kx+r)^1 bleibt als Klammerausdruck stehen (Kettenregel: 2(x−2)), nur Monome (3x, x) werden Polynomglieder
  if (u === "pow" && n === 1 && monomial(v)) { m = pMulV(m, v); u = "poly"; }
  else if (u === "pow" && n === 0) u = "poly";
  if (isZero(m) || rq(c) === 0) return null;
  // m·x^n bei Basis x allein: Exponenten zusammenfassen (x · 1/x = 1)
  if (u === "pow" && isX(v) && Number.isInteger(n)) {
    const mo = monomial(m);
    if (mo) {
      c *= mo[0]; n += mo[1]; m = ONE;
      if (n >= 0) { m = monoPoly(1, n); u = "poly"; n = 1; }
    }
  }
  if (isConst(m)) { c *= m[0]; m = ONE; }
  else { const mo = monomial(m); if (mo) { c *= mo[0]; m = monoPoly(1, mo[1]); } }
  c = rq(c);
  if (c === 0) return null;
  if (u === "poly") return { ...t0, c, m, u, n: 1, v: X, pi: 0 };
  return { ...t0, c, m, u, n, v, pi: u === "sin" || u === "cos" ? t0.pi : 0 };
}
const normAll = (list: Term[]): Fx => list.map(normTerm).filter((t): t is Term => !!t);

const OUTER: Record<Outer, (z: number, n: number) => number> = {
  poly: () => 1,
  pow: (z, n) => z ** n,
  exp: (z) => Math.exp(z),
  sin: (z) => Math.sin(z),
  cos: (z) => Math.cos(z),
  ln: (z) => Math.log(z),
};
/** Wert des Glieds an der Stelle x */
export const termVal = (t: Term, x: number): number => t.c * pAtV(t.m, x) * OUTER[t.u](pAtV(t.v, x) + t.pi * Math.PI, t.n);
/** Wert der Summe */
export const fxVal = (f: Fx, x: number): number => f.reduce((s, t) => s + termVal(t, x), 0);

/** Ableitung eines Glieds (Produkt- und Kettenregel), 0 bis 2 Glieder */
export function dTerm(t: Term): Fx {
  const out: Term[] = [];
  const dm = pDeriveV(t.m);
  if (!isZero(dm)) out.push({ ...t, m: dm });
  const dv = pDeriveV(t.v);
  if (t.u !== "poly" && !isZero(dv)) {
    const m2 = pMulV(t.m, dv);
    if (t.u === "pow") out.push({ ...t, c: t.c * t.n, m: m2, n: t.n - 1 });
    else if (t.u === "exp") out.push({ ...t, m: m2 });
    else if (t.u === "sin") out.push({ ...t, m: m2, u: "cos" });
    else if (t.u === "cos") out.push({ ...t, c: -t.c, m: m2, u: "sin" });
    else if (t.u === "ln") {
      const mo = monomial(t.v);
      // ln(k·x^j): Ableitung j/x (k kürzt sich)
      if (mo && mo[1] >= 1 && !t.pi) out.push({ ...t, c: t.c * mo[1], u: "pow", n: -1, v: X, pi: 0 });
      else out.push({ ...t, m: m2, u: "pow", n: -1, pi: 0 });
    }
  }
  return normAll(out);
}

/** gleichartige Glieder zusammenfassen (gleiche U, n, v, pi): m wird summiert; poly-Glieder werden ein Polynom */
export function collect(f: Fx): Fx {
  const order: string[] = [];
  const groups = new Map<string, { proto: Term; m: Poly }>();
  for (const t of f) {
    const key = t.u === "poly" ? "poly" : `${t.u}|${t.n}|${pTrimV(t.v).join(",")}|${t.pi}`;
    const g = groups.get(key);
    const scaled = pScaleV(t.m, t.c);
    if (g) g.m = pAddV(g.m, scaled);
    else { groups.set(key, { proto: t, m: scaled }); order.push(key); }
  }
  return normAll(order.map((key) => { const g = groups.get(key)!; return { ...g.proto, c: 1, m: g.m }; }));
}
/** Ableitung der Summe (n-te Ableitung), gleichartige Glieder zusammengefasst */
export function dFx(f: Fx, times = 1): Fx {
  let cur = f;
  for (let i = 0; i < times; i++) cur = collect(cur.flatMap(dTerm));
  return cur;
}
/** Ableitung ohne Zusammenfassen (Glied für Glied, Reihenfolge wie f) */
export const dFxTermwise = (f: Fx): Fx[] => f.map(dTerm);

// ---- Anzeige ----

export interface FxFmt {
  /** Variable (Standard x) */
  v?: string;
  sty?: NumSty;
}
interface Piece { tex: string; inp: string }
interface Part extends Piece { neg: boolean }

/** Koeffizient (Betrag) vor einem Körper: 1 → nur Körper, Bruch p/q → \frac{p}{q}·Körper bzw. Eingabe px/q */
function withCoef(a: number, body: Piece | null, sty: NumSty): Piece {
  a = Math.abs(a);
  if (!body) return { tex: absTex(a, sty), inp: absInp(a, sty) };
  if (rq(a) === 1) return body;
  const f = useFrac(a, sty) ? fracOf(a) : null;
  if (f) return { tex: `\\frac{${f[0]}}{${f[1]}}${body.tex}`, inp: `${f[0] === 1 ? "" : f[0]}${body.inp}/${f[1]}` };
  return { tex: decTex(a) + body.tex, inp: decInp(a) + body.inp };
}
const varPow = (v: string, j: number): Piece => (j === 0 ? { tex: "", inp: "" } : j === 1 ? { tex: v, inp: v } : { tex: `${v}^{${j}}`, inp: j <= 9 ? v + sup(j) : `${v}^(${j})` });

/** Summe von Gliedern k·x^j (Poly) plus pi·π als Glieder; liefert Teile mit Vorzeichen */
function polyParts(p: Poly, pi: number, v: string, sty: NumSty): Part[] {
  const t = pTrimV(p);
  const out: Part[] = [];
  for (let j = t.length - 1; j >= 0; j--) {
    if (t[j] === 0) continue;
    const body = j === 0 ? null : varPow(v, j);
    const pc = withCoef(t[j], body, sty);
    out.push({ neg: t[j] < 0, ...pc });
  }
  if (pi !== 0) {
    const a = Math.abs(pi);
    const f = fracOf(a);
    const pc: Piece = f ? { tex: `\\frac{${f[0] === 1 ? "" : f[0]}\\pi}{${f[1]}}`, inp: `${f[0] === 1 ? "" : f[0]}π/${f[1]}` } : { tex: `${a === 1 ? "" : decTex(a)}\\pi`, inp: `${a === 1 ? "" : decInp(a)}π` };
    out.push({ neg: pi < 0, ...pc });
  }
  return out;
}
function joinParts(parts: Part[]): Piece {
  if (!parts.length) return { tex: "0", inp: "0" };
  return {
    tex: parts.map((p, i) => (p.neg ? "-" : i > 0 ? "+" : "") + p.tex).join(""),
    inp: parts.map((p, i) => (p.neg ? "-" : i > 0 ? "+" : "") + p.inp).join(""),
  };
}
/** innere Funktion als Summe, z. B. „2x+1“, „-x+4“, „0{,}5x+\pi“ */
export function innerPiece(v: Poly, pi = 0, vn = "x", sty: NumSty = "auto"): Piece {
  return joinParts(polyParts(v, pi, vn, sty));
}
export const innerTex = (v: Poly, pi = 0, vn = "x", sty: NumSty = "auto"): string => innerPiece(v, pi, vn, sty).tex;
export const innerInp = (v: Poly, pi = 0, vn = "x", sty: NumSty = "auto"): string => innerPiece(v, pi, vn, sty).inp;

const hasTerms = (p: Poly, pi = 0) => polyParts(p, pi, "x", "auto").length > 1;
const wrapTex = (s: string): string => (s.includes("\\frac") ? `\\left(${s}\\right)` : `(${s})`);

/** Körper der äußeren Funktion; den = true: steht im Nenner (Betrag des Exponenten) */
function outerBody(t: Term, v: string, sty: NumSty, den = false): Piece {
  const iv = innerPiece(t.v, t.pi, v, sty);
  const multi = hasTerms(t.v, t.pi);
  const plainX = isX(t.v) && !t.pi;
  const plainXb = () => (plainX ? v : wrapTex(iv.tex));
  switch (t.u) {
    case "exp": return { tex: `${E_TEX}^{${iv.tex}}`, inp: plainX ? `e^${v}` : `e^(${iv.inp})` };
    case "sin": case "cos": return { tex: `\\${t.u}(${iv.tex})`, inp: `${t.u}(${iv.inp})` };
    case "ln": return { tex: `\\ln(${iv.tex})`, inp: `ln(${iv.inp})` };
    case "pow": {
      const n = den ? Math.abs(t.n) : t.n;
      if (Math.abs(n) === 0.5) {
        const root: Piece = { tex: `\\sqrt{${iv.tex}}`, inp: plainX ? `√${v}` : `√(${iv.inp})` };
        if (n < 0) {
          // als Potenz (…)^(−½); im Bruch-Stil steht √ im Nenner (termParts, den = true)
          const baseT = plainXb(); const baseI = plainX ? v : `(${iv.inp})`;
          return { tex: `${baseT}^{-\\frac{1}{2}}`, inp: `${baseI}^(-1/2)` };
        }
        return root;
      }
      if (!Number.isInteger(n) && Math.abs(n * 2 - Math.round(n * 2)) > 1e-9) throw new Error("pow: nur ganze und halbe Exponenten");
      if (!Number.isInteger(n)) {
        const fr = fracOf(n)!;
        const bT = plainXb(); const bI = plainX ? v : `(${iv.inp})`;
        return { tex: `${bT}^{${n < 0 ? "-" : ""}\\frac{${fr[0]}}{${fr[1]}}}`, inp: `${bI}^(${n < 0 ? "-" : ""}${fr[0]}/${fr[1]})` };
      }
      // Basis: x allein ohne Klammer, sonst (v)
      const baseT = plainX ? v : wrapTex(iv.tex);
      const baseI = plainX ? v : `(${iv.inp})`;
      void multi;
      if (n === 1) return { tex: baseT, inp: baseI };
      if (n > 0) return { tex: `${baseT}^{${n}}`, inp: n <= 9 ? `${baseI}${sup(n)}` : `${baseI}^(${n})` };
      return { tex: `${baseT}^{${n}}`, inp: `${baseI}^(${n})` };
    }
    default: return { tex: "", inp: "" };
  }
}

/** m(x) als Faktor: Monom x^j (Koeffizient steckt schon in c), sonst Klammer */
function mFactor(m: Poly, v: string, sty: NumSty): Piece | null {
  if (isOne(m)) return null;
  const mo = monomial(m);
  if (mo) return varPow(v, mo[1]);
  const pc = innerPiece(m, 0, v, sty);
  return { tex: wrapTex(pc.tex), inp: `(${pc.inp})` };
}
const cat = (...ps: (Piece | null)[]): Piece => ({ tex: ps.map((p) => p?.tex ?? "").join(""), inp: ps.map((p) => p?.inp ?? "").join("") });

/** Teile (mit Vorzeichen) eines Glieds; poly-Glieder zerfallen in Monome */
export function termParts(t0: Term, o: FxFmt = {}): Part[] {
  const t = normTerm(t0);
  if (!t) return [];
  const v = o.v ?? "x";
  const sty = o.sty ?? "auto";
  if (t.u === "poly") return polyParts(pScaleV(t.m, t.c), 0, v, sty);
  const neg = t.c < 0;
  const a = Math.abs(t.c);
  const mf = mFactor(t.m, v, sty);
  const asFraction = t.u === "pow" && t.n < 0 && t.neg === "frac";
  if (!asFraction) {
    const body = outerBody(t, v, sty);
    return [{ neg, ...withCoef(a, cat(mf, body), sty) }];
  }
  // Bruch: Zähler = Betrag (Zähler von c) · m, Nenner = (Nenner von c) · (v)^|n|
  const f = fracOf(a);
  const cn = f ? f[0] : a;
  const cd = f ? f[1] : 1;
  const numCoef: Piece | null = !f && rq(a) !== 1 ? { tex: decTex(a), inp: decInp(a) } : f && cn !== 1 ? { tex: String(cn), inp: String(cn) } : null;
  const mBare = !numCoef && !isOne(t.m) && !monomial(t.m) ? ((pc) => ({ tex: pc.tex, inp: `(${pc.inp})` }))(innerPiece(t.m, 0, v, sty)) : mf;
  const numP = cat(numCoef, mBare);
  const numTex = numP.tex || "1";
  const numInp = numP.inp || "1";
  const den = outerBody(t, v, sty, true);
  const rootDen = Math.abs(t.n) === 0.5;
  // bei ±½ liefert outerBody für den Nenner (den=true) die Wurzel selbst: n = ½ → Wurzel
  const denBody = rootDen ? { tex: `\\sqrt{${innerPiece(t.v, t.pi, v, sty).tex}}`, inp: isX(t.v) ? `√${v}` : `√(${innerPiece(t.v, t.pi, v, sty).inp})` } : den;
  const plainXd = isX(t.v) && !t.pi;
  const multiD = hasTerms(t.v, t.pi);
  // |n| = 1: Klammer im TeX-Nenner nur nötig, wenn ein Zahlenfaktor davorsteht
  const denTex0 = Math.abs(t.n) === 1 && !plainXd && !(cd > 1 && multiD) ? innerPiece(t.v, t.pi, v, sty).tex : denBody.tex;
  const denT = (cd > 1 ? String(cd) : "") + denTex0;
  const denI = (cd > 1 ? String(cd) : "") + denBody.inp;
  const denNeedsParen = cd > 1 || (/[+\-]/.test(denI.replace(/\([^)]*\)/g, "")) );
  return [{ neg, tex: `\\frac{${numTex}}{${denT}}`, inp: `${numInp}/${denNeedsParen ? `(${denI})` : denI}` }];
}

/** TeX der Summe */
export function fxTex(f: Fx, o: FxFmt = {}): string { return joinParts(f.flatMap((t) => termParts(t, o))).tex; }
/** Term-Feld-Text der Summe */
export function fxInp(f: Fx, o: FxFmt = {}): string { return joinParts(f.flatMap((t) => termParts(t, o))).inp; }
/** Vorschrift für coord.graphs (x als Variable) */
export function fxFn(f: Fx): string {
  const num = (a: number) => `(${rq(a)})`;
  const poly = (p: Poly, pi = 0) => `(${pTrimV(p).map((c, j) => `${num(c)}${j ? `*x^${j}` : ""}`).join("+")}${pi ? `+${num(pi)}*pi` : ""})`;
  const parts = f.map((t) => {
    const outer = t.u === "poly" ? "1" : t.u === "pow" ? `${poly(t.v)}^(${rq(t.n)})` : t.u === "exp" ? `exp${poly(t.v)}` : `${t.u}${poly(t.v, t.pi)}`;
    return `${num(t.c)}*${poly(t.m)}*${outer}`;
  });
  return parts.length ? parts.join("+") : "0";
}
/** Funktion x ↦ f(x) */
export const fxFnOf = (f: Fx) => (x: number): number => fxVal(f, x);

// ---- Wert- und Ableitungs-Helfer ----

/** Fx aus Gliedern (normiert) */
export const fx = (...terms: Term[]): Fx => normAll(terms);
/** mit Zahl multiplizieren */
export const fxScale = (f: Fx, k: number): Fx => normAll(f.map((t) => ({ ...t, c: t.c * k })));
/** Polynom als Fx (ein Glied je Monom bleibt in einem poly-Glied) */
export const fxPoly = (p: Poly): Fx => normAll([tPolyOf(1, p)]);

// ---- EP: Summe aus p(x)·e^(k·x) (Schnittstelle für Produktregel und Diskussion) ----

export interface EPTerm { p: Poly; k: number }
/** Summe p_i(x) · e^(k_i x) als Fx; k = 0 ergibt ein Polynom (poly-Glied) */
export const ep = (...terms: EPTerm[]): Fx => normAll(terms.map(({ p, k }) => (k === 0 ? tPolyOf(1, p) : term("exp", { m: p, v: [0, k] }))));
/** n-te Ableitung: (p′ + k·p) · e^(kx) */
export const epDerive = (f: Fx, n = 1): Fx => dFx(f, n);
export const epTex = (f: Fx, o: FxFmt = {}): string => fxTex(f, o);
export const epInput = (f: Fx, o: FxFmt = {}): string => fxInp(f, o);
export const epFn = (f: Fx): string => fxFn(f);
export const epAtX = (f: Fx, x: number): number => fxVal(f, x);
/** alle e-Glieder mit gleichem k → Klammerpolynom: f = P(x)·e^(kx); sonst null (Poly-Anteil ohne e → null) */
export function epFactored(f: Fx): { p: Poly; k: number; tex: string; inp: string } | null {
  const es = f.filter((t) => t.u === "exp");
  if (!es.length || es.length !== f.length) return null;
  const k0 = es[0].v[1];
  if (es.some((t) => rq(t.v[1]) !== rq(k0) || rq(t.v[0]) !== 0)) return null;
  const p = es.reduce<Poly>((s, t) => pAddV(s, pScaleV(t.m, t.c)), [0]);
  const g = collect(f);
  return { p, k: k0, tex: fxTex(g), inp: fxInp(g) };
}

/** f(x) = (a·x + b)·e^(k·x) mit Extremstelle x0 (b = −a·x0 − a/k); b muss vom Aufrufer als „schön“ geprüft werden */
export function buildExtremum(o: { x0: number; k: number; a: number }): { f: Fx; a: number; b: number; k: number; x0: number } {
  const b = rq(-o.a * o.x0 - o.a / o.k);
  return { f: ep({ p: [b, o.a], k: o.k }), a: o.a, b, k: o.k, x0: o.x0 };
}
/** f(x) = (a·x + b)·e^(k·x) mit Wendestelle xw (b = −a·xw − 2a/k) */
export function buildInflection(o: { xw: number; k: number; a: number }): { f: Fx; a: number; b: number; k: number; xw: number } {
  const b = rq(-o.a * o.xw - (2 * o.a) / o.k);
  return { f: ep({ p: [b, o.a], k: o.k }), a: o.a, b, k: o.k, xw: o.xw };
}
/** p quadratisch mit (p′ + k·p) = k·a·(x − x1)(x − x2): f(x) = p(x)·e^(kx) hat Extremstellen bei x1 und x2 (a = Leitkoeffizient von p) */
export function buildQuadExtrema(o: { x1: number; x2: number; k: number; a: number }): { f: Fx; p: Poly; k: number } {
  const { x1, x2, k, a } = o;
  const q2 = k * a, q1 = -k * a * (x1 + x2), q0 = k * a * x1 * x2;
  const p2 = q2 / k;
  const p1 = (q1 - 2 * p2) / k;
  const p0 = (q0 - p1) / k;
  const p = pTrimV([rq(p0), rq(p1), rq(p2)]);
  return { f: ep({ p, k }), p, k };
}

// ===========================================================================
// §3 Prüf- und Anzeigehelfer

/** numerische Ableitung (zentraler Differenzenquotient) – nur für Prüfungen und Selbsttests, nie für Sollwerte */
export const numDeriv = (f: (x: number) => number, x: number, h = 1e-5): number => (f(x + h) - f(x - h)) / (2 * h);
/** Zahlen gleich bis auf relative Toleranz */
export const approx = (a: number, b: number, rel = 1e-6): boolean => Math.abs(a - b) <= rel * Math.max(1, Math.abs(a), Math.abs(b));
/** zwei Funktionen stimmen an den Prüfstellen überein (Stellen mit NaN werden übersprungen; mindestens 3 verwertbare) */
export function sameFn(f: (x: number) => number, g: (x: number) => number, xs: number[] = [0.45, 0.8, 1.35, 1.9, 2.6, -0.65]): boolean {
  let used = 0;
  for (const x of xs) {
    const a = f(x), b = g(x);
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    used++;
    if (!approx(a, b, 1e-6)) return false;
  }
  return used >= 3;
}
/** paarweise verschiedene Optionstexte? */
export const distinctOptions = (opts: readonly string[]): boolean => new Set(opts).size === opts.length;
/** Nullstellen/Punkte nicht auf dem Intervallrand */
export const noRootOnEdge = (roots: readonly number[], xMin: number, xMax: number): boolean => roots.every((r) => Math.abs(r - xMin) > 1e-9 && Math.abs(r - xMax) > 1e-9);
/** Werte über Seeds nicht konstant (Selbsttest-Skripte) */
export const nonConstant = <T,>(values: readonly T[]): boolean => new Set(values.map((v) => JSON.stringify(v))).size > 1;

export interface WinOut { xMin: number; xMax: number; yMin: number; yMax: number; xStep?: number; yStep?: number }
/**
 * Graphenfenster: x-Bereich fest, y-Bereich aus den Funktionen (abgetastet) und allen wichtigen Punkten/Linien. e^x wächst schnell:
 * Die Kurve wird bei ±cap abgeschnitten, aber nur, wenn kein relevanter Punkt/y-Wert darüber liegt (dann wächst das Fenster mit).
 */
export function windowFor(o: { xMin: number; xMax: number; fns?: ((x: number) => number)[]; points?: [number, number][]; ys?: number[]; xs?: number[]; cap?: number; minSpan?: number; pad?: number }): WinOut {
  const cap = o.cap ?? 8;
  const ys: number[] = [0];
  let lo = Infinity, hi = -Infinity;
  for (const f of o.fns ?? []) {
    for (let i = 0; i <= 160; i++) {
      const y = f(o.xMin + ((o.xMax - o.xMin) * i) / 160);
      if (Number.isFinite(y)) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
    }
  }
  if (Number.isFinite(lo)) { ys.push(Math.max(lo, -cap), Math.min(hi, cap)); }
  for (const p of o.points ?? []) ys.push(p[1]);
  for (const y of o.ys ?? []) ys.push(y);
  const pad = o.pad ?? 1;
  let yMin = Math.floor(Math.min(...ys) - pad * 0.5);
  let yMax = Math.ceil(Math.max(...ys) + pad * 0.5);
  const minSpan = o.minSpan ?? 4;
  while (yMax - yMin < minSpan) { if ((yMax - yMin) % 2) yMax++; else yMin--; }
  let xMin = o.xMin, xMax = o.xMax;
  for (const x of o.xs ?? []) { xMin = Math.min(xMin, Math.floor(x) - 1); xMax = Math.max(xMax, Math.ceil(x) + 1); }
  for (const p of o.points ?? []) { xMin = Math.min(xMin, Math.floor(p[0]) - 1); xMax = Math.max(xMax, Math.ceil(p[0]) + 1); }
  const out: WinOut = { xMin, xMax, yMin, yMax };
  // Schrittweite nach Fensterbreite; die Grenzen liegen auf Vielfachen der Schrittweite (Beschriftung 0, 2, 4 … bzw. 0, 5, 10 …)
  const fit = (lo: number, hi: number): { lo: number; hi: number; step: number | undefined } => {
    const span = hi - lo;
    const step = span > 24 ? 5 : span > 12 ? 2 : 1;
    return { lo: Math.floor(lo / step) * step, hi: Math.ceil(hi / step) * step, step: step === 1 ? undefined : step };
  };
  const fx_ = fit(xMin, xMax), fy_ = fit(yMin, yMax);
  out.xMin = fx_.lo; out.xMax = fx_.hi; out.yMin = fy_.lo; out.yMax = fy_.hi;
  if (fx_.step) out.xStep = fx_.step;
  if (fy_.step) out.yStep = fy_.step;
  return out;
}

// ---- typische Fehler beim Ableiten (aus der Funktion berechnet) ----

export interface WrongInfo { message: string; why: string; tag: string; short: string; code: string; next?: string }
const WRONG: Record<string, WrongInfo> = {
  inner: { message: "Die Ableitung der inneren Funktion fehlt.", why: "Bei einer Verkettung wird die innere Funktion mit abgeleitet: Ihre Ableitung steht als Faktor davor.", tag: "innere Ableitung fehlt", short: "Innere Ableitung als Faktor nicht vergessen.", code: "kette.innere-fehlt", next: "Bestimme zuerst die innere Funktion und ihre Ableitung, dann multipliziere." },
  "exp-keep": { message: "Beim Ableiten wird die Hochzahl der Klammer um 1 kleiner.", why: "Du hast die Hochzahl der äußeren Potenz nicht verringert.", tag: "Hochzahl nicht verringert", short: "Hochzahl um 1 verkleinern.", code: "kette.hochzahl-bleibt", next: "Wende die Potenzregel auf die äußere Funktion an: Hochzahl nach vorn, Hochzahl minus 1." },
  "p-exp": { message: "Die Hochzahl wird um 1 kleiner.", why: "Du hast die Hochzahl nicht verringert.", tag: "Hochzahl nicht verringert", short: "Hochzahl um 1 verkleinern.", code: "potenz.hochzahl-bleibt" },
  "p-factor": { message: "Die Hochzahl kommt als Faktor nach vorn.", why: "Der Faktor aus der Hochzahl fehlt.", tag: "Faktor fehlt", short: "Hochzahl als Faktor nach vorn.", code: "potenz.faktor-fehlt" },
  "outer-at-inner": { message: "Die äußere Ableitung wird an der Stelle v(x) gebildet, nicht an v′(x).", why: "Du hast die innere Ableitung in die äußere Funktion eingesetzt statt die innere Funktion selbst.", tag: "falsch eingesetzt", short: "In die äußere Ableitung gehört v(x) selbst.", code: "kette.falsch-eingesetzt", next: "Schreibe die äußere Ableitung auf und ersetze z durch die ganze innere Funktion." },
  "x-only": { message: "Die Klammer bleibt stehen: Es wird nur die äußere Funktion abgeleitet, die Klammer bleibt.", why: "Die innere Funktion ist verloren gegangen.", tag: "Klammer verloren", short: "Die innere Funktion bleibt in der Ableitung stehen.", code: "kette.klammer-verloren" },
  "exp-power-rule": { message: "e^x leitet man nicht mit der Potenzregel ab: Die Hochzahl bleibt, wie sie ist.", why: "Die Potenzregel gilt nur, wenn die Variable in der Basis steht; hier steht sie im Exponenten.", tag: "Potenzregel auf e^x", short: "(e^x)′ = e^x, die Hochzahl bleibt.", code: "exp.potenzregel" },
  "exp-derived": { message: "Die Hochzahl bleibt beim Ableiten von e^(…) unverändert.", why: "Du hast die Hochzahl selbst abgeleitet, statt sie stehen zu lassen.", tag: "Hochzahl abgeleitet", short: "Hochzahl bleibt, die innere Ableitung kommt als Faktor davor.", code: "exp.hochzahl-abgeleitet" },
  sign: { message: "Prüfe das Vorzeichen.", why: "Ein Vorzeichen stimmt nicht: Die Ableitung von cos ist −sin, die von sin ist +cos, und die innere Ableitung bringt ihr eigenes Vorzeichen mit.", tag: "Vorzeichen", short: "Vorzeichen: (sin)′ = cos, (cos)′ = −sin.", code: "trig.vorzeichen" },
  "cos-keep": { message: "Die Ableitung von cos ist −sin, nicht cos.", why: "Du hast cos stehen lassen.", tag: "cos bleibt cos", short: "(cos)′ = −sin.", code: "trig.cos-bleibt" },
  "sin-keep": { message: "Die Ableitung von sin ist cos, nicht sin.", why: "Du hast sin stehen lassen.", tag: "sin bleibt sin", short: "(sin)′ = cos.", code: "trig.sin-bleibt" },
  swap: { message: "Die Funktionen sin und cos sind vertauscht.", why: "Aus sin wird beim Ableiten cos und aus cos wird −sin.", tag: "sin/cos vertauscht", short: "(sin)′ = cos und (cos)′ = −sin.", code: "trig.vertauscht" },
  "arg-derived": { message: "Die innere Ableitung steht als Faktor vor dem cos, das Argument bleibt.", why: "Du hast das Argument abgeleitet statt es stehen zu lassen.", tag: "Argument abgeleitet", short: "Das Argument bleibt unverändert, die innere Ableitung steht davor.", code: "trig.argument-abgeleitet" },
  "ln-inner": { message: "Bei ln(v) kommt die innere Ableitung in den Zähler: v′ geteilt durch v.", why: "Die innere Ableitung fehlt im Zähler.", tag: "innere Ableitung fehlt", short: "(ln(v))′ = v′ : v.", code: "ln.innere-fehlt" },
  "ln-keep": { message: "Die Ableitung von ln(x) ist 1/x, nicht wieder ln(x).", why: "Du hast den Logarithmus stehen lassen.", tag: "ln bleibt ln", short: "(ln(x))′ = 1/x.", code: "ln.bleibt" },
  "ln-wrong": { message: "Der Nenner ist die innere Funktion, nicht nur x.", why: "Du hast 1/x geschrieben, aber (ln(x))′ = 1/x gilt nur für die einfache innere Funktion x.", tag: "Nenner x statt v(x)", short: "Im Nenner steht die ganze innere Funktion.", code: "ln.nenner" },
};
export const wrongInfo = (kind: string): WrongInfo => WRONG[kind];

/** falsche Ableitungen von f: je Glied und Fehlerart; nicht gleichwertig zur richtigen, paarweise verschieden */
export function wrongDerivs(f: Fx, kinds?: string[]): { fx: Fx; kind: string; idx: number; inp: string }[] {
  const correct = dFx(f);
  const out: { fx: Fx; kind: string; idx: number; inp: string }[] = [];
  const seen = new Set<string>([fxInp(correct)]);
  const mkTerm = (t: Term, extra: Partial<Term>): Term => ({ ...t, ...extra });
  f.forEach((t, idx) => {
    const cands: [string, Term[]][] = [];
    const dv = pDeriveV(t.v);
    const linear = pTrimV(t.v).length <= 2;
    if (t.u === "poly") {
      const mo = monomial(t.m);
      if (mo && mo[1] >= 2) {
        cands.push(["p-exp", [mkTerm(t, { c: t.c * mo[1] })]]);
        cands.push(["p-factor", [mkTerm(t, { m: monoPoly(1, mo[1] - 1) })]]);
      }
    } else if (t.u === "pow") {
      if (!isOne(dv)) cands.push(["inner", [mkTerm(t, { c: t.c * t.n, n: t.n - 1 })]]);
      cands.push(["exp-keep", [mkTerm(t, { c: t.c * t.n, m: pMulV(t.m, dv) })]]);
      if (!linear) cands.push(["outer-at-inner", [mkTerm(t, { c: t.c * t.n, n: t.n - 1, v: dv, m: dv })]]);
      if (!isX(t.v) && t.n > 0) cands.push(["x-only", [mkTerm(t, { c: t.c * t.n, v: X, n: t.n - 1, m: ONE })]]);
    } else if (t.u === "exp") {
      if (!isOne(dv)) cands.push(["inner", [mkTerm(t, {})]]);
      cands.push(["exp-power-rule", [mkTerm(t, { m: pMulV(t.m, t.v), v: pAddV(t.v, [-1]) })]]);
      if (!isOne(dv)) cands.push(["exp-derived", [mkTerm(t, { v: dv, m: t.m })]]);
    } else if (t.u === "sin") {
      if (!isOne(dv)) cands.push(["inner", [mkTerm(t, { u: "cos" })]]);
      cands.push(["sign", [mkTerm(t, { u: "cos", c: -t.c, m: pMulV(t.m, dv) })]]);
      cands.push(["sin-keep", [mkTerm(t, { m: pMulV(t.m, dv) })]]);
      if (!linear) cands.push(["arg-derived", [mkTerm(t, { u: "cos", v: dv, pi: 0 })]]);
    } else if (t.u === "cos") {
      if (!isOne(dv)) cands.push(["inner", [mkTerm(t, { u: "sin", c: -t.c })]]);
      cands.push(["sign", [mkTerm(t, { u: "sin", m: pMulV(t.m, dv) })]]);
      cands.push(["cos-keep", [mkTerm(t, { c: -t.c, m: pMulV(t.m, dv) })]]);
      if (!linear) cands.push(["arg-derived", [mkTerm(t, { u: "sin", c: -t.c, v: dv, pi: 0 })]]);
    } else if (t.u === "ln") {
      if (!isOne(dv)) cands.push(["ln-inner", [mkTerm(t, { u: "pow", n: -1, m: ONE, pi: 0 })]]);
      cands.push(["ln-keep", [mkTerm(t, {})]]);
      if (!isX(t.v)) cands.push(["ln-wrong", [mkTerm(t, { u: "pow", n: -1, m: pMulV(t.m, dv), v: X, pi: 0 })]]);
    }
    for (const [kind, repl] of cands) {
      if (kinds && !kinds.includes(kind)) continue;
      // Ableitung aller Glieder, bei Glied idx ersetzt
      const parts: Term[] = [];
      f.forEach((g, j) => { if (j === idx) parts.push(...repl); else parts.push(...dTerm(g)); });
      const fxw = collect(normAll(parts));
      const inp = fxInp(fxw);
      if (seen.has(inp)) continue;
      if (sameFn(fxFnOf(fxw), fxFnOf(correct))) continue;
      seen.add(inp);
      out.push({ fx: fxw, kind, idx, inp });
    }
  });
  return out;
}

/** Fehlerhinweise für ein Term-Feld mit der Ableitung von f (höchstens max, möglichst verschiedene Fehlerarten) */
export function termMistakes(f: Fx, max = 4, kinds?: string[], opts: FxFmt = {}, row = 0): NonNullable<TermGap["mistakes"]> {
  const all = wrongDerivs(f, kinds);
  const byKind = new Map<string, typeof all>();
  for (const w of all) byKind.set(w.kind, [...(byKind.get(w.kind) ?? []), w]);
  const picked: typeof all = [];
  for (const list of byKind.values()) { if (picked.length < max) picked.push(list[0]); }
  for (const w of all) { if (picked.length >= max) break; if (!picked.includes(w)) picked.push(w); }
  return picked.map((w) => {
    const info = WRONG[w.kind];
    return { term: fxInp(w.fx, opts), message: info.message, why: info.why, tag: info.tag, short: info.short, code: info.code, ...(info.next ? { next: info.next } : {}), row };
  });
}

// ---- Auswahl ----

export interface Opt { text: string; message?: string; why?: string; tag?: string; short?: string; code?: string; next?: string; row?: number }
const optMistake = (o: Opt, index: number) => (o.message ? [{ option: index, message: o.message, ...(o.why ? { why: o.why } : {}), ...(o.tag ? { tag: o.tag } : {}), ...(o.short ? { short: o.short } : {}), ...(o.code ? { code: o.code } : {}), ...(o.next ? { next: o.next } : {}), ...(o.row !== undefined ? { row: o.row } : {}) }] : []);
/** Einfachauswahl: eine richtige, mehrere falsche Optionen (doppelte Texte entfallen), gemischt */
export function mcq(rng: Rng, right: string | Opt, wrongs: (string | Opt)[], count = 4): Extract<Content, { t: "choice" }> {
  const R: Opt = typeof right === "string" ? { text: right } : right;
  const W = wrongs.map((w): Opt => (typeof w === "string" ? { text: w } : w));
  const uniq: Opt[] = [];
  for (const w of shuffleR(rng, W)) if (w.text !== R.text && !uniq.some((u) => u.text === w.text)) uniq.push(w);
  const opts = shuffleR(rng, [{ ...R, ok: true }, ...uniq.slice(0, Math.max(1, count - 1)).map((w) => ({ ...w, ok: false }))]);
  return {
    t: "choice", options: opts.map((o) => o.text), answer: [opts.findIndex((o) => o.ok)],
    ...(opts.some((o) => !o.ok && o.message) ? { mistakes: opts.flatMap((o, i) => (o.ok ? [] : optMistake(o, i))) } : {}),
  };
}
/** Mehrfachauswahl: zufällige Anzahl richtiger Optionen (min…max), Rest falsch */
export function mcqMulti(rng: Rng, rights: (string | Opt)[], wrongs: (string | Opt)[], count = 4, minRight = 1, maxRight = count - 1): Extract<Content, { t: "choice" }> | null {
  const R = rights.map((r): Opt => (typeof r === "string" ? { text: r } : r));
  const W = wrongs.map((w): Opt => (typeof w === "string" ? { text: w } : w));
  const k = minRight + Math.floor(rng() * (Math.min(maxRight, R.length, count - 1) - minRight + 1));
  const chosenR = shuffleR(rng, R).slice(0, k);
  const chosenW = shuffleR(rng, W.filter((w) => !chosenR.some((r) => r.text === w.text))).slice(0, count - k);
  if (chosenR.length < k || chosenW.length < count - k) return null;
  const opts = shuffleR(rng, [...chosenR.map((o) => ({ ...o, ok: true })), ...chosenW.map((o) => ({ ...o, ok: false }))]);
  return {
    t: "choice", multiple: true, options: opts.map((o) => o.text), answer: opts.flatMap((o, i) => (o.ok ? [i] : [])),
    ...(opts.some((o) => o.message) ? { mistakes: opts.flatMap((o, i) => optMistake(o, i)) } : {}),
  };
}
/** richtige Option steht nicht systematisch an derselben Stelle (Hilfsfunktion für Skripte): Position der ersten richtigen Option */
export const rightPos = (c: Extract<Content, { t: "choice" }>): number => c.answer[0];

// ===========================================================================
// §4 Kontexte (Struktur) und Lösungsweg-Bausteine

/** Sachkontext: Artikel/Genus/Einheit aus dem Kontext, nie feste Nomen in Hinweisen */
export interface Ctx {
  /** Nomen im Nominativ Singular ohne Artikel (z. B. „Bakterienkultur“) */
  noun: string;
  gender: "m" | "f" | "n";
  /** Funktionsbuchstabe (N, c, T, m, h, B …) */
  fn: string;
  /** Einheit der abhängigen Größe */
  unit: string;
  /** Einheit der Zeit bzw. unabhängigen Größe (t in h, d, min …) */
  tUnit?: string;
  /** plausibler Wertebereich der abhängigen Größe */
  min?: number;
  max?: number;
}
/** Artikel zum Kontext: bestimmt (der/die/das, den/die/das, dem/der/dem) */
export function art(ctx: Pick<Ctx, "gender">, kasus: "nom" | "akk" | "dat" = "nom"): string {
  const t = { m: { nom: "der", akk: "den", dat: "dem" }, f: { nom: "die", akk: "die", dat: "der" }, n: { nom: "das", akk: "das", dat: "dem" } } as const;
  return t[ctx.gender][kasus];
}
/** Nomen mit bestimmtem Artikel: „die Bakterienkultur“ */
export const withArt = (ctx: Pick<Ctx, "gender" | "noun">, kasus: "nom" | "akk" | "dat" = "nom"): string => `${art(ctx, kasus)} ${ctx.noun}`;
/** Einheit als TeX-Text: \text{mg/l} */
export const unitTex = (u: string): string => `\\,\\text{${u.replace(/²/g, "}^{2}\\text{").replace(/³/g, "}^{3}\\text{")}}`;

/** Kettenregel-Zwischenzeile (unvereinfacht) für ein Glied: c · U′(v) · v′ als TeX (Faktor 1 entfällt) */
export function chainTex(t: Term, o: FxFmt = {}): string {
  const vn = o.v ?? "x";
  const sty = o.sty ?? "auto";
  const n0 = normTerm(t);
  if (!n0 || n0.u === "poly") return "";
  const dv = pTrimV(pDeriveV(n0.v));
  const iv = innerTex(n0.v, n0.pi, vn, sty);
  const factors: string[] = [];
  if (rq(n0.c) !== 1) factors.push(rq(n0.c) === -1 ? "-" : qTexP(n0.c, sty));
  const base = isX(n0.v) && !n0.pi ? vn : wrapTex(iv);
  switch (n0.u) {
    case "exp": factors.push(`${E_TEX}^{${iv}}`); break;
    case "sin": factors.push(`\\cos(${iv})`); break;
    case "cos": factors.push(`\\left(-\\sin(${iv})\\right)`); break;
    case "ln": factors.push(`\\frac{1}{${iv}}`); break;
    case "pow": {
      const e = n0.n - 1;
      const eTex = Number.isInteger(e) ? String(e) : `${e < 0 ? "-" : ""}\\frac{${fracOf(e)![0]}}{${fracOf(e)![1]}}`;
      factors.push(Number.isInteger(n0.n) ? (n0.n < 0 ? `\\left(${n0.n}\\right)` : String(n0.n)) : qTexP(n0.n, "frac"));
      factors.push(e === 1 ? base : e === 0 ? "1" : `${base}^{${eTex}}`);
      break;
    }
  }
  if (!(dv.length === 1 && dv[0] === 1)) factors.push(dv.length > 1 ? wrapTex(innerTex(dv, 0, vn, sty)) : qTexP(dv[0] ?? 0, sty));
  return factors.join("\\cdot ").replace(/^-\\cdot /, "-");
}
