// Jahrgang 12/13 · Kapitel 3.4 (Agent B), Teil 1: stammf-potenz, stammf-grundfunktionen, stammf-umformen-summe, stammf-wurzel,
// stammf-linear-potenz, stammf-linear-exp-trig. Alle Funktionen entstehen aus Fx-Objekten (util-k12-k2); Stammfunktion und Probe
// kommen aus iFx (util-k12-k3), die typischen Fehler aus wrongAnti (util-k12-k3b) – Aufgabe, Lösung und Lösungsweg stimmen überein.

import type { BlockDef, Content, Level, NumberGap, Rng, Step } from "../types";
import {
  coin, dFx, fx, fxInp, fxTex, fxVal, mcq, mcqMulti, mk, mn, num, pick, randInt, retry, rq, sample, shuffle, step, tExp, tCos, tPoly, tPow, tSin, wl,
  polyTex, type Draft, type Fx, type Opt, type Term,
} from "./util-k12-k2";
import { clampRows, fLine, fname, mathLine, slotMath } from "./util-k12-k2a";
import { checkIFx, iFx, iFxInp, rTex, toR } from "./util-k12-k3";
import { antiField, bigName, fracStyle, type AKind, K_GRUND, K_LIN_ET, K_LIN_POT, K_POT, K_WURZEL, workedAnti, type Keys } from "./util-k12-k3b";

const ALL: Level[] = [1, 2, 3];
const SF = { sty: "frac" } as const;

/** Koeffizient darstellbar mit Nenner ≤ 24? */
const nice = (v: number): boolean => { for (let q = 1; q <= 24; q++) if (Math.abs(v * q - Math.round(v * q)) < 1e-9) return true; return false; };
/** alle Koeffizienten der Stammfunktion sind schöne Brüche */
const niceFx = (f: Fx): boolean => f.every((t) => nice(t.c) && t.m.every((a) => nice(a)));
const SAMPLES = [0.7, -1.3, 2.9, -3.7, 1.9, 5.3, -0.45, 3.35];
/** Stichprobenstellen, an denen F und f definiert sind (die Term-Prüfung braucht mindestens 3) */
const usable = (F: Fx, f: Fx): number => SAMPLES.filter((x) => Number.isFinite(fxVal(F, x)) && Number.isFinite(fxVal(f, x))).length;
const HINT_C = "Die Konstante c musst du nicht angeben.";

/** Schritt „Stammfunktion angeben“ */
function antiStep(f: Fx, name: string, keys: Keys, hint: string, o: { kinds?: AKind[]; instruction?: string; max?: number; extraWorked?: ReturnType<typeof workedAnti> } = {}): Step {
  const F = iFx(f);
  if (!checkIFx(f)) throw new Error("Stammfunktion: Probe fehlgeschlagen " + fxInp(f));
  return step(o.instruction ?? `Gib eine Stammfunktion ${bigName(name)} von ${name} an.`, [fLine(f, name, SF), { t: "text", parts: [`${bigName(name)}(x) = `, antiField(f, keys, { kinds: o.kinds, max: o.max })] }],
    hint, `${bigName(name)}(x) = ${mn(fxInp(fracStyle(F), SF))}.`, [...workedAnti(f, name), ...(o.extraWorked ?? [])]);
}

// ===========================================================================
// stammf-potenz

const COEFS_L2 = [1, 2, 3, 4, 5, -1, -2, -3, 0.5, 1.5, 0.25, 0.75, 1 / 3, 2 / 3, -0.5, -4];

function potenzL1(rng: Rng): Draft {
  const nm = fname(rng);
  const n = pick(rng, [0, 1, 1, 2, 2, 3, 3, 4, 5, 6]);
  const c = pick(rng, [1, 2, 3, 4, 5, 6, -2, -3]);
  const f = fx(tPoly(c, n));
  const s1 = step(`Welchen Exponenten hat x in der Stammfunktion ${bigName(nm)}?`, [fLine(f, nm), { t: "text", parts: [`Exponent von x in ${bigName(nm)}: `, num(n + 1, { signed: false, decimal: false, width: 2, mistakes: [
    mk(n, "Beim Integrieren wird der Exponent um 1 größer.", n === 0 ? "Auch eine Zahl wie 3 ist 3 · x⁰: Die Stammfunktion ist 3x." : `Aus x${n === 1 ? "" : "^" + n} wird x^${n + 1}.`, "stammf.exponent-gleich", { tag: "Exponent unverändert", rule: "Beim Integrieren wird der Exponent um 1 größer.", next: "Erhöhe den Exponenten um 1.", short: "Exponent um 1 erhöhen.", row: 0 }),
    ...(n >= 1 ? [mk(n - 1, "Das wäre Ableiten. Beim Integrieren wird der Exponent größer.", "Ableiten und Integrieren sind Gegenteile.", "stammf.exponent-kleiner", { tag: "Exponent verkleinert", rule: "Beim Integrieren wird der Exponent größer, nicht kleiner.", next: "Erhöhe den Exponenten um 1.", short: "Nicht ableiten: Exponent +1.", row: 0 })] : []),
  ] })] }],
  `In f steht $x^{${n}}$. Wird die Hochzahl beim Integrieren größer oder kleiner?`, `Exponent: ${n + 1}.`, [wl("Exponent erhöhen", "Beim Integrieren wird der Exponent um 1 größer.", `${n}+1=${n + 1}`)]);
  const s2 = { ...antiStep(f, nm, K_POT, `In $f$ steht die Hochzahl ${n}: Welche Hochzahl bekommt ${bigName(nm)}, und was folgt daraus für den Nenner?`), hintRetry: n === 0 ? `In f steht $${c} \\cdot x^{0}$. Beim Integrieren wird die Hochzahl 0 zu 1; durch welche Zahl teilst du danach?` : `In f steht $${c} \\cdot x^{${n}}$; beim Integrieren wird die Hochzahl ${n} zu ${n + 1}. Was machst du mit dem Faktor ${c}?` };
  return clampRows({ context: `potenz1 n=${n} c=${c} ${nm}`, steps: [s1, s2] });
}

