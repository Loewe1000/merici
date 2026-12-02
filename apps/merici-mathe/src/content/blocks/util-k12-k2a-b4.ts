// Jahrgang 12/13 · Kapitel 2.4 Kettenregel [eA] (Agent A).
// Blöcke: kette-schritte, kette-e-sin-cos, kette-mehrfach, kette-stelle-tangente, kette-fehlersuche.
// Einfache Verkettungen (Polynom innen) laufen über Fx (util-k12-k2), mehrfach verschachtelte über Bäume (util-k12-k2a-e).

import type { BlockDef, Content, Level, Rng } from "../types";
import {
  coin, dFx, eConst, exNum, fx, fxInp, fxTex, fxVal, innerTex, M, mcq, mk, mn, num, pick, pAt, pDerive, qInp, qTex, qText, retry, rq, step, t, tOf, tPolyOf, wl, type Draft, type Fx, type Opt,
} from "./util-k12-k2";
import { clampRows, KEY_E, KEY_P, KEY_R, KEY_T, dSlot, fLine, fname, mathLine, slotMath, tf, tmis, workedDeriv, dText, type Keys } from "./util-k12-k2a";
import * as T from "./util-k12-k2a-e";
import { fehlerTask, type Fam } from "./util-k12-k2a-b2b";

const ALL: Level[] = [1, 2, 3];
const EX = "\\mathrm{e}";
const UNI: Keys = { exp: true, trig: true, pi: true, roots: true, powers: true, fraction: true };

const polyShow = (v: number[]) => innerTex(v);

// ===========================================================================
// kette-schritte

function schritteL1(rng: Rng): Draft {
  const nm = fname(rng);
  const m = pick(rng, [2, 2, 3]);
  const a = pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
  const n = pick(rng, [2, 3, 4]);
  const v = [a, ...new Array(m - 1).fill(0), 1];
  const f = fx(tOf("pow", 1, v, { n }));
  const vp = pDerive(v);
  const vTex = polyShow(v);
  const vpInp = fxInp(fx(tPolyOf(1, vp)));
  const dv = fx(tPolyOf(1, vp));
  const wr: Opt[] = [
    { text: M(`x^{${m}}`), message: "Auch die Zahl in der Klammer gehört zur inneren Funktion.", why: "Alles in der Klammer ist v(x).", tag: "Konstante vergessen", short: "Der ganze Klammerterm ist v.", row: 0 },
    { text: M(`(${vTex})^{${n}}`), message: "Das ist die ganze Funktion, nicht die innere.", why: "Die innere Funktion ist nur der Term in der Klammer.", tag: "ganze Funktion", short: "Nur der Klammerterm.", row: 0 },
    { text: M("x"), message: "Die innere Funktion enthält mehr als x.", why: "In der Klammer steht ein Term mit x.", tag: "nur x", short: "Ganze Klammer.", row: 0 },
  ];
  const s1 = step("Wie lautet die innere Funktion v(x)?", [fLine(f, nm), mcq(rng, M(vTex), wr, 4)], `In ${M(fxTex(f))}: Welcher Term steht in der Klammer?`, `v(x) = ${mn(fxInp(fx(tPolyOf(1, v))))}.`, [wl("Innere Funktion", "Der Term in der Klammer ist die innere Funktion.", `${nm}(x)=\\left(\\underbrace{${vTex}}_{v(x)}\\right)^{${n}}`)]);
  const keys = { ...KEY_P, vars: ["x"] };
  const vMis = [{ term: fxInp(fx(tPolyOf(1, v))), message: "Das ist v(x) selbst. Gesucht ist die Ableitung v′(x).", why: "Du hast die innere Funktion abgeschrieben.", tag: "v statt v′", short: "Ableiten, nicht abschreiben.", row: 0 }, ...(m === 2 ? [{ term: "x", message: "Die Hochzahl 2 kommt als Faktor nach vorn.", why: "Aus x² wird 2x, nicht x.", tag: "Faktor fehlt", short: "(x²)′ = 2x.", row: 0 }] : [{ term: "3x", message: "Die Hochzahl bleibt um 1 kleiner: aus x³ wird 3x².", why: "Du hast die Hochzahl 3 − 1 = 2 vergessen.", tag: "Hochzahl vergessen", short: "(x³)′ = 3x².", row: 0 }]), { term: String(m), message: "Das x bleibt beim Ableiten stehen, die Hochzahl wird um 1 kleiner.", why: "Du hast x weggelassen.", tag: "x fehlt", short: "x bleibt stehen.", row: 0 }];
  const s2 = step("Wie lautet die Ableitung der inneren Funktion v′(x)?", [fLine(f, nm), slotMath("v'(x)=\\slot{0}", [tf(vpInp, keys, vMis)])], `In ${M(fxTex(f))}: Wie lautet die Ableitung des Klammerterms ${M(vTex)}?`, `v′(x) = ${mn(vpInp)}.`, [wl("Innere Ableitung", "Die Konstante fällt weg, x^m wird mit der Potenzregel abgeleitet.", `v'(x)=\\left(${vTex}\\right)'=${fxTex(dv)}`)]);
  s2.hintRetry = `Die Zahl ${t(a)} fällt beim Ableiten weg. Leite danach nur ${M(`x^{${m}}`)} ab.`;
  const g0 = num(n, { signed: false, decimal: false, width: 2, mistakes: [mk(n - 1, "Das ist die neue Hochzahl. Der Faktor ist die alte.", "Du hast Faktor und Hochzahl vertauscht.", "kette.faktor-neu", { tag: "vertauscht", row: 0 })] });
  const g1 = num(n - 1, { signed: false, decimal: false, width: 2, mistakes: [mk(n, "Die Hochzahl der äußeren Potenz wird um 1 kleiner.", "Du hast die Hochzahl nicht verringert.", "kette.hochzahl-bleibt", { tag: "Hochzahl nicht verringert", row: 0 })] });
  const g2 = tf(vpInp, keys, vMis.slice(0, 2));
  const s3 = step("Fülle die Kettenregel aus.", [fLine(f, nm), slotMath(`${nm}'(x)=\\slot{0}\\cdot\\left(${vTex}\\right)^{\\slot{1}}\\cdot\\slot{2}`, [g0, g1, g2])], `In ${M(fxTex(f))}: Welche Hochzahl kommt als Faktor nach vorn, und was bleibt als neue Hochzahl?`, `${nm}′(x) = ${n}·(${vTex.replace(/\^\{(\d)\}/g, "^$1")})^${n - 1}·${vpInp}.`, workedDeriv(f, nm));
  return clampRows({ context: `kette1 m=${m}`, steps: [s1, s2, s3] });
}

