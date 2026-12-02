// Jahrgang 12/13 · Kapitel 3.5 (Agent B), Teil 3: flinhalt-exp-trig, flinhalt-parameter, flinhalt-sachkontext, flinhalt-ln-flaeche [eA].

import type { BlockDef, Content, Level, Rng, Step } from "../types";
import {
  coin, collect, coord, fx, fxFn, fxInp, fxPoly, fxTex, fxVal, mcq, mk, mn, num, pick, retry, shuffle, step, tCos, tExp, tPoly, tPow, tSin, wl,
  type Draft, type Fx, type Opt,
} from "./util-k12-k2";
import { clampRows, mathLine } from "./util-k12-k2a";
import { areasFor } from "./util-k12-k3a";
import { absExact, bpi, bq, defInt, partsAtBounds, rInp, rTex, rv, toR, mkR, rMul, rDiv, rSub, type Bound, type DefInt, type R } from "./util-k12-k3";
import { K_ALL, K_LN, K_POT, antiField, fracStyle, tf, workedAnti, type Keys } from "./util-k12-k3b";
import { exField } from "./util-k12-k3b-b";
import { areaPic, ivText, maxAbs, niceFx } from "./util-k12-k3b-d";

const ALL: Level[] = [1, 2, 3];
const SF = { sty: "frac" } as const;
const KEYS_A: Keys = { powers: true, fraction: true };
const piB = (m: number, d = 2): Bound => (m === 0 ? bq(0) : bpi(m, d));
const bText = (b: Bound): string => {
  if (b.kind === "q") return mn(String(rv(b.r)));
  if (b.kind === "pi") { const [n, d] = b.r; return `${n < 0 ? "−" : ""}${Math.abs(n) === 1 ? "" : Math.abs(n)}π${d === 1 ? "" : `/${d}`}`; }
  return "?";
};

// ---------------------------------------------------------------------------
// Bilder mit Vielfachen von π

function trigPic(fns: { f: Fx; label?: string; color?: "accent" | "coral" | "muted" }[], ma: number, mb: number, areas: ReturnType<typeof areasFor>[]): Content {
  const lo = (Math.min(ma, 0) - 1) * (Math.PI / 2), hi = (Math.max(mb, 0) + 1) * (Math.PI / 2);
  let yMin = 0, yMax = 0;
  for (const g of fns) for (let i = 0; i <= 120; i++) { const y = fxVal(g.f, lo + ((hi - lo) * i) / 120); if (Number.isFinite(y)) { yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); } }
  yMin = Math.floor(yMin - 0.4); yMax = Math.ceil(yMax + 0.4);
  while (yMax - yMin < 3) { if ((yMax - yMin) % 2) yMax++; else yMin--; }
  return coord({ xMin: lo, xMax: hi, yMin, yMax } as never, { xStep: Math.PI / 2, xPi: 2, graphs: fns.map((g) => ({ fn: fxFn(g.f), ...(g.label ? { label: g.label } : {}), ...(g.color ? { color: g.color } : {}) })), areas } as never);
}

// ===========================================================================
// flinhalt-exp-trig

function expTrigL1(rng: Rng): Draft {
  return retry(() => {
    const kind = pick(rng, ["const", "const", "plus", "lin"] as const);
    let f: Fx;
    if (kind === "const") f = fx(tExp(pick(rng, [1, 1, 2, 3, 1 / 2])), tPoly(-pick(rng, [1, 2, 3, 4]), 0));
    else if (kind === "plus") f = fx(tExp(pick(rng, [1, 2, 3, 1 / 2])), tPoly(pick(rng, [1, 2, 3]), 0));
    else f = fx(tExp(1), tPoly(-pick(rng, [1, 2]), 1));
    const a = pick(rng, [0, 0, 1, 2, -1]); const b = a + pick(rng, [1, 2, 3]);
    if (b > 3) return null;
    let ok = true; for (let i = 0; i <= 40; i++) if (fxVal(f, a + ((b - a) * i) / 40) < -1e-9) ok = false;
    if (!ok || !niceFx(f)) return null;
    const di = defInt(f, bq(a), bq(b));
    if (!(di.val > 0) || di.val > 120) return null;
    const pic = areaPic([{ f, label: "f" }], a, b, [areasFor(f, undefined, a, b)], []);
    const head = mathLine(`f(x)=${fxTex(f, SF)}`);
    const iv = ivText(a, b);
    const s1 = { ...step("Bilde eine Stammfunktion F von f.", [head, { t: "text", parts: ["F(x) = ", antiField(f, K_ALL)] }], `Integriere die Glieder von $${fxTex(f, SF)}$ getrennt: Welche Stammfunktionen entstehen?`, `F(x) = ${mn(fxInp(fracStyle(di.F), SF))}.`, workedAnti(f, "f")), hintRetry: kind === "lin" ? `Beim e-Term bleibt $\\mathrm{e}^{x}$ stehen. Das x-Glied integrierst du, indem du die Hochzahl um eins erhöhst und durch die neue Hochzahl teilst.` : `Beim e-Term bleibt $\\mathrm{e}^{x}$ mit seinem Faktor stehen. Den zweiten Summanden integrierst du getrennt.` };
    const s2 = { ...step(`Berechne den Flächeninhalt A zwischen dem Graphen und der x-Achse über ${iv} exakt.`, [head, pic, { t: "text", parts: ["A = ", exField(di, K_ALL, [{ term: `-(${di.inp})`, message: "Ein Flächeninhalt ist nie negativ.", why: "Der Graph liegt oberhalb der Achse.", tag: "negativer Flächeninhalt", short: "Flächeninhalt > 0.", row: 0 }])] }],
      `Die Grenzen sind ${a} und ${b}. In welcher Reihenfolge setzt du sie in F ein?`, `A = ${mn(di.inp)}.`, [
        wl("Flächeninhalt", "Der Graph liegt im Intervall oberhalb der x-Achse: A ist das Integral.", `A=\\int_{${a}}^{${b}}\\left(${fxTex(f, SF)}\\right)\\mathrm{d}x=\\left[${fxTex(fracStyle(di.F), SF)}\\right]_{${a}}^{${b}}=${di.Fb.tex}-\\left(${di.Fa.tex}\\right)=${di.tex}`),
      ]), hintRetry: `Setze zuerst die obere Grenze ${b} in $F(x)=${fxTex(fracStyle(di.F), SF)}$ ein, danach die untere Grenze ${a}.` };
    const rnd = Math.round(di.val * 100) / 100;
    const s3 = step("Gib A auf zwei Nachkommastellen gerundet an.", [{ t: "text", parts: ["A ≈ ", num(di.val, { signed: false, decimal: true, round: 2, width: 6 })] }], `Der exakte Wert über ${iv} enthält e. Runde auf 2 Nachkommastellen.`, `A ≈ ${String(rnd).replace(".", ",")}.`, [wl("Näherung", "Der exakte Wert wird mit dem Taschenrechner berechnet und gerundet.", `A=${di.tex}\\approx ${String(rnd).replace(".", "{,}")}`)]);
    return clampRows({ context: `exptrig1 ${fxInp(f)} ${a} ${b}`, steps: [s1, s2, s3] });
  });
}

