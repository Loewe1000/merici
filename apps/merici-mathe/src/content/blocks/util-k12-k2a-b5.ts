// Jahrgang 12/13 · Kapitel 2, Streifzüge (Agent A): Die ln-Funktion und ihre Ableitung · Die Ableitung der Umkehrfunktion.
// Blöcke: lnfkt-graph-eigenschaften, lnfkt-ableitung, lnfkt-ableitung-nichtlinear [eA], umkehrabl-formel.

import type { BlockDef, Content, IntervalGap, Level, Rng } from "../types";
import {
  coin, coord, dFx, qText, eConst, fx, fxFn, fxFnOf, fxInp, fxTex, fxVal, innerTex, M, mcq, mk, mn, num, pick, pDerive, qInp, qTex, randInt, retry, rq, sample, shuffle, step, t, tExp, tLn, tOf, tPoly, tPolyOf, tPow, wl,
  type Draft, type Fx, type Opt,
} from "./util-k12-k2";
import { clampRows, KEY_E, KEY_L, KEY_R, dSlot, fLine, fname, mathLine, slotMath, tf, tmis, workedDeriv, dText } from "./util-k12-k2a";

const ALL: Level[] = [1, 2, 3];
const EX = "\\mathrm{e}";

// ===========================================================================
// lnfkt-graph-eigenschaften

function lnGraphL1(rng: Rng): Draft {
  const [fn, gn] = pick(rng, [["f", "g"], ["f", "g"], ["u", "v"], ["p", "q"]] as [string, string][]);
  const r = pick(rng, [-3, -2, -1, 1, 2, 3]);
  const dirExp = coin(rng);
  const xFirst = coin(rng);
  const ep = Math.exp(r);
  const big = ep > 8;
  const m = big ? 24 : 12;
  const lo = big ? -6 : -4;
  const win = { xMin: lo, xMax: m, yMin: lo, yMax: m, ...(big ? { xStep: 3, yStep: 3 } : {}) };
  const src: [number, number] = dirExp ? [r, ep] : [ep, r];
  const g = coord(win, { graphs: [{ fn: "exp(x)", label: fn, color: "accent" }, { fn: "ln(x)", label: gn, color: "coral" }, { fn: "x", dashed: true, color: "muted" }], points: [{ at: src, label: "P" }] });
  const ex = eConst(1, r);
  const keys = { ...KEY_E, vars: ["x"] };
  const where = dirExp ? `P liegt bei x = ${t(r)} auf dem Graphen von ${fn}(x) = eˣ.` : `P liegt auf dem Graphen von ${gn}(x) = ln(x) und hat die y-Koordinate ${t(r)}.`;
  // exakte Koordinate (e^r) und ganze Zahl (r) des Spiegelpunkts P′ = (y | x)
  const xNew = dirExp ? ex : null; // x-Koordinate von P′: e^r (exp→ln) bzw. r (ln→exp)
  const exactGap = (what: string) => tf(ex.inp, keys, [{ term: String(r), message: "Beim Spiegeln an y = x werden die Koordinaten vertauscht.", why: `Du hast ${what} von P übernommen.`, tag: "nicht vertauscht", short: "x und y tauschen.", row: 0 }, { term: eConst(1, -r).inp, message: "Prüfe das Vorzeichen im Exponenten.", why: `Es geht um e hoch ${t(r)}.`, tag: "Vorzeichen", short: "Exponent mit Vorzeichen.", row: 0 }], { exact: true });
  const intGap = () => num(r, { signed: true, decimal: true, width: 3, mistakes: [mk(rq(ep), "Das ist die andere Koordinate von P. Beim Spiegeln werden x und y vertauscht.", "Du hast die Koordinate nicht getauscht.", "lnfkt.nicht-getauscht", { tag: "nicht vertauscht", row: 0 }), mk(-r, "Prüfe das Vorzeichen.", "Beim Spiegeln ändert sich das Vorzeichen nicht.", "lnfkt.vorzeichen", { tag: "Vorzeichen", row: 0 })] });
  void xNew;
  const sx = step("Spiegele P an y = x. Wie lautet die x-Koordinate von P′?", [g, { t: "text", parts: [where + " x-Koordinate von P′: ", dirExp ? exactGap("die x-Koordinate") : intGap()] }], "Beim Spiegeln an y = x werden x- und y-Koordinate vertauscht.", dirExp ? `x-Koordinate von P′: ${mn(ex.inp)}.` : `x-Koordinate von P′: ${t(r)}.`, [wl("Spiegeln", "Spiegeln an y = x vertauscht die Koordinaten.", dirExp ? `P\\left(${qTex(r)}\\mid ${ex.tex}\\right)\\ \\longrightarrow\\ P'\\left(${ex.tex}\\mid ${qTex(r)}\\right)` : `P\\left(${ex.tex}\\mid ${qTex(r)}\\right)\\ \\longrightarrow\\ P'\\left(${qTex(r)}\\mid ${ex.tex}\\right)`)]);
  const sy = step("Wie lautet die y-Koordinate von P′?", [g, { t: "text", parts: ["y-Koordinate von P′: ", dirExp ? intGap() : exactGap("die y-Koordinate")] }], "P′ liegt auf dem anderen Graphen: Setze die x-Koordinate dort ein.", dirExp ? `y-Koordinate von P′: ${t(r)}.` : `y-Koordinate von P′: ${mn(ex.inp)}.`, [wl("Probe", dirExp ? "Die Umkehrfunktion von eˣ ist ln: ln(eʳ) = r." : "P′ liegt auf dem Graphen von eˣ: e^r.", dirExp ? `\\ln\\left(${ex.tex}\\right)=${qTex(r)}` : `${EX}^{${qTex(r)}}=${ex.tex}`)]);
  return clampRows({ context: `lng1 r=${r} ${dirExp}`, steps: xFirst ? [sx, sy] : [sy, sx] });
}

