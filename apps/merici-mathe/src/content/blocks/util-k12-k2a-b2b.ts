// Jahrgang 12/13 · Kapitel 2.2 (Fortsetzung): verkett-fehlersuche und verkett-parameter-ableiten [eA] (Agent A).
// Fehlersuche: Zeilen aus Funktionen, deren Ableitung symbolisch gebildet ist (util-k12-k2); die falsche Zeile entsteht aus einer
// benannten Fehlerart (wrongDerivs) und ist numerisch nachgewiesen falsch, die richtigen Zeilen sind richtig.
// Parameter: Familien mit eigener Formel für f, v′ und f′ (zwei Variablen: x und der Parameterbuchstabe).

import type { BlockDef, Content, Level, Rng } from "../types";
import {
  coin, dFx, fx, fxInp, fxTex, M, mcq, mn, pick, qInp, qTex, randInt, retry, rq, sameFn, fxFnOf, shuffle, step, t, tCos, text, tExp, tOf, tPolyOf, tSin, wl, wrongDerivs, wrongInfo,
  type Draft, type Fx, type Opt,
} from "./util-k12-k2";
import { clampRows, KEY_E, KEY_P, KIND_LABEL, type Keys, mathLine, slotMath, tf, tmis } from "./util-k12-k2a";

const ALL: Level[] = [1, 2, 3];
const EX = "\\mathrm{e}";

// ===========================================================================
// verkett-fehlersuche

export interface Fam { f: Fx; kinds: string[]; key: string }

function famOf(level: Level, rng: Rng): Fam {
  const k = (list: number[]) => pick(rng, list);
  const r = (list: number[]) => pick(rng, list);
  if (level === 1) {
    const type = pick(rng, ["pow", "pow", "exp"] as const);
    if (type === "pow") {
      const kk = k([-2, -1, 2, 3, -3, 4]);
      const f = fx(tOf("pow", 1, [r([-5, -3, -2, 1, 2, 3, 4, 5, 7]), kk], { n: pick(rng, [3, 4, 5]) }));
      return { f, kinds: ["inner", "exp-keep"], key: "pow" };
    }
    return { f: fx(tExp(pick(rng, [1, 2, 3, -1, 4]), k([2, 3, -1, -2, 0.5, 4]), 0)), kinds: ["inner"], key: "exp" };
  }
  if (level === 2) {
    const type = pick(rng, ["exp", "exp", "pow", "inv"] as const);
    if (type === "exp") return { f: fx(tExp(pick(rng, [1, 2, 3, -1, 0.5]), k([-3, -2, -1, 0.5, 2, 3, -0.5]), r([-3, -2, -1, 1, 2, 3]))), kinds: ["inner", "exp-power-rule", "exp-derived"], key: "exp" };
    if (type === "pow") return { f: fx(tOf("pow", pick(rng, [1, 2, -1, 3, 0.5]), [r([-4, -3, -2, -1, 1, 2, 3, 5]), k([-3, -2, 2, 3, 4, -1])], { n: pick(rng, [2, 3, 4, 5]) })), kinds: ["inner", "exp-keep", "x-only"], key: "pow" };
    return { f: fx(tOf("pow", pick(rng, [1, 2, 3, -1]), [r([-3, -2, -1, 1, 2, 3]), k([2, 3, -1, 4, 5])], { n: -1 })), kinds: ["inner", "exp-keep"], key: "inv" };
  }
  const type = pick(rng, ["sin", "cos", "negpow", "expneg"] as const);
  if (type === "sin") return { f: fx(tOf("sin", pick(rng, [1, 2, 3, -1]), [r([0, 1, 2, -1, 3]), k([-3, -2, -1, 2, 3, 4, 0.5])])), kinds: ["inner", "sign", "sin-keep"], key: "sin" };
  if (type === "cos") return { f: fx(tOf("cos", pick(rng, [1, 2, 3, -1]), [r([0, 1, 2, -1, 3]), k([-3, -2, -1, 2, 3, 4, 0.5])])), kinds: ["inner", "sign", "cos-keep"], key: "cos" };
  if (type === "negpow") return { f: fx(tOf("pow", pick(rng, [1, 2, 3, -2, 0.5]), [r([-4, -2, 1, 2, 3, 5]), k([-3, -2, 2, 3, 4])], { n: pick(rng, [-2, -3]) })), kinds: ["inner", "exp-keep", "sign"], key: "negpow" };
  return { f: fx(tExp(pick(rng, [1, 2, -1, 3]), k([-0.5, -2, -3, 0.25, 2]), r([0, 1, -1, 2]))), kinds: ["inner", "exp-power-rule", "exp-derived"], key: "expneg" };
}

const rowTex = (f: Fx, d: Fx) => `\\begin{array}{l}f(x)=${fxTex(f)}\\\\ f'(x)=${fxTex(d)}\\end{array}`;
const rowOpt = (f: Fx, d: Fx): string => `$${rowTex(f, d)}$`;

