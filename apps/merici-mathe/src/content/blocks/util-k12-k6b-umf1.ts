// Jahrgang 12/13 · Kapitel 6.2 (Datei k12-k6b): ebene-umf-par-zu-nk, ebene-umf-drei-punkte, ebene-umf-ohne-vprod, ebene-umf-koord-zu-par.
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.2.

import type { BlockDef, Rng, Step } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  W, regIn, planeGiven, plInput, texVec, texPl, texPt, texCol, texDot, texDotBr, mt, mx, text, vecInput, ptLines, kgInput, tn, tp, cl, pick, coin, randInt, randV, step, ptInput,
  addV, subV, mulV, dotV, crossV, isZeroV, gcdV, plFromNormal, paramOf, retry, txtPl, texAB, fracParts, type V3, type Wrong, type Pl, onPl,
} from "./util-k12-k6";
import { nf, ynFixed, vT, diffWrongs, crossWrongs, crossLine, dLine, texLhsV, probePoint, pT, E_AX, AX, AXT, crossRetry, dotRetry } from "./util-k12-k6b";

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
  const k = n.findIndex((x) => x !== 0);
  return { ...step("Kürze n auf teilerfremde ganze Zahlen. Die erste Zahl (ungleich 0) soll positiv sein.", [mt(`\\vec{n}=${texVec(n)}`), vecInput(nr, { lead: "\\vec{n}'=", wrongs: wr })],
    `Welche größte Zahl teilt alle drei Komponenten von $${texVec(n)}$ ohne Rest?`, `n′ = ${vT(nr)}`, [
      W("Gemeinsamer Teiler", `Jede Komponente ist durch ${g} teilbar, und es gibt keinen größeren gemeinsamen Teiler.`, `${texVec(n)}=${tp(f * g)}\\cdot ${texVec(nr)}`),
    ]), hintRetry: `Teile zuerst eine Komponente durch ${g}, zum Beispiel $${tp(n[k])}:${g}$. Rechne die anderen beiden genauso.` };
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
  const s1 = { ...step("Berechne den Normalenvektor n als Vektorprodukt von u und w (in dieser Reihenfolge).", [given, vecInput(n, { lead: "\\vec{n}=", wrongs: crossWrongs(n, u, w) })],
    `Zur ersten Komponente: Welche zwei Produkte aus $\\vec{u}=${texVec(u)}$ und $\\vec{w}=${texVec(w)}$ subtrahierst du?`, `n = ${vT(n)}`, [
      W("Spannvektoren", "Die Richtungsvektoren der Ebene sind die Faktoren des Vektorprodukts.", `\\vec{u}=${texVec(u)},\\quad\\vec{w}=${texVec(w)}`),
      crossLine(u, w, n),
    ]), hintRetry: crossRetry(u, w) };
  const dHint = p ? `Der Stützvektor ist $${texVec(p)}$. Welche Produkte aus $\\vec{n}$ und seinen Koordinaten sind ungleich 0, und welche Summe ergibt $d$?` : `Die Spannvektoren $${texVec(u)}$ und $${texVec(w)}$ beginnen im Ursprung. Welchen Punkt von $E$ kennst du damit?`;
  const dWorked = p ? dLine(n, p) : W("Stützvektor", "Ohne Stützvektor geht die Ebene durch den Ursprung; dort ist n · p = 0.", "\\vec{p}=\\vec{o}\\ \\Rightarrow\\ d=\\vec{n}\\cdot\\vec{o}=0");
  if (level < 3) {
    const s2 = { ...step("Gib die Koordinatengleichung von E an.", [given, kgInput(E, kgSame(E))], dHint, txtPl(E), [dWorked, W("Koordinatengleichung", "Die Zahlen von n stehen vor x₁, x₂, x₃, rechts steht d.", texPl(E))]), hintRetry: dotRetry(pp) };
    return { intro: [], steps: [s1, s2], context: `pn${level}-${p ? "p" : "o"}` };
  }
  const g = gcdV(n);
  if (g < 2 || g > 8) return null;
  const f = n.find((x) => x !== 0)! < 0 ? -1 : 1;
  const nr = mulV(n, f / g);
  const Er: Pl = { n: nr, d: cl((E.d * f) / g) };
  const s2 = reduceStep(n, g);
  const s3 = { ...step("Gib die Koordinatengleichung von E an.", [given, kgInput(E, kgSame(E))], `Setze $\\vec{n}$ und den Stützvektor $${texVec(pp)}$ komponentenweise ein. Welche drei Produkte ergeben zusammen $d$?`, txtPl(E), [
    dWorked,
    W("Koordinatengleichung", "Zuerst mit dem ungekürzten n.", texPl(E)),
    W("Kürzen", `Alle Zahlen einschließlich d durch ${g} teilen: dieselbe Ebene.`, `\\begin{aligned}&${texPl(E, "")}\\\\&\\Rightarrow\\ ${texPl(Er)}\\end{aligned}`),
  ]), hintRetry: dotRetry(pp) };
  return { intro: [], steps: [s1, s2, s3], context: "pn3" };
}
reg("ebene-umf-par-zu-nk", (r) => pnGen(r, 1), (r) => pnGen(r, 2), (r) => pnGen(r, 3));

