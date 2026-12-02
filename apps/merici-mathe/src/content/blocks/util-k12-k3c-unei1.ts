// Jahrgang 12/13 · Kapitel 3.8 (Teil 1, eA): uneigent-grenzwert, uneigent-potenz, uneigent-berechnen.
// Alle Werte exakt; kein Taschenrechner. Grenzwerte werden nie getippt, sondern als Auswahl/Term-Feld über A(z) abgefragt.

import type { BlockDef, Content, Rng } from "../types";
import { blk, byLevel } from "./util-k12-k2c";
import {
  TG, TC, W, ex, exE, exInp, exTex, exText, kExp, pick, qDiv, qEq, qInp, qMul, qNeg, qSub, qText, qTex, qVal, Qn, Q0, Q1, retry, sample, shuffle, step, tlInp, tlTex, qFrom, 
  type ExV, type Keys, type Q,
} from "./util-k12-k3c";
import { tmT } from "./util-k12-k3";

export const uneiBlocks1: BlockDef[] = [];
const MINUS = (s: string) => s.replace(/-/g, "−");
const KEYS_U: Keys = { exp: true, ln: true, powers: true, roots: true, fraction: true };
const cT = (c: number) => (c === 1 ? "" : String(c));

// ===========================================================================
// Potenzfamilie: f(x) = c / x^p mit p ∈ {1/2, 1, 3/2, 2, 3, 4}

type P = "1/2" | "1" | "3/2" | "2" | "3" | "4";
const PV: Record<P, number> = { "1/2": 0.5, "1": 1, "3/2": 1.5, "2": 2, "3": 3, "4": 4 };
const fTexPow = (c: number, p: P): string => {
  const den = p === "1/2" ? "\\sqrt{x}" : p === "1" ? "x" : p === "3/2" ? "x\\sqrt{x}" : `x^{${p}}`;
  return `\\frac{${c}}{${den}}`;
};
/** Stammfunktion von c/x^p (TeX, Term-Feld-Text) in der Variablen v */
function antiPow(c: number, p: P, v: string): { tex: string; inp: string } {
  switch (p) {
    case "1/2": return { tex: `${2 * c}\\sqrt{${v}}`, inp: `${2 * c}√(${v})` };
    case "1": return { tex: `${cT(c)}\\ln(${v})`, inp: `${cT(c)}ln(${v})` };
    case "3/2": return { tex: `-\\frac{${2 * c}}{\\sqrt{${v}}}`, inp: `-${2 * c}/√(${v})` };
    case "2": return { tex: `-\\frac{${c}}{${v}}`, inp: `-${c}/${v}` };
    case "3": return { tex: `-\\frac{${c}}{${2}${v}^{2}}`.replace("{2}", "{2}"), inp: `-${c}/(2${v}^2)` };
    default: return { tex: `-\\frac{${c}}{3${v}^{3}}`, inp: `-${c}/(3${v}^3)` };
  }
}
/** F an einer Stelle x (Quadratzahl bei Wurzeln) als Q, null bei ln */
function antiAt(c: number, p: P, x: number): Q | null {
  switch (p) {
    case "1/2": return Qn(2 * c * Math.sqrt(x));
    case "1": return x === 1 ? Q0 : null;
    case "3/2": return Qn(-2 * c, Math.sqrt(x));
    case "2": return Qn(-c, x);
    case "3": return Qn(-c, 2 * x * x);
    default: return Qn(-c, 3 * x ** 3);
  }
}
const sqOk = (x: number) => Number.isInteger(Math.sqrt(x));

// ===========================================================================
// 1. uneigent-grenzwert

type Dir = "inf" | "zero";
interface GItem { c: number; p: P; dir: Dir; a: number; exists: boolean; value: Q | null; fTex: string }
function powItem(rng: Rng, level: 1 | 2 | 3): GItem {
  return retry(() => {
    const dir: Dir = rng() < (level === 3 ? 0.65 : level === 2 ? 0.3 : 0.2) ? "zero" : "inf";
    const p = pick(rng, level === 1 ? ["1", "2", "2", "3", "4"] as P[] : level === 2 ? ["2", "3", "3/2", "1", "1/2", "4"] as P[] : ["2", "3", "4", "1/2", "1", "3/2", "1/2", "2"] as P[]);
    const c = pick(rng, [1, 2, 3, 4, 5, 6]);
    const a = dir === "inf" ? pick(rng, level === 1 ? [1, 2, 3] : [1, 2, 4, 9, 3]) : pick(rng, [1, 4, 9, 2, 3]);
    if ((p === "1/2" || p === "3/2") && !sqOk(a)) return null;
    const pv = PV[p];
    const exists = dir === "inf" ? pv > 1 : pv < 1;
    if (p === "1" && a !== 1) return null;
    let value: Q | null = null;
    if (exists) {
      const Fa = antiAt(c, p, a);
      if (!Fa) return null;
      value = dir === "inf" ? qNeg(Fa) : Fa; // inf: −F(a) (F(∞)=0); zero: F(b) (F(0+)=0)
    }
    return { c, p, dir, a, exists, value, fTex: fTexPow(c, p) };
  });
}

