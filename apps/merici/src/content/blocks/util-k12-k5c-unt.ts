// Jahrgang 12/13 · Kapitel 5.6 (Datei k12-k5c): lage-untersuchen, lage-parameter-schnitt.
// Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.6.

import type { BlockDef, Content, Rng } from "../types";
import {
  N, addV, cl, coin, fm, mt, mulV, mx, pick, randInt, randV, retry, shuffle, step, tn, tp, texVec, ptInput, isCollinear, isZeroV, randDir, type V3,
} from "./util-k12-k5";
import {
  W, ROWN, mergeSteps, regIn, rTex, rP, mulR, rTxt, lineG, pairG, kindOf, cross, skewFrom, lgsRows, lgsG, lgsTex, lin2Tex, mis, misList, yesNo, twoFixed, lageChoice, LAGE_TXT, lageFormula, affTex, permPair, vecSym, shiftPair, type Pair, type Cross, type Draft, type PairKind,
} from "./util-k12-k5c";
import { checkRowOf, checkStepFor, paraWrongs, solveW, ORN, type Para, type Names } from "./util-k12-k5c-lgs";

export const untBlocks: BlockDef[] = [];
const reg = regIn(untBlocks);
const NM: Names = ["r", "s"];

// ===========================================================================
// 1. lage-untersuchen

interface Case { a: Pair; kind: PairKind; para?: Para; ch?: { iA: number; iB: number; iC: number }; t?: number }

/** Paar der Lage kind; Zeile I liefert bei kollinearen Richtungen t (u₁ ≠ 0) */
function caseOf(rng: Rng, kind: PairKind, o: { zeros: boolean; small: boolean; origin: boolean }): Case | null {
  const cap = o.small ? 7 : 11;
  const range = o.small ? 3 : 4;
  let c: Case;
  if (kind === "schneidend" || kind === "windschief") {
    const base = cross(rng, { range, dMax: o.small ? 2 : 3, maxZeros: o.zeros ? 2 : 1, cap });
    if (o.zeros && base.u.concat(base.v).filter((x) => x === 0).length < 1) return null;
    const pc = permPair(rng, base);
    const ch = checkRowOf(rng, lgsRows(pc));
    if (!ch) return null;
    const para: Para = { r: base.r, s: base.s };
    if (kind === "schneidend") c = { a: pc, kind, para, ch };
    else {
      const sk = skewFrom(rng, pc as Cross, ch.iC);
      if (!sk) return null;
      c = { a: { p: sk.p, u: sk.u, q: sk.q, v: sk.v }, kind, para, ch };
    }
  } else {
    const u = retry(() => { const d = randDir(rng, o.small ? 2 : 3, { maxZeros: o.zeros ? 2 : 1 }); return d[0] !== 0 ? d : null; });
    const f = pick(rng, [2, -1, 3, -2, 2]);
    const v = mulV(u, f) as V3;
    const p = randV(rng, -range, range);
    const t1 = pick(rng, [-2, -1, 1, 2, 3]);
    let q = addV(p, mulV(u, t1)) as V3;
    if (kind === "parallel") {
      const d = pick(rng, [-2, -1, 1, 2]);
      const pat = pick(rng, ["II", "III", "both"] as const);
      q = [...q] as V3;
      if (pat !== "III") q[1] = cl(q[1] + d);
      if (pat !== "II") q[2] = cl(q[2] + pick(rng, [-2, -1, 1, 2]));
      if (isZeroV(addV(q, mulV(addV(p, mulV(u, t1)), -1)))) return null;
    }
    c = { a: { p, u, q, v }, kind, t: t1 };
  }
  if (kindOf(c.a) !== kind) return null;
  if (o.origin) { const a2 = shiftPair(c.a, mulV(c.a.p, -1)); c = { ...c, a: a2 }; }
  if ([c.a.p, c.a.q, c.a.u, c.a.v].some((w) => w.some((x) => Math.abs(x) > cap + 3))) return null;
  return c;
}

