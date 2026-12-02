// Jahrgang 12/13 · Kapitel 2.2 Verkettung mit linearen Funktionen (Agent A).
// Blöcke: verkett-erkennen, verkett-ek-ableiten, verkett-potenz-ableiten, verkett-sin-cos-ableiten, verkett-tangente.
// (verkett-fehlersuche und verkett-parameter-ableiten: util-k12-k2a-b2b.ts)
// Gemeinsame Regel: In gemeinsamen Blöcken (gA und eA) gibt es nur lineare innere Funktionen kx + r.

import type { BlockDef, Content, Level, Rng } from "../types";
import {
  absInp, coin, dFx, innerInp, qText, eConst, exNum, exSum, fx, fxInp, fxTex, fxVal, innerTex, M, mcq, mk, mn, num, pick, qInp, qTex, randInt, retry, rq, sample, shuffle, step, t, tCos, text, tExp, tOf,
  tPolyOf, tSin, wl, type Draft, type Exact, type Fx, type Opt,
} from "./util-k12-k2";
import { clampRows, dSlot, ddSlot, fLine, fname, KEY_E, KEY_P, KEY_T, mathLine, slotMath, tf, tmis, workedDeriv, dText } from "./util-k12-k2a";

const ALL: Level[] = [1, 2, 3];
const EX = "\\mathrm{e}";
const TWO_PI = Math.PI;

// ===========================================================================
// verkett-erkennen

interface Chain1 { outer: "exp" | "pow" | "sin" | "cos"; n?: number; k: number; r: number; pi?: number }
const chainFx = (c: Chain1): Fx =>
  c.outer === "exp" ? fx(tExp(1, c.k, c.r))
    : c.outer === "pow" ? fx(tOf("pow", 1, [c.r, c.k], { n: c.n! }))
      : fx(tOf(c.outer, 1, [c.r, c.k], { pi: c.pi ?? 0 }));
/** f(x) mit markierter innerer Funktion (\overbrace) */
function chainBraceTex(c: Chain1): string {
  const inner = innerTex([c.r, c.k], c.pi ?? 0);
  const br = `\\overbrace{${inner}}^{v(x)}`;
  if (c.outer === "exp") return `${EX}^{${br}}`;
  if (c.outer === "sin" || c.outer === "cos") return `\\${c.outer}\\left(${br}\\right)`;
  const n = c.n!;
  if (n > 0) return `\\left(${br}\\right)^{${n}}`;
  return n === -1 ? `\\frac{1}{${br}}` : `\\frac{1}{\\left(${br}\\right)^{${-n}}}`;
}
const placeWord = (c: Chain1) => (c.outer === "exp" ? "im Exponenten" : c.outer === "pow" ? "in der Klammer" : "im Argument");

function erkennenChain(level: Level, rng: Rng): Chain1 {
  if (level === 1) {
    const kind = pick(rng, ["exp", "pow", "sin"] as const);
    if (kind === "exp") return { outer: "exp", k: pick(rng, [2, 3, 4, 5, 0.5, 6, 0.25]), r: 0 };
    if (kind === "pow") return { outer: "pow", n: pick(rng, [2, 3, 4, 5]), k: 1, r: pick(rng, [1, 2, 3, 4, 5, 6, -1, -2, -3, -4, -5, -6]) };
    return { outer: "sin", k: pick(rng, [2, 3, 4, 0.5, 5, 6, 0.25]), r: 0 };
  }
  if (level === 2) {
    const kind = pick(rng, ["exp", "pow", "powneg", "cos"] as const);
    if (kind === "exp") return { outer: "exp", k: pick(rng, [-1, -2, -3, 2, 3, 0.5]), r: pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5]) };
    if (kind === "pow") return { outer: "pow", n: pick(rng, [2, 3, 4]), k: pick(rng, [2, 3, -1, -2, 4]), r: pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]) };
    if (kind === "powneg") return { outer: "pow", n: -1, k: pick(rng, [2, 3, -1, 4, 5]), r: pick(rng, [-3, -2, -1, 1, 2, 3]) };
    return { outer: "cos", k: pick(rng, [2, 3, -1, 4]), r: pick(rng, [1, 2, -1, -2, 3]) };
  }
  const kind = pick(rng, ["sinpi", "cospi", "powneg", "exp", "pow"] as const);
  if (kind === "sinpi") return { outer: "sin", k: pick(rng, [0.5, 2, 3, 0.25, -2]), r: 0, pi: pick(rng, [1, -1, 0.5, -0.5]) };
  if (kind === "cospi") return { outer: "cos", k: pick(rng, [0.5, 2, 3, -1, -3]), r: 0, pi: pick(rng, [1, -1, 0.5, -0.5]) };
  if (kind === "powneg") return { outer: "pow", n: pick(rng, [-2, -3]), k: pick(rng, [-2, -3, -1, 2]), r: pick(rng, [5, 6, 7, 4, -3, -5]) };
  if (kind === "exp") return { outer: "exp", k: pick(rng, [0.25, 0.5, -0.5, -0.25, 1.5]), r: pick(rng, [-3, -2, 2, 3]) };
  return { outer: "pow", n: pick(rng, [3, 4, 5]), k: pick(rng, [-2, -3, 0.5, 4]), r: pick(rng, [-6, -4, 3, 5, 7]) };
}