function lnGraphL2(rng: Rng): Draft {
  const nm = fname(rng);
  const kind = pick(rng, ["ln", "exp"] as const);
  let f: Fx, dom: string, rng_: string;
  let cW = 0;
  const ik = { reals: true, union: true } as const;
  if (kind === "ln") {
    const a = pick(rng, [-3, -2, -1, 0, 1, 2, 3]);
    const d = pick(rng, [0, 0, 1, -1, 2, -2]);
    f = fx(tLn(1, 1, a), tPolyOf(1, [d]));
    dom = a === 0 ? "]0; ∞[" : `]${qInp(-a)}; ∞[`;
    rng_ = "ℝ";
  } else {
    const a = pick(rng, [0, 0, 1, -1, 2, -2]);
    const c = pick(rng, [-3, -2, -1, 0, 1, 2, 3]);
    f = fx(tExp(1, 1, a), tPolyOf(1, [c]));
    dom = "ℝ";
    rng_ = `]${qInp(c)}; ∞[`;
    cW = c;
  }
  const d1 = (answer: string, mistakes: NonNullable<IntervalGap["mistakes"]>): IntervalGap => ({ gap: "interval", answer, ...ik, mistakes });
  const closed = dom.startsWith("]") && dom !== "ℝ" ? dom.replace("]", "[") : "";
  const s1 = step(`Gib den Definitionsbereich von ${nm} an.`, [fLine(f, nm), { t: "text", parts: ["D = ", d1(dom, [...(closed ? [{ interval: closed, message: "Der Randpunkt gehört nicht dazu: Das Argument von ln muss größer als 0 sein.", why: "ln(0) gibt es nicht.", tag: "Rand dabei", short: "ln nur für positive Argumente.", row: 0 }] : []), ...(kind === "ln" && dom !== "]0; ∞[" ? [{ interval: "]0; ∞[", message: "Das Argument von ln ist hier x + a, nicht nur x.", why: "Das Argument muss größer als 0 sein.", tag: "Verschiebung vergessen", short: "Argument > 0 ansetzen.", row: 0 }] : []), ...(kind === "exp" ? [{ interval: "]0; ∞[", message: "eˣ ist für jede Zahl x definiert.", why: "Es gibt keine Einschränkung für den Exponenten.", tag: "Definitionsbereich", short: "D = ℝ.", row: 0 }] : [])])] }], kind === "ln" ? "Das Argument von ln muss positiv sein." : "Welche Zahlen darf man in eˣ einsetzen?", `D = ${dom}.`, [wl("Definitionsbereich", kind === "ln" ? "ln ist nur für positive Argumente definiert." : "Die e-Funktion ist für alle reellen Zahlen definiert.", kind === "ln" ? ((f[0].v[0] ?? 0) === 0 ? "x>0" : `x${(f[0].v[0] ?? 0) > 0 ? "+" : ""}${f[0].v[0]}>0\\ \\Rightarrow\\ x>${qTex(-(f[0].v[0] ?? 0))}`) : `D=\\mathbb{R}`)]);
  const closedW = rng_.startsWith("]") && rng_ !== "ℝ" ? rng_.replace("]", "[") : "";
  const s2 = step(`Gib den Wertebereich von ${nm} an.`, [fLine(f, nm), { t: "text", parts: ["W = ", d1(rng_, [...(closedW ? [{ interval: closedW, message: "Die Funktionswerte kommen dem Wert beliebig nahe, erreichen ihn aber nie.", why: "Die Asymptote wird nicht erreicht.", tag: "Rand dabei", short: "Asymptote wird nicht erreicht.", row: 0 }] : []), ...(kind === "exp" && rng_ !== "]0; ∞[" ? [{ interval: "]0; ∞[", message: "Die Konstante verschiebt den Wertebereich nach oben bzw. unten.", why: "Die Asymptote liegt bei y = c.", tag: "Verschiebung vergessen", short: "W beginnt bei der Asymptote.", row: 0 }] : []), ...(kind === "ln" ? [{ interval: "]0; ∞[", message: "ln nimmt auch negative Werte an.", why: "ln(x) < 0 für 0 < x < 1.", tag: "Wertebereich", short: "W = ℝ.", row: 0 }] : [])])] }], kind === "ln" ? "Wie weit reichen die Werte von ln nach oben und unten?" : "Welche Werte nimmt eˣ an? Dann die Verschiebung beachten.", `W = ${rng_}.`, [wl("Wertebereich", kind === "ln" ? "ln(x) nimmt jeden reellen Wert an." : "eˣ ist immer positiv; die Konstante verschiebt den Wertebereich.", kind === "ln" ? "W=\\mathbb{R}" : `W=\\left]${qTex(cW)};\\infty\\right[`)]);
  return clampRows({ context: `lng2 ${kind}`, steps: [s1, s2] });
}

function lnGraphL3(rng: Rng): Draft {
  const nm = fname(rng);
  const a = pick(rng, [-2, -1, 1, 2, 3]);
  const sg = (x: number) => (x < 0 ? `(${x})` : String(x));
  const right = { fn: `ln(x+${sg(a)})`, tex: `\\ln(x${a < 0 ? a : "+" + a})`, ok: true, msg: "" };
  const wrongs = [
    { fn: `ln(x+${sg(-a)})`, tex: "", ok: false, msg: "Hier ist die Verschiebung in die falsche Richtung: ln(x + a) wird um a nach links geschoben." },
    { fn: `ln(x)+${sg(a)}`, tex: "", ok: false, msg: "Die Zahl a steht im Argument: Das verschiebt in x-Richtung, nicht nach oben." },
    { fn: `-ln(x+${sg(a)})`, tex: "", ok: false, msg: "Der Graph ist an der x-Achse gespiegelt: Vor ln steht kein Minus." },
    { fn: `exp(x+${sg(a)})`, tex: "", ok: false, msg: "Das ist eine Exponentialfunktion: ln ist die Umkehrfunktion davon." },
  ];
  const take = shuffle(rng, wrongs).slice(0, 3);
  const all = shuffle(rng, [right, ...take]);
  const win = { xMin: -5, xMax: 8, yMin: -4, yMax: 5 };
  const letters = ["A", "B", "C", "D"];
  const ch: Content = {
    t: "choice", options: letters, answer: [all.findIndex((x) => x.ok)],
    cards: all.map((x) => coord(win, { graphs: [{ fn: x.fn }] })),
    mistakes: all.flatMap((x, i) => (x.ok ? [] : [{ option: i, message: x.msg, why: "Wo liegt die senkrechte Asymptote? Sie liegt dort, wo das Argument von ln gleich 0 ist.", tag: "falscher Graph", short: "Asymptote bei x = −a.", row: 0 }])),
  };
  const s1 = step(`Welcher Graph gehört zu ${M(`${nm}(x)=${right.tex}`)}?`, [ch], "Wo ist das Argument von ln gleich 0? Dort liegt die senkrechte Asymptote.", `Passend ist Graph ${letters[all.findIndex((x) => x.ok)]}.`, [wl("Asymptote", `ln(x + a) ist nur für x > −a definiert; bei x = ${t(-a)} liegt die senkrechte Asymptote.`, `x${a < 0 ? a : "+" + a}>0\\ \\Rightarrow\\ x>${qTex(-a)}`)]);
  const cv = pick(rng, [-2, -1, 1, 2, 3, 4]);
  const ex = eConst(1, cv);
  const s2 = step(`Löse die Gleichung ln(x) = ${t(cv)}.`, [{ t: "text", parts: [`ln(x) = ${t(cv)}  ⇒  x = `, tf(ex.inp, { ...KEY_E, ln: true, vars: ["x"] }, [{ term: String(cv), message: "ln(x) = c bedeutet x = e hoch c, nicht x = c.", why: "ln ist die Umkehrfunktion von eˣ.", tag: "ln weggelassen", short: "x = e^c.", row: 0 }, { term: eConst(1, -cv).inp, message: "Prüfe das Vorzeichen im Exponenten.", why: "ln(x) = c heißt x = e^c.", tag: "Vorzeichen", short: "x = e^c.", row: 0 }], { exact: true })] }], "ln und eˣ heben sich auf: Wende auf beide Seiten e hoch an.", `x = ${mn(ex.inp)}.`, [wl("Umkehren", "Auf beide Seiten e^(…) anwenden.", `\\ln(x)=${qTex(cv)}\\ \\Rightarrow\\ x=${EX}^{${qTex(cv)}}=${ex.tex}`)]);
  s2.hintRetry = `Auf beiden Seiten steht dann ${M(`${EX}^{\\ln(x)}=${EX}^{${t(cv)}}`)}.`;
  return clampRows({ context: `lng3 a=${a}`, steps: [s1, s2] });
}

function lnGraph(level: Level, rng: Rng): Draft { return level === 1 ? lnGraphL1(rng) : level === 2 ? lnGraphL2(rng) : lnGraphL3(rng); }

// ===========================================================================
// lnfkt-ableitung

function lnAbL1(rng: Rng): Draft {
  const nm = fname(rng);
  const c = pick(rng, [1, 2, 3, 4, -1, 0.5, 5]);
  const partner = pick(rng, ["x", "x2", "x3", "cx", "x2c"] as const);
  const parts = [tLn(c, 1, 0)];
  if (partner === "x") parts.unshift(tPoly(1, 1));
  else if (partner === "x2") parts.push(tPoly(pick(rng, [1, 2, -1, 3]), 2));
  else if (partner === "x3") parts.push(tPoly(pick(rng, [1, -1, 2]), 3));
  else if (partner === "cx") parts.push(tPoly(pick(rng, [2, 3, -2, 5, -4]), 1));
  else parts.push(tPoly(pick(rng, [1, 2, -1]), 2), tPolyOf(1, [pick(rng, [-3, -1, 2, 4])]));
  const f = fx(...parts);
  const d = dFx(f);
  const s1 = step("Bilde die Ableitung.", [fLine(f, nm), dSlot(tf(fxInp(d), KEY_L, tmis(f, 4, ["ln-keep", "p-exp", "p-factor"], {})), nm)], "Leite jeden Summanden einzeln ab. Es gilt $(\\ln(x))'=\\frac{1}{x}$.", dText(f, nm), workedDeriv(f, nm, {}, [wl("Regel", "Die Ableitung des natürlichen Logarithmus: (ln(x))′ = 1/x für x > 0.", `(\\ln(x))'=\\frac{1}{x}`)]));
  const lnT = parts.find((t0) => t0.u === "ln")!;
  s1.hintRetry = `Der ln-Summand ergibt ${M(fxTex(dFx(fx(lnT))))}. Die Potenzterme kommen dazu.`;
  return clampRows({ context: `lnab1 ${partner}`, steps: [s1] });
}