function untersuchenTask(rng: Rng, level: number): Draft | null {
  const kinds: PairKind[] = level === 1 ? ["schneidend", "schneidend", "schneidend", "windschief", "windschief", "parallel", "identisch"] : ["schneidend", "windschief", "parallel", "identisch"];
  const kind = pick(rng, kinds);
  const c = caseOf(rng, kind, { zeros: level === 3 && rng() < 0.7, small: level === 1, origin: level === 3 && rng() < 0.35 });
  if (!c) return null;
  const a = c.a;
  const coll = kind === "parallel" || kind === "identisch";
  const rows = lgsRows(a);
  const s1 = step("Sind die Richtungsvektoren von g und h kollinear?", [yesNo(coll, { messageYes: "Die Richtungsvektoren sind Vielfache voneinander: Ein Faktor passt in allen drei Zeilen.", messageNo: "Die Richtungsvektoren sind keine Vielfachen voneinander: Kein Faktor passt in allen drei Zeilen.", next: "Suche einen Faktor r mit v = r · u und prüfe alle drei Zeilen.", short: coll ? "Ein Faktor passt in allen Zeilen." : "Kein Faktor passt." })], "Suche einen Faktor r mit v = r · u. Passt er in jeder Zeile?", coll ? "Ja" : "Nein", [
    W("Richtungsvektoren", coll ? "Es gibt einen Faktor, der in allen drei Zeilen passt." : "Kein Faktor passt in allen drei Zeilen.", coll ? "\\vec{v}=r\\cdot\\vec{u}" : "\\vec{v}\\neq r\\cdot\\vec{u}"),
  ]);
  const steps = [s1];
  if (!coll) {
    const { para, ch } = c;
    if (!para || !ch) return null;
    const f = mx().t("r=");
    f.num(para.r, misList(para.r, paraWrongs(para.r, para.s, "r", "s")), { width: 3 }).t(",\\quad s=").num(para.s, misList(para.s, paraWrongs(para.s, para.r, "s", "r")), { width: 3 });
    steps.push(step(`Setze g und h gleich und löse mit den Zeilen ${ROWN[ch.iA]} und ${ROWN[ch.iB]} nach r und s.`, [lgsG(rows, { names: NM }), f.done()], "Löse die beiden Zeilen nach r und s auf (Einsetzen oder Gauß-Verfahren).", `r = ${rTxt(para.r)}, s = ${rTxt(para.s)}`, solveW(rows, ch.iA, ch.iB, para.r, para.s, NM)));
    steps.push(checkStepFor(a, ch.iC, para, kind === "schneidend", NM));
  } else {
    const t = c.t!;
    const p = a.p, u = a.u, q = a.q;
    const II = cl(p[1] + t * u[1]);
    const f = mx().t(`\\begin{aligned}\\text{I}:\\ &${affTex(p[0], u[0], "t")}=${tn(q[0])}\\ \\Rightarrow\\ t=`).num(t, misList(t, [mis(cl(q[0] - p[0]), "Teile noch durch den Faktor vor t.", "Löse die Gleichung nach t.", 0, "unt.nicht-geteilt"), mis(-t, "Prüfe das Vorzeichen beim Umstellen.", "Bringe zuerst den Stützwert auf die andere Seite.", 0, "unt.vorzeichen")]), { width: 3 })
      .t(`\\\\ \\text{II}:\\ &${tn(p[1])}+${tp(u[1])}\\cdot t=`).num(II, misList(II, [mis(q[1], "Das ist die Koordinate des Stützpunkts von h. Gefragt ist, was sich bei g für diesen Wert von t ergibt.", "Setze t in die Gleichung von g ein.", 0, "unt.q-statt-g")]), { width: 3 }).t("\\end{aligned}").done();
    steps.push(step("Setze den Stützpunkt von h in g ein: Bestimme t aus Zeile I und berechne die linke Seite von Zeile II.", [f], "Zeile I nach t auflösen, dann t in Zeile II einsetzen.", `t = ${fm(t)}`, [
      W("Zeile I", "Aus der ersten Zeile folgt t.", `\\text{I}:\\ ${affTex(p[0], u[0], "t")}=${tn(q[0])}\\ \\Rightarrow\\ t=${u[0] === 1 ? tn(cl(q[0] - p[0])) : `\\frac{${tn(cl(q[0] - p[0]))}}{${tp(u[0])}}`}=${tn(t)}`),
      W("Zeile II", "t einsetzen und mit der Koordinate des Stützpunkts vergleichen.", `\\text{II}:\\ ${tn(p[1])}+${tp(u[1])}\\cdot ${tp(t)}=${tn(II)}${Math.abs(II - q[1]) < 1e-9 ? `=${tn(q[1])}\\ \\checkmark` : `\\neq ${tn(q[1])}`}`),
    ]));
    const III = cl(p[2] + t * u[2]);
    const ok3 = Math.abs(III - q[2]) < 1e-9;
    steps.push(step("Setze t in die dritte Zeile ein. Stimmt die Gleichung?", [twoFixed(["Beide Seiten sind gleich", "Die Seiten sind verschieden"], ok3 ? 0 : 1, ok3 ? `Links ${fm(III)}, rechts ${fm(q[2])}: Die Zeile III ist erfüllt.` : `Links ${fm(III)}, rechts ${fm(q[2])}: Das passt nicht.`, { next: "Setze t in die dritte Zeile von g ein und vergleiche mit der Koordinate des Stützpunkts von h.", short: ok3 ? "Beide Seiten gleich." : "Die Seiten sind verschieden." })], "Links: x₃ von g mit diesem t, rechts: x₃ des Stützpunkts von h.", ok3 ? "Beide Seiten sind gleich" : "Die Seiten sind verschieden", [
      W("Zeile III", "Beide Seiten vergleichen.", `\\text{III}:\\ ${tn(p[2])}+${tp(u[2])}\\cdot ${tp(t)}=${tn(III)}${ok3 ? "=" : "\\neq "}${tn(q[2])}${ok3 ? "\\ \\checkmark" : ""}`),
    ]));
  }
  steps.push(step("Wie liegen g und h zueinander?", [lageChoice(rng, kind)], "Kollinear: Die Punktprobe entscheidet zwischen identisch und parallel. Nicht kollinear: Das Gleichungssystem entscheidet zwischen schneidend und windschief.", LAGE_TXT[kind], [
    W("Fazit", kind === "identisch" ? "Kollineare Richtungsvektoren, alle drei Zeilen der Punktprobe erfüllt." : kind === "parallel" ? "Kollineare Richtungsvektoren, aber der Stützpunkt von h liegt nicht auf g." : kind === "schneidend" ? "Nicht kollinear, alle drei Zeilen erfüllt: genau ein gemeinsamer Punkt." : "Nicht kollinear, die Prüfzeile widerspricht: kein gemeinsamer Punkt.", lageFormula("g", "h", kind)),
  ]));
  if (level === 3) {
    // Anzahl gemeinsamer Punkte; Schnittpunkt nur bei schneidend. showIf (immer erfüllt) lässt die Schrittzahl unsichtbar.
    const ropts = ["keinen gemeinsamen Punkt", "genau einen gemeinsamen Punkt", "unendlich viele gemeinsame Punkte"];
    const ri = kind === "schneidend" ? 1 : kind === "identisch" ? 2 : 0;
    const order = shuffle(rng, [0, 1, 2]);
    const optsS = order.map((i) => ropts[i]);
    const riS = order.indexOf(ri);
    const s5 = step("Wie viele gemeinsame Punkte haben g und h?", [{ t: "choice", options: optsS, answer: [riS], mistakes: optsS.map((_o, i) => (i === riS ? null : { option: i, message: kind === "identisch" ? "Identische Geraden stimmen in jedem Punkt überein." : kind === "schneidend" ? "Zwei verschiedene Geraden haben höchstens einen gemeinsamen Punkt; hier gibt es genau einen." : "Parallele verschiedene und windschiefe Geraden haben keinen Punkt gemeinsam.", next: "Denke an das Ergebnis des vorigen Schritts.", row: 0, short: "Passt nicht zur Lage." })).filter((m): m is NonNullable<typeof m> => !!m) }], "Denke an die Lage: Welche Lage hat wie viele gemeinsame Punkte?", ropts[ri], [W("Anzahl", "Folgt aus der Lage.", `\\text{${ropts[ri]}}`)]);
    steps.push({ ...s5, showIf: { step: 0, equals: [0, 1] } });
    if (kind === "schneidend" && c.para) {
      const S = (a as Cross).S ?? addV(a.p, mulV(a.u, c.para.r));
      steps.push(step("Berechne den Schnittpunkt S.", [ptInput(S as V3, { name: "S", wrongs: [{ v: addV(a.q, mulV(a.u, c.para.r)), message: "Setze den Parameter r in die Gleichung von g ein, nicht in die von h." }, { v: addV(a.p, mulV(a.v, c.para.s)), message: "Setze den Parameter s in die Gleichung von h ein." }] })], "Setze r in die Gleichung von g ein.", `S(${S.map(fm).join(" | ")})`, [
        W("Einsetzen", "r in die Gleichung von g einsetzen.", `\\overrightarrow{OS}=${texVec(a.p)}+${rP(c.para.r)}\\cdot ${texVec(a.u)}=${texVec(S as V3)}`),
      ]));
    }
  }
  return { intro: pairG(a, NM), steps, context: `untersuchen${level}-${kind}` };
}
reg("lage-untersuchen", (rng) => untersuchenTask(rng, 1), (rng) => untersuchenTask(rng, 2), (rng) => untersuchenTask(rng, 3));