function potenzL2(rng: Rng): Draft {
  const nm = fname(rng);
  const f = retry(() => {
    const ns = sample(rng, [0, 1, 2, 3, 4], 2).sort((a, b) => b - a);
    const cs = [pick(rng, COEFS_L2), pick(rng, COEFS_L2)];
    const g = fx(tPoly(cs[0], ns[0]), tPoly(cs[1], ns[1]));
    return g.length === 2 && niceFx(iFx(g)) && coin(rng, 0.9) ? g : null;
  });
  return clampRows({ context: `potenz2 ${fxInp(f)} ${nm}`, steps: [{ ...antiStep(f, nm, K_POT, `In $${fxTex(f, SF)}$ stehen 2 Potenzglieder. Wie integrierst du jedes für sich?`), hintRetry: `Das erste Glied ist $${fxTex(fx(f[0]), SF)}$. Seine Hochzahl steigt beim Integrieren um eins; danach teilst du durch die neue Hochzahl.` }] });
}

function potenzL3(rng: Rng): Draft {
  const nm = fname(rng);
  const m = pick(rng, [2, 3, 4, 5]);
  const c = pick(rng, [1, 2, 3, 4, 5, 6, -1, -2, -3, 0.5, 1.5]);
  const extra = coin(rng, 0.45);
  const k = pick(rng, [0, 1, 2]);
  const ce = pick(rng, [1, 2, 3, -1, -2]);
  const f = retry(() => { const g = extra ? fx(tPow(c, -m), tPoly(ce, k)) : fx(tPow(c, -m)); return niceFx(iFx(g)) ? g : null; });
  const s1 = step(`Schreibe ${m === 2 ? "1/x²" : "1/x" + "³⁴⁵"[m - 3]} als Potenz mit negativem Exponenten.`, [fLine(f, nm), slotMath(`\\frac{1}{x^{${m}}}=x^{\\slot{0}}`, [num(-m, { signed: true, decimal: false, width: 2, mistakes: [
    mk(m, "Ein Bruchstrich bedeutet einen negativen Exponenten.", `1/x^${m} = x^(−${m}); ohne Minus wäre es x^${m}.`, "stammf.neg-exponent-vorzeichen", { tag: "Minus beim Exponenten", rule: "Ein Faktor im Nenner ergibt einen negativen Exponenten.", next: "Schreibe x^(−n) statt 1/x^n.", short: "Nenner: negativer Exponent.", row: 0 }),
    mk(-m + 1, "Der Exponent ist genau die Hochzahl im Nenner mit Minus.", "Es wird nicht 1 addiert.", "stammf.neg-exponent-falsch", { tag: "Exponent falsch", rule: "Der Exponent ist die Hochzahl aus dem Nenner mit Minus.", next: "Übernimm die Hochzahl unverändert mit Minus.", short: "Hochzahl mit Minus übernehmen.", row: 0 }),
  ] })])],
  `Im Nenner steht $x^{${m}}$. Was macht der Bruchstrich mit dieser Hochzahl?`, `1/x^${m} = x^(−${m}).`, [wl("Potenzgesetz", "Ein Faktor im Nenner ist ein negativer Exponent.", `\\frac{1}{x^{${m}}}=x^{-${m}}`)]);
  const s2 = { ...antiStep(f, nm, K_POT, `In f steht $x^{${-m}}$ mit dem Faktor ${c}. Wie behandelst du diese negative Hochzahl beim Integrieren?`), hintRetry: `In f steht $${fxTex(f, SF)}$; beim Integrieren wird aus der Hochzahl ${-m} die Hochzahl ${-m + 1}. Danach teilst du durch die neue Hochzahl.` };
  const s3 = step("Zwei Stammfunktionen von f unterscheiden sich nur um eine additive Konstante. Warum?", [mcq(rng, { text: "Weil eine additive Konstante beim Ableiten wegfällt." }, [
    { text: "Weil man beim Integrieren jeden Summanden einzeln behandelt.", message: "Das erklärt das gliedweise Integrieren, nicht die beliebige Konstante.", why: "Die Konstante darf dazu, weil ihre Ableitung 0 ist.", tag: "gliedweise integriert", short: "Ableitung der Konstante ist 0.", row: 0 } as Opt,
    { text: "Weil die Ableitung von xⁿ gleich n·xⁿ⁻¹ ist.", message: "Das ist die Potenzregel beim Ableiten, nicht der Grund für die Konstante.", why: "Gesucht ist der Grund für die beliebige Konstante.", tag: "Potenzregel", short: "Ableitung der Konstante ist 0.", row: 0 } as Opt,
  ], 3)], `F(x) und F(x)+${mn(String(c))} sollen sich nur um eine Zahl unterscheiden. Was ergibt die Ableitung dieser Zahl?`, "Weil eine additive Konstante beim Ableiten wegfällt.", [wl("Konstante", "F(x) und F(x) + c haben dieselbe Ableitung f.", `\\left(F(x)+c\\right)'=F'(x)=f(x)`)]);
  return clampRows({ context: `potenz3 ${fxInp(f)} ${nm}`, steps: [s1, s2, s3] });
}
const potenz = (level: Level, rng: Rng): Draft => (level === 1 ? potenzL1(rng) : level === 2 ? potenzL2(rng) : potenzL3(rng));

