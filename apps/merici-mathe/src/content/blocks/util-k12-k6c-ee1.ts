// Jahrgang 12/13 · Kapitel 6.5 (Datei k12-k6c): ebene-lage-ebenen-entscheiden, ebene-lage-schnittgerade-koord.
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.5.

import type { BlockDef, Content, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  W, regIn, glInput, vecInput, kgInput, texVec, texPl, texLhs, mt, mx, text, tn, tp, cl, fm, pick, coin, randInt, randV, step, shuffle, mulTex,
  addV, subV, mulV, dotV, crossV, isZeroV, gcdV, primitivePl, plFromNormal, retry, txtPl, factorOf, isCollinear, planeVsPlane, makePlanePair, classifyPlanePair, type Pl, type V3,
} from "./util-k12-k6";
import { randPl6, nf, ynFixed, mixChoice } from "./util-k12-k6a";
import { gcd } from "./util-k12-k6c";
import { taskFigs, twoPlanes, workedFigT } from "./util-k12-k6-skizze";

export const ee1Blocks: BlockDef[] = [];
const reg = regIn(ee1Blocks);

const XV = ["x_1", "x_2", "x_3"];
const SUB = ["₁", "₂", "₃"];
const orthoVecs = (n: readonly number[], m: number): V3[] => {
  const out: V3[] = [];
  for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) for (let c = -m; c <= m; c++) if ((a || b || c) && a * n[0] + b * n[1] + c * n[2] === 0) out.push([a, b, c]);
  return out;
};
const eqPair = (E1: Pl, E2: Pl): Content => mt(`\\begin{aligned}&${texPl(E1, "E_1")}\\\\&${texPl(E2, "E_2")}\\end{aligned}`);

// ===========================================================================
// 5. ebene-lage-ebenen-entscheiden

type ERel = "identisch" | "parallel" | "schneidet";
interface EP { E1: Pl; E2: Pl; rel: ERel; k: number | null }
const relOf = (E1: Pl, E2: Pl): ERel => { const r = planeVsPlane(E1, E2).rel; return classifyPlanePair(E1, E2) === r ? r : "schneidet" as ERel; };
const RELS: ERel[] = ["identisch", "parallel", "schneidet"];
const REL_OPTS = ["identisch", "parallel, aber verschieden", "schneiden sich in einer Geraden"];
const relIdx = (r: ERel): number => RELS.indexOf(r);
const pickRel = (rng: Rng, w: [number, number, number]): ERel => { const x = rng() * (w[0] + w[1] + w[2]); return x < w[0] ? "identisch" : x < w[0] + w[1] ? "parallel" : "schneidet"; };

