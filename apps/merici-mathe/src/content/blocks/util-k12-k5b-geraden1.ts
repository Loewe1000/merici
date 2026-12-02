// Jahrgang 12/13 · Kapitel 5.4 (Datei k12-k5b): gerade-punkte-bestimmen, gerade-zwei-punkte, gerade-punktprobe.
// Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.4. Geraden g: x = p + t·u; alle Vergleiche exakt (vec.ts/exact.ts über Gruppen).

import type { BlockDef, Content, Rng } from "../types";
import {
  N, addV, choiceOf, cl, coin, diffTex, fm, isZeroV, mt, mulV, mx, multiFixed, pick, pm, ptInput, ptLines, randInt, randV, shuffle, step,
  subV, tn, tp, texAB, texCol, texPt, texVec, unitTex, vecInput, vecNm, type V3, isCollinear, randDir,
} from "./util-k12-k5";
import { W, atWrongs, colTxt, diffWrongs, dl, glInput, lineAt, lineGiven, rowEqTex, tSolve, addTerm, ratioTex, optVec, ptTxt, randGl, regIn, ROW, rowTex, type Gl, type Draft } from "./util-k12-k5b";

export const geraden1Blocks: BlockDef[] = [];
const reg = regIn(geraden1Blocks);
/** unabhängige gleichartige Schritte zu EINEM Schritt: Eingabezeilen untereinander, Lösungswege nacheinander */
const joinSteps = (instruction: string, hint: string, explanation: string, ...ss: ReturnType<typeof step>[]) =>
  step(instruction, ss.flatMap((x) => x.content), hint, explanation, ss.flatMap((x) => x.worked ?? []));
const ptTx = (P: readonly number[], unit?: string) => texPt("P", P, { unit });
/** Zahl im Tipp: TeX-Schreibweise mit Minus und Dezimalkomma */
const hz = (x: number) => `$${tn(x)}$`;
/** negative Zahl als rechter Operand: in Klammern */
const hzP = (x: number) => `$${x < 0 ? `(${tn(x)})` : tn(x)}$`;
/** Spaltenvektor im Tipp */
const hCol = (v: readonly number[]) => `$(${v.map(tn).join("\\mid")})^T$`;
const R3 = ["I", "II", "III"];
/** Tipp Stufe 1: erster Rechenschritt eines Punktes, ohne die gesuchte Koordinate zu nennen */
function pointRetryText(g: Gl, t: number, ans: readonly number[]): string {
  const prod = [0, 1, 2].map((i) => cl(t * g.u[i]));
  const leaks = (x: number) => ans.some((y) => Math.abs(y - x) < 1e-9 || Math.abs(Math.abs(y) - Math.abs(x)) < 1e-9);
  const i = [0, 1, 2].find((k) => Math.abs(g.u[k]) > 1e-9 && Math.abs(prod[k]) > 1e-9 && !leaks(prod[k]) && !leaks(g.p[k]));
  if (i === undefined) return `Schreibe den Stützvektor und t mal den Richtungsvektor untereinander. Addiere dann zeilenweise.`;
  return `Rechne Zeile ${R3[i]}: ${hz(t)} · ${hzP(g.u[i])} = ${hz(prod[i])}. Zähle dann den Stützwert ${hz(g.p[i])} dazu.`;
}
/** Tipp Stufe 1: erste Zeile einer Vektordifferenz, ohne das Ergebnis zu nennen */
function diffRetryText(A: readonly number[], B: readonly number[]): string {
  const i = [0, 1, 2].find((k) => Math.abs(cl(B[k] - A[k])) > 1e-9);
  if (i === undefined) return "Subtrahiere in jeder Zeile die Koordinate des Fußpunkts von der des Zielpunkts.";
  return `In Zeile ${R3[i]} rechnest du ${hz(B[i])} − ${hzP(A[i])}. Rechne so alle Zeilen aus.`;
}

// ===========================================================================
// 1. gerade-punkte-bestimmen

/** Schritt „Punkt für Parameterwert t“ */
function atStep(g: Gl, t: number, o: { name?: string; unit?: string; pu?: string; uu?: string; extra?: string } = {}) {
  const P = lineAt(g, t);
  const nm = o.name ?? "P";
  const rows = [0, 1, 2].map((i) => rowTex(g.p[i], t, g.u[i]));
  const U = unitTex(o.unit);
  const s = step(`Berechne den Punkt ${nm} von g für t = ${fm(t)}.`, [ptInput(P, { name: nm, lead: `t=${tn(t)}\\colon\\quad `, wrongs: atWrongs(g.p, g.u, t).map((w) => (t < 0 && w.v === atWrongs(g.p, g.u, t)[2]?.v ? { ...w, message: "t ist negativ: Du gehst entgegen dem Richtungsvektor, nicht in seine Richtung." } : w)), unit: o.unit })],
    `Multipliziere ${hz(t)} mit ${hz(g.u[0])}: Welches Produkt entsteht in der ersten Zeile?`, `${nm}(${P.map(fm).join(" | ")})`, [
      W("Einsetzen", "Parameterwert für t einsetzen.", `\\vec{x}\\left(${tn(t)}\\right)=${texVec(g.p, { unit: o.unit })}${addTerm(t, texVec(g.u, { unit: o.unit }))}`),
      W("Zeilenweise rechnen", "Jede Zeile einzeln ausrechnen.", `\\vec{x}\\left(${tn(t)}\\right)=${texCol(rows)}${U}=${texVec(P, { unit: o.unit })}`),
      W("Punkt angeben", "Die Koordinaten des Ortsvektors sind die des Punktes.", ptTx(P, o.unit).replace(/^P/, nm)),
    ]);
  s.hintRetry = pointRetryText(g, t, P);
  return s;
}

/** zwei Punktberechnungen in EINEM Schritt (Regel 2.2: gleichartige Teilrechnungen zusammenfassen) */
function atStepBoth(g: Gl, ts: [number, number]) {
  const Ps = ts.map((t) => lineAt(g, t));
  const rows = ts.map((t, k) => W(`t = ${fm(t)}`, `Den Parameterwert ${fm(t)} einsetzen: Stützvektor plus t-mal Richtungsvektor.`, `\\vec{x}\\left(${tn(t)}\\right)=${texVec(g.p)}${addTerm(t, texVec(g.u))}=${texCol([0, 1, 2].map((i) => rowTex(g.p[i], t, g.u[i])))}=${texVec(Ps[k])}`));
  const s = step(`Berechne die Punkte von g für t = ${fm(ts[0])} und t = ${fm(ts[1])}.`, ts.map((t, k) => ptInput(Ps[k], { name: `P_{${k + 1}}`, lead: `t=${tn(t)}\\colon\\quad `, wrongs: atWrongs(g.p, g.u, t) })), `Beginne mit t = ${hz(ts[0])}: Was ergibt ${hz(ts[0])} · ${hz(g.u[0])} in der ersten Zeile?`, `P₁(${Ps[0].map(fm).join(" | ")}), P₂(${Ps[1].map(fm).join(" | ")})`, rows);
  s.hintRetry = pointRetryText(g, ts[0], [...Ps[0], ...Ps[1]]);
  return s;
}