function erkennen(level: Level, rng: Rng): Draft {
  const c = retry(() => { const x = erkennenChain(level, rng); return x.k === 1 && x.r === 0 ? null : x; });
  const f = chainFx(c);
  const vTex = innerTex([c.r, c.k], c.pi ?? 0);
  const place = placeWord(c);
  const ownTex = fxTex(f);
  const kx = innerTex([0, c.k]);
  const opts: Opt[] = [
    { text: M(`x${""}`).replace("x", "x"), message: `Die innere Funktion ist der ganze Term ${place}, nicht nur x.`, why: "Innen steht nicht allein x, sondern ein Term mit x.", tag: "nur x", short: "Der ganze Term gehört dazu.", row: 0 },
  ];
  const wrongs: Opt[] = [
    { text: M(ownTex), message: `${placeWord(c) === "im Exponenten" ? "Die ganze Funktion steht nicht innen." : "Das ist die ganze Funktion, nicht die innere."} Gesucht ist der Teil ${place}.`, why: "Du hast die gesamte Funktion genannt. Die innere Funktion ist nur das, was der äußeren Funktion „gegeben“ wird.", tag: "ganze Funktion", short: `Innen steht nur der Term ${place}.`, row: 0 },
    opts[0],
    ...(c.r !== 0 && c.k !== 1 ? [{ text: M(kx), message: "Auch die Zahl ohne x gehört zur inneren Funktion.", why: `${place === "in der Klammer" ? "In der Klammer" : place[0].toUpperCase() + place.slice(1)} steht auch die Zahl ${qInp(c.r + (c.pi ?? 0) * 0)}.`.replace("0", ""), tag: "Konstante vergessen", short: "kx + r gehört ganz zur inneren Funktion.", row: 0 }] : []),
    ...(c.r !== 0 && c.k === 1 ? [{ text: M(qTex(c.r)), message: "Das ist nur ein Teil der inneren Funktion.", why: "Die innere Funktion enthält auch x.", tag: "nur r", short: "x + r gehört ganz dazu.", row: 0 }] : []),
    ...(c.r === 0 && !(c.pi) ? [{ text: M(qTex(c.k)), message: "Das ist nur der Faktor vor x.", why: "Die innere Funktion enthält auch x.", tag: "nur k", short: "kx gehört ganz dazu.", row: 0 }] : []),
    ...(c.pi ? [{ text: M(innerTex([0, c.k])), message: "Auch die Zahl mit π gehört zur inneren Funktion.", why: "Das Argument besteht aus beiden Teilen.", tag: "Konstante vergessen", short: "Das ganze Argument ist die innere Funktion.", row: 0 }] : []),
  ];
  const outerName = c.outer === "exp" ? "eᶻ" : c.outer === "pow" ? "zⁿ" : c.outer;
  const s1 = step("Wie lautet die innere Funktion v(x)?", [fLine(f, "f"), mcq(rng, M(vTex), wrongs, 4)], `${M(ownTex)}: Welcher Teil ${place} ist die innere Funktion v(x)?`, `v(x) = ${mn(innerInp([c.r, c.k], c.pi ?? 0))}.`, [
    wl("Innere Funktion", `Die innere Funktion ist der Teil ${place}; die äußere Funktion (${outerName}) wird darauf angewendet.`, `f(x)=${chainBraceTex(c)}`),
  ]);
  const kPi = !!c.pi;
  const rAns = c.pi ? c.pi : c.r;
  const kGap = kPi ? tf(qInp(c.k), { ...KEY_T }, c.k !== 1 ? [{ term: qInp(-c.k), message: "Prüfe das Vorzeichen von k.", why: "k ist die Zahl, die vor x steht – mit ihrem Vorzeichen.", tag: "Vorzeichen", short: "k mit Vorzeichen.", row: 0 }] : []) : num(c.k, { signed: true, decimal: true, width: 4, mistakes: [mk(-c.k, "Prüfe das Vorzeichen von k.", "k ist die Zahl, die vor x steht – mit ihrem Vorzeichen.", "erk.k-vorzeichen", { tag: "Vorzeichen", row: 0 }), ...(c.r !== 0 && c.r !== c.k ? [mk(c.r, "Das ist die Zahl ohne x (r). Gesucht ist die Zahl vor x.", "k und r sind vertauscht.", "erk.k-r-vertauscht", { tag: "k und r vertauscht", row: 0 })] : [])] });
  const rGap = kPi ? tf(c.pi === 1 ? "π" : c.pi === -1 ? "-π" : `${qInp(c.pi!)}π`.replace("0,5π", "π/2").replace("-0,5π", "-π/2"), { ...KEY_T }, [{ term: c.pi === 1 ? "-π" : c.pi === -1 ? "π" : c.pi! > 0 ? "-π/2" : "π/2", message: "Prüfe das Vorzeichen von r.", why: "r ist die Zahl, die zu kx addiert wird – mit ihrem Vorzeichen: x − 3 heißt r = −3.", tag: "Vorzeichen", short: "r mit Vorzeichen.", row: 0 }]) : num(c.r, { signed: true, decimal: true, width: 4, mistakes: c.r !== 0 ? [mk(-c.r, "Prüfe das Vorzeichen von r.", "r ist die Zahl, die zu kx addiert wird – mit ihrem Vorzeichen: x − 3 heißt r = −3.", "erk.r-vorzeichen", { tag: "Vorzeichen", row: 0 }), ...(c.k !== c.r ? [mk(c.k, "Das ist die Zahl vor x (k). Gesucht ist die Zahl ohne x.", "k und r sind vertauscht.", "erk.k-r-vertauscht2", { tag: "k und r vertauscht", row: 0 })] : [])] : [mk(c.k, "Hier steht keine Zahl ohne x: r ist 0.", "k und r sind vertauscht.", "erk.r-gleich-k", { tag: "k statt r", row: 0 })] });
  void rAns;
  const s2 = step("Schreibe die innere Funktion in der Form v(x) = k · x + r.", [slotMath("v(x)=\\slot{0}\\cdot x+\\slot{1}", [kGap, rGap])], `In ${M(innerTex([c.r, c.k], c.pi ?? 0))}: Welcher Teil ist k, welcher r? Das Vorzeichen zählt mit.`, `k = ${t(c.k)}, r = ${kPi ? "π-Vielfaches" : t(c.r)}.`, [
    wl("Zuordnen", "v(x) wird in die Form k · x + r gebracht: k steht vor x, r ist die Zahl ohne x.", `v(x)=${innerTex([c.r, c.k], c.pi ?? 0)}=${qTex(c.k)}\\cdot x${c.pi ? `${c.pi > 0 ? "+" : "-"}${Math.abs(c.pi) === 1 ? "" : "\\frac{1}{2}"}\\pi` : c.r === 0 ? "" : (c.r > 0 ? "+" : "") + qTex(c.r)}`),
  ]);
  void TWO_PI;
  return clampRows({ context: `erk${level} ${c.outer}`, steps: [s1, s2] });
}

// ===========================================================================
// verkett-ek-ableiten

const NICE_C = [1, 2, 3, 4, 0.5, 1 / 3, -1, -2];
function ekFn(level: Level, rng: Rng): { c: number; k: number; r: number; extra?: Fx } {
  return retry(() => {
    const c = pick(rng, NICE_C);
    const k = pick(rng, level === 1 ? [1, 2, 3, 0.5, 0.25, 5, -1, -2, -3, 4] : [0.5, 2, 3, -1, -2, -3, 0.25, 4, 5]);
    const r = level === 1 ? 0 : pick(rng, [-3, -2, -1, 1, 2, 3]);
    if (level === 1 && c === 1 && k === 1) return null;
    if (level === 1 && Math.abs(c * k) > 20) return null;
    return { c, k, r };
  });
}

/** Verständnisfrage zur e-Funktion in der Kette */
function ekRuleStep(rng: Rng, f: Fx, nm: string): ReturnType<typeof step> {
  const right = "e hoch (…) ist seine eigene Ableitung; die Ableitung der Hochzahl kommt als Faktor dazu.";
  const wrongs: Opt[] = [
    { text: "e^(kx + r) wird nach der Potenzregel zu (kx + r)·e^(kx + r − 1).", message: "Die Potenzregel gilt nur, wenn die Variable in der Basis steht.", why: "Hier steht die Variable im Exponenten: e^(…) bleibt beim Ableiten stehen.", tag: "Potenzregel auf e^(…)", short: "e^(…) bleibt stehen." },
    { text: "Die Ableitung von e^(kx + r) ist 1.", message: "e^(…) ist nicht konstant.", why: "Nur die Ableitung einer Konstanten ist 0; e^(…) hängt von x ab.", tag: "e^(…) wie Konstante", short: "e^(…) ist nicht konstant." },
    { text: "e^(kx + r) wird zu ln(kx + r).", message: "ln ist die Umkehrfunktion, nicht die Ableitung von e^(…).", why: "Die Ableitung von e^v ist e^v · v′.", tag: "ln statt e-Regel", short: "(e^v)′ = e^v · v′." },
  ];
  return step("Warum bleibt e^(kx + r) in der Ableitung stehen?", [fLine(f, nm), mcq(rng, right, wrongs, 4)],
    `Vergleiche in ${M(`${nm}(x)=${fxTex(f)}`)} f und f′: Was bleibt vom e-Term, was kommt als Faktor dazu?`,
    "e hoch (…) ist seine eigene Ableitung; dazu kommt die innere Ableitung als Faktor.",
    [wl("e-Regel", "Für die e-Funktion mit innerer Funktion: (e^v)′ = e^v · v′.", `\\left(e^{v(x)}\\right)'=e^{v(x)}\\cdot v'(x)`)]);
}

function ekL12(level: Level, rng: Rng): Draft {
  const nm = fname(rng);
  const { c, k, r } = ekFn(level, rng);
  const sums = [tPolyOf(1, [0, 1]), tPolyOf(1, [0, 0, 1]), tPolyOf(1, [5]), tPolyOf(-3, [0, 1])];
  const extra = level === 2 && coin(rng, 0.5) ? pick(rng, sums) : null;
  const f = fx(tExp(c, k, r), ...(extra ? [extra] : []));
  const d = dFx(f);
  const kMis = [mk(-k, "Prüfe das Vorzeichen der inneren Ableitung.", "Die innere Ableitung ist k, die Zahl vor x – mit Vorzeichen.", "ek.k-vorzeichen", { tag: "Vorzeichen", row: 0 }), ...(k !== 1 ? [mk(1, "Die Ableitung von kx ist k, nicht 1.", "Du hast die Zahl vor x weggelassen.", "ek.k-eins", { tag: "k vergessen", row: 0 })] : []), ...(r !== 0 ? [mk(r, "Die Konstante r fällt beim Ableiten weg; abgeleitet wird der Term mit x.", "Du hast die Zahl ohne x genommen.", "ek.r-statt-k", { tag: "r statt k", row: 0 })] : [])];
  const s1 = step("Wie lautet die Ableitung der inneren Funktion, also der Hochzahl?", [fLine(f, nm), slotMath(`\\left(${innerTex([r, k])}\\right)'=\\slot{0}`, [num(k, { signed: true, decimal: true, width: 4, mistakes: kMis })])], `In ${M(`${nm}(x)=${fxTex(f)}`)} ist die Hochzahl ${M(innerTex([r, k]))}: Welche Ableitung hat sie?`, `Innere Ableitung: ${t(k)}.`, [wl("Innere Ableitung", "Die Konstante r fällt weg, vom Term kx bleibt k.", `\\left(${innerTex([r, k])}\\right)'=${qTex(k)}`)]);
  const s2 = step("Bilde die Ableitung.", [fLine(f, nm), dSlot(tf(fxInp(d), KEY_E, tmis(f, 4, undefined, {})), nm)], `In ${M(`${nm}(x)=${fxTex(f)}`)} bleibt der e-Teil stehen: Welcher Faktor aus der Hochzahl kommt davor?`, dText(f, nm), workedDeriv(f, nm));
  s2.hintRetry = `Der e-Teil ${M(fxTex(fx(tExp(c, k, r))))} bleibt stehen. Die innere Ableitung ${t(k)} kommt als Faktor davor.`;
  return clampRows({ context: `ek${level}`, steps: [s1, s2, ekRuleStep(rng, f, nm)] });
}