function grenzwertPow(rng: Rng, level: 1 | 2 | 3) {
  let g = powItem(rng, level);
  // Verteilung existiert/nicht annähernd gleich: bei Stufe 1 und 2 nicht immer „existiert“
  const wantExists = rng() < 0.55;
  g = retry(() => { const x = powItem(rng, level); return x.exists === wantExists ? x : null; });
  const { c, p, dir, a } = g;
  const aT = String(a);
  const intro: Content = {
    t: "text",
    parts: [dir === "inf" ? `Betrachte die Fläche unter dem Graphen von $f(x)=${g.fTex}$ über $[${aT}; \\infty)$.` : `Betrachte die Fläche unter dem Graphen von $f(x)=${g.fTex}$ über $(0; ${aT}]$.`],
  };
  const OPT = ["Obere Grenze z, dann z → +∞", "Untere Grenze z, dann z → 0⁺", "Untere Grenze z, dann z → −∞", "Obere Grenze z, dann z → 0⁺"];
  const rightIdx = dir === "inf" ? 0 : 1;
  const s1 = step(
    "Wie untersucht man den Flächeninhalt?",
    [intro, choiceOfFixed(rng, OPT, rightIdx, dir === "inf" ? "Der Graph reicht nach rechts ins Unendliche: Die Grenze, die gegen ∞ geht, ist die obere." : "Die Stelle 0 gehört nicht zum Definitionsbereich: Die untere Grenze nähert sich 0 von rechts.")],
    dir === "inf"
      ? `Der Graph reicht bis ins Unendliche: Welche Grenze des Integrals von ${aT} bis $z$ lässt du gegen unendlich laufen?`
      : `Für $f(x)=${g.fTex}$: Wo ist die Funktion nicht definiert? Prüfe für jede der vier Möglichkeiten, welche Grenze dieser Stelle nähert.`,
    OPT[rightIdx],
    [W("Untersuchung", dir === "inf" ? "Die obere Grenze z wird immer größer." : "Die untere Grenze z nähert sich der Definitionslücke 0.", dir === "inf" ? `A(z)=\\int_{${aT}}^{z} f(x)\\,\\mathrm{d}x,\\quad z\\to\\infty` : `A(z)=\\int_{z}^{${aT}} f(x)\\,\\mathrm{d}x,\\quad z\\to 0^{+}`)],
  );
  const Fz = antiPow(c, p, "z");
  const FaQ = antiAt(c, p, a);
  const FaInp = p === "1" ? "0" : FaQ ? qInp(FaQ) : "0";
  const ansInp = dir === "inf" ? `${Fz.inp}${FaInp === "0" ? "" : (FaQ && qVal(FaQ) > 0 ? "-" : "+") + qInp(FaQ ? (qVal(FaQ) > 0 ? FaQ : qNeg(FaQ)) : Q0)}` : `${FaQ ? qInp(FaQ) : "0"}${(p === "1" ? "" : "")}-(${Fz.inp})`;
  const ansTex = dir === "inf" ? `${Fz.tex}-\\left(${FaQ ? qTex(FaQ) : "0"}\\right)` : `${FaQ ? qTex(FaQ) : "0"}-\\left(${Fz.tex}\\right)`;
  const m2 = [tmT(dir === "inf" ? Fz.inp : `-(${Fz.inp})`, "Die Stammfunktion allein genügt nicht: Die andere Grenze muss eingesetzt werden.", "Du hast nur eine Grenze eingesetzt.", "A(z) = F(obere Grenze) − F(untere Grenze).", "Grenze fehlt", 0, "Beide Grenzen einsetzen.")];
  const s2 = step(
    `Berechne $A(z)$ mit einer Stammfunktion von $f$.`,
    [{ t: "math", tex: `A(z)=${dir === "inf" ? `\\int_{${aT}}^{z}` : `\\int_{z}^{${aT}}`}${g.fTex}\\,\\mathrm{d}x=\\slot{0}`, slots: [TG(ansInp, ["z"], m2, KEYS_U)] }],
    `Schreibe $f(x)=${g.fTex}$ als Potenz: Welchen Exponenten bekommt die Stammfunktion?`,
    `A(z) = ${MINUS(ansInp)}`,
    [W("Stammfunktion", "Integrieren.", `F(x)=${antiPow(c, p, "x").tex}`), W("Grenzen einsetzen", dir === "inf" ? "A(z) = F(z) − F(a)." : "A(z) = F(b) − F(z).", `A(z)=${ansTex}`)],
  );
  const faTxt = qTex(FaQ ?? Q0);
  s2.hintRetry = dir === "inf"
    ? `An der festen Grenze $x=${aT}$ ergibt die Stammfunktion $${faTxt}$. Diesen festen Wert ziehst du vom Teil mit $z$ ab.`
    : `An der festen Grenze $x=${aT}$ ergibt die Stammfunktion $${faTxt}$. Davon ziehst du den Teil mit $z$ ab.`;
  const exOpt = ["Der Grenzwert existiert: Die Fläche hat einen endlichen Inhalt.", "Der Grenzwert existiert nicht: Die Fläche hat keinen endlichen Inhalt."];
  const lim = dir === "inf" ? "z\\to\\infty" : "z\\to 0^{+}";
  const reason = g.exists
    ? "Der z-abhängige Teil geht gegen 0."
    : p === "1" ? "ln(z) wächst über alle Grenzen." : p === "1/2" ? "√z bzw. 1/√z wächst über alle Grenzen." : "Der z-abhängige Teil wächst über alle Grenzen.";
  const s3 = step(
    `Wie verhält sich $A(z)$ für $${lim}$?`,
    [choiceOfFixed(rng, exOpt, g.exists ? 0 : 1, g.exists ? "Der z-abhängige Teil geht gegen 0, A(z) nähert sich einem festen Wert." : "Der z-abhängige Teil wächst über alle Grenzen: A(z) hat keinen Grenzwert.")],
    `Für $f(x)=${g.fTex}$: Welcher Summand von $A(z)$ hängt von $z$ ab, und wohin geht er?`,
    exOpt[g.exists ? 0 : 1],
    [W("Grenzwert", reason, g.exists ? `\\lim_{${lim}}A(z)=${qTex(g.value!)}` : `\\lim_{${lim}}A(z)\\ \\text{existiert nicht}`)],
  );
  const steps = [s1, s2, s3];
  if (g.exists) {
    const s4 = step("Gib den Flächeninhalt an.", [{ t: "text", parts: ["A = ", TG(qInp(g.value!), ["x"], [], KEYS_U)] }], `Für $f(x)=${g.fTex}$: Welchen Wert aus der vorigen Frage setzt du für $A$ ein?`, `A = ${qText(g.value!)}`, [W("Flächeninhalt", "Der Grenzwert ist der Inhalt der unbegrenzten Fläche.", `A=${qTex(g.value!)}`)]);
    s4.showIf = { step: 2, equals: [0] };
    steps.push(s4);
  }
  return { steps, context: `${dir}-${p}-${g.exists ? "ja" : "nein"}` };
}

