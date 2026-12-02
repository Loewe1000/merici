// Jahrgang 12/13 · Kapitel 5.7 (Datei k12-k5b): ebene-par-weitere-gleichung, ebene-par-figur, ebene-par-sachkontext, ebene-par-punktmengen.
// Ebenen E: x = p + r·u + s·w. Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.7.

import { cleanTidy, unkeyed, Wfig } from "./util-k12-k5s";
import { freePlaces, planePiece, r3dTidy } from "./util-k12-k5r3d";
import type { BlockDef, Content, Coord3Content, Rng } from "../types";
import {
  addV, box3, choiceOf, cl, coin, fm, gcdV, isZeroV, mt, mulV, mx, n2V, pick, pm, ptInput, ptLines, randInt, randV, shuffle, space, step, subV,
  tn, tp, texCol, texPt, texVec, vecInput, vecNm, texAB, abLine, crossV, isCollinear, type V3, type Wrong, 
} from "./util-k12-k5";
import { W, addTerm, colTxt, diffWrongs, planeAt, planeGiven, plInput, randPl, regIn, rowTex2, ynChoice, type Pl, type Draft } from "./util-k12-k5b";

export const ebene2Blocks: BlockDef[] = [];
const reg = regIn(ebene2Blocks);
/** Zahl im Tipp: TeX-Schreibweise mit Minus und Dezimalkomma */
const hz = (x: number) => `$${tn(x)}$`;
/** negative Zahl als rechter Operand: in Klammern */
const hzP = (x: number) => `$${x < 0 ? `(${tn(x)})` : tn(x)}$`;
/** Spaltenvektor im Tipp */
const hCol = (v: readonly number[]) => `$(${v.map(tn).join("\\mid")})^T$`;
/** dieselbe Skizze wie in der Aufgabe an die letzte Lösungsweg-Zeile hängen (Regel 7.1) */
function withFig<T extends ReturnType<typeof step>>(steps: T[], fig: Content | null, text: string): T[] {
  const last = steps[steps.length - 1];
  last.worked = [...(last.worked ?? []), ...(fig ? [Wfig("Skizze", text, fig)] : [])];
  return steps;
}
/** unabhängige gleichartige Schritte zu EINEM Schritt: Eingabezeilen untereinander, Lösungswege nacheinander */
const joinSteps = (instruction: string, hint: string, explanation: string, content: Content[], ...ss: ReturnType<typeof step>[]) =>
  step(instruction, content, hint, explanation, ss.flatMap((x) => x.worked ?? []));
/** zwei unabhängig berechnete Vektoren (Eingabezeilen untereinander) in EINEM Schritt */
const vecPair = (instruction: string, a: ReturnType<typeof step>, b: ReturnType<typeof step>, hint = "Spitze minus Fuß, für beide Vektoren.") =>
  joinSteps(instruction, hint, `${a.explanation} und ${b.explanation}`, [...a.content, ...b.content], a, b);
const planeTxt = (p: V3, u: V3, w: V3) => `x = ${colTxt(p)} + r · ${colTxt(u)} + s · ${colTxt(w)}`;
const cT = (c: number, v: string) => (c === 1 ? v : c === -1 ? `-${v}` : `${tn(c)}\\cdot ${v}`);
const AXN = ["x₁", "x₂", "x₃"];
const E_UNIT = (k: number): V3 => { const v: V3 = [0, 0, 0]; v[k] = 1; return v; };
const redu = (v: V3): V3 => { const g = gcdV(v) || 1; return v.map((x) => x / g) as V3; };
const ROWN3 = ["I", "II", "III"];
/** erster Rechenschritt bei einer Vektordifferenz: eine Zeile mit nicht verschwindender Differenz */
function pairRetry(A: readonly number[], B: readonly number[], names?: [string, string, string]): string {
  if (names && isZeroV(A)) return `${names[0]} ist der Ursprung: Die Verbindungsvektoren sind die Ortsvektoren von ${names[1]} und ${names[2]}.`;
  const k = [0, 1, 2].find((i) => Math.abs(cl(B[i] - A[i])) > 1e-9);
  return k === undefined
    ? "Schreibe die Koordinaten beider Punkte untereinander auf. Subtrahiere dann Zeile für Zeile."
    : `In Zeile ${ROWN3[k]} rechnest du ${hz(B[k])} − ${hzP(A[k])}. Rechne so alle Zeilen für beide Vektoren aus.`;
}
/** erster Rechenschritt bei r·a + s·b; ein Parameter 0 fällt weg */
function ptRetry(a: readonly number[], b: readonly number[], r: number, s: number, ans: readonly number[]): string {
  const part = (coef: number, vec: readonly number[], otherCoef: number, otherVec: readonly number[], otherName: string): string | undefined => {
    const k = [0, 1, 2].find((i) => Math.abs(cl(coef * vec[i])) > 1e-9 && !ans.some((y) => Math.abs(cl(coef * vec[i]) - y) < 1e-9));
    if (k === undefined) return undefined;
    return Math.abs(cl(otherCoef * otherVec[k])) < 1e-9
      ? `Rechne zuerst ${hz(coef)} · ${hzP(vec[k])} = ${hz(cl(coef * vec[k]))}. Der Anteil mit ${otherName} ist in dieser Zeile 0.`
      : `Rechne zuerst ${hz(coef)} · ${hzP(vec[k])} = ${hz(cl(coef * vec[k]))}. Zähle dann ${hz(otherCoef)} · ${hzP(otherVec[k])} dazu.`;
  };
  const first = r !== 0 ? part(r, a, s, b, "s") : undefined;
  const second = s !== 0 ? part(s, b, r, a, "r") : undefined;
  if (first) return first;
  if (second) return second;
  if (r === 0 && s !== 0) return `Der Anteil mit r ist 0, weil r = 0 ist. Rechne nur ${hz(s)} · b zeilenweise.`;
  if (s === 0 && r !== 0) return `Der Anteil mit s ist 0, weil s = 0 ist. Rechne nur ${hz(r)} · a zeilenweise.`;
  return "Rechne in jeder Zeile zuerst r mal a und dann s mal b. Zähle die beiden Ergebnisse dann zusammen.";
}
/** erster Rechenschritt bei p + r·u + s·w */
function coord3Retry(p: number, u: number, w: number, r: number, s: number, ans: readonly number[]): string {
  const pr = cl(r * u), ps = cl(s * w);
  const safe = (x: number) => Math.abs(x) > 1e-9 && !ans.some((y) => Math.abs(x - y) < 1e-9);
  if (safe(pr)) return `Rechne zuerst ${hz(r)} · ${hzP(u)} = ${hz(pr)}. Zähle dann ${hz(s)} · ${hzP(w)} und den Stützwert ${hz(p)} dazu.`;
  if (safe(ps)) return `Rechne zuerst ${hz(s)} · ${hzP(w)} = ${hz(ps)}. Zähle dann ${hz(r)} · ${hzP(u)} und den Stützvektor ${hz(p)} dazu.`;
  if (Math.abs(pr) < 1e-9 && Math.abs(ps) < 1e-9) return "Beide Produkte sind 0. Es bleibt der Stützwert.";
  return `Rechne zuerst ${hz(r)} · ${hzP(u)} und ${hz(s)} · ${hzP(w)}. Zähle dann den Stützwert ${hz(p)} dazu.`;
}


function planeStep2(instruction: string, E: Pl, support: string, o: { differ?: boolean; unit?: string; hint?: string } = {}) {
  const f = plInput("E", E.p, E.u, E.w, { plane: { of: E, ...(o.differ ? { differ: true } : {}) }, unit: o.unit });
  const st = step(instruction, [f], o.hint ?? "Stützvektor, dann zwei Spannvektoren: Alle drei müssen in der Ebene liegen, die Spannvektoren dürfen keine Vielfachen voneinander sein.", planeTxt(E.p, E.u, E.w), [
    W("Stützvektor", support, `\\vec{p}=${texVec(E.p, { unit: o.unit })}`),
    W("Spannvektoren", "Zwei Vektoren, die nicht Vielfache voneinander sind.", `\\vec{u}=${texVec(E.u, { unit: o.unit })},\\quad\\vec{w}=${texVec(E.w, { unit: o.unit })}`),
    W("Gleichung", "Stützvektor plus r mal u plus s mal w.", `E\\colon\\ \\vec{x}=${texVec(E.p, { unit: o.unit })}+r\\cdot ${texVec(E.u, { unit: o.unit })}+s\\cdot ${texVec(E.w, { unit: o.unit })}`),
  ]);
  st.hintRetry = "Setze den Stützvektor und die beiden Spannvektoren in die Parameterform ein: vor dem ersten Spannvektor steht r, vor dem zweiten s.";
  return st;
}
const YN: [string, string] = ["Ja, dieselbe Ebene", "Nein, nicht dieselbe Ebene"];

// ===========================================================================
// 1. ebene-par-weitere-gleichung

