// Jahrgang 12/13 · Kapitel 5.7 (Datei k12-k5b): ebene-par-bestandteile, ebene-par-drei-punkte, ebene-par-gerade-punkt, ebene-par-punktprobe.
// Ebenen E: x = p + r·u + s·w (Parameterform). Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.7.

import type { BlockDef, Content, Rng } from "../types";
import { closestTs, planePiece, r3dTidy } from "./util-k12-k5r3d";
import { Wfig, unkeyed } from "./util-k12-k5s";
import {
  N, addV, choiceOf, cl, coin, fm, isZeroV, mt, mulV, mx, pick, pm, ptInput, randInt, randV, shuffle, step, subV, tn, tp, texCol, texPt, texVec, vecInput, vecNm,
  type V3, type Wrong, onLine, crossV, dotV, n2V, isCollinear, makePair, texAB, ptLines, randDir, abLine,
} from "./util-k12-k5";
import { W, rowEqTex, addTerm, ynChoice, colTxt, diffWrongs, lineAt, lineGiven, optVec, planeAt, planeGiven, plInput, randGl, randPl, regIn, ROW, ratioTex, rowTex2, tSolve, type Pl, type Draft } from "./util-k12-k5b";

export const ebene1Blocks: BlockDef[] = [];
const reg = regIn(ebene1Blocks);
/** Zahl im Tipp: TeX-Schreibweise mit Minus und Dezimalkomma */
const hz = (x: number) => `$${tn(x)}$`;
/** negative Zahl als rechter Operand: in Klammern */
const hzP = (x: number) => `$${x < 0 ? `(${tn(x)})` : tn(x)}$`;
/** Spaltenvektor im Tipp */
const hCol = (v: readonly number[]) => `$(${v.map(tn).join("\\mid")})^T$`;
const ROWN = ["I", "II", "III"];
/** Tipp Stufe 1: erste Zeile einer Vektordifferenz, ohne das Ergebnis zu nennen */
function diffRetry(A: readonly number[], B: readonly number[], ans: readonly number[]): string {
  const i = [0, 1, 2].find((k) => Math.abs(cl(B[k] - A[k])) > 1e-9 && !ans.some((y) => Math.abs(y - A[k]) < 1e-9) && !ans.some((y) => Math.abs(y - B[k]) < 1e-9));
  return i === undefined
    ? "Subtrahiere in jeder Zeile die Koordinate des Fußpunkts von der des Zielpunkts."
    : `In Zeile ${ROWN[i]} rechnest du ${hz(B[i])} − ${hzP(A[i])}. Rechne so alle Zeilen aus.`;
}
/** Tipp Stufe 1: Punkt in der Parameterform, ohne die gesuchten Koordinaten zu nennen */
function planePointRetry(E: Pl, r: number, s: number, ans: readonly number[]): string {
  const part = (coef: number, vec: V3, other: string): string | undefined => {
    for (const i of [0, 1, 2]) {
      const pr = cl(coef * vec[i]);
      if (Math.abs(pr) < 1e-9) continue;
      if (ans.some((y) => Math.abs(y - pr) < 1e-9) || ans.some((y) => Math.abs(y - E.p[i]) < 1e-9)) continue;
      return `Rechne Zeile ${ROWN[i]} zuerst ${hz(coef)} · ${hzP(vec[i])} = ${hz(pr)}. Addiere dann ${other} und den Stützvektor ${hz(E.p[i])}.`;
    }
    return undefined;
  };
  return (r !== 0 ? part(r, E.u, "den Anteil von s") : undefined) ?? (s !== 0 ? part(s, E.w, "den Anteil von r") : undefined) ?? "Setze beide Parameter ein und rechne zuerst die Produkte mit den Spannvektoren.";
}
/** Tipp Stufe 1: dritte Koordinate aus r und s, ohne das Ergebnis zu nennen */
function coord3Retry(p: number, u: number, w: number, r: number, s: number, val: number, i: number): string {
  const pr = cl(r * u), ps = cl(s * w);
  const rSafe = Math.abs(pr - val) > 1e-9 && Math.abs(p - val) > 1e-9;
  const sSafe = Math.abs(ps - val) > 1e-9 && Math.abs(p - val) > 1e-9;
  if (rSafe && Math.abs(pr) > 1e-9) return `In Zeile ${ROWN[i]} rechnest du zuerst ${hz(r)} · ${hzP(u)} = ${hz(pr)}. Zähle dann ${hz(s)} · ${hzP(w)} und ${hzP(p)} dazu.`;
  if (sSafe && Math.abs(ps) > 1e-9) return `In Zeile ${ROWN[i]} rechnest du zuerst ${hz(s)} · ${hzP(w)} = ${hz(ps)}. Zähle dann ${hz(r)} · ${hzP(u)} und ${hzP(p)} dazu.`;
  return `Rechne in Zeile ${ROWN[i]} zuerst beide Produkte aus und zähle dann den Stützwert ${hz(p)} dazu.`;
}
const sgn = (x: number) => (x < 0 ? "-" : "+");
const cT = (c: number, v: string) => (c === 1 ? v : c === -1 ? `-${v}` : `${tn(c)}\\cdot ${v}`);
const cA = (c: number, v: string) => (Math.abs(c) === 1 ? v : `${tn(Math.abs(c))}\\cdot ${v}`);
/** a·r ± b·s = rhs */
const lin2 = (a: number, b: number, rhs: number) => `${cT(a, "r")}${b < 0 ? "-" : "+"}${cA(b, "s")}=${tn(rhs)}`;
const rat = (num: V3, den: V3, k: number) => { const i = den.findIndex((x) => x !== 0); return ratioTex("r", num[i], den[i], k); };
const planeTxt = (p: V3, u: V3, w: V3) => `x = ${colTxt(p)} + r · ${colTxt(u)} + s · ${colTxt(w)}`;

/** Zeile p + u·r + w·s = rhs (mit Nullen sichtbar) */
const rsRow = (p: number, u: number, w: number, rhs: number) => `${tn(p)}${u === 0 ? "" : `${sgn(u)}${Math.abs(u) === 1 ? "r" : `${tn(Math.abs(u))}\\cdot r`}`}${w === 0 ? "" : `${sgn(w)}${Math.abs(w) === 1 ? "s" : `${tn(Math.abs(w))}\\cdot s`}`}=${tn(rhs)}`;

// ===========================================================================
// 1. ebene-par-bestandteile

function ptWrongsRS(E: Pl, r0: number, s0: number): Wrong[] {
  const w: Wrong[] = [];
  const cand: [number, number][] = [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1]];
  for (const [r, s] of cand) {
    if (r === r0 && s === s0) continue;
    w.push({ v: planeAt(E, r, s), message: `Das ist der Punkt für r = ${fm(r)} und s = ${fm(s)}; hier sind r = ${fm(r0)} und s = ${fm(s0)} gegeben.`, next: "Setze die gegebenen Werte für r und s ein." });
  }
  return w.slice(0, 4);
}
function bsLv1(rng: Rng): Draft | null {
  const E = randPl(rng, { pLo: -4, pHi: 6, dLo: -3, dHi: 4 });
  if ([E.p, E.u, E.w].some(isZeroV) || new Set([E.p.join(), E.u.join(), E.w.join()]).size < 3) return null;
  const role = pick(rng, ["Stützvektor", "Spannvektor zu r", "Spannvektor zu s"] as const);
  const rightV = role === "Stützvektor" ? E.p : role === "Spannvektor zu r" ? E.u : E.w;
  const names: [string, V3][] = [["Stützvektor", E.p], ["Spannvektor zu r", E.u], ["Spannvektor zu s", E.w]];
  const wrongs = names.filter(([n]) => n !== role).map(([n, v]) => ({ text: optVec(v), message: n === "Stützvektor" ? "Das ist der Stützvektor: Er steht ohne Parameter." : `Das ist der ${n}: Er steht hinter dem Parameter ${n.endsWith("r") ? "r" : "s"}.`, next: "Der Stützvektor steht ohne Parameter, jeder Spannvektor hinter einem Parameter." }));
  const s1 = step(`Welcher Teil der Gleichung ist der ${role === "Stützvektor" ? "Stützvektor" : role}?`, [planeGiven("E", E.p, E.u, E.w), choiceOf(rng, optVec(rightV), wrongs)], role === "Stützvektor" ? "Suche in der Gleichung den Vektor, vor dem kein Parameter r oder s steht. Welcher ist das?" : `Ein Spannvektor wird mit seinem Parameter multipliziert. Welcher Vektor steht direkt hinter „${role.endsWith("r") ? "r" : "s"} ·“?`, colTxt(rightV), [
    W("Aufbau", "Stützvektor, zwei Parameter mit ihren Spannvektoren.", `\\begin{aligned}E\\colon\\ \\vec{x}&=\\underbrace{${texVec(E.p)}}_{\\text{Stützvektor}}\\\\&\\quad+r\\cdot\\underbrace{${texVec(E.u)}}_{\\text{Spannvektor}}\\\\&\\quad+s\\cdot\\underbrace{${texVec(E.w)}}_{\\text{Spannvektor}}\\end{aligned}`),
    W("Antwort", `Der gesuchte Vektor ist der ${role}.`, `${texVec(rightV)}`),
  ]);
  const [r0, s0] = pick(rng, [[0, 0], [1, 0], [0, 1], [1, 1], [2, 0], [0, 2]] as [number, number][]);
  const P = planeAt(E, r0, s0);
  const s2 = step(`Welchen Punkt P beschreibt die Gleichung für r = ${fm(r0)} und s = ${fm(s0)}?`, [ptInput(P, { name: "P", wrongs: ptWrongsRS(E, r0, s0) })], `Rechne in E zeilenweise: ${hz(r0)} mal die Komponenten von u, ${hz(s0)} mal die von w, dann plus p. Welcher Punkt entsteht?`, `P(${P.map(fm).join(" | ")})`, [
    W("Einsetzen", "Werte für r und s einsetzen.", `\\vec{x}\\left(${tn(r0)},\\,${tn(s0)}\\right)=${texVec(E.p)}${addTerm(r0, texVec(E.u))}${addTerm(s0, texVec(E.w))}`),
    W("Ausrechnen", "Zeilenweise.", `=${texCol([0, 1, 2].map((i) => rowTex2(E.p[i], r0, E.u[i], s0, E.w[i])))}=${texVec(P)}`),
  ]);
  if (r0 !== 0 || s0 !== 0) s2.hintRetry = planePointRetry(E, r0, s0, P);
  return { intro: [], steps: [s1, s2], context: `bestandteile1-${role}` };
}