function ekL3(rng: Rng): Draft {
  const nm = fname(rng);
  if (coin(rng)) {
    const c = pick(rng, [1 / 3, 0.5, 2, 3, -1, -2, 4]);
    const k = pick(rng, [-3, -2, -1, 2, 3, 0.5, -0.5]);
    const r = pick(rng, [-3, -2, -1, 1, 2]);
    const d0 = pick(rng, [-4, -2, 2, 3, 5]);
    const f = fx(tExp(c, k, r), tPolyOf(1, [0, d0]));
    const d = dFx(f), dd = dFx(f, 2);
    const sgn = c > 0 ? 0 : 1;
    const O = [`${nm}″(x) > 0 für alle x`, `${nm}″(x) < 0 für alle x`, `${nm}″ wechselt das Vorzeichen`];
    const s1 = step("Bilde die erste Ableitung.", [fLine(f, nm), dSlot(tf(fxInp(d), KEY_E, tmis(f, 4)), nm)], `In ${M(`${nm}(x)=${fxTex(f)}`)}: Leite beide Summanden ab; welcher Faktor kommt beim e-Teil dazu?`, dText(f, nm), workedDeriv(f, nm));
    s1.hintRetry = `Der e-Teil wird zu ${M(fxTex(dFx(fx(tExp(c, k, r)))))}. Leite danach den Summanden mit x ab.`;
    const s2 = step("Bilde die zweite Ableitung.", [fLine(f, nm), ddSlot(tf(fxInp(dd), KEY_E, tmis(d, 4)), nm)], `In ${M(`${nm}′(x)=${fxTex(d)}`)} fällt der Summand ohne eˣ weg: Welche Ableitung bleibt?`, `${nm}″(x) = ${mn(fxInp(dd))}.`, [wl("Zweite Ableitung", `${nm}″ ist die Ableitung von ${nm}′.`, `\\begin{aligned}${nm}'(x)&=${fxTex(d)}\\\\${nm}''(x)&=${fxTex(dd)}\\end{aligned}`)]);
    const s3 = step(`Wie verhält sich das Vorzeichen von ${nm}″?`, [mathLine(`${nm}''(x)=${fxTex(dd)}`), mcq(rng, O[sgn], O.filter((_, i) => i !== sgn), 3)], `In ${M(`${nm}″(x)=${fxTex(dd)}`)}: e-Terme sind positiv. Was bestimmt das Vorzeichen?`, `${O[sgn]}.`, [wl("Vorzeichen", `e-Terme sind positiv; das Vorzeichen bestimmt der Faktor ${qText(c * k * k, "frac")} vor der e-Funktion: ${c > 0 ? "positiv" : "negativ"}.`)]);
    return clampRows({ context: `ek3A ${sgn}`, steps: [s1, s2, s3] });
  }
  // B: n-te Ableitung von c·e^(kx)
  const k = pick(rng, [-3, -2, -1, 2, 3]);
  const c = pick(rng, [1, 2, 3, -1, -2, 4]);
  const n = pick(rng, [3, 4, 5]);
  const f = fx(tExp(c, k, 0));
  const kx = k === 1 ? "x" : k === -1 ? "-x" : `${qTex(k)}x`;
  const fac = (m: number) => rq(c * k ** m);
  const mkF = (m: number) => [mk(rq(c * m * k), `Bei jedem Ableiten kommt der Faktor k dazu – ${m}-mal, also k^${m}.`.replace("^2", "²").replace("^3", "³").replace("^4", "⁴").replace("^5", "⁵"), "Du hast den Faktor k nur mit der Zahl n multipliziert statt ihn zu potenzieren.", "ek.k-mal-n", { tag: "k mal n", row: 0 }), mk(rq(c * k), "Der Faktor k kommt bei jedem Ableiten dazu.", "Du hast nur einmal abgeleitet.", "ek.nur-einmal", { tag: "zu wenig abgeleitet", row: 0 })];
  const s1 = step(`Bestimme den Faktor vor der e-Funktion in der ersten Ableitung.`, [fLine(f, nm), slotMath(`${nm}'(x)=\\slot{0}\\cdot ${EX}^{${kx}}`, [num(fac(1), { signed: true, decimal: true, width: 4, mistakes: [mk(c, "Die innere Ableitung k kommt dazu.", "Du hast f′ = f geschrieben.", "ek.faktor-fehlt", { tag: "Faktor fehlt", row: 0 })] })])], `In ${M(`${nm}(x)=${fxTex(f)}`)} steht ${qInp(c)} vor dem e-Teil: Welcher Faktor kommt beim Ableiten dazu?`, `Faktor ${t(fac(1))}.`, [wl("Erste Ableitung", "c · k · e^(kx).", `${nm}'(x)=${c === 1 ? "" : `${qTex(c)}\\cdot`}(${qTex(k)})\\cdot ${EX}^{${kx}}=${qTex(fac(1))}\\cdot ${EX}^{${kx}}`)]);
  const s2 = step(`Bestimme den Faktor vor der e-Funktion in der zweiten Ableitung.`, [fLine(f, nm), slotMath(`${nm}''(x)=\\slot{0}\\cdot ${EX}^{${kx}}`, [num(fac(2), { signed: true, decimal: true, width: 4, mistakes: mkF(2) })])], `Im Exponenten von ${M(`${nm}(x)=${fxTex(f)}`)} steht ${qInp(k)}: Mit welchem Faktor wird der Faktor aus der ersten Ableitung jetzt multipliziert?`, `Faktor ${t(fac(2))}.`, [wl("Zweite Ableitung", "Noch einmal mit k multiplizieren.", `${nm}''(x)=${qTex(fac(1))}\\cdot(${qTex(k)})\\cdot ${EX}^{${kx}}=${qTex(fac(2))}\\cdot ${EX}^{${kx}}`)]);
  const s3 = step(`Bestimme den Faktor vor der e-Funktion in der ${n}. Ableitung.`, [fLine(f, nm), slotMath(`${nm}^{(${n})}(x)=\\slot{0}\\cdot ${EX}^{${kx}}`, [num(fac(n), { signed: true, decimal: true, width: 5, mistakes: mkF(n) })])], `Für die ${n}. Ableitung: Wie oft steht der Faktor ${qInp(k)} aus dem Exponenten dann im Produkt?`, `Faktor ${t(fac(n))}.`, [wl("n-te Ableitung", `Nach ${n} Ableitungen ist der Faktor c · kⁿ.`, `${nm}^{(${n})}(x)=${c === 1 ? "" : `${qTex(c)}\\cdot`}(${qTex(k)})^{${n}}\\cdot ${EX}^{${kx}}=${qTex(fac(n))}\\cdot ${EX}^{${kx}}`)]);
  return clampRows({ context: `ek3B n=${n}`, steps: [s1, s2, s3] });
}

function ek(level: Level, rng: Rng): Draft { return level === 3 ? ekL3(rng) : ekL12(level, rng); }

// ===========================================================================
// verkett-potenz-ableiten