function wgLv1(rng: Rng): Draft | null {
  const k = randInt(rng, 0, 2); // Koordinate x_k = 0 in der Ebene
  const [i, j] = [0, 1, 2].filter((x) => x !== k);
  const name = `${AXN[i]}${AXN[j]}`;
  const ei = E_UNIT(i), ej = E_UNIT(j);
  const mp: V3 = [0, 0, 0]; mp[i] = randInt(rng, -3, 3); mp[j] = randInt(rng, -3, 3);
  const mu = mulV(ei, pick(rng, [1, 2, -1, 3])), mw = mulV(ej, pick(rng, [1, 2, -1, 3]));
  const E0: Pl = { p: mp, u: mu, w: mw };
  const s1 = step(`Gib eine Gleichung der ${name}-Ebene an.`, [plInput("E", mp, mu, mw, { plane: { of: { p: [0, 0, 0], u: ei, w: ej } } })], `In der ${name}-Ebene ist ${AXN[k]} gleich 0: Welche zwei Achsenrichtungen spannen sie auf?`, planeTxt(mp, mu, mw), [
    W("Spannvektoren", `Die ${name}-Ebene wird von den Achsenrichtungen ${AXN[i]} und ${AXN[j]} aufgespannt.`, `\\vec{u}=${texVec(ei)},\\quad\\vec{w}=${texVec(ej)}`),
    W("Stützvektor", `Jeder Punkt der Ebene hat ${AXN[k]} = 0, zum Beispiel P(${mp.map(fm).join(" | ")}).`, `\\vec{p}=${texVec(mp)}`),
    W("Gleichung", "Stützvektor plus r mal u plus s mal w.", `E\\colon\\ \\vec{x}=${texVec(mp)}+r\\cdot ${texVec(mu)}+s\\cdot ${texVec(mw)}`),
  ]);
  s1.hintRetry = `Der Nullvektor passt als Stützvektor, denn die ${name}-Ebene enthält den Ursprung. Ein Vektor liegt in ihr, wenn seine ${AXN[k]}-Koordinate 0 ist: Welche Einheitsvektoren erfüllen das?`;
  void E0;
  // zweite Gleichung: in der Ebene (ja) oder nicht
  const mode = pick(rng, ["ja", "ja", "ja", "stuetz", "richtung"] as const);
  const mkVec = (): V3 => { const v: V3 = [0, 0, 0]; v[i] = randInt(rng, -3, 3); v[j] = randInt(rng, -3, 3); return v; };
  const p2 = mkVec(), u2 = mkVec(), w2 = mkVec();
  if (isZeroV(crossV(u2, w2))) return null;
  if (mode === "stuetz") p2[k] = pick(rng, [-2, -1, 1, 2, 3]);
  if (mode === "richtung") (coin(rng) ? u2 : w2)[k] = pick(rng, [-2, -1, 1, 2]);
  const same = mode === "ja";
  const bad = mode === "stuetz" ? "Der Stützvektor hat eine Koordinate ungleich 0 in der Richtung, die in der Ebene 0 sein muss: Er liegt nicht in der Ebene." : "Ein Spannvektor hat eine Komponente ungleich 0 in der Richtung, die in der Ebene 0 sein muss: Er führt aus der Ebene heraus.";
  const s2 = step("Beschreibt die zweite Gleichung dieselbe Ebene?", [planeGiven("E'", p2, u2, w2), ynChoice(rng, YN, same ? 0 : 1, { message: same ? `Alle drei Vektoren haben ${AXN[k]} = 0 und die Spannvektoren sind keine Vielfachen: Es ist dieselbe Ebene.` : bad, next: `Prüfe bei allen drei Vektoren die Koordinate ${AXN[k]}.`, row: 0, short: same ? `Überall ${AXN[k]} = 0.` : "Ein Vektor verlässt die Ebene." })], `Vergleiche bei E' die Koordinate ${AXN[k]} der drei Vektoren: Ist sie überall 0, und sind die Spannvektoren keine Vielfachen?`, YN[same ? 0 : 1], [
    W("Koordinate prüfen", `In der ${name}-Ebene ist ${AXN[k]} = 0.`, `${texVec(p2)},\\ ${texVec(u2)},\\ ${texVec(w2)}`),
    W("Ergebnis", same ? "Alle drei Vektoren liegen in der Ebene." : "Mindestens ein Vektor passt nicht zur Ebene.", same ? "E_{2}=E" : "E_{2}\\neq E"),
  ]);
  return { intro: [], steps: [s1, s2], context: `weitere1-${mode}` };
}

function wgLv2(rng: Rng): Draft | null {
  const E = randPl(rng, { pLo: -3, pHi: 4, dLo: -2, dHi: 3 });
  const r1 = pick(rng, [1, 2, 3, -1]), s1v = pick(rng, [1, 2, 3, -1]);
  const k = pick(rng, [2, 3, -1, -2]), j = pick(rng, [2, -1, -2, 3]);
  const P = planeAt(E, r1, s1v);
  const ku = mulV(E.u, k), jw = mulV(E.w, j);
  if ([P, ku, jw].some((v) => v.some((x) => Math.abs(x) > 14))) return null;
  const sP = step(`Berechne den neuen Stützpunkt für r = ${fm(r1)} und s = ${fm(s1v)}.`, [planeGiven("E", E.p, E.u, E.w), ptInput(P, { name: "P", wrongs: [{ v: addV(E.p, mulV(E.u, r1)), message: "Du hast nur r eingesetzt; auch s mal der zweite Spannvektor gehört dazu." }, { v: addV(E.p, mulV(E.w, s1v)), message: "Du hast nur s eingesetzt; auch r mal der erste Spannvektor gehört dazu." }, { v: addV(E.p, addV(E.u, E.w)), message: "Das ist der Punkt für r = 1 und s = 1; hier sind andere Werte gegeben." }] })], "Setze beide Werte in die Gleichung ein.", `P(${P.map(fm).join(" | ")})`, [
    W("Einsetzen", "r und s einsetzen.", `\\vec{x}\\left(${tn(r1)},\\,${tn(s1v)}\\right)=${texVec(E.p)}${addTerm(r1, texVec(E.u))}${addTerm(s1v, texVec(E.w))}`),
    W("Ausrechnen", "Zeilenweise.", `=${texCol([0, 1, 2].map((i) => rowTex2(E.p[i], r1, E.u[i], s1v, E.w[i])))}=${texVec(P)}`),
  ]);
  const sU = step(`Berechne ${tn(k)}-mal den ersten Spannvektor.`, [vecInput(ku, { lead: `${tp(k)}\\cdot ${texVec(E.u)}=`, wrongs: [{ v: E.u.map((x) => x + k) as V3, message: "Der Faktor multipliziert jede Komponente; er wird nicht addiert." }] })], "Multipliziere jede Komponente mit dem Faktor.", colTxt(ku), [
    W("Vervielfachen", "Jede Komponente mit dem Faktor multiplizieren.", `${tp(k)}\\cdot ${texVec(E.u)}=${texCol(E.u.map((x) => `${tp(k)}\\cdot ${tp(x)}`))}`),
    W("Ergebnis", "Wieder ein Spannvektor derselben Ebene.", `${texVec(ku)}`),
  ]);
  const sW = step(`Berechne ${tn(j)}-mal den zweiten Spannvektor.`, [vecInput(jw, { lead: `${tp(j)}\\cdot ${texVec(E.w)}=`, wrongs: [{ v: E.w.map((x) => x + j) as V3, message: "Der Faktor multipliziert jede Komponente; er wird nicht addiert." }] })], "Multipliziere jede Komponente mit dem Faktor.", colTxt(jw), [
    W("Vervielfachen", "Jede Komponente mit dem Faktor multiplizieren.", `${tp(j)}\\cdot ${texVec(E.w)}=${texCol(E.w.map((x) => `${tp(j)}\\cdot ${tp(x)}`))}`),
    W("Ergebnis", "Wieder ein Spannvektor derselben Ebene.", `${texVec(jw)}`),
  ]);
  const same = rng() < 0.7;
  let Pn = P;
  if (!same) { const n = redu(crossV(E.u, E.w)); Pn = addV(P, mulV(n, coin(rng) ? 1 : -1)); }
  const sF = step("Beschreibt diese Gleichung dieselbe Ebene wie E?", [mt(`\\begin{aligned}E'\\colon\\ \\vec{x}&=${texVec(Pn)}\\\\&\\quad+r\\cdot ${texVec(ku)}+s\\cdot ${texVec(jw)}\\end{aligned}`), ynChoice(rng, YN, same ? 0 : 1, { message: same ? "Der Stützpunkt liegt in E (r und s eingesetzt) und die Spannvektoren sind Vielfache der alten: Es ist dieselbe Ebene." : "Der Stützpunkt weicht vom Punkt aus der Aufgabe ab: Er liegt nicht mehr in E.", next: "Prüfe, ob der Stützpunkt in E liegt und ob die Spannvektoren zu E gehören.", row: 0, short: same ? "Punkt in E, Spannvektoren passen." : "Der Stützpunkt liegt nicht in E." })], `Setze den Stützpunkt von E'${hCol(Pn)} in E ein: Liegt er in E, und sind die Spannvektoren Vielfache der alten?`, YN[same ? 0 : 1], [
    W("Stützpunkt", same ? "Der Punkt für r und s aus der ersten Aufgabe liegt in E." : "Dieser Punkt ist nicht der berechnete Punkt von E.", same ? `${texPt("P", P)}\\in E` : `${texPt("P'", Pn)}\\notin E`),
    W("Spannvektoren", "Vielfache der alten Spannvektoren zeigen in dieselben Richtungen.", `${texVec(ku)}=${tp(k)}\\cdot\\vec{u},\\quad ${texVec(jw)}=${tp(j)}\\cdot\\vec{w}`),
  ]);
  const sPUW = joinSteps(`Berechne den neuen Stützpunkt für r = ${fm(r1)} und s = ${fm(s1v)} sowie ${tn(k)}-mal den ersten und ${tn(j)}-mal den zweiten Spannvektor.`, `Setze r = ${hz(r1)}, s = ${hz(s1v)} ein: Welcher Punkt entsteht? Vervielfache den ersten Spannvektor mit ${hz(k)}, den zweiten mit ${hz(j)}: Welche Vektoren entstehen?`, `${sP.explanation}, ${sU.explanation} und ${sW.explanation}`, [...sP.content, sU.content[0], sW.content[0]], sP, sU, sW);
  sPUW.hintRetry = coord3Retry(E.p[0], E.u[0], E.w[0], r1, s1v, [...P, ...ku, ...jw]);
  return { intro: [], steps: [sPUW, sF], context: same ? "weitere2-ja" : "weitere2-nein" };
}

