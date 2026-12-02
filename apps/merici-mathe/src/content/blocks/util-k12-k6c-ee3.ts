// Jahrgang 12/13 · Kapitel 6.5 (Datei k12-k6c): ebene-lage-ebenen-orthogonal, ebene-lage-parallele-schar, ebene-lage-lgs-deuten, ebene-lage-dachflaechen.
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.5.

import { cleanTidy } from "./util-k12-k5s";
import type { BlockDef, Content, Coord3Content, Rng } from "../types";
import { keyless } from "@schule/luecken/src/content/helpers";
import type { Draft } from "./util-k12-k2c";
import {
  W, regIn, glInput, vecInput, ptInput, texVec, texPl, texPt, texDotBr, texEquSystem, mt, mx, text, tn, tp, cl, fm, pick, coin, randInt, randV, step, shuffle, N, pm,
  addV, subV, mulV, dotV, crossV, isZeroV, gcdV, primitivePl, plFromNormal, anyPoint, makeThree, classify3, planeVsPlane, txtPl, space, box3, onPl, multiOf, type Pl, type V3,
} from "./util-k12-k6";
import { randPl6, nf, mixChoice, vT } from "./util-k12-k6a";
import { dotMis, texScar, take, dotEq, kgInput2, type Row } from "./util-k12-k6c";
import { elimTrace, elimMath, classify, ROWN } from "./util-k12-k6c";

export const ee3Blocks: BlockDef[] = [];
const reg = regIn(ee3Blocks);

const orthoVecs = (n: readonly number[], m: number): V3[] => {
  const out: V3[] = [];
  for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) for (let c = -m; c <= m; c++) if ((a || b || c) && a * n[0] + b * n[1] + c * n[2] === 0) out.push([a, b, c]);
  return out;
};
const gcdI = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdI(b, a % b));
const SUB = ["₁", "₂", "₃"];
const eqTwo = (E1: Pl, E2: Pl): Content => mt(`\\begin{aligned}&${texPl(E1, "E_1")}\\\\&${texPl(E2, "E_2")}\\end{aligned}`);
const axisPlane = (i: number, c: number, d: number): Pl => { const n: V3 = [0, 0, 0]; n[i] = c; return { n, d }; };

// ===========================================================================
// 10. ebene-lage-ebenen-orthogonal

function orStepsDot(rng: Rng, E1: Pl, E2: Pl, orth: boolean, level: number): Draft {
  const dot = dotV(E1.n, E2.n);
  const given = [eqTwo(E1, E2)];
  const wr: [number, string, string?][] = [];
  const withD = cl(dot + E1.d * E2.d);
  if (withD !== dot) wr.push([withD, "Nur die Normalenvektoren gehen in das Skalarprodukt ein, nicht die Zahlen rechts vom Gleichheitszeichen.", "Bilde das Skalarprodukt von n₁ und n₂."]);
  const val = (v: number) => (v === cl(dot) ? null : v);
  void val;
  const wrongs = [...dotMis(E1.n, E2.n), ...wr].filter((w, i, a) => a.findIndex((x) => x[0] === w[0]) === i && Math.abs(w[0] - dot) > 1e-9);
  const s1 = step("Berechne das Skalarprodukt der Normalenvektoren n₁ und n₂.", [...given, mx().t("\\vec{n}_1\\cdot\\vec{n}_2=").gap(nf(dot, wrongs, { width: 3 })).done("left")], "Lies n₁ und n₂ aus den Gleichungen ab (fehlende Variablen haben den Koeffizienten 0) und multipliziere gleiche Komponenten.", `n₁ · n₂ = ${fm(dot)}`, [
    W("Normalenvektoren", "Die Koeffizienten bilden die Normalenvektoren.", `\\vec{n}_1=${texVec(E1.n)},\\quad\\vec{n}_2=${texVec(E2.n)}`),
    W("Skalarprodukt", "Gleiche Komponenten multiplizieren und addieren.", dotEq("\\vec{n}_1\\cdot\\vec{n}_2", E1.n, E2.n)),
  ]);
  s1.hintRetry = `Rechne zuerst $\\left(${tn(E1.n[0])}\\right)\\cdot\\left(${tn(E2.n[0])}\\right)=${tn(E1.n[0] * E2.n[0])}$. Verfahre mit den beiden anderen Komponenten genauso.`;
  const O = "orthogonal", NO = "nicht orthogonal";
  const s2 = step("Stehen die Ebenen E₁ und E₂ senkrecht aufeinander?", [...given, mixChoice(rng, { text: orth ? O : NO }, [{ text: orth ? NO : O, message: orth ? "Das Skalarprodukt der Normalenvektoren ist 0: Die Normalenvektoren und damit die Ebenen stehen senkrecht aufeinander." : `Das Skalarprodukt der Normalenvektoren ist ${fm(dot)}, nicht 0: Die Ebenen stehen nicht senkrecht aufeinander.`, next: "Prüfe, ob das Skalarprodukt der Normalenvektoren 0 ist." }])], "Zwei Ebenen stehen senkrecht aufeinander, wenn ihre Normalenvektoren senkrecht aufeinander stehen (Skalarprodukt 0).", orth ? "orthogonal" : "nicht orthogonal", [
    W("Folgerung", orth ? "Das Skalarprodukt ist 0: Die Ebenen sind orthogonal." : "Das Skalarprodukt ist nicht 0: Die Ebenen sind nicht orthogonal.", orth ? "\\vec{n}_1\\cdot\\vec{n}_2=0\\ \\Rightarrow\\ E_1\\perp E_2" : `\\vec{n}_1\\cdot\\vec{n}_2=${tn(dot)}\\neq 0\\ \\Rightarrow\\ E_1\\not\\perp E_2`),
  ]);
  return { intro: [], steps: [s1, s2], context: `or${level}-${orth}` };
}
function orL1(rng: Rng): Draft | null {
  const orth = coin(rng);
  const i = randInt(rng, 0, 2);
  const j = orth ? pick(rng, [0, 1, 2].filter((x) => x !== i)) : i;
  const c1 = pick(rng, [1, 1, 2, 3, -1]), c2 = pick(rng, [1, 1, 2, 3, -2]);
  const E1 = axisPlane(i, c1, c1 * randInt(rng, -4, 6)), E2 = axisPlane(j, c2, c2 * randInt(rng, -4, 6));
  if (E1.d === 0 || E2.d === 0 || (i === j && E1.d / E1.n[i] === E2.d / E2.n[j] && coin(rng) && false)) return null;
  return orStepsDot(rng, E1, E2, orth, 1);
}
function orL2(rng: Rng): Draft | null {
  const orth = coin(rng);
  const E1 = randPl6(rng, { nMax: 3, zeros: 1, dLo: -12, dHi: 12 });
  let n2: V3;
  if (orth) {
    const c = orthoVecs(E1.n, 3);
    if (!c.length) return null;
    n2 = pick(rng, c);
  } else {
    n2 = randV(rng, -3, 3, { maxZeros: 1 });
    if (isZeroV(n2) || dotV(n2, E1.n) === 0) return null;
  }
  const E2: Pl = { n: n2, d: randInt(rng, -9, 12) };
  if (E2.d === 0) return null;
  return orStepsDot(rng, E1, E2, orth, 2);
}
function orL3(rng: Rng): Draft | null {
  const E = randPl6(rng, { nMax: 3, zeros: 1, primitive: true, dLo: -12, dHi: 12 });
  const P = randV(rng, -3, 4);
  const c = orthoVecs(E.n, 3).filter((v) => gcdV(v) === 1 && v.find((x) => x !== 0)! > 0);
  if (c.length < 1) return null;
  const n2 = pick(rng, c);
  const sol: Pl = { n: n2, d: dotV(n2, P) };
  if (Math.abs(sol.d) > 24) return null;
  const given = [mt(`\\begin{aligned}&${texPl(E, "E")}\\\\&${texPt("P", P)}\\end{aligned}`)];
  const s1 = step("Gib einen Normalenvektor einer Ebene F an, die auf E senkrecht steht.", [...given, vecInput(n2, { lead: "\\vec{n}_F=", rule: { is: "orthogonal", to: [...E.n] } })], "Das Skalarprodukt von n_F und n_E muss 0 sein. Wähle zwei Komponenten selbst und bestimme die dritte.", `z. B. n_F = ${vT(n2)}`, [
    W("Bedingung", "F steht senkrecht auf E, wenn n_F · n_E = 0 gilt; Beispiel mit Probe.", dotEq("\\vec{n}_F\\cdot\\vec{n}_E", n2, E.n)),
  ]);
  const nz = E.n.map((c, i) => ({ c, i })).filter(({ c }) => c !== 0);
  const cond = nz.map(({ c, i }, q) => `${q === 0 ? (c < 0 ? "-" : "") : (c < 0 ? "-" : "+")}${Math.abs(c) === 1 ? "" : tn(Math.abs(c))}n_{F,${i + 1}}`).join("");
  s1.hintRetry = `Die Bedingung lautet $${cond}=0$. Setze eine Komponente gleich 0 und löse nach einer anderen auf.`;
  const s2 = step("Gib die Koordinatengleichung einer Ebene F an, die durch P geht und auf E senkrecht steht.", [...given, kgInput2(sol, [{ is: "orthogonalTo", n: [...E.n] }, { is: "contains", point: [...P] }], { name: "F" })], `Dein n_F aus Schritt 1 liefert die Koeffizienten. Welches d ergibt die Punktprobe mit $P=${vT(P)}$?`, `z. B. ${txtPl(sol)}`, [
    W("Koeffizienten", "n_F als Koeffizienten eintragen.", `\\vec{n}_F=${texVec(n2)}`),
    W("Konstante d", "Punktprobe mit P.", dotEq("d", n2, P)),
    W("Gleichung", "Koordinatengleichung von F.", texPl(sol, "F")),
  ]);
  return { intro: [], steps: [s1, s2], context: "or3" };
}
reg("ebene-lage-ebenen-orthogonal", orL1, orL2, orL3);

