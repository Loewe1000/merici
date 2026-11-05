// Jahrgang 12/13 · Kapitel 6.2 (Datei k12-k6b): ebene-umf-par-zu-nk, ebene-umf-drei-punkte, ebene-umf-ohne-vprod, ebene-umf-koord-zu-par.
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.2.

import type { BlockDef, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  W, regIn, planeGiven, plInput, texVec, texPl, texPt, texCol, texDot, texDotBr, mt, mx, text, vecInput, ptLines, kgInput, tn, tp, cl, pick, coin, randInt, randV, step, ptInput,
  addV, subV, mulV, dotV, crossV, isZeroV, gcdV, plFromNormal, paramOf, retry, txtPl, texAB, fracParts, type V3, type Wrong, type Pl, onPl,
} from "./util-k12-k6";
import { nf, ynFixed, vT, diffWrongs, crossWrongs, crossLine, dLine, texLhsV, probePoint, pT, E_AX, AX } from "./util-k12-k6b";

export const umf1Blocks: BlockDef[] = [];
const reg = regIn(umf1Blocks);

const gcd2 = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd2(b, a % b));
const lcm2 = (a: number, b: number): number => Math.abs(a * b) / gcd2(a, b);
const kgSame = (E: Pl) => ({ is: "sameAs" as const, n: [...E.n], d: E.d });
const parGiven = (p: V3 | null, u: V3, w: V3) => (p ? planeGiven("E", p, u, w) : mt(`\\begin{aligned}E\\colon\\ \\vec{x}&=r\\cdot ${texVec(u)}\\\\&\\quad+s\\cdot ${texVec(w)}\\end{aligned}`));

// ===========================================================================
// 1. ebene-umf-par-zu-nk