function wgLv3(rng: Rng): Draft | null {
  const E = randPl(rng, { pLo: -3, pHi: 4, dLo: -2, dHi: 3 });
  if (coin(rng)) {
    // beide Spannvektoren neu: u + w und u − w (oder 2u + w, u − 2w …)
    const [a, b, c, d] = pick(rng, [[1, 1, 1, -1], [1, 1, 2, 1], [1, 2, 1, -1], [2, 1, 1, -1], [1, -1, 1, 1], [1, 1, 1, 2]] as number[][]);
    const U = addV(mulV(E.u, a), mulV(E.w, b)), Wn = addV(mulV(E.u, c), mulV(E.w, d));
    const r0 = pick(rng, [1, 2, -1]), s0 = pick(rng, [1, 2, -1]);
    const P = planeAt(E, r0, s0);
    if ([U, Wn, P].some((v) => v.some((x) => Math.abs(x) > 12)) || isZeroV(crossV(U, Wn))) return null;
    const comb = (x: number, y: number) => `${cT(x, "\\vec{u}")}${y < 0 ? "-" : "+"}${Math.abs(y) === 1 ? "\\vec{w}" : `${Math.abs(y)}\\vec{w}`}`;
    const mkStep = (x: number, y: number, V: V3) => step(`Berechne den neuen Spannvektor ${x}u ${y < 0 ? "−" : "+"} ${Math.abs(y) === 1 ? "" : Math.abs(y)}w.`.replace("1u", "u"), [vecInput(V, { lead: `${comb(x, y)}=`, wrongs: [{ v: addV(mulV(E.u, x), mulV(E.w, -y)), message: "Prüfe das Vorzeichen des zweiten Summanden." }, { v: addV(E.u, E.w), message: "Beachte die Faktoren vor u und w." }] })], "Rechne zeilenweise: Faktor mal Komponente von u, plus Faktor mal Komponente von w.", colTxt(V), [
      W("Einsetzen", "Beide Spannvektoren einsetzen.", `${comb(x, y)}=${cT(x, texVec(E.u))}${y < 0 ? "-" : "+"}${Math.abs(y) === 1 ? "" : `${Math.abs(y)}\\cdot `}${texVec(E.w)}`),
      W("Ergebnis", "Zeilenweise rechnen.", `=${texVec(V)}`),
    ]);
    const s1 = mkStep(a, b, U);
    const s2 = mkStep(c, d, Wn);
    const s3 = step(`Berechne den Punkt von E für r = ${fm(r0)} und s = ${fm(s0)}: Er ist ein neuer Stützpunkt.`, [planeGiven("E", E.p, E.u, E.w), ptInput(P, { name: "P", wrongs: [{ v: addV(E.p, mulV(E.u, r0)), message: "Du hast nur r eingesetzt; auch s mal w gehört dazu." }, { v: addV(E.p, addV(E.u, E.w)), message: "Das ist der Punkt für r = 1 und s = 1; hier sind andere Werte gegeben." }] })], "Setze r und s in die ursprüngliche Gleichung ein.", `P(${P.map(fm).join(" | ")})`, [
      W("Einsetzen", "r und s einsetzen.", `\\vec{x}\\left(${tn(r0)},\\,${tn(s0)}\\right)=${texVec(E.p)}${addTerm(r0, texVec(E.u))}${addTerm(s0, texVec(E.w))}`),
      W("Ausrechnen", "Zeilenweise.", `=${texCol([0, 1, 2].map((i) => rowTex2(E.p[i], r0, E.u[i], s0, E.w[i])))}=${texVec(P)}`),
    ]);
    const s123 = joinSteps("Bestimme die neuen Spannvektoren und einen neuen Stützpunkt aus E.", `Hier ist $\\vec{u}$ = ${hCol(E.u)} der erste und $\\vec{w}$ = ${hCol(E.w)} der zweite Spannvektor von E. Rechne die Kombinationen zeilenweise aus und setze r = ${hz(r0)}, s = ${hz(s0)} in E ein: Welche Vektoren und welcher Stützpunkt entstehen?`, `${s1.explanation}, ${s2.explanation} und ${s3.explanation}`, [s3.content[0], s1.content[0], s2.content[0], s3.content[1]], s1, s2, s3);
    s123.hintRetry = coord3Retry(E.p[0], E.u[0], E.w[0], r0, s0, [...U, ...Wn, ...P]);
    return { intro: [planeGiven("E", E.p, E.u, E.w)], steps: [s123], context: "weitere3-neu" };
  }
  // offene Antwort: andere Gleichung derselben Ebene
  const U = addV(E.u, E.w), Wn = subV(E.u, E.w), P = planeAt(E, 1, 2);
  if ([U, Wn, P].some((v) => v.some((x) => Math.abs(x) > 10)) || isZeroV(crossV(U, Wn))) return null;
  const s = step("Gib eine andere Gleichung derselben Ebene an. Die Gleichung soll sich von der gegebenen unterscheiden.", [planeGiven("E", E.p, E.u, E.w), plInput("E'", P, U, Wn, { plane: { of: E, differ: true } })], `Wähle Werte für r und s, setze sie in E ein und kombiniere ${hCol(E.u)} mit ${hCol(E.w)}: Welche neue Gleichung entsteht?`, planeTxt(P, U, Wn), [
    W("Neuer Stützpunkt", "Ein Punkt der Ebene, zum Beispiel für r = 1 und s = 2.", `\\vec{x}\\left(1,\\,2\\right)=${texVec(E.p)}+1\\cdot ${texVec(E.u)}+2\\cdot ${texVec(E.w)}=${texVec(P)}`),
    W("Neue Spannvektoren", "Summe und Differenz der alten Spannvektoren sind wieder nicht kollinear.", `\\vec{u}+\\vec{w}=${texVec(U)},\\quad\\vec{u}-\\vec{w}=${texVec(Wn)}`),
    W("Gleichung", "Alles zusammensetzen.", `E'\\colon\\ \\vec{x}=${texVec(P)}+r\\cdot ${texVec(U)}+s\\cdot ${texVec(Wn)}`),
  ]);
  return { intro: [], steps: [s], context: "weitere3-offen" };
}
reg("ebene-par-weitere-gleichung", wgLv1, wgLv2, wgLv3);

// ===========================================================================
// 2. ebene-par-figur

function cub(a: number, b: number, c: number): Record<string, V3> {
  const A: V3 = [0, 0, 0], B: V3 = [a, 0, 0], D: V3 = [0, b, 0], C: V3 = [a, b, 0];
  const up = (P: V3): V3 => [P[0], P[1], c];
  return { A, B, C, D, E: up(A), F: up(B), G: up(C), H: up(D) };
}
const CONV = "Quader ABCDEFGH: Grundfläche ABCD, alle Kanten parallel zu den Achsen; B liegt von A aus in x₁-Richtung, D in x₂-Richtung, E über A, F über B, G über C, H über D.";
function cubFig(V: Record<string, V3>, given: string[], extra: Partial<Coord3Content> = {}): Coord3Content {
  const lo: V3 = [0, 0, 0], hi: V3 = V.G;
  return space({ segments: box3(lo, hi), points: Object.keys(V).map((n) => ({ at: V[n], label: n, ...(given.includes(n) ? { color: "coral" as const } : {}) })), ...extra });
}
const givenPts = (V: Record<string, V3>, names: string[]): Content[] => ptLines(names.map((n) => [n, V[n]] as [string, V3]));
function planeFromVertices(support: string, uEnd: string, wEnd: string, V: Record<string, V3>): Pl { return { p: V[support], u: subV(V[uEnd], V[support]), w: subV(V[wEnd], V[support]) }; }