function fehlersuche(level: Level, rng: Rng): Draft {
  const d = fehlerTask(level, rng, famOf);
  return { ...d, intro: [text("Vier Rechnungen sind angegeben. Genau eine ist falsch.")] };
}

/** Fehlersuche-Aufgabe aus einer Familie von Funktionen (verkett-fehlersuche und kette-fehlersuche) */
export function fehlerTask(level: Level, rng: Rng, famFn: (level: Level, rng: Rng) => Fam, keys: Keys = level === 3 ? { ...KEY_E, trig: true, pi: true } : KEY_E): Draft {
  const nm = "f";
  // vier verschiedene Funktionen; bei der falschen Zeile eine Fehlerart aus dem Niveau
  const built = retry(() => {
    const fams: Fam[] = [];
    for (let i = 0; i < 4; i++) {
      const fam = famFn(level, rng);
      if (fams.some((x) => fxTex(x.f) === fxTex(fam.f))) return null;
      fams.push(fam);
    }
    // die falsche Zeile
    const wi = randInt(rng, 0, 3);
    const w = wrongDerivs(fams[wi].f, fams[wi].kinds);
    if (!w.length) return null;
    return { fams, wi, wrong: pick(rng, w) };
  });
  const { fams, wi, wrong } = built;
  const rows = fams.map((fm, i) => ({ f: fm.f, d: i === wi ? wrong.fx : dFx(fm.f) }));
  const correctD = dFx(fams[wi].f);
  const opts: Opt[] = rows.map((r, i) => (i === wi ? { text: rowOpt(r.f, r.d) } : { text: rowOpt(r.f, r.d), message: "Diese Zeile stimmt: Prüfe sie noch einmal mit der Kettenregel.", why: "Für diese Funktion ist die angegebene Ableitung richtig.", tag: "richtige Zeile gewählt", short: "Prüfe jede Zeile Schritt für Schritt.", row: 0 }));
  const choice1 = (() => {
    const c = mcq(rng, opts[wi], opts.filter((_, i) => i !== wi), 4);
    return c;
  })();
  const s1 = step("Welche Zeile enthält einen Fehler?", [choice1], `Prüfe die vier Zeilen nacheinander: In welcher passt die angegebene Ableitung nicht zur Kettenregel?`, `Die falsche Ableitung gehört zu ${nm}(x) = ${mn(fxInp(fams[wi].f))}.`, [
    wl("Zeilen prüfen", "Jede Ableitung wird mit der Kettenregel nachgerechnet; nur eine Zeile stimmt nicht.", `\\begin{aligned}${rows.map((r, i) => (i === wi ? `f'(x)&=\\err{${fxTex(r.d)}}\\ne ${fxTex(correctD)}` : `f'(x)&=${fxTex(r.d)}\\ \\checkmark`)).join("\\\\")}\\end{aligned}`),
  ]);
  const ci = wi === 0 ? 1 : 0;
  s1.hintRetry = `Die Zeile mit ${M(`${nm}(x)=${fxTex(fams[ci].f)}`)} ist richtig. Prüfe die übrigen Zeilen weiter.`;
  // Fehlerart: richtige Beschreibung + Distraktoren (andere Fehlerarten, die diese Zeile NICHT erklären)
  const all = wrongDerivs(fams[wi].f);
  const others = [...new Set(all.filter((c) => c.kind !== wrong.kind && !sameFn(fxFnOf(c.fx), fxFnOf(wrong.fx))).map((c) => c.kind))];
  const hasFrac = fams[wi].f.some((q) => q.u === "pow" && q.n < 0);
  const fillerAll: { text: string; message: string }[] = [
    ...(hasFrac ? [] : [{ text: "Die Quotientenregel wurde falsch angewendet.", message: "Hier steht kein Bruch mit x im Nenner." }]),
    { text: "Die Produktregel wurde falsch angewendet.", message: "Es gibt keinen zweiten Faktor mit x: Hier wird nicht multipliziert." },
    { text: "Es wurde nach der falschen Variablen abgeleitet.", message: "Abgeleitet wird nach x; vergleiche die Zeile mit der richtigen Ableitung." },
  ];
  const wrongLabels: Opt[] = [...shuffle(rng, others).map((kd): Opt => ({ text: KIND_LABEL[kd], message: "Diese Fehlerart passt nicht zu der Zeile: Vergleiche mit der richtigen Ableitung.", why: "Rechne die Zeile Schritt für Schritt nach: Welcher Faktor oder welches Vorzeichen weicht ab?", tag: "falsche Fehlerart", short: "Vergleiche die Zeile mit der richtigen Rechnung.", row: 0 })), ...shuffle(rng, fillerAll).map((x): Opt => ({ text: x.text, message: x.message, why: "Diese Regel erklärt die Abweichung nicht.", tag: "falsche Regel", short: "Das passt nicht zur Zeile.", row: 0 }))];
  const info = wrongInfo(wrong.kind);
  const s2 = step("Welcher Fehler wurde gemacht?", [mathLine(`f(x)=${fxTex(fams[wi].f)},\\; f'(x)=${fxTex(wrong.fx)}`), mcq(rng, KIND_LABEL[wrong.kind], wrongLabels, 4)], `In ${M(`f(x)=${fxTex(fams[wi].f)}`)}: Welche innere Ableitung müsste in der angegebenen f′-Zeile stehen?`, info.message, [
    wl("Fehler finden", info.why, `\\begin{aligned}f'(x)&=\\err{${fxTex(wrong.fx)}}\\\\ \\text{richtig: }f'(x)&=${fxTex(correctD)}\\end{aligned}`),
  ]);
  // Schritt 3: genau die fehlerhafte Zeile, in derselben Gestalt wie in Schritt 1 (f(x) steht da, f′(x) ist das Eingabefeld)
  const leaMis = { term: fxInp(wrong.fx), message: `Das ist die Ableitung aus der fehlerhaften Zeile: Hier steckt der Fehler.`, why: info.why, tag: "Fehler übernommen", short: "Das ist die Zeile mit dem Fehler.", row: 0 };
  const s3 = step("Korrigiere die fehlerhafte Zeile: Ersetze die falsche Ableitung durch die richtige.", [slotMath(`\\begin{aligned}${nm}(x)&=${fxTex(fams[wi].f)}\\\\ ${nm}'(x)&=\\slot{0}\\end{aligned}`, [tf(fxInp(correctD), keys, [leaMis, ...tmis(fams[wi].f, 3, fams[wi].kinds)])])], `In ${M(`f(x)=${fxTex(fams[wi].f)}`)}: Welcher Teil wird zuerst berechnet, und welche Ableitung hat er?`, `f′(x) = ${mn(fxInp(correctD))}.`, [
    wl("Richtige Zeile", info.why, `\\begin{aligned}${nm}(x)&=${fxTex(fams[wi].f)}\\\\ ${nm}'(x)&=${fxTex(correctD)}\\end{aligned}`),
  ]);
  return clampRows({ context: `fs${level} ${fams[wi].key} ${wrong.kind}`, steps: [s1, s2, s3] });
}