function pbLv1(rng: Rng): Draft | null {
  const g = randGl(rng, { pLo: -4, pHi: 6, dMax: 3 });
  if (isZeroV(g.u)) return null;
  const asked = coin(rng) ? "Stützvektor" : "Richtungsvektor";
  const rightV = asked === "Stützvektor" ? g.p : g.u;
  if (isZeroV(g.p) || g.p.join() === g.u.join()) return null;
  const tu = `t\\cdot ${texVec(g.u)}`;
  const wrongs = asked === "Stützvektor"
    ? [{ text: optVec(g.u), message: "Das ist der Richtungsvektor: Er steht beim Parameter t.", next: "Der Stützvektor steht ohne Parameter." }, { text: dl(tu), message: "Das ist der Teil mit dem Parameter t, er enthält den Richtungsvektor.", next: "Der Stützvektor steht ohne Parameter." }]
    : [{ text: optVec(g.p), message: "Das ist der Stützvektor: Er steht ohne Parameter.", next: "Der Richtungsvektor wird mit t multipliziert." }, { text: dl(tu), message: "t gehört nicht zum Richtungsvektor: Er ist der Vektor, der mit t multipliziert wird.", next: "Der Richtungsvektor wird mit t multipliziert." }];
  const s1 = step(`Welcher Teil der Gleichung ist der ${asked}?`, [lineGiven("g", g.p, g.u), choiceOf(rng, optVec(rightV), wrongs)], asked === "Stützvektor" ? "Setze t = 0: Welcher Punkt der Geraden kommt dann heraus?" : "Vergleiche die Werte für t = 0 und t = 1: Welcher Vektor beschreibt die Änderung?", colTxt(rightV), [
    W("Aufbau der Gleichung", "Stützvektor, Parameter und Richtungsvektor: x = p + t · u.", `\\begin{aligned}g\\colon\\ \\vec{x}&=\\underbrace{${texVec(g.p)}}_{\\text{Stützvektor}}\\\\&\\quad+t\\cdot\\underbrace{${texVec(g.u)}}_{\\text{Richtungsvektor}}\\end{aligned}`),
    W("Antwort", asked === "Stützvektor" ? "Der Teil ohne Parameter ist der Stützvektor." : "Der Vektor hinter t ist der Richtungsvektor.", `${asked === "Stützvektor" ? "\\vec{p}" : "\\vec{u}"}=${texVec(rightV)}`),
  ]);
  const [t1, t2] = shuffle(rng, [0, 1, 2, 3]).slice(0, 2);
  return { intro: [], steps: [s1, atStepBoth(g, [t1, t2])], context: `punkte1-${asked}` };
}

const T2_DESC: Record<string, string> = { "0.5": "genau in der Mitte zwischen P₀ und P₁", "2": "hinter P₁, doppelt so weit von P₀ entfernt wie P₁", "-1": "auf der anderen Seite von P₀, genauso weit von P₀ entfernt wie P₁" };
function pbLv2(rng: Rng): Draft | null {
  const g = randGl(rng, { pLo: -4, pHi: 6, dMax: 3 });
  if (isZeroV(g.u)) return null;
  const t0 = pick(rng, [0.5, 2, -1]);
  const t1 = pick(rng, [-3, -2, -1].filter((x) => x !== t0));
  const keys = Object.keys(T2_DESC);
  const right = T2_DESC[String(t0)];
  const wrongs = keys.filter((k) => k !== String(t0)).map((k) => ({ text: T2_DESC[k], message: k === "0.5" ? "Die Mitte von P₀ und P₁ gehört zu t = ½, nicht zu diesem Wert." : k === "2" ? "Der Punkt hinter P₁ gehört zu einem Wert größer als 1." : "Negative Werte von t führen auf die andere Seite von P₀.", next: "Rechne mit t = 0 (P₀) und t = 1 (P₁) und vergleiche die Lage." }));
  const s1 = atStep(g, t1);
  const s2 = step(`P₀ gehört zu t = 0, P₁ zu t = 1. Wo liegt der Punkt von g für t = ${fm(t0)}?`, [choiceOf(rng, right, wrongs)], `Vergleiche t = ${hz(t0)} mit t = 0 und t = 1: Wie weit geht man vom Stützpunkt aus?`, right, [
    W("Zwei Punkte", "P₀ ist der Stützpunkt, P₁ entsteht durch einmal den Richtungsvektor.", `P_{0}=${texVec(g.p)},\\quad P_{1}=${texVec(addV(g.p, g.u))}`),
    W("Lage", `Für t = ${fm(t0)} geht man ${fm(t0)}-mal den Richtungsvektor vom Stützpunkt aus.`, `\\vec{x}\\left(${tn(t0)}\\right)=\\vec{p}+${tp(t0)}\\cdot\\vec{u}`),
  ]);
  const s3 = atStep(g, t0);
  // Gerade vorab zeigen: Schritt 1 rechnet schon mit ihr (vorher stand sie nur in Schritt 2)
  return { intro: [lineGiven("g", g.p, g.u)], steps: [s1, s2, s3], context: "punkte2" };
}

