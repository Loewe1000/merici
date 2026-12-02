// Jahrgang 12/13 · Kapitel 2.5 Produktregel: produktr-regel, produktr-ausklammern, produktr-extremstellen (hier),
// produktr-kette-linear, produktr-kette-nichtlinear [eA], produktr-fehlersuche, produktr-hoehere-ableitungen (util-k12-k2b-prod2.ts).
// Siehe scratchpad q/DESIGN-KAP2.md, 2.5.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import {
  ensure, near, C, M, S, T, add, blk, chc, ee, eConst, ep, epAt, epDer, epEx, facCos, facExp, facPoly, facRecip, facRecipSq, facRoot, facSin, differs, mathGap, mathOf, mul, nTex, nn, mis, pick, pol, prodRule, randInt, retry, sub, text, tm, withRetry, wl, pderive, padd, pscale, pat, fmt, nTxt, type Ex, type Fac, type Keys, type Poly, type TMis,
} from "./util-k12-k2b";

export const prodBlocks: BlockDef[] = [];

export const KE: Keys = { exp: true };
export const KR: Keys = { roots: true, fraction: true };
export const KT: Keys = { trig: true };

export const NAMES = ["f", "g", "h"];
export const nz = (rng: Rng, lo: number, hi: number): number => retry(() => { const v = randInt(rng, lo, hi); return v !== 0 ? v : null; });
export const randA = (rng: Rng) => pick(rng, [1, 2, 3, 4, 5, -1, -2, -3]);
export const prime = (nm: string, n = 1) => nm + (n === 1 ? "′" : n === 2 ? "″" : n === 3 ? "‴" : `⁽${n}⁾`);
export const primeTex = (nm: string, n = 1) => nm + "'".repeat(n);

const dLine = (u: Fac, v: Fac) => `u'(x)=${u.d.tex},\\qquad v'(x)=${v.d.tex}`;
const facsLine = (u: Fac, v: Fac) => `u(x)=${u.ex.tex},\\qquad v(x)=${v.ex.tex}`;

/** Aufgabeneinleitung: f(x) = u(x) · v(x) mit benannten Faktoren */
export function intro(nm: string, u: Fac, v: Fac): Content[] {
  return [mathOf(`${nm}(x)=u(x)\\cdot v(x)`), mathOf(`\\begin{aligned}u(x)&=${u.ex.tex}\\\\ v(x)&=${v.ex.tex}\\end{aligned}`)];
}

const SUMMAND = "Die Produktregel hat zwei Summanden: u′ · v und u · v′. Hier steht nur einer.";
const SUMMAND_NEXT = "Schreibe beide Summanden hin und setze die Ableitungen ein.";

/** Fehler-Terme zum Ergebnis u′v + uv′ (Faktoren u, v mit Ableitungen); row = Zeile des Lösungswegs mit der Produktregel */
export function ruleMistakes(u: Fac, v: Fac, row = 0): TMis[] {
  const out: TMis[] = [];
  const prodOfDerivs = mul(u.d, v.d);
  out.push(tm(mul(u.d, v.ex).inp, "Es fehlt ein Summand: Beide Faktoren werden je einmal abgeleitet.", SUMMAND, SUMMAND_NEXT, "Es fehlt u · v′.", { tag: "ein Summand fehlt", code: "produkt.summand-fehlt", row }));
  out.push(tm(mul(u.ex, v.d).inp, "Es fehlt ein Summand: Beide Faktoren werden je einmal abgeleitet.", SUMMAND, SUMMAND_NEXT, "Es fehlt u′ · v.", { tag: "ein Summand fehlt", code: "produkt.summand-fehlt", row }));
  if (differs(prodOfDerivs, mul(u.d, v.ex)) && differs(prodOfDerivs, mul(u.ex, v.d))) out.push(tm(prodOfDerivs.inp, "Die Ableitung eines Produkts ist nicht das Produkt der Ableitungen.", "Probe mit x · x = x²: Die Ableitung ist 2x, das Produkt der Ableitungen wäre aber nur 1 · 1 = 1.", "Bilde zwei Summanden: u′ · v und u · v′.", "Hier wurde u′ · v′ gerechnet.", { tag: "u′ · v′", code: "produkt.u-strich-v-strich", row }));
  out.push(tm(sub(mul(u.d, v.ex), mul(u.ex, v.d)).inp, "Ein Vorzeichen zwischen den Summanden stimmt nicht.", "Die Produktregel verbindet u′ · v und u · v′ mit Plus; Minuszeichen entstehen erst beim Einsetzen der Ableitungen.", "Schreibe zuerst u′ · v + u · v′ hin und setze dann ein.", "Das Rechenzeichen zwischen den Summanden.", { tag: "Minus statt Plus", code: "produkt.minus", row }));
  return out;
}

export function ruleWorked(nm: string, u: Fac, v: Fac, res: Ex, last: string, lastTex?: string): ReturnType<typeof wl>[] {
  return [
    wl("Faktoren benennen", "Der Term ist ein Produkt aus zwei Faktoren.", facsLine(u, v)),
    wl("Faktoren ableiten", "Jeder Faktor wird für sich abgeleitet.", dLine(u, v)),
    wl("Produktregel", "Einsetzen in „u′ mal v plus u mal v′“.", `${primeTex(nm)}(x)=u'(x)\\,v(x)+u(x)\\,v'(x)=${res.tex}`),
    ...(last ? [wl("Zusammenfassen", last, lastTex)] : []),
  ];
}

// ===========================================================================
// 1. produktr-regel

function uFirstMistakes(u: Fac): TMis[] {
  const out: TMis[] = [tm(u.ex.inp, "Das ist u selbst. Gesucht ist die Ableitung u′.", "u′ ist die Ableitung des Faktors, nicht der Faktor selbst.", "Leite u Summand für Summand ab.", "u wurde nicht abgeleitet.", { tag: "nicht abgeleitet", code: "ableiten.nicht" })];
  return out;
}
function constMistake(p: Poly): TMis[] {
  if (p.length < 2 || p[0] === 0) return [];
  return [tm(pol(padd(pderive(p), [p[0]])).inp, "Ein Summand ohne x fällt beim Ableiten weg.", "Die Ableitung einer Konstanten ist 0.", "Streiche alle Summanden ohne x.", "Konstanten fallen weg.", { tag: "Konstante bleibt", code: "ableiten.konstante" })];
}