// ===========================================================================
// verkett-parameter-ableiten [eA]

export interface PFam {
  ftex: string; vtex: string; vinp: string; dtex: string; dinp: string;
  f: (x: number, a: number) => number; dv: (x: number, a: number) => number; df: (x: number, a: number) => number;
  wrong: { inp: string; message: string; why: string; tag: string; short: string }[];
  /** Text für Rückmeldung bei falscher innerer Ableitung */
  vwrong: { inp: string; message: string; why: string; tag: string }[];
  key: string;
}
const cf = (c: number, tex = true): string => (c === 1 ? "" : c === -1 ? "-" : tex ? qTex(c) : qInp(c));
/** Zahlenfaktor vor einen Term (TeX bzw. Eingabe) mit Vorzeichen */
const mulC = (c: number, body: string): string => `${cf(c)}${body}`;
const catC = (c: number, body: string): string => `${cf(c, false)}${body}`;

export function pfamilies(level: Level, p: string, rng: Rng): PFam {
  const R = (list: number[]) => pick(rng, list);
  if (level === 1) {
    const kind = pick(rng, ["ea", "aeb", "sina", "ea2"] as const);
    if (kind === "ea") {
      const c = R([1, 1, 2, 3, 4, -1, -2]);
      return { key: "ea", ftex: `${mulC(c, `${EX}^{${p}x}`)}`, vtex: p, vinp: p, dtex: mulC(c, `${p}${EX}^{${p}x}`), dinp: catC(c, `${p}e^(${p}x)`), f: (x, a) => c * Math.exp(a * x), dv: (_x, a) => a, df: (x, a) => c * a * Math.exp(a * x),
        wrong: [{ inp: catC(c, `x e^(${p}x)`), message: `${p} steht schon im Exponenten; abgeleitet wird nach x.`, why: "x ist die Variable im Exponenten; sie fällt beim Ableiten nicht als Faktor an.", tag: "Variable als Faktor", short: "Der Faktor ist die Ableitung der Hochzahl." }, { inp: catC(c, `e^(${p}x)`), message: "Die innere Ableitung fehlt.", why: "Die Hochzahl px hat die Ableitung p.", tag: "innere Ableitung fehlt", short: "Innere Ableitung als Faktor." }],
        vwrong: [{ inp: "x", message: `Abgeleitet wird nach x: ${p} ist eine feste Zahl.`, why: `Die Ableitung von ${p}x nach x ist ${p}.`, tag: "Parameter wie Variable" }, { inp: "1", message: `Der Faktor ${p} vor x bleibt stehen.`, why: `${p} ist eine feste Zahl wie 3.`, tag: "Faktor weggelassen" }] };
    }
    if (kind === "aeb") {
      const b = R([2, 3, 4, 5, -1, -2, -3, 0.5]);
      return { key: "aeb", ftex: `${p}${EX}^{${qTex(b)}x}`, vtex: qTex(b), vinp: qInp(b), dtex: `${qTex(b)}${p}${EX}^{${qTex(b)}x}`.replace(/^1/, ""), dinp: `${qInp(b)}${p}e^(${qInp(b)}x)`, f: (x, a) => a * Math.exp(b * x), dv: () => b, df: (x, a) => a * b * Math.exp(b * x),
        wrong: [{ inp: `${p}e^(${qInp(b)}x)`, message: "Die innere Ableitung der Hochzahl fehlt.", why: "Der Faktor aus der Hochzahl kommt dazu; der Faktor vor der e-Funktion bleibt.", tag: "innere Ableitung fehlt", short: "Innere Ableitung als Faktor." }, { inp: `${qInp(b)}e^(${qInp(b)}x)`, message: `${p} ist ein Faktor wie eine Zahl und bleibt stehen.`, why: `Der Faktor ${p} vor der e-Funktion wurde weggelassen.`, tag: "Parameter weggelassen", short: `${p} bleibt als Faktor stehen.` }],
        vwrong: [{ inp: `${p}`, message: `${p} steht vor der e-Funktion, nicht im Exponenten.`, why: "Abgeleitet wird die Hochzahl.", tag: "falscher Term" }] };
    }
    if (kind === "sina") {
      const c = R([1, 2, 3, -1, 4]);
      return { key: "sina", ftex: mulC(c, `\\sin(${p}x)`), vtex: p, vinp: p, dtex: mulC(c, `${p}\\cos(${p}x)`), dinp: catC(c, `${p}cos(${p}x)`), f: (x, a) => c * Math.sin(a * x), dv: (_x, a) => a, df: (x, a) => c * a * Math.cos(a * x),
        wrong: [{ inp: catC(c, `cos(${p}x)`), message: "Die innere Ableitung fehlt.", why: `Das Argument ${p}x hat die Ableitung ${p}.`, tag: "innere Ableitung fehlt", short: "Innere Ableitung als Faktor." }, { inp: catC(-c, `${p}cos(${p}x)`), message: "Die Ableitung von sin ist +cos.", why: "Du hast das Vorzeichen geändert.", tag: "Vorzeichen", short: "(sin)′ = cos." }],
        vwrong: [{ inp: "x", message: `Abgeleitet wird nach x: ${p} ist eine feste Zahl.`, why: `Die Ableitung von ${p}x nach x ist ${p}.`, tag: "Parameter wie Variable" }] };
    }
    const c = R([2, 3, 4, -1, -2]);
    return { key: "ea2", ftex: `${EX}^{${p}x}+${qTex(c)}x`.replace("+-", "-"), vtex: p, vinp: p, dtex: `${p}${EX}^{${p}x}${c < 0 ? "" : "+"}${qTex(c)}`, dinp: `${p}e^(${p}x)${c < 0 ? "" : "+"}${qInp(c)}`, f: (x, a) => Math.exp(a * x) + c * x, dv: (_x, a) => a, df: (x, a) => a * Math.exp(a * x) + c,
      wrong: [{ inp: `e^(${p}x)${c < 0 ? "" : "+"}${qInp(c)}`, message: "Die innere Ableitung fehlt.", why: `Die Hochzahl ${p}x hat die Ableitung ${p}.`, tag: "innere Ableitung fehlt", short: "Innere Ableitung als Faktor." }, { inp: `${p}e^(${p}x)`, message: "Der zweite Summand hat auch eine Ableitung.", why: `Die Ableitung von ${qInp(c)}x ist ${qInp(c)}.`, tag: "Summand vergessen", short: "Jeden Summanden ableiten." }],
      vwrong: [{ inp: "x", message: `Abgeleitet wird nach x: ${p} ist eine feste Zahl.`, why: `Die Ableitung von ${p}x nach x ist ${p}.`, tag: "Parameter wie Variable" }] };
  }
  if (level === 2) {
    const kind = pick(rng, ["poly", "poly", "ea2", "xa", "eax2"] as const);
    if (kind === "poly") {
      const m = R([2, 3]);
      const n = R([2, 3]);
      const c = R([1, 2, -1, 3, -2]);
      const mm = (m - 1 === 1 ? "x" : `x^{${m - 1}}`), mmI = m - 1 === 1 ? "x" : `x^${m - 1}`;
      const inner = `${p}x^{${m}}${c < 0 ? "-" + (-c) : "+" + c}`, innerI = `${p}x^${m}${c < 0 ? "-" + (-c) : "+" + c}`;
      const vcoef = n * m;
      return { key: "poly", ftex: `\\left(${inner}\\right)^{${n}}`, vtex: `${m}${p}${mm}`, vinp: `${m}${p}${mmI}`, dtex: `${vcoef}${p}${mm}\\left(${inner}\\right)${n - 1 === 1 ? "" : `^{${n - 1}}`}`, dinp: `${vcoef}${p}${mmI}(${innerI})${n - 1 === 1 ? "" : "^" + (n - 1)}`, f: (x, a) => (a * x ** m + c) ** n, dv: (x, a) => m * a * x ** (m - 1), df: (x, a) => n * m * a * x ** (m - 1) * (a * x ** m + c) ** (n - 1),
        wrong: [{ inp: `${n}(${innerI})${n - 1 === 1 ? "" : "^" + (n - 1)}`, message: "Die innere Ableitung fehlt.", why: "Die innere Funktion enthält x: Ihre Ableitung steht als Faktor davor.", tag: "innere Ableitung fehlt", short: "Innere Ableitung als Faktor." }, { inp: `${n * m}${mmI}(${innerI})${n - 1 === 1 ? "" : "^" + (n - 1)}`, message: `Der Parameter ${p} bleibt als Faktor stehen.`, why: `${p} wurde bei der inneren Ableitung weggelassen.`, tag: "Parameter weggelassen", short: `${p} bleibt Faktor.` }],
        vwrong: [{ inp: `${m}${mmI}`, message: `Der Faktor ${p} gehört zur inneren Ableitung.`, why: `${p} ist eine feste Zahl wie 5.`, tag: "Parameter weggelassen" }, { inp: `${p}${mmI}`, message: "Die Hochzahl kommt als Faktor nach vorn.", why: "Bei x^m wird m zum Faktor.", tag: "Potenzregel unvollständig" }] };
    }
    if (kind === "ea2") {
      return { key: "ea2sq", ftex: `${EX}^{${p}^{2}x}`, vtex: `${p}^{2}`, vinp: `${p}²`, dtex: `${p}^{2}${EX}^{${p}^{2}x}`, dinp: `${p}²e^(${p}²x)`, f: (x, a) => Math.exp(a * a * x), dv: (_x, a) => a * a, df: (x, a) => a * a * Math.exp(a * a * x),
        wrong: [{ inp: `2${p}e^(${p}²x)`, message: `${p}² ist eine feste Zahl wie 4 – hier wird nicht nach ${p} abgeleitet.`, why: `Abgeleitet wird nach x; ${p}² ist der Faktor vor x.`, tag: "nach dem Parameter abgeleitet", short: `${p}² ist der Faktor.` }, { inp: `e^(${p}²x)`, message: "Die innere Ableitung fehlt.", why: `Die Hochzahl ${p}²x hat die Ableitung ${p}².`, tag: "innere Ableitung fehlt", short: "Innere Ableitung als Faktor." }],
        vwrong: [{ inp: `2${p}`, message: `${p}² ist ein fester Faktor wie 4: Abgeleitet wird nach x.`, why: `Die Ableitung von ${p}²x nach x ist ${p}².`, tag: "nach dem Parameter abgeleitet" }] };
    }
    if (kind === "xa") {
      const n = R([2, 3, 4]);
      return { key: "xa", ftex: `\\left(x^{2}+${p}\\right)^{${n}}`, vtex: "2x", vinp: "2x", dtex: `${2 * n}x\\left(x^{2}+${p}\\right)${n - 1 === 1 ? "" : `^{${n - 1}}`}`, dinp: `${2 * n}x(x²+${p})${n - 1 === 1 ? "" : "^" + (n - 1)}`, f: (x, a) => (x * x + a) ** n, dv: (x) => 2 * x, df: (x, a) => 2 * n * x * (x * x + a) ** (n - 1),
        wrong: [{ inp: `${n}(x²+${p})${n - 1 === 1 ? "" : "^" + (n - 1)}`, message: "Die innere Ableitung 2x fehlt.", why: `Die innere Funktion x² + ${p} hat die Ableitung 2x.`, tag: "innere Ableitung fehlt", short: "Innere Ableitung 2x." }, { inp: `${2 * n}x(x²+1)${n - 1 === 1 ? "" : "^" + (n - 1)}`, message: `${p} ist ein fester Summand und bleibt in der Klammer stehen.`, why: `${p} fällt nicht weg: Es steht in der Klammer.`, tag: "Parameter verändert", short: `${p} bleibt in der Klammer.` }],
        vwrong: [{ inp: `2x+${p}`, message: `Der Summand ${p} fällt beim Ableiten weg.`, why: `${p} ist eine feste Zahl; ihre Ableitung ist 0.`, tag: "Summand bleibt" }, { inp: "2", message: "Die Ableitung von x² ist 2x.", why: "Die Hochzahl bleibt als Faktor und x bleibt stehen.", tag: "Potenzregel unvollständig" }] };
    }
    const c = R([1, 2, -1, 3]);
    return { key: "eax2", ftex: `${mulC(c, `${EX}^{${p}x^{2}}`)}`, vtex: `2${p}x`, vinp: `2${p}x`, dtex: mulC(2 * c, `${p}x${EX}^{${p}x^{2}}`), dinp: catC(2 * c, `${p}xe^(${p}x²)`), f: (x, a) => c * Math.exp(a * x * x), dv: (x, a) => 2 * a * x, df: (x, a) => 2 * c * a * x * Math.exp(a * x * x),
      wrong: [{ inp: catC(2 * c, `xe^(${p}x²)`), message: `Der Parameter ${p} gehört zur inneren Ableitung.`, why: `Die Hochzahl ${p}x² hat die Ableitung 2${p}x.`, tag: "Parameter weggelassen", short: `${p} bleibt Faktor.` }, { inp: catC(c, `${p}x²e^(${p}x²)`), message: "Bei der Hochzahl wird x² nach der Potenzregel abgeleitet.", why: "Du hast die Hochzahl nicht abgeleitet, sondern mit x² multipliziert.", tag: "Potenzregel falsch", short: "(x²)′ = 2x." }],
      vwrong: [{ inp: `2${p}`, message: "Von x² bleibt beim Ableiten 2x.", why: "Das x fällt nicht weg.", tag: "x vergessen" }, { inp: `2x`, message: `Der Faktor ${p} vor x² bleibt stehen.`, why: `${p} ist eine feste Zahl.`, tag: "Parameter weggelassen" }] };
  }
  const kind = pick(rng, ["aeax", "eax_a", "e2xa", "asinax", "eb", "cosb", "eneg"] as const);
  if (kind === "aeax") {
    const b = R([1, 2, 3, -1]);
    return { key: "aeax", ftex: `${p}${EX}^{${p}x${b === 1 ? "-1" : b === -1 ? "+1" : `-${b}`}}`, vtex: p, vinp: p, dtex: `${p}^{2}${EX}^{${p}x${b === 1 ? "-1" : b === -1 ? "+1" : `-${b}`}}`, dinp: `${p}²e^(${p}x${b === 1 ? "-1" : b === -1 ? "+1" : `-${b}`})`, f: (x, a) => a * Math.exp(a * x - b), dv: (_x, a) => a, df: (x, a) => a * a * Math.exp(a * x - b),
      wrong: [{ inp: `${p}e^(${p}x${b === 1 ? "-1" : b === -1 ? "+1" : `-${b}`})`, message: `Der Faktor ${p} vor der e-Funktion bleibt – und die innere Ableitung ${p} kommt dazu.`, why: `Du hast nur einen der beiden Faktoren ${p}.`, tag: "Faktor fehlt", short: `Zweimal ${p}: ${p}².` }, { inp: `e^(${p}x${b === 1 ? "-1" : b === -1 ? "+1" : `-${b}`})`, message: `${p} steht als Faktor vor der e-Funktion und kommt noch einmal als innere Ableitung dazu.`, why: "Beide Faktoren fehlen.", tag: "Faktoren fehlen", short: `${p} · ${p}.` }],
      vwrong: [{ inp: `${p}x`, message: `Abgeleitet wird nach x: ${p} ist eine feste Zahl.`, why: `Die Ableitung von ${p}x ${b < 0 ? "+" : "−"} ${Math.abs(b)} nach x ist ${p}.`, tag: "Parameter wie Variable" }] };
  }
  if (kind === "eax_a") {
    return { key: "eaxa", ftex: `\\frac{${EX}^{${p}x-1}}{${p}}`, vtex: p, vinp: p, dtex: `${EX}^{${p}x-1}`, dinp: `e^(${p}x-1)`, f: (x, a) => Math.exp(a * x - 1) / a, dv: (_x, a) => a, df: (x, a) => Math.exp(a * x - 1),
      wrong: [{ inp: `-e^(${p}x-1)/${p}²`, message: `1/${p} ist ein fester Faktor wie ½ und wird nicht abgeleitet.`, why: `Abgeleitet wird nach x, nicht nach ${p}.`, tag: "Parameter abgeleitet", short: `${p} ist eine feste Zahl.` }, { inp: `e^(${p}x-1)/${p}`, message: "Die innere Ableitung fehlt.", why: `Die Hochzahl ${p}x − 1 hat die Ableitung ${p}.`, tag: "innere Ableitung fehlt", short: "Innere Ableitung als Faktor." }],
      vwrong: [{ inp: `1/${p}`, message: `Die innere Funktion ${p}x − 1 steht im Exponenten, nicht der Nenner.`, why: `Abgeleitet wird die Hochzahl: ${p}.`, tag: "Nenner statt Hochzahl" }] };
  }
  if (kind === "e2xa") {
    const b = R([2, 3, 4, -2, -1]);
    return { key: "e2xa", ftex: `${EX}^{${qTex(b)}x+${p}}`.replace("+-", "-"), vtex: qTex(b), vinp: qInp(b), dtex: `${qTex(b)}${EX}^{${qTex(b)}x+${p}}`, dinp: `${qInp(b)}e^(${qInp(b)}x+${p})`, f: (x, a) => Math.exp(b * x + a), dv: () => b, df: (x, a) => b * Math.exp(b * x + a),
      wrong: [{ inp: `(${qInp(b)}+1)e^(${qInp(b)}x+${p})`, message: `${p} steht als Summand in der Hochzahl und fällt beim Ableiten weg.`, why: `Die Ableitung von ${qInp(b)}x + ${p} nach x ist ${qInp(b)}.`, tag: "Summand abgeleitet", short: "Konstante fällt weg." }, { inp: `e^(${qInp(b)}x+${p})`, message: "Die innere Ableitung fehlt.", why: `Die Hochzahl ${qInp(b)}x + ${p} hat die Ableitung ${qInp(b)}.`, tag: "innere Ableitung fehlt", short: "Innere Ableitung als Faktor." }],
      vwrong: [{ inp: `${qInp(b)}+${p}`, message: `${p} ist eine feste Zahl; sie fällt beim Ableiten weg.`, why: `Die Ableitung von ${qInp(b)}x + ${p} nach x ist ${qInp(b)}.`, tag: "Konstante bleibt" }] };
  }
  if (kind === "asinax") {
    const c = R([1, 2, 3, -1]);
    return { key: "asinax", ftex: mulC(c, `${p}\\sin(${p}x)`), vtex: p, vinp: p, dtex: mulC(c, `${p}^{2}\\cos(${p}x)`), dinp: catC(c, `${p}²cos(${p}x)`), f: (x, a) => c * a * Math.sin(a * x), dv: (_x, a) => a, df: (x, a) => c * a * a * Math.cos(a * x),
      wrong: [{ inp: catC(c, `${p}cos(${p}x)`), message: `Der Faktor ${p} vor sin bleibt stehen, dazu kommt die innere Ableitung ${p}.`, why: "Du hast nur einen der beiden Faktoren.", tag: "Faktor fehlt", short: `${p} · ${p}.` }, { inp: catC(-c, `${p}²cos(${p}x)`), message: "Die Ableitung von sin ist +cos.", why: "Du hast das Vorzeichen geändert.", tag: "Vorzeichen", short: "(sin)′ = cos." }],
      vwrong: [{ inp: `x`, message: `Abgeleitet wird nach x: ${p} ist eine feste Zahl.`, why: `Die Ableitung von ${p}x nach x ist ${p}.`, tag: "Parameter wie Variable" }] };
  }
  if (kind === "cosb") {
    const c = R([1, 2, 3, -1]);
    const b = R([1, 2, 3, -1]);
    const bt = b < 0 ? `${b}` : `+${b}`;
    return { key: "cosb", ftex: mulC(c, `\\cos(${p}x${bt})`), vtex: p, vinp: p, dtex: mulC(-c, `${p}\\sin(${p}x${bt})`), dinp: catC(-c, `${p}sin(${p}x${bt})`), f: (x, a) => c * Math.cos(a * x + b), dv: (_x, a) => a, df: (x, a) => -c * a * Math.sin(a * x + b),
      wrong: [{ inp: catC(c, `${p}sin(${p}x${bt})`), message: "Die Ableitung von cos ist −sin.", why: "Du hast das Minuszeichen vergessen.", tag: "Vorzeichen", short: "(cos)′ = −sin." }, { inp: catC(-c, `sin(${p}x${bt})`), message: "Die innere Ableitung fehlt.", why: `Das Argument ${p}x ${b < 0 ? "−" : "+"} ${Math.abs(b)} hat die Ableitung ${p}.`, tag: "innere Ableitung fehlt", short: "Innere Ableitung als Faktor." }],
      vwrong: [{ inp: `${p}+${b}`, message: "Die Konstante fällt beim Ableiten weg.", why: `Die Ableitung von ${p}x ${b < 0 ? "−" : "+"} ${Math.abs(b)} nach x ist ${p}.`, tag: "Konstante bleibt" }] };
  }
  if (kind === "eneg") {
    const b = R([1, 2, 3, 4]);
    const c = R([1, 2, 3, -1]);
    return { key: "eneg", ftex: mulC(c, `${EX}^{-${p}x+${b}}`), vtex: `-${p}`, vinp: `-${p}`, dtex: mulC(-c, `${p}${EX}^{-${p}x+${b}}`), dinp: catC(-c, `${p}e^(-${p}x+${b})`), f: (x, a) => c * Math.exp(-a * x + b), dv: (_x, a) => -a, df: (x, a) => -c * a * Math.exp(-a * x + b),
      wrong: [{ inp: catC(c, `${p}e^(-${p}x+${b})`), message: `Prüfe das Vorzeichen: Die innere Ableitung ist −${p}.`, why: "Vor dem Parameter in der Hochzahl steht ein Minus.", tag: "Vorzeichen", short: `Innere Ableitung −${p}.` }, { inp: catC(c, `e^(-${p}x+${b})`), message: "Die innere Ableitung fehlt.", why: `Die Hochzahl −${p}x + ${b} hat die Ableitung −${p}.`, tag: "innere Ableitung fehlt", short: "Innere Ableitung als Faktor." }],
      vwrong: [{ inp: `${p}`, message: "Prüfe das Vorzeichen.", why: `Vor ${p} steht ein Minus.`, tag: "Vorzeichen" }, { inp: `-${p}+${b}`, message: "Die Konstante fällt beim Ableiten weg.", why: `Die Ableitung von −${p}x + ${b} nach x ist −${p}.`, tag: "Konstante bleibt" }] };
  }
  return { key: "eb", ftex: `${EX}^{(${p}-1)x}`, vtex: `${p}-1`, vinp: `${p}-1`, dtex: `\\left(${p}-1\\right)${EX}^{(${p}-1)x}`, dinp: `(${p}-1)e^((${p}-1)x)`, f: (x, a) => Math.exp((a - 1) * x), dv: (_x, a) => a - 1, df: (x, a) => (a - 1) * Math.exp((a - 1) * x),
    wrong: [{ inp: `e^((${p}-1)x)`, message: "Die innere Ableitung fehlt.", why: `Die Hochzahl (${p} − 1)x hat die Ableitung ${p} − 1.`, tag: "innere Ableitung fehlt", short: "Innere Ableitung als Faktor." }, { inp: `${p}e^((${p}-1)x)`, message: `Der Faktor vor x ist ${p} − 1, nicht ${p}.`, why: "Du hast die −1 weggelassen.", tag: "Klammer verkürzt", short: "(a − 1) bleibt zusammen." }],
    vwrong: [{ inp: `${p}`, message: `Der Faktor vor x ist ${p} − 1, nicht nur ${p}.`, why: "Die −1 gehört zum Faktor.", tag: "Klammer verkürzt" }] };
}