// ===========================================================================
// 11. ebene-lage-parallele-schar

function paL1(rng: Rng): Draft | null {
  const E = randPl6(rng, { nMax: 3, zeros: 1, primitive: true, dLo: -12, dHi: 12 });
  const P = randV(rng, -3, 4);
  if (onPl(E, P)) return null;
  const sol: Pl = { n: E.n, d: dotV(E.n, P) };
  if (Math.abs(sol.d) > 24) return null;
  const given = [mt(`\\begin{aligned}&${texPl(E, "E")}\\\\&${texPt("P", P)}\\end{aligned}`)];
  const s1 = step("Berechne d für die Ebene F, die parallel zu E ist und durch P geht (gleiche Koeffizienten wie E).", [...given, mx().t("d=").gap(nf(sol.d, dotMis(E.n, P).concat([[E.d, "Das ist das d der Ebene E. F geht durch P, also gehört P zur Gleichung von F."]]), { width: 3 })).done("left")], `$\\vec{n}=${texVec(E.n)}$ bleibt, nur d ist neu. Welchen Wert erhältst du mit $P=${vT(P)}$?`, `d = ${fm(sol.d)}`, [
    W("Konstante d", "Normalenvektor von E übernehmen, d aus P.", dotEq("d", E.n, P)),
  ]);
  s1.hintRetry = `Rechne zuerst $\\left(${tn(E.n[0])}\\right)\\cdot\\left(${tn(P[0])}\\right)=${tn(E.n[0] * P[0])}$. Verfahre mit den beiden anderen Komponenten genauso.`;
  const s2 = step("Gib die Koordinatengleichung der Ebene F an.", [...given, kgInput2(sol, [{ is: "contains", point: [...P] }, { is: "parallelTo", n: [...E.n], d: E.d }], { name: "F" })], `Trage $\\vec{n}=${texVec(sol.n)}$ und dein d aus Schritt 1 in die Gleichung ein.`, txtPl(sol), [W("Gleichung", "Koordinatengleichung von F.", texPl(sol, "F"))]);
  s2.hintRetry = `Die linke Seite lautet $${texLhsPart(sol.n)}$. Rechts trägst du dein $d$ aus Schritt 1 ein.`;
  return { intro: [], steps: [s1, s2], context: "pa1" };
}

