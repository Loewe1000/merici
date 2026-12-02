// Jahrgang 12/13 · Kapitel 3.4 (Agent B), Teil 2: stammf-probe-fehler, integral-rechenregeln, integral-berechnen, integral-linear-berechnen,
// stammf-ln [eA], integral-ln-berechnen [eA]. Exakte Werte kommen aus defInt (util-k12-k3); Fehlerzeilen werden aus der Rechnung erzeugt.

import type { BlockDef, Content, Level, Rng, Step } from "../types";
import {
  coin, collect, dFx, fx, fxFnOf, fxInp, fxTex, mcq, mcqMulti, mk, mn, num, numDeriv, pick, randInt, retry, rq, sample, shuffle, step, tCos, tExp, tPoly, tPolyOf, tPow, tSin, wl,
  type Draft, type Fx, type Opt, type Term,
} from "./util-k12-k2";
import { clampRows, fLine, fname, mathLine, slotMath } from "./util-k12-k2a";
import {
  E_TEX, absExact, be, boundTex, boundText, bpi, bq, defInt, evalAt, iFx, mkR, negExact, rDiv, rInp, rMul, rPow, rSub, rAdd, rTex, rTexP, rv, toR, type Bound, type DefInt, type Exact, type R,
} from "./util-k12-k3";
import {
  antiField, antiMistakes, bigName, fracStyle, integrand, intTex, K_ALL, K_LIN_ET, K_LIN_POT, K_LN, keysOf, tf, workedAnti, wrongAnti, A_INFO, type AKind, type Keys,
} from "./util-k12-k3b";

const ALL: Level[] = [1, 2, 3];
const SF = { sty: "frac" } as const;

/** Koeffizient mit Nenner ≤ 24? */
const nice = (v: number): boolean => { for (let q = 1; q <= 24; q++) if (Math.abs(v * q - Math.round(v * q)) < 1e-9) return true; return false; };
const niceFx = (f: Fx): boolean => f.every((t) => nice(t.c) && t.m.every((a) => nice(a)));
/** Wert in Klammern, wenn negativ oder Summe */
const paren = (tex: string): string => (/^-/.test(tex) || /[+\-]/.test(tex.slice(1)) ? `\\left(${tex}\\right)` : tex);
/** Ausdruck mit e, π, √, ln → exakt verlangen */
const irr = (inp: string): boolean => /π|sqrt|ln|(^|[^a-z])e($|[^a-z])/.test(inp);
/** Term-Feld für einen exakten Wert (konstanter Term) */
export function exField(ex: Exact, keys: Keys, mistakes: NonNullable<ReturnType<typeof tf>["mistakes"]> = [], extra: Parameters<typeof tf>[3] = {}) {
  return tf(ex.inp, keys, mistakes, { ...(irr(ex.inp) ? { exact: true } : {}), ...extra });
}
const bt = (b: Bound): string => mn(boundText(b));

/** F(bound) mit eingesetzter Zahl und ausdrücklichem Mal (nur, wenn die innere Funktion x ist), sonst null */
function fxSubst(F: Fx, b: Bound): string | null {
  if (b.kind === "q" && rv(b.r) === 0) return null;
  if (F.some((t) => t.u !== "poly" && !(t.v.length === 2 && t.v[0] === 0 && t.v[1] === 1 && !t.pi))) return null;
  const plain = b.kind === "q" && Number.isInteger(rv(b.r)) && rv(b.r) >= 0;
  const v = plain ? boundTex(b) : `\\left(${boundTex(b)}\\right)`;
  const absC = (c: number): string => { const r = Math.abs(rq(c)); if (r === 1) return ""; for (let q = 1; q <= 24; q++) if (Math.abs(r * q - Math.round(r * q)) < 1e-9) return q === 1 ? `${Math.round(r)}\\cdot ` : `\\frac{${Math.round(r * q)}}{${q}}\\cdot `; return `${r}\\cdot `; };
  const parts: { neg: boolean; tex: string }[] = [];
  for (const t of F) {
    if (t.u === "poly") {
      t.m.forEach((a, j) => {
        if (a === 0) return;
        const c = t.c * a;
        if (j === 0) { parts.push({ neg: c < 0, tex: absC(c).replace(/\\cdot $/, "") || "1" }); return; }
        parts.push({ neg: c < 0, tex: `${absC(c)}${v}${j === 1 ? "" : `^{${j}}`}` });
      });
    } else if (t.u === "pow") {
      if (t.n === 0.5) parts.push({ neg: t.c < 0, tex: `${absC(t.c)}\\sqrt{${boundTex(b)}}` });
      else if (Number.isInteger(t.n) && t.n < 0) {
        const cr = toR(Math.abs(t.c));
        const base = Math.abs(t.n) === 1 ? v : `${v}^{${Math.abs(t.n)}}`;
        parts.push({ neg: t.c < 0, tex: `\\frac{${cr[0]}}{${cr[1] === 1 ? "" : cr[1] + "\\cdot "}${base}}` });
      } else if (Number.isInteger(t.n)) parts.push({ neg: t.c < 0, tex: `${absC(t.c)}${v}^{${t.n}}` });
      else parts.push({ neg: t.c < 0, tex: `${absC(t.c)}${v}^{${t.n < 0 ? "-" : ""}\\frac{${Math.round(Math.abs(t.n) * 2)}}{2}}` });
    } else if (t.u === "exp") parts.push({ neg: t.c < 0, tex: `${absC(t.c)}${boundTex(b) === "1" ? E_TEX : `${E_TEX}^{${boundTex(b)}}`}` });
    else if (t.u === "sin" || t.u === "cos") parts.push({ neg: t.c < 0, tex: `${absC(t.c)}\\${t.u}\\left(${boundTex(b)}\\right)` });
    else return null;
  }
  return parts.map((p, i) => (p.neg ? "-" : i > 0 ? "+" : "") + p.tex).join("");
}