const KIND_OPTS = ["eine Ebene", "eine Gerade", "einen Punkt"];
function kindStep(rng: Rng, intro: Content[], right: number, why: string[], hint = "Zähle die Richtungen, in die man von der Stütze aus gehen kann: Wie viele unabhängige Spannvektoren gibt es?"): ReturnType<typeof step> {
  const msgs = [
    "Zwei Spannvektoren spannen nur dann eine Ebene auf, wenn sie nicht Vielfache voneinander sind.",
    "Eine Gerade entsteht, wenn alle Punkte in nur eine Richtung laufen: Prüfe, wie viele unabhängige Richtungen es gibt.",
    "Ein einzelner Punkt entsteht nur, wenn beide Spannvektoren der Nullvektor sind.",
  ];
  return step("Was beschreibt die Gleichung?", [...intro, choiceOf(rng, KIND_OPTS[right], KIND_OPTS.filter((_, i) => i !== right).map((t) => ({ text: t, message: msgs[KIND_OPTS.indexOf(t)], next: "Prüfe, ob die Spannvektoren Vielfache voneinander sind.", short: msgs[KIND_OPTS.indexOf(t)] })))], hint, KIND_OPTS[right], [
    W("Spannvektoren untersuchen", why[0], why[1]),
    W("Ergebnis", `Die Gleichung beschreibt ${KIND_OPTS[right]}.`, `\\text{${KIND_OPTS[right][0].toUpperCase() + KIND_OPTS[right].slice(1)}}`),
  ]);
}
function bsLv2(rng: Rng): Draft | null {
  const u = randDir(rng, 3, { maxZeros: 1 });
  const col = rng() < 0.55;
  const k = pick(rng, [2, 3, -1, -2]);
  const w = col ? mulV(u, k) : randV(rng, -3, 4);
  if (isZeroV(w) || w.some((x) => Math.abs(x) > 9) || (!col && isCollinear(u, w))) return null;
  const E: Pl = { p: randV(rng, -4, 6), u, w };
  const o = ["Ja, sie sind Vielfache voneinander", "Nein, sie sind keine Vielfachen voneinander"];
  const s1 = step("Sind die beiden Spannvektoren Vielfache voneinander?", [planeGiven("E", E.p, E.u, E.w), { t: "choice", options: o, answer: [col ? 0 : 1], mistakes: [{ option: col ? 1 : 0, message: col ? "Die Komponenten haben in jeder Zeile denselben Faktor: Die Spannvektoren sind Vielfache." : "Der Faktor aus einer Zeile passt nicht zu allen Zeilen: Die Spannvektoren sind keine Vielfachen.", next: "Bestimme aus einer Zeile einen Faktor und prüfe ihn in den anderen Zeilen.", row: 0, short: col ? "Gleicher Faktor in jeder Zeile." : "Der Faktor passt nicht überall." }] }], `Vergleiche ${hCol(E.u)} und ${hCol(E.w)}: Passt ein gemeinsamer Faktor in allen Zeilen?`, o[col ? 0 : 1], [
    W("Faktor suchen", "Aus einer Zeile ein Verhältnis bilden und in den anderen prüfen.", col ? `${texVec(w)}=${tp(k)}\\cdot ${texVec(u)}` : `${texVec(w)}\\neq r\\cdot ${texVec(u)}`),
    W("Ergebnis", col ? "Die Spannvektoren sind Vielfache." : "Die Spannvektoren sind keine Vielfachen.", col ? "\\vec{w}\\parallel\\vec{u}" : "\\vec{w}\\nparallel\\vec{u}"),
  ]);
  const fk = mx().t(`${texVec(w)}=`).num(k, [pm(cl(1 / k), "Das ist der Kehrwert: Der Vektor links ist das Vielfache des Vektors rechts.", "Der Faktor gehört zu w = r · u.", "Teile eine Komponente von w durch die von u.", 0, undefined, "ebene.kehrwert")].filter((m) => Math.abs(m.value - k) > 1e-9), { width: 3 }).t(`\\cdot ${texVec(u)}`).done();
  const i0 = [0, 1, 2].find((i) => E.u[i] !== 0) ?? 0;
  const s2 = step("Bestimme den Faktor: Der zweite Spannvektor ist das Vielfache des ersten.", [fk], `Teile ${hz(E.w[i0])} durch ${hz(E.u[i0])}: Passt der Faktor in den anderen Zeilen?`, `r = ${fm(k)}`, [
    W("Faktor", "Eine Zeile mit Komponente ungleich 0.", rat(w, u, k)),
    W("Probe", "Der Faktor passt in jeder Zeile.", `${tp(k)}\\cdot ${texVec(u)}=${texVec(w)}`),
  ]);
  s2.showIf = { step: 0, equals: [0] };
  const s3 = kindStep(rng, [], col ? 1 : 0, [col ? "Beide Spannvektoren zeigen in dieselbe Richtung (oder die Gegenrichtung)." : "Die Spannvektoren zeigen in zwei verschiedene Richtungen.", col ? `${texVec(w)}=${tp(k)}\\cdot ${texVec(u)}` : `${texVec(w)}\\neq r\\cdot ${texVec(u)}`], `Die Spannvektoren sind Vielfache: Wie viele unabhängige Richtungen bleiben dann?`);
  return { intro: [], steps: [s1, s2, s3], context: col ? "bestandteile2-gerade" : "bestandteile2-ebene" };
}