function figVecStep(na: string, nb: string, V: Record<string, V3>, verb = "Berechne den Vektor") {
  const A = V[na], B = V[nb], AB = subV(B, A);
  return step(`${verb} von ${na} nach ${nb}.`, [vecInput(AB, { lead: `${texAB(na, nb)}=`, wrongs: diffWrongs(A, B, na, nb) })], "Spitze minus Fuß.", colTxt(AB), [
    W("Ortsvektoren", "Spitze minus Fuß.", `${texAB(na, nb)}=${vecNm(nb)}-${vecNm(na)}`),
    W("Zeilenweise", `Koordinaten von ${nb} minus Koordinaten von ${na}.`, abLine(na, nb, A, B)),
  ]);
}
const GIVEN = ["A", "B", "D", "E"];
function figCoordStep(name: string, V: Record<string, V3>, hintFrom: string) {
  const P = V[name];
  const wrongs: Wrong[] = [];
  const cand = Object.entries(V).filter(([n]) => n !== name).map(([n, v]) => ({ n, v }));
  for (const c of cand) if (c.v.join() !== P.join()) wrongs.push({ v: c.v, message: `Das sind die Koordinaten von ${c.n}; ${name} liegt an einer anderen Ecke.`, next: `Prüfe, in welche Richtungen man von A nach ${name} gehen muss.` });
  const HOW: Record<string, string> = { C: "C=B+D-A", F: "F=B+E-A", G: "G=C+E-A", H: "H=D+E-A" };
  return step(`Bestimme die Koordinaten von ${name}.`, [ptInput(P, { name, wrongs: wrongs.slice(0, 4) })], hintFrom, `${name}(${P.map(fm).join(" | ")})`, [
    W("Lage der Ecke", `${name} entsteht aus A durch Gehen entlang der Kanten.`, HOW[name] ?? `${name}`),
    W("Koordinaten", "Die Koordinaten aus den Kantenlängen.", texPt(name, P)),
  ]);
}
function figLv1(rng: Rng): Draft | null {
  const a = randInt(rng, 2, 6), b = randInt(rng, 2, 6), c = randInt(rng, 2, 5);
  if (a === b && b === c) return null;
  const V = cub(a, b, c);
  const face = pick(rng, [["A", "B", "F", "E"], ["A", "D", "H", "E"], ["A", "B", "C", "D"]] as string[][]);
  const [X, Y, Z, Wv] = face; // X = A, Y = erste Kante, Z = gegenüber, Wv = zweite Kante
  const fig0 = cubFig(V, GIVEN, { planes: [{ points: face.map((n) => V[n]), color: "accent" } as never] });
  const fig = cleanTidy(fig0);
  if (!fig) return null;
  const E: Pl = { p: V[X], u: subV(V[Y], V[X]), w: subV(V[Wv], V[X]) };
  const intro: Content[] = [{ t: "text", parts: [CONV] }, ...givenPts(V, GIVEN), fig];
  const [n1, n2] = ({ F: ["B", "E"], H: ["D", "E"], C: ["B", "D"] } as Record<string, string[]>)[Z];
  const hint = `Lies die Kantenlängen an A${hCol(V.A)}, ${n1}${hCol(V[n1])} und ${n2}${hCol(V[n2])} ab: Wie kommst du von A zur gesuchten Ecke?`;
  const s1 = figCoordStep(Z, V, hint);
  const s23 = vecPair(`Berechne die Vektoren von ${X} nach ${Y} und von ${X} nach ${Wv}.`, figVecStep(X, Y, V), figVecStep(X, Wv, V), `Rechne ${Y}${hCol(V[Y])} minus ${X}${hCol(V[X])} und ${Wv}${hCol(V[Wv])} minus ${X}${hCol(V[X])}: Welche Vektoren entstehen?`);
  s23.hintRetry = pairRetry(V[X], V[Y], [X, Y, Wv]);
  const s4 = planeStep2(`Stelle eine Gleichung der Ebene durch die Seitenfläche ${face.join("")} auf.`, E, "Der Ortsvektor von A liegt in der Ebene.", { hint: `Nimm A als Stützpunkt und ${hCol(E.u)} und ${hCol(E.w)} als Spannvektoren: Welche Gleichung entsteht?` });
  return { intro, steps: withFig([s1, s23, s4], fig, "Der Quader mit hervorgehobener Seitenfläche: Zwei Kantenvektoren der Fläche spannen die Ebene auf."), context: `fig1-${face.join("")}` };
}

const DIAG: { sup: string; u: string; w: string; rect: string }[] = [
  { sup: "A", u: "C", w: "E", rect: "ACGE" }, { sup: "B", u: "D", w: "F", rect: "BDHF" }, { sup: "A", u: "B", w: "H", rect: "ABGH" },
  { sup: "D", u: "C", w: "E", rect: "DCFE" }, { sup: "A", u: "D", w: "F", rect: "ADGF" }, { sup: "B", u: "C", w: "E", rect: "BCHE" },
];
function figLv2(rng: Rng): Draft | null {
  const d = pick(rng, DIAG);
  let a = randInt(rng, 2, 6), b = randInt(rng, 2, 6), c = randInt(rng, 2, 6);
  if (rng() < 0.4) {
    const hits: [number, number, number][] = [];
    for (let x = 2; x <= 6; x++) for (let y = 2; y <= 6; y++) for (let z = 2; z <= 6; z++) {
      const W2 = cub(x, y, z);
      const E2 = planeFromVertices(d.sup, d.u, d.w, W2);
      if (n2V(E2.u) === n2V(E2.w)) hits.push([x, y, z]);
    }
    if (hits.length) [a, b, c] = pick(rng, hits);
  }
  const V = cub(a, b, c);
  const rectPts = d.rect.split("");
  const fig0 = cubFig(V, GIVEN, { planes: [{ points: rectPts.map((n) => V[n]), color: "accent" } as never] });
  const fig = cleanTidy(fig0);
  if (!fig) return null;
  const E = planeFromVertices(d.sup, d.u, d.w, V);
  const unknown = [d.u, d.w].find((n) => !GIVEN.includes(n)) as string;
  const sq = n2V(E.u) === n2V(E.w);
  const opts = ["Rechteck, nicht quadratisch", "Quadrat, alle Seiten gleich", "Trapez ohne rechte Winkel"];
  const right = sq ? 1 : 0;
  const s5 = step("Welches Viereck entsteht als Schnitt der Ebene mit dem Quader?", [fig, choiceOf(rng, opts[right], opts.filter((_, i) => i !== right).map((t) => ({ text: t, message: t === opts[1] ? "Die beiden Spannvektoren sind verschieden lang: Es ist kein Quadrat." : t === opts[0] ? "Die beiden Seiten sind gleich lang: Es ist sogar ein Quadrat." : "Die Seiten stehen senkrecht aufeinander: Es gibt rechte Winkel.", next: "Vergleiche die Längen der beiden Spannvektoren; sie stehen senkrecht aufeinander.", short: "Rechte Winkel, Seitenlängen vergleichen." })))], `Vergleiche die beiden Seitenvektoren ${hCol(E.u)} und ${hCol(E.w)}: Welche Längen haben sie?`, opts[right], [
    W("Seitenlängen", "Die Quadrate der Längen der beiden Seiten.", `\\left|\\vec{u}\\right|^{2}=${tn(n2V(E.u))},\\quad\\left|\\vec{w}\\right|^{2}=${tn(n2V(E.w))}`),
    W("Ergebnis", sq ? "Gleich lange Seiten mit rechtem Winkel: Quadrat." : "Verschieden lange Seiten mit rechtem Winkel: Rechteck.", `\\text{${opts[right]}}`),
  ]);
  const s1 = figCoordStep(unknown, V, `Lies die Kantenlängen an A${hCol(V.A)}, B${hCol(V.B)}, D${hCol(V.D)} und E${hCol(V.E)} ab: Wie kommst du von A zur gesuchten Ecke?`);
  const s23 = vecPair(`Berechne die Vektoren von ${d.sup} nach ${d.u} und von ${d.sup} nach ${d.w}.`, figVecStep(d.sup, d.u, V), figVecStep(d.sup, d.w, V), `Rechne ${hCol(V[d.u])} minus ${hCol(V[d.sup])} und ${hCol(V[d.w])} minus ${hCol(V[d.sup])}: Welche Vektoren entstehen?`);
  s23.hintRetry = pairRetry(V[d.sup], V[d.u], [d.sup, d.u, d.w]);
  const s4 = planeStep2(`Stelle eine Gleichung der Ebene durch die Punkte ${d.rect.split("").join(", ")} auf.`, E, `Der Ortsvektor von ${d.sup} liegt in der Ebene.`, { hint: `Nimm ${d.sup} als Stützpunkt und ${hCol(E.u)} und ${hCol(E.w)} als Spannvektoren: Welche Gleichung entsteht?` });
  return { intro: [{ t: "text", parts: [CONV] }, ...givenPts(V, GIVEN), fig], steps: withFig([s1, s23, s4, s5], fig, "Der Quader mit der Schnittfigur: Die Spannvektoren sind die Seiten des entstehenden Vierecks."), context: `fig2-${d.rect}` };
}

function figLv3(rng: Rng): Draft | null {
  const sv = (): number => pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
  const a = sv(), b = sv(), c = sv();
  if (a < 0 && b < 0 && c < 0) return null;
  const S1: V3 = [a, 0, 0], S2: V3 = [0, b, 0], S3: V3 = [0, 0, c];
  const fig0 = space({ points: [{ at: S1, label: "S₁" }, { at: S2, label: "S₂" }, { at: S3, label: "S₃" }], planes: [{ points: [S1, S2, S3], color: "accent" } as never], segments: [{ from: S1, to: S2 }, { from: S2, to: S3 }, { from: S1, to: S3 }] });
  const fig = cleanTidy(fig0);
  if (!fig) return null;
  const E: Pl = { p: S1, u: subV(S2, S1), w: subV(S3, S1) };
  const f1 = (S: V3, k: number): Wrong[] => [{ v: S.map((x) => -x), message: "Prüfe die Richtung auf der Achse: Nach vorn, nach rechts, nach oben ist positiv." }, { v: S.map((x, i) => (i === k ? 0 : x)), message: "Der Punkt liegt auf einer Achse: Die gesuchte Koordinate ist nicht null." }].filter((w) => !isZeroV(w.v)) as Wrong[];
  const s1 = step("Lies die Koordinaten der drei Punkte im Schrägbild ab. Sie liegen auf den Koordinatenachsen.", [fig, ptInput(S1, { name: "S_{1}", wrongs: f1(S1, 0) }), ptInput(S2, { name: "S_{2}", wrongs: f1(S2, 1) }), ptInput(S3, { name: "S_{3}", wrongs: f1(S3, 2) })], "Beginne mit S₁ auf der x₁-Achse: Welche beiden Koordinaten sind 0, welchen Wert liest du für die dritte ab?", `S₁(${S1.map(fm).join(" | ")}), S₂(${S2.map(fm).join(" | ")}), S₃(${S3.map(fm).join(" | ")})`, [
    W("Punkte auf den Achsen", "S₁ liegt auf der x₁-Achse, S₂ auf der x₂-Achse, S₃ auf der x₃-Achse.", `${texPt("S_{1}", S1)},\\quad ${texPt("S_{2}", S2)},\\quad ${texPt("S_{3}", S3)}`),
    W("Ablesen", "Die Anzahl der Einheiten bis zum Punkt.", `x_{1}=${tn(a)},\\quad x_{2}=${tn(b)},\\quad x_{3}=${tn(c)}`),
  ]);
  const s23 = vecPair("Berechne die Vektoren von S₁ nach S₂ und von S₁ nach S₃.", figVecStep2(1, 2, S1, S2), figVecStep2(1, 3, S1, S3), "Ziehe zeilenweise S₁ von S₂ und von S₃ ab (3 Zeilen): Welche Vektoren entstehen?");
  s23.hintRetry = pairRetry(S1, S2, ["S₁", "S₂", "S₃"]);
  const s4 = planeStep2("Stelle eine Gleichung der Ebene auf, die durch S₁, S₂ und S₃ geht. Der Stützvektor ist der Ortsvektor von S₁.", E, "Der Ortsvektor von S₁ liegt in der Ebene.", { hint: `Nimm ${hCol(E.p)} als Stützpunkt und die beiden Vektoren zu S₂ und S₃ als Spannvektoren: Welche Gleichung entsteht?` });
  return { intro: [], steps: withFig([s1, s23, s4], fig, "Die Ebene durch die drei Spurpunkte S₁, S₂ und S₃ im Schrägbild."), context: "fig3-spur" };
}
function figVecStep2(i: number, j: number, A: V3, B: V3) {
  const AB = subV(B, A);
  const na = `S_{${i}}`, nb = `S_{${j}}`;
  return step(`Berechne den Vektor von S${"₀₁₂₃"[i]} nach S${"₀₁₂₃"[j]}.`, [vecInput(AB, { lead: `\\overrightarrow{${na}${nb}}=`, wrongs: diffWrongs(A, B, `S${"₀₁₂₃"[i]}`, `S${"₀₁₂₃"[j]}`) })], "Spitze minus Fuß.", colTxt(AB), [
    W("Ortsvektoren", "Spitze minus Fuß.", `\\overrightarrow{${na}${nb}}=\\vec{s}_{${j}}-\\vec{s}_{${i}}`),
    W("Zeilenweise", "Koordinaten des Endpunkts minus Koordinaten des Anfangspunkts.", `=${texVec(B)}-${texVec(A)}=${texCol([0, 1, 2].map((k) => `${tn(B[k])}-${tp(A[k])}`))}=${texVec(AB)}`),
  ]);
}
reg("ebene-par-figur", figLv1, figLv2, figLv3);