/** F(b) bei linearer innerer Funktion: [unausgewertet mit Argument, Argument ausgerechnet] – nur q- und π-Grenzen */
function substLin(F: Fx, b: Bound): [string, string] | null {
  if (b.kind !== "q" && b.kind !== "pi") return null;
  const xr = b.r;
  const xb = b.kind === "q" ? (rv(xr) < 0 ? `\\left(${rTex(xr)}\\right)` : rTex(xr)) : rv(xr) < 0 ? `\\left(${boundTex(b)}\\right)` : boundTex(b);
  const absC = (c: number): string => { const r = toR(Math.abs(c)); return rv(r) === 1 ? "" : `${rTex(r)}\\cdot `; };
  const piTex = (q: R): string => `${rv(q) < 0 ? "-" : "+"}${Math.abs(q[0]) === 1 && q[1] === 1 ? "" : q[1] === 1 ? Math.abs(q[0]) : `\\frac{${Math.abs(q[0]) === 1 ? "" : Math.abs(q[0])}\\pi}{${q[1]}}`.replace(/^\\frac\{\\pi\}/, "\\frac{\\pi}")}${q[1] === 1 ? "\\pi" : ""}`;
  const l1: { neg: boolean; tex: string }[] = [], l2: { neg: boolean; tex: string }[] = [];
  for (const t of F) {
    if (t.u === "poly") return null;
    const k = toR(t.v[1] ?? 1), r = toR(t.v[0] ?? 0), p = toR(t.pi);
    const kPart = rv(k) === 1 ? xb : rv(k) === -1 ? `-${xb}` : `${rTex(k)}\\cdot ${xb}`;
    const arg1 = `${kPart}${rv(r) !== 0 ? (rv(r) > 0 ? "+" : "") + rTex(r) : ""}${rv(p) !== 0 ? piTex(p) : ""}`;
    const alpha = b.kind === "q" ? rAdd(r, rMul(k, xr)) : r;
    const beta = b.kind === "q" ? p : rAdd(p, rMul(k, xr));
    const betaTex = (q: R): string => `${Math.abs(q[0]) === 1 && q[1] === 1 ? "" : q[1] === 1 ? Math.abs(q[0]) : ""}${q[1] === 1 ? "\\pi" : `\\frac{${Math.abs(q[0]) === 1 ? "" : Math.abs(q[0])}\\pi}{${q[1]}}`}`;
    const arg2 = rv(beta) !== 0 && rv(alpha) !== 0 ? `${rTex(alpha)}${rv(beta) > 0 ? "+" : "-"}${betaTex(beta)}` : rv(beta) !== 0 ? `${rv(beta) < 0 ? "-" : ""}${betaTex(beta)}` : rTex(alpha);
    const outer = (arg: string): string =>
      t.u === "exp" ? (arg === "1" ? E_TEX : arg === "0" ? "1" : `${E_TEX}^{${arg}}`) : t.u === "sin" || t.u === "cos" ? `\\${t.u}\\left(${arg}\\right)` : t.n === 0.5 ? `\\sqrt{${arg}}` : Number.isInteger(t.n) ? `\\left(${arg}\\right)^{${t.n}}` : `\\left(${arg}\\right)^{${t.n}}`;
    l1.push({ neg: t.c < 0, tex: `${absC(t.c)}${outer(arg1)}` });
    l2.push({ neg: t.c < 0, tex: `${absC(t.c)}${outer(arg2)}` });
  }
  const join = (xs: { neg: boolean; tex: string }[]) => xs.map((x, i) => (x.neg ? "-" : i > 0 ? "+" : "") + x.tex).join("");
  return [join(l1), join(l2)];
}

/** Lösungsweg: Grenzen einsetzen – getrennte Zeilen: [Hauptsatz, F(b), F(a), Ergebnis] */
function workedBounds(f: Fx, a: Bound, b: Bound, di: DefInt): ReturnType<typeof wl>[] {
  const F = fracStyle(di.F);
  const Ftex = fxTex(F, SF);
  const sb = fxSubst(F, b), sa = fxSubst(F, a);
  const haupt = wl("Hauptsatz anwenden", "Das Integral ist F an der oberen Grenze minus F an der unteren Grenze.", `${intTex(f, a, b)}=\\left[${Ftex}\\right]_{${boundTex(a)}}^{${boundTex(b)}}=F\\left(${boundTex(b)}\\right)-F\\left(${boundTex(a)}\\right)`);
  const chain = (bd: Bound, plain: string | null, val: string): string => {
    if (plain) return `${plain !== val ? `${plain}=` : ""}${val}`;
    const sl = substLin(F, bd);
    return sl ? `${[...new Set([sl[0], sl[1], val])].join("=")}` : val;
  };
  const rowB = wl("Obere Grenze einsetzen", "x durch die obere Grenze ersetzen und ausrechnen.", `F\\left(${boundTex(b)}\\right)=${chain(b, sb, di.Fb.tex)}`);
  const rowA = wl("Untere Grenze einsetzen", "x durch die untere Grenze ersetzen und ausrechnen.", `F\\left(${boundTex(a)}\\right)=${chain(a, sa, di.Fa.tex)}`);
  const comb = `${di.Fb.tex}-${paren(di.Fa.tex)}`;
  const plainT = (x: string) => x.replace(/\\left\(|\\right\)/g, "").replace(/^-?/, "");
  const erg = wl("Ergebnis", "Obere Grenze minus untere Grenze.", `${intTex(f, a, b)}=${comb}${plainT(comb) === plainT(di.tex) ? "" : `=${di.tex}`}`);
  return [haupt, rowB, rowA, erg];
}

// ===========================================================================
// integral-berechnen

interface IntSpec { f: Fx; a: Bound; b: Bound; ctx: string }
const piB = (m: number, d = 2): Bound => (m === 0 ? bq(0) : bpi(m, d));