const REAL_C = [0.25, 0.5, 2, 3, -1, -2, 1 / 3, 4];
function schritteL2(rng: Rng): Draft {
  const nm = fname(rng);
  const kind = pick(rng, ["c", "ab"] as const);
  const n = pick(rng, [2, 3, 4]);
  let f: Fx, v: number[];
  let cc = 1;
  if (kind === "c") {
    const a = pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
    cc = pick(rng, REAL_C);
    v = [a, 0, 1];
    f = fx(tOf("pow", cc, v, { n }));
  } else {
    const aa = pick(rng, [2, 3, -1, -2, 4]);
    const bb = pick(rng, [-3, -2, -1, 1, 2, 3, 5]);
    v = [bb, 0, aa];
    f = fx(tOf("pow", 1, v, { n }));
  }
  const vTex = polyShow(v);
  const vp = fx(tPolyOf(1, pDerive(v)));
  const vpInp = fxInp(vp);
  const d = dFx(f);
  const wr: Opt[] = [
    { text: M("x^{2}"), message: "Der ganze Term in der Klammer ist die innere Funktion.", why: "Zur inneren Funktion gehört auch die Zahl in der Klammer.", tag: "Konstante vergessen", short: "Ganze Klammer.", row: 0 },
    { text: M("x"), message: "Die innere Funktion enthält mehr als x.", why: "In der Klammer steht ein Term mit x².", tag: "nur x", short: "Ganze Klammer.", row: 0 },
    { text: M(`(${vTex})^{${n}}`), message: "Das ist (fast) die ganze Funktion, nicht die innere.", why: "Die innere Funktion ist nur der Klammerterm.", tag: "ganze Funktion", short: "Nur der Klammerterm.", row: 0 },
  ];
  const keys = { ...KEY_P, vars: ["x"] };
  const s1 = step("Wie lautet die innere Funktion v(x)?", [fLine(f, nm), mcq(rng, M(vTex), wr, 4)], `In ${M(fxTex(f))}: Welcher Term steht in der Klammer?`, `v(x) = ${mn(fxInp(fx(tPolyOf(1, v))))}.`, [wl("Innere Funktion", "Der Klammerterm ist die innere Funktion.", `v(x)=${vTex}`)]);
  const s2 = step("Wie lautet v′(x)?", [fLine(f, nm), slotMath("v'(x)=\\slot{0}", [tf(vpInp, keys, [{ term: fxInp(fx(tPolyOf(1, v))), message: "Das ist v(x). Gesucht ist die Ableitung.", why: "Du hast die innere Funktion abgeschrieben.", tag: "v statt v′", short: "Ableiten.", row: 0 }, { term: "x", message: "Aus x² wird 2x; der Faktor vor x² bleibt.", why: "Der Faktor aus der Hochzahl fehlt.", tag: "Faktor fehlt", short: "(ax²)′ = 2ax.", row: 0 }])])], `In ${M(fxTex(f))}: Welche Ableitung hat der Klammerterm ${M(vTex)}?`, `v′(x) = ${mn(vpInp)}.`, [wl("Innere Ableitung", "Konstante fällt weg, x² → 2x.", `v'(x)=${fxTex(vp)}`)]);
  const s3 = step("Bilde die Ableitung von f.", [fLine(f, nm), dSlot(tf(fxInp(d), keys, tmis(f, 4, ["inner", "exp-keep", "outer-at-inner"], {})), nm)], `In ${M(fxTex(f))}: Welche Hochzahl kommt nach vorn, und welcher Faktor bleibt davor?`, dText(f, nm), workedDeriv(f, nm));
  s2.hintRetry = `Die Zahl ${t(v[0])} fällt weg. Die Hochzahl 2 kommt als Faktor nach vorn.`;
  s3.hintRetry = `Zuerst die äußere Potenz: ${cc === 1 ? "" : `${qText(cc, "frac")} · `}${n} · ${M(`\\left(${vTex}\\right)^{${n - 1}}`)}. Danach kommen die Faktoren von v′ dazu.`;
  return clampRows({ context: `kette2 ${kind}`, steps: [s1, s2, s3] });
}

function schritteL3(rng: Rng): Draft {
  const nm = fname(rng);
  const kind = pick(rng, ["inv", "negpow", "sqrt", "sqrt2"] as const);
  let f: Fx, uTex: string, kinds: string[] = ["inner", "exp-keep", "outer-at-inner"];
  let u: string, wrongU: string[];
  if (kind === "inv") {
    const a = pick(rng, [2, 3, 4, -1, -2, 5]), b = pick(rng, [-3, -2, -1, 1, 2, 3, 5]);
    f = fx(tOf("pow", 1, [b, 0, a], { n: -1 }));
    u = "\\frac{1}{z}"; wrongU = ["z^{2}", "\\sqrt{z}", "z"];
  } else if (kind === "negpow") {
    const p = pick(rng, [5, 6, 10, 15, 3, 4]), q = pick(rng, [1, 2, 3, -1]);
    const nn = pick(rng, [-2, -3]);
    f = fx(tOf("pow", 1, [0, p, -q], { n: nn }));
    u = `z^{${nn}}`; wrongU = ["z^{2}", "\\frac{1}{z^{2}}".replace("2", String(-nn === 2 ? 3 : 2)), "z"];
    kinds = ["inner", "exp-keep"];
  } else if (kind === "sqrt") {
    const a = pick(rng, [1, 2, 3, 4, 5, 8]);
    f = fx(tOf("pow", 1, [a, 0, 1], { n: 0.5 }));
    u = "\\sqrt{z}"; wrongU = ["z^{2}", "\\frac{1}{z}", "z"];
    kinds = ["inner", "outer-at-inner"];
  } else {
    const [aa, bb] = retry(() => { const q = pick(rng, [4, 5, 9, 10, 16]), w = pick(rng, [1, 2, 3]); return q >= 2 * w ? [q, w] : null; });
    f = fx(tOf("pow", 1, [aa, 0, -bb], { n: 0.5 }));
    u = "\\sqrt{z}"; wrongU = ["z^{2}", "\\frac{1}{z}", "z"];
    kinds = ["inner", "outer-at-inner"];
  }
  uTex = u;
  const d = dFx(f);
  const keys = { ...KEY_R, vars: ["x"] };
  const s1 = step("Wie lautet die äußere Funktion u(z)?", [fLine(f, nm), mcq(rng, M(`u(z)=${uTex}`), wrongU.map((w): Opt => ({ text: M(`u(z)=${w}`), message: "Was passiert zuletzt mit dem Klammerterm? Schreibe ihn als Potenz.", why: "1/z = z⁻¹ und √z = z^(1/2).", tag: "falsche äußere Funktion", short: "Als Potenz schreiben.", row: 0 })), 4)], `In ${M(fxTex(f))}: Welche Rechnung steht ganz außen, als Potenz geschrieben?`, `u(z) = ${mn(uTex.replace(/\\frac\{1\}\{z\}/, "1/z").replace(/\\sqrt\{z\}/, "√z").replace(/\^\{(-?\d+)\}/, "^$1"))}.`, [wl("Äußere Funktion", "Die äußere Funktion wird auf den Klammerterm angewendet.", `${nm}(x)=u(v(x)),\\quad u(z)=${uTex}`)]);
  const s2 = step("Bilde die Ableitung von f.", [fLine(f, nm), dSlot(tf(fxInp(d), keys, tmis(f, 4, kinds, {})), nm)], `In ${M(fxTex(f))}: Äußere Ableitung als Potenz, dann mal innere Ableitung. Welche Hochzahl entsteht?`, dText(f, nm), workedDeriv(f, nm));
  return clampRows({ context: `kette3 ${kind}`, steps: [s1, s2] });
}