interface Scar { n0: V3; n1: V3; d0: number; d1: number; P0: V3; w: V3; free: number }
const nAt = (s: Scar, a: number): V3 => addV(s.n0, mulV(s.n1, a));
const dAt = (s: Scar, a: number): number => cl(s.d0 + s.d1 * a);
const plAt = (s: Scar, a: number): Pl => ({ n: nAt(s, a), d: dAt(s, a) });
function genScar(rng: Rng, needFree: boolean): Scar | null {
  const idx = shuffle(rng, [0, 1, 2]);
  const sizes = needFree ? [1, 1] : pick(rng, [[1, 2], [2, 1]]);
  const s0 = idx.slice(0, sizes[0]), s1 = idx.slice(sizes[0], sizes[0] + sizes[1]);
  const free = idx.length > sizes[0] + sizes[1] ? idx[sizes[0] + sizes[1]] : -1;
  const n0: V3 = [0, 0, 0], n1: V3 = [0, 0, 0];
  s0.forEach((i) => { n0[i] = pick(rng, [1, 1, 2, 3, -1, -2]); });
  s1.forEach((i) => { n1[i] = pick(rng, [1, 1, 2, -1, -2]); });
  const P0 = randV(rng, -2, 3);
  const d0 = dotV(n0, P0), d1 = dotV(n1, P0);
  if (Math.abs(d0) > 12 || Math.abs(d1) > 9) return null;
  const c = crossV(n0, n1);
  if (isZeroV(c)) return null;
  const g = gcdV(c) || 1;
  const w = mulV(c, (c.find((x) => x !== 0)! < 0 ? -1 : 1) / g);
  const sc: Scar = { n0, n1, d0, d1, P0, w, free };
  if (![-2, -1, 0, 1, 2, 3].every((a) => onPl(plAt(sc, a), P0) && dotV(nAt(sc, a), w) === 0 && !isZeroV(nAt(sc, a)))) return null;
  return sc;
}
const holds = (s: Scar, Q: readonly number[]): boolean => dotV(s.n0, Q) === s.d0 && dotV(s.n1, Q) === s.d1;
const scarTitle = (s: Scar): Content[] => [mt(texScar(s.n0, s.n1, s.d0, s.d1, "E_a")), text("Für jede reelle Zahl $a$ beschreibt die Gleichung eine Ebene $E_a$.")];
interface Stmt { text: string; plain: string; truth: boolean; fact: string }
function scarStatements(rng: Rng, s: Scar): Stmt[] {
  const out: Stmt[] = [];
  const A = ["x_1", "x_2", "x_3"];
  const eqAt = (a: number) => txtPl(plAt(s, a));
  // Punkt
  out.push({ text: `$E_a$ enthält den Punkt $${texPt("P", s.P0)}$.`, plain: `$E_a$ enthält den Punkt P(${s.P0.map(fm).join(" | ")}).`, truth: true, fact: `Setze P in die Gleichung ein: Die Gleichung gilt für jedes a (z. B. a = 0: ${eqAt(0)}; a = 1: ${eqAt(1)}).` });
  const Q = retry0(() => { const q = addV(s.P0, pick(rng, [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1], [1, 1, 0], [0, 1, 1]] as V3[])); return holds(s, q) ? null : q; });
  const aBad = dotV(s.n0, Q) !== s.d0 ? 0 : 1;
  out.push({ text: `$E_a$ enthält den Punkt $${texPt("Q", Q)}$.`, plain: `$E_a$ enthält den Punkt Q(${Q.map(fm).join(" | ")}).`, truth: false, fact: `Für a = ${aBad} lautet die Gleichung ${eqAt(aBad)}; der Punkt ${`(${Q.map(fm).join(" | ")})`} erfüllt sie nicht.` });
  // Ursprung
  const orig = s.d0 === 0 && s.d1 === 0;
  const aO = s.d0 !== 0 ? 0 : 1;
  out.push({ text: "$E_a$ geht für jedes $a$ durch den Ursprung.", plain: "$E_a$ geht für jedes a durch den Ursprung.", truth: orig, fact: orig ? "In der Gleichung steht rechts für jedes a die Zahl 0: Der Ursprung erfüllt sie." : `Für a = ${aO} lautet die Gleichung ${eqAt(aO)}; der Ursprung erfüllt sie nicht (0 ≠ ${fm(dAt(s, aO))}).` });
  // Achsen
  [0, 1, 2].forEach((k) => {
    const par = s.n0[k] === 0 && s.n1[k] === 0;
    const aN = s.n0[k] !== 0 ? 0 : 1;
    out.push({ text: `$E_a$ ist parallel zur $${A[k]}$-Achse.`, plain: `$E_a$ ist parallel zur x${SUB[k]}-Achse.`, truth: par, fact: par ? `Die Variable x${SUB[k]} kommt in der Gleichung für kein a vor (Koeffizient 0): Die Achse verläuft parallel zu jeder Ebene der Schar.` : `Für a = ${aN} lautet die Gleichung ${eqAt(aN)}; der Koeffizient von x${SUB[k]} ist nicht 0, also ist E_a nicht parallel zur x${SUB[k]}-Achse.` });
    const cont = par && orig;
    out.push({ text: `$E_a$ enthält die $${A[k]}$-Achse.`, plain: `$E_a$ enthält die x${SUB[k]}-Achse.`, truth: cont, fact: cont ? `E_a ist parallel zur x${SUB[k]}-Achse und geht durch den Ursprung: Die Achse liegt in E_a.` : par ? `E_a ist zwar parallel zur x${SUB[k]}-Achse, geht aber nicht durch den Ursprung (d ≠ 0).` : `Dafür müsste x${SUB[k]} in der Gleichung fehlen; für a = ${aN} kommt x${SUB[k]} vor.` });
  });
  out.push({ text: "$E_a$ ist für jedes $a$ parallel zur $x_1x_2$-Ebene.", plain: "$E_a$ ist für jedes a parallel zur x₁x₂-Ebene.", truth: false, fact: `Der Normalenvektor ändert sich mit a: Für a = 0 ist er (${s.n0.map(fm).join(" | ")}), für a = 1 (${nAt(s, 1).map(fm).join(" | ")}). Er ist nicht für jedes a ein Vielfaches von (0 | 0 | 1).` });
  return out;
}
const retry0 = <T,>(f: () => T | null): T => { for (let i = 0; i < 500; i++) { const x = f(); if (x !== null) return x; } throw new Error("retry0"); };
function paL2(rng: Rng): Draft | null {
  const s = genScar(rng, rng() < 0.7);
  if (!s) return null;
  const bank = scarStatements(rng, s);
  const truths = bank.filter((b) => b.truth), falses = bank.filter((b) => !b.truth);
  const tc = Math.min(truths.length, randInt(rng, 1, 3));
  if (4 - tc > falses.length) return null;
  const rights = take(rng, truths, tc), wrongs = take(rng, falses, 4 - tc);
  const ch = multiOf(rng, rights.map((r) => ({ text: r.text, message: `Diese Aussage gilt für jedes a: ${r.fact}`, why: "Die Aussage gilt für jedes a; das lässt sich an zwei Werten oder an der umsortierten Gleichung prüfen.", short: "Gilt für jedes a.", next: "Prüfe jede Aussage für zwei verschiedene Werte von a." })), wrongs.map((w) => ({ text: w.text, message: w.fact, why: "Die Aussage scheitert für mindestens einen Wert von a.", short: "Gilt nicht für jedes a.", next: "Prüfe jede Aussage für zwei verschiedene Werte von a." })));
  const s1 = step("Welche Aussagen gelten für jede Ebene der Schar?", [...scarTitle(s), ch], `Setze $a=0$ und $a=1$ in $${texScar(s.n0, s.n1, s.d0, s.d1, "E_a")}$ ein. Welche Aussage gilt schon bei einem dieser Werte nicht?`, rights.map((r) => r.plain).join(" "), [
    W("Gleichungen für a = 0 und a = 1", "Zwei Ebenen der Schar zum Prüfen.", `\\begin{aligned}${texPl(plAt(s, 0), "E_0")}\\\\${texPl(plAt(s, 1), "E_1")}\\end{aligned}`),
    ...rights.map((r, i) => W(`Wahre Aussage ${i + 1}`, r.fact, "\\checkmark")),
  ]);
  s1.hintRetry = `Für $a=0$ steht $${texPl(plAt(s, 0), "E_0")}$ da, für $a=1$ steht $${texPl(plAt(s, 1), "E_1")}$ da. Prüfe jede Aussage an beiden Gleichungen.`;
  return { intro: [], steps: [s1], context: `pa2-${tc}-${s.free}` };
}
function paL3(rng: Rng): Draft | null {
  const s = genScar(rng, rng() < 0.5);
  if (!s) return null;
  const c = pick(rng, [0, 1, -1, 2]);
  const Ec = plAt(s, c);
  const given = scarTitle(s);
  const s1 = step("Gib den Ortsvektor eines Punktes an, der in jeder Ebene der Schar liegt.", [...given, vecInput(s.P0, { lead: "\\vec{p}=", rule: { is: "onLine", p: [...s.P0], u: [...s.w] } })], `Sortiere $${texScar(s.n0, s.n1, s.d0, s.d1, "E_a")}$ nach Teilen ohne und mit $a$. Was muss dein Punkt für jedes $a$ erfüllen?`, `z. B. ${vT(s.P0)}`, [
    W("Gleichung umsortieren", "Alles mit a und alles ohne a zusammenfassen.", `\\begin{aligned}&${texScar(s.n0, s.n1, s.d0, s.d1, "E_a")}\\\\\\Rightarrow\\ &\\left(${lhsMinus(s.n0, s.d0)}\\right)+a\\cdot\\left(${lhsMinus(s.n1, s.d1)}\\right)=0\\end{aligned}`),
    W("Bedingungen", "Beide Klammern müssen 0 sein, damit die Gleichung für jedes a gilt.", `\\begin{aligned}${texLhsPart(s.n0)}&=${tn(s.d0)}\\\\${texLhsPart(s.n1)}&=${tn(s.d1)}\\end{aligned}`),
    W("Ein Punkt", "Ein Punkt, der beide Gleichungen erfüllt.", `\\vec{p}=${texVec(s.P0)}`),
  ]);
  const gl = glInput("g", s.P0, s.w, { line: { of: { p: s.P0, u: s.w } } });
  const s2 = step("Alle Ebenen der Schar haben eine Gerade g gemeinsam. Gib eine Gleichung von g an.", [...given, gl], "Die gemeinsame Gerade erfüllt beide Bedingungen aus der Zerlegung der Gleichung; ihr Richtungsvektor steht senkrecht auf n₀ und auf n₁ (Vektorprodukt).", `$g\\colon\\ \\vec{x}=${texVec(s.P0)}+t\\cdot ${texVec(s.w)}$`, [
    W("Richtungsvektor", "Er steht auf n₀ und n₁ senkrecht: Vektorprodukt.", `\\vec{u}=\\vec{n}_0\\times\\vec{n}_1=${texVec(s.n0)}\\times ${texVec(s.n1)}=${texVec(crossV(s.n0, s.n1))}`),
    W("Gerade", "Stützpunkt aus Schritt 1, Richtung wie oben (gekürzt).", `g\\colon\\ \\vec{x}=${texVec(s.P0)}+t\\cdot ${texVec(s.w)}`),
  ]);
  const right = txtPl(Ec);
  const wr: { text: string; message: string; why?: string; tag?: string; rule?: string; next?: string }[] = [];
  const add = (E: Pl, message: string, why: string, tag: string, rule: string) => { const t = txtPl(E); if (t !== right && !wr.some((w) => w.text === t)) wr.push({ text: t, message, why, tag, rule, next: "Setze den Wert von a in die Koeffizienten und in die rechte Seite ein." }); };
  add({ n: s.n0, d: dAt(s, c) }, "Der Wert von a muss auch bei den Koeffizienten eingesetzt werden, nicht nur rechts.", "Der Parameter a steht in den Koeffizienten der linken Seite; nur die rechte Seite zu ändern genügt nicht.", "a nur rechts eingesetzt", "a in jedem Koeffizienten und in d einsetzen.");
  add({ n: nAt(s, c), d: s.d0 }, "Der Wert von a gehört auch in die rechte Seite der Gleichung.", "Die rechte Seite der Schar-Gleichung hängt ebenfalls von a ab.", "d nicht eingesetzt", "a auch in der rechten Seite einsetzen.");
  add({ n: addV(s.n0, mulV(s.n1, -c)), d: cl(s.d0 - s.d1 * c) }, "Prüfe das Vorzeichen beim Einsetzen von a.", "Wird ein negatives a eingesetzt, ändert sich das Vorzeichen des a-Anteils.", "Vorzeichen", "Minus mal Minus ergibt Plus.");
  add({ n: addV(s.n0, mulV(s.n1, c + 1)), d: cl(s.d0 + s.d1 * (c + 1)) }, `Hier wurde ein anderer Wert als a = ${fm(c)} eingesetzt.`, "Statt des verlangten Werts wurde ein anderer Wert für a verwendet.", "falscher Wert", "Setze genau den verlangten Wert von a ein.");
  if (wr.length < 3) return null;
  const s3 = step(`Welche Gleichung hat die Ebene für $a = ${fm(c)}$?`, [...given, mixChoice(rng, { text: right }, wr.slice(0, 3))], `Setze $a=${fm(c)}$ in die Koeffizienten und in $d$ ein. Welche Option passt zu beiden Zahlen?`, right, [W("Einsetzen", `a = ${fm(c)} in jeden Koeffizienten und in die rechte Seite.`, texPl(Ec, `E_{${tn(c)}}`))]);
  return { intro: [], steps: [s1, s2, s3], context: `pa3-${s.free}` };
}
const texLhsPart = (n: readonly number[]): string => texPl({ n: n as V3, d: 0 }, "").replace(/=0$/, "");
const lhsMinus = (n: readonly number[], d: number): string => `${texLhsPart(n)}${d === 0 ? "" : d < 0 ? `+${tn(-d)}` : `-${tn(d)}`}`;
reg("ebene-lage-parallele-schar", paL1, paL2, paL3);