/** Auswahl, Reihenfolge der Optionen gemischt; jede falsche Option mit derselben Fehlerkarte */
function choiceOfFixed(rng: Rng, opts: string[], right: number, msg: string): Content {
  const order = shuffle(rng, opts.map((_o, i) => i));
  const ans = order.indexOf(right);
  return {
    t: "choice", options: order.map((i) => opts[i]), answer: [ans],
    mistakes: order.map((_i, j) => (j === ans ? null : { option: j, message: msg, why: "Prüfe, in welche Richtung die Fläche unbegrenzt ist und wohin der Term für z gegen den Grenzwert geht.", next: "Untersuche jeden Summanden von A(z) einzeln.", tag: "falsche Richtung", short: "Grenzwert prüfen." })).filter((x): x is NonNullable<typeof x> => !!x),
  };
}

uneiBlocks1.push(blk("uneigent-grenzwert", byLevel((_l, r) => retry(() => grenzwertPow(r, 1)), (_l, r) => (r() < 0.65 ? retry(() => grenzwertPow(r, 2)) : retry(() => grenzwertExp(r))), (_l, r) => retry(() => grenzwertPow(r, 3)))));

function grenzwertExp(rng: Rng) {
  const neg = rng() < 0.4;
  const k = pick(rng, [Qn(1, 2), Qn(1), Qn(2), Qn(1, 4), Qn(3)]);
  const c = pick(rng, [1, 2, 3, 4]);
  const kT = qEq(k, Q1) ? "" : qTex(k), kI = qEq(k, Q1) ? "" : qInp(k);
  const A = qDiv(Qn(c), k);
  const OPT = ["Obere Grenze z, dann z → +∞", "Untere Grenze z, dann z → 0⁺", "Untere Grenze z, dann z → −∞", "Obere Grenze z, dann z → 0⁺"];
  const lim = neg ? "z\\to-\\infty" : "z\\to\\infty";
  const intro: Content = { t: "text", parts: [neg ? `Betrachte die Fläche unter dem Graphen von $f(x)=${cT(c)}e^{${kT}x}$ über $(-\\infty; 0]$.` : `Betrachte die Fläche unter dem Graphen von $f(x)=${cT(c)}e^{-${kT}x}$ über $[0; \\infty)$.`] };
  const s1 = step("Wie untersucht man den Flächeninhalt?", [intro, choiceOfFixed(rng, OPT, neg ? 2 : 0, neg ? "Der Graph reicht nach links ins Unendliche: Die untere Grenze geht gegen −∞." : "Der Graph reicht nach rechts ins Unendliche: Die obere Grenze geht gegen ∞.")], `Für $f(x)=${cT(c)}e^{${neg ? "" : "-"}${kT}x}$: Welche Grenze des Integrals muss $z$ sein, damit die Fläche bis ins Unendliche reicht?`, OPT[neg ? 2 : 0], [W("Untersuchung", neg ? "Die untere Grenze z wird immer kleiner." : "Die obere Grenze z wird immer größer.", neg ? `A(z)=\\int_{z}^{0} f(x)\\,\\mathrm{d}x,\\quad ${lim}` : `A(z)=\\int_{0}^{z} f(x)\\,\\mathrm{d}x,\\quad ${lim}`)]);
  const aI = qEq(A, Q1) ? "" : qInp(A), aT = qEq(A, Q1) ? "" : qTex(A);
  const ans = neg ? `${qInp(A)}-${aI}e^(${kI}z)` : `${qInp(A)}-${aI}e^(-${kI}z)`;
  const ex = neg ? `e^{${kT}z}` : `e^{-${kT}z}`;
  const exI = neg ? `e^(${kI}z)` : `e^(-${kI}z)`;
  const s2 = step("Berechne $A(z)$.", [{ t: "math", tex: `A(z)=${neg ? "\\int_{z}^{0}" : "\\int_{0}^{z}"}${cT(c)}e^{${neg ? "" : "-"}${kT}x}\\,\\mathrm{d}x=\\slot{0}`, slots: [TG(ans, ["z"], [tmT(neg ? `${aI}${exI}` : `-${aI}${exI}`, "Die zweite Grenze 0 fehlt: e⁰ = 1.", "Du hast nur eine Grenze eingesetzt.", "A(z) = F(obere Grenze) − F(untere Grenze).", "Grenze 0 fehlt", 0, "Beide Grenzen einsetzen."), tmT(`${c}-${c}${exI}`, "Beim Integrieren von e^(kx) wird durch k geteilt.", "Der Faktor 1/k fehlt.", "Leite deine Stammfunktion ab: Kommt f heraus?", "durch k teilen", 0, "Innere Ableitung.")], KEYS_U)] }], `Für $f(x)=${cT(c)}e^{${neg ? "" : "-"}${kT}x}$: Welcher Faktor vor der e-Funktion der Stammfunktion ergibt beim Ableiten wieder $f$?`, `A(z) = ${MINUS(ans)}`, [W("Stammfunktion", "Integrieren.", `F(x)=${neg ? "" : "-"}${aT}\\,e^{${neg ? "" : "-"}${kT}x}`), W("Grenzen einsetzen", neg ? "A(z) = F(0) − F(z)." : "A(z) = F(z) − F(0).", `A(z)=${qTex(A)}-${aT}${ex}`)]);
  const exOpt = ["Der Grenzwert existiert: Die Fläche hat einen endlichen Inhalt.", "Der Grenzwert existiert nicht: Die Fläche hat keinen endlichen Inhalt."];
  const s3 = step(`Wie verhält sich $A(z)$ für $${lim}$?`, [choiceOfFixed(rng, exOpt, 0, "e^(…z) geht gegen 0, A(z) nähert sich einem festen Wert.")], `In $A(z)$ steht ein Term mit $e^{${neg ? "" : "-"}${kT}z}$: Wohin geht er für $${lim}$?`, exOpt[0], [W("Grenzwert", "Der e-Term geht gegen 0.", `\\lim_{${lim}}A(z)=${qTex(A)}`)]);
  const s4 = step("Gib den Flächeninhalt an.", [{ t: "text", parts: ["A = ", TG(qInp(A), ["x"], [], KEYS_U)] }], `Für $f(x)=${cT(c)}e^{${neg ? "" : "-"}${kT}x}$: Welchen Grenzwert setzt du als Flächeninhalt ein?`, `A = ${qText(A)}`, [W("Flächeninhalt", "Grenzwert von A(z).", `A=${qTex(A)}`)]);
  s4.showIf = { step: 2, equals: [0] };
  return { steps: [s1, s2, s3, s4], context: neg ? "exp-neg" : "exp" };
}

