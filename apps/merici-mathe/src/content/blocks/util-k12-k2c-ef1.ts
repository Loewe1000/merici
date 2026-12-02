// Jahrgang 12/13 · Kapitel 2.7 (Teil 1): efgraph-grenzverhalten, efgraph-symmetrie, efgraph-extrempunkte, efgraph-wendepunkte.
// Alle Zahlen exakt (Rückwärts-Bau: Familie A f(x) = a·(x − z)·e^(kx), siehe util-k12-k2c.ts). Keine Rundung, kein Taschenrechner.

import type { BlockDef, Content, Rng, Step } from "../types";
import { m } from "@schule/luecken/src/content/math";
import {
  N, T, Tc, blk, byLevel, choiceOf, cl, coin, ep, epD, epInput, epTex, exInV, exNum, exTexV, exAt, expInput, expTex, famA, fm, pick, pm, randInt, retry, sample, selGap, shuffle, step, tm, tx, wl,
  epDMistakes, text, type EP, type FA, type Opt,
} from "./util-k12-k2c";
import { polyInput, polyTex } from "./util-k11-poly";

export const ef1Blocks: BlockDef[] = [];
const W = (title: string, t: string, math?: string) => wl(title, t, math ? math.replace(/(\d)\.(\d)/g, "$1{,}$2") : math);
const ab = (v: number) => Math.abs(v);
/** Summe aus Gliedern {c, body}: Vorzeichen, Koeffizient 1 weglassen */
function sum(terms: { c: number; body: string }[], fmtNum: (v: number) => string): string {
  let out = "";
  terms.filter((t) => t.c !== 0).forEach((t, i) => {
    const coef = t.body !== "" && ab(t.c) === 1 ? "" : fmtNum(ab(t.c));
    out += (i === 0 ? (t.c < 0 ? "-" : "") : t.c < 0 ? "-" : "+") + coef + t.body;
  });
  return out || "0";
}
const sumTex = (terms: { c: number; body: string }[]) => sum(terms, tx);
const dsp = (t: string) => t.replace(/-/g, "−").replace(/\./g, ",");
/** e^(k·v) im Tipptext, ohne Einheits-1 */
const eH = (k: number, v = "x") => `e^(${k === 1 ? "" : k === -1 ? "−" : fm(k)}${v})`;
/** Koeffizient mal x in Klartext, ohne 1· */
const cx = (v: number) => (v === 1 ? "x" : v === -1 ? "−x" : `${fm(v)}x`);
/** Koeffizient vor einem Glied, 1 und −1 ohne Zahl */
const cob = (v: number, body: string) => `${v === 1 ? "" : v === -1 ? "−" : fm(v)}${body}`;
/** Schritt mit zweitem Tipp (hintRetry, nach dem ersten Fehler) */
const hr = (s: Step, hintRetry: string): Step => ({ ...s, hintRetry });

// ===========================================================================
// 1. efgraph-grenzverhalten

type Lim = "up" | "down" | "fin";
interface GFam {
  tex: string; P: Lim; M: Lim; side: "+" | "-"; asyIn: string; asyTex: string; whyP: string; whyM: string; mist: ReturnType<typeof tm>[]; fam: string;
  hintUp: string; hintDown: string; hintAsy: string;
  /** Zweiter Tipp: erster Rechenschritt mit den Zahlen der Aufgabe */
  rUp: string; rDown: string; rAsy: string;
}
const OPT3 = ["f(x) wächst über alle Grenzen", "f(x) fällt unter alle Grenzen", "f(x) hat einen festen Endwert"];
const LIMIDX: Record<Lim, number> = { up: 0, down: 1, fin: 2 };
const sg = (v: number): Lim => (v > 0 ? "up" : "down");

