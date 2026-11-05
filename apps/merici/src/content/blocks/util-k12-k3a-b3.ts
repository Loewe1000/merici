// Jahrgang 12/13 · Kapitel 3.3 (Agent A), Teil 1: hauptsatz-stammfkt-pruefen, hauptsatz-integral-einsetzen, hauptsatz-anfangswert.
// Stammfunktionen und Integralwerte kommen aus util-k12-k3 (iFx, defInt, evalAt); jeder Kandidat wird numerisch geprüft.

import type { BlockDef, Content, Level, Rng } from "../types";
import {
  coin, collect, dFx, exNum, fx, fxFnOf, fxInp, fxPoly, fxScale, fxTex, mcqMulti, mk, mn, num, pick, randInt, rq, sameFn, step, t, term, text, tPolyOf, tx, wl,
  type Draft, type Exact, type Fx, type Opt,
} from "./util-k12-k2";
import { al } from "./util-k12-k3a";
import { fxSubTex } from "./util-k12-k3a";
import { bpi, bq, boundTex, defInt, evalAt, iFx, negExact, type Bound } from "./util-k12-k3";
import { KEY_E, KEY_P, fLine, mathLine, slotMath, tf as tfBase, workedDeriv } from "./util-k12-k2a";
import type { Keys } from "./util-k12-k2a";

const ALL: Level[] = [1, 2, 3];
/** Term-Feld mit fester Breite (verrät die Länge der Lösung nicht) */
const tf: typeof tfBase = (answer, keys, mistakes, extra) => tfBase(answer, keys, mistakes, { width: 16, ...extra });

const isAnti = (F: Fx, f: Fx): boolean => sameFn(fxFnOf(dFx(F)), fxFnOf(f), [0.45, 0.8, 1.35, 1.9, 2.6, -0.65, -1.4, -2.3, 3.1, -3.3]);
const plus = (F: Fx, c: number): Fx => collect(fx(...F, tPolyOf(c, [1])));
const nonzero = (rng: Rng, lo: number, hi: number): number => { for (;;) { const v = randInt(rng, lo, hi); if (v !== 0) return v; } };

// ===========================================================================
// hauptsatz-stammfkt-pruefen

interface Cand { F: Fx; kind: "right" | "const" | "factor" | "self" | "coeff" | "exp" }