function lnAbL2(rng: Rng): Draft {
  const nm = fname(rng);
  const shape = pick(rng, ["shift", "scale", "mixed", "plain"] as const);
  const c = pick(rng, [1, 2, 3, -1, 4, 0.5]);
  let f: Fx;
  if (shape === "shift") f = fx(tLn(c, 1, pick(rng, [-2, -1, 1, 2, 3, 5])));
  else if (shape === "scale") f = fx(tLn(c, pick(rng, [2, 3, 4, 5, -2, 0.5]), 0));
  else if (shape === "mixed") { const k0 = pick(rng, [2, 3, -1, 4]); f = fx(tLn(c, k0, k0 < 0 ? pick(rng, [1, 2, 3]) : pick(rng, [-2, -1, 1, 2, 3]))); }
  else f = fx(tLn(c, pick(rng, [2, 3, 5]), pick(rng, [1, 2, 3])), tPoly(pick(rng, [1, -1, 2]), 1));
  const d = dFx(f);
  const defTxt = (() => { const tm = f[0]; const k = tm.v[1], r0 = tm.v[0] ?? 0; const b0 = qText(-r0 / k, "frac"); return k > 0 ? `x > ${b0}` : `x < ${b0}`; })();
  const s1 = step("Bilde die Ableitung.", [fLine(f, nm), { t: "text", parts: [`Definitionsbereich: ${defTxt}`] }, dSlot(tf(fxInp(d), KEY_L, tmis(f, 4, ["ln-inner", "ln-wrong", "ln-keep"], {})), nm)], "Kettenregel: $(\\ln(v))'=\\frac{v'}{v}$. Die innere Ableitung steht im Zähler.", dText(f, nm), workedDeriv(f, nm, {}, [wl("Regel", "Mit innerer Funktion v: (ln(v))′ = v′ / v.", `\\bigl(\\ln(v(x))\\bigr)'=\\frac{v'(x)}{v(x)}`)]));
  const lnT = f.find((t0) => t0.u === "ln")!;
  const lnVp = fx(tPolyOf(1, pDerive(lnT.v)));
  s1.hintRetry = `Die innere Funktion ist ${M(innerTex(lnT.v))}, ihre Ableitung ${M(fxTex(lnVp))}.`;
  return clampRows({ context: `lnab2 ${shape}`, steps: [s1] });
}

const LN_POOL = (rng: Rng): { f: Fx; tag: string }[] => {
  const k = pick(rng, [2, 3, 4]);
  const r = pick(rng, [1, 2, 3, -1]);
  return [
    { f: fx(tLn(1, k, r)), tag: "lin" },
    { f: fx(tPoly(1, 2), tLn(pick(rng, [2, 3]), 1, 0)), tag: "x2" },
    { f: fx(tLn(pick(rng, [2, 3, -1]), 1, pick(rng, [1, 2, -2]))), tag: "c-lin" },
    { f: fx(tPoly(pick(rng, [1, 2, -1]), 1), tLn(1, pick(rng, [2, 5]), 0)), tag: "mix" },
    { f: fx(term3(rng)), tag: "xlnx" },
  ];
};
const term3 = (rng: Rng) => tOf("ln", pick(rng, [1, 2, 3]), [0, 1], { m: [0, 1] });

function lnAbL3(rng: Rng): Draft {
  const nm = fname(rng);
  const kind = pick(rng, ["xlnx-c", "cxlnx", "cxlnx", "x2lnx"] as const);
  let f: Fx;
  if (kind === "xlnx-c") f = fx(tOf("ln", 1, [0, 1], { m: [0, 1] }), tPoly(pick(rng, [2, 3, -2, -3, 4, 5]), 1));
  else if (kind === "cxlnx") { const c = pick(rng, [1, 2, 3, 4, -1, 0.5, -2]); f = fx(tOf("ln", c, [0, 1], { m: [0, 1] }), tPoly(-c, 1)); }
  else f = fx(tOf("ln", 1, [0, 1], { m: [0, 0, 1] }), tPoly(pick(rng, [-0.5, -1, 0.5]), 2));
  const d = dFx(f);
  const s1 = step("Bilde die Ableitung.", [fLine(f, nm), dSlot(tf(fxInp(d), KEY_L, tmis(f, 3, ["ln-keep", "p-exp", "p-factor"], {})), nm)], "Produktregel: $(u\\cdot v)'=u'\\cdot v+u\\cdot v'$; dabei $(\\ln(x))'=\\frac{1}{x}$.", dText(f, nm), (() => {
    const t0 = f[0]; const j0 = t0.m.length - 1; const c0 = t0.c;
    const prod = `${c0 === 1 ? "" : `${qTex(c0)}\\cdot `}\\left(${j0 === 1 ? "1" : `${j0}x`}\\cdot\\ln(x)+${j0 === 1 ? "x" : `x^{${j0}}`}\\cdot\\frac{1}{x}\\right)`;
    return [
      wl("Produktregel", "Für den Summanden mit xⁿ · ln(x): u = xⁿ, v = ln(x); (ln(x))′ = 1/x.", `\\bigl(${fxTex(fx(t0))}\\bigr)'=${prod}=${fxTex(dFx(fx(t0)))}`),
      wl("Ganze Funktion", "Dazu kommt die Ableitung des zweiten Summanden.", `${nm}'(x)=${fxTex(dFx(f))}`),
    ];
  })());
  // Schritt 2: Zuordnung dreier Ableitungen
  const pool = shuffle(rng, LN_POOL(rng));
  const picks: { f: Fx; d: Fx }[] = [];
  for (const p of pool) { const dd = dFx(p.f); if (!picks.some((q) => fxInp(q.d) === fxInp(dd))) picks.push({ f: p.f, d: dd }); if (picks.length === 3) break; }
  const order = shuffle(rng, [0, 1, 2]);
  const m2: Content = {
    t: "match", left: picks.map((p) => M(`f(x)=${fxTex(p.f)}`)), right: order.map((i) => M(`f'(x)=${fxTex(picks[i].d)}`)), answer: picks.map((_, i) => order.indexOf(i)),
  };
  const s2 = step("Ordne jeder Funktion ihre Ableitung zu.", [m2], "Leite jede Funktion kurz ab oder prüfe die Nenner: ln(kx + r) liefert einen Bruch.", "Jede Ableitung entsteht mit (ln(v))′ = v′ : v bzw. der Produktregel.", picks.map((p, i) => wl(`Zuordnung ${i + 1}`, "Die Ableitung dazu.", `f(x)=${fxTex(p.f)}\\ \\Rightarrow\\ f'(x)=${fxTex(p.d)}`)));
  return clampRows({ context: `lnab3 ${kind}`, steps: [s1, s2] });
}

function lnAb(level: Level, rng: Rng): Draft { return level === 1 ? lnAbL1(rng) : level === 2 ? lnAbL2(rng) : lnAbL3(rng); }

// ===========================================================================
// lnfkt-ableitung-nichtlinear [eA]

