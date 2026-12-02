// Jahrgang 12/13 · Kapitel 2.5 Produktregel (Teil 2): produktr-kette-linear, produktr-kette-nichtlinear [eA], produktr-fehlersuche,
// produktr-hoehere-ableitungen. Siehe scratchpad q/DESIGN-KAP2.md, 2.5.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { numberedRows } from "@schule/luecken/src/content/math";
import {
  breakEq,
  M, S, T, add, blk, chc, differs, ee, ep, epDerN, epEx, facCos, facExp, facExpSq, facLinPow, facPoly, facQuadPow, facSin, mathGap, fmt, mathOf, mis, mul, nn, nTex, nTxt, padd, pderive, pick, pol, prodRule, randInt, retry, sub, text, tm, withRetry, wl, type Ex, type Fac, type Keys, type Poly, type TMis,
} from "./util-k12-k2b";
import { NAMES, intro, nz, prime, primeTex, ruleMistakes, ruleWorked } from "./util-k12-k2b-prod";

export const prod2Blocks: BlockDef[] = [];
const KE: Keys = { exp: true };
const K0: Keys = {};

const innerMsg = "Die innere Ableitung fehlt.";
const innerWhy = "Bei einem verketteten Faktor kommt die Ableitung der inneren Funktion als Faktor dazu.";
const innerNext = "Kettenregel: äußere Ableitung mal innere Ableitung.";
const badTm = (e: Ex, who: string): TMis => tm(e.inp, innerMsg, innerWhy, innerNext, `${who} ohne innere Ableitung.`, { tag: "innere Ableitung fehlt", code: "kette.innere" });

// ===========================================================================
// 4. produktr-kette-linear

interface Frame { left: string; right: string; slot: Poly; wrong: Poly[] }
interface ChainSpec { u: Fac; v: Fac; keys: Keys; ctx: string; hintU: string; hintV: string; frame?: Frame }

function chainSpec(level: number, rng: Rng): ChainSpec {
  if (level === 1) {
    const k = pick(rng, [2, 3, 4, 5, -2, -3, -4, 0.5, -0.5]);
    const a = pick(rng, [1, 1, 2, 3, 4, 5, -1, -2, -3]);
    const u = facPoly([0, a]), v = facExp(k);
    return { u, v, keys: KE, ctx: "l1", hintU: `$u(x) = ${u.ex.tex}$: Was ist die Ableitung von x?`, hintV: `$v(x) = ${v.ex.tex}$: Der Exponent ist $${nTex(k)}x$. Welche Ableitung hat diese Hochzahl?` };
  }
  if (level === 2) {
    if (rng() < 0.55) {
      const k = pick(rng, [-1, -2, -3, 2, 0.5, -0.5]);
      const u = facPoly([nz(rng, -5, 5), pick(rng, [1, 2, 3, -1, -2])]), v = facExp(k);
      return { u, v, keys: KE, ctx: "l2-e", hintU: `$u(x) = ${u.ex.tex === "x" ? "x^1" : u.ex.tex}$: Welche Ableitung hat der Summand mit x?`, hintV: `$v(x) = ${v.ex.tex}$: Der Exponent ist $${nTex(k)}x$. Welche Regel brauchst du dafür?` };
    }
    const c = nz(rng, -3, 3), d = pick(rng, [1, -1, -2, 2, 3]);
    const u = facPoly([0, pick(rng, [1, 2, 3, 5, -2])]), v = facLinPow(d, c, 2);
    return { u, v, keys: K0, ctx: "l2-pot", hintU: `$u(x) = ${u.ex.tex === "x" ? "x^1" : u.ex.tex}$: Welche Ableitung hat der Summand mit x?`, hintV: `$v(x) = ${v.ex.tex}$: Die Klammer ist quadriert. Welche äußere Ableitung entsteht?` };
  }
  if (rng() < 0.6) {
    const a = pick(rng, [1, 2, 3, -1, -2]), b = nz(rng, -3, 3), k = pick(rng, [-1, -2, -3, 2, 3]);
    const slot = [2 * a + k * b, k * a];
    const u = facLinPow(a, b, 2), v = facExp(k);
    return { u, v, keys: KE, ctx: "l3-e", hintU: `$u(x) = ${u.ex.tex}$: Die Klammer ist quadriert. Welche Ableitung hat sie?`, hintV: `$v(x) = ${v.ex.tex}$: Der Exponent ist $${nTex(k)}x$. Welche Ableitung hat diese Hochzahl?`,
      frame: { left: `\\left(${pol([b, a]).tex}\\right)`, right: `\\,${ee(k).tex}`, slot, wrong: [[2 + k * b, k * a], [2 * a + k * b, -k * a]] } };
  }
  const a = pick(rng, [1, 2, 3, -1]), b = nz(rng, -3, 3), c = pick(rng, [2, 3, -1, -2]), d = nz(rng, -3, 3);
  if (a === c && b === d) return chainSpec(level, rng);
  const u = facLinPow(a, b, 2), v = facLinPow(c, d, 2);
  return { u, v, keys: K0, ctx: "l3-pot", hintU: `$u(x) = ${u.ex.tex}$: Die Klammer ist quadriert. Welche Ableitung hat sie?`, hintV: `$v(x) = ${v.ex.tex}$: Die Klammer ist quadriert. Welche Ableitung hat sie?`,
    frame: { left: `2\\left(${pol([b, a]).tex}\\right)\\left(${pol([d, c]).tex}\\right)`, right: "", slot: [a * d + b * c, 2 * a * c], wrong: [[b + d, a + c], [a * d - b * c, 2 * a * c]] } };
}

