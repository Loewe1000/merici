// Jahrgang 12/13 · Kapitel 3 (Integralrechnung): gemeinsame Helfer für k12-k3a, -k3b, -k3c.
// Siehe scratchpad q/DESIGN-KAP3.md, Abschnitt 0.3. Erweiterungen NUR additiv am Dateiende (neue Exporte), nie Signaturen ändern.
//
// §1 Stammfunktion `iFx(f)` (Glied für Glied, ohne Konstante) mit Anzeige `iFxTex`, `iFxInp` und Probe `checkIFx`
// §2 Bestimmtes Integral EXAKT: `defInt(f, a, b)` mit Grenzen als `Bound` (rational, Vielfaches von π, e-Potenz, ln-Wert),
//    `evalAt(F, bound)` (F(b) exakt), `partsAtRoots` (Teilintegrale an Nullstellen, orientiert und gesamt).
//    Alle Werte sind exakte Brüche beliebigen Nenners (nie Dezimalreste); Ausgabe als `Exact { tex, inp, val }` (aus util-k12-k2).
// §5 Kontexte folgen weiter unten (Agent B).
//
// Schreibweise der Ergebnisse: tex für Formeln (`\frac{9}{400}`, `9-\mathrm{e}^{2}`, `2\sqrt{2}-\frac{3}{2}`, `\pi+2`),
// inp für Term-Felder (`9/400`, `9-e^(2)`, `2sqrt(2)-3/2`, `π+2`) – die Term-Felder brauchen dafür `exp`, `pi`, `roots`, `ln`, `fraction`.

import { collect, dFx, fx, fxFnOf, fxInp, fxTex, normTerm, rq, sameFn, E_TEX, type Exact, type Fx, type FxFmt, type Term } from "./util-k12-k2";
import { pm as pmBase, tm as tmBase } from "./util-k12-k2c";
export { E_TEX };
export type { Exact, Fx };

// ===========================================================================
// Exakte rationale Zahlen (Nenner beliebig)