// ===========================================================================
// 2. lage-parameter-schnitt

const PNAMES = ["a", "b", "k", "c"];
const AXIS = ["x₁", "x₂", "x₃"];
const symOf = (v: readonly number[], k: number, nm: string): (number | string)[] => v.map((x, i) => (i === k ? nm : x));
const lineSym = (name: string, p: readonly (number | string)[], u: readonly (number | string)[], par: string): Content => mt(`${name}\\colon\\ \\vec{x}=${vecSym(p)}+${par}\\cdot ${vecSym(u)}`);

/** Stufe 1: Parameter im Richtungsvektor von h; parallel für welches a */
function psLv1(rng: Rng): Draft | null {
  const nm = pick(rng, PNAMES);
  const [rn, rd] = pick(rng, [[2, 1], [3, 1], [-1, 1], [-2, 1], [1, 2], [-1, 2], [3, 2]] as [number, number][]);
  const r = cl(rn / rd);
  const k = randInt(rng, 0, 2);
  const u = retry(() => { const d = mulV(randDir(rng, 3, { maxZeros: 1 }), rd) as V3; return d[k] !== 0 && d.some((x, i) => i !== k && x !== 0) ? d : null; });
  const v = mulV(u, r) as V3;
  const aStar = v[k];
  const p = randV(rng, -3, 5);
  const ident = rng() < 0.4;
  const t0 = pick(rng, [-2, -1, 1, 2]);
  let q = ident ? (addV(p, mulV(u, t0)) as V3) : (addV(p, randV(rng, -3, 3)) as V3);
  if (!ident && isCollinear(addV(q, mulV(p, -1)), u)) return null;
  q = q as V3;
  if ([p, q, u, v].some((w) => w.some((x) => Math.abs(x) > 12))) return null;
  const j = [0, 1, 2].find((i) => i !== k && u[i] !== 0)!;
  const f1 = mx().t(`${tn(v[j])}=r\\cdot ${tp(u[j])}\\ \\Rightarrow\\ r=`);
  paraFieldFrac(f1, r);
  const s1 = step(`Der Richtungsvektor von h muss ein Vielfaches von dem von g sein. Bestimme den Faktor r aus der ${ORN[j]}n Zeile.`, [f1.done()], `Teile in einer Zeile ohne ${nm} die Komponente von h durch die von g.`, `r = ${rTxt(r)}`, [
    W(`Faktor aus Zeile ${ROWN[j]}`, `Eine Zeile ohne ${nm} liefert den Faktor.`, `\\text{${ROWN[j]}}:\\ ${tn(v[j])}=r\\cdot ${tp(u[j])}\\ \\Rightarrow\\ r=${rTex(r)}`),
  ]);
  const f2 = mx().t(`\\text{${ROWN[k]}}:\\ ${nm}=${rP(r)}\\cdot ${tp(u[k])}=`).num(aStar, misList(aStar, [mis(cl(r + u[k]), "Hier wird multipliziert, nicht addiert.", "Multipliziere den Faktor mit der Komponente von g.", 0, "ps.addiert"), ...(Math.abs(u[k] / r * 100 - Math.round(u[k] / r * 100)) < 1e-9 ? [mis(cl(u[k] / r), "Du hast durch den Faktor geteilt; die Komponente von h ist r mal die von g.", "Multipliziere r mit der Komponente von g.", 0, "ps.geteilt")] : [])]), { width: 3 }).done();
  const s2 = step(`Bestimme ${nm} aus der ${ORN[k]}n Zeile.`, [f2], `Setze den Faktor ein: ${nm} ist r mal die Komponente von g in dieser Zeile.`, `${nm} = ${fm(aStar)}`, [
    W(`Zeile ${ROWN[k]}`, "Faktor mal Komponente von g.", `\\text{${ROWN[k]}}:\\ ${nm}=${rP(r)}\\cdot ${tp(u[k])}=${tn(aStar)}`),
  ]);
  const kind: PairKind = ident ? "identisch" : "parallel";
  const s3 = step(`Wie liegen g und h für ${nm} = ${fm(aStar)} zueinander?`, [lageChoice(rng, kind, { kinds: ["identisch", "parallel", "schneidend", "windschief"] })], "Die Richtungsvektoren sind dann kollinear. Prüfe, ob der Stützpunkt von h auf g liegt.", LAGE_TXT[kind], [
    W("Punktprobe", ident ? "Der Stützpunkt von h liegt auf g." : "Der Stützpunkt von h liegt nicht auf g.", lageFormula("g", "h", kind)),
  ]);
  return { intro: [lineSym("g", p, u, "t"), lineSym("h", q, symOf(v, k, nm), "s")], steps: [s1, s2, s3], context: "ps1" };
}
function paraFieldFrac(f: ReturnType<typeof mx>, r: number): void {
  const [n, d] = rFracLocal(r);
  const i = f.slots.length;
  f.slots.push(N(n, [], { width: 2 }), N(d, [], { width: 2 }));
  f.tex += `\\frac{\\slot{${i}}}{\\slot{${i + 1}}}`;
  f.groups.push({ kind: "frac", num: i, den: i + 1, value: [n, d] });
}
function rFracLocal(r: number): [number, number] {
  for (let d = 1; d <= 6; d++) { const n = Math.round(r * d); if (Math.abs(n / d - r) < 1e-9) return [n, d]; }
  return [r, 1];
}