function bsLv3(rng: Rng): Draft | null {
  if (coin(rng)) {
    // Nullvektor / kollinear / unabhängig
    const kind = pick(rng, ["ebene", "ebene", "gerade-null", "gerade-null", "punkt", "gerade-koll"] as const);
    const u0 = randDir(rng, 3, { maxZeros: 1 }), w0 = randV(rng, -3, 4);
    let u: V3 = u0, w: V3 = w0;
    if (kind === "ebene") { if (isZeroV(w) || isCollinear(u, w)) return null; }
    else if (kind === "gerade-null") { if (coin(rng)) w = [0, 0, 0]; else { u = [0, 0, 0]; w = u0; } }
    else if (kind === "punkt") { u = [0, 0, 0]; w = [0, 0, 0]; }
    else { w = mulV(u0, pick(rng, [2, -1, -2, 3])); if (w.some((x) => Math.abs(x) > 9)) return null; }
    const E: Pl = { p: randV(rng, -4, 6), u, w };
    const nullCount = [u, w].filter(isZeroV).length;
    const s1 = step("Wie viele der beiden Spannvektoren sind der Nullvektor?", [planeGiven("E", E.p, E.u, E.w), { t: "text", parts: ["Anzahl: ", N(nullCount, [pm(nullCount === 0 ? 1 : nullCount - 1, "Zähle genau: Nur ein Vektor mit allen Komponenten 0 ist der Nullvektor.", "Ein Vektor mit einer Komponente ungleich 0 ist nicht der Nullvektor.", "Prüfe jeden Spannvektor einzeln.", 0, undefined, "ebene.null-zaehlen"), pm(nullCount + 1, "Zähle genau: Nur ein Vektor mit allen Komponenten 0 ist der Nullvektor.", "Ein Vektor mit einer Komponente ungleich 0 ist nicht der Nullvektor.", "Prüfe jeden Spannvektor einzeln.", 0, undefined, "ebene.null-zaehlen")].filter((m) => m.value >= 0 && m.value <= 2), { width: 3 })] }], `Prüfe ${hCol(u)} und ${hCol(w)} einzeln: Sind in einem Vektor alle drei Komponenten 0?`, String(nullCount), [
      W("Spannvektoren ansehen", "Nur ein Vektor ohne eine Komponente ungleich 0 ist der Nullvektor.", `\\vec{u}=${texVec(u)},\\quad\\vec{w}=${texVec(w)}`),
      W("Zählen", `Anzahl der Nullvektoren: ${nullCount}.`, `${nullCount}`),
    ]);
    s1.hintRetry = `Der Nullvektor hat in jeder Zeile eine 0. Schau dir zuerst ${hCol(u)} an, dann ${hCol(w)}.`;
    const right = kind === "ebene" ? 0 : kind === "punkt" ? 2 : 1;
    const why = kind === "ebene" ? ["Die Spannvektoren sind keine Vielfachen: Es gibt zwei unabhängige Richtungen.", `${texVec(w)}\\neq r\\cdot ${texVec(u)}`] : kind === "punkt" ? ["Beide Spannvektoren sind der Nullvektor: Man kommt von der Stütze aus nirgendwohin.", `\\vec{u}=\\vec{w}=\\vec{o}`] : kind === "gerade-null" ? ["Ein Spannvektor ist der Nullvektor: Es bleibt nur eine Richtung.", `\\vec{${isZeroV(u) ? "u" : "w"}}=\\vec{o}`] : ["Die Spannvektoren sind Vielfache voneinander: Es bleibt nur eine Richtung.", `${texVec(w)}=r\\cdot ${texVec(u)}`];
    return { intro: [], steps: [s1, kindStep(rng, [], right, why, `Vergleiche ${hCol(u)} und ${hCol(w)}: Sind sie Vielfache, und ist einer der Nullvektor?`)], context: `bestandteile3-${kind}` };
  }
  // Parameter a: für welches a ist die Gleichung keine Ebene?
  const k = pick(rng, [2, 3, -1, -2]);
  const u0 = randInt(rng, 1, 3) * (coin(rng) ? 1 : -1), u1 = randInt(rng, 1, 3) * (coin(rng) ? 1 : -1);
  const a0 = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
  const c = cl(a0 * k);
  const p = randV(rng, -3, 4);
  const aTest = coin(rng) ? a0 : pick(rng, [-2, -1, 0, 1, 2, 3, 5].filter((x) => x !== a0));
  const tex = `\\begin{aligned}E\\colon\\ \\vec{x}&=${texVec(p)}\\\\&\\quad+r\\cdot\\begin{pmatrix}${tn(u0)}\\\\${tn(u1)}\\\\a\\end{pmatrix}+s\\cdot ${texVec([cl(k * u0), cl(k * u1), c])}\\end{aligned}`;
  const s1 = step("Die ersten beiden Komponenten des zweiten Spannvektors sind ein Vielfaches der ersten beiden Komponenten des ersten. Welchen Faktor?", [mt(tex), { t: "text", parts: ["Faktor: ", N(k, [pm(cl(1 / k), "Das ist der Kehrwert: Der zweite Vektor ist das Vielfache des ersten.", "Der Faktor gehört zu w = r · u.", "Teile die Komponente von w durch die von u.", 0, undefined, "ebene.kehrwert")].filter((m) => Math.abs(m.value - k) > 1e-9), { width: 3 })] }], `Vergleiche in der ersten Zeile ${hz(u0)} und ${hz(k * u0)}. Wie hängen die beiden Zahlen zusammen?`, `${fm(k)}`, [
    W("Erste Zeile", "Faktor aus der ersten Zeile.", ratioTex("r", k * u0, u0, k)),
    W("Zweite Zeile", "Probe in der zweiten Zeile.", `${tn(k * u1)}=${tp(k)}\\cdot ${tp(u1)}`),
  ]);
  s1.hintRetry = `Suche die Zahl, mit der du ${hz(u0)} malnehmen musst, um ${hz(k * u0)} zu erhalten. Prüfe sie dann in der zweiten Zeile mit ${hz(u1)} und ${hz(k * u1)}.`;
  const s2 = step("Für welchen Wert von a sind die Spannvektoren Vielfache voneinander (dritte Komponente)?", [mt(tex), mx().t(`${tn(c)}=${tp(k)}\\cdot a\\ \\Rightarrow\\ a=`).num(a0, [pm(c, "Das ist die dritte Komponente des zweiten Vektors: Teile noch durch den Faktor.", "Die dritte Komponente von u ist a, nicht das Vielfache.", "Teile durch den Faktor aus dem ersten Schritt.", 0, undefined, "ebene.nicht-geteilt"), pm(cl(c * k), "Multipliziere nicht: a ist die Komponente des ersten Vektors.", "Es gilt w = Faktor mal u.", "Teile durch den Faktor.", 0, undefined, "ebene.mal")].filter((m) => Math.abs(m.value - a0) > 1e-9), { width: 3 }).done()], `In Zeile III steht ${hz(c)} = ${hz(k)} · a: Welcher Wert von a löst die Gleichung?`, `a = ${fm(a0)}`, [
    W("Dritte Zeile", "Auch die dritte Zeile muss denselben Faktor haben.", `${tn(c)}=${tp(k)}\\cdot a`),
    W("Nach a auflösen", "Durch den Faktor teilen.", `a=\\frac{${tn(c)}}{${tp(k)}}=${tn(a0)}`),
  ]);
  const uT: V3 = [u0, u1, aTest], wT: V3 = [cl(k * u0), cl(k * u1), c];
  const isLine = isCollinear(uT, wT);
  const s3 = kindStep(rng, [mt(`a=${tn(aTest)}`)], isLine ? 1 : 0, [isLine ? "Für diesen Wert von a sind die Spannvektoren Vielfache voneinander." : "Für diesen Wert von a sind die Spannvektoren keine Vielfachen voneinander.", isLine ? `${texVec(wT)}=${tp(k)}\\cdot ${texVec(uT)}` : `${texVec(wT)}\\neq ${tp(k)}\\cdot ${texVec(uT)}`], `Vergleiche ${hCol(uT)} und ${hCol(wT)}: Sind sie für a = ${hz(aTest)} Vielfache?`);
  s3.instruction = `Was beschreibt die Gleichung für a = ${fm(aTest)}?`;
  return { intro: [], steps: [s1, s2, s3], context: "bestandteile3-parameter" };
}
reg("ebene-par-bestandteile", bsLv1, bsLv2, bsLv3);

/** Kontrollbild an den Lösungsweg eines Schritts hängen (ohne gültige Skizze: nichts) */
function withFig<T extends ReturnType<typeof step>>(s: T, fig: Content | null, text: string, title = "Kontrolle im Bild"): T {
  if (fig) s.worked = [...(s.worked ?? []), Wfig(title, text, fig)];
  return s;
}
/** Dreieck aus drei Punkten mit Ebenenstück und den Spannvektoren vom Stützpunkt X aus (F182) */
function triPlaneFig(names: string[], pts: V3[], sup: number, plane = true) {
  const others = [0, 1, 2].filter((i) => i !== sup);
  const vl = (a: string, b: string) => `$\\overrightarrow{${a}${b}}$`;
  return r3dTidy({
    points: pts.map((p, i) => ({ at: p, label: names[i] })),
    ...(plane ? { planes: [{ points: pts, color: "g1" as const }] } : {}),
    segments: [
      ...others.map((i) => ({ from: pts[sup], to: pts[i], arrow: true, color: "g2" as const, label: vl(names[sup], names[i]) })),
      { from: pts[others[0]], to: pts[others[1]], color: "aux" as const, dashed: true },
    ],
  });
}

// ===========================================================================
// 2. ebene-par-drei-punkte

const TRI: [string, string, string][] = [["A", "B", "C"], ["K", "L", "M"], ["F", "G", "H"]];
/** unabhängiger zweiter Spannvektor (nur für ausgeblendete Schritte, deren Ebene sonst entartet wäre) */
const indepW = (u: V3, w: V3): V3 => (!isZeroV(crossV(u, w)) ? w : u[0] === 0 && u[1] === 0 ? [1, 0, 0] : [-u[1], u[0], 0]);
function planeStep(instruction: string, E0: Pl, supportName: string, o: { prescribe?: boolean } = {}) {
  const E: Pl = { ...E0, w: indepW(E0.u, E0.w) };
  const f = plInput("E", E.p, E.u, E.w, { plane: { of: E } });
  if (o.prescribe) f.groups = [...(f.groups ?? []), { kind: "vec", v: [0, 1, 2], rule: { is: "equal", to: [...E.p] }, name: "Stützvektor" }];
  const s = step(instruction, [f], `Nimm ${hCol(E.p)} als Stütze: Welche beiden Vektoren spannen die Ebene auf?`, planeTxt(E.p, E.u, E.w), [
    W("Stützvektor", `Der Ortsvektor von ${supportName} liegt in der Ebene.`, `\\vec{p}=${vecNm(supportName)}=${texVec(E.p)}`),
    W("Spannvektoren", "Zwei Vektoren, die in der Ebene liegen und keine Vielfachen voneinander sind.", `\\vec{u}=${texVec(E.u)},\\quad\\vec{w}=${texVec(E.w)}`),
    W("Gleichung", "Stützvektor plus r mal u plus s mal w.", `E\\colon\\ \\vec{x}=${texVec(E.p)}+r\\cdot ${texVec(E.u)}+s\\cdot ${texVec(E.w)}`),
  ]);
  s.hintRetry = "Setze den Stützvektor und die beiden Spannvektoren in die Parameterform ein: vor dem ersten Spannvektor steht r, vor dem zweiten s.";
  return s;
}
const vecStep = (na: string, nb: string, A: V3, B: V3, ask = "Berechne den Vektor") => {
  const AB = subV(B, A);
  const s = step(`${ask} von ${na} nach ${nb}.`, [vecInput(AB, { lead: `${texAB(na, nb)}=`, wrongs: diffWrongs(A, B, na, nb) })], `Rechne ${nb}${hCol(B)} minus ${na}${hCol(A)}: Welche Koordinaten hat der Verbindungsvektor?`, colTxt(AB), [
    W("Ortsvektoren", "Spitze minus Fuß.", `${texAB(na, nb)}=${vecNm(nb)}-${vecNm(na)}`),
    W("Zeilenweise", `Koordinaten von ${nb} minus Koordinaten von ${na}.`, abLine(na, nb, A, B)),
  ]);
  s.hintRetry = diffRetry(A, B, AB);
  return s;
};
/** unabhängige gleichartige Schritte zu EINEM Schritt: Eingabezeilen untereinander, Lösungswege nacheinander */
const joinSteps = (instruction: string, hint: string, explanation: string, ...ss: ReturnType<typeof step>[]) =>
  step(instruction, ss.flatMap((x) => x.content), hint, explanation, ss.flatMap((x) => x.worked ?? []));