function grenzFam(rng: Rng, level: 1 | 2 | 3): GFam {
  const fams = level === 1 ? ["cexp", "cexp", "xn"] : level === 2 ? ["lin", "lin", "cexp"] : ["xn", "diff", "lin", "cexp"];
  const kind = pick(rng, fams);
  const kk = (pool: number[]) => pick(rng, pool);
  if (kind === "cexp") {
    const k = kk(level === 3 ? [0.2, -0.2, 0.1, -0.1, 0.25, -0.25] : [1, -1, 2, -2, 0.5, -0.5, 3, -3]);
    const a = level === 1 ? pick(rng, [1, -1, 2, 3]) : level === 2 ? pick(rng, [2, -2, 3, 4, -3, 5]) : pick(rng, [-36, 36, -40, 20, -12, 50]);
    const c = level === 1 ? pick(rng, [0, 0, 1, 2, 3, 4, -2]) : level === 2 ? pick(rng, [4, -2, 5, 3]) : pick(rng, [72, 100, 37, 80, 150]);
    const tex = sumTex([{ c, body: "" }, { c: a, body: expTex(k) }]);
    const pos = k > 0; // k > 0: x → +∞ divergiert, x → −∞ Grenzwert
    const P: Lim = pos ? sg(a) : "fin", M: Lim = pos ? "fin" : sg(a);
    const term = cob(a, eH(k));
    const zeroSide = pos ? "−∞" : "+∞";
    return {
      tex, P, M, side: pos ? "-" : "+", asyIn: String(c), asyTex: String(c), fam: "cexp",
      whyP: pos ? "e^(kx) mit k > 0 wächst für x → +∞ über alle Grenzen." : "e^(kx) mit k < 0 geht für x → +∞ gegen 0.",
      whyM: pos ? "e^(kx) mit k > 0 geht für x → −∞ gegen 0." : "e^(kx) mit k < 0 wächst für x → −∞ über alle Grenzen.",
      hintUp: c === 0 ? `Wohin geht ${term} für x → +∞?` : `Vergleiche die Summanden ${fm(c)} und ${term}: Welcher bestimmt für x → +∞ das Verhalten?`,
      hintDown: c === 0 ? `Wohin geht ${term} für x → −∞?` : `Vergleiche die Summanden ${fm(c)} und ${term}: Welcher bestimmt für x → −∞ das Verhalten?`,
      hintAsy: `Wenn ${term} für x → ${zeroSide} gegen 0 geht, welcher Summand bleibt dann?`,
      rUp: c === 0
        ? `Bei x = 100 ist ${term} ${pos ? "sehr groß" : "fast null"}. In f steht sonst kein Summand.`
        : `Bei x = 100 ist ${term} ${pos ? "sehr groß" : "fast null"}. Der Summand ohne e wächst nicht mit.`,
      rDown: c === 0
        ? `Bei x = −100 ist ${term} ${pos ? "fast null" : "sehr groß"}. In f steht sonst kein Summand.`
        : `Bei x = −100 ist ${term} ${pos ? "fast null" : "sehr groß"}. Der Summand ohne e wächst nicht mit.`,
      rAsy: `Bei x = ${pos ? "−100" : "100"} ist ${term} fast null. Setze diesen Wert in f(x) ein.`,
      mist: [tm(String(cl(c + a)), "Das ist f(0), nicht der Grenzwert.", "Du hast x = 0 eingesetzt statt x gegen ±∞ gehen zu lassen.", "Welcher Summand geht für diese Richtung gegen 0?", 0, "Der e-Term geht gegen 0."), ...(c !== 0 ? [tm(String(-c), "Das Vorzeichen: Die Konstante bleibt, wie sie ist.", "Du hast das Vorzeichen der Konstanten gedreht.", "Der e-Term verschwindet, die Konstante bleibt.", 0)] : [])],
    };
  }
  if (kind === "xn") {
    const n = level === 1 ? kk([1, 2]) : kk([1, 2, 3, 4]);
    const a = level === 1 ? 1 : kk([1, 2, -1, 3]);
    const k = level === 1 ? kk([1, -1, 2, -2]) : kk([1, -1, 0.5, -0.5, 2, -2]);
    const body = (n === 1 ? "x" : `x^{${n}}`) + expTex(k);
    const tex = sumTex([{ c: a, body }]);
    const pos = k > 0;
    const divSign = pos ? sg(a) : sg(a * (n % 2 === 0 ? 1 : -1));
    const pow = cob(a, `x^${n}`);
    const zeroSide = pos ? "−∞" : "+∞";
    return {
      tex, P: pos ? divSign : "fin", M: pos ? "fin" : divSign, side: pos ? "-" : "+", asyIn: "0", asyTex: "0", fam: "xn",
      whyP: pos ? "e^(kx) wächst schneller als jede Potenz: Das Produkt wächst über alle Grenzen." : "e^(kx) mit k < 0 geht schneller gegen 0, als x^n wächst: Das Produkt geht gegen 0.",
      whyM: pos ? "e^(kx) geht schneller gegen 0, als |x|^n wächst: Das Produkt geht gegen 0." : "e^(kx) mit k < 0 wächst für x → −∞ schneller als jede Potenz; das Vorzeichen bestimmt x^n.",
      hintUp: `Vergleiche ${pow} mit ${eH(k)}: Was gewinnt für x → +∞?`,
      hintDown: `Vergleiche ${pow} mit ${eH(k)}: Was gewinnt für x → −∞?`,
      hintAsy: `Für x → ${zeroSide} geht ${eH(k)} gegen 0. Was bleibt von ${pow}?`,
      rUp: `Bei x = 10 ist ${pow} = ${fm(a * 10 ** n)}; der e-Teil ${eH(k)} ${pos ? "wächst mit x" : "wird mit x immer kleiner"}.`,
      rDown: `Bei x = −10 ist ${pow} = ${fm(a * (-10) ** n)}; der e-Teil ${eH(k)} ${pos ? "wird mit x immer kleiner" : "wächst mit x"}.`,
      rAsy: `Für x → ${zeroSide} verschwindet ${eH(k)}, also auch das Produkt ${pow}·${eH(k)}. Welche waagerechte Gerade bleibt?`,
      mist: [tm("x", "Ein Produkt aus Potenz und e-Funktion hat hier keine schiefe Asymptote.", "Du hast nur den Faktor x betrachtet.", "Wer gewinnt: die Potenz oder die e-Funktion?", 0, "Die e-Funktion gewinnt.")],
    };
  }
  if (kind === "lin") {
    const k = kk(level === 3 ? [0.5, -0.5, 1, -1, 0.25, -0.25] : [1, -1, 0.5, -0.5, 2, -2]);
    const mm = level === 3 ? kk([1, 2, -1, 3, -2]) : kk([1, 2, -1, -2]);
    const c = kk([3, 4, -2, 5, 1, 2, -1, 6]);
    const a = kk([1, -1, 2, -2, 3, 4]);
    const tex = sumTex([{ c: mm, body: "x" }, { c, body: "" }, { c: a, body: expTex(k) }]);
    const pos = k > 0; // e^(kx) → 0 für x → −∞, wenn k > 0
    const asyIn = sum([{ c: mm, body: "x" }, { c, body: "" }], (v) => String(cl(v)));
    // Seite mit schiefer Asymptote: e^(kx) → 0
    const side: "+" | "-" = pos ? "-" : "+";
    const sideLim = (sidePlus: boolean): Lim => { // Verhalten auf einer Seite (schräg: Richtung von m·x)
      const dirx = sidePlus ? 1 : -1;
      const expGoesZero = sidePlus ? !pos : pos;
      return expGoesZero ? sg(mm * dirx) : sg(a);
    };
    const asyTex = sumTex([{ c: mm, body: "x" }, { c, body: "" }]);
    const lin = `${cob(mm, "x")} ${c < 0 ? "−" : "+"} ${fm(ab(c))}`;
    const term = cob(a, eH(k));
    const zeroSide = pos ? "−∞" : "+∞";
    const big = pos ? -1000 : 1000;
    return {
      tex, P: sideLim(true), M: sideLim(false), side, asyIn, asyTex, fam: "lin",
      whyP: pos ? "e^(kx) wächst für x → +∞ über alle Grenzen und überholt den linearen Teil." : "e^(kx) geht gegen 0, der lineare Teil bestimmt das Verhalten.",
      whyM: pos ? "e^(kx) geht gegen 0, der lineare Teil bestimmt das Verhalten." : "e^(kx) wächst für x → −∞ über alle Grenzen und überholt den linearen Teil.",
      hintUp: `Vergleiche ${lin} mit ${term}: Was bestimmt für x → +∞ das Verhalten?`,
      hintDown: `Vergleiche ${lin} mit ${term}: Was bestimmt für x → −∞ das Verhalten?`,
      hintAsy: `Für x → ${zeroSide} fällt ${term} weg. Welche Gerade bilden ${cob(mm, "x")} und ${fm(c)}?`,
      rUp: `Bei x = 100 ist der lineare Teil etwa ${fm(mm * 100 + c)}. Der e-Teil ${term} ist dort ${side === "+" ? "fast verschwunden" : "sehr groß"}.`,
      rDown: `Bei x = −100 ist der lineare Teil etwa ${fm(-mm * 100 + c)}. Der e-Teil ${term} ist dort ${side === "-" ? "fast verschwunden" : "sehr groß"}.`,
      rAsy: `Bei x = ${big} hat der lineare Teil den Wert ${fm(mm * big + c)}; ${term} ist dann fast verschwunden. Wie lautet die Geradengleichung?`,
      mist: [tm(String(c), "Der Summand mit x geht gegen ∞: Die Asymptote ist eine schiefe Gerade.", "Du hast nur die Konstante genommen.", "Der Term ohne e-Funktion ist die Asymptote.", 0, "Die Gerade ist schief."), tm(sum([{ c: mm, body: "x" }], (v) => String(cl(v))), "Die Konstante gehört zur Asymptote.", "Du hast die Konstante vergessen.", "Die Asymptote ist der ganze Term ohne e-Funktion.", 0)],
    };
  }
  // diff: c − a·e^(kx)/x^n
  const n = kk([2, 3]);
  const k = kk([1, -1, 0.5, -0.5]);
  const a = kk([1, 2, 3, -1]);
  const c = kk([3, 5, 2, 4, -2]);
  const tex = `${tx(c)}${a < 0 ? "+" : "-"}\\frac{${ab(a) === 1 ? "" : tx(ab(a))}${expTex(k)}}{x^{${n}}}`;
  const pos = k > 0;
  const bigSign = (xPlus: boolean): Lim => { // e^(kx) wächst: Quotient e^(kx)/x^n
    const q = xPlus ? 1 : n % 2 === 0 ? 1 : -1;
    return sg(-a * q);
  };
  const frac = `${eH(k)}/x^${n}`;
  const fracSigned = `${a < 0 ? "+" : "−"}${ab(a) === 1 ? "" : `${fm(ab(a))}·`}${frac}`;
  const zeroSide = pos ? "−∞" : "+∞";
  const numF = ab(a) === 1 ? "" : `${fm(ab(a))}·`;
  return {
    tex, P: pos ? bigSign(true) : "fin", M: pos ? "fin" : bigSign(false), side: pos ? "-" : "+", asyIn: String(c), asyTex: String(c), fam: "diff",
    whyP: pos ? "e^(kx) wächst schneller als jede Potenz: Der Bruch wächst über alle Grenzen." : "e^(kx) mit k < 0 geht gegen 0, der Bruch geht gegen 0.",
    whyM: pos ? "e^(kx) geht gegen 0, der Bruch geht gegen 0." : "e^(kx) wächst für x → −∞ schneller als jede Potenz, der Bruch wächst über alle Grenzen.",
    hintUp: `Vergleiche die Zahl ${fm(c)} mit dem Term ${fracSigned}: Was bestimmt für x → +∞ das Verhalten?`,
    hintDown: `Vergleiche die Zahl ${fm(c)} mit dem Term ${fracSigned}: Was bestimmt für x → −∞ das Verhalten?`,
    hintAsy: `Für x → ${zeroSide} geht ${frac} gegen 0. Welcher Wert bleibt dann?`,
    rUp: `Bei x = 10 ist der Zähler ${numF}e^(${fm(Math.round(k * 1e4) / 1e3)}) und der Nenner ${10 ** n}. ${pos ? "Der Zähler wächst schneller als der Nenner." : "Der Zähler ist winzig, der Bruch geht gegen 0."}`,
    rDown: `Bei x = −10 ist der Zähler ${numF}e^(${fm(Math.round(-k * 1e4) / 1e3)}) und der Nenner ${fm((-10) ** n)}. Dort ${pos ? "schrumpft der Zähler" : "wächst der Zähler"}.`,
    rAsy: `Für x → ${zeroSide} verschwindet der Bruch ${frac}. Welche Zahl bleibt von f(x) übrig?`,
    mist: [tm("0", "Der Bruch geht gegen 0, aber die Konstante bleibt.", "Du hast die Konstante vergessen.", "Welcher Summand geht gegen 0?", 0, "Die Konstante bleibt."), tm(String(-c), "Das Vorzeichen: Die Konstante bleibt, wie sie ist.", "Du hast das Vorzeichen gedreht.", "Der Bruch verschwindet, die Konstante bleibt.", 0)],
  };
}