function pbLv3(rng: Rng): Draft | null {
  if (rng() < 0.35) {
    // Kranhaken: Höhe zu einem Zeitpunkt, t in Sekunden
    const c = pick(rng, [1, 2, 3]);
    const a = pick(rng, [-2, -1, 0, 0, 1, 2]), b = pick(rng, [-2, -1, 0, 0, 1, 2]);
    const g: Gl = { p: [randInt(rng, 4, 30), randInt(rng, 4, 30), randInt(rng, 24, 48)], u: [a, b, -c] };
    const t0 = randInt(rng, 2, 10);
    const H = cl(g.p[2] - c * t0);
    if (H < 0) return null;
    const eq = `\\vec{x}(t)=${texVec(g.p, { unit: "m" })}+t\\cdot ${texVec(g.u)}\\,\\frac{\\text{m}}{\\text{s}}`;
    const f = mx().t("t=").num(t0, [pm(cl(g.p[2] - H), "Du hast den Höhenunterschied genommen, aber noch nicht durch die Geschwindigkeit geteilt.", "Der Höhenunterschied ist ein Weg in Metern, t ist eine Zeit.", "Teile den Weg durch die Geschwindigkeit.", 0, undefined, "punkte.nicht-geteilt"), pm(cl(H / c), "Setze die gegebene Höhe in die dritte Zeile ein und löse nach t.", "Der Wert für x₃ steht nicht allein.", "Stelle die dritte Zeile nach t um.", 0, undefined, "punkte.hoehe")], { unit: "s", width: 3 }).done();
    const s1 = step(`Der Lasthaken hängt anfangs in ${g.p[2]} m Höhe. Nach wie vielen Sekunden hängt er in ${H} m Höhe?`, [mt(`\\begin{aligned}&\\text{Ort in m, Zeit }t\\text{ in s}\\\\&${eq}\\end{aligned}`), f], `Welche Zeile der Gleichung beschreibt die Höhe? Setze dort ${hz(H)} m ein.`, `${t0} s`, [
      W("Dritte Zeile", "Nur die Höhe ändert sich mit t; setze x₃ gleich der gegebenen Höhe.", `${tn(g.p[2])}\\,\\text{m}-${tn(c)}\\,\\frac{\\text{m}}{\\text{s}}\\cdot t=${tn(H)}\\,\\text{m}`),
      W("Nach t auflösen", "Höhenunterschied durch Geschwindigkeit.", `t=\\frac{${tn(g.p[2])}\\,\\text{m}-${tn(H)}\\,\\text{m}}{${tn(c)}\\,\\frac{\\text{m}}{\\text{s}}}=${tn(t0)}\\,\\text{s}`),
    ]);
    if (c > 1) {
      const rest = cl(g.p[2] - H);
      s1.hintRetry = `In Zeile III steht ${hz(g.p[2])} − ${hz(c)} · t = ${hz(H)}: Ziehe ${hz(H)} ab, das ergibt ${hz(rest)}, und teile dann durch ${hz(c)}.`;
    }
      const P = lineAt(g, t0);
    const s2 = step(`Wo befindet sich der Haken zu diesem Zeitpunkt (in m)?`, [ptInput(P, { name: "P", wrongs: atWrongs(g.p, g.u, t0), unit: "m" })], `Setze t = ${hz(t0)} s ein: Was ergibt ${hz(t0)} · ${hz(g.u[0])} in der ersten Zeile?`, ptTxt("P", P, "m"), [
      W("Einsetzen", "t einsetzen, Einheiten mitführen.", `\\vec{x}\\left(${tn(t0)}\\,\\text{s}\\right)=${texVec(g.p, { unit: "m" })}+${tn(t0)}\\,\\text{s}\\cdot ${texVec(g.u)}\\,\\frac{\\text{m}}{\\text{s}}`),
      W("Ergebnis", "Zeilenweise rechnen.", `=${texCol([0, 1, 2].map((i) => `${tn(g.p[i])}+${tp(t0)}\\cdot ${tp(g.u[i])}`))}\\,\\text{m}=${texVec(P, { unit: "m" })}`),
    ]);
    s2.hintRetry = pointRetryText(g, t0, P);
    return { intro: [], steps: [s1, s2], context: "punkte3-kran" };
  }
  // Gleichung (meist ohne Stützvektor): t aus einer Koordinate
  const zeroP = rng() < 0.55;
  const u = randDir(rng, 4, { maxZeros: 1 });
  const g: Gl = { p: zeroP ? [0, 0, 0] : randV(rng, -4, 6), u };
  const ks = [0, 1, 2].filter((i) => u[i] !== 0 && Math.abs(u[i]) >= 2 || (u[i] !== 0 && !zeroP));
  if (!ks.length) return null;
  const k = pick(rng, ks);
  const t0 = pick(rng, [-4, -3, -2, -1, 2, 3, 4, 5]);
  const c = cl(g.p[k] + t0 * u[k]);
  const X = `x_{${k + 1}}`;
  const wr: ReturnType<typeof pm>[] = [];
  const add = (v: number, m: string, why: string, code: string) => { if (Math.abs(v - t0) > 1e-9 && !wr.some((w) => w.value === v)) wr.push(pm(v, m, why, "Stelle die Zeile mit der gegebenen Koordinate nach t um.", 0, undefined, code)); };
  add(c, "t ist nicht die Koordinate selbst: Die Zeile heißt Stützkoordinate plus t mal Richtungskomponente.", "Der Wert gehört zur Koordinate, nicht zum Parameter.", "punkte.koordinate");
  if (g.p[k] !== 0) add(cl(c / u[k]), "Der Stützvektor gehört zur Gleichung: Subtrahiere zuerst seine Komponente.", "Die Stützkoordinate ist nicht null.", "punkte.stuetz");
  add(cl(c - g.p[k]), "Dividiere noch durch die Richtungskomponente.", "Der Faktor vor t steht noch dabei.", "punkte.nicht-geteilt");
  add(-t0, "Prüfe das Vorzeichen beim Umstellen.", "Beim Umstellen wird der Stützwert auf die andere Seite gebracht; dabei wechselt sein Vorzeichen.", "punkte.vorzeichen");
  const rowL = g.p[k] === 0 ? `${tp(u[k])}\\cdot t` : `${rowEqTex(g.p[k], u[k])}`;
  const f = mx().t(`${rowL}=${tn(c)}\\ \\Rightarrow\\ t=`).num(t0, wr, { width: 3 }).done();
  const eqG = g.p[k] === 0 && isZeroV(g.p) ? mt(`g\\colon\\ \\vec{x}=t\\cdot ${texVec(g.u)}`) : lineGiven("g", g.p, g.u);
  const s1 = step(`Für welchen Wert von t hat der Punkt von g die Koordinate ${X.replace("x_{1}", "x₁").replace("x_{2}", "x₂").replace("x_{3}", "x₃")} = ${fm(c)}?`, [eqG, f], `Schau nur auf Zeile ${k + 1} mit ${hz(c)}: ${g.p[k] === 0 ? "Durch welchen Faktor vor t teilst du?" : `Welche Zahl ziehst du zuerst von ${hz(c)} ab?`}`, `t = ${fm(t0)}`, [
    W("Zeile aufstellen", `Nur Zeile ${ROW[k].replace("\\text{", "").replace("}", "")} enthält die gesuchte Koordinate.`, `${X}=${rowL}=${tn(c)}`),
    W("Nach t auflösen", "Zuerst den Stützwert abziehen, dann durch die Richtungskomponente teilen.", g.p[k] === 0 ? `t=\\frac{${tn(c)}}{${tp(u[k])}}=${tn(t0)}` : `${tSolve(c, g.p[k], u[k], t0)}`),
  ]);
  if (Math.abs(u[k]) !== 1) {
    const rest = cl(c - g.p[k]);
    s1.hintRetry = g.p[k] === 0
      ? `In Zeile ${R3[k]} steht t · ${hzP(u[k])} = ${hz(c)}. Teile durch ${hzP(u[k])}.`
      : rest === t0
        ? `In Zeile ${R3[k]} steht ${hz(g.p[k])} + t · ${hzP(u[k])} = ${hz(c)}. Ziehe zuerst ${hzP(g.p[k])} ab.`
        : `In Zeile ${R3[k]} steht ${hz(g.p[k])} + t · ${hzP(u[k])} = ${hz(c)}: Ziehe ${hzP(g.p[k])} ab, das ergibt ${hz(rest)}, und teile dann durch ${hzP(u[k])}.`;
  }
  return { steps: [s1, atStep(g, t0)], context: "punkte3" };
}
reg("gerade-punkte-bestimmen", pbLv1, pbLv2, pbLv3);