/** TeX eines Summanden c·x^e (ohne Klammern) */
const mono = (c: number, e: number): string => {
  if (e === 0) return nTex(c);
  const coef = c === 1 ? "" : c === -1 ? "-" : nTex(c);
  return `${coef}${e === 1 ? "x" : `x^{${e}}`}`;
};
/** Erster Summand der Ableitung mit Ergebnis; nur wenn mindestens zwei Summanden mit x dastehen */
function derivRetry(p: Poly): string | undefined {
  const terms = p.map((c, i) => ({ c, i })).filter((t) => t.i > 0 && t.c !== 0);
  if (terms.length < 2) return undefined;
  const lead = terms[terms.length - 1];
  return `Der Summand $${mono(lead.c, lead.i)}$ ergibt abgeleitet $${mono(lead.c * lead.i, lead.i - 1)}$. Der Rest folgt Summand für Summand.`;
}

export const sinCosMist = (f: Fac): TMis[] => f.ex.inp === "sin(x)"
  ? [tm("-cos(x)", "Die Ableitung von sin(x) ist cos(x), ohne Minus.", "Nur bei cos steht in der Ableitung ein Minus.", "Welche der beiden Funktionen hat in der Ableitung ein Minus?", "(sin(x))′ = cos(x).", { tag: "Vorzeichen", code: "trig.vorzeichen" })]
  : f.ex.inp === "cos(x)"
    ? [tm("sin(x)", "Die Ableitung von cos(x) ist −sin(x).", "Beim Ableiten von cos(x) entsteht ein Minus.", "Schreibe das Minus vor den Sinus.", "(cos(x))′ = −sin(x).", { tag: "Minus vergessen", code: "trig.vorzeichen" })]
    : [];

function ruleTask(level: number, rng: Rng) {
  const nm = pick(rng, NAMES);
  let u: Fac, v: Fac, ctx: string, keys: Keys, hintV: string, vMis: TMis[], uMis: TMis[] = [], uPoly: Poly = [0], hintU = "";
  if (level === 1) {
    keys = KE;
    const t = randInt(rng, 0, 5);
    let p: Poly;
    switch (t) {
      case 0: p = [0, 1]; break;
      case 1: p = [nz(rng, -9, 9), randA(rng)]; break;
      case 2: p = [nz(rng, -9, 9), 0, 1]; break;
      case 3: p = [0, pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5]), 1]; break;
      case 4: p = [nz(rng, -9, 9), 0, pick(rng, [2, 3])]; break;
      default: p = [pick(rng, [0, 0, 2, -3, 4]), 0, 0, 1]; break;
    }
    uPoly = p; u = facPoly(p); v = facExp(1); ctx = `e-p${t}`;
    uMis = [...uFirstMistakes(u), ...constMistake(p)];
    hintV = `Der Faktor $${v.ex.tex}$: Welche Ableitung hat e hoch x? Die Basis ist e, nicht x.`;
    vMis = [tm("x*e^x", "Die Potenzregel gilt hier nicht: x steht im Exponenten.", "Bei x² wird der Exponent nach vorn gezogen. Bei e^x steht das x aber im Exponenten, die Basis ist e.", "Erinnere dich an die Ableitung von e^x.", "(e^x)′ ist wieder e^x.", { tag: "Potenzregel statt e-Regel", code: "produkt.e-potenzregel" })];
  } else if (level === 2) {
    keys = KR;
    const t = randInt(rng, 0, 4);
    const lin = (): Poly => [nz(rng, -9, 9), pick(rng, [1, 2, 3, 4, 5])];
    const rootMis = [tm("1/√x", "Im Nenner steht 2 · √x.", "√x = x^(1/2): Der Faktor 1/2 kommt nach vorn, der neue Exponent ist −1/2.", "Schreibe √x als Potenz mit Exponent 1/2 und leite ab.", "(√x)′ = 1/(2√x).", { tag: "Faktor 2 fehlt", code: "wurzel.faktor" })];
    if (t === 0 || t === 1) {
      const n = t === 0 ? 2 : 3;
      uPoly = lin(); u = facPoly(uPoly); v = facPoly(Array.from({ length: n + 1 }, (_, i) => (i === n ? 1 : 0)));
      hintV = `$v(x) = ${v.ex.tex}$: Welche Hochzahl kommt beim Ableiten als Faktor nach vorn?`;
      vMis = [tm(`${n === 2 ? "x" : "3x^3"}`, n === 2 ? "Der Exponent 2 kommt als Faktor nach vorn." : "Der Exponent wird um 1 kleiner.", "Bei x^n ist die Ableitung n · x^(n−1).", n === 2 ? "Schreibe 2 vor das x." : "Wie lautet der neue Exponent?", `(x${n === 2 ? "²" : "³"})′ = ${n === 2 ? "2x" : "3x²"}.`, { tag: "Potenzregel", code: "potenz.regel" })];
      ctx = `lin-x${n}`;
    } else if (t === 2 || t === 3) {
      uPoly = t === 2 ? lin() : [0, 0, pick(rng, [1, 1, 2])]; u = facPoly(uPoly); v = facRoot;
      hintV = "√x = x^(1/2): Welcher Faktor kommt beim Ableiten nach vorn?"; vMis = rootMis; ctx = t === 2 ? "lin-wurzel" : "x2-wurzel";
    } else {
      uPoly = lin(); u = facPoly(uPoly); v = pick(rng, [facRecip, facRecipSq]);
      const sq = v === facRecipSq;
      hintV = `$v(x) = ${v.ex.tex}$: Welche Hochzahl kommt als Faktor nach vorn, welches Vorzeichen?`;
      vMis = [tm(sq ? "2/x^3" : "1/x^2", "Beachte das Vorzeichen: Der Exponent ist negativ.", "Bei x^(−n) kommt −n als Faktor nach vorn, die Ableitung ist negativ.", "Welches Vorzeichen hat der Faktor, der nach vorn kommt?", "Die Ableitung ist negativ.", { tag: "Vorzeichen", code: "potenz.negativ" })];
      ctx = sq ? "lin-1/x2" : "lin-1/x";
    }
    uMis = [...uFirstMistakes(u), ...(t === 3 ? [] : constMistake(uPoly))];
  } else {
    keys = KT;
    const t = randInt(rng, 0, 4);
    const trig = pick(rng, [facSin(1, 0), facCos(1, 0)]);
    if (t === 0) { u = facPoly([0, 1]); v = trig; }
    else if (t === 1 || t === 2) { u = facPoly([nz(rng, -9, 9), pick(rng, [1, 2, 3, 4, 5, -1, -2, -3])]); v = trig; }
    else if (t === 3) { u = facPoly([0, 0, pick(rng, [1, 1, 2])]); v = trig; }
    else { u = facSin(1, 0); v = facCos(1, 0); }
    ctx = `trig${t}`;
    uMis = t === 4 ? sinCosMist(u) : uFirstMistakes(u);
    hintU = t === 4 ? "Genau 1 der Funktionen sin(x) und cos(x) bekommt in der Ableitung ein Minus. Welche?" : hintU;
    vMis = sinCosMist(v);
    hintV = "Genau 1 der Funktionen sin(x) und cos(x) bekommt in der Ableitung ein Minus. Welche?";
  }
  if (!hintU) hintU = `$u(x) = ${u.ex.tex === "x" ? "x^1" : u.ex.tex}$: Welche Hochzahlen stehen in den Summanden?`;
  const res = prodRule(u, v);
  const uRetry = level === 1 ? derivRetry(uPoly) : undefined;
  const s1 = withRetry(S("Bilde die Ableitung u′ des ersten Faktors.", [text("u′(x) = ", T(u.d.inp, keys, uMis))], hintU, `$u'(x)=${u.d.tex}$`,
    [wl("Faktor ableiten", "Nur der Faktor u wird abgeleitet.", `u(x)=${u.ex.tex}\\;\\Rightarrow\\;u'(x)=${u.d.tex}`), wl("Ergebnis", `Die Ableitung des ersten Faktors ist ${M(u.d.tex)}.`)]), uRetry);
  const s2 = S("Bilde die Ableitung v′ des zweiten Faktors.", [text("v′(x) = ", T(v.d.inp, keys, vMis))], hintV, `$v'(x)=${v.d.tex}$`,
    [wl("Faktor ableiten", "Nur der Faktor v wird abgeleitet.", `v(x)=${v.ex.tex}\\;\\Rightarrow\\;v'(x)=${v.d.tex}`), wl("Ergebnis", `Die Ableitung des zweiten Faktors ist ${M(v.d.tex)}.`)]);
  const s3 = withRetry(S(`Bilde ${prime(nm)}(x) mit der Produktregel.`, [text(`${prime(nm)}(x) = `, T(res.inp, keys, ruleMistakes(u, v, 2)))],
    `Setze $u'(x) = ${u.d.tex}$ und $v'(x) = ${v.d.tex}$ in u′ · v + u · v′ ein: Welcher Summand entsteht aus u′ · v?`, `$${primeTex(nm)}(x)=${res.tex}$`, ruleWorked(nm, u, v, res, "Zusammenfassen ist nicht verlangt: Beide Summanden mit den eingesetzten Ableitungen sind das Ergebnis.")),
    `Der erste Summand der Produktregel ist $${mul(u.d, v.ex).tex}$. Der zweite entsteht aus u · v′.`);
  return { context: ctx, intro: intro(nm, u, v), steps: [s1, s2, s3] };
}
prodBlocks.push(blk("produktr-regel", (level, rng) => ruleTask(level, rng)));