// ===========================================================================
// stammf-grundfunktionen

type GKind = "exp" | "sin" | "cos" | "pow";
const GC = [1, 2, 3, 4, -1, -2, -3, 0.5, 1.5, 0.25, 1 / 3, 2 / 3, 0.75, 2.5];
function gTerm(kind: GKind, c: number, n = 0): Term {
  if (kind === "exp") return tExp(c);
  if (kind === "sin") return tSin(c);
  if (kind === "cos") return tCos(c);
  return n >= 0 ? tPoly(c, n) : tPow(c, n);
}
const RULE: Record<"exp" | "sin" | "cos", { f: string; right: string; wrong: string[] }> = {
  exp: { f: "e^{x}", right: "e^{x}", wrong: ["x\\cdot e^{x}", "\\frac{e^{x}}{x}", "e^{x+1}"] },
  sin: { f: "\\sin(x)", right: "-\\cos(x)", wrong: ["\\cos(x)", "\\sin(x)", "-\\sin(x)"] },
  cos: { f: "\\cos(x)", right: "\\sin(x)", wrong: ["-\\sin(x)", "\\cos(x)", "-\\cos(x)"] },
};

function grundL1(rng: Rng): Draft {
  const nm = fname(rng);
  const kind = pick(rng, ["exp", "exp", "sin", "cos"] as const);
  const c = pick(rng, [1, 2, 3, 4, 5, -1, -2, -3]);
  const withConst = coin(rng, 0.45);
  const second = withConst ? [tPoly(pick(rng, [1, 2, 3, -1]), pick(rng, [0, 0, 1]))] : [];
  const f = fx(gTerm(kind, c), ...second);
  return clampRows({ context: `grund1 ${fxInp(f)} ${nm}`, steps: [{ ...antiStep(f, nm, K_GRUND, `f enthält $${RULE[kind].f}$ mit dem Faktor ${c}. Welche Stammfunktion hat diese Grundfunktion?`), hintRetry: `Suche zuerst die Stammfunktion von $${RULE[kind].f}$; der Faktor ${c} davor bleibt stehen.${withConst ? " Den zweiten Summanden integrierst du danach." : ""}` }] });
}

function grundL2(rng: Rng): Draft {
  const nm = fname(rng);
  const kind = pick(rng, ["exp", "sin", "cos", "cos"] as const);
  const c = pick(rng, GC);
  const f = retry(() => { const g = fx(gTerm(kind, c), tPoly(pick(rng, GC), pick(rng, [0, 1, 2, 3]))); return g.length === 2 && niceFx(iFx(g)) ? g : null; });
  const R = RULE[kind];
  const rule = mcq(rng, R.right.startsWith("-") ? { text: `$${R.right}$` } : { text: `$${R.right}$` }, R.wrong.map((w) => ({
    text: `$${w}$`,
    message: kind === "exp" ? "Probe: Ableiten muss eˣ ergeben." : "Probe: Leite die Auswahl ab – kommt wieder die Ausgangsfunktion heraus?",
    why: kind === "exp" ? "Die Ableitung von eˣ ist eˣ, deshalb ist eˣ auch die Stammfunktion." : kind === "sin" ? "(−cos(x))′ = sin(x)" : "(sin(x))′ = cos(x)",
    tag: "falsche Grundfunktion", short: "Grundfunktionen mit der Probe prüfen.", row: 0,
  } as Opt)), 4);
  const s1 = step(`Welche Funktion hat $${R.f}$ als Ableitung?`, [rule], `Leite etwa $${R.wrong[0]}$ ab. Kommt $${R.f}$ heraus?`, `Stammfunktion von $${R.f}$ ist $${R.right}$.`, [wl("Grundfunktion", "Probe durch Ableiten.", kind === "exp" ? `\\left(e^{x}\\right)'=e^{x}` : kind === "sin" ? `\\left(-\\cos(x)\\right)'=\\sin(x)` : `\\left(\\sin(x)\\right)'=\\cos(x)`)]);
  const s2 = { ...antiStep(f, nm, K_GRUND, `$${nm}$ besteht aus $${fxTex(f, SF)}$. Was bleibt beim Integrieren eines Summanden vor x stehen?`), hintRetry: `Beginne beim Summanden $${R.f}$ mit dem Faktor $${rTex(toR(c))}$: Seine Stammfunktion ist $${R.right}$, der Faktor bleibt davor. Den zweiten Summanden integrierst du danach.` };
  return clampRows({ context: `grund2 ${fxInp(f)} ${nm}`, steps: [s1, s2] });
}