// ===========================================================================
// 2. gerade-zwei-punkte

const NAMES2: [string, string][] = [["A", "B"], ["C", "D"], ["K", "L"], ["M", "N"]];
const ABV = (na: string, nb: string, A: V3, B: V3) => `${texAB(na, nb)}=${vecNm(nb)}-${vecNm(na)}=${texVec(B)}-${texVec(A)}=${texCol([0, 1, 2].map((i) => diffTex(B[i], A[i])))}=${texVec(subV(B, A))}`;

function zpStep1(na: string, nb: string, A: V3, B: V3): ReturnType<typeof step> {
  const AB = subV(B, A);
  const s = step(`Berechne den Verbindungsvektor von ${na} nach ${nb}.`, [vecInput(AB, { lead: `${texAB(na, nb)}=`, wrongs: diffWrongs(A, B, na, nb) })], `Rechne Spitze minus Fuß: Welche Koordinaten hat ${nb}${hCol(B)}, welche ${na}${hCol(A)}?`, colTxt(AB), [
    W("Ortsvektoren", "Der Verbindungsvektor ist Spitze minus Fuß.", `${texAB(na, nb)}=${vecNm(nb)}-${vecNm(na)}`),
    W("Zeilenweise", "Die Koordinaten von " + nb + " minus die von " + na + ".", ABV(na, nb, A, B)),
  ]);
  s.hintRetry = diffRetryText(A, B);
  return s;
}
function zpGl(AB: V3, support: V3, supName: string, other: V3): ReturnType<typeof step> {
  const f = glInput("g", support, AB, {
    pWrongs: [{ v: other, message: `Der Stützvektor ist der Ortsvektor von ${supName}, so steht es in der Aufgabe.`, next: `Setze die Koordinaten von ${supName} als Stützvektor ein.` }],
    uRule: { is: "collinear", to: AB },
  });
  const s = step(`Stelle eine Gleichung der Geraden g auf. Der Stützvektor ist der Ortsvektor von ${supName}.`, [f], `Welcher Verbindungsvektor zeigt von ${supName}${hCol(support)} aus in Richtung der Geraden?`, `g: x = ${colTxt(support)} + t · ${colTxt(AB)}`, [
    W("Stützvektor", `Der Ortsvektor von ${supName} liegt auf der Geraden.`, `\\vec{p}=${vecNm(supName)}=${texVec(support)}`),
    W("Richtungsvektor", "Der Verbindungsvektor der beiden Punkte (oder ein Vielfaches) ist Richtungsvektor.", `\\vec{u}=${texVec(AB)}`),
    W("Gleichung", "Stützvektor plus t mal Richtungsvektor.", `g\\colon\\ \\vec{x}=${texVec(support)}+t\\cdot ${texVec(AB)}`),
  ]);
  s.hintRetry = `Beginne mit dem Stützvektor ${hCol(support)}. Dahinter kommt t mal der Verbindungsvektor der beiden Punkte, auch ein Vielfaches davon.`;
  return s;
}
function zpLv1(rng: Rng): Draft | null {
  const [na, nb] = pick(rng, NAMES2);
  const A = randV(rng, -2, 6), B = randV(rng, -2, 6);
  if (isZeroV(subV(B, A))) return null;
  const AB = subV(B, A);
  return { intro: [mt(`${texPt(na, A)},\\quad ${texPt(nb, B)}`)], steps: [zpStep1(na, nb, A, B), zpGl(AB, A, na, B)], context: "zwei1" };
}
function zpLv2(rng: Rng): Draft | null {
  const [na, nb] = pick(rng, NAMES2);
  const A = randV(rng, -5, 3), B = randV(rng, -5, 3);
  if (isZeroV(subV(B, A)) || A.filter((x) => x < 0).length + B.filter((x) => x < 0).length < 2) return null;
  const AB = subV(B, A);
  return { intro: [...ptLines([[na, A], [nb, B]])], steps: [zpStep1(na, nb, A, B), zpGl(AB, B, nb, A)], context: "zwei2" };
}
function zpLv3(rng: Rng): Draft | null {
  const [na, nb] = pick(rng, NAMES2);
  const u0 = randDir(rng, 2, { maxZeros: 1 });
  const k = pick(rng, [2, 3, 4, 5, 6]);
  const AB = mulV(u0, k);
  if (AB.some((x) => Math.abs(x) > 12)) return null;
  const origin = rng() < 0.3;
  const A: V3 = origin ? [0, 0, 0] : randV(rng, -4, 4);
  const B = addV(A, AB);
  if (B.some((x) => Math.abs(x) > 12)) return null;
  const divs = [2, 3, 4, 5, 6].filter((d) => k % d === 0 && d !== k);
  const stepGgt = step(origin ? `Durch welche größte Zahl lassen sich alle Komponenten des Ortsvektors von ${nb} teilen?` : `Durch welche größte Zahl lassen sich alle Komponenten des Vektors ${na}${nb} teilen?`,
    [{ t: "text", parts: ["Größte Zahl: ", N(k, divs.map((d) => pm(d, "Das ist ein gemeinsamer Teiler, aber nicht der größte: Es lässt sich noch weiter kürzen.", "Nach dem Teilen sollen nur noch Zahlen ohne gemeinsamen Teiler übrig bleiben.", "Suche den größten gemeinsamen Teiler der Beträge der Komponenten.", 0, undefined, "zwei.nicht-groesster")), { width: 3 })] }],
    `Suche die größte Zahl, die in ${hz(AB[0])}, ${hz(AB[1])} und ${hz(AB[2])} aufgeht.`, String(k), [
      W("Komponenten", "Die Beträge der Komponenten untersuchen.", `${origin ? vecNm(nb) : texAB(na, nb)}=${texVec(AB)}`),
      W("Größter gemeinsamer Teiler", "Jede Komponente ist ein Vielfaches dieser Zahl.", `${AB.map((x) => `${tn(x)}=${tp(k)}\\cdot ${tp(x / k)}`).join(",\\quad ")}`),
    ]);
  const ggtC = k === 2 ? 3 : 2;
  stepGgt.hintRetry = AB.every((x) => x % ggtC === 0)
    ? `Prüfe zuerst ${hz(ggtC)}: ${hz(ggtC)} teilt alle drei Komponenten. Es gibt aber noch eine größere Zahl, probiere weiter.`
    : `Prüfe zuerst ${hz(ggtC)}: ${hz(ggtC)} teilt nicht alle drei Komponenten. Probiere eine andere Zahl.`;
  const stepKurz = step(origin ? "Teile den Ortsvektor durch diese Zahl: Berechne den gekürzten Richtungsvektor." : "Teile den Verbindungsvektor durch diese Zahl: Berechne den gekürzten Richtungsvektor.", [vecInput(u0, { lead: `\\vec{u}=\\frac{1}{${k}}\\cdot ${texVec(AB)}=`, wrongs: [{ v: AB, message: "Das ist der ungekürzte Vektor: Teile jede Komponente durch die Zahl aus dem letzten Schritt." }, { v: mulV(AB, k), message: "Du hast mit der Zahl multipliziert; hier wird geteilt." }] })], `Teile ${hz(AB[0])} durch ${hz(k)}: Welche Zahl steht in der ersten Komponente des gekürzten Vektors?`, colTxt(u0), [
    W("Teilen", "Jede Komponente durch den größten gemeinsamen Teiler dividieren.", `\\vec{u}=\\frac{1}{${k}}\\cdot ${texVec(AB)}=${texCol(AB.map((x) => `${tp(x)}:${k}`))}=${texVec(u0)}`),
    W("Probe", "Der gekürzte Vektor ist kollinear zum ersten.", `${texVec(AB)}=${k}\\cdot ${texVec(u0)}`),
  ]);
  const glStep = step(`Stelle die Gleichung der Geraden g auf: Stützvektor ist der Ortsvektor von ${origin ? "O" : na}, Richtungsvektor ist der gekürzte Vektor.`, [glInput("g", A, u0, { pWrongs: [{ v: B, message: `Der Stützvektor ist der Ortsvektor von ${origin ? "O" : na}, nicht von ${nb}.` }], uWrongs: [{ v: AB, message: "Verwende den gekürzten Richtungsvektor aus dem letzten Schritt." }] })], `Nimm den Ortsvektor von ${origin ? "O" : na}${hCol(A)} als Stützvektor: Welcher Vektor ist der gekürzte Richtungsvektor?`, `g: x = ${colTxt(A)} + t · ${colTxt(u0)}`, [
    W("Bausteine", "Stützvektor und Richtungsvektor.", `\\vec{p}=${texVec(A)},\\quad\\vec{u}=${texVec(u0)}`),
    W("Gleichung", "Beide in die Parametergleichung einsetzen.", `g\\colon\\ \\vec{x}=${texVec(A)}+t\\cdot ${texVec(u0)}`),
  ]);
  glStep.hintRetry = `Beginne mit dem Stützvektor ${hCol(A)}. Danach kommt t mal der gekürzte Richtungsvektor aus dem letzten Schritt.`;
  if (origin) {
    return { intro: [mt(`${texPt("O", A)},\\quad ${texPt(nb, B)}`)], steps: [stepGgt, stepKurz, glStep], context: "zwei3-ursprung" };
  }
  return { intro: [mt(`${texPt(na, A)},\\quad ${texPt(nb, B)}`)], steps: [zpStep1(na, nb, A, B), stepGgt, stepKurz, glStep], context: "zwei3" };
}
reg("gerade-zwei-punkte", zpLv1, zpLv2, zpLv3);