function intFamilyL1(rng: Rng): IntSpec {
  const kind = pick(rng, ["poly", "poly", "poly", "sin", "cos", "exp"] as const);
  if (kind === "poly") {
    const n = pick(rng, [1, 2, 2, 3, 3, 4]); const c = pick(rng, [1, 2, 3, 4, 5, 6, -2, -3]);
    const a = pick(rng, [-2, -1, 0, 0, 1, 2]); const b = a + pick(rng, [1, 2, 3, 4]);
    return { f: fx(tPoly(c, n)), a: bq(a), b: bq(b), ctx: `poly c=${c} n=${n}` };
  }
  if (kind === "exp") {
    const c = pick(rng, [1, 1, 2, 3]); const a = pick(rng, [-1, 0, 0, 1]); const b = a + pick(rng, [1, 2, 3]);
    return { f: fx(tExp(c)), a: bq(a), b: bq(b), ctx: `exp c=${c}` };
  }
  const c = pick(rng, [1, 1, 2, 3]); const ma = pick(rng, [0, 0, 1, 2]); const mb = ma + pick(rng, [1, 2, 3, 4]);
  return { f: fx(kind === "sin" ? tSin(c) : tCos(c)), a: piB(ma), b: piB(mb), ctx: `${kind} c=${c}` };
}
function intFamilyL2(rng: Rng): IntSpec {
  const kind = pick(rng, ["polyexp", "sqrt", "trig", "polypoly", "expconst", "polyexp"] as const);
  if (kind === "polyexp") {
    const c = pick(rng, [1, 2, 3, 4, -1, 6]); const n = pick(rng, [1, 2, 3]); const e = pick(rng, [-1, 1, 2, -2, 3]);
    const a = pick(rng, [0, 0, -1, 1]); const b = a + pick(rng, [1, 2]);
    return { f: fx(tPoly(c, n), tExp(e)), a: bq(a), b: bq(b), ctx: `polyexp ${c} ${n} ${e}` };
  }
  if (kind === "sqrt") {
    const c = pick(rng, [1, 2, 3, 6, 1 / 2, 3 / 2]); const k = pick(rng, [-1, -2, 1, 2, -3]);
    const [a, b] = pick(rng, [[0, 1], [0, 4], [1, 4], [1, 9], [4, 9], [0, 9], [0, 16]]);
    return { f: fx(tPow(c, 0.5), tPoly(k, 0)), a: bq(a), b: bq(b), ctx: `sqrt ${c} ${k}` };
  }
  if (kind === "trig") {
    const variant = pick(rng, ["sc", "sconst", "cconst"] as const);
    const ma = pick(rng, [0, 0, 1, 2]); const mb = ma + pick(rng, [1, 2, 3, 4]);
    const f = variant === "sc" ? fx(tSin(pick(rng, [1, 2, 3])), tCos(pick(rng, [1, 2, -1])))
      : variant === "sconst" ? fx(tSin(pick(rng, [1, 2, 3, -1])), tPoly(pick(rng, [1, 2, -1]), 0))
        : fx(tCos(pick(rng, [1, 2, 3, -2])), tPoly(pick(rng, [1, 2, -1]), 0));
    return { f, a: piB(ma), b: piB(mb), ctx: `trig ${variant}` };
  }
  if (kind === "polypoly") {
    const n = pick(rng, [1, 2, 3]); const m = pick(rng, [0, 1, 2, 4]);
    if (n === m) return intFamilyL2(rng);
    const a = pick(rng, [-2, -1, 0, 1]); const b = a + pick(rng, [1, 2, 3]);
    return { f: fx(tPoly(pick(rng, [1, 2, 3, -1, 4]), n), tPoly(pick(rng, [1, 2, -2, 3, 5]), m)), a: bq(a), b: bq(b), ctx: `polypoly ${n} ${m}` };
  }
  const c = pick(rng, [1, 2, 3, -1]); const k = pick(rng, [-1, -2, 1, 3, 4]);
  const a = pick(rng, [0, 0, 1, -1]); const b = a + pick(rng, [1, 2, 3]);
  return { f: fx(tExp(c), tPoly(k, 0)), a: bq(a), b: bq(b), ctx: `expconst ${c} ${k}` };
}
function intFamilyL3(rng: Rng): IntSpec {
  const kind = pick(rng, ["neg", "neg", "invsqrt", "negpoly", "negneg", "sqrtneg"] as const);
  if (kind === "neg") {
    const n = pick(rng, [2, 3, 4]); const c = pick(rng, [1, 2, 3, 4, 5, 6, -2, -3]);
    const a = pick(rng, [1, 1, 2]); const b = a + pick(rng, [1, 2, 3, 4]);
    return { f: fx(tPow(c, -n)), a: bq(a), b: bq(b), ctx: `neg ${c} ${n}` };
  }
  if (kind === "invsqrt") {
    const [a, b] = pick(rng, [[1, 2], [1, 4], [1, 3], [1, 9], [4, 9], [1, 16]]);
    return { f: fx(tPow(pick(rng, [1, 1, 2, 3, 4]), -0.5), tPow(pick(rng, [1, 1, 2, 3, 4]), -2)), a: bq(a), b: bq(b), ctx: `invsqrt` };
  }
  if (kind === "negpoly") {
    const n = pick(rng, [2, 3]); const m = pick(rng, [1, 2, 0]);
    const a = pick(rng, [1, 1, 2]); const b = a + pick(rng, [1, 2, 3]);
    return { f: fx(tPow(pick(rng, [1, 2, 3, 6, -2]), -n), tPoly(pick(rng, [1, 2, 3, -1, -2]), m)), a: bq(a), b: bq(b), ctx: `negpoly ${n} ${m}` };
  }
  if (kind === "negneg") {
    const a = pick(rng, [1, 1, 2]); const b = a + pick(rng, [1, 2, 3]);
    const [n, m] = pick(rng, [[2, 3], [2, 4], [3, 4], [2, 5]]);
    return { f: fx(tPow(pick(rng, [1, 2, 3, 4]), -n), tPow(pick(rng, [1, 2, 3, -1, -2]), -m)), a: bq(a), b: bq(b), ctx: `negneg ${n} ${m}` };
  }
  const [a, b] = pick(rng, [[1, 4], [1, 9], [4, 9], [1, 16], [0, 4], [0, 9]]);
  const nn = pick(rng, [2, 3]);
  if (a === 0) return intFamilyL3(rng);
  return { f: fx(tPow(pick(rng, [1, 2, 3, 6]), 0.5), tPow(pick(rng, [1, 2, 3, -1]), -nn)), a: bq(a), b: bq(b), ctx: `sqrtneg ${nn}` };
}