function chainTask(level: number, rng: Rng) {
  const nm = pick(rng, NAMES);
  const sp = chainSpec(level, rng);
  const { u, v, keys } = sp;
  const res = prodRule(u, v);
  const uBad: TMis[] = u.bad && level >= 3 ? [badTm(u.bad, "u′")] : [];
  const vBad: TMis[] = v.bad ? [badTm(v.bad, "v′")] : [];
  const s1 = S("Bilde die Ableitung u′ des ersten Faktors.", [text("u′(x) = ", T(u.d.inp, keys, uBad))], sp.hintU, `$u'(x)=${u.d.tex}$`,
    [wl(level === 3 ? "Kettenregel" : "Faktor ableiten", level === 3 ? "u ist verkettet: äußere Ableitung mal innere Ableitung." : "Nur der Faktor u wird abgeleitet.", `u(x)=${u.ex.tex}\\;\\Rightarrow\\;u'(x)=${u.d.tex}`), wl("Ergebnis", `Die Ableitung des ersten Faktors ist ${M(u.d.tex)}.`)]);
  const s2 = S("Bilde die Ableitung v′ des zweiten Faktors.", [text("v′(x) = ", T(v.d.inp, keys, vBad))], sp.hintV, `$v'(x)=${v.d.tex}$`,
    [wl("Kettenregel", "v ist verkettet: äußere Ableitung mal innere Ableitung.", `v(x)=${v.ex.tex}\\;\\Rightarrow\\;v'(x)=${v.d.tex}`), wl("Ergebnis", `Die Ableitung des zweiten Faktors ist ${M(v.d.tex)}.`)]);
  const innerBoth: TMis[] = [];
  if (v.bad) innerBoth.push(tm(add(mul(u.d, v.ex), mul(u.ex, v.bad)).inp, innerMsg, innerWhy, innerNext, "v′ ohne innere Ableitung.", { tag: "innere Ableitung fehlt", code: "kette.innere" }));
  if (u.bad && level >= 3) innerBoth.push(tm(add(mul(u.bad, v.ex), mul(u.ex, v.d)).inp, innerMsg, innerWhy, innerNext, "u′ ohne innere Ableitung.", { tag: "innere Ableitung fehlt", code: "kette.innere" }));
  const s3 = withRetry(S(`Bilde ${prime(nm)}(x) mit Produktregel und Kettenregel.`, [text(`${prime(nm)}(x) = `, T(res.inp, keys, [...ruleMistakes(u, v, 2), ...innerBoth]))],
    `Setze $u'(x) = ${u.d.tex}$ und $v'(x) = ${v.d.tex}$ in u′ · v + u · v′ ein: Wie lautet der erste Summand?`, `$${primeTex(nm)}(x)=${res.tex}$`, ruleWorked(nm, u, v, res, "")),
    `Der erste Summand ist $${mul(u.d, v.ex).tex}$. Der zweite entsteht aus u · v′.`);
  const steps = [s1, s2, s3];
  const fr = sp.frame;
  if (fr) {
    const slotEx = pol(fr.slot);
    const frame = `${primeTex(nm)}(x)=${fr.left}\\left(\\slot{0}\\right)${fr.right}`;
    const fin = `${primeTex(nm)}(x)=${fr.left}\\left(${slotEx.tex}\\right)${fr.right}`;
    const shared = fr.left || fr.right;
    const wrongs: TMis[] = fr.wrong.map((w) => tm(pol(w).inp, "Die Klammer stimmt nicht.", "Prüfe jeden Summanden: Beim Ausklammern darf kein Faktor oder Vorzeichen verloren gehen.", "Multipliziere die Klammer wieder aus und vergleiche mit der Summe von oben.", "Klammerinhalt prüfen.", { tag: "Klammer falsch", code: "ausklammern.klammer" }));
    steps.push(S("Klammere die gemeinsamen Faktoren aus.", [mathOf(breakEq(`${primeTex(nm)}(x)`, res.tex)), mathGap(frame, T(slotEx.inp, keys, wrongs))],
      `Teile beide Summanden von $${res.tex}$ durch $${shared}$: Was bleibt in der Klammer?`, `$${fin}$`,
      [wl("Gemeinsame Faktoren", "Beide Summanden enthalten die gleichen Faktoren.", `${primeTex(nm)}(x)=${res.tex}`), wl("Ausklammern", "Der Rest kommt in die letzte Klammer.", fin)]));
  }
  return { context: sp.ctx, intro: intro(nm, u, v), steps };
}
prod2Blocks.push(blk("produktr-kette-linear", (level, rng) => chainTask(level, rng)));