function pruefen(level: Level, rng: Rng): Draft {
  let F0: Fx, keys: Keys, family: string;
  if (level === 1) {
    const n = pick(rng, [2, 3]), a = pick(rng, [1, 1, 2]);
    const poly = new Array(n + 1).fill(0); poly[n] = a;
    if (coin(rng, 0.4)) poly[1] = nonzero(rng, -3, 3);
    F0 = fxPoly(poly); keys = KEY_P; family = "poly";
  } else if (level === 2) {
    const n = pick(rng, [3, 4]), a = pick(rng, [1, 1, 2]);
    const poly = new Array(n + 1).fill(0); poly[n] = a;
    poly[pick(rng, [1, 2])] = nonzero(rng, -4, 4);
    F0 = fxPoly(poly); keys = KEY_P; family = "poly";
  } else {
    const a = pick(rng, [1, 1, 2, 3]), b = nonzero(rng, -2, 2);
    F0 = fx(term("exp", { m: [b, a], v: [0, 1] })); keys = KEY_E; family = "exp";
  }
  const f = dFx(F0);
  const cands: Cand[] = [{ F: F0, kind: "right" }];
  const cs = new Set<number>();
  for (let i = 0; i < 3; i++) { let c = nonzero(rng, -9, 9); while (cs.has(c)) c = nonzero(rng, -9, 9); cs.add(c); cands.push({ F: plus(F0, c), kind: "const" }); }
  const k = pick(rng, [2, 3]);
  const wrongs: Cand[] = [
    { F: fxScale(F0, k), kind: "factor" },
    { F: f, kind: "self" },
    { F: collect(fx(...F0, tPolyOf(nonzero(rng, -3, 3), [0, 1]))), kind: "coeff" },
  ];
  if (family === "poly") {
    const top = F0[0];
    const deg = top.m.length - 1;
    const poly = top.m.slice(); poly[deg - 1] = poly[deg]; poly[deg] = 0;
    wrongs.push({ F: fxPoly(poly), kind: "exp" });
  } else {
    wrongs.push({ F: fx(term("exp", { m: [(F0[0].m[0] ?? 0) + 1, F0[0].m[1] ?? 0], v: [0, 1] })), kind: "coeff" });
  }
  const all = [...cands, ...wrongs].filter((c) => (isAnti(c.F, f) ? c.kind === "right" || c.kind === "const" : c.kind !== "right" && c.kind !== "const"));
  const uniq = (list: Cand[]): Cand[] => list.filter((c, i) => list.findIndex((d) => fxTex(d.F) === fxTex(c.F)) === i);
  const rights = uniq(all.filter((c) => c.kind === "right" || c.kind === "const"));
  const wr = uniq(all.filter((c) => c.kind !== "right" && c.kind !== "const" && !rights.some((r) => fxTex(r.F) === fxTex(c.F))));
  const msgOf = (c: Cand): Opt => {
    const d = mn(fxInp(dFx(c.F)));
    const text = `$${fxTex(c.F)}$`;
    if (c.kind === "right") return { text, message: "Leite ab: Du erhältst f. Diese Funktion ist eine Stammfunktion.", why: "Beim Ableiten ergibt sich genau f.", tag: "Stammfunktion übersehen", short: "Ableiten ergibt f.", row: 0 };
    if (c.kind === "const") return { text, message: "Dieser Term unterscheidet sich von einer richtigen Stammfunktion nur um eine Zahl; die fällt beim Ableiten weg.", why: "Eine addierte Zahl ändert die Ableitung nicht.", tag: "Konstante übersehen", short: "Eine Zahl dazu: Ableitung bleibt gleich.", row: 0 };
    if (c.kind === "factor") return { text, message: `Abgeleitet ergibt das ${d}: ein Vielfaches von f, nicht f.`, why: "Der Faktor vor dem Term wird beim Ableiten mitgenommen.", tag: "falscher Faktor", short: "Ableiten ergibt nicht f.", row: 0 };
    if (c.kind === "self") return { text, message: `Das ist f selbst. Abgeleitet ergibt es ${d}, nicht f.`, why: "Gesucht ist eine Funktion, deren Ableitung f ist.", tag: "f statt F", short: "Eine Stammfunktion hat f als Ableitung.", row: 0 };
    return { text, message: `Abgeleitet ergibt das ${d}: Das stimmt nicht mit f überein.`, why: "Beim Ableiten ergibt sich nicht f.", tag: "Ableitung passt nicht", short: "Ableiten ergibt nicht f.", row: 0 };
  };
  const mc = mcqMulti(rng, rights.map(msgOf), wr.map(msgOf), 4, 1, level === 1 ? 2 : 3);
  if (!mc) return pruefen(level, rng);
  // Kandidat für Schritt 1: Stufe 1 die richtige Funktion, sonst eine falsche (Faktor/Koeffizient)
  const sel1 = pick(rng, wr.filter((c) => c.kind === "factor" || c.kind === "coeff" || c.kind === "exp")) ?? wr[0];
  const dSel = dFx(sel1.F);
  const mis = [
    { term: fxInp(sel1.F), message: "Das ist die Funktion selbst, nicht ihre Ableitung.", why: "Du hast F abgeschrieben.", tag: "nicht abgeleitet", short: "Ableiten, nicht abschreiben.", row: 0 },
    ...(sel1.kind === "right" ? [] : [{ term: fxInp(f), message: "Das ist f. Leite genau diese Funktion F ab.", why: "Du hast f statt der Ableitung von F eingetragen.", tag: "f eingetragen", short: "F ableiten.", row: 0 }]),
  ];
  const intro: Content[] = [text("Gegeben ist die Funktion f mit"), fLine(f, "f", { v: "x" })];
  const s1 = step(`Leite $F(x)=${fxTex(sel1.F)}$ ab.`, [slotMath("F'(x)=\\slot{0}", [tf(fxInp(dSel), keys, mis)])], level === 3 ? "Produktregel: erster Faktor abgeleitet mal zweiter plus erster mal zweiter abgeleitet." : "Potenzregel: Hochzahl nach vorn, Hochzahl um 1 verringern; eine Zahl ohne x fällt weg.", `F′(x) = ${mn(fxInp(dSel))}.`, workedDeriv(sel1.F, "F"));
  const lines = (c: Cand): string => {
    const d = dFx(c.F);
    const ok = c.kind === "right" || c.kind === "const";
    return ok
      ? `\\begin{aligned}F(x)&=${fxTex(c.F)}\\\\F'(x)&=${fxTex(d)}=f(x)&&\\text{Stammfunktion}\\end{aligned}`
      : `\\begin{aligned}\\left(${fxTex(c.F)}\\right)'&=${fxTex(d)}\\neq ${fxTex(f)}&&\\text{keine Stammfunktion}\\end{aligned}`;
  };
  const chosen = mc.options;
  const rightIdx = new Set(mc.answer);
  const s2 = step("Welche der Funktionen sind Stammfunktionen von f?", [mc], level === 1 ? "Eine Stammfunktion hat f als Ableitung. Wie wirkt eine addierte Zahl beim Ableiten?" : "Leite jeden Term ab und vergleiche mit f.", `Stammfunktionen sind: ${chosen.map((o, i) => (rightIdx.has(i) ? mn(fxInp(all.find((cc) => `$${fxTex(cc.F)}$` === o)!.F)) : "")).filter(Boolean).join("; ")}.`,
    chosen.map((o, i) => { const c = all.find((cc) => `$${fxTex(cc.F)}$` === o)!; return wl(`Option ${i + 1}`, rightIdx.has(i) ? "Die Ableitung ist f: Stammfunktion." : "Die Ableitung ist nicht f.", lines(c)); }));
  return { context: `pruefen${level} ${family}`, intro, steps: [s1, s2] };
}