function grundL3(rng: Rng): Draft {
  const nm = fname(rng);
  const f = retry(() => {
    const kinds: GKind[] = shuffle(rng, ["exp", "sin", "cos", "pow", "pow"] as GKind[]).slice(0, pick(rng, [2, 3]));
    const terms = kinds.map((k) => gTerm(k, pick(rng, GC), k === "pow" ? pick(rng, [-4, -3, -2, 0, 1, 2, 3]) : 0));
    const g = fx(...terms);
    const hasOther = kinds.some((k) => k !== "pow");
    return g.length >= 2 && hasOther && niceFx(iFx(g)) ? g : null;
  });
  const s2 = step("Zwei Stammfunktionen von f unterscheiden sich nur um eine additive Konstante. Warum?", [mcq(rng, { text: "Weil eine additive Konstante beim Ableiten wegfällt." }, [
    { text: "Weil zu jeder Grundfunktion eine eigene Regel gehört.", message: "Die Regeln liefern je eine Stammfunktion, nicht die beliebige Konstante.", why: "Die Konstante darf dazu, weil ihre Ableitung 0 ist.", tag: "Regel statt Konstante", short: "Ableitung der Konstante ist 0.", row: 0 } as Opt,
    { text: "Weil das Integral einer Summe gliedweise berechnet wird.", message: "Das erklärt das gliedweise Integrieren, nicht die beliebige Konstante.", why: "Gesucht ist der Grund für die beliebige Konstante.", tag: "gliedweise integriert", short: "Ableitung der Konstante ist 0.", row: 0 } as Opt,
  ], 3)], `Zu $${fxTex(f, SF)}$ kommt eine additive Zahl. Ändert sie die Ableitung?`, "Weil eine additive Konstante beim Ableiten wegfällt.", [wl("Konstante", "F(x) und F(x) + c haben dieselbe Ableitung f.", `\\left(F(x)+c\\right)'=F'(x)=f(x)`)]);
  return clampRows({ context: `grund3 ${fxInp(f)} ${nm}`, steps: [{ ...antiStep(f, nm, K_GRUND, `$${nm}$ hat ${f.length} Summanden: $${fxTex(f, SF)}$. Integriere jeden für sich.`), hintRetry: `Beginne beim ersten Summanden von $${fxTex(f, SF)}$. Bilde zuerst nur von ihm eine Stammfunktion; die übrigen Glieder kommen danach.` }, s2] });
}
const grund = (level: Level, rng: Rng): Draft => (level === 1 ? grundL1(rng) : level === 2 ? grundL2(rng) : grundL3(rng));

// ===========================================================================
// stammf-umformen-summe

/** Zähler als Polynom (aufsteigende Koeffizienten) → Summe von Potenzen, geteilt durch cd·x^m */
function sumOfPowers(num_: number[], cd: number, m: number, neg: "pow" | "frac"): Fx {
  return fx(...num_.map((a, i) => (a === 0 ? null : i - m >= 0 ? tPoly(a / cd, i - m) : tPow(a / cd, i - m, 1, 0, neg))).reverse().filter((t): t is Term => !!t));
}
const polyT = (p: number[]): string => polyTex(p);
const denTex = (cd: number, m: number): string => `${cd === 1 ? "" : cd}x^{${m}}`;