// ===========================================================================
// 2. uneigent-potenz: f(x) = 1/x^p

const PTEX: Record<P, string> = { "1/2": "\\frac{1}{\\sqrt{x}}", "1": "\\frac{1}{x}", "3/2": "\\frac{1}{x\\sqrt{x}}", "2": "\\frac{1}{x^{2}}", "3": "\\frac{1}{x^{3}}", "4": "\\frac{1}{x^{4}}" };
function potenzLv1(rng: Rng) {
  const k = pick(rng, [2, 3, 4, 5]);
  const a = pick(rng, [1, 2, 3]);
  const c = pick(rng, [1, 2, 3, 4]);
  const sh = pick(rng, [0, 0, 1, 2]);
  // f = c/(x+sh)^k über [a; ∞), Untergrenze a + sh > 0
  const baseT = sh === 0 ? "x" : `\\left(x+${sh}\\right)`;
  const lo = a + sh;
  const baseZ = sh === 0 ? "z" : `(z+${sh})`;
  const pre = qDiv(Qn(c), Qn(k - 1));
  const FaQ = qMul(pre, Qn(1, lo ** (k - 1)));
  const zp = k - 1 === 1 ? baseZ : `${baseZ}^${k - 1}`;
  const zpT = k - 1 === 1 ? baseZ.replace("(", "\\left(").replace(")", "\\right)") : `${baseZ.replace("(", "\\left(").replace(")", "\\right)")}^{${k - 1}}`;
  const baseXp = k - 1 === 1 ? baseT : `${baseT}^{${k - 1}}`;
  const aInp = `${qInp(FaQ)}-${qInp(pre)}/${zp}`;
  const m1 = [tmT(`${qInp(pre)}/${zp}`, "Die untere Grenze fehlt noch.", "Du hast nur die obere Grenze eingesetzt.", "A(z) = F(z) − F(a).", "untere Grenze fehlt", 0, "F(a) abziehen."), tmT(`${qInp(Qn(c, lo ** (k - 1)))}-${c}/${zp}`, "Beim Integrieren von x^(−k) wird durch den neuen Exponenten −k + 1 geteilt.", "Der Faktor 1/(k − 1) fehlt.", "Leite deine Stammfunktion ab.", "nicht durch neuen Exponenten geteilt", 0, "Durch den neuen Exponenten teilen.")];
  const intro: Content = { t: "text", parts: [`Berechne $\\int_{${a}}^{\\infty}\\frac{${c}}{${baseT}^{${k}}}\\,\\mathrm{d}x$.`] };
  const s1 = step("Berechne $A(z)$, den Flächeninhalt von $a$ bis $z$.", [intro, { t: "math", tex: `A(z)=\\int_{${a}}^{z}\\frac{${c}}{${baseT.replace(/x/g, "x")}^{${k}}}\\,\\mathrm{d}x=\\slot{0}`.replace(`${baseT}`, baseT), slots: [TG(aInp, ["z"], m1, KEYS_U)] }], `Schreibe $${c}/(${baseT})^{${k}}$ als Potenz: Welchen neuen Exponenten bekommt die Stammfunktion?`, `A(z) = ${MINUS(aInp)}`, [W("Stammfunktion", "Potenzregel.", `F(x)=-\\frac{${qTex(pre)}}{${baseXp}}`), W("Grenzen einsetzen", "A(z) = F(z) − F(a).", `A(z)=-\\frac{${qTex(pre)}}{${zpT}}+\\frac{${qTex(pre)}}{${lo ** (k - 1)}}=${qTex(FaQ)}-\\frac{${qTex(pre)}}{${zpT}}`)]);
  const s2 = step("Welchem Wert nähert sich $A(z)$ für $z\\to\\infty$? Das ist der Flächeninhalt.", [{ t: "text", parts: ["A = ", TG(qInp(FaQ), ["x"], [{ term: qInp(pre), message: "Das ist der Faktor vor dem z-Term, nicht der Grenzwert.", why: "Der z-Term geht gegen 0; es bleibt F(a).", tag: "Faktor statt Grenzwert", next: "Welcher Summand bleibt übrig?", row: 0, short: "Es bleibt F(a)." } as never], KEYS_U)] }], `Für $z\\to\\infty$ verschwindet der Bruch: Was bleibt an der unteren Grenze $x=${a}$ übrig?`, `A = ${qText(FaQ)}`, [W("Grenzwert", "Der Bruch mit z im Nenner geht gegen 0.", `\\lim_{z\\to\\infty}A(z)=${qTex(FaQ)}`)]);
  s1.hintRetry = `Der feste Teil von $A(z)$ ist $${qText(FaQ)}$. Der Teil mit $z$ kommt noch dazu.`;
  return { steps: [s1, s2], context: "lv1" };
}