function schritte(level: Level, rng: Rng): Draft { return level === 1 ? schritteL1(rng) : level === 2 ? schritteL2(rng) : schritteL3(rng); }

// ===========================================================================
// kette-e-sin-cos

function esc(level: Level, rng: Rng): Draft {
  const nm = fname(rng);
  let f: Fx, v: number[];
  if (level === 1) {
    const u = pick(rng, ["exp", "sin", "cos", "exp"] as const);
    const m = pick(rng, [2, 2, 3, 4]);
    v = [pick(rng, [0, 0, 1, -1, 2, -2]), ...new Array(m - 1).fill(0), 1];
    f = fx(tOf(u, 1, v));
  } else if (level === 2) {
    const u = pick(rng, ["exp", "sin", "cos"] as const);
    const m = pick(rng, [2, 3]);
    const a = pick(rng, [2, 3, 4, -1, -2, 5]);
    const cc = pick(rng, [1, 2, 3, -1, 0.5]);
    v = [0, ...new Array(m - 1).fill(0), a];
    f = fx(tOf(u, cc, v));
  } else {
    const kind = pick(rng, ["gauss", "shift", "cube", "sinq"] as const);
    const u = pick(rng, ["exp", "sin", "cos"] as const);
    if (kind === "gauss") { v = [0, 0, pick(rng, [-0.5, -1, -0.25, -2])]; f = fx(tOf("exp", pick(rng, [1, 2, 0.5]), v)); }
    else if (kind === "shift") { const b = pick(rng, [-4, -2, 2, 3, -6, 4]); v = [0, b, 1]; f = fx(tOf(u, 1, v)); }
    else if (kind === "cube") { v = [pick(rng, [-1, 1, 2, -2]), 0, 0, pick(rng, [1, 2, -1])]; f = fx(tOf(u, 1, v)); }
    else { const b = pick(rng, [-4, -2, 2, 3, 1]); v = [pick(rng, [-1, 0, 1, 2]), b, pick(rng, [1, 2, -1])]; f = fx(tOf(u, 1, v)); }
  }
  const vp = fx(tPolyOf(1, pDerive(v)));
  const d = dFx(f);
  const vpInp = fxInp(vp);
  const keys = { ...UNI, vars: ["x"] };
  const s1 = step("Wie lautet die Ableitung der inneren Funktion?", [fLine(f, nm), slotMath(`v'(x)=\\slot{0}`, [tf(vpInp, keys, [{ term: fxInp(fx(tPolyOf(1, v))), message: "Das ist v(x) selbst. Gesucht ist die Ableitung.", why: "Du hast das Argument abgeschrieben.", tag: "v statt v′", short: "Ableiten.", row: 0 }])])], `In ${M(fxTex(f))} steht innen ${M(innerTex(v))}: Welche Ableitung hat dieser Teil?`, `v′(x) = ${mn(vpInp)}.`, [wl("Innere Ableitung", `Die innere Funktion ist ${M(`v(x)=${innerTex(v)}`)}.`, `v(x)=${innerTex(v)}\\ \\Rightarrow\\ v'(x)=${fxTex(vp)}`)]);
  const s2 = step("Bilde die Ableitung von f.", [fLine(f, nm), dSlot(tf(fxInp(d), keys, tmis(f, 4, ["inner", "exp-derived", "arg-derived", "sign", "sin-keep", "cos-keep"], {})), nm)], `In ${M(fxTex(f))}: Bleibt das Argument stehen, und welcher Faktor kommt davor?`, dText(f, nm), workedDeriv(f, nm));
  return clampRows({ context: `esc${level}`, steps: [s1, s2] });
}

// ===========================================================================
// kette-mehrfach

interface MFam { f: T.E; v: T.E; uTex: string; uOpts: string[] }
const a1 = (rng: Rng) => pick(rng, [-3, -2, -1, 1, 2, 3]);
const lin = (k: number): T.E => (k === 1 ? T.X : T.sc(k, T.X));

