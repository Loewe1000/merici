// Jahrgang 12/13 · Kapitel 6.5 (Datei k12-k6d): ebene-lage-aussagen (Gerade–Ebene und Ebene–Ebene).
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.5.

import type { BlockDef, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import { W, regIn, text, step, subV, addV, mulV, dotV, texPl, texVec, texLine, plFromNormal, makeLinePlane, makePlanePair, lineVsPlane, isCollinear, onPl, type Pl, type V3 } from "./util-k12-k6";
import { R, MSG, type Reasons } from "./util-k12-k6d-reasons";
import { fixedChoice, mixChoice, fm, shuffle, pick, coin, randInt, mt, cl, tn, vT } from "./util-k12-k6d";

export const ausBlocks: BlockDef[] = [];
const reg = regIn(ausBlocks);

export type { Reasons };
export interface Claim { text: string; truth: boolean; fact: string; given?: string[]; calc?: string; reasons?: Reasons; counter?: Reasons; ctx: string; hint?: string }
const WF = ["wahr", "falsch"];
export const take = <T,>(rng: Rng, xs: readonly T[], n: number): T[] => shuffle(rng, [...xs]).slice(0, n);
const gEq = (g: { p: V3; u: V3 }) => texLine("g", g.p, g.u);

export function claimStep(c: Claim) {
  const given = (c.given ?? []).map((t) => mt(t));
  return step("Ist die Aussage wahr oder falsch?", [...given, text(c.text), fixedChoice(WF, c.truth ? 0 : 1, { [c.truth ? 1 : 0]: { message: c.fact, why: "Prüfe die Behauptung an einem Beispiel und an den Eigenschaften von Richtungs- und Normalenvektoren.", tag: c.truth ? "falsch entschieden" : "wahr entschieden", rule: "Eine Aussage über Geraden und Ebenen gilt nur, wenn sie in jedem Fall stimmt." } }, "Prüfe die Aussage an einem Beispiel oder mit den Vektoren.")], c.hint ?? "Prüfe die Aussage: Gilt sie in jedem Fall, oder findest du einen Fall, in dem sie nicht gilt?", c.truth ? "Die Aussage ist wahr." : "Die Aussage ist falsch.", [
    W("Entscheidung", c.fact, c.calc),
  ]);
}
export function reasonStep(rng: Rng, r: Reasons, instr: string, hint: string, onWrong: string, showIf?: { step: number; equals: number[] }, key?: string) {
  const msgs = key ? MSG[key] : undefined;
  const choice = mixChoice(rng, { text: r.right }, r.wrongs.map((t, i) => ({ text: t, message: msgs ? msgs[i] : onWrong, why: "Die Begründung muss die Eigenschaft nennen, aus der die Aussage folgt.", tag: "Begründung passt nicht", rule: "Eine Begründung stützt genau die behauptete Eigenschaft.", next: "Prüfe jede Möglichkeit an der Aussage." })));
  const st = step(instr, [choice], hint, r.right, [W("Begründung", r.right)]);
  if (showIf) st.showIf = showIf;
  return st;
}
export const lenOk = (r: Reasons) => new Set([r.right, ...r.wrongs]).size === 3;

// ---------------------------------------------------------------------------
// Stufe 1: abstrakte Grundsätze (je Muster Wahr- und Falschfassung mit Begründungen)

type P1 = { w: Claim; f: Claim };
const L1: P1[] = [
  {
    w: { ctx: "p1w", hint: "Vergleiche die Richtung von u mit dem Normalenvektor n: gleich gerichtet oder senkrecht dazu?", text: "Ist der Richtungsvektor $\\vec{u}$ von g ein Vielfaches des Normalenvektors $\\vec{n}$ von E, so steht g senkrecht auf E.", truth: true, fact: "Ein Vielfaches von n zeigt in Richtung der Normalen: g steht senkrecht auf E.", reasons: R.p1w },
    f: { ctx: "p1f", hint: "Was bedeutet u · n = 0 für den Winkel zwischen u und n?", text: "Ist $\\vec{u}\\cdot\\vec{n}=0$, so steht g senkrecht auf E.", truth: false, fact: "u · n = 0 heißt: u steht senkrecht auf n. Dann verläuft g parallel zu E oder liegt in E.", reasons: R.p1f },
  },
  {
    w: { ctx: "p2w", hint: "Was folgt aus u · n ≠ 0 für die Richtung von g gegenüber der Ebene?", text: "Ist $\\vec{u}\\cdot\\vec{n}\\neq 0$, so schneidet g die Ebene E in genau einem Punkt.", truth: true, fact: "Bei u · n ≠ 0 zeigt g aus der Ebene heraus und durchstößt sie genau einmal.", reasons: R.p2w },
    f: { ctx: "p2f", hint: "Wann verläuft g parallel zu E: bei u · n = 0 oder bei u · n ≠ 0?", text: "Ist $\\vec{u}\\cdot\\vec{n}\\neq 0$, so verläuft g parallel zu E.", truth: false, fact: "Parallel zu E ist g nur bei u · n = 0. Bei u · n ≠ 0 schneidet g die Ebene.", reasons: R.p2f },
  },
  {
    w: { ctx: "p3w", hint: "Zwei Punkte von g liegen in E: Was legt die Gerade durch sie fest?", text: "Liegen zwei verschiedene Punkte von g in der Ebene E, so liegt g ganz in E.", truth: true, fact: "Die Gerade durch zwei Punkte von E verläuft ganz in E.", reasons: R.p3w },
    f: { ctx: "p3f", hint: "Reicht ein einziger gemeinsamer Punkt, damit g ganz in E liegt?", text: "Liegt ein Punkt von g in der Ebene E, so liegt g ganz in E.", truth: false, fact: "Ein gemeinsamer Punkt genügt nicht: g kann E in diesem Punkt schneiden.", reasons: R.p3f },
  },
  {
    w: { ctx: "p4w", hint: "Nicht kollineare Normalenvektoren: Können die Ebenen parallel sein?", text: "Sind die Normalenvektoren von $E_1$ und $E_2$ nicht kollinear, so schneiden sich die Ebenen in einer Geraden.", truth: true, fact: "Nicht kollineare Normalenvektoren bedeuten verschiedene Neigungen: Die Ebenen sind nicht parallel und schneiden sich in einer Geraden.", reasons: R.p4w },
    f: { ctx: "p4f", hint: "Was bedeutet „nicht kollinear“ für die beiden Neigungen der Ebenen?", text: "Sind die Normalenvektoren von $E_1$ und $E_2$ nicht kollinear, so sind die Ebenen parallel.", truth: false, fact: "Parallele Ebenen haben kollineare Normalenvektoren. Bei nicht kollinearen schneiden sich die Ebenen.", reasons: R.p4f },
  },
  {
    w: { ctx: "p5w", hint: "Kollineare Normalenvektoren: Was ist damit schon fest, und was bleibt offen?", text: "Sind die Normalenvektoren von $E_1$ und $E_2$ kollinear, so sind die Ebenen parallel oder identisch.", truth: true, fact: "Kollineare Normalenvektoren bedeuten gleiche Neigung: parallel oder identisch.", reasons: R.p5w },
    f: { ctx: "p5f", hint: "Kollineare Normalenvektoren legen nur die Neigung fest. Was entscheidet über parallel oder identisch?", text: "Sind die Normalenvektoren von $E_1$ und $E_2$ kollinear, so sind die Ebenen immer identisch.", truth: false, fact: "Bei kollinearen Normalenvektoren entscheidet die rechte Seite d: Die Ebenen können auch parallel und verschieden sein.", reasons: R.p5f },
  },
  {
    w: { ctx: "p6w", hint: "n₁ · n₂ = 0: Welchen Winkel bilden die Normalenvektoren?", text: "Gilt $\\vec{n}_1\\cdot\\vec{n}_2=0$, so stehen die Ebenen $E_1$ und $E_2$ senkrecht aufeinander.", truth: true, fact: "Senkrechte Normalenvektoren bedeuten senkrechte Ebenen.", reasons: R.p6w },
    f: { ctx: "p6f", hint: "Was bedeutet n₁ · n₂ = 0 für die Richtung der Normalenvektoren?", text: "Gilt $\\vec{n}_1\\cdot\\vec{n}_2=0$, so sind die Ebenen $E_1$ und $E_2$ parallel.", truth: false, fact: "n₁ · n₂ = 0 heißt: Die Normalenvektoren stehen senkrecht aufeinander, die Ebenen also auch.", reasons: R.p6f },
  },
];
function asL1(rng: Rng): Draft | null {
  const idx = take(rng, [0, 1, 2, 3, 4, 5], 2);
  const steps: ReturnType<typeof step>[] = [];
  const ctx: string[] = [];
  for (const i of idx) {
    const truth = coin(rng);
    const c = truth ? L1[i].w : L1[i].f;
    if (!c.reasons || !lenOk(c.reasons)) return null;
    steps.push(claimStep(c));
    const reasonHint = /^p1/.test(c.ctx)
      ? (c.truth ? "Was folgt für g, wenn u in Richtung von n zeigt?" : "Was bedeutet u · n = 0 für den Winkel zwischen u und n?")
      : /^p2/.test(c.ctx)
        ? (c.truth ? "Was folgt aus u · n ≠ 0 für den Schnitt von g mit E?" : "Bei welchem Wert von u · n verläuft g parallel zu E?")
        : /^p3/.test(c.ctx)
          ? (c.truth ? "Zwei Punkte von E legen die Gerade fest: Wo verläuft sie dann?" : "Ein gemeinsamer Punkt allein reicht nicht. Was müsste zusätzlich für die Richtung von g gelten?")
          : /^p6/.test(c.ctx)
            ? "Welchen Winkel bilden die Normalenvektoren bei senkrechten Ebenen?"
            : "Was bedeuten kollineare Normalenvektoren für die Lage der Ebenen?";
    steps.push(reasonStep(rng, c.reasons, "Welche Begründung passt?", reasonHint, "Diese Begründung passt nicht zur Aussage.", undefined, c.ctx.replace(/(true|false)$/, "")));
    ctx.push(c.ctx);
  }
  return { intro: [], steps, context: `as1-${ctx.join("-")}` };
}

// ---------------------------------------------------------------------------
// Stufe 2: vier Aussagen, Gerade–Ebene und Ebene–Ebene gemischt, auch mit Zahlen

const nVec = (E: Pl) => texVec(E.n);
function cSchneidet(rng: Rng, truth: boolean): Claim | null {
  const rel = truth ? "schneidet" : pick(rng, ["parallel", "liegt"] as const);
  const lp = makeLinePlane(rng, rel);
  const un = dotV(lp.E.n, lp.g.u);
  const calc = `\\vec{u}\\cdot\\vec{n}=${lp.g.u.map((x, i) => `${x < 0 ? `\\left(${tn(x)}\\right)` : tn(x)}\\cdot ${lp.E.n[i] < 0 ? `\\left(${tn(lp.E.n[i])}\\right)` : tn(lp.E.n[i])}`).join("+")}=${tn(un)}`;
  return { ctx: `s2-sch${truth ? "w" : rel[0]}`, hint: `Vergleiche $\\vec{u}\\cdot\\vec{n}$ mit $\\vec{u}=${vT(lp.g.u)}$ und $\\vec{n}=${vT(lp.E.n)}$: Ist das Produkt 0?`, given: [texPl(lp.E), gEq(lp.g)], text: "Die Gerade g schneidet die Ebene E in genau einem Punkt.", truth,
    fact: truth ? `Es ist u · n = ${fm(un)} ≠ 0: g verläuft nicht parallel zu E und schneidet sie genau einmal.` : rel === "parallel" ? "Es ist u · n = 0 und der Stützpunkt liegt nicht in E: g verläuft parallel zu E ohne gemeinsamen Punkt." : "Es ist u · n = 0 und der Stützpunkt liegt in E: g liegt ganz in E, es gibt unendlich viele gemeinsame Punkte.", calc };
}
function cLiegt(rng: Rng, truth: boolean): Claim | null {
  const rel = truth ? "liegt" : pick(rng, ["parallel", "schneidet", "parallel"] as const);
  const lp = makeLinePlane(rng, rel);
  const un = dotV(lp.E.n, lp.g.u);
  const pd = dotV(lp.E.n, lp.g.p);
  return { ctx: `s2-lie${truth ? "w" : rel[0]}`, hint: `Setze den Stützpunkt ${vT(lp.g.p)} in die Gleichung von E ein: Erfüllt er sie?`, given: [texPl(lp.E), gEq(lp.g)], text: "Die Gerade g liegt ganz in der Ebene E.", truth,
    fact: truth ? "Es ist u · n = 0 und der Stützpunkt erfüllt die Gleichung von E: g liegt in E." : rel === "parallel" ? `Es ist u · n = 0, aber der Stützpunkt erfüllt die Gleichung nicht (n · p = ${fm(pd)} statt ${fm(lp.E.d)}): g ist parallel zu E, liegt aber nicht in E.` : `Es ist u · n = ${fm(un)} ≠ 0: g durchstößt die Ebene und liegt nicht in ihr.`,
    calc: `\\vec{u}\\cdot\\vec{n}=${tn(un)},\\quad \\vec{n}\\cdot\\vec{p}=${tn(pd)}${pd === lp.E.d ? "=" : "\\neq"}${tn(lp.E.d)}` };
}
function cDurchstoss(rng: Rng, truth: boolean): Claim | null {
  const lp = makeLinePlane(rng, "schneidet");
  const D = lp.D!;
  let D2: V3 = D;
  if (!truth) { const k = randInt(rng, 0, 2); D2 = [...D] as V3; D2[k] = cl(D2[k] + pick(rng, [-2, -1, 1, 2])); }
  const inE = onPl(lp.E, D2);
  const t2 = lineVsPlane({ p: lp.g.p, u: lp.g.u }, lp.E);
  void t2;
  const onG = [0, 1, 2].every((i) => lp.g.u[i] === 0 || Number.isInteger((D2[i] - lp.g.p[i]) / lp.g.u[i])) && isCollinear(lp.g.u, subV(D2, lp.g.p));
  return { ctx: `s2-dur${truth ? "w" : "f"}`, hint: `Prüfe D(${D2.map(fm).join(" | ")}): Liegt der Punkt auf g und erfüllt er die Gleichung von E?`, given: [texPl(lp.E), gEq(lp.g)], text: `Die Gerade g schneidet die Ebene E im Punkt D(${D2.map(fm).join(" | ")}).`, truth,
    fact: truth ? "Der Punkt liegt auf g und erfüllt die Gleichung von E: Er ist der Durchstoßpunkt." : !inE ? "Der Punkt liegt nicht in E: Setzt man ihn in die Gleichung von E ein, stimmt die Gleichung nicht." : onG ? "Der Punkt ist nicht der Durchstoßpunkt." : "Der Punkt liegt nicht auf g: Er ist kein Punkt der Geraden.",
    calc: `\\vec{d}=${truth ? "\\vec{p}+t\\cdot\\vec{u}" : "?"}` };
}
function cParallel(rng: Rng, truth: boolean): Claim | null {
  const rel = truth ? "parallel" : pick(rng, ["schneidet", "identisch"] as const);
  const pr = makePlanePair(rng, rel);
  return { ctx: `s2-par${truth ? "w" : rel[0]}`, hint: `Vergleiche die Normalenvektoren ${vT(pr.E1.n)} und ${vT(pr.E2.n)}: Sind sie Vielfache voneinander?`, given: [texPl(pr.E1, "E_1"), texPl(pr.E2, "E_2")], text: "Die Ebenen $E_1$ und $E_2$ sind parallel und verschieden.", truth,
    fact: truth ? "Die Normalenvektoren sind kollinear, aber die rechten Seiten gehören nicht zum selben Vielfachen: parallel und verschieden." : rel === "identisch" ? "Die Gleichungen sind Vielfache voneinander (auch rechts): Die Ebenen sind identisch, nicht nur parallel." : "Die Normalenvektoren sind nicht kollinear: Die Ebenen schneiden sich in einer Geraden." };
}
function cSenkrecht(rng: Rng, truth: boolean): Claim | null {
  const rv = (): V3 => [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)];
  const n1 = rv();
  if (n1.every((x) => x === 0)) return null;
  let n2: V3 | null = null;
  for (let k = 0; k < 300 && !n2; k++) {
    const v = rv();
    if (v.every((x) => x === 0) || isCollinear(v, n1)) continue;
    if ((dotV(v, n1) === 0) === truth) n2 = v;
  }
  if (!n2) return null;
  const rp = (): V3 => [randInt(rng, -2, 2), randInt(rng, -2, 2), randInt(rng, -2, 2)];
  const A = plFromNormal(n1, rp()), B = plFromNormal(n2, rp());
  const dp = dotV(n1, n2);
  return { ctx: `s2-sen${truth ? "w" : "f"}`, hint: `Berechne $\\vec{n}_1\\cdot\\vec{n}_2$ für ${vT(n1)} und ${vT(n2)}: Ergibt das 0?`, given: [texPl(A, "E_1"), texPl(B, "E_2")], text: "Die Ebenen $E_1$ und $E_2$ stehen senkrecht aufeinander.", truth,
    fact: truth ? "Das Skalarprodukt der Normalenvektoren ist 0: Die Ebenen stehen senkrecht aufeinander." : `Das Skalarprodukt der Normalenvektoren ist ${fm(dp)} und nicht 0: Die Ebenen stehen nicht senkrecht aufeinander.`,
    calc: `\\vec{n}_1\\cdot\\vec{n}_2=${tn(dp)}` };
}
const ABSTR2: ((truth: boolean) => Claim)[] = [
  (t) => ({ ctx: "s2-a1" + t, hint: t ? "Was gilt für die Normalenvektoren, wenn zwei Ebenen zu einer dritten parallel sind?" : "Senkrecht zu einer dritten Ebene stehen viele Ebenen. Müssen sie zueinander parallel sein?", text: t ? "Zwei Ebenen, die zu einer dritten Ebene parallel sind, sind zueinander parallel oder identisch." : "Zwei Ebenen, die zu einer dritten Ebene senkrecht stehen, sind zueinander parallel.", truth: t, fact: t ? "Alle drei haben kollineare Normalenvektoren." : "Beide Ebenen können sich schneiden; senkrecht zu einer dritten Ebene stehen viele verschieden geneigte Ebenen." }),
  (t) => ({ ctx: "s2-a2" + t, hint: t ? "Welche Richtung hat die Schnittgerade gegenüber beiden Normalenvektoren?" : "Steht der Richtungsvektor der Geraden auf beiden Normalenvektoren senkrecht? Was folgt für die Schnittgerade?", text: t ? "Eine Gerade, die zu zwei sich schneidenden Ebenen parallel ist, verläuft parallel zu deren Schnittgeraden." : "Eine Gerade, die zu zwei sich schneidenden Ebenen parallel ist, steht senkrecht auf deren Schnittgeraden.", truth: t, fact: t ? "Ihr Richtungsvektor steht senkrecht auf beiden Normalenvektoren, wie der der Schnittgeraden." : "Ihr Richtungsvektor steht senkrecht auf beiden Normalenvektoren, ist also ein Vielfaches des Richtungsvektors der Schnittgeraden." }),
  (t) => ({ ctx: "s2-a3" + t, hint: t ? "Was folgt aus senkrecht auf E für das Skalarprodukt u · n?" : "Kann eine Gerade senkrecht auf E stehen und trotzdem parallel zu E verlaufen?", text: t ? "Eine Gerade, die senkrecht auf E steht, schneidet E in genau einem Punkt." : "Eine Gerade, die senkrecht auf E steht, kann parallel zu E verlaufen.", truth: t, fact: t ? "Ihr Richtungsvektor ist ein Vielfaches von n, also gilt u · n ≠ 0." : "Ein Vielfaches von n ist nie orthogonal zu n: Es gilt u · n ≠ 0, also keine Parallelität." }),
  (t) => ({ ctx: "s2-a4" + t, hint: t ? "Welchen Winkel bildet der Richtungsvektor einer Geraden in E mit dem Normalenvektor?" : "Liegt der Richtungsvektor einer Geraden in E in Richtung der Normalen oder quer dazu?", text: t ? "Liegt die Gerade g in E, so ist der Richtungsvektor von g senkrecht zu n." : "Liegt die Gerade g in E, so ist der Richtungsvektor von g ein Vielfaches von n.", truth: t, fact: t ? "Eine Gerade in E verläuft in Richtung der Ebene, also senkrecht zur Normalen." : "Eine Gerade in E verläuft in Richtung der Ebene, und die steht senkrecht auf n." }),
];
function asL2(rng: Rng): Draft | null {
  const concrete = take(rng, [cSchneidet, cLiegt, cDurchstoss, cParallel, cSenkrecht], 2);
  const abstr = take(rng, [0, 1, 2, 3], 2);
  const truths = shuffle(rng, [true, false, coin(rng), coin(rng)]);
  const claims: Claim[] = [];
  for (let k = 0; k < 2; k++) { const c = concrete[k](rng, truths[k]); if (!c) return null; claims.push(c); }
  for (let k = 0; k < 2; k++) claims.push(ABSTR2[abstr[k]](truths[2 + k]));
  const ordered = shuffle(rng, claims);
  return { intro: [], steps: ordered.map(claimStep), context: `as2-${ordered.map((c) => c.ctx).sort().join("-")}` };
}