// ===========================================================================
// 2. produktr-ausklammern

/** Ausgangsterm p′·e^(kx) + k·p·e^(kx) (unvereinfacht) und Klammer p′ + k·p */
function rawSum(p: Poly, k: number): { raw: Ex; bracket: Poly; term1: Ex; term2: Ex } {
  const term1 = mul(pol(pderive(p)), ee(k));
  const term2 = mul(mul(C(k), pol(p)), ee(k));
  const raw = add(term1, term2);
  return { raw, bracket: padd(pderive(p), pscale(p, k)), term1, term2 };
}
const xp = (n: number) => (n === 1 ? "x" : `x^{${n}}`);
const gcdI = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdI(b, a % b));

function ausklammernTask(level: number, rng: Rng) {
  const nm = pick(rng, NAMES);
  let p: Poly, k: number, nPow = 0, ctx: string, cc = 1;
  if (level === 1) {
    k = 1;
    const t = randInt(rng, 0, 3);
    p = t === 0 ? [nz(rng, -9, 9), randA(rng)] : t === 1 ? [nz(rng, -9, 9), 0, pick(rng, [1, 1, 2, 3])] : t === 2 ? [nz(rng, -6, 6), pick(rng, [-4, -3, -2, 2, 3, 4]), 1] : [nz(rng, -6, 6), 0, 0, 1];
    ctx = `l1-${t}`;
  } else if (level === 2) {
    nPow = randInt(rng, 2, 5);
    ({ k, cc } = retry(() => {
      const kk = pick(rng, [2, 3, 4, -2, -3, 0.5, -0.5]);
      const c = pick(rng, [1, 1, 1, 2, 3]);
      return Number.isInteger(kk) && gcdI(Math.abs(c * nPow), Math.abs(c * kk)) !== 1 ? null : { k: kk, cc: c };
    }));
    p = Array.from({ length: nPow + 1 }, (_, i) => (i === nPow ? cc : 0));
    ctx = `l2-${nPow}`;
  } else {
    k = pick(rng, [-1, -1, -2, -3, 2]);
    const t = randInt(rng, 0, 3);
    p = t === 0 ? [nz(rng, 1, 6), 0, -1] : t === 1 ? [nz(rng, -5, 5), 0, 1] : t === 2 ? [nz(rng, 1, 5), pick(rng, [-3, -2, 2, 3]), -1] : [nz(rng, -5, 5), pick(rng, [-4, -2, 2, 4]), 1];
    ctx = `l3-${t}`;
  }
  const { raw, bracket: bracketAll, term1, term2 } = rawSum(p, k);
  const bracket = level === 2 ? [cc * nPow, cc * k] : bracketAll;
  const fExp = ee(k);
  const answerBracket = pol(bracket);
  // halbe Koeffizienten als Bruch mit x im Zähler (x/2 statt 1/2·x), damit der Term eindeutig ist
  const halb = (v: number, body: string, first: boolean): string => {
    const sign = v < 0 ? "-" : first ? "" : "+";
    const a = Math.abs(v);
    if (Number.isInteger(a)) return sign + (body && a === 1 ? "" : nTex(a)) + body;
    const n = Math.round(a * 2);
    return `${sign}\\frac{${n === 1 ? "" : n}${body}}{2}`;
  };
  const bracketTex = level === 2 ? `${halb(bracket[1], "x", true)}${halb(bracket[0], "", false)}` : answerBracket.tex;
  const common = level === 2 ? `${xp(nPow - 1)}\\,${fExp.tex}` : fExp.tex;
  const commonPlain = level === 2 ? `$${xp(nPow - 1)}\\cdot ${fExp.tex}$` : `$${fExp.tex}$`;
  const opts: { text: string; right: boolean; msg: string }[] = [];
  const eTex = `$${fExp.tex}$`;
  if (level === 1 || level === 3) {
    const pTex = pol(p).tex;
    opts.push({ text: eTex, right: true, msg: "" });
    opts.push({ text: "$x$", right: false, msg: "x steht nur im Faktor vor e, nicht in beiden Summanden." });
    opts.push({ text: `$${/[+-]/.test(pTex.slice(1)) ? `\\left(${pTex}\\right)` : pTex}$`, right: false, msg: "Dieser Faktor steht nur in einem der beiden Summanden." });
    opts.push({ text: `$x\\,${fExp.tex}$`, right: false, msg: "x steht nur in einem Summanden, also kann es nicht ausgeklammert werden." });
  } else {
    opts.push({ text: `$${xp(nPow - 1)}\\,${fExp.tex}$`, right: true, msg: "" });
    opts.push({ text: eTex, right: false, msg: "Du kannst noch mehr ausklammern: Auch eine Potenz von x steht in beiden Summanden." });
    opts.push({ text: `$${xp(nPow)}\\,${fExp.tex}$`, right: false, msg: "Die höchste Potenz steht nur im zweiten Summanden." });
    opts.push({ text: nPow >= 3 ? `$${xp(nPow - 2)}\\,${fExp.tex}$` : `$x^{${nPow + 1}}\\,${fExp.tex}$`, right: false, msg: nPow >= 3 ? "Das steht zwar in beiden Summanden, aber du kannst noch mehr ausklammern." : "Diese Potenz steht in keinem der beiden Summanden." });
  }
  const mc = chc(rng, opts.map((o) => o.text), 0, Object.fromEntries(opts.map((o, i) => [i, { message: o.msg, why: "Ausklammern geht nur mit einem Faktor, der in beiden Summanden steht – und mit dem größten solchen Faktor.", next: "Schreibe beide Summanden mit allen Faktoren hin und suche, was in beiden vorkommt." }]).filter(([i]) => i !== 0)));
  const s1 = S("Welcher Faktor steht in beiden Summanden?", [mathOf(`${nm}'(x)=${raw.tex}`), mc],
    `Zerlege $${nm}'(x) = ${raw.tex}$ in die 2 Summanden: Welcher Faktor steht in beiden?`, `Gemeinsamer Faktor: ${common === "" ? "" : `$${common}$`}.`,
    [wl("Summanden vergleichen", "Vergleiche die Faktoren der beiden Summanden.", `${term1.tex}\\qquad ${term2.tex}`), wl("Gemeinsamer Faktor", `In beiden Summanden steht ${commonPlain}.`)]);
  const lead = level === 2 ? `${xp(nPow - 1)}\\,${fExp.tex}` : fExp.tex;
  const slotTerm = T(answerBracket.inp, KE, [
    tm(mul(pol(bracket), ee(k)).inp, "In der Klammer steht kein e mehr.", "Der gemeinsame Faktor e^(kx) steht schon vor der Klammer; er bleibt nicht noch einmal in der Klammer.", "Teile jeden Summanden durch den ausgeklammerten Faktor.", "Der Faktor e steht doppelt.", { tag: "e doppelt", code: "ausklammern.e-doppelt" }),
    tm(pol(level === 2 ? [cc * nPow, -cc * k] : padd(pderive(p), pscale(p, -k))).inp, "Das Vorzeichen vor dem zweiten Summanden stimmt nicht.", "Die Summanden werden addiert: Beim Ausklammern bleibt das Vorzeichen jedes Summanden stehen.", "Prüfe das Vorzeichen jedes Glieds in der Klammer.", "Vorzeichen falsch übernommen.", { tag: "Vorzeichen", code: "ausklammern.vorzeichen" }),
    ...(k !== 1 ? [tm(pol(level === 2 ? [cc * nPow, cc] : padd(pderive(p), p)).inp, "Ein Zahlenfaktor aus dem zweiten Summanden fehlt in der Klammer.", `Im zweiten Summanden steht der Zahlenfaktor ${nTxt(k)}; er gehört in die Klammer.`, "Teile den zweiten Summanden durch den ausgeklammerten Faktor und achte auf alle Zahlenfaktoren.", "Der Zahlenfaktor aus v′ fehlt.", { tag: "Faktor k fehlt", code: "ausklammern.faktor" })] : []),
  ]);
  const frame = level === 2 ? `${nm}'(x)=${lead}\\left(\\slot{0}\\right)` : `${nm}'(x)=\\left(\\slot{0}\\right)\\cdot ${fExp.tex}`;
  const firstRest = level === 2 ? pol([cc * nPow]) : pol(pderive(p));
  const s2 = withRetry(S(`Klammere ${level === 2 ? "den gemeinsamen Faktor" : fExp.tex.includes("^") ? "den e-Faktor" : "den gemeinsamen Faktor"} aus.`, [mathOf(`${nm}'(x)=${raw.tex}`), mathGap(frame, slotTerm)],
    `Teile $${term1.tex}$ durch ${commonPlain}: Was bleibt übrig?`,
    `$${nm}'(x)=${level === 2 ? lead : ""}\\left(${bracketTex}\\right)${level === 2 ? "" : `\\cdot ${fExp.tex}`}$`,
    [wl("Ausgangsterm", "Beide Summanden enthalten den gemeinsamen Faktor.", `${nm}'(x)=${raw.tex}`), wl("Ausklammern", "Der Rest jedes Summanden kommt in die Klammer.", `${nm}'(x)=${level === 2 ? `${lead}\\bigl(${bracketTex}\\bigr)` : `\\bigl(${bracketTex}\\bigr)${fExp.tex}`}`)]),
    `Der erste Summand ergibt geteilt durch ${commonPlain} den Rest $${firstRest.tex}$. Teile den zweiten Summanden genauso.`);
  return { context: ctx, intro: [mathOf(`${nm}(x)=${mul(pol(p), ee(k)).tex}`)], steps: [s1, s2] };
}
prodBlocks.push(blk("produktr-ausklammern", (level, rng) => ausklammernTask(level, rng)));