// ===========================================================================
// 3. ebene-par-sachkontext

const SEGEL = "Ein Sonnensegel wird an drei Punkten A, B und C befestigt: A und B an der Hauswand, C an einem Pfosten im Garten. Koordinatensystem: Ursprung an der Hausecke am Boden, x₁ in den Garten (senkrecht zur Wand), x₂ an der Wand entlang, x₃ nach oben (alle Maße in m).";
const DACH = "Ein ebenes Carportdach wird an drei Punkten A, B und C befestigt: A und B an der Hauswand, C an einem Pfosten vor dem Haus. Koordinatensystem: Ursprung an der Hausecke am Boden, x₁ von der Wand weg, x₂ an der Wand entlang, x₃ nach oben (alle Maße in m).";
interface Sail { A: V3; B: V3; C: V3; txt: string; kind: "segel" | "dach"; noun: string }
function sail(rng: Rng): Sail | null {
  const kind = coin(rng) ? "segel" : "dach";
  const w = randInt(rng, 2, 6), d = randInt(rng, 2, 5), y0 = randInt(rng, 0, 2);
  const hA = pick(rng, [3, 3.5, 4, 2.5]) , hB = pick(rng, [3, 3.5, 4, 2.5]), hC = pick(rng, [2, 2.5, 3]);
  const A: V3 = [0, y0, hA], B: V3 = [0, y0 + w, hB], C: V3 = [d, y0 + w, hC];
  if (isCollinear(subV(B, A), subV(C, A))) return null;
  return { A, B, C, txt: kind === "segel" ? SEGEL : DACH, kind, noun: kind === "segel" ? "Befestigungspunkt" : "Messpunkt" };
}
/**
 * Sachskizze (F166): Hauswand (Ebene x₁ = 0) mit Hausecke im Ursprung, Pfosten bis C, die Fläche als Dreieck A-B-C;
 * ohne Zahlen an den Achsen, drehbar. H (Stufe 3) nur im Lösungsweg – ob H in der Fläche liegt, ist die Frage.
 */
