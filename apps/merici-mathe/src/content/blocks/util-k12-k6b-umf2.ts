// Jahrgang 12/13 · Kapitel 6.2 (Datei k12-k6b): ebene-umf-gerade-orthogonal, ebene-umf-gerade-punkt, ebene-umf-sachkontext.
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.2.

import type { BlockDef, Content, Coord3Content, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import { cleanTidy } from "./util-k12-k5s";
import { axesFor, inPlaneBasis, squareAt, taskFigs, type P3 } from "./util-k12-k6-skizze";
import {
  W, regIn, plInput, lineGiven, texVec, texPl, texPt, texAB, texCol, texDotBr, mt, mx, text, vecInput, ptInput, kgInput, tn, tp, cl, pick, coin, randInt, randV, step, makePair, classifyPair, space,
  addV, subV, mulV, dotV, crossV, isZeroV, gcdV, factorOf, onLine, plFromNormal, paramOf, retry, txtPl, primitiveVec, type V3, type Wrong, type Pl, onPl, shuffle,
} from "./util-k12-k6";
import { nf, ynFixed, vT, pT, diffWrongs, crossWrongs, crossLine, dLine, mixChoice, texDotU, texLhsV, E_AX, AX, lgsLines, fr, frTexP, crossRetry, dotRetry } from "./util-k12-k6b";

export const umf2Blocks: BlockDef[] = [];
const reg = regIn(umf2Blocks);
const kgSame = (E: Pl) => ({ is: "sameAs" as const, n: [...E.n], d: E.d });
const fmN = (x: number): string => String(x).replace("-", "−").replace(".", ",");

// ===========================================================================
// 5. ebene-umf-gerade-orthogonal

const lineThrough0 = (u: V3) => mt(`g\\colon\\ \\vec{x}=t\\cdot ${texVec(u)}`);
function goGen(rng: Rng, level: 1 | 2 | 3): Draft | null {
  if (level === 3) {
    const A = randV(rng, -3, 5), B = randV(rng, -3, 5);
    const AB = subV(B, A);
    if (isZeroV(AB) || AB.some((_x, i) => (A[i] + B[i]) % 2 !== 0)) return null;
    const M = A.map((x, i) => (x + B[i]) / 2) as V3;
    const E: Pl = { n: AB, d: dotV(AB, M) };
    if (Math.abs(E.d) > 40 || AB.some((x) => Math.abs(x) > 8) || E.d === 0) return null;
    const given = [text("Die Ebene E halbiert die Strecke AB und steht senkrecht auf ihr (Mittelebene)."), mt(`${texPt("A", A)},\\quad ${texPt("B", B)}`)];
    const s1 = { ...step("Berechne den Vektor von A nach B.", [...given, vecInput(AB, { lead: "\\overrightarrow{AB}=", wrongs: diffWrongs(A, B, "A", "B") })], `Von $${texPt("A", A)}$ nach $${texPt("B", B)}$: Welche Koordinate von $B$ gehört in die erste Zeile?`, vT(AB), [
      W("Verbindungsvektor", "Spitze minus Fuß, zeilenweise (negative Zahlen in Klammern).", `${texAB("A", "B")}=${texVec(B)}-${texVec(A)}=${texCol([0, 1, 2].map((i) => `${tn(B[i])}-${tp(A[i])}`))}=${texVec(AB)}`),
    ]), hintRetry: `Erste Zeile von $\\overrightarrow{AB}$: $${tp(B[0])}-${tp(A[0])}$. Rechne die anderen Zeilen genauso.` };
    const mw: Wrong[] = [{ v: addV(A, B), message: "Du hast die Koordinaten nur addiert: Der Mittelpunkt ist die Hälfte davon." }, { v: AB.map((x) => x / 2), message: "Das ist die Hälfte des Verbindungsvektors, nicht der Mittelpunkt: Rechne mit den Koordinaten der Punkte." }];
    const s2 = { ...step("Berechne den Mittelpunkt M der Strecke AB.", [...given, ptInput(M, { name: "M", wrongs: mw })], `Der Mittelpunkt liegt zwischen $${texPt("A", A)}$ und $${texPt("B", B)}$. Welche Zahl rechnest du für $x_1$ aus?`, pT("M", M), [
      W("Mittelpunkt", "Koordinatenweise der Mittelwert.", `\\begin{aligned}x_1&=\\frac{${tn(A[0])}+${tp(B[0])}}{2}=${tn(M[0])}\\\\x_2&=\\frac{${tn(A[1])}+${tp(B[1])}}{2}=${tn(M[1])}\\\\x_3&=\\frac{${tn(A[2])}+${tp(B[2])}}{2}=${tn(M[2])}\\end{aligned}`),
      W("Ergebnis", "Der Mittelpunkt.", texPt("M", M)),
    ]), hintRetry: `Für $x_1$: $\\frac{${tn(A[0])}+${tp(B[0])}}{2}$. Rechne $x_2$ und $x_3$ genauso.` };
    const s3 = { ...step("Gib die Koordinatengleichung von E an.", [...given, kgInput(E, kgSame(E))], `Welcher Vektor aus $${texPt("A", A)}$ und $${texPt("B", B)}$ steht auf der Mittelebene senkrecht?`, txtPl(E), [
      W("Normalenvektor", "E steht senkrecht auf AB: AB ist ein Normalenvektor.", `\\vec{n}=${texAB("A", "B")}=${texVec(AB)}`),
      dLine(AB, M, "\\overrightarrow{OM}"),
      W("Koordinatengleichung", "Zahlen von n vor x₁, x₂, x₃, rechts d.", texPl(E)),
    ]), hintRetry: dotRetry(M, "\\overrightarrow{OM}") };
    return { intro: [], steps: [s1, s2, s3], context: "go3" };
  }
  const u = level === 1 ? randV(rng, -4, 4, { maxZeros: 1 }) : randV(rng, -4, 4, { maxZeros: 1 });
  if (isZeroV(u) || gcdV(u) !== 1) return null;
  const P = randV(rng, -3, 5);
  const p = level === 1 ? ([0, 0, 0] as V3) : randV(rng, -3, 5);
  const E: Pl = { n: u, d: dotV(u, P) };
  if (E.d === 0 || Math.abs(E.d) > 30) return null;
  if (level === 2 && (isZeroV(subV(P, p)) || dotV(u, p) === E.d)) return null;
  const g = level === 1 ? lineThrough0(u) : lineGiven("g", p, u);
  const given = [g, text(`Die Ebene E steht senkrecht auf g und enthält den Punkt ${pT("P", P)}.`)];
  const nW: Wrong[] = [{ v: P, message: "Das ist der Ortsvektor des Punktes P. Die Ebene steht senkrecht auf g: Der Normalenvektor kommt aus der Geraden." }];
  if (level === 2) nW.push({ v: p, message: "Das ist der Stützvektor von g. Gesucht ist der Normalenvektor der Ebene." });
  const s1 = step("Gib einen Normalenvektor von E an.", [...given, vecInput(u, { lead: "\\vec{n}=", rule: { is: "collinear", to: [...u] }, wrongs: nW })], "$E$ steht senkrecht auf $g$. Wie liegen der Normalenvektor von $E$ und der Richtungsvektor von $g$ dann zueinander?", `Normalenvektor ${vT(u)}`, [
    W("Normalenvektor", "Steht E senkrecht auf g, so ist der Richtungsvektor von g ein Normalenvektor von E.", `\\vec{n}=\\vec{u}=${texVec(u)}`),
  ]);
  s1.hintRetry = "Lies die Richtung von $g$ aus der Geradengleichung ab. Ein Normalenvektor von $E$ zeigt genau in diese Richtung.";
  const kgWr = level === 2 ? "Die Ebene geht durch P, nicht durch den Stützpunkt von g: Rechne d mit dem Ortsvektor von P." : undefined;
  void kgWr;
  const s2 = { ...step("Gib die Koordinatengleichung von E an.", [...given, kgInput(E, kgSame(E))], "$P$ liegt in $E$. Was muss die Punktprobe mit den 3 Koordinaten von $P$ ergeben, und wie hängt das mit $d$ zusammen?", txtPl(E), [
    dLine(u, P, "\\overrightarrow{OP}"),
    W("Koordinatengleichung", "Zahlen von n vor x₁, x₂, x₃, rechts d.", texPl(E)),
  ]), hintRetry: dotRetry(P, "\\overrightarrow{OP}") };
  const steps = [s1, s2];
  if (level === 2) {
    const par = paramOf(E, rng);
    const free = [0, 1, 2].find((j) => u[j] === 0) ?? [0, 1, 2].find((j) => u[j] !== 0)!;
    const coef = [...u]; coef[free] = 0;
    const rest = [0, 1, 2].filter((j) => j !== free);
    steps.push({ ...step("Gib eine Parametergleichung von E an.", [...given, plInput("E", par.p, par.u, par.w, { plane: { of: { p: par.p, u: par.u, w: par.w } } })], "$P$ liegt in $E$. Welchen Punkt von $E$ wählst du als Stützvektor, welche 2 Richtungen stehen auf $\\vec{n}$ senkrecht?",`z. B. E: x = ${vT(par.p)} + r·${vT(par.u)} + s·${vT(par.w)}`, [
      W("Stützpunkt", "P liegt in E; er kann Stützpunkt sein, oder ein anderer Punkt der Ebene.", `${texPt("P", P)}\\in E`),
      W("Richtungsvektoren", "Beide stehen auf n senkrecht und sind nicht kollinear.", `\\begin{aligned}\\vec{n}\\cdot\\vec{u}&=${texDotBr(u, par.u)}=0\\\\\\vec{n}\\cdot\\vec{w}&=${texDotBr(u, par.w)}=0\\end{aligned}`),
      W("Parametergleichung", "Stützvektor und beide Richtungsvektoren.", `E\\colon\\ \\vec{x}=${texVec(par.p)}+r\\cdot ${texVec(par.u)}+s\\cdot ${texVec(par.w)}`),
    ]), hintRetry: `Für $u_${free + 1}=0$ bleibt $${texLhsV(coef, ["u_1", "u_2", "u_3"])}=0$. Wähle $u_${rest[0] + 1}$ und $u_${rest[1] + 1}$ passend.` });
  }
  return { intro: [], steps, context: `go${level}` };
}
reg("ebene-umf-gerade-orthogonal", (r) => goGen(r, 1), (r) => goGen(r, 2), (r) => goGen(r, 3));

// ===========================================================================
// 6. ebene-umf-gerade-punkt

/** je Option drei Formulierungen (Klasse 0 kurz, 1 mittel, 2 lang) mit ähnlicher Länge über alle Optionen; pro Frage wird EINE Klasse gewürfelt, damit die Länge nichts verrät */
const V_SCH = ["schneiden sich", "haben genau einen Schnittpunkt", "schneiden sich in genau einem gemeinsamen Punkt"];
const V_PAR = ["sind parallel", "verlaufen parallel zueinander", "sind parallel und haben keinen gemeinsamen Punkt"];
const V_WIND = ["sind windschief", "verlaufen windschief zueinander", "sind windschief und haben keinen gemeinsamen Punkt"];
const V_KEINE = ["gar keine Ebene", "gar keine solche Ebene", "es gibt gar keine solche Ebene"];
const V_EINE = ["genau eine Ebene", "genau eine solche Ebene", "es gibt genau eine solche Ebene"];
const V_UNEND = ["viele Ebenen", "unendlich viele Ebenen", "es gibt unendlich viele Ebenen"];
const V_PARE = ["echt parallel", "parallel, nicht identisch", "parallel, aber verschieden"];
const V_IDENT = ["dieselbe Gerade", "identisch (dieselbe Gerade)", "identisch, jeder Punkt gemeinsam"];
const V_SCH4 = ["schneiden sich", "haben einen Schnittpunkt", "schneiden sich in einem Punkt"];
const V_WIND4 = ["sind windschief", "windschief (kein Schnittpunkt)", "windschief, ohne gemeinsamen Punkt"];

const lagePair = (g: { p: V3; u: V3 }, h: { q: V3; v: V3 }) => [lineGiven("g", g.p, g.u, { par: "r" }), lineGiven("h", h.q, h.v, { par: "s" })];
function gpOne(g: { p: V3; u: V3 }, P: V3, level: number): Draft | null {
  const v = subV(P, g.p);
  const n = crossV(g.u, v);
  if (isZeroV(n) || n.some((x) => Math.abs(x) > 14)) return null;
  const E: Pl = { n, d: dotV(n, P) };
  const given = [lineGiven("g", g.p, g.u), text(`Die Ebene E enthält die Gerade g und den Punkt ${pT("P", P)}. P liegt nicht auf g.`)];
  const s1 = { ...step("Berechne den Verbindungsvektor vom Stützpunkt von g zum Punkt P.", [...given, vecInput(v, { lead: "\\vec{v}=", wrongs: diffWrongs(g.p, P, "dem Stützpunkt", "P") })], "Der Verbindungsvektor hat 3 Koordinaten. Ziehe von jeder Koordinate von $P$ die passende Koordinate des Stützpunkts ab.", vT(v), [
    W("Verbindungsvektor", "P minus Stützpunkt, zeilenweise.", `\\vec{v}=${texVec(P)}-${texVec(g.p)}=${texCol([0, 1, 2].map((i) => `${tn(P[i])}-${tp(g.p[i])}`))}=${texVec(v)}`),
  ]), hintRetry: `Erste Zeile von $\\vec{v}$: $${tp(P[0])}-${tp(g.p[0])}$. Rechne die anderen Zeilen genauso.` };
  const s2 = { ...step("Berechne einen Normalenvektor von E.", [...given, vecInput(n, { lead: "\\vec{n}=", rule: { is: "collinear", to: [...n] }, wrongs: crossWrongs(n) })], "Das Vektorprodukt hat 3 Koordinaten. Welche 2 Vektoren multiplizierst du dafür?", `n = ${vT(n)}`, [crossLine(g.u, v, n, "\\vec{u}", "\\vec{v}")]), hintRetry: `Erste Komponente von $\\vec{n}$: $u_2\\cdot v_3-u_3\\cdot v_1$ mit $u$ als Richtung von $g$ und $v$ als Verbindungsvektor. Rechne die anderen beiden Komponenten genauso.` };
  const s3 = { ...step("Gib die Koordinatengleichung von E an.", [...given, kgInput(E, kgSame(E))], "$\\vec{n}$ hat drei Zahlen. Mit welchem Punkt von $g$ oder $E$ rechnest du $d$ aus?", txtPl(E), [dLine(n, P, "\\overrightarrow{OP}"), W("Koordinatengleichung", "Zahlen von n vor x₁, x₂, x₃, rechts d.", texPl(E))]), hintRetry: dotRetry(P, "\\overrightarrow{OP}") };
  return { intro: [], steps: [s1, s2, s3], context: `gp${level}` };
}
function gpGen(rng: Rng, level: 1 | 2 | 3): Draft | null {
  if (level === 1) {
    const p = randV(rng, -3, 4), u = randV(rng, -3, 3, { maxZeros: 1 });
    if (isZeroV(u) || gcdV(u) !== 1) return null;
    const P = randV(rng, -3, 5);
    return gpOne({ p, u }, P, 1);
  }
  if (level === 2) {
    const kind = rng() < 0.25 ? "windschief" : "schneidend";
    const pr = makePair(rng, kind, { range: 4 });
    const lp = lagePair(pr.g, { q: pr.h.q, v: pr.h.v });
    const ci = randInt(rng, 0, 2);
    const LAGE3 = [V_SCH[ci], V_PAR[ci], V_WIND[ci]];
    const ch = mixChoice(rng, { text: kind === "schneidend" ? LAGE3[0] : LAGE3[2] }, [LAGE3[0], LAGE3[1], LAGE3[2]].filter((_, i) => (kind === "schneidend" ? i !== 0 : i !== 2)).map((t) => ({
      text: t,
      message: t === LAGE3[1] ? "Die Richtungsvektoren sind nicht kollinear: Die Geraden sind nicht parallel." : kind === "schneidend" ? "Setze g und h gleich: Das Gleichungssystem hat eine Lösung, die Geraden haben einen gemeinsamen Punkt." : "Das Gleichungssystem hat keine Lösung: Die Geraden schneiden sich nicht, und parallel sind sie auch nicht.",
    })));
    const ai = (ch as { answer: number[] }).answer[0];
    const sc = classifyPair(pr.g, pr.h);
    const s1 = step("Wie liegen g und h zueinander?", [...lp, ch], "2 Geraden im Raum: Sind ihre Richtungsvektoren Vielfache voneinander?", kind === "schneidend" ? "schneiden sich" : "windschief", [
      W("Richtungsvektoren", "Kein Vielfaches voneinander: Die Geraden sind nicht parallel.", `\\vec{u}=${texVec(pr.g.u)},\\quad\\vec{v}=${texVec(pr.h.v)}`),
      ...lgsLines(pr.g, pr.h, kind === "schneidend"),
      ...(kind === "schneidend" ? [W("Schnittpunkt", "r in g einsetzen.", `${texPt("S", pr.S!)}`)] : []),
    ]);
    if (kind === "windschief") {
      void sc;
      const c3 = randInt(rng, 0, 2);
      const o3 = [V_KEINE[c3], V_EINE[c3], V_UNEND[c3]];
      const c2 = mixChoice(rng, { text: o3[0] }, [
        { text: o3[1], message: "Zwei windschiefe Geraden liegen nie in einer gemeinsamen Ebene: Sie haben keinen gemeinsamen Punkt und sind nicht parallel." },
        { text: o3[2], message: "Zwei windschiefe Geraden liegen nie in einer gemeinsamen Ebene: Sie haben keinen gemeinsamen Punkt und sind nicht parallel." },
      ]);
      const s2 = step("Wie viele Ebenen enthalten g und h?", [...lp, c2],
        "Nutze die Lage aus Schritt 1: Haben die beiden Geraden einen gemeinsamen Punkt und sind sie parallel? Was folgt daraus für eine gemeinsame Ebene?", o3[0], [
          W("Folgerung", "Windschiefe Geraden liegen nicht in einer gemeinsamen Ebene: Es gibt keine Ebene, die beide enthält."),
        ]);
      s2.showIf = { step: 0, equals: [ai] };
      return { intro: [], steps: [s1, s2], context: "gp2-w" };
    }
    const n = crossV(pr.g.u, pr.h.v);
    if (isZeroV(n) || n.some((x) => Math.abs(x) > 14)) return null;
    const E: Pl = { n, d: dotV(n, pr.g.p) };
    const s2 = { ...step("Berechne einen Normalenvektor der Ebene, die g und h enthält.", [...lp, vecInput(n, { lead: "\\vec{n}=", rule: { is: "collinear", to: [...n] }, wrongs: crossWrongs(n) })], "Das Vektorprodukt hat 3 Koordinaten. Welche 2 Vektoren multiplizierst du dafür?", `n = ${vT(n)}`, [crossLine(pr.g.u, pr.h.v, n, "\\vec{u}", "\\vec{v}")]), hintRetry: crossRetry(pr.g.u, pr.h.v) };
    const s3 = { ...step("Gib die Koordinatengleichung dieser Ebene an.", [...lp, kgInput(E, kgSame(E))], "Der Stützpunkt von $g$ liegt in der Ebene. Welche Summe der 3 Produkte aus $\\vec{n}$ und den Koordinaten des Stützpunkts ergibt $d$?", txtPl(E), [dLine(n, pr.g.p), W("Koordinatengleichung", "Zahlen von n vor x₁, x₂, x₃, rechts d.", texPl(E))]), hintRetry: dotRetry(pr.g.p) };
    s2.showIf = { step: 0, equals: [ai] };
    s3.showIf = { step: 0, equals: [ai] };
    return { intro: [], steps: [s1, s2, s3], context: "gp2-s" };
  }
  // Stufe 3
  const variant = rng() < 0.7 ? "paar" : "punkt";
  if (variant === "punkt") {
    const u = randV(rng, -3, 3, { maxZeros: 1 });
    if (isZeroV(u) || gcdV(u) !== 1) return null;
    const p = randV(rng, -3, 4);
    const t = pick(rng, [-2, -1, 1, 2, 3]);
    const P = addV(p, mulV(u, t));
    const c3 = randInt(rng, 0, 2);
    const opts = [V_KEINE[c3], V_EINE[c3], V_UNEND[c3]];
    const ch = mixChoice(rng, { text: opts[2] }, [
      { text: opts[0], message: "Eine Ebene durch die Gerade enthält jeden ihrer Punkte, also auch P: Es gibt solche Ebenen." },
      { text: opts[1], message: "Der Punkt liegt schon auf der Geraden und legt keine Richtung fest: Die Ebene kann um die Gerade gedreht werden." },
    ]);
    const given = [lineGiven("g", p, u), text(`Der Punkt ${pT("P", P)} liegt auf g.`)];
    const ai = (ch as { answer: number[] }).answer[0];
    const s1 = step("Wie viele Ebenen enthalten g und P?", [...given, ch], "$P$ liegt auf $g$. Legt $P$ damit eine zweite Richtung für die Ebene fest?", opts[2], [
      W("Punktprobe", "P liegt auf g.", `\\begin{aligned}${texVec(P)}&=${texVec(p)}+${tp(t)}\\cdot ${texVec(u)}\\end{aligned}`),
      W("Folgerung", "Die Ebene kann um g gedreht werden: unendlich viele Ebenen.", "g\\subset E\\ \\text{für unendlich viele}\\ E"),
    ]);
    void ai;
    const nW: Wrong[] = [{ v: u, message: "Der Richtungsvektor von g liegt in jeder solchen Ebene; ein Normalenvektor steht senkrecht darauf." }];
    const nEx = isZeroV(crossV(u, [1, 0, 0])) ? crossV(u, [0, 1, 0]) : crossV(u, [1, 0, 0]);
    const s2 = { ...step("Gib einen Normalenvektor einer Ebene an, die g enthält.", [...given, vecInput(nEx, { lead: "\\vec{n}=", rule: { is: "orthogonal", to: [...u] }, wrongs: nW })], "$\\vec{n}$ steht senkrecht auf dem Richtungsvektor von $g$. Welches Skalarprodukt muss deshalb 0 sein?", `z. B. n = ${vT(nEx)}`, [
      W("Bedingung", "n steht auf dem Richtungsvektor senkrecht: Skalarprodukt 0.", `\\vec{n}\\cdot\\vec{u}=0`),
      W("Beispiel", "Ein Vektor, der diese Bedingung erfüllt (viele andere gehen auch).", `\\begin{aligned}&${texVec(nEx)}\\cdot ${texVec(u)}\\\\&=${texDotBr(nEx, u)}\\\\&=0\\end{aligned}`),
    ]), hintRetry: `Für $\\vec{n}$ muss $${texLhsV(u, ["n_1", "n_2", "n_3"])}=0$ gelten. Wähle zwei Zahlen und rechne die dritte aus.` };
    return { intro: [], steps: [s1, s2], context: "gp3-punkt" };
  }
  const ident = rng() < 0.35;
  const pr = makePair(rng, ident ? "identisch" : "parallel", { range: 4 });
  const lp = lagePair(pr.g, { q: pr.h.q, v: pr.h.v });
  const c4 = randInt(rng, 0, 2);
  const L4 = [V_PARE[c4], V_IDENT[c4], V_SCH4[c4], V_WIND4[c4]];
  const rightL = ident ? 1 : 0;
  const ch = mixChoice(rng, { text: L4[rightL] }, [0, 1, 2, 3].filter((i) => i !== rightL).map((i) => ({
    text: L4[i],
    message: i === 2 || i === 3 ? "Die Richtungsvektoren sind Vielfache voneinander: Die Geraden sind parallel oder identisch." : ident ? "Der Stützpunkt von h liegt auf g: Die Geraden sind identisch." : "Der Stützpunkt von h liegt nicht auf g: Die Geraden sind nicht identisch.",
  })));
  const ai = (ch as { answer: number[] }).answer[0];
  const kf = factorOf(pr.g.u, pr.h.v);
  const tq = onLine(pr.g, pr.h.q);
  const s1 = step("Wie liegen g und h zueinander?", [...lp, ch], "Sind die Richtungsvektoren von $g$ und $h$ Vielfache voneinander? Prüfe dann den Stützpunkt von $h$.", L4[rightL], [
    W("Richtungsvektoren", "Die Richtungsvektoren sind Vielfache voneinander.", `${texVec(pr.h.v)}=${tp(kf ?? 1)}\\cdot ${texVec(pr.g.u)}`),
    ident
      ? W("Punktprobe", "Der Stützpunkt von h liegt auf g.", `${texVec(pr.h.q)}=${texVec(pr.g.p)}+${tp(tq ?? 0)}\\cdot ${texVec(pr.g.u)}`)
      : W("Punktprobe", "Der Verbindungsvektor der Stützpunkte ist kein Vielfaches des Richtungsvektors: Der Stützpunkt von h liegt nicht auf g.", `\\overrightarrow{PQ}=${texVec(subV(pr.h.q, pr.g.p))}\\neq k\\cdot ${texVec(pr.g.u)}`),
  ]);
  if (ident) {
    const c3 = randInt(rng, 0, 2);
    const opts = [V_KEINE[c3], V_EINE[c3], V_UNEND[c3]];
    const c2 = mixChoice(rng, { text: opts[2] }, [
      { text: opts[0], message: "Jede Ebene durch die Gerade enthält auch h: Es gibt solche Ebenen." },
      { text: opts[1], message: "Es ist nur eine Gerade; sie liegt in unendlich vielen Ebenen, die sich um sie drehen lassen." },
    ]);
    const s2 = step("Wie viele Ebenen enthalten g und h?", [...lp, c2], "Nutze die Lage aus Schritt 1: Wie viele verschiedene Ebenen kannst du durch eine einzelne Gerade legen?", opts[2], [W("Folgerung", "g und h sind dieselbe Gerade: Die Ebene lässt sich um sie drehen.", "g=h\\ \\Rightarrow\\ \\text{unendlich viele Ebenen}")]);
    s2.showIf = { step: 0, equals: [ai] };
    return { intro: [], steps: [s1, s2], context: "gp3-ident" };
  }
  const v = subV(pr.h.q, pr.g.p);
  const n = crossV(pr.g.u, v);
  if (isZeroV(n) || n.some((x) => Math.abs(x) > 14)) return null;
  const E: Pl = { n, d: dotV(n, pr.g.p) };
  const s2 = { ...step("Berechne den Verbindungsvektor der beiden Stützpunkte (von g nach h).", [...lp, vecInput(v, { lead: "\\vec{v}=", wrongs: diffWrongs(pr.g.p, pr.h.q, "g", "h") })], "Der Verbindungsvektor hat drei Koordinaten. Welche Zahlen von $h$ ziehst du von denen von $g$ ab?", vT(v), [W("Verbindungsvektor", "Stützvektor von h minus Stützvektor von g.", `\\vec{v}=${texVec(pr.h.q)}-${texVec(pr.g.p)}=${texCol([0, 1, 2].map((i) => `${tn(pr.h.q[i])}-${tp(pr.g.p[i])}`))}=${texVec(v)}`)]), hintRetry: `Erste Zeile von $\\vec{v}$: $${tp(pr.h.q[0])}-${tp(pr.g.p[0])}$. Rechne die anderen Zeilen genauso.` };
  const s3 = { ...step("Berechne einen Normalenvektor der Ebene, die g und h enthält.", [...lp, vecInput(n, { lead: "\\vec{n}=", rule: { is: "collinear", to: [...n] }, wrongs: crossWrongs(n) })], "Richtung von $g$ und Verbindungsvektor spannen die Ebene auf. Welche 2 Vektoren multiplizierst du im Vektorprodukt?", `n = ${vT(n)}`, [crossLine(pr.g.u, v, n, "\\vec{u}", "\\vec{v}")]), hintRetry: `Erste Komponente von $\\vec{n}$: $u_2\\cdot v_3-u_3\\cdot v_1$ mit $u$ als Richtung von $g$ und $v$ als Verbindungsvektor der Stützpunkte. Rechne die anderen beiden Komponenten genauso.` };
  const s4 = { ...step("Gib die Koordinatengleichung dieser Ebene an.", [...lp, kgInput(E, kgSame(E))], "Der Stützpunkt von $g$ liegt in der Ebene. Welche Summe der 3 Produkte aus $\\vec{n}$ und den Koordinaten des Stützpunkts ergibt $d$?", txtPl(E), [dLine(n, pr.g.p), W("Koordinatengleichung", "Zahlen von n vor x₁, x₂, x₃, rechts d.", texPl(E))]), hintRetry: dotRetry(pr.g.p) };
  for (const s of [s2, s3, s4]) s.showIf = { step: 0, equals: [ai] };
  return { intro: [], steps: [s1, s2, s3, s4], context: "gp3-par" };
}
reg("ebene-umf-gerade-punkt", (r) => gpGen(r, 1), (r) => gpGen(r, 2), (r) => gpGen(r, 3));

// ===========================================================================
// 7. ebene-umf-sachkontext

type Pt3 = V3;
/** A, B, C, D der Dachfläche; Achsen 1 und 2 können vertauscht sein */
function roofGeom(rng: Rng) {
  const w = pick(rng, [3, 4, 5, 6]), l = pick(rng, [2, 3, 4, 6]), dz = pick(rng, [1, 2, 3]), h0 = pick(rng, [2, 3]);
  const swap = coin(rng);
  const f = (a: number, b: number, c: number): Pt3 => (swap ? [b, a, c] : [a, b, c]);
  const A = f(0, 0, h0), B = f(w, 0, h0), C = f(w, l, h0 + dz), D = f(0, l, h0 + dz);
  return { A, B, C, D, w, l, dz, h0, swap, f };
}
const sceneRoof = (g: ReturnType<typeof roofGeom>): Coord3Content => {
  const { A, B, C, D } = g;
  const feet = [A, B, C, D].map((P) => [P[0], P[1], 0] as Pt3);
  return space({
    planes: [{ points: [A, B, C, D], color: "accent" }],
    segments: [
      ...[[A, B], [B, C], [C, D], [D, A]].map(([a, b]) => ({ from: a as Pt3, to: b as Pt3 })),
      ...[0, 1, 2, 3].map((i) => ({ from: [A, B, C, D][i] as Pt3, to: feet[i], dashed: true })),
    ],
    points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }],
  });
};
const ROOF_TXT = [
  () => `Das Pultdach eines Gartenschuppens ist eben und hat die Eckpunkte A, B und C (Koordinaten in m; x₁ und x₂ liegen am Boden, x₃ ist die Höhe).`,
  () => `Ein Solarmodul liegt eben auf einem Gestell. Drei seiner Ecken sind A, B und C (Koordinaten in m; x₁ und x₂ liegen am Boden, x₃ ist die Höhe).`,
  () => `Das Dach eines Fahrradunterstands ist eben und hat die Eckpunkte A, B und C (Koordinaten in m; x₁ und x₂ liegen am Boden, x₃ ist die Höhe).`,
];
const ROOF_NOUN = ["der Dachebene", "der Ebene des Moduls", "der Dachebene"];
const ROOF_Q = [
  (M: string) => `Auf dem Dach soll im Punkt ${M} ein Lüfter befestigt werden.`,
  (M: string) => `Eine Halterung ist im Punkt ${M} geplant.`,
  (M: string) => `Eine Lampe soll im Punkt ${M} am Dach befestigt werden.`,
];
function skRoof(rng: Rng): Draft | null {
  const g = roofGeom(rng);
  const { A, B, C, D } = g;
  const AB = subV(B, A), AC = subV(C, A);
  const nRaw = crossV(AB, AC);
  const n = primitiveVec(nRaw);
  const E: Pl = { n, d: dotV(n, A) };
  const vi = randInt(rng, 0, 2);
  const inE = coin(rng);
  const M = retry(() => {
    const x = randInt(rng, 0, g.w), y = randInt(rng, 0, g.l);
    const P: Pt3 = g.swap ? [y, x, 0] : [x, y, 0];
    P[2] = cl((E.d - n[0] * P[0] - n[1] * P[1]) / n[2]);
    if (!Number.isInteger(P[2]) || P[2] < 0) return null;
    if ([A, B, C, D].some((V) => V.join() === P.join())) return null;
    if (inE) return P;
    const Q: Pt3 = [...P] as Pt3;
    const j = pick(rng, [2, 2, 0, 1]);
    Q[j] = cl(Q[j] + pick(rng, [-1, 1]));
    return Q[j] >= 0 && !onPl(E, Q) ? Q : null;
  });
  const scene = cleanTidy(sceneRoof(g));
  if (!scene) return null;
  const given = [text(ROOF_TXT[vi]()), scene];
  const wAB = W("Verbindungsvektoren", "Mit Einheit in jeder Zeile.", `\\begin{aligned}${texAB("A", "B")}&=${texVec(AB, { unit: "m" })}\\\\${texAB("A", "C")}&=${texVec(AC, { unit: "m" })}\\end{aligned}`);
  const gg = gcdV(nRaw);
  const s1 = { ...step(`Gib die Koordinatengleichung ${ROOF_NOUN[vi]} an (Koordinaten in m).`, [...given, kgInput(E, kgSame(E))], "2 Verbindungsvektoren der Eckpunkte A, B und C spannen die Ebene auf. Welche 2 wählst du für das Vektorprodukt?", txtPl(E), [
    wAB,
    crossLine(AB, AC, nRaw, texAB("A", "B"), texAB("A", "C")),
    ...(gg > 1 ? [W("Kürzen", "Der Normalenvektor hat keine Einheit; kürzen vereinfacht die Rechnung.", `\\vec{n}=${texVec(nRaw)}=${tp(nRaw.find((x) => x !== 0)! < 0 ? -gg : gg)}\\cdot ${texVec(n)}`)] : []),
    dLine(n, A, "\\overrightarrow{OA}", "m"),
    W("Koordinatengleichung", "Koordinaten in m, die Gleichung steht ohne Einheit.", texPl(E)),
  ]), hintRetry: dotRetry(A, "\\overrightarrow{OA}") };
  const val = dotV(n, M);
  const s2 = { ...step(`Liegt der Punkt M in ${ROOF_NOUN[vi]}?`, [text(ROOF_Q[vi](pT("M", M, "m"))), ynFixed(inE, inE ? "Setze die Koordinaten von M in die Gleichung der Ebene ein: Sie geht auf." : "Setze die Koordinaten von M in die Gleichung der Ebene ein: Sie geht nicht auf.", "Rechne die linke Seite für M aus und vergleiche mit d.")],
    "Setze die 3 Koordinaten von $M$ in die linke Seite ein. Vergleiche das Ergebnis mit $d$.", inE ? "ja" : "nein", [
      W("Punktprobe", "Koordinaten von M in die linke Seite einsetzen (Einheit mitführen).", `\\begin{aligned}&${texDotU(n, M, "m")}\\\\&=${tn(val)}\\,\\text{m}\\end{aligned}`),
      W("Vergleich", inE ? "Gleich d: M liegt in der Ebene." : "Ungleich d: M liegt nicht in der Ebene.", `${tn(val)}\\,\\text{m}${inE ? "=" : "\\neq"}${tn(E.d)}\\,\\text{m}`),
    ]), hintRetry: `Erstes Produkt: $${tp(n[0])}\\cdot ${tp(M[0])}=${tn(n[0] * M[0])}$. Rechne die beiden anderen dazu und vergleiche mit $${tn(E.d)}$.` };
  return { intro: [], steps: [s1, s2], context: `sk1-${vi}-${inE ? "j" : "n"}` };
}

