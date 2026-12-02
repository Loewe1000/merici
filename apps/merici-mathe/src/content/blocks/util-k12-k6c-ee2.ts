// Jahrgang 12/13 · Kapitel 6.5 (Datei k12-k6c): ebene-lage-schnittgerade-par-koord, ebene-lage-schnittgerade-par-par, ebene-lage-schnittgerade-angeben.
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.5.

import type { BlockDef, Content, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  W, regIn, glInput, vecInput, texVec, texPl, texCross, texDotBr, mt, mx, text, tn, tp, cl, fm, pick, coin, randInt, randV, step, shuffle,
  addV, subV, mulV, dotV, crossV, isZeroV, gcdV, onPl, onPlane, rankOf, isCollinear, primitivePl, plFromNormal, plFromParam, paramOf, retry, txtPl, planeVsPlane, makePlanePair, lineGiven, type Pl, type V3,
} from "./util-k12-k6";
import { nf, mixChoice, vT } from "./util-k12-k6a";
import { kgSame, dotMis, dotEq, kgInput2 } from "./util-k12-k6c";

export const ee2Blocks: BlockDef[] = [];
const reg = regIn(ee2Blocks);

const orthoVecs = (n: readonly number[], m: number): V3[] => {
  const out: V3[] = [];
  for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) for (let c = -m; c <= m; c++) if ((a || b || c) && a * n[0] + b * n[1] + c * n[2] === 0) out.push([a, b, c]);
  return out;
};
const gcdI = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdI(b, a % b));
/** a + b·v als TeX (b = 0: nur a; a = 0: nur b·v) */
const aPlusB = (a: number, b: number, v: string): string => {
  const bt = b === 0 ? "" : `${Math.abs(b) === 1 ? "" : tn(Math.abs(b))}${v}`;
  if (b === 0) return tn(a);
  if (a === 0) return `${b < 0 ? "-" : ""}${bt}`;
  return `${tn(a)}${b < 0 ? "-" : "+"}${bt}`;
};
/** p + r·a + s·b als Koordinate (TeX) */
const lin2 = (p: number, a: number, b: number, rn: string, sn: string): string => {
  const term = (c: number, v: string) => (c === 0 ? "" : `${c < 0 ? "-" : "+"}${Math.abs(c) === 1 ? "" : tn(Math.abs(c))}${v}`);
  const s = `${p === 0 ? "" : tn(p)}${term(a, rn)}${term(b, sn)}`;
  return s === "" ? "0" : s.startsWith("+") ? s.slice(1) : s;
};
/** α r + β s + γ (Koeffizient 1 und 0 entfallen) */
const abg = (al: number, be: number, ga: number, rn: string, sn: string): string => {
  const term = (c: number, v: string) => (c === 0 ? "" : `${c < 0 ? "-" : "+"}${Math.abs(c) === 1 ? "" : tn(Math.abs(c))}${v}`);
  const s = `${term(al, rn)}${term(be, sn)}${ga === 0 ? "" : `${ga < 0 ? "-" : "+"}${tn(Math.abs(ga))}`}`;
  return s === "" ? "0" : s.startsWith("+") ? s.slice(1) : s;
};

// ===========================================================================
// Gemeinsamer Kern: Parameterebene (p, a, b) gegen Koordinatengleichung E