// ===========================================================================
// 5. produktr-kette-nichtlinear [eA]

function nlSpec(level: number, rng: Rng): { u: Fac; v: Fac; ctx: string; frame?: { left: string; right: string; slot: Poly; wrong: Poly[] }; vFirst: boolean } {
  if (level === 1) {
    const s = pick(rng, [1, -1, 1, -1, 2]);
    const a = pick(rng, [1, 2, 3, 4, 5, 6, 8, -2, -4]);
    const slot = [a, 0, 2 * s * a];
    return { u: facPoly([0, a]), v: facExpSq(s), ctx: "l1", vFirst: true, frame: { left: "", right: `\\,${facExpSq(s).ex.tex}`, slot, wrong: [[a, 0, s * a], [0, 0, 2 * s * a]] } };
  }
  if (level === 2) {
    const s = pick(rng, [1, -1, 2, -2, 0.5, -0.5]);
    const n = pick(rng, [1, 1, 2, 3]);
    const uPoly = Array.from({ length: n + 1 }, (_, i) => (i === n ? pick(rng, [1, 1, 2]) : 0));
    const c0 = uPoly[n];
    // f' = (n c x^(n-1) + 2 s c x^(n+1)) e^(s x²) = c x^(n-1) (n + 2 s x²) e^(s x²)
    const frameLeft = n === 1 ? (c0 === 1 ? "" : nTex(c0)) : `${c0 === 1 ? "" : nTex(c0)}${n - 1 === 1 ? "x" : `x^{${n - 1}}`}`;
    return { u: facPoly(uPoly), v: facExpSq(s), ctx: `l2-n${n}`, vFirst: true, frame: { left: frameLeft, right: `\\,${facExpSq(s).ex.tex}`, slot: [n, 0, 2 * s], wrong: [[n, 0, s], [1, 0, 2 * s]] } };
  }
  const c = pick(rng, [1, 2, 3, -1, -2]);
  const n = pick(rng, [2, 2, 3]);
  const k = pick(rng, [-1, -2, -3, -4, 1, 2, 4]);
  // u = (x² + c)^n, f' = (x² + c)^(n-1) (2n x + k (x² + c)) e^(kx)
  const slot = [k * c, 2 * n, k];
  return { u: facQuadPow(c, n), v: facExp(k), ctx: `l3-n${n}`, vFirst: false, frame: { left: n - 1 === 1 ? `\\left(${pol([c, 0, 1]).tex}\\right)` : `\\left(${pol([c, 0, 1]).tex}\\right)^{${n - 1}}`, right: `\\,${ee(k).tex}`, slot, wrong: [[k * c, 2, k], [k * c, 2 * n, -k]] } };
}