function lnNlL1(rng: Rng): Draft {
  const nm = fname(rng);
  const kind = pick(rng, ["sq", "sq", "cube", "quad"] as const);
  const v = kind === "sq" ? [pick(rng, [1, 2, 3, 4, 5]), 0, pick(rng, [1, 1, 2, 3])] : kind === "cube" ? [pick(rng, [1, 2, 4]), 0, 0, 1] : [pick(rng, [2, 3, 5, 10]), pick(rng, [-2, -4, 2, 4, 3]), 1];
  const f = fx(tOf("ln", pick(rng, [1, 1, 2, 3]), v));
  const d = dFx(f);
  const vp = fx(tPolyOf(1, pDerive(v)));
  const keys = { ...KEY_L, vars: ["x"] };
  const s1 = step("Wie lautet die Ableitung der inneren Funktion?", [fLine(f, nm), slotMath("v'(x)=\\slot{0}", [tf(fxInp(vp), keys, [{ term: fxInp(fx(tPolyOf(1, v))), message: "Das ist v(x) selbst. Gesucht ist die Ableitung.", why: "Du hast das Argument von ln abgeschrieben.", tag: "v statt v′", short: "Ableiten.", row: 0 }])])], "Die innere Funktion ist das Argument von ln.", `v′(x) = ${mn(fxInp(vp))}.`, [wl("Innere Ableitung", `Die innere Funktion ist v(x) = ${M(innerTex(v))}.`, `v'(x)=${fxTex(vp)}`)]);
  const s2 = step("Bilde die Ableitung.", [fLine(f, nm), dSlot(tf(fxInp(d), keys, tmis(f, 4, ["ln-inner", "ln-wrong", "ln-keep", "arg-derived"], {})), nm)], "$(\\ln(v))'=\\frac{v'}{v}$.", dText(f, nm), workedDeriv(f, nm, {}, [wl("Regel", "(ln(v))′ = v′ / v.", `\\bigl(\\ln(v(x))\\bigr)'=\\frac{v'(x)}{v(x)}`)]));
  s2.hintRetry = `Der Nenner ist ${M(innerTex(v))}, der Zähler ${M(fxTex(vp))}.`;
  return clampRows({ context: `lnnl1 ${kind}`, steps: [s1, s2] });
}

function lnNlL2(rng: Rng): Draft {
  const nm = fname(rng);
  const m = pick(rng, [2, 3, 4, 5]);
  const c = pick(rng, [1, 1, 2, 3, 5]);
  const d0 = pick(rng, [1, 2, 3, -1, 1]);
  const f = fx(tOf("ln", d0, [0, ...new Array(m - 1).fill(0), c]));
  const dd = fx(tPow(d0 * m, -1, 1, 0));
  const keys = { ...KEY_L, vars: ["x"] };
  const cT = c === 1 ? "" : String(c);
  const wrongs = [
    { term: `${cT}${m}x^(${m - 1})/(${cT}x^(${m}))`.replace("^(1)", ""), message: "Das stimmt, ist aber noch nicht gekürzt – kürze Faktor und x-Potenzen.", why: "Zähler und Nenner haben gemeinsame Faktoren.", tag: "nicht gekürzt", short: "Kürzen.", row: 0 },
    { term: `${d0}/x`, message: "Die Hochzahl m kommt als Faktor mit: ln(xᵐ) hat die Ableitung m/x.", why: "Beim Kürzen bleibt der Faktor m übrig.", tag: "Hochzahl vergessen", short: "Faktor m bleibt.", row: 0 },
  ].filter((w) => w.term !== fxInp(dd) && d0 * m !== d0);
  const s1 = step("Bilde die Ableitung und vereinfache.", [fLine(f, nm), dSlot(tf(fxInp(dd), keys, wrongs, {}), nm)], "Die Kettenregel liefert einen Bruch; kürze am Ende.", `${nm}′(x) = ${mn(fxInp(dd))}.`, [
    wl("Kettenregel", "(ln(v))′ = v′ : v mit v(x) = c · xᵐ.", `\\bigl(\\ln(${cT}x^{${m}})\\bigr)'=\\frac{${cT}\\cdot ${m}${m === 2 ? "x" : `x^{${m - 1}}`}}{${cT}x^{${m}}}`),
    wl("Kürzen", "Der Faktor c und x^(m−1) kürzen sich.", `${nm}'(x)=${d0 === 1 ? "" : `${qTex(d0)}\\cdot `}\\frac{${m}}{x}=${fxTex(dd)}`),
  ]);
  s1.hintRetry = `Vor dem Kürzen steht ${M(`\\frac{${cT}\\cdot ${m}${m === 2 ? "x" : `x^{${m - 1}}`}}{${cT}x^{${m}}}`)}.`;
  return clampRows({ context: `lnnl2 m=${m}`, steps: [s1] });
}

function lnNlL3(rng: Rng): Draft {
  const nm = fname(rng);
  const m = pick(rng, [1, 2, 3]);
  const c = pick(rng, [2, 3, 4, 5]);
  const d0 = pick(rng, [1, 1, 2, -1, 3]);
  const lead = d0 === 1 ? "" : d0 === -1 ? "-" : qTex(d0);
  const fTex = `${nm}(x)=${lead}\\ln\\frac{${c}}{x${m === 1 ? "" : `^{${m}}`}}`;
  const dd = fx(tPow(-d0 * m, -1, 1, 0));
  const xm = m === 1 ? "x" : `x^{${m}}`;
  const right = `\\ln\\frac{${c}}{${xm}}=\\ln(${c})-${m === 1 ? "" : m}\\ln(x)`;
  const wr: Opt[] = [
    { text: M(`\\ln\\frac{${c}}{${xm}}=\\ln(${c})-\\ln(${m === 1 ? "" : m}x)`.replace("\\ln(x)", "\\ln(x)")), message: "Die Hochzahl kommt als Faktor vor den Logarithmus, nicht ins Argument.", why: "ln(xᵐ) = m · ln(x).", tag: "Potenzgesetz falsch", short: "ln(xᵐ) = m · ln(x).", row: 0 },
    { text: M(`\\ln\\frac{${c}}{${xm}}=\\frac{\\ln(${c})}{${m === 1 ? "" : m}\\ln(x)}`), message: "Der Logarithmus eines Quotienten ist die Differenz, nicht der Quotient.", why: "ln(a/b) = ln(a) − ln(b).", tag: "Quotientengesetz falsch", short: "ln(a/b) = ln(a) − ln(b).", row: 0 },
    { text: M(`\\ln\\frac{${c}}{${xm}}=\\ln(${c})\\cdot ${m === 1 ? "" : m}\\ln(x)`), message: "Der Logarithmus eines Quotienten ist die Differenz, nicht das Produkt.", why: "ln(a/b) = ln(a) − ln(b).", tag: "Quotientengesetz falsch", short: "ln(a/b) = ln(a) − ln(b).", row: 0 },
    { text: M(`\\ln\\frac{${c}}{${xm}}=\\ln(${c})+${m === 1 ? "" : m}\\ln(x)`), message: "Im Nenner steht x^m: Das ergibt eine Differenz.", why: "ln(a/b) = ln(a) − ln(b).", tag: "Vorzeichen", short: "Nenner = Minus.", row: 0 },
  ];
  const s1 = step("Welche Umformung ist richtig?", [mathLine(fTex), mcq(rng, M(right), wr, 4)], "Quotientengesetz und Potenzgesetz des Logarithmus.", "ln(a/b) = ln(a) − ln(b) und ln(xᵐ) = m · ln(x).", [wl("Logarithmusgesetze", "Erst das Quotienten-, dann das Potenzgesetz.", `\\ln\\frac{${c}}{${xm}}=\\ln(${c})-\\ln(${xm})=\\ln(${c})-${m === 1 ? "" : m}\\ln(x)`)]);
  const keys = { ...KEY_L, vars: ["x"] };
  const s2 = step("Bilde die Ableitung.", [mathLine(fTex), dSlot(tf(fxInp(dd), keys, [{ term: `${d0 * m}/x`, message: "Prüfe das Vorzeichen: ln(c) ist konstant, −m ln(x) hat die Ableitung −m/x.", why: "Das Minus aus dem Quotientengesetz fehlt.", tag: "Vorzeichen", short: "−m · (1/x).", row: 0 }, { term: `${-d0}/x`.replace("--", ""), message: "Die Hochzahl m kommt als Faktor mit.", why: "Aus ln(xᵐ) wird m · ln(x).", tag: "Hochzahl vergessen", short: "Faktor m.", row: 0 }].filter((x) => x.term !== fxInp(dd)), {}), nm)], "Leite die vereinfachte Form ab: ln(c) ist konstant.", `${nm}′(x) = ${mn(fxInp(dd))}.`, [wl("Ableiten", "Die Konstante fällt weg, −m · ln(x) hat die Ableitung −m/x.", `${nm}'(x)=${lead ? `${lead}\\cdot ` : ""}\\left(-\\frac{${m}}{x}\\right)=${fxTex(dd)}`)]);
  s2.hintRetry = `Die Konstante ${M(`\\ln(${c})`)} fällt weg. Leite danach ${M(`${m === 1 ? "" : m}\\ln(x)`)} ab.`;
  return clampRows({ context: `lnnl3 m=${m}`, steps: [s1, s2] });
}