function parameter(level: Level, rng: Rng): Draft {
  const p = pick(rng, ["a", "k", "c"]);
  const fam = retry(() => pfamilies(level, p, rng));
  const keys = { ...KEY_E, ...KEY_P, trig: true, vars: ["x", p] };
  const nm = "f";
  const vm = fam.vwrong.map((w) => ({ term: w.inp, message: w.message, why: w.why, tag: w.tag, short: `Abgeleitet wird nach x.`, row: 0 }));
  const dm = fam.wrong.map((w) => ({ term: w.inp, message: w.message, why: w.why, tag: w.tag, short: w.short, row: 0 }));
  const s1 = step("Bestimme die Ableitung der inneren Funktion (nach x).", [mathLine(`f(x)=${fam.ftex}`), slotMath("v'(x)=\\slot{0}", [tf(fam.vinp, keys, vm)])], level === 3 ? `Behandle ${p} wie die Zahl 3: Welche innere Ableitung von ${M(fam.ftex)} entsteht nach x?` : `In ${M(fam.ftex)} wird nach x abgeleitet: ${p} zählt wie 3 oder 5. Welche Ableitung hat der innere Term?`, `v′(x) = ${mn(fam.vinp)}.`, [wl("Innere Ableitung", `${p} wird behandelt wie eine Zahl: Es wird nach x abgeleitet.`, `v'(x)=${fam.vtex}`)]);
  const s2 = step("Bilde die Ableitung nach x.", [mathLine(`f(x)=${fam.ftex}`), slotMath("f'(x)=\\slot{0}", [tf(fam.dinp, keys, dm)])], `In ${M(fam.ftex)}: äußere Ableitung mal innere Ableitung; ${p} bleibt wie eine Zahl stehen. Welcher Faktor kommt dazu?`, `f′(x) = ${mn(fam.dinp)}.`, [
    wl("Kettenregel", "Nach x ableiten; der Parameter verhält sich wie eine Zahl.", `\\begin{aligned}f(x)&=${fam.ftex}\\\\f'(x)&=${fam.dtex}\\end{aligned}`),
  ]);
  s2.hintRetry = `Die innere Ableitung ist ${mn(fam.vinp)}. Sie kommt als Faktor zur äußeren Ableitung dazu.`;
  void nm; void coin; void qInp; void t; void text; void tCos; void tSin; void tPolyOf; void dFx; void rq; void randInt;
  return clampRows({ context: `par${level} ${fam.key} ${p}`, steps: [s1, s2] });
}

export const k12VerkettB: BlockDef[] = [
  { id: "verkett-fehlersuche", levels: ALL, generate: fehlersuche },
  { id: "verkett-parameter-ableiten", levels: ALL, generate: parameter },
];

void (null as unknown as Content);