/** [Zähler, Nenner] mit Nenner > 0, gekürzt */
export type R = [number, number];
const gcdN = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export const mkR = (n: number, d = 1): R => { if (d < 0) { n = -n; d = -d; } const g = gcdN(n, d); return [n / g + 0, d / g]; };
export const rv = (a: R): number => a[0] / a[1];
export const rAdd = (a: R, b: R): R => mkR(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
export const rSub = (a: R, b: R): R => mkR(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
export const rMul = (a: R, b: R): R => mkR(a[0] * b[0], a[1] * b[1]);
export const rDiv = (a: R, b: R): R => mkR(a[0] * b[1], a[1] * b[0]);
export const rNeg = (a: R): R => [-a[0] + 0, a[1]];
export const rIsZero = (a: R): boolean => a[0] === 0;
export const rSign = (a: R): number => Math.sign(a[0]);
/** Zahl (Bruch mit Nenner ≤ 720) → R */
export function toR(v: number): R {
  for (let q = 1; q <= 720; q++) {
    const p = Math.round(v * q);
    if (Math.abs(p / q - v) < 1e-9 * Math.max(1, Math.abs(v))) return mkR(p, q);
  }
  throw new Error(`toR: ${v} ist kein einfacher Bruch`);
}
export function rPow(a: R, n: number): R {
  if (!Number.isInteger(n)) throw new Error("rPow: ganzer Exponent");
  if (n === 0) return [1, 1];
  if (n < 0) { if (a[0] === 0) throw new Error("rPow: Null im Nenner"); return rPow(mkR(a[1], a[0]), -n); }
  let out: R = [1, 1];
  for (let i = 0; i < n; i++) out = rMul(out, a);
  return out;
}
/** Bruch als TeX (mit Vorzeichen) */
export const rTex = (a: R): string => (a[0] < 0 ? "-" : "") + (a[1] === 1 ? String(Math.abs(a[0])) : `\\frac{${Math.abs(a[0])}}{${a[1]}}`);
/** Bruch als TeX in Klammern, wenn negativ */
export const rTexP = (a: R): string => (a[0] < 0 ? `\\left(${rTex(a)}\\right)` : rTex(a));
/** Bruch als Term-Feld-Text (mit Vorzeichen) */
export const rInp = (a: R): string => (a[0] < 0 ? "-" : "") + (a[1] === 1 ? String(Math.abs(a[0])) : `${Math.abs(a[0])}/${a[1]}`);
/** Bruch als Fließtext mit Minus „−“ */
export const rText = (a: R): string => rInp(a).replace(/-/g, "−");

// ===========================================================================
// §1 Stammfunktion

/** Eigenschaften der inneren Funktion: lineares kx + r (k ≠ 0)? */
function linear(v: number[]): { k: number; r: number } {
  const w = v.slice();
  while (w.length > 2 && w[w.length - 1] === 0) w.pop();
  if (w.length > 2) throw new Error("iFx: nur lineare innere Funktion");
  const k = w[1] ?? 0;
  if (rq(k) === 0) throw new Error("iFx: innere Funktion konstant");
  return { k, r: w[0] ?? 0 };
}
const isOneP = (p: number[]): boolean => { const w = p.slice(); while (w.length > 1 && w[w.length - 1] === 0) w.pop(); return w.length === 1 && w[0] === 1; };

export interface IFxOpts {
  /** true: 1/(kx + r) → (1/k)·ln(kx + r) (Jahrgang 12/13 eA); sonst Fehler bei Exponent −1 */
  ln?: boolean;
}

/**
 * Stammfunktion (ohne Konstante), Glied für Glied:
 * c·Polynom, c·(kx + r)^n (n ≠ −1, auch ±½), c·e^(kx+r), c·sin/cos(kx + r + pπ). Mit `ln: true` auch c/(kx + r).
 * Nicht lineare innere Funktionen und Produkte (m ≠ 1 bei pow/exp/sin/cos) werfen einen Fehler.
 */
export function iFx(f: Fx, o: IFxOpts = {}): Fx {
  const out: Term[] = [];
  for (const t of f) {
    const c = t.c;
    if (t.u === "poly") {
      const m = t.m;
      m.forEach((a, j) => { if (a !== 0) out.push({ ...t, c: 1, m: Object.assign(new Array(j + 2).fill(0), { [j + 1]: (c * a) / (j + 1) }) }); });
      continue;
    }
    if (!isOneP(t.m)) throw new Error("iFx: Produkt (m ≠ 1) wird nicht integriert");
    const { k } = linear(t.v);
    if (t.u === "pow") {
      if (Math.abs(t.n + 1) < 1e-9) {
        if (!o.ln) throw new Error("iFx: Exponent −1 (ln) ist nur mit ln: true erlaubt");
        out.push({ ...t, u: "ln", c: c / k, n: 1, pi: 0 });
      } else out.push({ ...t, c: c / (k * (t.n + 1)), n: t.n + 1 });
    } else if (t.u === "exp") out.push({ ...t, c: c / k });
    else if (t.u === "sin") out.push({ ...t, u: "cos", c: -c / k });
    else if (t.u === "cos") out.push({ ...t, u: "sin", c: c / k });
    else throw new Error("iFx: ln-Glieder werden nicht integriert");
  }
  return collect(fx(...out));
}
/** TeX der Stammfunktion */
export const iFxTex = (f: Fx, o: FxFmt & IFxOpts = {}): string => fxTex(iFx(f, o), o);
/** Term-Feld-Text der Stammfunktion */
export const iFxInp = (f: Fx, o: FxFmt & IFxOpts = {}): string => fxInp(iFx(f, o), o);
/** Probe: F′ ≡ f an Stichproben (Pole werden übersprungen) – im Generator als Fehler melden, wenn false */
export function checkIFx(f: Fx, o: IFxOpts = {}): boolean {
  const F = iFx(f, o);
  return sameFn(fxFnOf(dFx(F)), fxFnOf(f), Array.from({ length: 41 }, (_, i) => -7.93 + i * 0.397));
}

// ===========================================================================
// §2 Exakte Werte

/** Grenze: rational, π-Vielfaches, e-Potenz (e^v) oder ln-Wert */
export interface Bound { kind: "q" | "pi" | "e" | "ln"; r: R; val: number }
/** rationale Grenze */
export const bq = (n: number, d = 1): Bound => { const r = mkR(n, d); return { kind: "q", r, val: rv(r) }; };
/** (n/d)·π */
export const bpi = (n = 1, d = 1): Bound => { const r = mkR(n, d); return { kind: "pi", r, val: rv(r) * Math.PI }; };
/** e^(n/d) */
export const be = (n = 1, d = 1): Bound => { const r = mkR(n, d); return { kind: "e", r, val: Math.exp(rv(r)) }; };
/** ln(n/d) */
export const bln = (n: number, d = 1): Bound => { const r = mkR(n, d); return { kind: "ln", r, val: Math.log(rv(r)) }; };
/** Grenze als TeX */
export function boundTex(b: Bound): string {
  if (b.kind === "q") return rTex(b.r);
  if (b.kind === "pi") { const [n, d] = b.r; return n === 0 ? "0" : `${n < 0 ? "-" : ""}${d === 1 ? (Math.abs(n) === 1 ? "" : Math.abs(n)) + "\\pi" : `\\frac{${Math.abs(n) === 1 ? "" : Math.abs(n)}\\pi}{${d}}`}`; }
  if (b.kind === "e") return b.r[0] === 0 ? "1" : rv(b.r) === 1 ? E_TEX : `${E_TEX}^{${rTex(b.r)}}`;
  return `\\ln(${b.r[1] === 1 ? b.r[0] : `\\frac{${b.r[0]}}{${b.r[1]}}`})`;
}
/** Grenze als Fließtext (Minus „−“, π, ln) */
export function boundText(b: Bound): string {
  if (b.kind === "q") return rText(b.r);
  if (b.kind === "pi") { const [n, d] = b.r; return n === 0 ? "0" : `${n < 0 ? "−" : ""}${Math.abs(n) === 1 && d !== 1 ? "" : Math.abs(n) === 1 ? "" : Math.abs(n)}π${d === 1 ? "" : `/${d}`}`; }
  if (b.kind === "e") return b.r[0] === 0 ? "1" : rv(b.r) === 1 ? "e" : `e^${rText(b.r)}`;
  return `ln(${b.r[1] === 1 ? b.r[0] : `${b.r[0]}/${b.r[1]}`})`;
}

// ---- Konstanten als Linearkombination ----
// Schlüssel: "1", "e:p/q" (e^(p/q)), "pi", "pi^j", "sqrt:t", "ln:p/q"
type Cst = Map<string, R>;
const cAdd = (m: Cst, key: string, c: R) => {
  const cur = m.get(key) ?? ([0, 1] as R);
  const s = rAdd(cur, c);
  if (rIsZero(s)) m.delete(key); else m.set(key, s);
};
const cScale = (m: Cst, c: R): Cst => { const out: Cst = new Map(); for (const [k, v] of m) { const s = rMul(v, c); if (!rIsZero(s)) out.set(k, s); } return out; };
const cPlus = (a: Cst, b: Cst): Cst => { const out: Cst = new Map(a); for (const [k, v] of b) cAdd(out, k, v); return out; };
const cOne = (key: string, c: R = [1, 1]): Cst => new Map([[key, c]]);
const keyE = (r: R): string => (rIsZero(r) ? "1" : `e:${r[0]}/${r[1]}`);
const keyVal = (key: string): number => {
  if (key === "1") return 1;
  if (key === "pi") return Math.PI;
  if (key.startsWith("pi^")) return Math.PI ** Number(key.slice(3));
  if (key.startsWith("e:")) { const [p, q] = key.slice(2).split("/").map(Number); return Math.exp(p / q); }
  if (key.startsWith("sqrt:")) return Math.sqrt(Number(key.slice(5)));
  if (key.startsWith("ln:")) { const [p, q] = key.slice(3).split("/").map(Number); return Math.log(p / q); }
  throw new Error("keyVal " + key);
};
const cVal = (m: Cst): number => [...m].reduce((s, [k, v]) => s + rv(v) * keyVal(k), 0);

/** √(p/q) = s/q · √t */
function sqrtR(w: R): Cst {
  if (rSign(w) < 0) throw new Error("sqrt: negativ");
  const [p, q] = w;
  const pq = p * q;
  let s = 1, t = pq;
  for (let i = 2; i * i <= t; i++) while (t % (i * i) === 0) { t /= i * i; s *= i; }
  return t === 1 ? cOne("1", mkR(s, q)) : cOne(`sqrt:${t}`, mkR(s, q));
}

/** Sinus von k·π/12 für k, bei denen der Wert exakt angegeben werden kann; sonst Fehler */
function sinTwelfth(k: number): Cst {
  k = ((k % 24) + 24) % 24;
  const neg = k > 12;
  const kk = neg ? k - 12 : k;
  const base: Record<number, Cst> = {
    0: new Map(), 2: cOne("1", [1, 2]), 3: cOne("sqrt:2", [1, 2]), 4: cOne("sqrt:3", [1, 2]), 6: cOne("1"), 8: cOne("sqrt:3", [1, 2]), 9: cOne("sqrt:2", [1, 2]), 10: cOne("1", [1, 2]), 12: new Map(),
  };
  const v = base[kk];
  if (!v) throw new Error(`sin(${k}π/12): nicht exakt darstellbar`);
  return neg ? cScale(v, [-1, 1]) : v;
}

/** Wert F(b) eines Terms als Konstante */
function termAt(t: Term, b: Bound): Cst {
  const c = toR(t.c);
  const lin = (): { k: R; r: R } => { const w = t.v.slice(); while (w.length > 2 && w[w.length - 1] === 0) w.pop(); if (w.length > 2) throw new Error("exakt: nur lineare innere Funktion"); return { k: toR(w[1] ?? 0), r: toR(w[0] ?? 0) }; };
  if (t.u === "poly") {
    let out: Cst = new Map();
    t.m.forEach((a, j) => {
      if (a === 0) return;
      const aj = rMul(c, toR(a));
      if (b.kind === "q") cAdd(out, "1", rMul(aj, rPow(b.r, j)));
      else if (b.kind === "pi") cAdd(out, j === 0 ? "1" : j === 1 ? "pi" : `pi^${j}`, rMul(aj, rPow(b.r, j)));
      else if (b.kind === "e") cAdd(out, keyE(mkR(b.r[0] * j, b.r[1])), aj);
      else if (b.kind === "ln") { if (j === 0) cAdd(out, "1", aj); else if (j === 1) cAdd(out, `ln:${b.r[0]}/${b.r[1]}`, aj); else throw new Error("exakt: ln-Potenz"); }
    });
    return out;
  }
  const mOne = t.m.slice(); while (mOne.length > 1 && mOne[mOne.length - 1] === 0) mOne.pop();
  if (!(mOne.length === 1 && mOne[0] === 1)) throw new Error("exakt: Produkt");
  const { k, r } = lin();
  // Wert der inneren Funktion: α + β·π (α, β rational) bei q/pi-Grenzen
  if (t.u === "pow") {
    if (b.kind === "e") {
      if (!(rIsZero(r) && rv(k) === 1)) throw new Error("exakt: pow bei e-Grenze nur für x^n");
      return cOne(keyE(mkR(Math.round(t.n * 2) * b.r[0], 2 * b.r[1])), c);
    }
    if (b.kind !== "q") throw new Error("exakt: pow nur bei rationaler Grenze");
    const w = rAdd(r, rMul(k, b.r));
    const nInt = Math.floor(t.n + 1e-9);
    const frac = t.n - nInt;
    if (Math.abs(frac) < 1e-9) return cOne("1", rMul(c, rPow(w, t.n)));
    if (Math.abs(frac - 0.5) > 1e-9) throw new Error("exakt: nur halbe Exponenten");
    const root = sqrtR(w);
    const base = rPow(w, nInt);
    return cScale(root, rMul(c, base));
  }
  if (t.u === "exp") {
    if (b.kind === "q") return cOne(keyE(rAdd(r, rMul(k, b.r))), c);
    if (b.kind === "ln") {
      // e^(k ln a + r) = a^k · e^r (k ganz)
      if (!Number.isInteger(rv(k))) throw new Error("exakt: e^(k ln(a)) mit gebrochenem k");
      const ak = rPow(b.r, rv(k));
      return cOne(keyE(r), rMul(c, ak));
    }
    throw new Error("exakt: e^(…) bei π-/e-Grenze");
  }
  if (t.u === "sin" || t.u === "cos") {
    // Argument = k·x + r + pi·π
    const pc = toR(t.pi);
    let alpha: R, beta: R;
    if (b.kind === "q") { alpha = rAdd(r, rMul(k, b.r)); beta = pc; }
    else if (b.kind === "pi") { alpha = r; beta = rAdd(pc, rMul(k, b.r)); }
    else throw new Error("exakt: sin/cos nur bei q-/π-Grenze");
    if (!rIsZero(alpha)) throw new Error("exakt: sin/cos(rationale Zahl ≠ 0) ist nicht exakt");
    const k12 = rv(beta) * 12;
    if (Math.abs(k12 - Math.round(k12)) > 1e-9) throw new Error("exakt: Winkel kein Vielfaches von π/12");
    const kk = Math.round(k12);
    const val = t.u === "sin" ? sinTwelfth(kk) : sinTwelfth(kk + 6);
    return cScale(val, c);
  }
  if (t.u === "ln") {
    const mk = (w: R): Cst => (rv(w) === 1 ? new Map() : cOne(`ln:${w[0]}/${w[1]}`, c));
    if (b.kind === "q") { const w = rAdd(r, rMul(k, b.r)); if (rSign(w) <= 0) throw new Error("exakt: ln(≤ 0)"); return mk(w); }
    if (b.kind === "e") { if (!(rIsZero(r) && rv(k) === 1)) throw new Error("exakt: ln bei e-Grenze nur für ln(x)"); return cOne("1", rMul(c, b.r)); }
    throw new Error("exakt: ln bei dieser Grenze");
  }
  throw new Error("exakt: unbekannte Funktion");
}
function fxAt(F: Fx, b: Bound): Cst {
  let out: Cst = new Map();
  for (const t of F) out = cPlus(out, termAt(normTerm(t) ?? t, b));
  return out;
}

// ---- Cst → Exact ----
const absR = (a: R): R => [Math.abs(a[0]), a[1]];
/** |c|·Körper als {tex, inp}; Körper null = reine Zahl */
function coefBody(c: R, body: { tex: string; inp: string } | null): { tex: string; inp: string } {
  const [n, d] = absR(c);
  if (!body) return { tex: d === 1 ? String(n) : `\\frac{${n}}{${d}}`, inp: d === 1 ? String(n) : `${n}/${d}` };
  const nt = n === 1 ? "" : String(n);
  if (d === 1) return { tex: nt + body.tex, inp: nt + body.inp };
  return { tex: `\\frac{${nt || ""}${body.tex}}{${d}}`, inp: `${nt}${body.inp}/${d}` };
}
function partOf(key: string, c: R): { neg: boolean; tex: string; inp: string; rank: number } {
  const neg = c[0] < 0;
  if (key === "1") return { neg, ...coefBody(c, null), rank: 9 };
  if (key === "pi") return { neg, ...coefBody(c, { tex: "\\pi", inp: "π" }), rank: 3 };
  if (key.startsWith("pi^")) { const j = key.slice(3); return { neg, ...coefBody(c, { tex: `\\pi^{${j}}`, inp: `π^(${j})` }), rank: 3 }; }
  if (key.startsWith("sqrt:")) { const t = key.slice(5); return { neg, ...coefBody(c, { tex: `\\sqrt{${t}}`, inp: `√${t}` }), rank: 4 }; }
  if (key.startsWith("ln:")) { const [p, q] = key.slice(3).split("/").map(Number); return { neg, ...coefBody(c, { tex: `\\ln(${q === 1 ? p : `\\frac{${p}}{${q}}`})`, inp: `ln(${q === 1 ? p : `${p}/${q}`})` }), rank: 5 }; }
  // e^(p/q)
  const [p, q] = key.slice(2).split("/").map(Number);
  const r = mkR(p, q);
  const ePow = (a: R): { tex: string; inp: string } => (rv(a) === 1 ? { tex: E_TEX, inp: "e" } : { tex: `${E_TEX}^{${rTex(a)}}`, inp: `e^(${rInp(a)})` });
  if (rv(r) > 0) return { neg, ...coefBody(c, ePow(r)), rank: 1 };
  const [n, d] = absR(c);
  const ep = ePow(rNeg(r));
  const denT = (d > 1 ? String(d) : "") + ep.tex;
  const denI = (d > 1 ? String(d) : "") + ep.inp;
  const needParen = d > 1;
  return { neg, tex: `\\frac{${n}}{${denT}}`, inp: `${n}/${needParen ? `(${denI})` : denI}`, rank: 2 };
}
function toExactC(m: Cst): Exact {
  const val = cVal(m);
  const entries = [...m];
  if (!entries.length) return { tex: "0", inp: "0", val: 0 };
  // zwei ln-Werte mit entgegengesetzten Koeffizienten → c·ln(a/b)
  const lns = entries.filter(([k]) => k.startsWith("ln:"));
  if (lns.length === 2 && rAdd(lns[0][1], lns[1][1])[0] === 0) {
    const [pos, neg] = lns[0][1][0] > 0 ? [lns[0], lns[1]] : [lns[1], lns[0]];
    const a = pos[0].slice(3).split("/").map(Number), b = neg[0].slice(3).split("/").map(Number);
    const quot = mkR(a[0] * (b[1] ?? 1) * 1, (a[1] ?? 1) * b[0]);
    const rest = entries.filter(([k]) => !k.startsWith("ln:"));
    const merged: Cst = new Map(rest);
    // Quotient < 1: −c·ln(b/a) statt c·ln(a/b)
    if (rv(quot) > 1) merged.set(`ln:${quot[0]}/${quot[1]}`, pos[1]);
    else if (rv(quot) < 1) merged.set(`ln:${quot[1]}/${quot[0]}`, rNeg(pos[1]));
    return { ...toExactC(merged), val };
  }
  const parts = entries.map(([k, c]) => partOf(k, c)).sort((a, b) => a.rank - b.rank);
  // nicht mit einem Minus beginnen, wenn eine positive konstante Zahl nach vorn kann
  if (parts[0].neg) { const i = parts.findIndex((p) => !p.neg); if (i > 0) parts.unshift(...parts.splice(i, 1)); }
  const join = (key: "tex" | "inp") => parts.map((p, i) => (p.neg ? "-" : i > 0 ? "+" : "") + p[key]).join("");
  return { tex: join("tex"), inp: join("inp"), val };
}

/** F(b) exakt (F = Stammfunktion oder beliebiger Term, der an b auswertbar ist) */
export function evalAt(F: Fx, b: Bound): Exact { return toExactC(fxAt(F, b)); }

export interface DefInt extends Exact {
  /** Stammfunktion */
  F: Fx;
  /** F(b) bzw. F(a) einzeln für die Schritte */
  Fb: Exact;
  Fa: Exact;
  /** Konstante als Zwischenspeicher (für Teilintegrale) */
  cst: Cst;
}
/** ∫ₐᵇ f(x) dx exakt: Stammfunktion, F(b), F(a), Wert; `opts.ln` erlaubt 1/(kx+r) */
export function defInt(f: Fx, a: Bound, b: Bound, o: IFxOpts = {}): DefInt {
  const F = iFx(f, o);
  const cb = fxAt(F, b), ca = fxAt(F, a);
  const cst = cPlus(cb, cScale(ca, [-1, 1]));
  const ex = toExactC(cst);
  return { ...ex, F, Fb: toExactC(cb), Fa: toExactC(ca), cst };
}
/** exakter Betrag (Konstante negieren, wenn der Zahlenwert negativ ist) */
export function absExact(x: DefInt): Exact { return x.val < 0 ? toExactC(cScale(x.cst, [-1, 1])) : { tex: x.tex, inp: x.inp, val: x.val }; }
/** Negation */
export function negExact(x: DefInt): Exact { return toExactC(cScale(x.cst, [-1, 1])); }

export interface IntPart { from: Bound; to: Bound; value: DefInt; /** Betrag (Teilfläche) */ area: Exact; positive: boolean }
export interface PartsResult { parts: IntPart[]; /** orientiertes Integral über [a; b] */ signed: Exact; /** Flächeninhalt = Summe der Beträge */ total: Exact }
/**
 * ∫ₐᵇ f in Teilintegrale an den Nullstellen (rationale Stellen strictly zwischen a und b), je Teil Wert, Betrag, Vorzeichen;
 * `signed` = Summe der Werte, `total` = Summe der Beträge. Nullstellen auf den Rändern erzeugen keinen leeren Teil.
 */
export function partsAtRoots(f: Fx, a: Bound, b: Bound, roots: number[], o: IFxOpts = {}): PartsResult {
  const cuts = [...new Set(roots.map((r) => toR(r)).filter((r) => rv(r) > a.val + 1e-9 && rv(r) < b.val - 1e-9).map((r) => `${r[0]}/${r[1]}`))]
    .map((s) => { const [p, q] = s.split("/").map(Number); return mkR(p, q); })
    .sort((x, y) => rv(x) - rv(y));
  const pts: Bound[] = [a, ...cuts.map((r) => bq(r[0], r[1])), b];
  const parts: IntPart[] = [];
  let signed: Cst = new Map(), total: Cst = new Map();
  for (let i = 0; i + 1 < pts.length; i++) {
    const v = defInt(f, pts[i], pts[i + 1], o);
    const positive = v.val >= 0;
    parts.push({ from: pts[i], to: pts[i + 1], value: v, area: absExact(v), positive });
    signed = cPlus(signed, v.cst);
    total = cPlus(total, positive ? v.cst : cScale(v.cst, [-1, 1]));
  }
  return { parts, signed: toExactC(signed), total: toExactC(total) };
}
/** Exact aus einer Zahl (ganz/rational beliebiger Nenner) */
export const exR = (a: R): Exact => ({ tex: rTex(a), inp: rInp(a), val: rv(a) });
/** Summe/Differenz zweier DefInt als Exact (z. B. Fläche zwischen Graphen aus zwei Integralen) */
export function addExact(...xs: DefInt[]): Exact { return toExactC(xs.reduce<Cst>((s, x) => cPlus(s, x.cst), new Map())); }

/** Teilintegrale zwischen beliebigen Grenzen (aufsteigend, inkl. Randpunkte; Nullstellen als Bound, z. B. bpi) – Teile, orientiert, gesamt */
export function partsAtBounds(f: Fx, cuts: Bound[], o: IFxOpts = {}): PartsResult {
  const parts: IntPart[] = [];
  let signed: Cst = new Map(), total: Cst = new Map();
  for (let i = 0; i + 1 < cuts.length; i++) {
    const v = defInt(f, cuts[i], cuts[i + 1], o);
    const positive = v.val >= 0;
    parts.push({ from: cuts[i], to: cuts[i + 1], value: v, area: absExact(v), positive });
    signed = cPlus(signed, v.cst);
    total = cPlus(total, positive ? v.cst : cScale(v.cst, [-1, 1]));
  }
  return { parts, signed: toExactC(signed), total: toExactC(total) };
}
/** Summe der Beträge/Werte als Exact aus einzelnen Exact-Werten, die aus defInt stammen (DefInt-Teile, Vorzeichen frei wählbar) */
export function sumSigned(parts: { value: DefInt; sign?: 1 | -1 }[]): Exact {
  return toExactC(parts.reduce<Cst>((s, p) => cPlus(s, p.sign === -1 ? cScale(p.value.cst, [-1, 1]) : p.value.cst), new Map()));
}

// ===========================================================================
// §6 Fehlerkarten für 3.6–3.8: pm/tm aus util-k12-k2c um das Stichwort ergänzen
// (die gemeinsamen Helfer pm/tm bleiben unverändert; util-k12-k3c.ts ist tabu).

/** wie pm, zusätzlich `tag` für „Deine Antwort“ */
export const pmT = (value: number, message: string, why: string, next: string, tag: string, row = 0, short?: string, code?: string): ReturnType<typeof pmBase> =>
  ({ ...pmBase(value, message, why, next, row, short, code), tag });

/** wie tm, zusätzlich `tag` für „Deine Antwort“ */
export const tmT = (term: string, message: string, why: string, next: string, tag: string, row = 0, short?: string): ReturnType<typeof tmBase> & { tag: string } =>
  ({ ...tmBase(term, message, why, next, row, short), tag });