function expTrigL2(rng: Rng): Draft {
  return retry(() => {
    const kind = pick(rng, ["sin", "cos"] as const);
    const c = pick(rng, [1, 1, 2, 3, 1 / 2, 4]);
    const ma = pick(rng, [0, 0, 1, 2]); const mb = ma + pick(rng, [1, 2, 3, 4]);
    if (mb > 5) return null;
    const f = fx(kind === "sin" ? tSin(c) : tCos(c));
    // Nullstellen im Intervall: sin bei geraden m, cos bei ungeraden m (in Einheiten π/2)
    const cuts = [ma, ...Array.from({ length: mb - ma - 1 }, (_, i) => ma + 1 + i).filter((m) => (kind === "sin" ? m % 2 === 0 : m % 2 !== 0)), mb];
    if (kind === "sin" ? ma % 2 === 0 && false : false) return null;
    const pr = partsAtBounds(f, cuts.map((m) => piB(m)));
    if (pr.parts.length < 2 || pr.parts.some((p) => Math.abs(p.value.val) < 1e-9)) return null;
    const pic = trigPic([{ f, label: "f" }], ma, mb, [areasFor(f, undefined, ma * (Math.PI / 2), mb * (Math.PI / 2))]);
    const head = mathLine(`f(x)=${fxTex(f, SF)}`);
    const iv = `[${bText(piB(ma))}; ${bText(piB(mb))}]`;
    const di = defInt(f, piB(ma), piB(mb));
    const s1 = { ...step("Bilde eine Stammfunktion F von f.", [head, { t: "text", parts: ["F(x) = ", antiField(f, K_ALL)] }], `Gesucht ist eine Stammfunktion von $${fxTex(f, SF)}$. Welche Funktion ergibt abgeleitet $\\${kind}(x)$?`, `F(x) = ${mn(fxInp(fracStyle(di.F), SF))}.`, workedAnti(f, "f")), hintRetry: `Leite $\\${kind === "sin" ? "cos" : "sin"}(x)$ ab und vergleiche mit $\\${kind}(x)$. Der Faktor ${mn(String(c).replace(".", ","))} bleibt davor stehen.` };
    const steps: Step[] = [s1];
    const bl = (b: Bound) => (b.kind === "q" ? "0" : b.r[0] === 1 && b.r[1] === 1 ? "\\pi" : b.r[1] === 1 ? `${b.r[0]}\\pi` : b.r[0] === 1 ? `\\frac{\\pi}{${b.r[1]}}` : `\\frac{${b.r[0]}\\pi}{${b.r[1]}}`);
    const partTx = (p: typeof pr.parts[number]) => `\\int_{${bl(p.from)}}^{${bl(p.to)}}f(x)\\,\\mathrm{d}x`;
    {
      const table: Content = { t: "table", head: [["Teilintervall"], ["Teilintegral"]], rows: pr.parts.map((p) => [[`[${bText(p.from)}; ${bText(p.to)}]`], [exField(p.value, K_ALL, p.positive ? [] : [{ term: p.area.inp, message: "Das Teilintegral zählt unterhalb der Achse negativ; der Betrag kommt erst beim Flächeninhalt.", why: "Das Integral ist orientiert.", tag: "Betrag statt Integral", short: "Das Integral ist hier negativ.", code: "flaeche.betrag-statt-integral", row: 0 }])]]) };
      steps.push({ ...step("Berechne die Teilintegrale (mit Vorzeichen).", [head, pic, table], `Die Teilintegrale reichen über ${iv}. Welche Werte hat ${kind}(x) bei Vielfachen von π/2?`, `Teilintegrale: ${pr.parts.map((p) => mn(p.value.inp)).join("; ")}.`, [
        wl("Teilintegrale", "Das Intervall wird an den Nullstellen geteilt.", `\\begin{aligned}${pr.parts.map((p) => `${partTx(p)}&=${p.value.tex}`).join("\\\\")}\\end{aligned}`),
      ]), hintRetry: `Das erste Teilintervall reicht von ${bText(pr.parts[0].from)} bis ${bText(pr.parts[0].to)}. Setze beide Grenzen in F ein.` });
    }
    steps.push({ ...step(`Berechne den Flächeninhalt A zwischen dem Graphen und der x-Achse über ${iv}.`, [head, pic, { t: "text", parts: ["A = ", exField(pr.total, K_ALL, Math.abs(pr.signed.val - pr.total.val) > 1e-9 ? [{ term: pr.signed.inp, message: "Das ist das Integral: Teile unterhalb der Achse zählen dort negativ.", why: "Der Flächeninhalt addiert die Beträge der Teile.", tag: "Integral statt Flächeninhalt", short: "A addiert die Beträge der Teile.", code: "flaeche.integral-statt-flaeche", row: 0 }] : [])] }],
      pr.parts.length > 1 ? `Über ${iv} wechselt der Graph die Seite. Wie behandelst du die Teilintegrale?` : `Über ${iv} liegt der Graph ganz oberhalb der Achse. Was ist dann A?`, `A = ${mn(pr.total.inp)}.`, [
        wl("Flächeninhalt", pr.parts.length > 1 ? "Beträge der Teilintegrale addieren." : "Der Graph liegt oberhalb der Achse: A ist das Integral.", pr.parts.length > 1 ? `A=${pr.parts.map((p) => `\\left|${p.value.tex}\\right|`).join("+")}=${pr.total.tex}` : `A=${partTx(pr.parts[0])}=${pr.total.tex}`),
      ]), hintRetry: `Das erste Teilintegral ist ${mn(pr.parts[0].value.inp)}, sein Betrag ${mn(pr.parts[0].area.inp)}. Verfahre mit den anderen Teilen genauso und addiere die Beträge.` });
    return clampRows({ context: `exptrig2 ${kind} c=${c} ${ma} ${mb}`, steps });
  });
}

function expTrigL3(rng: Rng): Draft {
  return retry(() => {
    const tpl = pick(rng, ["cos-sin", "sin-cos", "sin-const", "cos-const", "e-lin", "e-lin", "e-e", "e-lin2"] as const);
    let f: Fx, g: Fx, ma = 0, mb = 0, a = 0, b = 0, isTrig = true;
    if (tpl === "cos-sin") { const c = pick(rng, [1, 2, 3, 4]); f = fx(tCos(c), tPoly(c, 0)); g = fx(tSin(c)); ma = 2; mb = 4; }
    else if (tpl === "sin-cos") { const c = pick(rng, [1, 2, 3, 4]); f = fx(tSin(c), tPoly(c, 0)); g = fx(tCos(c)); ma = 0; mb = 2; }
    else if (tpl === "sin-const") { const c = pick(rng, [1, 2, 3, 4, 1 / 2]); const d = pick(rng, [1, 2, 3]); f = fx(tSin(c), tPoly(d, 0)); g = fx(tPoly(d, 0)); ma = 0; mb = pick(rng, [2, 2, 4].slice(0, 2)); if (mb === 4) return null; }
    else if (tpl === "cos-const") { const c = pick(rng, [1, 2, 3, 4, 1 / 2]); const d = pick(rng, [1, 2, 3]); f = fx(tCos(c), tPoly(d, 0)); g = fx(tPoly(d, 0)); ma = -1; mb = 1; }
    else if (tpl === "e-lin") { const c = pick(rng, [1, 2, 3, 1 / 2]); isTrig = false; f = fx(tExp(c)); g = fx(tPoly(c, 1), tPoly(c, 0)); [a, b] = pick(rng, [[0, 1], [0, 2], [-1, 0], [-1, 1], [0, 3], [-2, 0]]); }
    else if (tpl === "e-lin2") { const c = pick(rng, [1, 2, 3]); isTrig = false; f = fx(tExp(1), tPoly(c, 0)); g = fx(tPoly(c, 0), tPoly(1, 1)); [a, b] = pick(rng, [[0, 1], [0, 2], [1, 2], [0, 3], [1, 3]]); }
    else { isTrig = false; const c = pick(rng, [2, 3, 4]); f = fx(tExp(c)); g = fx(tExp(1), tPoly(c - 1, 0)); a = 0; b = pick(rng, [1, 2, 3]); }
    const lo = isTrig ? ma * (Math.PI / 2) : a, hi = isTrig ? mb * (Math.PI / 2) : b;
    for (let i = 0; i <= 80; i++) { const x = lo + ((hi - lo) * i) / 80; if (fxVal(f, x) - fxVal(g, x) < -1e-9) return null; }
    const dif = collect(fx(...f, ...g.map((t) => ({ ...t, c: -t.c }))));
    const A = isTrig ? piB(ma) : bq(a), B = isTrig ? piB(mb) : bq(b);
    const di = defInt(dif, A, B);
    if (!(di.val > 0)) return null;
    const pic = isTrig ? trigPic([{ f, label: "f" }, { f: g, label: "g", color: "muted" as const }], ma, mb, [areasFor(f, g, lo, hi)]) : areaPic([{ f, label: "f" }, { f: g, label: "g", color: "muted" as const }], a, b, [areasFor(f, g, a, b)], []);
    const head = mathLine(`f(x)=${fxTex(f, SF)},\\quad g(x)=${fxTex(g, SF)}`);
    const iv = isTrig ? `[${bText(A)}; ${bText(B)}]` : ivText(a, b);
    const s1 = { ...step("Bilde eine Stammfunktion H der Differenzfunktion h(x) = f(x) − g(x).", [head, pic, { t: "text", parts: ["H(x) = ", antiField(dif, K_ALL)] }], `Über ${iv} ist f(x) − g(x) gefragt. Wie bildest du die Differenz aus den beiden Termen?`, `H(x) = ${mn(fxInp(fracStyle(di.F), SF))}.`, [
      wl("Differenzfunktion", "Oberer Graph minus unterer Graph.", `h(x)=f(x)-g(x)=${fxTex(dif, SF)}`), ...workedAnti(dif, "h"),
    ]), hintRetry: `Ziehe zuerst $${fxTex(g, SF)}$ von $${fxTex(f, SF)}$ ab. Integriere die Differenz dann gliedweise.` };
    const s2 = { ...step(`Berechne den Flächeninhalt A zwischen den Graphen über ${iv} exakt.`, [head, pic, { t: "text", parts: ["A = ", exField(di, K_ALL, [{ term: `-(${di.inp})`, message: "Der Flächeninhalt ist nie negativ: Der obere Graph steht vorn.", why: "f liegt über g.", tag: "Reihenfolge vertauscht", short: "Oberer minus unterer Graph.", code: "exptrig.reihenfolge", row: 0 }])] }],
      `Die Grenzen sind ${bText(A)} und ${bText(B)}. In welcher Reihenfolge setzt du sie ein?`, `A = ${mn(di.inp)}.`, [
        wl("Flächeninhalt", "f liegt im Intervall über g: Integral der Differenz.", `A=\\int_{${isTrig ? `${bText(A).replace("π", "\\pi")}` : a}}^{${isTrig ? `${bText(B).replace("π", "\\pi")}` : b}}h(x)\\,\\mathrm{d}x=\\left[${fxTex(fracStyle(di.F), SF)}\\right]=${di.Fb.tex}-\\left(${di.Fa.tex}\\right)=${di.tex}`),
      ]), hintRetry: `Setze zuerst die obere Grenze ${bText(B)} in $H(x)=${fxTex(fracStyle(di.F), SF)}$ ein, danach die untere Grenze ${bText(A)}.` };
    return clampRows({ context: `exptrig3 ${tpl} ${fxInp(f)} ${fxInp(g)} ${ma} ${mb} ${a} ${b}`, steps: [s1, s2] });
  });
}
const expTrig = (level: Level, rng: Rng): Draft => (level === 1 ? expTrigL1(rng) : level === 2 ? expTrigL2(rng) : expTrigL3(rng));