// ===========================================================================
// 3. produktr-extremstellen

const ART = ["Hochpunkt", "Tiefpunkt"];
type Stp = ReturnType<typeof S>;
const paren = (t: string) => (t.startsWith("-") ? `\\left(${t}\\right)` : t);

/** exakter y-Wert c · e^r als Ausdruck */
const yExact = (c: number, r: number): Ex => mul(C(c), eConst(r));
/** a·x₀ + b als TeX-Rechnung: „2\cdot(-1)+3“ */
const linAt = (a: number, b: number, x0: number): string => `${a === 1 ? "" : a === -1 ? "-" : `${nTex(a)}\\cdot `}${a === 1 || a === -1 ? paren(nTex(x0)) : paren(nTex(x0))}${b === 0 ? "" : b < 0 ? `-${nTex(-b)}` : `+${nTex(b)}`}`;
const expAt = (k: number, x0: number): string => (k === 1 ? nTex(x0) : `${nTex(k)}\\cdot ${paren(nTex(x0))}`);

function yMistakes(c: number, r: number, x0: number, k: number): TMis[] {
  const out: TMis[] = [];
  if (c !== 1) out.push(tm(yExact(1, r).inp, "Der Faktor vor e fehlt.", "f(x₀) ist das Produkt aus dem Klammerwert und e^(k · x₀). Der Klammerwert ist hier nicht 1.", "Setze x₀ in beide Faktoren ein.", "Der Klammerwert wurde vergessen.", { tag: "Faktor fehlt", code: "extrem.y-faktor" }));
  if (k !== 1 && x0 !== 0) out.push(tm(yExact(c, x0).inp, "Im Exponenten steht k · x₀, nicht nur x₀.", "Die Stelle x₀ wird in e^(kx) eingesetzt: Der Exponent ist k · x₀.", "Rechne den Exponenten k · x₀ aus.", "Der Exponent ist k · x₀.", { tag: "Exponent falsch", code: "extrem.y-exponent" }));
  if (c !== 0) out.push(tm(yExact(-c, r).inp, "Prüfe das Vorzeichen.", "Das Vorzeichen des Klammerwerts muss stimmen.", "Setze x₀ in die Klammer ein.", "Vorzeichen des Klammerwerts.", { tag: "Vorzeichen", code: "extrem.y-vorzeichen" }));
  return out;
}