function mfam(level: Level, rng: Rng): MFam {
  if (level === 1) {
    const n = pick(rng, [2, 3]);
    const inner = pick(rng, ["exp", "sin", "cos"] as const);
    const a = a1(rng);
    const v = T.add(inner === "exp" ? T.exp(T.X) : inner === "sin" ? T.sin(T.X) : T.cos(T.X), T.c(a));
    return { f: T.pow(v, n), v, uTex: `z^{${n}}`, uOpts: [`z^{${n === 2 ? 3 : 2}}`, `z${a < 0 ? a : "+" + a}`, `${EX}^{z}`] };
  }
  if (level === 2) {
    const k = pick(rng, [2, 3, 0.5, -1, -2, 4]);
    const kind = pick(rng, ["e-sin", "e-cos", "sin-e", "cos-e", "sin-pow", "cos-pow"] as const);
    const kx = lin(k);
    switch (kind) {
      case "e-sin": return { f: T.exp(T.sin(kx)), v: T.sin(kx), uTex: `${EX}^{z}`, uOpts: ["\\sin(z)", "z^{2}", "\\cos(z)"] };
      case "e-cos": return { f: T.exp(T.cos(kx)), v: T.cos(kx), uTex: `${EX}^{z}`, uOpts: ["\\cos(z)", "z^{2}", "\\sin(z)"] };
      case "sin-e": return { f: T.sin(T.exp(kx)), v: T.exp(kx), uTex: "\\sin(z)", uOpts: [`${EX}^{z}`, "\\cos(z)", "z^{2}"] };
      case "cos-e": return { f: T.cos(T.exp(kx)), v: T.exp(kx), uTex: "\\cos(z)", uOpts: [`${EX}^{z}`, "\\sin(z)", "z^{2}"] };
      case "sin-pow": { const n = pick(rng, [2, 3]); return { f: T.pow(T.sin(kx), n), v: T.sin(kx), uTex: `z^{${n}}`, uOpts: ["\\sin(z)", `${EX}^{z}`, `z^{${n === 2 ? 3 : 2}}`] }; }
      default: { const n = pick(rng, [2, 3]); return { f: T.pow(T.cos(kx), n), v: T.cos(kx), uTex: `z^{${n}}`, uOpts: ["\\cos(z)", `${EX}^{z}`, `z^{${n === 2 ? 3 : 2}}`] }; }
    }
  }
  const kind = pick(rng, ["sin-e2", "cos-e2", "pow-cos", "pow-sin", "e-poly", "sin-mix"] as const);
  const m = pick(rng, [2, 3]);
  const kk = pick(rng, [1, 1, 2, -1]);
  const xm = kk === 1 ? T.pow(T.X, m) : T.sc(kk, T.pow(T.X, m));
  switch (kind) {
    case "sin-e2": return { f: T.sin(T.exp(xm)), v: T.exp(xm), uTex: "\\sin(z)", uOpts: [`${EX}^{z}`, "\\cos(z)", "z^{2}"] };
    case "cos-e2": return { f: T.cos(T.exp(xm)), v: T.exp(xm), uTex: "\\cos(z)", uOpts: [`${EX}^{z}`, "\\sin(z)", "z^{2}"] };
    case "pow-cos": return { f: T.pow(T.add(T.X, T.cos(xm)), 2), v: T.add(T.X, T.cos(xm)), uTex: "z^{2}", uOpts: ["\\cos(z)", `${EX}^{z}`, "z^{3}"] };
    case "pow-sin": return { f: T.pow(T.add(T.X, T.sin(xm)), 2), v: T.add(T.X, T.sin(xm)), uTex: "z^{2}", uOpts: ["\\sin(z)", `${EX}^{z}`, "z^{3}"] };
    case "e-poly": { const b = pick(rng, [1, 2, 3, -1]); return { f: T.exp(T.pow(T.add(xm, T.c(b)), 2)), v: T.pow(T.add(xm, T.c(b)), 2), uTex: `${EX}^{z}`, uOpts: ["z^{2}", "\\sin(z)", `${EX}^{x}`] }; }
    default: { const k = pick(rng, [2, 3]); return { f: T.sin(T.add(T.exp(lin(k)), T.X)), v: T.add(T.exp(lin(k)), T.X), uTex: "\\sin(z)", uOpts: [`${EX}^{z}`, "z^{2}", "\\cos(z)"] }; }
  }
}

function mehrfach(level: Level, rng: Rng): Draft {
  const nm = fname(rng);
  const fam = retry(() => { const x = mfam(level, rng); return Number.isFinite(T.ev(x.f, 0.7)) ? x : null; });
  const dF = T.dS(fam.f);
  const dV = T.dS(fam.v);
  const keys = { ...UNI, vars: ["x"] };
  const fl = `${nm}(x)=${T.eTex(fam.f)}`;
  const uOpts = [...new Set(fam.uOpts)].filter((o) => o !== fam.uTex);
  const s1 = step("Wie lautet die äußere Funktion u(z)?", [mathLine(fl), mcq(rng, M(`u(z)=${fam.uTex}`), uOpts.map((w): Opt => ({ text: M(`u(z)=${w}`), message: "Die äußere Funktion wird zuletzt berechnet: Welche Rechnung steht ganz außen?", why: "Setze gedanklich x ein: Die letzte Rechnung ist die äußere Funktion.", tag: "falsche äußere Funktion", short: "Zuletzt berechnet = außen.", row: 0 })), 4)], `In ${M(fl)}: Welche Rechnung machst du zuletzt?`, `u(z) = ${fam.uTex.replace(/\\mathrm\{e\}\^\{z\}/, "e^z").replace(/\\sin\(z\)/, "sin(z)").replace(/\\cos\(z\)/, "cos(z)").replace(/\^\{(\d)\}/, "^$1")}.`, [wl("Äußere Funktion", `Die äußere Funktion ist ${M(`u(z)=${fam.uTex}`)}, die innere v(x) = ${M(T.eTex(fam.v))}.`, `${nm}(x)=u\\bigl(\\underbrace{${T.eTex(fam.v)}}_{v(x)}\\bigr)`)]);
  const vWrongs = [T.simp(T.D(fam.v, 0, 0)), fam.v].map((e) => T.eInp(e)).filter((x) => x !== T.eInp(dV));
  const s2 = step("Wie lautet die Ableitung v′(x) der inneren Funktion?", [mathLine(`v(x)=${T.eTex(fam.v)}`), slotMath("v'(x)=\\slot{0}", [tf(T.eInp(dV), keys, [...new Set(vWrongs)].slice(0, 2).map((term, i) => ({ term, message: (i === 0 && level > 1) ? "Die innere Funktion von v hat auch eine Ableitung: Sie kommt als Faktor dazu." : "Das ist v(x) selbst. Gesucht ist v′(x).", why: (i === 0 && level > 1) ? "v ist selbst verkettet: Kettenregel noch einmal." : "Du hast v abgeschrieben.", tag: (i === 0 && level > 1) ? "innerster Faktor fehlt" : "v statt v′", short: (i === 0 && level > 1) ? "Auch v ist verkettet." : "Ableiten.", row: 0 })))])], (level === 1 ? `In ${M(`v(x)=${T.eTex(fam.v)}`)}: Welche Ableitung hat die Summe, und was fällt weg?` : `In ${M(`v(x)=${T.eTex(fam.v)}`)}: Welche Kette steckt in v, und was kommt als Faktor dazu?`), `v′(x) = ${mn(T.eInp(dV))}.`, [wl("Innere Ableitung", level === 1 ? "v ist eine Summe: Summenregel, die Konstante fällt weg." : "Auch v wird mit der Kettenregel abgeleitet.", `v'(x)=${T.eTex(dV)}`)]);
  const wrongF = [T.simp(T.D(fam.f, 0, 0)), T.simp(T.D(fam.f, 0, 1))].map((e) => T.eInp(e)).filter((x) => x !== T.eInp(dF));
  const s3 = step("Bilde die Ableitung von f.", [mathLine(fl), slotMath(`${nm}'(x)=\\slot{0}`, [tf(T.eInp(dF), keys, [...new Set(wrongF)].slice(0, 3).map((term, i) => ({ term, message: i === 0 ? "Die Ableitung der inneren Funktion fehlt." : "Die innerste Ableitung wird auch gebraucht.", why: i === 0 ? "f′ = u′(v(x)) · v′(x): beide Faktoren." : "v′ ist selbst ein Produkt aus mehreren Faktoren.", tag: i === 0 ? "innere Ableitung fehlt" : "innerster Faktor fehlt", short: "u′(v) · v′ vollständig.", row: 0 })))])], `In ${M(fl)}: Multipliziere die äußere Ableitung an v(x) mit v′(x) aus Schritt 2.`, `${nm}′(x) = ${mn(T.eInp(dF))}.`, [wl("Kettenregel", "Äußere Ableitung an der Stelle v(x), mal v′(x).", `\\begin{aligned}${nm}(x)&=${T.eTex(fam.f)}\\\\${nm}'(x)&=${T.eTex(dF)}\\end{aligned}`)]);
  return clampRows({ context: `mehr${level}`, steps: [s1, s2, s3] });
}