/** gemeinsame Teiler als Fehlerwerte für „größter gemeinsamer Teiler“ */
const _gcdWrongs = (g: number): [number, string, string?][] => {
  const out: [number, string, string?][] = [];
  for (let k = 1; k < g; k++) out.push([k, "Das ist ein gemeinsamer Teiler, aber nicht der größte: Alle drei Komponenten lassen sich noch weiter teilen.", "Prüfe, durch welche größere Zahl alle drei Komponenten teilbar sind."]);
  out.push([g * 2, "Durch diese Zahl ist nicht jede Komponente teilbar.", "Der gemeinsame Teiler muss in jede der drei Komponenten passen."]);
  return out;
};
/** Schritt „n kürzen“: teilerfremder Normalenvektor mit positiver erster Zahl */
function reduceStep(n: V3, g: number) {
  const f = n.find((x) => x !== 0)! < 0 ? -1 : 1;
  const nr = mulV(n, f / g);
  const wr: Wrong[] = [{ v: n, message: "Noch nicht gekürzt: Teile alle drei Komponenten durch den gemeinsamen Teiler." }, { v: mulV(nr, -1), message: "Das ist ein Vielfaches, aber die erste Zahl (ungleich 0) soll positiv sein." }];
  for (const k of [2, 3]) if (g % k === 0 && g / k > 1) wr.push({ v: mulV(n, f / (g / k)), message: "Noch nicht vollständig gekürzt: Es gibt einen größeren gemeinsamen Teiler." });
  return step("Kürze n auf teilerfremde ganze Zahlen. Die erste Zahl (ungleich 0) soll positiv sein.", [mt(`\\vec{n}=${texVec(n)}`), vecInput(nr, { lead: "\\vec{n}'=", wrongs: wr })],
    "Teile alle drei Komponenten durch denselben gemeinsamen Teiler, bis kein gemeinsamer Teiler mehr bleibt.", `n′ = ${vT(nr)}`, [
      W("Gemeinsamer Teiler", `Jede Komponente ist durch ${g} teilbar, und es gibt keinen größeren gemeinsamen Teiler.`, `${texVec(n)}=${tp(f * g)}\\cdot ${texVec(nr)}`),
    ]);
}
function pnGen(rng: Rng, level: 1 | 2 | 3): Draft | null {
  let u: V3, w: V3, p: V3 | null;
  if (level === 1) {
    u = randV(rng, -3, 3, { minZeros: 1, maxZeros: 1 }); w = randV(rng, -3, 3, { minZeros: 1, maxZeros: 1 }); p = randV(rng, -3, 4, { maxZeros: 1 });
  } else if (level === 2) {
    u = randV(rng, -3, 3, { maxZeros: 1 }); w = randV(rng, -3, 3, { maxZeros: 1 }); p = rng() < 0.4 ? null : randV(rng, -3, 4, { maxZeros: 1 });
  } else {
    const k = pick(rng, [2, 3]);
    u = mulV(randV(rng, -2, 2, { maxZeros: 1 }), k); w = randV(rng, -3, 3, { maxZeros: 1 }); p = randV(rng, -3, 4, { maxZeros: 1 });
  }
  if (isZeroV(u) || isZeroV(w)) return null;
  const n = crossV(u, w);
  if (isZeroV(n) || n.some((x) => Math.abs(x) > (level === 1 ? 9 : 14))) return null;
  const pp: V3 = p ?? [0, 0, 0];
  const E: Pl = { n, d: dotV(n, pp) };
  if (level === 1 && (E.d === 0 || Math.abs(E.d) > 40)) return null;
  if (Math.abs(E.d) > 60) return null;
  const given = parGiven(p, u, w);
  const s1 = step("Berechne den Normalenvektor n als Vektorprodukt von u und w (in dieser Reihenfolge).", [given, vecInput(n, { lead: "\\vec{n}=", wrongs: crossWrongs(n, u, w) })],
    "Setze die Spannvektoren in die Kreuzregel ein: Jede Komponente ist ein Produkt minus ein Produkt.", `n = ${vT(n)}`, [
      W("Spannvektoren", "Die Richtungsvektoren der Ebene sind die Faktoren des Vektorprodukts.", `\\vec{u}=${texVec(u)},\\quad\\vec{w}=${texVec(w)}`),
      crossLine(u, w, n),
    ]);
  const dHint = p ? "d erhältst du aus dem Skalarprodukt von n und dem Stützvektor." : "Ohne Stützvektor geht die Ebene durch den Ursprung O.";
  const dWorked = p ? dLine(n, p) : W("Stützvektor", "Ohne Stützvektor geht die Ebene durch den Ursprung; dort ist n · p = 0.", "\\vec{p}=\\vec{o}\\ \\Rightarrow\\ d=\\vec{n}\\cdot\\vec{o}=0");
  if (level < 3) {
    const s2 = step("Gib die Koordinatengleichung von E an.", [given, kgInput(E, kgSame(E))], dHint, txtPl(E), [dWorked, W("Koordinatengleichung", "Die Zahlen von n stehen vor x₁, x₂, x₃, rechts steht d.", texPl(E))]);
    return { intro: [], steps: [s1, s2], context: `pn${level}-${p ? "p" : "o"}` };
  }
  const g = gcdV(n);
  if (g < 2 || g > 8) return null;
  const f = n.find((x) => x !== 0)! < 0 ? -1 : 1;
  const nr = mulV(n, f / g);
  const Er: Pl = { n: nr, d: cl((E.d * f) / g) };
  const s2 = reduceStep(n, g);
  const s3 = step("Gib die Koordinatengleichung von E an.", [given, kgInput(E, kgSame(E))], "Die Ebene bleibt dieselbe, wenn du n und d mit demselben Faktor teilst oder multiplizierst.", txtPl(E), [
    dWorked,
    W("Koordinatengleichung", "Zuerst mit dem ungekürzten n.", texPl(E)),
    W("Kürzen", `Alle Zahlen einschließlich d durch ${g} teilen: dieselbe Ebene.`, `\\begin{aligned}&${texPl(E, "")}\\\\&\\Rightarrow\\ ${texPl(Er)}\\end{aligned}`),
  ]);
  return { intro: [], steps: [s1, s2, s3], context: "pn3" };
}
reg("ebene-umf-par-zu-nk", (r) => pnGen(r, 1), (r) => pnGen(r, 2), (r) => pnGen(r, 3));

// ===========================================================================
// 2. ebene-umf-drei-punkte