function lnNl(level: Level, rng: Rng): Draft { return level === 1 ? lnNlL1(rng) : level === 2 ? lnNlL2(rng) : lnNlL3(rng); }

// ===========================================================================
// umkehrabl-formel

function umkehrL1(rng: Rng): Draft {
  const [fn, gn] = pick(rng, [["f", "g"], ["f", "g"], ["u", "v"], ["p", "q"]] as [string, string][]);
  const a = pick(rng, [1, 2, 3, 4]);
  const d = pick(rng, [-3, -2, -1, 0, 1, 2]);
  const fa = a * a + d;
  const win = umkWin(Math.max(a, fa), Math.min(a, fa));
  const g = coord(win, { graphs: [{ fn: `x^2+(${d})`, domain: [0, 12], label: fn, color: "accent" }, { fn: `sqrt(x-(${d}))`, domain: [d, 40], label: gn, color: "coral" }, { fn: "x", dashed: true, color: "muted" }], points: [{ at: [a, fa], label: "P" }, { at: [fa, a], label: "Q" }] });
  const dTex = d === 0 ? "" : d > 0 ? `+${d}` : `${d}`;
  const intro = text2(`Für x ≥ 0 sind ${fn}(x) = x²${dTex.replace("-", " − ").replace("+", " + ")} und ${gn}(x) = √(x${d === 0 ? "" : d > 0 ? " − " + d : " + " + -d}) Umkehrfunktionen. Der Punkt Q ist das Spiegelbild von P an y = x.`);
  const keys = { ...KEY_R, vars: ["x"] };
  const slopeP = 2 * a;
  const s1 = step(`Bestimme die Steigung der Tangente an ${fn} im Punkt P(${t(a)} | ${t(fa)}).`, [g, intro, { t: "text", parts: [`${fn}′(${t(a)}) = `, num(slopeP, { signed: true, decimal: true, width: 3, mistakes: [mk(a, "Die Ableitung von x² ist 2x.", "Der Faktor 2 fehlt.", "umk.faktor", { tag: "Faktor 2 fehlt", row: 0 })] })] }], "Die Ableitung von $x^{2}+d$ ist $2x$.", `${fn}′(${t(a)}) = ${t(slopeP)}.`, [wl("Steigung in P", "f′(x) = 2x.", `${fn}'(${qTex(a)})=${qTex(slopeP)}`)]);
  const s2 = step(`Wie groß ist die Steigung der Tangente an ${gn} im Spiegelpunkt Q(${t(fa)} | ${t(a)})?`, [g, { t: "text", parts: [`${gn}′(${t(fa)}) = `, tf(`1/${slopeP}`, { ...KEY_R, vars: ["x"] }, [{ term: String(slopeP), message: "Beim Spiegeln an y = x werden Steigungsdreiecke vertauscht: Die Steigung wird zum Kehrwert.", why: "Du hast die Steigung von P übernommen.", tag: "nicht umgekehrt", short: "Kehrwert bilden.", row: 0 }, { term: `-1/${slopeP}`, message: "Das Vorzeichen bleibt erhalten: Beide Steigungen sind positiv.", why: "Die Spiegelung ändert das Vorzeichen der Steigung nicht.", tag: "Vorzeichen", short: "Gleiches Vorzeichen.", row: 0 }])] }], "Spiegeln an y = x vertauscht Waagerechtes und Senkrechtes im Steigungsdreieck.", `${gn}′(${t(fa)}) = 1/${slopeP}.`, [wl("Kehrwert", "Die Steigungen der gespiegelten Tangenten sind Kehrwerte.", `${gn}'(${qTex(fa)})=\\frac{1}{${fn}'(${qTex(a)})}=\\frac{1}{${qTex(slopeP)}}`)]);
  const ansG = `1/(2√(x${d === 0 ? "" : d > 0 ? "-" + d : "+" + -d}))`;
  const s3 = step(`Gib die Ableitungsfunktion ${gn}′(x) an.`, [g, { t: "text", parts: [`${gn}′(x) = `, tf(ansG, keys, [{ term: `1/(2x)`, message: "Unter der Wurzel steht x − d, nicht x.", why: "Hier wird √(x − d) abgeleitet.", tag: "Wurzel verloren", short: "Die Wurzel bleibt im Nenner.", row: 0 }, { term: `1/√(x${d === 0 ? "" : d > 0 ? "-" + d : "+" + -d})`, message: "Der Faktor 2 im Nenner fehlt.", why: "(√z)′ = 1/(2√z).", tag: "Faktor 2 fehlt", short: "1/(2√z).", row: 0 }].filter((x) => !(d === 0 && x.term === "1/(2x)")))] }], "Nutze $g'(x)=\\frac{1}{f'(g(x))}$ mit $f'(x)=2x$ und setze $g(x)$ ein.", `${gn}′(x) = ${mn(ansG)}.`, [wl("Formel", "Für Umkehrfunktionen gilt g′(x) = 1 : f′(g(x)).", `${gn}'(x)=\\frac{1}{${fn}'(${gn}(x))}=\\frac{1}{2\\sqrt{x${d === 0 ? "" : d > 0 ? "-" + d : "+" + -d}}}`)]);
  s1.hintRetry = `Die Ableitung von x² ist 2x, also bei x = ${t(a)}: ${M(`2\\cdot ${a}`)}.`;
  return clampRows({ context: `umk1 a=${a} d=${d}`, steps: [s1, s2, s3] });
}
const text2 = (s: string): Content => ({ t: "text", parts: [s] });
/** Fenster für P, Q und die Graphen: kleine Zahlen Schritt 1, große Schritt 5 (Breite ein Vielfaches davon) */
function umkWin(m0: number, lo0 = 0) {
  const m = Math.ceil(m0) + 2;
  const lo = Math.min(-2, Math.floor(lo0) - 2);
  return Math.max(m, 7) - lo <= 11 ? { xMin: lo, xMax: Math.max(m, 7), yMin: lo, yMax: Math.max(m, 7) } : { xMin: -5, xMax: 5 * Math.ceil(m / 5), yMin: -5, yMax: 5 * Math.ceil(m / 5), xStep: 5, yStep: 5 };
}