// ===========================================================================
// hauptsatz-integral-einsetzen

const paren = (s: string): string => (/[+-]/.test(s) ? `\\left(${s}\\right)` : s);
const NEG = (b: number): boolean => b < 0;

function einsetzen(level: Level, rng: Rng): Draft {
  if (level === 3) return einsetzenL3(rng);
  let f: Fx, a: number, b: number;
  if (level === 1) {
    const n = pick(rng, [2, 3]), c = pick(rng, [1, 1, 2]);
    const poly = new Array(n + 1).fill(0); poly[n] = c;
    if (coin(rng, 0.4)) poly[1] = nonzero(rng, -3, 3);
    // f aus F ableiten: F = Polynom mit ganzzahligen Koeffizienten
    const F = fxPoly(poly);
    f = dFx(F);
    a = pick(rng, [0, 1, 2]); b = a + pick(rng, [1, 2, 3]);
    return einsetzenRun(level, f, F, a, b, false);
  }
  const fam = pick(rng, ["poly", "poly", "inv"]);
  if (fam === "inv") {
    const c = pick(rng, [1, 2]);
    f = fx(term("pow", { c, n: -2, v: [0, 1] }));
    const pos = coin(rng);
    a = pos ? pick(rng, [1, 2]) : -pick(rng, [4, 3, 5]);
    b = pos ? a + pick(rng, [1, 2, 3]) : a + pick(rng, [2, 3]);
    if (!pos && b >= 0) b = -1;
    return einsetzenRun(level, f, iFx(f), a, b, true);
  }
  const n = pick(rng, [2, 3]);
  const poly = new Array(n).fill(0); poly[n - 1] = pick(rng, [1, 1, 3]);
  if (coin(rng, 0.5)) poly[0] = nonzero(rng, -3, 3);
  f = fxPoly(poly);
  a = -pick(rng, [1, 2, 3]); b = pick(rng, [a + 1, a + 2, 1, 2].filter((v) => v > a && v <= 3));
  return einsetzenRun(level, f, iFx(f), a, b, false);
}

