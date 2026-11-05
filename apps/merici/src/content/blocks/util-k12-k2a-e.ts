// Jahrgang 12/13 · Kapitel 2.4: Ausdrucksbäume für mehrfach verschachtelte Funktionen (Agent A).
// Ein Baum E liefert Wert, Ableitung (Ketten-/Produkt-/Summenregel, symbolisch), Vereinfachung, TeX und Term-Feld-Text.
// Nur für kette-mehrfach / kette-fehlersuche: einfache Verkettungen laufen über Fx in util-k12-k2.ts.

import { rq, sup } from "./util-k12-k2";

export type E =
  | { k: "x" }
  | { k: "c"; v: number }
  | { k: "add"; t: E[] }
  | { k: "mul"; f: E[] }
  | { k: "pow"; a: E; n: number }
  | { k: "exp"; a: E }
  | { k: "sin"; a: E }
  | { k: "cos"; a: E }
  | { k: "ln"; a: E };

export const X: E = { k: "x" };
export const c = (v: number): E => ({ k: "c", v });
export const add = (...t: E[]): E => ({ k: "add", t });
export const mul = (...f: E[]): E => ({ k: "mul", f });
export const pow = (a: E, n: number): E => ({ k: "pow", a, n });
export const exp = (a: E): E => ({ k: "exp", a });
export const sin = (a: E): E => ({ k: "sin", a });
export const cos = (a: E): E => ({ k: "cos", a });
export const ln = (a: E): E => ({ k: "ln", a });
/** c·e */
export const sc = (k: number, e: E): E => mul(c(k), e);

export function ev(e: E, x: number): number {
  switch (e.k) {
    case "x": return x;
    case "c": return e.v;
    case "add": return e.t.reduce((s, t) => s + ev(t, x), 0);
    case "mul": return e.f.reduce((s, t) => s * ev(t, x), 1);
    case "pow": return ev(e.a, x) ** e.n;
    case "exp": return Math.exp(ev(e.a, x));
    case "sin": return Math.sin(ev(e.a, x));
    case "cos": return Math.cos(ev(e.a, x));
    case "ln": return Math.log(ev(e.a, x));
  }
}

/** Ableitung (unvereinfacht). skipDepth: in dieser Verschachtelungstiefe (Wurzel = 0) wird die innere Ableitung weggelassen (für Fehlerterme) */
export function D(e: E, depth = 0, skipDepth = -1): E {
  const inner = (a: E): E => (depth === skipDepth ? c(1) : D(a, depth + 1, skipDepth));
  switch (e.k) {
    case "x": return c(1);
    case "c": return c(0);
    case "add": return add(...e.t.map((t) => D(t, depth, skipDepth)));
    case "mul": return add(...e.f.map((_, i) => mul(...e.f.map((g, j) => (i === j ? D(g, depth, skipDepth) : g)))));
    case "pow": return mul(c(e.n), pow(e.a, e.n - 1), inner(e.a));
    case "exp": return mul(exp(e.a), inner(e.a));
    case "sin": return mul(cos(e.a), inner(e.a));
    case "cos": return mul(c(-1), sin(e.a), inner(e.a));
    case "ln": return mul(pow(e.a, -1), inner(e.a));
  }
}

const isC = (e: E): e is { k: "c"; v: number } => e.k === "c";
const rank = (e: E): number => (e.k === "x" || (e.k === "pow" && e.a.k === "x" && e.n > 0) ? 1 : e.k === "add" ? 2 : 3);

export function simp(e: E): E {
  switch (e.k) {
    case "x": case "c": return e;
    case "add": {
      const flat: E[] = [];
      for (const t of e.t.map(simp)) (t.k === "add" ? flat.push(...t.t) : flat.push(t));
      const k = rq(flat.filter(isC).reduce((s, t) => s + (t as { v: number }).v, 0));
      const rest = flat.filter((t) => !isC(t));
      const out = k !== 0 ? [...rest, c(k)] : rest;
      return out.length === 0 ? c(0) : out.length === 1 ? out[0] : add(...out);
    }
    case "mul": {
      const flat: E[] = [];
      for (const t of e.f.map(simp)) (t.k === "mul" ? flat.push(...t.f) : flat.push(t));
      const k = rq(flat.filter(isC).reduce((s, t) => s * (t as { v: number }).v, 1));
      if (k === 0) return c(0);
      let rest: E[] = flat.filter((t) => !isC(t));
      // gleiche Basen zusammenfassen (x · x⁻¹ …): nur Potenzen von x und x selbst
      const xs = rest.filter((t) => t.k === "x" || (t.k === "pow" && t.a.k === "x"));
      if (xs.length > 1 || (xs.length === 1 && xs[0].k === "pow" && (xs[0] as { n: number }).n < 0 && false)) {
        const tot = xs.reduce((s, t) => s + (t.k === "x" ? 1 : (t as { n: number }).n), 0);
        rest = [...rest.filter((t) => !xs.includes(t))];
        if (tot !== 0) rest.unshift(tot === 1 ? X : pow(X, tot));
      }
      // x-Potenzen vorn, Summen danach, Rest zuletzt (stabil)
      rest = rest.map((t, i) => ({ t, i })).sort((p, q) => rank(p.t) - rank(q.t) || p.i - q.i).map((p) => p.t);
      const out = k === 1 ? rest : [c(k), ...rest];
      return out.length === 0 ? c(1) : out.length === 1 ? out[0] : mul(...out);
    }
    case "pow": {
      const a = simp(e.a);
      if (e.n === 0) return c(1);
      if (e.n === 1) return a;
      if (isC(a)) return c(rq(a.v ** e.n));
      if (a.k === "pow") return simp(pow(a.a, a.n * e.n));
      return pow(a, e.n);
    }
    case "exp": { const a = simp(e.a); return isC(a) && a.v === 0 ? c(1) : exp(a); }
    case "sin": { const a = simp(e.a); return isC(a) && a.v === 0 ? c(0) : sin(a); }
    case "cos": { const a = simp(e.a); return isC(a) && a.v === 0 ? c(1) : cos(a); }
    case "ln": { const a = simp(e.a); return isC(a) && a.v === 1 ? c(0) : ln(a); }
  }
}
export const dS = (e: E): E => simp(D(e));