function umkehrL2(rng: Rng): Draft {
  const [fn, gn] = pick(rng, [["f", "g"], ["f", "g"], ["u", "v"], ["p", "q"]] as [string, string][]);
  const n = pick(rng, [3, 4]);
  const a = pick(rng, [1, 2, 3]);
  const d = pick(rng, [-2, -1, 0, 1, 2]);
  const fa = a ** n + d;
  const win = umkWin(Math.max(a, fa), Math.min(a, fa));
  const dTex = d === 0 ? "" : d > 0 ? ` + ${d}` : ` − ${-d}`;
  const rootN = n === 3 ? "³√" : "⁴√";
  const g = coord(win, { graphs: [{ fn: `x^${n}+(${d})`, domain: [0, 12], label: fn, color: "accent" }, { fn: `(x-(${d}))^(1/${n})`, domain: [d, 120], label: gn, color: "coral" }, { fn: "x", dashed: true, color: "muted" }], points: [{ at: [a, fa], label: "P" }, { at: [fa, a], label: "Q" }] });
  const intro = text2(`Für x ≥ 0 sind ${fn}(x) = x${n === 3 ? "³" : "⁴"}${dTex} und ${gn}(x) = ${rootN}(x${d === 0 ? "" : d > 0 ? " − " + d : " + " + -d}) Umkehrfunktionen. Q ist das Spiegelbild von P an y = x.`);
  const slopeP = n * a ** (n - 1);
    const s1 = step(`Bestimme die Steigung der Tangente an ${fn} im Punkt P(${t(a)} | ${t(fa)}).`, [g, intro, { t: "text", parts: [`${fn}′(${t(a)}) = `, num(slopeP, { signed: true, decimal: true, width: 4, mistakes: [mk(rq(n * a), "Die Hochzahl wird um 1 kleiner: n · a hoch (n − 1).", "Du hast die Hochzahl nicht verringert.", "umk.hochzahl", { tag: "Hochzahl", row: 0 })] })] }], "Die Ableitung von xⁿ ist n · x^(n−1).", `${fn}′(${t(a)}) = ${t(slopeP)}.`, [wl("Steigung in P", "f′(x) = n · x^(n−1).", `${fn}'(${qTex(a)})=${n}\\cdot ${qTex(a)}^{${n - 1}}=${qTex(slopeP)}`)]);
  const s2 = step(`Wie groß ist die Steigung der Tangente an ${gn} im Spiegelpunkt Q(${t(fa)} | ${t(a)})?`, [g, { t: "text", parts: [`${gn}′(${t(fa)}) = `, tf(`1/${slopeP}`, { ...KEY_R, vars: ["x"] }, [{ term: String(slopeP), message: "Beim Spiegeln wird die Steigung zum Kehrwert.", why: "Du hast die Steigung von P übernommen.", tag: "nicht umgekehrt", short: "Kehrwert bilden.", row: 0 }])] }], "Die Steigung an der gespiegelten Stelle ist der Kehrwert.", `${gn}′(${t(fa)}) = 1/${slopeP}.`, [wl("Kehrwert", "Steigungen gespiegelter Tangenten sind Kehrwerte.", `${gn}'(${qTex(fa)})=\\frac{1}{${slopeP}}`)]);
  const s3 = step(`Fülle die Formel für ${gn}′(x) aus.`, [g, slotMath(`${gn}'(x)=\\frac{1}{\\slot{0}\\cdot\\bigl(${gn}(x)\\bigr)^{\\slot{1}}}`, [num(n, { signed: false, decimal: false, width: 2, mistakes: [mk(n - 1, "Das ist die Hochzahl. Der Faktor ist n.", "Faktor und Hochzahl sind vertauscht.", "umk.vertauscht", { tag: "vertauscht", row: 0 })] }), num(n - 1, { signed: false, decimal: false, width: 2, mistakes: [mk(n, "In f′(x) = n · x^(n−1) steht die Hochzahl n − 1.", "Du hast die Hochzahl nicht verringert.", "umk.hochzahl2", { tag: "Hochzahl nicht verringert", row: 0 })] })])], "g′(x) = 1 : f′(g(x)) mit f′(z) = n · z^(n−1).", `${gn}′(x) = 1/(${n}·${gn}(x)^${n - 1}).`, [wl("Formel", "g′(x) = 1 : f′(g(x)).", `${gn}'(x)=\\frac{1}{${fn}'(${gn}(x))}=\\frac{1}{${n}\\cdot\\bigl(${gn}(x)\\bigr)^{${n - 1}}}`)]);
  s1.hintRetry = `Die Ableitung von x^${n} ist ${n} · x^${n - 1}, also bei x = ${t(a)}: ${M(`${n}\\cdot ${a}^{${n - 1}}`)}.`;
  return clampRows({ context: `umk2 n=${n}`, steps: [s1, s2, s3] });
}

function umkehrL3(rng: Rng): Draft {
  const [fn, gn] = pick(rng, [["f", "g"], ["f", "g"], ["u", "v"], ["p", "q"]] as [string, string][]);
  const k = pick(rng, [1, 2, 3, 0.5, -1, -2]);
  const choices = k === 1 ? [-2, -1, 0, 1, 2] : k === 2 ? [-1, 0, 1] : k === 3 ? [-1, 0] : k === 0.5 ? [-2, -1, 0, 1, 2, 3, 4] : k === -1 ? [-2, -1, 0, 1, 2] : [-1, 0, 1];
  const a = pick(rng, choices);
  const z = k * a;
  const q = Math.exp(z);
  const win = { xMin: -3, xMax: 8, yMin: -3, yMax: 8 };
  const kx = k === 1 ? "x" : `${qTex(k)}x`;
  const g = coord(win, { graphs: [{ fn: `exp(${k}*x)`, label: fn, color: "accent" }, { fn: `ln(x)/(${k})`, label: gn, color: "coral" }, { fn: "x", dashed: true, color: "muted" }], points: [{ at: [a, q], label: "P" }, { at: [q, a], label: "Q" }] });
  const intro = text2(`${fn}(x) = e^(${k === 1 ? "x" : mn(qInp(k)) + "x"}) und ${gn}(x) = ln(x)${k === 1 ? "" : " : " + (k < 0 ? "(" + qInp(k).replace("-", "−") + ")" : qInp(k))} sind Umkehrfunktionen. Q ist das Spiegelbild von P an y = x.`);
  const keys = { ...KEY_E, vars: ["x"] };
  const slopeP = eConst(k, z);
  const slopeQ = eConst(1 / k, -z);
  const gAns = k === 1 ? "1/x" : k === 0.5 ? "2/x" : k === -1 ? "-1/x" : k < 0 ? `-1/(${-k}x)` : `1/(${qInp(k)}x)`;
  const pLabel = `P(${t(a)} | e${z === 0 ? "⁰" : ""}${z === 0 ? "" : "^(" + qInp(z) + ")"})`;
  void pLabel; void kx;
  const s1 = step(`Bestimme die Steigung der Tangente an ${fn} im Punkt P bei x = ${t(a)} (exakt).`, [g, intro, { t: "text", parts: [`${fn}′(${t(a)}) = `, tf(slopeP.inp, keys, [{ term: eConst(1, z).inp, message: "Die innere Ableitung k fehlt.", why: "Die Hochzahl kx hat die Ableitung k.", tag: "innere Ableitung fehlt", short: "Kettenregel: Faktor k.", row: 0 }].filter(() => k !== 1), { exact: true })] }], "Kettenregel: $(\\mathrm{e}^{kx})'=k\\cdot\\mathrm{e}^{kx}$.", `${fn}′(${t(a)}) = ${mn(slopeP.inp)}.`, [wl("Steigung in P", "f′(x) = k · e^(kx), an der Stelle a eingesetzt.", `${fn}'(${qTex(a)})=${slopeP.tex}`)]);
  const s2 = step(`Wie groß ist die Steigung der Tangente an ${gn} im Spiegelpunkt Q (exakt)?`, [g, { t: "text", parts: [`Steigung in Q: `, tf(slopeQ.inp, keys, [{ term: slopeP.inp, message: "Beim Spiegeln wird die Steigung zum Kehrwert.", why: "Du hast die Steigung von P übernommen.", tag: "nicht umgekehrt", short: "Kehrwert bilden.", row: 0 }], { exact: true })] }], "Die Steigungen gespiegelter Tangenten sind Kehrwerte.", `Steigung in Q: ${mn(slopeQ.inp)}.`, [wl("Kehrwert", "Steigung in Q = 1 : Steigung in P.", `\\frac{1}{${slopeP.tex}}=${slopeQ.tex}`)]);
  const s3 = step(`Gib die Ableitungsfunktion ${gn}′(x) an.`, [g, { t: "text", parts: [`${gn}′(x) = `, tf(gAns, { ...KEY_E, ln: true, vars: ["x"] }, [{ term: "x", message: "Das ist der Kehrwert zu viel: Die Ableitung von ln(x) ist 1/x.", why: "Du hast x statt 1/x geschrieben.", tag: "Kehrwert fehlt", short: "(ln(x))′ = 1/x.", row: 0 }, ...(k !== 1 ? [{ term: "1/x", message: "Der Faktor aus der Umkehrfunktion bleibt erhalten.", why: `${gn}(x) = ln(x) : ${qInp(k)}: Der Faktor 1 : ${qInp(k)} bleibt beim Ableiten stehen.`, tag: "Faktor vergessen", short: "Konstanter Faktor bleibt.", row: 0 }] : [])])] }], "Setze $g(x)=\\frac{\\ln(x)}{k}$ in $g'(x)=\\frac{1}{f'(g(x))}$ ein. Was ist $f'\\bigl(g(x)\\bigr)$?", `${gn}′(x) = ${mn(gAns)}.`, [wl("Ableitung", "ln(x) hat die Ableitung 1/x; der Faktor 1 : k bleibt.", `${gn}'(x)=\\frac{1}{${qTex(k)}}\\cdot\\frac{1}{x}=${k === 1 ? "\\frac{1}{x}" : `\\frac{1}{${qTex(k)}x}`}`)]);
  s1.hintRetry = `Die innere Ableitung k = ${t(k)} kommt als Faktor dazu. Setze x = ${t(a)} in die Hochzahl ein.`;
  return clampRows({ context: `umk3 k=${k}`, steps: [s1, s2, s3] });
}