// ===========================================================================
// 12. ebene-lage-lgs-deuten

type Ty = "punkt" | "gerade" | "prisma" | "parallel" | "drei";
const SYS_OPTS = ["genau eine Lösung", "unendlich viele Lösungen", "keine Lösung vorhanden"];
const DEUT: Record<Ty, string> = {
  punkt: "Die drei Ebenen schneiden sich in einem Punkt.",
  gerade: "Die drei Ebenen haben eine gemeinsame Gerade.",
  prisma: "Die Ebenen schneiden sich paarweise in drei parallelen Geraden (Prisma).",
  parallel: "Zwei Ebenen sind parallel, die dritte schneidet beide.",
  drei: "Alle drei Ebenen sind zueinander parallel.",
};
const FACT: Record<Ty, string> = {
  punkt: "Die drei Normalenvektoren liegen nicht in einer gemeinsamen Ebene: Das System hat genau eine Lösung.",
  gerade: "Das System hat unendlich viele Lösungen, und keine zwei Ebenen sind parallel: Die Ebenen haben eine gemeinsame Gerade.",
  prisma: "Keine zwei Normalenvektoren sind kollinear, aber das System hat keine Lösung: Die Ebenen bilden ein Prisma.",
  parallel: "Zwei Normalenvektoren sind kollinear, aber die d-Werte passen nicht dazu: Zwei Ebenen sind echt parallel.",
  drei: "Alle drei Normalenvektoren sind kollinear, die d-Werte passen nicht: Die drei Ebenen sind echt parallel.",
};
const tyKind = (t: Ty): "punkt" | "gerade" | "keine" => (t === "punkt" ? "punkt" : t === "gerade" ? "gerade" : "keine");
interface Sys3 { rows: Pl[]; ty: Ty; X?: V3; g?: { p: V3; u: V3 } }
function threeParallel(rng: Rng): Sys3 | null {
  const n = randV(rng, -3, 3, { maxZeros: 1 });
  if (isZeroV(n) || gcdV(n) !== 1) return null;
  const d = randInt(rng, -4, 6);
  const k2 = pick(rng, [2, -1, 3, -2]), k3 = pick(rng, [1, 2, -1, 3]);
  const rows: Pl[] = [{ n, d }, { n: mulV(n, k2), d: cl(d * k2 + pick(rng, [-3, -2, 2, 3])) }, { n: mulV(n, k3), d: cl(d * k3 + pick(rng, [-4, -2, 1, 2, 4])) }];
  if (rows.some((r) => r.n.some((x) => Math.abs(x) > 9))) return null;
  const ok = [[0, 1], [0, 2], [1, 2]].every(([a, b]) => planeVsPlane(rows[a], rows[b]).rel === "parallel");
  return ok ? { rows, ty: "drei" } : null;
}
function mkSys(rng: Rng, ty: Ty, o: { stair?: boolean } = {}): Sys3 | null {
  if (ty === "drei") return threeParallel(rng);
  if (o.stair) {
    // Stufenform: x3 steht allein, in der zweiten Zeile fehlt x1
    const X = randV(rng, -3, 4);
    const r3: V3 = [0, 0, pick(rng, [1, 2, 3, -1])];
    const r2: V3 = [0, pick(rng, [1, 2, -1, 3]), pick(rng, [-2, -1, 0, 1, 2])];
    const r1: V3 = [pick(rng, [1, 1, 2, -1]), pick(rng, [-2, -1, 1, 2, 3]), pick(rng, [-2, -1, 1, 2])];
    const rows: Pl[] = [r1, r2, r3].map((n) => plFromNormal(n, X));
    return classify3(rows) === "punkt" ? { rows, ty: "punkt", X } : null;
  }
  const th = makeThree(rng, ty === "punkt" ? "punkt" : ty === "gerade" ? "gerade" : ty === "prisma" ? "prisma" : "parallel", { nMax: 3 });
  if (th.rows.some((r) => r.n.some((x) => Math.abs(x) > 6) || Math.abs(r.d) > 24)) return null;
  return { rows: th.rows, ty, X: th.X, g: th.g };
}
/** Gauß-Lösungsweg (Zeilen so, dass die Elimination ohne Zeilentausch geht) */
function lgsWorked(sys: Sys3): ReturnType<typeof W>[] {
  const rows = sys.rows;
  const R: Row[] = rows.map((r) => ({ a: [...r.n], c: r.d }));
  const tr = elimTrace(R);
  const out: ReturnType<typeof W>[] = [];
  if (tr) {
    tr.steps.forEach((e, i) => out.push(W(`Eliminationsschritt ${i + 1}`, `Zeile ${ROWN[e.t]} verändern, sodass x${SUB[e.col]} wegfällt.`, elimMath(e, ROWN, ["x_1", "x_2", "x_3"]))));
    const last = tr.tri;
    const kind = classify(R);
    if (kind.kind === "none") out.push(W("Widerspruch", "Eine Zeile lautet 0 = Zahl ≠ 0: Das System hat keine Lösung.", "0=c\\neq 0\\ \\Rightarrow\\ \\text{keine Lösung}"));
    else if (kind.kind === "inf") out.push(W("Zeile ohne Information", "Eine Zeile lautet 0 = 0: Eine Gleichung ist überflüssig, es bleiben unendlich viele Lösungen.", "0=0\\ \\Rightarrow\\ \\text{unendlich viele Lösungen}"));
    else {
      const sol = kind.sol;
      for (let i = 2; i >= 0; i--) {
        const r = last[i];
        const rest = [0, 1, 2].filter((j) => j > i && r.a[j] !== 0);
        const num = rest.length ? `${tn(r.c)}-\\left(${rest.map((j, q) => `${q > 0 && r.a[j] > 0 ? "+" : ""}${tp(r.a[j])}\\cdot ${tp(sol[j])}`).join("")}\\right)` : tn(r.c);
        const ai = r.a[i];
        out.push(W(`x${SUB[i]} berechnen`, i === 2 ? "Die letzte Zeile enthält nur x₃." : "Die bekannten Werte in die Zeile einsetzen.", ai === 1 ? `x_${i + 1}=${num}=${tn(sol[i])}` : `x_${i + 1}=\\frac{${num}}{${tn(ai)}}=${tn(sol[i])}`));
      }
    }
  } else out.push(W("Normalenvektoren", "Vergleiche die Normalenvektoren der drei Gleichungen.", rows.map((r, i) => `\\vec{n}_{${i + 1}}=${texVec(r.n)}`).join(",\\quad ")));
  return out;
}
const sysShow = (rows: Pl[]): Content => mt(texEquSystem(rows));
function lgsGen(rng: Rng, level: 1 | 2 | 3): { sys: Sys3 } | null {
  const x = rng();
  let ty: Ty;
  if (level === 1) ty = x < 1 / 3 ? "punkt" : x < 2 / 3 ? "gerade" : "parallel";
  else if (level === 2) ty = x < 1 / 3 ? "punkt" : x < 2 / 3 ? "gerade" : x < 5 / 6 ? "prisma" : "parallel";
  else ty = x < 0.2 ? "prisma" : x < 0.4 ? "parallel" : x < 0.6 ? "drei" : x < 0.8 ? "gerade" : "punkt";
  for (let i = 0; i < 600; i++) { const r = lgsGenTy(rng, level, ty); if (r) return r; }
  return null;
}
function lgsGenTy(rng: Rng, level: 1 | 2 | 3, ty: Ty): { sys: Sys3 } | null {
  let sys: Sys3 | null;
  if (level === 1 && ty === "punkt") sys = mkSys(rng, ty, { stair: true });
  else sys = mkSys(rng, ty);
  if (!sys) return null;
  if (sys.X && !sys.rows.every((r) => onPl(r, sys!.X!))) return null;
  if (sys.g && !sys.rows.every((r) => onPl(r, sys!.g!.p) && dotV(r.n, sys!.g!.u) === 0)) return null;
  { const cl3 = classify(sys.rows.map((r) => ({ a: [...r.n], c: r.d }))); if (!(cl3.kind === "none" && tyKind(sys.ty) === "keine") && !(cl3.kind === "one" && sys.ty === "punkt") && !(cl3.kind === "inf" && sys.ty === "gerade")) return null; }
  // Reihenfolge der Zeilen so, dass die Elimination ohne Zeilentausch geht
  const perms = shuffle(rng, [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]);
  for (const p of perms) {
    const rows = p.map((i) => sys!.rows[i]);
    if (level === 1 && ty === "punkt" && sys.X && rows[0].n[0] === 0) continue;
    if (elimTrace(rows.map((r) => ({ a: [...r.n], c: r.d })))) { sys = { ...sys, rows }; return { sys }; }
  }
  return ty === "drei" ? { sys } : null;
}
function numStep(rng: Rng, sys: Sys3, deut: boolean) {
  const kind = tyKind(sys.ty);
  const right = kind === "punkt" ? SYS_OPTS[0] : kind === "gerade" ? SYS_OPTS[1] : SYS_OPTS[2];
  const msg = (o: string) => (o === SYS_OPTS[2] ? "Beim Eliminieren entsteht keine Zeile 0 = Zahl ≠ 0: Das System ist lösbar." : o === SYS_OPTS[1] ? (kind === "punkt" ? "Es bleibt keine Zeile 0 = 0: Jede Variable ist durch eine eigene Gleichung festgelegt." : "Es bleibt eine Zeile 0 = Zahl ≠ 0: Das System hat keine Lösung.") : kind === "gerade" ? "Es entsteht eine Zeile 0 = 0: Eine Variable bleibt frei, es gibt unendlich viele Lösungen." : "Es entsteht eine Zeile 0 = Zahl ≠ 0: Das System hat keine Lösung.");
  const ch = mixChoice(rng, { text: right }, SYS_OPTS.filter((o) => o !== right).map((o) => ({ text: o, message: msg(o), next: "Eliminiere schrittweise und prüfe, ob eine Zeile 0 = 0 oder 0 = Zahl ≠ 0 entsteht." })));
  const st = step("Wie viele Lösungen hat das Gleichungssystem?", [sysShow(sys.rows), ch], `Eliminiere der Reihe nach die Variablen, beginnend mit $${texPl(sys.rows[0], "")}$. Was steht in der letzten Zeile: $0=0$, $0=$ Zahl oder eine Gleichung mit nur einer Variablen?`, right, lgsWorked(sys));
  void deut;
  return { st, idx: (ch as Extract<Content, { t: "choice" }>).options.indexOf(right) };
}
function lgsL(level: 1 | 2) {
  return (rng: Rng): Draft | null => {
    const g = lgsGen(rng, level);
    if (!g) return null;
    const { sys } = g;
    const kind = tyKind(sys.ty);
    const n = numStep(rng, sys, level === 2);
    const steps = [n.st];
    const worked = lgsWorked(sys);
    if (kind === "punkt") {
      const X = sys.X ?? subV([0, 0, 0], [0, 0, 0]);
      const sol = classify(sys.rows.map((r) => ({ a: [...r.n], c: r.d })));
      const XX = sol.kind === "one" ? (sol.sol as V3) : X;
      const s2 = step("Gib die Lösung des Systems an.", [sysShow(sys.rows), ptInput(XX, { name: "L", width: 3, wrongs: [{ v: [XX[2], XX[1], XX[0]], message: "Die Reihenfolge stimmt nicht: Der Punkt wird als (x₁ | x₂ | x₃) geschrieben." }] })], `Starte bei der letzten Zeile $${texPl(sys.rows[sys.rows.length - 1], "")}$. Welche Variable bestimmst du daraus zuerst?`, `L(${XX.map(fm).join(" | ")})`, worked);
      s2.hintRetry = "Löse die letzte Zeile nach $x_3$ auf und setze den Wert in die mittlere Zeile ein. Was ergibt sich daraus für $x_2$?";
      s2.showIf = { step: 0, equals: [n.idx] };
      steps.push(s2);
    } else if (kind === "keine") {
      const dummy = step("Gib die Lösung des Systems an.", [sysShow(sys.rows), ptInput([0, 0, 0], { name: "L", width: 3 })], "Von der letzten Zeile aus nach oben einsetzen.", "L(0 | 0 | 0)", worked);
      const chn = n.st.content.find((c) => c.t === "choice") as Extract<Content, { t: "choice" }>;
      dummy.showIf = { step: 0, equals: [chn.options.indexOf(SYS_OPTS[0])] };
      steps.push(dummy);
    } else if (kind === "gerade" && sys.g) {
      const s2 = step("Gib eine Gleichung der gemeinsamen Geraden an.", [sysShow(sys.rows), glInput("g", sys.g.p, sys.g.u, { line: { of: { p: sys.g.p, u: sys.g.u } } })], "Setze eine Variable gleich t; für t = 0 erhältst du den Stützpunkt. Wie drückst du die anderen durch t aus?", `$g\\colon\\ \\vec{x}=${texVec(sys.g.p)}+t\\cdot ${texVec(sys.g.u)}$`, worked);
      s2.showIf = { step: 0, equals: [n.idx] };
      steps.push(s2);
    }
    if (level === 2) {
      const right = DEUT[sys.ty === "punkt" ? "punkt" : sys.ty === "gerade" ? "gerade" : "prisma"];
      void right;
      const opts: Ty[] = ["punkt", "gerade", "prisma"];
      const t = sys.ty === "parallel" ? "prisma" : sys.ty;
      const kindText = (x: Ty) => (x === "prisma" ? "Die drei Ebenen haben keinen gemeinsamen Punkt." : DEUT[x]);
      const rt = kindText(t as Ty);
      const s3 = step("Wie liegen die drei Ebenen zueinander?", [sysShow(sys.rows), mixChoice(rng, { text: rt }, opts.filter((o) => o !== t).map((o) => ({ text: kindText(o), message: o === "punkt" ? "Das System hat nicht genau eine Lösung: Die Ebenen schneiden sich nicht in einem einzigen Punkt." : o === "gerade" ? "Das System hat nicht unendlich viele Lösungen: Es gibt keine gemeinsame Gerade." : "Das System hat Lösungen: Die Ebenen haben gemeinsame Punkte.", next: "Übersetze die Anzahl der Lösungen in die Lage der Ebenen." })))], "0, 1 oder unendlich viele Lösungen: Was bedeutet das jeweils für die gemeinsamen Punkte der drei Ebenen?", rt, [W("Deutung", FACT[sys.ty] ?? "", "\\checkmark")]);
      steps.push(s3);
    }
    return { intro: [], steps, context: `lgs${level}-${sys.ty}` };
  };
}
function lgsL3(rng: Rng): Draft | null {
  const g = lgsGen(rng, 3);
  if (!g) return null;
  const { sys } = g;
  const kind = tyKind(sys.ty);
  const n = numStep(rng, sys, true);
  const OPT_ALL: Ty[] = ["punkt", "gerade", "prisma", "parallel", "drei"];
  const rt = DEUT[sys.ty];
  const wrongTys = take(rng, OPT_ALL.filter((t) => t !== sys.ty), 3);
  const s2 = step("Welche Anordnung der drei Ebenen passt zum Gleichungssystem?", [sysShow(sys.rows), mixChoice(rng, { text: rt }, wrongTys.map((t) => ({ text: DEUT[t], message: FACT[sys.ty], next: "Prüfe, ob zwei Normalenvektoren kollinear sind, und werte das Eliminationsverfahren aus." })))], "Prüfe, ob zwei Normalenvektoren kollinear sind. Wenn nicht, entscheidet die Elimination: Widerspruch heißt Prisma, 0 = 0 heißt gemeinsame Gerade.", rt, [...lgsWorked(sys), W("Deutung", FACT[sys.ty], "\\checkmark")]);
  void kind;
  return { intro: [], steps: [n.st, s2], context: `lgs3-${sys.ty}` };
}
reg("ebene-lage-lgs-deuten", lgsL(1), lgsL(2), lgsL3);