// ===========================================================================
// 3. gerade-punktprobe

interface PpCase { g: Gl; Q: V3; t: number; onG: boolean; failRow: number }
/** Q = g(t) mit höchstens einer geänderten Koordinate (failRow ≥ 1) */
function ppCase(rng: Rng, o: { onProb: number; ts: number[]; failRows: number[]; zeroRow?: boolean; u0nz?: boolean }): PpCase | null {
  const g = randGl(rng, { pLo: -4, pHi: 5, dMax: 3, minZeros: o.zeroRow ? 1 : undefined });
  if (g.u[0] === 0 && o.u0nz !== false) return null;
  const t = pick(rng, o.ts);
  const Q = lineAt(g, t);
  const onG = rng() < o.onProb;
  let failRow = -1;
  if (!onG) {
    failRow = pick(rng, o.failRows);
    Q[failRow] = cl(Q[failRow] + pick(rng, [-2, -1, 1, 2, 3]));
  }
  return { g, Q, t, onG, failRow };
}
/** Schritte I–IV der Punktprobe */
function ppSteps(c: PpCase, rng: Rng): ReturnType<typeof step>[] {
  const { g, Q, t } = c;
  const lhs = (i: number) => `${tn(g.p[i])}+${tp(t)}\\cdot ${tp(g.u[i])}`;
  const s1 = step("Bestimme t aus der ersten Zeile.", [mx().t(`\\text{I}\\colon\\ ${rowEqTex(g.p[0], g.u[0])}=${tn(Q[0])}\\ \\Rightarrow\\ t=`).num(t, [
    pm(cl(Q[0] - g.p[0]), "Teile noch durch den Faktor vor t.", "Der Wert ist die Differenz, aber t hat noch den Faktor.", "Löse die Gleichung nach t.", 0, undefined, "probe.nicht-geteilt"),
    pm(cl(-t), "Prüfe das Vorzeichen beim Umstellen.", "Beim Umstellen wird der Stützwert auf die andere Seite gebracht; dabei wechselt sein Vorzeichen.", "Bringe zuerst den Stützwert auf die andere Seite.", 0, undefined, "probe.vorzeichen"),
    pm(cl((Q[0] + g.p[0]) / g.u[0]), "Der Stützwert wird subtrahiert, nicht addiert.", "Beim Umstellen ändert sich das Vorzeichen.", "Subtrahiere den Stützwert.", 0, undefined, "probe.stuetz"),
  ], { width: 3 }).done()], `In Zeile I steht ${hz(g.p[0])} + t · ${hz(g.u[0])} = ${hz(Q[0])}: Was ziehst du zuerst ab?`, `t = ${fm(t)}`, [
    W("Zeile I aufstellen", "Die erste Koordinate von g muss gleich der von Q sein.", `${rowEqTex(g.p[0], g.u[0])}=${tn(Q[0])}`),
    W("Nach t auflösen", "Stützwert abziehen, durch den Faktor teilen.", `${tSolve(Q[0], g.p[0], g.u[0], t)}`),
  ]);
  if (Math.abs(g.u[0]) !== 1) {
    const rest = cl(Q[0] - g.p[0]);
    s1.hintRetry = g.p[0] === 0
      ? `In Zeile I steht t · ${hzP(g.u[0])} = ${hz(Q[0])}. Teile durch ${hzP(g.u[0])}.`
      : rest === t
        ? `In Zeile I steht ${hz(g.p[0])} + t · ${hzP(g.u[0])} = ${hz(Q[0])}. Ziehe zuerst ${hzP(g.p[0])} ab.`
        : `In Zeile I steht ${hz(g.p[0])} + t · ${hzP(g.u[0])} = ${hz(Q[0])}: Ziehe ${hzP(g.p[0])} ab, das ergibt ${hz(rest)}, und teile dann durch ${hzP(g.u[0])}.`;
  }
  const rowStep = (i: number) => step(`Berechne die ${i === 1 ? "zweite" : "dritte"} Koordinate von g für diesen Wert von t.`, [mx().t(`${ROW[i]}\\colon\\ ${lhs(i)}=`).num(cl(g.p[i] + t * g.u[i]), [
    pm(cl(t * g.u[i]), "Der Stützwert gehört dazu: Addiere ihn zum Produkt.", "Der Wert der Koordinate ist Stützwert plus t mal Richtungskomponente.", "Addiere auch den Stützwert.", 0, undefined, "probe.stuetz-fehlt"),
    pm(cl(g.p[i] + g.u[i]), "Setze t ein: Multipliziere die Richtungskomponente mit dem gefundenen Wert.", "t wurde nicht eingesetzt.", "Setze den Wert für t ein.", 0, undefined, "probe.t-fehlt"),
  ], { width: 3 }).done()], `Setze t = ${hz(t)} in Zeile ${ROWS(i)} ein: Welches Produkt aus ${hz(t)} und ${hz(g.u[i])} entsteht?`, fm(cl(g.p[i] + t * g.u[i])), [
    W(`Zeile ${ROWS(i)}`, "t einsetzen.", `${ROW[i]}\\colon\\ ${lhs(i)}`),
    W("Ausrechnen", "Erst das Produkt, dann die Summe.", `${ROW[i]}\\colon\\ ${tn(g.p[i])}+${tp(cl(t * g.u[i]))}=${tn(cl(g.p[i] + t * g.u[i]))}`),
  ]);
  const ok = c.onG;
  const o0 = "Q liegt auf g", o1 = "Q liegt nicht auf g";
  const failTxt = c.failRow >= 0 ? `Zeile ${ROWS(c.failRow)} ergibt ${fm(cl(g.p[c.failRow] + t * g.u[c.failRow]))}, aber Q hat dort ${fm(Q[c.failRow])}.` : "";
  const s4 = step("Was folgt für den Punkt Q?", [choiceOf(rng, ok ? o0 : o1, [{ text: ok ? o1 : o0, message: ok ? "Alle drei Zeilen stimmen mit demselben Wert von t überein: Q liegt auf g." : "Alle drei Koordinaten müssen zum selben t passen. " + failTxt, next: "Vergleiche die berechneten Werte mit den Koordinaten von Q.", short: ok ? "Alle drei Zeilen passen." : "Eine Zeile widerspricht." }])], `Vergleiche alle drei berechneten Zeilen mit Q${hCol(Q)}: Stimmen sie für dasselbe t?`, ok ? o0 : o1, [
    W("Vergleich", "Alle drei Zeilen müssen stimmen.", [0, 1, 2].map((i) => `${tn(cl(g.p[i] + t * g.u[i]))}${Math.abs(g.p[i] + t * g.u[i] - Q[i]) < 1e-9 ? "=" : "\\neq "}${tn(Q[i])}`).join(",\\quad ")),
    W("Ergebnis", ok ? "Mit t gilt jede Zeile." : "Eine Zeile widerspricht: Q liegt nicht auf g.", ok ? "Q\\in g" : "Q\\notin g"),
  ]);
  const r1 = rowStep(1), r2 = rowStep(2);
  const rowAns = [1, 2].map((i) => cl(g.p[i] + t * g.u[i]));
  const prodOf = (i: number) => cl(t * g.u[i]);
  const ri = [1, 2].find((i) => Math.abs(g.u[i]) > 1e-9 && Math.abs(prodOf(i)) > 1e-9 && !rowAns.some((y) => Math.abs(y - prodOf(i)) < 1e-9));
  const joined = joinSteps("Berechne die zweite und die dritte Koordinate von g für diesen Wert von t.", `Setze t = ${hz(t)} in die Zeilen II und III ein: Welches Produkt gehört jeweils zu t?`, `${r1.explanation} und ${r2.explanation}`, r1, r2);
  joined.hintRetry = ri === undefined
    ? `Setze t = ${hz(t)} ein und schreibe beide Zeilen untereinander. Multipliziere dann zeilenweise aus.`
    : `Setze t = ${hz(t)} ein: In Zeile ${R3[ri]} rechnest du ${hz(t)} · ${hzP(g.u[ri])} = ${hz(prodOf(ri))}. Zähle dann den Stützwert ${hz(g.p[ri])} dazu.`;
  return [s1, joined, s4];
}
const ROWS = (i: number) => ["I", "II", "III"][i];
const ppIntro = (c: PpCase): Content[] => [lineGiven("g", c.g.p, c.g.u), mt(texPt("Q", c.Q))];