/** Ebenenpaar mit Vielfachen: E2 = k·E1 (identisch), mit verschobenem d (parallel) oder mit verändertem Koeffizienten (schneidet) */
function pairMult(rng: Rng, rel: ERel, ks: number[]): EP | null {
  const E1 = randPl6(rng, { nMax: 3, zeros: 1, dLo: -12, dHi: 12 });
  const k = pick(rng, ks);
  let E2: Pl = { n: mulV(E1.n, k), d: cl(E1.d * k) };
  if (rel === "parallel") E2 = { n: E2.n, d: cl(E2.d + pick(rng, [-3, -2, -1, 1, 2, 3])) };
  if (rel === "schneidet") {
    if (coin(rng)) {
      const i = randInt(rng, 0, 2);
      const n = [...E2.n] as V3;
      n[i] = cl(n[i] + pick(rng, [-2, -1, 1, 2]));
      E2 = { n, d: E2.d };
    } else E2 = randPl6(rng, { nMax: 4, zeros: 1, dLo: -12, dHi: 12 });
  }
  if (E2.n.some((x) => Math.abs(x) > 9) || isZeroV(E2.n) || Math.abs(E2.d) > 36) return null;
  if (relOf(E1, E2) !== rel) return null;
  return { E1, E2, rel, k: rel === "schneidet" ? null : k };
}
/** wie pairMult, aber Faktor aus Brüchen (E1 = a·E0, E2 = b·E0, k = b/a) */
function pairFrac(rng: Rng, rel: ERel): EP | null {
  const E0 = randPl6(rng, { nMax: 3, zeros: 1, primitive: true, dLo: -9, dHi: 9 });
  const [a, b] = pick(rng, [[2, 1], [2, -1], [2, 3], [1, -2], [1, 3], [3, -1], [3, 1], [3, 2], [1, -1], [-2, 1]] as [number, number][]);
  const E1: Pl = { n: mulV(E0.n, a), d: cl(E0.d * a) };
  let E2: Pl = { n: mulV(E0.n, b), d: cl(E0.d * b) };
  if (rel === "parallel") E2 = { n: E2.n, d: cl(E2.d + pick(rng, [-3, -2, -1, 1, 2, 3])) };
  if (rel === "schneidet") {
    const i = randInt(rng, 0, 2);
    const n = [...E2.n] as V3;
    n[i] = cl(n[i] + pick(rng, [-2, -1, 1, 2]));
    E2 = { n, d: E2.d };
  }
  if (E2.n.some((x) => Math.abs(x) > 9) || isZeroV(E2.n) || Math.abs(E1.d) > 36 || Math.abs(E2.d) > 36) return null;
  if (relOf(E1, E2) !== rel) return null;
  return { E1, E2, rel, k: rel === "schneidet" ? null : b / a };
}
/** Paar mit fehlenden Variablen (ein oder zwei Koeffizienten ≠ 0) */
function pairMissing(rng: Rng, rel: ERel): EP | null {
  const sup = coin(rng) ? 1 : 2;
  const idx = shuffle(rng, [0, 1, 2]).slice(0, sup);
  const n: V3 = [0, 0, 0];
  idx.forEach((i) => { n[i] = pick(rng, [-3, -2, -1, 1, 2, 3]); });
  if (gcdV(n) !== 1 && coin(rng)) return null;
  const E1: Pl = { n, d: pick(rng, [-6, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8]) };
  const k = pick(rng, [2, 3, -1, -2]);
  let E2: Pl = { n: mulV(n, k), d: cl(E1.d * k) };
  if (rel === "parallel") E2 = { n: E2.n, d: cl(E2.d + pick(rng, [-3, -2, -1, 1, 2, 3])) };
  if (rel === "schneidet") {
    const m: V3 = [0, 0, 0];
    const idx2 = coin(rng) ? shuffle(rng, [0, 1, 2]).slice(0, 1 + randInt(rng, 0, 1)) : idx;
    idx2.forEach((i) => { m[i] = pick(rng, [-3, -2, -1, 1, 2, 3]); });
    E2 = { n: m, d: pick(rng, [-6, -3, -2, 1, 2, 3, 4, 6]) };
  }
  if (isZeroV(E2.n) || E2.n.some((x) => Math.abs(x) > 9)) return null;
  if (relOf(E1, E2) !== rel) return null;
  return { E1, E2, rel, k: rel === "schneidet" ? null : k };
}
const collinearOf = (E1: Pl, E2: Pl): boolean => isCollinear(E1.n, E2.n);