/** zwei Verbindungsvektoren vom selben Fuß in EINEM Schritt */
const vecPair = (na: string, nb: string, nc: string, A: V3, B: V3, C: V3, ask = "Berechne die Vektoren") => {
  const AB = subV(B, A), AC = subV(C, A);
  const s = joinSteps(`${ask} von ${na} nach ${nb} und von ${na} nach ${nc}.`, `Rechne zuerst ${nb}${hCol(B)} minus ${na}${hCol(A)}: Welche Koordinaten hat ${na}${nb}? Danach dasselbe mit ${nc}${hCol(C)}.`, `${colTxt(AB)} und ${colTxt(AC)}`, vecStep(na, nb, A, B, ask), vecStep(na, nc, A, C, ask));
  const i = [0, 1, 2].find((k) => Math.abs(cl(B[k] - A[k])) > 1e-9 && Math.abs(cl(C[k] - A[k])) > 1e-9);
  s.hintRetry = i === undefined
    ? "Rechne in jeder Zeile Zielpunkt minus Fußpunkt, einmal für den ersten und einmal für den zweiten Vektor."
    : `In Zeile ${ROWN[i]} rechnest du zuerst ${hz(B[i])} − ${hzP(A[i])} für ${na}${nb}. Bei ${na}${nc} rechnest du genauso ${hz(C[i])} − ${hzP(A[i])}.`;
  return s;
};
function dpLv1(rng: Rng): Draft | null {
  const [na, nb, nc] = pick(rng, TRI);
  const A = randV(rng, -2, 5), B = randV(rng, -2, 5), C = randV(rng, -2, 5);
  const AB = subV(B, A), AC = subV(C, A);
  if (isZeroV(AB) || isZeroV(AC) || isCollinear(AB, AC) || [AB, AC].some((v) => v.some((x) => Math.abs(x) > 8))) return null;
  const fig = triPlaneFig([na, nb, nc], [A, B, C], 0);
  return { intro: [...ptLines([[na, A], [nb, B], [nc, C]]), ...(fig ? [unkeyed(fig)] : [])], steps: [vecPair(na, nb, nc, A, B, C), planeStep(`Stelle eine Gleichung der Ebene durch ${na}, ${nb} und ${nc} auf.`, { p: A, u: AB, w: AC }, na)], context: "drei1" };
}
function dpLv2(rng: Rng): Draft | null {
  const names = pick(rng, TRI);
  const pts: V3[] = [randV(rng, -5, 3), randV(rng, -5, 3), randV(rng, -5, 3)];
  const sup = randInt(rng, 0, 2);
  const others = [0, 1, 2].filter((i) => i !== sup);
  const X = pts[sup], Y = pts[others[0]], Z = pts[others[1]];
  const XY = subV(Y, X), XZ = subV(Z, X);
  if (pts.flat().filter((x) => x < 0).length < 3 || isZeroV(XY) || isZeroV(XZ) || isCollinear(XY, XZ) || [XY, XZ].some((v) => v.some((x) => Math.abs(x) > 8))) return null;
  const nx = names[sup], ny = names[others[0]], nz = names[others[1]];
  const fig = triPlaneFig(names, pts, sup);
  return { intro: [...ptLines(names.map((n, i) => [n, pts[i]] as [string, V3])), ...(fig ? [unkeyed(fig)] : [])], steps: [vecPair(nx, ny, nz, X, Y, Z), planeStep(`Stelle eine Gleichung der Ebene durch ${names.join(", ")} auf. Der Stützvektor ist der Ortsvektor von ${nx}.`, { p: X, u: XY, w: XZ }, nx, { prescribe: true })], context: `drei2-${sup}` };
}
function dpLv3(rng: Rng): Draft | null {
  const [na, nb, nc] = pick(rng, TRI);
  const col = rng() < 0.4;
  const dec = !col && rng() < 0.4;
  const A: V3 = dec ? [randInt(rng, -2, 4) + 0.5, randInt(rng, -2, 4), randInt(rng, -2, 4)] : randV(rng, -3, 4);
  const AB = randV(rng, -3, 3);
  const k = pick(rng, [2, 3, -1, -2]);
  const AC = col ? mulV(AB, k) : dec ? [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3) + 0.5] as V3 : randV(rng, -3, 3);
  if (isZeroV(AB) || isZeroV(AC) || (!col && isCollinear(AB, AC)) || [AB, AC].some((v) => v.some((x) => Math.abs(x) > 9))) return null;
  const B = addV(A, AB), C = addV(A, AC);
  const o = ["Ja, sie sind Vielfache voneinander", "Nein, sie sind keine Vielfachen voneinander"];
  const sK = step(`Sind ${na}${nb} und ${na}${nc} Vielfache voneinander?`, [{ t: "choice", options: o, answer: [col ? 0 : 1], mistakes: [{ option: col ? 1 : 0, message: col ? `Alle Komponenten von ${na}${nc} sind dasselbe Vielfache der Komponenten von ${na}${nb}: Die Punkte liegen auf einer Geraden.` : "Der Faktor aus einer Zeile passt nicht zu allen Zeilen: Die Vektoren sind keine Vielfachen.", next: "Bestimme aus einer Zeile einen Faktor und prüfe ihn in den anderen Zeilen.", row: 0, short: col ? "Gleicher Faktor in jeder Zeile." : "Der Faktor passt nicht überall." }] }], `Vergleiche ${hCol(AB)} und ${hCol(AC)}: Passt ein gemeinsamer Faktor in allen Zeilen?`, o[col ? 0 : 1], [
    W("Faktor suchen", "Aus einer Zeile ein Verhältnis bilden und in den anderen prüfen.", col ? `${texVec(AC)}=r\\cdot ${texVec(AB)}` : `${texVec(AC)}\\neq r\\cdot ${texVec(AB)}`),
    W("Ergebnis", col ? "Die Punkte liegen auf einer Geraden." : "Die Punkte liegen nicht auf einer Geraden.", col ? `${na},\\ ${nb},\\ ${nc}\\ \\text{kollinear}` : `${na},\\ ${nb},\\ ${nc}\\ \\text{nicht kollinear}`),
  ]);
  // Lösungsweg (in der Aufgabe würde das Bild zeigen, ob die Punkte auf einer Geraden liegen)
  withFig(sK, col
    ? r3dTidy({ points: [{ at: A, label: na }, { at: B, label: nb }, { at: C, label: nc }], lines: [{ p: A, u: AB, ts: [0, 1, k], color: "g2" }] })
    : triPlaneFig([na, nb, nc], [A, B, C], 0),
  col ? `${na}, ${nb} und ${nc} liegen auf einer Geraden – dreh das Bild: Es gibt viele Ebenen, die diese Gerade enthalten.` : `${na}, ${nb} und ${nc} bilden ein echtes Dreieck: Die Pfeile ${na}${nb} und ${na}${nc} spannen genau eine Ebene auf.`);
  const wGl: V3 = col ? (AB[0] === 0 && AB[1] === 0 ? [1, 0, 0] : [-AB[1], AB[0], 0]) : AC;
  const sGl = planeStep(`Stelle eine Gleichung der Ebene durch ${na}, ${nb} und ${nc} auf.`, { p: A, u: AB, w: wGl }, na);
  sGl.showIf = { step: 1, equals: [1] };
  const i0 = [0, 1, 2].find((i) => AB[i] !== 0 && AC[i] !== 0) ?? 0;
  const sR = step(`Bestimme den Faktor r mit ${na}${nc} = r · ${na}${nb}.`, [{ t: "text", parts: ["r = ", N(k, [pm(cl(1 / k), "Das ist der Kehrwert: Gesucht ist das Vielfache für AC aus AB.", "Der Faktor gehört zu AC = r · AB.", "Teile eine Komponente von AC durch die von AB.", 0, undefined, "drei.kehrwert")].filter((m) => Math.abs(m.value - k) > 1e-9), { width: 3 })] }], `Teile ${hz(AC[i0])} durch ${hz(AB[i0])}: Passt der Faktor auch in den übrigen Zeilen?`, `r = ${fm(k)}`, [
    W("Faktor", "Aus einer Zeile mit Komponente ungleich 0.", rat(AC, AB, k)),
    W("Probe", "Der Faktor passt in jeder Zeile.", `${texVec(AC)}=${tp(k)}\\cdot ${texVec(AB)}`),
  ]);
  sR.showIf = { step: 1, equals: [0] };
  const opts = ["genau eine Ebene", "keine Ebene", "viele Ebenen"];
  const sF = step(`Die drei Punkte legen … fest.`, [choiceOf(rng, "viele Ebenen", [{ text: "genau eine Ebene", message: "Liegen die Punkte auf einer Geraden, passen unendlich viele Ebenen: Man kann die Ebene um die Gerade drehen.", next: "Überlege, wie viele Ebenen eine Gerade enthalten.", short: "Eine Gerade liegt in vielen Ebenen." }, { text: "keine Ebene", message: "Es gibt Ebenen durch eine Gerade, sogar unendlich viele.", next: "Überlege, wie viele Ebenen eine Gerade enthalten.", short: "Es gibt Ebenen durch eine Gerade." }])], `Eine Gerade durch ${na}${hCol(A)} und ${nb}${hCol(B)}: Lässt sich eine Ebene um sie noch drehen?`, "viele Ebenen", [
    W("Punkte auf einer Geraden", "Die Ebene lässt sich um die Gerade drehen.", `\\text{unendlich viele Ebenen}`),
    W("Ergebnis", "Keine eindeutige Ebene.", `\\text{keine eindeutige Ebene}`),
  ]);
  sF.showIf = { step: 1, equals: [0] };
  void opts;
  return { intro: ptLines([[na, A], [nb, B], [nc, C]]), steps: [vecPair(na, nb, nc, A, B, C), sK, sGl, sR, sF], context: col ? "drei3-gerade" : dec ? "drei3-dezimal" : "drei3-ebene" };
}
reg("ebene-par-drei-punkte", dpLv1, dpLv2, dpLv3);

// ===========================================================================
// 3. ebene-par-gerade-punkt

