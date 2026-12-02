// Jahrgang 12/13 · Kapitel 7.1 (Datei k12-k7a): abstand-pe-punkt-gegebener-abstand, abstand-pe-pyramide, abstand-pe-fehlersuche.
// Siehe scratchpad q/DESIGN-KAP7.md (7.1).

import type { BlockDef, Content, Rng } from "../types";
import {
  W, cl, fm, mx, mt, step, tn, tp, pt, eqn, ab, givenLines, fe, numStep, choiceOf, pick, shuffle, coin, randInt, retry, dotV, n2V, subV, addV, mulV, texVec,
  texNormTerm, linT, joinTerms, aligned, type V3, type Pl, mergeSteps,
} from "./util-k12-k7a";
import { regIn, ptInput, texLhs, singleFixed, crossV, randV, N } from "./util-k12-k6";
import { makePointPlane, perpTo, normalVec, perpList } from "./util-k12-k7";
import { ensure, distPointPlane, texNumerChain } from "./util-k12-k7a";
import { fig, taskFig, workedFig, square, type P3 } from "./util-k12-k7-skizze";
import { solid3Lint } from "@schule/luecken/src/content/solid3";

/**
 * Pyramide aus Grundfläche (Ecken in Reihenfolge) und Spitze S als Körper (solid3d, Achsen ohne Zahlen, verdeckte Kanten
 * gestrichelt); Höhe nicht eingezeichnet. plane: größeres Ebenenstück der Grundebene (z. B. Hang). Ersatz: Schrägbild (coord3).
 */
/** Startansicht: Punkte abseits der Achsen sitzen im Bild nicht auf einer Achse (z. B. S nicht scheinbar über A auf der x₃-Achse) */
function pyrView(pts: readonly (readonly number[])[]): { az: number; el: number } {
  let best = { az: 116, el: 20 }, bs = -Infinity;
  for (const az of [116, 105, 128, 95, 140, 85, 150, 75, 160]) for (const el of [20, 26, 14]) {
    const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
    const R = [Math.cos(a), Math.sin(a), 0], U = [-Math.sin(e) * Math.sin(a), Math.sin(e) * Math.cos(a), Math.cos(e)];
    const P = (p: readonly number[]) => [R[0] * p[0] + R[1] * p[1] + R[2] * p[2], U[0] * p[0] + U[1] * p[1] + U[2] * p[2]];
    let m = Infinity;
    for (const p of pts) for (let k = 0; k < 3; k++) {
      const off = Math.hypot(...[0, 1, 2].filter((i) => i !== k).map((i) => p[i]));
      if (off < 0.6) continue;
      const ax = P([0, 1, 2].map((i) => (i === k ? 1 : 0))), q = P(p), la = Math.hypot(ax[0], ax[1]) || 1;
      m = Math.min(m, Math.abs(q[0] * ax[1] - q[1] * ax[0]) / la / off);
    }
    // die Standardansicht bleibt, solange sie nicht täuscht
    if (az === 116 && el === 20 && m >= 0.12) return best;
    const sc = m - Math.abs(az - 116) / 400;
    if (sc > bs) { bs = sc; best = { az, el }; }
  }
  return best;
}
function pyrFig(base: { at: P3; label?: string }[], S: P3, o: { plane?: ReturnType<typeof square>; sName?: string } = {}): Content | null {
  const k = base.length;
  const node: Content = {
    // Achsen deutlich länger als der Körper: Pfeilspitzen nicht an den Ecken (A, B, D liegen oft auf den Achsen)
    t: "solid3d", axes: { pos: [0, 1, 2].map((i) => Math.max(1, ...base.map((b) => b.at[i]), S[i]) + 2) as P3 }, numbers: false, rotatable: true, spread: false,
    parts: [{ shape: "polyhedron", verts: [...base.map((b) => b.at), S], faces: [base.map((_, i) => i), ...base.map((_, i) => [i, (i + 1) % k, k])], color: "accent" }],
    ...(o.plane ? { planes: [o.plane] } : {}),
    // Ecken auf der x₁- bzw. x₂-Achse: Name unter dem Punkt (nicht auf der Achse)
    // Ecke im Ursprung: Name unter dem Punkt im Inneren der Grundfläche (zwischen x₁- und x₂-Achse, nicht an Kanten oder x₃-Achse)
    points: [...base.filter((b) => b.label).map((b) => (b.at.every((x) => x === 0) ? { ...b, labelDir: [0.35, 0.35, -1] as P3 } : b.at[2] === 0 && (b.at[0] === 0) !== (b.at[1] === 0) ? { ...b, place: "s" as const } : b)), { at: S, label: o.sName ?? "S" }],
    ...(o.plane ? {} : { view: pyrView([...base.map((b) => b.at), S]) }),
  };
  if (!solid3Lint(node).length) return node;
  return fig({
    planes: [...(o.plane ? [o.plane] : []), { points: base.map((b) => b.at), color: o.plane ? "coral" : "accent" }],
    points: [...base.filter((b) => b.label), { at: S, label: o.sName ?? "S" }],
    segments: base.map((b) => ({ from: S, to: b.at, color: "ink" as const })),
  });
}

export const pe4Blocks: BlockDef[] = [];
const reg = regIn(pe4Blocks);
const sub = (i: number) => ["₁", "₂", "₃"][i];
const normOf = (n: readonly number[]) => Math.sqrt(n2V(n));
/** Zahl für Fließtexte, negative Werte in Klammern */
const pn = (x: number): string => (x < 0 ? `(${x})` : `${x}`);
const eqTex = (n: readonly number[], d: number, name: string) => `${name}\\colon\\ ${texLhs(n)}=${tn(d)}`;
const gline = (P: readonly number[], u: readonly number[], name = "g", par = "t") => `${name}\\colon\\ \\vec{x}=${texVec(P)}+${par}\\cdot ${texVec(u)}`;
/** a·t + b als TeX (a ≠ 0) */
/** a·t + b als Text (Fließtext, Minus „−“) */
const atbText = (a: number, b: number): string => `${a === 1 ? "" : a === -1 ? "−" : fm(a)}t${b === 0 ? "" : b > 0 ? ` + ${b}` : ` − ${-b}`}`;
const atb = (a: number, b: number): string => `${a === 1 ? "" : a === -1 ? "-" : tn(a)}t${b === 0 ? "" : b > 0 ? `+${tn(b)}` : tn(b)}`;

// ===========================================================================
// 9. abstand-pe-punkt-gegebener-abstand