// ===========================================================================
// kette-stelle-tangente

function stelleL1(rng: Rng): Draft {
  const nm = fname(rng);
  const n = pick(rng, [2, 3, 4]);
  const x0 = pick(rng, [-3, -2, -1, 1, 2, 3]);
  const z = pick(rng, [-1, 1, 2, 3]);
  const a = z - x0 * x0;
  const v = [a, 0, 1];
  const f = fx(tOf("pow", 1, v, { n }));
  const up = n * z ** (n - 1);
  const vp = 2 * x0;
  const fp = up * vp;
  const mis = (value: number, msg: string, why: string, code: string, tag: string) => mk(value, msg, why, code, { tag, row: 0 });
  const mk4 = (value: number, msg: string, why: string, code: string, tag: string) => mis(value, msg, why, code, tag);
  const g = (answer: number, ms: ReturnType<typeof mk>[]) => num(answer, { signed: true, decimal: true, width: 5, mistakes: ms });
  const s1 = step(`Berechne v(${t(x0)}) für die innere Funktion ${M(`v(x)=${innerTex(v)}`)}.`, [fLine(f, nm), { t: "text", parts: [`v(${t(x0)}) = `, g(z, [mk4(rq(z ** n), "Das ist schon f(x₀). Gesucht ist erst v(x₀).", "Du hast die Hochzahl der Klammer mit angewendet.", "stelle.f-statt-v", "zu weit gerechnet")])] }], `In ${M(`v(x)=${innerTex(v)}`)} steht x₀ = ${t(x0)}: Welchen Wert hat v(x₀)?`, `v(${t(x0)}) = ${t(z)}.`, [wl("Einsetzen", "Die innere Funktion an der Stelle x₀.", `v(${qTex(x0)})=${x0 < 0 ? `(${x0})` : x0}^{2}${a === 0 ? "" : a < 0 ? a : "+" + a}=${qTex(z)}`)]);
  const s2 = step("Wie groß ist die äußere Ableitung u′(v(x₀))? Es gilt u′(z) = " + n + "z" + (n - 1 === 1 ? "" : n - 1 === 2 ? "²" : "³") + ".", [fLine(f, nm), { t: "text", parts: [`u′(${t(z)}) = `, g(up, [mk4(rq(n * z), "Die Hochzahl der äußeren Ableitung ist n − 1.", "Du hast die Hochzahl nicht um 1 verringert.", "stelle.hochzahl", "Hochzahl")])] }], `In u′(z) = ${M(`${n}z${n - 1 === 1 ? "" : `^{${n - 1}}`}`)}: Setze z = ${t(z)} ein. Welcher Wert entsteht?`, `u′(${t(z)}) = ${t(up)}.`, [wl("Äußere Ableitung", `Die äußere Ableitung wird an der Stelle z = v(x₀) = ${t(z)} berechnet.`, `u'(${qTex(z)})=${n}\\cdot ${z < 0 ? `(${z})` : z}${n - 1 === 1 ? "" : `^{${n - 1}}`}=${qTex(up)}`)]);
  const s3 = step("Berechne v′(x₀).", [fLine(f, nm), { t: "text", parts: [`v′(${t(x0)}) = `, g(vp, [mk4(x0, "Die Ableitung von x² ist 2x.", "Der Faktor 2 fehlt.", "stelle.vprime-faktor", "Faktor 2 fehlt")])] }], `In ${M(`v(x)=${innerTex(v)}`)}: Welche Ableitung hat v, und welcher Wert folgt bei x₀ = ${t(x0)}?`, `v′(${t(x0)}) = ${t(vp)}.`, [wl("Innere Ableitung", "v′(x) = 2x, an der Stelle x₀.", `v'(${qTex(x0)})=2\\cdot ${x0 < 0 ? `(${x0})` : x0}=${qTex(vp)}`)]);
  const s4 = step(`Berechne die Steigung ${nm}′(${t(x0)}).`, [fLine(f, nm), { t: "text", parts: [`${nm}′(${t(x0)}) = `, g(fp, [mk4(up, "Die innere Ableitung gehört noch dazu.", "Du hast nur u′(v(x₀)) angegeben.", "stelle.nur-aussen", "innere Ableitung fehlt"), mk4(vp, "Die äußere Ableitung gehört noch dazu.", "Du hast nur v′(x₀) angegeben.", "stelle.nur-innen", "äußere Ableitung fehlt")])] }], `In ${M(fxTex(f))}: Welche beiden Faktoren ergeben zusammen f′(${t(x0)})?`, `${nm}′(${t(x0)}) = ${t(fp)}.`, [wl("Kettenregel", "Beide Teile multiplizieren.", `${nm}'(${qTex(x0)})=${qTex(up)}\\cdot ${vp < 0 ? `(${vp})` : vp}=${qTex(fp)}`)]);
  const vSub = `${x0 < 0 ? `(${qTex(x0)})` : qTex(x0)}^{2}${a === 0 ? "" : a < 0 ? qTex(a) : "+" + qTex(a)}`;
  s1.hintRetry = `Setze ${t(x0)} in ${M(`v(x)=${innerTex(v)}`)} ein: ${M(`v(${qTex(x0)})=${vSub}`)}.`;
  s2.hintRetry = `Setze z = ${t(z)} in u′(z) = ${M(`${n}z${n - 1 === 1 ? "" : `^{${n - 1}}`}`)} ein: ${M(`u′(${t(z)})=${n}\\cdot ${z < 0 ? `(${qTex(z)})` : qTex(z)}${n - 1 === 1 ? "" : `^{${n - 1}}`}`)}.`;
  s3.hintRetry = `Leite zuerst ab: v′(x) = 2x. Setze dann ${t(x0)} ein.`;
  s4.hintRetry = `Multipliziere die Werte aus Schritt 2 und 3: ${M(`${t(up)} \\cdot ${vp < 0 ? `(${t(vp)})` : t(vp)}`)}.`;
  return clampRows({ context: `stelle1 n=${n}`, steps: [s1, s2, s3, s4] });
}