function umkehr(level: Level, rng: Rng): Draft { return level === 1 ? umkehrL1(rng) : level === 2 ? umkehrL2(rng) : umkehrL3(rng); }

export const k12Streifzug: BlockDef[] = [
  { id: "lnfkt-graph-eigenschaften", levels: ALL, generate: lnGraph },
  { id: "lnfkt-ableitung", levels: ALL, generate: lnAb },
  { id: "lnfkt-ableitung-nichtlinear", levels: ALL, generate: lnNl },
  { id: "umkehrabl-formel", levels: ALL, generate: umkehr },
];

void coin; void randInt; void retry; void sample; void fxFn; void fxFnOf; void fxVal;

// ===========================================================================
// Fehlerkarten-Bausteine für das ganze Kapitel: „Regel in einem Satz“ (Regel 6/§8.3 C),
// „So kommst du weiter“ (Regel 6.4) und Kurztext mit Zeilenverweis ergänzen, was fehlt.
// Rein textlich (mistakes), also taskKey-neutral; je nach Fehler-art-Familie (code vor tag/message).

const CARD_RULE: Record<string, string> = {
  kette: "Kettenregel: äußere Ableitung an der Stelle v(x), mal die innere Ableitung v′(x).",
  potenz: "Potenzregel: Hochzahl als Faktor nach vorn, Hochzahl um 1 verkleinern.",
  pot: "Potenzregel: Hochzahl als Faktor nach vorn, Hochzahl um 1 verkleinern.",
  exp: "e^x bleibt beim Ableiten e^x; bei e^(v(x)) kommt v′(x) als Faktor dazu.",
  trig: "(sin(x))′ = cos(x) und (cos(x))′ = −sin(x); das Argument bleibt stehen.",
  ln: "(ln(v))′ = v′ : v – die innere Ableitung steht im Zähler.",
  produkt: "Produktregel: f′ = u′ · v + u · v′ – beide Faktoren je einmal ableiten.",
  ableiten: "Jeden Summanden einzeln ableiten; Summanden ohne x werden zu 0.",
  ausklammern: "Ausklammern: den gemeinsamen Faktor aus jedem Summanden vor die Klammer; Vorzeichen und Zahlenfaktoren bleiben.",
  elog: "Exponentialgleichung: erst die Potenz isolieren, dann auf beiden Seiten ln anwenden.",
  begr: "Begrenztes Wachstum: f(t) = S − c · e^(−kt); der Abstand zur Schranke fällt exponentiell.",
  ahochx: "a^x = e^(x · ln(a)): Beim Ableiten steht ln(a) als konstanter Faktor davor.",
  vermuten: "Für f(x) = a^x ist f′(x) = ln(a) · a^x, also f′ : f konstant ln(a).",
  efkt: "e^x ist seine eigene Ableitung; ein Summand c verschiebt die Asymptote auf y = c.",
  extrem: "Extremstelle: f′(x) = 0; das Vorzeichen von f″(x₀) entscheidet über Hoch- oder Tiefpunkt.",
  graph: "Verkettung u(v(x)): erst v(x) an der Stelle auswerten, dann u an diesem Wert.",
  bild: "Verkettung u(v(x)): erst die innere Größe ausrechnen, dann in die äußere Formel einsetzen.",
  zerl: "Zerlegung u(v(x)): Probe durch Einsetzen – u(v(x)) muss f(x) ergeben.",
  stelle: "Kettenregel an der Stelle: f′(x₀) = u′(v(x₀)) · v′(x₀).",
  tang: "Tangente: y = f(x₀) + f′(x₀) · (x − x₀).",
  erk: "Innere Funktion v(x) = kx + r: k ist die Zahl vor x mit Vorzeichen, r die Zahl ohne x.",
  ek: "c · e^(kx + r): c bleibt stehen, beim Ableiten kommt k als Faktor dazu.",
  sc: "(sin/cos)(kx + r): Argument bleibt stehen, innere Ableitung k als Faktor; (cos)′ = −sin.",
  lnfkt: "ln ist die Umkehrfunktion von e^x; Spiegeln an y = x vertauscht die Koordinaten.",
  umk: "Umkehrfunktion: g′(x) = 1 : f′(g(x)) – die Steigung wird zum Kehrwert.",
  wurzel: "(√x)′ = 1/(2√x).",
  fehlersuche: "Fehlersuche: genau die fehlerhafte Zeile korrigieren, die anderen Zeilen bleiben stehen.",
};

const CARD_NEXT: Record<string, string> = {
  kette: "Schreibe f(x) = u(v(x)), bestimme u′ und v′ und multipliziere beide.",
  potenz: "Nimm die Hochzahl als Faktor nach vorn und verkleinere sie um 1.",
  pot: "Nimm die Hochzahl als Faktor nach vorn und verkleinere sie um 1.",
  exp: "Leite die Hochzahl ab und setze das Ergebnis als Faktor vor e^(…).",
  trig: "Schreibe die äußere Ableitung mit unverändertem Argument und multipliziere mit k.",
  ln: "Schreibe v′ in den Zähler und v in den Nenner.",
  produkt: "Schreibe zuerst u′ · v + u · v′ hin und setze dann beide Ableitungen ein.",
  ableiten: "Leite jeden Summanden einzeln ab und streiche die Summanden ohne x.",
  ausklammern: "Teile jeden Summanden durch den ausgeklammerten Faktor.",
  elog: "Isoliere e^(…) und wende auf beiden Seiten ln an.",
  begr: "Isoliere e^(−kt), logarithmiere und löse nach t auf.",
  ahochx: "Schreibe a^x = e^(x · ln(a)) und leite mit der Kettenregel ab.",
  vermuten: "Vergleiche f′(x) und f(x) in derselben Tabellenzeile.",
  efkt: "Setze den Wert getrennt in f(x) und f′(x) ein.",
  extrem: "Setze die Klammer von f′ gleich 0 und prüfe das Vorzeichen von f″ an der Stelle.",
  graph: "Berechne zuerst v(x) und setze den Wert dann in u ein.",
  bild: "Berechne zuerst die innere Größe und setze sie in die äußere Formel ein.",
  zerl: "Setze v(x) in u ein und vergleiche mit f(x).",
  stelle: "Rechne v(x₀), u′(v(x₀)) und v′(x₀) getrennt aus und multipliziere.",
  tang: "Setze x₀ in f und f′ ein und setze in y = f(x₀) + f′(x₀)(x − x₀) ein.",
  erk: "Lies k als Zahl vor x und r als Zahl ohne x – jeweils mit Vorzeichen.",
  ek: "Multipliziere c mit k und schreibe e^(kx + r) unverändert.",
  sc: "Multipliziere die äußere Ableitung mit k und achte auf das Vorzeichen.",
  lnfkt: "Vertausche x- und y-Koordinate des Punktes.",
  umk: "Bilde den Kehrwert der Steigung.",
  wurzel: "Schreibe die Wurzel als Potenz und leite ab.",
  fehlersuche: "Rechne die Zeile aus der Zeile davor nach.",
};