/** Rechenkette für ein bestimmtes Integral; wirft, wenn exakte Auswertung nicht geht */
function integralChain(spec: IntSpec, keys: Keys, withJa = false): Draft {
  const { f, a, b } = spec;
  const di = defInt(f, a, b);
  if (!niceFx(di.F)) throw new Error("integral: Koeffizienten");
  const F = fracStyle(di.F);
  const head = mathLine(intTex(f, a, b));
  const sA = `F(${bt(a)})`, sB = `F(${bt(b)})`;
  const fShow = mathLine(`F(x)=${fxTex(F, SF)}`);
  const antiM = antiMistakes(f, 4, undefined, 0);
  const s1 = { ...step("Bilde eine Stammfunktion F des Integranden.", [head, { t: "text", parts: ["F(x) = ", tf(fxInp(F, SF), keys, antiM, { upToConstant: true })] }],
    `Der Integrand ist $${fxTex(f, SF)}$. Was wird in $F$ aus seinem ersten Glied?`, `F(x) = ${mn(fxInp(F, SF))}.`, workedAnti(f, "f")), hintRetry: f[0].u === "pow"
      ? `Beginne beim ersten Glied $${fxTex(fx(f[0]), SF)}$. Schreibe es als Potenz von $x$ mit der Hochzahl $${f[0].n === 0.5 ? "\\frac{1}{2}" : f[0].n === -0.5 ? "-\\frac{1}{2}" : String(f[0].n)}$; diese steigt dann um eins, und du teilst durch die neue Hochzahl.`
      : f[0].u === "poly"
        ? `Beginne beim ersten Glied $${fxTex(fx(f[0]), SF)}$. Seine Hochzahl steigt um eins; danach teilst du durch die neue Hochzahl.`
        : `Beginne beim ersten Glied $${fxTex(fx(f[0]), SF)}$. Überlege, welche Funktion abgeleitet genau dieses Glied ergibt.` };
  const lines = workedBounds(f, a, b, di);
  const s2 = { ...step(`Setze die obere Grenze ein: Berechne ${sB}.`, [fShow, { t: "text", parts: [`${sB} = `,       exField(di.Fb, keys, [{ term: di.Fa.inp, message: "Das ist F an der unteren Grenze. Hier steht die obere Grenze.", why: `Eingesetzt wird ${bt(b)}.`, tag: "untere Grenze eingesetzt", rule: `F(${bt(b)}): Hier wird die obere Grenze eingesetzt.`, next: `Setze ${bt(b)} in F ein.`, short: "Hier die obere Grenze einsetzen.", code: "integral.grenze-vertauscht", row: 0 }])] }],
    `In $F(x) = ${fxTex(F, SF)}$ steht $x$ für ${bt(b)}. Welchen Summanden rechnest du zuerst aus?`, `${sB} = ${mn(di.Fb.inp)}.`, [lines[1]]), hintRetry: `Setze ${bt(b)} für x in $F(x)=${fxTex(F, SF)}$ ein. Rechne zuerst die Potenz mit ${bt(b)} aus.` };
  const s3 = { ...step(`Setze die untere Grenze ein: Berechne ${sA}.`, [fShow, { t: "text", parts: [`${sA} = `,       exField(di.Fa, keys, [{ term: di.Fb.inp, message: "Das ist F an der oberen Grenze. Hier steht die untere Grenze.", why: `Eingesetzt wird ${bt(a)}.`, tag: "obere Grenze eingesetzt", rule: `F(${bt(a)}): Hier wird die untere Grenze eingesetzt.`, next: `Setze ${bt(a)} in F ein.`, short: "Hier die untere Grenze einsetzen.", code: "integral.grenze-vertauscht", row: 0 }])] }],
    `In F steht $${fxTex(F, SF)}$. Welchen Wert bekommst du bei x = ${bt(a)}?`, `${sA} = ${mn(di.Fa.inp)}.`, [lines[2]]), hintRetry: `Setze ${bt(a)} für x in $F(x)=${fxTex(F, SF)}$ ein.${a.val < 0 ? ` Achte dabei auf das Vorzeichen von ${bt(a)}.` : ""}` };
  const s4 = { ...step(`Berechne den Wert des Integrals: ${sB} − ${sA}.`, [head, { t: "text", parts: [`Wert = `, exField(di, keys, [{ term: negExact(di).inp, message: "Die obere Grenze steht vorn: F(b) − F(a).", why: "Du hast von der unteren Grenze die obere abgezogen.", tag: "Grenzen vertauscht", rule: "Es gilt F(b) − F(a), nicht umgekehrt.", next: "Ziehe F(a) von F(b) ab.", short: "Obere Grenze minus untere Grenze.", code: "integral.reihenfolge", row: 1 }])] }],
    `Die Grenzen sind ${bt(b)} oben und ${bt(a)} unten. In welcher Reihenfolge ziehst du die F-Werte voneinander ab?`, `Wert = ${mn(di.inp)}.`, [lines[0], lines[3]]) };
  const steps: Step[] = [s1, s2, s3, s4];
  if (withJa) {
    const J = collect(fx(...F, tPolyOf(-di.Fa.val, [1])));
    const sJ = { ...step(`Gib die Integralfunktion $J_{${bt(a)}}(x)=\\int_{${bt(a)}}^{x} f(t)\\,\\mathrm{d}t$ an.`,
      [fShow, { t: "text", parts: [`J_{${bt(a)}}(x) = `, tf(fxInp(fracStyle(J), SF), keys, [{ term: fxInp(F, SF), message: "Prüfe J_a(a): Es muss 0 sein.", why: `F(${bt(a)}) wird nicht abgezogen.`, tag: "F(a) vergessen", rule: "J_a(x) = F(x) − F(a).", next: "Ziehe F(a) von F ab.", short: "F(x) − F(a).", code: "integral.ja-konstante", row: 0 }])] }],
      `Bilde F(x) − F(${bt(a)}) mit $F(x) = ${fxTex(F, SF)}$. Damit ist J(${bt(a)}) = 0.`, `J_{${bt(a)}}(x) = ${mn(fxInp(fracStyle(J), SF))}.`,
      [wl("Integralfunktion", "Die Integralfunktion ist F(x) minus F(a).", `J_{${bt(a)}}(x)=F(x)-F\\left(${bt(a)}\\right)=${fxTex(fracStyle(J), SF)}`)]), };
    steps.push(sJ);
  }
  return clampRows({ context: `intber ${spec.ctx} ${boundText(a)} ${boundText(b)}`, steps });
}
function integralBerechnen(level: Level, rng: Rng): Draft {
  return retry(() => {
    const spec = level === 1 ? intFamilyL1(rng) : level === 2 ? intFamilyL2(rng) : intFamilyL3(rng);
    try { return integralChain(spec, keysOf(spec.f, [spec.a, spec.b]), level === 3); } catch { return null; }
  });
}

// ===========================================================================
// integral-linear-berechnen