// ---------------------------------------------------------------------------
// Stufe 3: Gegenbeispiel unter drei Konfigurationen bzw. Begründung

interface Q3 { claim: Claim; counter?: Reasons; stem?: string[] }
const eqTxt = (E: Pl) => D$e(texPl(E, ""));
const D$e = (t: string) => `$${t}$`;
function q3A(rng: Rng, truth: boolean): Q3 | null {
  const pr = makePlanePair(rng, "parallel");
  const sc = makePlanePair(rng, "schneidet"), sc2 = makePlanePair(rng, "schneidet");
  const pair = (a: Pl, b: Pl) => `${D$e(texPl(a, "E_1"))} und ${D$e(texPl(b, "E_2"))}`;
  return {
    claim: { ctx: "q3A" + truth, hint: truth ? "Denke an zwei Wände eines Raums, die sich treffen. Was entsteht dort: ein einzelner Punkt oder mehr?" : "Prüfe an zwei parallelen, verschiedenen Ebenen: Haben sie eine gemeinsame Gerade?", text: truth ? "Zwei Ebenen, die weder parallel noch identisch sind, haben eine gemeinsame Gerade." : "Zwei verschiedene Ebenen haben immer eine gemeinsame Gerade.", truth,
      fact: truth ? "Nicht kollineare Normalenvektoren: Die Ebenen schneiden sich in einer Geraden." : "Parallele Ebenen sind verschieden und haben keinen gemeinsamen Punkt.",
      reasons: R.q3A },
    counter: { right: pair(pr.E1, pr.E2), wrongs: [pair(sc.E1, sc.E2), pair(sc2.E1, sc2.E2)] },
  };
}
function glOpt(g: { p: V3; u: V3 }): string { return D$e(`g\\colon\\ \\vec{x}=${texVec(g.p)}+t\\cdot ${texVec(g.u)}`); }
/** Gerade zu E mit u · n ≠ 0 (schneidet E) */
function lineCrossing(rng: Rng, E: Pl): { p: V3; u: V3 } | null {
  for (let k = 0; k < 400; k++) {
    const u: V3 = [randInt(rng, -2, 2), randInt(rng, -2, 2), randInt(rng, -2, 2)];
    if (u.every((x) => x === 0) || dotV(E.n, u) === 0) continue;
    return { p: [randInt(rng, -4, 6), randInt(rng, -4, 6), randInt(rng, -4, 6)], u };
  }
  return null;
}
function q3B(rng: Rng, truth: boolean): Q3 | null {
  const par = makeLinePlane(rng, pick(rng, ["parallel", "liegt"] as const));
  const E0 = par.E;
  const w1 = lineCrossing(rng, E0), w2 = lineCrossing(rng, E0);
  if (!w1 || !w2 || w1.u.join() === w2.u.join()) return null;
  const inE = par.rel === "liegt";
  return {
    claim: { ctx: "q3B" + truth, hint: `Vergleiche den Richtungsvektor einer Geraden mit $\\vec{n}=${vT(E0.n)}$: Wann ist die Gerade nicht parallel?`, text: truth ? "Eine Gerade, die nicht parallel zu E verläuft, hat mit E genau einen gemeinsamen Punkt." : "Eine Gerade und eine Ebene haben immer genau einen gemeinsamen Punkt.", truth,
      fact: truth ? "Bei u · n ≠ 0 durchstößt die Gerade die Ebene genau einmal." : inE ? "Eine Gerade in der Ebene hat unendlich viele gemeinsame Punkte." : "Eine zur Ebene parallele Gerade hat keinen gemeinsamen Punkt mit ihr.",
      reasons: R.q3B },
    counter: { right: glOpt({ p: par.g.p, u: par.g.u }), wrongs: [glOpt(w1), glOpt(w2)] },
    stem: [texPl(E0)],
  };
}
function q3C(rng: Rng, truth: boolean): Q3 | null {
  const par = makeLinePlane(rng, "parallel");
  const E0 = par.E;
  // u · n = 0 und Stützpunkt in E (g liegt in E): gleiche Richtung, Stützpunkt aus E
  let pIn: V3 | null = null;
  for (let k = 0; k < 600 && !pIn; k++) {
    const p: V3 = [randInt(rng, -4, 6), randInt(rng, -4, 6), 0];
    if (E0.n[2] !== 0) { const z = (E0.d - E0.n[0] * p[0] - E0.n[1] * p[1]) / E0.n[2]; if (Number.isInteger(z) && Math.abs(z) <= 8) pIn = [p[0], p[1], z]; }
  }
  const g3 = lineCrossing(rng, E0);
  if (!pIn || !g3) return null;
  return {
    claim: { ctx: "q3C" + truth, hint: truth ? `Mit $\\vec{u}\\cdot\\vec{n}=0$ und $\\vec{n}=${vT(E0.n)}$ ist g parallel zu E. Was bedeutet es, wenn dann auch ein Punkt von g in E liegt?` : `Prüfe $\\vec{u}\\cdot\\vec{n}$ mit $\\vec{n}=${vT(E0.n)}$: Reicht 0 schon für „g liegt in E“?`, text: truth ? "Gilt $\\vec{u}\\cdot\\vec{n}=0$ und liegt ein Punkt von g in E, so liegt g ganz in E." : "Gilt $\\vec{u}\\cdot\\vec{n}=0$, so liegt g in E.", truth,
      fact: truth ? "u · n = 0 heißt parallel zu E; mit einem gemeinsamen Punkt liegt g dann in E." : "u · n = 0 heißt nur: g ist parallel zu E oder liegt in E. Das entscheidet ein Punkt von g.",
      reasons: R.q3C },
    counter: { right: glOpt({ p: par.g.p, u: par.g.u }), wrongs: [glOpt({ p: pIn, u: par.g.u }), glOpt(g3)] },
    stem: [texPl(E0)],
  };
}
const ABSTR3: { w: Claim; f: Claim }[] = [
  { w: { ctx: "q3D", hint: "Zu einem Richtungsvektor gibt es viele senkrechte Vektoren. Wie viele parallele Ebenen folgen daraus?", text: "Zu jeder Geraden gibt es eine Ebene, die zu ihr parallel ist.", truth: true, fact: "Man wählt einen Normalenvektor, der auf dem Richtungsvektor senkrecht steht, und einen beliebigen Stützpunkt außerhalb der Geraden.", reasons: R.q3D },
    f: { ctx: "q3Df", hint: "Gibt es zu jedem Richtungsvektor einen senkrechten Normalenvektor?", text: "Es gibt Geraden, die zu keiner Ebene parallel sind.", truth: false, fact: "Zu jedem Richtungsvektor gibt es senkrechte Vektoren, also Ebenen mit passendem Normalenvektor.", reasons: R.q3Df } },
  { w: { ctx: "q3E", hint: "Wie viele verschiedene Richtungen liegen in einer Ebene durch einen Punkt?", text: "Durch jeden Punkt einer Ebene verlaufen unendlich viele Geraden, die ganz in der Ebene liegen.", truth: true, fact: "Man kann jeden Spannvektor-Anteil als Richtung wählen: unendlich viele Richtungen in der Ebene.", reasons: R.q3E },
    f: { ctx: "q3Ef", hint: "Sind die beiden Spannvektoren schon alle Richtungen der Ebene?", text: "Durch jeden Punkt einer Ebene verlaufen genau zwei Geraden, die ganz in der Ebene liegen.", truth: false, fact: "Es gibt unendlich viele Richtungen in einer Ebene, also unendlich viele Geraden durch einen Punkt.", reasons: R.q3Ef } },
  { w: { ctx: "q3F", hint: "Was legt eine Ebene fest: die Neigung und ein Punkt, oder mehrere Punkte?", text: "Zu einer Ebene E und einem Punkt P gibt es genau eine zu E parallele Ebene durch P.", truth: true, fact: "Der Normalenvektor von E bleibt, nur d wird mit P berechnet.", reasons: R.q3F },
    f: { ctx: "q3Ff", hint: "Kann man eine Ebene durch P nach oben oder unten verschieben, ohne die Neigung zu ändern?", text: "Zu einer Ebene E und einem Punkt P gibt es zwei zu E parallele Ebenen durch P.", truth: false, fact: "Die Ebene ist durch Normalenvektor und Punkt eindeutig; verschieden vielfache Gleichungen beschreiben dieselbe Ebene.", reasons: R.q3Ff } },
];
function asL3(rng: Rng): Draft | null {
  const cfgPick = take(rng, [q3A, q3B, q3C], 1)[0];
  const abPick = take(rng, [0, 1, 2], 1)[0];
  const truths = shuffle(rng, [coin(rng), coin(rng)]);
  const q = cfgPick(rng, truths[0]);
  if (!q || !q.claim.reasons || !lenOk(q.claim.reasons) || !q.counter || !lenOk(q.counter)) return null;
  const ab = truths[1] ? ABSTR3[abPick].w : ABSTR3[abPick].f;
  if (!ab.reasons || !lenOk(ab.reasons)) return null;
  const c = q.claim;
  const steps: ReturnType<typeof step>[] = [claimStep({ ...c, given: q.stem })];
  const counterHint = c.ctx.startsWith("q3A")
    ? "Prüfe bei jedem Ebenenpaar zuerst die Normalenvektoren: Sind sie Vielfache? Vergleiche dann die rechten Seiten."
    : "Prüfe bei jeder Geraden die Voraussetzung: Welche widerlegt die Behauptung?";
  const cs = reasonStep(rng, q.counter, "Welche Möglichkeit zeigt, dass die Aussage falsch ist?", counterHint, "Diese Möglichkeit widerlegt die Aussage nicht.", { step: 0, equals: [1] });
  cs.worked = [W("Gegenbeispiel", `Diese Möglichkeit erfüllt die Voraussetzung, aber nicht die Behauptung. ${c.fact}`)];
  steps.push(cs);
  const reasonHint = c.ctx.startsWith("q3A")
    ? "Welche Rolle spielen die Normalenvektoren für die Schnittgerade zweier Ebenen?"
    : c.ctx.startsWith("q3B")
      ? "Was folgt aus u · n ≠ 0 für den gemeinsamen Punkt von g und E?"
      : "u · n = 0 heißt parallel zu E. Was entscheidet zusätzlich über die Lage in E?";
  steps.push(reasonStep(rng, c.reasons!, "Welche Begründung passt?", reasonHint, "Diese Begründung passt nicht.", { step: 0, equals: [0] }, c.ctx.replace(/(true|false)$/, "")));
  steps.push(claimStep(ab));
  const abHint = ab.ctx.startsWith("q3D")
    ? "Welche Normalenvektoren stehen senkrecht auf einem Richtungsvektor?"
    : ab.ctx.startsWith("q3E")
      ? "Die Ebene hat zwei Spannvektoren. Wie viele verschiedene Richtungen ergeben ihre Linearkombinationen?"
      : "Was legt eine Ebene außer ihrer Neigung noch fest?";
  steps.push(reasonStep(rng, ab.reasons, "Welche Begründung passt?", abHint, "Diese Begründung passt nicht zur Aussage.", undefined, ab.ctx.replace(/(true|false)$/, "")));
  return { intro: [], steps, context: `as3-${c.ctx}-${ab.ctx}` };
}
reg("ebene-lage-aussagen", asL1, asL2, asL3);
void addV; void mulV; void eqTxt; void nVec;