function limStep(sidePlus: boolean, g: GFam, row: number): Step {
  const lim = sidePlus ? g.P : g.M;
  const why = sidePlus ? g.whyP : g.whyM;
  const sdir = sidePlus ? "+\\infty" : "-\\infty";
  const val = lim === "up" ? "+\\infty" : lim === "down" ? "-\\infty" : "\\text{(endlicher Wert)}";
  const ans = LIMIDX[lim];
  return hr(step(`Wie verhält sich f(x) für x → ${sidePlus ? "+∞" : "−∞"}?`, [{ t: "math", tex: `f(x)=${g.tex}` }, {
    t: "choice", options: OPT3, answer: [ans],
    mistakes: [0, 1, 2].filter((i) => i !== ans).map((i) => ({ option: i, message: i === 2 ? "Es bleibt ein Summand, der über alle Grenzen wächst oder fällt." : lim === "fin" ? "Hier geht der e-Term gegen 0, es bleibt ein endlicher Wert." : "Prüfe, welcher Summand dominiert und welches Vorzeichen er hat.", why: "Es entscheidet, welcher Summand für diese Richtung am stärksten wächst oder gegen 0 geht.", next: "Untersuche jeden Summanden einzeln: Wohin geht er?", row, short: "Jeden Summanden einzeln betrachten." })),
  }], sidePlus ? g.hintUp : g.hintDown, OPT3[ans],
  [W("Summanden betrachten", why, `\\lim_{x\\to${sdir}} f(x)=${val}`)]), sidePlus ? g.rUp : g.rDown);
}

function grenzverhalten(rng: Rng, level: 1 | 2 | 3) {
  const g = retry(() => { const x = grenzFam(rng, level); return x.P === "fin" && x.M === "fin" ? null : x; });
  const sideTxt = g.side === "+" ? "+∞" : "−∞";
  const s1 = limStep(true, g, 0), s2 = limStep(false, g, 0);
  const s3 = hr(step(`Gib die Gleichung der Asymptote an, die der Graph für x → ${sideTxt} hat.`, [{ t: "math", tex: `f(x)=${g.tex}` }, m`y=${T(g.asyIn, g.mist)}`],
    g.hintAsy, `y = ${dsp(g.asyIn)}`,
    [W("e-Term", "Für diese Richtung geht der e-Term (bzw. das Produkt mit der e-Funktion) gegen 0.", `f(x)-\\left(${g.asyTex}\\right)\\to 0\\quad (x\\to${g.side === "+" ? "+" : "-"}\\infty)`), W("Asymptote", "Der übrige Term ist die Asymptote.", `y=${g.asyTex}`)]), g.rAsy);
  return { steps: [s1, s2, s3], context: g.fam };
}
ef1Blocks.push(blk("efgraph-grenzverhalten", byLevel((_l, r) => grenzverhalten(r, 1), (_l, r) => grenzverhalten(r, 2), (_l, r) => grenzverhalten(r, 3))));

// ===========================================================================
// 2. efgraph-symmetrie: Terme als Summen von c·x^p·e^(kx)

interface Tm { c: number; p: number; k: number }
const tmTex = (t: Tm) => `${t.c === 1 && (t.p > 0 || t.k !== 0) ? "" : t.c === -1 && (t.p > 0 || t.k !== 0) ? "-" : tx(t.c)}${t.p === 0 ? "" : t.p === 1 ? "x" : `x^{${t.p}}`}${t.k === 0 ? "" : expTex(t.k)}`;
const tmIn = (t: Tm) => `${t.c === 1 && (t.p > 0 || t.k !== 0) ? "" : t.c === -1 && (t.p > 0 || t.k !== 0) ? "-" : String(cl(t.c))}${t.p === 0 ? "" : t.p === 1 ? "x" : `x^${t.p}`}${t.k === 0 ? "" : expInput(t.k)}`;
const sumTerms = (ts: Tm[], f: (t: Tm) => string) => ts.reduce((s, t, i) => s + (i === 0 || f(t).startsWith("-") ? "" : "+") + f(t), "");
const negX = (t: Tm): Tm => ({ c: t.c * (t.p % 2 === 0 ? 1 : -1), p: t.p, k: -t.k });

type Sym = "achse" | "punkt" | "keine";
const SYMOPT = ["Achsensymmetrie zur y-Achse", "Punktsymmetrie zum Ursprung", "keine der beiden Symmetrien"];
const SYMIDX: Record<Sym, number> = { achse: 0, punkt: 1, keine: 2 };