interface Par { p: V3; a: V3; b: V3 }
interface PK { al: number; be: number; ga: number; rel: "schneidet" | "parallel" | "identisch"; line?: { p: V3; u: V3; solved: "r" | "s"; c0: number; c1: number } }
function pkEval(P: Par, E: Pl): PK {
  const r = pkEval0(P, E);
  if (r.line) { const { p, u } = r.line; if (!onPl(E, p) || Math.abs(dotV(E.n, u)) > 1e-9 || !onPlane({ p: P.p, u: P.a, w: P.b }, p) || rankOf([u, P.a, P.b]) !== 2 || isZeroV(u)) return { ...r, line: undefined }; }
  return r;
}
function pkEval0(P: Par, E: Pl): PK {
  const al = dotV(E.n, P.a), be = dotV(E.n, P.b), ga = dotV(E.n, P.p);
  if (al === 0 && be === 0) return { al, be, ga, rel: ga === E.d ? "identisch" : "parallel" };
  const rhs = E.d - ga;
  const bySecond = be !== 0 && al % be === 0 && rhs % be === 0 && (Math.abs(be) === 1 || Math.abs(al) !== 1);
  const byFirst = al !== 0 && be % al === 0 && rhs % al === 0;
  if (bySecond) {
    const c0 = rhs / be, c1 = -al / be;
    return { al, be, ga, rel: "schneidet", line: { p: addV(P.p, mulV(P.b, c0)), u: addV(P.a, mulV(P.b, c1)), solved: "s", c0, c1 } };
  }
  if (byFirst) {
    const c0 = rhs / al, c1 = -be / al;
    return { al, be, ga, rel: "schneidet", line: { p: addV(P.p, mulV(P.a, c0)), u: addV(P.b, mulV(P.a, c1)), solved: "r", c0, c1 } };
  }
  return { al, be, ga, rel: "schneidet" };
}
/** Lösungswegzeilen: allgemeinen Punkt einsetzen, zusammenfassen, auflösen */
function pkWorked(P: Par, E: Pl, k: PK, pn: [string, string], planeName: string, kgName: string, level: "subst" | "all") {
  const [rn, sn] = pn;
  const out: ReturnType<typeof W>[] = [];
  out.push(W("Allgemeiner Punkt", `Jeder Punkt von ${planeName} hat die Koordinaten:`, `\\begin{aligned}x_1&=${lin2(P.p[0], P.a[0], P.b[0], rn, sn)}\\\\x_2&=${lin2(P.p[1], P.a[1], P.b[1], rn, sn)}\\\\x_3&=${lin2(P.p[2], P.a[2], P.b[2], rn, sn)}\\end{aligned}`));
  const partRows = [0, 1, 2].filter((i) => E.n[i] !== 0).map((i, q) => `${q > 0 && E.n[i] > 0 ? "+" : ""}${E.n[i] === 1 ? "" : E.n[i] === -1 ? "-" : `${tn(E.n[i])}\\cdot `}\\left(${lin2(P.p[i], P.a[i], P.b[i], rn, sn)}\\right)`);
  const rowsTex = partRows.map((x, q) => `&${x}${q === partRows.length - 1 ? `=${tn(E.d)}` : ""}`).join("\\\\");
  out.push(W("In die Gleichung einsetzen", `Die Koordinaten in ${kgName} einsetzen und zusammenfassen.`, `\\begin{aligned}${rowsTex}\\\\&${abg(k.al, k.be, k.ga, rn, sn)}=${tn(E.d)}\\end{aligned}`));
  if (level === "all") return out;
  if (k.rel === "parallel") out.push(W("Auswerten", "Es bleibt eine falsche Aussage ohne r und s: kein gemeinsamer Punkt.", `\\begin{aligned}0&=${tn(E.d - k.ga)}\\ \\text{(falsch)}\\\\&\\Rightarrow\\ \\text{keine gemeinsamen Punkte}\\end{aligned}`));
  else if (k.rel === "identisch") out.push(W("Auswerten", "Es bleibt eine wahre Aussage ohne r und s: Alle Punkte erfüllen die Gleichung.", `\\begin{aligned}0&=0\\ \\text{(wahr)}\\\\&\\Rightarrow\\ \\text{identisch}\\end{aligned}`));
  else if (k.line) {
    const { solved, c0, c1, p, u } = k.line;
    const [v, w] = solved === "s" ? [sn, rn] : [rn, sn];
    const vec = solved === "s" ? P.b : P.a;
    const other = solved === "s" ? P.a : P.b;
    out.push(W("Nach einem Parameter auflösen", `Die Gleichung nach ${v} auflösen; ${w} ist frei wählbar (${w} = t).`, `\\begin{aligned}${v}&=${aPlusB(c0, c1, "t")}\\end{aligned}`));
    out.push(W("Zurück in die Ebene einsetzen", `Beide Parameter in ${planeName} einsetzen und nach Stützvektor und t sortieren.`, `\\begin{aligned}\\vec{x}&=${texVec(P.p)}+t\\cdot ${texVec(other)}+\\left(${aPlusB(c0, c1, "t")}\\right)\\cdot ${texVec(vec)}\\\\&=${texVec(p)}+t\\cdot ${texVec(u)}\\end{aligned}`));
  }
  return out;
}
const lineLabel = "g";
/** Ebene in Parameterform (zwei Zeilen); ohne Stützvektor, wenn p = o */
const planeG = (name: string, P: Par, pars: [string, string] = ["r", "s"]): Content =>
  isZeroV(P.p)
    ? mt(`${name}\\colon\\ \\vec{x}=${pars[0]}\\cdot ${texVec(P.a)}+${pars[1]}\\cdot ${texVec(P.b)}`)
    : mt(`\\begin{aligned}${name}\\colon\\ \\vec{x}&=${texVec(P.p)}\\\\&\\quad+${pars[0]}\\cdot ${texVec(P.a)}+${pars[1]}\\cdot ${texVec(P.b)}\\end{aligned}`);