function extremumPick(rng: Rng, o: { ks: number[]; xs: number[]; as: number[]; bMax?: number }) {
  return retry(() => {
    const k = pick(rng, o.ks), x0 = pick(rng, o.xs), a = pick(rng, o.as);
    const b = -a * (x0 + 1 / k);
    if (!Number.isInteger(b) || Math.abs(b) > (o.bMax ?? 9)) return null;
    if (a * x0 + b === 0 || Math.abs(k * x0) > 4) return null;
    return { k, x0, a, b };
  });
}

const stepRuleS1 = (nm: string, p: Poly, k: number, res1: Ex): Stp => {
  const uF = facPoly(p), vF = facExp(k);
  return withRetry(S(`Bilde die erste Ableitung ${prime(nm)}.`, [text(`${prime(nm)}(x) = `, T(res1.inp, KE, ruleMistakes(uF, vF, 2)))],
    `Bei ${nm}: Welche Ableitung hat der Faktor $${uF.ex.tex}$?`, `$${primeTex(nm)}(x)=${res1.tex}$`,
    [...ruleWorked(nm, uF, vF, prodRule(uF, vF), ""), wl("Ausklammern", "Der Faktor e^(kx) steht in beiden Summanden.", `${primeTex(nm)}(x)=${res1.tex}`)]),
    `Der erste Summand ist $${mul(uF.d, vF.ex).tex}$. Der zweite entsteht aus $${uF.ex.tex}$ mal der Ableitung der e-Potenz.`);
};