const POOL2: P[] = ["1/2", "1", "3/2", "2", "3", "4"];
function potenzLv2(rng: Rng) {
  const chosen = retry(() => {
    const ps = sample(rng, POOL2, 4);
    const dirs = ps.map(() => (rng() < 0.5 ? "inf" : "zero") as Dir);
    const fin = ps.map((p, i) => (dirs[i] === "inf" ? PV[p] > 1 : PV[p] < 1));
    const n = fin.filter(Boolean).length;
    return n >= 1 && n <= 3 ? { ps, dirs, fin } : null;
  });
  const optTex = chosen.ps.map((p, i) => `$\\int_{${chosen.dirs[i] === "inf" ? "1}^{\\infty" : "0}^{1"}}${PTEX[p]}\\,\\mathrm{d}x$`);
  const answer = chosen.fin.map((f, i) => (f ? i : -1)).filter((i) => i >= 0);
  const mist = chosen.ps.map((_p, i) => ({
    option: i,
    message: chosen.fin[i] ? "Dieses Integral ist endlich: Prüfe den Exponenten." : chosen.dirs[i] === "inf" ? "Über [1; ∞) ist der Inhalt nur endlich, wenn der Exponent größer als 1 ist." : "Über (0; 1] ist der Inhalt nur endlich, wenn der Exponent kleiner als 1 ist.",
    why: "Entscheidend ist, ob der z-abhängige Teil der Stammfunktion gegen 0 geht.", next: "Bestimme die Stammfunktion von x^(−p) und prüfe den Grenzwert.", tag: chosen.fin[i] ? "Aussage fehlt" : "Exponent prüfen", short: "Exponent prüfen.",
  }));
  const s1 = step("Bei welchen Integralen hat die Fläche einen endlichen Inhalt?", [{ t: "choice", options: optTex, answer, multiple: true, mistakes: mist }], `Vergleiche bei jedem der 4 Integrale den Exponenten $p$ mit 1, etwa $p=${chosen.ps[0]}$.`, `Endlich: ${answer.map((i) => i + 1).join(", ")}.`, [W("Kriterium", "∫₁^∞ x^(−p) endlich für p > 1; ∫₀^1 x^(−p) endlich für p < 1.", "p>1\\ (\\text{bis }\\infty),\\quad p<1\\ (\\text{bis }0)")]);
  const idx = pick(rng, answer);
  const p = chosen.ps[idx], dir = chosen.dirs[idx];
  const pv = PV[p];
  const val = dir === "inf" ? qDiv(Q1, qSub(qFrom(pv), Q1)) : qDiv(Q1, qSub(Q1, qFrom(pv)));
  const limTxt = dir === "inf" ? "\\infty" : "0^{+}";
  const s2 = step(`Berechne den Wert des Integrals $\\int_{${dir === "inf" ? "1}^{\\infty" : "0}^{1"}}${PTEX[p]}\\,\\mathrm{d}x$.`, [{ t: "text", parts: ["Wert: ", TG(qInp(val), ["x"], [], KEYS_U)] }], `Für $p=${p}$ und $z\\to${limTxt}$: Was ergibt die Stammfunktion an der festen Grenze 1?`, `Wert ${qText(val)}`, [W("Wert", dir === "inf" ? "Der z-Teil geht gegen 0, es bleibt −F(1)." : "Der z-Teil geht gegen 0, es bleibt F(1).", `\\int=${qTex(val)}`)]);
  return { steps: [s1, s2], context: "lv2" };
}