interface SFam { show: string; terms: Tm[]; sym: Sym; why: string; chain: string; fam: string }
function symFam(rng: Rng, level: 1 | 2 | 3): SFam {
  const k = pick(rng, level === 3 ? [1, 2, 0.5, 3] : [1, 2, 0.5, 3]);
  const a = pick(rng, [2, 3, 4, 5, 6, 7, 1.5, 0.5, -2, -3]);
  const fk = tx(k);
  const cf = (v: number) => (v === 1 ? "" : v === -1 ? "-" : tx(v));
  const e = expTex(k), en = expTex(-k);
  void fk;
  const pickFam = level === 1 ? ["s+", "s-", "c"] : level === 2 ? ["s+", "s-", "c1", "s-c"] : ["x+", "x-", "x2", "x1"];
  const fam = pick(rng, pickFam);
  const prefix = (v: number) => (v === 1 ? "" : tx(v));
  if (fam === "s+" || fam === "s-") {
    const s = fam === "s+" ? 1 : -1;
    const show = `${prefix(a)}\\left(${e}${s > 0 ? "+" : "-"}${en}\\right)`;
    const terms: Tm[] = [{ c: a, p: 0, k }, { c: s * a, p: 0, k: -k }];
    return { show, terms, sym: s > 0 ? "achse" : "punkt", fam, why: s > 0 ? "f(−x) = f(x)" : "f(−x) = −f(x)", chain: `f(-x)=${prefix(a)}\\left(${en}${s > 0 ? "+" : "-"}${e}\\right)=${cf(s > 0 ? a : -a)}\\left(${e}${s > 0 ? "+" : "-"}${en}\\right)` };
  }
  if (fam === "c") {
    const c = pick(rng, [4, 3, -2, 5, 1, 2, -3]);
    const terms: Tm[] = [{ c: 1, p: 0, k }, { c, p: 0, k: 0 }];
    return { show: `${e}${c < 0 ? "-" : "+"}${tx(ab(c))}`, terms, sym: "keine", fam, why: "f(−x) ≠ ±f(x)", chain: `f(-x)=${en}${c < 0 ? "-" : "+"}${tx(ab(c))}` };
  }
  if (fam === "c1") {
    const aa = pick(rng, [2, 3, 4, 5]);
    const terms: Tm[] = [{ c: 1, p: 0, k }, { c: -1, p: 0, k: -k }, { c: aa, p: 0, k: 0 }];
    return { show: `${e}-${en}+${tx(aa)}`, terms, sym: "keine", fam, why: "Die Konstante verhindert die Punktsymmetrie.", chain: `f(-x)=${en}-${e}+${tx(aa)}` };
  }
  if (fam === "s-c") {
    const c = pick(rng, [1, 2, 3, 5, -1, -2]);
    const terms: Tm[] = [{ c: a, p: 0, k }, { c: a, p: 0, k: -k }, { c, p: 0, k: 0 }];
    return { show: `${prefix(a)}\\left(${e}+${en}\\right)${c < 0 ? "-" : "+"}${tx(ab(c))}`, terms, sym: "achse", fam, why: "f(−x) = f(x)", chain: `f(-x)=${prefix(a)}\\left(${en}+${e}\\right)${c < 0 ? "-" : "+"}${tx(ab(c))}` };
  }
  if (fam === "x+" || fam === "x-") {
    const s = fam === "x+" ? 1 : -1;
    const terms: Tm[] = [{ c: a, p: 1, k }, { c: s * a, p: 1, k: -k }];
    return { show: `${prefix(a)}x\\left(${e}${s > 0 ? "+" : "-"}${en}\\right)`, terms, sym: s > 0 ? "punkt" : "achse", fam, why: s > 0 ? "x ist ungerade, die Klammer ist gerade: f(−x) = −f(x)" : "x ist ungerade, die Klammer ist ungerade: f(−x) = f(x)", chain: `f(-x)=${prefix(a)}\\cdot(-x)\\left(${en}${s > 0 ? "+" : "-"}${e}\\right)=${cf(s > 0 ? -a : a)}x\\left(${e}${s > 0 ? "+" : "-"}${en}\\right)` };
  }
  if (fam === "x2") {
    const terms: Tm[] = [{ c: a, p: 2, k }];
    return { show: `${prefix(a)}x^{2}${e}`, terms, sym: "keine", fam, why: "Weder f(−x) = f(x) noch f(−x) = −f(x) gilt", chain: `f(-x)=${prefix(a)}x^{2}${en}` };
  }
  const terms: Tm[] = [{ c: a, p: 1, k }];
  return { show: `${prefix(a)}x${e}`, terms, sym: "keine", fam, why: "Weder f(−x) = f(x) noch f(−x) = −f(x) gilt", chain: `f(-x)=${tx(-a)}x${en}` };
}

function symmetrie(rng: Rng, level: 1 | 2 | 3) {
  const s = symFam(rng, level);
  const neg = s.terms.map(negX);
  const ansIn = sumTerms(neg, tmIn);
  const ms = [
    tm(sumTerms(s.terms, tmIn), "Ersetze überall x durch −x, auch im Exponenten.", "Du hast f(x) abgeschrieben.", "Setze (−x) für jedes x ein: e^(k·(−x)) = e^(−kx).", 0, "x durch −x ersetzen, auch im Exponenten."),
    tm(sumTerms(s.terms.map((t) => ({ ...t, c: -t.c })), tmIn), "Das ist −f(x), nicht f(−x).", "Du hast das ganze f mit −1 multipliziert.", "Setze (−x) für jedes x ein, ohne weitere Vorzeichen.", 0),
  ];
  const s1 = hr(step("Berechne f(−x).", [{ t: "math", tex: `f(x)=${s.show}` }, m`f(-x)=${T(ansIn, ms)}`], `Setze in ${sumTerms(s.terms, tmIn)} jedes x durch (−x) ein. Was wird aus x im Exponenten von ${expInput(s.terms[0]?.k ?? 1)}?`, ansIn.replace(/-/g, "−"),
    [W("Einsetzen", "x durch −x ersetzen.", s.chain)]), `Im e-Teil wird aus ${eH(s.terms[0]?.k ?? 1)} der Ausdruck ${eH(-(s.terms[0]?.k ?? 1))}. ${s.terms.some((t) => t.p > 0) ? "Was wird aus einem Faktor x?" : s.terms.some((t) => t.k === 0) ? "Ersetze so jeden e-Teil; eine Zahl ohne x bleibt gleich." : "Ersetze so jeden e-Teil; eine Zahl davor bleibt gleich."}`);
  const ans = SYMIDX[s.sym];
  const msgs = ["f(−x) stimmt nicht mit f(x) überein.", "f(−x) stimmt nicht mit −f(x) überein.", "Mindestens eines der beiden Kriterien ist erfüllt."];
  const s2 = hr(step("Welche Symmetrie hat der Graph von f?", [{ t: "math", tex: `f(-x)=${sumTerms(neg, tmTex)}` }, { t: "choice", options: SYMOPT, answer: [ans],
    mistakes: [0, 1, 2].filter((i) => i !== ans).map((i) => ({ option: i, message: i === 2 ? msgs[2] : msgs[i], why: "Vergleiche f(−x) mit f(x) und mit −f(x).", next: "Ist f(−x) = f(x), f(−x) = −f(x) oder keines von beiden?", row: 1, short: "f(−x) mit f(x) und −f(x) vergleichen." })) }],
    `Vergleiche f(−x)=${sumTerms(neg, tmIn)} mit f(x)=${sumTerms(s.terms, tmIn)}. Sind sie gleich oder genau entgegengesetzt?`, SYMOPT[ans], [W("Einsetzen", "x durch −x.", s.chain), W("Vergleich", s.why + ".", ans === 0 ? "f(-x)=f(x)" : ans === 1 ? "f(-x)=-f(x)" : "f(-x)\\neq f(x)\\ \\text{und}\\ f(-x)\\neq -f(x)")]),
    `Vergleiche zuerst die e-Teile: In f(−x) steht ${eH(-(s.terms[0]?.k ?? 1))}, in f(x) steht ${eH(s.terms[0]?.k ?? 1)}. Was folgt daraus für das Vorzeichen?`);
  return { steps: [s1, s2], context: s.fam };
}
ef1Blocks.push(blk("efgraph-symmetrie", byLevel((_l, r) => symmetrie(r, 1), (_l, r) => symmetrie(r, 2), (_l, r) => symmetrie(r, 3))));


// ===========================================================================
// 3. efgraph-extrempunkte