function dpProbe(rng: Rng, E: Pl, A: V3, AB: V3, AC: V3) {
  const inE = coin(rng);
  const D = retry(() => probePoint(rng, E, inE, A, AB, AC));
  const val = dotV(E.n, D);
  const s = step("Liegt der Punkt D in der Ebene E?", [mt(texPt("D", D)), ynFixed(inE, inE ? "Setze die Koordinaten von D in deine Koordinatengleichung ein: Die Gleichung geht auf." : "Setze die Koordinaten von D in deine Koordinatengleichung ein: Die Gleichung geht nicht auf.", "Rechne die linke Seite für D aus und vergleiche mit d.")],
    "Setze die Koordinaten von D in die linke Seite der Koordinatengleichung ein und vergleiche mit d.", inE ? "ja" : "nein", [
      W("Punktprobe", "Koordinaten von D in die linke Seite einsetzen.", `\\begin{aligned}&${texLhsV(E.n, ["x_1", "x_2", "x_3"])}\\\\&=${texDot(E.n, D)}\\\\&=${tn(val)}\\end{aligned}`),
      W("Vergleich", inE ? "Das Ergebnis ist gleich d: D liegt in E." : "Das Ergebnis ist ungleich d: D liegt nicht in E.", `${tn(val)}${inE ? "=" : "\\neq"}${tn(E.d)}\\ \\Rightarrow\\ D${inE ? "\\in" : "\\notin"} E`),
    ]);
  return { s, inE };
}
function dpGen(rng: Rng, level: 1 | 2 | 3): Draft | null {
  let A: V3, B: V3, C: V3, axes = false, origin = false;
  if (level === 1) {
    const q = (): V3 => randV(rng, 0, 3, { minZeros: 1, maxZeros: 2 });
    A = q(); B = q(); C = q();
  } else if (level === 2) {
    A = randV(rng, -3, 4, { maxZeros: 1 }); B = randV(rng, -3, 4, { maxZeros: 1 }); C = randV(rng, -3, 4, { maxZeros: 1 });
  } else if (rng() < 0.7) {
    const [i, j, k] = pick(rng, [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [2, 1, 0]] as [number, number, number][]);
    const v = (): number => pick(rng, [-6, -4, -3, -2, 2, 3, 4, 6]);
    A = mulV(E_AX[i], v()); B = mulV(E_AX[j], v()); C = mulV(E_AX[k], v()); axes = true;
  } else {
    const k = pick(rng, [2, 3]);
    A = [0, 0, 0]; B = mulV(randV(rng, -2, 2, { maxZeros: 1 }), k); C = randV(rng, -3, 3, { maxZeros: 1 }); origin = true;
    if (coin(rng)) { const t = B; B = C; C = t; }
  }
  const AB = subV(B, A), AC = subV(C, A);
  if (isZeroV(AB) || isZeroV(AC) || A.join() === B.join() || A.join() === C.join() || B.join() === C.join()) return null;
  const n = crossV(AB, AC);
  if (isZeroV(n) || n.some((x) => Math.abs(x) > (level === 3 ? 24 : 14))) return null;
  const E: Pl = { n, d: dotV(n, A) };
  const g = gcdV(n);
  if (level === 3 && (g < 2 || g > 12)) return null;
  const given = ptLines([["A", A], ["B", B], ["C", C]]);
  const vLine = (P: V3, Q: V3, na: string, nb: string) => W(`${na}${nb}`, "Spitze minus Fuß, zeilenweise (negative Zahlen in Klammern).", `${texAB(na, nb)}=${texVec(Q)}-${texVec(P)}=${texCol([0, 1, 2].map((i) => `${tn(Q[i])}-${tp(P[i])}`))}=${texVec(subV(Q, P))}`);
  const s12 = step("Berechne die Verbindungsvektoren von A nach B und von A nach C.", [...given, mx().t(`${texAB("A", "B")}=`).col(AB, { wrongs: diffWrongs(A, B, "A", "B") }).t(`\\qquad ${texAB("A", "C")}=`).col(AC, { wrongs: diffWrongs(A, C, "A", "C") }).done()], "Spitze minus Fuß: Koordinaten des Endpunkts minus Koordinaten des Anfangspunkts, für beide Vektoren.", `AB = ${vT(AB)}, AC = ${vT(AC)}`, [vLine(A, B, "A", "B"), vLine(A, C, "A", "C")]);
  const nSolve = [
    W("Normalenvektor", "Das Vektorprodukt der beiden Verbindungsvektoren steht auf der Ebene senkrecht.", `\\vec{n}=${texAB("A", "B")}\\times ${texAB("A", "C")}`),
    crossLine(AB, AC, n, texAB("A", "B"), texAB("A", "C")),
  ];
  const dW = dLine(n, A, "\\overrightarrow{OA}");
  const steps = [s12];
  if (level < 3) {
    steps.push(step("Berechne einen Normalenvektor von E.", [...given, vecInput(n, { lead: "\\vec{n}=", rule: { is: "collinear", to: [...n] }, wrongs: crossWrongs(n) })], "Bilde das Vektorprodukt der beiden Verbindungsvektoren.", `n = ${vT(n)}`, nSolve));
  } else {
    steps.push(step("Berechne n als Vektorprodukt der beiden Verbindungsvektoren (in der Reihenfolge AB, AC).", [...given, vecInput(n, { lead: "\\vec{n}=", wrongs: crossWrongs(n) })], "Bilde das Vektorprodukt der beiden Verbindungsvektoren.", `n = ${vT(n)}`, nSolve));
    steps.push(reduceStep(n, g));
  }
  const kgW = [dW, W("Koordinatengleichung", "Die Zahlen von n stehen vor x₁, x₂, x₃, rechts steht d (mit dem Punkt A).", texPl(E))];
  steps.push(step("Gib die Koordinatengleichung von E an.", [...given, kgInput(E, kgSame(E))], "d erhältst du aus dem Skalarprodukt von n und dem Ortsvektor eines der drei Punkte.", txtPl(E), kgW));
  const pr = dpProbe(rng, E, A, AB, AC);
  steps.push(pr.s);
  return { intro: [], steps, context: `dp${level}${axes ? "a" : origin ? "o" : ""}-${pr.inE ? "j" : "n"}` };
}
reg("ebene-umf-drei-punkte", (r) => dpGen(r, 1), (r) => dpGen(r, 2), (r) => dpGen(r, 3));