function potenzLv3(rng: Rng) {
  const dir: Dir = rng() < 0.5 ? "inf" : "zero";
  const Lm = dir === "inf" ? "[1; \\infty)" : "(0; 1]";
  const OPT = ["$k>1$", "$k\\ge 1$", "$k<1$", "$k\\le 1$"];
  const right = dir === "inf" ? 0 : 2;
  const msgs: string[] = dir === "inf"
    ? ["", "Für k = 1 wächst ln(z) über alle Grenzen.", "Für k < 1 wächst z^(1−k) über alle Grenzen.", "Für k ≤ 1 wächst der z-abhängige Teil über alle Grenzen."]
    : ["Für k > 1 wächst z^(1−k) für z → 0 über alle Grenzen.", "Für k ≥ 1 wächst der z-abhängige Teil für z → 0 über alle Grenzen.", "", "Für k = 1 wächst −ln(z) für z → 0 über alle Grenzen."];
  const order1 = shuffle(rng, OPT.map((_o, i) => i));
  const limTxt = dir === "inf" ? "\\infty" : "0^{+}";
  const s1 = step(`Für welche $k$ hat die Fläche unter $f(x)=\\frac{1}{x^{k}}$ über $${Lm}$ einen endlichen Inhalt?`, [{ t: "choice", options: order1.map((i) => OPT[i]), answer: [order1.indexOf(right)], mistakes: order1.map((i, j) => (i === right ? null : { option: j, message: msgs[i], why: "Entscheidend ist, ob der z-abhängige Teil der Stammfunktion gegen 0 geht.", next: "Untersuche den Fall k = 1 gesondert.", tag: "falsche Bedingung", short: "Fallunterscheidung." })).filter((x): x is NonNullable<typeof x> => !!x) }], dir === "inf" ? `Für $k=1$: Wohin geht $\\ln(z)$, wenn $z$ immer größer wird?` : `Für $k=1$: Wohin geht $\\ln(z)$, wenn $z$ von rechts gegen 0 läuft?`, MINUS(OPT[right].replace(/\$/g, "")), [W("Fallunterscheidung", dir === "inf" ? "Für k > 1 geht z^(1−k) gegen 0, für k ≤ 1 nicht." : "Für k < 1 geht z^(1−k) gegen 0, für k ≥ 1 nicht.", dir === "inf" ? "k>1" : "k<1")]);
  const c = pick(rng, [1, 2, 3, 4, 5, 6]);
  const ans = dir === "inf" ? `${c === 1 ? "" : c}ln(z)` : `-${c === 1 ? "" : c}ln(z)`;
  const s2 = step(`Für $k=1$ gilt $f(x)=\\frac{${c}}{x}$. Gib $A(z)$ an.`, [{ t: "math", tex: `A(z)=${dir === "inf" ? "\\int_{1}^{z}" : "\\int_{z}^{1}"}\\frac{${c}}{x}\\,\\mathrm{d}x=\\slot{0}`, slots: [TG(ans, ["z"], [tmT(dir === "inf" ? `-${ans}` : ans.slice(1), "Prüfe das Vorzeichen: obere minus untere Grenze.", "Die Grenzen sind vertauscht.", "A(z) = F(obere Grenze) − F(untere Grenze).", "Vorzeichen der Grenzen", 0, "Reihenfolge der Grenzen.")], KEYS_U)] }], `Für $f(x)=${c}/x$: Was ergibt $\\ln(x)$ abgeleitet, und was folgt daraus für $A(z)$?`, `A(z) = ${ans}`, [W("Stammfunktion", "ln(x).", dir === "inf" ? `A(z)=\\left[${c === 1 ? "" : c}\\ln(x)\\right]_{1}^{z}=${c === 1 ? "" : c}\\ln(z)` : `A(z)=\\left[${c === 1 ? "" : c}\\ln(x)\\right]_{z}^{1}=-${c === 1 ? "" : c}\\ln(z)`)]);
  const pk = dir === "inf" ? pick(rng, ["3/2", "1/2", "2", "3", "4", "1"] as P[]) : pick(rng, ["3/2", "1/2", "2", "3", "1", "4"] as P[]);
  const exists = dir === "inf" ? PV[pk] > 1 : PV[pk] < 1;
  const exOpt = ["Das Integral existiert (endlicher Inhalt).", "Das Integral existiert nicht."];
  const s3 = step(`Existiert $\\int_{${dir === "inf" ? "1}^{\\infty" : "0}^{1"}}${PTEX[pk]}\\,\\mathrm{d}x$?`, [choiceOfFixed(rng, exOpt, exists ? 0 : 1, exists ? "Prüfe den Exponenten: Er liegt im Bereich mit endlichem Inhalt." : "Prüfe den Exponenten: Er liegt im Bereich ohne endlichen Inhalt.")], `Der Exponent ist $k=${pk}$: Liegt er über oder unter 1?`, exOpt[exists ? 0 : 1], [W("Exponent", `k = ${pk.replace("/", "/")}.`, `k=${pk === "1/2" ? "\\frac{1}{2}" : pk === "3/2" ? "\\frac{3}{2}" : pk}`)]);
  const steps = [s1, s2, s3];
  if (exists) {
    const pv = PV[pk];
    const val = dir === "inf" ? qDiv(Q1, qSub(qFrom(pv), Q1)) : qDiv(Q1, qSub(Q1, qFrom(pv)));
    const s4 = step("Gib den Wert an.", [{ t: "text", parts: ["Wert: ", TG(qInp(val), ["x"], [], KEYS_U)] }], `Für $k=${pk}$: Was bleibt von der Stammfunktion übrig, wenn $z$ gegen $${limTxt}$ geht?`, `Wert ${qText(val)}`, [W("Wert", "Der z-Teil verschwindet im Grenzwert.", `\\int=${qTex(val)}`)]);
    s4.showIf = { step: 2, equals: [0] };
    steps.push(s4);
  }
  return { steps, context: `lv3-${dir}` };
}
uneiBlocks1.push(blk("uneigent-potenz", byLevel((_l, r) => retry(() => potenzLv1(r)), (_l, r) => retry(() => potenzLv2(r)), (_l, r) => retry(() => potenzLv3(r)))));