const SYS_RIGHT = [
  (_w: number, _l: number) => `Ursprung in einer Bodenecke, x₁ und x₂ entlang der Bodenkanten, x₃ senkrecht nach oben`,
  (w: number, l: number) => `Ursprung in einer unteren Ecke des Zeltes, x₁ und x₂ längs der Seiten ${w} m und ${l} m, x₃ nach oben`,
  (w: number, l: number) => `Ursprung in der Bodenecke, Achsen auf den Bodenkanten (${w} m und ${l} m), x₃ lotrecht nach oben`,
];
const SYS_WRONG = [
  { t: () => `Ursprung in der Zeltspitze am First, x₃ senkrecht nach unten und x₁, x₂ waagerecht`, m: "Dann haben fast alle Punkte negative Koordinaten und die Bodenkanten liegen nicht auf den Achsen: unpraktisch." },
  { t: () => `Ursprung in der Mitte des Bodens, x₁ entlang einer Diagonale, x₃ senkrecht nach oben`, m: "Eine Achse entlang der Diagonale verlangt Wurzeln: Die Eckpunkte hätten keine einfachen Koordinaten." },
  { t: () => `Ursprung in einer Bodenecke, x₁ entlang einer Kante, x₂ entlang der Diagonale des Bodens`, m: "Die Achsen stehen nicht senkrecht aufeinander: Das ist kein Koordinatensystem im Sinne der Schule." },
  { t: () => `Ursprung in der Mitte des Firsts, x₃ senkrecht nach oben, x₁ und x₂ entlang der Bodenkanten`, m: "Das geht, aber der Ursprung liegt dann in der Luft und der Boden hat negative x₃-Werte: Eine Bodenecke ist günstiger." },
];
function skZelt(rng: Rng): Draft | null {
  const w = pick(rng, [3, 4, 5]), l = pick(rng, [2, 4, 6]), h = pick(rng, [2, 2.5, 3]);
  const front = coin(rng), swap = coin(rng);
  const f = (a: number, b: number, c: number): Pt3 => (swap ? [b, a, c] : [a, b, c]);
  const yb = front ? 0 : l;
  const A = f(0, yb, 0), B = f(w, yb, 0), C = f(w, l / 2, h);
  const AB = subV(B, A), AC = subV(C, A);
  const nRaw = crossV(AB, AC);
  const n = primitiveVec(mulV(nRaw, 2));
  if (n.some((x) => !Number.isInteger(x)) || n.some((x) => Math.abs(x) > 12)) return null;
  const E: Pl = { n, d: dotV(n, A) };
  if (!onPl(E, B) || !onPl(E, C)) return null;
  const given0s = `Ein Zelt hat einen rechteckigen Boden von ${w} m mal ${l} m. Der First verläuft in ${fmN(h)} m Höhe genau über der Mitte, parallel zur Seite von ${w} m.`;
  const wrongs = shuffleN(rng, SYS_WRONG, 3);
  const rightTxt = pick(rng, SYS_RIGHT)(w, l);
  const ch = mixChoice(rng, { text: rightTxt }, wrongs.map((x) => ({ text: x.t(), message: x.m })));
  const s1 = step("Welches Koordinatensystem ist für diese Aufgabe günstig?", [text(given0s), ch], "Welche Achsen legst du in die Bodenkanten, damit die Ecken einfache Koordinaten haben?", "Ursprung in einer Bodenecke, Achsen entlang der Bodenkanten", [
    W("Koordinatensystem", "Rechtwinklige Achsen auf den Bodenkanten und senkrecht nach oben: Alle Eckpunkte haben einfache Koordinaten."),
  ]);
  const R0 = f(0, l / 2, h), R1 = f(w, l / 2, h);
  const scene0 = space({
    segments: [
      ...[[[0, 0], [w, 0]], [[w, 0], [w, l]], [[w, l], [0, l]], [[0, l], [0, 0]]].map(([a, b]) => ({ from: f(a[0], a[1], 0), to: f(b[0], b[1], 0) })),
      { from: R0, to: R1, color: "coral" as const },
      { from: A, to: R0 }, { from: B, to: C },
    ],
    planes: [{ points: [A, B, C, R0], color: "accent" }],
    points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }],
  });
  const scene = cleanTidy(scene0);
  if (!scene) return null;
  const jw = swap ? 0 : 1, ka = swap ? 1 : 0;
  const given = [text(`${given0s} Rechne mit dem Koordinatensystem aus Schritt 1, das Zelt steht mit einer Bodenecke im Ursprung, x₁ und x₂ liegen entlang der Bodenkanten (alle Maße in m). Die Zeltwand an der Seite ${AX[jw]} = ${front ? "0" : `${fmN(l)} m`} wird von den Punkten A, B und C aufgespannt: A und B sind die Bodenecken dieser Seite (A hat ${AX[ka]} = 0), C ist das Ende des Firsts über B.`), scene];
  const s2 = { ...step("Gib die Koordinaten der Punkte A, B und C an (in m, ohne Einheit).", [...given, ptInput(A, { name: "A" }), ptInput(B, { name: "B" }), ptInput(C, { name: "C" })], "Lies die Maße aus dem Text: Wie weit liegt $B$ entlang der Bodenkante, wie hoch liegt $C$?", `${pT("A", A)}, ${pT("B", B)}, ${pT("C", C)}`, [
    W("Bodenecken", "A und B liegen am Boden: x₃ = 0.", `${texPt("A", A, { unit: "m" })},\\quad ${texPt("B", B, { unit: "m" })}`),
    W("Ende des Firsts", `C liegt über der Mitte der Bodenseite, in ${fmN(h)} m Höhe.`, texPt("C", C, { unit: "m" })),
  ]) };
  const s3 = { ...step("Gib die Koordinatengleichung der Zeltwand an (Koordinaten in m).", [...given, kgInput(E, kgSame(E))], "2 Verbindungsvektoren der Punkte $A$, $B$ und $C$ spannen die Zeltwand auf. Welche 2 wählst du?", txtPl(E), [
    W("Verbindungsvektoren", "Mit Einheit in jeder Zeile.", `\\begin{aligned}${texAB("A", "B")}&=${texVec(AB, { unit: "m" })}\\\\${texAB("A", "C")}&=${texVec(AC, { unit: "m" })}\\end{aligned}`),
    crossLine(AB, AC, nRaw, texAB("A", "B"), texAB("A", "C")),
    W("Normalenvektor kürzen", "n hat keine Einheit; wir wählen ein ganzzahliges Vielfaches ohne gemeinsamen Teiler.", (() => { const k = nRaw.findIndex((x) => x !== 0); const fct = fr(Math.round(nRaw[k] * 2), Math.round(n[k] * 2)); return `${texVec(nRaw)}=${frTexP(fct)}\\cdot ${texVec(n)}`; })()),
    dLine(n, A, "\\overrightarrow{OA}", "m"),
    W("Koordinatengleichung", "Koordinaten in m, die Gleichung steht ohne Einheit.", texPl(E)),
  ]), hintRetry: dotRetry(A, "\\overrightarrow{OA}") };
  return { intro: [], steps: [s1, s2, s3], context: `sk2-${front ? "v" : "h"}` };
}
function shuffleN<T>(rng: Rng, xs: readonly T[], k: number): T[] { return shuffle(rng, [...xs]).slice(0, k); }