function umformenTask(level: Level, rng: Rng): Draft {
  const nm = fname(rng);
  let numP!: number[], cd = 1, m = 3; let square = null as { a: number; b: number } | null;
  const ok = (p: number[], c_: number, m_: number): boolean => {
    const exps = p.map((a, i) => (a === 0 ? null : i - m_)).filter((e): e is number => e !== null);
    if (exps.includes(-1)) return false;
    if (!exps.some((e) => e < 0)) return false;
    const g = sumOfPowers(p, c_, m_, "frac");
    return niceFx(g) && niceFx(iFx(g)) && g.length === exps.length && p.every((a) => Math.abs((a / c_) * 100 - Math.round((a / c_) * 100)) < 1e-9);
  };
  retry(() => {
    square = null;
    if (level === 1) {
      m = pick(rng, [3, 4, 5]); cd = 1;
      const a = pick(rng, [1, 1, 2, 3, -1, -2]); const b = pick(rng, [1, 2, 3, 4, -1, -2, -3, -4]);
      numP = [b, a];
    } else if (level === 2) {
      cd = pick(rng, [1, 2, 4, 5]);
      if (coin(rng, 0.4)) {
        m = pick(rng, [4, 5]); const a = pick(rng, [1, 2, 3]); const b = pick(rng, [-3, -2, -1, 1, 2, 3]);
        square = { a, b }; numP = [b * b, 2 * a * b, a * a]; cd = pick(rng, [1, 1, 2]);
      } else {
        m = pick(rng, [2, 3, 4]);
        const hi = pick(rng, [2, 3]);
        numP = new Array(hi + 1).fill(0); numP[hi] = pick(rng, [1, 2, -1]); numP[0] = pick(rng, [1, 2, 3, -1, -2]);
      }
    } else {
      cd = pick(rng, [2, 4, 5]); m = pick(rng, [3, 4, 5]);
      numP = [pick(rng, [1, 2, -1, -2]), pick(rng, [1, 2, 3, -1]), pick(rng, [1, 1, 2, -1])];
      if (coin(rng, 0.5)) numP = [0, pick(rng, [1, 2, -1]), pick(rng, [1, 2, 3])].concat(coin(rng, 0.5) ? [pick(rng, [1, 2])] : []);
    }
    return ok(numP, cd, m) ? true : null;
  });
  const fPow = sumOfPowers(numP, cd, m, "pow");
  const numTex = square ? `\\left(${polyT([square.b, square.a])}\\right)^{2}` : polyT(numP);
  const fShow: Content = mathLine(`${nm}(x)=\\frac{${numTex}}{${denTex(cd, m)}}`);
  const exps = numP.map((a, i) => ({ a, e: i - m })).filter((x) => x.a !== 0).reverse();
  // S1: Summe von Potenzen – je Summand Lücken für Zahlfaktor und Hochzahl (nach fallenden Hochzahlen geordnet)
  const ans1 = fxInp(fPow, SF);
  const descIdx = numP.map((a, i) => ({ a, i })).filter((x) => x.a !== 0).reverse();
  const splitTex = descIdx.map((x, k) => `${x.a < 0 ? "-" : k > 0 ? "+" : ""}\\frac{${Math.abs(x.a) === 1 && x.i > 0 ? "" : Math.abs(x.a)}${x.i === 0 ? "" : x.i === 1 ? "x" : `x^{${x.i}}`}}{${denTex(cd, m)}}`).join("");
  const worked1 = [
    wl("Bruch aufteilen", "Jeden Summanden des Zählers durch den Nenner teilen.", square ? `\\begin{aligned}\\frac{\\left(${polyT([square.b, square.a])}\\right)^{2}}{${denTex(cd, m)}}&=\\frac{${polyT(numP)}}{${denTex(cd, m)}}\\\\&=${splitTex}\\end{aligned}` : `\\frac{${polyT(numP)}}{${denTex(cd, m)}}=${splitTex}`),
    wl("Potenzgesetz", "Exponenten subtrahieren; ein Faktor im Nenner ist ein negativer Exponent.", `${nm}(x)=${fxTex(fPow, SF)}`),
  ];
  const slots: NumberGap[] = [];
  const tex1 = exps.map((x, k) => {
    const coef = x.a / cd;
    slots.push(num(coef, { signed: true, decimal: true, width: 4, mistakes: [
      ...(cd > 1 ? [mk(x.a, `Der Faktor ${cd} im Nenner gilt für jeden Summanden.`, "Jeder Summand des Zählers wird durch den ganzen Nenner geteilt.", "umformen.nenner-einmal", { tag: "Nenner nur bei einem Summanden", rule: "Jeder Summand des Zählers wird durch den ganzen Nenner geteilt.", next: "Teile jeden Summanden durch den Nenner.", short: "Nenner gilt für jeden Summanden.", row: 0 })] : []),
      ...(coef !== -coef ? [mk(-coef, "Prüfe das Vorzeichen des Summanden.", "Das Vorzeichen bleibt beim Teilen erhalten.", "umformen.vorzeichen", { tag: "Vorzeichen", rule: "Beim Teilen bleibt das Vorzeichen des Summanden erhalten.", next: "Übernimm das Vorzeichen des Summanden.", short: "Vorzeichen des Summanden.", row: 0 })] : []),
    ] }));
    slots.push(num(x.e, { signed: true, decimal: false, width: 2, mistakes: [
      ...(x.e !== 0 ? [mk(-x.e, "Beim Kürzen werden die Exponenten subtrahiert: Zähler minus Nenner.", `Zähler: Hochzahl ${x.e + m}, Nenner: Hochzahl ${m}. Es gilt ${x.e + m} − ${m} = ${x.e}.`, "umformen.exponent-vorzeichen", { tag: "Exponent mit falschem Vorzeichen", rule: "Beim Kürzen werden die Exponenten subtrahiert: Zähler minus Nenner.", next: "Rechne Zähler-Hochzahl minus Nenner-Hochzahl.", short: "Exponent: Zähler − Nenner.", row: 0 })] : []),
      mk(x.e + m, "Auch der Nenner hat eine Hochzahl: Sie wird vom Zähler abgezogen.", `Zähler: Hochzahl ${x.e + m}, Nenner: Hochzahl ${m}.`, "umformen.nenner-vergessen", { tag: "Nenner vergessen", rule: "Auch die Nenner-Hochzahl wird abgezogen.", next: "Ziehe die Nenner-Hochzahl von der Zähler-Hochzahl ab.", short: "Nenner-Hochzahl abziehen.", row: 0 }),
    ].filter((mm) => mm.value !== x.e) }));
    return `\\slot{${2 * k}}\\cdot x^{\\slot{${2 * k + 1}}}`;
  }).join("+");
  const s1 = { ...step(`Schreibe ${nm}(x) als Summe von Potenzen von x. Ordne nach fallenden Hochzahlen.`, [fShow, slotMath(`${nm}(x)=${tex1}`, slots)],
    square ? `Im Zähler steht $${numTex}$. Was machst du zuerst mit der Klammer?` : `Über dem Bruchstrich stehen ${numP.filter((x) => x !== 0).length} Summanden, darunter $${denTex(cd, m)}$. Wie verteilst du den Nenner?`, `${nm}(x) = ${mn(ans1)}.`, worked1), hintRetry: square ? `Im Zähler steht $${numTex}$. Quadriere ihn zuerst aus und behalte die Hochzahl ${m} des Nenners im Blick.` : `Der erste Summand des Zählers hat die Hochzahl ${descIdx[0].i}. Teile ihn durch $${denTex(cd, m)}$; die Hochzahl des Nenners wird dabei abgezogen.` };
  const s2 = { ...antiStep(fPow, nm, K_POT, `In $${fxTex(fPow, SF)}$ hat das erste Glied die Hochzahl ${exps[0].e}. Welche Hochzahl bekommt es beim Integrieren?`), hintRetry: `In $${fxTex(fPow, SF)}$ hat das erste Glied die Hochzahl ${exps[0].e}. Beim Integrieren steigt sie um eins; danach teilst du durch die neue Hochzahl.` };
  return clampRows({ context: `umformen${level} ${numTex}/${cd}x^${m} ${nm}`, steps: [s1, s2] });
}

// ===========================================================================
// stammf-wurzel