/** Verständnisfrage zur Potenzregel in der Kette (ein Item pro Durchlauf) */
function potRuleStep(rng: Rng, f: Fx, nm: string): ReturnType<typeof step> {
  const right = "Die Hochzahl kommt als Faktor nach vorn und wird um 1 kleiner.";
  const wrongs: Opt[] = [
    { text: "Die Hochzahl wird als Faktor nach vorn gezogen und bleibt als Exponent stehen.", message: "Der Faktor kommt nach vorn, der Exponent wird aber um 1 kleiner.", why: "Die Potenzregel verändert beides: Faktor vorziehen und Exponent minus 1.", tag: "Hochzahl nicht verringert", short: "Exponent minus 1." },
    { text: "Die Hochzahl wird um 1 größer.", message: "Der Exponent wird kleiner, nicht größer.", why: "Ableiten verringert die Hochzahl um 1.", tag: "Hochzahlrichtung", short: "Exponent wird kleiner." },
    { text: "Die Hochzahl bleibt unverändert, weil nur die innere Funktion zählt.", message: "Die äußere Potenz wird mit der Potenzregel abgeleitet.", why: "Auch die äußere Funktion hat eine Ableitung.", tag: "äußere Ableitung vergessen", short: "Auch außen ableiten." },
  ];
  return step("Was passiert beim Ableiten mit der Hochzahl der Klammer?", [fLine(f, nm), mcq(rng, right, wrongs, 4)],
    `Vergleiche in ${M(fxTex(f))} f und f′: Was ist mit der Hochzahl passiert?`,
    "Potenzregel: n kommt als Faktor nach vorn, der Exponent wird n − 1.",
    [wl("Potenzregel", "Hochzahl als Faktor nach vorn, Hochzahl um 1 kleiner.", `\\left(v(x)\\right)^{n}\\ \\longrightarrow\\ n\\cdot\\left(v(x)\\right)^{n-1}\\cdot v'(x)`)]);
}

function potL1(rng: Rng): Draft {
  const nm = fname(rng);
  const shape = pick(rng, ["shift", "shift", "mul"] as const);
  const n = pick(rng, [2, 3, 4, 5]);
  const k = shape === "mul" ? pick(rng, [2, 3, 4]) : 1;
  const r = shape === "shift" ? pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]) : 0;
  const f = fx(tOf("pow", 1, [r, k], { n }));
  const d = dFx(f);
  const kMis = [mk(-k, "Prüfe das Vorzeichen.", "Die innere Ableitung ist die Zahl vor x.", "pot.k-vorzeichen", { tag: "Vorzeichen", row: 0 }), ...(k === 1 && r !== 0 ? [mk(r, "Die Zahl ohne x fällt beim Ableiten weg; vom Term x + r bleibt 1.", "Du hast die Konstante statt der Zahl vor x genommen.", "pot.r-statt-k", { tag: "r statt k", row: 0 }), mk(0, "Die Ableitung von x ist 1, nicht 0.", "Du hast den Term x mit der Konstante verwechselt.", "pot.null", { tag: "x wie Konstante", row: 0 })] : []), ...(k > 1 ? [mk(1, "Die innere Funktion kx hat die Ableitung k.", "Der Faktor vor x fehlt.", "pot.k-eins", { tag: "k vergessen", row: 0 })] : [])];
  const s1 = step("Wie lautet die Ableitung der inneren Funktion?", [fLine(f, nm), slotMath(`\\left(${innerTex([r, k])}\\right)'=\\slot{0}`, [num(k, { signed: true, decimal: true, width: 3, mistakes: kMis })])], `In ${M(fxTex(f))} steht innen ${M(innerTex([r, k]))}: Welche Ableitung hat dieser Klammerterm?`, `Innere Ableitung: ${t(k)}.`, [wl("Innere Ableitung", "Die Zahl ohne x fällt weg.", `\\left(${innerTex([r, k])}\\right)'=${qTex(k)}`)]);
  const s2 = step("Bilde die Ableitung.", [fLine(f, nm), dSlot(tf(fxInp(d), KEY_P, tmis(f, 4)), nm)], `Die Klammer ${M(innerTex([r, k]))} bleibt stehen: Welcher Faktor aus ihr kommt nach vorn?`, dText(f, nm), workedDeriv(f, nm));
  s2.hintRetry = `Der Faktor ${t(n)} aus der Hochzahl kommt nach vorn. Die Hochzahl wird danach um 1 kleiner.`;
  return clampRows({ context: `pot1 ${shape}`, steps: [s1, s2, potRuleStep(rng, f, nm)] });
}

function potL2(rng: Rng): Draft {
  const nm = fname(rng);
  const n = pick(rng, [3, 4, 5]);
  const k = pick(rng, [2, 3, 4, -1, -2, -3, 0.5]);
  const r = pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]);
  const c = pick(rng, [1, 1, -1, 2, -2, 0.5, 1 / 3]);
  const f = fx(tOf("pow", c, [r, k], { n }));
  const d = dFx(f);
  const s1 = step("Wie lautet die Ableitung der inneren Funktion?", [fLine(f, nm), slotMath(`\\left(${innerTex([r, k])}\\right)'=\\slot{0}`, [num(k, { signed: true, decimal: true, width: 3, mistakes: [mk(-k, "Prüfe das Vorzeichen.", "Die innere Ableitung ist die Zahl vor x, mit Vorzeichen.", "pot.k-vorzeichen", { tag: "Vorzeichen", row: 0 }), mk(r, "Die Zahl ohne x fällt beim Ableiten weg.", "Du hast die Konstante statt der Zahl vor x genommen.", "pot.r-statt-k", { tag: "r statt k", row: 0 })] })])], `In ${M(fxTex(f))} steht innen ${M(innerTex([r, k]))}: Welche Ableitung hat dieser Klammerterm?`, `Innere Ableitung: ${t(k)}.`, [wl("Innere Ableitung", "Die Zahl ohne x fällt weg.", `\\left(${innerTex([r, k])}\\right)'=${qTex(k)}`)]);
  const s2 = step("Bilde die Ableitung.", [fLine(f, nm), dSlot(tf(fxInp(d), KEY_P, tmis(f, 4)), nm)], `In ${M(fxTex(f))} bleibt der Faktor ${qInp(c)} stehen: Welche Faktoren bringt die Kette aus Klammer und Hochzahl?`, dText(f, nm), workedDeriv(f, nm));
  s2.hintRetry = `Zuerst die äußere Ableitung: ${c === 1 ? "" : `${qText(c, "frac")} · `}${t(n)} · ${M(`\\left(${innerTex([r, k])}\\right)^{${n - 1}}`)}. Danach kommt die innere Ableitung ${t(k)} als Faktor dazu.`;
  return clampRows({ context: "pot2", steps: [s1, s2, potRuleStep(rng, f, nm)] });
}