const ART = ["Hochpunkt", "Tiefpunkt", "Sattelpunkt"];
/** Familie B: f(x) = c·e^(kx) + d·x + n, Extremstelle x₀ = ln(q)/k mit q = −d/(c·k) */
interface FB { c: number; d: number; n: number; k: number; q: number }
function famB(rng: Rng, level: number): FB {
  return retry(() => {
    const k = pick(rng, [1, -1, 0.5, 2, -0.5]);
    const c = pick(rng, level === 1 ? [1, -1] : [1, 2, 3, -1, -2, 4]);
    const q = pick(rng, [2, 3, 4]);
    const d = cl(-q * c * k);
    const n = pick(rng, level === 1 ? [0] : [0, 1, 2, -1, 3]);
    return Math.abs(d) <= 12 ? { c, d, n, k, q } : null;
  });
}
const fBTex = (b: FB) => sumTex([{ c: b.c, body: expTex(b.k) }, { c: b.d, body: "x" }, { c: b.n, body: "" }]);
function epAtNum(f: EP, x: number): number { return f.p.reduce((s, c, i) => s + c * x ** i, 0) * Math.exp(f.k * x); }
const plainSum = (terms: { c: number; body: string }[]) => sum(terms, (v) => String(cl(v)));
type TM = ReturnType<typeof tm>;

interface ExData {
  fTx: string; fPlain: string; f1In: string; f1Plain: string; f1Tex: string; f2In: string; f2Tex: string; chain1: string;
  x0Num: number | null; x0In: string; x0Tex: string; yIn: string; yTex: string; art: 0 | 1;
  mistF1: TM[]; mistF2: TM[]; mistX0n: ReturnType<typeof pm>[]; mistX0t: TM[]; mistY: TM[]; fam: string;
  /** Zweiter Tipp je Schritt */
  rF1: string; rX0: string; rF2: string; rY: string;
}
function exDataA(rng: Rng, level: number): ExData {
  const o = level === 1 ? { ks: [1, -1, 0.5, -0.5], as: [1, 2, 3, -1, -2], zs: [-2, -1, 0, 1, 2, 3] } : level === 2 ? { ks: [-0.5, 0.5, 1, -1], as: [2, 3, 4, 5, 6, 8, -2, -3, -4], zs: [-3, -2, -1, 0, 1, 2, 3] } : { ks: [0.5, -0.5, 2, -2, 1, -1], as: [2, 3, 4, 5, 6, -2, -3], zs: [-3, -2, -1, 1, 2, 3, 4] };
  const A = famA(rng, o);
  const y = exAt(A.f, A.x0);
  const art = (epAtNum(A.f2, A.x0) < 0 ? 0 : 1) as 0 | 1;
  return {
    fTx: epTex(A.f), fPlain: epInput(A.f), f1In: epInput(A.f1), f1Plain: epInput(A.f1), f1Tex: epTex(A.f1), f2In: epInput(A.f2), f2Tex: epTex(A.f2),
    chain1: `\\begin{aligned}f'(x)&=${A.a === 1 ? "" : A.a === -1 ? "-" : tx(A.a)}${expTex(A.k)}+\\left(${polyTex(A.f.p, { frac: false })}\\right)\\cdot ${A.k === 1 ? "" : A.k < 0 ? `(${tx(A.k)})` : tx(A.k)}\\,${expTex(A.k)}\\\\ &=${epTex(A.f1)}\\end{aligned}`,
    x0Num: A.x0, x0In: String(A.x0), x0Tex: tx(A.x0), yIn: exInV(y), yTex: exTexV(y), art,
    mistF1: epDMistakes(A.f), mistF2: epDMistakes(A.f1),
    mistX0n: [pm(A.z, "Das ist die Nullstelle von f, nicht die von f′.", "Du hast den Faktor (x − z) von f null gesetzt.", "Setze f′(x) = 0: Welcher Faktor kann null werden?", 1), pm(-A.x0, "Prüfe das Vorzeichen beim Auflösen.", "Beim Umstellen wurde das Vorzeichen vertauscht.", "Löse die Klammer von f′ nach x auf.", 1)].filter((x) => x.value !== A.x0),
    mistX0t: [], mistY: [tm(String(cl(epAtNum(A.f, A.x0))), "Gib den exakten Wert an (e stehen lassen).", "Eine Dezimalnäherung ist kein exakter Wert.", "Setze x₀ in f ein und lass e stehen.", 3), tm(String(cl(A.a * (A.x0 - A.z))), "Der Faktor e^(k·x₀) gehört zum y-Wert.", "Du hast die e-Funktion vergessen.", "Setze x₀ in beide Faktoren ein.", 3)],
    fam: "A",
    rF1: `Nach der Produktregel kommt zuerst ${A.a === 1 ? "" : A.a === -1 ? "−" : fm(A.a) + "·"}${eH(A.k)}. Danach folgt die Klammer mal ${A.k === 1 ? "" : A.k === -1 ? "−" : fm(A.k) + "·"}${eH(A.k)}.`,
    rX0: `Setze die Klammer von f′ gleich null: ${polyInput(A.f1.p, { frac: false })} = 0. Der Faktor ${eH(A.k)} ist nie null.`,
    rF2: `Leite f′ = ${epInput(A.f1)} noch einmal ab. Der e-Teil ${eH(A.k)} bekommt dabei den Faktor ${fm(A.k)} erneut.`,
    rY: `Setze x₀ = ${fm(A.x0)} ein. Der Exponent von ${eH(A.k)} wird ${fm(cl(A.k * A.x0))}.`,
  };
}
function exDataB(rng: Rng, level: number): ExData {
  const B = famB(rng, level);
  const yAlpha = cl(B.n - B.d / B.k), bl = cl(B.d / B.k);
  const f1Tex = sumTex([{ c: cl(B.c * B.k), body: expTex(B.k) }, { c: B.d, body: "" }]);
  const f2Tex = sumTex([{ c: cl(B.c * B.k * B.k), body: expTex(B.k) }]);
  const f1Plain = plainSum([{ c: cl(B.c * B.k), body: expInput(B.k) }, { c: B.d, body: "" }]);
  const lnS = bl === 0 ? "" : `${bl < 0 ? "-" : yAlpha !== 0 ? "+" : ""}${ab(bl) === 1 ? "" : String(ab(bl))}ln(${B.q})`;
  return {
    fTx: fBTex(B), fPlain: plainSum([{ c: B.c, body: expInput(B.k) }, { c: B.d, body: "x" }, { c: B.n, body: "" }]), f1Tex, f2Tex, f1In: plainSum([{ c: cl(B.c * B.k), body: expInput(B.k) }, { c: B.d, body: "" }]), f1Plain: plainSum([{ c: cl(B.c * B.k), body: expInput(B.k) }, { c: B.d, body: "" }]), f2In: plainSum([{ c: cl(B.c * B.k * B.k), body: expInput(B.k) }]),
    chain1: `f'(x)=${f1Tex}`,
    x0Num: null, x0In: B.k === 1 ? `ln(${B.q})` : B.k === -1 ? `-ln(${B.q})` : `${B.k < 0 ? "-" : ""}ln(${B.q})/${ab(B.k)}`, x0Tex: B.k === 1 ? `\\ln(${B.q})` : B.k === -1 ? `-\\ln(${B.q})` : `\\frac{\\ln(${B.q})}{${tx(B.k)}}`,
    yIn: (yAlpha !== 0 ? String(yAlpha) : "") + lnS || "0", yTex: sumTex([{ c: yAlpha, body: "" }, { c: bl, body: `\\ln(${B.q})` }]), art: B.c > 0 ? 1 : 0,
    mistF1: [tm(plainSum([{ c: B.c, body: expInput(B.k) }, { c: B.d, body: "" }]), "Kettenregel: e^(kx) hat die Ableitung k·e^(kx); die Ableitung von d·x ist d.", "Der Faktor k aus dem Exponenten fehlt.", "Leite jeden Summanden einzeln ab.", 0), tm(plainSum([{ c: cl(B.c * B.k), body: expInput(B.k) }, { c: B.d, body: "x" }]), "Die Ableitung von d·x ist die Zahl d.", "Das x bleibt nicht stehen.", "Die Ableitung von d·x ist d.", 0)],
    mistF2: [tm(plainSum([{ c: B.c, body: expInput(B.k) }]), "Noch einmal mit der Kettenregel: Der Faktor k kommt wieder dazu.", "Der Faktor k fehlt.", "Leite e^(kx) noch einmal ab.", 2)],
    mistX0n: [], mistX0t: [tm(`ln(${B.q})`, "Noch durch k teilen.", "Der Faktor im Exponenten fehlt.", "k·x = ln(q).", 1), tm(`ln(${cl(1 / B.q)})/${cl(B.k)}`, "Der Quotient im ln steht umgekehrt.", "Beim Auflösen nach e^(kx) wurde der Bruch gedreht.", "e^(kx) = −d/(c·k).", 1)],
    mistY: [tm(String(yAlpha), "Der Summand mit ln fehlt.", "Du hast d·x₀ vergessen.", "Setze x₀ in alle drei Summanden ein.", 3)], fam: "B",
    rF1: `Beim e-Teil ${eH(B.k)} kommt durch die Kettenregel der Faktor ${fm(B.k)} dazu; der Summand ${cx(B.d)} wird nach der Summenregel abgeleitet.`,
    rX0: `Setze ${dsp(f1Plain)} = 0. Bringe zuerst ${fm(B.d)} auf die andere Seite.`,
    rF2: Math.abs(B.k) === 1
      ? "Beim Ableiten fällt der Summand ohne e weg. Der e-Teil bleibt dabei so, wie er ist."
      : `In f′ = ${dsp(f1Plain)} fällt ${fm(B.d)} beim Ableiten weg; der e-Teil bekommt den Faktor ${fm(B.k)} noch einmal.`,
    rY: `Der e-Teil ${eH(B.k)} wird an x₀ zu ${fm(B.q)}, weil k·x₀ = ln(${B.q}) ist.`,
  };
}