/** α r + β s + γ als Text */
const txtAbg = (al: number, be: number, ga: number, rn: string, sn: string): string => {
  const t = (c: number, v: string) => (c === 0 ? "" : ` ${c < 0 ? "−" : "+"} ${Math.abs(c) === 1 ? "" : fm(Math.abs(c))}${v}`);
  const x = `${t(al, rn)}${t(be, sn)}${ga === 0 ? "" : ` ${ga < 0 ? "−" : "+"} ${fm(Math.abs(ga))}`}`.trim();
  return x === "" ? "0" : x.startsWith("+ ") ? x.slice(2) : x.startsWith("− ") ? `−${x.slice(2)}` : x;
};
function lineStep(inst: string, given: Content[], k: PK, worked: ReturnType<typeof W>[], _d: number, pars: [string, string] = ["r", "s"]) {
  const { p, u } = k.line!;
  const free = k.line!.solved === "s" ? pars[0] : pars[1];
  const st = step(inst, [...given, glInput(lineLabel, p, u, { line: { of: { p, u } } })], `In deiner Gleichung ist ${free} frei wählbar. Setze ${free} = t: Welchen Punkt liefert t = 0?`, `$g\\colon\\ \\vec{x}=${texVec(p)}+t\\cdot ${texVec(u)}$`, worked);
  st.hintRetry = `Für den Stützpunkt setzt du ${free} = 0 in deine Gleichung ein. Die Richtung der Geraden steht senkrecht auf beiden Normalenvektoren.`;
  return st;
}

// ===========================================================================
// 7. ebene-lage-schnittgerade-par-koord