function einsetzenRun(level: Level, f: Fx, F: Fx, a: number, b: number, inv: boolean): Draft {
  const di = defInt(f, bq(a), bq(b));
  const Fa = evalAt(F, bq(a)), Fb = evalAt(F, bq(b));
  const frac = level >= 2;
  const keys: Keys = { powers: true, fraction: true };
  const gapOf = (e: Exact, mistakes: { v: Exact; msg: string; why: string; tag: string; short: string; row: number; rule: string; next: string }[]) => frac
    ? tf(e.inp, keys, mistakes.filter((m) => Math.abs(m.v.val - e.val) > 1e-9).map((m) => ({ term: m.v.inp, message: m.msg, why: m.why, tag: m.tag, rule: m.rule, next: m.next, short: m.short, row: m.row })), { exact: true })
    : num(e.val, { mistakes: mistakes.filter((m) => Math.abs(m.v.val - e.val) > 1e-9).map((m) => mk(m.v.val, m.msg, m.why, "einsetzen." + m.tag, { tag: m.tag, rule: m.rule, next: m.next, row: m.row, short: m.short })) });
  const bTex = tx(b), aTex = tx(a);
  const fTex = fxTex(f), FTex = fxTex(F, { sty: "frac" });
  const formula = `\\int_{${aTex}}^{${bTex}}${/.[+-]/.test(fTex) ? `\\left(${fTex}\\right)` : fTex}\\,\\mathrm{d}x`;
  const bracket = `\\left[${FTex}\\right]_{${aTex}}^{${bTex}}`;
  const intro: Content[] = [text("Gegeben sind f und eine Stammfunktion F."), mathLine(`\\begin{aligned}f(x)&=${fTex}\\\\F(x)&=${FTex}\\end{aligned}`), mathLine(`\\begin{aligned}${formula}&=${bracket}\\\\&=F(${bTex})-F(${aTex})\\end{aligned}`)];
  const slotM = (label: string, g: ReturnType<typeof gapOf>): Content => slotMath(`${label}=\\slot{0}`, [g]);
  const g1 = gapOf(Fb, [{ v: Fa, msg: "Die obere Grenze b wird in F eingesetzt, nicht die untere.", why: "Du hast F(a) berechnet.", tag: "falsche Grenze", rule: "F(b): In F wird die obere Grenze eingesetzt.", next: "Setze b statt a in F ein.", short: "Obere Grenze: F(b).", row: 0 }]);
  const g2 = gapOf(Fa, [{ v: Fb, msg: "Die untere Grenze a wird hier eingesetzt.", why: "Du hast F(b) berechnet.", tag: "falsche Grenze", rule: "F(a): In F wird die untere Grenze eingesetzt.", next: "Setze a statt b in F ein.", short: "Untere Grenze: F(a).", row: 1 }, ...(NEG(a) ? [{ v: exNum(-Fa.val), msg: `Beim Einsetzen von ${t(a)} in F achte auf das Vorzeichen: Klammern setzen, dann rechnen.`, why: "Das Vorzeichen des negativen Einsetzwerts ist verloren gegangen.", tag: "Vorzeichen", rule: "Negative Einsetzwerte stehen in Klammern.", next: "Setze den negativen Wert in Klammern ein.", short: "Negative Zahl in Klammern einsetzen.", row: 1 }] : [])]);
  const g3 = gapOf(di, [{ v: negExact(di), msg: "Die obere Grenze steht vorn: F(b) − F(a).", why: "Du hast F(a) − F(b) gerechnet.", tag: "Grenzen vertauscht", rule: "Es gilt F(b) − F(a), nicht umgekehrt.", next: "Ziehe F(a) von F(b) ab.", short: "F(b) − F(a).", row: 3 }, { v: exNum(rq(Fb.val + Fa.val)), msg: `Du ziehst F(${t(a)}) ab: F(b) − F(a)${Fa.val < 0 ? ` = ${mn(Fb.inp)} − (${mn(Fa.inp)})` : ""}.`, why: "Statt zu subtrahieren hast du addiert.", tag: "addiert", rule: "F(a) wird abgezogen, nicht addiert.", next: "Rechne F(b) − F(a).", short: "F(b) − F(a).", row: 3 }]);
  const s1 = step(`Berechne F(${t(b)}).`, [slotM(`F(${tx(b)})`, g1)], "Setze die obere Grenze in F ein.", `F(${t(b)}) = ${mn(Fb.inp)}.`,
    [wl("Obere Grenze einsetzen", "Die obere Grenze b wird in F eingesetzt.", al([`F(${bTex})&=${fxSubTex(F, bTex, b < 0)}`, `&=${Fb.tex}`]))]);
  const s2 = step(`Berechne F(${t(a)}).`, [slotM(`F(${tx(a)})`, g2)], NEG(a) ? "Setze die untere Grenze in F ein; eine negative Zahl kommt in Klammern." : "Setze die untere Grenze in F ein.", `F(${t(a)}) = ${mn(Fa.inp)}.`,
    [wl("Untere Grenze einsetzen", "Die untere Grenze a wird in F eingesetzt; negative Zahlen stehen in Klammern.", al([`F(${aTex})&=${fxSubTex(F, aTex, a < 0)}`, `&=${Fa.tex}`]))]);
  const s3 = step("Berechne den Wert des Integrals.", [slotMath(`\\begin{aligned}${formula}\\\\&=\\slot{0}\\end{aligned}`, [g3])], "F(b) − F(a): Die obere Grenze steht vorn.", `Der Wert ist ${mn(di.inp)}.`,
    [wl("Hauptsatz", "Wert = F(b) − F(a).", al([`${formula}&=${bracket}`, `&=F(${bTex})-F(${aTex})`, `&=${fxSubTex(F, bTex, b < 0)}-${paren(fxSubTex(F, aTex, a < 0))}`, `&=${Fb.tex}-${paren(Fa.tex)}`, `&=${di.tex}`]))]);
  return { context: `einsetzen${level} ${inv ? "inv" : "poly"}`, intro, steps: [s1, s2, s3] };
}