function extrempunkte(rng: Rng, level: 1 | 2 | 3) {
  const useB = level === 1 ? coin(rng, 0.3) : level === 2 ? coin(rng, 0.2) : coin(rng, 0.45);
  const d = useB ? exDataB(rng, level) : exDataA(rng, level);
  const f1Hint = d.fam === "A" ? `In ${d.fPlain} steht ein Produkt: Welche Faktoren brauchen die Produktregel, welcher Teil die Kettenregel?` : `In ${d.fPlain} stehen zwei Summanden: Welcher braucht die Kettenregel?`;
  const sF1 = hr(step("Bestimme f′(x).", [{ t: "math", tex: `f(x)=${d.fTx}` }, m`f'(x)=${T(d.f1In, d.mistF1)}`], f1Hint, dsp(d.f1In), [W("Ableiten", "Regeln anwenden.", d.chain1)]), d.rF1);
  const x0Gap = d.x0Num !== null ? N(d.x0Num, d.mistX0n) : Tc(d.x0In, d.mistX0t);
  const sX0 = hr(step("Bestimme die Stelle x₀ mit f′(x₀) = 0.", [{ t: "math", tex: `f'(x)=${d.f1Tex}` }, m`x_0=${x0Gap}`], d.x0Num !== null ? `In ${d.f1Plain} steht ein Produkt. Wann wird es 0, wenn der e-Teil nie 0 wird?` : `Setze ${d.f1Plain} = 0. Wie bekommst du den e-Term allein auf eine Seite?`, d.x0Num !== null ? fm(d.x0Num) : dsp(d.x0In),
    [W("Ansatz", "f′ gleich 0 setzen.", "f'(x)=0"), W("Auflösen", d.x0Num !== null ? "Nur der Klammerfaktor kann null werden." : "e-Term isolieren, ln anwenden.", `x_0=${d.x0Tex}`)]), d.rX0);
  const art = d.art;
  const sArt = step("Welche Art von Extrempunkt liegt bei x₀ vor?", [{ t: "math", tex: `f''(x)=${d.f2Tex}` }, { t: "choice", options: ART, answer: [art],
    mistakes: [0, 1, 2].filter((i) => i !== art).map((i) => ({ option: i, message: i === 2 ? "Bei f″(x₀) ≠ 0 liegt kein Sattelpunkt vor." : art === 0 ? "f″(x₀) ist negativ: Das ist ein Hochpunkt." : "f″(x₀) ist positiv: Das ist ein Tiefpunkt.", why: "Das Vorzeichen von f″(x₀) entscheidet über die Art.", next: "Wie ist das Vorzeichen von f″(x₀)? e^(…) ist immer positiv.", row: 1, short: "Das Vorzeichen von f″ entscheidet." })) }],
    `In ${d.f2In} ist der e-Teil immer positiv. Welches Vorzeichen bleibt für f″(x₀)?`, ART[art], [W("Zweite Ableitung", "Vorzeichen von f″(x₀).", `f''(x)=${d.f2Tex}`), W("Art", art === 0 ? "f″(x₀) < 0: Hochpunkt." : "f″(x₀) > 0: Tiefpunkt.")]);
  const sY = hr(step("Berechne den y-Wert des Extrempunkts exakt.", [m`f(x_0)=${Tc(d.yIn, d.mistY)}`], `Setze ${d.x0In} in ${d.fPlain} ein. Was ergibt der e-Teil an dieser Stelle?`, dsp(d.yIn), [W("Einsetzen", "x₀ in f einsetzen.", `f(${d.x0Tex})=${d.yTex}`)]), d.rY);
  const sF2 = hr(step("Bestimme f″(x).", [{ t: "math", tex: `f'(x)=${d.f1Tex}` }, m`f''(x)=${T(d.f2In, d.mistF2)}`], `Leite ${d.f1Plain} noch einmal ab. Was passiert dabei mit dem Faktor vor der e-Funktion?`, dsp(d.f2In), [W("Ableiten", "Noch einmal ableiten.", `f''(x)=${d.f2Tex}`)]), d.rF2);
  return { steps: level === 1 ? [sF1, sX0, sArt, sY] : [sF1, sX0, sF2, sArt, sY], context: `${d.fam}-${level}` };
}
ef1Blocks.push(blk("efgraph-extrempunkte", byLevel((_l, r) => extrempunkte(r, 1), (_l, r) => extrempunkte(r, 2), (_l, r) => extrempunkte(r, 3))));

// ===========================================================================
// 4. efgraph-wendepunkte

interface WData { fTx: string; fPlain: string; kNum: number; f2In: string; f2Tex: string; f3Tex: string; xW: number; yIn: string; yTex: string; f3At: { In: string; Tex: string; val: number }; f2Mist: TM[]; xWMist: ReturnType<typeof pm>[]; yMist: TM[]; posLeft: boolean; fam: string; chain: string; rF2: string; rX: string; rF3: string; rY: string }
const NACH = ["f″(x_W) = 0 und f‴(x_W) ≠ 0", "f′(x_W) = 0 und f″(x_W) ≠ 0", "f″(x_W) = 0 genügt immer"];
/** Faktor mal Klammer; bei Faktor ±1 ohne Klammer */
const br = (v: number, inner: string) => (v === 1 ? inner : v === -1 ? `-\\left(${inner}\\right)` : `${tx(v)}\\left(${inner}\\right)`);
/** dasselbe in Klartext */
const brP = (v: number, inner: string) => (v === 1 ? inner : v === -1 ? `-(${inner})` : `${fm(v)}(${inner})`);