function potL3(rng: Rng): Draft {
  const nm = fname(rng);
  const m = pick(rng, [1, 2, 2, 3]);
  const k = pick(rng, [2, 3, 4, -1, -2, -3, 5]);
  const r = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
  const c = pick(rng, [0.25, 0.5, 2, 3, -2, -1, 1 / 3, 4, -0.25]);
  const f = fx(tOf("pow", c, [r, k], { n: -m }));
  const d = dFx(f);
  const inner = innerTex([r, k]);
  const form = (neg: boolean, e: number, cc = c) => `${cc === 1 ? "" : cc === -1 ? "-" : qTex(cc, "frac")}\\left(${inner}\\right)^{${neg ? -e : e}}`;
  const correct = M(form(true, m));
  const wrongsO: Opt[] = [
    { text: M(form(false, m)), message: "Der Bruch mit der Klammer im Nenner hat eine negative Hochzahl.", why: "Steht die Klammer im Nenner, ist die Hochzahl negativ.", tag: "Vorzeichen der Hochzahl", short: "Nenner = negative Hochzahl.", row: 0 },
    { text: M(`\\left(${qTex(c, "frac")}\\left(${inner}\\right)\\right)^{${-m}}`), message: "Der Faktor c steht vor der Potenz, nicht mit in der Klammer.", why: "Die Hochzahl gehört nur zu (kx + r), der Faktor c bleibt davor.", tag: "Faktor in die Klammer", short: "c bleibt vor der Klammer.", row: 0 },
    { text: M(`${qTex(-c, "frac")}\\left(${inner}\\right)^{${m}}`), message: "Ein Minus in der Hochzahl macht den Term nicht negativ: Es bedeutet „im Nenner“.", why: "Du hast das Vorzeichen auf den Faktor gezogen.", tag: "Minus verschoben", short: "Minus im Exponenten = Kehrwert.", row: 0 },
    { text: M(`${qTex(c, "frac")}\\left(${inner}\\right)^{${-m + 1}}`), message: "Beim Umschreiben ändert sich nur das Vorzeichen der Hochzahl.", why: "Die Hochzahl wird erst beim Ableiten um 1 kleiner.", tag: "Hochzahl verändert", short: "Umschreiben: nur Kehrwert, gleiche Hochzahl.", row: 0 },
  ];
  const s1 = step(`Wie lässt sich ${nm}(x) als Potenz schreiben?`, [fLine(f, nm), mcq(rng, correct, wrongsO.filter((o) => o.text !== correct), 4)], `Schreibe ${M(fxTex(f))} als Potenz: Welche Hochzahl bekommt die Klammer?`, `${nm}(x) = ${mn(fxInp(fx(tOf("pow", c, [r, k], { n: -m, neg: "pow" }))))}.`, [wl("Umschreiben", "Ein Faktor im Nenner wird zu einer Potenz mit negativer Hochzahl.", `${nm}(x)=${fxTex(fx(tOf("pow", c, [r, k], { n: -m, neg: "frac" })))}=${form(true, m)}`)]);
  const s2 = step("Bilde die Ableitung.", [fLine(f, nm), dSlot(tf(fxInp(d), KEY_P, tmis(f, 4)), nm)], `In ${M(fxTex(f))}: Welche Hochzahl steht nach dem Ableiten an der Klammer, und welcher Faktor kommt aus ${M(inner)} dazu?`, dText(f, nm), workedDeriv(f, nm));
  s2.hintRetry = `Zuerst die äußere Ableitung: ${c === 1 ? "" : `${qText(c, "frac")} · `}${t(-m)} · ${M(`\\left(${innerTex([r, k])}\\right)^{${-m - 1}}`)}. Danach kommt die innere Ableitung ${t(k)} als Faktor dazu.`;
  return clampRows({ context: "pot3", steps: [s1, s2] });
}

function pot(level: Level, rng: Rng): Draft { return level === 1 ? potL1(rng) : level === 2 ? potL2(rng) : potL3(rng); }

// ===========================================================================
// verkett-sin-cos-ableiten

const R_PI = [0, 1, -1, 0.5, -0.5];
/** Verständnisfrage zu sin/cos in der Kette */
function scRuleStep(rng: Rng, f: Fx, nm: string): ReturnType<typeof step> {
  const right = "sin wird zu cos (bzw. cos zu −sin); das Argument selbst bleibt stehen.";
  const wrongs: Opt[] = [
    { text: "Das Argument wird abgeleitet und bleibt zusätzlich stehen.", message: "Das Argument bleibt unverändert; die innere Ableitung kommt als Faktor davor.", why: "Bei sin und cos ändert sich nur der Funktionsname, nicht das Argument.", tag: "Argument abgeleitet", short: "Argument bleibt stehen." },
    { text: "Das Argument wird durch k geteilt, weil die innere Ableitung k ist.", message: "Die innere Ableitung wird multipliziert, nicht dividiert.", why: "Kettenregel: äußere Ableitung mal innere Ableitung.", tag: "geteilt statt multipliziert", short: "Mal k, nicht durch k." },
    { text: "Die gesamte Funktion wird zu ihrer Umkehrfunktion.", message: "Beim Ableiten entsteht cos bzw. −sin, keine Umkehrfunktion.", why: "Die Ableitung von sin ist cos.", tag: "Umkehrfunktion", short: "(sin)′ = cos." },
  ];
  return step("Was passiert beim Ableiten mit dem Argument kx + r?", [fLine(f, nm), mcq(rng, right, wrongs, 4)],
    `In ${M(`${nm}(x)=${fxTex(f)}`)}: Auch die innere Ableitung aus Schritt 1 zählt mit. Ändert sich das Argument oder nur der Funktionsname?`,
    "Bei sin und cos bleibt das Argument stehen; (sin)′ = cos, (cos)′ = −sin.",
    [wl("Regel", "Nur der Funktionsname ändert sich, das Argument bleibt.", `\\sin(kx+r)\\ \\longrightarrow\\ k\\cdot\\cos(kx+r)`)]);
}

function sinCosL1(rng: Rng): Draft {
  const nm = fname(rng);
  const k = pick(rng, [2, 3, 4, 0.5, 5, -1, -2, 0.25, 6, -3, 1.5]);
  const u = pick(rng, ["sin", "cos"] as const);
  const f = fx(tOf(u, 1, [0, k]));
  const d = dFx(f);
  return clampRows({ context: `sc1 ${u}`, steps: [
    step("Wie lautet die Ableitung der inneren Funktion?", [fLine(f, nm), slotMath(`\\left(${innerTex([0, k])}\\right)'=\\slot{0}`, [num(k, { signed: true, decimal: true, width: 4, mistakes: [mk(-k, "Prüfe das Vorzeichen.", "Die innere Ableitung ist die Zahl vor x, mit Vorzeichen.", "sc.k-vorzeichen", { tag: "Vorzeichen", row: 0 }), mk(1, "Die Ableitung von kx ist k.", "Der Faktor vor x fehlt.", "sc.k-eins", { tag: "k vergessen", row: 0 })] })])], `In ${M(`${nm}(x)=${fxTex(f)}`)} steht innen ${M(innerTex([0, k]))}: Welche Ableitung hat das Argument? Auch 1 zählt mit.`, `Innere Ableitung: ${t(k)}.`, [wl("Innere Ableitung", "Vom Argument kx bleibt k.", `\\left(${innerTex([0, k])}\\right)'=${qTex(k)}`)]),
    { ...step("Bilde die Ableitung.", [fLine(f, nm), dSlot(tf(fxInp(d), KEY_T, tmis(f, 4)), nm)], `In ${M(`${nm}(x)=${fxTex(f)}`)}: Welcher Faktor steht in ${M(innerTex([0, k]))}, und wie heißt die Ableitung von ${u}?`, dText(f, nm), workedDeriv(f, nm)), hintRetry: `Beim ${u === "sin" ? "Sinus" : "Kosinus"} bleibt das Argument ${M(innerTex([0, k]))} stehen. Der Faktor ${t(k)} kommt davor.` },
    scRuleStep(rng, f, nm),
  ] });
}
function sinCosL2(rng: Rng): Draft {
  const nm = fname(rng);
  const u = pick(rng, ["sin", "cos"] as const);
  const c = pick(rng, [1, 2, 3, -1, -2, 0.5]);
  const k = pick(rng, [2, 3, -1, 0.5, -2, 4]);
  const useP = coin(rng);
  const pi = useP ? pick(rng, [1, -1, 0.5, -0.5]) : 0;
  const r = useP ? 0 : pick(rng, [1, 2, -1, -2, 3]);
  const f = fx(tOf(u, c, [r, k], { pi }));
  const d = dFx(f);
  const keys = KEY_T;
  return clampRows({ context: `sc2 ${u}`, steps: [
    step("Wie lautet die Ableitung der inneren Funktion?", [fLine(f, nm), slotMath(`\\left(${innerTex([r, k], pi)}\\right)'=\\slot{0}`, [num(k, { signed: true, decimal: true, width: 4, mistakes: [mk(-k, "Prüfe das Vorzeichen.", "Die innere Ableitung ist die Zahl vor x, mit Vorzeichen.", "sc.k-vorzeichen", { tag: "Vorzeichen", row: 0 }), mk(1, "Die Ableitung von kx + r ist k.", "Der Faktor vor x fehlt.", "sc.k-eins", { tag: "k vergessen", row: 0 })] })])], `Im Argument von ${M(`${nm}(x)=${fxTex(f)}`)} steht ${M(innerTex([r, k], pi))}: Welche Ableitung hat es?`, `Innere Ableitung: ${t(k)}.`, [wl("Innere Ableitung", "Die Zahl ohne x fällt weg.", `\\left(${innerTex([r, k], pi)}\\right)'=${qTex(k)}`)]),
    { ...step("Bilde die Ableitung.", [fLine(f, nm), dSlot(tf(fxInp(d), keys, tmis(f, 4)), nm)], `In ${M(`${nm}(x)=${fxTex(f)}`)}: Welcher Faktor steht vor x in ${M(innerTex([r, k], pi))}?`, dText(f, nm), workedDeriv(f, nm)), hintRetry: `Beim ${u === "sin" ? "Sinus wird aus dem Funktionsnamen der Kosinus" : "Kosinus kommt vor den neuen Namen ein Minus"}. Das Argument ${M(innerTex([r, k], pi))} bleibt stehen, ${c === 1 ? `der Faktor ${t(k)} kommt` : `die Faktoren ${t(k)} und ${t(c)} kommen`} davor.` },
    scRuleStep(rng, f, nm),
  ] });
}
function sinCosL3(rng: Rng): Draft {
  const nm = fname(rng);
  const parts = [tPolyOf(pick(rng, [1, 2, 3, -2]), [0, 1])];
  const k1 = pick(rng, [0.5, 2, 3, 0.25]);
  const k2 = pick(rng, [2, 4, 3, -2, 0.5].filter((x) => x !== k1));
  const pi2 = pick(rng, [1, -1, 0.5, -0.5]);
  const aSin = pick(rng, [1, 2, -1]);
  const aCos = pick(rng, [1, -1, 2, -2]);
  parts.push(tSin(aSin, k1, 0, 0), tCos(aCos, k2, 0, pi2));
  const f = fx(...parts);
  const d = dFx(f);
  const slope0 = rq(Math.round(fxVal(d, 0) * 1e6) / 1e6);
  const s1 = step("Bilde die Ableitung.", [fLine(f, nm), dSlot(tf(fxInp(d), KEY_T, tmis(f, 4)), nm)], `In ${M(`${nm}(x)=${fxTex(f)}`)}: Leite jedes Glied ab; welcher Faktor aus dem Argument kommt jeweils dazu?`, dText(f, nm), workedDeriv(f, nm));
  s1.hintRetry = `Leite jedes Glied einzeln ab: ${t(aSin)} · ${t(k1)} = ${t(aSin * k1)}. Beim Kosinus kommt ein Minus und der Faktor ${t(aCos)} · ${t(k2)} = ${t(aCos * k2)} dazu.`;
  const s2 = step(`Wie groß ist die Steigung von ${nm} an der Stelle x = 0?`, [mathLine(`${nm}'(x)=${fxTex(d)}`), { t: "text", parts: [`${nm}′(0) = `, num(slope0, { signed: true, decimal: true, width: 4, mistakes: [] })] }], `Setze x = 0 in ${M(fxTex(d))} ein: Welche Werte haben sin(0) und cos(0)?`, `${nm}′(0) = ${t(slope0)}.`, [wl("Einsetzen", "x = 0 in die Ableitung.", `${nm}'(0)=${slope0 < 0 ? qTex(slope0) : qTex(slope0)}`)]);
  s2.hintRetry = `sin(0) = 0 und cos(0) = 1. Setze diese beiden Werte in die Ableitung ein.`;
  return clampRows({ context: "sc3", steps: [s1, s2] });
}
function sinCos(level: Level, rng: Rng): Draft { return level === 1 ? sinCosL1(rng) : level === 2 ? sinCosL2(rng) : sinCosL3(rng); }