const LASER: { id: string; txt: (u: string, L: string, k: number) => string; obj: string }[] = [
  { id: "laser", obj: "Glasscheibe", txt: (u, L, k) => `Ein Laser im Punkt ${L} sendet einen Strahl in Richtung u = ${u} aus (Punkte des Strahls: L + t · u mit t ≥ 0). Für t = ${k} trifft der Strahl eine ebene Glasscheibe rechtwinklig im Punkt P.` },
  { id: "spiegel", obj: "Spiegel", txt: (u, L, k) => `Ein Lichtstrahl geht vom Punkt ${L} in Richtung u = ${u} aus (Punkte des Strahls: L + t · u mit t ≥ 0). Für t = ${k} trifft er im Punkt P senkrecht auf einen ebenen Spiegel.` },
  { id: "wand", obj: "Wand", txt: (u, L, k) => `Eine Bohrung beginnt im Punkt ${L} und verläuft in Richtung u = ${u} (Punkte: L + t · u mit t ≥ 0). Für t = ${k} erreicht sie im Punkt P eine ebene schräge Wand und steht senkrecht auf ihr.` },
];
/** Sachskizze (Aufgabe): Fläche als quadratisches Ebenenstück um P senkrecht zu u, Strahl bzw. Bohrung L → P als Pfeil, rechter Winkel bei P (P selbst ohne Punkt und Namen) */
function laserFig(L: V3, P: V3, u: V3, obj: string) {
  const lu = Math.hypot(...u), k = Math.hypot(...subV(P, L)) / lu;
  const h = Math.max(1.5, 0.45 * k * lu);
  const [a, b] = inPlaneBasis(u);
  const r2 = (x: number) => Math.round(x * 100) / 100;
  // Mitte etwas neben P: der Name der Fläche steht dann nicht auf P
  const sq = squareAt(P.map((x, i) => x + 0.5 * h * (a[i] + b[i])), u, h, { label: obj, color: "accent" });
  const back = P.map((x, i) => r2(x - u[i] / lu)) as P3, side = P.map((x, i) => r2(x + a[i])) as P3;
  return taskFigs({
    axes: axesFor([L, P, ...sq.points!]), planes: [sq],
    // P ohne Punkt und Namen: die Koordinaten von P sind in Schritt 2 gesucht (nicht aus dem Bild ablesen)
    points: [{ at: L, label: "L" }],
    segments: [{ from: L, to: P, arrow: true, color: "coral" }],
    rights: [{ at: P, a: back, b: side }],
  }, "m");
}
function skLaser(rng: Rng): Draft | null {
  const c = pick(rng, LASER);
  const u = randV(rng, -3, 3, { maxZeros: 1 });
  if (isZeroV(u) || gcdV(u) !== 1) return null;
  const L = randV(rng, 0, 5), k = pick(rng, [2, 3, 4]);
  const P = addV(L, mulV(u, k));
  if (P.some((x) => x < 0 || x > 14)) return null;
  const E: Pl = { n: u, d: dotV(u, P) };
  if (E.d <= 0 || E.d > 60) return null;
  const fg = laserFig(L, P, u, c.obj);
  const given = [text(`${c.txt(vT(u), pT("L", L, "m"), k)} Alle Koordinaten sind in m angegeben.`), ...fg];
  const surf = c.obj === "Glasscheibe" ? "die Glasscheibe" : c.obj === "Spiegel" ? "der Spiegel" : "die Wand";
  const nW: Wrong[] = [{ v: L, message: "Das ist der Ortsvektor des Anfangspunkts. Der Normalenvektor der Ebene ergibt sich aus der Richtung des Strahls." }];
  const s1 = step(`Gib einen Normalenvektor der Ebene an, in der ${surf} liegt.`, [...given, vecInput(u, { lead: "\\vec{n}=", rule: { is: "collinear", to: [...u] }, wrongs: nW })], `Der Strahl trifft ${surf} rechtwinklig. Welcher Vektor aus der Strahlrichtung ist dann ein Normalenvektor?`, `Normalenvektor ${vT(u)}`, [
    W("Normalenvektor", "Trifft der Strahl die Ebene rechtwinklig, ist seine Richtung ein Normalenvektor.", `\\vec{n}=\\vec{u}=${texVec(u)}`),
  ]);
  const pW: Wrong[] = [{ v: addV(L, u), message: "Das ist der Strahlpunkt für t = 1; hier gilt der angegebene Wert von t." }, { v: mulV(u, k), message: "Das ist nur k · u; der Anfangspunkt L gehört noch dazu." }, { v: u, message: "Das ist nur der Richtungsvektor; setze t in L + t · u ein." }];
  const s2 = { ...step("Berechne die Koordinaten des Auftreffpunkts P (in m, ohne Einheit).", [...given, ptInput(P, { name: "P", wrongs: pW })], `Setze $t=${k}$ in $L+t\\cdot \\vec{u}$ ein. Welchen Punkt erhältst du?`, pT("P", P), [
    W("Auftreffpunkt", "t in die Strahlgleichung einsetzen (Einheit in jeder Zeile).", `\\begin{aligned}\\overrightarrow{OP}&=${texVec(L, { unit: "m" })}+${k}\\cdot ${texVec(u, { unit: "m" })}\\\\&=${texVec(P, { unit: "m" })}\\end{aligned}`),
  ]), hintRetry: `Für $x_1$: $${tn(L[0])}+${tn(k)}\\cdot ${tp(u[0])}$. Rechne die anderen beiden Koordinaten genauso.` };
  const dm: [number, string, string?][] = [[cl(P[0] + P[1] + P[2]), "Das ist die Summe der Koordinaten von P. d ist das Skalarprodukt aus n und dem Ortsvektor von P."], [-E.d, "Prüfe die Vorzeichen: Rechne jedes Produkt einzeln und addiere."], [dotV(u, L), "Das ist n · L (Anfangspunkt). Die Ebene geht durch P."]];
  const s3 = { ...step("Berechne d = n · p mit n = u und dem Ortsvektor von P (in m).", [...given, mx().t("d=").gap(nf(E.d, dm, { unit: "m" })).done("left")], "Multipliziere die drei Zahlen von $\\vec{u}$ mit den drei Zahlen von $P$. Welche Summe ergibt sich?", `d = ${fmN(E.d)} m`, [dLine(u, P, "\\overrightarrow{OP}", "m")]), hintRetry: dotRetry(P, "\\overrightarrow{OP}") };
  const s4 = { ...step("Gib die Koordinatengleichung der Ebene an (Koordinaten in m).", [...given, kgInput(E, kgSame(E))], "$\\vec{n}=\\vec{u}$ hat drei Zahlen. Welche Zahl steht rechts für $d$?", txtPl(E), [dLine(u, P, "\\overrightarrow{OP}", "m"), W("Koordinatengleichung", "Koordinaten in m, die Gleichung steht ohne Einheit.", texPl(E))]) };
  return { intro: [], steps: [s1, s2, s3, s4], context: `sk3-${c.id}` };
}
reg("ebene-umf-sachkontext", skRoof, skZelt, skLaser);
void E_AX; void classifyPair; void gcdV; void plFromNormal; void paramOf; void randV; void (null as unknown as Content);