function sailFig(sl: Sail, H?: { at: V3; r: number; s: number }) {
  const { A, B, C } = sl;
  // Wand rechts und oben etwas größer als die Fläche: Platz für den Namen „Hauswand“ abseits der Segelkanten (Runde 3)
  const W2 = Math.max(A[1], B[1], C[1]) + 2.5, W3 = Math.max(A[2], B[2]) + 1.5;
  const u = subV(B, A), w = subV(C, A);
  return r3dTidy({
    planes: [
      { points: [[0, 0, 0], [0, W2, 0], [0, W2, W3], [0, 0, W3]], color: "aux", label: "Hauswand" },
      { points: [A, B, C], color: "g1" },
      // Stufe 3: die Ebene der Fläche über das Dreieck hinaus (bis zu den Parameterwerten von H), damit man sieht, ob H darin liegt
      ...(H ? [planePiece(A, u, w, [0, Math.max(1, H.r)], [0, Math.max(1, H.s)], "g1")] : []),
    ],
    // Fußpunkt des Pfostens mit Lot auf die Wand (gestrichelt): so ist der Abstand von der Wand (Tiefe) zu sehen
    segments: [{ from: [C[0], C[1], 0], to: C, color: "ink", label: "Pfosten" }, { from: [C[0], C[1], 0], to: [0, C[1], 0], color: "aux", dashed: true }],
    // O = Hausecke am Boden
    points: [{ at: [0, 0, 0] as V3, label: "O" }, { at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }, ...(H ? [{ at: H.at, label: "H", color: "g2" as const }] : [])],
  });
}
function saLv1(rng: Rng): Draft | null {
  const s = sail(rng);
  if (!s) return null;
  const { A, B, C } = s;
  const E: Pl = { p: A, u: subV(B, A), w: subV(C, A) };
  const mk = (na: string, nb: string, P: V3, Q: V3) => step(`Berechne den Vektor von ${na} nach ${nb} (in m).`, [vecInput(subV(Q, P), { lead: `${texAB(na, nb)}=`, trail: "\\text{ m}", wrongs: diffWrongs(P, Q, na, nb) })], "Spitze minus Fuß, mit der Einheit m.", `${colTxt(subV(Q, P))} m`, [
    W("Ortsvektoren", "Spitze minus Fuß.", `${texAB(na, nb)}=${vecNm(nb)}-${vecNm(na)}`),
    W("Zeilenweise", "Mit Einheit in jeder Zeile.", `=${texVec(Q, { unit: "m" })}-${texVec(P, { unit: "m" })}=${texCol([0, 1, 2].map((i) => `${tn(Q[i])}\\,\\text{m}-${tp(P[i])}\\,\\text{m}`))}=${texVec(subV(Q, P), { unit: "m" })}`),
  ]);
  const s3 = planeStep2("Stelle eine Gleichung der Fläche (Ebene durch A, B, C) auf. Maße in m.", E, "Der Ortsvektor von A liegt in der Fläche.", { unit: "m", hint: `Nimm A${hCol(A)} als Stützpunkt und die Vektoren zu B und C als Spannvektoren: Welche Gleichung entsteht?` });
  const fig = sailFig(s);
  const sAB = vecPair("Berechne die Vektoren von A nach B und von A nach C (in m).", mk("A", "B", A, B), mk("A", "C", A, C), `Rechne ${hCol(B)} minus ${hCol(A)} und ${hCol(C)} minus ${hCol(A)}: Welche Vektoren entstehen?`);
  sAB.hintRetry = pairRetry(A, B, ["A", "B", "C"]);
  return { intro: [{ t: "text", parts: [s.txt] }, ...ptLines([["A", A], ["B", B], ["C", C]], "m"), ...(fig ? [unkeyed(fig)] : [])], steps: [sAB, s3], context: `sach1-${s.kind}` };
}
function saLv2(rng: Rng): Draft | null {
  const s = sail(rng);
  if (!s) return null;
  const { A, B, C } = s;
  const E: Pl = { p: A, u: subV(B, A), w: subV(C, A) };
  const txt = (n: string, P: V3, wall: boolean) => wall
    ? `${n} hängt an der Wand, ${fm(P[1])} m von der Hausecke entfernt, in ${fm(P[2])} m Höhe.`
    : `${n} ist an einem Pfosten befestigt: ${fm(P[0])} m von der Wand und ${fm(P[1])} m von der Hausecke entfernt, in ${fm(P[2])} m Höhe.`;
  const wr = (P: V3): Wrong[] => [{ v: [P[1], P[0], P[2]], message: "x₁ und x₂ sind vertauscht: x₁ ist der Abstand von der Wand, x₂ die Strecke entlang der Wand." }, { v: [P[2], P[1], P[0]], message: "x₃ ist die Höhe, x₁ der Abstand von der Wand." }];
  const mkPt = (n: string, P: V3) => ptInput(P, { name: n, unit: "m", wrongs: wr(P) });
  const s1 = step("Gib die Koordinaten der drei Befestigungspunkte an (in m).", [{ t: "text", parts: [s.txt.split(" Koordinatensystem")[1] ? "Koordinatensystem" + s.txt.split("Koordinatensystem")[1] : ""] }, { t: "text", parts: [txt("A", A, true)] }, mkPt("A", A), { t: "text", parts: [txt("B", B, true)] }, mkPt("B", B), { t: "text", parts: [txt("C", C, false)] }, mkPt("C", C)], "A und B hängen an der Wand, also ist ihr x₁ gleich 0. Bei C steht x₁ als Abstand von der Wand im Text: Welche Zahlen im Text gehören bei jedem Punkt zu x₂ und x₃?", `A${colTxt(A)} B${colTxt(B)} C${colTxt(C)}`, [
    W("Koordinatenachsen", "x₁ misst den Abstand von der Wand, x₂ die Strecke an der Wand, x₃ die Höhe.", `${texPt("A", A, { unit: "m" })}`),
    W("Alle drei Punkte", "Mit Einheit in jeder Zeile.", `\\begin{aligned}${texPt("B", B, { unit: "m" })}\\\\${texPt("C", C, { unit: "m" })}\\end{aligned}`),
  ]);
  const s2 = planeStep2("Stelle eine Gleichung der ebenen Fläche durch A, B und C auf. Maße in m.", E, "Der Ortsvektor von A liegt in der Fläche.", { unit: "m", hint: `Nimm A${hCol(A)} als Stützpunkt und die Vektoren zu B und C als Spannvektoren: Welche Gleichung entsteht?` });
  const fig = sailFig(s);
  return { intro: [{ t: "text", parts: [s.kind === "segel" ? "Ein Sonnensegel wird an drei Punkten A, B und C befestigt." : "Ein ebenes Carportdach wird an drei Punkten A, B und C befestigt."] }, ...(fig ? [unkeyed(fig)] : [])], steps: [s1, s2], context: `sach2-${s.kind}` };
}
function saLv3(rng: Rng): Draft | null {
  const s = sail(rng);
  if (!s) return null;
  const { A, B, C } = s;
  const E: Pl = { p: A, u: subV(B, A), w: subV(C, A) };
  const r0 = pick(rng, [0.5, 1, 1.5]), s0 = pick(rng, [0.5, 1, 1.5]);
  const H = planeAt(E, r0, s0);
  const on = coin(rng);
  const Hq = [...H] as V3;
  if (!on) Hq[2] = cl(Hq[2] + pick(rng, [-0.5, 0.5, 1, -1]));
  const mrow = (a: number, t: { f: string; x: number }[]) => `${tn(a)}\\,\\text{m}` + t.map(({ f, x }) => (x === 0 ? "" : `${x < 0 ? "-" : "+"}${f}\\cdot ${tn(Math.abs(x))}\\,\\text{m}`)).join("");
  const sRow = (i: number) => `${mrow(A[i], [{ f: "r", x: E.u[i] }, { f: "s", x: E.w[i] }])}=${tn(Hq[i])}\\,\\text{m}`;
  const s1 = step("Bestimme s aus Zeile I (dort kommt r nicht vor).", [{ t: "text", parts: [`Ein weiterer ${s.noun} H liegt bei H(${Hq.map(fm).join(" | ")}) m. Liegt er in der Fläche? Die Fläche hat die Gleichung E.`] }, planeGiven("E", A, E.u, E.w, { unit: "m" }), mx().t(`\\begin{aligned}\\text{I}&\\colon\\ ${mrow(A[0], [{ f: "r", x: E.u[0] }, { f: "s", x: E.w[0] }])}\\\\&=${tn(Hq[0])}\\,\\text{m}\\ \\Rightarrow\\ s=`).num(s0, [pm(cl(Hq[0] - A[0]), "Teile noch durch den Faktor vor s.", "Der Faktor steht noch bei s.", "Löse nach s.", 0, undefined, "sach.nicht-geteilt"), pm(r0, "Das ist der Wert für r: In Zeile I steht nur s.", "r und s stehen in verschiedenen Zeilen.", "Betrachte die Zeile I.", 0, undefined, "sach.vertauscht")].filter((m) => Math.abs(m.value - s0) > 1e-9), { width: 4 }).t("\\end{aligned}").done()], `In Zeile I steht ${hz(A[0])} m + s · ${hz(E.w[0])} m = ${hz(Hq[0])} m: Durch welchen Faktor vor s teilst du?`, `s = ${fm(s0)}`, [
    W("Zeile I", "Der erste Spannvektor hat x₁ = 0.", sRow(0)),
    W("Auflösen", "Durch den Faktor vor s teilen.", `s=\\frac{${tn(Hq[0])}\\,\\text{m}-${tp(A[0])}\\,\\text{m}}{${tn(E.w[0])}\\,\\text{m}}=${tn(s0)}`),
  ]);
  const s2 = step("Setze s in Zeile II ein und bestimme r.", [mx().t(`\\begin{aligned}\\text{II}&\\colon\\ ${mrow(A[1], [{ f: "r", x: E.u[1] }, { f: tn(s0), x: E.w[1] }])}\\\\&=${tn(Hq[1])}\\,\\text{m}\\ \\Rightarrow\\ r=`).num(r0, [pm(s0, "Das ist der Wert für s: Hier wird r gesucht.", "r und s stehen in der Zeile gemeinsam.", "Isoliere r.", 0, undefined, "sach.vertauscht"), pm(cl((Hq[1] - A[1]) / E.u[1]), "Der Beitrag von s gehört auch in die Zeile: Subtrahiere ihn zuerst.", "Zeile II enthält r und s.", "Setze s ein, bevor du teilst.", 0, undefined, "sach.s-fehlt")].filter((m) => Math.abs(m.value - r0) > 1e-9), { width: 4 }).t("\\end{aligned}").done()], `In Zeile II steht ${hz(A[1])} + r · ${hz(E.u[1])} + s · ${hz(E.w[1])} = ${hz(Hq[1])}: Was ziehst du zuerst ab?`, `r = ${fm(r0)}`, [
    W("Einsetzen", "Wert für s einsetzen.", `${mrow(A[1], [{ f: "r", x: E.u[1] }, { f: tn(s0), x: E.w[1] }])}=${tn(Hq[1])}\\,\\text{m}`),
    W("Auflösen", "Nach r umstellen.", `r=${tn(r0)}`),
  ]);
  const prodR = cl(s0 * E.w[1]);
  const restR = cl(Hq[1] - A[1] - prodR);
  s2.hintRetry = Math.abs(prodR - r0) > 1e-9
    ? `Setze s ein: ${hz(s0)} · ${hzP(E.w[1])} = ${hz(prodR)}. Dann bleibt in Zeile II ${hz(restR)} = r · ${hzP(E.u[1])}.`
    : `In Zeile II steht ${hz(A[1])} + r · ${hzP(E.u[1])} + s · ${hzP(E.w[1])} = ${hz(Hq[1])}: Setze s ein und ziehe die beiden bekannten Summanden ab.`;
  const v3 = cl(A[2] + r0 * E.u[2] + s0 * E.w[2]);
  const s3 = step("Berechne die dritte Koordinate mit diesen Werten von r und s.", [mx().t(`\\begin{aligned}\\text{III}&\\colon\\ ${mrow(A[2], [{ f: tn(r0), x: E.u[2] }, { f: tn(s0), x: E.w[2] }])}\\\\&=`).num(v3, [pm(cl(A[2] + r0 * E.u[2]), "Beide Parameter gehören in die Rechnung.", "Die Zeile hat drei Summanden.", "Setze r und s ein.", 0, undefined, "sach.s-fehlt"), pm(cl(A[2] + s0 * E.w[2]), "Beide Parameter gehören in die Rechnung.", "Die Zeile hat drei Summanden.", "Setze r und s ein.", 0, undefined, "sach.r-fehlt")].filter((m) => Math.abs(m.value - v3) > 1e-9), { unit: "m", width: 4 }).t("\\end{aligned}").done()], `Rechne Zeile III aus: ${hz(A[2])} + ${hz(r0)} · ${hz(E.u[2])} + ${hz(s0)} · ${hz(E.w[2])}. Welche Höhe entsteht?`, `${fm(v3)} m`, [
    W("Zeile III", "r und s einsetzen, Einheiten mitführen.", mrow(A[2], [{ f: tn(r0), x: E.u[2] }, { f: tn(s0), x: E.w[2] }])),
    W("Ausrechnen", "Produkte und Summe.", `${tn(A[2])}\\,\\text{m}${cl(r0 * E.u[2]) === 0 ? "" : `${r0 * E.u[2] < 0 ? "-" : "+"}${tn(Math.abs(cl(r0 * E.u[2])))}\\,\\text{m}`}${cl(s0 * E.w[2]) === 0 ? "" : `${s0 * E.w[2] < 0 ? "-" : "+"}${tn(Math.abs(cl(s0 * E.w[2])))}\\,\\text{m}`}=${tn(v3)}\\,\\text{m}`),
  ]);
  s3.hintRetry = coord3Retry(A[2], E.u[2], E.w[2], r0, s0, [v3]);
  const o2: [string, string] = [`Der ${s.noun} liegt in der Fläche`, `Der ${s.noun} liegt nicht in der Fläche`];
  const s4 = step(`Liegt der ${s.noun} H in der Fläche?`, [ynChoice(rng, o2, on ? 0 : 1, { message: on ? "Die dritte Zeile ergibt genau die Höhe von H: Alle drei Zeilen stimmen." : `Die dritte Zeile ergibt ${fm(v3)} m, aber H liegt in ${fm(Hq[2])} m Höhe: Es stimmt nicht.`, next: "Vergleiche den berechneten Wert mit der dritten Koordinate von H.", row: 1, short: on ? "Alle drei Zeilen stimmen." : "Die Höhe passt nicht." })], `Prüfe, ob deine Höhe mit ${hz(Hq[2])} m übereinstimmt: Was folgt für H?`, o2[on ? 0 : 1], [
    W("Vergleich", "Auch die dritte Zeile muss stimmen.", `${tn(v3)}\\,\\text{m}${on ? "=" : "\\neq "}${tn(Hq[2])}\\,\\text{m}`),
    W("Ergebnis", on ? "Mit r und s gilt jede Zeile." : "Eine Zeile widerspricht: H liegt nicht in der Fläche.", on ? "H\\in E" : "H\\notin E"),
  ]);
  const fig = sailFig(s);
  const figH = sailFig(s, { at: Hq, r: r0, s: s0 });
  if (figH) s4.worked = [...(s4.worked ?? []), Wfig("Kontrolle im Bild", on ? "H liegt in der Ebene der Fläche (blau, über das Dreieck ABC hinaus verlängert) – dreh das Bild, dann siehst du es von der Seite." : `H liegt ${Hq[2] > v3 ? "über" : "unter"} der Ebene der Fläche (blau, über das Dreieck ABC hinaus verlängert): ${fm(Math.abs(cl(Hq[2] - v3)))} m Unterschied in der Höhe. Dreh das Bild, um es von der Seite zu sehen.`, figH)];
  return { intro: [{ t: "text", parts: [s.txt] }, ...ptLines([["A", A], ["B", B], ["C", C]], "m"), ...(fig ? [unkeyed(fig)] : [])], steps: [s1, s2, s3, s4], context: on ? "sach3-ja" : "sach3-nein" };
}
reg("ebene-par-sachkontext", saLv1, saLv2, saLv3);