function enWorked(p: EP): ReturnType<typeof W>[] {
  const { E1, E2, k, rel } = p;
  const out: ReturnType<typeof W>[] = [];
  if (k !== null) {
    out.push(W("Normalenvektoren", "Die Normalenvektoren sind Vielfache voneinander.", `${texVec(E2.n)}=${mulTex(k, texVec(E1.n))}`));
    out.push(W("Konstante d", rel === "identisch" ? "Mit demselben Faktor gilt auch d₂ = k · d₁: Die Ebenen sind identisch." : "Mit demselben Faktor ergäbe sich ein anderes d₂: Die Ebenen sind parallel und verschieden.", rel === "identisch" ? `${tp(k)}\\cdot ${tp(E1.d)}=${tn(cl(k * E1.d))}=${tn(E2.d)}` : `${tp(k)}\\cdot ${tp(E1.d)}=${tn(cl(k * E1.d))}\\neq ${tn(E2.d)}`));
  } else {
    const i0 = E1.n.findIndex((x) => x !== 0);
    const j = [0, 1, 2].find((i) => E2.n[i] * E1.n[i0] !== E2.n[i0] * E1.n[i])!;
    const qT = (a: number, b: number): string => { const g = gcd(a, b) || 1; const n = (a * Math.sign(b)) / g, d = Math.abs(b) / g; return d === 1 ? tn(n) : `${n < 0 ? "-" : ""}\\frac{${Math.abs(n)}}{${d}}`; };
    const qX = (a: number, b: number): string => `$${qT(a, b)}$`;
    if (E2.n[i0] === 0) out.push(W("Normalenvektoren", `Die ${i0 + 1}. Komponente von n₁ ist ${fm(E1.n[i0])}, die von n₂ aber 0: Dann müsste k = 0 sein, und n₂ wäre der Nullvektor. Die Normalenvektoren sind nicht kollinear.`, `\\vec{n}_2\\neq 0\\cdot\\vec{n}_1`));
    else if (E1.n[j] === 0) out.push(W("Normalenvektoren", `Aus der ${i0 + 1}. Komponente folgt k = ${qX(E2.n[i0], E1.n[i0])}, aber die ${j + 1}. Komponente von n₁ ist 0, die von n₂ nicht: Dafür gibt es kein k. Die Normalenvektoren sind nicht kollinear.`, `${tn(E2.n[j])}\\neq k\\cdot 0=0`));
    else out.push(W("Normalenvektoren", `Aus der ${i0 + 1}. Komponente folgt k = ${qX(E2.n[i0], E1.n[i0])}, aus der ${j + 1}. Komponente k = ${qX(E2.n[j], E1.n[j])}: Die Faktoren sind verschieden, die Normalenvektoren sind nicht kollinear.`, `\\frac{${tn(E2.n[i0])}}{${tn(E1.n[i0])}}=${qT(E2.n[i0], E1.n[i0])}\\neq ${qT(E2.n[j], E1.n[j])}=\\frac{${tn(E2.n[j])}}{${tn(E1.n[j])}}`));
    out.push(W("Folgerung", "Nicht kollineare Normalenvektoren: Die Ebenen sind nicht parallel und schneiden sich in einer Geraden.", "E_1\\cap E_2=g"));
  }
  return out;
}
/** Kontrollbild im Lösungsweg (nur dort: die Lage ist im Bild ohne Rechnung zu sehen) */
function enFig(p: EP): ReturnType<typeof W>[] {
  const { E1, E2, rel } = p;
  const line = rel === "schneidet" ? (() => { const u = crossV(E1.n, E2.n); const k = [0, 1, 2].find((q) => u[q] !== 0)!; const sk = solveK(E1, E2, k); return sk ? { p: sk.p, u, label: "g" } : null; })() : null;
  const sc = twoPlanes(E1, E2, { tidy: true, same: rel === "identisch", ...(line ? { line } : {}) });
  return workedFigT("Kontrolle im Bild", rel === "identisch" ? "Beide Gleichungen beschreiben dieselbe Ebene; das Bild lässt sich drehen." : rel === "parallel" ? "Zwei parallele Ebenen ohne gemeinsamen Punkt; das Bild lässt sich drehen." : "Die Ebenen schneiden sich in der Geraden g; das Bild lässt sich drehen.", sc);
}
function relStep(rng: Rng, p: EP, given: Content[], row = 0): ReturnType<typeof step> {
  const { E1, E2, rel, k } = p;
  const right = relIdx(rel);
  const msgs: Record<number, { message: string; why: string; tag: string; rule: string }> = {};
  [0, 1, 2].filter((i) => i !== right).forEach((i) => {
    msgs[i] = {
      message: rel === "schneidet"
        ? "Die Normalenvektoren sind nicht kollinear: Die Ebenen sind nicht parallel."
        : i === 2
          ? "Die Normalenvektoren sind kollinear: Die Ebenen verlaufen parallel und schneiden sich nicht in einer Geraden."
          : rel === "identisch"
            ? "Mit demselben Faktor gilt auch d₂ = k · d₁: Die Ebenen fallen zusammen."
            : "Der Faktor der Normalenvektoren passt nicht zu d: Die Ebenen sind parallel, aber verschieden.",
      why: rel === "schneidet" ? "Nur kollineare Normalenvektoren ergeben parallele Ebenen." : "Kollineare Normalenvektoren bedeuten dieselbe Neigung; die rechte Seite entscheidet zwischen identisch und parallel.",
      tag: i === 2 ? "Schnittgerade" : "Lage",
      rule: "Kollineare Normalenvektoren: derselbe Faktor bei d ⇒ identisch, sonst parallel. Nicht kollinear ⇒ Schnittgerade.",
    };
  });
  void k;
  const st = step("Wie liegen E₁ und E₂ zueinander?", [...given, mixChoice(rng, { text: REL_OPTS[right] }, [0, 1, 2].filter((i) => i !== right).map((i) => ({ text: REL_OPTS[i], ...msgs[i], next: "Vergleiche zuerst die Normalenvektoren, dann d." })), row)], `Vergleiche $\\vec{n}_1=${texVec(E1.n)}$ und $\\vec{n}_2=${texVec(E2.n)}$: Sind sie Vielfache? Wenn ja, prüfe, ob $d_2$ zum selben Faktor passt.`, REL_OPTS[right], [...enWorked(p), ...enFig(p)]);
  const i0 = [0, 1, 2].find((i) => E1.n[i] !== 0)!;
  const ord = ["erste", "zweite", "dritte"][i0];
  const second = [0, 1, 2].filter((i) => i !== i0 && E1.n[i] !== 0).length > 0;
  st.hintRetry = second
    ? `Teile zuerst die ${ord} Komponente von $\\vec{n}_1$: $${tn(E2.n[i0])}$ durch $${tn(E1.n[i0])}$. Prüfe den Faktor auch an einer weiteren von null verschiedenen Komponente, dann $d_2$ gegen $d_1$.`
    : `Teile zuerst die ${ord} Komponente von $\\vec{n}_1$: $${tn(E2.n[i0])}$ durch $${tn(E1.n[i0])}$. Eine weitere von null verschiedene Komponente gibt es nicht, vergleiche deshalb gleich $d_2$ mit $d_1$.`;
  return st;
}
function colStep(p: EP, given: Content[]): ReturnType<typeof step> {
  const col = collinearOf(p.E1, p.E2);
  const st = step("Sind die Normalenvektoren n₁ und n₂ kollinear?", [...given, ynFixed(col, col ? "Alle Koeffizienten von E₂ gehen aus denen von E₁ mit demselben Faktor hervor: Die Normalenvektoren sind kollinear." : "Die Koeffizienten gehen nicht mit demselben Faktor ineinander über: Die Normalenvektoren sind nicht kollinear.", "Teile jeden Koeffizienten von E₂ durch den entsprechenden von E₁ und vergleiche.")],
    "Kollinear heißt: n₂ = k · n₁ mit einer Zahl k. Fehlt eine Variable, ist ihr Koeffizient 0.", col ? "ja" : "nein", enWorked(p).slice(0, 1));
  const i0 = p.E1.n.findIndex((x) => x !== 0);
  const ord = ["erste", "zweite", "dritte"][i0];
  const others = [0, 1, 2].filter((i) => i !== i0 && p.E1.n[i] !== 0).length > 0;
  st.hintRetry = others
    ? `Vergleiche zuerst die ${ord} Komponente: $${p.E2.n[i0]}$ durch $${p.E1.n[i0]}$. Prüfe dann, ob derselbe Faktor auch bei den anderen von null verschiedenen Komponenten passt.`
    : `Vergleiche zuerst die ${ord} Komponente: $${p.E2.n[i0]}$ durch $${p.E1.n[i0]}$. Bei den anderen Komponenten ist $\\vec{n}_1$ null, dort muss auch $\\vec{n}_2$ null sein.`;
  return st;
}
function enL1(rng: Rng): Draft | null {
  const rel = pickRel(rng, [35, 35, 30]);
  const p = pairMult(rng, rel, [2, 3, -1, 2, 3]);
  if (!p) return null;
  const given = [eqPair(p.E1, p.E2)];
  return { intro: [], steps: [colStep(p, given), relStep(rng, p, given, 0)], context: `en1-${rel}` };
}
function enL2(rng: Rng): Draft | null {
  const rel = pickRel(rng, [30, 40, 30]);
  const p = pairFrac(rng, rel);
  if (!p) return null;
  const given = [eqPair(p.E1, p.E2)];
  const s1 = colStep(p, given);
  const steps = [s1];
  {
    const k = p.k ?? 1;
    const wr: [number, string][] = [];
    const inv = 1 / k;
    if (Math.abs(inv * 100 - Math.round(inv * 100)) < 1e-9 && Math.abs(inv - k) > 1e-9) wr.push([cl(inv), "Das ist der Kehrwert: Gesucht ist k mit n₂ = k · n₁, also n₂-Komponente geteilt durch n₁-Komponente."]);
    if (Math.abs(k) !== 1) wr.push([-k, "Prüfe das Vorzeichen des Faktors."]);
    const s2 = step("Mit welchem Faktor k gilt n₂ = k · n₁?", [...given, mx().t("k=").gap(nf(k, wr, { width: 3 })).done("left")], "Teile eine Komponente von n₂ durch die entsprechende Komponente von n₁ (nicht durch 0).", `k = ${fm(k)}`, enWorked(p).slice(0, 1));
    s2.showIf = { step: 0, equals: [0] };
    steps.push(s2);
  }
  steps.push(relStep(rng, p, given));
  return { intro: [], steps, context: `en2-${rel}` };
}
function enL3(rng: Rng): Draft | null {
  const r0 = pickRel(rng, [1, 1, 1]);
  let r1 = pickRel(rng, [1, 1, 1]);
  if (r1 === r0) r1 = RELS[(RELS.indexOf(r0) + 1 + randInt(rng, 0, 1)) % 3];
  const r2 = pickRel(rng, [1, 1, 1]);
  const rels = shuffle(rng, [r0, r1, r2]);
  const ps: EP[] = [];
  for (const r of rels) { const p = pairMissing(rng, r); if (!p) return null; ps.push(p); }
  const steps = ps.map((p, i) => {
    const s = relStep(rng, p, [text(`Paar ${i + 1}:`), eqPair(p.E1, p.E2)]);
    s.instruction = `Wie liegen E₁ und E₂ im Paar ${i + 1} zueinander?`;
    return s;
  });
  steps[0].hint = "Fehlende Variablen zählen als Koeffizient 0. Sind die Normalenvektoren kollinear, entscheidet der Vergleich mit d; sind sie es nicht, schneiden sich die Ebenen.";
  return { intro: [], steps, context: `en3-${rels.join("")}` };
}
reg("ebene-lage-ebenen-entscheiden", enL1, enL2, enL3);