// ===========================================================================
// flinhalt-parameter

const rCoef = (k: R, v: string, p = 1): string => { const [n, d] = k; const body = p === 1 ? v : `${v}${"⁰¹²³⁴⁵⁶⁷⁸⁹"[p]}`; return d === 1 ? `${n === 1 ? "" : n}${body}` : `${n === 1 ? "" : n}${body}/${d}`; };
function paramL1(rng: Rng): Draft {
  return retry(() => {
    const gKind = pick(rng, ["recip2", "recip3", "x", "x2", "x3", "sqrt"] as const);
    const g = gKind === "recip2" ? fx(tPow(1, -2)) : gKind === "recip3" ? fx(tPow(1, -3)) : gKind === "x" ? fxPoly([0, 1]) : gKind === "x2" ? fxPoly([0, 0, 1]) : gKind === "x3" ? fxPoly([0, 0, 0, 1]) : fx(tPow(1, 0.5));
    const [a, b] = gKind === "sqrt" ? pick(rng, [[1, 4], [1, 9], [0, 4], [4, 9]]) : gKind.startsWith("recip") ? pick(rng, [[1, 2], [1, 3], [2, 4], [1, 4]]) : pick(rng, [[0, 1], [0, 2], [1, 2], [0, 3], [1, 3], [0, 4]]);
    const di = defInt(g, bq(a), bq(b));
    const k = toR(di.val);
    if (k[0] === 0) return null;
    const t0 = pick(rng, [2, 3, 4, 5, 6, 8, 9, 10]);
    const A0 = rMul(k, mkR(t0));
    const fTex = gKind === "recip2" ? "\\frac{t}{x^{2}}" : gKind === "recip3" ? "\\frac{t}{x^{3}}" : gKind === "x" ? "t\\cdot x" : gKind === "x2" ? "t\\cdot x^{2}" : gKind === "x3" ? "t\\cdot x^{3}" : "t\\cdot\\sqrt{x}";
    const head = mathLine(`f_t(x)=${fTex}\\quad(t>0)`);
    const kTxt = rCoef(k, "t");
    const A0txt = A0[1] === 1 ? String(A0[0]) : `${A0[0]}/${A0[1]}`;
    const s1 = { ...step(`Bestimme den Flächeninhalt A(t) zwischen dem Graphen von f_t und der x-Achse über ${ivText(a, b)} in Abhängigkeit von t.`, [head, { t: "text", parts: ["A(t) = ", tf(kTxt, { ...KEYS_A, vars: ["t"] }, [{ term: rCoef(mkR(1), "t"), message: "Der Faktor aus dem Integral über den Rest fehlt.", why: "t ist ein fester Faktor; das Integral über den Rest liefert eine Zahl.", tag: "Integral vergessen", short: "t · ∫(…) dx.", code: "param.integral-fehlt", row: 0 }])] }],
      `Die Grenzen sind ${a} und ${b}. Was passiert mit dem Faktor t beim Integrieren?`, `A(t) = ${mn(kTxt)}.`, [
        wl("Faktor herausziehen", "t ist eine feste Zahl: Es steht vor dem Integral.", `A(t)=\\int_{${a}}^{${b}}${fTex}\\,\\mathrm{d}x=t\\cdot\\int_{${a}}^{${b}}${gKind === "recip2" ? "\\frac{1}{x^{2}}" : gKind === "recip3" ? "\\frac{1}{x^{3}}" : gKind === "x" ? "x" : gKind === "x2" ? "x^{2}" : gKind === "x3" ? "x^{3}" : "\\sqrt{x}"}\\,\\mathrm{d}x=t\\cdot ${di.tex}=${rTex(k) === "1" ? "" : rTex(k)}t`),
      ]), hintRetry: `Der Faktor t bleibt beim Integrieren vorne stehen. Integriere zuerst nur den Rest über ${ivText(a, b)}.` };
    const s2 = { ...step(`Für welches t ist der Flächeninhalt gleich ${A0txt}?`, [head, { t: "text", parts: ["t = ", num(t0, { signed: false, decimal: false, width: 3, mistakes: [mk(Math.round(rv(A0)), "Das ist der Flächeninhalt, nicht t.", "Löse A(t) = A nach t auf.", "param.wert-statt-t", { tag: "A statt t", rule: "Gesucht ist die Stelle t, an der A(t) den gegebenen Wert hat.", next: "Setze A(t) gleich dem Wert und löse nach t auf.", short: "A(t) = Wert nach t auflösen.", row: 0 })].filter((m) => m.value !== t0) })] }], `Setze den Term A(t) aus Schritt 1 gleich ${A0txt}. Welches t löst die Gleichung?`, `t = ${t0}.`, [wl("Gleichung lösen", "A(t) wird gleich dem gegebenen Wert gesetzt.", `${rCoef(k, "t").replace(/⁰|¹/g, "")}=${A0txt}\\;\\Rightarrow\\;t=${t0}`.replace("/", "/"))]), hintRetry: `Setze A(t) = ${A0txt} und teile beide Seiten durch den Faktor vor t. Danach steht t allein.` };
    return clampRows({ context: `param1 ${gKind} ${a} ${b} t0=${t0}`, steps: [s1, s2] });
  });
}
function paramL2(rng: Rng): Draft {
  return retry(() => {
    const p = pick(rng, [1, 2, 3, 1 / 2, 4]); const q = pick(rng, [-1, -2, 0, 1 / 2, -1 / 2, -3, 1]);
    if (!(p > q)) return null;
    const k = rMul(mkR(2), rDiv(toR(p - q), mkR(3)));
    const t0 = pick(rng, [1, 2, 3, 4, 5]);
    const A0 = rMul(k, mkR(t0 ** 3));
    const f = fxPoly([0, 0, p]), g = fxPoly([0, 0, q]);
    const head = mathLine(`f(x)=${fxTex(f, SF)},\\quad g(x)=${fxTex(g, SF)}\\quad(t>0)`);
    const coefTxt = `${rInp(k).replace(/^(-?\d+)\/(\d+)$/, "$1/$2")}`;
    const ans = k[1] === 1 ? `${k[0] === 1 ? "" : k[0]}t³` : `${k[0] === 1 ? "" : k[0]}t³/${k[1]}`;
    void coefTxt;
    const A0txt = A0[1] === 1 ? String(A0[0]) : `${A0[0]}/${A0[1]}`;
    const s1 = { ...step("Bestimme den Flächeninhalt A(t) der Fläche zwischen den Graphen von f und g über [−t; t] in Abhängigkeit von t.", [head, { t: "text", parts: ["A(t) = ", tf(ans, { ...KEYS_A, vars: ["t"] }, [{ term: ans.replace("t³", "t²"), message: "Beim Integrieren steigt die Hochzahl um 1.", why: "Die Stammfunktion von x² hat x³.", tag: "Hochzahl falsch", short: "Stammfunktion von x² ist x³/3.", code: "param.hochzahl", row: 0 }])] }],
      `In $f$ steht $${fxTex(f, SF)}$, in $g$ $${fxTex(g, SF)}$. Welche Parabel ergibt die Differenz?`, `A(t) = ${mn(ans)}.`, [
        wl("Differenz", "Oberer minus unterer Graph.", `f(x)-g(x)=${fxTex(f, SF)}-${q < 0 ? `\\left(${fxTex(g, SF)}\\right)` : `${q === 0 ? "0" : fxTex(g, SF)}`}=${fxTex(fx(tPoly(p - q, 2)), SF)}`),
        wl("Integral", "Stammfunktion bilden, Grenzen −t und t einsetzen.", `A(t)=\\int_{-t}^{t}${fxTex(fx(tPoly(p - q, 2)), SF).startsWith("\\frac") ? `\\left(${fxTex(fx(tPoly(p - q, 2)), SF)}\\right)` : fxTex(fx(tPoly(p - q, 2)), SF)}\\,\\mathrm{d}x=2\\cdot ${rTex(rDiv(toR(p - q), mkR(3)))}\\,t^{3}=${rTex(k) === "1" ? "" : rTex(k)}t^{3}`),
      ]), hintRetry: `Bilde zuerst die Differenz $f(x)-g(x)$; sie ist $${fxTex(fx(tPoly(p - q, 2)), SF)}$. Integriere dann über [−t; t].` };
    const s2 = { ...step(`Der Flächeninhalt beträgt ${A0txt}. Bestimme t (t > 0).`, [head, { t: "text", parts: ["t = ", num(t0, { signed: false, decimal: false, width: 3 })] }], `Es gilt A(t) = ${ans}. Für welches t > 0 wird dieser Term gleich ${A0txt}?`, `t = ${t0}.`, [wl("Gleichung lösen", "A(t) = gegebener Wert.", `${ans.replace("³", "^{3}").replace(/(\d+)\/(\d+)/, "$1/$2")}=${A0txt}\\;\\Rightarrow\\;t^{3}=${t0 ** 3}\\;\\Rightarrow\\;t=${t0}`)]), hintRetry: `Teile den Wert ${A0txt} zuerst durch den Faktor vor t³. Danach bleibt eine Gleichung für t³.` };
    return clampRows({ context: `param2 p=${p} q=${q} t0=${t0}`, steps: [s1, s2] });
  });
}
function paramL3(rng: Rng): Draft {
  return retry(() => {
    const a = pick(rng, [1, 2, 3, 6, 1 / 2, 1 / 3, 1 / 4, 3 / 4, 3 / 2, 4, 5, 2 / 3]); const b = pick(rng, [2, 4, 6, 8, 10]);
    if ((a * b * b) / 4 > 12) return null;
    const total = rMul(toR(a), mkR(b ** 3, 6));
    if (total[1] > 12) return null;
    const f = fxPoly([0, a * b, -a]);
    const side = pick(rng, ["left", "right"] as const);
    const AL = fxPoly([0, 0, (a * b) / 2, -a / 3]);
    const AR = fxPoly([rv(total), 0, -(a * b) / 2, a / 3]);
    const Atp = side === "left" ? AL : AR;
    if (!niceFx(Atp)) return null;
    const half = b / 2;
    const others = Array.from({ length: b - 1 }, (_, i) => i + 1).filter((x) => x !== half);
    if (!others.length) return null;
    const tCand = coin(rng) ? half : pick(rng, others);
    const At = (t: number): R => toR(side === "left" ? (a * b) / 2 * t * t - (a / 3) * t ** 3 : rv(total) - (a * b) / 2 * t * t + (a / 3) * t ** 3);
    const yes = tCand === half;
    const head = mathLine(`f(x)=${fxTex(f, SF)}`);
    if (Math.ceil((a * b * b) / 4 + 1) > 12) return null;
    const pic = coord({ xMin: -1, xMax: b + 1, yMin: -1, yMax: Math.ceil((a * b * b) / 4 + 1) } as never, { graphs: [{ fn: fxFn(f), label: "f" }], areas: [areasFor(f, undefined, 0, b)], vlines: [{ x: tCand, label: "x = t", color: "coral" as const }] } as never);
    const sideTxt = side === "left" ? "linken" : "rechten";
    const totalTxt = total[1] === 1 ? String(total[0]) : `${total[0]}/${total[1]}`;
    const Atxt = fxInp(Atp, { sty: "frac", v: "t" });
    const lims = side === "left" ? "0}^{t" : "t}^{" + b;
    const wrongTerm = side === "left" ? fxInp(fxPoly([0, 0, a * b, -a]), { sty: "frac", v: "t" }) : fxInp(fxPoly([rv(total), 0, -a * b, a]), { sty: "frac", v: "t" });
    const s1 = { ...step(`Die Gerade x = t (0 < t < ${b}) teilt die Fläche zwischen dem Graphen von f und der x-Achse. Gib den Inhalt A(t) des ${sideTxt} Teils an.`, [head, pic, { t: "text", parts: ["A(t) = ", tf(Atxt, { ...KEYS_A, vars: ["t"] }, [{ term: wrongTerm, message: "Beim Integrieren wird durch den neuen Exponenten geteilt.", why: "Die Stammfunktion von x ist x²/2, die von x² ist x³/3.", tag: "nicht durch neuen Exponenten geteilt", short: "Durch den neuen Exponenten teilen.", code: "param.exponent-teilen", row: 0 }])] }],
      side === "left" ? "Integriere f von 0 bis t; die Obergrenze t bleibt als Variable stehen." : "Integriere f von t bis " + b + "; die Untergrenze t bleibt als Variable stehen.", `A(t) = ${mn(Atxt)}.`, [
        wl("Integral mit Grenze t", side === "left" ? "Von 0 bis t integrieren." : `Von t bis ${b} integrieren: obere Grenze minus untere Grenze, die untere Grenze ist t.`, `A(t)=\\int_{${lims}}\\left(${fxTex(f, SF)}\\right)\\mathrm{d}x=\\left[${fxTex(fxPoly([0, 0, (a * b) / 2, -a / 3]), { sty: "frac", v: "x" })}\\right]_{${side === "left" ? "0}^{t" : `t}^{${b}`}}=${fxTex(Atp, { sty: "frac", v: "t" })}`),
      ]), hintRetry: `Bilde zuerst die Stammfunktion von $${fxTex(f, SF)}$. Setze dann die Grenzen ein; die ${side === "left" ? "obere" : "untere"} Grenze t bleibt als Variable stehen.` };
    const v = At(tCand);
    const s2 = { ...step(`Berechne A(${tCand}).`, [head, { t: "text", parts: [`A(${tCand}) = `, tf(rInp(v), KEYS_A, [])] }], `Für t gilt hier ${tCand}. Was ergibt der Term A(t) dann?`, `A(${tCand}) = ${mn(rInp(v))}.`, [wl("Einsetzen", "t durch den Wert ersetzen.", `A(${tCand})=${fxTex(Atp, { sty: "frac", v: `\\left(${tCand}\\right)` })}=${rTex(v)}`)]), hintRetry: `Setze ${tCand} für t in $${fxTex(Atp, { sty: "frac", v: "t" })}$ ein.` };
    const s3 = step(`Die ganze Fläche hat den Inhalt ${totalTxt}. Halbiert die Gerade x = ${tCand} die Fläche?`, [head, pic, { t: "text", parts: ["Die Gerade halbiert die Fläche: ", { gap: "select", options: ["ja", "nein"], answer: yes ? 0 : 1, mistakes: [{ option: yes ? 1 : 0, message: yes ? "Der halbe Flächeninhalt ist genau so groß wie A(t)." : "A(t) ist nicht die Hälfte der ganzen Fläche.", why: "Vergleiche A(t) mit der Hälfte der ganzen Fläche.", tag: "Halbierung falsch beurteilt", short: "A(t) mit dem halben Gesamtwert vergleichen.", row: 0 }] }, "."] }],
      `Die ganze Fläche hat ${totalTxt}. Vergleiche A(${tCand}) mit der Hälfte.`, yes ? "Ja: A(t) ist die Hälfte." : "Nein: A(t) ist nicht die Hälfte.", [wl("Vergleichen", `Die Hälfte der ganzen Fläche ist $${rTex(rMul(total, mkR(1, 2)))}$.`, `A(${tCand})=${rTex(v)}${yes ? "=" : "\\neq"}${rTex(rMul(total, mkR(1, 2)))}=\\frac{1}{2}\\cdot ${rTex(total)}`)]);
    return clampRows({ context: `param3 a=${a} b=${b} t=${tCand} ${side}`, steps: [s1, s2, s3] });
  });
}
const parameter = (level: Level, rng: Rng): Draft => (level === 1 ? paramL1(rng) : level === 2 ? paramL2(rng) : paramL3(rng));