const NUMPL = ["genau eine Ebene", "keine Ebene", "viele Ebenen"];
function numPlanesStep(rng: Rng, right: number, msg: string, why: string, instruction: string, intro: Content[] = [], hint = "Wie viele Ebenen enthalten die beiden Objekte?") {
  const wrongMsg = [
    "Mit nur einer Geraden und einem Punkt auf ihr, bzw. mit identischen Geraden, ist die Ebene nicht festgelegt.",
    "Es gibt immer Ebenen, die die Gerade enthalten: Dreht man eine Ebene um die Gerade, bleibt sie eine Lösung.",
    "Ein Punkt außerhalb der Geraden und die Gerade legen genau eine Ebene fest.",
  ];
  return step(instruction, [...intro, choiceOf(rng, NUMPL[right], NUMPL.filter((_, i) => i !== right).map((t) => ({ text: t, message: t === NUMPL[0] ? wrongMsg[2] : wrongMsg[NUMPL.indexOf(t)], next: "Überlege: Wie viele Ebenen enthalten die gegebenen Objekte?", short: wrongMsg[NUMPL.indexOf(t)] })))], hint, NUMPL[right], [
    W("Überlegung", msg, why),
    W("Ergebnis", `Es gibt ${NUMPL[right]}.`, `\\text{${NUMPL[right]}}`),
  ]);
}
const ONOFF = ["Ja, P liegt auf g", "Nein, P liegt nicht auf g"];
/**
 * Kontrollbilder für den Lösungsweg (F164, „fraglich“: Lage und Ebene wären im Bild ohne Rechnung zu sehen): Gerade(n),
 * Punkt, gemeinsame Ebene als Ebenenstück; drehbar.
 */
const projT = (g: { p: V3; u: V3 }, P: V3) => dotV(subV(P, g.p), g.u) / n2V(g.u);
function lpFig(g: { p: V3; u: V3 }, P: V3, on: boolean) {
  const t = projT(g, P);
  return r3dTidy({
    points: [{ at: g.p, label: "A" }, { at: P, label: "P", color: "g2" }],
    lines: [{ p: g.p, u: g.u, ts: [-1, 0, t, 1.5], label: "g", color: "g1" }],
    ...(on ? {} : { planes: [planePiece(g.p, g.u, subV(P, g.p), [Math.min(-1, t) - 0.3, Math.max(1.5, t) + 0.3], [-0.4, 1.4], "g3")] }),
  });
}
function llFig(g: { p: V3; u: V3 }, h: { q: V3; v: V3 }, kind: "schneidend" | "parallel" | "windschief" | "identisch", S?: V3) {
  const [t, s] = closestTs(g.p, g.u, h.q, h.v);
  const planeW = kind === "parallel" ? subV(h.q, g.p) : h.v;
  const plane = kind === "schneidend" || kind === "parallel";
  const rr: [number, number] = [Math.min(0, t) - 0.8, Math.max(0, t) + 0.8];
  return r3dTidy({
    lines: [{ p: g.p, u: g.u, ts: [0, t], label: "g", color: "g1" }, { p: h.q, u: h.v, ts: [0, s], label: "h", color: "g2", ...(kind === "identisch" ? { dashed: true } : {}) }],
    // Stützpunkte und Richtungsvektoren als Pfeile: so ist die Lage auch ohne Drehen zu lesen
    vectors: [{ at: g.p, v: g.u, label: "$\\vec{u}$", color: "g1" }, { at: h.q, v: h.v, label: "$\\vec{v}$", color: "g2" }],
    points: [{ at: g.p, label: "A" }, { at: h.q, label: "B" }, ...(S ? [{ at: S, label: "S" }] : [])],
    ...(plane ? { planes: [kind === "parallel" ? planePiece(g.p, g.u, planeW, rr, [-0.2, 1.2], "g3") : planePiece(S ?? g.p, g.u, planeW, [-1, 1], [-1, 1], "g3")] } : {}),
  });
}
const LL_TEXT = {
  schneidend: "g und h schneiden sich in S; beide liegen in genau einer Ebene (violett).",
  parallel: "g und h sind parallel; sie liegen in genau einer Ebene (violett).",
  windschief: "g und h sind windschief: Dreh das Bild – aus keiner Richtung liegen beide in einer Ebene, und sie treffen sich nicht.",
  identisch: "g und h sind dieselbe Gerade (h gestrichelt auf g): Jede Ebene durch g enthält auch h.",
} as const;
function gpLv1(rng: Rng): Draft | null {
  const g = randGl(rng, { pLo: -3, pHi: 5, dMax: 2, minZeros: 0 });
  if (g.u[0] === 0) return null;
  const on = rng() < 0.5;
  let P: V3;
  if (on) P = lineAt(g, pick(rng, [-2, -1, 1, 2, 3]));
  else P = randV(rng, -3, 5);
  const AP = subV(P, g.p);
  if (isZeroV(AP) || (!on && isCollinear(AP, g.u)) || P.some((x) => Math.abs(x) > 12)) return null;
  const s1 = vecStep("A", "P", g.p, P, "Berechne den Vektor");
  s1.instruction = "Berechne den Vektor vom Stützpunkt A der Geraden zum Punkt P.";
  s1.content = [lineGiven("g", g.p, g.u), mt(`${texPt("A", g.p)},\\quad ${texPt("P", P)}`), vecInput(AP, { lead: `${texAB("A", "P")}=`, wrongs: diffWrongs(g.p, P, "A", "P") })];
  const s2 = step("Liegt P auf g?", [{ t: "choice", options: ONOFF, answer: [on ? 0 : 1], mistakes: [{ option: on ? 1 : 0, message: on ? "AP ist ein Vielfaches des Richtungsvektors: P liegt auf g." : "AP ist kein Vielfaches des Richtungsvektors: P liegt nicht auf g.", next: "Prüfe, ob AP ein Vielfaches des Richtungsvektors von g ist.", row: 0, short: on ? "AP ist Vielfaches von u." : "AP ist kein Vielfaches von u." }] }], `Vergleiche AP${hCol(AP)} mit u${hCol(g.u)}: Gibt es einen gemeinsamen Faktor?`, ONOFF[on ? 0 : 1], [
    W("Vergleich", "Ist AP ein Vielfaches von u?", on ? `${texVec(AP)}=${tn(onLine(g, P) as number)}\\cdot ${texVec(g.u)}` : `${texVec(AP)}\\neq r\\cdot ${texVec(g.u)}`),
    W("Ergebnis", on ? "P liegt auf g." : "P liegt nicht auf g.", on ? "P\\in g" : "P\\notin g"),
  ]);
  withFig(s2, lpFig(g, P, on), on ? "P liegt auf g: Jede Ebene, die g enthält, enthält auch P." : "P liegt neben g: g und P liegen in genau einer Ebene (violett). Dreh das Bild, um es von allen Seiten zu sehen.");
  const E: Pl = { p: g.p, u: g.u, w: AP };
  const s3 = planeStep("Stelle eine Gleichung der Ebene auf, die g und P enthält.", E, "A");
  s3.showIf = { step: 1, equals: [1] };
  const s4 = numPlanesStep(rng, 2, "Liegt P auf g, so enthält jede Ebene durch g auch P.", "P\\in g\\Rightarrow\\ \\text{keine Festlegung}", "Wie viele Ebenen enthalten g und P?", [], `P liegt auf g: Was folgt daraus für die Zahl der Ebenen durch g und P?`);
  s4.showIf = { step: 1, equals: [0] };
  return { intro: [], steps: [s1, s2, s3, s4], context: on ? "gp1-auf" : "gp1-neben" };
}
function gpLv2(rng: Rng): Draft | null {
  const g = randGl(rng, { pLo: -3, pHi: 5, dMax: 2, minZeros: 0 });
  if (g.u[0] === 0) return null;
  const t0 = pick(rng, [-2, -1, 1, 2, 3]);
  if (rng() < 0.6) {
    // zwei Geraden schneiden sich im Stützpunkt von h
    const v = randDir(rng, 2, { maxZeros: 1 });
    if (isCollinear(v, g.u)) return null;
    const q = lineAt(g, t0);
    if (q.some((x) => Math.abs(x) > 12)) return null;
    const ft = mx().t(`${rowEqTex(g.p[0], g.u[0])}=${tn(q[0])}\\ \\Rightarrow\\ t=`).num(t0, [pm(cl(q[0] - g.p[0]), "Teile noch durch den Faktor vor t.", "Der Faktor steht noch bei t.", "Löse nach t.", 0, undefined, "gp.nicht-geteilt"), pm(-t0, "Prüfe das Vorzeichen.", "Beim Umstellen wird der Stützwert auf die andere Seite gebracht; dabei wechselt sein Vorzeichen.", "Stützwert zuerst abziehen.", 0, undefined, "gp.vorzeichen")].filter((m) => Math.abs(m.value - t0) > 1e-9), { width: 3 }).done();
    const s1 = step("Der Stützpunkt Q von h liegt auf g. Für welchen Wert von t?", [lineGiven("g", g.p, g.u), lineGiven("h", q, v, { par: "s" }), ft], `In Zeile I steht ${hz(g.p[0])} + t · ${hz(g.u[0])} = ${hz(q[0])}: Was ziehst du zuerst ab?`, `t = ${fm(t0)}`, [
      W("Erste Zeile", "Erste Koordinate von g gleich erste Koordinate von Q.", `${rowEqTex(g.p[0], g.u[0])}=${tn(q[0])}`),
      W("Nach t auflösen", "Stützwert abziehen, durch den Faktor teilen.", tSolve(q[0], g.p[0], g.u[0], t0)),
    ]);
    const s2 = planeStep("g und h schneiden sich in Q. Stelle eine Gleichung der Ebene auf, die beide Geraden enthält.", { p: q, u: g.u, w: v }, "Q");
    const figS = r3dTidy({ points: [{ at: q, label: "Q" }], lines: [{ p: g.p, u: g.u, ts: [0, t0], label: "g", color: "g1" }, { p: q, u: v, ts: [-1, 1], label: "h", color: "g2" }], planes: [planePiece(q, g.u, v, [-1, 1], [-1, 1], "g3")] });
    withFig(s2, figS, "g und h schneiden sich in Q und spannen die Ebene auf (violett): Q als Stützpunkt, die Richtungsvektoren als Spannvektoren.");
    return { intro: [], steps: [s1, s2], context: "gp2-schnitt" };
  }
  const P = lineAt(g, t0);
  if (P.some((x) => Math.abs(x) > 12)) return null;
  const ft = mx().t(`${rowEqTex(g.p[0], g.u[0])}=${tn(P[0])}\\ \\Rightarrow\\ t=`).num(t0, [pm(cl(P[0] - g.p[0]), "Teile noch durch den Faktor vor t.", "Der Faktor steht noch bei t.", "Löse nach t.", 0, undefined, "gp.nicht-geteilt"), pm(-t0, "Prüfe das Vorzeichen.", "Beim Umstellen wird der Stützwert auf die andere Seite gebracht; dabei wechselt sein Vorzeichen.", "Stützwert zuerst abziehen.", 0, undefined, "gp.vorzeichen")].filter((m) => Math.abs(m.value - t0) > 1e-9), { width: 3 }).done();
  const s1 = step("Bestimme t aus der ersten Zeile, so dass g den Punkt P erreicht.", [lineGiven("g", g.p, g.u), mt(texPt("P", P)), ft], `In Zeile I steht ${hz(g.p[0])} + t · ${hz(g.u[0])} = ${hz(P[0])}: Was ziehst du zuerst ab?`, `t = ${fm(t0)}`, [
    W("Erste Zeile", "Erste Koordinate von g gleich erste Koordinate von P.", `${rowEqTex(g.p[0], g.u[0])}=${tn(P[0])}`),
    W("Nach t auflösen", "Stützwert abziehen, durch den Faktor teilen.", tSolve(P[0], g.p[0], g.u[0], t0)),
  ]);
  const s2 = numPlanesStep(rng, 2, "Die anderen beiden Zeilen passen zum selben t: P liegt auf g.", `${texPt("P", P)}=\\vec{x}\\left(${tn(t0)}\\right)\\in g`, "Wie viele Ebenen enthalten g und P?", [], `g${hCol(g.p)} durch P${hCol(P)}: Wie viele Ebenen enthalten beide?`);
  withFig(s2, lpFig(g, P, true), "P liegt auf g: Jede Ebene, die g enthält, enthält auch P – man kann sie um g drehen.");
  return { intro: [], steps: [s1, s2], context: "gp2-punkt-auf-g" };
}
function gpLv3(rng: Rng): Draft | null {
  const kind = pick(rng, ["parallel", "parallel", "schneidend", "schneidend", "windschief", "windschief", "identisch"] as const);
  const pr = makePair(rng, kind, { range: 4, rMax: 2, sMax: 2, dMax: 2 });
  const { g, h } = pr;
  const hh = { q: h.q, v: h.v };
  const lage = ["Die Geraden schneiden sich", "Die Geraden sind echt parallel", "Die Geraden sind windschief", "Die Geraden sind identisch"];
  const idx = kind === "schneidend" ? 0 : kind === "parallel" ? 1 : kind === "windschief" ? 2 : 3;
  const msgs = [
    "Es gibt keinen gemeinsamen Punkt, wenn die Gleichungen für t und s sich widersprechen; sind die Richtungsvektoren Vielfache, kann es keinen einzelnen Schnittpunkt geben.",
    "Echt parallel heißt: Richtungsvektoren sind Vielfache, aber der Stützpunkt der einen Geraden liegt nicht auf der anderen.",
    "Windschief heißt: Die Richtungsvektoren sind keine Vielfachen und die Geraden schneiden sich nicht.",
    "Identisch heißt: Richtungsvektoren sind Vielfache und der Stützpunkt der einen liegt auf der anderen.",
  ];
  const ctx = [lineGiven("g", g.p, g.u), lineGiven("h", hh.q, hh.v, { par: "s" })];
  const s1 = step("Welche Lage haben g und h zueinander?", [...ctx, { t: "choice", options: lage, answer: [idx], mistakes: lage.map((_, i) => (i === idx ? null : { option: i, message: msgs[i], next: "Prüfe zuerst, ob die Richtungsvektoren Vielfache voneinander sind, dann den Stützpunkt.", row: 0, short: msgs[i] })).filter((m): m is NonNullable<typeof m> => !!m) }], `Sind ${hCol(g.u)} und ${hCol(hh.v)} Vielfache voneinander? Wenn nein, setze g und h gleich, löse zwei Zeilen nach t und s und prüfe die dritte Zeile; wenn ja, liegt der Stützpunkt von h auf g?`, lage[idx], [
    W("Richtungsvektoren", kind === "schneidend" || kind === "windschief" ? "Die Richtungsvektoren sind keine Vielfachen." : "Die Richtungsvektoren sind Vielfache voneinander.", `\\vec{u}=${texVec(g.u)},\\quad\\vec{v}=${texVec(hh.v)}`),
    W("Gemeinsamer Punkt", kind === "schneidend" ? "Die Geraden haben genau einen gemeinsamen Punkt." : kind === "windschief" ? "Die Gleichungen für t und s widersprechen sich: kein gemeinsamer Punkt." : kind === "parallel" ? "Der Stützpunkt von h liegt nicht auf g." : "Der Stützpunkt von h liegt auf g.", `\\text{${lage[idx].replace("Die Geraden ", "")}}`),
  ]);
  withFig(s1, llFig(g, hh, kind, kind === "schneidend" ? pr.S : undefined), LL_TEXT[kind]);
  const rightN = kind === "windschief" ? 1 : kind === "identisch" ? 2 : 0;
  const s2 = numPlanesStep(rng, rightN, kind === "windschief" ? "Windschiefe Geraden liegen nie in einer gemeinsamen Ebene." : kind === "identisch" ? "Identische Geraden sind nur eine Gerade: Sie liegt in vielen Ebenen." : "Sich schneidende oder parallele Geraden liegen in genau einer gemeinsamen Ebene.", kind === "windschief" ? "\\text{windschief}\\Rightarrow\\text{keine Ebene}" : kind === "identisch" ? "g=h\\Rightarrow\\text{unendlich viele}" : "\\text{genau eine Ebene}", "Wie viele Ebenen enthalten g und h?", [], `Was folgt aus deiner Lagebestimmung für die Zahl der gemeinsamen Ebenen?`);
  const E: Pl = kind === "parallel" ? { p: g.p, u: g.u, w: subV(hh.q, g.p) } : { p: g.p, u: g.u, w: hh.v };
  const s3 = planeStep("Stelle eine Gleichung der Ebene auf, die g und h enthält.", E, "A");
  s3.instruction = "Stelle eine Gleichung der Ebene auf, die g und h enthält.";
  // nur bei „genau eine Ebene“ (die Auswahl in Schritt 2 ist gemischt: Lage der Option suchen)
  const s2c = s2.content.find((c): c is Extract<Content, { t: "choice" }> => c.t === "choice");
  s3.showIf = { step: 1, equals: [Math.max(0, s2c?.options.indexOf(NUMPL[0]) ?? 0)] };
  s3.worked = [
    W("Spannvektoren", kind === "parallel" ? "Der Richtungsvektor von g und der Verbindungsvektor der Stützpunkte spannen die Ebene auf." : "Die beiden Richtungsvektoren spannen die Ebene auf.", `\\vec{u}=${texVec(E.u)},\\quad\\vec{w}=${texVec(E.w)}`),
    W("Gleichung", "Stützvektor von g plus r mal u plus s mal w.", `E\\colon\\ \\vec{x}=${texVec(E.p)}+r\\cdot ${texVec(E.u)}+s\\cdot ${texVec(E.w)}`),
  ];
  return { intro: [], steps: [s1, s2, s3], context: `gp3-${kind}` };
}
reg("ebene-par-gerade-punkt", gpLv1, gpLv2, gpLv3);