// ===========================================================================
// 3. ebene-umf-ohne-vprod

const ABC = ["a", "b", "c"];
interface Sys3 { pts: V3[]; coef: V3; d: number }
/** Gleichungssystem I, II, III (Punkte eingesetzt, Unbekannte a, b, c) */
const sysTex = (pts: readonly V3[], d: number): string =>
  `\\begin{aligned}${pts.map((P, i) => `\\text{${["I", "II", "III"][i]}}\\colon\\ &${texLhsV(P, ABC)}=${tn(d)}`).join("\\\\")}\\end{aligned}`;
const dets = (pts: readonly V3[]): number => dotV(pts[0], crossV(pts[1], pts[2]));
function ovBuild(rng: Rng, level: 1 | 2 | 3): Sys3 | null {
  if (level === 1) {
    const [p, q, r] = [0, 1, 2].map(() => pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5])) as [number, number, number];
    if ([p, q, r].every((x) => x < 0)) return null;
    const m = lcm2(lcm2(Math.abs(p), Math.abs(q)), Math.abs(r));
    const d = m * pick(rng, [1, 1, 2]);
    if (d > 36) return null;
    const perm = pick(rng, [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [2, 1, 0]] as [number, number, number][]);
    const pts: V3[] = [mulV(E_AX[perm[0]], p), mulV(E_AX[perm[1]], q), mulV(E_AX[perm[2]], r)];
    const coef: V3 = [0, 0, 0];
    pts.forEach((_P, i) => { coef[perm[i]] = d / [p, q, r][i]; });
    if (coef.some((x) => Math.abs(x) > 12)) return null;
    return { pts, coef, d };
  }
  if (level === 2) {
    const [i, j, k] = pick(rng, [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [2, 1, 0]] as [number, number, number][]);
    const cs = [0, 1, 2].map(() => pick(rng, [-3, -2, -1, 1, 2, 3, 4])) as V3;
    const coef: V3 = [0, 0, 0]; coef[i] = cs[0]; coef[j] = cs[1]; coef[k] = cs[2];
    const bi = pick(rng, [-3, -2, -1, 1, 2, 3]);
    const d = coef[i] * bi;
    if (d === 0 || Math.abs(d) > 24) return null;
    const B: V3 = [0, 0, 0]; B[i] = bi;
    const cand1: V3[] = [], cand2: V3[] = [];
    for (let x = -3; x <= 4; x++) for (let y = -3; y <= 4; y++) {
      if (y !== 0 && coef[i] * x + coef[j] * y === d) { const P: V3 = [0, 0, 0]; P[i] = x; P[j] = y; cand1.push(P); }
      if (y !== 0 && coef[j] * x + coef[k] * y === d) { const P: V3 = [0, 0, 0]; P[j] = x; P[k] = y; cand2.push(P); }
    }
    if (!cand1.length || !cand2.length) return null;
    const A = pick(rng, cand1), C = pick(rng, cand2);
    const all = [A, B, C];
    if (dets(all) === 0) return null;
    // Reihenfolge der Punkte (Namen A, B, C) mischen: B nicht immer der Achsenpunkt
    const order = pick(rng, [[0, 1, 2], [1, 0, 2], [1, 2, 0], [2, 1, 0], [0, 2, 1], [2, 0, 1]] as [number, number, number][]);
    return { pts: order.map((o) => all[o]), coef, d };
  }
  const coef = [0, 1, 2].map(() => pick(rng, [-3, -2, -1, 1, 2, 3, 4, 5])) as V3;
  const P0 = randV(rng, -2, 3);
  const d = dotV(coef, P0);
  if (d === 0 || Math.abs(d) > 30) return null;
  const lat: V3[] = [];
  for (let x = -2; x <= 3; x++) for (let y = -2; y <= 3; y++) for (let z = -2; z <= 3; z++) if (coef[0] * x + coef[1] * y + coef[2] * z === d) lat.push([x, y, z]);
  if (lat.length < 4) return null;
  const A = pick(rng, lat), B = pick(rng, lat), C = pick(rng, lat);
  if (dets([A, B, C]) === 0) return null;
  // Eliminationsrechnung soll ohne Zeilentausch gehen
  const r = [A, B, C];
  if (r[0][0] === 0) return null;
  const b2 = r[0][0] * r[1][1] - r[1][0] * r[0][1];
  const b3 = r[0][0] * r[2][1] - r[2][0] * r[0][1];
  if (b2 === 0 || b3 === 0) return null;
  return { pts: [A, B, C], coef, d };
}
/** Lösungsweg der Elimination (Gauß mit ganzen Zahlen) für das System rows·(a,b,c) = d */
function gaussWorked(rows: readonly V3[], d: number, sol: readonly number[]) {
  const red = (r: number[]): number[] => { const g = gcdV(r) || 1; return r.map((x) => x / g); };
  const eq = (name: string, r: readonly number[]) => `\\text{${name}}\\colon\\ ${texLhsV(r.slice(0, 3), ABC)}=${tn(r[3])}`;
  const R = rows.map((r) => [...r, d]);
  const r1 = R[0];
  const e2 = red(R[1].map((x, i) => r1[0] * x - R[1][0] * r1[i]));
  const e3 = red(R[2].map((x, i) => r1[0] * x - R[2][0] * r1[i]));
  const e3b = red(e3.map((x, i) => e2[1] * x - e3[1] * e2[i]));
  const lines = [
    W("a eliminieren", "Multipliziere so, dass beim Subtrahieren die Unbekannte a wegfällt (II und III mit I verrechnen).",
      `\\begin{aligned}&${eq("I", r1)}\\\\ &${eq("II'", e2)}\\\\ &${eq("III'", e3)}\\end{aligned}`),
    W("b eliminieren", "Dasselbe mit II′ und III′: Jetzt fällt b weg.", `\\begin{aligned}&${eq("II'", e2)}\\\\ &${eq("III''", e3b)}\\end{aligned}`),
    W("Rückwärts einsetzen", "Aus III″ folgt c, dann b aus II′, dann a aus I.", `\\begin{aligned}c&=${tn(sol[2])}\\\\b&=${tn(sol[1])}\\\\a&=${tn(sol[0])}\\end{aligned}`),
    W("Probe", "Die Lösung erfüllt die Gleichung I.", `\\begin{aligned}\\text{I}\\colon\\ &${texDotBr(rows[0], sol)}\\\\&=${tn(dotV(rows[0], sol))}\\end{aligned}`),
  ];
  return lines;
}
function ovGen(rng: Rng, level: 1 | 2 | 3): Draft | null {
  const S = ovBuild(rng, level);
  if (!S) return null;
  const { pts, coef, d } = S;
  const E: Pl = { n: coef, d };
  if (coef.some((x) => x === 0) && level === 3) return null;
  const intro = [text(`Die Punkte A, B und C liegen in der Ebene E mit der Gleichung ax₁ + bx₂ + cx₃ = d. Es soll d = ${fmN(d)} gelten. Bestimme a, b und c.`), ...ptLines([["A", pts[0]], ["B", pts[1]], ["C", pts[2]]]), mt(sysTex(pts, d))];
  const names = ["a", "b", "c"];
  const coefStep = (i: number) => {
    const wrongs: [number, string, string?][] = [[-coef[i], "Prüfe das Vorzeichen."]];
    const hint = level === 1 ? `Setze die Koordinaten des Punktes in die Gleichung ein: In der Gleichung bleibt nur ${names[i]} stehen; löse sie.` : level === 2 ? "Die Reihenfolge der Fragen ist nicht die Rechenreihenfolge: Beginne mit der Gleichung, in der nur eine Unbekannte vorkommt, und setze das Ergebnis in die anderen Gleichungen ein." : "Eliminiere eine Unbekannte aus zwei Gleichungen, dann eine zweite aus den übrigen.";
    return step(`Bestimme ${names[i]}.`, [...intro, mx().t(`${names[i]}=`).gap(nf(coef[i], wrongs)).done("left")], hint, `${names[i]} = ${fmN(coef[i])}`, level === 3 ? gaussWorked(pts, d, coef) : coefWorked(pts, coef, d, i, level));
  };
  const steps = [coefStep(0), coefStep(1), coefStep(2)];
  if (level === 1) {
    // Stufe 1: a, b, c ergeben sich unabhängig voneinander je aus einer Gleichung: ein Schritt
    const m = mx();
    [0, 1, 2].forEach((i) => m.t(`${i ? ",\\quad " : ""}${names[i]}=`).gap(nf(coef[i], [[-coef[i], "Prüfe das Vorzeichen."]])));
    steps.splice(0, 3, step("Bestimme a, b und c.", [...intro, m.done("left")], "Setze die Koordinaten jedes Punktes in die Gleichung ein: In jeder Gleichung bleibt nur eine Unbekannte stehen; löse sie.", `a = ${fmN(coef[0])}, b = ${fmN(coef[1])}, c = ${fmN(coef[2])}`, [0, 1, 2].flatMap((i) => coefWorked(pts, coef, d, i, 1))));
  }
  steps.push(step("Gib die Koordinatengleichung von E an.", [...ptLines([["A", pts[0]], ["B", pts[1]], ["C", pts[2]]]), kgInput(E, kgSame(E))], "Setze a, b, c und d in ax₁ + bx₂ + cx₃ = d ein.", txtPl(E), [W("Koordinatengleichung", "a, b, c und d eingesetzt.", texPl(E))]));
  let inE = false;
  if (level === 3) {
    inE = coin(rng);
    const AB = subV(pts[1], pts[0]), AC = subV(pts[2], pts[0]);
    const D = retry(() => probePoint(rng, E, inE, pts[0], AB, AC));
    const val = dotV(coef, D);
    steps.push(step("Liegt der Punkt D in der Ebene E?", [mt(texPt("D", D)), ynFixed(inE, inE ? "Setze die Koordinaten von D in die Gleichung ein: Sie geht auf." : "Setze die Koordinaten von D in die Gleichung ein: Sie geht nicht auf.")], "Setze die Koordinaten von D in die linke Seite ein und vergleiche mit d.", inE ? "ja" : "nein", [
      W("Punktprobe", "Koordinaten von D in die linke Seite einsetzen.", `\\begin{aligned}&${texLhsV(coef, ["x_1", "x_2", "x_3"])}\\\\&=${texDot(coef, D)}\\\\&=${tn(val)}\\end{aligned}`),
      W("Vergleich", inE ? "Gleich d: D liegt in E." : "Ungleich d: D liegt nicht in E.", `${tn(val)}${inE ? "=" : "\\neq"}${tn(d)}\\ \\Rightarrow\\ D${inE ? "\\in" : "\\notin"} E`),
    ]));
  }
  return { intro: [], steps, context: `ov${level}${level === 3 ? (inE ? "j" : "n") : ""}` };
}
const fmN = (x: number): string => String(x).replace("-", "−").replace(".", ",");
/** Lösungsweg zu Koeffizient i (Stufen 1 und 2) */
function coefWorked(pts: readonly V3[], coef: readonly number[], d: number, i: number, level: number) {
  const nm = ABC[i];
  const roman = ["I", "II", "III"];
  if (level === 1) {
    const r = pts.findIndex((P) => P[i] !== 0);
    return [W("Punkt einsetzen", "In der Gleichung des Punktes bleibt nur ein Summand übrig.", `\\text{${roman[r]}}\\colon\\ ${texLhsV(pts[r], ABC)}=${tn(d)}\\ \\Rightarrow\\ ${nm}=\\frac{${tn(d)}}{${tp(pts[r][i])}}=${tn(coef[i])}`)];
  }
  // Stufe 2: Kette über die Reihenfolge der Gleichungen mit nur einer, dann zwei Unbekannten
  const nz = (P: V3): number => P.filter((x) => x !== 0).length;
  const order = [0, 1, 2].sort((a, b) => nz(pts[a]) - nz(pts[b]));
  const known = new Set<number>();
  const chain: { u: number; line: ReturnType<typeof W> }[] = [];
  for (let pass = 0; pass < 3 && known.size < 3; pass++) {
    for (const r of order) {
      const P = pts[r];
      const unk = [0, 1, 2].filter((x) => P[x] !== 0 && !known.has(x));
      if (unk.length !== 1) continue;
      const u = unk[0];
      const rest = [0, 1, 2].filter((x) => P[x] !== 0 && known.has(x));
      if (!rest.length) chain.push({ u, line: W(`${ABC[u]} bestimmen`, `In Gleichung ${roman[r]} kommt nur ${ABC[u]} vor.`, `\\text{${roman[r]}}\\colon\\ ${texLhsV(P, ABC)}=${tn(d)}\\ \\Rightarrow\\ ${ABC[u]}=\\frac{${tn(d)}}{${tp(P[u])}}=${tn(coef[u])}`) });
      else {
        const sub = rest.map((x) => `${tp(P[x])}\\cdot ${tp(coef[x])}`).join("+");
        chain.push({ u, line: W(`${ABC[u]} bestimmen`, `In Gleichung ${roman[r]} sind die anderen Unbekannten schon bekannt.`, `\\begin{aligned}\\text{${roman[r]}}\\colon\\ ${tn(d)}&=${sub}+${tp(P[u])}\\cdot ${ABC[u]}\\\\${ABC[u]}&=${tn(coef[u])}\\end{aligned}`) });
      }
      known.add(u);
    }
  }
  const at = chain.findIndex((c) => c.u === i);
  void nm;
  return at >= 0 ? chain.slice(0, at + 1).map((c) => c.line) : [W("Ergebnis", "Aus den Gleichungen folgt der Wert.", `${nm}=${tn(coef[i])}`)];
}
reg("ebene-umf-ohne-vprod", (r) => ovGen(r, 1), (r) => ovGen(r, 2), (r) => ovGen(r, 3));