function stelleL2(rng: Rng): Draft {
  const nm = fname(rng);
  const p = pick(rng, [1, 1, -1, 2]);
  const x0 = pick(rng, [-2, -1, 1, 2]);
  const z = pick(rng, [0, 1]);
  const a = z - p * x0 * x0;
  const v = [a, 0, p];
  const cc = pick(rng, [1, 1, 2, 3, -1]);
  const f = fx(tOf("exp", cc, v));
  const vp = 2 * p * x0;
  const fz = eConst(cc, z);
  const m = eConst(cc * vp, z);
  const b = eConst(cc * (1 - vp * x0), z);
  const keys = { ...KEY_E, vars: ["x"] };
  const lineInp = (() => { const mi = m.inp === "1" ? "x" : m.inp === "-1" ? "-x" : /^-?\d+$/.test(m.inp) ? m.inp + "x" : `(${m.inp})x`; return mi + (b.tex === "0" ? "" : (b.inp.startsWith("-") ? "" : "+") + b.inp); })();
  const lineT = (() => { const mi = m.tex === "1" ? "x" : m.tex === "-1" ? "-x" : /^-?\d+$/.test(m.tex) ? m.tex + "x" : `\\left(${m.tex}\\right)x`; return mi + (b.tex === "0" ? "" : (b.tex.startsWith("-") ? "" : "+") + b.tex); })();
  const mi = (value: number, msg: string, why: string, code: string, tag: string) => mk(value, msg, why, code, { tag, row: 0 });
  const s1 = step(`Berechne v(${t(x0)}) für ${M(`v(x)=${innerTex(v)}`)}.`, [fLine(f, nm), { t: "text", parts: [`v(${t(x0)}) = `, num(z, { signed: true, decimal: true, width: 4, mistakes: [mi(rq(p * x0 * x0), "Die Zahl a gehört noch dazu.", "Du hast nur den x²-Teil berechnet.", "stelle.konstante", "Konstante vergessen")] })] }], `In ${M(`v(x)=${innerTex(v)}`)} steht x₀ = ${t(x0)}: Welchen Wert hat der Exponent?`, `v(${t(x0)}) = ${t(z)}.`, [wl("Einsetzen", "Exponent an der Stelle x₀.", `v(${qTex(x0)})=${qTex(z)}`)]);
  const s2 = step(`Wie groß ist u′(v(${t(x0)})) für u(z) = ${c1(cc)}e^z? Gib den exakten Wert an.`, [fLine(f, nm), { t: "text", parts: [`u′(${t(z)}) = `, tf(fz.inp, keys, [], { exact: true })] }], `In u′(z) = ${M(`${c1(cc)}e^z`)}: Setze z = v(${t(x0)}) ein. Welcher Wert entsteht?`, `u′(${t(z)}) = ${mn(fz.inp)}.`, [wl("Äußere Ableitung", "u′(z) = c · e^z an der Stelle z = v(x₀).", `u'(${qTex(z)})=${fz.tex}`)]);
  const s3 = step("Berechne v′(x₀).", [fLine(f, nm), { t: "text", parts: [`v′(${t(x0)}) = `, num(vp, { signed: true, decimal: true, width: 4, mistakes: [mi(rq(2 * x0), "Der Faktor vor x² gehört zur Ableitung.", "Du hast den Faktor vor x² vergessen.", "stelle.faktor-p", "Faktor fehlt")].filter((x) => x.value !== vp) })] }], `In ${M(`v(x)=${innerTex(v)}`)}: Welche Ableitung hat der Exponent?`, `v′(${t(x0)}) = ${t(vp)}.`, [wl("Innere Ableitung", "Exponent ableiten, x₀ einsetzen.", `v'(x)=${qTex(2 * p)}x\\ \\Rightarrow\\ v'(${qTex(x0)})=${qTex(vp)}`)]);
  const s4 = step(`Berechne ${nm}′(${t(x0)}) exakt.`, [fLine(f, nm), { t: "text", parts: [`${nm}′(${t(x0)}) = `, tf(m.inp, keys, [{ term: fz.inp, message: "Die innere Ableitung gehört noch dazu.", why: "Du hast nur u′(v(x₀)) angegeben.", tag: "innere Ableitung fehlt", short: "f′ = u′(v) · v′.", row: 0 }].filter(() => vp !== 1), { exact: true })] }], `In ${M(fxTex(f))}: Welche beiden Faktoren ergeben zusammen f′(${t(x0)})?`, `${nm}′(${t(x0)}) = ${mn(m.inp)}.`, [wl("Kettenregel", "Beide Teile multiplizieren.", `${nm}'(${qTex(x0)})=${fz.tex}\\cdot ${vp < 0 ? `(${vp})` : vp}=${m.tex}`)]);
  const s5 = step("Gib die Gleichung der Tangente an.", [fLine(f, nm), { t: "text", parts: [`y = `, tf(lineInp, keys, [])] }], `Durch (${t(x0)} | ${M(fz.tex)}) mit Steigung ${M(m.tex)}: Wie lautet die Gerade?`, `y = ${mn(lineInp)}.`, [wl("Tangente", "Punkt-Steigungs-Form und zusammenfassen.", `y=${fz.tex}+${m.tex.startsWith("-") ? `\\left(${m.tex}\\right)` : m.tex}\\cdot\\left(x${x0 === 0 ? "" : x0 < 0 ? `+${-x0}` : `-${x0}`}\\right)=${lineT}`)]);
  s2.hintRetry = `Setze z = ${t(z)} in u′(z) = ${M(`${c1(cc)}e^z`)} ein: ${M(`${c1(cc)}e^{${t(z)}}`)}.`;
  s3.hintRetry = `Leite zuerst ab: v′(x) = ${M(`${qTex(2 * p)}x`)}. Setze dann ${t(x0)} ein.`;
  s4.hintRetry = `Multipliziere u′(v(x₀)) aus Schritt 2 mit v′(x₀) aus Schritt 3.`;
  s5.hintRetry = `Setze Berührpunkt und Steigung in die Punkt-Steigungs-Form ein: ${M(`y=${fz.tex}+${m.tex.startsWith("-") ? `\\left(${m.tex}\\right)` : m.tex}\\left(x${x0 === 0 ? "" : x0 < 0 ? `+${-x0}` : `-${x0}`}\\right)`)}.`;
  void exNum;
  return clampRows({ context: `stelle2 z=${z}`, steps: [s1, s2, s3, s4, s5] });
}
const c1 = (c: number) => (c === 1 ? "" : c === -1 ? "−" : qInp(c).replace(/-/g, "−"));