// ===========================================================================
// 3. uneigent-berechnen: Exponential- und Wurzelfunktionen

interface BItem { fInp: string; fTex: string; lim: string; anti: { tex: string; inp: string }; exists: boolean; value: ExV | null; kind: string; Fat?: string }
function berechnenItem(rng: Rng, level: 1 | 2 | 3): BItem {
  return retry(() => {
    const fam = pick(rng, level === 1 ? ["e1", "e1", "e1", "e3"] : level === 2 ? ["e1", "e2", "e2", "e3"] : ["e2", "w1", "w2", "w2", "e3", "e2"]);
    const c = pick(rng, [1, 2, 3, 4, 5, 6]);
    if (fam === "e1" || fam === "e3") {
      const k = pick(rng, [Qn(1), Qn(2), Qn(1, 2), Qn(1, 4), Qn(3), Qn(4), Qn(1, 3)]);
      const a = level === 1 ? 0 : pick(rng, [0, 1, 2]);
      const kT = qEq(k, Q1) ? "" : qTex(k);
      if (fam === "e3") {
        // c e^(kx) über [a; ∞): existiert nicht
        const A = qDiv(Qn(c), k);
        return { fInp: `${cT(c)}e^(${qInp(k)}x)`, fTex: `${cT(c)}e^{${kT}x}`, lim: `\\int_{${a}}^{\\infty}`, anti: { tex: tlTex([{ k: "exp", c: A, r: k }], "x"), inp: tlInp([kExp(A, k)], "x") }, exists: false, value: null, kind: "e3" };
      }
      const F = { k: "exp" as const, c: qNeg(qDiv(Qn(c), k)), r: qNeg(k) };
      const value = exE(qDiv(Qn(c), k), qNeg(qMul(k, Qn(a))));
      return { fInp: `${cT(c)}e^(-${qInp(k)}x)`, fTex: `${cT(c)}e^{-${kT}x}`, lim: `\\int_{${a}}^{\\infty}`, anti: { tex: tlTex([F], "x"), inp: tlInp([F], "x") }, exists: true, value, kind: "e1" };
    }
    if (fam === "e2") {
      // ∫_{−∞}^{b} c e^{kx}, k > 0
      const k = pick(rng, [Qn(1), Qn(2), Qn(2, 5), Qn(1, 2)]);
      const b = pick(rng, [0, 0, 1, -1]);
      const kT = qEq(k, Q1) ? "" : qTex(k);
      const F = { k: "exp" as const, c: qDiv(Qn(c), k), r: k };
      const value = exE(qDiv(Qn(c), k), qMul(k, Qn(b)));
      return { fInp: `${cT(c)}e^(${qInp(k)}x)`, fTex: `${cT(c)}e^{${kT}x}`, lim: `\\int_{-\\infty}^{${b}}`, anti: { tex: tlTex([F], "x"), inp: tlInp([F], "x") }, exists: true, value, kind: "e2" };
    }
    if (fam === "w1") {
      // ∫_a^∞ c/√(m x + n): existiert nicht; F = (2c/m)√(mx+n)
      const m = pick(rng, [1, 2, 3, 7]), n = pick(rng, [1, 2, 4]);
      const a = pick(rng, [0, 1, 2]);
      return { fInp: `${c}/√(${m === 1 ? "" : m}x+${n})`, fTex: `\\frac{${c}}{\\sqrt{${m === 1 ? "" : m}x+${n}}}`, lim: `\\int_{${a}}^{\\infty}`, anti: { tex: `${qEq(Qn(2 * c, m), Q1) ? "" : qTex(Qn(2 * c, m))}\\sqrt{${m === 1 ? "" : m}x+${n}}`, inp: `${qEq(Qn(2 * c, m), Q1) ? "" : `(${qInp(Qn(2 * c, m))})`}√(${m === 1 ? "" : m}x+${n})` }, exists: false, value: null, kind: "w1" };
    }
    // w2: ∫_0^b c/√x, b Quadratzahl; F = 2c√x; Wert 2c√b
    const b = pick(rng, [1, 4, 9, 16]);
    return { fInp: `${c}/√(x)`, fTex: `\\frac{${c}}{\\sqrt{x}}`, lim: `\\int_{0}^{${b}}`, anti: { tex: `${2 * c}\\sqrt{x}`, inp: `${2 * c}√(x)` }, exists: true, value: ex(Qn(2 * c * Math.sqrt(b))), kind: "w2" };
  });
}