// ---- Anzeige ----

type Mode = "tex" | "inp";
const num = (v: number, m: Mode): string => {
  const a = Math.abs(rq(v));
  const [i, d] = String(a).split(".");
  return m === "tex" ? i + (d ? "{,}" + d : "") : i + (d ? "," + d : "");
};

function fmtPow(e: { a: E; n: number }, m: Mode): string {
  const base = fmt(e.a, m, 3);
  const b = e.a.k === "x" ? base : m === "tex" ? `\\left(${fmt(e.a, m, 0)}\\right)` : `(${fmt(e.a, m, 0)})`;
  if (m === "tex") return `${b}^{${e.n}}`;
  return e.n >= 2 && e.n <= 9 ? `${b}${sup(e.n)}` : `${b}^(${e.n})`;
}

/** prec: 0 = Summe erlaubt, 2 = Faktor, 3 = Basis (alles Zusammengesetzte in Klammern) */
function fmt(e: E, m: Mode, prec: number): string {
  const paren = (s: string) => (m === "tex" ? `\\left(${s}\\right)` : `(${s})`);
  switch (e.k) {
    case "x": return "x";
    case "c": return e.v < 0 && prec > 0 ? paren(num(e.v, m).replace(/^/, "-")) : (e.v < 0 ? "-" : "") + num(e.v, m);
    case "add": {
      const s = e.t.map((t, i) => {
        const str = fmt(t, m, 0);
        return i === 0 ? str : str.startsWith("-") ? str : "+" + str;
      }).join("");
      return prec > 0 ? paren(s) : s;
    }
    case "mul": {
      const num0 = e.f.filter((f) => !(f.k === "pow" && f.n < 0));
      const den0 = e.f.filter((f) => f.k === "pow" && f.n < 0).map((f) => (f.k === "pow" ? (f.n === -1 ? f.a : pow(f.a, -f.n)) : f));
      const body = (list: E[], first: boolean): string => {
        if (!list.length) return "1";
        let s = "";
        list.forEach((f, i) => {
          if (i === 0 && f.k === "c") { s += f.v === -1 && list.length > 1 ? "-" : (f.v < 0 ? "-" : "") + num(f.v, m); return; }
          const part = f.k === "add" ? paren(fmt(f, m, 0)) : fmt(f, m, 2);
          s += part;
        });
        void first;
        return s;
      };
      if (!den0.length) { const s = body(num0, true); return prec > 2 ? paren(s) : s; }
      let numStr = body(num0, true);
      // Zähler mit führendem Minus: Minus vor den Bruch
      const negFront = numStr.startsWith("-");
      if (negFront) numStr = numStr.slice(1);
      const denE: E = den0.length === 1 ? den0[0] : mul(...den0);
      const denStr = fmt(denE, m, 0);
      const s = m === "tex"
        ? `${negFront ? "-" : ""}\\frac{${numStr || "1"}}{${denStr}}`
        : `${negFront ? "-" : ""}${numStr || "1"}/${denE.k === "add" || denE.k === "mul" ? `(${denStr})` : fmt(denE, m, 2)}`;
      return prec > 2 ? paren(s) : s;
    }
    case "pow": return e.n < 0 ? fmtNegPow(e, m) : fmtPow(e, m);
    case "exp": {
      const a = fmt(e.a, m, 0);
      return m === "tex" ? `\\mathrm{e}^{${a}}` : e.a.k === "x" ? "e^x" : `e^(${a})`;
    }
    case "sin": case "cos": return m === "tex" ? `\\${e.k}(${fmt(e.a, m, 0)})` : `${e.k}(${fmt(e.a, m, 0)})`;
    case "ln": return m === "tex" ? `\\ln(${fmt(e.a, m, 0)})` : `ln(${fmt(e.a, m, 0)})`;
  }
}
function fmtNegPow(e: { a: E; n: number }, m: Mode): string {
  const den = e.n === -1 ? e.a : pow(e.a, -e.n);
  return m === "tex" ? `\\frac{1}{${fmt(den, m, 0)}}` : `1/${den.k === "add" || den.k === "mul" ? "(" + fmt(den, m, 0) + ")" : fmt(den, m, 2)}`;
}
export const eTex = (e: E): string => fmt(e, "tex", 0);
export const eInp = (e: E): string => fmt(e, "inp", 0);