function ppLv1(rng: Rng): Draft | null {
  const c = ppCase(rng, { onProb: 0.55, ts: [-3, -2, -1, 1, 2, 3, 4], failRows: [1, 2] });
  if (!c) return null;
  return { intro: ppIntro(c), steps: ppSteps(c, rng), context: "probe1" };
}
function ppLv2(rng: Rng): Draft | null {
  const c = ppCase(rng, { onProb: 0.5, ts: [-3, -2, -1, 1, 2, 3, 0.5, -0.5, 1.5], failRows: [1, 2] });
  if (!c) return null;
  if (!c.Q.every((x) => Math.abs(x * 2 - Math.round(x * 2)) < 1e-9)) return null;
  return { intro: ppIntro(c), steps: ppSteps(c, rng), context: "probe2" };
}
function ppLv3(rng: Rng): Draft | null {
  if (coin(rng)) {
    // eine Zeile ohne t
    const g = randGl(rng, { pLo: -3, pHi: 5, dMax: 3, minZeros: 1, maxZeros: 1 });
    const z = g.u.findIndex((x) => x === 0);
    const nz = [0, 1, 2].filter((i) => i !== z);
    const t = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
    const Q = lineAt(g, t);
    const onG = rng() < 0.65;
    if (!onG) Q[z] = cl(Q[z] + pick(rng, [-2, -1, 1, 2]));
    const k1 = nz[0];
    const opts = ROWS_LIST.map((r, i) => ({ text: `Zeile ${r}`, message: i === z ? "In dieser Zeile steht kein t: Die Richtungskomponente ist 0, die Zeile legt t nicht fest." : "In dieser Zeile steht t mit einem Faktor ungleich null: Sie liefert einen Wert für t.", next: "Prüfe, in welchen Zeilen der Richtungsvektor nicht 0 ist." }));
    const s1 = step("Aus welchen Zeilen lässt sich t bestimmen? Wähle alle.", [lineGiven("g", g.p, g.u), mt(texPt("Q", Q)), multiFixed(opts, nz)], `Schau auf den Richtungsvektor ${hCol(g.u)}: In welchen Zeilen ist die Komponente nicht 0?`, nz.map((i) => `Zeile ${ROWS(i)}`).join(", "), [
      W("Richtungsvektor ansehen", "Eine Zeile ohne t (Faktor 0) bestimmt t nicht.", `\\vec{u}=${texVec(g.u)}`),
      W("Ergebnis", `Nur die Zeilen mit Faktor ungleich null bestimmen t.`, nz.map((i) => `\\text{${ROWS(i)}}`).join(",\\ ")),
    ]);
    const s2 = step(`Bestimme t aus Zeile ${ROWS(k1)}.`, [mx().t(`${ROW[k1]}\\colon\\ ${rowEqTex(g.p[k1], g.u[k1])}=${tn(Q[k1])}\\ \\Rightarrow\\ t=`).num(t, [pm(cl(Q[k1] - g.p[k1]), "Teile noch durch den Faktor vor t.", "Der Faktor steht noch bei t.", "Löse nach t.", 0, undefined, "probe.nicht-geteilt"), pm(-t, "Prüfe das Vorzeichen.", "Beim Umstellen wird der Stützwert auf die andere Seite gebracht; dabei wechselt sein Vorzeichen.", "Stützwert zuerst abziehen.", 0, undefined, "probe.vorzeichen")], { width: 3 }).done()], `In Zeile ${ROWS(k1)} steht ${hz(g.p[k1])} + t · ${hz(g.u[k1])} = ${hz(Q[k1])}: Was ziehst du zuerst ab?`, `t = ${fm(t)}`, [
      W("Zeile aufstellen", "Koordinate von g gleich Koordinate von Q.", `${rowEqTex(g.p[k1], g.u[k1])}=${tn(Q[k1])}`),
      W("Nach t auflösen", "Stützwert abziehen, dann teilen.", `${tSolve(Q[k1], g.p[k1], g.u[k1], t)}`),
    ]);
    if (Math.abs(g.u[k1]) !== 1) {
      const rest = cl(Q[k1] - g.p[k1]);
      s2.hintRetry = g.p[k1] === 0
        ? `In Zeile ${R3[k1]} steht t · ${hzP(g.u[k1])} = ${hz(Q[k1])}. Teile durch ${hzP(g.u[k1])}.`
        : rest === t
          ? `In Zeile ${R3[k1]} steht ${hz(g.p[k1])} + t · ${hzP(g.u[k1])} = ${hz(Q[k1])}. Ziehe zuerst ${hzP(g.p[k1])} ab.`
          : `In Zeile ${R3[k1]} steht ${hz(g.p[k1])} + t · ${hzP(g.u[k1])} = ${hz(Q[k1])}: Ziehe ${hzP(g.p[k1])} ab, das ergibt ${hz(rest)}, und teile dann durch ${hzP(g.u[k1])}.`;
    }
    const s3 = step(`Berechne die Koordinate von g in Zeile ${ROWS(z)} für diesen Wert von t.`, [mx().t(`${ROW[z]}\\colon\\ ${tn(g.p[z])}+${tp(t)}\\cdot ${tp(g.u[z])}=`).num(g.p[z], [pm(cl(g.p[z] + t), "Der Faktor vor t ist hier 0: Es wird mit 0 multipliziert, nicht mit 1.", "Richtungskomponente 0 heißt: t spielt keine Rolle.", "Rechne 0 mal t aus.", 0, undefined, "probe.null-zeile")], { width: 3 }).done()], `In Zeile ${ROWS(z)} steht der Faktor 0 bei t: Welche Koordinate bleibt für jedes t?`, fm(g.p[z]), [
      W("Zeile einsetzen", "t einsetzen.", `${ROW[z]}\\colon\\ ${tn(g.p[z])}+${tp(t)}\\cdot 0`),
      W("Ergebnis", "Mal 0 ergibt 0: Die Koordinate ist für jedes t gleich.", `${ROW[z]}\\colon\\ ${tn(g.p[z])}+0=${tn(g.p[z])}`),
    ]);
    const ok = onG;
    const failTxt = !ok ? `Die Koordinate von g in dieser Zeile ist immer ${fm(g.p[z])}, Q hat dort ${fm(Q[z])}.` : "";
    const s4 = step("Was folgt für den Punkt Q?", [choiceOf(rng, ok ? "Q liegt auf g" : "Q liegt nicht auf g", [{ text: ok ? "Q liegt nicht auf g" : "Q liegt auf g", message: ok ? "Alle drei Zeilen passen zu demselben t: Q liegt auf g." : "Die Zeile ohne t lässt sich mit keinem t erfüllen. " + failTxt, next: "Vergleiche die Zeile ohne t mit der Koordinate von Q.", short: ok ? "Alle Zeilen passen." : "Die Zeile ohne t widerspricht." }])], `Vergleiche die Zeile ohne t mit ${hz(Q[z])}: Bleibt die Koordinate für jedes t gleich?`, ok ? "Q liegt auf g" : "Q liegt nicht auf g", [
      W("Zeile ohne t", "Der Wert ändert sich mit t nicht.", `${tn(g.p[z])}${ok ? "=" : "\\neq "}${tn(Q[z])}`),
      W("Ergebnis", ok ? "Alle Zeilen passen zu demselben t." : "Ein Widerspruch genügt: Q liegt nicht auf g.", ok ? "Q\\in g" : "Q\\notin g"),
    ]);
    return { intro: [], steps: [s1, s2, s3, s4], context: "probe3-null" };
  }
  // drei Punkte auf einer Geraden?
  const A = randV(rng, -3, 4), AB = randV(rng, -3, 3);
  if (isZeroV(AB)) return null;
  const col = rng() < 0.6;
  const r = pick(rng, [2, 3, -1, -2]);
  const AC = col ? mulV(AB, r) : randV(rng, -3, 3);
  if (isZeroV(AC) || (!col && isCollinear(AB, AC))) return null;
  const B = addV(A, AB), C = addV(A, AC);
  if ([...B, ...C].some((x) => Math.abs(x) > 12)) return null;
  const i0 = [0, 1, 2].find((i) => AB[i] !== 0 && AC[i] !== 0) ?? 0;
  const s1 = step("Berechne den Vektor AB.", [vecInput(AB, { lead: `${texAB("A", "B")}=`, wrongs: [{ v: subV(A, B), message: "Das ist BA; AB ist Spitze minus Fuß: B − A." }] })], `Rechne B${hCol(B)} minus A${hCol(A)}: Welche Koordinaten hat der Verbindungsvektor?`, colTxt(AB), [W("Subtrahieren", "B minus A.", ABV("A", "B", A, B)), W("Ergebnis", "Verbindungsvektor.", `${texAB("A", "B")}=${texVec(AB)}`)]);
  const s2 = step("Berechne den Vektor AC.", [vecInput(AC, { lead: `${texAB("A", "C")}=`, wrongs: [{ v: subV(A, C), message: "Das ist CA; AC ist Spitze minus Fuß: C − A." }] })], `Rechne C${hCol(C)} minus A${hCol(A)}: Welche Koordinaten hat der Verbindungsvektor?`, colTxt(AC), [W("Subtrahieren", "C minus A.", ABV("A", "C", A, C)), W("Ergebnis", "Verbindungsvektor.", `${texAB("A", "C")}=${texVec(AC)}`)]);
  const o = ["Ja, sie liegen auf einer Geraden", "Nein, sie liegen nicht auf einer Geraden"];
  const s3 = step("Liegen A, B und C auf einer Geraden?", [{ t: "choice", options: o, answer: [col ? 0 : 1], mistakes: [{ option: col ? 1 : 0, message: col ? "AC ist ein Vielfaches von AB: Dann liegen die Punkte auf einer Geraden." : "AC ist kein Vielfaches von AB: Die Komponenten haben nicht dasselbe Verhältnis.", next: "Prüfe, ob ein gemeinsamer Faktor jede Komponente von AB in AC überführt.", row: 0, short: col ? "AC ist Vielfaches von AB." : "Kein gemeinsamer Faktor." }] }], `Rechne ${hz(B[i0])} minus ${hz(A[i0])} und ${hz(C[i0])} minus ${hz(A[i0])}: Passen die Faktoren in allen Zeilen?`, o[col ? 0 : 1], [
    W("Faktor suchen", "Aus einer Zeile ein Verhältnis bilden, in den anderen prüfen.", col ? `${texVec(AC)}=r\\cdot ${texVec(AB)}` : `${texVec(AC)}\\neq r\\cdot ${texVec(AB)}`),
    W("Fazit", col ? "Ein gemeinsamer Faktor: kollinear." : "Kein gemeinsamer Faktor: nicht kollinear.", col ? "A,\\ B,\\ C\\ \\text{liegen auf einer Geraden}" : "A,\\ B,\\ C\\ \\text{liegen nicht auf einer Geraden}"),
  ]);
  const s4 = step("Bestimme den Faktor r mit AC = r · AB.", [{ t: "text", parts: ["r = ", N(r, [pm(cl(1 / r), "Das ist der Faktor in der Gegenrichtung: AB = r · AC.", "Der Faktor gehört zu AC = r · AB.", "Vergleiche die Komponenten von AC mit denen von AB.", 0, undefined, "probe.kehrwert")].filter((m) => Math.abs(m.value - r) > 1e-9), { width: 3 })] }], `Teile ${hz(C[i0] - A[i0])} durch ${hz(B[i0] - A[i0])}: Passt das Ergebnis in allen Zeilen?`, `r = ${fm(r)}`, [
    W("Verhältnis", "Eine Zeile mit Komponente ungleich 0 wählen.", ratioTex("r", AC[AB.findIndex((x) => x !== 0)], AB.find((x) => x !== 0) as number, r)),
    W("Probe", "Alle Zeilen passen zum selben r.", `${texVec(AC)}=${tp(r)}\\cdot ${texVec(AB)}`),
  ]);
  s4.showIf = { step: 1, equals: [0] };
  s4.hintRetry = `In Zeile ${R3[i0]} steht ${hz(AC[i0])} = r · ${hzP(AB[i0])}. Löse diese Zeile nach r.`;
  const s12 = joinSteps("Berechne die Vektoren AB und AC.", `Von A${hCol(A)} zu B${hCol(B)} und zu C${hCol(C)}: Welche beiden Vektoren verbinden sie?`, `${colTxt(AB)} und ${colTxt(AC)}`, s1, s2);
  return { intro: [mt(`\\begin{aligned}&${texPt("A", A)}\\\\&${texPt("B", B)}\\\\&${texPt("C", C)}\\end{aligned}`)], steps: [s12, s3, s4], context: "probe3-kollinear" };
}
const ROWS_LIST = ["I", "II", "III"];
reg("gerade-punktprobe", ppLv1, ppLv2, ppLv3);