function nlTask(level: number, rng: Rng) {
  const nm = pick(rng, NAMES);
  const sp = nlSpec(level, rng);
  const { u, v } = sp;
  const res = prodRule(u, v);
  const keys: Keys = { exp: true };
  const steps: ReturnType<typeof S>[] = [];
  const selfTm = (f: Fac, who: string): TMis => tm(f.ex.inp, "Das ist die Funktion selbst. Gesucht ist die Ableitung.", "Die Hochzahl ist nicht x: Die Ableitung enthält noch die Ableitung der Hochzahl.", "Kettenregel: äußere Ableitung mal innere Ableitung.", `${who} wurde nicht abgeleitet.`, { tag: "nicht abgeleitet", code: "ableiten.nicht" });
  const wlChain = (f: Fac, which: string, text: string) => [wl("Kettenregel", text, `${which}(x)=${f.ex.tex}\\;\\Rightarrow\\;${which}'(x)=${f.d.tex}`), wl("Ergebnis", `Die Ableitung ist ${M(f.d.tex)}.`)];
  if (level < 3) {
    steps.push(S("Bilde die Ableitung v′ des zweiten Faktors.", [text("v′(x) = ", T(v.d.inp, keys, [selfTm(v, "v"), ...(v.bad ? [badTm(v.bad, "v′")] : [])]))],
      `$v(x) = ${v.ex.tex}$: Die Hochzahl ist keine lineare Funktion. Wie lautet ihre Ableitung?`, `$v'(x)=${v.d.tex}$`,
      wlChain(v, "v", "Äußere Funktion e hoch (…), innere Funktion die Hochzahl.")));
  } else {
    steps.push(S("Bilde die Ableitung u′ des ersten Faktors.", [text("u′(x) = ", T(u.d.inp, keys, [badTm(u.bad!, "u′")]))],
      `$u(x) = ${u.ex.tex}$: Die innere Funktion enthält x², ihre Ableitung ist nicht 1. Was ergibt sie nach der Kettenregel?`, `$u'(x)=${u.d.tex}$`,
      wlChain(u, "u", "Äußere Funktion: Potenz, innere Funktion: x² + c.")));
    steps.push(S("Bilde die Ableitung v′ des zweiten Faktors.", [text("v′(x) = ", T(v.d.inp, keys, v.bad ? [badTm(v.bad, "v′")] : []))],
      `$v(x) = ${v.ex.tex}$: Bei der Kettenregel kommen 2 Faktoren zusammen. Welche Ableitung hat die Hochzahl?`, `$v'(x)=${v.d.tex}$`,
      wlChain(v, "v", "v ist verkettet: äußere Ableitung mal innere Ableitung.")));
  }
  const mistakes: TMis[] = [...ruleMistakes(u, v, 2)];
  if (v.bad) mistakes.push(tm(add(mul(u.d, v.ex), mul(u.ex, v.bad)).inp, innerMsg, innerWhy, innerNext, "v′ ohne innere Ableitung.", { tag: "innere Ableitung fehlt", code: "kette.innere" }));
  if (level === 3 && u.bad) mistakes.push(tm(add(mul(u.bad, v.ex), mul(u.ex, v.d)).inp, innerMsg, innerWhy, innerNext, "u′ ohne innere Ableitung.", { tag: "innere Ableitung fehlt", code: "kette.innere" }));
  steps.push(withRetry(S(`Bilde ${prime(nm)}(x).`, [text(`${prime(nm)}(x) = `, T(res.inp, keys, mistakes))], `Setze die Ableitungen von $u(x) = ${u.ex.tex}$ und $v(x) = ${v.ex.tex}$ in die 2 Summanden ein.`, `$${primeTex(nm)}(x)=${res.tex}$`, ruleWorked(nm, u, v, res, "")),
    `Der erste Summand ist $${mul(u.d, v.ex).tex}$. Der zweite entsteht aus u · v′.`));
  const fr = sp.frame!;
  const slotEx = pol(fr.slot);
  const frame = `${primeTex(nm)}(x)=${fr.left}\\left(\\slot{0}\\right)${fr.right}`;
  const fin = `${primeTex(nm)}(x)=${fr.left}\\left(${slotEx.tex}\\right)${fr.right}`;
  const wrongs = fr.wrong.map((w) => tm(pol(w).inp, "Die Klammer stimmt nicht.", "Prüfe jeden Summanden: Beim Ausklammern darf kein Faktor oder Vorzeichen verloren gehen.", "Multipliziere die Klammer wieder aus und vergleiche mit der Summe von oben.", "Klammerinhalt prüfen.", { tag: "Klammer falsch", code: "ausklammern.klammer" }));
  steps.push(S("Klammere die gemeinsamen Faktoren aus.", [mathOf(breakEq(`${primeTex(nm)}(x)`, res.tex)), mathGap(frame, T(slotEx.inp, keys, wrongs))],
    `Teile beide Summanden von $${res.tex}$ durch $${fr.left || fr.right}$: Was bleibt in der Klammer?`, `$${fin}$`,
    [wl("Gemeinsame Faktoren", "Beide Summanden enthalten dieselben Faktoren.", `${primeTex(nm)}(x)=${res.tex}`), wl("Ausklammern", "Der Rest kommt in die Klammer.", fin)]));
  return { context: sp.ctx, intro: intro(nm, u, v), steps };
}
prod2Blocks.push(blk("produktr-kette-nichtlinear", (level, rng) => nlTask(level, rng)));

// ===========================================================================
// 6. produktr-fehlersuche

const KINDS: Record<number, string[]> = {
  1: ["Es steht nur der Summand u′ · v da.", "Es steht nur der Summand u · v′ da.", "Zwischen den Summanden steht Minus statt Plus.", "Beim Ableiten von u bleibt ein Summand ohne x stehen."],
  2: ["Die innere Ableitung (Faktor k) fehlt.", "Ein Summand der Produktregel fehlt.", "u′ und v′ wurden multipliziert.", "Zwischen den Summanden steht Minus statt Plus."],
  3: ["Bei u fehlt die innere Ableitung.", "Ein Summand der Produktregel fehlt.", "u′ und v′ wurden multipliziert.", "Zwischen den Summanden steht Minus statt Plus."],
};
const LETTERS = ["A", "B", "C", "D"];

interface FsFam { u: Fac; v: Fac; uPoly?: Poly; keys: Keys }