const OPT_K = "keine gemeinsamen Punkte", OPT_I = "identisch", OPT_S = "Schnittgerade";
function lageStep(rng: Rng, rel: PK["rel"], given: Content[], worked: ReturnType<typeof W>[], planes: [string, string], E: Pl) {
  const msgOf = (opt: string): string => {
    if (rel === "schneidet") return opt === OPT_K ? "Die Gleichung enthält noch r oder s und lässt sich erfüllen: Es gibt gemeinsame Punkte." : `Es bleibt eine Bedingung für r und s übrig: Nicht jeder Punkt von ${planes[0]} liegt in ${planes[1]}.`;
    if (rel === "parallel") return opt === OPT_I ? "Die Gleichung ergibt eine falsche Aussage (0 = Zahl ≠ 0): Es gibt keinen gemeinsamen Punkt, die Ebenen sind nicht identisch." : "Die Gleichung ergibt eine falsche Aussage (0 = Zahl ≠ 0): Es gibt keinen gemeinsamen Punkt, also auch keine Schnittgerade.";
    return opt === OPT_K ? "Die Gleichung ergibt 0 = 0: Sie ist für alle r und s erfüllt, es gibt also gemeinsame Punkte." : "Die Gleichung ergibt 0 = 0: Sie ist für alle r und s erfüllt, die Ebenen sind identisch (nicht nur eine Gerade).";
  };
  const right = rel === "schneidet" ? OPT_S : rel === "parallel" ? OPT_K : OPT_I;
  const ch = mixChoice(rng, { text: right }, [OPT_K, OPT_I, OPT_S].filter((o) => o !== right).map((o) => ({ text: o, message: msgOf(o), next: "Fasse die Gleichung in r und s zusammen und prüfe, ob r und s noch vorkommen." })));
  const idxS = (ch as Extract<Content, { t: "choice" }>).options.indexOf(OPT_S);
  return { st: step("Was ergibt sich für den Schnitt von E₁ und E₂?", [...given, ch], `Fasse deine Gleichung aus Schritt 1 mit $${texPl(E, "E_2")}$ zusammen. Bleiben $r$ und $s$, oder heben sich alle Glieder auf?`, right, worked), idxS };
}
function pkGen(rng: Rng, level: 1 | 2 | 3, rel: PK["rel"]): { P: Par; E: Pl; k: PK } | null {
  const p: V3 = level === 3 ? [0, 0, 0] : randV(rng, -3, 4);
  const a = level === 1 ? randV(rng, -2, 2, { minZeros: 1 }) : randV(rng, -3, 3, { maxZeros: 1 });
  const b = level === 1 ? randV(rng, -2, 2, { minZeros: 1 }) : randV(rng, -3, 3, { maxZeros: 1 });
  if (isZeroV(a) || isZeroV(b) || isZeroV(crossV(a, b))) return null;
  const P: Par = { p, a, b };
  let n: V3;
  if (rel === "schneidet") n = randV(rng, -3, 3, { maxZeros: 1 });
  else {
    const c = crossV(a, b);
    const g = gcdV(c) || 1;
    n = mulV(c, (coin(rng) ? 1 : -1) / g);
    if (n.some((x) => Math.abs(x) > 6)) return null;
  }
  if (isZeroV(n)) return null;
  const ga = dotV(n, p), al = dotV(n, a), be = dotV(n, b);
  let d: number;
  if (rel === "schneidet") {
    if (al === 0 && be === 0) return null;
    if (Math.abs(al) !== 1 && Math.abs(be) !== 1) return null;
    d = ga + al * randInt(rng, -2, 3) + be * randInt(rng, -2, 3);
  } else d = rel === "identisch" ? ga : ga + pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
  if (Math.abs(d) > 30) return null;
  const E: Pl = { n, d };
  const k = pkEval(P, E);
  if (k.rel !== rel || (rel === "schneidet" && !k.line)) return null;
  return { P, E, k };
}
function pkL(level: 1 | 2 | 3) {
  return (rng: Rng): Draft | null => {
    const rel = ((): PK["rel"] => { const x = rng(); return x < 0.65 ? "schneidet" : x < 0.85 ? "parallel" : "identisch"; })();
    let g: ReturnType<typeof pkGen> = null;
    for (let i = 0; i < 600 && !g; i++) g = pkGen(rng, level, rel);
    if (!g) return null;
    const { P, E, k } = g;
    const given: Content[] = [planeG("E_1", P), mt(texPl(E, "E_2"))];
    const wr = (v: readonly number[]) => dotMis(v, E.n);
    const s1 = step("Setze einen allgemeinen Punkt von E₁ in die Gleichung von E₂ ein und fasse zusammen.", [...given, mx().t("").gap(nf(k.al, wr(P.a), { width: 3 })).t("\\,r+").gap(nf(k.be, wr(P.b), { width: 3 })).t("\\,s+").gap(nf(k.ga, wr(P.p), { width: 3 })).t(`=${tn(E.d)}`).done("left")],
      `Der allgemeine Punkt ist $\\vec{p}+r\\vec{a}+s\\vec{b}$. Was ergibt $\\vec{p}=${texVec(P.p)}$ in $${texPl(E, "E_2")}$?`, `${txtAbg(k.al, k.be, k.ga, "r", "s")} = ${fm(E.d)}`, pkWorked(P, E, k, ["r", "s"], "E₁", "die Gleichung von E₂", "all"));
    const prodIdx = [0, 1, 2].find((i) => E.n[i] !== 0 && ![k.al, k.be, k.ga].includes(E.n[i] * P.p[i])) ?? [0, 1, 2].find((i) => E.n[i] !== 0)!;
    s1.hintRetry = `Rechne zuerst $\\left(${tn(E.n[prodIdx])}\\right)\\cdot\\left(${tn(P.p[prodIdx])}\\right)=${E.n[prodIdx] * P.p[prodIdx]}$. Verfahre mit den beiden anderen Komponenten genauso.`;
    const fullWorked = pkWorked(P, E, k, ["r", "s"], "E₁", "die Gleichung von E₂", "subst");
    const { st, idxS } = lageStep(rng, k.rel, given, fullWorked.slice(2), ["E₁", "E₂"], E);
    const steps = [s1, st];
    if (k.rel === "schneidet") {
      const s3 = lineStep("Gib eine Gleichung der Schnittgeraden g von E₁ und E₂ an.", given, k, fullWorked, E.d);
      s3.showIf = { step: 1, equals: [idxS] };
      steps.push(s3);
    }
    return { intro: [], steps, context: `pk${level}-${k.rel}` };
  };
}
reg("ebene-lage-schnittgerade-par-koord", pkL(1), pkL(2), pkL(3));

// ===========================================================================
// 8. ebene-lage-schnittgerade-par-par