function stelleL3(rng: Rng): Draft {
  const nm = fname(rng);
  const kind = pick(rng, ["inv", "sqrt"] as const);
  const x0 = pick(rng, [-3, -2, -1, 1, 2, 3]);
  const keys = { ...KEY_R, vars: ["x"] };
  const zs = kind === "inv" ? [1, 2, 4, 5] : [1, 4, 9];
  const z = pick(rng, zs.filter((q) => q - x0 * x0 !== 0 || true));
  const a = z - x0 * x0;
  const v = [a, 0, 1];
  const f = fx(tOf("pow", 1, v, { n: kind === "inv" ? -1 : 0.5 }));
  const up = kind === "inv" ? -1 / (z * z) : 1 / (2 * Math.sqrt(z));
  const vp = 2 * x0;
  const fp = up * vp;
  const f0 = kind === "inv" ? 1 / z : Math.sqrt(z);
  const upI = (() => { const q = fracStr(up); return q; })();
  const lineM = rq(fp), lineB = rq(f0 - fp * x0);
  const lineFx = fx(tPolyOf(1, [lineB, lineM]));
  const mi = (value: number, msg: string, why: string, code: string, tag: string) => ({ term: fracStr(value), message: msg, why, tag, short: msg, code, row: 0 });
  const s1 = step(`Berechne v(${t(x0)}) für ${M(`v(x)=${innerTex(v)}`)}.`, [fLine(f, nm), { t: "text", parts: [`v(${t(x0)}) = `, num(z, { signed: true, decimal: true, width: 4, mistakes: [mk(rq(a), "Die Zahl a ist nur ein Teil von v(x₀).", "Du hast x² vergessen.", "stelle.nur-a", { tag: "x² vergessen", row: 0 })] })] }], `In ${M(`v(x)=${innerTex(v)}`)} steht x₀ = ${t(x0)}: Welchen Wert hat v(x₀)?`, `v(${t(x0)}) = ${t(z)}.`, [wl("Einsetzen", "Innere Funktion an der Stelle x₀.", `v(${qTex(x0)})=${qTex(z)}`)]);
  const uName = kind === "inv" ? "u(z) = 1/z" : "u(z) = √z";
  const s2 = step(`Wie groß ist u′(v(${t(x0)})) für ${uName}?`, [fLine(f, nm), { t: "text", parts: [`u′(${t(z)}) = `, tf(upI, keys, kind === "inv" ? [mi(rq(-1 / z), "Die Ableitung von 1/z ist −1/z², nicht −1/z.", "Das Quadrat im Nenner fehlt.", "stelle.inv-quadrat", "Quadrat fehlt"), mi(1 / (z * z), "Prüfe das Vorzeichen: (1/z)′ = −1/z².", "Du hast das Minus vergessen.", "stelle.inv-minus", "Vorzeichen")] : [mi(rq(1 / Math.sqrt(z)), "Die Ableitung von √z ist 1/(2√z).", "Der Faktor 2 im Nenner fehlt.", "stelle.sqrt-zwei", "Faktor ½ fehlt")])] }], kind === "inv" ? `An der Stelle z = ${t(z)}: Welche Ableitung hat 1/z?` : `An der Stelle z = ${t(z)}: Welche Ableitung hat √z?`, `u′(${t(z)}) = ${mn(upI)}.`, [wl("Äußere Ableitung", "An der Stelle z = v(x₀).", kind === "inv" ? `u'(z)=-\\frac{1}{z^{2}}\\ \\Rightarrow\\ u'(${qTex(z)})=${texF(up)}` : `u'(z)=\\frac{1}{2\\sqrt{z}}\\ \\Rightarrow\\ u'(${qTex(z)})=${texF(up)}`)]);
  const s3 = step("Berechne v′(x₀).", [fLine(f, nm), { t: "text", parts: [`v′(${t(x0)}) = `, num(vp, { signed: true, decimal: true, width: 4, mistakes: [mk(x0, "Die Ableitung von x² ist 2x.", "Der Faktor 2 fehlt.", "stelle.vp-zwei", { tag: "Faktor 2 fehlt", row: 0 })] })] }], `In ${M(`v(x)=${innerTex(v)}`)}: Welche Ableitung hat v, und welcher Wert folgt bei x₀ = ${t(x0)}?`, `v′(${t(x0)}) = ${t(vp)}.`, [wl("Innere Ableitung", "v′(x) = 2x an der Stelle x₀.", `v'(${qTex(x0)})=${qTex(vp)}`)]);
  const s4 = step(`Berechne die Steigung ${nm}′(${t(x0)}).`, [fLine(f, nm), { t: "text", parts: [`${nm}′(${t(x0)}) = `, tf(fracStr(fp), keys, [mi(up, "Die innere Ableitung gehört noch dazu.", "Du hast nur u′(v(x₀)) angegeben.", "stelle.nur-aussen2", "innere Ableitung fehlt")].filter((x) => x.term !== fracStr(fp)))] }], `In ${M(fxTex(f))}: Welche beiden Faktoren ergeben zusammen f′(${t(x0)})?`, `${nm}′(${t(x0)}) = ${mn(fracStr(fp))}.`, [wl("Kettenregel", "Beide Teile multiplizieren.", `${nm}'(${qTex(x0)})=${texF(up)}\\cdot ${vp < 0 ? `(${vp})` : vp}=${texF(fp)}`)]);
  const s5 = step("Gib die Gleichung der Tangente an.", [fLine(f, nm), { t: "text", parts: [`y = `, tf(fxInp(lineFx), keys, [])] }], `Bei x₀ = ${t(x0)}: Berührpunkt aus Schritt 1, Steigung aus Schritt 4; wie lautet die Gerade?`, `y = ${mn(fxInp(lineFx))}.`, [wl("Tangente", "Punkt-Steigungs-Form und zusammenfassen.", `y=${texF(f0)}+${fp < 0 ? `\\left(${texF(fp)}\\right)` : texF(fp)}\\cdot\\left(x${x0 === 0 ? "" : x0 < 0 ? `+${-x0}` : `-${x0}`}\\right)=${fxTex(lineFx)}`)]);
  if (!(kind === "inv" && z === 1)) {
    const upSub = kind === "inv" ? `-\\frac{1}{${t(z)}^{2}}` : `\\frac{1}{2\\sqrt{${t(z)}}}`;
    s2.hintRetry = `Setze z = ${t(z)} in die Ableitung ein, also ${M(upSub)}.`;
  }
  s3.hintRetry = `Leite zuerst ab: v′(x) = 2x. Setze dann ${t(x0)} ein.`;
  s4.hintRetry = `Multipliziere u′(v(x₀)) aus Schritt 2 mit v′(x₀) aus Schritt 3.`;
  s5.hintRetry = `Setze Berührpunkt und Steigung in die Punkt-Steigungs-Form ein: ${M(`y=${texF(f0)}+${fp < 0 ? `\\left(${texF(fp)}\\right)` : texF(fp)}\\left(x${x0 === 0 ? "" : x0 < 0 ? `+${-x0}` : `-${x0}`}\\right)`)}.`;
  return clampRows({ context: `stelle3 ${kind}`, steps: [s1, s2, s3, s4, s5] });
}
function fracStr(v: number): string { return qInp(v, "frac"); }
function texF(v: number): string { return qTex(v, "frac"); }