function fsFam(level: number, rng: Rng, type: number): FsFam {
  if (level === 1) {
    const t = randInt(rng, 0, 2);
    const p: Poly = t === 0 ? [nz(rng, -9, 9), pick(rng, [1, 2, 3, 4, 5, -1, -2, -3])] : t === 1 ? [nz(rng, -9, 9), 0, pick(rng, [1, 1, 2, 3])] : [nz(rng, -6, 6), pick(rng, [-4, -3, -2, 2, 3, 4]), 1];
    return { u: facPoly(p), v: facExp(1), uPoly: p, keys: KE };
  }
  if (level === 2) {
    if (type === 0) {
      const k = pick(rng, [2, 3, 4, -1, -2, -3, 0.5, -0.5]);
      const p: Poly = pick(rng, [[nz(rng, -6, 6), pick(rng, [1, 2, 3, -1, -2])], [0, pick(rng, [1, 2, 3, 4, 5, -2])], [0, 0, pick(rng, [1, 1, 2])]]);
      return { u: facPoly(p), v: facExp(k), uPoly: p, keys: KE };
    }
    const k = pick(rng, [2, 3, 4, -2, 0.5]), r = pick(rng, [0, 0, 1, -1, 2, -2]);
    const p: Poly = pick(rng, [[0, 1], [0, 0, 1], [0, pick(rng, [2, 3, 5])]]);
    return { u: facPoly(p), v: rng() < 0.5 ? facSin(k, r) : facCos(k, r), uPoly: p, keys: { trig: true } };
  }
  const a = pick(rng, [2, 3, -1, -2]), b = nz(rng, -4, 4), n = pick(rng, [2, 2, 3]);
  const c = pick(rng, [1, 2, 3, -1, -2, 5]), d = nz(rng, -6, 6);
  return { u: facLinPow(a, b, n), v: facPoly([d, c]), uPoly: [d, c], keys: K0 };
}

/** fehlerhafte Ableitung zu Art kind */
function fsWrong(level: number, fam: FsFam, kind: number, rng: Rng): Ex | null {
  const { u, v } = fam;
  if (level === 1) {
    if (kind === 0) return mul(u.d, v.ex);
    if (kind === 1) return mul(u.ex, v.d);
    if (kind === 2) return sub(mul(u.d, v.ex), mul(u.ex, v.d));
    const p = fam.uPoly!;
    if (p[0] === 0) return null;
    return add(mul(pol(padd(pderive(p), [p[0]])), v.ex), mul(u.ex, v.d));
  }
  if (kind === 0) return level === 2 ? (v.bad ? add(mul(u.d, v.ex), mul(u.ex, v.bad)) : null) : (u.bad ? add(mul(u.bad, v.ex), mul(u.ex, v.d)) : null);
  if (kind === 1) return rng() < 0.5 ? mul(u.d, v.ex) : mul(u.ex, v.d);
  if (kind === 2) return mul(u.d, v.d);
  return sub(mul(u.d, v.ex), mul(u.ex, v.d));
}