// ===========================================================================
// 4. ebene-par-punktmengen

const OP = (p: V3, q: V3): Content[] => [mt(`${texPt("P", p)},\\quad ${texPt("Q", q)}`)];
const GIVENTXT = "Die Punkte P und Q und der Ursprung O liegen nicht auf einer Geraden; a und b sind ihre Ortsvektoren.";
function pmPlane(rng: Rng): { a: V3; b: V3 } | null {
  const a = randV(rng, -3, 4), b = randV(rng, -3, 4);
  if (isZeroV(a) || isZeroV(b) || isCollinear(a, b) || [a, b].some((v) => v.filter((x) => x === 0).length > 1)) return null;
  return { a, b };
}
const AB_EQ = "\\vec{x}=r\\cdot\\vec{a}+s\\cdot\\vec{b}";
function ptRS(a: V3, b: V3, r: number, s: number): V3 { return addV(mulV(a, r), mulV(b, s)); }
function ptWr(a: V3, b: V3, r: number, s: number): Wrong[] {
  return [
    { v: ptRS(a, b, s, r), message: "r gehört zu a und s zu b; die Faktoren sind vertauscht." },
    { v: addV(a, b), message: "Das ist der Punkt für r = 1 und s = 1; hier sind andere Werte gegeben." },
    { v: ptRS(a, b, r, 0), message: "Auch s mal b gehört dazu." },
    { v: ptRS(a, b, 0, s), message: "Auch r mal a gehört dazu." },
  ];
}
/**
 * Kontrollbilder für den Lösungsweg (F167, „fraglich“: die Figur im Bild wäre die Antwort): O, P, Q mit den Ortsvektoren
 * a und b, dazu die gesuchte Punktmenge; drehbar.
 */