// ===========================================================================
// 13. ebene-lage-dachflaechen

interface Roof { B: number; L: number; zt: number; zf: number; yf: number; h: number; E1: Pl; E2: Pl }
function roofOf(rng: Rng, sym: boolean): Roof | null {
  const B = pick(rng, [6, 8, 10, 12]);
  const L = pick(rng, [6, 8, 10, 12]);
  const zt = pick(rng, [2, 3, 4, 5]);
  const h = pick(rng, [2, 3, 4]);
  if (zt + h > 8) return null;
  const zf = zt + h;
  const yf = sym ? B / 2 : randInt(rng, 2, B - 2);
  const red = (n: V3, d: number): Pl => { const g = gcdV([...n, d]) || 1; return { n: mulV(n, 1 / g), d: cl(d / g) }; };
  const E1 = red([0, -h, yf], yf * zt);
  const E2 = red([0, h, B - yf], h * B + (B - yf) * zt);
  return { B, L, zt, zf, yf, h, E1, E2 };
}
const unitRhs = (E: Pl): string => `${texPl(E, "").replace(/=(.*)$/, "=$1")}\\,\\text{m}`;
const eqU = (E: Pl, name: string): string => texPl(E, name);
function solve23(E1: Pl, E2: Pl): { x2: number; x3: number; det: number; r: [number, number] } {
  const [p1, q1] = [E1.n[1], E1.n[2]], [p2, q2] = [E2.n[1], E2.n[2]];
  const det = p2 * q1 - p1 * q2;
  const x3 = (p2 * E1.d - p1 * E2.d) / det;
  const x2 = (E1.d - q1 * x3) / p1;
  return { x2, x3, det, r: [p2 * E1.d - p1 * E2.d, 0] };
}
/** a·I − b·II als TeX (Faktor 1 entfällt) */
function combTex(a: number, b: number): string {
  const first = a === 1 ? "E_1" : a === -1 ? "-E_1" : `${tn(a)}\\cdot E_1`;
  const k = -b;
  const second = k === 1 ? "+E_2" : k === -1 ? "-E_2" : `${k < 0 ? "-" : "+"}${tn(Math.abs(k))}\\cdot E_2`;
  return `${first}${second}`;
}
/** c·x_i-Term (1 entfällt, −1 als Minus) */
const cx = (c: number, v: string): string => (c === 1 ? v : c === -1 ? `-${v}` : `${tn(c)}${v}`);
/** + k·Wert m (k = 1 und −1 ohne Faktor) */
const kv = (k: number, v: number): string => (k === 0 ? "" : k === 1 ? `+${tn(v)}\\,\\text{m}` : k === -1 ? `-${tn(v)}\\,\\text{m}` : `${k < 0 ? "-" : "+"}${tn(Math.abs(k))}\\cdot ${tn(v)}\\,\\text{m}`);
function ridgeWorked(E1: Pl, E2: Pl, x2: number, x3: number) {
  const [p1, q1] = [E1.n[1], E1.n[2]], [p2] = [E2.n[1]];
  const det = p2 * q1 - p1 * E2.n[2];
  const rhs = p2 * E1.d - p1 * E2.d;
  return [
    W("x₂ eliminieren", "Die Gleichungen so kombinieren, dass x₂ wegfällt.", `\\begin{aligned}&${combTex(p2, p1)}\\colon\\\\${cx(det, "x_3")}&=${tn(rhs)}\\,\\text{m}\\\\x_3&=${tn(x3)}\\,\\text{m}\\end{aligned}`),
    W("x₂ berechnen", "x₃ in E₁ einsetzen und nach x₂ auflösen.", `\\begin{aligned}${cx(p1, "x_2")}${kv(q1, x3)}&=${tn(E1.d)}\\,\\text{m}\\\\x_2&=${tn(x2)}\\,\\text{m}\\end{aligned}`),
  ];
}
/**
 * Skizze (nicht maßstäblich) für die Aufgabe: Haus mit Satteldach bzw. Walmdach, Ecke im Ursprung, Achsenrichtungen als Pfeile
 * ohne Einteilung – die gesuchten Koordinaten des Firsts sind nicht ablesbar. Dachflächen mit Namen, First markiert.
 */