interface GD { E: Pl; P: V3; u: V3; a: number; b: number; m: number; D: number; d: number; tPos: number; tNeg: number }
/** Gerade P + t·u, Ebene n·x = d₀ mit Zähler a·t + b = ±D (D = d·|n|), ganzzahlige t = m ± D/a */
function givenDist(rng: Rng, norms: number[], ds: number[]): GD {
  return retry(() => {
    const norm = pick(rng, norms);
    const n = normalVec(rng, norm);
    const d = pick(rng, ds);
    const D = d * norm;
    const u = randV(rng, -3, 3, { maxZeros: 1 });
    if (u.every((x) => x === 0)) return null;
    const a = dotV(n, u);
    if (a === 0 || D % Math.abs(a) !== 0 || Math.abs(D / a) > 7) return null;
    const m = randInt(rng, -2, 2);
    const b = -a * m;
    const P = randV(rng, -3, 3);
    const d0 = dotV(n, P) - b;
    if (Math.abs(d0) > 60) return null;
    return { E: { n, d: d0 }, P, u, a, b, m, D, d, tPos: m + D / a, tNeg: m - D / a };
  });
}
const posOn = (g: GD, t: number): V3 => addV(g.P, mulV(g.u, t));
function checkGD(g: GD) {
  for (const t of [g.tPos, g.tNeg]) {
    const dd = distPointPlane(posOn(g, t), g.E);
    ensure(Math.abs(Math.abs(dd.num) - g.D) < 1e-9 && Math.abs(dd.num - (t === g.tPos ? g.D : -g.D)) < 1e-9, "Punkt auf g mit Abstand");
  }
  ensure(g.tPos !== g.tNeg && Number.isInteger(g.tPos) && Number.isInteger(g.tNeg), "t ganzzahlig");
}
function gdWorkedZ(g: GD): ReturnType<typeof W> {
  const { E, P, u, a, b } = g;
  const sx = (i: number) => linT(P[i], u[i]);
  const expr = joinTerms(E.n.map((ni, i) => (ni === 0 ? "" : ni === 1 ? `\\left(${u[i] === 0 ? tn(P[i]) : sx(i)}\\right)` : ni === -1 ? `-\\left(${u[i] === 0 ? tn(P[i]) : sx(i)}\\right)` : `${tn(ni)}\\left(${u[i] === 0 ? tn(P[i]) : sx(i)}\\right)`)));
  return W("Zähler als Term in t", "Die Koordinaten von P_t kommen in n₁x₁ + n₂x₂ + n₃x₃ − d₀.", aligned([`&${expr}${E.d < 0 ? "+" + tn(-E.d) : "-" + tn(E.d)}`, `&=${atb(a, b)}`]));
}
function gdLv1(rng: Rng) {
  const g = givenDist(rng, [3], [1, 2, 3]);
  checkGD(g);
  const up = coin(rng);
  const nrm = normOf(g.E.n);
  const tSol = up ? g.tPos : g.tNeg;
  const Zv = up ? g.D : -g.D;
  const intro: Content[] = [
    givenLines([eqTex(g.E.n, g.E.d, "E"), gline(g.P, g.u)]),
    { t: "text", parts: [`Gesucht ist der Punkt P_t von g, der von E den Abstand ${g.d} LE hat und auf der Seite liegt, ${up ? "in die der Normalenvektor zeigt" : "auf die der Normalenvektor nicht zeigt"}. Für P_t gilt n₁x₁ + n₂x₂ + n₃x₃ − d₀ = ${atbText(g.a, g.b)}.`] },
  ];
  const s1 = numStep({
    instr: `Welchen Wert muss der Zähler n₁x₁ + n₂x₂ + n₃x₃ − d₀ (ohne Betrag) für P_t haben?`, lead: "n_1x_1+n_2x_2+n_3x_3-d_0=", answer: Zv, width: 3,
    mistakes: [fe(up ? g.d : -g.d, "Der Zähler ist der Abstand mal |n|: Es fehlt noch der Faktor |n|.", "Rechne d · |n|.", 1,
      "Der Abstand allein ist noch kein Zähler: Der Zähler ist ±d·|n|.", `Richtig: Zähler = ${Zv}.`, "Faktor |n| fehlt", "Zähler = ±d·|n|."), fe(-Zv, "Auf dieser Seite hat der Zähler das andere Vorzeichen.", up ? "Auf der Seite, in die n zeigt, ist der Zähler positiv." : "Auf der anderen Seite ist der Zähler negativ.", 1,
      "Das Vorzeichen des Zählers sagt, auf welcher Seite von E der Punkt liegt.", `Richtig: Zähler = ${Zv}.`, "falsche Seite", "Vorzeichen des Zählers = Seite.")],
    hint: `Der Abstand ist ${g.d} LE. Welchen Wert muss der Zähler dann haben, damit geteilt durch |n| dieser Abstand herauskommt?`,
    expl: "Der Zähler (ohne Betrag) geteilt durch |n| ergibt den Abstand, mit Vorzeichen der Seite.",
    worked: [
      W("Abstandsformel", "Der Abstand ist der Betrag des Zählers geteilt durch |n|.", `d=\\frac{\\left|n_1x_1+n_2x_2+n_3x_3-d_0\\right|}{\\left|\\vec{n}\\right|}`),
      W("Zähler", `${up ? "Auf der Seite, in die n zeigt, ist der Zähler positiv." : "Auf der anderen Seite ist der Zähler negativ."} Er ist ${up ? "" : "−"}d · |n|.`, `n_1x_1+n_2x_2+n_3x_3-d_0=${up ? "" : "-"}${tn(g.d)}\\cdot ${tn(nrm)}=${tn(Zv)}`),
    ],
  });
  s1.hintRetry = `Quadriere die Komponenten von n(${g.E.n.join("|")}) und ziehe aus der Summe die Wurzel. Multipliziere dann den Abstand ${g.d} LE mit dieser Länge.`;
  const s2 = numStep({
    instr: "Löse die Gleichung für t.", lead: `${atb(g.a, g.b)}=${tn(Zv)}\\ \\Rightarrow\\ t=`, answer: tSol, width: 3,
    mistakes: [fe(up ? g.tNeg : g.tPos, "Das gehört zum Punkt auf der anderen Seite von E.", up ? "Der Zähler ist hier positiv." : "Der Zähler ist hier negativ.", 1,
      "Zu jedem Zählerwert gehört ein anderer Punkt von g: ±d·|n| ergeben zwei Lösungen.", `Richtig: t = ${tSol}.`, "andere Seite", "Beide Fälle des Betrags prüfen."), fe(cl((Zv + g.b) / g.a), "Beim Umstellen hat sich das Vorzeichen verdreht: Die Zahl ohne t wird subtrahiert.", "Aus a·t + b = c folgt a·t = c − b.", 1,
      "Beim Umstellen wird die Zahl ohne t abgezogen: a·t = Zähler − b.", `Richtig: t = ${tSol}.`, "Vorzeichen beim Umstellen", "Aus a·t + b = c folgt t = (c − b) : a."), fe(cl(Zv - g.b), "Hier fehlt noch die Division durch den Faktor vor t.", "Teile beide Seiten durch den Faktor vor t.", 1,
      "Nach dem Umstellen fehlt die Division durch den Faktor a vor t.", `Richtig: t = ${tSol}.`, "Division vergessen", "t = (c − b) : a.")],
    hint: g.b === 0
      ? `In ${atbText(g.a, g.b)} = ${tn(Zv)}: Durch welche Zahl wird t geteilt?`
      : `In ${atbText(g.a, g.b)} = ${tn(Zv)}: Bringe die Zahl ${tn(g.b)} auf die andere Seite. Welche Gleichung a · t = c entsteht?`,
    expl: "Bringe die Zahl ohne t auf die andere Seite und teile durch den Faktor vor t.",
    worked: [
      W("Zahl ohne t umstellen", g.b === 0 ? "Hier steht keine Zahl ohne t: Es bleibt ein Faktor mal t." : "Die Zahl ohne t auf die andere Seite bringen.", g.b === 0 ? `${tn(g.a)}t=${tn(Zv)}` : `${tn(g.a)}t=${tn(Zv)}${g.b > 0 ? `-${tn(g.b)}` : `+${tn(-g.b)}`}=${tn(Zv - g.b)}`),
      W("Durch den Faktor teilen", "Beide Seiten durch den Faktor vor t teilen.", `t=\\frac{${tn(Zv - g.b)}}{${tn(g.a)}}=${tn(tSol)}`),
    ],
  });
  if (Math.abs(g.a) > 1) s2.hintRetry = `Aus |${atbText(g.a, g.b)}| = ${fm(Math.abs(Zv))} entstehen zwei Gleichungen ohne Betrag. Welche passt zum Vorzeichen des Zählers?`;
  const Ps = posOn(g, tSol);
  const s3 = step("Bestimme den Punkt P_t.", [ptInput(Ps, { name: "P", wrongs: [{ v: posOn(g, up ? g.tNeg : g.tPos), message: "Das ist der Punkt auf der anderen Seite von E.", next: "Setze das berechnete t in g ein." }, { v: posOn(g, -tSol), message: "Setze t mit seinem Vorzeichen in die Geradengleichung ein.", next: "Der Parameter gehört mit Vorzeichen in g." }] })], `Gehe von P(${g.P.join("|")}) in Richtung u(${g.u.join("|")}): Welcher Punkt gehört zum berechneten t?`, `P(${Ps.map(fm).join(" | ")})`, [
    W("t einsetzen", "Der Punkt liegt auf g.", `\\vec{p}_t=${texVec(g.P)}+${tp(tSol)}\\cdot ${texVec(g.u)}`),
    W("Koordinaten", "Koordinate für Koordinate.", `P\\left(${Ps.map((x) => tn(x)).join("\\,|\\,")}\\right)`),
  ]);
  return { intro, steps: [s1, s2, s3], context: `gegebener-abstand1-${up ? "pos" : "neg"}` };
}
function gdLv2(rng: Rng) {
  const g = givenDist(rng, [3, 7, 5], [1, 2, 3]);
  checkGD(g);
  const nrm = normOf(g.E.n);
  const t1 = Math.min(g.tPos, g.tNeg), t2 = Math.max(g.tPos, g.tNeg);
  const dd = g.d;
  const gl = (v: number, ans: number, text: string) => text + v + ans;
  void gl;
  const f = mx().t("\\text{Zähler}=").num(g.a, [fe(-g.a, "Das Vorzeichen des Faktors vor t stimmt nicht.", "Der Faktor vor t ist n₁u₁ + n₂u₂ + n₃u₃.", 0,
    "Der Faktor vor t ist das Skalarprodukt n·u, nicht seine Gegenzahl.", `Richtig: Faktor = ${g.a}.`, "Vorzeichen Faktor", "Faktor vor t: n·u.")], { width: 3 }).t("\\,t+").num(g.b, g.b !== 0 ? [fe(-g.b, "Das Vorzeichen der Zahl ohne t stimmt nicht: Die rechte Seite wird abgezogen.", "Setze den Stützpunkt ein und ziehe d₀ ab.", 0,
    "Die Zahl ohne t ist n·p − d₀; ihr Vorzeichen folgt aus dem Einsetzen.", `Richtig: Zahl = ${g.b}.`, "Vorzeichen Zahl", "Zahl ohne t: n·p − d₀.")] : [], { width: 3 });
  const sZ = step("Setze P_t in n₁x₁ + n₂x₂ + n₃x₃ − d₀ ein und fasse zusammen: Der Zähler hat die Form a·t + b.", [f.done("left")], `Zerlege P_t = P + t·u: Welcher Teil hängt von t ab, welcher nicht?`, atbText(g.a, g.b), [
    gdWorkedZ(g),
    W("Faktor und Zahl", "Faktor vor t: n · u. Zahl ohne t: n · p − d₀.", `a=\\vec{n}\\cdot\\vec{u}=${tn(g.a)},\\quad b=\\vec{n}\\cdot\\vec{p}-d_0=${tn(g.b)}`),
  ]);
  sZ.hintRetry = `Der Faktor vor t entsteht aus n(${g.E.n.join("|")}) · u(${g.u.join("|")}): ${g.E.n.map((x, i) => `${pn(x)}·${pn(g.u[i])}`).join(" + ")}. Die Zahl ohne t kommt aus n · P minus d₀.`;
  const mkT = (lo: boolean) => numStep({
    instr: `Löse |${atbText(g.a, g.b)}| = ${g.d} · |n|. Gib die ${lo ? "kleinere" : "größere"} Lösung für t an.`, lead: `t_${lo ? 1 : 2}=`, answer: lo ? t1 : t2, width: 3,
    mistakes: [
      fe(lo ? t2 : t1, `Das ist die ${lo ? "größere" : "kleinere"} Lösung. Es gibt zwei Fälle: Zähler = d·|n| und Zähler = −d·|n|.`, "Der Betrag führt auf zwei Gleichungen.", 1,
        "Der Betrag hat zwei Auflösungen: Zähler = d·|n| und Zähler = −d·|n|.", `Richtig: t = ${lo ? t1 : t2}.`, "zweiter Betragsfall", "|z| = D ⇒ z = D oder z = −D."),
      fe(cl((dd - g.b) / g.a), "Hier wurde d statt d·|n| verwendet.", "Auf der rechten Seite steht d · |n|.", 1,
        "Auf der rechten Seite der Betragsgleichung steht d·|n|, nicht d.", `Richtig: t = ${lo ? t1 : t2}.`, "Faktor |n| fehlt", "Betrag des Zählers = d·|n|."),
    ],
    hint: `Der Abstand ist ${g.d} LE: Welche zwei Werte kann der Zähler ohne Betrag haben?`,
    expl: "Beachte den Betrag: Zähler = d · |n| oder Zähler = −d · |n|.",
    worked: [
      W("Betrag auflösen", "Zwei Fälle: Der Zähler ist +d·|n| oder −d·|n|.", `\\begin{aligned}&\\left|${atb(g.a, g.b)}\\right|=${tn(dd)}\\cdot ${tn(nrm)}=${tn(g.D)}\\\\&\\Rightarrow\\ ${atb(g.a, g.b)}=${tn(g.D)}\\ \\text{oder}\\ ${atb(g.a, g.b)}=-${tn(g.D)}\\end{aligned}`),
      W("Beide Gleichungen lösen", "Jede Gleichung hat eine Lösung.", `t=${tn(t1)}\\ \\text{oder}\\ t=${tn(t2)}`),
    ],
  });
  const P2 = posOn(g, t2);
  const sP = step("Bestimme den Punkt zum größeren t.", [ptInput(P2, { name: "P", wrongs: [{ v: posOn(g, t1), message: "Das ist der Punkt zum kleineren t.", next: "Setze das größere t in g ein." }] })], `Setze das größere t in P + t·u ein: Welcher Punkt liegt dort?`, `P(${P2.map(fm).join(" | ")})`, [
    W("t einsetzen", "Der Punkt liegt auf g.", `\\vec{p}=${texVec(g.P)}+${tp(t2)}\\cdot ${texVec(g.u)}`),
    W("Koordinaten", "Koordinate für Koordinate.", `P\\left(${P2.map((x) => tn(x)).join("\\,|\\,")}\\right)`),
  ]);
  const mk = mergeSteps(`Löse |${atbText(g.a, g.b)}| = ${g.d} · |n|. Gib beide Lösungen für t an: die kleinere t₁ und die größere t₂.`, [mkT(true), mkT(false)], { line: true, sep: "\\quad\\text{und}\\quad ", hint: `Der Betrag |${atbText(g.a, g.b)}| = ${tn(g.d)} · |n| führt auf zwei Gleichungen: Schreibe beide ohne Betrag auf.`, expl: `t₁ = ${t1}, t₂ = ${t2}` });
  mk.hintRetry = `Schreibe |${atbText(g.a, g.b)}| ohne Betrag: einmal ${atbText(g.a, g.b)} = ${fm(g.d)}·|n|, im zweiten Fall ist die rechte Seite negativ.`;
  return { intro: [givenLines([eqTex(g.E.n, g.E.d, "E"), gline(g.P, g.u)]), { t: "text", parts: [`Welche Punkte P_t von g haben von E den Abstand ${g.d} LE?`] } as Content], steps: [sZ, mk, sP], context: "gegebener-abstand2" };
}
function gdLv3(rng: Rng) {
  const r0 = rng();
  const einen = r0 < 0.15;
  const special = !einen && r0 < 0.5;
  const axName = (i: number) => ["x₁-Achse", "x₂-Achse", "x₃-Achse"][i];
  const Pt = (i: number) => `P\\left(${[0, 1, 2].map((j) => (j === i ? "a" : "0")).join("\\,|\\,")}\\right)`;
  const opts = ["keinen", "genau einen", "genau zwei", "unendlich viele"];
  const countStep = (E: Pl, i: number, d: number, kind: "zwei" | "keinen" | "unendlich" | "einen", norm: number) => {
    const rightIdx = kind === "zwei" ? 2 : kind === "keinen" ? 0 : kind === "einen" ? 1 : 3;
    const D = d * norm;
    const ni = E.n[i];
    const msgs: Record<number, string> = {};
    if (kind === "einen") {
      msgs[0] = "Die Achse trifft E in einem Punkt: Dort ist der Abstand 0.";
      msgs[2] = "Für Abstand 0 entfällt der Betrag: n₁a − d₀ = 0 hat genau eine Lösung.";
      msgs[3] = "Die Koordinate a kommt in der Gleichung vor: Nur ein bestimmter Wert erfüllt sie.";
    } else if (kind === "zwei") {
      msgs[0] = "Es gibt Lösungen: n₁a − d₀ = d·|n| und n₁a − d₀ = −d·|n| haben je eine.";
      msgs[1] = "Der Betrag führt auf zwei Gleichungen, die zu verschiedenen Werten von a führen.";
      msgs[3] = "Die Koordinate a kommt in der Gleichung vor: Nur bestimmte Werte erfüllen sie.";
    } else if (kind === "keinen") {
      msgs[1] = "Die Koordinate a hat hier den Koeffizienten 0: Der Zähler hängt gar nicht von a ab.";
      msgs[2] = "Die Koordinate a hat hier den Koeffizienten 0: Der Zähler hängt gar nicht von a ab.";
      msgs[3] = "Alle Punkte der Achse haben denselben Abstand. Stimmt er mit dem verlangten überein?";
    } else {
      msgs[0] = "Die Koordinate a fällt aus dem Zähler heraus: Alle Punkte der Achse haben denselben Abstand. Stimmt er mit dem verlangten überein?";
      msgs[1] = "Die Koordinate a fällt aus dem Zähler heraus: Alle Punkte der Achse haben denselben Abstand. Stimmt er mit dem verlangten überein?";
      msgs[2] = "Die Koordinate a fällt aus dem Zähler heraus: Alle Punkte der Achse haben denselben Abstand. Stimmt er mit dem verlangten überein?";
    }
    void D; void ni;
    return singleFixed(opts.map((t, k) => ({ text: t, message: k === rightIdx ? undefined : msgs[k], why: "Die Anzahl der Lösungen folgt aus der Gleichung |n_i·a − d₀| = d·|n|.", next: "Stelle die Gleichung für den Punkt der Achse auf und untersuche sie.", short: msgs[k] })), rightIdx, 0);
  };
  const intro = (E: Pl, i: number, _d: number): Content[] => [givenLines([eqTex(E.n, E.d, "E"), Pt(i) + `\\ \\text{auf der ${axName(i)}}`])];
  if (einen) {
    const g1 = retry(() => {
      const n = normalVec(rng, pick(rng, [3, 3, 7]));
      const i = pick(rng, [0, 1, 2]);
      const ni = n[i];
      const av = randInt(rng, -6, 6);
      return { n, i, d0: ni * av, av, ni };
    });
    const E1: Pl = { n: g1.n, d: g1.d0 };
    const s1 = step(`Wie viele Punkte der ${axName(g1.i)} haben von E den Abstand 0 LE?`, [countStep(E1, g1.i, 0, "einen", 1)], `Setze den Punkt der ${axName(g1.i)} mit x${sub(g1.i)} = a in E ein. Was wird aus dem Zähler?`, opts[1], [
      W("Zähler gleich 0", "Abstand 0 bedeutet: Der Zähler ist 0.", `${tn(g1.ni)}a-${tp(g1.d0)}=0`),
      W("Lösen", "Die Gleichung hat genau eine Lösung.", `a=\\frac{${tn(g1.d0)}}{${tn(g1.ni)}}=${tn(g1.av)}`),
    ]);
    return { intro: intro(E1, g1.i, 0), steps: [s1], context: "gegebener-abstand3-einen" };
  }
  if (special) {
    const base = [0, 3, 4];
    const n = shuffle(rng, base) as V3;
    const i = n.indexOf(0);
    const s = pick(rng, [-4, -3, -2, 2, 3, 4]);
    const d0 = 5 * s;
    const none = coin(rng);
    const d = none ? pick(rng, [1, 2, 3, 4, 5, 6].filter((x) => x !== Math.abs(s))) : Math.abs(s);
    const E: Pl = { n, d: d0 };
    const kind = none ? "keinen" : "unendlich";
    const c = countStep(E, i, d, kind as never, 5);
    const s1 = step(`Wie viele Punkte der ${axName(i)} haben von E den Abstand ${d} LE?`, [c], `Setze den Punkt der ${axName(i)} in die Abstandsformel ein: Hängt der Zähler überhaupt von a ab?`, opts[kind === "keinen" ? 0 : 3], [
      W("Zähler", `Der Punkt ${"P"} der Achse hat die Koordinate a nur an der Stelle x${sub(i)}; hier ist der Koeffizient 0.`, `n_1x_1+n_2x_2+n_3x_3-d_0=0\\cdot a-${tp(d0)}=${tn(-d0)}`),
      W("Abstand", "Der Abstand ist für jeden Punkt der Achse derselbe.", `d=\\frac{\\left|${tn(-d0)}\\right|}{5}=${tn(Math.abs(s))}`),
      W("Vergleich", kind === "keinen" ? `Der Abstand ${Math.abs(s)} stimmt nicht mit ${d} überein: keine Lösung.` : `Der Abstand ${Math.abs(s)} stimmt mit ${d} überein: jeder Punkt der Achse passt.`, kind === "keinen" ? `${tn(Math.abs(s))}\\neq ${tn(d)}` : `${tn(Math.abs(s))}=${tn(d)}`),
    ]);
    return { intro: intro(E, i, d), steps: [s1], context: `gegebener-abstand3-${kind}` };
  }
  // zwei Lösungen
  const g = retry(() => {
    const norm = pick(rng, [3, 7, 9]);
    const n = normalVec(rng, norm);
    const i = pick(rng, [0, 1, 2]);
    const ni = n[i];
    const d = pick(rng, [1, 2, 3, 4]);
    const D = d * norm;
    if (ni === 0 || D % Math.abs(ni) !== 0) return null;
    const d0 = ni * randInt(rng, -5, 5);
    const a1 = (d0 - D) / ni, a2 = (d0 + D) / ni;
    if (Math.abs(a1) > 14 || Math.abs(a2) > 14) return null;
    return { n, i, d, D, d0, norm, lo: Math.min(a1, a2), hi: Math.max(a1, a2), ni };
  });
  const E: Pl = { n: g.n, d: g.d0 };
  for (const av of [g.lo, g.hi]) { const P3: V3 = [0, 0, 0]; P3[g.i] = av; const dd = distPointPlane(P3, E); ensure(Math.abs(Math.abs(dd.num) - g.D) < 1e-9, "Achsenpunkt"); }
  const s1 = step(`Wie viele Punkte der ${axName(g.i)} haben von E den Abstand ${g.d} LE?`, [countStep(E, g.i, g.d, "zwei", g.norm)], `Setze den Punkt der ${axName(g.i)} mit x${sub(g.i)} = a in E ein. Welche Gleichung mit Betrag entsteht?`, opts[2], [
    W("Zähler", `Der Punkt der ${axName(g.i)} hat nur die Koordinate x${sub(g.i)} = a.`, `n_1x_1+n_2x_2+n_3x_3-d_0=${tn(g.ni)}\\cdot a-${tp(g.d0)}`),
    W("Betragsgleichung", "Abstand d heißt: Betrag des Zählers = d · |n|.", `\\left|${tn(g.ni)}a-${tp(g.d0)}\\right|=${tn(g.d)}\\cdot ${tn(g.norm)}=${tn(g.D)}`),
    W("Zwei Fälle", "Der Zähler ist +d·|n| oder −d·|n|: zwei Gleichungen, zwei Lösungen.", `${tn(g.ni)}a-${tp(g.d0)}=${tn(g.D)}\\ \\text{oder}\\ ${tn(g.ni)}a-${tp(g.d0)}=-${tn(g.D)}`),
  ]);
  const mkA = (lo: boolean) => {
    const st = numStep({
      instr: `Gib die ${lo ? "kleinere" : "größere"} Lösung a${lo ? "₁" : "₂"} an.`, lead: `a_${lo ? 1 : 2}=`, answer: lo ? g.lo : g.hi, width: 3,
      mistakes: [fe(lo ? g.hi : g.lo, `Das ist die ${lo ? "größere" : "kleinere"} Lösung.`, "Beide Fälle des Betrags zählen.", 1,
        "Der Betrag liefert zwei Lösungen: Zähler = d·|n| und Zähler = −d·|n|.", `Richtig: a = ${lo ? g.lo : g.hi}.`, "andere Lösung", "|…| = D ⇒ zwei Lösungen."), fe(cl((g.d0 + (lo ? -g.d : g.d)) / g.ni), "Hier wurde d statt d·|n| verwendet.", "Auf der rechten Seite steht d · |n|.", 1,
        "Auf der rechten Seite steht d·|n|, nicht d.", `Richtig: a = ${lo ? g.lo : g.hi}.`, "Faktor |n| fehlt", "Betrag des Zählers = d·|n|.")],
      hint: `Im Betrag steht ${tn(g.ni)}·a − ${tn(g.d0)}. Welche zwei Fälle musst du unterscheiden?`,
      expl: "Löse beide Gleichungen: Zähler = d·|n| und Zähler = −d·|n|.",
      worked: [
        W("Fall lösen", `${g.ni * (lo ? 1 : 1) > 0 === lo ? "Der Zähler ist −d·|n|." : "Der Zähler ist +d·|n|."}`, `${tn(g.ni)}a-${tp(g.d0)}=${tn(lo === g.ni > 0 ? -g.D : g.D)}\\ \\Rightarrow\\ a=\\frac{${tn(g.d0 + (lo === g.ni > 0 ? -g.D : g.D))}}{${tn(g.ni)}}=${tn(lo ? g.lo : g.hi)}`),
        W("Probe", "Der Punkt hat den gewünschten Abstand.", `\\frac{\\left|${tn(g.ni)}\\cdot ${tp(lo ? g.lo : g.hi)}-${tp(g.d0)}\\right|}{${tn(g.norm)}}=${tn(g.d)}`),
      ],
    });
    st.showIf = { step: 0, equals: [2] };
    return st;
  };
  const mk = mergeSteps("Gib beide Lösungen an: die kleinere a₁ und die größere a₂.", [mkA(true), mkA(false)], { line: true, sep: "\\quad\\text{und}\\quad ", hint: `Im Betrag steht ${tn(g.ni)}·a − ${tn(g.d0)}: Welche zwei Fälle ergeben die beiden Lösungen? Ordne dann a₁ und a₂ zu.`, expl: `a₁ = ${g.lo}, a₂ = ${g.hi}` });
  mk.hintRetry = `Schreibe |${pn(g.ni)}a − ${pn(g.d0)}| = ${fm(g.d)} · |n| ohne Betrag: einmal ${pn(g.ni)}a − ${pn(g.d0)} = ${fm(g.d)}·|n|, einmal ${pn(g.ni)}a − ${pn(g.d0)} = −${fm(g.d)}·|n|. Löse beide.`;
  return { intro: intro(E, g.i, g.d), steps: [s1, Object.assign(mk, { showIf: { step: 0, equals: [2] } })], context: "gegebener-abstand3-zwei" };
}
reg("abstand-pe-punkt-gegebener-abstand", gdLv1, gdLv2, gdLv3);