// ===========================================================================
// 6. ebene-lage-schnittgerade-koord

/** Summe c₁x₁ + … mit der Koordinate k durch t ersetzt (TeX) */
const withT = (n: readonly number[], k: number): string => texLhs(n, XV.map((v, i) => (i === k ? "t" : v)));
const subsEq = (n: readonly number[], d: number, k: number, name: string): string => `\\text{${name}}\\colon\\ ${withT(n, k)}=${tn(d)}`;
/** a + b·t als TeX (b = 0: nur a; a = 0: nur b·t) */
const aPlusBt = (a: number, b: number): string => {
  const bt = b === 0 ? "" : `${b < 0 ? "-" : ""}${Math.abs(b) === 1 ? "" : tn(Math.abs(b))}t`;
  if (b === 0) return tn(a);
  if (a === 0) return bt;
  return `${tn(a)}${b < 0 ? "-" : "+"}${bt.replace(/^-/, "")}`;
};
const bTplusA = (a: number, b: number): string => {
  const bt = b === 0 ? "" : `${b < 0 ? "-" : ""}${Math.abs(b) === 1 ? "" : tn(Math.abs(b))}t`;
  if (b === 0) return tn(a);
  if (a === 0) return bt;
  return `${bt}${a < 0 ? "-" : "+"}${tn(Math.abs(a))}`;
};
interface SG { E1: Pl; E2: Pl; k: number; p: V3; u: V3 }
/** Parametrisierung mit x_k = t: Stützvektor (p_k = 0) und Richtung (u_k = 1); null, wenn nicht lösbar */
function solveK(E1: Pl, E2: Pl, k: number): { p: V3; u: V3; det: number; R: number[] } | null {
  const [i, j] = [0, 1, 2].filter((x) => x !== k);
  const det = E1.n[i] * E2.n[j] - E1.n[j] * E2.n[i];
  if (det === 0) return null;
  const R0 = E1.d * E2.n[j] - E2.d * E1.n[j], R1 = -E1.n[k] * E2.n[j] + E2.n[k] * E1.n[j];
  const S0 = E1.n[i] * E2.d - E2.n[i] * E1.d, S1 = -E1.n[i] * E2.n[k] + E2.n[i] * E1.n[k];
  const p: V3 = [0, 0, 0], u: V3 = [0, 0, 0];
  p[i] = R0 / det; u[i] = R1 / det; p[j] = S0 / det; u[j] = S1 / det; u[k] = 1;
  return { p: p.map((x) => cl(x)) as V3, u: u.map((x) => cl(x)) as V3, det, R: [R0, R1, S0, S1] };
}
const halfInt = (x: number): boolean => Math.abs(x * 2 - Math.round(x * 2)) < 1e-9;
/** Gegenprobe: g liegt in beiden Ebenen (n·p = d, n·u = 0) */
const sgOk = (s: SG): boolean => [s.E1, s.E2].every((E) => Math.abs(dotV(E.n, s.p) - E.d) < 1e-9 && Math.abs(dotV(E.n, s.u)) < 1e-9) && Math.abs(s.u[s.k] - 1) < 1e-9 && Math.abs(s.p[s.k]) < 1e-9;
function sgGl(sol: SG): ReturnType<typeof glInput> {
  return glInput("g", sol.p, sol.u, { line: { of: { p: sol.p, u: sol.u } } });
}
function sgWorked(sol: SG, level: number): ReturnType<typeof W>[] {
  const { E1, E2, k, p, u } = sol;
  const sk = solveK(E1, E2, k)!;
  const [i, j] = [0, 1, 2].filter((x) => x !== k);
  const out: ReturnType<typeof W>[] = [];
  out.push(W(`x${SUB[k]} = t einsetzen`, `Die Koordinate x${SUB[k]} wird zum Parameter t.`, `\\begin{aligned}${subsEq(E1.n, E1.d, k, "I")}\\\\${subsEq(E2.n, E2.d, k, "II")}\\end{aligned}`));
  if (level === 1) {
    out.push(W("Nach den anderen Koordinaten auflösen", "Jede Gleichung enthält nur eine der beiden anderen Koordinaten.", `\\begin{aligned}x_${i + 1}&=${aPlusBt(p[i], u[i])}\\\\x_${j + 1}&=${aPlusBt(p[j], u[j])}\\end{aligned}`));
  } else {
    const { det, R } = sk;
    const dx = (v: number) => (det === 1 ? `x_${v}` : det === -1 ? `-x_${v}` : `${tn(det)}\\,x_${v}`);
    const idet = dx(i + 1), jdet = dx(j + 1);
    out.push(W(`x${SUB[j]} eliminieren`, `Die Gleichungen so kombinieren, dass x${SUB[j]} wegfällt (x${SUB[k]} = t steht auf der rechten Seite), dann nach x${SUB[i]} auflösen.`, `\\begin{aligned}${idet}&=${bTplusA(R[0], R[1])}\\\\x_${i + 1}&=${aPlusBt(p[i], u[i])}\\end{aligned}`));
    out.push(W(`x${SUB[i]} eliminieren`, `Die Gleichungen so kombinieren, dass x${SUB[i]} wegfällt, dann nach x${SUB[j]} auflösen.`, `\\begin{aligned}${jdet}&=${bTplusA(R[2], R[3])}\\\\x_${j + 1}&=${aPlusBt(p[j], u[j])}\\end{aligned}`));
  }
  out.push(W("Geradengleichung", `Mit x${SUB[k]} = t ergibt sich die Gerade.`, `g\\colon\\ \\vec{x}=${texVec(p)}+t\\cdot ${texVec(u)}`));
  return out;
}
function sgStepsLow(sol: SG, level: number): ReturnType<typeof step>[] {
  const { E1, E2, k, p, u } = sol;
  const [i, j] = [0, 1, 2].filter((x) => x !== k);
  // Bild: die beiden Ebenen und ihre Schnittgerade g (ohne Gleichung, ohne Achsenzahlen) – zählt nicht zum Fingerabdruck
  const sc = twoPlanes(E1, E2, { tidy: true, line: { p, u, label: "g" } });
  const fg = sc ? taskFigs(sc) : [];
  const given: Content[] = [mt(`\\begin{aligned}&${texPl(E1, "E_1")}\\\\&${texPl(E2, "E_2")}\\end{aligned}`), ...fg, text(`Setze $x_${k + 1}=t$.`)];
  const wrongsFor = (v: number, c: number): [number, string][] => {
    const out: [number, string][] = [];
    if (c !== 0) out.push([-c, "Prüfe die Vorzeichen beim Umstellen: Wird ein Summand auf die andere Seite gebracht, wechselt sein Vorzeichen."]);
    void v;
    return out;
  };
  const worked = sgWorked(sol, level);
  const row = (idx: number) => {
    const f = mx().t(`x_${idx + 1}=`);
    if (level === 1) f.gap(nf(p[idx], wrongsFor(idx, p[idx]), { width: 3 })).t("+").gap(nf(u[idx], wrongsFor(idx, u[idx]), { width: 3 })).t("\\cdot t");
    else f.gap(nf(u[idx], wrongsFor(idx, u[idx]), { width: 3 })).t("\\cdot t+").gap(nf(p[idx], wrongsFor(idx, p[idx]), { width: 3 }));
    return f.done("left");
  };
  const res = (idx: number) => `x${SUB[idx]} = ${level === 1 ? `${fm(p[idx])} ${u[idx] < 0 ? "−" : "+"} ${fm(Math.abs(u[idx]))}·t` : `${fm(u[idx])}·t ${p[idx] < 0 ? "−" : "+"} ${fm(Math.abs(p[idx]))}`}`;
  const ask2 = step(`Drücke x${SUB[i]} und x${SUB[j]} durch t aus.`, [...given, row(i), row(j)], level === 1 ? `Setze x${SUB[k]} = t in die Gleichung ein, in der die Koordinate vorkommt, und löse nach ihr auf, für x${SUB[i]} und x${SUB[j]}.` : `Eliminiere jeweils die andere der beiden Koordinaten aus beiden Gleichungen (x${SUB[k]} = t) und löse nach x${SUB[i]} bzw. x${SUB[j]} auf.`, `${res(i)}, ${res(j)}`, worked.slice(0, level === 1 ? 2 : 3));
  ask2.hintRetry = level === 1
    ? `Mit $x_${k + 1}=t$ enthält die erste Gleichung nur noch $x_${i + 1}$ als Unbekannte. Stelle sie danach um, die zweite liefert $x_${j + 1}$.`
    : `Mit $x_${k + 1}=t$ sind $x_${i + 1}$ und $x_${j + 1}$ noch unbekannt. Enthält eine Gleichung nur eine davon, löse sie zuerst; sonst eliminiere $x_${j + 1}$.`;
  // das Bild nur im ersten Schritt (nicht dieselbe Skizze zweimal untereinander)
  const s3 = step("Gib eine Gleichung der Schnittgeraden g von E₁ und E₂ an.", [...given.filter((c) => !fg.includes(c)), sgGl(sol)], `Die Koordinate x${SUB[k]} ist t, die beiden anderen hast du in t ausgedrückt: Schreibe die drei Koordinaten als Stützvektor plus t mal Richtungsvektor.`, `$g\\colon\\ \\vec{x}=${texVec(p)}+t\\cdot ${texVec(u)}$`, worked, );
  s3.hintRetry = `Setze t auf null und nimm den entstehenden Punkt als Stützpunkt. Als Richtung trägst du die Koeffizienten von t ein.`;
  void E1; void E2;
  return [ask2, s3];
}
function sgL1(rng: Rng): Draft | null {
  const k = randInt(rng, 0, 2);
  const [i, j] = [0, 1, 2].filter((x) => x !== k);
  const u: V3 = [0, 0, 0]; u[k] = 1; u[i] = pick(rng, [-3, -2, -1, 1, 2, 3]); u[j] = pick(rng, [-3, -2, -1, 1, 2, 3]);
  const p: V3 = [0, 0, 0]; p[i] = randInt(rng, -3, 4); p[j] = randInt(rng, -3, 4);
  if (p[i] === 0 && p[j] === 0) return null;
  const n1: V3 = [0, 0, 0]; n1[i] = 1; n1[k] = -u[i];
  const n2: V3 = [0, 0, 0]; n2[j] = 1; n2[k] = -u[j];
  const sol: SG = { E1: { n: n1, d: p[i] }, E2: { n: n2, d: p[j] }, k, p, u };
  if (!sgOk(sol)) return null;
  return { intro: [], steps: sgStepsLow(sol, 1), context: `sg1-${k}` };
}
function sgL2(rng: Rng): Draft | null {
  const k = randInt(rng, 0, 2);
  const [i, j] = [0, 1, 2].filter((x) => x !== k);
  const u: V3 = [0, 0, 0]; u[k] = 1; u[i] = randInt(rng, -3, 3); u[j] = randInt(rng, -3, 3);
  const p: V3 = [0, 0, 0]; p[i] = randInt(rng, -3, 4); p[j] = randInt(rng, -3, 4);
  const cands = orthoVecs(u, 3).filter((v) => gcdV(v) === 1 && v.every((x) => Math.abs(x) <= 3) && v.filter((x) => x !== 0).length >= 2);
  if (cands.length < 2) return null;
  const n1 = pick(rng, cands), n2 = pick(rng, cands);
  if (isZeroV(crossV(n1, n2))) return null;
  if (n1.filter((x) => x !== 0).length + n2.filter((x) => x !== 0).length < 5) return null;
  const E1: Pl = { n: n1, d: dotV(n1, p) }, E2: Pl = { n: n2, d: dotV(n2, p) };
  const sk = solveK(E1, E2, k);
  if (!sk || sk.u.some((x, q) => Math.abs(x - u[q]) > 1e-9)) return null;
  const sol: SG = { E1, E2, k, p: sk.p, u: sk.u };
  if (!sgOk(sol)) return null;
  if (Math.abs(E1.d) > 24 || Math.abs(E2.d) > 24) return null;
  return { intro: [], steps: sgStepsLow(sol, 2), context: `sg2-${k}` };
}
function sgL3(rng: Rng): Draft | null {
  const k = randInt(rng, 0, 2);
  for (let tries = 0; tries < 400; tries++) {
    const n1 = randV(rng, -4, 4, { maxZeros: 1 }), n2 = randV(rng, -4, 4, { maxZeros: 1 });
    if (isZeroV(crossV(n1, n2)) || gcdV(n1) !== 1 || gcdV(n2) !== 1) continue;
    const d1 = randInt(rng, -9, 9), d2 = randInt(rng, -9, 9);
    if (d1 === 0 || d2 === 0) continue;
    const E1: Pl = { n: n1, d: d1 }, E2: Pl = { n: n2, d: d2 };
    const sk = solveK(E1, E2, k);
    if (!sk) continue;
    const all = [...sk.p, ...sk.u];
    if (!all.every(halfInt) || all.some((x) => Math.abs(x) > 5)) continue;
    const [i, j] = [0, 1, 2].filter((x) => x !== k);
    if (![sk.p[i], sk.p[j], sk.u[i], sk.u[j]].some((x) => !Number.isInteger(x))) continue;
    if (n1[k] === 0 || n2[k] === 0) continue;
    if (!sgOk({ E1, E2, k, p: sk.p, u: sk.u })) continue;
    return { intro: [], steps: sgStepsLow({ E1, E2, k, p: sk.p, u: sk.u }, 3), context: `sg3-${k}` };
  }
  return null;
}
reg("ebene-lage-schnittgerade-koord", sgL1, sgL2, sgL3);

void addV; void subV; void primitivePl; void plFromNormal; void retry; void txtPl; void factorOf; void makePlanePair; void kgInput; void vecInput; void gcd;