// ===========================================================================
// 4. ebene-par-punktprobe

interface RS { E: Pl; r: number; s: number; Q: V3; rowR: number; rowS: number; rowT: number; on: boolean }
/** Spannvektoren mit Nullen: w[rowR] = 0 (r aus Zeile rowR), u[rowS] = 0 (s aus Zeile rowS) */
function ppEbene(rng: Rng, rs: [number, number], onProb: number, noZeroRows?: boolean): RS | null {
  const order = shuffle(rng, [0, 1, 2]);
  const [rowR, rowS, rowT] = order;
  const nz = () => pick(rng, [-3, -2, -1, 1, 2, 3]);
  const u: V3 = [0, 0, 0], w: V3 = [0, 0, 0];
  u[rowR] = nz(); w[rowS] = nz(); u[rowT] = pick(rng, [-3, -2, -1, 1, 2, 3, 0]); w[rowT] = pick(rng, [-3, -2, -1, 1, 2, 3, 0]);
  if (noZeroRows) { u[rowS] = nz(); w[rowR] = nz(); }
  if (isCollinear(u, w)) return null;
  const E: Pl = { p: randV(rng, -3, 4), u, w };
  const [r, s] = rs;
  const Q = planeAt(E, r, s);
  const on = rng() < onProb;
  if (!on) Q[rowT] = cl(Q[rowT] + pick(rng, [-3, -2, -1, 1, 2, 3]));
  if (Q.some((x) => Math.abs(x) > 14)) return null;
  return { E, r, s, Q, rowR, rowS, rowT, on };
}
function ppSteps(c: RS, rng: Rng, o: { unknown?: number } = {}) {
  const { E, r, s, Q, rowR, rowS, rowT, on } = c;
  const nr = (a: number) => (a);
  void nr;
  const sRow = (i: number, v: "r" | "s", val: number) => {
    const fW = [pm(cl(Q[i] - E.p[i]), "Teile noch durch den Faktor vor dem Parameter.", "Der Faktor steht noch beim Parameter.", "Löse die Gleichung nach dem Parameter.", 0, `Richtig: ${v} = ${fm(val)}`, "pp.nicht-geteilt"), pm(-val, "Prüfe das Vorzeichen beim Umstellen.", "Beim Umstellen wird der Stützwert auf die andere Seite gebracht; dabei wechselt sein Vorzeichen.", "Bringe zuerst den Stützwert auf die andere Seite.", 0, `Richtig: ${v} = ${fm(val)}`, "pp.vorzeichen"), pm(v === "r" ? s : r, "Das ist der andere Parameter: Prüfe, in welcher Zeile welcher Parameter vorkommt.", "r und s stehen in verschiedenen Zeilen.", "Betrachte die Zeile, in der der gesuchte Parameter allein vorkommt.", 0, `Richtig: ${v} = ${fm(val)}`, "pp.vertauscht")].filter((m) => Math.abs(m.value - val) > 1e-9);
    return step(`Bestimme ${v} aus Zeile ${ROWN[i]}.`, [mx().t(`\\begin{aligned}${ROW[i]}&\\colon\\ ${rsRow(E.p[i], E.u[i], E.w[i], Q[i]).replace(/=[^=]*$/, "")}\\\\&=${tn(Q[i])}\\ \\Rightarrow\\ ${v}=`).num(val, fW, { width: 3 }).t("\\end{aligned}").done()], `In Zeile ${ROWN[i]} kommt nur ${v} vor (der andere Faktor ist 0).`, `${v} = ${fm(val)}`, [
      W(`Zeile ${ROWN[i]}`, `Der Faktor beim anderen Parameter ist 0.`, rsRow(E.p[i], E.u[i], E.w[i], Q[i])),
      W("Auflösen", "Stützwert abziehen, durch den Faktor teilen.", tSolve(Q[i], E.p[i], v === "r" ? E.u[i] : E.w[i], val).replace(/^t=/, `${v}=`)),
    ]);
  };
  const sr = sRow(rowR, "r", r), ss = sRow(rowS, "s", s);
  // r und s kommen unabhängig aus je einer Zeile (im anderen Parameter steht dort eine 0): ein Schritt
  const s1 = joinSteps(`Bestimme r aus Zeile ${ROWN[rowR]} und s aus Zeile ${ROWN[rowS]}.`, `In Zeile ${ROWN[rowR]} steht ${hz(E.p[rowR])} + ${hz(E.u[rowR])} · r = ${hz(Q[rowR])}, in Zeile ${ROWN[rowS]} dasselbe mit s: Was ziehst du zuerst ab?`, `r = ${fm(r)} und s = ${fm(s)}`, sr, ss);
  const eqR = `In Zeile ${ROWN[rowR]} steht ${hz(E.p[rowR])} + ${hz(E.u[rowR])} · r = ${hz(Q[rowR])}`;
  const restR = cl(Q[rowR] - E.p[rowR]);
  const safeR = E.p[rowR] !== 0 && Math.abs(E.u[rowR]) !== 1 && Math.abs(restR - r) > 1e-9 && Math.abs(restR - s) > 1e-9;
  s1.hintRetry = safeR
    ? `${eqR}: Ziehe ${hz(E.p[rowR])} ab, das ergibt ${hz(restR)}, und teile dann durch ${hz(E.u[rowR])}.`
    : E.p[rowR] === 0
      ? `${eqR}: Teile durch ${hz(E.u[rowR])}, bei s gehst du in Zeile ${ROWN[rowS]} genauso vor.`
      : `${eqR}: Ziehe zuerst ${hz(E.p[rowR])} ab, bei s gehst du in Zeile ${ROWN[rowS]} genauso vor.`;
  if (o.unknown !== undefined) {
    const a = cl(planeAt(E, r, s)[rowT]);
    const s3 = step(`Bestimme a so, dass P in E liegt: Setze r und s in Zeile ${ROWN[rowT]} ein.`, [mx().t(`\\begin{aligned}${ROW[rowT]}&\\colon\\ ${tn(E.p[rowT])}+${tp(r)}\\cdot ${tp(E.u[rowT])}+${tp(s)}\\cdot ${tp(E.w[rowT])}=a\\\\&=`).num(a, [pm(cl(E.p[rowT] + r * E.u[rowT]), "Beide Parameter gehören in die Rechnung: Auch s mal die dritte Komponente von w.", "Die Zeile hat drei Summanden.", "Setze r und s ein.", 0, `Richtig: a = ${fm(a)}`, "pp.s-fehlt"), pm(cl(E.p[rowT] + s * E.w[rowT]), "Beide Parameter gehören in die Rechnung: Auch r mal die dritte Komponente von u.", "Die Zeile hat drei Summanden.", "Setze r und s ein.", 0, `Richtig: a = ${fm(a)}`, "pp.r-fehlt")].filter((m) => Math.abs(m.value - a) > 1e-9), { width: 3 }).t("\\end{aligned}").done()], `Rechne in Zeile ${ROWN[rowT]} zuerst ${hz(r)} · ${hz(E.u[rowT])} und ${hz(s)} · ${hz(E.w[rowT])}: Was addierst du dann?`, `a = ${fm(a)}`, [
      W(`Zeile ${ROWN[rowT]}`, "r und s einsetzen.", `${ROW[rowT]}\\colon\\ ${tn(E.p[rowT])}+${tp(r)}\\cdot ${tp(E.u[rowT])}+${tp(s)}\\cdot ${tp(E.w[rowT])}`),
      W("Ausrechnen", "Produkte und Summe.", `=${tn(E.p[rowT])}+${tp(cl(r * E.u[rowT]))}+${tp(cl(s * E.w[rowT]))}=${tn(a)}`),
    ]);
    s3.hintRetry = coord3Retry(E.p[rowT], E.u[rowT], E.w[rowT], r, s, a, rowT);
    return [s1, s3];
  }
  const val = cl(E.p[rowT] + r * E.u[rowT] + s * E.w[rowT]);
  const s3 = step(`Setze r und s in Zeile ${ROWN[rowT]} ein: Berechne die dritte Koordinate.`, [mx().t(`\\begin{aligned}${ROW[rowT]}&\\colon\\ ${tn(E.p[rowT])}+${tp(r)}\\cdot ${tp(E.u[rowT])}+${tp(s)}\\cdot ${tp(E.w[rowT])}\\\\&=`).num(val, [pm(cl(E.p[rowT] + r * E.u[rowT]), "Beide Parameter gehören in die Rechnung: Auch s mal die Komponente von w.", "Die Zeile hat drei Summanden.", "Setze r und s ein.", 0, `Richtig: ${fm(val)}`, "pp.s-fehlt"), pm(cl(E.p[rowT] + s * E.w[rowT]), "Beide Parameter gehören in die Rechnung: Auch r mal die Komponente von u.", "Die Zeile hat drei Summanden.", "Setze r und s ein.", 0, `Richtig: ${fm(val)}`, "pp.r-fehlt")].filter((m) => Math.abs(m.value - val) > 1e-9), { width: 3 }).t("\\end{aligned}").done()], `Rechne in Zeile ${ROWN[rowT]} zuerst ${hz(r)} · ${hz(E.u[rowT])} und ${hz(s)} · ${hz(E.w[rowT])}: Was addierst du dann?`, fm(val), [
    W(`Zeile ${ROWN[rowT]}`, "r und s einsetzen.", `${ROW[rowT]}\\colon\\ ${tn(E.p[rowT])}+${tp(r)}\\cdot ${tp(E.u[rowT])}+${tp(s)}\\cdot ${tp(E.w[rowT])}`),
    W("Ausrechnen", "Produkte und Summe.", `=${tn(E.p[rowT])}+${tp(cl(r * E.u[rowT]))}+${tp(cl(s * E.w[rowT]))}=${tn(val)}`),
  ]);
  s3.hintRetry = coord3Retry(E.p[rowT], E.u[rowT], E.w[rowT], r, s, val, rowT);
  const o2 = ["Q liegt in E", "Q liegt nicht in E"];
  const s4 = step("Was folgt für den Punkt Q?", [ynChoice(rng, o2 as [string, string], on ? 0 : 1, { message: on ? "Alle drei Zeilen passen zu denselben Werten von r und s: Q liegt in E." : `Zeile ${ROWN[rowT]} ergibt ${fm(val)}, aber Q hat dort ${fm(Q[rowT])}: Alle drei Zeilen müssen stimmen.`, next: "Vergleiche den berechneten Wert mit der Koordinate von Q.", row: 1, short: on ? "Alle Zeilen passen." : "Eine Zeile widerspricht." })], `Prüfe, ob der Wert aus Zeile ${ROWN[rowT]} mit ${hz(Q[rowT])} übereinstimmt: Was heißt das für Q?`, o2[on ? 0 : 1], [
    W("Vergleich", "Auch die dritte Zeile muss stimmen.", `${tn(val)}${on ? "=" : "\\neq "}${tn(Q[rowT])}`),
    W("Ergebnis", on ? "Mit r und s gilt jede Zeile." : "Eine Zeile widerspricht: Q liegt nicht in E.", on ? "Q\\in E" : "Q\\notin E"),
  ]);
  return [s1, s3, s4];
}
function qpIntro(c: RS): Content[] { return [planeGiven("E", c.E.p, c.E.u, c.E.w), mt(texPt("Q", c.Q))]; }
function ppLv1(rng: Rng): Draft | null {
  const c = ppEbene(rng, [pick(rng, [1, 2, 3]), pick(rng, [1, 2, 3])], 0.6);
  if (!c) return null;
  return { intro: qpIntro(c), steps: ppSteps(c, rng), context: "ppebene1" };
}
function ppLv2(rng: Rng): Draft | null {
  const rs: [number, number] = [pick(rng, [-3, -2, -1, 1, 2, 3]), pick(rng, [-3, -2, -1, 1, 2, 3])];
  if (rs[0] > 0 && rs[1] > 0) return null;
  const c = ppEbene(rng, rs, 0.4);
  if (!c) return null;
  return { intro: qpIntro(c), steps: ppSteps(c, rng), context: "ppebene2" };
}
function ppLv3(rng: Rng): Draft | null {
  if (coin(rng)) {
    // Brüche, Spannvektoren ohne Nullen: 2×2-System
    const nz = () => pick(rng, [-3, -2, -1, 1, 2, 3]);
    const u: V3 = [nz(), nz(), nz()], w: V3 = [nz(), nz(), nz()];
    if (u[0] * w[1] - u[1] * w[0] === 0 || isCollinear(u, w)) return null;
    const E: Pl = { p: randV(rng, -3, 4), u, w };
    const halves = [-1.5, -1, -0.5, 0.5, 1, 1.5, 2];
    const r = pick(rng, halves), s = pick(rng, halves);
    const Q = planeAt(E, r, s);
    const on = rng() < 0.5;
    if (!on) Q[2] = cl(Q[2] + pick(rng, [-2, -1, 1, 2]));
    const d0 = cl(Q[0] - E.p[0]), d1 = cl(Q[1] - E.p[1]);
    const sys = mt(`\\begin{aligned}\\text{I}&\\colon\\ ${lin2(u[0], w[0], d0)}\\\\\\text{II}&\\colon\\ ${lin2(u[1], w[1], d1)}\\end{aligned}`);
    const mk = (_v: "r" | "s", val: number, other: number) => [pm(other, "Das ist der Wert des anderen Parameters: Prüfe, welche Unbekannte du bestimmt hast.", "r und s stehen im Gleichungssystem gemeinsam.", "Löse das System, bis ein Parameter allein steht.", 0, undefined, "pp.vertauscht"), pm(-val, "Prüfe die Vorzeichen beim Auflösen.", "Beim Umstellen wird der Stützwert auf die andere Seite gebracht; dabei wechselt sein Vorzeichen.", "Kontrolliere beide Gleichungen mit deinem Ergebnis.", 0, undefined, "pp.vorzeichen")].filter((m) => Math.abs(m.value - val) > 1e-9);
    const s1 = step("Löse das Gleichungssystem aus Zeile I und II. Bestimme zuerst r.", [qpIntro({ E, r, s, Q, rowR: 0, rowS: 1, rowT: 2, on })[0], mt(texPt("Q", Q)), sys, { t: "text", parts: ["r = ", N(r, mk("r", r, s), { width: 4 })] }], `Vergleiche die Faktoren vor s: ${hz(w[0])} in Zeile I, ${hz(w[1])} in Zeile II. Wie bekommst du s weg?`, `r = ${fm(r)}`, [
      W("Gleichungssystem", "Zeile I und II enthalten nur r und s.", `\\text{I}\\colon\\ ${lin2(u[0], w[0], d0)},\\quad \\text{II}\\colon\\ ${lin2(u[1], w[1], d1)}`),
      W("s eliminieren", "Gleichung I mit der Zahl vor s in II und Gleichung II mit der Zahl vor s in I multiplizieren, dann subtrahieren: s fällt weg.", `\\begin{aligned}\\text{I}\\cdot ${tp(w[1])}&\\colon\\ ${lin2(cl(u[0] * w[1]), cl(w[0] * w[1]), cl(d0 * w[1]))}\\\\\\text{II}\\cdot ${tp(w[0])}&\\colon\\ ${lin2(cl(u[1] * w[0]), cl(w[1] * w[0]), cl(d1 * w[0]))}\\\\\\text{I}-\\text{II}&\\colon\\ ${tn(cl(u[0] * w[1] - u[1] * w[0]))}\\cdot r=${tn(cl(d0 * w[1] - d1 * w[0]))}\\end{aligned}`),
      W("r bestimmen", "Durch den Faktor vor r teilen.", `r=\\frac{${tn(cl(d0 * w[1] - d1 * w[0]))}}{${tp(cl(u[0] * w[1] - u[1] * w[0]))}}=${tn(r)}`),
    ]);
    const prI = cl(u[0] * w[1]), prII = cl(u[1] * w[0]);
    s1.hintRetry = Math.abs(prI - r) > 1e-9
      ? `Rechne zuerst Zeile I mal ${hz(w[1])}: ${hz(u[0])} · ${hz(w[1])} = ${hz(prI)}. Dann Zeile II mal ${hz(w[0])}, danach subtrahieren.`
      : Math.abs(prII - r) > 1e-9
        ? `Rechne zuerst Zeile II mal ${hz(w[0])}: ${hz(u[1])} · ${hz(w[0])} = ${hz(prII)}. Dann Zeile I mal ${hz(w[1])}, danach subtrahieren.`
        : `Multipliziere Zeile I mit ${hz(w[1])} und Zeile II mit ${hz(w[0])}. Ziehe dann die Gleichungen voneinander ab.`;
    const s2 = step("Bestimme s.", [sys, { t: "text", parts: ["s = ", N(s, mk("s", s, r), { width: 4 })] }], `In Zeile I steht ${hz(u[0])} · r + ${hz(w[0])} · s = ${hz(d0)}: Wie löst du nach s auf, wenn r bekannt ist?`, `s = ${fm(s)}`, [
      W("Einsetzen", "r in Zeile I einsetzen.", `${tn(u[0])}\\cdot ${tp(r)}+${tp(w[0])}\\cdot s=${tn(d0)}`),
      W("Auflösen", "Nach s auflösen.", `s=\\frac{${tn(d0)}-${tp(cl(u[0] * r))}}{${tp(w[0])}}=${tn(s)}`),
    ]);
    const prodS = cl(u[0] * r);
    s2.hintRetry = Math.abs(w[0]) === 1
      ? `Rechne zuerst ${hz(u[0])} · ${hz(r)} = ${hz(prodS)} aus. Setze das in Zeile I ein und löse nach s auf.`
      : Math.abs(prodS - s) > 1e-9
        ? `Rechne zuerst ${hz(u[0])} · ${hz(r)} = ${hz(prodS)} aus. Ziehe das von ${hz(d0)} ab und teile durch ${hz(w[0])}.`
        : `Rechne zuerst ${hz(u[0])} · r mit deinem Wert für r aus. Ziehe das von ${hz(d0)} ab und teile durch ${hz(w[0])}.`;
    const val = cl(E.p[2] + r * u[2] + s * w[2]);
    const s3 = step("Setze r und s in Zeile III ein: Berechne die dritte Koordinate.", [mx().t(`\\begin{aligned}${ROW[2]}&\\colon\\ ${tn(E.p[2])}+${tp(r)}\\cdot ${tp(u[2])}+${tp(s)}\\cdot ${tp(w[2])}\\\\&=`).num(val, [pm(cl(E.p[2] + r * u[2]), "Beide Parameter gehören in die Rechnung.", "Die Zeile hat drei Summanden.", "Setze r und s ein.", 0, undefined, "pp.s-fehlt"), pm(cl(E.p[2] + s * w[2]), "Beide Parameter gehören in die Rechnung.", "Die Zeile hat drei Summanden.", "Setze r und s ein.", 0, undefined, "pp.r-fehlt")].filter((m) => Math.abs(m.value - val) > 1e-9), { width: 4 }).t("\\end{aligned}").done()], `In Zeile III steht ${hz(E.p[2])} + ${hz(r)} · ${hz(u[2])} + ${hz(s)} · ${hz(w[2])}: Was rechnest du zusammen?`, fm(val), [
      W("Zeile III", "r und s einsetzen.", `${ROW[2]}\\colon\\ ${tn(E.p[2])}+${tp(r)}\\cdot ${tp(u[2])}+${tp(s)}\\cdot ${tp(w[2])}`),
      W("Ausrechnen", "Produkte und Summe.", `=${tn(E.p[2])}+${tp(cl(r * u[2]))}+${tp(cl(s * w[2]))}=${tn(val)}`),
    ]);
    s3.hintRetry = coord3Retry(E.p[2], u[2], w[2], r, s, val, 2);
    const o2 = ["Q liegt in E", "Q liegt nicht in E"];
    const s4 = step("Was folgt für den Punkt Q?", [ynChoice(rng, o2 as [string, string], on ? 0 : 1, { message: on ? "Alle drei Zeilen passen zu denselben Werten von r und s: Q liegt in E." : `Zeile III ergibt ${fm(val)}, aber Q hat dort ${fm(Q[2])}: Alle drei Zeilen müssen stimmen.`, next: "Vergleiche den berechneten Wert mit der Koordinate von Q.", row: 1, short: on ? "Alle Zeilen passen." : "Eine Zeile widerspricht." })], `Prüfe, ob der Wert aus Zeile III mit ${hz(Q[2])} übereinstimmt: Was heißt das für Q?`, o2[on ? 0 : 1], [
      W("Vergleich", "Auch die dritte Zeile muss stimmen.", `${tn(val)}${on ? "=" : "\\neq "}${tn(Q[2])}`),
      W("Ergebnis", on ? "Mit r und s gilt jede Zeile." : "Eine Zeile widerspricht: Q liegt nicht in E.", on ? "Q\\in E" : "Q\\notin E"),
    ]);
    return { intro: [], steps: [s1, s2, s3, s4], context: "ppebene3-bruch" };
  }
  // unbekannte Koordinate a
  const rs: [number, number] = [pick(rng, [-2, -1, 1, 2, 3]), pick(rng, [-2, -1, 1, 2, 3])];
  const c = ppEbene(rng, rs, 1);
  if (!c) return null;
  const aPos = c.rowT;
  const pt = `P\\left(${[0, 1, 2].map((i) => (i === aPos ? "a" : tn(c.Q[i]))).join("\\,|\\,")}\\right)`;
  return { intro: [planeGiven("E", c.E.p, c.E.u, c.E.w), mt(pt)], steps: ppSteps(c, rng, { unknown: aPos }), context: "ppebene3-a" };
}
reg("ebene-par-punktprobe", ppLv1, ppLv2, ppLv3);