// ===========================================================================
// 10. abstand-pe-pyramide

const U = (u?: string) => (u ? `\\,\\text{${u}}` : "");
function pyrLv1(rng: Rng) {
  const a = pick(rng, [2, 3, 4, 5, 6, 8]), b = pick(rng, [2, 3, 4, 5, 6, 8]);
  const h = retry(() => { const x = randInt(rng, 2, 9); return (a * b * x) % 3 === 0 ? x : null; });
  const sx = randInt(rng, 0, a), sy = randInt(rng, 0, b);
  const G = a * b, V = (G * h) / 3;
  const A: V3 = [0, 0, 0], B: V3 = [a, 0, 0], C: V3 = [a, b, 0], D: V3 = [0, b, 0], S: V3 = [sx, sy, h];
  const intro: Content[] = [{ t: "text", parts: ["Eine Pyramide hat das Rechteck ABCD als Grundfläche und die Spitze S."] }, givenLines([`${pt("A", A)},\\ ${pt("B", B)}`, `${pt("C", C)},\\ ${pt("D", D)}`, pt("S", S)])];
  const s1 = numStep({ instr: "Berechne den Flächeninhalt G der Grundfläche.", lead: "G=", unit: "FE", answer: G, width: 3, mistakes: [fe(2 * (a + b), "Das ist der Umfang. Der Flächeninhalt ist Länge mal Breite.", "Fläche eines Rechtecks: Länge mal Breite.", 1,
    "Der Umfang ist die Summe der Kanten; der Flächeninhalt ist ein Produkt.", `Richtig: G = ${G} FE.`, "Umfang statt Fläche", "Rechteck: G = Länge · Breite."), fe(a + b, "Hier wurde addiert. Der Flächeninhalt eines Rechtecks ist ein Produkt.", "Länge mal Breite.", 1,
    "Addieren ergibt keine Fläche: Die Seitenlängen werden multipliziert.", `Richtig: G = ${G} FE.`, "addiert statt multipliziert", "Rechteck: G = Länge · Breite.")], hint: `A(${A.join("|")}), B(${B.join("|")}), C(${C.join("|")}): Wie lang sind AB und BC?`, expl: "Wie lang sind die Seiten AB und BC?", worked: [
    W("Seitenlängen", "Die Seitenlängen lassen sich aus den Koordinaten ablesen.", `\\left|\\overrightarrow{AB}\\right|=${tn(a)},\\quad \\left|\\overrightarrow{AD}\\right|=${tn(b)}`),
    W("Fläche", "Länge mal Breite.", `G=${tn(a)}\\cdot ${tn(b)}=${tn(G)}\\text{ FE}`),
  ] });
  s1.hintRetry = `Die Seiten AB und AD sind ${a} und ${b} lang; multipliziere sie.`;
  const s2 = numStep({ instr: "Wie hoch ist die Pyramide? Das ist der Abstand der Spitze von der Grundfläche.", lead: "h=", unit: "LE", answer: h, mistakes: [fe(Math.max(sx, sy) === h ? h + 1 : Math.max(sx, sy), "Die Grundfläche liegt in der x₁x₂-Ebene: Die Höhe ist die Koordinate x₃, nicht x₁ oder x₂.", "Welche Koordinate gibt den Abstand von der x₁x₂-Ebene an?", 0,
    "Die Grundfläche liegt in der x₁x₂-Ebene: Die Höhe misst in x₃-Richtung.", `Richtig: h = ${h} LE.`, "falsche Koordinate", "Abstand zur x₁x₂-Ebene = |x₃|.")], hint: `S(${S.join("|")}) liegt über der x₁x₂-Ebene: Welche Koordinate von S gibt die Höhe?`, expl: "Die Grundfläche liegt in der x₁x₂-Ebene. Wie weit ist S davon entfernt?", worked: [
    W("Grundebene", "A, B, C und D haben die Koordinate x₃ = 0: Die Grundfläche liegt in der x₁x₂-Ebene.", "x_3=0"),
    W("Abstand der Spitze", "Der Abstand von der x₁x₂-Ebene ist der Betrag von x₃.", `h=\\left|x_3\\right|=${ab(tn(h))}=${tn(h)}\\text{ LE}`),
  ] });
  const s3 = numStep({ instr: "Berechne das Volumen V der Pyramide.", lead: "V=", unit: "VE", answer: V, width: 3, mistakes: [fe(G * h, "Bei einer Pyramide kommt der Faktor ⅓ dazu: V = ⅓ · G · h.", "Pyramide: V = ⅓ · G · h.", 1,
    "Der Quader hat das Volumen G·h; die Pyramide ein Drittel davon.", `Richtig: V = ${V} VE.`, "Faktor ⅓", "V = ⅓ · G · h."), fe(cl((G * h) / 2), "Der Faktor ist ⅓, nicht ½.", "Pyramide: V = ⅓ · G · h.", 1,
    "Der Faktor vor G·h ist ⅓, nicht ½.", `Richtig: V = ${V} VE.`, "Faktor ½", "V = ⅓ · G · h.")], hint: `Die Grundfläche misst ${a} LE mal ${b} LE. Welchen Anteil des Quaders mit dieser Grundfläche und Höhe nimmt die Pyramide ein?`, expl: "Pyramide: V = ⅓ · G · h.", worked: [
    W("Volumenformel", "Das Volumen einer Pyramide ist ein Drittel von Grundfläche mal Höhe.", `V=\\frac{1}{3}\\cdot G\\cdot h`),
    W("Einsetzen", "G und h einsetzen und ausrechnen.", `V=\\frac{1}{3}\\cdot ${tn(G)}\\text{ FE}\\cdot ${tn(h)}\\text{ LE}=${tn(V)}\\text{ VE}`),
  ] });
  intro.push(...taskFig(pyrFig([{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }, { at: D, label: "D" }], S)));
  return { intro, steps: [s1, s2, s3], context: "pyramide1" };
}
function pyrLv2(rng: Rng) {
  const sach = rng() < 0.3;
  const norm = sach ? 3 : pick(rng, [3, 7, 9]);
  const pp = makePointPlane(rng, { nNorm: norm, k: sach ? [1, 2] : [1, 2, -1, -2], maxCoord: 12, fLo: sach ? 0 : undefined, fHi: sach ? 6 : undefined, fine: sach ? (R, _F, E) => R.every((x) => x >= 0) && E.n[2] > 0 && E.n.every((x) => x >= 0) : undefined });
  const n = pp.E.n, E = pp.E, S = pp.R;
  const h = Math.abs(pp.k) * norm;
  const G = retry(() => { const x = pick(rng, [9, 12, 15, 18, 21, 24, 27, 30]); return (x * h) % 3 === 0 && x <= 40 ? x : null; });
  const V = (G * h) / 3;
  const u = sach ? "m" : undefined;
  const Ui = U(u);
  const intro: Content[] = sach
    ? [{ t: "text", parts: [`Ein Zelt hat die Form einer Pyramide. Die Grundfläche (${G} m²) liegt auf dem ebenen Hang E, die Zeltspitze ist der Punkt S. Alle Koordinaten sind in m angegeben.`] }, givenLines([eqTex(n, E.d, "E").replace(/=(-?\d+)$/, "=$1\\,\\text{m}"), pt("S", S, "m")])]
    : [{ t: "text", parts: [`Eine Pyramide hat eine ebene Grundfläche mit dem Flächeninhalt G = ${G} FE in der Ebene E. Die Spitze ist der Punkt S.`] }, givenLines([eqTex(n, E.d, "E"), pt("S", S)])];
  const num = dotV(n, S) - E.d;
  ensure(Math.abs(Math.abs(distPointPlane(S, E).num) / norm - h) < 1e-9, "Pyramidenhöhe");
  // Bild: quadratische Grundfläche mit Inhalt G um den Lotfußpunkt in E (Ebenenstück E bzw. Hang), Spitze S; Höhe nicht eingezeichnet
  { const half = Math.sqrt(G) / 2; const base = square(pp.F, n, half).points!.map((at) => ({ at: at as P3 }));
    intro.push(...taskFig(pyrFig(base, S, { plane: square(pp.F, n, Math.ceil(half + 1.5), sach ? "Hang E" : "E") }))); }
  const s1 = numStep({
    instr: "Wie hoch ist die Pyramide? Das ist der Abstand der Spitze S von der Ebene E.", lead: "h=", unit: u ?? "LE", answer: h, width: 3,
    mistakes: [fe(Math.abs(num), "Das ist der Zähler. Teile noch durch |n|.", "Teile durch den Betrag des Normalenvektors.", 1,
      "Der Zähler muss noch durch |n| geteilt werden.", `Richtig: h = ${h} ${u ?? "LE"}.`, "Division durch |n|", "h = |Zähler| : |n|."), ...(num < 0 ? [fe(cl(num / norm), "Eine Höhe ist nie negativ: Der Betrag macht den Zähler positiv.", "Betrag des Zählers, dann durch |n| teilen.", 1,
      "Eine Höhe ist nie negativ: Der Betrag des Zählers zählt.", `Richtig: h = ${h} ${u ?? "LE"}.`, "Betrag vergessen", "h = |Zähler| : |n|.")] : [])],
    hint: `Setze S(${S.join("|")}) in die linke Seite von E ein: Wie groß ist der Zähler?`,
    expl: "Höhe = Abstand der Spitze von der Ebene der Grundfläche.",
    worked: [
      W("Abstandsformel", "Die Höhe ist der Abstand von S zu E.", `h=\\frac{\\left|n_1s_1+n_2s_2+n_3s_3-d_0\\right|}{\\left|\\vec{n}\\right|}`),
      W("Zähler", "Koordinaten von S einsetzen und d₀ abziehen.", texNumerChain(n, S, E.d)),
      W("Höhe", "Betrag des Zählers durch |n|.", `h=\\frac{\\left|${tn(num)}${Ui}\\right|}{${tn(norm)}}=${tn(h)}${Ui}`),
    ],
  });
  s1.hintRetry = `Setze S(${S.join("|")}) in n(${n.join("|")}) · x ein: ${n.map((x, i) => `${pn(x)}·${pn(S[i])}`).join(" + ")}. Ziehe d₀ = ${E.d} ab und teile den Betrag durch |n|.`;
  const s2 = numStep({
    instr: "Berechne das Volumen der Pyramide.", lead: "V=", unit: sach ? "m³" : "VE", answer: V, width: 3,
    mistakes: [fe(G * h, "Bei einer Pyramide kommt der Faktor ⅓ dazu: V = ⅓ · G · h.", "Pyramide: V = ⅓ · G · h.", 1,
      "Der Quader hat das Volumen G·h; die Pyramide ein Drittel davon.", `Richtig: V = ${V} ${sach ? "m³" : "VE"}.`, "Faktor ⅓", "V = ⅓ · G · h."), fe(cl((G * h) / 2), "Der Faktor ist ⅓, nicht ½.", "Pyramide: V = ⅓ · G · h.", 1,
      "Der Faktor vor G·h ist ⅓, nicht ½.", `Richtig: V = ${V} ${sach ? "m³" : "VE"}.`, "Faktor ½", "V = ⅓ · G · h.")],
    hint: `Die Grundfläche hat ${G} ${sach ? "m²" : "FE"}. Welchen Anteil des Quaders G · h nimmt die Pyramide ein?`,
    expl: "V = ⅓ · G · h mit der Höhe aus dem ersten Schritt.",
    worked: [
      W("Volumenformel", "Ein Drittel von Grundfläche mal Höhe.", "V=\\frac{1}{3}\\cdot G\\cdot h"),
      W("Einsetzen", "G und h einsetzen.", sach ? `V=\\frac{1}{3}\\cdot ${tn(G)}\\,\\text{m}^{2}\\cdot ${tn(h)}\\,\\text{m}=${tn(V)}\\,\\text{m}^{3}` : `V=\\frac{1}{3}\\cdot ${tn(G)}\\text{ FE}\\cdot ${tn(h)}\\text{ LE}=${tn(V)}\\text{ VE}`),
    ],
  });
  return { intro, steps: [s1, s2], context: sach ? "pyramide2-zelt" : "pyramide2" };
}
function pyrLv3(rng: Rng) {
  const g = retry(() => {
    const norm = pick(rng, [3, 7]);
    const n = normalVec(rng, norm);
    const h = pick(rng, [2, 3, 4]);
    const D = h * norm;
    const u = randV(rng, -3, 3, { maxZeros: 1 });
    if (u.every((x) => x === 0)) return null;
    const a = dotV(n, u);
    if (a === 0 || D % Math.abs(a) !== 0 || Math.abs(D / a) < 2 || Math.abs(D / a) > 7) return null;
    const F = randV(rng, -2, 2);
    const d0 = dotV(n, F);
    const G = pick(rng, [6, 9, 12, 15, 18]);
    if ((G * h) % 3 !== 0) return null;
    const tt = Math.abs(D / a);
    const m = randInt(rng, -2, 2);
    const P0 = subV(F, mulV(u, m));
    if (P0.some((x) => Math.abs(x) > 9)) return null;
    return { n, norm, h, D, u, a, F: P0, d0, G, V: (G * h) / 3, tt, m, b: -a * m };
  });
  for (const tv of [g.m + g.D / g.a, g.m - g.D / g.a]) { const dd = distPointPlane(addV(g.F, mulV(g.u, tv)), { n: g.n, d: g.d0 }); ensure(Math.abs(Math.abs(dd.num) / g.norm - g.h) < 1e-9, "Pyramidenspitze"); }
  const s1 = numStep({ instr: "Bestimme aus V und G die Höhe h der Pyramide.", lead: "h=", unit: "LE", answer: g.h, width: 3, mistakes: [fe(cl(g.V * g.G / 3), "Hier wurde V mit G multipliziert. Umstellen: h = 3V : G.", "Löse V = ⅓ · G · h nach h auf.", 1,
    "Umstellen liefert h = 3V : G, nicht V·G : 3.", `Richtig: h = ${g.h} LE.`, "falsch umgestellt", "V = ⅓·G·h ⇒ h = 3V : G."), fe(cl(g.V / g.G), "Der Faktor 3 fehlt: Aus V = ⅓ · G · h folgt h = 3V : G.", "Multipliziere V erst mit 3.", 1,
    "Beim Umstellen fehlt der Faktor 3: h = 3V : G.", `Richtig: h = ${g.h} LE.`, "Faktor 3", "V = ⅓·G·h ⇒ h = 3V : G.")], hint: `V = ${g.V} VE und G = ${g.G} FE: Wie hängt V mit G · h zusammen?`, expl: "Löse V = ⅓ · G · h nach h auf.", worked: [
    W("Umstellen", "V = ⅓ · G · h wird nach h aufgelöst.", "h=\\frac{3V}{G}"),
    W("Einsetzen", "Zahlen einsetzen.", `h=\\frac{3\\cdot ${tn(g.V)}\\text{ VE}}{${tn(g.G)}\\text{ FE}}=${tn(g.h)}\\text{ LE}`),
  ] });
  s1.hintRetry = `Setze ${g.V} = ⅓·${g.G}·h ein. Multipliziere beide Seiten mit 3 und teile dann durch ${g.G}.`;
  const s2 = numStep({ instr: "Die Spitze hat von E den Abstand h. Welchen Wert hat der Betrag des Zählers n₁x₁ + n₂x₂ + n₃x₃ − d₀?", lead: "\\left|n_1x_1+n_2x_2+n_3x_3-d_0\\right|=", answer: g.D, width: 3, mistakes: [fe(g.h, "Der Zähler ist der Abstand mal |n|: Es fehlt der Faktor |n|.", "Rechne h · |n|.", 1,
    "Der Zähler ist h·|n|, nicht h.", `Richtig: |Zähler| = ${g.D}.`, "Faktor |n|", "|Zähler| = h·|n|.")], hint: `E hat n(${g.n.join("|")}). Bei Abstand h: Wie groß ist dann der Betrag des Zählers?`, expl: "Abstand = Betrag des Zählers geteilt durch |n|.", worked: [
    W("Abstandsformel", "Der Abstand ist der Betrag des Zählers geteilt durch |n|.", `h=\\frac{\\left|n_1x_1+n_2x_2+n_3x_3-d_0\\right|}{\\left|\\vec{n}\\right|}`),
    W("Zähler", "Nach dem Betrag des Zählers umstellen.", `\\left|\\ldots\\right|=h\\cdot\\left|\\vec{n}\\right|=${tn(g.h)}\\cdot ${tn(g.norm)}=${tn(g.D)}`),
  ] });
  s2.hintRetry = `Die Spitze hat den Abstand h = ${g.h} von E, und n(${g.n.join("|")}) hat die Länge ${g.norm}. Multipliziere h mit |n|.`;
  const mkT = (lo: boolean) => {
    const t = lo ? -g.tt : g.tt;
    const a = g.a;
    // Zähler a·t (Stützpunkt F in E)
    const tv = a > 0 ? t : -t;
    void tv;
    const sol = lo ? Math.min(g.m + g.D / a, g.m - g.D / a) : Math.max(g.m + g.D / a, g.m - g.D / a);
    const zt = atb(a, g.b);
    return numStep({
      instr: `Die Spitze liegt auf g. Der Zähler ist ${atbText(a, g.b)}. Gib die ${lo ? "kleinere" : "größere"} Lösung für t an.`, lead: `t_${lo ? 1 : 2}=`, answer: sol, width: 3,
      mistakes: [fe(lo ? Math.max(g.m + g.D / a, g.m - g.D / a) : Math.min(g.m + g.D / a, g.m - g.D / a), `Das ist die ${lo ? "größere" : "kleinere"} Lösung: Der Betrag liefert zwei Werte.`, "Zähler = +D und Zähler = −D.", 1,
        "Der Betrag liefert zwei Lösungen: Zähler = D und Zähler = −D.", `Richtig: t = ${sol}.`, "andere Lösung", "|z| = D ⇒ z = ±D."), fe(cl((g.h - g.b) / a), "Hier wurde h statt h·|n| verwendet.", "Auf der rechten Seite steht der Betrag des Zählers aus dem vorigen Schritt.", 1,
        "Auf der rechten Seite steht h·|n|, nicht h.", `Richtig: t = ${sol}.`, "Faktor |n| fehlt", "|Zähler| = h·|n|.")].filter((m) => m.value !== sol),
      hint: "Setze |Zähler| = h · |n|: Welche zwei Gleichungen entstehen ohne Betrag?",
      expl: "Beachte den Betrag: Der Zähler ist +D oder −D.",
      worked: [
        W("Betrag auflösen", "Zwei Fälle.", `\\begin{aligned}&\\left|${zt}\\right|=${tn(g.D)}\\\\&\\Rightarrow\\ ${zt}=${tn(g.D)}\\ \\text{oder}\\ ${zt}=-${tn(g.D)}\\end{aligned}`),
        W("Lösungen", "Beide Gleichungen lösen.", `t=${tn(g.m + g.D / a)}\\ \\text{oder}\\ t=${tn(g.m - g.D / a)}`),
      ],
    });
  };
  const intro: Content[] = [
    { t: "text", parts: [`Eine Pyramide hat die Grundfläche G = ${g.G} FE in der Ebene E und das Volumen V = ${g.V} VE. Die Spitze S liegt auf der Geraden g.`] },
    givenLines([eqTex(g.n, g.d0, "E"), gline(g.F, g.u, "g", "t")]),
  ];
  const sm = mergeSteps(`Die Spitze liegt auf g. Der Zähler ist ${atbText(g.a, g.b)}. Gib beide Lösungen für t an: die kleinere t₁ und die größere t₂.`, [mkT(true), mkT(false)], { line: true, sep: "\\quad\\text{und}\\quad ", hint: "Der Betrag führt auf zwei Gleichungen: Welche ergeben t₁ und t₂?", expl: `t₁ = ${Math.min(g.m + g.D / g.a, g.m - g.D / g.a)}, t₂ = ${Math.max(g.m + g.D / g.a, g.m - g.D / g.a)}` });
  sm.hintRetry = `Der Betrag h·|n| aus dem zweiten Schritt führt auf zwei Gleichungen: ${atb(g.a, g.b)} = h·|n| und ${atb(g.a, g.b)} = −h·|n|. Löse beide nach t.`;
  { // Kontrolle im Bild: Grundebene E, Gerade g und die beiden möglichen Spitzen (nur Lösungsweg)
    const ts = [g.m + g.D / g.a, g.m - g.D / g.a].sort((x, y) => x - y);
    const Ss = ts.map((t) => addV(g.F, mulV(g.u, t)) as P3);
    const foot = addV(g.F, mulV(g.u, g.m)) as P3;
    sm.worked = [...(sm.worked ?? []), ...workedFig("Kontrolle im Bild", "Auf g gibt es zwei Punkte mit dem Abstand h von E, einen auf jeder Seite der Ebene; das Bild lässt sich drehen.", fig({
      planes: [square(foot, g.n, 3, "E")],
      lines: [{ p: g.F, u: g.u, ts, label: "g", color: "coral" }],
      points: [{ at: Ss[0], label: "S₁", color: "g3" }, { at: Ss[1], label: "S₂", color: "g3" }],
    }))];
  }
  return { intro, steps: [s1, s2, sm], context: "pyramide3" };
}
reg("abstand-pe-pyramide", pyrLv1, pyrLv2, pyrLv3);

void crossV; void N; void ab; void mt; void perpTo; void perpList; void subV; void texNormTerm; void eqn; void givenLines; void choiceOf; void shuffle; void normOf;