// ===========================================================================
// 2. ebene-umf-drei-punkte

function dpProbe(rng: Rng, E: Pl, A: V3, AB: V3, AC: V3) {
  const inE = coin(rng);
  const D = retry(() => probePoint(rng, E, inE, A, AB, AC));
  const val = dotV(E.n, D);
  const s = { ...step("Liegt der Punkt D in der Ebene E?", [mt(texPt("D", D)), ynFixed(inE, inE ? "Setze die Koordinaten von D in deine Koordinatengleichung ein: Die Gleichung geht auf." : "Setze die Koordinaten von D in deine Koordinatengleichung ein: Die Gleichung geht nicht auf.", "Rechne die linke Seite für D aus und vergleiche mit d.")],
    `Setze die drei Zahlen von ${pT("D", D)} in die linke Seite ein. Was ergibt die Summe?`, inE ? "ja" : "nein", [
      W("Punktprobe", "Koordinaten von D in die linke Seite einsetzen.", `\\begin{aligned}&${texLhsV(E.n, ["x_1", "x_2", "x_3"])}\\\\&=${texDot(E.n, D)}\\\\&=${tn(val)}\\end{aligned}`),
      W("Vergleich", inE ? "Das Ergebnis ist gleich d: D liegt in E." : "Das Ergebnis ist ungleich d: D liegt nicht in E.", `${tn(val)}${inE ? "=" : "\\neq"}${tn(E.d)}\\ \\Rightarrow\\ D${inE ? "\\in" : "\\notin"} E`),
    ]), hintRetry: `Erstes Produkt: $${tp(E.n[0])}\\cdot ${tp(D[0])}=${tn(E.n[0] * D[0])}$. Rechne die beiden anderen Produkte dazu und addiere sie.` };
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
  const s12 = { ...step("Berechne die Verbindungsvektoren von A nach B und von A nach C.", [...given, mx().t(`${texAB("A", "B")}=`).col(AB, { wrongs: diffWrongs(A, B, "A", "B") }).t(`\\qquad ${texAB("A", "C")}=`).col(AC, { wrongs: diffWrongs(A, C, "A", "C") }).done()], `Beide Verbindungsvektoren haben drei Koordinaten. Welche Koordinate von $B$ gehört in die zweite Zeile von $\\overrightarrow{AB}$?`, `AB = ${vT(AB)}, AC = ${vT(AC)}`, [vLine(A, B, "A", "B"), vLine(A, C, "A", "C")]), hintRetry: `Erste Zeile von $\\overrightarrow{AB}$: $${tp(B[0])}-${tp(A[0])}$. Rechne die anderen Zeilen und danach $\\overrightarrow{AC}$ genauso.` };
  const nSolve = [
    W("Normalenvektor", "Das Vektorprodukt der beiden Verbindungsvektoren steht auf der Ebene senkrecht.", `\\vec{n}=${texAB("A", "B")}\\times ${texAB("A", "C")}`),
    crossLine(AB, AC, n, texAB("A", "B"), texAB("A", "C")),
  ];
  const dW = dLine(n, A, "\\overrightarrow{OA}");
  const steps = [s12];
  if (level < 3) {
    steps.push({ ...step("Berechne einen Normalenvektor von E.", [...given, vecInput(n, { lead: "\\vec{n}=", rule: { is: "collinear", to: [...n] }, wrongs: crossWrongs(n) })], `Welche zwei Verbindungsvektoren aus ${pT("A", A)}, ${pT("B", B)} und ${pT("C", C)} bilden das Vektorprodukt?`, `n = ${vT(n)}`, nSolve), hintRetry: crossRetry(AB, AC) });
  } else {
    steps.push({ ...step("Berechne n als Vektorprodukt der beiden Verbindungsvektoren (in der Reihenfolge AB, AC).", [...given, vecInput(n, { lead: "\\vec{n}=", wrongs: crossWrongs(n) })], `Welche zwei Verbindungsvektoren aus ${pT("A", A)}, ${pT("B", B)} und ${pT("C", C)} bilden das Vektorprodukt?`, `n = ${vT(n)}`, nSolve), hintRetry: crossRetry(AB, AC) });
    steps.push(reduceStep(n, g));
  }
  const kgW = [dW, W("Koordinatengleichung", "Die Zahlen von n stehen vor x₁, x₂, x₃, rechts steht d (mit dem Punkt A).", texPl(E))];
  const dpHint = isZeroV(A) ? `$A$ liegt im Ursprung mit $A=(0\\mid0\\mid0)$. Was ergibt $\\vec{n}\\cdot\\overrightarrow{OA}$ für $d$?` : `Welche Produkte aus $\\vec{n}$ und den Koordinaten von ${pT("A", A)} sind ungleich 0, und welche Summe ergibt $d$?`;
  steps.push({ ...step("Gib die Koordinatengleichung von E an.", [...given, kgInput(E, kgSame(E))], dpHint, txtPl(E), kgW), hintRetry: dotRetry(A, "\\overrightarrow{OA}") });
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
  const knownRhs = (r: number, known: readonly number[]): string => {
    let s = tn(d);
    pts[r].forEach((c, j) => {
      if (c === 0 || !known.includes(j)) return;
      const term = Math.abs(c) === 1 ? ABC[j] : `${tn(Math.abs(c))}${ABC[j]}`;
      s += c > 0 ? `-${term}` : `+${term}`;
    });
    return s;
  };
  const solveOrder = ((): { u: number; r: number }[] => {
    const known = new Set<number>();
    const out: { u: number; r: number }[] = [];
    const nz = (P: V3): number => P.filter((x) => x !== 0).length;
    const order = [0, 1, 2].sort((a, b) => nz(pts[a]) - nz(pts[b]));
    for (let pass = 0; pass < 3 && known.size < 3; pass++) {
      for (const r of order) {
        const P = pts[r];
        const unk = [0, 1, 2].filter((x) => P[x] !== 0 && !known.has(x));
        if (unk.length !== 1) continue;
        out.push({ u: unk[0], r });
        known.add(unk[0]);
      }
    }
    return out;
  })();
  const roman = ["I", "II", "III"];
  const coefRetry = (i: number): string => {
    if (level === 1 || level === 2) {
      const at = solveOrder.findIndex((s) => s.u === i);
      if (at < 0) return `Setze die Punkte in $a x_1+b x_2+c x_3=${tn(d)}$ ein und fasse zusammen.`;
      const r = solveOrder[at].r;
      if (at === 0)
        return `In Gleichung ${roman[r]} steht nur $${ABC[i]}$: $${tp(pts[r][i])}\\cdot ${ABC[i]}=${tn(d)}$. Welche Zahl mal $${tp(pts[r][i])}$ ergibt $${tn(d)}$?`;
      return `In Gleichung ${roman[r]} sind die anderen Unbekannten schon bekannt: $${texLhsV(pts[r], ABC)}=${tn(d)}$. Setze ihre Werte ein und löse nach $${ABC[i]}$ auf.`;
    }
    if (i === 0) {
      const ra = [0, 1, 2].filter((r) => pts[r][0] !== 0);
      if (ra.length < 2) return `Eliminiere $a$ aus zwei Gleichungen: Multipliziere sie passend und ziehe sie voneinander ab.`;
      const [r1, r2] = ra;
      return `Multipliziere ${roman[r1]} mit $${tp(pts[r2][0])}$ und ${roman[r2]} mit $${tp(pts[r1][0])}$. Dann steht in beiden Gleichungen $${tn(pts[r1][0] * pts[r2][0])}\\cdot a$, und beim Abziehen fällt $a$ weg.`;
    }
    if (i === 1) {
      const rb = [0, 1, 2].filter((r) => pts[r][1] !== 0 && pts[r][2] !== 0);
      const r1 = rb[0] ?? [0, 1, 2].find((r) => pts[r][1] !== 0) ?? 1;
      const r2 = rb[1] ?? [0, 1, 2].find((r) => r !== r1 && pts[r][1] !== 0) ?? [0, 1, 2].find((r) => r !== r1) ?? 2;
      const rest = rb.length >= 2 ? `zwei Gleichungen mit $b$ und $c$` : `zwei Gleichungen mit den restlichen Unbekannten`;
      return `Setze das schon gefundene $a$ in ${roman[r1]} ein: $${texLhsV([0, pts[r1][1], pts[r1][2]], ABC)}=${knownRhs(r1, [0])}$. Mit ${roman[r2]} gehst du genauso vor und bekommst ${rest}.`;
    }
    const r = [0, 1, 2].find((x) => pts[x][2] !== 0) ?? 0;
    const head = `Setze die schon gefundenen Werte für $a$ und $b$ in ${roman[r]} ein: $${texLhsV([0, 0, pts[r][2]], ABC)}=${knownRhs(r, [0, 1])}$.`;
    return pts[r][2] === -1 ? `${head} Multipliziere danach mit $-1$.` : pts[r][2] === 1 ? `${head} $c$ steht dann allein.` : `${head} Teile danach durch $${tp(pts[r][2])}$.`;
  };
  const coefStep = (i: number) => {
    const wrongs: [number, string, string?][] = [[-coef[i], "Prüfe das Vorzeichen."]];
    const hint = level === 1 ? `In welcher Gleichung bleibt nach dem Einsetzen nur ${names[i]} und die Zahl ${tn(d)} stehen?` : level === 2 ? `Beginne mit der Gleichung, in der nur eine Unbekannte und die Zahl ${tn(d)} stehen. Welche ist das?` : i === 0 ? `In I, II und III steht rechts jeweils ${tn(d)}. Womit multiplizierst du I, damit beim Abziehen von II die Unbekannte a wegfällt?` : i === 1 ? `$a$ ist bekannt. Setze $a$ in II und III ein: Welche Unbekannte bleibt bei der rechten Seite ${tn(d)} übrig?` : `$a$ und $b$ sind bekannt. Setze beide in I ein: Was bleibt auf der rechten Seite ${tn(d)} für $c$ übrig?`;
    return { ...step(`Bestimme ${names[i]}.`, [...intro, mx().t(`${names[i]}=`).gap(nf(coef[i], wrongs)).done("left")], hint, `${names[i]} = ${fmN(coef[i])}`, level === 3 ? gaussWorked(pts, d, coef) : coefWorked(pts, coef, d, i, level)), hintRetry: coefRetry(i) };
  };
  const steps: Step[] = [coefStep(0), coefStep(1), coefStep(2)];
  if (level === 1) {
    // Stufe 1: a, b, c ergeben sich unabhängig voneinander je aus einer Gleichung: ein Schritt
    const m = mx();
    [0, 1, 2].forEach((i) => m.t(`${i ? ",\\quad " : ""}${names[i]}=`).gap(nf(coef[i], [[-coef[i], "Prüfe das Vorzeichen."]])));
    const rowA = pts.findIndex((P) => P[0] !== 0 && P[1] === 0 && P[2] === 0);
    steps.splice(0, 3, { ...step("Bestimme a, b und c.", [...intro, m.done("left")], `In welcher Gleichung bleibt nach dem Einsetzen nur eine Unbekannte und die Zahl ${tn(d)} stehen?`, `a = ${fmN(coef[0])}, b = ${fmN(coef[1])}, c = ${fmN(coef[2])}`, [0, 1, 2].flatMap((i) => coefWorked(pts, coef, d, i, 1))), hintRetry: rowA >= 0 ? `In Gleichung ${["I", "II", "III"][rowA]} bleibt $${tp(pts[rowA][0])}\\cdot a=${tn(d)}$; welche Zahl mal $${tp(pts[rowA][0])}$ ergibt $${tn(d)}$? Rechne b und c genauso.` : `Suche die Gleichung, in der nach dem Einsetzen nur $a$ und die Zahl ${tn(d)} stehen. Rechne b und c genauso.` });
  }
  steps.push(step("Gib die Koordinatengleichung von E an.", [...ptLines([["A", pts[0]], ["B", pts[1]], ["C", pts[2]]]), kgInput(E, kgSame(E))], "Deine Werte für a, b und c stehen fest, d ist bekannt. Welche Zahl schreibst du vor $x_1$, welche rechts?", txtPl(E), [W("Koordinatengleichung", "a, b, c und d eingesetzt.", texPl(E))]));
  let inE = false;
  if (level === 3) {
    inE = coin(rng);
    const AB = subV(pts[1], pts[0]), AC = subV(pts[2], pts[0]);
    const D = retry(() => probePoint(rng, E, inE, pts[0], AB, AC));
    const val = dotV(coef, D);
    steps.push({ ...step("Liegt der Punkt D in der Ebene E?", [mt(texPt("D", D)), ynFixed(inE, inE ? "Setze die Koordinaten von D in die Gleichung ein: Sie geht auf." : "Setze die Koordinaten von D in die Gleichung ein: Sie geht nicht auf.")], `Setze die drei Zahlen von ${pT("D", D)} in $a x_1+b x_2+c x_3$ ein. Was ergibt die Summe?`, inE ? "ja" : "nein", [
      W("Punktprobe", "Koordinaten von D in die linke Seite einsetzen.", `\\begin{aligned}&${texLhsV(coef, ["x_1", "x_2", "x_3"])}\\\\&=${texDot(coef, D)}\\\\&=${tn(val)}\\end{aligned}`),
      W("Vergleich", inE ? "Gleich d: D liegt in E." : "Ungleich d: D liegt nicht in E.", `${tn(val)}${inE ? "=" : "\\neq"}${tn(d)}\\ \\Rightarrow\\ D${inE ? "\\in" : "\\notin"} E`),
    ]), hintRetry: `Erstes Produkt: $${tp(coef[0])}\\cdot ${tp(D[0])}=${tn(coef[0] * D[0])}$. Rechne die beiden anderen dazu und vergleiche mit $${tn(d)}$.` });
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
/** Zweiter Tipp zum Stützpunkt: zwei Koordinaten so wählen, dass die dritte ganzzahlig wird (Werte des Antwortpunkts meiden) */
function kpPointRetry(E: Pl, avoid: readonly number[]): string {
  const i = E.n.findIndex((x) => x !== 0);
  const a = E.n[i];
  const [j, k] = [0, 1, 2].filter((x) => x !== i);
  const vals = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8, 9, -9, 10, -10, 11, -11, 12, -12];
  const term = (c: number, v: number): string => (v === 0 ? "" : `${c < 0 ? "-" : "+"}${tp(Math.abs(c))}\\cdot ${tp(v)}`);
  for (const xj of vals) for (const xk of vals) {
    if (avoid.includes(xj) || avoid.includes(xk)) continue;
    if ((E.d - E.n[j] * xj - E.n[k] * xk) % a !== 0) continue;
    const sign = a < 0 ? " Achte auf das Vorzeichen." : "";
    return `Setze $${AXT[j]}=${tp(xj)}$ und $${AXT[k]}=${tp(xk)}$: Dann steht $${tn(a)}\\cdot ${AXT[i]}${term(E.n[j], xj)}${term(E.n[k], xk)}=${tn(E.d)}$.${sign}`;
  }
  return `Setze zwei Koordinaten frei und wähle sie so, dass die rechte Seite durch $${tn(a)}$ teilbar ist.`;
}
function kpGen(rng: Rng, level: 1 | 2 | 3): Draft | null {
  if (level === 1) {
    const i = pick(rng, [0, 1, 2]);
    const c = pick(rng, [-8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8]);
    const a = pick(rng, [1, 1, 2, 3, 4, -1, -2]);
    const E: Pl = { n: mulV(E_AX[i], a), d: a * c };
    const P = mulV(E_AX[i], c), [j, k] = [0, 1, 2].filter((x) => x !== i);
    const u = E_AX[j], w = E_AX[k];
    const s1 = { ...step("Gib eine Parametergleichung von E an.", [mt(texPl(E)), kpPlane(P, u, w)], `Vor ${AX[i]} steht die Zahl ${tn(Math.abs(a))}. Welche zwei Richtungen ändern den Wert dieser Koordinate nicht?`, `$E\\colon\\ \\vec{x}=${texVec(P)}+r\\cdot ${texVec(u)}+s\\cdot ${texVec(w)}$`, kpWorked(E, P, u, w)), hintRetry: `Auf der ${AX[i]}-Achse gilt $${tn(a)}\\cdot ${AXT[i]}=${tn(E.d)}$. Welche Koordinate hat dann dein Stützpunkt?` };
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
    const s1 = { ...step("Gib eine Parametergleichung von E an.", [mt(texPl(E)), kpPlane(sp, u, w)], `Vor den anderen Variablen stehen ${tn(Math.abs(a))} und ${tn(Math.abs(b))}. Welche Richtung passt zur fehlenden ${AX[k]}-Achse, welche muss senkrecht zu $\\vec{n}$ sein?`, `$E\\colon\\ \\vec{x}=${texVec(sp)}+r\\cdot ${texVec(u)}+s\\cdot ${texVec(w)}$`, kpWorked(E, sp, u, w)), hintRetry: `Für den Stützpunkt setze $${AXT[j]}=0$ und $${AXT[k]}=0$, dann bleibt $${tn(a)}\\cdot ${AXT[i]}=${tn(E.d)}$. Welche Koordinate hat er dann?` };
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
  const s1 = { ...step("Gib einen Punkt von E als Ortsvektor an.", [mt(texPl(E)), vecInput(par.p, { lead: "\\vec{p}=", rule: { is: "onPlane", p: [...par.p], u: [...par.u], w: [...par.w] } })], "Wähle 2 der 3 Koordinaten frei. Welche wählst du, damit die dritte ganzzahlig wird?", `z. B. p = ${vT(par.p)}`, [
    W("Punkt wählen", "Zwei Koordinaten frei wählen, die dritte aus der Gleichung berechnen.", `\\begin{aligned}&${texPl(E)}\\\\&${texDotBr(E.n, par.p)}=${tn(E.d)}\\end{aligned}`),
  ]), hintRetry: kpPointRetry(E, par.p) };
  const s2 = { ...step("Gib eine Parametergleichung von E an.", [mt(texPl(E)), kpPlane(par.p, par.u, par.w)], `$\\vec{n}=${texVec(E.n)}$. Welche einfache Wahl für $\\vec{u}$ erfüllt $\\vec{n}\\cdot\\vec{u}=0$ mit ganzen Zahlen?`, `$E\\colon\\ \\vec{x}=${texVec(par.p)}+r\\cdot ${texVec(par.u)}+s\\cdot ${texVec(par.w)}$`, kpWorked(E, par.p, par.u, par.w)), hintRetry: `Nimm den Stützpunkt aus dem letzten Schritt. Für eine Richtung muss $${texLhsV(E.n, ["u_1", "u_2", "u_3"])}=0$ gelten.` };
  return { intro: [], steps: [s1, s2], context: "kp3" };
}
reg("ebene-umf-koord-zu-par", (r) => kpGen(r, 1), (r) => kpGen(r, 2), (r) => kpGen(r, 3));
void onPl; void _gcdWrongs; void nf; void addV; void ptInput; void fracParts; void pT;