/** Stufe 2: Parameter im Stützvektor von h; schneiden für welches a */
function psLv2(rng: Rng): Draft | null {
  const nm = pick(rng, PNAMES);
  const c0 = cross(rng, { range: 3, dMax: 2, maxZeros: 1, cap: 8 });
  const k = randInt(rng, 0, 2);
  const others = [0, 1, 2].filter((i) => i !== k);
  const rows0 = lgsRows(c0);
  const det = rows0[others[0]].a * rows0[others[1]].b - rows0[others[1]].a * rows0[others[0]].b;
  if (det === 0) return null;
  const aStar = c0.q[k];
  const rowsSym = rows0.map((R, i) => (i === k ? `${nm}${c0.p[k] === 0 ? "" : c0.p[k] > 0 ? `-${c0.p[k]}` : `+${-c0.p[k]}`}` : tn(R.c)));
  const hq = symOf(c0.q, k, nm);
  const rowsTex = `\\begin{aligned}${[0, 1, 2].map((i) => `\\text{${ROWN[i]}}&\\quad ${lin2Tex(rows0[i].a, rows0[i].b)}=${rowsSym[i]}`).join("\\\\")}\\end{aligned}`;
  const nmS: Names = ["r", "s"];
  const ia = others[0], ib = others[1];
  const mkP = (which: "r" | "s") => {
    const val = which === "r" ? c0.r : c0.s;
    const other = which === "r" ? c0.s : c0.r;
    const f = mx().t(`${which}=`);
    f.num(val, misList(val, paraWrongs(val, other, which, which === "r" ? "s" : "r")), { width: 3 });
    return step(`Bestimme ${which} aus den beiden Zeilen ohne ${nm}.`, [f.done()], `Die Zeilen ${ROWN[ia]} und ${ROWN[ib]} enthalten ${nm} nicht: Sie bestimmen r und s.`, `${which} = ${fm(val)}`, solveW(rows0, ia, ib, c0.r, c0.s, nmS));
  };
  const fa = mx().t(`\\text{${ROWN[k]}}:\\ ${lin2Tex(rows0[k].a, rows0[k].b)}=${nm}${c0.p[k] === 0 ? "" : c0.p[k] > 0 ? `-${c0.p[k]}` : `+${-c0.p[k]}`}\\ \\Rightarrow\\ ${nm}=`).num(aStar, misList(aStar, [mis(cl(rows0[k].a * c0.r + rows0[k].b * c0.s), `Das ist die linke Seite der Zeile ${ROWN[k]}. Löse noch nach ${nm} auf.`, "Bringe die Zahl auf die andere Seite.", 0, "ps.nicht-aufgeloest"), mis(cl(rows0[k].a * c0.r + rows0[k].b * c0.s - c0.p[k]), `Prüfe das Vorzeichen beim Auflösen nach ${nm}.`, "Bringe die Zahl auf die andere Seite: Das Vorzeichen wechselt.", 0, "ps.vorzeichen")]), { width: 3 }).done();
  const s3 = step(`Bestimme ${nm} aus der ${ORN[k]}n Zeile mit den Werten von r und s.`, [fa], `Setze r und s in die Zeile mit ${nm} ein und löse nach ${nm} auf.`, `${nm} = ${fm(aStar)}`, [
    W(`Zeile ${ROWN[k]}`, `r und s einsetzen, nach ${nm} auflösen.`, `\\text{${ROWN[k]}}:\\ ${tp(rows0[k].a)}\\cdot ${rP(c0.r)}${rows0[k].b < 0 ? "-" : "+"}${tp(Math.abs(rows0[k].b))}\\cdot ${rP(c0.s)}=${tn(cl(rows0[k].a * c0.r + rows0[k].b * c0.s))}=${nm}${c0.p[k] === 0 ? "" : c0.p[k] > 0 ? `-${c0.p[k]}` : `+${-c0.p[k]}`}\\ \\Rightarrow\\ ${nm}=${tn(aStar)}`),
  ]);
  const s4 = step(`Berechne den Schnittpunkt S für ${nm} = ${fm(aStar)}.`, [ptInput(c0.S, { name: "S", wrongs: [{ v: addV(c0.q, mulV(c0.u, c0.s)), message: "r gehört zu g, s zu h." }] })], "Setze r in die Gleichung von g ein.", `S(${c0.S.map(fm).join(" | ")})`, [
    W("Einsetzen", "r in g einsetzen.", `\\overrightarrow{OS}=${texVec(c0.p)}+${rP(c0.r)}\\cdot ${texVec(c0.u)}=${texVec(c0.S)}`),
  ]);
  return { intro: [lineSym("g", c0.p, c0.u, "r"), lineSym("h", hq, c0.v, "s"), mt(rowsTex)], steps: [mergeSteps(`Bestimme r und s aus den beiden Zeilen ohne ${nm}.`, [mkP("r"), mkP("s")], { inline: true, hint: `Die Zeilen ${ROWN[ia]} und ${ROWN[ib]} enthalten ${nm} nicht: Sie bestimmen r und s.`, explanation: `r = ${fm(c0.r)}, s = ${fm(c0.s)}`, worked: mkP("r").worked, rowMap: (_p, r) => r }), s3, s4], context: "ps2" };
}