function wurzelS1(f: Fx, rootTerm: Term, nm = "f"): Content[] {
  const inv = rootTerm.n < 0;
  const ex = rootTerm.n;
  return [fLine(f, nm, SF), slotMath(`${inv ? "\\frac{1}{\\sqrt{x}}" : "\\sqrt{x}"}=x^{\\slot{0}}`, [num(ex, { signed: true, decimal: true, width: 4, mistakes: [
    ...(inv ? [mk(0.5, "Die Wurzel steht im Nenner: Der Exponent ist negativ.", "1/√x = x^(−1/2).", "wurzel.vorzeichen-exponent", { tag: "Minus vergessen", rule: "Ein Wurzelterm im Nenner hat einen negativen Exponenten.", next: "Schreibe den Exponenten mit Minus.", short: "Nenner: Minus am Exponenten.", row: 0 })] : [mk(-0.5, "Die Wurzel steht im Zähler: Der Exponent ist positiv.", "√x = x^(1/2).", "wurzel.vorzeichen-exponent", { tag: "Minus zu viel", rule: "Ein Wurzelterm im Zähler hat einen positiven Exponenten.", next: "Schreibe den Exponenten ohne Minus.", short: "Zähler: positiver Exponent.", row: 0 })]),
    mk(2, "Die Wurzel ist die Umkehrung des Quadrierens: Der Exponent ist ein Bruch.", "√x = x^(1/2), nicht x².", "wurzel.exponent-2", { tag: "Exponent 2", rule: "√x = x^(1/2), nicht x².", next: "Schreibe den Wurzelexponenten als Bruch 1/2.", short: "Wurzel: Exponent 1/2.", row: 0 }),
  ] })])];
}
function wurzelTask(level: Level, rng: Rng): Draft {
  const nm = fname(rng);
  let f: Fx; let root: Term;
  if (level === 1) {
    const c = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, -1, -2, -3, -4, -6, -9]);
    root = tPow(c, 0.5); f = fx(root);
  } else if (level === 2) {
    const c = retry(() => { const v = pick(rng, [1 / 2, 1 / 3, 2 / 3, 2 / 5, 3 / 4, 3 / 2, 5 / 2, 6, 7, 8, 12, 15, 1 / 4, 4 / 5, 3 / 5, -1 / 2, -2 / 3, -3 / 2]); return niceFx(iFx(fx(tPow(v, 0.5)))) ? v : null; });
    root = tPow(c, 0.5);
    const extra = coin(rng, 0.35) ? [tPoly(pick(rng, [1, 2, -1, -2]), pick(rng, [0, 1]))] : [];
    f = fx(root, ...extra);
  } else {
    const kind = pick(rng, ["inv", "inv", "sumRoot", "sumInv", "sumInvPoly"] as const);
    const c = pick(rng, [1, 2, 3, 4, 6, 1 / 2, -1, -2]);
    if (kind === "inv") { root = tPow(c, -0.5); f = fx(root); }
    else if (kind === "sumRoot") { root = tPow(pick(rng, [1, 2, 3, 6, 1 / 2]), 0.5); f = fx(root, tPoly(pick(rng, [-1, -2, -3, 1, 2]), pick(rng, [0, 0, 1, 2]))); }
    else if (kind === "sumInv") { root = tPow(c, -0.5); f = fx(root, tPoly(pick(rng, [1, 2, -1, -2, 3]), pick(rng, [0, 1]))); }
    else { root = tPow(pick(rng, [1, 2, 4]), -0.5); f = fx(tPoly(pick(rng, [1, 2, 3]), pick(rng, [1, 2])), root); }
  }
  if (!niceFx(iFx(f))) throw new Error("wurzel: Koeffizienten");
  const flipMis = (t0: Term) => t0.u === "pow" ? [{ term: fxInp(fx({ ...t0, c: t0.c * (t0.n + 1) }), SF) }] : [];
  void flipMis;
  const askF = coin(rng, 0.5);
  const n1 = root.n + 1;
  const fWorked = [wl("Wurzel als Potenz", "Die Quadratwurzel ist die Potenz mit Hochzahl ½.", root.n < 0 ? "\\frac{1}{\\sqrt{x}}=x^{-\\frac{1}{2}}" : "\\sqrt{x}=x^{\\frac{1}{2}}"), ...(askF ? [wl("Hochzahl erhöhen", "Beim Integrieren wird die Hochzahl um 1 größer.", root.n < 0 ? "-\\frac{1}{2}+1=\\frac{1}{2}" : "\\frac{1}{2}+1=\\frac{3}{2}")] : [])];
  const s1 = askF
    ? step("Welche Hochzahl hat die Wurzelpotenz in der Stammfunktion? Schreibe zuerst die Wurzel als Potenz.", [fLine(f, nm, SF), { t: "text", parts: ["Hochzahl in der Stammfunktion: ", num(n1, { signed: true, decimal: true, width: 4, mistakes: [
      mk(root.n, "Beim Integrieren wird die Hochzahl um 1 größer.", `Aus der Hochzahl ${root.n < 0 ? "−" : ""}1/2 wird ${n1 === 0.5 ? "" : ""}${String(n1).replace(".", ",")}.`, "wurzel.hochzahl-gleich", { tag: "Hochzahl unverändert", rule: "Beim Integrieren wird die Hochzahl um 1 größer.", next: "Erhöhe die Hochzahl um 1.", short: "Hochzahl: +1.", row: 0 }),
      mk(root.n - 1, "Das wäre Ableiten: Beim Integrieren wird die Hochzahl größer.", "Integrieren und Ableiten sind Gegenteile.", "wurzel.hochzahl-kleiner", { tag: "Hochzahl verkleinert", rule: "Beim Integrieren wird die Hochzahl größer, nicht kleiner.", next: "Erhöhe die Hochzahl um 1.", short: "Nicht ableiten: Hochzahl +1.", row: 0 }),
    ] })] }], `Die Wurzel hat die Hochzahl ${root.n < 0 ? "−1/2" : "1/2"}. Wird sie beim Integrieren größer oder kleiner?`, `Hochzahl: ${String(n1).replace(".", ",")}.`, fWorked)
    : step("Schreibe den Wurzelterm als Potenz. Welche Hochzahl hat x?", wurzelS1(f, root, nm), root.n < 0 ? `Der Wurzelterm steht im Nenner mit dem Faktor ${root.c}. Was wird aus dem Bruchstrich für die Hochzahl?` : `Vor der Wurzel steht der Faktor ${root.c}. Welche Hochzahl hat x unter der Wurzel?`, `Hochzahl: ${root.n < 0 ? "−" : ""}1/2.`, fWorked);
  const s2 = { ...antiStep(f, nm, K_WURZEL, `In f steht $x^{${root.n < 0 ? "-1/2" : "1/2"}}$ mit dem Faktor ${root.c}. Wie teilst du durch eine Hochzahl, die ein Bruch ist?`), hintRetry: `In f steht $${fxTex(f, SF)}$; beim Integrieren wird aus der Hochzahl ${mn(String(root.n).replace(".", ","))} die Hochzahl ${mn(String(n1).replace(".", ","))}. Welcher Nenner gehört danach dazu?` };
  return clampRows({ context: `wurzel${level} ${fxInp(f)}`, steps: [s1, s2] });
}