/** Hinweis unter der Skizze (zählt nicht zum Fingerabdruck) */
const NOT_TO_SCALE: Content = keyless(text("Skizze nicht maßstäblich."));
const NOT_TO_SCALE_F: Content = keyless(text("Skizze nicht maßstäblich; F ist das Firstende."));
function roofSketch(kind: "sattel" | "walm", sym: boolean, yfFrac?: number): Content {
  // Lage des Firsts wie in der Aufgabe (Anteil der Breite), nur grob: nicht maßstäblich
  const L = 10, B = 6, zt = 3, h = 2.4, yf = sym ? B / 2 : B * Math.min(0.72, Math.max(0.28, yfFrac ?? 0.37)), e = 2.6;
  const x0 = kind === "walm" ? e : 0, x1 = kind === "walm" ? L - e : L;
  const F1: V3 = [x0, yf, zt + h], F2: V3 = [x1, yf, zt + h];
  const roofVerts: V3[] = [[0, 0, zt], [L, 0, zt], [L, B, zt], [0, B, zt], F1, F2];
  const faces = kind === "walm" ? [[0, 1, 2, 3], [0, 1, 5, 4], [3, 2, 5, 4], [0, 4, 3], [1, 2, 5]] : [[0, 1, 2, 3], [0, 1, 5, 4], [3, 2, 5, 4], [0, 4, 3], [1, 2, 5]];
  const planes = [
    { points: [roofVerts[0], roofVerts[1], F2, F1], label: "E₁", color: "accent" as const },
    { points: [roofVerts[3], roofVerts[2], F2, F1], label: "E₂", color: "coral" as const },
    ...(kind === "walm" ? [{ points: [roofVerts[0], F1, roofVerts[3]], label: "E₃", color: "g3" as const }] : []),
    // Wand x₂ = 0 (der Abstand des Firsts wird von dieser Wand aus gemessen)
    ...(kind === "sattel" ? [{ points: [[0, 0, 0], [L, 0, 0], [L, 0, zt], [0, 0, zt]] as V3[], label: "Wand", color: "muted" as const }] : []),
  ];
  return keyless({
    t: "solid3d", rotatable: true, spread: false, view: { az: 70, el: 38 },
    alt: kind === "walm" ? "Skizze: Haus mit Walmdach, Dachflächen E₁, E₂ und Walmfläche E₃, Firstende F" : "Skizze: Haus mit Satteldach, Dachflächen E₁ und E₂, First",
    parts: [
      { shape: "polyhedron", hiddenEdges: false, color: "muted", verts: [[0, 0, 0], [L, 0, 0], [L, B, 0], [0, B, 0], [0, 0, zt], [L, 0, zt], [L, B, zt], [0, B, zt]], faces: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] },
      { shape: "polyhedron", hiddenEdges: false, color: "muted", verts: roofVerts, faces },
    ],
    planes,
    // Achsenrichtungen ohne Einteilung: Strecke bis kurz vor die Spitze, dann ein kurzer Pfeil mit Namen (Name steht an der Spitze)
    vectors: ([[L + 2.5, 0, 0], [0, B + 2.5, 0], [0, 0, zt + h + 2]] as V3[]).map((v, k) => ({ at: v.map((x) => x * 0.8) as V3, v: v.map((x) => x * 0.2) as V3, label: `x${SUB[k]}`, color: "ink" as const })),
    segments: [
      ...([[L + 2.5, 0, 0], [0, B + 2.5, 0], [0, 0, zt + h + 2]] as V3[]).map((v) => ({ from: [0, 0, 0] as V3, to: v.map((x) => x * 0.8) as V3, color: "ink" as const })),
      // Runde 5: „First“ über dem First (nach oben), nicht auf der gestrichelten x₂-Achse dahinter
      { from: F1, to: F2, color: "gold" as const, ...(kind === "walm" ? {} : { label: "First", labelDir: [0, 0, 1] as V3 }) },
    ],
    ...(kind === "walm" ? { points: [{ at: F1, label: "F" }] } : {}),
  });
}
function dachL1(rng: Rng): Draft | null {
  const sym = rng() < 0.6;
  const r = roofOf(rng, sym);
  if (!r) return null;
  const { E1, E2 } = r;
  const sl = solve23(E1, E2);
  if (!Number.isInteger(sl.x2) || !Number.isInteger(sl.x3) || sl.x2 !== r.yf || sl.x3 !== r.zf) return null;
  if (![E1, E2].every((E) => onPl(E, [0, r.yf, r.zf]) && onPl(E, [5, r.yf, r.zf]))) return null;
  const ctx = pick(rng, ["Schuppens", "Carports", "Gartenhauses"]);
  const given = [text(`Die beiden Dachflächen eines ${ctx === "Schuppens" ? "Schuppens" : ctx === "Carports" ? "Carports" : "Gartenhauses"} liegen in den Ebenen $E_1$ und $E_2$ (alle Koordinaten in m). Der First ist die Schnittgerade der Dachflächen.`), roofSketch("sattel", sym, r.yf / r.B), NOT_TO_SCALE, mt(`\\begin{aligned}&${eqU(E1, "E_1")}\\\\&${eqU(E2, "E_2")}\\end{aligned}`)];
  const wk = ridgeWorked(E1, E2, r.yf, r.zf);
  const s1 = step("Wie hoch liegt der First (x₃-Koordinate in m)?", [...given, mx().t("x_3=").gap(nf(r.zf, [[r.yf, "Das ist die x₂-Koordinate des Firsts; gefragt ist die Höhe x₃.", "Der First ist die Schnittgerade; seine Koordinaten erfüllen beide Ebenen.", "falsche Koordinate", "x₂ und x₃ aus dem System der beiden Ebenen bestimmen.", "Nach x₃ auflösen."]], { width: 3, unit: "m" })).done("left")], "Entscheidend sind die Punkte auf beiden Dachflächen: Löse das System aus E₁ und E₂ (x₂ eliminieren).", `x₃ = ${fm(r.zf)} m`, wk.slice(0, 1));
  s1.hintRetry = `Bilde $${combTex(E2.n[1], E1.n[1])}$. Darin fällt x₂ weg, du erhältst eine Gleichung nur für x₃.`;
  // das Bild steht nur in Schritt 1 (dieselbe Skizze dreimal untereinander nimmt am Handy zu viel Platz)
  const givenText = given.filter((c) => c.t !== "solid3d" && c !== NOT_TO_SCALE);
  const s2 = step("In welchem Abstand von der Wand (x₂-Koordinate in m) verläuft der First?", [...givenText, mx().t("x_2=").gap(nf(r.yf, [[r.zf, "Das ist die Höhe x₃ des Firsts; gefragt ist die x₂-Koordinate.", "Der Firstpunkt liegt auf beiden Dachflächen; x₃ ist schon bekannt.", "falsche Koordinate", "x₃ in E₁ einsetzen und nach x₂ auflösen.", "Nach x₂ auflösen."]], { width: 3, unit: "m" })).done("left")], "Setze x₃ aus dem ersten Schritt in eine der beiden Gleichungen ein und löse nach x₂ auf.", `x₂ = ${fm(r.yf)} m`, wk);
  s2.hintRetry = `Setze $x_3=${fm(r.zf)}$ m in E₁ ein: $${cx(E1.n[1], "x_2")}${kv(E1.n[2], r.zf)}=${tn(E1.d)}$ m.`;
  const p: V3 = [0, r.yf, r.zf];
  const s3 = step("Gib eine Gleichung der Firstgeraden g an.", [...givenText, glInput("g", p, [1, 0, 0], { line: { of: { p, u: [1, 0, 0] } }, unit: "m" })], "In beiden Normalenvektoren steht vorn 0. Welche Richtung hat der First, und welchen Punkt kennst du schon?", `$g\\colon\\ \\vec{x}=${texVec(p, { unit: "m" })}+t\\cdot ${texVec([1, 0, 0], { unit: "m" })}$`, [...wk, W("Firstgerade", "Die Koordinate x₁ kommt in E₁ und E₂ nicht vor: Der First verläuft parallel zur x₁-Achse.", `g\\colon\\ \\vec{x}=${texVec(p, { unit: "m" })}+t\\cdot ${texVec([1, 0, 0], { unit: "m" })}`)]);
  return { intro: [], steps: [s1, s2, s3], context: `dach1-${sym}-${ctx}` };
}
function roofFig(r: Roof, hide?: boolean): Coord3Content | null {
  void hide;
  const A: V3 = [0, 0, r.zt], Bp: V3 = [r.L, 0, r.zt], A2: V3 = [0, r.B, r.zt], B2: V3 = [r.L, r.B, r.zt], F1: V3 = [0, r.yf, r.zf], F2: V3 = [r.L, r.yf, r.zf];
  const fig = space({
    points: [{ at: A, label: "A" }, { at: Bp, label: "B" }, { at: A2, label: "A′" }, { at: B2, label: "B′" }, { at: F1, label: "F₁" }, { at: F2, label: "F₂" }],
    segments: [...box3([0, 0, 0], [r.L, r.B, r.zt]), { from: F1, to: F2, color: "coral" as const }, { from: A, to: F1 }, { from: Bp, to: F2 }, { from: A2, to: F1 }, { from: B2, to: F2 }],
    planes: [{ points: [A, Bp, F2, F1], color: "accent" as const }, { points: [A2, B2, F2, F1], color: "accent" as const }],
  });
  return cleanTidy(fig);
}
function dachL2(rng: Rng): Draft | null {
  const r = roofOf(rng, rng() < 0.05);
  if (!r) return null;
  const fig = roofFig(r);
  if (!fig) return null;
  const { E1, E2 } = r;
  const A: V3 = [0, 0, r.zt], Bp: V3 = [r.L, 0, r.zt], A2: V3 = [0, r.B, r.zt], B2: V3 = [r.L, r.B, r.zt], F1: V3 = [0, r.yf, r.zf];
  const given = [text(`Ein Gartenhaus ist ${r.L} m lang ($x_1$) und ${r.B} m breit ($x_2$). Die Traufhöhe beträgt ${r.zt} m, der First liegt in ${r.zf} m Höhe (alle Koordinaten in m). Die Dachfläche 1 geht durch $A$, $B$ und $F_1$, die Dachfläche 2 durch $A'$, $B'$ und $F_1$.`), space(fig),
    mt(`\\begin{aligned}&${texPt("A", A)},\\ ${texPt("B", Bp)}\\\\&${texPt("A'", A2)},\\ ${texPt("B'", B2)}\\\\&${texPt("F_1", F1)}\\end{aligned}`)];
  const kgWorked = (E: Pl, P: V3, Q: V3, R: V3, nm: string) => {
    const u = subV(Q, P), w = subV(R, P);
    const c = crossV(u, w);
    return [
      W(`Verbindungsvektoren zu ${nm.replace("_", "")}`, "Spitze minus Fuß.", `\\begin{aligned}\\vec{u}&=${texVec(u, { unit: "m" })}\\\\\\vec{w}&=${texVec(w, { unit: "m" })}\\end{aligned}`),
      W(`Normalenvektor und d zu ${nm.replace("_", "")}`, "Der Normalenvektor ist einheitenlos; d hat die Einheit m. Die Gleichung wird gekürzt.", `\\begin{aligned}\\vec{n}&=\\vec{u}\\times\\vec{w}=${texVec(c)}\\\\d&=\\vec{n}\\cdot\\vec{P}=${texDotBr(c, P)}\\\\&=${tn(dotV(c, P))}\\,\\text{m}\\\\&\\Rightarrow\\ ${texPl(E, nm)}\\,\\text{m}\\end{aligned}`),
    ];
  };
  const s12 = step("Gib die Koordinatengleichungen der Dachflächen 1 und 2 an (Ebenen E₁ und E₂).", [...given, kgInput2(E1, { is: "sameAs", n: [...E1.n], d: E1.d }, { name: "E_1" }), kgInput2(E2, { is: "sameAs", n: [...E2.n], d: E2.d }, { name: "E_2" })], `Dachfläche 1 enthält $${texPt("A", A)}$, $${texPt("B", Bp)}$ und $${texPt("F_1", F1)}$. Welche zwei Verbindungsvektoren spannen sie auf?`, `${txtPl(E1)}; ${txtPl(E2)}`, [...kgWorked(E1, A, Bp, F1, "E_1"), ...kgWorked(E2, A2, B2, F1, "E_2")]);
  s12.hintRetry = `Ziehe zuerst $B-A$ komponentenweise: $(${Bp[0]}-${A[0]} | ${Bp[1]}-${A[1]} | ${Bp[2]}-${A[2]})$. Das ist der erste Spannvektor von E₁.`;
  const p: V3 = [0, r.yf, r.zf];
  const s3 = step("Gib eine Gleichung der Firstgeraden g an.", [...given, glInput("g", p, [1, 0, 0], { line: { of: { p, u: [1, 0, 0] } }, unit: "m" })], "Der First geht durch F₁ und verläuft entlang der Längsrichtung des Hauses.", `$g\\colon\\ \\vec{x}=${texVec(p, { unit: "m" })}+t\\cdot ${texVec([1, 0, 0], { unit: "m" })}$`, [W("Firstgerade", "F₁ liegt auf dem First, die Längsrichtung ist die x₁-Richtung.", `g\\colon\\ \\vec{x}=${texVec(p, { unit: "m" })}+t\\cdot ${texVec([1, 0, 0], { unit: "m" })}`)]);
  return { intro: [], steps: [s12, s3], context: "dach2" };
}
function dachL3(rng: Rng): Draft | null {
  const r = roofOf(rng, rng() < 0.5);
  if (!r) return null;
  const e = pick(rng, [2, 3, 4]);
  const red = (n: V3, d: number): Pl => { const g = gcdV([...n, d]) || 1; return { n: mulV(n, 1 / g), d: cl(d / g) }; };
  const E3 = red([-r.h, 0, e], e * r.zt);
  const rows: Pl[] = [r.E1, r.E2, E3];
  const wkR = ridgeWorked(r.E1, r.E2, r.yf, r.zf);
  const wk1 = W("x₁ berechnen", "x₃ in E₃ einsetzen und nach x₁ auflösen.", `\\begin{aligned}${cx(E3.n[0], "x_1")}${kv(E3.n[2], r.zf)}&=${tn(E3.d)}\\,\\text{m}\\\\x_1&=${tn(e)}\\,\\text{m}\\end{aligned}`);
  const x1 = e, x2 = r.yf, x3 = r.zf;
  if (E3.n[0] * x1 + E3.n[2] * x3 !== E3.d) return null;
  const allW = [...wkR, wk1];
  const given = [text("Ein Walmdach hat zwei lange Dachflächen $E_1$, $E_2$ und eine kurze Walmfläche $E_3$ (alle Koordinaten in m). Das Ende des Firsts liegt in allen drei Ebenen."), roofSketch("walm", r.yf * 2 === r.B), NOT_TO_SCALE_F, mt(`\\begin{aligned}&${eqU(rows[0], "E_1")}\\\\&${eqU(rows[1], "E_2")}\\\\&${eqU(rows[2], "E_3")}\\end{aligned}`)];
  const ask = (i: 2 | 1 | 0, label: string, val: number, cut: number) => {
    const st = step(`Bestimme ${label} des Firstendes (in m).`, [...given, mx().t(`x_${i + 1}=`).gap(nf(val, [[-val, "Prüfe die Vorzeichen beim Eliminieren und Einsetzen.", "Bringe die bekannten Terme auf die andere Seite und teile durch den Faktor.", "Vorzeichen", "Beim Eliminieren und Einsetzen mit Vorzeichen rechnen.", "Schritt für Schritt mit Vorzeichen."]], { width: 3, unit: "m" })).done("left")], i === 2 ? "Die beiden langen Dachflächen enthalten x₁ nicht: Löse zuerst das System aus E₁ und E₂ nach x₃." : i === 1 ? "Setze die bekannte Koordinate in E₁ ein und löse nach x₂ auf." : "Setze x₃ in E₃ ein und löse nach x₁ auf.", `x${SUB[i]} = ${fm(val)} m`, allW.slice(0, cut));
    if (i === 2) st.hintRetry = `Bilde $${combTex(r.E2.n[1], r.E1.n[1])}$. Darin fällt x₂ weg, du erhältst eine Gleichung nur für x₃.`;
    else if (i === 1) st.hintRetry = `Setze $x_3=${fm(r.zf)}$ m in E₁ ein: $${cx(r.E1.n[1], "x_2")}${kv(r.E1.n[2], r.zf)}=${tn(r.E1.d)}$ m.`;
    else st.hintRetry = `Setze $x_3=${fm(r.zf)}$ m in E₃ ein: $${cx(E3.n[0], "x_1")}${kv(E3.n[2], r.zf)}=${tn(E3.d)}$ m.`;
    return st;
  };
  return { intro: [], steps: [ask(2, "die Höhe x₃", x3, 1), ask(1, "die Koordinate x₂", x2, 2), ask(0, "die Koordinate x₁", x1, 3)], context: "dach3" };
}
reg("ebene-lage-dachflaechen", dachL1, dachL2, dachL3);

void shuffle; void coin; void primitivePl; void anyPoint; void N; void pm; void txtPl; void gcdI; void unitRhs; void texScar; void classify3;