interface LinSpec { f: Fx; a: Bound; b: Bound; k: number; ctx: string }
function linSpec(level: Level, rng: Rng): LinSpec {
  const kindPool = level === 1 ? ["exp", "exp", "sin", "cos"] as const : level === 2 ? ["exp", "sin", "pow", "pow", "cos"] as const : ["pow", "exp", "sqrt", "pow", "cos", "sin"] as const;
  const kind = pick(rng, kindPool);
  if (kind === "exp") {
    const k = level === 1 ? pick(rng, [2, 3, 4, -1, -2]) : level === 2 ? pick(rng, [2, 3, 4, -1, -2, -3]) : pick(rng, [0.5, -0.5, 1.5, 0.25, -0.25]);
    const c = level === 1 ? 1 : level === 2 ? pick(rng, [1, 2, 3, 0.5]) : pick(rng, [0.2, 4, 2, 3, 1.5]);
    const r = level === 1 ? 0 : level === 2 ? pick(rng, [-3, -2, -1, 1, 2, 3]) : pick(rng, [0, 0, -1, 1, 2]);
    const [a, b] = pick(rng, [[0, 1], [0, 2], [1, 2], [-1, 0], [-1, 1], [0, 3], [-1, 2], [1, 3], [0, 1], [0, 2]]);
    return { f: fx(tExp(c, k, r)), a: bq(a), b: bq(b), k, ctx: `exp c=${c} k=${k} r=${r}` };
  }
  if (kind === "sin" || kind === "cos") {
    const k = level === 1 ? pick(rng, [2, 3, 4]) : level === 2 ? pick(rng, [2, 3, 4, -2, -3]) : pick(rng, [0.5, 1.5, 2, 3, -0.5]);
    const c = level === 1 ? pick(rng, [1, 1, 2]) : level === 2 ? pick(rng, [1, 2, 3, 0.5]) : pick(rng, [4, 2, 3, 1.5]);
    const p = level === 1 ? 0 : pick(rng, [-1, -0.5, 0.5, 1]);
    const d = 2 * Math.abs(k);
    const ma = pick(rng, [0, 0, 1, -1, 2]); const mb = ma + pick(rng, [1, 2, 3, 4]);
    return { f: fx(kind === "sin" ? tSin(c, k, 0, p) : tCos(c, k, 0, p)), a: piB(ma, d), b: piB(mb, d), k, ctx: `${kind} c=${c} k=${k} p=${p}` };
  }
  if (kind === "sqrt") {
    const k = pick(rng, [3, 2, 4, 1, 5, 6]); const r = pick(rng, [1, 2, 3, -1, -2, 0].filter((x) => x !== 0 || k !== 1));
    const c = pick(rng, [7, 3, 2, 1, 6, 4, 5]);
    const n = pick(rng, [-0.5, -0.5, 0.5]);
    // Werte kx + r an den Grenzen sollen Quadratzahlen sein (kein Wurzelrest)
    const squares = [1, 4, 9, 16, 25];
    const pairs: [number, number][] = [];
    for (const s1 of squares) for (const s2 of squares) if (s2 > s1) { const xa = (s1 - r) / k, xb = (s2 - r) / k; if (Number.isInteger(xa) && Number.isInteger(xb) && xb - xa <= 8) pairs.push([xa, xb]); }
    if (!pairs.length) return linSpec(level, rng);
    const [xa, xb] = pick(rng, pairs);
    return { f: fx(tPow(c, n, k, r)), a: bq(xa), b: bq(xb), k, ctx: `sqrt c=${c} n=${n} k=${k} r=${r}` };
  }
  // pow
  const n = level === 1 ? 2 : level === 2 ? pick(rng, [-2, -3, 3, 4, -4]) : pick(rng, [-2, -2, -3, 4, 5]);
  const k = level === 2 ? pick(rng, [1, 2, 3, -1, 4]) : pick(rng, [2, 3, -2, 4, 5, -3]);
  const r = pick(rng, [-3, -2, -1, 1, 2, 3, 5]);
  const c = level === 2 ? pick(rng, [1, 2, 3, 4]) : pick(rng, [3, 2, 6, 1 / 2, 5, 4]);
  const a = pick(rng, [-1, 0, 1, 2, 3]); const b = a + pick(rng, [1, 2, 3]);
  const va = k * a + r, vb = k * b + r;
  if (n < 0 && (va === 0 || vb === 0 || Math.sign(va) !== Math.sign(vb))) return linSpec(level, rng);
  return { f: fx(tPow(c, n, k, r)), a: bq(a), b: bq(b), k, ctx: `pow c=${c} n=${n} k=${k} r=${r}` };
}
function integralLinear(level: Level, rng: Rng): Draft {
  return retry(() => {
    const spec = linSpec(level, rng);
    try {
      const { f, a, b, k } = spec;
      const di = defInt(f, a, b);
      if (!niceFx(di.F) || !Number.isFinite(di.val) || Math.abs(di.val) > 400) return null;
      if (Math.abs(di.val) < 1e-9 && rng() < 0.8) return null;
      const keys = keysOf(f, [a, b]);
      const F = fracStyle(di.F);
      const head = mathLine(intTex(f, a, b));
      const fShow = mathLine(`F(x)=${fxTex(F, SF)}`);
      const sA = `F(${bt(a)})`, sB = `F(${bt(b)})`;
      const s1 = step("Wie lautet die Ableitung der inneren Funktion?", [head, { t: "text", parts: ["Innere Ableitung: ", num(k, { signed: true, decimal: true, width: 4, mistakes: [
        ...(k !== 1 ? [mk(1, "Die innere Funktion ist nicht nur x: Die Zahl vor x gehört dazu.", "Ableitung der inneren Funktion = Zahl vor x.", "intlin.eins", { tag: "Ableitung von x", rule: "Die innere Funktion kx + r hat die Ableitung k, nicht 1.", next: "Lies k als Zahl vor x ab.", short: "Nicht 1: Zahl vor x.", row: 0 })] : []),
        ...(k !== -k ? [mk(-k, "Prüfe das Vorzeichen der Zahl vor x.", "Die innere Ableitung hat dasselbe Vorzeichen wie die Zahl vor x.", "intlin.vorzeichen", { tag: "Vorzeichen", rule: "Die innere Ableitung hat das Vorzeichen der Zahl vor x.", next: "Übernimm das Vorzeichen von k.", short: "Vorzeichen von k.", row: 0 })] : []),
      ] })] }], `Der Integrand ist $${fxTex(f, SF)}$. Welche Ableitung hat die innere Funktion?`, `Innere Ableitung: ${mn(String(k).replace(".", ","))}.`, [wl("Innere Funktion", "Bei kx + r ist die Ableitung die Zahl k.", `\\left(kx+r\\right)'=k=${mn(String(k)).replace("−", "-").replace(".", "{,}")}`)]);
      const s2 = { ...step("Bilde eine Stammfunktion F des Integranden.", [head, { t: "text", parts: ["F(x) = ", antiField(f, keys, { kinds: ["no-k", "mul-k", "no-n1", "sign-k", "trig-sign"].filter((x) => k < 0 || x !== "sign-k") as AKind[] })] }],
        `Die innere Ableitung ist ${mn(String(k).replace(".", ","))}. Wie gehst du damit bei der Stammfunktion um?`, `F(x) = ${mn(fxInp(F, SF))}.`, workedAnti(f, "f")), hintRetry: `Bilde zuerst die Stammfunktion der äußeren Funktion. Teile das Ergebnis danach durch die innere Ableitung ${mn(String(k).replace(".", ","))}.` };
      const wb = workedBounds(f, a, b, di);
      const s3 = { ...step(`Berechne ${sB} und ${sA}.`, [fShow, { t: "text", parts: [`${sB} = `, exField(di.Fb, keys), `   ${sA} = `, exField(di.Fa, keys)] }],
        `Berechne die innere Funktion an ${bt(a)} und ${bt(b)}. Was setzt du dann in F ein?`, `${sB} = ${mn(di.Fb.inp)}; ${sA} = ${mn(di.Fa.inp)}.`, [wb[1], wb[2]]), hintRetry: `Für ${sB} setzt du ${bt(b)} in $F(x)=${fxTex(F, SF)}$ ein, für ${sA} die ${bt(a)}.` };
      const s4 = { ...step("Berechne den Wert des Integrals.", [head, { t: "text", parts: ["Wert = ", exField(di, keys, [{ term: negExact(di).inp, message: "Die obere Grenze steht vorn: F(b) − F(a).", why: "Du hast von der unteren Grenze die obere abgezogen.", tag: "Grenzen vertauscht", rule: "Es gilt F(b) − F(a), nicht umgekehrt.", next: "Ziehe F(a) von F(b) ab.", short: "Obere Grenze minus untere Grenze.", code: "integral.reihenfolge", row: 1 }])] }],
        `Der Wert ist F oben minus F unten. Welche der Zahlen zu ${bt(b)} und ${bt(a)} steht vorn?`, `Wert = ${mn(di.inp)}.`, [wb[0], wb[3]]) };
      const steps: Step[] = [s1, s2, s3, s4];
      if (level === 3) {
        const J = collect(fx(...F, tPolyOf(-di.Fa.val, [1])));
        const sJ = { ...step(`Gib die Integralfunktion $J_{${bt(a)}}(x)=\\int_{${bt(a)}}^{x} f(t)\\,\\mathrm{d}t$ an.`,
          [fShow, { t: "text", parts: [`J_{${bt(a)}}(x) = `, tf(fxInp(fracStyle(J), SF), keys, [{ term: fxInp(F, SF), message: "Prüfe J_a(a): Es muss 0 sein.", why: `F(${bt(a)}) wird nicht abgezogen.`, tag: "F(a) vergessen", rule: "J_a(x) = F(x) − F(a).", next: "Ziehe F(a) von F ab.", short: "F(x) − F(a).", code: "integral.ja-konstante", row: 0 }])] }],
          `Bilde F(x) − F(${bt(a)}) mit $F(x) = ${fxTex(F, SF)}$. Damit ist J(${bt(a)}) = 0.`, `J_{${bt(a)}}(x) = ${mn(fxInp(fracStyle(J), SF))}.`,
          [wl("Integralfunktion", "Die Integralfunktion ist F(x) minus F(a).", `J_{${bt(a)}}(x)=F(x)-F\\left(${bt(a)}\\right)=${fxTex(fracStyle(J), SF)}`)]), };
        steps.push(sJ);
      }
      return clampRows({ context: `intlin ${spec.ctx} ${boundText(a)} ${boundText(b)}`, steps });
    } catch { return null; }
  });
}