// ===========================================================================
// stammf-linear-potenz

function linPotTask(level: Level, rng: Rng): Draft {
  const nm = fname(rng);
  let c = 1, n = 2, a = 1, b = 1;
  retry(() => {
    if (level === 1) {
      c = 1; n = pick(rng, [2, 3, 4, 5]); a = pick(rng, [1, 1, 2, 3, 4, -1, -2]); b = pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
    } else if (level === 2) {
      c = pick(rng, [1, 1, 2, 3, 4, 6]); n = pick(rng, [2, 3, -2, -3, -4]); a = pick(rng, [2, 3, 4, 5, -1, -2, -3, -5]); b = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5]);
    } else {
      c = pick(rng, [2 / 3, 1 / 2, 7, 3 / 4, 3, 5, 1 / 3, 3 / 2]); n = pick(rng, [4, 5, -3, -2, -0.5, -0.5, 0.5]); a = pick(rng, [2, 3, 4, 5, -2, -3, -4, -5, 1, -1]); b = pick(rng, [-5, -3, -2, -1, 1, 2, 3, 5, 7]);
    }
    const g0 = fx(tPow(c, n, a, b));
    return niceFx(iFx(g0)) && c !== 0 && usable(iFx(g0), g0) >= 3 ? true : null;
  });
  const f = fx(tPow(c, n, a, b));
  const kinds = a < 0 ? (["no-k", "mul-k", "sign-k", "no-n1"] as const) : (["no-k", "mul-k", "no-n1"] as const);
  const innerTx = fxTex(fx(tPoly(a, 1), tPoly(b, 0)));
  const s1 = step("Gib die Ableitung der inneren Funktion (der Klammer) an.", [fLine(f, nm, SF), { t: "text", parts: ["Innere Ableitung: ", num(a, { signed: true, decimal: true, width: 3, mistakes: [
    ...(b !== a ? [mk(b, "Die innere Ableitung ist die Zahl vor x, nicht die Zahl allein.", "Die Ableitung von ax + b ist a.", "linpot.b-statt-a", { tag: "Zahl ohne x genommen", rule: "Die Ableitung von ax + b ist a, die Zahl vor x.", next: "Nimm die Zahl vor x als innere Ableitung.", short: "Innere Ableitung = Zahl vor x.", row: 0 })] : []),
    ...(a !== 1 ? [mk(1, "Die innere Funktion ist ax + b, nicht nur x: Ihre Ableitung ist a.", "Die Zahl vor x bestimmt die Ableitung der Klammer.", "linpot.eins", { tag: "Ableitung von x", rule: "Die innere Funktion ax + b hat die Ableitung a, nicht 1.", next: "Lies a als Zahl vor x ab.", short: "Nicht 1: Zahl vor x.", row: 0 })] : []),
    ...(a !== -a ? [mk(-a, "Prüfe das Vorzeichen der Zahl vor x.", "Die Ableitung von ax + b ist genau a.", "linpot.vorzeichen", { tag: "Vorzeichen", rule: "Die innere Ableitung hat das Vorzeichen der Zahl vor x.", next: "Übernimm das Vorzeichen von a.", short: "Vorzeichen von a übernehmen.", row: 0 })] : []),
  ] })] }], `In der Klammer steht $${innerTx}$. Was wird beim Ableiten aus dem Term mit $x$, was aus der Zahl allein?`, `Innere Ableitung: ${mn(String(a))}.`, [wl("Innere Funktion", "Klammer ableiten: Die Zahl allein fällt weg, vor x bleibt a.", `\\left(${innerTx}\\right)'=${a < 0 ? "-" + Math.abs(a) : a}`)]);
  const s2 = { ...antiStep(f, nm, K_LIN_POT, `Stammfunktion der äußeren Potenz, dann durch die innere Ableitung ${mn(String(a))} teilen. ${HINT_C}`, { kinds: [...kinds] }), hintRetry: `Aus der äußeren Potenz $\\left(${innerTx}\\right)^{${n}}$ wird beim Integrieren $\\frac{\\left(${innerTx}\\right)^{${n + 1}}}{${n + 1}}$. Welcher Faktor aus der inneren Ableitung fehlt noch?` };
  return clampRows({ context: `linpot${level} c=${c} n=${n} a=${a} b=${b} ${nm}`, steps: [s1, s2] });
}

// ===========================================================================
// stammf-linear-exp-trig