const primN = (n: readonly number[]): V3 => { const g = gcdV(n) || 1; const f = n.find((x) => x !== 0)! < 0 ? -1 : 1; return mulV(n, f / g); };
interface PP { E1: Pl; E2: Pl; P1: Par; P2: Par }
function ppGen(rng: Rng, level: 1 | 2, conv: 1 | 2 = 1): PP | null {
  const pr = makePlanePair(rng, "schneidet", { nMax: 3 });
  if (level === 1 && !(pr.E1.n.some((x) => x === 0))) return null;
  const q1 = paramOf(pr.E1, rng), q2 = paramOf(pr.E2, rng);
  const P1: Par = { p: q1.p, a: q1.u, b: q1.w }, P2: Par = { p: q2.p, a: q2.u, b: q2.w };
  const ok = (P: Par) => { const c = crossV(P.a, P.b); return c.every((x) => Math.abs(x) <= 12); };
  if (!ok(P1) || !ok(P2)) return null;
  const Pc = conv === 1 ? P1 : P2, Ps = conv === 1 ? P2 : P1;
  const nc = crossV(Pc.a, Pc.b);
  const k = pkEval(Ps, primitivePl({ n: nc, d: dotV(nc, Pc.p) }));
  if (k.rel !== "schneidet" || !k.line) return null;
  return { E1: pr.E1, E2: pr.E2, P1, P2 };
}
const pnames = (i: 1 | 2): [string, string] => (i === 1 ? ["r", "s"] : ["a", "b"]);
function convSteps(rng: Rng, conv: 1 | 2, pp: PP, level: number) {
  const Pc = conv === 1 ? pp.P1 : pp.P2, Ec = conv === 1 ? pp.E1 : pp.E2;
  const Ps = conv === 1 ? pp.P2 : pp.P1;
  const nc = crossV(Pc.a, Pc.b);
  const sol = primitivePl({ n: nc, d: dotV(nc, Pc.p) });
  const cn = conv === 1 ? "E_1" : "E_2", sn = conv === 1 ? "E_2" : "E_1";
  const cnt = conv === 1 ? "E₁" : "E₂", snt = conv === 1 ? "E₂" : "E₁";
  const given: Content[] = [planeG("E_1", pp.P1), planeG("E_2", pp.P2, ["a", "b"])];
  const pn = pnames(conv === 1 ? 2 : 1);
  const k = pkEval(Ps, sol);
  const s1 = step(`Gib einen Normalenvektor von ${cnt} an.`, [...given, vecInput(sol.n, { lead: "\\vec{n}=", rule: { is: "collinear", to: [...sol.n] } })], `Berechne $\\vec{u}\\times\\vec{w}$ für $\\vec{u}=${texVec(Pc.a)}$ und $\\vec{w}=${texVec(Pc.b)}$. Warum steht das Ergebnis auf beiden senkrecht?`, `n = ${vT(sol.n)}`, [
    W("Vektorprodukt", "Normalenvektor aus den beiden Spannvektoren.", `\\vec{n}=\\vec{u}\\times\\vec{w}=${texCross(Pc.a, Pc.b)}=${texVec(nc)}`),
    ...(gcdV(nc) > 1 || nc.find((x) => x !== 0)! < 0 ? [W("Vereinfachen", "Jeder Vielfache ist ein Normalenvektor; ein kleinerer Vektor rechnet sich leichter.", `${texVec(nc)}=${tp(nc.find((x) => x !== 0)! / sol.n.find((x) => x !== 0)!)}\\cdot ${texVec(sol.n)}`)] : []),
  ]);
  s1.hintRetry = `Rechne zuerst $\\left(${tn(Pc.a[1])}\\right)\\cdot\\left(${tn(Pc.b[2])}\\right)-\\left(${tn(Pc.a[2])}\\right)\\cdot\\left(${tn(Pc.b[1])}\\right)$ für die erste Komponente. Die anderen beiden Komponenten genauso.`;
  const s2 = step(`Gib die Koordinatengleichung von ${cnt} an.`, [...given, kgInput2(sol, kgSame(sol), { name: cn })], `Dein n aus Schritt 1 liefert die Koeffizienten. Welches d ergibt die Punktprobe mit $\\vec{p}=${texVec(Pc.p)}$?`, txtPl(sol), [
    W("Koordinatengleichung", "d aus dem Stützpunkt (n · p).", `\\begin{aligned}d&=\\vec{n}\\cdot\\vec{p}=${texDotBr(sol.n, Pc.p)}\\\\&=${tn(sol.d)}\\\\&\\Rightarrow\\ ${texPl(sol, cn)}\\end{aligned}`),
  ]);
  const wr = (v: readonly number[]) => dotMis(v, sol.n);
  const s3 = step(`Setze einen allgemeinen Punkt von ${snt} in die Gleichung von ${cnt} ein und fasse zusammen.`, [...given, mt(texPl(sol, cn)), mx().t("").gap(nf(k.al, wr(Ps.a), { width: 3 })).t(`\\,${pn[0]}+`).gap(nf(k.be, wr(Ps.b), { width: 3 })).t(`\\,${pn[1]}+`).gap(nf(k.ga, wr(Ps.p), { width: 3 })).t(`=${tn(sol.d)}`).done("left")],
    `$\\vec{p}=${texVec(Ps.p)}$ ist der Stützvektor von ${snt}. Welchen Beitrag liefern ${pn[0]} und ${pn[1]} zu ${cnt}?`, `${txtAbg(k.al, k.be, k.ga, pn[0], pn[1])} = ${fm(sol.d)}`, pkWorked(Ps, sol, k, pn, snt, `die Gleichung von ${cnt}`, "all"));
  const full = pkWorked(Ps, sol, k, pn, snt, `die Gleichung von ${cnt}`, "subst");
  const prodIdx3 = [0, 1, 2].find((i) => sol.n[i] !== 0 && ![k.al, k.be, k.ga].includes(sol.n[i] * Ps.p[i])) ?? [0, 1, 2].find((i) => sol.n[i] !== 0)!;
  s3.hintRetry = `Rechne zuerst $\\left(${tn(sol.n[prodIdx3])}\\right)\\cdot\\left(${tn(Ps.p[prodIdx3])}\\right)=${sol.n[prodIdx3] * Ps.p[prodIdx3]}$. Verfahre mit den beiden anderen Komponenten genauso.`;
  const s4 = lineStep("Gib eine Gleichung der Schnittgeraden g von E₁ und E₂ an.", given, k, full.slice(2), sol.d, pn);
  void Ec; void sn; void rng; void level;
  return { steps: [s1, s2, s3, s4], k, sol };
}
function ppL(level: 1 | 2) {
  return (rng: Rng): Draft | null => {
    const conv: 1 | 2 = level === 1 ? 1 : coin(rng) ? 1 : 2;
    const pp = ppGen(rng, level, conv);
    if (!pp) return null;
    const r = convSteps(rng, conv, pp, level);
    return { intro: [], steps: r.steps, context: `pp${level}-${conv}` };
  };
}
function ppL3(rng: Rng): Draft | null {
  const rel = ((): "identisch" | "parallel" | "schneidet" => { const x = rng(); return x < 0.4 ? "identisch" : x < 0.75 ? "parallel" : "schneidet"; })();
  for (let tries = 0; tries < 800; tries++) { const d = ppL3try(rng, rel); if (d) return d; }
  return null;
}
function ppL3try(rng: Rng, rel: "identisch" | "parallel" | "schneidet"): Draft | null {
  const base = ppGen(rng, 2, 1);
  if (!base) return null;
  const n1 = primN(crossV(base.P1.a, base.P1.b));
  const k = pick(rng, [2, 3, -2, -1, 3]);
  const d1 = dotV(n1, base.P1.p);
  let E3: Pl;
  if (rel === "identisch") E3 = { n: mulV(n1, k), d: cl(d1 * k) };
  else if (rel === "parallel") E3 = { n: mulV(n1, k), d: cl(d1 * k + pick(rng, [-4, -2, 2, 3, 4])) };
  else E3 = { n: randV(rng, -3, 3, { maxZeros: 1 }), d: randInt(rng, -8, 8) };
  if (isZeroV(E3.n) || E3.n.some((x) => Math.abs(x) > 12)) return null;
  const E1 = { n: n1, d: d1 };
  if (planeVsPlane(E1, E3).rel !== rel) return null;
  const kk = pkEval(base.P2, E3);
  if (kk.rel !== "schneidet" || !kk.line) return null;
  const given: Content[] = [planeG("E_1", base.P1), planeG("E_2", base.P2, ["a", "b"]), mt(texPl(E3, "E_3"))];
  const OPTS = ["identisch", "parallel, aber verschieden", "schneiden sich in einer Geraden"];
  const right = rel === "identisch" ? OPTS[0] : rel === "parallel" ? OPTS[1] : OPTS[2];
  const nc = crossV(base.P1.a, base.P1.b);
  const s1 = step("Wie liegen E₁ und E₃ zueinander?", [...given, mixChoice(rng, { text: right }, OPTS.filter((o) => o !== right).map((o) => ({ text: o, message: rel === "schneidet" ? "Die Normalenvektoren von E₁ und E₃ sind nicht kollinear: Die Ebenen sind nicht parallel." : o === OPTS[2] ? "Die Normalenvektoren sind kollinear: Die Ebenen sind parallel (oder identisch), sie schneiden sich nicht in einer Geraden." : rel === "identisch" ? "Mit demselben Faktor gilt auch für d: Die Ebenen sind identisch." : "Der Faktor der Normalenvektoren passt nicht zu d: Die Ebenen sind parallel, aber verschieden.", next: "Bestimme zuerst den Normalenvektor von E₁ und vergleiche ihn mit dem von E₃." })))], "Bestimme den Normalenvektor von E₁ mit dem Vektorprodukt und vergleiche mit E₃: kollinear? Dann entscheidet der Vergleich mit d.", right, [
    W("Normalenvektor von E₁", "Vektorprodukt der Spannvektoren.", `\\vec{n}_1=${texCross(base.P1.a, base.P1.b)}=${texVec(nc)}`),
    W("Vergleich mit E₃", rel === "schneidet" ? "n₃ ist kein Vielfaches von n₁: Die Ebenen schneiden sich." : "n₃ ist ein Vielfaches von n₁; d entscheidet.", rel === "schneidet" ? `${texVec(E3.n)}\\neq r\\cdot ${texVec(nc)}` : `${texVec(E3.n)}=${tp(k)}\\cdot ${texVec(n1)},\\quad ${tp(k)}\\cdot ${tp(d1)}=${tn(cl(k * d1))}${rel === "identisch" ? "=" : "\\neq"}${tn(E3.d)}`),
  ]);
  s1.hintRetry = `Multipliziere die beiden Spannvektoren von E₁ im Vektorprodukt; das ergibt einen Normalenvektor von E₁. Prüfe dann, ob $\\vec{n}_3=${texVec(E3.n)}$ ein Vielfaches davon ist.`;
  const wr = (v: readonly number[]) => dotMis(v, E3.n);
  const s2 = step("Setze einen allgemeinen Punkt von E₂ in die Gleichung von E₃ ein und fasse zusammen.", [...given, mx().t("").gap(nf(kk.al, wr(base.P2.a), { width: 3 })).t("\\,a+").gap(nf(kk.be, wr(base.P2.b), { width: 3 })).t("\\,b+").gap(nf(kk.ga, wr(base.P2.p), { width: 3 })).t(`=${tn(E3.d)}`).done("left")],
    `$\\vec{p}=${texVec(base.P2.p)}$ ist der Stützvektor von E₂. Welchen Beitrag liefern a und b zu E₃?`, `${txtAbg(kk.al, kk.be, kk.ga, "a", "b")} = ${fm(E3.d)}`, pkWorked(base.P2, E3, kk, ["a", "b"], "E₂", "die Gleichung von E₃", "all"));
  const prodIdx2 = [0, 1, 2].find((i) => E3.n[i] !== 0 && ![kk.al, kk.be, kk.ga].includes(E3.n[i] * base.P2.p[i])) ?? [0, 1, 2].find((i) => E3.n[i] !== 0)!;
  s2.hintRetry = `Rechne zuerst $\\left(${tn(E3.n[prodIdx2])}\\right)\\cdot\\left(${tn(base.P2.p[prodIdx2])}\\right)=${E3.n[prodIdx2] * base.P2.p[prodIdx2]}$. Verfahre mit den beiden anderen Komponenten genauso.`;
  const full = pkWorked(base.P2, E3, kk, ["a", "b"], "E₂", "die Gleichung von E₃", "subst");
  const s3 = lineStep("Gib eine Gleichung der Schnittgeraden g von E₂ und E₃ an.", given, kk, full.slice(2), E3.d, ["a", "b"]);
  return { intro: [], steps: [s1, s2, s3], context: `pp3-${rel}` };
}
reg("ebene-lage-schnittgerade-par-par", ppL(1), ppL(2), ppL3);