// ===========================================================================
// integral-rechenregeln

const FN3 = ["f", "g", "h"];
function regelnL1(rng: Rng): Draft {
  const [f, g] = shuffle(rng, FN3).slice(0, 2);
  const a = pick(rng, [0, 0, 1, -1, 2]); const b = a + pick(rng, [1, 2, 3]);
  const A = pick(rng, [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 8]); const B = pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
  const k = pick(rng, [2, 3, 4, 5, -2, -3]);
  const sgn = pick(rng, [1, -1]);
  const head = (): Content => ({ t: "text", parts: [`Gegeben: $\\int_{${a}}^{${b}} ${f}(x)\\,\\mathrm{d}x=${A}$ und $\\int_{${a}}^{${b}} ${g}(x)\\,\\mathrm{d}x=${B}$.`] });
  const v1 = k * A, v2 = A + sgn * B;
  const lim = `{${a}}^{${b}}`;
  const s1 = step(`Berechne $\\int_{${a}}^{${b}} ${k}${f}(x)\\,\\mathrm{d}x$.`, [head(), { t: "text", parts: ["Wert: ", num(v1, { signed: true, decimal: false, width: 3, mistakes: [mk(A + k, "Der Faktor wird mit dem Integral multipliziert, nicht addiert.", "Ein konstanter Faktor lässt sich vor das Integral ziehen.", "regeln.faktor-addiert", { tag: "Faktor addiert", rule: "Ein konstanter Faktor wird mit dem Integral multipliziert.", next: `Multipliziere ${k} mit dem Integralwert ${A}.`, short: "Faktor mal Integralwert.", code: "regeln.faktor-addiert", row: 0 }), mk(k * B, `Hier steht das Integral von ${f}, nicht von ${g}.`, `${f} hat den Wert ${A}.`, "regeln.funktion-verwechselt", { tag: "falsche Funktion", rule: "Verwende den Integralwert der Funktion, die im Integral steht.", next: `Setze den Wert ${A} von ${f} ein.`, short: "Zur richtigen Funktion gehören.", code: "regeln.funktion-verwechselt", row: 0 })] })] }],
    `Vor dem Integral steht der Faktor ${k}. Wie verrechnest du ihn mit dem Integralwert ${A}?`, `Wert: ${mn(String(v1))}.`, [wl("Faktorregel", "Der Faktor wird herausgezogen.", `\\int_${lim} ${k}${f}(x)\\,\\mathrm{d}x=${k}\\cdot\\int_${lim} ${f}(x)\\,\\mathrm{d}x=${k}\\cdot${A < 0 ? `\\left(${A}\\right)` : A}=${v1}`)]);
  const op = sgn === 1 ? "+" : "-";
  const s2 = step(`Berechne $\\int_{${a}}^{${b}} \\bigl(${f}(x)${sgn === 1 ? "+" : "-"}${g}(x)\\bigr)\\,\\mathrm{d}x$.`, [head(), { t: "text", parts: ["Wert: ", num(v2, { signed: true, decimal: false, width: 3, mistakes: [mk(A + (sgn === 1 ? -B : B), sgn === 1 ? "Bei f + g werden die Integrale addiert." : "Bei f − g wird das Integral von g subtrahiert.", "Eine Summe bzw. Differenz wird gliedweise integriert.", "regeln.vorzeichen", { tag: "Vorzeichen", rule: "Bei f + g werden die Integrale addiert, bei f − g subtrahiert.", next: "Addiere bzw. subtrahiere die beiden Integralwerte.", short: "Summenregel mit Vorzeichen.", code: "regeln.vorzeichen", row: 0 }), mk(A * B, "Integrale werden addiert, nicht multipliziert.", "Summenregel: ∫(f ± g) = ∫f ± ∫g.", "regeln.multipliziert", { tag: "multipliziert", rule: "∫(f ± g) = ∫f ± ∫g: Die Werte werden addiert bzw. subtrahiert.", next: "Addiere bzw. subtrahiere die beiden Integralwerte.", short: "Nicht multiplizieren, sondern addieren.", code: "regeln.multipliziert", row: 0 })] })] }],
    `Die Integrale von ${f} und ${g} haben die Werte ${A} und ${B}. Wie verknüpfst du sie?`, `Wert: ${mn(String(v2))}.`, [wl("Summenregel", "Jedes Glied einzeln integrieren.", `\\int_${lim}\\bigl(${f}(x)${op}${g}(x)\\bigr)\\mathrm{d}x=\\int_${lim} ${f}(x)\\,\\mathrm{d}x${op}\\int_${lim} ${g}(x)\\,\\mathrm{d}x=${A < 0 ? `\\left(${A}\\right)` : A}${op}${B < 0 ? `\\left(${B}\\right)` : B}=${v2}`)]);
  const which = coin(rng) ? 1 : 2;
  const R = ["Faktorregel", "Summenregel", "Intervallregel", "Grenzen vertauschen"];
  const s3 = step(`Welche Regel hast du in Schritt ${which} benutzt?`, [mcq(rng, { text: which === 1 ? R[0] : R[1] }, R.filter((_, i) => i !== (which === 1 ? 0 : 1)).map((t): Opt => ({ text: t, message: "Prüfe, was in diesem Schritt mit den Integralen geschieht.", why: which === 1 ? "Ein konstanter Faktor steht vor dem Integral." : "Zwei Integrale werden gliedweise addiert bzw. subtrahiert.", tag: "andere Regel", short: "Beschreibe, was mit den Integralen passiert.", row: 0 })), 4)],
    which === 1 ? `In Schritt ${which} steht der Faktor ${k} vor dem Integral. Was ist mit ihm geschehen?` : `In Schritt ${which} treffen die Werte ${A} und ${B} aufeinander. Was ist mit ihnen geschehen?`, which === 1 ? "Faktorregel." : "Summenregel.", [wl("Regel benennen", which === 1 ? "Der Faktor wurde vor das Integral gezogen." : "Die Summe wurde gliedweise integriert.")]);
  return clampRows({ context: `regeln1 ${f}${g} ${a}${b} ${A}${B} ${k} ${sgn}`, steps: [s1, s2, s3] });
}