function einsetzenL3(rng: Rng): Draft {
  const keys: Keys = { exp: true, pi: true, powers: true, fraction: true };
  const fam = pick(rng, ["exp", "exp", "sin", "cos"]);
  let f: Fx, aB: Bound, bB: Bound;
  if (fam === "exp") {
    const k = pick(rng, [-3, -2, -1, 1, 2, 3, 0.5, -0.5]);
    f = fx(term("exp", { c: pick(rng, [1, 1, 2, 3, 4]), v: [0, k] }));
    const pair = pick(rng, [[0, 1], [0, 2], [-1, 1], [1, 2], [0, 3], [-2, 0], [-1, 0], [-2, 2]]);
    aB = bq(pair[0]); bB = bq(pair[1]);
  } else {
    const a = pick(rng, [1, 2, 3, 4, -1, -2]);
    f = fx(term(fam === "sin" ? "sin" : "cos", { c: a }));
    const pair = pick(rng, [[0, 1], [0, 2], [1, 2], [0, 3]]);
    aB = bpi(pair[0], 1);
    bB = bpi(pair[1], 1);
    if (fam === "cos") { aB = bpi(pair[0] === 0 ? 0 : 1, 2); bB = bpi(pair[1], 2); }
  }
  const F = iFx(f);
  const di = defInt(f, aB, bB);
  const Fa = di.Fa, Fb = di.Fb;
  const aTex = boundTex(aB), bTex = boundTex(bB);
  const fTex = fxTex(f);
  const FTex = fxTex(F);
  const formula = `\\int_{${aTex}}^{${bTex}}${fTex}\\,\\mathrm{d}x`;
  const bracket = `\\left[${FTex}\\right]_{${aTex}}^{${bTex}}`;
  const intro: Content[] = [text("Gegeben sind f und eine Stammfunktion F."), mathLine(`\\begin{aligned}f(x)&=${fTex}\\\\F(x)&=${FTex}\\end{aligned}`), mathLine(`\\begin{aligned}${formula}&=${bracket}\\\\&=F(${bTex})-F(${aTex})\\end{aligned}`)];
  const ex = (e: Exact): string => e.inp;
  const gap = (e: Exact, mis: { v: Exact; msg: string; why: string; tag: string; short: string; row: number; rule: string; next: string }[]) => tf(ex(e), keys, mis.filter((m) => Math.abs(m.v.val - e.val) > 1e-9).map((m) => ({ term: m.v.inp, message: m.msg, why: m.why, tag: m.tag, rule: m.rule, next: m.next, short: m.short, row: m.row })), { exact: true });
  const s1 = step(`Berechne F(${boundText2(bB)}) exakt.`, [slotMath(`F(${bTex})=\\slot{0}`, [gap(Fb, [{ v: Fa, msg: "Die obere Grenze b wird in F eingesetzt.", why: "Du hast F(a) berechnet.", tag: "falsche Grenze", rule: "F(b): In F wird die obere Grenze eingesetzt.", next: "Setze b statt a in F ein.", short: "Obere Grenze: F(b).", row: 0 }])])], fam === "exp" ? "Setze die obere Grenze in F ein und lass e-Potenzen stehen: exakt rechnen." : "Setze die obere Grenze in F ein; cos und sin an Vielfachen von π sind einfache Zahlen.", `F(${boundText2(bB)}) = ${mn(ex(Fb))}.`,
    [wl("Obere Grenze einsetzen", "Die obere Grenze b wird in F eingesetzt.", al([`F(${bTex})&=${fxSubTex(F, bTex, bB.val < 0)}`, `&=${Fb.tex}`]))]);
  const s2 = step(`Berechne F(${boundText2(aB)}) exakt.`, [slotMath(`F(${aTex})=\\slot{0}`, [gap(Fa, [{ v: Fb, msg: "Die untere Grenze a wird hier eingesetzt.", why: "Du hast F(b) berechnet.", tag: "falsche Grenze", rule: "F(a): In F wird die untere Grenze eingesetzt.", next: "Setze a statt b in F ein.", short: "Untere Grenze: F(a).", row: 0 }])])], fam === "exp" ? "Setze die untere Grenze in F ein; e⁰ = 1." : "Setze die untere Grenze in F ein; cos(0) = 1 und sin(0) = 0.", `F(${boundText2(aB)}) = ${mn(ex(Fa))}.`,
    [wl("Untere Grenze einsetzen", "Die untere Grenze a wird in F eingesetzt.", al([`F(${aTex})&=${fxSubTex(F, aTex, aB.val < 0)}`, `&=${Fa.tex}`]))]);
  const s3 = step("Berechne den exakten Wert des Integrals.", [slotMath(`\\begin{aligned}${formula}\\\\&=\\slot{0}\\end{aligned}`, [gap(di, [{ v: negExact(di), msg: "Die obere Grenze steht vorn: F(b) − F(a).", why: "Du hast F(a) − F(b) gerechnet.", tag: "Grenzen vertauscht", rule: "Es gilt F(b) − F(a), nicht umgekehrt.", next: "Ziehe F(a) von F(b) ab.", short: "F(b) − F(a).", row: 0 }])])], "F(b) − F(a): Setze Fa in Klammern, wenn sie negativ ist.", `Der Wert ist ${mn(ex(di))}.`,
    [wl("Hauptsatz", "Wert = F(b) − F(a).", al([`${formula}&=${bracket}`, `&=F(${bTex})-F(${aTex})`, `&=${Fb.tex}-${paren(Fa.tex)}`, `&=${di.tex}`]))]);
  return { context: `einsetzen3 ${fam}`, intro, steps: [s1, s2, s3] };
}
const boundText2 = (b: Bound): string => {
  if (b.kind !== "pi") return t(b.val);
  const [n, d] = b.r;
  if (n === 0) return "0";
  return d === 1 ? (n === 1 ? "π" : `${n}π`) : `${n === 1 ? "" : n}π/${d}`;
};