/** Stufe 3: Fallunterscheidung. h_a: a in einer Komponente des Richtungsvektors (Zeile k); die beiden Zeilen ohne a bestimmen das Verhalten */
function psLv3(rng: Rng): Draft | null {
  const nm = pick(rng, PNAMES);
  const k = randInt(rng, 0, 2);
  const oth = [0, 1, 2].filter((i) => i !== k);
  const f = pick(rng, [1, 2, -1, -2, 3] as number[]);
  const typ = pick(rng, ["T1", "T1", "T2", "T2", "T3"] as const);
  const u = randDir(rng, 3, { maxZeros: 0 });
  const p = randV(rng, -3, 4);
  const aPar = cl(f * u[k]);
  const vFix = mulV(u, f) as V3;
  const aX = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
  if (aX === aPar) return null;
  const r0 = pick(rng, [-2, -1, 1, 2]), s0 = pick(rng, [-2, -1, 1, 2]);
  const vX = vFix.map((x, i) => (i === k ? aX : x)) as V3;
  let q: V3;
  if (typ === "T3") q = addV(p, mulV(u, pick(rng, [-2, -1, 1, 2]))) as V3;
  else q = addV(addV(p, mulV(u, r0)), mulV(vX, -s0)) as V3;
  if (typ === "T2") { q = [...q] as V3; const i = pick(rng, oth); q[i] = cl(q[i] + pick(rng, [-2, -1, 1, 2])); }
  const hA = (a: number): Pair => ({ p, u, q, v: vFix.map((x, i) => (i === k ? a : x)) as V3 });
  const kindAt = (a: number) => kindOf(hA(a));
  const kPar = kindAt(aPar);
  if (kPar !== (typ === "T3" ? "identisch" : "parallel")) return null;
  const want: PairKind = typ === "T2" ? "windschief" : "schneidend";
  for (let a = -4; a <= 8; a++) if (a !== aPar && kindAt(a) !== want) return null;
  if ([p, q, u, vFix].some((w) => w.some((x) => Math.abs(x) > 12))) return null;
  const intro: Content[] = [lineSym("g", p, u, "t"), lineSym("h", q, symOf(vFix, k, nm), "s")];
  const s1 = step(`Für welchen Wert von ${nm} sind die Richtungsvektoren von g und h kollinear?`, [mx().t(`${nm}=`).num(aPar, misList(aPar, [mis(f, `Das ist der Faktor r. Gesucht ist ${nm}: der Faktor mal die Komponente von g in dieser Zeile.`, "Multipliziere r mit der Komponente von g.", 0, "ps3.faktor"), mis(u[k], `Das ist die Komponente von g. ${nm} ist das r-Fache davon.`, "Multipliziere r mit der Komponente von g.", 0, "ps3.u")]), { width: 3 }).done()], `Bestimme zuerst den Faktor aus einer Zeile ohne ${nm}, dann ${nm}.`, `${nm} = ${fm(aPar)}`, [
    W("Faktor", `In einer Zeile ohne ${nm}.`, `\\text{${ROWN[oth[0]]}}:\\ ${tn(vFix[oth[0]])}=r\\cdot ${tp(u[oth[0]])}\\ \\Rightarrow\\ r=${tn(f)}`),
    W(nm, `${nm} ist r mal die Komponente von g in Zeile ${ROWN[k]}.`, `${nm}=${rP(f)}\\cdot ${tp(u[k])}=${tn(aPar)}`),
  ]);
  const kinds3: PairKind[] = ["identisch", "parallel", "schneidend", "windschief"];
  const s2 = step(`Wie liegen g und h für ${nm} = ${fm(aPar)} zueinander?`, [lageChoice(rng, kPar, { kinds: kinds3, fixed: true })], "Die Richtungsvektoren sind dann kollinear. Prüfe den Stützpunkt von h.", LAGE_TXT[kPar], [
    W("Punktprobe", kPar === "identisch" ? "Der Stützpunkt von h liegt auf g." : "Der Stützpunkt von h liegt nicht auf g.", lageFormula("g", "h", kPar)),
  ]);
  const s3 = step(`Wie liegen g und h für alle anderen Werte von ${nm}?`, [lageChoice(rng, want, { kinds: ["schneidend", "windschief", "parallel"], fixed: true })], `Für ${nm} ≠ ${fm(aPar)} sind die Richtungsvektoren nicht kollinear. Haben die beiden Zeilen ohne ${nm} eine gemeinsame Lösung für r und s?`, LAGE_TXT[want], [
    W("Zeilen ohne " + nm, typ === "T2" ? "Diese beiden Zeilen widersprechen sich: Es gibt keine Lösung für r und s." : "Diese beiden Zeilen sind miteinander verträglich; die Zeile mit " + nm + " legt dann r und s fest.", lageFormula("g", "h", want)),
  ]);
  // Die Schrittzahl hängt von der Lage ab (Schnittpunkt nur bei schneidend): immer erfüllte Bedingung blendet die Gesamtzahl aus
  const steps = [s1, s2, { ...s3, showIf: { step: 1, equals: [0, 1, 2, 3] } }];
  if (want === "schneidend") {
    const hx = hA(aX);
    const ia = intersectAt(hx);
    if (!ia) return null;
    const S = ia.S;
    const rowsX = lgsRows(hx);
    const pr = ([[0, 1], [0, 2], [1, 2]] as [number, number][]).find(([i, j]) => rowsX[i].a * rowsX[j].b - rowsX[j].a * rowsX[i].b !== 0);
    if (!pr) return null;
    steps.push(step(`Berechne den Schnittpunkt S für ${nm} = ${fm(aX)}.`, [ptInput(S, { name: "S", wrongs: [{ v: p, message: "Das ist der Stützpunkt von g. Berechne zuerst t aus dem Gleichungssystem." }] })], `Löse das Gleichungssystem mit ${nm} = ${fm(aX)} und setze t in die Gleichung von g ein.`, `S(${S.map(fm).join(" | ")})`, [
      W(`Gleichungssystem für ${nm} = ${fm(aX)}`, "Beide Geraden gleichsetzen: Standardform der Zeilen.", lgsTex(rowsX, { names: ["t", "s"] })),
      ...solveW(rowsX, pr[0], pr[1], ia.r, ia.s, ["t", "s"]),
      W("Einsetzen", "Den Wert von t in die Gleichung von g einsetzen.", `\\overrightarrow{OS}=${texVec(p)}+${rP(ia.r)}\\cdot ${texVec(u)}=${texVec(S)}`),
    ]));
  }
  return { intro, steps, context: `ps3-${typ}` };
}
/** Schnittpunkt durch exaktes Aufzählen der Parameter (halbe Schritte) */
function intersectAt(a: Pair): { S: V3; r: number; s: number } | null {
  for (let r = -6; r <= 6; r += 0.5) for (let s = -6; s <= 6; s += 0.5) {
    const P1 = addV(a.p, mulV(a.u, r)), P2 = addV(a.q, mulV(a.v, s));
    if (P1.every((x, i) => Math.abs(x - P2[i]) < 1e-9)) return { S: P1, r, s };
  }
  return null;
}
reg("lage-parameter-schnitt", psLv1, psLv2, psLv3);
void shuffle; void mulR; void lineG; void coin; void pairG; void AXIS;