const O3: V3 = [0, 0, 0];
const vecAB = (a: V3, b: V3) => [{ v: a, label: "$\\vec{a}$", color: "aux" as const }, { v: b, label: "$\\vec{b}$", color: "aux" as const }];
const opq = (a: V3, b: V3) => [{ at: O3, label: "O" }, { at: a, label: "P" }, { at: b, label: "Q" }];
/** Ansicht mit möglichst großem Ebenenstück (Runde 3: nicht flach von der Seite) */
const PM_VIEW = { area: 450, depths: [0.9] };
function setLineFig(a: V3, b: V3, fixed: string, val: number) {
  const base = fixed === "r" ? mulV(a, val) : mulV(b, val), dir = fixed === "r" ? b : a;
  return freePlaces(r3dTidy({ points: opq(a, b), vectors: vecAB(a, b), lines: [{ p: base, u: dir, ts: [-1, 2], color: "g2" }] }));
}
function setsFig(a: V3, b: V3, shown: number[]) {
  const R = addV(a, b);
  const has = (i: number) => shown.includes(i);
  // Runde 5: Namen (auch a, b an den Pfeilen) frei von Achsen und Strichen, auch im schmalen Bild
  return freePlaces(r3dTidy({
    points: [...opq(a, b), ...(has(1) || has(2) ? [{ at: R, label: "R" }] : [])],
    vectors: vecAB(a, b),
    // Farben nach Rollen: Gerade durch P und Q = Graph 1 (blau), Parallelogramm violett, Diagonale orange
    ...(has(1) ? { planes: [{ points: [O3, a, R, b], color: "g3" as const }] } : {}),
    // kurzer Überstand: sonst wird das Bild durch die lange Gerade klein und flach
    lines: [...(has(0) ? [{ p: a, u: subV(b, a), ts: [0, 1], color: "g1" as const, ext: 0.2 }] : []), ...(has(2) ? [{ p: O3, u: R, ts: [0, 1], color: "g2" as const }] : [])],
    ...(has(3) ? { segments: [{ from: O3, to: a, color: "g2" as const }] } : {}),
  }, PM_VIEW));
}
function figureFig(a: V3, b: V3, tri: boolean, X?: V3) {
  const R = addV(a, b);
  return freePlaces(r3dTidy({
    points: [...opq(a, b), ...(tri ? [] : [{ at: R, label: "R" }]), ...(X ? [{ at: X, label: "X", color: "g2" as const }] : [])],
    vectors: vecAB(a, b),
    planes: [{ points: tri ? [O3, a, b] : [O3, a, R, b], color: "g1" }],
  }, PM_VIEW));
}
function pmLv1(rng: Rng): Draft | null {
  const ab = pmPlane(rng);
  if (!ab) return null;
  const { a, b } = ab;
  const conds = [
    { c: "r = 0", fixed: "r", val: 0, text: "die Gerade durch O und Q" }, { c: "s = 0", fixed: "s", val: 0, text: "die Gerade durch O und P" },
    { c: "r = 1", fixed: "r", val: 1, text: "die Gerade durch P parallel zu OQ" }, { c: "s = 1", fixed: "s", val: 1, text: "die Gerade durch Q parallel zu OP" },
  ];
  const cd = pick(rng, conds);
  const shown = shuffle(rng, conds.filter((x) => x !== cd)).slice(0, 2);
  const s1 = step(`Welche Punktmenge beschreibt x = r·a + s·b mit der Bedingung ${cd.c}?`, [...OP(a, b), mt(AB_EQ), choiceOf(rng, cd.text, shown.map((x) => ({ text: x.text, message: `Das wäre die Bedingung ${x.c}.`, next: "Setze die Bedingung in die Gleichung ein und lies ab, welcher Vektor übrig bleibt.", short: `Passt zu ${x.c}.` })))], `Mit ${cd.c} bleibt nur ${cd.fixed === "r" ? "s" : "r"} veränderlich: Welcher Punkt ist fest, und in welche Richtung läuft die Gerade?`, cd.text, [
    W("Bedingung einsetzen", `Mit ${cd.c} bleibt nur ein Parameter.`, cd.fixed === "r" ? `\\vec{x}=${tn(cd.val)}\\cdot\\vec{a}+s\\cdot\\vec{b}` : `\\vec{x}=r\\cdot\\vec{a}+${tn(cd.val)}\\cdot\\vec{b}`),
    W("Ergebnis", `Das ist ${cd.text}.`, `\\text{${cd.text}}`),
  ]);
  const o = pick(rng, [2, 3, -1, -2]);
  const [r0, s0] = cd.fixed === "r" ? [cd.val, o] : [o, cd.val];
  const P = ptRS(a, b, r0, s0);
  const s2 = step(`Gib den Punkt dieser Menge für ${cd.fixed === "r" ? "s" : "r"} = ${fm(o)} an.`, [ptInput(P, { name: "X", wrongs: ptWr(a, b, r0, s0) })], `Setze ${cd.c} und ${cd.fixed === "r" ? "s" : "r"} = ${hz(o)} ein: Welche Koordinaten hat X?`, `X(${P.map(fm).join(" | ")})`, [
    W("Einsetzen", "Beide Parameterwerte einsetzen.", `\\vec{x}=${tp(r0)}\\cdot ${texVec(a)}${addTerm(s0, texVec(b))}`),
    W("Ausrechnen", "Zeilenweise.", `=${texCol([0, 1, 2].map((i) => `${tp(r0)}\\cdot ${tp(a[i])}+${tp(s0)}\\cdot ${tp(b[i])}`))}=${texVec(P)}`),
  ]);
  s2.hintRetry = ptRetry(a, b, r0, s0, P);
  const f1 = setLineFig(a, b, cd.fixed, cd.val);
  if (f1) s1.worked = [...(s1.worked ?? []), Wfig("Kontrolle im Bild", `Mit ${cd.c} entsteht ${cd.text} (orange). Dreh das Bild, um die Lage zu sehen.`, f1)];
  return { intro: [{ t: "text", parts: [GIVENTXT] }], steps: [s1, s2], context: `punktm1-${cd.c.replace(/ /g, "")}` };
}
const CONDS2 = [
  { c: "r + s = 1", tex: "r+s=1", text: "die Gerade durch P und Q" },
  { c: "0 ≤ r ≤ 1 und 0 ≤ s ≤ 1", tex: "0\\leq r\\leq 1,\\ 0\\leq s\\leq 1", text: "das Parallelogramm mit den Ecken O, P, R und Q (R = P + Q)" },
  { c: "r = s", tex: "r=s", text: "die Gerade durch O und R (R = P + Q)" },
  { c: "0 ≤ r ≤ 1 und s = 0", tex: "0\\leq r\\leq 1,\\ s=0", text: "die Strecke OP" },
];
function pmLv2(rng: Rng): Draft | null {
  const ab = pmPlane(rng);
  if (!ab) return null;
  const { a, b } = ab;
  const order = shuffle(rng, [0, 1, 2, 3]);
  const left = order.slice(0, 3), over = order[3];
  const rightOrder = shuffle(rng, [0, 1, 2, 3]);
  const right = rightOrder.map((i) => CONDS2[i].text);
  const answer = left.map((i) => rightOrder.indexOf(i));
  const mistakes = left.flatMap((l, k) => rightOrder.map((ri, pos) => ({ l, ri, pos })).filter((x) => x.ri !== l && x.ri !== over).slice(0, 1).map((x) => ({ left: k, right: x.pos, message: `${CONDS2[l].c} beschreibt nicht ${CONDS2[x.ri].text}.`, next: "Setze die Bedingung in x = r·a + s·b ein und überlege, welche Punkte entstehen.", short: "Die Bedingung passt nicht zu dieser Menge." })));
  const s1 = step("Ordne jeder Bedingung für r und s die passende Punktmenge zu. Eine Menge bleibt übrig.", [...OP(a, b), mt(AB_EQ), { t: "match", left: left.map((i) => CONDS2[i].c), right, answer, mistakes }], "Probiere für jede Bedingung Werte wie 0 und 1 aus: Welche Punktmenge entsteht?", left.map((i) => `${CONDS2[i].c} → ${CONDS2[i].text}`).join("; "), [
    W("Bedingungen untersuchen", "Eine Bedingung mit Gleichheitszeichen beschreibt eine Gerade, Ungleichungen beschreiben Stücke.", `\\begin{aligned}${left.map((i) => `&${CONDS2[i].tex}`).join("\\\\")}\\end{aligned}`),
    W("Zuordnung", "Jede Bedingung gehört zu genau einer Menge.", `\\text{siehe Zuordnung}`),
  ]);
  const [r0, s0] = pick(rng, [[1, 1], [1, 2], [2, 1], [1, -1]] as [number, number][]);
  const P = ptRS(a, b, r0, s0);
  const s2 = step(`Gib den Punkt X für r = ${fm(r0)} und s = ${fm(s0)} an.`, [ptInput(P, { name: "X", wrongs: ptWr(a, b, r0, s0) })], `Setze r = ${hz(r0)} und s = ${hz(s0)} ein: Welche Koordinaten hat X?`, `X(${P.map(fm).join(" | ")})`, [
    W("Einsetzen", "Beide Parameterwerte einsetzen.", `\\vec{x}=${tp(r0)}\\cdot ${texVec(a)}${addTerm(s0, texVec(b))}`),
    W("Ausrechnen", "Zeilenweise.", `=${texCol([0, 1, 2].map((i) => `${tp(r0)}\\cdot ${tp(a[i])}+${tp(s0)}\\cdot ${tp(b[i])}`))}=${texVec(P)}`),
  ]);
  s2.hintRetry = ptRetry(a, b, r0, s0, P);
  const f2 = setsFig(a, b, left);
  if (f2) s1.worked = [...(s1.worked ?? []), Wfig("Kontrolle im Bild", left.map((i) => `${CONDS2[i].c}: ${CONDS2[i].text}`).join("; ") + ".", f2)];
  return { intro: [{ t: "text", parts: [GIVENTXT] }], steps: [s1, s2], context: "punktm2" };
}
function pmLv3(rng: Rng): Draft | null {
  const ab = pmPlane(rng);
  if (!ab) return null;
  const { a, b } = ab;
  const tri = coin(rng);
  const cond = tri ? "r ≥ 0, s ≥ 0 und r + s ≤ 1" : "0 ≤ r ≤ 1 und 0 ≤ s ≤ 1";
  const figs = tri ? ["ein Dreieck", "ein Parallelogramm", "eine Gerade"] : ["ein Parallelogramm", "ein Dreieck", "eine Gerade"];
  const s1 = step(`Welche Figur beschreibt x = r·a + s·b mit ${cond}?`, [...OP(a, b), mt(AB_EQ), choiceOf(rng, figs[0], figs.slice(1).map((t) => ({ text: t, message: t === "ein Dreieck" ? "Mit zwei unabhängigen Bedingungen für r und s und r + s ≤ 1 entsteht ein Dreieck, nicht diese Figur." : t === "ein Parallelogramm" ? "Die Bedingung r + s ≤ 1 schneidet das Parallelogramm in der Mitte durch: Es entsteht ein Dreieck." : "Zwei Parameter, die in Bereichen laufen, ergeben eine Fläche, keine Gerade.", next: "Überlege, welche Eckpunkte die Bedingungen zulassen.", short: "Die Figur passt nicht zur Bedingung." })))], `Setze zuerst r = 1 und s = 0 ein: Welche Ecke liegt bei a${hCol(a)}? Danach die anderen Randwerte.`, figs[0], [
    W("Randwerte", "Setze die Extremwerte der Parameter ein.", tri ? `(r,s)\\in\\{(0,0),\\ (1,0),\\ (0,1)\\}` : `(r,s)\\in\\{(0,0),\\ (1,0),\\ (0,1),\\ (1,1)\\}`),
    W("Ergebnis", tri ? "Drei Ecken: ein Dreieck." : "Vier Ecken: ein Parallelogramm.", `\\text{${figs[0]}}`),
  ]);
  const corners: [string, V3][] = tri ? [["P", a], ["Q", b]] : [["R", addV(a, b)]];
  const cs = corners.map(([n, P]) => ptInput(P, { name: n, wrongs: [{ v: mulV(P, -1), message: "Prüfe das Vorzeichen." }, { v: addV(a, b), message: n === "R" ? "Das ist die gesuchte Ecke nicht: hier sind r und s einzeln zu betrachten." : "Das ist die Summe a + b, nicht diese Ecke." }].filter((w) => w.v.join() !== P.join()) }));
  const s2 = step(tri ? "Gib die beiden Ecken außer O an (für r = 1, s = 0 und für r = 0, s = 1)." : "Gib die vierte Ecke R an (für r = 1 und s = 1).", cs, tri ? "Setze r = 1, s = 0 und r = 0, s = 1 ein: Welche beiden Ecken entstehen?" : "Setze r = 1 und s = 1 ein: Welche Ecke R entsteht?", corners.map(([n, P]) => `${n}(${P.map(fm).join(" | ")})`).join(", "), [
    W("Einsetzen", "Randwerte der Parameter einsetzen.", corners.map(([n, P]) => `${n}\\colon\\ ${tn(tri ? (n === "P" ? 1 : 0) : 1)}\\cdot ${texVec(a)}+${tn(tri ? (n === "P" ? 0 : 1) : 1)}\\cdot ${texVec(b)}=${texVec(P)}`).join(",\\quad ")),
    W("Ergebnis", "Die Ecken der Figur.", corners.map(([n, P]) => texPt(n, P)).join(",\\quad ")),
  ]);
  const pts: { r: number; s: number }[] = [{ r: 0.25, s: 0.25 }, { r: 0.5, s: 0.5 }, { r: 0, s: 0.5 }, { r: 0.75, s: 0.5 }, { r: 0.5, s: 0 }, { r: 0.25, s: 0.5 }, { r: 1, s: 1 }, { r: 0.5, s: 0.25 }];
  const q = pick(rng, pts);
  const inside = tri ? q.r > 0 && q.s > 0 && q.r + q.s < 1 : q.r > 0 && q.s > 0 && q.r < 1 && q.s < 1;
  const onEdge = tri ? (q.r >= 0 && q.s >= 0 && q.r + q.s <= 1) && !inside : (q.r >= 0 && q.s >= 0 && q.r <= 1 && q.s <= 1) && !inside;
  const where = inside ? 0 : onEdge ? 1 : 2;
  const opts3 = ["im Innern der Figur", "auf dem Rand der Figur", "außerhalb der Figur"];
  const reason = inside ? "Beide Bedingungen gelten mit echtem Ungleichheitszeichen: Der Punkt liegt im Innern." : onEdge ? "Für eine der Bedingungen gilt Gleichheit: Der Punkt liegt auf dem Rand." : "Eine Bedingung ist verletzt: Der Punkt liegt außerhalb.";
  const s3 = step(`Wo liegt der Punkt für r = ${fm(q.r)} und s = ${fm(q.s)}?`, [choiceOf(rng, opts3[where], opts3.filter((_, i) => i !== where).map((t) => ({ text: t, message: t === opts3[0] ? "Prüfe, ob eine der Bedingungen mit Gleichheit gilt oder verletzt ist." : t === opts3[1] ? "Prüfe, ob in den Bedingungen Gleichheit gilt." : "Beide Bedingungen sind erfüllt: Der Punkt gehört zur Figur.", next: `Setze r = ${fm(q.r)} und s = ${fm(q.s)} in die Bedingung ein.`, short: "Prüfe die Bedingungen mit den Werten." })))], `Prüfe ${hz(q.r)} und ${hz(q.s)} in der Bedingung: Gilt sie, gilt Gleichheit oder ist sie verletzt?`, opts3[where], [
    W("Bedingungen prüfen", `Werte für r und s einsetzen: ${cond}.`, tri ? `r=${tn(q.r)}\\geq 0,\\ s=${tn(q.s)}\\geq 0,\\ r+s=${tn(cl(q.r + q.s))}${q.r + q.s <= 1 ? "\\leq" : ">"}1` : `0\\leq ${tn(q.r)}\\leq 1,\\ 0\\leq ${tn(q.s)}\\leq 1`),
    W("Ergebnis", reason, `\\text{${opts3[where]}}`),
  ]);
  const f3a = figureFig(a, b, tri), f3b = figureFig(a, b, tri, ptRS(a, b, q.r, q.s));
  if (f3a) s1.worked = [...(s1.worked ?? []), Wfig("Kontrolle im Bild", tri ? "Die Figur ist das Dreieck OPQ (blau)." : "Die Figur ist das Parallelogramm OPRQ (blau).", f3a)];
  if (f3b) s3.worked = [...(s3.worked ?? []), Wfig("Kontrolle im Bild", `X ist der Punkt für r = ${fm(q.r)} und s = ${fm(q.s)}: Er liegt ${opts3[where].replace("der Figur", "der blauen Figur")}.`, f3b)];
  return { intro: [{ t: "text", parts: [GIVENTXT] }], steps: [s1, s2, s3], context: tri ? "punktm3-dreieck" : "punktm3-parallelogramm" };
}
reg("ebene-par-punktmengen", pmLv1, pmLv2, pmLv3);