// ===========================================================================
// 9. ebene-lage-schnittgerade-angeben

function anGen(rng: Rng, level: 1 | 2 | 3): { p: V3; u: V3; E1: Pl; sol: Pl; n2: V3 } | null {
  let u: V3, p: V3;
  if (level === 1) {
    u = [0, 0, 0]; u[randInt(rng, 0, 2)] = pick(rng, [1, 1, -1]);
    p = randV(rng, -2, 3);
    p = p.map((x, i) => (u[i] !== 0 ? 0 : x)) as V3;
  } else if (level === 2) {
    u = randV(rng, -2, 2, { maxZeros: 1 }); if (isZeroV(u) || gcdV(u) !== 1) return null;
    p = [0, 0, 0];
  } else {
    u = randV(rng, -2, 2, { maxZeros: 1 }); if (isZeroV(u) || gcdV(u) !== 1) return null;
    p = randV(rng, -2, 3);
    if (isZeroV(p)) return null;
  }
  const c = orthoVecs(u, 3).filter((v) => gcdV(v) === 1 && v.find((x) => x !== 0)! > 0);
  if (c.length < 2) return null;
  const n1 = pick(rng, c), n2 = pick(rng, c);
  if (isZeroV(crossV(n1, n2))) return null;
  const E1: Pl = { n: n1, d: dotV(n1, p) };
  if (level === 3 && E1.d === 0) return null;
  if (Math.abs(E1.d) > 20) return null;
  const sol: Pl = { n: n2, d: dotV(n2, p) };
  if (dotV(n1, u) !== 0 || dotV(n2, u) !== 0 || isCollinear(n1, n2) || !onPl(E1, p) || !onPl(sol, p)) return null;
  return { p, u, E1, sol, n2 };
}
function anL(level: 1 | 2 | 3) {
  return (rng: Rng): Draft | null => {
    const g = anGen(rng, level);
    if (!g) return null;
    const { p, u, E1, sol, n2 } = g;
    const given: Content[] = [lineGiven("g", p, u), mt(texPl(E1, "E_1")), text("Die Ebene $E_1$ enthält die Gerade $g$.")];
    const s1 = step("Gib einen Normalenvektor einer zweiten Ebene E₂ an, die g enthält und nicht E₁ ist.", [...given, vecInput(n2, { lead: "\\vec{n}_2=", rule: { is: "orthogonal", to: [...u] }, not: [[...E1.n]] })], "Der Normalenvektor muss auf dem Richtungsvektor von g senkrecht stehen: n · u = 0. Er darf nicht zu E₁ gehören.", `z. B. n₂ = ${vT(n2)}`, [
      W("Bedingung", "Eine Ebene enthält g nur, wenn n senkrecht auf dem Richtungsvektor steht; Beispiel mit Probe.", dotEq("\\vec{n}_2\\cdot\\vec{u}", n2, u)),
    ]);
    const nz = u.map((c, i) => ({ c, i })).filter(({ c }) => c !== 0);
    const cond = nz.map(({ c, i }, q) => `${q === 0 ? (c < 0 ? "-" : "") : (c < 0 ? "-" : "+")}${Math.abs(c) === 1 ? "" : tn(Math.abs(c))}n_{2,${i + 1}}`).join("");
    s1.hintRetry = nz.length === 1
      ? `Die Bedingung lautet $${cond}=0$. Die Komponente $n_{2,${nz[0].i + 1}}$ ist also 0, die anderen beiden darfst du frei wählen (nicht beide 0 und nicht passend zu $E_1$).`
      : `Die Bedingung lautet $${cond}=0$. Wähle zwei Komponenten von $\\vec{n}_2$ selbst und bestimme die dritte so, dass die Gleichung stimmt; $\\vec{n}_2$ darf nicht zu $E_1$ gehören.`;
    const s2 = step("Gib die Koordinatengleichung einer Ebene E₂ an, die g enthält. E₁ und E₂ sollen sich in g schneiden.", [...given, kgInput2(sol, { is: "containsLine", p: [...p], u: [...u], differ: { n: [...E1.n], d: E1.d } }, { name: "E_2" })], `Dein n₂ aus Schritt 1 liefert die Koeffizienten. Welches d ergibt die Punktprobe mit $\\vec{p}=${texVec(p)}$?`, `z. B. ${txtPl(sol)}`, [
      W("Koeffizienten", "n₂ als Koeffizienten eintragen.", `\\vec{n}_2=${texVec(n2)}`),
      W("Konstante d", "Punktprobe mit dem Stützpunkt von g.", dotEq("d", n2, p)),
      W("Gleichung", "Koordinatengleichung von E₂.", texPl(sol, "E_2")),
    ]);
    return { intro: [], steps: [s1, s2], context: `an${level}` };
  };
}
reg("ebene-lage-schnittgerade-angeben", anL(1), anL(2), anL(3));

void subV; void plFromNormal; void plFromParam; void retry; void shuffle; void fm; void gcdI; void cl;