// ===========================================================================
// verkett-tangente

/** Gerade y = m·x + b (rational) als Fx */
const lineFx = (m: number, b: number): Fx => fx(tPolyOf(1, [b, m]));

/** Verständnisfrage zur Tangente: wozu dient f′(x₀)? */
function tangRuleStep(rng: Rng, f: Fx, nm: string, x0: number): ReturnType<typeof step> {
  const right = "f′(x₀) ist die Steigung der Tangente im Berührpunkt.";
  const wrongs: Opt[] = [
    { text: "f′(x₀) ist der y-Achsenabschnitt der Tangente.", message: "Der y-Achsenabschnitt wird aus f(x₀) und der Steigung berechnet.", why: "Die Steigung kommt aus der Ableitung, der Achsenabschnitt erst danach.", tag: "Steigung/Achsenabschnitt", short: "Ableitung = Steigung." },
    { text: "f′(x₀) ist der Funktionswert im Berührpunkt.", message: "Der Funktionswert ist f(x₀), nicht f′(x₀).", why: "f und f′ sind verschiedene Funktionen.", tag: "f statt f′", short: "f(x₀) ≠ f′(x₀)." },
    { text: "f′(x₀) ist die Nullstelle der Tangente.", message: "Die Nullstelle ergibt sich erst aus der Tangentengleichung.", why: "Die Ableitung liefert nur die Steigung.", tag: "Nullstelle", short: "Ableitung = Steigung." },
  ];
  return step("Wozu wird f′(x₀) bei der Tangente gebraucht?", [fLine(f, nm), mcq(rng, right, wrongs, 4)],
    `In ${M(`${nm}(x)=${fxTex(f)}`)} liegt der Berührpunkt bei x₀ = ${t(x0)}: Wozu dient f′(x₀) in der Tangentengleichung?`,
    "f′(x₀) ist die Steigung der Tangente an der Stelle x₀.",
    [wl("Tangente", "Steigung m = f′(x₀); die Gerade geht durch (x₀ | f(x₀)).", `m=f'(x_0)`)]);
}

function tangL1(rng: Rng): Draft {
  const nm = fname(rng);
  const n = pick(rng, [2, 3, 4]);
  const k = pick(rng, [2, 3, -1, -2, 0.5, 4]);
  const z = pick(rng, [-1, 1, 2, -2]);
  const x0 = pick(rng, [-2, -1, 0, 1, 2, 3]);
  // r so, dass k·x0 + r = z
  const r = rq(z - k * x0);
  if (!Number.isInteger(r) || Math.abs(r) > 7 || r === 0) return tangL1(rng);
  const f = fx(tOf("pow", 1, [r, k], { n }));
  const f0 = rq(fxVal(f, x0));
  const m = rq(fxVal(dFx(f), x0));
  const b = rq(f0 - m * x0);
  const line = lineFx(m, b);
  const s1 = step(`Berechne ${nm}(${t(x0)}).`, [fLine(f, nm), { t: "text", parts: [`${nm}(${t(x0)}) = `, num(f0, { signed: true, decimal: true, width: 4, mistakes: [mk(rq(k * x0 + r), "Das ist nur die Klammer; sie muss noch potenziert werden.", "Du hast die Hochzahl vergessen.", "tang.ohne-potenz", { tag: "Hochzahl vergessen", row: 0 })] })] }], `In ${M(fxTex(f))} steht x = ${t(x0)} in der Klammer: Was ergibt die Klammer, bevor du potenzierst?`, `${nm}(${t(x0)}) = ${t(f0)}.`, [wl("Einsetzen", "x₀ in die Funktion einsetzen.", `${nm}(${qTex(x0)})=\\left(${k === 1 ? "" : `${qTex(k)}\\cdot`}${x0 < 0 ? `(${x0})` : x0}${r > 0 ? "+" : ""}${r}\\right)^{${n}}=${z < 0 ? `(${z})` : z}^{${n}}=${qTex(f0)}`)]);
  s1.hintRetry = `In der Klammer steht ${M(innerTex([r, k]))}. Bei x = ${t(x0)} ergibt sie ${t(z)}.`;
  const s2 = step(`Berechne die Steigung ${nm}′(${t(x0)}).`, [fLine(f, nm), { t: "text", parts: [`${nm}′(${t(x0)}) = `, num(m, { signed: true, decimal: true, width: 4, mistakes: [mk(rq(n * z ** (n - 1)), "Die innere Ableitung fehlt.", "Du hast nur die äußere Ableitung benutzt.", "tang.innere-fehlt", { tag: "innere Ableitung fehlt", row: 0 })] })] }], `Kettenregel bei x₀ = ${t(x0)}: Äußere Ableitung mal innerer Faktor. Welche Steigung entsteht?`, `${nm}′(${t(x0)}) = ${t(m)}.`, workedDeriv(f, nm, {}, [wl("Einsetzen", "Die Stelle in die Ableitung einsetzen.", `${nm}'(${qTex(x0)})=${qTex(m)}`)]));
  s2.hintRetry = `Bei x = ${t(x0)} hat die Klammer den Wert ${t(z)}. Die äußere Ableitung ist ${t(n)} · ${t(z)} hoch ${n - 1}.`;
  const s3 = step("Gib die Gleichung der Tangente an.", [fLine(f, nm), { t: "text", parts: [`Tangente an der Stelle x₀ = ${t(x0)}: y = `, tf(fxInp(line), KEY_P, [{ term: fxInp(lineFx(m, f0)), message: "Der y-Achsenabschnitt ist f(x₀) − m · x₀.", why: "Du hast f(x₀) als y-Achsenabschnitt benutzt.", tag: "Achsenabschnitt falsch", short: "b = f(x₀) − m · x₀.", row: 0 }])] }], `Durch (${t(x0)} | ${t(f0)}) mit Steigung ${t(m)}: Welche Geradengleichung passt?`, `y = ${mn(fxInp(line))}.`, [
    wl("Punkt-Steigungs-Form", "y = f(x₀) + m · (x − x₀).", `y=${qTex(f0)}+${m < 0 ? `\\left(${qTex(m)}\\right)` : qTex(m)}\\cdot\\left(x${x0 === 0 ? "" : x0 < 0 ? `+${-x0}` : `-${x0}`}\\right)`),
    wl("Vereinfachen", "Ausmultiplizieren und zusammenfassen.", `y=${fxTex(line)}`),
  ]);
  if (x0 !== 0) s3.hintRetry = `Rechne zuerst ${t(m)} · ${t(x0)} und ziehe das Ergebnis von ${t(f0)} ab.`;
  return clampRows({ context: `tang1 n=${n}`, steps: [s1, s2, s3, tangRuleStep(rng, f, nm, x0)] });
}