// ===========================================================================
// flinhalt-sachkontext

/** Einheiten in jeder Zeile: Zahlenwertgleichung mit Festlegung am Zeilenende */
const withUnit = (lines: ReturnType<typeof wl>[], u: string): ReturnType<typeof wl>[] => lines.map((l) => (l.math ? { ...l, math: l.math.replace(/\\end\{aligned\}$/, `\\quad(x\\text{ in m};\\ ${l.title === "Probe durch Ableiten" ? "f'(x)" : "F(x)"}\\text{ in ${l.title === "Probe durch Ableiten" ? "m" : u === "m²" ? "m}^{2}\\text{" : "m"}})\\end{aligned}`).replace(/^([^\\]*)$/, (m) => m) } : l));
const unitFmt = (r: R, u: string): string => `${rTex(r)}\\,\\text{${u.replace("²", "}^{2}\\text{").replace("³", "}^{3}\\text{")}}`.replace(/\\text\{\}/g, "");
function sachL1(rng: Rng): Draft {
  return retry(() => {
    const kind = pick(rng, ["beet", "oeffnung", "rasen", "fenster"] as const);
    const r = pick(rng, [2, 3, 4, 5, 6]); const k = pick(rng, [1, 1 / 2, 1 / 4, 2, 1 / 3, 3 / 4, 3, 2 / 3, 1 / 5, 1 / 6]);
    const f = fxPoly([k * r * r, 0, -k]);
    if (!niceFx(f) || k * r * r > (kind === "oeffnung" ? 10 : kind === "fenster" ? 3 : 4)) return null;
    const di = defInt(f, bq(-r), bq(r));
    const ctxText = kind === "beet" ? "Ein Beet wird von einem geraden Weg (x-Achse) und einem parabelförmigen Zaun begrenzt, der dem Graphen von f folgt."
      : kind === "oeffnung" ? "Eine Brücke hat unter ihrem Bogen eine Öffnung für das Wasser; die Wasserfläche liegt auf der x-Achse, der Bogen folgt dem Graphen von f."
        : kind === "fenster" ? "Ein Fenster hat unten eine gerade Kante (x-Achse) und oben einen Bogen, der dem Graphen von f folgt."
          : "Eine Rasenfläche liegt zwischen einer Straße (x-Achse) und einer Hecke, die dem Graphen von f folgt.";
    const head: Content = { t: "text", parts: [`${ctxText} Es gilt $f(x)=${fxTex(f, SF)}$ für ${mn(String(-r))} ≤ x ≤ ${r}. Alle Maße sind in m.`] };
    const pic = areaPic([{ f, label: "f" }], -r, r, [areasFor(f, undefined, -r, r)], [-r, r]);
    const s1 = { ...step("Bilde eine Stammfunktion F von f.", [head, pic, { t: "text", parts: ["F(x) = ", antiField(f, KEYS_A)] }], `Der Integrand ist $${fxTex(f, SF)}$. Wie integrierst du jedes Glied für sich?`, `F(x) = ${mn(fxInp(fracStyle(di.F), SF))}.`, withUnit(workedAnti(f, "f"), "m²")), hintRetry: `Integriere die Glieder getrennt. Beim x²-Glied steigt die Hochzahl auf 3; danach teilst du durch 3.` };
    const s2 = { ...step("Berechne den Flächeninhalt.", [head, pic, { t: "text", parts: ["A = ", tf(di.inp, KEYS_A, [{ term: `${rInp(toR(di.val / 2))}`, message: "Das ist nur die halbe Fläche (von 0 bis ${r}).".replace("${r}", String(r)), why: "Die Fläche reicht von −r bis r.", tag: "halbe Fläche", short: "Von −r bis r integrieren.", code: "sach.halbe-flaeche", row: 0 }].filter((m) => m.term !== di.inp)), " m²"] }],
      `Die Grenzen sind ${-r} und ${r}. Welche Stammfunktion setzt du ein?`, `A = ${mn(di.inp)} m².`, [
        wl("Flächeninhalt", "Alle Längen sind in m, der Flächeninhalt also in m².", `\\begin{aligned}A&=\\int_{${-r}}^{${r}}f(x)\\,\\mathrm{d}x=\\left[${fxTex(fracStyle(di.F), SF)}\\right]_{${-r}}^{${r}}\\\\&=${di.Fb.tex}-\\left(${di.Fa.tex}\\right)\\,\\text{m}^{2}=${rTex(toR(di.val))}\\,\\text{m}^{2}\\end{aligned}`),
      ]), hintRetry: `Setze zuerst die obere Grenze ${r} in $F(x)=${fxTex(fracStyle(di.F), SF)}$ ein, danach die untere Grenze ${mn(String(-r))}.` };
    return clampRows({ context: `sach1 ${kind} r=${r} k=${k}`, steps: [s1, s2] });
  });
}
function sachL2(rng: Rng): Draft {
  return retry(() => {
    const kind = pick(rng, ["graben", "kanal", "bach"] as const);
    const w = pick(rng, [2, 3, 4]); const k = pick(rng, [1 / 4, 1 / 2, 1 / 3, 1, 1 / 8, 3 / 4]);
    const h = k * w * w;
    const f = fxPoly([-h, 0, k]);
    if (!niceFx(f) || h > (kind === "bach" ? 2 : 3)) return null;
    const di = defInt(fxPoly([h, 0, -k]), bq(-w), bq(w));
    const Ar = toR(di.val);
    const lens = [6, 8, 10, 12, 15, 20, 24, 30, 36, 40, 45, 50, 60].filter((l) => rMul(Ar, mkR(l))[1] === 1);
    if (!lens.length) return null;
    const l = pick(rng, lens);
    const V = rMul(Ar, mkR(l));
    const noun = kind === "graben" ? "Ein Graben" : kind === "kanal" ? "Ein Bewässerungskanal" : "Ein Bachbett";
    const verb = kind === "bach" ? "Es" : kind === "graben" ? "Er" : "Er";
    const head: Content = { t: "text", parts: [`${noun} hat einen Querschnitt, dessen Boden dem Graphen von f folgt; die Wasserlinie liegt auf der x-Achse. Es gilt $f(x)=${fxTex(f, SF)}$ für ${mn(String(-w))} ≤ x ≤ ${w}. ${verb} ist ${l} m lang, alle anderen Maße sind in m.`] };
    const pic = areaPic([{ f, label: "f" }], -w, w, [areasFor(f, undefined, -w, w)], [-w, w]);
    const integ = fxPoly([h, 0, -k]);
    const s1 = { ...step("Gib den Integranden an: Wasserlinie minus Boden, also 0 − f(x).", [head, pic, { t: "text", parts: ["0 − f(x) = ", tf(fxInp(integ, SF), KEYS_A, [{ term: fxInp(f, SF), message: "Die Wasserlinie liegt oben: Dann ist der Integrand positiv.", why: "Oberer Graph minus unterer Graph.", tag: "Reihenfolge vertauscht", short: "Oben (Wasserlinie) minus unten (Boden).", code: "sach.reihenfolge", row: 0 }])] }], `Der Boden liegt bei $${fxTex(f, SF)}$: Welches Vorzeichen hat die Tiefe?`, `0 − f(x) = ${mn(fxInp(integ, SF))}.`, [wl("Tiefe des Wassers", "Die Tiefe des Wassers an der Stelle x ist Wasserlinie minus Boden (Einheit m).", `0-f(x)=-\\left(${fxTex(f, SF)}\\right)=${fxTex(integ, SF)}\\;\\text{(in m)}`)]), hintRetry: `In f steht $${fxTex(f, SF)}$. Beim Abziehen von 0 bekommt jedes Glied von f ein Minus.` };
    const s2 = { ...step("Berechne den Flächeninhalt des Querschnitts.", [head, pic, { t: "text", parts: ["A = ", tf(rInp(Ar), KEYS_A, [], {}), " m²"] }], `Integriere die Tiefe von ${mn(String(-w))} bis ${w}; die Einheit ist m².`, `A = ${mn(rInp(Ar))} m².`, [
      wl("Tiefe des Wassers", "Wasserlinie minus Boden (Einheit m).", `d(x)=0-f(x)=${fxTex(integ, SF)}\\;\\text{(in m)}`),
      ...withUnit(workedAnti(integ, "d").slice(0, 1), "m²"),
      wl("Querschnitt", "Alle Längen in m: der Flächeninhalt in m².", `A=\\int_{${-w}}^{${w}}\\left(${fxTex(integ, SF)}\\right)\\mathrm{d}x=\\left[${fxTex(fracStyle(di.F), SF)}\\right]_{${-w}}^{${w}}\\,\\text{m}^{2}=${rTex(Ar)}\\,\\text{m}^{2}`),
    ]), hintRetry: `Setze zuerst die obere Grenze ${w} in $F(x)=${fxTex(fracStyle(di.F), SF)}$ ein, danach die untere Grenze ${mn(String(-w))}.` };
    const s3 = step(`Berechne das Volumen des Wassers bei einer Länge von ${l} m.`, [head, { t: "text", parts: ["V = ", tf(rInp(V), KEYS_A, [{ term: rInp(Ar), message: "Das ist die Querschnittsfläche in m². Das Volumen ist Querschnitt mal Länge.", why: "Das Volumen hat die Einheit m³.", tag: "Länge vergessen", short: "V = A · Länge.", code: "sach.laenge-vergessen", row: 0 }].filter((m) => m.term !== rInp(V))), " m³"] }],
      `Bei ${l} m Länge: Wie verrechnest du die Querschnittsfläche mit der Länge?`, `V = ${mn(rInp(V))} m³.`, [wl("Volumen", "Querschnitt mal Länge: m² · m = m³.", `V=A\\cdot l=${rTex(Ar)}\\,\\text{m}^{2}\\cdot ${l}\\,\\text{m}=${rTex(V)}\\,\\text{m}^{3}`)]);
    return clampRows({ context: `sach2 ${kind} w=${w} k=${k} l=${l}`, steps: [s1, s2, s3] });
  });
}
function sachL3(rng: Rng): Draft {
  return retry(() => {
    const kind = pick(rng, ["wall", "mauer"] as const);
    const h1 = pick(rng, [4, 6, 8]); const w1 = pick(rng, [4, 6]); const k1 = h1 / (w1 * w1);
    const inner = pick(rng, [1, 2, 3]); const h2 = pick(rng, [1, 2, 3].filter((x) => x < h1)); const k2 = h2 / (inner * inner);
    const f = fxPoly([h1, 0, -k1]), g = fxPoly([h2, 0, -k2]);
    if (!niceFx(f) || !niceFx(g)) return null;
    const A_f = defInt(f, bq(-w1), bq(w1)); const A_g = defInt(fxPoly([h2, 0, -k2]), bq(-inner), bq(inner));
    const Ar = rSub(toR(A_f.val), toR(A_g.val));
    if (Ar[1] > 12) return null;
    for (let i = 0; i <= 40; i++) { const x = -inner + (2 * inner * i) / 40; if (fxVal(g, x) > fxVal(f, x) + 1e-9) return null; }
    const lens = [6, 9, 12, 15, 18, 20, 24, 30, 36, 45].filter((l) => rMul(Ar, mkR(l))[1] === 1);
    if (!lens.length) return null;
    const l = pick(rng, lens);
    const V = rMul(Ar, mkR(l));
    const noun = kind === "wall" ? "Ein Erdwall" : "Ein Deich";
    const head: Content = { t: "text", parts: [`${noun} hat einen Querschnitt, der außen vom Graphen von f und der x-Achse begrenzt wird. Im Inneren liegt ${kind === "wall" ? "ein Lagerraum" : "ein Entwässerungsgang"}, dessen Querschnitt unter dem Graphen von g zwischen den Nullstellen von g liegt. `, `$f(x)=${fxTex(f, SF)}$, $g(x)=${fxTex(g, SF)}$; alle Maße in m. Die Länge beträgt ${l} m.`] };
    const pic = areaPic([{ f, label: "f" }, { f: g, label: "g", color: "muted" as const, domain: [-inner, inner] as [number, number] }], -w1, w1, [areasFor(f, undefined, -w1, w1), areasFor(g, undefined, -inner, inner)], [-w1, w1, -inner, inner]);
    const stage = (name: string, dd: DefInt, txt: string): string => `${name}=${dd.tex}\\,\\text{${txt}}`;
    void stage;
    const s1 = { ...step("Berechne den Flächeninhalt A_f zwischen dem Graphen von f und der x-Achse.", [head, pic, { t: "text", parts: ["A_f = ", tf(rInp(toR(A_f.val)), KEYS_A, []), " m²"] }], `Integriere f von ${mn(String(-w1))} bis ${w1}; die Einheit ist m².`, `A_f = ${mn(rInp(toR(A_f.val)))} m².`, [wl("Fläche unter f", "Alle Längen in m: m².", `A_f=\\int_{${-w1}}^{${w1}}f(x)\\,\\mathrm{d}x=${rTex(toR(A_f.val))}\\,\\text{m}^{2}`)]), hintRetry: `Integriere f von ${mn(String(-w1))} bis ${w1} gliedweise. Beim x²-Glied steigt die Hochzahl auf 3; danach teilst du durch 3.` };
    const s2 = { ...step("Berechne den Flächeninhalt A_g zwischen dem Graphen von g und der x-Achse (Hohlraum).", [head, pic, { t: "text", parts: ["A_g = ", tf(rInp(toR(A_g.val)), KEYS_A, []), " m²"] }], `Die Grenzen sind die Nullstellen von g (${mn(String(-inner))} und ${inner}).`, `A_g = ${mn(rInp(toR(A_g.val)))} m².`, [wl("Fläche unter g", "Von Nullstelle zu Nullstelle: m².", `A_g=\\int_{${-inner}}^{${inner}}g(x)\\,\\mathrm{d}x=${rTex(toR(A_g.val))}\\,\\text{m}^{2}`)]), hintRetry: `Bilde zuerst eine Stammfunktion von $${fxTex(g, SF)}$. Setze dann ${mn(String(-inner))} und ${inner} ein.` };
    const s3 = step("Berechne den Flächeninhalt A des Querschnitts (Material).", [head, { t: "text", parts: ["A = ", tf(rInp(Ar), KEYS_A, [{ term: rInp(toR(A_f.val)), message: "Das ist die Fläche unter f: Der Hohlraum fehlt noch.", why: "Vom Querschnitt wird der Hohlraum abgezogen.", tag: "Hohlraum vergessen", short: "A = A_f − A_g.", code: "sach.hohlraum", row: 0 }].filter((m) => m.term !== rInp(Ar))), " m²"] }], `Die Fläche unter f reicht von ${-w1} bis ${w1}, der Hohlraum von ${-inner} bis ${inner}. Was wird abgezogen?`, `A = ${mn(rInp(Ar))} m².`, [wl("Querschnitt", "Außenfläche minus Hohlraum.", `A=A_f-A_g=${rTex(toR(A_f.val))}\\,\\text{m}^{2}-${rTex(toR(A_g.val))}\\,\\text{m}^{2}=${rTex(Ar)}\\,\\text{m}^{2}`)]);
    const s4 = step(`Berechne das Volumen des Materials bei einer Länge von ${l} m.`, [head, { t: "text", parts: ["V = ", tf(rInp(V), KEYS_A, [{ term: rInp(Ar), message: "Das ist die Querschnittsfläche in m². Das Volumen ist Querschnitt mal Länge.", why: "Das Volumen hat die Einheit m³.", tag: "Länge vergessen", short: "V = A · Länge.", code: "sach.laenge-vergessen", row: 0 }].filter((m) => m.term !== rInp(V))), " m³"] }], `Bei ${l} m Länge: Wie verrechnest du die Querschnittsfläche mit der Länge?`, `V = ${mn(rInp(V))} m³.`, [wl("Volumen", "Querschnitt mal Länge: m² · m = m³.", `V=A\\cdot l=${rTex(Ar)}\\,\\text{m}^{2}\\cdot ${l}\\,\\text{m}=${rTex(V)}\\,\\text{m}^{3}`)]);
    return clampRows({ context: `sach3 ${kind} h1=${h1} w1=${w1} k2=${k2} l=${l}`, steps: [s1, s2, s3, s4] });
  });
}
const sach = (level: Level, rng: Rng): Draft => (level === 1 ? sachL1(rng) : level === 2 ? sachL2(rng) : sachL3(rng));