function extremLin(level: number, rng: Rng) {
  const nm = pick(rng, NAMES);
  const { k, x0, a, b } = level === 1
    ? extremumPick(rng, { ks: [1, 1, -1], xs: [-3, -2, -1, 1, 2, 3], as: [1, 1, 2, 3, -1, -2] })
    : extremumPick(rng, { ks: [1, -1, 2, -2, 0.5, -0.5], xs: [-2, -1, -0.5, 0.5, 1, 2, 3], as: [1, 2, 3, 4, -1, -2, -3] });
  const p: Poly = [b, a];
  const f = ep(p, k);
  const f1 = epDer(f), f2 = epDer(f1);
  const brEx = pol(f1[0].p);
  const brTex = /[+-]/.test(brEx.tex.slice(1)) ? `\\left(${brEx.tex}\\right)` : brEx.tex;
  const fx = epEx(f), res1 = epEx(f1), f2Ex = epEx(f2);
  const art = epAt(f2, x0) > 0 ? 1 : 0;
  const c = a * x0 + b, r = k * x0;
  ensure(near(epAt(f1, x0), 0, 1e-9) && near(epAt(f, x0), c * Math.exp(r)), "Extremstelle/y-Wert (lin)");
  const eFac = ee(k).tex;
  const fTex = `${primeTex(nm)}(x)`;
  const s1 = stepRuleS1(nm, p, k, res1);
  // Faktor mit Nullstelle
  const opt2 = [`nur der Faktor ${M(brEx.tex)} kann 0 werden`, `nur der Faktor ${M(eFac)} kann 0 werden`, "beide Faktoren können 0 werden", "kein Faktor kann 0 werden"];
  const mc2 = chc(rng, opt2, 0, {
    1: { message: "e hoch irgendetwas ist nie 0.", why: "Eine Potenz mit positiver Basis e ist immer größer als 0.", next: "Welcher der beiden Faktoren kann 0 werden?", short: "e^(kx) ist immer positiv." },
    2: { message: "Nur einer der beiden Faktoren kann 0 werden.", why: "e^(kx) ist für jedes x positiv.", next: "Welcher Faktor kann 0 werden?", short: "e^(kx) ist nie 0." },
    3: { message: "Die Klammer ist eine lineare Funktion: Sie hat eine Nullstelle.", why: "Eine Gerade, die nicht waagerecht ist, schneidet die x-Achse.", next: "Setze die Klammer gleich 0.", short: "Die Klammer hat eine Nullstelle." },
  });
  const s2 = S(`Welcher Faktor von ${prime(nm)} kann 0 werden?`, [mathOf(`${fTex}=${brTex}\\cdot ${eFac}`), mc2],
    `Kann der Faktor $${eFac}$ für ein $x$ gleich 0 werden? Die Hochzahl ist $${nTex(k)}\\cdot x$.`, `Nur die Klammer kann 0 werden, denn $${eFac}>0$ für alle $x$.`,
    [wl("Nullprodukt", "Ein Produkt ist genau dann 0, wenn einer seiner Faktoren 0 ist.", `${fTex}=0\\iff ${brEx.tex}=0\\ \\text{ oder }\\ ${eFac}=0`), wl("e-Faktor", "e hoch eine Zahl ist immer positiv, also nie 0.", `${eFac}>0`), wl("Klammer", "Also bleibt nur die Klammer.", `${brEx.tex}=0`)]);
  // x₀
  const xRoot = -b / a;
  const mist3: Mistake[] = [];
  if (Math.abs(xRoot - x0) > 1e-9) mist3.push(mis(xRoot, `Gesucht ist die Stelle mit ${prime(nm)}(x) = 0, nicht die Nullstelle von ${nm}.`, `Du hast ${nm}(x) = 0 gelöst. Für Extremstellen braucht man die Ableitung.`, `Setze die Klammer von ${prime(nm)} gleich 0.`, 0, `Hier wurde ${nm}(x) = 0 gelöst.`));
  if (x0 !== 0) mist3.push(mis(-x0, "Prüfe das Vorzeichen beim Auflösen.", "Beim Umstellen der Gleichung wechselt ein Summand beim Seitenwechsel das Vorzeichen.", "Probe: Setze deine Zahl in die Klammer ein.", 0, "Vorzeichen beim Umstellen."));
  const brConst = f1[0].p[0], brCoef = f1[0].p[1];
  const s3 = withRetry(S(`Bestimme die Stelle x₀ mit ${prime(nm)}(x₀) = 0.`, [mathOf(`${brEx.tex}=0`), text("x₀ = ", nn(x0, mist3, { decimal: true }))],
    `In $${brEx.tex} = 0$: Welchen Summanden ohne x bringst du zuerst auf die andere Seite?`, `$x_0=${nTex(x0)}$`,
    [wl("Gleichung", "Die Klammer wird gleich 0 gesetzt.", `${brEx.tex}=0`), wl("Lösen", "Nach x auflösen.", `x_0=${nTex(x0)}`)]),
    Math.abs(brCoef) > 1 && brConst !== 0 ? `Bringe ${nTex(brConst)} auf die andere Seite, dann steht $${nTex(brCoef)}x=${nTex(-brConst)}$ da. Durch welche Zahl teilst du?` : undefined);
  // Art
  const f2val = pat(f2[0].p, x0);
  const mc4 = chc(rng, ART, art, { [1 - art]: { message: `Prüfe das Vorzeichen von ${prime(nm, 2)}(x₀).`, why: `${prime(nm, 2)}(x₀) > 0 bedeutet Tiefpunkt, ${prime(nm, 2)}(x₀) < 0 bedeutet Hochpunkt.`, next: "Setze x₀ ein und achte nur auf das Vorzeichen: e hoch etwas ist immer positiv.", short: `Das Vorzeichen von ${prime(nm, 2)}(x₀) entscheidet.` } }, { keep: true });
  const artWorked = [wl("Einsetzen", "Setze x₀ in die zweite Ableitung ein.", `${primeTex(nm, 2)}(${nTex(x0)})=${nTex(f2val)}\\cdot ${ee(k).tex.replace(/x/, `\\left(${nTex(x0)}\\right)`)}`), wl("Vorzeichen", `e hoch eine Zahl ist positiv, also entscheidet der Klammerwert ${fmt(f2val)}.`, `${primeTex(nm, 2)}(${nTex(x0)})${art ? ">" : "<"}0\\Rightarrow\\text{${ART[art]}}`)];
  const s4 = S(`Welche Art von Extrempunkt liegt bei x₀ = ${nTxt(x0)} vor?`, level === 1 ? [mathOf(`${primeTex(nm, 2)}(x)=${f2Ex.tex}`), mc4] : [mc4],
    level === 1 ? `Setze x₀ = ${nTxt(x0)} in f″ ein: Welches Vorzeichen hat die Klammer?` : `Bilde f″ und setze x₀ = ${nTxt(x0)} ein: Welches Vorzeichen steht vor e?`,
    `${prime(nm, 2)}(x₀) ${art ? "> 0: Tiefpunkt" : "< 0: Hochpunkt"}.`, artWorked);
  const yEx = yExact(c, r);
  const s5 = withRetry(S("Berechne den y-Wert des Extrempunkts exakt.", [text(`${nm}(x₀) = `, T(yEx.inp, { exp: true, exact: true }, yMistakes(c, r, x0, k)))],
    `Setze x₀ in den 1. Faktor von ${nm} ein: Welchen Wert hat die Klammer?`, `$${nm}(${nTex(x0)})=${yEx.tex}$`,
    [wl("Einsetzen", "x₀ wird in die Funktion eingesetzt.", `${nm}(${nTex(x0)})=\\left(${linAt(a, b, x0)}\\right)\\cdot e^{${expAt(k, x0)}}`), wl("Ergebnis", `Der Punkt ist ${M(`${art ? "T" : "H"}\\left(${nTex(x0)}\\mid ${yEx.tex}\\right)`)}.`, `${nm}(${nTex(x0)})=${yEx.tex}`)]),
    `Die Klammer wird bei x₀ = ${nTxt(x0)} zu $${nTex(c)}$. Setze x₀ dann auch in den Exponenten von e ein.`);
  const intro = [text(`Bestimme den Extrempunkt des Graphen von ${nm}.`), mathOf(`${nm}(x)=${fx.tex}`)];
  if (level === 1) return { context: `lin-k${k}`, intro, steps: [s1, s2, s3, s4, s5] };
  const s3b = withRetry(S(`Bilde die zweite Ableitung ${prime(nm, 2)}.`, [text(`${prime(nm, 2)}(x) = `, T(f2Ex.inp, KE, [tm(res1.inp, `Das ist noch ${prime(nm)}. Leite noch einmal ab.`, `${prime(nm, 2)} ist die Ableitung von ${prime(nm)}.`, `Wende die Produktregel auf ${prime(nm)} an.`, `${prime(nm)} wurde nicht noch einmal abgeleitet.`, { tag: "nur einmal abgeleitet", code: "ableiten.zu-wenig" })]))],
    `Leite $${fTex} = ${res1.tex}$ noch einmal ab: Welche Faktoren enthält der erste Summand?`, `$${primeTex(nm, 2)}(x)=${f2Ex.tex}$`,
    [wl("Erste Ableitung", "Ausgangspunkt ist die erste Ableitung.", `${fTex}=${res1.tex}`), wl("Zweite Ableitung", "Noch einmal mit der Produktregel ableiten.", `${primeTex(nm, 2)}(x)=${f2Ex.tex}`)]),
    `Der erste Summand ist $${mul(pol(pderive(f1[0].p)), ee(k)).tex}$. Der zweite entsteht aus dem Klammerwert mal der Ableitung der e-Potenz.`);
  return { context: `lin-k${k}`, intro, steps: [s1, s3, s3b, s4, s5] };
}