function wDataG(rng: Rng): WData {
  const k = pick(rng, [1, 2, 0.5, 3, 0.25]), a = pick(rng, [1, 2, 3, 4, 5, 6, -1, -2, -3]);
  const e = expTex(k), en = expTex(-k);
  const kk2 = cl(a * k * k), kk3 = cl(a * k ** 3);
  const f2 = { c: kk2, k };
  void f2;
  return {
    fTx: br(a, `${e}-${en}`), fPlain: plainSum([{ c: a, body: expInput(k) }, { c: -a, body: expInput(-k) }]), kNum: k, f2In: `${cl(kk2)}(${expInput(k)}-${expInput(-k)})`, f2Tex: br(kk2, `${e}-${en}`), f3Tex: br(kk3, `${e}+${en}`),
    xW: 0, yIn: "0", yTex: "0", f3At: { In: String(cl(2 * kk3)), Tex: tx(2 * kk3), val: 2 * kk3 },
    f2Mist: [tm(`${cl(a * k)}(${expInput(k)}-${expInput(-k)})`, "Beim zweiten Ableiten kommt der Faktor k noch einmal dazu.", "Du hast nur einmal mit k multipliziert.", "Leite e^(kx) und e^(−kx) beide noch einmal ab.", 0), tm(`${cl(kk2)}(${expInput(k)}+${expInput(-k)})`, "Vor dem zweiten Glied steht ein Minus: Es bleibt beim zweiten Ableiten erhalten.", "Das Vorzeichen des zweiten Gliedes ist falsch.", "(−k)·(−k) ist positiv, das Minus vor dem Glied bleibt.", 0)],
    xWMist: [], yMist: [], posLeft: a < 0, fam: "G",
    chain: `\\begin{aligned}f'(x)&=${br(cl(a * k), `${e}+${en}`)}\\\\ f''(x)&=${br(kk2, `${e}-${en}`)}\\end{aligned}`,
    rF2: `Leite ${dsp(plainSum([{ c: a, body: expInput(k) }, { c: -a, body: expInput(-k) }]))} zweimal ab: ${eH(k)} bekommt jedes Mal den Faktor ${fm(k)}.`,
    rX: `Bei f″ heben sich die beiden e-Teile genau dann auf, wenn sie gleich groß sind. Welches x macht das?`,
    rF3: `Setze x_W in f‴ = ${brP(kk3, `${eH(k)}+${eH(-k)}`)} ein. Bei x_W sind ${eH(k)} und ${eH(-k)} gleich groß.`,
    rY: `Setze x_W in ${dsp(plainSum([{ c: a, body: expInput(k) }, { c: -a, body: expInput(-k) }]))} ein. An dieser Stelle sind ${eH(k)} und ${eH(-k)} gleich groß.`,
  };
}
function wDataA(rng: Rng, level: number): WData {
  const A = famA(rng, level === 1 ? { ks: [1, -1, 0.5, -0.5], as: [1, 2, 3, 4, 5, -1, -2, -3], zs: [0, 0, 1, -1, 2, -2] } : { ks: [1, -1, 0.5, -0.5, 2, -2], as: [1, 2, 3, 4, -1, -2, -3], zs: [-3, -2, -1, 0, 1, 2, 3] });
  const y = exAt(A.f, A.xW);
  const f3v = exAt(A.f3, A.xW);
  const posRight = epAtNum(A.f2, A.xW + 1) > 0;
  return {
    fTx: epTex(A.f), fPlain: epInput(A.f), kNum: A.k, f2In: epInput(A.f2), f2Tex: epTex(A.f2), f3Tex: epTex(A.f3), xW: A.xW, yIn: exInV(y), yTex: exTexV(y),
    f3At: { In: exInV(f3v), Tex: exTexV(f3v), val: exNum(f3v) },
    f2Mist: epDMistakes(A.f1, 0), xWMist: [pm(A.x0, "Das ist die Extremstelle (f′ = 0), nicht die Wendestelle (f″ = 0).", "Du hast f′ null gesetzt.", "Löse f″(x) = 0.", 1), pm(A.z, "Das ist die Nullstelle von f, nicht die Wendestelle.", "Du hast den Faktor von f null gesetzt.", "Löse f″(x) = 0.", 1)].filter((x) => x.value !== A.xW),
    yMist: [tm(String(cl(epAtNum(A.f, A.xW))), "Gib den exakten Wert an (e stehen lassen).", "Eine Dezimalnäherung ist kein exakter Wert.", "Setze x_W in f ein und lass e stehen.", 3)], posLeft: !posRight, fam: "A",
    chain: `\\begin{aligned}f'(x)&=${epTex(A.f1)}\\\\ f''(x)&=${epTex(A.f2)}\\end{aligned}`,
    rF2: `Aus f′ = ${epInput(A.f1)} wird beim nächsten Ableiten wieder ein Produkt. Der e-Teil ${eH(A.k)} bekommt dabei den Faktor ${fm(A.k)}.`,
    rX: `Setze die Klammer von f″ = ${polyInput(A.f2.p, { frac: false })} gleich null. Der e-Teil ${eH(A.k)} ist nie null.`,
    rF3: `Setze x_W = ${fm(A.xW)} in f‴ ein. Der Exponent von ${eH(A.k)} wird ${fm(cl(A.k * A.xW))}.`,
    rY: `Setze x_W = ${fm(A.xW)} in f(x) = ${epInput(A.f)} ein. Der Exponent von ${eH(A.k)} wird ${fm(cl(A.k * A.xW))}.`,
  };
}
function wDataC(rng: Rng): WData {
  const { k, a, c, d } = retry(() => {
    const kk = pick(rng, [1, 2, 0.5, -1, -2]), aa = pick(rng, [1, 2, 3, 4, -1, -2, -3]);
    const cc = cl((-2 * aa) / (kk * kk));
    return ab(cc) <= 40 && Math.abs(cc * 4 - Math.round(cc * 4)) < 1e-9 ? { k: kk, a: aa, c: cc, d: pick(rng, [0, 1, 2, -1, -3, 4]) } : null;
  });
  const f3 = cl(c * k ** 3);
  const posRight = 2 * a + c * k * k * Math.exp(k) > 0;
  return {
    fTx: sumTex([{ c: a, body: "x^{2}" }, { c, body: expTex(k) }, { c: d, body: "x" }]),
    fPlain: plainSum([{ c: a, body: "x^2" }, { c, body: expInput(k) }, { c: d, body: "x" }]), kNum: k,
    f2In: plainSum([{ c: cl(2 * a), body: "" }, { c: cl(c * k * k), body: expInput(k) }]),
    f2Tex: sumTex([{ c: cl(2 * a), body: "" }, { c: cl(c * k * k), body: expTex(k) }]), f3Tex: sumTex([{ c: f3, body: expTex(k) }]), xW: 0, yIn: String(cl(c)), yTex: tx(c),
    f3At: { In: String(f3), Tex: tx(f3), val: f3 },
    f2Mist: [tm(plainSum([{ c: cl(2 * a), body: "" }, { c: cl(c * k), body: expInput(k) }]), "Beim zweiten Ableiten kommt der Faktor k noch einmal dazu.", "Du hast nur einmal mit k multipliziert.", "Leite c·e^(kx) zweimal ab: c·k·k·e^(kx).", 0), tm(plainSum([{ c: cl(2 * a), body: "x" }, { c: cl(c * k * k), body: expInput(k) }]), "Die zweite Ableitung von a·x² ist die Zahl 2a.", "Der Summand a·x² wurde falsch zweimal abgeleitet.", "(a·x²)″ = 2a.", 0)],
    xWMist: [], yMist: [], posLeft: !posRight, fam: "C",
    chain: `\\begin{aligned}f'(x)&=${sumTex([{ c: 2 * a, body: "x" }, { c: cl(c * k), body: expTex(k) }, { c: d, body: "" }])}\\\\ f''(x)&=${sumTex([{ c: cl(2 * a), body: "" }, { c: cl(c * k * k), body: expTex(k) }])}\\end{aligned}`,
    rF2: `Aus ${a === 1 ? "x²" : `${fm(a)}x²`} wird beim zweimaligen Ableiten ${fm(2 * a)}. Der e-Teil ${eH(k)} bekommt dabei den Faktor ${fm(k * k)}.`,
    rX: `Setze ${plainSum([{ c: cl(2 * a), body: "" }, { c: cl(c * k * k), body: expInput(k) }])} = 0. Bringe die Zahl ${fm(2 * a)} auf die andere Seite.`,
    rF3: `Setze x_W in f‴ = ${brP(f3, eH(k))} ein. An dieser Stelle ist ${eH(k)} gleich 1.`,
    rY: `Setze x_W in f ein. Dann ist ${eH(k)} an dieser Stelle 1, und ${d === 0 ? "der Summand mit x fehlt ohnehin" : `der Summand ${cx(d)} fällt weg`}.`,
  };
}
function ivStep(d: WData): Step {
  const xwTex = tx(d.xW);
  const ans = d.posLeft ? `]-∞; ${fm(d.xW)}[` : `]${fm(d.xW)}; ∞[`;
  const wrong = d.posLeft ? `]${fm(d.xW)}; ∞[` : `]-∞; ${fm(d.xW)}[`;
  return step("Gib das Intervall an, in dem der Graph linksgekrümmt (f″ > 0) ist.", [{ t: "math", tex: `f''(x)=${d.f2Tex}` }, { t: "text", parts: ["Intervall: ", { gap: "interval", answer: ans, union: true, reals: true, mistakes: [{ interval: wrong, message: "Die Seite ist vertauscht: Prüfe das Vorzeichen von f″ links und rechts von x_W.", why: "f″ wechselt bei x_W das Vorzeichen.", next: "Setze einen Wert links und einen rechts von x_W in f″ ein.", row: 0, short: "Prüfe das Vorzeichen von f″ auf beiden Seiten." }] }] }],
    `Probiere links und rechts von x_W = ${fm(d.xW)} je einen Wert in ${d.f2In} aus.`, ans, [W("Vorzeichen", "f″ wechselt bei x_W das Vorzeichen.", `f''(x)>0\\ \\text{für}\\ x${d.posLeft ? "<" : ">"}${xwTex}`)]);
}
function wendepunkte(rng: Rng, level: 1 | 2 | 3) {
  const d = level === 1 ? (coin(rng) ? wDataG(rng) : wDataA(rng, 1)) : level === 2 ? wDataA(rng, 2) : (coin(rng, 0.5) ? wDataA(rng, 3) : wDataC(rng));
  const xwTex = tx(d.xW);
  const sF2 = hr(step("Bestimme f″(x).", [{ t: "math", tex: `f(x)=${d.fTx}` }, m`f''(x)=${T(d.f2In, d.f2Mist)}`], `Leite ${d.fPlain} zweimal ab. Welcher Faktor kommt bei ${eH(d.kNum)} bei jeder Ableitung dazu?`, dsp(d.f2In), [W("Ableiten", "Zweimal ableiten.", d.chain)]), d.rF2);
  const sX = hr(step("Bestimme die Stelle x_W mit f″(x_W) = 0.", [{ t: "math", tex: `f''(x)=${d.f2Tex}` }, m`x_W=${N(d.xW, d.xWMist)}`], d.fam === "A" ? `In ${d.f2In} steckt ein Produkt. Wann wird es 0, wenn der e-Teil nie 0 wird?` : `Setze ${d.f2In} = 0. Welchen Wert muss ${eH(d.kNum)} dafür annehmen?`, fm(d.xW),
    [W("Ansatz", "f″ gleich 0 setzen.", "f''(x)=0"), W("Auflösen", "Nach x auflösen.", `x_W=${xwTex}`)]), d.rX);
  const sNach = step("Womit lässt sich nachweisen, dass x_W eine Wendestelle ist?", [{ t: "math", tex: `f''(x)=${d.f2Tex}` }, choiceOf(rng, NACH[0], [
    { text: NACH[1], message: "Das ist das Kriterium für Extremstellen.", why: "Bei einer Wendestelle geht es um die Krümmung, nicht um die Steigung 0.", next: "Welche Ableitung muss 0 sein, welche nicht?", short: "Wendestelle: f″ = 0 und f‴ ≠ 0." },
    { text: NACH[2], message: "f″(x_W) = 0 allein reicht nicht: Auch ohne Krümmungswechsel kann f″ null werden.", why: "Es braucht einen Vorzeichenwechsel von f″.", next: "Welche Ableitung zeigt den Vorzeichenwechsel?", short: "f‴ ≠ 0 zeigt den Vorzeichenwechsel." },
  ], 1)], `Prüfe die drei Optionen einzeln: Welche Ableitung verlangt jede und was soll sie an x_W = ${fm(d.xW)} zeigen?`, NACH[0], [W("Nachweis", "Hinreichendes Kriterium.", "f''(x_W)=0\\ \\text{und}\\ f'''(x_W)\\neq 0"), W("Dritte Ableitung", "", `f'''(x)=${d.f3Tex}`)]);
  const sF3 = hr(step("Berechne f‴(x_W) exakt.", [{ t: "math", tex: `f'''(x)=${d.f3Tex}` }, m`f'''(x_W)=${Tc(d.f3At.In, [tm(String(cl(d.f3At.val)), "Gib den exakten Wert an.", "Eine Dezimalnäherung ist kein exakter Wert.", "Lass e stehen.", 0)])}`], `Setze x_W = ${fm(d.xW)} in die dritte Ableitung ein und lass e stehen.`, dsp(d.f3At.In), [W("Einsetzen", "x_W in f‴ einsetzen.", `f'''(${xwTex})=${d.f3At.Tex}\\neq 0`), W("Folgerung", "f‴(x_W) ≠ 0: x_W ist Wendestelle.")]), d.rF3);
  const sY = hr(step("Berechne den y-Wert des Wendepunkts exakt.", [m`f(x_W)=${Tc(d.yIn, d.yMist)}`], `Setze x_W = ${fm(d.xW)} in ${d.fPlain} ein. Was ergibt ${eH(d.kNum)} an dieser Stelle?`, dsp(d.yIn), [W("Einsetzen", "x_W in f einsetzen.", `f(${xwTex})=${d.yTex}`)]), d.rY);
  const steps = level === 1 ? [sF2, sX, sNach, sY] : level === 2 ? [sF2, sX, sF3, sY] : [sF2, sX, sF3, sY, ivStep(d)];
  return { steps, context: `${d.fam}-${level}` };
}
ef1Blocks.push(blk("efgraph-wendepunkte", byLevel((_l, r) => wendepunkte(r, 1), (_l, r) => wendepunkte(r, 2), (_l, r) => wendepunkte(r, 3))));

void sample; void selGap; void shuffle; void text; void polyInput; void randInt; void ({} as Content); void ({} as Opt); void ({} as FA); void ep; void epD;