function regelnL2(rng: Rng): Draft {
  const nm = pick(rng, FN3);
  const a = pick(rng, [0, 1, 1, 2, -1]); const b = a + pick(rng, [1, 2, 3]); const c = b + pick(rng, [1, 2, 3]);
  const A = pick(rng, [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 8]); const B = pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 7]);
  const head = (): Content => ({ t: "text", parts: [`Gegeben: $\\int_{${a}}^{${b}} ${nm}(x)\\,\\mathrm{d}x=${A}$ und $\\int_{${b}}^{${c}} ${nm}(x)\\,\\mathrm{d}x=${B}$.`] });
  const ask = pick(rng, ["ca", "ba", "cb"] as const);
  const v1 = A + B;
  const s1 = step(`Berechne $\\int_{${a}}^{${c}} ${nm}(x)\\,\\mathrm{d}x$.`, [head(), { t: "text", parts: ["Wert: ", num(v1, { signed: true, decimal: false, width: 3, mistakes: [mk(A - B, "Die Teile werden addiert, jeweils mit ihrem Vorzeichen.", "∫ₐᶜ = ∫ₐᵇ + ∫ᵇᶜ.", "regeln.zerlegen-minus", { tag: "Teile subtrahiert", rule: "∫ₐᶜ = ∫ₐᵇ + ∫ᵇᶜ: Die Teile werden addiert.", next: "Addiere beide Teilintegrale.", short: "Teilintegrale addieren.", code: "regeln.zerlegen-minus", row: 0 }), mk(B, `Das ist nur das zweite Teilintegral von ${b} bis ${c}.`, "Das ganze Intervall setzt sich aus beiden Teilen zusammen.", "regeln.nur-ein-teil", { tag: "nur ein Teil", rule: "Das Gesamtintegral umfasst beide Teilstücke.", next: "Addiere auch das erste Teilintegral.", short: "Beide Teile addieren.", code: "regeln.nur-ein-teil", row: 0 })] })] }],
    `Die Teile reichen von ${a} bis ${b} und von ${b} bis ${c}. Wie hängen sie mit dem Integral von ${a} bis ${c} zusammen?`, `Wert: ${mn(String(v1))}.`, [wl("Intervall zerlegen", "Die beiden Teilintegrale werden addiert.", `\\int_{${a}}^{${c}}${nm}=\\int_{${a}}^{${b}}${nm}+\\int_{${b}}^{${c}}${nm}=${A < 0 ? `\\left(${A}\\right)` : A}+${B < 0 ? `\\left(${B}\\right)` : B}=${v1}`)]);
  const lo = ask === "ca" ? [c, a] : ask === "ba" ? [b, a] : [c, b];
  const val = ask === "ca" ? -v1 : ask === "ba" ? -A : -B;
  const s2 = step(`Berechne $\\int_{${lo[0]}}^{${lo[1]}} ${nm}(x)\\,\\mathrm{d}x$.`, [head(), { t: "text", parts: ["Wert: ", num(val, { signed: true, decimal: false, width: 3, mistakes: [mk(-val, "Vertauschen der Grenzen ändert das Vorzeichen.", "∫ₐᵇ = −∫ᵇₐ.", "regeln.grenzen-vorzeichen", { tag: "Vorzeichen", rule: "Vertauschte Grenzen ändern das Vorzeichen: ∫ₐᵇ = −∫ᵇₐ.", next: "Drehe das Vorzeichen des Integralwerts um.", short: "Grenzentausch: Vorzeichen dreht.", code: "regeln.grenzen-vorzeichen", row: 0 })] })] }],
    `Die Grenzen sind jetzt ${lo[0]} und ${lo[1]}. Was wird aus dem Wert beim Vertauschen?`, `Wert: ${mn(String(val))}.`, [wl("Grenzen vertauschen", "Vertauschte Grenzen ändern das Vorzeichen.", `\\int_{${lo[0]}}^{${lo[1]}}${nm}=-\\int_{${lo[1]}}^{${lo[0]}}${nm}=${val}`)]);
  const s3 = step("Ergänze die Formel für das Zerlegen des Intervalls.", [slotMath(`\\int_{${a}}^{${c}}${nm}(x)\\,\\mathrm{d}x=\\int_{${a}}^{\\slot{0}}${nm}(x)\\,\\mathrm{d}x+\\int_{\\slot{1}}^{${c}}${nm}(x)\\,\\mathrm{d}x`, [
    num(b, { signed: true, decimal: false, width: 2, mistakes: [mk(a, "Die Zwischenstelle liegt zwischen den äußeren Grenzen.", "Der erste Teil endet dort, wo der zweite beginnt.", "regeln.zwischenstelle", { tag: "Zwischenstelle", rule: "Die Zwischenstelle liegt zwischen den äußeren Grenzen.", next: "Trage die gemeinsame Grenze der beiden Teile ein.", short: "Gemeinsame Zwischenstelle.", code: "regeln.zwischenstelle", row: 0 })] }),
    num(b, { signed: true, decimal: false, width: 2 }),
  ])], `Zerlege von ${a} bis ${c}: An welcher Stelle müssen die beiden Teile aneinanderstoßen?`, `Zwischenstelle: ${b}.`, [wl("Zwischenstelle", `Das gegebene Teilintegral reicht von ${a} bis ${b}, das andere von ${b} bis ${c}.`)]);
  return clampRows({ context: `regeln2 ${nm} ${a} ${b} ${c} ${A} ${B} ${ask}`, steps: [s1, s2, s3] });
}