// ===========================================================================
// 4. ebene-umf-koord-zu-par

function kpPlane(P: V3, u: V3, w: V3, name = "E") {
  const wr: Wrong[] = [];
  void wr;
  return plInput(name, P, u, w, { plane: { of: { p: P, u, w } } });
}
const kpWorked = (E: Pl, P: V3, u: V3, w: V3) => [
  W("Stützpunkt", "Ein Punkt von E: Zwei Koordinaten wählen, die dritte aus der Gleichung berechnen.", `\\begin{aligned}&${texPt("P", P)}\\\\&${texDotBr(E.n, P)}=${tn(E.d)}\\end{aligned}`),
  W("Richtungsvektoren", "Beide stehen senkrecht auf n (Skalarprodukt 0) und sind nicht kollinear.", `\\begin{aligned}\\vec{n}\\cdot\\vec{u}&=${texDotBr(E.n, u)}=0\\\\\\vec{n}\\cdot\\vec{w}&=${texDotBr(E.n, w)}=0\\end{aligned}`),
  W("Parametergleichung", "Stützvektor und die beiden Richtungsvektoren.", `E\\colon\\ \\vec{x}=${texVec(P)}+r\\cdot ${texVec(u)}+s\\cdot ${texVec(w)}`),
];
function kpGen(rng: Rng, level: 1 | 2 | 3): Draft | null {
  if (level === 1) {
    const i = pick(rng, [0, 1, 2]);
    const c = pick(rng, [-8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8]);
    const a = pick(rng, [1, 1, 2, 3, 4, -1, -2]);
    const E: Pl = { n: mulV(E_AX[i], a), d: a * c };
    const P = mulV(E_AX[i], c), [j, k] = [0, 1, 2].filter((x) => x !== i);
    const u = E_AX[j], w = E_AX[k];
    const s1 = step("Gib eine Parametergleichung von E an.", [mt(texPl(E)), kpPlane(P, u, w)], `Die Gleichung enthält nur ${AX[i]}: Die beiden anderen Koordinaten dürfen jeden Wert annehmen. Das ergibt zwei Richtungen.`, `$E\\colon\\ \\vec{x}=${texVec(P)}+r\\cdot ${texVec(u)}+s\\cdot ${texVec(w)}$`, kpWorked(E, P, u, w));
    return { intro: [], steps: [s1], context: `kp1-${i}` };
  }
  if (level === 2) {
    const k = pick(rng, [0, 1, 2]);
    const [i, j] = [0, 1, 2].filter((x) => x !== k);
    const a = pick(rng, [-3, -2, -1, 1, 2, 3, 4]), b = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
    const x0 = randInt(rng, -2, 4), y0 = randInt(rng, -2, 4);
    const n: V3 = [0, 0, 0]; n[i] = a; n[j] = b;
    const P: V3 = [0, 0, 0]; P[i] = x0; P[j] = y0;
    const E: Pl = { n, d: dotV(n, P) };
    if (E.d === 0 || Math.abs(E.d) > 20 || gcd2(a, b) > 1) return null;
    const u: V3 = E_AX[k];
    const w: V3 = [0, 0, 0]; w[i] = b; w[j] = -a;
    const Psp: V3 = [0, 0, 0];
    // Stützpunkt mit zwei Nullen, wenn ganzzahlig, sonst der gewählte Punkt
    const fx = E.d / a;
    const sp = Number.isInteger(fx) ? ((): V3 => { const v: V3 = [0, 0, 0]; v[i] = fx; return v; })() : P;
    void Psp;
    const s1 = step("Gib eine Parametergleichung von E an.", [mt(texPl(E)), kpPlane(sp, u, w)], `${AX[k]} kommt in der Gleichung nicht vor: Eine Richtung zeigt in ${AX[k]}-Richtung. Die zweite muss auf n senkrecht stehen.`, `$E\\colon\\ \\vec{x}=${texVec(sp)}+r\\cdot ${texVec(u)}+s\\cdot ${texVec(w)}$`, kpWorked(E, sp, u, w));
    return { intro: [], steps: [s1], context: `kp2-${k}` };
  }
  const E = retry(() => {
    const n = randV(rng, -4, 4, { noZero: true });
    if (gcdV(n) > 1) return null;
    const P = randV(rng, -3, 4);
    const e = plFromNormal(n, P);
    return e.d !== 0 && Math.abs(e.d) <= 24 ? e : null;
  });
  const par = paramOf(E, rng);
  const s1 = step("Gib einen Punkt von E als Ortsvektor an.", [mt(texPl(E)), vecInput(par.p, { lead: "\\vec{p}=", rule: { is: "onPlane", p: [...par.p], u: [...par.u], w: [...par.w] } })], "Wähle zwei Koordinaten selbst und berechne die dritte aus der Gleichung (sie soll ganzzahlig werden).", `z. B. p = ${vT(par.p)}`, [
    W("Punkt wählen", "Zwei Koordinaten frei wählen, die dritte aus der Gleichung berechnen.", `\\begin{aligned}&${texPl(E)}\\\\&${texDotBr(E.n, par.p)}=${tn(E.d)}\\end{aligned}`),
  ]);
  const s2 = step("Gib eine Parametergleichung von E an.", [mt(texPl(E)), kpPlane(par.p, par.u, par.w)], "Beide Richtungsvektoren müssen auf n senkrecht stehen und dürfen nicht kollinear sein. Alternativ nutzt du drei Punkte der Ebene.", `$E\\colon\\ \\vec{x}=${texVec(par.p)}+r\\cdot ${texVec(par.u)}+s\\cdot ${texVec(par.w)}$`, kpWorked(E, par.p, par.u, par.w));
  return { intro: [], steps: [s1, s2], context: "kp3" };
}
reg("ebene-umf-koord-zu-par", (r) => kpGen(r, 1), (r) => kpGen(r, 2), (r) => kpGen(r, 3));
void onPl; void _gcdWrongs; void nf; void addV; void ptInput; void fracParts; void pT;