function stelle(level: Level, rng: Rng): Draft { return level === 1 ? stelleL1(rng) : level === 2 ? stelleL2(rng) : stelleL3(rng); }

// ===========================================================================
// kette-fehlersuche

function kfam(level: Level, rng: Rng): Fam {
  const r = (list: number[]) => pick(rng, list);
  if (level === 1) {
    const type = pick(rng, ["pow", "pow", "x3"] as const);
    if (type === "pow") return { f: fx(tOf("pow", r([1, 1, 2, 3]), [r([1, -1, 2, 3, -2, 5, -3]), 0, r([1, 2, -1, 3])], { n: r([2, 3, 4]) })), kinds: ["inner", "exp-keep", "outer-at-inner"], key: "pow" };
    return { f: fx(tOf("pow", 1, [r([1, -1, 2, -2]), 0, 0, r([1, 2])], { n: r([2, 3])})), kinds: ["inner", "exp-keep", "outer-at-inner"], key: "x3" };
  }
  if (level === 2) {
    const type = pick(rng, ["e", "e", "cos", "sin"] as const);
    if (type === "e") return { f: fx(tOf("exp", r([1, 2, 3, -1, 0.5]), [0, 0, r([1, 2, -1, 3, -2])])), kinds: ["inner", "exp-derived", "exp-power-rule"], key: "e" };
    if (type === "cos") return { f: fx(tOf("cos", r([1, 2, -1]), [0, 0, r([1, 2, 3, 4, -1])])), kinds: ["inner", "arg-derived", "cos-keep", "sign"], key: "cos" };
    return { f: fx(tOf("sin", r([1, 2, 3, -1]), [0, 0, r([1, 2, 3, -1, 4])])), kinds: ["inner", "arg-derived", "sin-keep"], key: "sin" };
  }
  const type = pick(rng, ["sin3", "cos3", "sqrt", "negpow", "xe"] as const);
  if (type === "sin3") return { f: fx(tOf("sin", r([1, 2, -1]), [r([-1, 0, 1]), 0, 0, r([1, 2])])), kinds: ["inner", "arg-derived", "sin-keep", "sign"], key: "sin3" };
  if (type === "cos3") return { f: fx(tOf("cos", r([1, 2, -1]), [r([-1, 0, 1]), 0, r([1, 2, 3]), 0])), kinds: ["inner", "arg-derived", "cos-keep", "sign"], key: "cos2" };
  if (type === "sqrt") { const [a0, c0] = retry(() => { const q = r([1, 4, 9, 2]), w = r([-1, -2, 1]); return w > 0 || q >= 2 * -w ? [q, w] : null; }); return { f: fx(tOf("pow", 1, [a0, 0, c0], { n: 0.5 })), kinds: ["inner", "outer-at-inner"], key: "sqrt" }; }
  if (type === "negpow") return { f: fx(tOf("pow", r([1, 2, 3]), [r([1, 2, -1, 3]), 0, r([1, 2, 3])], { n: r([-1, -2]) })), kinds: ["inner", "exp-keep", "outer-at-inner"], key: "negpow" };
  return { f: fx(tOf("exp", 1, [0, r([-4, -2, 2, 3, -6]), 1])), kinds: ["inner", "exp-derived", "exp-power-rule"], key: "xe" };
}
function kfehler(level: Level, rng: Rng): Draft { return fehlerTask(level, rng, kfam, UNI); }

export const k12Kette: BlockDef[] = [
  { id: "kette-schritte", levels: ALL, generate: schritte },
  { id: "kette-e-sin-cos", levels: ALL, generate: esc },
  { id: "kette-mehrfach", levels: ALL, generate: mehrfach },
  { id: "kette-stelle-tangente", levels: ALL, generate: stelle },
  { id: "kette-fehlersuche", levels: ALL, generate: kfehler },
];

void coin; void pAt; void fxVal; void (null as unknown as Content); void KEY_T;