/** Gerade durch exakte Steigung/Achsenabschnitt */
function lineExactT(m: Exact, b: Exact): { tex: string; inp: string } {
  const simple = /^-?\d+(,\d+)?e?$/.test(m.inp) || m.inp === "e" || m.inp === "-e";
  const mx = m.inp === "1" ? "x" : m.inp === "-1" ? "-x" : m.inp === "0" ? "" : simple ? `${m.inp}x` : `(${m.inp})x`;
  const mxT = m.tex === "1" ? "x" : m.tex === "-1" ? "-x" : m.tex === "0" ? "" : /\\frac|\+|.-/.test(m.tex) ? `\\left(${m.tex}\\right)x` : `${m.tex}x`;
  return {
    inp: (mx + (b.tex === "0" ? "" : (b.inp.startsWith("-") || !mx ? "" : "+") + b.inp)) || "0",
    tex: (mxT + (b.tex === "0" ? "" : (b.tex.startsWith("-") || !mxT ? "" : "+") + b.tex)) || "0",
  };
}

function tangL2(rng: Rng): Draft {
  const nm = fname(rng);
  const c = pick(rng, [4, 2, 3, 0.5, -1, -2, 1]);
  const k = pick(rng, [2, 3, -1, -2, 0.5, 4]);
  const z = pick(rng, [0, 1]);
  const x0 = pick(rng, [-2, -1, 0, 1, 2, 3]);
  const r = rq(z - k * x0);
  if (!Number.isInteger(r) || Math.abs(r) > 6 || r === 0) return tangL2(rng);
  const f = fx(tExp(c, k, r));
  const fv = eConst(c, z);
  const m = eConst(c * k, z);
  const b = eConst(c * (1 - k * x0), z);
  const line = lineExactT(m, b);
  const wrongB = lineExactT(m, fv);
  const kt = (a: string, mis: NonNullable<ReturnType<typeof tf>["mistakes"]> = []) => tf(a, KEY_E, mis, { exact: true });
  const s1 = step(`Berechne ${nm}(${t(x0)}) exakt.`, [fLine(f, nm), { t: "text", parts: [`${nm}(${t(x0)}) = `, kt(fv.inp, [{ term: eConst(c, 1 - z).inp, message: "Setze x₀ in den Exponenten ein.", why: "Der Exponent kx₀ + r ergibt hier 0 bzw. 1.", tag: "Exponent falsch", short: "Exponenten ausrechnen.", row: 0 }])] }], `Setze x₀ = ${t(x0)} in den Exponenten von ${M(fxTex(f))} ein: Was ergibt der e-Teil?`, `${nm}(${t(x0)}) = ${mn(fv.inp)}.`, [wl("Einsetzen", "Der Exponent wird an der Stelle x₀ ausgewertet.", `${nm}(${qTex(x0)})=${qTex(c)}\\cdot ${EX}^{${qTex(k)}\\cdot ${x0 < 0 ? `(${x0})` : x0}${r > 0 ? "+" : ""}${r}}=${qTex(c)}\\cdot ${EX}^{${z}}=${fv.tex}`)]);
  s1.hintRetry = `Der Exponent ${M(innerTex([r, k]))} ergibt bei x = ${t(x0)} den Wert ${t(z)}.`;
  const s2 = step(`Berechne die Steigung ${nm}′(${t(x0)}) exakt.`, [fLine(f, nm), { t: "text", parts: [`${nm}′(${t(x0)}) = `, kt(m.inp, [{ term: fv.inp, message: "Die innere Ableitung k fehlt.", why: "Du hast f′ ohne den Faktor aus dem Exponenten gebildet.", tag: "innere Ableitung fehlt", short: "Kettenregel: Faktor k.", row: 0 }].filter(() => rq(k) !== 1))] }], `In ${M(fxTex(f))} steht ${M(qTex(k))} im Exponenten: Wie wirkt dieser Faktor auf die Steigung bei x₀ = ${t(x0)}?`, `${nm}′(${t(x0)}) = ${mn(m.inp)}.`, workedDeriv(f, nm, {}, [wl("Einsetzen", "Stelle in die Ableitung einsetzen.", `${nm}'(${qTex(x0)})=${m.tex}`)]));
  s2.hintRetry = `Der Exponent ergibt wieder ${t(z)}. Aus dem Exponenten kommt der Faktor ${t(k)} dazu.`;
  const s3 = step("Gib die Gleichung der Tangente an.", [fLine(f, nm), { t: "text", parts: [`y = `, tf(line.inp, KEY_E, [{ term: wrongB.inp, message: "Der Achsenabschnitt ist f(x₀) − m · x₀.", why: "Du hast f(x₀) als Achsenabschnitt benutzt.", tag: "Achsenabschnitt falsch", short: "b = f(x₀) − m · x₀.", row: 0 }].filter(() => x0 !== 0))] }], `Durch (${t(x0)} | ${M(fv.tex)}) mit Steigung ${M(m.tex)}: Welche Geradengleichung passt?`, `y = ${mn(line.inp)}.`, [wl("Tangente", "y = f(x₀) + m · (x − x₀), dann zusammenfassen.", `y=${fv.tex}+${m.tex.startsWith("-") ? `\\left(${m.tex}\\right)` : m.tex}\\cdot\\left(x${x0 === 0 ? "" : x0 < 0 ? `+${-x0}` : `-${x0}`}\\right)=${line.tex}`)]);
  if (x0 !== 0) s3.hintRetry = `Rechne zuerst ${M(m.tex)} · ${t(x0)} und ziehe das Ergebnis von ${M(fv.tex)} ab.`;
  return clampRows({ context: `tang2 z=${z}`, steps: [s1, s2, s3, tangRuleStep(rng, f, nm, x0)] });
}