function fsTask(level: number, rng: Rng) {
  const nm = pick(rng, NAMES);
  const type = level === 2 ? randInt(rng, 0, 1) : 0;
  const kinds = KINDS[level];
  const wrongIdx = randInt(rng, 0, 3);
  const kind = randInt(rng, 0, 3);
  let lines: { f: Ex; d: Ex; fam: FsFam }[] = [];
  let wrongEx: Ex | null = null;
  retry(() => {
    lines = [];
    const seen = new Set<string>();
    for (let i = 0; i < 4; i++) {
      const fam = retry(() => { const q = fsFam(level, rng, type); const key = mul(q.u.ex, q.v.ex).inp; if (seen.has(key)) return null; seen.add(key); return q; });
      lines.push({ f: mul(fam.u.ex, fam.v.ex), d: prodRule(fam.u, fam.v), fam });
    }
    wrongEx = fsWrong(level, lines[wrongIdx].fam, kind, rng);
    if (!wrongEx) return null;
    if (!differs(wrongEx, lines[wrongIdx].d)) return null;
    return true;
  });
  const keys = lines[0].fam.keys;
  const wf = lines[wrongIdx];
  const shown = lines.map((l, i) => (i === wrongIdx ? wrongEx! : l.d));
  // Zeilen als Text: A/B/C/D koralle in der Nummern-Spalte, „=“ untereinander; lange rechte Seiten brechen vor einem Plus/Minus um
  const eqRows = (lhs: string, t: string): string[] => {
    const parts = breakEq(lhs, t, 22).replace(/^\\begin\{aligned\}/, "").replace(/\\end\{aligned\}$/, "").split("\\\\").map((x) => x.trim());
    return parts.map((x, k) => (k === 0 ? x.replace("&=", "=") : x.replace(/^&\s*(\\quad)?\s*/, "\\quad ")));
  };
  const lineRows = (i: number, gap?: string): string[] => [...eqRows(`${nm}(x)`, lines[i].f.tex), ...(gap ? [`${primeTex(nm)}(x)=${gap}`] : eqRows(`${primeTex(nm)}(x)`, shown[i].tex))];
  const rowsTex = (i: number, gap?: string) => numberedRows(lineRows(i, gap), { label: (k) => (k === 0 ? LETTERS[i] : "") });
  const lineTex = (i: number) => rowsTex(i);
  const intro: Content[] = [text(`Vier Schüler:innen haben ${prime(nm)} berechnet. Genau eine Rechnung ist falsch.`)];
  const s1 = S("In welcher Zeile steckt der Fehler?", [...lines.map((_, i) => mathOf(lineTex(i))), chc(rng, LETTERS.map((l) => `Zeile ${l}`), wrongIdx, Object.fromEntries(LETTERS.map((l, i) => [i, { message: `In Zeile ${l} steht eine richtige Ableitung.`, why: "Diese Zeile stimmt mit u′ · v + u · v′ überein.", next: "Rechne die anderen Zeilen mit der Produktregel nach.", short: "Diese Zeile ist richtig." }])), { keep: true })],
    `Beginne bei Zeile A mit $${lines[0].f.tex}$: Welche Zeile weicht von u′ · v + u · v′ ab?`, `Der Fehler steht in Zeile ${LETTERS[wrongIdx]}.`,
    [wl("Nachrechnen", "Jede Zeile wird mit der Produktregel nachgerechnet.", `${primeTex(nm)}(x)=u'(x)\\,v(x)+u(x)\\,v'(x)`), wl("Richtige Ableitung der Zeile " + LETTERS[wrongIdx], `In Zeile ${LETTERS[wrongIdx]} gilt:`, `${primeTex(nm)}(x)=${wf.d.tex}`), wl("Fehlerhafte Zeile", "Dort steht aber:", `\\err{${wrongEx!.tex}}`)]);
  const s2 = S(`Welcher Fehler steckt in Zeile ${LETTERS[wrongIdx]}?`, [mathOf(lineTex(wrongIdx)), chc(rng, kinds, kind, Object.fromEntries(kinds.map((_, i) => [i, { message: "Vergleiche die Zeile noch einmal mit der Produktregel.", why: "Die Art des Fehlers erkennst du, wenn du die richtige Ableitung danebenlegst.", next: "Schreibe u′ · v + u · v′ hin und prüfe, welcher Summand oder Faktor abweicht.", short: "Das ist ein anderer Fehler." }])), { keep: false })],
    `Rechne Zeile ${LETTERS[wrongIdx]} Schritt für Schritt mit der Produktregel nach und vergleiche mit deiner eigenen Ableitung.`, kinds[kind],
    [wl("Richtig wäre", "So lautet die Produktregel mit den Faktoren der Zeile.", `${primeTex(nm)}(x)=${wf.d.tex}`), wl("Fehlerart", kinds[kind], `\\err{${wrongEx!.tex}}`)]);
  const mistakes: TMis[] = [tm(wrongEx!.inp, "Das ist die fehlerhafte Zeile selbst.", "Du hast die falsche Zeile abgeschrieben.", "Rechne mit der Produktregel neu: u′ · v + u · v′.", "Die fehlerhafte Zeile wurde übernommen.", { tag: "Fehler übernommen", code: "fehlersuche.abgeschrieben" }), ...ruleMistakes(wf.fam.u, wf.fam.v)];
  const s3 = withRetry(S(`Korrigiere Zeile ${LETTERS[wrongIdx]}: Ersetze die falsche Ableitung durch die richtige.`, [mathGap(rowsTex(wrongIdx, "\\slot{0}"), T(wf.d.inp, keys, mistakes))],
    `Für $${wf.f.tex}$ lautet die Produktregel u′ · v + u · v′. Welche Ableitungen gehören in die Lücke?`, `$${primeTex(nm)}(x)=${wf.d.tex}$`, [wl("Richtige Zeile " + LETTERS[wrongIdx], kinds[kind], `${primeTex(nm)}(x)=${wf.d.tex}`)]),
    `Der erste Summand ist $${mul(wf.fam.u.d, wf.fam.v.ex).tex}$. Der zweite entsteht aus u · v′.`);
  return { context: `l${level}-k${kind}`, intro, steps: [s1, s2, s3] };
}
prod2Blocks.push(blk("produktr-fehlersuche", (level, rng) => fsTask(level, rng)));

// ===========================================================================
// 7. produktr-hoehere-ableitungen

/** f^(n) von (ax + b)e^(kx): (k^n a x + n k^(n-1) a + k^n b) e^(kx) */
const nth = (a: number, b: number, k: number, n: number): [number, number] => [k ** n * a, n * k ** (n - 1) * a + k ** n * b];