/** Einzelfälle, in denen die Familien-Regel nicht passt (Code → Regel/Weiter) */
const CARD_EXACT: Record<string, { rule: string; next: string }> = {
  "produkt.e-potenzregel": { rule: "e^x ist seine eigene Ableitung: (e^x)′ = e^x.", next: "Erinnere dich an die Ableitung von e^x." },
  "wurzel.faktor": { rule: "(√x)′ = 1/(2√x) – der Faktor 2 gehört in den Nenner.", next: "Schreibe √x als x^(1/2) und leite ab." },
  "ableiten.nicht": { rule: "u′ ist die Ableitung des Faktors, nicht der Faktor selbst.", next: "Leite u Summand für Summand ab." },
  "ableiten.konstante": { rule: "Summanden ohne x haben die Ableitung 0.", next: "Streiche alle Summanden ohne x." },
  "potenz.negativ": { rule: "Bei x^(−n) steht −n als Faktor vor der Potenz; das Vorzeichen bleibt.", next: "Bilde die Ableitung mit negativem Exponenten." },
  "graph.falscher-graph": { rule: "Jeder Graph ist mit seinem Funktionsnamen beschriftet.", next: "Suche den Graphen mit der passenden Beschriftung." },
  "zerl.nur-innere": { rule: "f(x₀) = u(v(x₀)): erst die innere Funktion, dann die äußere.", next: "Berechne v(x₀) und setze den Wert in u ein." },
  "efkt.y-achse-ohne-eins": { rule: "e⁰ = 1: Der Summand ohne e kommt zum Wert 1 dazu.", next: "Setze x = 0 ein und beachte e⁰ = 1." },
  "efkt.asymptote-faktor": { rule: "Ein Faktor vor e^x streckt den Graphen, die Asymptote bleibt y = 0.", next: "Prüfe, wohin der Graph für x → −∞ läuft." },
  "efkt.asymptote-shift": { rule: "Eine Verschiebung im Exponenten ändert die Asymptote nicht.", next: "Prüfe den Grenzwert für x → −∞." },
  "begr.hochzahl": { rule: "Im Exponenten steht −k · t: Rechne die Hochzahl zuerst aus.", next: "Berechne −k · t und setze in e^(…)." },
  "ln.wurzel": { rule: "√e = e^(1/2): ln liest die Hochzahl ab.", next: "Schreibe die Wurzel als Potenz und lies die Hochzahl ab." },
  "kette.hochzahl-bleibt": { rule: "Bei der äußeren Potenz wird die Hochzahl um 1 kleiner.", next: "Ziehe die Hochzahl nach vorn und verkleinere sie um 1." },
  "kette.faktor-neu": { rule: "Der Faktor kommt aus der alten Hochzahl, die neue Hochzahl steht im Exponenten.", next: "Vertausche Faktor und neue Hochzahl nicht." },
};

const CARD_TAG_RULE: [RegExp, string][] = [
  [/vorzeichen|minus/i, "Achte auf die Vorzeichenregeln: (cos)′ = −sin, (e^(−x))′ = −e^(−x), Konstanten behalten ihr Vorzeichen."],
  [/innere|verkett|kettenregel|klammer verloren/i, CARD_RULE.kette],
  [/hochzahl|exponent|potenz|äußere ableitung/i, CARD_RULE.potenz],
  [/produkt/i, CARD_RULE.produkt],
  [/summand/i, CARD_RULE.ableiten],
  [/e-?funktion|e-?regel|e\^|e hoch/i, CARD_RULE.exp],
  [/logarithm|ln[ (]/i, CARD_RULE.ln],
  [/schranke|wachstum|rest|abbau|zufluss/i, CARD_RULE.begr],
  [/nullstelle|extrem|maximum|minimum/i, CARD_RULE.extrem],
  [/parameter|feste zahl|konstante/i, "Der Parameter ist eine feste Zahl: Er wird beim Ableiten wie eine Zahl behandelt."],
  [/wurzel/i, "Schreibe die Wurzel als Potenz mit Hochzahl 1/2."],
  [/kehrwert|umkehr/i, CARD_RULE.umk],
  [/größe|größe|einsetzen/i, CARD_RULE.bild],
];

const CARD_MSG_RULE: [RegExp, string][] = [
  [/vorzeichen|minus/i, CARD_TAG_RULE[0][1]],
  [/innere ableitung|kettenregel|verkettung/i, CARD_RULE.kette],
  [/hochzahl|exponent|potenz|äußere ableitung/i, CARD_RULE.potenz],
  [/produktregel|produkt/i, CARD_RULE.produkt],
  [/summand|konstante/i, CARD_RULE.ableiten],
  [/e-funktion|e\^|e hoch/i, CARD_RULE.exp],
  [/logarithm|ln[ (]/i, CARD_RULE.ln],
  [/schranke|wachstum|restbestand/i, CARD_RULE.begr],
  [/nullstelle|extrem|hochpunkt|tiefpunkt/i, CARD_RULE.extrem],
  [/wurzel/i, CARD_TAG_RULE[10][1]],
  [/kehrwert/i, CARD_RULE.umk],
];

const CARD_MSG_NEXT: [RegExp, string][] = [
  [/vorzeichen|minus/i, "Prüfe die Vorzeichen der Faktoren und der inneren Ableitung."],
  [/innere ableitung|kettenregel|verkettung/i, CARD_NEXT.kette],
  [/hochzahl|exponent|potenz|äußere ableitung/i, CARD_NEXT.potenz],
  [/produktregel|produkt/i, CARD_NEXT.produkt],
  [/summand|konstante/i, CARD_NEXT.ableiten],
  [/e-funktion|e\^|e hoch/i, CARD_NEXT.exp],
  [/logarithm|ln[ (]/i, CARD_NEXT.ln],
  [/schranke|wachstum|restbestand/i, CARD_NEXT.begr],
  [/nullstelle|extrem|hochpunkt|tiefpunkt/i, CARD_NEXT.extrem],
  [/wurzel/i, CARD_NEXT.wurzel],
  [/kehrwert/i, CARD_NEXT.umk],
];

interface CardLike { code?: string; tag?: string; message?: string; rule?: string; next?: string; short?: string; row?: number; remark?: boolean }

const familyOf = (code?: string): string | null => (code ? code.split(".")[0] : null);

function ruleFor(c: CardLike): string {
  if (c.code && CARD_EXACT[c.code]) return CARD_EXACT[c.code].rule;
  const fam = familyOf(c.code);
  if (fam && CARD_RULE[fam]) return CARD_RULE[fam];
  if (c.tag) for (const [re, text] of CARD_TAG_RULE) if (re.test(c.tag)) return text;
  if (c.message) for (const [re, text] of CARD_MSG_RULE) if (re.test(c.message)) return text;
  return "Prüfe den Rechenschritt mit der passenden Regel.";
}
function nextFor(c: CardLike): string {
  if (c.code && CARD_EXACT[c.code]) return CARD_EXACT[c.code].next;
  const fam = familyOf(c.code);
  if (fam && CARD_NEXT[fam]) return CARD_NEXT[fam];
  if (c.tag) for (const [re, text] of CARD_MSG_NEXT) if (re.test(c.tag)) return text;
  if (c.message) for (const [re, text] of CARD_MSG_NEXT) if (re.test(c.message)) return text;
  return "Rechne den Schritt noch einmal und vergleiche mit der Regel.";
}

function fillCard(c: CardLike): void {
  if (c.remark) return;
  if (!c.rule && (c.code || c.tag || c.message)) c.rule = ruleFor(c);
  if (!c.next && (c.code || c.tag || c.message)) c.next = nextFor(c);
  if (c.row !== undefined && !c.short && c.message) c.short = c.message;
}

/** alle Fehlerkarten im Entwurf um Regel/Weiter/Kurztext ergänzen */
export function withCardGuidance<D>(draft: D): D {
  const walk = (n: unknown, key?: string): unknown => {
    if (Array.isArray(n)) {
      if (key === "mistakes") n.forEach((x) => { if (x && typeof x === "object") fillCard(x as CardLike); });
      return n.map((x) => walk(x, key));
    }
    if (n && typeof n === "object") return Object.fromEntries(Object.entries(n as Record<string, unknown>).map(([k, v]) => [k, walk(v, k)]));
    return n;
  };
  return walk(draft) as D;
}