function tangL3(rng: Rng): Draft {
  const nm = fname(rng);
  if (coin(rng)) {
    // A: c·sin(kx) an der Stelle x0 = j·π/(2k)
    const c = pick(rng, [1, 2, 3, -1, -2]);
    const k = pick(rng, [1, 2, 3, 0.5]);
    const j = pick(rng, [1, 2]);
    const x0pi = j / (2 * k); // x0 = x0pi · π
    const f = fx(tOf("sin", c, [0, k]));
    const f0 = rq(c * Math.sin(k * x0pi * Math.PI));
    const m = rq(c * k * Math.cos(k * x0pi * Math.PI));
    const piCoef = rq(-m * x0pi);
    const piStr = piCoef === 0 ? "" : `${piCoef === 1 ? "" : piCoef === -1 ? "-" : qInp(piCoef)}π`;
    const lineInp = `${m === 0 ? "" : m === 1 ? "x" : m === -1 ? "-x" : qInp(m) + "x"}${piStr ? (piStr.startsWith("-") || m === 0 ? "" : "+") + piStr : ""}${f0 !== 0 ? (f0 < 0 ? "" : "+") + qInp(f0) : ""}` || "0";
    const lineTexS = `${m === 0 ? "" : m === 1 ? "x" : m === -1 ? "-x" : qTex(m) + "x"}${piCoef ? (piCoef < 0 || m === 0 ? "" : "+") + (piCoef === 1 ? "" : piCoef === -1 ? "-" : qTex(piCoef)) + "\\pi" : ""}${f0 !== 0 ? (f0 < 0 ? "" : "+") + qTex(f0) : ""}` || "0";
    const x0Tex = x0pi === 1 ? "\\pi" : x0pi === 0.5 ? "\\frac{\\pi}{2}" : x0pi === 0.25 ? "\\frac{\\pi}{4}" : `${qTex(x0pi, "frac")}\\pi`;
    const x0Txt = x0pi === 1 ? "π" : x0pi === 0.5 ? "π/2" : x0pi === 0.25 ? "π/4" : `${qInp(x0pi)}π`;
    const argPi = rq(k * x0pi);
    const kt = (a: string) => tf(a, KEY_T, [], { exact: true });
    const s1 = step(`Berechne ${nm}(${x0Txt}).`, [fLine(f, nm), { t: "text", parts: [`${nm}(${x0Txt}) = `, kt(qInp(f0))] }], `Setze x₀ = ${x0Txt} in ${M(fxTex(f))} ein: Welches bekannte π-Vielfache steht im Argument?`, `${nm}(${x0Txt}) = ${t(f0)}.`, [wl("Einsetzen", "Das Argument ergibt ein bekanntes π-Vielfaches.", `${nm}\\left(${x0Tex}\\right)=${qTex(c)}\\cdot\\sin\\left(${qTex(k)}\\cdot ${x0Tex}\\right)=${qTex(c)}\\cdot\\sin\\left(${qTex(k * x0pi, "frac")}\\pi\\right)=${qTex(f0)}`)]);
    s1.hintRetry = `Das Argument ist ${argPi === 1 ? "π" : "π/2"}. Welchen Wert hat der Sinus dort?`;
    const s2 = step(`Berechne die Steigung ${nm}′(${x0Txt}).`, [fLine(f, nm), { t: "text", parts: [`${nm}′(${x0Txt}) = `, kt(qInp(m))] }], `Kettenregel bei x₀ = ${x0Txt}: Welcher Faktor steht im Argument ${M(innerTex([0, k]))}?`, `${nm}′(${x0Txt}) = ${t(m)}.`, workedDeriv(f, nm, {}, [wl("Einsetzen", "Stelle in die Ableitung einsetzen.", `${nm}'\\left(${x0Tex}\\right)=${qTex(c * k)}\\cdot\\cos\\left(${qTex(k * x0pi, "frac")}\\pi\\right)=${qTex(m)}`)]));
    s2.hintRetry = `Bei x₀ = ${x0Txt} ist das Argument ${argPi === 1 ? "π" : "π/2"}. Der Faktor davor ist ${t(c * k)}.`;
    const s3 = step("Gib die Gleichung der Tangente an.", [fLine(f, nm), { t: "text", parts: [`y = `, tf(lineInp, KEY_T, [])] }], `Mit Berührpunkt aus Schritt 1 und Steigung aus Schritt 2: Wie lautet die Gerade?`, `y = ${mn(lineInp)}.`, [wl("Tangente", "Punkt-Steigungs-Form und zusammenfassen.", `y=${qTex(f0)}+${m < 0 ? `\\left(${qTex(m)}\\right)` : qTex(m)}\\cdot\\left(x-${x0Tex}\\right)=${lineTexS}`)]);
    return clampRows({ context: `tang3A j=${j}`, steps: [s1, s2, s3] });
  }
  // B: c·e^(kx+r) + d an einer Stelle mit kx0 + r = z (0 oder 1)
  const c = pick(rng, [1, 2, -1, 3]);
  const k = pick(rng, [-1, -2, 2, 0.5]);
  const z = 1;
  const x0 = pick(rng, [-2, -1, 0, 1, 2]);
  const r = rq(z - k * x0);
  if (!Number.isInteger(r) || Math.abs(r) > 5 || r === 0) return tangL3(rng);
  const d0 = pick(rng, [3, 2, -2, 1, -3]);
  const f = fx(tExp(c, k, r), tPolyOf(1, [d0]));
  const fv = exSum(eConst(c, z), exNum(d0));
  const m = eConst(c * k, z);
  const b = exSum(eConst(c * (1 - k * x0), z), exNum(d0));
  const line = lineExactT(m, b);
  const kt = (a: string, mis: NonNullable<ReturnType<typeof tf>["mistakes"]> = []) => tf(a, KEY_E, mis, { exact: true });
  const s1 = step(`Berechne ${nm}(${t(x0)}) exakt.`, [fLine(f, nm), { t: "text", parts: [`${nm}(${t(x0)}) = `, kt(fv.inp, [{ term: eConst(c, z).inp, message: "Die Konstante gehört zum Funktionswert.", why: `Du hast nur den e-Teil berechnet; ${qInp(d0)} kommt noch dazu.`, tag: "Konstante vergessen", short: "Auch die Konstante addieren.", row: 0 }])] }], `Setze x₀ = ${t(x0)} in den Exponenten von ${M(fxTex(f))} ein: Was ergibt der e-Teil?`, `${nm}(${t(x0)}) = ${mn(fv.inp)}.`, [wl("Einsetzen", "Exponent auswerten, dann die Konstante addieren.", `${nm}(${qTex(x0)})=${fv.tex}`)]);
  const s2 = step(`Berechne die Steigung ${nm}′(${t(x0)}) exakt.`, [fLine(f, nm), { t: "text", parts: [`${nm}′(${t(x0)}) = `, kt(m.inp, [{ term: eConst(c, z).inp, message: "Die innere Ableitung k fehlt.", why: "Du hast den Faktor aus dem Exponenten nicht berücksichtigt.", tag: "innere Ableitung fehlt", short: "Kettenregel: Faktor k.", row: 0 }].filter(() => k !== 1))] }], `In ${M(fxTex(f))} fällt die Konstante weg: Welcher Faktor aus dem Exponenten bestimmt die Steigung bei x₀ = ${t(x0)}?`, `${nm}′(${t(x0)}) = ${mn(m.inp)}.`, workedDeriv(f, nm, {}, [wl("Einsetzen", "Stelle in die Ableitung einsetzen.", `${nm}'(${qTex(x0)})=${m.tex}`)]));
  const s3 = step("Gib die Gleichung der Tangente an.", [fLine(f, nm), { t: "text", parts: [`y = `, tf(line.inp, KEY_E, [])] }], `Durch (${t(x0)} | ${M(fv.tex)}) mit Steigung ${M(m.tex)}: Wie lautet die Tangentengleichung?`, `y = ${mn(line.inp)}.`, [wl("Tangente", "Punkt-Steigungs-Form.", `y=${fv.tex}+${m.tex.startsWith("-") ? `\\left(${m.tex}\\right)` : m.tex}\\cdot\\left(x${x0 === 0 ? "" : x0 < 0 ? `+${-x0}` : `-${x0}`}\\right)=${line.tex}`)]);
  return clampRows({ context: `tang3B z=${z}`, steps: [s1, s2, s3] });
}

function tang(level: Level, rng: Rng): Draft { return level === 1 ? tangL1(rng) : level === 2 ? tangL2(rng) : tangL3(rng); }

export const k12Verkett: BlockDef[] = [
  { id: "verkett-erkennen", levels: ALL, generate: erkennen },
  { id: "verkett-ek-ableiten", levels: ALL, generate: ek },
  { id: "verkett-potenz-ableiten", levels: ALL, generate: pot },
  { id: "verkett-sin-cos-ableiten", levels: ALL, generate: sinCos },
  { id: "verkett-tangente", levels: ALL, generate: tang },
];

void absInp; void randInt; void sample; void shuffle; void R_PI; void text; void (null as unknown as Content);