function higherTask(level: number, rng: Rng) {
  const nm = pick(rng, NAMES);
  const k = level === 3 && rng() < 0.5 ? -1 : 1;
  const a = level === 1 ? pick(rng, [1, 1, 2, 3, -1, -2]) : level === 2 ? pick(rng, [1, 1, 1, 2, 3]) : pick(rng, [2, 3, 4, 5, -2, -3, -4]);
  const b = level === 3 ? nz(rng, -12, 12) : level === 1 ? nz(rng, -6, 6) : randInt(rng, -6, 6);
  const f = ep([b, a], k);
  const fx = epEx(f);
  const keys = KE;
  const d = (n: number) => epEx(epDerN(f, n));
  const stepD = (n: number, hint: string, mist: TMis[]) => {
    const prev = n === 1 ? fx : d(n - 1);
    const prevP = epDerN(f, Math.max(n - 1, 0))[0].p;
    const kind = n === 1 ? "erste" : n === 2 ? "zweite" : "dritte";
    return withRetry(S(`Bilde die ${kind} Ableitung ${prime(nm, n)}.`, [text(`${prime(nm, n)}(x) = `, T(d(n).inp, keys, mist))], hint, `$${primeTex(nm, n)}(x)=${d(n).tex}$`,
      [wl("Ausgangsterm", n === 1 ? "Ableiten mit der Produktregel." : `Ableiten mit der Produktregel, ausgehend von ${prime(nm, n - 1)}.`, `${primeTex(nm, n - 1)}(x)=${prev.tex}`), wl("Ableiten", "u′ · v + u · v′ und e ausklammern.", `${primeTex(nm, n)}(x)=${d(n).tex}`)]),
      `Der erste Summand ist $${mul(pol(pderive(prevP)), ee(k)).tex}$. Der zweite entsteht aus $${pol(prevP).tex}$ mal der Ableitung der e-Potenz${k === -1 ? " (bei e^(−x) kommt der Faktor −1 dazu)" : ""}.`);
  };
  const baseMist = (n: number): TMis[] => {
    const prevEp = epDerN(f, n - 1);
    const out: TMis[] = [];
    out.push(tm(epEx(prevEp).inp, `Das ist noch ${prime(nm, n - 1)}. Leite noch einmal ab.`, `${prime(nm, n)} ist die Ableitung von ${prime(nm, n - 1)}.`, "Wende die Produktregel noch einmal an.", "Nicht noch einmal abgeleitet.", { tag: "zu wenig abgeleitet", code: "ableiten.zu-wenig" }));
    if (k === -1) {
      const wrong = epEx([{ p: padd(pderive(prevEp[0].p), prevEp[0].p), k }]);
      out.push(tm(wrong.inp, "Vorzeichen: (e^(−x))′ = −e^(−x).", "Beim Ableiten von e^(−x) kommt der Faktor −1 dazu.", "Leite beide Faktoren ab und achte auf die innere Ableitung −1.", "Der Faktor −1 aus der Hochzahl fehlt.", { tag: "Vorzeichen e^(−x)", code: "kette.innere" }));
    }
    return out;
  };
  const intro = [text(`Leite ${nm} mehrfach ab.`), mathOf(`${nm}(x)=${fx.tex}`)];
  if (level === 1) return { context: `l1-k${k}`, intro, steps: [stepD(1, `Bei $${nm}(x) = ${fx.tex}$: Welche Ableitung hat der Faktor $${pol([b, a]).tex}$?`, baseMist(1).slice(1)), stepD(2, `Leite ${prime(nm)} zur 2. Ableitung ab: Welche Ableitung hat der e-Faktor?`, baseMist(2))] };
  if (level === 2) {
    const n = pick(rng, [4, 5, 6, 7]);
    const [, dn] = nth(a, b, k, n);
    const aTex = a === 1 ? "" : nTex(a), aTxt = a === 1 ? "" : fmt(a);
    const frame = `${nm}^{(${n})}(x)=\\left(${aTex}x+\\slot{0}\\right)e^{x}`;
    const mist: Mistake[] = [mis(b + n, "Der Faktor vor x wird in jedem Schritt mitgezählt.", `Jede Ableitung addiert den Wert ${nTxt(a)} (die Ableitung von ${nTxt(a)}x) zum Absolutglied.`, "Prüfe das Muster an f′, f″, f‴: Wie ändert sich das Absolutglied von Schritt zu Schritt?", 0, "Das Absolutglied wächst um den Faktor vor x."), mis(b + (n - 1) * a, "Zähle die Ableitungen noch einmal: Wie oft wurde abgeleitet?", "Bei f^(n) wird genau n-mal abgeleitet.", "Prüfe das Muster an f′ (n = 1): Welches Absolutglied hat sie?", 0, "n-mal abgeleitet."), mis(a * n, "Das Absolutglied von f wird nicht weggelassen.", "Zum Anfangsglied b kommen bei jedem Ableiten a dazu.", "Prüfe das Muster an f′ und f″.", 0, "Das Anfangsglied b gehört dazu.")].filter((m) => m.value !== dn);
    return { context: `l2-n${n}`, intro, steps: [stepD(1, `Bei $${nm}(x) = ${fx.tex}$: Welche 2 Faktoren leitest du ab?`, baseMist(1).slice(1)), stepD(2, `Leite ${prime(nm)} zur 2. Ableitung ab: Welcher Faktor bleibt in beiden Summanden?`, baseMist(2)), stepD(3, `Leite ${prime(nm, 2)} zur 3. Ableitung ab: Wie verändert sich das Absolutglied?`, baseMist(3)),
      withRetry(S(`Welche Zahl fehlt in der Formel für die ${n}. Ableitung?`, [mathGap(frame, nn(dn, mist, { decimal: true }))],
        `Vergleiche ${prime(nm)}, ${prime(nm, 2)} und ${prime(nm, 3)}: Wie wächst das Absolutglied bis zur ${n}. Ableitung?`, `${nm}^(${n})(x) = (${aTxt}x ${sgTxt(dn)}) · e^x`,
        [wl("Muster", "Bei jeder Ableitung kommt zum Absolutglied der Faktor vor x dazu.", `${nm}^{(n)}(x)=\\bigl(${aTex}x${sgTex(b)}+${a === 1 ? "" : `${nTex(a)}\\cdot `}n\\bigr)e^{x}`), wl("Einsetzen", `Für n = ${n}:`, `${nm}^{(${n})}(x)=\\bigl(${aTex}x${sgTex(dn)}\\bigr)e^{x}`)]),
        `Bei jeder Ableitung kommt ${nTxt(a)} zum Absolutglied hinzu. Bei ${prime(nm)} steht ${nTxt(b + a)}, bei ${prime(nm, 2)} ${nTxt(b + 2 * a)}.`)] };
  }
  const n = pick(rng, [4, 5]);
  const [c, dn] = nth(a, b, k, n);
  const eK = ee(k).tex, eTxt = k === 1 ? "e^x" : "e^(−x)";
  const frame = `${nm}^{(${n})}(x)=\\left(\\slot{0}\\,x+\\slot{1}\\right)${eK}`;
  const mistC: Mistake[] = k === -1 ? [mis(-c, "Prüfe das Vorzeichen: Jede Ableitung von e^(−x) wechselt es.", "Bei e^(−x) kommt in jedem Schritt ein Faktor −1 dazu; bei n Ableitungen ist es (−1)^n.", "Schreibe f′ und f″ auf und achte auf das Vorzeichen vor x.", 0, "Vorzeichen (−1)^n.")] : [mis(a * n, "Der Faktor vor x ändert sich bei e^x nicht.", "Beim Ableiten von (ax + b)e^x bleibt der Faktor vor x gleich a.", "Prüfe an f′ und f″.", 0, "Der Faktor vor x bleibt a.")];
  const mistD: Mistake[] = [mis(k === -1 ? -dn : b + (n - 1) * a, "Prüfe das Muster noch einmal an f′ und f″.", "Das Absolutglied ändert sich in jedem Schritt; zähle genau, wie oft abgeleitet wird.", "Schreibe f′, f″ und f‴ auf und suche das Muster.", 0, "Muster prüfen.")].filter((m) => m.value !== dn);
  const hintE = `Leite ${prime(nm)} noch einmal ab: Welches Vorzeichen hat der Klammerwert?${k === -1 ? " Bei e^(−x): Welches Vorzeichen bringt die innere Ableitung −1?" : ""}`;
  const patTex = k === 1 ? `${nm}^{(n)}(x)=\\bigl(${nTex(a)}x${sgTex(b)}${a < 0 ? "-" : "+"}${nTex(Math.abs(a))}n\\bigr)e^{x}` : `${nm}^{(n)}(x)=(-1)^{n}\\bigl(${nTex(a)}x${sgTex(b)}${a < 0 ? "+" : "-"}${nTex(Math.abs(a))}n\\bigr)e^{-x}`;
  return { context: `l3-k${k}`, intro, steps: [stepD(1, k === 1 ? `Bei $${nm}(x) = ${fx.tex}$: Welche Ableitung hat der Faktor $${pol([b, a]).tex}$?` : `Welche Ableitung hat der Faktor $${pol([b, a]).tex}$?`, baseMist(1).slice(1)), stepD(2, hintE, baseMist(2)),
    S(`Ergänze die Formel für die ${n}. Ableitung.`, [mathGap(frame, nn(c, mistC, { decimal: true }), nn(dn, mistD, { decimal: true }))],
      `Vergleiche ${prime(nm)} und ${prime(nm, 2)}: Wie ändert sich das Absolutglied bis zur ${n}. Ableitung?`, `${nm}^(${n})(x) = (${fmt(c)}x ${sgTxt(dn)}) · ${eTxt}`,
      [wl("Muster", k === 1 ? "Der Faktor vor x bleibt a, das Absolutglied wächst bei jedem Schritt um a." : "Bei jeder Ableitung wechselt das Vorzeichen; das Absolutglied ändert sich um den Faktor vor x.", patTex), wl("Einsetzen", `Für n = ${n}:`, `${nm}^{(${n})}(x)=\\bigl(${nTex(c)}x${sgTex(dn)}\\bigr)${eK}`)])] };
}
const sgTex = (v: number) => (v < 0 ? `-${nTex(-v)}` : `+${nTex(v)}`);
const sgTxt = (v: number) => (v < 0 ? `− ${fmt(-v)}` : `+ ${fmt(v)}`);
prod2Blocks.push(blk("produktr-hoehere-ableitungen", (level, rng) => higherTask(level, rng)));