const ANZ = ["keine reelle Lösung", "genau eine Lösung", "genau zwei Lösungen"];

function extremQuad(rng: Rng) {
  const nm = pick(rng, NAMES);
  const two = rng() < 0.65;
  let p: Poly, k: number, roots: number[] = [];
  if (two) {
    ({ p, k, roots } = retry(() => {
      const kk = pick(rng, [-1, -1, 1, 2, -2, 0.5, -0.5]);
      const r1 = randInt(rng, -4, 3), r2 = randInt(rng, r1 + 1, 4);
      const al = pick(rng, [1, 1, 1, 2, -1]);
      const be = -al * (r1 + r2) - (2 * al) / kk;
      const ga = al * r1 * r2 - be / kk;
      if (![be, ga].every((v) => Number.isInteger(v) && Math.abs(v) <= 9)) return null;
      if (Math.abs(kk * r1) > 4 || Math.abs(kk * r2) > 4) return null;
      return { p: [ga, be, al], k: kk, roots: [r1, r2] };
    }));
  } else {
    ({ p, k } = retry(() => {
      const kk = pick(rng, [-1, 1, 2, -2, 0.5, -0.5]);
      const al = pick(rng, [1, 1, 2, -1]);
      const be = randInt(rng, -4, 4), ga = randInt(rng, -6, 6);
      const A = kk * al, B = 2 * al + kk * be, Cc = be + kk * ga;
      if (B * B - 4 * A * Cc >= 0 || (ga === 0 && be === 0)) return null;
      return { p: [ga, be, al], k: kk };
    }));
  }
  const f = ep(p, k), f1 = epDer(f), f2 = epDer(f1);
  const res1 = epEx(f1), fx = epEx(f);
  const qEx = pol(f1[0].p);
  const qTexP = /[+-]/.test(qEx.tex.slice(1)) ? `\\left(${qEx.tex}\\right)` : qEx.tex;
  const fTex = `${primeTex(nm)}(x)`;
  const s1 = stepRuleS1(nm, p, k, res1);
  const mc2 = chc(rng, ANZ, two ? 2 : 0, {
    0: { message: "Die Klammer von f′ hat Nullstellen.", why: "Die Gleichung in der Klammer ist quadratisch; ihre Diskriminante ist hier nicht negativ.", next: "Berechne die Diskriminante der Klammer.", short: "Es gibt Lösungen." },
    1: { message: "Prüfe, ob die quadratische Gleichung eine oder zwei Lösungen hat.", why: "Genau eine Lösung gibt es nur, wenn die Diskriminante genau 0 ist.", next: "Berechne die Diskriminante der Klammer.", short: "Die Diskriminante ist nicht 0." },
    2: { message: "Hat die Klammer überhaupt Nullstellen?", why: "e hoch etwas ist nie null; nur die Klammer entscheidet. Ihre Diskriminante ist negativ.", next: "Berechne die Diskriminante der Klammer.", short: "Die Klammer hat keine Nullstelle." },
  }, { keep: true });
  const s2 = S(`Wie viele Lösungen hat die Gleichung ${prime(nm)}(x) = 0?`, [mathOf(`${fTex}=${qTexP}\\cdot ${ee(k).tex}`), mc2],
    `Kann die Klammer $${qEx.tex}$ 0 werden? e hoch etwas ist dabei nie 0.`, two ? "Die Klammer hat zwei Nullstellen." : "Die Klammer hat keine Nullstelle.",
    [wl("Nullprodukt", "Nur die Klammer kann 0 werden, denn e hoch eine Zahl ist positiv.", `${qEx.tex}=0`), wl("Anzahl", two ? "Die quadratische Gleichung hat zwei Lösungen." : "Die Diskriminante der Gleichung ist negativ: keine Lösung.", two ? `x_1=${nTex(roots[0])},\\ x_2=${nTex(roots[1])}` : "D<0")]);
  const intro = [text(`Untersuche ${nm} auf Extrempunkte.`), mathOf(`${nm}(x)=${fx.tex}`)];
  if (!two) {
    const sNo = S("Was folgt daraus für die Extrempunkte?", [mathOf(`${qEx.tex}=0`), chc(rng, [
      "Es gibt keine Extrempunkte, weil f′(x) = 0 keine Lösung hat.",
      "Es gibt einen Sattelpunkt, weil die Gleichung quadratisch ist.",
      "Es gibt zwei Extrempunkte, weil die Klammer quadratisch ist.",
    ], 0, {
      1: { message: "Ein Sattelpunkt verlangt f′(x) = 0 mit f″(x₀) ≠ 0.", why: "Hier hat schon f′(x) = 0 keine Lösung.", next: "Berechne die Diskriminante der Klammer.", short: "f′ = 0 hat keine Lösung." },
      2: { message: "Die Diskriminante ist negativ: Die Klammer hat keine Nullstelle.", why: "Eine quadratische Gleichung mit D < 0 hat keine reelle Lösung.", next: "Berechne die Diskriminante.", short: "D < 0." },
    })], "Was bedeutet es für f, wenn f′(x) = 0 keine Lösung hat?", "Keine Extrempunkte, weil die Klammer von f′ keine Nullstelle hat.",
      [wl("Diskriminante", "Die Klammer von f′ hat keine Nullstelle.", "D<0")]);
    sNo.showIf = { step: 1, gap: 0, equals: [0] };
    return { context: "quad-keine", intro, steps: [s1, s2, sNo] };
  }
  const show = { step: 1, gap: 0, equals: [2] };
  ensure(roots.every((x) => near(epAt(f1, x), 0, 1e-9)), "Extremstellen (quad)");
  const [r1, r2] = roots;
  const [qc, qb, qa] = f1[0].p;
  const qd = qb * qb - 4 * qa * qc;
  const s3 = withRetry(S(`Bestimme die beiden Lösungen x₁ < x₂ von ${prime(nm)}(x) = 0.`, [mathOf(`${qEx.tex}=0`), text("x₁ = ", nn(r1, [], { decimal: true }), ",  x₂ = ", nn(r2, [], { decimal: true }))],
    `Setze die Klammer $${qEx.tex}$ gleich 0: Welche Lösungsformel passt zu dieser quadratischen Gleichung?`, `$x_1=${nTex(r1)},\\ x_2=${nTex(r2)}$`,
    [wl("Gleichung", "Die Klammer wird gleich 0 gesetzt.", `${qEx.tex}=0`), wl("Lösen", "Quadratische Gleichung lösen.", `x_1=${nTex(r1)},\\quad x_2=${nTex(r2)}`)]),
    qd !== r1 && qd !== r2 ? `Die Diskriminante ergibt hier $${nTex(qd)}$: Quadrat des Koeffizienten vor x minus das Vierfache des Produkts der beiden anderen. Ziehe daraus die Wurzel.` : undefined);
  s3.showIf = show;
  const art = (x: number) => (epAt(f2, x) > 0 ? 1 : 0);
  const a1 = art(r1), a2 = art(r2);
  const sel = (a: number) => ({ gap: "select" as const, options: ART, answer: a, mistakes: [{ option: 1 - a, message: `Prüfe das Vorzeichen von ${prime(nm, 2)} an dieser Stelle.`, why: `${prime(nm, 2)} > 0 bedeutet Tiefpunkt, ${prime(nm, 2)} < 0 Hochpunkt.`, next: "Setze die Stelle in die zweite Ableitung ein; e hoch etwas ist immer positiv.", short: "Das Vorzeichen der zweiten Ableitung entscheidet." }] });
  const s4 = S("Bestimme die Art der beiden Extrempunkte.", [text(`Bei x = ${nTxt(r1)} liegt ein `, sel(a1), `, bei x = ${nTxt(r2)} ein `, sel(a2), ".")],
    `Prüfe das Vorzeichen von ${fTex} links und rechts von x = ${nTxt(r1)}.`, `x = ${nTxt(r1)}: ${ART[a1]}; x = ${nTxt(r2)}: ${ART[a2]}.`,
    [wl("Zweite Ableitung", "Noch einmal mit der Produktregel ableiten.", `${primeTex(nm, 2)}(x)=${epEx(f2).tex}`), wl("Vorzeichen", "e hoch etwas ist positiv; der Klammerwert entscheidet.", `${primeTex(nm, 2)}(${nTex(r1)})${a1 ? ">" : "<"}0,\\quad ${primeTex(nm, 2)}(${nTex(r2)})${a2 ? ">" : "<"}0`)]);
  s4.showIf = show;
  const y = (x: number) => yExact(pat(p, x), k * x);
  const s5 = withRetry(S("Berechne die y-Werte beider Extrempunkte exakt.", [text(`${nm}(${nTxt(r1)}) = `, T(y(r1).inp, { exp: true, exact: true }, yMistakes(pat(p, r1), k * r1, r1, k)), `,  ${nm}(${nTxt(r2)}) = `, T(y(r2).inp, { exp: true, exact: true }, yMistakes(pat(p, r2), k * r2, r2, k)))],
    `Setze x = ${nTxt(r1)} und x = ${nTxt(r2)} in ${nm} ein: Was bleibt vor e stehen?`, `$${nm}(${nTex(r1)})=${y(r1).tex}$, $${nm}(${nTex(r2)})=${y(r2).tex}$`,
    [wl("Erste Stelle", "Einsetzen in die Funktion.", `${nm}(${nTex(r1)})=${y(r1).tex}`), wl("Zweite Stelle", "Einsetzen in die Funktion.", `${nm}(${nTex(r2)})=${y(r2).tex}`)]),
    `Die Klammer wird bei x = ${nTxt(r1)} zu $${nTex(pat(p, r1))}$. Setze ${nTxt(r2)} genauso ein.`);
  s5.showIf = show;
  return { context: "quad-zwei", intro, steps: [s1, s2, s3, s4, s5] };
}

prodBlocks.push(blk("produktr-extremstellen", (level, rng) => (level === 3 ? extremQuad(rng) : extremLin(level, rng))));