function linEtTask(level: Level, rng: Rng): Draft {
  const nm = fname(rng);
  let kind: "exp" | "sin" | "cos" = "exp", c = 1, k = 2, r = 0, p = 0;
  retry(() => {
    kind = pick(rng, ["exp", "sin", "cos"] as const);
    if (level === 1) { c = 1; k = pick(rng, kind === "exp" ? [2, 3, 4, -1, -2, 5] : [2, 3, 4, 5, -2, -3, 6]); r = 0; p = 0; }
    else if (level === 2) {
      c = pick(rng, [1, 2, 3, 4, 0.4, 0.5, -1, -2]);
      k = pick(rng, [2, 3, 4, 5, -1, -2, -3, -5]);
      if (kind === "exp") { r = pick(rng, [-3, -2, -1, 1, 2, 3]); p = 0; }
      else { const useR = coin(rng, 0.5); r = useR ? pick(rng, [-2, -1, 1, 2]) : 0; p = useR ? 0 : pick(rng, [0.5, -0.5, 1, -1]); }
    } else {
      c = pick(rng, [0.2, 4, 8, 2, 3, 1.5, 0.4, -0.5, -3, 6]);
      k = pick(rng, [0.5, -0.5, 1.5, 0.25, -0.25, 2.5, -1.5, 0.75]);
      if (kind === "exp") { r = coin(rng, 0.5) ? 0 : pick(rng, [-1, 1, 2]); p = 0; }
      else { r = coin(rng, 0.5) ? pick(rng, [-1, 1, 2]) : 0; p = r === 0 ? pick(rng, [-1, 1, 0.5]) : 0; }
    }
    const t = kind === "exp" ? tExp(c, k, r) : kind === "sin" ? tSin(c, k, r, p) : tCos(c, k, r, p);
    return niceFx(iFx(fx(t))) ? true : null;
  });
  const t = kind === "exp" ? tExp(c, k, r) : kind === "sin" ? tSin(c, k, r, p) : tCos(c, k, r, p);
  const f = fx(t);
  const inner = fxTex(fx(tPoly(k, 1))).replace(/^/, "") + (r !== 0 || p !== 0 ? "" : "");
  void inner;
  const kinds: AKind[] = k < 0 ? ["no-k", "mul-k", "sign-k", ...(kind !== "exp" ? ["trig-sign" as const] : [])] : ["no-k", "mul-k", ...(kind !== "exp" ? ["trig-sign" as const] : [])];
  const s1 = step("Welchen Faktor hat die innere Funktion vor x? Gib die innere Ableitung an.", [fLine(f, nm, SF), { t: "text", parts: ["Innere Ableitung: ", num(k, { signed: true, decimal: true, width: 4, mistakes: [
    ...(k !== 1 ? [mk(1, "Die innere Funktion ist nicht nur x: Die Zahl vor x gehört dazu.", "Ableitung der inneren Funktion = Zahl vor x.", "linet.eins", { tag: "Ableitung von x", rule: "Die innere Funktion kx + r hat die Ableitung k, nicht 1.", next: "Lies k als Zahl vor x ab.", short: "Nicht 1: Zahl vor x.", row: 0 })] : []),
    ...(k !== -k ? [mk(-k, "Prüfe das Vorzeichen der Zahl vor x.", "Die innere Ableitung hat dasselbe Vorzeichen wie die Zahl vor x.", "linet.vorzeichen", { tag: "Vorzeichen", rule: "Die innere Ableitung hat das Vorzeichen der Zahl vor x.", next: "Übernimm das Vorzeichen von k.", short: "Vorzeichen von k übernehmen.", row: 0 })] : []),
    ...(k !== 0 && Math.abs(1 / k - k) > 1e-9 ? [mk(1 / k, "Das ist der Kehrwert; die innere Ableitung ist die Zahl vor x selbst.", "Geteilt wird erst beim Integrieren.", "linet.kehrwert", { tag: "Kehrwert", rule: "Die innere Ableitung ist k selbst, nicht 1/k.", next: "Nimm k, nicht den Kehrwert.", short: "k, nicht 1/k.", row: 0 })] : []),
  ].filter((m) => Number.isFinite(m.value)) })] }], `In $${fxTex(f, SF)}$ ist die innere Funktion linear: Welcher Faktor entsteht beim Ableiten?`, `Innere Ableitung: ${mn(String(k).replace(".", ","))}.`,
  [wl("Innere Funktion", "Die innere Funktion ist linear: Ihre Ableitung ist die Zahl vor x.", `\\left(${fxTex(fx(tPoly(k, 1)))}${r !== 0 ? (r > 0 ? "+" : "") + r : ""}${p !== 0 ? (p > 0 ? "+" : "") + (Number.isInteger(p) ? (p === 1 ? "" : p === -1 ? "-" : p) : "") + "\\pi" : ""}\\right)'=${mn(String(k)).replace("−", "-").replace(".", "{,}")}`)]);
  const s2 = { ...antiStep(f, nm, K_LIN_ET, `Stammfunktion der äußeren Funktion, dann durch die innere Ableitung teilen (Teilen durch ${mn(String(k).replace(".", ","))}). ${HINT_C}`, { kinds: [...kinds] }), hintRetry: `Die innere Funktion ist linear, ihre Ableitung ist ${mn(String(k).replace(".", ","))}. Bilde zuerst die Stammfunktion der äußeren Funktion; der Faktor ${mn(String(c).replace(".", ","))} bleibt davor stehen.` };
  return clampRows({ context: `linet${level} ${kind} c=${c} k=${k} r=${r} p=${p} ${nm}`, steps: [s1, s2] });
}

export const k12StammfPart1: BlockDef[] = [
  { id: "stammf-potenz", levels: ALL, generate: potenz },
  { id: "stammf-grundfunktionen", levels: ALL, generate: grund },
  { id: "stammf-umformen-summe", levels: ALL, generate: umformenTask },
  { id: "stammf-wurzel", levels: ALL, generate: wurzelTask },
  { id: "stammf-linear-potenz", levels: ALL, generate: linPotTask },
  { id: "stammf-linear-exp-trig", levels: ALL, generate: linEtTask },
];
void iFxInp; void dFx; void mathLine; void mcqMulti; void randInt; void rq; void (null as unknown as Rng);