function berechnen(rng: Rng, level: 1 | 2 | 3) {
  const want = rng() < (level === 1 ? 0.7 : 0.55);
  const it = retry(() => { const x = berechnenItem(rng, level); return x.exists === want ? x : null; });
  const mA: ReturnType<typeof tmT>[] = [tmT(it.fInp, "Das ist f selbst – gesucht ist eine Stammfunktion.", "Du hast nicht integriert.", "Welche Funktion hat f als Ableitung?", "nicht integriert", 0, "F′ = f.")];
  if (it.kind.startsWith("e")) mA.push(tmT(`-(${it.anti.inp})`, "Prüfe das Vorzeichen: Leite deine Stammfunktion ab und vergleiche mit f.", "Das Vorzeichen der Stammfunktion stimmt nicht.", "Die innere Ableitung von e^(kx) ist k.", "Vorzeichen der Stammfunktion", 0, "Innere Ableitung."));
  const s1 = step(
    `Berechne $${it.lim}${it.fTex}\\,\\mathrm{d}x$. Gib zuerst eine Stammfunktion von $f(x)=${it.fTex}$ an.`,
    [{ t: "math", tex: `F(x)=\\slot{0}`, slots: [TG(it.anti.inp, ["x"], mA, KEYS_U, { upToConstant: true })] }],
    it.kind.startsWith("e")
      ? `Für $f(x)=${it.fTex}$: Beim Integrieren wird der Faktor vor der e-Funktion durch den Exponenten geteilt. Durch welche Zahl also?`
      : `Schreibe $${it.fTex}$ als Potenz mit halbem Exponenten: Welche Stammfunktion entsteht dann?`,
    `F(x) = ${MINUS(it.anti.inp)}`,
    [W("Stammfunktion", "Integrieren.", `F(x)=${it.anti.tex}`)],
  );
  const exOpt = ["Das uneigentliche Integral existiert.", "Das uneigentliche Integral existiert nicht."];
  const s2 = step("Existiert das uneigentliche Integral?", [choiceOfFixed(rng, exOpt, it.exists ? 0 : 1, it.exists ? "Der Grenzwert von F existiert: Der Term, der von z abhängt, geht gegen einen festen Wert." : "F wächst über alle Grenzen: Der Grenzwert existiert nicht.")], `Für $f(x)=${it.fTex}$: Wohin geht $F$ am unbegrenzten Rand?`, exOpt[it.exists ? 0 : 1], [W("Grenzwert", it.exists ? "F nähert sich einem festen Wert." : "F wächst über alle Grenzen.", it.exists ? "\\lim F\\ \\text{existiert}" : "\\lim F\\ \\text{existiert nicht}")]);
  const steps = [s1, s2];
  if (it.exists) {
    const s3 = step("Gib den Wert des Integrals exakt an.", [{ t: "text", parts: ["Wert: ", TC(exInp(it.value!), [], KEYS_U)] }], `Für $f(x)=${it.fTex}$: Setze die endliche Grenze in $F$ ein; der Teil am unbegrenzten Rand wird 0.`, `Wert ${exText(it.value!)}`, [W("Wert", "F am endlichen Rand minus Grenzwert am unbegrenzten Rand.", `${it.lim}${it.fTex}\\,\\mathrm{d}x=${exTex(it.value!)}`)]);
    s3.showIf = { step: 1, equals: [0] };
    steps.push(s3);
  }
  return { steps, context: it.kind + (it.exists ? "-ja" : "-nein") };
}
uneiBlocks1.push(blk("uneigent-berechnen", byLevel((_l, r) => retry(() => berechnen(r, 1)), (_l, r) => retry(() => berechnen(r, 2)), (_l, r) => retry(() => berechnen(r, 3)))));