// ===========================================================================
// hauptsatz-anfangswert

function anfangswert(level: Level, rng: Rng): Draft {
  let f: Fx, x0: Bound, keys: Keys, kind: string;
  if (level === 1) {
    const n = pick(rng, [3, 2, 4]);
    const poly = new Array(n).fill(0); poly[n - 1] = pick(rng, [2, 3, 4, 6]);
    if (coin(rng, 0.5)) poly[0] = nonzero(rng, -3, 3);
    f = fxPoly(poly); x0 = bq(pick(rng, [-2, -1, 1, 2, 3])); keys = KEY_P; kind = "poly";
  } else if (level === 2) {
    const k = randInt(rng, 0, 2);
    keys = { exp: true, trig: true, pi: true, powers: true, fraction: true };
    if (k === 0) { f = fx(term("exp", { c: pick(rng, [1, 2, 3, -1]) })); x0 = bq(0); kind = "exp"; }
    else if (k === 1) { f = fx(term("sin", { c: nonzero(rng, -4, 4) })); x0 = pick(rng, [bq(0), bpi(1), bpi(1, 2)]); kind = "sin"; }
    else { f = fx(term("cos", { c: nonzero(rng, -4, 4) })); x0 = pick(rng, [bq(0), bpi(1), bpi(1, 2)]); kind = "cos"; }
  } else {
    const n = pick(rng, [-2, -2, -3, -4]);
    f = fx(term("pow", { c: pick(rng, [1, 2, 3, 4, 6, -2, -1]), n, v: [0, 1] }));
    x0 = bq(pick(rng, [-2, -1, 1, 2, 3])); keys = { powers: true, fraction: true }; kind = "inv";
  }
  const G = iFx(f);
  const Gx = evalAt(G, x0);
  const c = nonzero(rng, -9, 9);
  const y0 = rq(Gx.val + c);
  const F = fx(...G, tPolyOf(c, [1]));
  const x0Tex = boundTex(x0);
  const hasInput = Math.abs(Gx.val * 2 - Math.round(Gx.val * 2)) < 1e-9;
  if (!hasInput) return anfangswert(level, rng);
  const fTex = fxTex(f);
  const intro: Content[] = [text("Die Funktion F ist eine Stammfunktion von f. Es gilt außerdem:"), mathLine(`f(x)=${fTex},\\qquad F(${x0Tex})=${tx(y0)}`)];
  const s1 = step("Bestimme eine Stammfunktion G von f. Die Konstante musst du nicht angeben.", [slotMath("G(x)=\\slot{0}", [tf(fxInp(G), keys, [{ term: fxInp(f), message: "Das ist f selbst. Gesucht ist eine Funktion, deren Ableitung f ist.", why: "Du hast f abgeschrieben.", tag: "f statt G", short: "Stammfunktion bilden.", row: 0 }, { term: fxInp(dFx(f)), message: "Das ist die Ableitung. Gesucht ist die Stammfunktion: Sie wird beim Ableiten zu f.", why: "Du hast abgeleitet statt integriert.", tag: "abgeleitet", short: "Aufleiten, nicht ableiten.", row: 0 }], { upToConstant: true })])],
    "Probe: Leite dein Ergebnis ab; es muss f ergeben. Die Konstante c musst du nicht angeben.", `G(x) = ${mn(fxInp(G))}.`,
    [wl("Stammfunktion", "Eine Stammfunktion wird mit der Probe geprüft: G′ = f.", al([`G(x)&=${fxTex(G)}`, `G'(x)&=${fxTex(dFx(G))}=f(x)`]))]);
  const s2 = step(`Mit F(x) = G(x) + c gilt F(${boundText2(x0)}) = ${t(y0)}. Bestimme c.`, [{ t: "text", parts: [`G(${boundText2(x0)}) = ${t(Gx.val)}, also c = `, num(c, { decimal: true, signed: true, mistakes: [mk(y0, "Das ist F(x₀). Die Konstante c ist der Unterschied zwischen F(x₀) und G(x₀).", "Du hast den vorgegebenen Funktionswert abgeschrieben.", "anfang.y0", { tag: "y₀ statt c", rule: "Die Konstante ist c = y₀ − G(x₀).", next: "Ziehe G(x₀) vom vorgegebenen Wert y₀ ab.", row: 1, short: "c = y₀ − G(x₀)." }), mk(rq(-c), "Rechne y₀ − G(x₀): Die Reihenfolge entscheidet über das Vorzeichen.", "Das Vorzeichen von c ist vertauscht.", "anfang.vorzeichen", { tag: "Vorzeichen", rule: "c = y₀ − G(x₀), nicht G(x₀) − y₀.", next: "Vertausche die Reihenfolge der Subtraktion.", row: 1, short: "c = y₀ − G(x₀)." })] })] }],
    "Setze x₀ in G ein und vergleiche mit dem gegebenen Funktionswert y₀.", `c = ${t(y0)} − ${Gx.val < 0 ? `(${t(Gx.val)})` : t(Gx.val)} = ${t(c)}.`,
    [wl("G an der Stelle", "Die Stelle x₀ wird in G eingesetzt.", al([`G(${x0Tex})&=${fxSubTex(G, x0Tex, x0.val < 0)}`, `&=${tx(Gx.val)}`])), wl("Konstante", "F(x₀) = G(x₀) + c wird nach c aufgelöst.", al([`F(${x0Tex})&=G(${x0Tex})+c`, `${tx(y0)}&=${tx(Gx.val)}+c`, `c&=${tx(y0)}-${Gx.val < 0 ? `\\left(${tx(Gx.val)}\\right)` : tx(Gx.val)}=${tx(c)}`]))]);
  const s3 = step("Gib die Stammfunktion F an, die diese Bedingung erfüllt.", [slotMath("F(x)=\\slot{0}", [tf(fxInp(F), keys, [{ term: fxInp(G), message: "Die Konstante c gehört dazu: F = G + c.", why: "Du hast nur G ohne die Konstante eingetragen.", tag: "Konstante fehlt", short: "F = G + c.", row: 0 }], {})])],
    "F(x) = G(x) + c mit dem gefundenen c.", `F(x) = ${mn(fxInp(F))}.`, [wl("Ergebnis", "Die Konstante wird zu G addiert.", al([`F(x)&=G(x)+c`, `&=${fxTex(F)}`]))]);
  return { context: `anfang${level} ${kind}`, intro, steps: [s1, s2, s3] };
}

export const k12K3aPart3: BlockDef[] = [
  { id: "hauptsatz-stammfkt-pruefen", levels: ALL, generate: pruefen },
  { id: "hauptsatz-integral-einsetzen", levels: ALL, generate: einsetzen },
  { id: "hauptsatz-anfangswert", levels: ALL, generate: anfangswert },
];