// ===========================================================================
// flinhalt-ln-flaeche [eA]

function lnFlaeche(level: Level, rng: Rng): Draft {
  return retry(() => {
    if (level === 1) {
      const c = pick(rng, [1, 2, 3, 4, 5, 1 / 2, 3 / 2, 6]);
      const [a, b] = pick(rng, [[2, 5], [1, 4], [1, 3], [2, 6], [3, 4], [1, 2], [2, 8], [1, 10], [3, 9]]);
      const f = fx(tPow(c, -1));
      const di = defInt(f, bq(a), bq(b), { ln: true });
      const pic = areaPic([{ f, label: "f" }], a, b, [areasFor(f, undefined, a, b)], []);
      const head = mathLine(`f(x)=${fxTex(f, SF)}`);
      const s1 = { ...step("Bilde eine Stammfunktion F von f.", [head, { t: "text", parts: ["F(x) = ", antiField(f, K_LN, { ln: true })] }], `Über ${ivText(a, b)} ist $${fxTex(f, SF)}$ zu integrieren. Welche Stammfunktion gehört dazu?`, `F(x) = ${mn(fxInp(fracStyle(di.F), SF))}.`, workedAnti(f, "f", { ln: true })), hintRetry: `Aus $\\frac{1}{x}$ wird beim Integrieren $\\ln\\left(x\\right)$. Was bleibt vom Faktor ${c} davor stehen?` };
      const s2 = { ...step(`Berechne den Flächeninhalt A unter dem Graphen von f über ${ivText(a, b)} exakt.`, [head, pic, { t: "text", parts: ["A = ", exField(di, K_LN, [{ term: `-(${di.inp})`, message: "Ein Flächeninhalt ist nie negativ.", why: "Der Graph liegt oberhalb der Achse.", tag: "negativer Flächeninhalt", short: "Flächeninhalt > 0.", row: 0 }])] }],
        `Die Grenzen sind ${a} und ${b}. Wie verrechnest du ln(${a}) und ln(${b})?`, `A = ${mn(di.inp)}.`, [wl("Flächeninhalt", "Der Graph liegt oberhalb der Achse.", `A=\\int_{${a}}^{${b}}${fxTex(f, SF)}\\,\\mathrm{d}x=\\left[${fxTex(fracStyle(di.F), SF)}\\right]_{${a}}^{${b}}=${di.Fb.tex}-${di.Fa.tex}=${di.tex}`)]), hintRetry: `Setze zuerst ${b} in $F(x)=${fxTex(fracStyle(di.F), SF)}$ ein, danach ${a}. Ziehe dann den zweiten Wert vom ersten ab.` };
      return clampRows({ context: `lnfl1 c=${c} ${a} ${b}`, steps: [s1, s2] });
    }
    if (level === 2) {
      const c = pick(rng, [1, 2, 3]); const d = pick(rng, [1, 2, 3, 4]);
      const [a, b] = pick(rng, [[1, 2], [1, 3], [2, 4], [1, 4], [2, 3], [1, 5]]);
      const sign = pick(rng, [1, -1]);
      const f = fx(tPow(sign * c, -1), tPoly(-sign * d, 0));
      // f hat durchgehend ein Vorzeichen auf [a; b]
      const vals = Array.from({ length: 30 }, (_, i) => fxVal(f, a + ((b - a) * i) / 29));
      const above = vals.every((v) => v > 1e-9), below = vals.every((v) => v < -1e-9);
      if (!above && !below) return null;
      const di = defInt(f, bq(a), bq(b), { ln: true });
      const A = absExact(di);
      const head = mathLine(`f(x)=${fxTex(f, SF)}`);
      const pic = areaPic([{ f, label: "f" }], a, b, [areasFor(f, undefined, a, b)], []);
      const opts = ["oberhalb der x-Achse", "unterhalb der x-Achse", "teils oberhalb, teils unterhalb", "nicht bestimmbar"];
      const rightO = above ? opts[0] : opts[1];
      const s1 = step(`Wo liegt der Graph von f im Intervall ${ivText(a, b)}?`, [head, pic, mcq(rng, { text: rightO }, opts.filter((o) => o !== rightO).map((o): Opt => ({ text: o, message: "Prüfe einen Funktionswert im Intervall, z. B. an der Stelle " + a + ".", why: "Das Vorzeichen von f entscheidet, ob das Integral positiv oder negativ ist.", tag: "Lage zur Achse", short: "Funktionswert prüfen.", row: 0 })), 4)], `Über ${ivText(a, b)}: Setze eine Stelle wie ${a} in f ein. Welches Vorzeichen hat f dort?`, `Der Graph liegt ${rightO}.`, [wl("Lage", `An der Stelle ${a} gilt f(${a}) ${above ? ">" : "<"} 0.`, `f(${a})=${rTex(toR(fxVal(f, a)))}${above ? ">" : "<"}0`)]);
      const s2 = { ...step("Bilde eine Stammfunktion F von f.", [head, { t: "text", parts: ["F(x) = ", antiField(f, K_LN, { ln: true })] }], `Der Integrand ist $${fxTex(f, SF)}$. Welche Stammfunktion hat der Bruch?`, `F(x) = ${mn(fxInp(fracStyle(di.F), SF))}.`, workedAnti(f, "f", { ln: true })), hintRetry: `Aus $\\frac{1}{x}$ wird $\\ln\\left(x\\right)$; der Faktor ${mn(String(sign * c))} davor bleibt stehen. Den Summanden ohne x integrierst du danach.` };
      const s3 = { ...step(`Berechne den Flächeninhalt A zwischen dem Graphen von f und der x-Achse über ${ivText(a, b)} exakt.`, [head, pic, { t: "text", parts: ["A = ", exField(A, K_LN, above ? [{ term: `-(${A.inp})`, message: "Ein Flächeninhalt ist nie negativ.", why: "Der Graph liegt oberhalb der Achse.", tag: "negativer Flächeninhalt", short: "Flächeninhalt > 0.", row: 0 }] : [{ term: di.inp, message: "Das ist das Integral. Der Graph liegt unterhalb der Achse: Es ist negativ.", why: "Der Flächeninhalt ist der Betrag des Integrals.", tag: "Integral statt Flächeninhalt", short: "A = −Integral, da f < 0.", code: "flaeche.integral-statt-flaeche", row: 0 }])] }],
        `Über ${ivText(a, b)} liegt der Graph ${above ? "oberhalb" : "unterhalb"} der Achse. Was folgt daraus für A?`, `A = ${mn(A.inp)}.`, [wl("Flächeninhalt", above ? "Der Graph liegt oberhalb: A ist das Integral." : "Der Graph liegt unterhalb: A ist der Betrag des Integrals.", `${above ? "A=" : "A=\\left|"}\\int_{${a}}^{${b}}\\left(${fxTex(f, SF)}\\right)\\mathrm{d}x${above ? "" : "\\right|"}=${above ? "" : "\\left|"}${di.tex}${above ? "" : "\\right|"}=${A.tex}`)]), hintRetry: `Setze zuerst ${b} in $F(x)=${fxTex(fracStyle(di.F), SF)}$ ein, danach ${a}.${above ? "" : " Da der Graph unterhalb der Achse liegt, nimmst du vom Ergebnis den Betrag."}` };
      return clampRows({ context: `lnfl2 sign=${sign} c=${c} d=${d} ${a} ${b}`, steps: [s1, s2, s3] });
    }
    // Stufe 3: Hyperbel c/x und Gerade g(x) = μ(x₁ + x₂) − μx, die sich in x₁ und x₂ schneiden (c = μ·x₁·x₂)
    const [x1, x2] = pick(rng, [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [1, 5], [2, 6], [1, 6], [3, 4], [2, 5], [3, 6], [1, 8], [4, 6], [2, 8]]);
    const mu = pick(rng, [1, 1, 2, 1 / 2, 3, 4, 3 / 2, 5]);
    const c = mu * x1 * x2;
    const f = fx(tPow(c, -1)); const g = fxPoly([mu * (x1 + x2), -mu]);
    if (!niceFx(g) || c > 40) return null;
    const dif = collect(fx(...g, ...f.map((t) => ({ ...t, c: -t.c }))));
    const di = defInt(dif, bq(x1), bq(x2), { ln: true });
    if (!(di.val > 0)) return null;
    const head = mathLine(`f(x)=${fxTex(f, SF)},\\quad g(x)=${fxTex(g, SF)}`);
    const pic = areaPic([{ f, label: "f" }, { f: g, label: "g", color: "muted" as const }], x1, x2, [areasFor(f, g, x1, x2)], []);
    const s1 = { ...step("Bestimme die Schnittstellen der beiden Graphen (x₁ < x₂).", [head, pic, { t: "text", parts: ["x₁ = ", num(x1, { signed: true, decimal: true, width: 3, mistakes: [mk(x2, "Hier steht die kleinere Schnittstelle zuerst.", "Trage x₁ < x₂ ein.", "lnfl.reihenfolge", { tag: "Reihenfolge", rule: "x₁ ist die kleinere, x₂ die größere Schnittstelle.", next: "Trage die kleinere Schnittstelle bei x₁ ein.", short: "x₁ < x₂ eintragen.", row: 0 })] }), ",   x₂ = ", num(x2, { signed: true, decimal: true, width: 3, mistakes: [mk(x1, "Hier steht die größere Schnittstelle.", "Trage x₁ < x₂ ein.", "lnfl.reihenfolge", { tag: "Reihenfolge", rule: "x₁ ist die kleinere, x₂ die größere Schnittstelle.", next: "Trage die größere Schnittstelle bei x₂ ein.", short: "x₁ < x₂ eintragen.", row: 0 })] })] }],
      `In $f$ und $g$ stehen $${fxTex(f, SF)}$ und $${fxTex(g, SF)}$. Wo sind beide gleich?`, `x₁ = ${x1}, x₂ = ${x2}.`, [
        wl("Gleichsetzen", "Beide Seiten mit x multiplizieren, alles auf eine Seite bringen.", `\\begin{aligned}\\frac{${c}}{x}&=${fxTex(g, SF)}\\\\${fxTex(fxPoly([-c, mu * (x1 + x2), -mu]), SF)}&=0\\\\${mu === 1 ? "-" : `${rTex(toR(-mu))}`}(x-${x1})(x-${x2})&=0\\end{aligned}`),
      ]), hintRetry: `Setze $${fxTex(f, SF)}$ und $${fxTex(g, SF)}$ gleich und multipliziere beide Seiten mit x. Bringe dann alle Glieder auf eine Seite; die Nullstellen der Differenz sind die Schnittstellen.` };
    const s2 = { ...step("Bilde eine Stammfunktion H der Differenzfunktion h(x) = g(x) − f(x) (g liegt zwischen den Schnittstellen oben).", [head, pic, { t: "text", parts: ["H(x) = ", antiField(dif, K_LN, { ln: true })] }], `Der Integrand ist $${fxTex(dif, SF)}$. Welche Stammfunktion hat der Bruch mit x im Nenner?`, `H(x) = ${mn(fxInp(fracStyle(di.F), SF))}.`, [
      wl("Differenzfunktion", "Oberer Graph minus unterer Graph.", `h(x)=g(x)-f(x)=${fxTex(dif, SF)}`), ...workedAnti(dif, "h", { ln: true }),
    ]), hintRetry: `Bilde zuerst $g(x)-f(x)$; daraus entsteht $${fxTex(dif, SF)}$. Aus dem Bruch mit x im Nenner wird dann eine ln-Funktion.` };
    const s3 = { ...step(`Berechne den Flächeninhalt A zwischen den Graphen exakt.`, [head, pic, { t: "text", parts: ["A = ", exField(di, K_LN, [{ term: `-(${di.inp})`, message: "Der Flächeninhalt ist nie negativ: Der obere Graph steht vorn.", why: "Zwischen den Schnittstellen liegt g über f.", tag: "Reihenfolge vertauscht", short: "Oberer minus unterer Graph.", code: "lnfl.reihenfolge", row: 0 }])] }],
      `Die Grenzen sind ${x1} und ${x2}. Wie verrechnest du ln(${x1}) und ln(${x2})?`, `A = ${mn(di.inp)}.`, [wl("Flächeninhalt", "Integral der Differenzfunktion von x₁ bis x₂.", `\\begin{aligned}A&=\\int_{${x1}}^{${x2}}\\left(${fxTex(dif, SF)}\\right)\\mathrm{d}x\\\\&=\\left[${fxTex(fracStyle(di.F), SF)}\\right]_{${x1}}^{${x2}}\\\\&=${di.Fb.tex}-\\left(${di.Fa.tex}\\right)\\\\&=${di.tex}\\end{aligned}`)]), hintRetry: `Setze zuerst die obere Schnittstelle in $H(x)=${fxTex(fracStyle(di.F), SF)}$ ein, danach die untere.` };
    return clampRows({ context: `lnfl3 mu=${mu} ${x1} ${x2}`, steps: [s1, s2, s3] });
  });
}

export const k12FlaechenPart3: BlockDef[] = [
  { id: "flinhalt-exp-trig", levels: ALL, generate: expTrig },
  { id: "flinhalt-parameter", levels: ALL, generate: parameter },
  { id: "flinhalt-sachkontext", levels: ALL, generate: sach },
  { id: "flinhalt-ln-flaeche", levels: ALL, generate: lnFlaeche },
];
void K_POT; void shuffle; void unitFmt; void rTex; void toR; void ivText; void maxAbs; void lnFlaeche; void (null as unknown as Rng);