function regelnL3(rng: Rng): Draft {
  const nm = pick(rng, ["g", "g", "h", "u"]);
  const a = pick(rng, [0, 0, 1, -1, 2]); const b = a + pick(rng, [1, 2, 3]);
  const k = pick(rng, [2, 3, 4, 5]);
  const variant = pick(rng, ["cancel", "cancel2"] as const);
  const polyP = pick(rng, [[0, 1], [0, 0, 1], [1], [1, 2], [0, 0, 0, 1], [2, 1], [0, 3], [-2], [3], [0, -1], [0, 0, 3]] as number[][]);
  const pf = fx(...polyP.map((c, i) => (c === 0 ? null : tPoly(c, i))).filter((t): t is Term => !!t));
  const pTexS = fxTex(pf);
  const isConst = polyP.length === 1;
  const lim = `{${a}}^{${b}}`;
  const kg = `${k}${nm}(x)`;
  const exprTex = variant === "cancel"
    ? `\\int_${lim}\\bigl(${pTexS}-${kg}\\bigr)\\mathrm{d}x+${k}\\int_${lim}${nm}(x)\\,\\mathrm{d}x`
    : `\\int_${lim}\\bigl(${kg}${pTexS.startsWith("-") ? "" : "+"}${pTexS}\\bigr)\\mathrm{d}x-${k}\\int_${lim}${nm}(x)\\,\\mathrm{d}x`;
  const di = defInt(pf, bq(a), bq(b));
  const what = isConst ? "der Konstanten" : `$${pTexS}$`;
  const R4 = [
    { text: `Die Anteile mit ${nm} heben sich auf; übrig bleibt das Integral von ${what}.` },
    { text: `Man muss zuerst $\\int ${nm}(x)\\,\\mathrm{d}x$ kennen, sonst ist der Wert nicht bestimmbar.`, message: `Die ${nm}-Integrale stehen mit entgegengesetztem Vorzeichen da.`, why: "Gleiche Integrale mit entgegengesetztem Vorzeichen heben sich auf – ihr Wert ist egal.", tag: "g nötig geglaubt", short: "Gleiche Integrale mit Gegenvorzeichen fallen weg." },
    { text: `Die Anteile mit ${nm} verdoppeln sich zu $${2 * k}\\int ${nm}(x)\\,\\mathrm{d}x$ und bleiben stehen.`, message: "Prüfe die Vorzeichen: Ein Anteil steht mit Minus.", why: `Das Integral über ${k}${nm} kommt einmal mit + und einmal mit − vor.`, tag: "Anteile addiert", short: "Plus und Minus gleich großer Anteile ergeben 0." },
    { text: `Der Wert ist 0, weil sich alles aufhebt, auch ${what}.`, message: `Nur die Anteile mit ${nm} heben sich auf – der Rest bleibt.`, why: `Übrig bleibt das Integral von ${what}.`, tag: "alles aufgehoben", short: "Nur gleiche Anteile heben sich auf." },
  ];
  const mc = mcq(rng, R4[0], R4.slice(1), 4);
  const s1 = step("Welche Aussage beschreibt die Rechnung richtig?", [{ t: "text", parts: [`Berechne $${exprTex}$. Die Funktion ${nm} ist nicht bekannt.`] }, mc], `Die ${nm}-Anteile stehen mit den Faktoren +${k} und −${k} da. Was ergibt ihre Summe?`, "Gleiche Integrale mit Gegenvorzeichen fallen weg.", [
    wl("Zerlegen", "Summe aufteilen und Faktoren herausziehen.", variant === "cancel"
      ? `\\begin{aligned}${exprTex}&=\\int_${lim}${pTexS.startsWith("-") ? "" : ""}${integrand(pf)}\\mathrm{d}x-${k}\\int_${lim}${nm}\\,\\mathrm{d}x+${k}\\int_${lim}${nm}\\,\\mathrm{d}x\\end{aligned}`
      : `\\begin{aligned}${exprTex}&=${k}\\int_${lim}${nm}\\,\\mathrm{d}x+\\int_${lim}${integrand(pf)}\\mathrm{d}x-${k}\\int_${lim}${nm}\\,\\mathrm{d}x\\end{aligned}`),
    wl("Zusammenfassen", `Die Anteile mit ${nm} haben entgegengesetzte Vorzeichen und fallen weg.`, `${exprTex}=\\int_${lim}${integrand(pf)}\\mathrm{d}x`),
  ]);
  const s2 = { ...step("Gib den Wert an.", [{ t: "text", parts: [`$${exprTex}$ = `, tf(di.inp, { powers: true, fraction: true })] }], `Übrig bleibt das Integral von $${pTexS}$ über ${a} bis ${b}. Welche Stammfunktion brauchst du dafür?`, `Wert: ${mn(di.inp)}.`, [
    wl("Übrig bleibt", "Nur der Teil ohne unbekannte Funktion.", `\\int_${lim}${integrand(pf)}\\mathrm{d}x=\\left[${fxTex(fracStyle(di.F), SF)}\\right]_{${a}}^{${b}}=${di.tex}`),
  ]), hintRetry: `Eine Stammfunktion von $${pTexS}$ ist $${fxTex(fracStyle(di.F), SF)}$. Setze darin zuerst ${mn(String(a))} ein, danach ${mn(String(b))}.` };
  return clampRows({ context: `regeln3 ${variant} ${nm} ${a} ${b} ${k} ${pTexS}`, steps: [s1, s2] });
}
const regeln = (level: Level, rng: Rng): Draft => (level === 1 ? regelnL1(rng) : level === 2 ? regelnL2(rng) : regelnL3(rng));

export { regeln, integralBerechnen, integralLinear };
void mkR; void rInp; void rTex; void toR; void (null as unknown as R); void rDiv; void rMul; void rPow; void rSub; void rAdd; void rTexP; void be; void evalAt; void absExact; void sample; void randInt; void rq; void dFx; void fxFnOf; void numDeriv; void fname; void fLine; void iFx; void bigName; void K_ALL; void K_LIN_ET; void K_LIN_POT; void K_LN; void wrongAnti; void A_INFO; void mcqMulti; void integrand; void (null as unknown as Step);
export const k12StammfPart2Partial: BlockDef[] = [
  { id: "integral-rechenregeln", levels: ALL, generate: regeln },
  { id: "integral-berechnen", levels: ALL, generate: integralBerechnen },
  { id: "integral-linear-berechnen", levels: ALL, generate: integralLinear },
];
